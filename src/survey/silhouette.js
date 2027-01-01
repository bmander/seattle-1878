import { Box3, Vector3 } from "three";
import { partGap } from "./buildings.js";
import { pickedSite } from "./fitWalk.js";
import { batches, batchSize } from "./spotPhotos.js";
import { centre, projectPoint } from "./photoGeometry.js";

// Surfaces a building can be made of: no ground, water, plants or stand-ins.
const built = new Set([...Array(25).keys(), 28, 29, 46, 47, 48, 49, 50, 51, 62, 63]);
// The furthest that anything stands out from a footprint. See partGap().
const reach = 4.5;

const gaps = (site, x, y) => site.parts.map((part) => partGap(site, part, x, y));
const covers = (site, x, y) => gaps(site, x, y).some(({ distance, overhang }) => distance <= overhang);
const distance = (site, x, y) => Math.min(...gaps(site, x, y).map((g) => g.distance));

// The triangles of one building in the resident meshes, as nine map
// coordinates each. Exact mesh ranges come first, as when picking a building.
// Walls run on below the soil in the meshes, so whatever is buried comes up to
// the ground.
export function buildingFaces(site, inventory, meshes, ground = () => null) {
  const zone = new Box3();
  for (const [x, y, w, d, , shear = 0] of site.parts) {
    const r = Math.hypot(w, d + Math.abs(shear) * w) / 2 + reach;
    zone.expandByPoint(new Vector3(x - r, -Infinity, -y - r));
    zone.expandByPoint(new Vector3(x + r, Infinity, -y + r));
  }
  const around = inventory.filter((s) => s !== site && s.parts?.some(([x, y, w, d]) => {
    const r = Math.hypot(w, d) / 2 + reach;
    return x + r > zone.min.x && x - r < zone.max.x && -y + r > zone.min.z && -y - r < zone.max.z;
  }));
  const faces = [], at = [new Vector3(), new Vector3(), new Vector3()];
  for (const mesh of meshes) {
    const { geometry } = mesh, { position, ink, kind } = geometry.attributes, { index, drawRange } = geometry;
    // Some houses on Beacon Hill are only drawn in the later photographs.
    const start = kind ? 0 : drawRange.start;
    const end = kind ? index.count : Math.min(index.count, start + drawRange.count);
    for (const [n, box] of batches(geometry).entries()) {
      if (!box.intersectsBox(zone)) continue;
      for (let j = Math.max(start, n * batchSize); j < Math.min(end, (n + 1) * batchSize); j += 3) {
        const first = index.getX(j);
        // Beacon Hill keeps its own table, with its buildings above zero.
        if (ink ? !built.has(ink.getX(first) % 64) : kind.getX(first) < 0.5) continue;
        at.forEach((p, k) => p.fromBufferAttribute(position, index.getX(j + k)));
        if (!at.some((p) => zone.containsPoint(p))) continue;
        const owner = pickedSite({ face: { a: first }, object: mesh });
        if (owner ? owner !== site.id : !at.every((p) => covers(site, p.x, -p.z))) continue;
        if (!owner) {
          const x = (at[0].x + at[1].x + at[2].x) / 3, y = -(at[0].z + at[1].z + at[2].z) / 3;
          const near = distance(site, x, y);
          if (near > 0 && around.some((s) => distance(s, x, y) < near)) continue;
        }
        faces.push(at.flatMap((p) => [p.x, -p.z, Math.max(p.y, ground(p.x, -p.z) ?? -Infinity)]));
      }
    }
  }
  return faces;
}

// Fill the faces into a grid laid over the box, in cells of the given size.
// Edges count as inside, so neighbouring faces leave no cracks.
function fill(shapes, [left, top], size, wide, high) {
  const cells = new Uint8Array(wide * high);
  for (const shape of shapes) {
    const p = shape.map(([x, y]) => [(x - left) / size - 0.5, (y - top) / size - 0.5]);
    const ys = p.map((q) => q[1]);
    const last = Math.min(high - 1, Math.floor(Math.max(...ys)));
    for (let y = Math.max(0, Math.ceil(Math.min(...ys))); y <= last; y++) {
      let from = Infinity, to = -Infinity;
      p.forEach(([x0, y0], i) => {
        const [x1, y1] = p[(i + 1) % 3];
        if (y < Math.min(y0, y1) || y > Math.max(y0, y1)) return;
        for (const x of y0 === y1 ? [x0, x1] : [x0 + ((x1 - x0) * (y - y0)) / (y1 - y0)]) {
          from = Math.min(from, x);
          to = Math.max(to, x);
        }
      });
      const a = Math.max(0, Math.ceil(from - 1e-6)), b = Math.min(wide - 1, Math.floor(to + 1e-6));
      if (a <= b) cells.fill(1, y * wide + a, y * wide + b + 1);
    }
  }
  return cells;
}

// Walk around the filled cells, keeping them on the right. The outer edges
// then have a positive area, and the openings in a porch or belfry do not.
function loops(cells, wide, high) {
  const on = (x, y) => x >= 0 && y >= 0 && x < wide && y < high && cells[y * wide + x];
  const row = wide + 1, next = new Map();
  const edge = (a, b) => next.has(a) ? next.get(a).push(b) : next.set(a, [b]);
  for (let y = 0; y < high; y++)
    for (let x = 0; x < wide; x++) {
      if (!on(x, y)) continue;
      const a = y * row + x, c = a + row;
      if (!on(x, y - 1)) edge(a, a + 1);
      if (!on(x + 1, y)) edge(a + 1, c + 1);
      if (!on(x, y + 1)) edge(c + 1, c);
      if (!on(x - 1, y)) edge(c, a);
    }
  const found = [];
  for (const [start, ways] of next)
    while (ways.length) {
      const line = [];
      let at = start;
      do {
        line.push([at % row, Math.floor(at / row)]);
        at = next.get(at).pop();
      } while (at !== start);
      found.push(line);
    }
  return found;
}

const area = (line) => line.reduce((sum, [x, y], i) => {
  const [u, v] = line[(i + 1) % line.length];
  return sum + x * v - u * y;
}, 0) / 2;

// Take the steps out of a closed line, staying within the given distance.
function straighten(line, slack) {
  const keep = new Set([0]);
  let far = 0;
  line.forEach(([x, y], i) => {
    const reach = (k) => Math.hypot(line[k][0] - line[0][0], line[k][1] - line[0][1]);
    if (reach(i) > reach(far)) far = i;
  });
  keep.add(far);
  const spans = [[0, far], [far, line.length]];
  while (spans.length) {
    const [a, b] = spans.pop(), [x, y] = line[a], [u, v] = line[b % line.length];
    const length = Math.hypot(u - x, v - y) || 1;
    let most = slack, at = 0;
    for (let i = a + 1; i < b; i++) {
      const off = Math.abs((line[i][0] - x) * (v - y) - (line[i][1] - y) * (u - x)) / length;
      if (off > most) [most, at] = [off, i];
    }
    if (!at) continue;
    keep.add(at);
    spans.push([a, at], [at, b]);
  }
  return [...keep].sort((a, b) => a - b).map((i) => line[i]);
}

// The edge of a shape of pixels, as closed lines in shares of the picture. See pointing.js.
export function edges({ cells, left, top, across, down, wide, high }) {
  const lines = loops(cells, across, down), size = lines.map(area), most = size.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0);
  // Not the gaps in a railing, which run the other way round, nor crumbs beside the house.
  return lines.filter((_, i) => size[i] * most > 0 && Math.abs(size[i]) > Math.max(3, Math.abs(most) / 60))
    .map((line) => straighten(line, 0.8).map(([x, y]) => [(left + x) / wide, (top + y) / high]));
}

// Closed lines as the path of an SVG so many units wide and high.
export const pathOf = (lines, w, h = w) => lines.map((line) => "M" + line.map(([u, v]) => (w * u).toFixed(2) + " " + (h * v).toFixed(2)).join("L") + "Z").join("");

// A ball around the faces, to pass by at once the photographs that look elsewhere.
const balls = new WeakMap();
function ball(faces) {
  if (!balls.has(faces)) {
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const f of faces) for (let i = 0; i < 9; i++) {
      low[i % 3] = Math.min(low[i % 3], f[i]);
      high[i % 3] = Math.max(high[i % 3], f[i]);
    }
    balls.set(faces, { middle: low.map((v, i) => (v + high[i]) / 2), radius: Math.hypot(...low.map((v, i) => high[i] - v)) / 2 });
  }
  return balls.get(faces);
}
function inFrame(photo, faces) {
  const { middle, radius } = ball(faces), from = middle.map((v, i) => v - photo.cam[i]);
  const [a, b, ahead] = photo.axes.map((t) => t[0] * from[0] + t[1] * from[1] + t[2] * from[2]);
  // The far side of the scan counts, where the lens points off its middle.
  const [u, v] = centre(photo).map((c) => 2 * Math.max(c, 1 - c)), half = Math.tan((photo.fov * Math.PI) / 360), wide = u * half, high = (v * half) / photo.aspect;
  return ahead > -radius && Math.abs(a) - ahead * wide <= radius * Math.hypot(1, wide) && Math.abs(b) - ahead * high <= radius * Math.hypot(1, high);
}

// The outline of the faces on a scan, as closed lines, and the box around it.
// Both use normalized scan coordinates. It passes behind anything in front,
// and runs just outside the scan where the building leaves the frame.
export function silhouette(photo, faces, detail = 1000) {
  if (!faces.length || !inFrame(photo, faces)) return null;
  const shapes = [], margin = 0.02, box = [1, 1, 0, 0];
  for (const f of faces) {
    const pts = [0, 3, 6].map((i) => projectPoint(photo, f.slice(i, i + 3)));
    if (!pts.every(Boolean)) continue;
    const u = pts.map((p) => p[0]), v = pts.map((p) => p[1]);
    const [l, t, r, b] = [Math.min(...u), Math.min(...v), Math.max(...u), Math.max(...v)];
    if (l > 1 || t > 1 || r < 0 || b < 0) continue;
    shapes.push(pts.map(([x, y]) => [x, y / photo.aspect]));
    box[0] = Math.min(box[0], Math.max(-margin, l));
    box[1] = Math.min(box[1], Math.max(-margin, t));
    box[2] = Math.max(box[2], Math.min(1 + margin, r));
    box[3] = Math.max(box[3], Math.min(1 + margin, b));
  }
  if (!shapes.length) return null;
  const [left, top] = [box[0], box[1] / photo.aspect];
  const spans = [box[2] - box[0], (box[3] - box[1]) / photo.aspect];
  const size = Math.max(...spans) / detail;
  const [wide, high] = spans.map((s) => Math.max(1, Math.ceil(s / size)));
  const lines = loops(fill(shapes, [left, top], size, wide, high), wide, high)
    // Openings and stray slivers would only read as dirt on the print.
    .filter((line) => area(line) > detail * 0.06)
    .map((line) => straighten(line, detail / 400).map(([x, y]) => [left + x * size, (top + y * size) * photo.aspect]));
  return lines.length ? { lines, box } : null;
}

// Trace buildings from the resident meshes. The church towers and Mill Street
// change with the photograph, so the faces are only kept until they do. A building of the
// later town brings its own faces, or null as long as it is not drawn yet. `shape` is a number for how it
// is drawn now, for from afar it is a simpler one.
export function outlines(meshes, inventory, ground, later = () => null, shape = () => null) {
  const version = (site) => site?.later?.id ? "later " + shape(site.id) : meshes().map(({ geometry: g }) =>
    [g.id, g.index.version, g.attributes.position.version]).join();
  let kept = {};
  function trace(site, photo, detail) {
    const now = version(site);
    if (kept.site !== site || kept.now !== now)
      kept = { site, now, faces: site.later?.id ? later(site.id) : buildingFaces(site, inventory(), meshes(), ground) };
    if (!kept.faces) return (kept = {}), null;
    return silhouette(photo, kept.faces, detail);
  }
  return { version, trace };
}
