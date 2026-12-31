// Which photographs show which building. build.mjs draws the town of the day of every
// photograph through its solved camera, with a number for each building in place of a
// colour, and counts what is left of each behind the hills and the houses in front.
// Everything comes from the files of the walk, so new records, dates and cameras need
// no list by hand. Trees are left out: they are drawn where trees may have stood.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { beacon, slopeState } from "../beacon.js";
import { extend } from "../city.js";
import { sites1878 } from "../footprints.js";
import { dig, trenched, TRENCH } from "../clearing.js";
import { point as pointOf } from "../alki/ground.js";
import { nearRelief } from "../horizon.js";
import { lives } from "../lives.js";
import { outland, unpackRelief } from "../outland.js";
import { bedOf, unpack as unpackBed } from "../flats/bed.js";
import { bin } from "../maths.js";
import { decode } from "../scene.js";
import { whole } from "../spare.js";
import { makeTerrain } from "../terrain.js";
import { WALK } from "../time.js";
import { base } from "../later/ground/base.js";
import { unpack } from "../later/ground/pack.js";
import { plan } from "../later/ground/plan.js";
import { footprint } from "../later/plan.js";
import { landmarkNames } from "../later/landmarks/index.js";
import { floors, squares, surveying } from "../later/layout.js";
import { Kit, Sink, raise, shell } from "../later/town.js";
import { partGap } from "./buildings.js";
import { views } from "./controls.js";
import { centre } from "./photoGeometry.js";
import { ground } from "./mapGround.mjs";
import { farByte, pack, pointAt } from "./pointing.js";
import prints from "../../data/prints.json" with { type: "json" };
import sizes from "../../public/survey/thumb/sizes.json" with { type: "json" };

// Pixels on the longer side of a drawing. A building counts when so many of them show it,
// and either as large a part of it as SHARE or as many pixels as PLENTY.
export const WIDE = 1200, LEAST = 150, SHARE = 0.08, PLENTY = 1000;
// The cameras are solved to about a hundredth of a picture. What only just reaches into one
// may be outside, so a strip at its edge has to be this wide.
const STRIP = 0.045;

const open = (path) => {
  const data = readFileSync(path);
  return new Uint8Array(data[0] === 31 ? gunzipSync(data) : data);
};
const head = (bytes) => JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10))));

// Triangles of the town, as the scene has their corners. Those of one owner stand together
// in runs, so that a drawing can count what each would show alone and pass by at once
// what lies outside it. A run is its owner, first and last triangle, middle and reach.
const LONG = 256;
function sheet(position, index, owner, keep = () => true) {
  const faces = [], whose = typeof owner === "number" ? () => owner : (f) => owner[index[f]];
  for (let i = 0; i < index.length; i += 3) if (keep(index[i])) faces.push(i);
  if (typeof owner !== "number") faces.sort((a, b) => whose(a) - whose(b) || a - b);
  const corners = new Uint32Array(3 * faces.length), runs = [];
  for (let i = 0; i < faces.length;) {
    const n = whose(faces[i]), low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity], from = i;
    for (; i < faces.length && i < from + LONG && whose(faces[i]) === n; i++)
      for (let k = 0; k < 3; k++) {
        const c = (corners[3 * i + k] = index[faces[i] + k]);
        for (let j = 0; j < 3; j++) {
          const v = position[3 * c + j];
          if (v < low[j]) low[j] = v;
          if (v > high[j]) high[j] = v;
        }
      }
    runs.push([n, from, i, ...low.map((v, j) => (v + high[j]) / 2), Math.hypot(...low.map((v, j) => high[j] - v)) / 2]);
  }
  return { position, corners, runs };
}

// The whole town with all its years. `sheets(year)` gives what stands in one of them. known is
// what known.js has of the ground and of these records, which saves minutes where the files of
// the build are there.
export async function town(records, packedGround, known = null) {
  const city = JSON.parse(new TextDecoder().decode(open("public/coast/index.gz")));
  lives.load(city);
  const scene = new T.Scene(), paint = new T.MeshBasicMaterial();
  const campus = open("public/grounds.bin"), meta = head(campus);
  decode(campus, meta, scene, paint, city.campusOwners);
  const land = scene.getObjectByName("land"), blocks = open("public/coast/base.bin");
  decode(blocks, head(blocks), scene, paint);
  const slope = beacon(open("public/distance/beacon.gz"), new T.Scene(), "", {}, city.inventory.filter((s) => s.parts && s.district === "Beacon Hill"));
  const relief = nearRelief(open("public/distance/shore.gz"), city), outer = outland(relief, slope.ground, city, null, pointOf(open("public/distance/alki.gz")));
  // The map also shows the flats, which no photograph needs, and the country as far as one sees.
  const chart = () => {
    const { x, y, h } = unpackRelief(open("public/distance/ranges.gz"));
    return {
      outer: outland(relief, slope.ground, city, bedOf(unpackBed(open("public/distance/flats.gz"))), pointOf(open("public/distance/alki.gz"))),
      distant(px, py) {
        const i = bin(x, px), j = bin(y, py), k = j * x.length + i, a = (px - x[i]) / (x[i + 1] - x[i]), b = (py - y[j]) / (y[j + 1] - y[j]);
        return (h[k] * (1 - a) + h[k + 1] * a) * (1 - b) + (h[k + x.length] * (1 - a) + h[k + x.length + 1] * a) * b;
      },
    };
  };
  const terrain = extend(Object.assign(makeTerrain(land, meta.trees), { outland: outer }), city);

  // Water, leaves, distant stand-ins and the other set of steps at the bank hide nothing.
  const thin = (kind) => kind === 45 || (kind >= 52 && kind <= 55) || (kind >= 59 && kind <= 61);
  const old = [];
  scene.traverse(({ geometry: g }) => {
    if (!g) return;
    const { position, ink, owner } = g.attributes, soil = (i) => { const k = ink.getX(i) % 64; return k === 41 || (k >= 25 && k <= 27) || k === 43 || k === 46 || k === 48 || k === 49 || k === 62 || k === 63; };
    old.push({ ...sheet(position.array, g.index.array, owner?.array ?? 0, (a) => !thin(ink.getX(a) % 64) && !(ink.getX(a) >= 192 && ships(position, a))), soil });
  });
  const hill = slope.hill.geometry ?? slope.hill;

  // The hills beyond the surveyed town.
  const { x, y } = relief, points = new Float32Array(3 * x.length * y.length), cells = [], w = x.length;
  for (let j = 0; j < y.length; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, z = Math.max(-8, relief.h[k]) - 54.65 - (x[i] ** 2 + y[j] ** 2) / 14700000;
    points.set([x[i], z, -y[j]], 3 * k);
    if (!i || !j || relief.h[k] < -500) continue;
    const u = (x[i] + x[i - 1]) / 2, v = (y[j] + y[j - 1]) / 2, [l, r, s, n] = slope.ground.bounds;
    if (!outer.beyond(u, v) || Math.hypot(u, v) > 9000 || (u > l && u < r && v > s && v < n)) continue;
    cells.push(k - w - 1, k - w, k, k - w - 1, k, k - 1);
  }
  const hills = sheet(points, cells, 0);

  // The later town on its own ground.
  const below = plan(unpack(packedGround).records, base(terrain, city), known?.measured);
  dig(...(known?.trenches ?? whole(below.trenches(TRENCH))));
  const kit = new Kit(new Sink(1 << 15)), first = 1 << 16, found = whole(surveying(records, floors(terrain, (x, y, year) => below.top(x, y, year)?.z), { floors: known?.floors }));
  const number = new Map(found.map((e, i) => [e, first + i])), later = [];
  for (const chunk of squares(found)) {
    shell(kit, chunk);
    const { sink } = kit, position = sink.position.slice(0, 3 * sink.count);
    for (const e of chunk.members) later.push(sheet(position, sink.index.slice(e.first, e.first + e.count), number.get(e)));
  }
  const sites = new Map(sites1878(city).map((s) => [s.id, s]));
  const slopes = new Map();
  return {
    city, found, outer, chart,
    // The height of the ground at a date, for sundial.mjs.
    level: (x, y, year) => below.top(x, y, year)?.z ?? (outer.beyond(x, y) ? outer.height(x, y) : terrain.height(x, y)),
    // What only shows from near of the later buildings that a test picks: posts, sills and steps.
    fine: (pick) => found.flatMap((e, i) => {
      if (!pick(e)) return [];
      kit.sink.reset();
      raise(kit, e, true);
      const { sink } = kit;
      return sink.indices ? [sheet(sink.position.slice(0, 3 * sink.count), sink.index.slice(0, sink.indices), first + i)] : [];
    }),
    // Whether a place is in or on a building, by its number.
    inside(n, x, y) {
      if (n < first) return sites.get(lives.id(n)).parts.some((part) => partGap({}, part, x, y).distance < 1);
      const { r, q } = found[n - first], u = (x - q.x) * q.c + (y - q.y) * q.s, v = (y - q.y) * q.c - (x - q.x) * q.s;
      return footprint(r).some(({ rect, ring, round }) => rect ? Math.abs(u - rect[0]) < rect[2] / 2 + 1 && Math.abs(v - rect[1]) < rect[3] / 2 + 1
        : ring ? Math.abs(u) < q.w / 2 && Math.abs(v) < q.d / 2 : Math.hypot(u, v) < round + 1);
    },
    // A measure for one building: how far a place lies outside its footprint.
    apart(n) {
      if (n < first) {
        const { parts } = sites.get(lives.id(n));
        return (x, y) => Math.min(...parts.map((part) => partGap({}, part, x, y).distance));
      }
      const { r, q } = found[n - first], shapes = footprint(r).map(({ rect, round }) => ({ rect: rect ?? [0, 0, q.w, q.d], round }));
      return (x, y) => {
        const u = (x - q.x) * q.c + (y - q.y) * q.s, v = (y - q.y) * q.c - (x - q.x) * q.s;
        return Math.min(...shapes.map(({ rect: [a, b, w, d], round }) => round ? Math.max(0, Math.hypot(u, v) - round)
          : Math.hypot(Math.max(0, Math.abs(u - a) - w / 2), Math.max(0, Math.abs(v - b) - d / 2))));
      };
    },
    // The building with a number, or null for ground, walks, fences and wharves.
    name: (n) => n >= first ? found[n - first].r.id : sites.has(lives.id(n)) ? lives.id(n) : null,
    stands: (n, year) => n >= first ? found[n - first].life[0] <= year && year < found[n - first].life[1] : lives.alive(n, year),
    sheets(year) {
      const state = slopeState(year);
      if (!slopes.has(state)) {
        slope.show(state);
        const { index, drawRange: { start, count }, attributes: { position, owner } } = hill;
        slopes.set(state, sheet(position.array, index.array.slice(start, Math.min(index.count, start + count)), owner.array));
      }
      return [...old, slopes.get(state), hills, ...later];
    },
  };
}
// Ships, which only the walk shows. See shaders.js.
const ships = (p, i) => p.getX(i) < -380 || -p.getZ(i) < -900 || -p.getZ(i) > 420;

// One photograph of the town: the number of what is seen in every pixel, one over its distance,
// and how many pixels each number would have with nothing in front. Mounts and margins, from
// data/prints.json, are no picture.
export function draw(photo, world, sheets = world.sheets(photo.when.best)) {
  const wide = Math.round(WIDE * Math.min(1, photo.aspect)), high = Math.round(wide / photo.aspect);
  const year = photo.when.best, near = photo.near ?? 0.15, f = (0.5 * wide) / Math.tan((photo.fov * Math.PI) / 360);
  const [mu, mv] = centre(photo).map((c, i) => c * (i ? high : wide));
  const [left, top, end, foot] = (prints[photo.letter] ?? [0, 0, 1, 1]).map((v, i) => Math.round(v * (i % 2 ? high : wide)));
  const depth = new Float32Array(wide * high), seen = new Uint32Array(wide * high), stamp = new Uint32Array(wide * high), all = new Map();
  const [right, up, ahead] = photo.axes.map(([a, b, c]) => [a, c, -b]), [cx, cy, cz] = [photo.cam[0], photo.cam[2], -photo.cam[1]];
  const alive = new Map(), stands = (n) => alive.get(n) ?? alive.set(n, world.stands(n, year)).get(n);
  let count = 0;

  function fill(ax, ay, aw, bx, by, bw, ex, ey, ew, n) {
    const area = (bx - ax) * (ey - ay) - (by - ay) * (ex - ax);
    if (Math.abs(area) < 1e-9) return;
    const y0 = Math.max(top, Math.ceil(Math.min(ay, by, ey) - 0.5)), y1 = Math.min(foot - 1, Math.floor(Math.max(ay, by, ey) - 0.5));
    const x0 = Math.max(left, Math.ceil(Math.min(ax, bx, ex) - 0.5)), x1 = Math.min(end - 1, Math.floor(Math.max(ax, bx, ex) - 0.5));
    if (x0 > x1 || y0 > y1) return;
    const u = (by - ey) / area, v = (ey - ay) / area, du = (ex - bx) / area, dv = (ax - ex) / area;
    const r = -u - v, wx = u * aw + v * bw + r * ew;
    for (let y = y0; y <= y1; y++) {
      // The shares of the three corners at the first pixel of the row, and from where to
      // where none is below zero.
      const s = (x0 + 0.5 - ex) * u + (y + 0.5 - ey) * du, t = (x0 + 0.5 - ex) * v + (y + 0.5 - ey) * dv, q = 1 - s - t;
      let from = 0, to = x1 - x0;
      if (u > 0) from = Math.max(from, -s / u); else if (u < 0) to = Math.min(to, -s / u); else if (s < 0) continue;
      if (v > 0) from = Math.max(from, -t / v); else if (v < 0) to = Math.min(to, -t / v); else if (t < 0) continue;
      if (r > 0) from = Math.max(from, -q / r); else if (r < 0) to = Math.min(to, -q / r); else if (q < 0) continue;
      from = Math.ceil(from);
      const row = y * wide + x0;
      // One over the distance is even across the picture.
      let w = s * aw + t * bw + q * ew + from * wx;
      for (let k = row + from; k <= row + to; k++, w += wx) {
        if (n && stamp[k] !== n) (stamp[k] = n), count++;
        if (w > depth[k]) (depth[k] = w), (seen[k] = n);
      }
    }
  }
  // Half the width and height of the picture at a distance of one, and how fast the
  // edges of the view leave a ball.
  const w2 = Math.max(mu, wide - mu) / f, h2 = Math.max(mv, high - mv) / f, wr = Math.hypot(1, w2), hr = Math.hypot(1, h2);
  const at = new Float64Array(9), ring = new Float64Array(15);
  let last = 0;
  const close = () => {
    if (last && count) all.set(last, (all.get(last) ?? 0) + count);
    count = 0;
  };
  for (const { position: p, corners, runs, soil } of sheets) for (const [n, from, to, mx, my, mz, reach] of runs) {
    const x = mx - cx, y = my - cy, z = mz - cz, out = ahead[0] * x + ahead[1] * y + ahead[2] * z;
    if (out + reach < near) continue;
    if (Math.abs(right[0] * x + right[1] * y + right[2] * z) - out * w2 > reach * wr || Math.abs(up[0] * x + up[1] * y + up[2] * z) - out * h2 > reach * hr) continue;
    if (!stands(n)) continue;
    if (n !== last) close(), (last = n);
    for (let i = 3 * from; i < 3 * to; i += 3) {
      let behind = 0;
      for (let k = 0; k < 3; k++) {
        const c = 3 * corners[i + k], x = p[c] - cx, y = p[c + 1] - cy, z = p[c + 2] - cz;
        at[3 * k] = right[0] * x + right[1] * y + right[2] * z;
        at[3 * k + 1] = up[0] * x + up[1] * y + up[2] * z;
        at[3 * k + 2] = ahead[0] * x + ahead[1] * y + ahead[2] * z;
        behind += at[3 * k + 2] < near;
      }
      if (behind === 3) continue;
      if (soil) {
        const [a, b, c] = [3 * corners[i], 3 * corners[i + 1], 3 * corners[i + 2]];
        if (soil(a / 3) && trenched((p[a] + p[b] + p[c]) / 3, -(p[a + 2] + p[b + 2] + p[c + 2]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, year)) continue;
      }
      // What reaches behind the lens is cut off before it.
      let m = 0;
      for (let k = 0; k < 9; k += 3) {
        const j = (k + 3) % 9, z = at[k + 2], w = at[j + 2];
        if (z >= near) {
          ring[m++] = mu + (f * at[k]) / z;
          ring[m++] = mv - (f * at[k + 1]) / z;
          ring[m++] = 1 / z;
        }
        if (z < near !== w < near) {
          const t = (near - z) / (w - z);
          ring[m++] = mu + (f * (at[k] + t * (at[j] - at[k]))) / near;
          ring[m++] = mv - (f * (at[k + 1] + t * (at[j + 1] - at[k + 1]))) / near;
          ring[m++] = 1 / near;
        }
      }
      for (let k = 3; k + 3 < m; k += 3) fill(ring[0], ring[1], ring[2], ring[k], ring[k + 1], ring[k + 2], ring[k + 3], ring[k + 4], ring[k + 5], n);
    }
  }
  close();
  return { wide, high, seen, depth, all };
}

// The buildings of a drawing: { id: [pixels seen, pixels with nothing in front, box, whether
// the camera stands on it] }. The box around what is seen is in shares of the scan.
export function sight(photo, world, { wide, high, seen, all }) {
  const rows = new Map();
  for (let y = 0, k = 0; y < high; y++) for (let x = 0; x < wide; x++, k++) {
    const n = seen[k];
    if (!n) continue;
    const row = rows.get(n) ?? rows.set(n, [0, x, y, x, y]).get(n);
    row[0]++;
    if (x < row[1]) row[1] = x;
    if (x > row[3]) row[3] = x;
    if (y > row[4]) row[4] = y;
  }
  const result = {};
  for (const [n, [pixels, l, t, r, b]] of rows) {
    const id = world.name(n);
    if (id) result[id] = [pixels, all.get(n), [l / wide, t / high, (r + 1) / wide, (b + 1) / high], world.inside(n, photo.cam[0], photo.cam[1])];
  }
  return result;
}
export function clear(photo, [pixels, whole, box]) {
  if (pixels < LEAST || (pixels < SHARE * whole && pixels < PLENTY)) return false;
  const [l, t, r, b] = box, [left, top, right, foot] = prints[photo.letter] ?? [0, 0, 1, 1], touch = 0.002;
  return !((l < left + touch || r > right - touch) && r - l < STRIP) && !((t < top + touch || b > foot - touch) && b - t < STRIP);
}

// What one points at in a photograph, for pointing.js: a line of JSON with the size and the
// names of the buildings, then for every pixel the low and the high byte of the place in
// that list, counted from one, and its distance. Each has a plane of its own, which packs well.
export function pixels(photo, world, { wide, high, seen, depth }) {
  const n = wide * high, [low, over, away] = [0, 1, 2].map(() => new Uint8Array(n)), names = [], known = new Map();
  for (let k = 0; k < n; k++) {
    const who = seen[k], far = depth[k] ? 1 / depth[k] : 0;
    away[k] = farByte(far);
    if (!who) continue;
    if (!known.has(who)) {
      const id = world.name(who);
      known.set(who, id && { number: names.push(id), apart: world.apart(who) });
    }
    const house = known.get(who);
    if (!house) continue;
    // Walls and rails that hold up the ground beside a house can have its number. They are not it.
    const [x, y] = pointAt(photo, ((k % wide) + 0.5) / wide, (Math.floor(k / wide) + 0.5) / high, far);
    if (house.apart(x, y) > 3 + far * 0.004) continue;
    low[k] = house.number & 255;
    over[k] = house.number >> 8;
  }
  return pack({ wide, high, names }, low, over, away);
}

// All photographs, for sightings.js: the letters, and for every building that some of them show a
// list with the best first, as the number of the letter, the percentage that is not hidden
// (0 where the camera stands on the building) and the box in thousandths of the scan.
// `keep` takes the pixels of every photograph and the ground of the map as files. Several threads
// can share the work: each calls look() with its share, [which, of how many], and list() puts the
// answers together. They are the same for any number of threads.
export async function look(records, packedGround, keep = () => {}, [part, parts] = [0, 1]) {
  if (!landmarkNames().length) throw Error("The landmarks are missing. Bundle this with the plugin of bundle.mjs.");
  const world = await town(records, packedGround), found = [];
  if (!part) {
    const { outer, distant } = world.chart();
    keep("ground", ground(world.sheets(WALK), outer, distant, world.city.lakes));
  }
  for (const [i, q] of views.entries()) {
    if (i % parts !== part) continue;
    const photo = { ...q, when: world.city.cameras[q.letter] }, detail = Math.max(...(q.size ?? sizes[q.letter])) / WIDE;
    const drawing = draw(photo, world), rows = [];
    keep(q.letter, pixels(photo, world, drawing));
    for (const [id, seen] of Object.entries(sight(photo, world, drawing))) {
      const [pixels, whole, box, on] = seen;
      if (clear(photo, seen))
        rows.push([id, [on ? 0 : pixels * detail ** 2, i, on ? 0 : Math.max(1, Math.round((100 * pixels) / whole)), ...box.map((v) => Math.round(1000 * v))]]);
    }
    found.push([i, rows]);
  }
  return found;
}
export function list(found) {
  const sites = {};
  for (const [, rows] of found.sort((a, b) => a[0] - b[0])) for (const [id, row] of rows) (sites[id] ??= []).push(row);
  for (const id in sites) sites[id] = sites[id].sort((a, b) => b[0] - a[0]).map((row) => row.slice(1));
  return { photos: views.map((q) => q.letter), sites };
}
