// The ground that the tide covers and lays bare: the beach below the town, the mud flats at the mouth
// of the Duwamish with their channels, and the low land behind them with the river. Where all this
// lies is on the map of 1894, see seattle/tools/tideflats.py. How high it lies nobody measured there.
// The height of the waters is that of the tide tables, and the slopes between the lines of the map are
// an estimate, see docs/research/tides.md. Heights are in metres above the high tide of the town.
import { SEA } from "../tide.js";

const { max, min, floor, sin, round } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// The lines of the grid. They lie close along the town, and farther apart where only the flats are.
function lines(...parts) {
  const out = [parts[0][0]];
  for (const [, to, step] of parts) {
    const from = out.at(-1), n = round((to - from) / step);
    for (let i = 1; i <= n; i++) out.push(from + ((to - from) * i) / n);
  }
  return out;
}
export const XS = lines([-4760, -960, 14], [-960, -80, 8], [-80, 160, 24]);
export const YS = lines([-8960, -5600, 32], [-5600, -4000, 20], [-4000, -1480, 14], [-1480, 400, 8], [400, 1760, 20], [1760, 2720, 40]);

// Where the flats fall away into the deep bay, as the map has it, and before the town, where wharves
// and fill cover the line on the map, as the ships lay in the photographs.
const EDGE = [[-6000, -500], [-4000, -700], [-3480, -900], [-3080, -990], [-2680, -1120], [-2440, -1240], [-2000, -1330], [-1700, -1320], [-1480, -1200], [-1200, -1080], [-900, -1060], [-700, -1080], [-540, -1080], [-420, -1010], [-300, -930], [600, -900]];
export const edge = (x) => {
  const i = clamp(EDGE.findLastIndex(([a]) => a <= x), 0, EDGE.length - 2), [a, p] = EDGE[i], [b, q] = EDGE[i + 1];
  return p + ((q - p) * (x - a)) / (b - a);
};
// The mean of the lower low waters.
const LOW = -3.46;
const hash = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };
function noise(x, y) {
  const i = floor(x), j = floor(y), s = smooth(0, 1, x - i), t = smooth(0, 1, y - j);
  return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t;
}
// The height of the ground and how much of it is beach. off is the way to the high-water line, below
// zero on the land behind the flats, and channel and river are how far a place lies within them.
export function height(x, y, off, channel, river) {
  // The marsh stands a little above the highest waters, and the land rises slowly up the valley.
  if (off < 0) return [0.18 + 0.42 * smooth(0, 70, -off) + 0.00022 * max(0, -3200 - y) + 0.3 * (noise(x / 140, y / 120) - 0.5) * smooth(10, 90, -off), 0];
  // The beach falls as fast as the bank of the town does, and more gently before the mud.
  const s = edge(x) - y, flats = smooth(-250, 350, s), fall = 0.085 - 0.055 * flats;
  const beach = -0.12 - fall * min(off, 65) - (off > 65 ? 0.06 * (off - 65) : 0);
  // The mud rises from the lowest water to the foot of the marsh.
  const swells = 0.55 * (noise(x / 330, y / 240) - 0.5) + 0.24 * (noise(x / 95, y / 80) - 0.5);
  const mud = s > 0 ? LOW + 0.05 + (LOW + 0.55) * -1 * (s / (s + off)) ** 0.62 + swells * smooth(0, 250, s) * smooth(0, 200, off) : LOW - 0.045 * -s;
  let z = max(beach, min(mud, -0.3));
  // What stays white on the map had water at low tide. A narrow creek is not as deep as a wide one.
  if (channel > -10) z += min(0, -5 - z) * smooth(-10, 16, channel);
  if (river > 0) z = min(z, -0.5 - 5.5 * smooth(0, 14, river));
  return [max(z, -16), (1 - smooth(20, 75, off)) * (1 - 0.75 * flats)];
}

// ---- The file of the build: centimetres, each as what it differs from the one before, and the beach.
const WIDE = XS.length, HIGH = YS.length;
export function pack(heights, beach) {
  const n = WIDE * HIGH, out = new Uint8Array(3 * n);
  for (let k = 0, last = 0; k < n; k++) {
    const q = round(heights[k] * 100), d = q - last;
    last = q;
    out[k] = d, out[n + k] = d >> 8;
    out[2 * n + k] = round(255 * beach[k]);
  }
  return out;
}
export function unpack(bytes) {
  const n = WIDE * HIGH, heights = new Float32Array(n);
  if (bytes.length !== 3 * n) throw Error("Truncated flats");
  for (let k = 0, last = 0; k < n; k++) heights[k] = (last += ((bytes[k] | (bytes[n + k] << 8)) << 16) >> 16) / 100;
  return { heights, beach: bytes.subarray(2 * n) };
}
// Heights lower than this are of no use to anybody: there is no such tide.
export const DEEP = -6.2;
const bin = (a, v) => { let i = 0, j = a.length - 1; while (j - i > 1) { const m = (i + j) >> 1; if (a[m] <= v) i = m; else j = m; } return i; };
// The bottom at a place in the axes of the town, or null outside.
export const bedOf = ({ heights }) => (x, y) => {
  if (!(x >= XS[0] && x <= XS.at(-1) && y >= YS[0] && y <= YS.at(-1))) return null;
  const i = bin(XS, x), j = bin(YS, y), k = j * WIDE + i, s = (x - XS[i]) / (XS[i + 1] - XS[i]), t = (y - YS[j]) / (YS[j + 1] - YS[j]);
  return SEA + (heights[k] * (1 - s) + heights[k + 1] * s) * (1 - t) + (heights[k + WIDE] * (1 - s) + heights[k + WIDE + 1] * s) * t;
};
