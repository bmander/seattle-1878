// Canoes of the Sound, afloat and drawn up on the beach, after Waterman and Coffin, Types of
// canoes on Puget Sound (1920), and Haeberlin and Gunther (1930). They tell of the great canoe
// with its high carved bow, the freight canoe of the Sound with an upright stem, and the small
// one for one hunter. All were black outside and red within, with a strip along the edge and
// thwarts tied in with withes of cedar. The lines of the hulls here are drawn by eye.
import { both, mix, spar, toned } from "./kit.js";

const { PI, abs, max, min, sin } = Math;
const rise = (x) => { const t = max(0, min(1, x)); return t * t * (3 - 2 * t); };

// s runs from the stern, as for ships, or from the middle where the canoe stands on land.
export function canoe(b, spec, fine) {
  const { long, beam, deep, bow = 0.4, aft = 0.15, reach = 0, thwarts = 3, draft = 0.16, rest = 0, load } = spec;
  const s0 = spec.floats ? 0 : -long / 2, lift = spec.floats ? -draft : rest, n = fine ? 22 : 10, m = fine ? 5 : 3;
  const wide = (x) => (beam / 2) * max(0, 1 - abs(2 * x - 1) ** 2.7) ** 0.85;
  const sheer = (x) => deep + 0.1 * deep * (2 * x - 1) ** 2 + bow * rise((x - 0.8) / 0.2) ** 1.4 + aft * rise((0.13 - x) / 0.13);
  const keel = (x) => deep * (0.08 * abs(2 * x - 1) ** 3 + 0.5 * rise((abs(2 * x - 1) - 0.86) / 0.14) ** 2);
  const point = (x, t, side, less = 0) => {
    const z = mix(keel(x), sheer(x), t ** 1.75), out = max(0, wide(x) - less) * sin((t * PI) / 2) ** 0.8;
    return [s0 + x * long + reach * rise((x - 0.82) / 0.18) ** 2 * t * t, side * out, lift + z + less * (1 - t)];
  };
  const xs = Array.from({ length: n + 1 }, (_, i) => i / n), ts = Array.from({ length: m + 1 }, (_, i) => i / m);
  for (const side of both) {
    b.surface("black", ts.map((t) => xs.map((x) => point(x, t, side))));
    b.surface("red", ts.map((t) => xs.map((x) => point(x, t, side, 0.035))));
    toned(b, 0.8, () => b.surface("ash", [0.035, -0.02].map((less) => xs.map((x) => { const p = point(x, 1, side, less); return [p[0], p[1], p[2] + 0.012]; }))));
  }
  for (let i = 0; i < thwarts; i++) {
    const x = mix(0.2, 0.76, thwarts > 1 ? i / (thwarts - 1) : 0.5), z = lift + sheer(x) - 0.1, y = wide(x) - 0.02;
    spar(b, "ash", [s0 + x * long, -y, z], [s0 + x * long, y, z], 0.035, 0.035, fine ? 6 : 4);
  }
  if (fine) {
    // Paddles, a bailer of bark, a mat to kneel on.
    for (const [x, side] of [[0.3, 1], [0.52, -1]]) {
      const z = lift + deep * 0.36, y = side * wide(x) * 0.42, a = s0 + x * long;
      spar(b, "ash", [a, y, z], [a + 1.05, y * 0.7, z + 0.12], 0.016, 0.016, 5);
      b.face("ash", [a - 0.5, y, z - 0.02], [a - 0.36, y - 0.07, z], [a, y - 0.05, z + 0.01], [a, y + 0.05, z + 0.01], [a - 0.36, y + 0.07, z]);
    }
    toned(b, 1.1, () => b.box("split", [s0 + 0.24 * long, s0 + 0.24 * long + 0.8], [-wide(0.27) * 0.5, wide(0.27) * 0.5], [lift + 0.13, lift + 0.17]));
    if (load === "mats") for (const [k, y] of [[0, -0.16], [1, 0.16], [2, 0]]) toned(b, 0.9 + 0.12 * k, () => b.turned("split", [s0 + 0.42 * long, y * beam, lift + 0.24 + (k === 2 ? 0.2 : 0)], [s0 + 0.42 * long + 1.9, y * beam, lift + 0.24 + (k === 2 ? 0.2 : 0)], [[0, 0], [0, 0.12], [1, 0.12], [1, 0]], 8));
  }
  // Out of the sun and off the sand, on two rests: a pair of posts with a piece across.
  if (rest > 0.1) for (const x of [0.24, 0.74]) {
    const z = lift + keel(x) - 0.03, a = s0 + x * long, y = beam * 0.6;
    spar(b, "bark", [a, -y - 0.12, z - 0.05], [a, y + 0.12, z - 0.05], 0.05, 0.05, 6);
    for (const side of both) spar(b, "bark", [a, side * y, -0.4], [a, side * y, z + 0.12], 0.05, 0.05, 5);
  }
}

// The log on which Seattle stood to speak to B. F. Shaw in 1850, "partly buried in the sand".
function log(b, { long, r }, fine) {
  spar(b, "ash", [-long / 2, 0, r * 0.2], [long / 2, 0, r * 0.3], r, r * 0.8, fine ? 12 : 7);
}

const great = { long: 11, beam: 1.65, deep: 0.62, bow: 0.62, aft: 0.34, reach: 0.75, thwarts: 5, draft: 0.2 };
const freight = { long: 6.8, beam: 1.2, deep: 0.5, bow: 0.2, aft: 0.12, reach: 0.12, thwarts: 3, draft: 0.15 };
const small = { long: 4.4, beam: 0.72, deep: 0.34, bow: 0.1, aft: 0.05, reach: 0.22, thwarts: 2, draft: 0.12 };
const look = "Waterman and Coffin, Types of canoes on Puget Sound, 1920";
const ashore = (o) => ({ draw: canoe, look, ...o, base: o.long * 0.5, far: 420, near: 30 });
export const afloat = {
  "canoe-great": { draw: canoe, look, ...great }, "canoe-freight": { draw: canoe, look, ...freight }, "canoe-small": { draw: canoe, look, ...small },
};
export const beached = {
  "beach-log": { draw: log, look: "B. F. Shaw, My First Reception in Seattle, 1904", long: 5.2, r: 0.38, base: 3, far: 300, near: 30 },
  "canoe-great-ashore": ashore(great), "canoe-freight-ashore": ashore(freight), "canoe-small-ashore": ashore(small) };
