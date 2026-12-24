// The ground of the map, seen from above and lit from the upper left. The build draws it from
// the town of the walk: closely where the streets are, and roughly as far as the last suburb.
import { WALK } from "../time.js";

const SEA = -54.65;
export const parts = [
  { x: -5600, y: -5400, wide: 624, high: 568, step: 25 },
  { x: -1400, y: -3000, wide: 1000, high: 1400, step: 4 },
];

// A line of JSON with the parts, then one byte for every square, by rows from the upper left: 0 for
// water, else how light the ground is.
export function ground(world) {
  const sheets = world.sheets(WALK), planes = parts.map((part) => shade(part, heights(part, sheets, world.outer), world.outer));
  const line = new TextEncoder().encode(JSON.stringify(parts) + "\n"), all = new Uint8Array(planes.reduce((n, p) => n + p.length, line.length));
  all.set(line);
  planes.reduce((at, p) => (all.set(p, at), at + p.length), line.length);
  return all;
}

// The highest ground in the middle of every square, in metres above the sea.
function heights({ x: west, y: south, wide, high, step }, sheets, outer) {
  const z = new Float32Array(wide * high).fill(-Infinity), north = south + high * step;
  for (const { position: p, corners, runs } of sheets) for (const [n, from, to] of runs) {
    if (n) continue;
    for (let i = 3 * from; i < 3 * to; i += 3) {
      const [a, b, c] = [3 * corners[i], 3 * corners[i + 1], 3 * corners[i + 2]];
      const u = (k) => (p[k] - west) / step - 0.5, v = (k) => (north + p[k + 2]) / step - 0.5;
      const [ax, ay, bx, by, cx, cy] = [u(a), v(a), u(b), v(b), u(c), v(c)], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(area) < 1e-6) continue;
      const right = Math.min(wide - 1, Math.max(ax, bx, cx)), foot = Math.min(high - 1, Math.max(ay, by, cy));
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= foot; y++)
        for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= right; x++) {
          const s = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area, t = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area, r = 1 - s - t;
          if (s < -1e-6 || t < -1e-6 || r < -1e-6) continue;
          z[y * wide + x] = Math.max(z[y * wide + x], s * p[a + 1] + t * p[b + 1] + r * p[c + 1]);
        }
    }
  }
  const [low, last, bottom, top] = [outer.axes.x[0], outer.axes.x.at(-1), outer.axes.y[0], outer.axes.y.at(-1)];
  for (let k = 0; k < z.length; k++) {
    const x = west + ((k % wide) + 0.5) * step, y = north - (Math.floor(k / wide) + 0.5) * step;
    // Between the pieces of the ground the relief knows the height.
    if (z[k] === -Infinity && x > low && x < last && y > bottom && y < top && (outer.beyond(x, y) || x < -2500)) z[k] = outer.height(x, y) ?? -Infinity;
    z[k] += (x * x + y * y) / 14700000 - SEA;
  }
  return z;
}

function shade({ x: west, y: south, wide, high, step }, z, outer) {
  const north = south + high * step, out = new Uint8Array(wide * high);
  let h = z.map((v) => Math.max(0, v));
  // A weighted mean of nine squares, three times, takes the steps of the triangles away.
  for (let pass = 0; pass < 3; pass++) {
    const old = h;
    h = old.slice();
    for (let y = 1; y < high - 1; y++) for (let x = 1; x < wide - 1; x++) {
      const k = y * wide + x, row = (j) => old[j - 1] + 2 * old[j] + old[j + 1];
      h[k] = (row(k - wide) + 2 * row(k) + row(k + wide)) / 16;
    }
  }
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
    const k = y * wide + x, a = west + (x + 0.5) * step, b = north - (y + 0.5) * step;
    if (!(z[k] > 0.15) || outer.wet(a, b)) continue;
    const east = (h[y * wide + Math.min(wide - 1, x + 1)] - h[y * wide + Math.max(0, x - 1)]) / (2 * step);
    const down = (h[Math.min(high - 1, y + 1) * wide + x] - h[Math.max(0, y - 1) * wide + x]) / (2 * step);
    const light = Math.max(0.35, Math.min(1.05, 0.66 + 0.8 * (east + down))), tone = light * (0.62 + 0.38 * Math.min(1, h[k] / 110));
    // Steps of four are too small to see and pack much better.
    out[k] = Math.max(4, Math.min(252, 4 * Math.round(tone * 58)));
  }
  return out;
}
