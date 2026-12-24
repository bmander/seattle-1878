import { UP, boiler, cross, hole, inner, shaft, stair, stile } from "./powerPlan.js";
import { LOWER, about, abs, boarding, both, chance, inside, piece } from "./powerWalls.js";
// Ways up and down: the stairs from the car floor to the engine room, the stile over the
// shaft, and a ladder at the back of the boilers.
const flat = (x, y, z) => [x, y, z];
// A tread hollowed by boots, that lies along x, from y0 to y1 with its nose at y1. put as in powerWalls.js.
function tread(b, put, [x0, x1], [y0, y1], z, { thick = 0.045, worn = 1, tone = 0.95 } = {}) {
  const n = 8, m = (x0 + x1) / 2, back = [], rows = Array.from({ length: n + 1 }, (_, k) => {
    const x = x0 + ((x1 - x0) * k) / n, foot = worn * (Math.exp(-(((x - m + 0.17) / 0.15) ** 2)) + 0.85 * Math.exp(-(((x - m - 0.18) / 0.16) ** 2))), dip = (q) => z - 0.009 * foot * (0.3 + 0.7 * q);
    back.push(foot);
    return [[y0, z - thick], [y0, dip(0)], [(y0 + y1) / 2, dip(0.5)], [y1 - 0.012, dip(0.95)], [y1, dip(1) - 0.012 - 0.004 * foot], [y1, z - thick]].map(([y, h]) => put(x, y, h));
  });
  const a = put(0, 0, 0), c = put(1, 0, 0);
  b.along = c.map((v, i) => v - a[i]);
  for (let k = 1; k <= n; k++) for (let i = 1; i < 6; i++) { b.shade = tone * (i === 1 || i === 5 ? 0.7 : 0.85 + 0.3 * back[k]); b.face("oak", rows[k - 1][i - 1], rows[k][i - 1], rows[k][i], rows[k - 1][i]); }
  b.shade = tone * 0.6;
  b.face("oak", rows[0][0], rows[n][0], rows[n][5], rows[0][5]);
  for (const r of [rows[0], rows[n]]) b.face("oak", ...r);
  b.along = null;
}
export function stairs() {
  const b = inside(4), n = stair.steps, [l0, l1] = stair.l, run = (l1 - l0) / n, rise = UP / n, k = rise / run;
  const [a, c] = [stair.s[0] + 0.045, stair.s[1] - 0.035], nose = (l) => k * (l - l0);
  const put = (x, y, z) => [x, -y, z]; // the nose looks south
  for (let i = 0; i < n - 1; i++) { const z = UP - (i + 1) * rise, l = l1 - (i + 1) * run; tread(b, put, [a, c], [-(l + run + 0.004), -(l - 0.028)], z, { tone: 0.8 + 0.2 * chance(i, 3) }); }
  for (let i = 0; i < n; i++) { const l = l1 - i * run; b.shade = 0.55 + 0.15 * chance(i, 5); piece(b, "board", flat, [a, c], [l, l + 0.018], [UP - (i + 1) * rise + (i === n - 1 ? 0 : 0.0), UP - i * rise - 0.044]); }
  // The strings, cut to the slope, and the board that closes the stairs from below.
  for (const s of [[stair.s[0], a], [c, stair.s[1] - 0.004]]) { b.along = [0, 1, k]; b.shade = 0.8; b.cut("oak", "s", s, [[l0 - 0.06, 0], [l0 + 0.32, 0], [l1, nose(l1) - 0.29], [l1, nose(l1) + 0.004], [l0 - 0.06, 0.075]], { bevel: 0.005 }); b.along = null; }
  boarding(b, (x, y, z) => [x, l0 + 0.3 + z, k * (z - 0.02) + y], [a, c], [0, l1 - l0 - 0.3], { way: -1, wide: 0.24, paint: "board", tone: 0.8 });
  // Below them a closet, for brooms and waste, with its own low door.
  const wall = (x, y, z) => [stair.s[0] - 0.02 - y, x, z], door = [6.75, 7.4, 0, 1.75], top = (l) => (l > l1 - 0.001 ? LOWER : nose(l) - 0.27);
  boarding(b, wall, [4.6, l1], [0, top], { cuts: [door], paint: "board", tone: 1.05, wide: 0.2 });
  boarding(b, wall, [l1, inner.l[1]], [0, LOWER], { paint: "board", tone: 1.05, wide: 0.2 });
  boarding(b, wall, [door[0] + 0.006, door[1] - 0.006], [0.02, door[3] - 0.006], { y: 0.006, paint: "board", tone: 0.85, wide: 0.13 });
  b.shade = 0.9; for (const z of [0.25, 0.95, 1.55]) piece(b, "board", wall, [door[0] + 0.03, door[1] - 0.03], [0.006, 0.026], about(z, 0.05));
  for (const z of [0.25, 1.55]) piece(b, "iron", wall, [door[0] - 0.09, door[0] + 0.3], [0.027, 0.032], about(z, 0.016));
  b.turned("porcelain", wall(door[1] - 0.06, 0.006, 1.0), wall(door[1] - 0.06, 0.06, 1.0), [[0, 0.01], [0.4, 0.011], [0.6, 0.024], [0.9, 0.022], [1, 0.01]], 12, 3);
  b.shade = 0.8; piece(b, "board", wall, [4.55, inner.l[1]], [0, 0.02], [0, 0.12]);
  // The hand rail up to a post at the top, and pickets on the string.
  const s = stair.s[0] + 0.022, foot = l0 + 0.62, high = 0.84;
  b.shade = 0.85;
  b.block("oak", about(s, 0.045), about(foot, 0.045), [0, nose(foot) + high + 0.16], 0.008); b.turned("oak", [s, foot, nose(foot) + high + 0.15], [s, foot, nose(foot) + high + 0.26], [[0, 0.03], [0.2, 0.05], [0.55, 0.055], [0.85, 0.035], [1, 0.005]], 16, 3);
  b.along = [0, 1, k]; b.shade = 1.05; b.cut("ash", "s", about(s, 0.032), [[foot, nose(foot) + high - 0.03], [foot, nose(foot) + high + 0.03], [l1 + 0.05, nose(l1 + 0.05) + high + 0.03], [l1 + 0.05, nose(l1 + 0.05) + high - 0.03]], { bevel: 0.012 }); b.along = null;
  for (let i = 1; i < n - 2; i += 1) { const l = l1 - (i + 0.5) * run; if (l > foot + 0.1) { b.shade = 0.75 + 0.2 * chance(i, 9); b.box("ash", about(s, 0.013), about(l, 0.013), [nose(l) + 0.03, nose(l) + high - 0.02]); } }
  // A second rail on the fire wall.
  b.shade = 1; b.pipe("ash", [[cross.fire[0] - 0.065, l0 + 0.1, nose(l0 + 0.1) + high], [cross.fire[0] - 0.065, l1 + 0.1, nose(l1 + 0.1) + high]], 0.022, { n: 10 });
  b.shade = 0.8; for (const l of [l0 + 0.4, l0 + 1.9, l1 - 0.3]) b.pipe("iron", [[cross.fire[0], l, nose(l) + high - 0.07], [cross.fire[0] - 0.065, l, nose(l) + high - 0.07], [cross.fire[0] - 0.065, l, nose(l) + high - 0.015]], 0.008, { bend: 0.03, n: 6 });

  // The rail round the hole above.
  const r = hole.s[0] - 0.04, [h0, h1] = [hole.l[0] - 0.05, hole.l[1] + 0.03];
  for (const [x, l] of [[r, h0], [r, (h0 + h1) / 2], [r, h1], [cross.fire[0] - 0.05, h0]]) { b.shade = 0.85; b.block("oak", about(x, 0.04), about(l, 0.04), [UP - 0.004, UP + 1.02], 0.008); b.block("oak", about(x, 0.052), about(l, 0.052), [UP + 1.02, UP + 1.055], 0.01); }
  b.shade = 1;
  b.block("ash", about(r, 0.032), [h0, h1], [UP + 0.9, UP + 0.95], 0.012); b.block("ash", [r, cross.fire[0]], about(h0, 0.032), [UP + 0.9, UP + 0.95], 0.012);
  b.shade = 0.85; b.block("ash", about(r, 0.014), [h0, h1], [UP + 0.44, UP + 0.53], 0.006); b.block("ash", [r, cross.fire[0]], about(h0, 0.014), [UP + 0.44, UP + 0.53], 0.006);
  piece(b, "board", flat, about(r, 0.012), [h0, h1], [UP, UP + 0.14]); piece(b, "board", flat, [r, cross.fire[0]], about(h0, 0.012), [UP, UP + 0.14]);
  return b;
}

// Up four steps, over the shaft, and down again.
export function overShaft() {
  const b = inside(5), { l: [l0, l1], s: [s0, s1], flat: [f0, f1], top } = stile, rise = top / 5, along = (way) => (x, y, z) => [y * way, x, z];
  for (const [end, edge, way] of [[s0, f0, -1], [s1, f1, 1]]) {
    const run = abs(edge - end) / 4;
    for (let i = 0; i < 4; i++) { const z = rise * (i + 1), a = end - way * i * run, c = end - way * (i + 1) * run; tread(b, along(way), [l0, l1], [c * way - 0.004, a * way + 0.02], z, { tone: 0.85 + 0.15 * chance(i, way), worn: 0.8 }); }
    for (const l of [l0 + 0.05, l1 - 0.05]) {
      const p = (i, z) => [end - way * i * run, z];
      b.along = [run, 0, way * -rise]; b.shade = 0.8;
      b.cut("ash", "l", about(l, 0.024), [p(0.06, 0), p(1.3, 0), p(4, top - 0.36), p(4, top - 0.05), ...[3, 2, 1].flatMap((i) => [p(i + 0.06, rise * (i + 1) - 0.046), p(i + 0.06, rise * i - 0.046)]), p(0.06, rise - 0.046)], { bevel: 0.004 });
      b.along = null;
      // The rail comes down to a post by the lowest step.
      const foot = end - way * 0.09, out = l < 0 ? -1 : 1, y = l + out * 0.035;
      b.shade = 0.9; b.block("ash", about(foot, 0.034), about(y, 0.034), [0, rise + 0.92], 0.008);
      b.along = [foot - edge, 0, rise - top]; b.cut("ash", "l", about(y, 0.03), [[edge, top + 0.9], [edge, top + 0.96], [foot + way * 0.05, rise + 0.94], [foot + way * 0.05, rise + 0.88]], { bevel: 0.01 }); b.along = null;
      b.shade = 0.8; b.box("iron", about(foot, 0.037), about(y, 0.037), [0.004, 0.07]);
    }
    const s = edge - way * 0.05;
    for (const l of [l0 + 0.015, l1 - 0.015]) { b.shade = 0.85; b.block("ash", about(s, 0.036), about(l, 0.034), [s > shaft.pit.s[0] && s < shaft.pit.s[1] ? shaft.pit.z : 0, top + 0.9], 0.008); }
    piece(b, "ash", flat, about(s, 0.025), [l0 + 0.05, l1 - 0.05], [top - 0.145, top - 0.05]);
  }
  // The planks of the platform lie along the shaft and clear it by a hand's breadth.
  const n = 4;
  for (let i = 0; i < n; i++) { const w = (f1 - f0) / n; tread(b, along(1), [l0, l1], [f0 + i * w, f0 + (i + 1) * w - 0.006], top, { tone: 0.8 + 0.25 * chance(i, 8) }); }
  for (const l of [l0 + 0.015, l1 - 0.015]) { b.shade = 0.8; piece(b, "ash", flat, [f0, f1], about(l, 0.022), [top - 0.13, top - 0.046]); b.shade = 1; b.block("ash", [f0 - 0.03, f1 + 0.03], about(l, 0.032), [top + 0.9, top + 0.96], 0.012); b.shade = 0.85; b.block("ash", [f0, f1], about(l, 0.012), [top + 0.42, top + 0.51], 0.005); piece(b, "ash", flat, [f0, f1], about(l, 0.012), [top, top + 0.1]); }
  b.shade = 0.7; b.studs("iron", Array.from({ length: 4 }, (_, i) => f0 + 0.06 + i * 0.27).flatMap((s) => both.flatMap((q) => [0, 0.14].map((d) => [s + d, q * 0.53, top - 0.001]))), [0, 0, 1], 0.007, 0.25);
  return b;
}
// Iron rungs at the back of the setting, to the top of the boilers and their valves.
export const LADDER = { s: boiler.settings[1].s[0] - 0.17, l: -6.88 };
export function ladder() {
  const b = inside(4), { s, l } = LADDER, top = boiler.top;
  for (const q of both) { b.shade = 0.85; const y = l + q * 0.2; b.pipe("iron", [[s, y, 0.0], [s, y, top + 0.85], [s + 0.55, y, top + 0.85], [s + 0.55, y, top]], 0.018, { bend: 0.22, n: 8 }); b.box("iron", about(s, 0.05), about(y, 0.05), [0, 0.012]); for (const z of [0.7, 2.6]) b.box("iron", [s, s + 0.18], about(y, 0.018), about(z, 0.005)); }
  for (let z = 0.3; z < top + 0.2; z += 0.3) { b.shade = 1.1; b.rod("worn", [s, l - 0.2, z], [s, l + 0.2, z], 0.011, 0.011, 7, 0); }
 
  return b;
}
