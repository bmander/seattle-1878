// The ground of the map, seen from above with north up and lit from the upper left. The build draws
// it from the town of the walk: closely where the streets are, less so out to the suburbs and to Alki,
// and beyond them roughly, as far as the map can go.
import { gridUp } from "../coords.js";
import { within } from "../outskirts.js";
import { SEA } from "../later/ground/base.js";
import { WALK } from "../time.js";
import { pack } from "./pointing.js";

const { min, max, round, floor, ceil, hypot, abs } = Math;
// The least east and north of each part in metres from the origin of the walk, and its squares. Over
// `fade` metres at its edge the one below shows through, so that no seam is seen.
const parts = [
  { x: -40000, y: -40000, wide: 400, high: 400, step: 200, far: true },
  { x: -11000, y: -10500, wide: 1150, high: 1050, step: 20, fade: 1600 },
  { x: -8000, y: -6600, wide: 720, high: 580, step: 8, fade: 160 },
  { x: -2300, y: -3000, wide: 1125, high: 1375, step: 4, fade: 80 },
];
// Water gets lighter toward the shore over so many metres.
const GLOW = 260;
// Ground that far below the high tide comes out of the water at low tide. So far east of the origin
// there are only lakes.
const EBB = 3.3, LAKES = 3000;
// The relief has Lake Washington at 0.9 m, also where its shore in grades.json ends.
const LAKE = 1.05;

// A line of JSON with the parts, then the bytes of each in three planes, by rows from the upper left:
// how much of the square is land, how light it is, and how high the land is or how close the water
// lies to it. `outer` is the relief with the flats, `distant` that of the far country.
export function ground(sheets, outer, distant, lakes) {
  const planes = [];
  for (const [i, part] of parts.entries()) {
    const three = shade(part, heights(part, sheets, outer, distant), lakes);
    hide(part, parts.slice(i + 1), three);
    planes.push(...three);
  }
  return pack(parts.map(({ far, ...part }) => part), ...planes);
}

// What a closer part covers need not be in the file.
function hide({ x: west, y: south, wide, high, step }, closer, planes) {
  for (let k = 0; k < wide * high; k++) {
    const x = west + (k % wide) * step, y = south + (high - 1 - floor(k / wide)) * step;
    const covered = (c, rim = c.fade + 3 * step) => x > c.x + rim && y > c.y + rim && x < c.x + c.wide * c.step - rim && y < c.y + c.high * c.step - rim;
    if (closer.some((c) => covered(c))) for (const plane of planes) plane[k] = 0;
  }
}

// Two samples a side in every square, so that a coast has no steps.
const FINE = 2;
// The highest ground at every sample, in metres above the sea, and -Infinity where nobody knows it.
function heights({ x: west, y: south, wide: w, high: h, step: size, far }, sheets, outer, distant) {
  const wide = w * FINE, high = h * FINE, step = size / FINE, z = new Float32Array(wide * high).fill(-Infinity), north = south + high * step;
  const [ex, ey] = gridUp([1, 0]), [nx, ny] = gridUp([0, 1]);
  if (!far) for (const { position: p, corners, runs } of sheets) for (const [n, from, to] of runs) {
    if (n) continue;
    for (let i = 3 * from; i < 3 * to; i += 3) {
      const [a, b, c] = [3 * corners[i], 3 * corners[i + 1], 3 * corners[i + 2]];
      const u = (k) => (p[k] * ex - p[k + 2] * ey - west) / step - 0.5, v = (k) => (north - p[k] * nx + p[k + 2] * ny) / step - 0.5;
      const [ax, ay, bx, by, cx, cy] = [u(a), v(a), u(b), v(b), u(c), v(c)], area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (abs(area) < 1e-6) continue;
      const right = min(wide - 1, max(ax, bx, cx)), foot = min(high - 1, max(ay, by, cy));
      for (let y = max(0, ceil(min(ay, by, cy))); y <= foot; y++)
        for (let x = max(0, ceil(min(ax, bx, cx))); x <= right; x++) {
          const s = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / area, t = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / area, r = 1 - s - t;
          if (s < -1e-6 || t < -1e-6 || r < -1e-6) continue;
          z[y * wide + x] = max(z[y * wide + x], s * p[a + 1] + t * p[b + 1] + r * p[c + 1]);
        }
    }
  }
  const { x: xs, y: ys } = outer.axes, [low, last, bottom, top] = [xs[0], xs.at(-1), ys[0], ys.at(-1)];
  for (let k = 0; k < z.length; k++) {
    let [x, y] = gridUp([west + ((k % wide) + 0.5) * step, north - (floor(k / wide) + 0.5) * step]);
    if (!(x > low && x < last && y > bottom && y < top)) { z[k] = distant(x, y); continue; }
    // The outermost squares of the relief rise to meet the coarse one. The ground there is that beside them.
    [x, y] = [max(xs[1], min(xs.at(-2), x)), max(ys[1], min(ys.at(-2), y))];
    // Between the pieces of the ground the relief knows the height, and in the bay the flats do.
    if (z[k] === -Infinity && (far || outer.beyond(x, y) || x < -2500)) z[k] = outer.height(x, y) ?? -Infinity;
    // What the relief has under water there are piers and dredgings of today.
    if (!(z[k] > SEA)) z[k] = outer.bed(x, y) ?? z[k];
    z[k] += (x * x + y * y) / 14700000 - SEA;
  }
  return z;
}

// The metres from every square to the nearest one of the land, up to GLOW.
function shores(land, wide, high, step) {
  const d = Float32Array.from(land, (v) => (v > 0.5 ? 0 : GLOW)), side = step, slant = step * Math.SQRT2;
  const look = (k, x, y, way) => {
    const row = y + way >= 0 && y + way < high ? k + way * wide : -1;
    if (x + way >= 0 && x + way < wide) d[k] = min(d[k], d[k + way] + side);
    if (row < 0) return;
    d[k] = min(d[k], d[row] + side);
    if (x > 0) d[k] = min(d[k], d[row - 1] + slant);
    if (x < wide - 1) d[k] = min(d[k], d[row + 1] + slant);
  };
  for (let k = 0; k < d.length; k++) look(k, k % wide, floor(k / wide), -1);
  for (let k = d.length - 1; k >= 0; k--) look(k, k % wide, floor(k / wide), 1);
  return d;
}

function shade({ x: west, y: south, wide, high, step }, fine, lakes) {
  const north = south + high * step, n = wide * high, land = new Float32Array(n), bare = new Float32Array(n);
  let h = new Float32Array(n);
  const inLake = lakes.map(({ shore }) => within(shore));
  const reach = lakes.map(({ shore }) => { const [a, b] = [0, 1].map((k) => shore.map((p) => p[k])); return [min(...a), max(...a), min(...b), max(...b)]; });
  const wet = (e, u) => { const [x, y] = gridUp([e, u]); return inLake.some((f, i) => x > reach[i][0] && x < reach[i][1] && y > reach[i][2] && y < reach[i][3] && f(x, y)); };
  for (let k = 0; k < n; k++) {
    const i = k % wide, j = floor(k / wide);
    for (let b = 0; b < FINE; b++) for (let a = 0; a < FINE; a++) {
      const z = fine[(j * FINE + b) * wide * FINE + i * FINE + a];
      h[k] += max(0, z) / FINE ** 2;
      if (wet(west + (i + (a + 0.5) / FINE) * step, north - (j + (b + 0.5) / FINE) * step)) continue;
      const east = west + i * step > LAKES;
      if (z > (east ? LAKE : 0.1)) land[k] += 1 / FINE ** 2;
      else if (z > -EBB && z < -0.05 && !east) bare[k] += min(1, (z + EBB) / 1.2) / FINE ** 2;
    }
  }
  const off = shores(land, wide, high, step);
  // A weighted mean of nine squares, three times, takes the steps of the triangles away.
  for (let pass = step > 100 ? 2 : 0; pass < 3; pass++) {
    const old = h;
    h = old.slice();
    for (let y = 1; y < high - 1; y++) for (let x = 1; x < wide - 1; x++) {
      const k = y * wide + x, row = (j) => old[j - 1] + 2 * old[j] + old[j + 1];
      h[k] = (row(k - wide) + 2 * row(k) + row(k + wide)) / 16;
    }
  }
  const cover = new Uint8Array(n), light = new Uint8Array(n), kind = new Uint8Array(n);
  for (let y = 0; y < high; y++) for (let x = 0; x < wide; x++) {
    const k = y * wide + x;
    cover[k] = min(255, round(land[k] * 4) * 64);
    // The upper half of the last byte is for the flats, the lower for the light along the shore.
    if (land[k] < 1) kind[k] = 16 * round(15 * min(1, bare[k] / (1 - land[k]))) + round(15 * (1 - min(1, off[k] / GLOW)) ** 2);
    if (!land[k]) continue;
    const east = (h[y * wide + min(wide - 1, x + 1)] - h[y * wide + max(0, x - 1)]) / (2 * step);
    const down = (h[min(high - 1, y + 1) * wide + x] - h[max(0, y - 1) * wide + x]) / (2 * step);
    // Steps too small to see pack much better.
    light[k] = 5 * round(max(6, min(50, 32 + 42 * (east + down) / hypot(1, east, down))));
    if (land[k] === 1) kind[k] = min(255, 4 * round(h[k] / 4));
  }
  return [cover, light, kind];
}
