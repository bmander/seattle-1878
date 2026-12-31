// The ground beyond the grid of the town: the relief of shore.gz and the slope
// of beacon.gz, as horizon.js and beacon.js draw them, and how far one may walk.
import { lakeAt } from "./lakes.js";
import { bin } from "./maths.js";
import { unpackRelief as unpacked } from "./repack.js";
const SEA = -54.65, bend = 14700000;
// West of this lies the land across the bay, where the town has no surfaces of its own.
export const ACROSS = -3500;

// Heights of a relief file, by rows from the south. Cells that are not drawn
// are far below the ground.
export function unpackRelief(data) {
  const nl = data.indexOf(10);
  const { x, y, step, plane } = JSON.parse(new TextDecoder().decode(data.subarray(0, nl)));
  const n = x.length * y.length, offset = nl + 1;
  if (data.length !== offset + 2 * n) throw Error("Truncated relief");
  // The build packs the files of the bake, see repack.js.
  const h = new Float32Array(n), all = plane && unpacked(data, offset, x.length, y.length);
  for (let i = 0; i < n; i++) {
    const q = all ? all[i] : ((data[offset + i] | (data[offset + n + i] << 8)) << 16) >> 16;
    h[i] = q === -32768 ? -10000 : q * step;
  }
  return { x, y, h };
}


// Height on a mesh, from its triangles sorted into squares. The lists of all
// squares stand in one array, so that a slope of 150,000 triangles is sorted
// between two frames.
export function onMesh({ position, index, count }, [west, east, south, north]) {
  const size = 8, wide = Math.ceil((east - west) / size), high = Math.ceil((north - south) / size);
  const spans = new Int32Array(4 * count), start = new Uint32Array(wide * high + 1);
  const column = (v) => Math.floor((v - west) / size), row = (v) => Math.floor((v - south) / size);
  for (let f = 0; f < count; f++) {
    const p = 3 * index[3 * f], q = 3 * index[3 * f + 1], r = 3 * index[3 * f + 2];
    const y0 = -position[p + 2], y1 = -position[q + 2], y2 = -position[r + 2];
    const i = Math.max(0, column(Math.min(position[p], position[q], position[r]))), k = Math.max(0, row(Math.min(y0, y1, y2)));
    const j = Math.min(wide - 1, column(Math.max(position[p], position[q], position[r]))), l = Math.min(high - 1, row(Math.max(y0, y1, y2)));
    spans[4 * f] = i, spans[4 * f + 1] = j, spans[4 * f + 2] = k, spans[4 * f + 3] = l;
    for (let b = k; b <= l; b++) for (let a = i; a <= j; a++) start[b * wide + a + 1]++;
  }
  for (let c = 0; c < wide * high; c++) start[c + 1] += start[c];
  const faces = new Uint32Array(start[wide * high]), next = start.slice();
  for (let f = 0; f < count; f++)
    for (let b = spans[4 * f + 2]; b <= spans[4 * f + 3]; b++)
      for (let a = spans[4 * f]; a <= spans[4 * f + 1]; a++) faces[next[b * wide + a]++] = f;
  return (x, y) => {
    const i = column(x), j = row(y), c = j * wide + i;
    let top = null;
    if (i < 0 || j < 0 || i >= wide || j >= high) return top;
    for (let n = start[c]; n < start[c + 1]; n++) {
      const f = 3 * faces[n], p = 3 * index[f], q = 3 * index[f + 1], r = 3 * index[f + 2];
      const a = position[p], b = -position[p + 2], z0 = position[p + 1];
      const c0 = position[q] - a, d0 = -position[q + 2] - b, u0 = position[r] - a, v0 = -position[r + 2] - b;
      const area = c0 * v0 - d0 * u0;
      if (!area) continue;
      const s = ((x - a) * v0 - (y - b) * u0) / area, t = (c0 * (y - b) - d0 * (x - a)) / area;
      if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
      const z = z0 + s * (position[q + 1] - z0) + t * (position[r + 1] - z0);
      if (top === null || z > top) top = z;
    }
    return top;
  };
}

// A strip that joins the edge of the town's ground to the first line of the
// relief beyond it. Both sides keep their own points, so no ditch and no gap is
// left between the two. rim() says which cells of the relief it replaces.
export function rim({ xs, ys }) {
  const [west, east, south, north] = [xs[0], xs.at(-1), ys[0], ys.at(-1)];
  // The north-east corners of the cells beside the edge. The shore south of
  // y 304 has ground of its own.
  return (x, y, px, py) =>
    (px === east && y > south && py <= north) || (py === north && x > west && px <= east) ||
    (x === west && y > STRAND && py <= north);
}
const STRAND = 304;

export function stitch({ x: xs, y: ys, h }, { xs: us, ys: vs, grid }) {
  const [west, east, south, north] = [us[0], us.at(-1), vs[0], vs.at(-1)];
  const position = [], index = [];
  const point = (x, y, z) => (position.push(x, z, -y), position.length / 3 - 1);
  const relief = (i, j) => point(xs[i], ys[j], Math.max(-8, h[j * xs.length + i]) + SEA - (xs[i] ** 2 + ys[j] ** 2) / bend);
  const i0 = xs.indexOf(west), i1 = xs.indexOf(east), j0 = ys.indexOf(south), j1 = ys.indexOf(north);
  const j2 = ys.findIndex((y) => y >= STRAND);
  // Round the edge from its south-east corner to the shore north of Union.
  const inner = [], outer = [];
  vs.forEach((y, j) => inner.push(point(east, y, grid[j].at(-1))));
  for (let i = us.length - 2; i >= 0; i--) inner.push(point(us[i], north, grid.at(-1)[i]));
  for (let j = vs.length - 2; j >= 0 && vs[j] > ys[j2]; j--) inner.push(point(west, vs[j], grid[j][0]));
  const k = vs.findLastIndex((y) => y <= ys[j2]), t = (ys[j2] - vs[k]) / (vs[k + 1] - vs[k]);
  inner.push(point(west, ys[j2], grid[k][0] * (1 - t) + grid[k + 1][0] * t));
  for (let j = j0; j <= j1 + 1; j++) outer.push(relief(i1 + 1, j));
  for (let i = i1; i >= i0 - 1; i--) outer.push(relief(i, j1 + 1));
  for (let j = j1; j >= j2; j--) outer.push(relief(i0 - 1, j));
  const from = (a, b) => Math.hypot(position[3 * a] - position[3 * b], position[3 * a + 2] - position[3 * b + 2]);
  // Take the shorter of the two diagonals each time.
  let i = 0, j = 0;
  while (i < inner.length - 1 || j < outer.length - 1)
    if (j === outer.length - 1 || (i < inner.length - 1 && from(inner[i + 1], outer[j]) <= from(inner[i], outer[j + 1])))
      index.push(inner[i], outer[j], inner[++i]);
    else index.push(inner[i], outer[j], outer[++j]);
  return { position, index, count: index.length / 3, bounds: [xs[i0 - 1], xs[i1 + 1], south, ys[j1 + 1]] };
}

// Squares of 20 m within reach of a building or a street.
function near(places, reach) {
  const size = 20, r = Math.ceil(reach / size), key = (i, j) => i * 100000 + j, seen = new Set(), within = new Set();
  for (const [x, y] of places) {
    const i = Math.floor(x / size), j = Math.floor(y / size);
    if (seen.has(key(i, j))) continue;
    seen.add(key(i, j));
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) if (a * a + b * b <= r * r) within.add(key(i + a, j + b));
  }
  return (x, y) => within.has(key(Math.floor(x / size), Math.floor(y / size)));
}

// Whether a place lies off the town's own surfaces, on the relief or on the slope of Beacon Hill.
export const offTown = ({ xs, ys }) => (x, y) =>
  x > xs.at(-1) || y > ys.at(-1) || y < ys[0] || (x < xs[0] && y > 304) || x < ACROSS;

// bed is the ground that the tide covers and the low land at the river, see flats/bed.js.
// point is Alki, whose ground is finer than the relief, see alki/ground.js. There one walks everywhere.
export function outland({ x: xs, y: ys, h }, slope, city, bed = null, point = null) {
  // The slope of Beacon Hill has many triangles. Sort them when someone goes there.
  let slopeAt;
  const edge = stitch({ x: xs, y: ys, h }, city), seam = onMesh(edge, edge.bounds), beside = rim(city);
  const places = city.inventory.filter((s) => s.parts).flatMap((s) => s.parts);
  for (const { points } of city.outskirts.roads)
    points.slice(1).forEach(([x, y], i) => {
      const [a, b] = points[i], n = Math.ceil(Math.hypot(x - a, y - b) / 20);
      for (let k = 0; k <= n; k++) places.push([a + ((x - a) * k) / n, b + ((y - b) * k) / n]);
    });
  const lake = lakeAt(city.lakes), close = near(places, 150);
  function height(x, y) {
    if (point?.inside(x, y)) return point.height(x, y);
    const [l, r, s, n] = slope.bounds;
    if (x > l && x <= r && y > s && y <= n) return (slopeAt ??= onMesh(slope, slope.bounds))(x, y);
    // Points on a line of the relief belong to the cell north or east of it.
    const i = bin(xs, x), j = bin(ys, y), w = xs.length, k = j * w + i;
    if (beside(xs[i + 1], ys[j + 1], xs[i], ys[j])) return seam(x, y);
    const z = (k, i, j) => Math.max(-8, h[k]) + SEA - (xs[i] ** 2 + ys[j] ** 2) / bend;
    if (Math.min(h[k], h[k + 1], h[k + w], h[k + w + 1]) < -500) return null;
    const a = (x - xs[i]) / (xs[i + 1] - xs[i]), b = (y - ys[j]) / (ys[j + 1] - ys[j]);
    return z(k, i, j) * (1 - Math.max(a, b)) + z(k + w + 1, i + 1, j + 1) * Math.min(a, b) +
      z(k + 1, i + 1, j) * Math.max(0, a - b) + z(k + w, i, j + 1) * Math.max(0, b - a);
  }
  return {
    bed,
    wet: (x, y) => lake(x, y) !== null,
    // The lines along which the relief bends.
    axes: { x: xs, y: ys },
    // Where the walk leaves the town's own surfaces. The wharves keep theirs.
    beyond: offTown(city),
    within: (x, y) => !!point?.inside(x, y) || close(x, y),
    // What lies under high water stays as the relief has it. Nothing is built by the ebb.
    height(x, y) {
      const z = height(x, y), low = bed?.(x, y) ?? null;
      return low !== null && low > SEA + 0.05 && (z === null || z < low) ? low : z;
    },
  };
}
