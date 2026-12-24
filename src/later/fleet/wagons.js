// What stands at the kerb: drays, express and covered wagons, hacks and buggies,
// with their shafts or poles down. The farm wagon follows the one that cherry.py
// builds on the walk of 1878. s = 0 is the middle, z is up from the street.
import { randomSeries } from "../../evening.js";
import { both, mix, rope, spar, toned } from "./kit.js";

const { PI, cos, sin } = Math;
const order = (a, b) => (a < b ? [a, b] : [b, a]);
export function wheel(b, s, l, r, fine, paint = "red") {
  const n = fine ? 22 : 10, arms = fine ? (r > 0.5 ? 14 : 12) : 6, t = 0.028;
  const tyre = [[0, r], [1, r], [1, r - 0.07], [0, r - 0.07], [0, r]];
  b.turned(paint, [s, l - t, r], [s, l + t, r], tyre, n);
  b.turned("iron", [s, l - t - 0.002, r], [s, l + t + 0.002, r], [[0, r + 0.008], [1, r + 0.008]], n);
  b.turned("walnut", [s, l - 0.12, r], [s, l + 0.12, r], [[0, 0], [0, 0.06], [0.3, 0.085], [0.7, 0.085], [1, 0.05], [1, 0]], 8);
  for (let i = 0; i < arms; i++) { const a = (i * 2 * PI) / arms; b.turned(paint, [s, l, r], [s + (r - 0.05) * cos(a), l, r + (r - 0.05) * sin(a)], [[0, 0.026], [1, 0.02]], fine ? 4 : 3); }
}
function gear(b, o, fine) {
  const { front, back, r0, r1, track = 0.72, paint = "red" } = o;
  for (const [s, r] of [[back, r1], [front, r0]]) {
    for (const side of both) wheel(b, s, side * track, r, fine, paint);
    b.box("iron", [s - 0.035, s + 0.035], [-track, track], [r - 0.035, r + 0.035]);
  }
  spar(b, paint, [back, 0, r1], [front, 0, r0 + 0.03], 0.045, 0.045, 5);
  // A pole for two horses, or a pair of shafts for one, let down on the street.
  const z = r0 + 0.05;
  if (o.pole) {
    spar(b, "ash", [front, 0, z], [front + 3.2, 0, 0.06], 0.045, 0.035, 5);
    b.box("ash", [front + 0.55, front + 0.62], [-0.55, 0.55], [z - 0.12, z - 0.06]);
  } else for (const side of both) b.pipe("ash", [[front, side * 0.42, z], [front + 0.7, side * 0.32, z - 0.17], [front + 2.35, side * 0.28, 0.05]], 0.028, { n: 5, bend: 0.3 });
}
const ribbed = (b, paint, s0, s1, w, z0, rise, sag, fine, n = 5) => {
  const m = fine ? 9 : 6, rows = [];
  for (let i = 0; i <= n * 2; i++) { const k = i / (n * 2), low = i % 2 ? sag : 0; rows.push(Array.from({ length: m + 1 }, (_, j) => { const a = (PI * j) / m; return [mix(s0, s1, k), -w * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.6, z0 + (rise - low) * sin(a) ** 0.6]; })); }
  b.surface(paint, rows);
};
function sides(b, paint, s0, s1, w, z0, high, planks, random) {
  for (let i = 0; i < planks; i++) toned(b, 0.8 + 0.4 * random(), () => {
    const y = [z0 + (i * high) / planks, z0 + ((i + 1) * high) / planks - 0.012];
    for (const side of both) b.box(paint, [s0, s1], order(side * (w - 0.03), side * w), y);
    for (const [a, c] of [[s0, s0 + 0.03], [s1 - 0.03, s1]]) b.box(paint, [a, c], [-w, w], y);
  });
}
function wagon(b, o, fine, sign) {
  const h = o.box / 2, w = o.half ?? 0.62, z = o.floor ?? 0.98, random = randomSeries(o.seed ?? 4);
  gear(b, { front: h - 0.45, back: -h + 0.5, r0: 0.5, r1: 0.66, pole: true, ...o }, fine);
  for (const s of [h - 0.45, -h + 0.5]) b.box("walnut", [s - 0.06, s + 0.06], [-w, w], [z - 0.32, z - 0.04]);
  b.box("board", [-h, h], [-w, w], [z - 0.05, z]);
  sides(b, o.paint ?? "green", -h, h, w, z, o.high ?? 0.42, fine ? 3 : 1, random);
  if (fine) for (const side of both) for (const k of [-0.85, 0, 0.85]) b.box("walnut", [k * h - 0.03, k * h + 0.03], order(side * w, side * (w + 0.05)), [z - 0.1, z + (o.high ?? 0.42) + 0.06]);
  b.box("ash", [h - 0.75, h - 0.35], [-w - 0.04, w + 0.04], [z + (o.high ?? 0.42) + 0.12, z + (o.high ?? 0.42) + 0.17]);
  for (const side of both) for (const s of [h - 0.7, h - 0.4]) b.box("iron", [s - 0.02, s + 0.02], order(side * (w - 0.05), side * w), [z + (o.high ?? 0.42), z + (o.high ?? 0.42) + 0.12]);
  const load = o.load;
  if (load === "coal") b.surface("coal", Array.from({ length: 7 }, (_, i) => Array.from({ length: 5 }, (_, j) => [mix(-h + 0.05, h - 0.85, i / 6), mix(-w + 0.04, w - 0.04, j / 4), z + 0.3 + 0.32 * sin((PI * j) / 4) * sin((PI * (i + 1)) / 8) * (0.7 + 0.6 * random())])));
  else if (load === "sacks") for (let i = 0; i < 9; i++) toned(b, 0.7 + 0.5 * random(), () => { const s = -h + 0.35 + (i % 5) * 0.42, y = z + (i < 5 ? 0.17 : 0.45); b.turned("rope", [s, -w + 0.1, y], [s, w - 0.1, y], [[0, 0.03], [0.08, 0.15], [0.5, 0.19], [0.92, 0.15], [1, 0.03]], fine ? 8 : 5); });
  else if (load === "boxes") for (const [s, l, x, y, q] of [[-h + 0.4, -0.15, 0.6, 0.8, 0.5], [-0.25, 0.1, 0.7, 0.75, 0.62], [0.42, -0.2, 0.45, 0.6, 0.38], [-0.3, 0.1, 0.4, 0.4, 0.96]]) toned(b, 0.7 + 0.5 * random(), () => b.box("split", [s - x / 2, s + x / 2], [l - y / 2, l + y / 2], [z + (q > 0.9 ? 0.63 : 0), z + q]));
  if (o.cover) {
    ribbed(b, "cream", -h - 0.12, h + 0.25, w + 0.1, z + 0.72, 0.85, 0.04, fine);
    for (const side of both) for (const k of [-1, -0.33, 0.33, 1]) spar(b, "ash", [k * h, side * w, z], [k * h, side * (w + 0.09), z + 0.8], 0.02, 0.02, 4);
  }
}
// A dray: a long low floor between stakes, for barrels and cases.
function dray(b, o, fine) {
  const h = o.box / 2, w = 0.82, z = 0.86, random = randomSeries(o.seed ?? 11);
  gear(b, { front: h - 0.55, back: -h + 0.75, r0: 0.42, r1: 0.56, track: 0.93, pole: true, paint: "red" }, fine);
  for (const side of both) b.box("walnut", [-h, h], order(side * 0.45, side * 0.55), [z - 0.16, z - 0.05]);
  for (let i = 0; i < (fine ? 7 : 1); i++) toned(b, 0.8 + 0.4 * random(), () => { const n = fine ? 7 : 1, d = (2 * w) / n; b.along = "s"; b.box("board", [-h, h], [-w + i * d, -w + (i + 1) * d - 0.01], [z - 0.05, z]); b.along = null; });
  for (const side of both) for (const k of [-0.9, -0.3, 0.3]) b.box("ash", [k * h - 0.03, k * h + 0.03], order(side * (w - 0.05), side * w), [z, z + 0.62]);
  for (const side of both) spar(b, "ash", [-h * 0.9, side * (w - 0.02), z + 0.6], [h * 0.3, side * (w - 0.02), z + 0.6], 0.03, 0.03, 4);
  b.box("ash", [h - 0.45, h - 0.1], [-0.55, 0.55], [z + 0.55, z + 0.6]);
  for (const side of both) b.box("walnut", [h - 0.4, h - 0.15], order(side * 0.42, side * 0.48), [z, z + 0.55]);
  if (o.load === "barrels") for (let i = 0; i < 6; i++) {
    const s = -h + 0.45 + Math.floor(i / 2) * 0.72, l = i % 2 ? 0.38 : -0.38;
    toned(b, 0.8 + 0.4 * random(), () => b.turned("oak", [s, l, z], [s, l, z + 0.86], [[0, 0.24], [0.25, 0.295], [0.5, 0.31], [0.75, 0.295], [1, 0.24], [0.97, 0.22], [0.97, 0]], fine ? 14 : 8));
    if (fine) for (const k of [0.1, 0.32, 0.68, 0.9]) b.turned("iron", [s, l, z + 0.86 * k - 0.02], [s, l, z + 0.86 * k + 0.02], [[0, 0.275 + 0.04 * (1 - Math.abs(k - 0.5) * 2)], [1, 0.275 + 0.04 * (1 - Math.abs(k - 0.5) * 2)]], 14);
  }
  else if (o.load === "cases") for (const [s, l, x, y, q] of [[-1.3, 0, 0.9, 1.3, 0.7], [-0.35, -0.2, 0.75, 0.9, 0.55], [0.5, 0.1, 0.7, 1.1, 0.8]]) toned(b, 0.75 + 0.5 * random(), () => b.box("split", [s - x / 2, s + x / 2], [l - y / 2, l + y / 2], [z, z + q]));
}
// A hack: a closed carriage for four with a high seat for the driver.
function hack(b, o, fine) {
  gear(b, { front: 1.02, back: -0.98, r0: 0.46, r1: 0.6, track: 0.72, pole: true, paint: "wine" }, fine);
  const w = 0.6, body = [[-0.86, 1.15], [-0.62, 0.72], [-0.38, 0.56], [0.34, 0.56], [0.5, 0.82], [0.55, 1.2], [0.6, 1.98], [-0.72, 1.98], [-0.92, 1.4]];
  b.cut("black", "l", [-w, w], body, { bevel: fine ? 0.04 : 0 });
  for (const side of both) {
    const pane = (s0, s1, lit) => toned(b, lit ? 0.15 : 0.8, () => b.face(lit ? "lit" : "jacket", ...[[s0, 1.26], [s1, 1.26], [s1, 1.84], [s0, 1.84]].map(([s, z]) => [s, side * (w + 0.012), z])));
    pane(-0.22, 0.24, true);
    pane(-0.66, -0.32, false);
    b.stripe("wine", "l", side * (w + 0.01), side, [[-0.28, 0.6], [0.3, 0.6], [0.3, 1.9], [-0.28, 1.9]], 0.02);
    if (fine) { b.box("iron", [-0.18, 0.2], order(side * w, side * (w + 0.22)), [0.4, 0.43]); b.box("brass", [0.62, 0.74], order(side * (w - 0.02), side * (w + 0.12)), [1.35, 1.6]); toned(b, 0.3, () => b.box("lit", [0.74, 0.75], order(side * w, side * (w + 0.1)), [1.38, 1.57])); }
    for (const s of [-0.98, 1.02]) b.spring("iron", [s, side * 0.55, 0.72], 0.9, { leaves: fine ? 3 : 1, sag: 0.12 });
  }
  b.surface("black", [[-0.86, 0], [0.7, 0]].map(([s]) => Array.from({ length: 7 }, (_, j) => { const a = (PI * j) / 6; return [s, -(w + 0.05) * cos(a), 1.96 + 0.12 * sin(a)]; })));
  b.cut("black", "l", [-0.5, 0.5], [[0.5, 0.8], [1.5, 0.95], [1.62, 1.2], [1.56, 1.2], [1.42, 1.02], [0.98, 1.0], [0.98, 1.42], [0.56, 1.42]]);
  b.box("leather", [0.56, 1.02], [-0.5, 0.5], [1.42, 1.52]);
  b.box("leather", [0.55, 0.62], [-0.5, 0.5], [1.52, 1.82]);
}
function buggy(b, o, fine) {
  gear(b, { front: 0.72, back: -0.62, r0: 0.52, r1: 0.6, track: 0.7, paint: o.paint ?? "red" }, fine);
  for (const s of [-0.62, 0.72]) b.spring("iron", [s, 0, 0.78], 0.9, { leaves: fine ? 3 : 1, sag: 0.1 });
  b.box("black", [-0.82, 0.75], [-0.38, 0.38], [0.8, 1.02], "floor");
  b.box("leather", [-0.42, 0.06], [-0.44, 0.44], [1.02, 1.22]);
  b.face("black", [0.75, -0.38, 1.0], [0.75, 0.38, 1.0], [0.88, 0.38, 1.32], [0.88, -0.38, 1.32]);
  b.box("leather", [-0.5, -0.42], [-0.44, 0.44], [1.12, 1.65]);
  if (o.top !== false) {
    // The leather top on its bows.
    const w = 0.5, over = [[-0.62, 1.35], [-0.66, 2.0], [-0.45, 2.16], [0.2, 2.18], [0.48, 2.06]];
    b.surface("black", over.map(([s, z]) => [[s, -w, z], [s, 0, z + 0.05], [s, w, z]]));
    for (const side of both) { b.face("black", [-0.62, side * w, 1.35], [-0.12, side * w, 1.35], [-0.2, side * w, 2.15], [-0.66, side * w, 2.0]); for (const s of [0.18, 0.46]) rope(b, [-0.2, side * 0.45, 1.2], [s, side * w, 2.1], 0.012); }
  }
}
export const wagons = {
  wagon: { draw: wagon, look: "cherry.py, after the cart in photograph Q", long: 3.4, base: 2, beam: 1.7, box: 3 },
  "wagon-coal": { draw: wagon, look: "build typical", long: 3.4, base: 2, beam: 1.7, box: 3, load: "coal", paint: "walnut", high: 0.5 },
  "wagon-sacks": { draw: wagon, look: "build typical", long: 3.4, base: 2, beam: 1.7, box: 3, load: "sacks", paint: "claret", seed: 9 },
  "wagon-boxes": { draw: wagon, look: "UW boydBraas 95, an express wagon", long: 3.4, base: 2, beam: 1.7, box: 3, load: "boxes", paint: "green", seed: 21 },
  "wagon-covered": { draw: wagon, look: "UW boydBraas 4", long: 3.2, base: 1.9, beam: 1.7, box: 2.8, cover: true, paint: "green", floor: 1, seed: 14 },
  dray: { draw: dray, look: "build typical", long: 4.4, base: 2.8, beam: 2.1, box: 4.2, load: "barrels" },
  "dray-cases": { draw: dray, look: "build typical", long: 4.4, base: 2.8, beam: 2.1, box: 4.2, load: "cases", seed: 6 },
  hack: { draw: hack, look: "UW laroche 125, the hacks at the Northern Pacific freight house", long: 3.2, base: 2, beam: 1.6 },
  buggy: { draw: buggy, look: "UW laroche 125", long: 2.4, base: 1.35, beam: 1.6 },
  "buggy-open": { draw: buggy, look: "build typical", long: 2.4, base: 1.35, beam: 1.6, top: false, paint: "walnut" },
};
for (const spec of Object.values(wagons)) { spec.far = 300; spec.near = 32; spec.reach = 3; }
