import * as T from "three";
import { dial, needle } from "./drawings.js";
import { DECK, boiler as B } from "./millPlan.js";
import { millMaterial } from "./millPaint.js";
import { about, band, bench, both, fitter, globe, handWheel, oilCup, order, staves } from "./millParts.js";
import { arched, bar, disc, glowMaterial, rect } from "./workshop.js";
// The boiler of the mill in its brickwork, under the lean-to, with everything one needs
// to fire it. The front looks east. A tubular boiler set in brick, fired with slabs.
const { PI, cos, sin, min, max, abs, sqrt, hypot } = Math;
const { shell, setting, door, front, chimney } = B, l0 = shell.l, zc = shell.z, R = shell.r + 0.06; // R with the lagging on
const [S0, S1] = setting.s, [L0, L1] = setting.l, TOP = setting.z[1];
const HOLE = { l: about(l0, door.w / 2 + 0.06), z: [door.z - door.h / 2 - 0.06, door.z + door.h / 2 + 0.05], deep: 0.95 };
const flap = [front + 0.075, l0 - door.w / 2 - 0.055]; // the hinge of the fire door
const cord = [front + 0.42, l0 + 1.12, 0.34]; // the grip of the whistle cord
const PIECES = 120, EACH = 7.5; // slabs of the pile that are drawn, and what one weighs

// Bricks on a wall across one axis, laid as stretchers with a row of headers now and
// then. keep says which of them are there.
function bricks(sh, wall, [a0, a1], [z0, z1], keep = () => true) {
  const long = 0.212, high = 0.07, gap = 0.012, rows = Math.floor((z1 - z0) / (high + gap));
  for (let j = 0; j < rows; j++) {
    const header = j % 6 === 5, w = header ? long / 2 - 0.004 : long, z = z0 + 0.006 + j * ((z1 - z0) / rows);
    for (let a = a0 - (j % 2 ? w / 2 : 0); a < a1 - 0.02; a += w + gap) {
      const from = max(a0 + 0.004, a), to = min(a1 - 0.004, a + w);
      if (to - from < 0.03 || !keep((from + to) / 2, z + high / 2, from, to)) continue;
      const q = abs(sin(a * 127.1 + z * 311.7) * 43758.5) % 1, r = abs(sin(a * 269.5 + z * 183.3) * 24634.6) % 1;
      sh.shade = 0.62 + 0.75 * q * q + (q > 0.93 ? 0.3 : 0);
      wall(sh, from, to, z, z + high, 0.004 + 0.007 * r);
    }
  }
  sh.shade = 1;
}
// A brick with its five faces that show, on a wall at x along axis.
const laid = (axis, x, way) => (sh, a0, a1, z0, z1, d) => {
  const e = 0.004, p = (a, z, out) => (axis === "s" ? [x + way * out, a, z] : [a, x + way * out, z]), q = [[a0, z0], [a1, z0], [a1, z1], [a0, z1]], c = [[a0 + e, z0 + e], [a1 - e, z0 + e], [a1 - e, z1 - e], [a0 + e, z1 - e]];
  sh.face("brick", ...c.map(([a, z]) => p(a, z, d)));
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; sh.face("brick", p(...q[i], -0.002), p(...q[j], -0.002), p(...c[j], d), p(...c[i], d)); }
};

export function boilerHouse(kit) {
  const f = fitter(kit), { grab, put, later, place } = f, glowing = [];
  // --- From afar: brickwork round a fire hole, the back of the drum, dome and flue. ---
  let b = bench([0, 0, 0], 4);
  b.shade = 0.75;
  const back = S1 - HOLE.deep;
  b.box("brick", [S0, back], [L0, L1], [DECK, TOP]);
  b.box("brick", [back, S1], [L0, HOLE.l[0]], [DECK, TOP]).box("brick", [back, S1], [HOLE.l[1], L1], [DECK, TOP]);
  b.box("brick", [back, S1], HOLE.l, [HOLE.z[1], TOP]).box("brick", [back, S1], HOLE.l, [DECK, DECK + 0.1]);
  b.box("brick", [back, S1 - 0.12], HOLE.l, [DECK + 0.1, HOLE.z[0]]);
  b.shade = 1;
  // The lagging over the drum: strips of wood, whitewashed long ago, under iron bands.
  const half = Math.acos((TOP - 0.02 - zc) / R);
  staves(b, "board", [shell.s[0] + 0.05, shell.s[1] - 0.05], [l0, zc], R - 0.02, R, 19, [PI / 2 - half, PI / 2 + half]);
  for (const [s, w] of [[shell.s[0] + 0.05, -1], [shell.s[1] - 0.05, 1]]) b.cut("black", "s", order(s, s + w * 0.02), Array.from({ length: 21 }, (_, i) => { const a = PI / 2 - half + (2 * half * i) / 20; return [l0 + (R + 0.006) * cos(a), zc + (R + 0.006) * sin(a)]; }));
  const top = zc + R, ds = B.dome.s, dz = B.dome.z;
  b.turned("jacket", [ds, l0, top - 0.05], [ds, l0, dz], [[0, 0.36], [0.06, 0.33], [0.12, 0.29], [0.62, 0.285], [0.72, 0.275], [0.84, 0.22], [0.93, 0.13], [1, 0]], 36);
  for (const t of [0.13, 0.62]) b.turned("brass", [ds, l0, top - 0.05 + (dz - top + 0.05) * t - 0.012], [ds, l0, top - 0.05 + (dz - top + 0.05) * t + 0.012], [[0, 0.289], [0.2, 0.297], [0.8, 0.297], [1, 0.289]], 36);
  // The flue goes west into the chimney.
  const cs = chimney.s + 0.9, fl = [chimney.l, zc + 0.02];
  b.shade = 1.25;
  b.turned("iron", [S0 + 0.02, l0, fl[1]], [cs - 0.02, chimney.l, fl[1]], [[0, 0.46], [0.02, 0.4], [0.98, 0.4], [1, 0.46]], 36);
  b.shade = 1;
  for (const s of [S0 - 0.02, cs + 0.03]) b.cut("iron", "s", about(s, 0.02), disc(...fl, 0.5, 36), { bevel: 0.005 });
  // The iron front: a plate that rises over the drum.
  const high = TOP + 0.02, Ra = R + 0.09, a0 = Math.asin((high - zc) / Ra), plate = [[l0 - 1.36, DECK + 0.01], [l0 + 1.36, DECK + 0.01], [l0 + 1.36, high], ...Array.from({ length: 21 }, (_, i) => { const a = a0 + ((PI - 2 * a0) * i) / 20; return [l0 + Ra * cos(a), zc + Ra * sin(a)]; }), [l0 - 1.36, high]];
  const ashes = [-1, 1].map((w) => rect(...about(l0 + w * 0.2, 0.15), DECK + 0.16, DECK + 0.4)), mouth = rect(...HOLE.l, ...HOLE.z);
  const F0 = front - 0.005, F1 = front + 0.03;
  b.cut("black", "s", [F0, F1], plate, { holes: [mouth, ...ashes], bevel: 0.008 });
  put(b, "boiler");

  // --- The front in detail. ---
  later("boilerFront", () => {
    const c = bench([0, 0, 0], 4), E = [1, 0, 0];
    c.moulding("black", "s", F1, 1, plate, 0.045, 0.02);
    // Two doors before the tubes, hung like the wings of a cupboard.
    const tz = [-0.4, 0.4], tw = 0.53, round = arched(l0 - tw, l0 + tw, ...tz, tw * 0.985, 20);
    c.moulding("black", "s", F1, 1, round.map(([l, z], i) => [l0 + (l - l0) * 1.07, i < 2 ? z - 0.035 : zc + (z - zc) * 1.07]), 0.045, 0.026);
    for (const w of both) {
      const leaf = [[l0 + w * 0.006, tz[0]], [l0 + w * tw, tz[0]], ...round.slice(2).filter(([l]) => (l - l0) * w > 0.006).sort((p, q) => w * (q[0] - p[0]) || p[1] - q[1]), [l0 + w * 0.006, tz[1]]];
      c.shade = 1.35;
      c.cut("iron", "s", [F1, F1 + 0.022], leaf, { bevel: 0.005 });
      c.shade = 1;
      for (const z of [-0.2, 0.16]) {
        c.cut("iron", "s", [F1 + 0.02, F1 + 0.034], [[l0 + w * 0.09, z - 0.012], [l0 + w * (tw + 0.02), z - 0.026], [l0 + w * (tw + 0.02), z + 0.026], [l0 + w * 0.09, z + 0.012]], { bevel: 0.004 });
        c.studs("worn", [0.13, 0.27, 0.42].map((l) => [F1 + 0.034, l0 + w * l, z]), E, 0.011, 0.8);
        c.rod("worn", [F1 + 0.03, l0 + w * (tw + 0.035), z - 0.05], [F1 + 0.03, l0 + w * (tw + 0.035), z + 0.05], 0.016, 0.016, 10).ball("worn", [F1 + 0.03, l0 + w * (tw + 0.035), z + 0.055], 0.017, 6);
      }
    }
    // A latch across both, and rivets along the plate.
    c.cut("worn", "s", [F1 + 0.026, F1 + 0.04], bar([l0 - 0.1, -0.02], [l0 + 0.1, -0.02], 0.017), { bevel: 0.003 }).studs("worn", [[F1 + 0.04, l0 - 0.085, -0.02]], E, 0.015, 0.9).rod("worn", [F1 + 0.03, l0 + 0.07, -0.02], [F1 + 0.1, l0 + 0.07, -0.02], 0.007, 0.007, 8).ball("worn", [F1 + 0.105, l0 + 0.07, -0.02], 0.016, 7);
    const rivets = [];
    for (let l = -1.31; l < 1.32; l += 0.119) { rivets.push([F1, l0 + l, DECK + 0.075]); if (abs(l) > 0.86) rivets.push([F1, l0 + l, high - 0.07]); }
    for (let z = DECK + 0.19; z < high - 0.1; z += 0.119) for (const w of both) rivets.push([F1, l0 + w * 1.293, z]);
    for (let i = 0; i <= 18; i++) { const a = a0 + 0.1 + ((PI - 2 * a0 - 0.2) * i) / 18; rivets.push([F1, l0 + (Ra - 0.068) * cos(a), zc + (Ra - 0.068) * sin(a)]); }
    c.studs("black", rivets, E, 0.013, 0.6);
    // Pilasters, cast, with a little capital.
    for (const w of both) {
      const l = l0 + w * 1.08;
      c.block("black", [F1, F1 + 0.035], about(l, 0.085), [DECK + 0.02, high - 0.14], 0.01).block("black", [F1, F1 + 0.055], about(l, 0.11), [DECK + 0.01, DECK + 0.12], 0.012).block("black", [F1, F1 + 0.05], about(l, 0.105), [high - 0.2, high - 0.14], 0.012);
      for (const d of [-0.04, 0, 0.04]) c.rod("black", [F1 + 0.035, l + d, DECK + 0.17], [F1 + 0.035, l + d, high - 0.25], 0.012, 0.012, 8);
    }
    // The maker's cartouche, without a name: nobody knows it.
    const cz = -0.528;
    c.cut("black", "s", [F1, F1 + 0.016], disc(0, 0, 0.21, 36, 0.3).map(([x, y]) => [l0 + x, cz + y]), { bevel: 0.006 });
    c.moulding("brass", "s", F1 + 0.015, 1, disc(0, 0, 0.198, 36, 0.28).map(([x, y]) => [l0 + x, cz + y]), 0.012, 0.007);
    for (const x of [-0.115, 0, 0.115]) c.cut("brass", "s", [F1 + 0.015, F1 + 0.022], Array.from({ length: 10 }, (_, i) => { const r = (i % 2 ? 0.4 : 1) * (x ? 0.022 : 0.034), a = PI / 2 + (i * PI) / 5; return [l0 + x + r * cos(a), cz + r * sin(a)]; }), { bevel: 0.002 });
    // The frame of the fire door with its hinges, a shelf and the ash doors.
    c.cut("iron", "s", [F1, F1 + 0.03], rect(HOLE.l[0] - 0.075, HOLE.l[1] + 0.075, HOLE.z[0] - 0.05, HOLE.z[1] + 0.05, 0.05), { holes: [rect(...about(l0, door.w / 2), door.z - door.h / 2, door.z + door.h / 2, 0.04)], bevel: 0.007 });
    c.studs("worn", [HOLE.z[0] - 0.018, HOLE.z[1] + 0.018].flatMap((z) => [-0.36, -0.12, 0.12, 0.36].map((l) => [F1 + 0.03, l0 + l * 0.98, z])), E, 0.012, 0.8);
    for (const z of [-0.12, 0.12]) c.block("iron", [F1, flap[0] + 0.012], about(flap[1], 0.024), about(door.z + z, 0.028), 0.005);
    c.rod("worn", [flap[0], flap[1], door.z - 0.19], [flap[0], flap[1], door.z + 0.19], 0.01, 0.01, 10);
    c.block("iron", [F1 + 0.01, F1 + 0.035], [l0 + door.w / 2 + 0.03, l0 + door.w / 2 + 0.05], about(door.z, 0.06), 0.004);
    c.block("iron", [F1, F1 + 0.2], about(l0, 0.44), [HOLE.z[0] - 0.115, HOLE.z[0] - 0.09], 0.006);
    for (const w of both) c.pipe("iron", [[F1, l0 + w * 0.32, HOLE.z[0] - 0.24], [F1 + 0.14, l0 + w * 0.32, HOLE.z[0] - 0.115]], 0.011);
    for (const w of both) {
      const l = about(l0 + w * 0.2, 0.17), z = [DECK + 0.14, DECK + 0.42];
      // One of them stands ajar, for the draught.
      c.block("iron", [F1, F1 + 0.018], l, w > 0 ? z : [z[0], z[0] + 0.16], 0.005);
      for (const x of [0.055, 0.105]) c.studs("soot", [-0.09, -0.03, 0.03, 0.09].map((d) => [F1 + 0.018, l0 + w * 0.2 + d, z[0] + x]), E, 0.014, 0.08);
      c.rod("worn", [F1 + 0.018, l0 + w * 0.2, z[0] + 0.14], [F1 + 0.06, l0 + w * 0.2, z[0] + 0.14], 0.007, 0.007, 8).ball("worn", [F1 + 0.062, l0 + w * 0.2, z[0] + 0.14], 0.014, 7);
    }
    // Water column with the glass between its guards, and three gauge cocks beside it.
    const [gs, gl, gz] = B.glass, col = gl + 0.1;
    c.turned("black", [gs - 0.03, col, gz - 0.27], [gs - 0.03, col, gz + 0.27], [[0, 0.02], [0.03, 0.035], [0.08, 0.035], [0.1, 0.05], [0.9, 0.05], [0.92, 0.035], [0.97, 0.035], [1, 0.02]], 20, 1);
    c.pipe("copper", [[F1 - 0.05, col + 0.02, gz - 0.33], [gs - 0.03, col, gz - 0.33], [gs - 0.03, col, gz - 0.26]], 0.017, { bend: 0.04 });
    c.pipe("copper", [[S1 - 0.3, l0 + 0.45, zc + 0.6], [S1 - 0.3, l0 + 0.45, zc + 0.86], [gs - 0.03, col, zc + 0.86], [gs - 0.03, col, gz + 0.26]], 0.017, { bend: 0.09 });
    c.box("cream", [gs - 0.053, gs - 0.05], about(gl, 0.02), about(gz, 0.155));
    c.pipe("brass", [[gs - 0.03, gl, gz - 0.21], [gs - 0.03, gl, gz - 0.4], [gs - 0.02, gl, -0.72]], 0.006);
    c.turned("copper", [gs + 0.02, col + 0.12, gz - 0.27], [gs + 0.02, col + 0.12, gz - 0.21], [[0, 0.008], [0.4, 0.03], [1, 0.045], [1, 0.042], [0.5, 0.026]], 14).pipe("copper", [[gs + 0.02, col + 0.12, gz - 0.27], [gs + 0.0, col + 0.12, -0.72]], 0.008);
    // The siphon of the gauge.
    const [ps, pl, pz] = B.gauge;
    c.pipe("copper", [[F0 - 0.02, pl, pz + 0.02], [F0 + 0.06, pl, pz + 0.02], [ps - 0.03, pl, pz]], 0.011, { bend: 0.03 });
    c.block("black", [F0, F1 + 0.02], about(pl, 0.1), about(pz, 0.09), 0.01);
    return c;
  });
  later("boilerTop", () => {
    const c = bench([0, 0, 0], 6);
    for (const s of [45.35, 46.55, 48.05, 49.1]) band(c, "iron", s, [l0, zc], R, 0.045, 0.005);
    c.shade = 1;
    // Buckstaves hold the brickwork, tied over the top and under the fire.
    for (const s of [45.15, 46.6, 48.05, 49.5]) {
      for (const w of both) {
        const l = w > 0 ? L1 : L0;
        c.block("iron", about(s, 0.065), order(l, l + w * 0.022), [DECK + 0.02, TOP + 0.2], 0.006).block("iron", about(s, 0.012), order(l + w * 0.02, l + w * 0.085), [DECK + 0.02, TOP + 0.2], 0.005);
        for (const z of [DECK + 0.22, TOP + 0.13]) c.block("iron", about(s, 0.05), order(l + w * 0.02, l + w * 0.1), about(z, 0.045), 0.006).studs("worn", [[s, l + w * 0.1, z]], [0, w, 0], 0.028, 0.9);
      }
      // Over the drum the rod goes round it.
      c.pipe("worn", [[s, L0 - 0.13, TOP + 0.13], [s, l0 - 1.05, TOP + 0.13], [s, l0 - 0.3, top + 0.07], [s, l0 + 0.3, top + 0.07], [s, l0 + 1.05, TOP + 0.13], [s, L1 + 0.13, TOP + 0.13]], 0.013, { bend: 0.4, n: 9 });
    }
    // The whistle on its stand pipe.
    const [ws, wl, wz] = B.whistle;
    c.turned("iron", [ws, wl, top - 0.03], [ws, wl, top + 0.05], [[0, 0.1], [0.5, 0.1], [0.55, 0.06], [1, 0.045]], 20, 3).rod("brass", [ws, wl, top + 0.04], [ws, wl, wz - 0.14], 0.03, 0.03, 16);
    c.turned("brass", [ws, wl, wz - 0.16], [ws, wl, wz + 0.02], [[0, 0.03], [0.1, 0.055], [0.4, 0.055], [0.5, 0.032], [0.7, 0.032], [0.8, 0.075], [0.97, 0.085], [1, 0.07]], 24, 3);
    c.turned("brass", [ws, wl, wz + 0.05], [ws, wl, wz + 0.34], [[0, 0.079], [0, 0.084], [0.9, 0.084], [0.96, 0.07], [0.98, 0.03], [1, 0.03]], 28, 3).turned("brass", [ws, wl, wz + 0.34], [ws, wl, wz + 0.41], [[0, 0.02], [0.4, 0.024], [0.6, 0.012], [1, 0.004]], 14, 3).rod("brass", [ws, wl, wz], [ws, wl, wz + 0.1], 0.012, 0.012, 10);
    // The safety valve on its branch, near the front where the fireman hears it.
    const vs = 49.25;
    c.turned("iron", [vs, l0, top - 0.03], [vs, l0, top + 0.28], [[0, 0.13], [0.1, 0.13], [0.12, 0.085], [0.6, 0.075], [0.62, 0.12], [0.75, 0.12], [0.76, 0.08], [1, 0.08]], 24, 3).circle("worn", [vs, l0, top + 0.205], [0, 0, 1], 0.1, 8, 0.012);
    c.turned("brass", [vs, l0, top + 0.28], [vs, l0, top + 0.36], [[0, 0.075], [0.3, 0.085], [0.8, 0.07], [1, 0.05]], 24, 3);
    for (const x of [-0.12, 0.46]) c.cut("iron", "l", about(l0 + x, 0.014), [[vs - 0.03, top + 0.26], [vs + 0.03, top + 0.26], [vs + 0.022, top + (x < 0 ? 0.45 : 0.62)], [vs - 0.022, top + (x < 0 ? 0.45 : 0.62)]], { bevel: 0.003 });
    c.pipe("iron", [[vs, l0 + 0.06, top + 0.24], [vs, l0 + 0.46, top + 0.27]], 0.013);
    // Dome bolts, a man-hole cover, and the main stop valve on the dome.
    c.circle("worn", [ds, l0, top - 0.005], [0, 0, 1], 0.325, 16, 0.014, 0.9);
    c.turned("iron", [47.95, l0, top - 0.02], [47.95, l0, top + 0.045], [[0, 0.2], [0.6, 0.2], [0.62, 0.17], [1, 0.16]], 24, 3).circle("worn", [47.95, l0, top + 0.02], [0, 0, 1], 0.185, 10, 0.011);
    // Tubes and doors of the flue: a ring of rivets, and an axle for its damper.
    const p = S0 - 0.27;
    for (const s of [S0 - 0.09, p + 0.09]) c.circle("iron", [s, chimney.l, fl[1]], [1, 0, 0], 0.4, 1, 0.001);
    c.rod("worn", [p, chimney.l - 0.5, fl[1]], [p, chimney.l + 0.5, fl[1]], 0.014, 0.014, 10);
    for (let i = 0; i < 18; i++) { const a = (i * PI) / 9; for (const s of [S0 - 0.07, cs + 0.09]) c.studs("iron", [[s, chimney.l + 0.4 * cos(a), fl[1] + 0.4 * sin(a)]], [0, cos(a), sin(a)], 0.011, 0.7); }
    return c;
  });
  later("bricksSides", () => {
    const c = bench([0, 0, 0], 4), skin = 0.003;
    c.shade = 0.85;
    c.box("mortar", [S0, S1], [L0 - skin, L0], [DECK, TOP]).box("mortar", [S0, S1], [L1, L1 + skin], [DECK, TOP]).box("mortar", [S0 - skin, S0], [L0, L1], [DECK, TOP]);
    const run = [DECK, TOP];
    for (const [l, w] of [[L0, -1], [L1, 1]]) bricks(c, laid("l", l + w * skin, w), [S0, S1], run);
    bricks(c, laid("s", S0 - skin, -1), [L0, L1], run, (l, z) => hypot(l - fl[0], z - fl[1]) > 0.5);
    return c;
  });
  later("bricksFront", () => {
    const c = bench([0, 0, 0], 4);
    for (const w of both) { const l = order(l0 + w * 1.37, w > 0 ? L1 : L0); c.shade = 0.85; c.box("mortar", [S1, S1 + 0.003], l, [DECK, TOP]); bricks(c, laid("s", S1 + 0.003, 1), l, [DECK, TOP]); }
    // The top: a course laid flat, sooty and full of ash. Then the arch of the drum.
    c.shade = 0.55;
    const cover = sqrt(R * R - (TOP - zc) ** 2);
    for (const [a, z] of [[L0, l0 - cover], [l0 + cover, L1]]) for (let s = S0; s < S1 - 0.1; s += 0.118) for (let l = a, j = Math.round(s / 0.118) % 2; l < z - 0.04; l += 0.224) {
      const q = abs(sin(s * 91.3 + l * 47.7) * 43758.5) % 1, u = l - (j ? 0.112 : 0);
      c.shade = 0.35 + 0.4 * q;
      if (min(z, u + 0.212) - max(a, u) > 0.03) c.box("brick", [s + 0.004, s + 0.11], [max(a, u) + 0.003, min(z, u + 0.212)], [TOP - 0.004, TOP + 0.005 + 0.004 * q]);
    }
    c.shade = 1;
    // Inside the fire hole: fire brick, grate bars and the bridge wall.
    const h = HOLE;
    c.shade = 0.5;
    c.box("brick", [back, back + 0.02], h.l, [h.z[0], h.z[1]]).box("soot", [back, S1], h.l, [h.z[1] - 0.004, h.z[1]]);
    for (const w of both) c.box("brick", [back, S1], order(w < 0 ? h.l[0] : h.l[1], (w < 0 ? h.l[0] : h.l[1]) - w * 0.012), h.z);
    c.shade = 1;
    for (let l = h.l[0] + 0.03; l < h.l[1]; l += 0.055) c.box("iron", [back, F0], about(l, 0.012), [h.z[0] - 0.03, h.z[0] + 0.006]);
    return c;
  });

  // --- Fire: a bed of glowing wood, with charred slabs on it, and its light below. ---
  const bed = (s0, s1, l, zAt, power = 1) => {
    const n = 14, m = 16, pos = [], uv = [], q = (i, j) => { const x = i / n, y = j / m, s = s0 + (s1 - s0) * x, b = l[0] + (l[1] - l[0]) * y; pos.push(s, zAt(x, y), -b); uv.push(y * 2.4, x * 2); };
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [a, c] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) q(i + a, j + c);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, glowMaterial([1.6, 0.42, 0.06]));
    kit.group.add(mesh);
    glowing.push([mesh.material.uniforms, power]);
    return mesh;
  };
  const rough = (x, y) => 0.02 * sin(x * 23 + y * 9) + 0.022 * sin(y * 31 - x * 13);
  bed(back + 0.03, S1 - 0.03, HOLE.l, (x, y) => HOLE.z[0] + 0.05 + 0.2 * (1 - x) ** 0.7 + rough(x, y));
  // Flames against the back, and what falls through the grate.
  const flames = bed(back + 0.05, back + 0.08, HOLE.l, (x, y) => HOLE.z[0] + 0.22 + x * 0.2, 0.9);
  bed(back + 0.1, S1 - 0.14, HOLE.l, (x, y) => DECK + 0.12 + 0.05 * rough(x, y), 0.35);
  b = bench([0, 0, 0], 2);
  for (let i = 0; i < 9; i++) {
    const s = back + 0.14 + 0.075 * i, l = l0 + 0.2 * sin(i * 2.3), z = HOLE.z[0] + 0.125 + 0.17 * (1 - i / 9), a = 0.9 * sin(i * 5.1), h = 0.1 + 0.05 * abs(sin(i * 4)), r = 0.018 + 0.012 * abs(sin(i * 3.3)), up = 0.035 * sin(i * 2.9);
    b.shade = 0.7 + 1.1 * abs(sin(i * 7));
    b.turned(i % 3 ? "soot" : "dust", [s - h * sin(a), l - h * cos(a), z - up], [s + h * sin(a), l + h * cos(a), z + up], [[0, 0], [0, r * 0.7], [0.2, r], [0.45, r * 0.8], [0.7, r * 1.05], [1, r * 0.6], [1, 0]], 7);
  }
  let seed = 7;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const x = chance(), y = 0.04 + 0.92 * chance(); b.lump(i % 4 ? "soot" : "dust", [back + 0.05 + (S1 - back - 0.1) * x, HOLE.l[0] + (HOLE.l[1] - HOLE.l[0]) * y, HOLE.z[0] + 0.055 + 0.2 * (1 - x) ** 0.7 + rough(x, y)], 0.012 + 0.022 * chance(), chance); }
  const charred = put(b, "charred");
  f.fine.push(charred, flames);

  // --- What the fireman takes hold of. ---
  const dz2 = door.h / 2 + 0.03, d0 = l0 - door.w / 2 - 0.03, d1 = l0 + door.w / 2 + 0.03;
  b = bench([...flap, door.z], 4);
  b.shade = 1.25;
  b.cut("iron", "s", [F1 + 0.032, F1 + 0.054], rect(d0, d1, door.z - dz2, door.z + dz2, 0.045), { holes: Array.from({ length: 7 }, (_, i) => disc(l0 - 0.12 + i * 0.04, door.z - 0.145, 0.0105, 8)), bevel: 0.007 });
  b.moulding("iron", "s", F1 + 0.054, 1, rect(d0 + 0.02, d1 - 0.02, door.z - dz2 + 0.02, door.z + dz2 - 0.02, 0.035), 0.022, 0.009);
  b.shade = 1;
  for (const z of [-0.12, 0.12]) {
    b.cut("iron", "s", [F1 + 0.05, F1 + 0.068], [[flap[1], door.z + z - 0.024], [d1 - 0.16, door.z + z - 0.012], [d1 - 0.16, door.z + z + 0.012], [flap[1], door.z + z + 0.024]], { bevel: 0.004 });
    b.rod("iron", [...flap, door.z + z - 0.032], [...flap, door.z + z + 0.032], 0.02, 0.02, 12).studs("worn", [0.1, 0.24, 0.38].map((l) => [F1 + 0.068, d0 + l, door.z + z]), [1, 0, 0], 0.011, 0.8);
  }
  // A latch with a coil of wire for a handle that stays cool, and a plate behind that takes the heat.
  b.cut("worn", "s", [F1 + 0.054, F1 + 0.066], bar([d1 - 0.19, door.z], [d1 + 0.05, door.z], 0.015, 0.012), { bevel: 0.003 });
  b.pipe("steel", [[F1 + 0.062, d1 - 0.05, door.z], [F1 + 0.115, d1 - 0.05, door.z], [F1 + 0.115, d1 - 0.05, door.z - 0.13]], 0.007, { bend: 0.025, n: 8 });
  for (let i = 0; i < 9; i++) b.ring("steel", [F1 + 0.115, d1 - 0.05, door.z - 0.025 - i * 0.0115], [0, 0, 1], 0.012, 0.0035, 10, 5);
  b.block("soot", [F1 + 0.005, F1 + 0.02], [d0 + 0.05, d1 - 0.05], about(door.z, door.h / 2 - 0.015), 0.006);
  for (const [l, z] of [[-0.2, -0.13], [0.2, -0.13], [-0.2, 0.13], [0.2, 0.13]]) b.rod("soot", [F1 + 0.01, l0 + l, door.z + z], [F1 + 0.036, l0 + l, door.z + z], 0.008, 0.008, 6);
  const leaf = put(b, "fireDoor");
  grab("door", leaf, [F1 + 0.07, l0, door.z], [0.14, door.w + 0.12, door.h + 0.08]);

  // The pile, piece by piece from below: slabs with their bark, and edgings.
  const [p0, p1] = B.pile.s, [q0, q1] = B.pile.l, ends = [0];
  b = bench([0, 0, 0], 6);
  for (let i = 0, z = DECK + 0.01, j = 0, row = 7; i < PIECES; i++) {
    const h = (k) => abs(sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1, long = 1.35 + 0.55 * h(1), m = p0 + 0.15 + long / 2 + h(2) * (p1 - p0 - 0.25 - long);
    const y = q0 + 0.09 + ((q1 - q0 - 0.18) * (j + 0.5 * ((row % 2) ? 1 : 0.6))) / row + 0.02 * (h(3) - 0.5), w = 0.045 + 0.035 * h(4), t = 0.03 + 0.022 * h(5), up = z + 0.012 * h(6), lean = 0.05 * (h(7) - 0.5), roll = (h(8) - 0.5) * 0.5;
    b.shade = 0.75 + 0.45 * h(9);
    // A slab is flat where it was sawn and round where the bark is.
    const bark = h(10) > 0.35, out = bark ? Array.from({ length: 6 }, (_, k) => { const a = (k * PI) / 5; return [w * cos(a), t * 1.35 * sin(a)]; }) : [[-w * 0.6, 0], [w * 0.6, 0], [w * 0.6, t], [-w * 0.6, t]];
    const side = (s, d) => out.map(([a, c]) => [s, y + d + a * cos(roll) - c * sin(roll), up + a * sin(roll) + c * cos(roll) + 0.012]), A = side(m - long / 2, -lean * long), Z = side(m + long / 2, lean * long);
    b.face("split", ...A).face("split", ...Z);
    out.forEach((_, k) => { const n = (k + 1) % out.length; b.face(bark && k < 5 ? "bark" : "split", A[k], Z[k], Z[n], A[n]); });
    ends.push(b.count);
    if (++j >= row) { j = 0; z += 0.052; row = row === 7 ? 6 : 7; }
  }
  b.shade = 1;
  const pile = put(b, "fuel");
  grab("fuel", pile, [(p0 + p1) / 2, (q0 + q1) / 2, DECK + 0.42], [p1 - p0, q1 - q0 + 0.1, 0.86]);

  // The damper: a chain over two wheels, a ring at one end and a weight at the other.
  const cl = l0 - 1.1, ck = front + 0.2, cz = -0.32, cw = cl - 0.24;
  b = bench([ck, cl, cz], 5);
  const chain = (sh, s, l, from, to) => { for (let z = from, i = 0; z < to; z += 0.026, i++) sh.ring("worn", [s, l, z], i % 2 ? [1, 0, 0] : [0, 1, 0], 0.011, 0.0036, 8, 4); };
  chain(b, ck, cl, cz + 0.06, 0.98);
  b.ring("worn", [ck, cl, cz], [1, 0, 0], 0.05, 0.009, 24, 8);
  const ring = put(b, "damperPull");
  grab("damper", ring, [ck, cl, cz + 0.12], [0.16, 0.2, 0.5]);
  b = bench([ck, cw, 0.1], 5);
  chain(b, ck, cw, 0.42, 0.98);
  b.turned("iron", [ck, cw, 0.16], [ck, cw, 0.42], [[0, 0.03], [0.05, 0.05], [0.8, 0.05], [0.88, 0.03], [0.95, 0.012], [1, 0.012]], 18, 1);
  const weight = put(b, "damperWeight");
  const flat = S0 - 0.27, crank = [flat, chimney.l - 0.5, fl[1]];
  b = bench(crank, 5);
  b.cut("iron", "l", about(crank[1] - 0.015, 0.008), bar([flat, fl[1]], [flat, fl[1] + 0.36], 0.028, 0.018), { bevel: 0.003 });
  const flue = put(b, "damperArm");
  later("damperWork", () => {
    const c = bench([0, 0, 0], 5), z = 1.0;
    for (const l of [cl, cw]) c.ring("iron", [ck - 0.045, l, z], [0, 1, 0], 0.045, 0.012, 18, 6).rod("iron", [ck - 0.045, l - 0.03, z], [ck - 0.045, l + 0.03, z], 0.012, 0.012, 8);
    c.block("iron", [front, ck], about((cl + cw) / 2, 0.2), [z + 0.05, z + 0.075], 0.005).block("iron", [front - 0.01, front + 0.015], about((cl + cw) / 2, 0.05), [TOP - 0.3, z + 0.07], 0.005);
    // Along the setting to the flue, held up by two eyes.
    for (const s of [48.8, 46.4]) c.rod("iron", [s, cl, TOP - 0.02], [s, cl, z + 0.03], 0.011, 0.011, 8).ring("iron", [s, cl, z + 0.05], [1, 0, 0], 0.024, 0.006, 12, 5);
    c.pipe("worn", [[ck - 0.045, cl, z + 0.05], [flat + 0.05, cl, z + 0.05]], 0.006, { n: 6 });
    c.pipe("worn", [[flat + 0.05, cl, z + 0.05], [flat, chimney.l - 0.52, fl[1] + 0.36]], 0.006, { n: 6 });
    // Poker, hoe and shovel lean on the bricks beside the front.
    const w = front + 0.02, sl = [l0 + 1.5, l0 + 1.62, l0 + 1.76];
    c.pipe("worn", [[w + 0.5, sl[0], DECK + 0.02], [w + 0.07, sl[0] - 0.05, 0.36]], 0.011).ring("worn", [w + 0.055, sl[0] - 0.052, 0.41], [0, 1, 0], 0.045, 0.01, 18, 6);
    c.pipe("worn", [[w + 0.44, sl[1], DECK + 0.05], [w + 0.07, sl[1] - 0.03, 0.4]], 0.011).block("worn", [w + 0.4, w + 0.5], about(sl[1], 0.1), [DECK + 0.01, DECK + 0.05], 0.006);
    c.pipe("ash", [[w + 0.36, sl[2], DECK + 0.32], [w + 0.1, sl[2], -0.6]], 0.017).pipe("ash", [[w + 0.095, sl[2] - 0.06, -0.57], [w + 0.095, sl[2] + 0.06, -0.57]], 0.015);
    c.surface("worn", [0, 0.3, 0.7, 1].map((k) => [-1, -0.8, 0, 0.8, 1].map((x) => [w + 0.44 - k * 0.1 - (abs(x) === 1 ? 0.03 : 0), sl[2] + x * 0.12 * (1 - 0.1 * k), DECK + 0.015 + k * 0.33])));
    // Iron plates before the fire, on the wharf.
    c.box("worn", [front + 0.06, front + 1.15], about(l0, 0.8), [DECK, DECK + 0.012]);
    c.studs("iron", both.flatMap((x) => [0.12, 1.09].map((s) => [front + s, l0 + x * 0.74, DECK + 0.012])), [0, 0, 1], 0.014, 0.4);
    return c;
  });

  // Needle and water.
  const [ps, pl, pz] = B.gauge, G = 0.15;
  kit.label(dial(80), [ps + 0.006, pl, pz], [0, 1, 0], [0, 0, 1], 2 * G, 2 * G);
  b = bench([ps + 0.012, pl, pz], 6);
  b.face("soot", [ps + 0.012, pl - 0.0055, pz - 0.035], [ps + 0.012, pl + 0.0055, pz - 0.035], [ps + 0.012, pl, pz + G * 0.8]);
  b.turned("soot", [ps + 0.006, pl, pz], [ps + 0.017, pl, pz], [[0, 0.012], [1, 0.009]], 12, 3);
  const hand = put(b, "gaugeHand"), [gs, gl, gz] = B.glass;
  b = bench([ps, pl, pz], 5);
  b.turned("brass", [ps - 0.075, pl, pz], [ps + 0.018, pl, pz], [[0, 0], [0, G * 0.9], [0.2, G + 0.01], [0.82, G + 0.012], [0.9, G + 0.026], [1, G + 0.017], [1, G - 0.002], [0.86, G - 0.004]], 40).circle("brass", [ps + 0.012, pl, pz], [1, 0, 0], G + 0.014, 8, 0.006, 0.8);
  grab("gauge", put(b, "gaugeCase"), B.gauge, [0.12, 0.34, 0.34]);
  b = bench([gs - 0.03, gl, gz - 0.155], 6);
  b.rod("water", [gs - 0.03, gl, gz - 0.155], [gs - 0.03, gl, gz + 0.155], 0.0095, 0.0095, 12);
  const water = put(b, "water");
  // The mounts of the glass with their guards, and the three gauge cocks.
  const col = gl + 0.1;
  b = bench([gs, gl, gz], 5);
  for (const w of both) {
    const z = gz + w * 0.19;
    b.turned("brass", [gs - 0.03, col - 0.03, z], [gs - 0.03, gl - 0.016, z], [[0, 0.026], [0.2, 0.026], [0.26, 0.014], [0.6, 0.014], [0.66, 0.022], [1, 0.02]], 12, 3).turned("brass", [gs - 0.03, gl, z - 0.03], [gs - 0.03, gl, z + 0.03], [[0, 0.014], [0.3, 0.021], [0.7, 0.021], [1, 0.014]], 6, 1);
    b.rod("steel", [gs - 0.02, gl, z], [gs + 0.03, gl, z], 0.006).ball("walnut", [gs + 0.036, gl, z], 0.014, 7);
    for (const x of [-0.022, 0.022]) if (w > 0) b.rod("brass", [gs - 0.01, gl + x, gz - 0.19], [gs - 0.01, gl + x, gz + 0.19], 0.0035, 0.0035, 6);
  }
  const mounts = put(b, "glassMounts");
  b = bench([gs, col, gz], 5);
  for (const j of [0, 1, 2]) {
    const z = gz - 0.13 + 0.13 * j, l = col + 0.045;
    b.turned("brass", [gs - 0.03, l, z], [gs - 0.03, l + 0.09, z], [[0, 0.018], [0.15, 0.018], [0.22, 0.011], [0.6, 0.011], [0.66, 0.018], [0.95, 0.018], [1, 0.01]], 10, 3).pipe("brass", [[gs - 0.03, l + 0.07, z], [gs + 0.005, l + 0.075, z], [gs + 0.02, l + 0.075, z - 0.035]], 0.0075, { bend: 0.02, n: 8 });
    b.turned("walnut", [gs - 0.03, l + 0.09, z], [gs - 0.03, l + 0.13, z], [[0, 0.01], [0.3, 0.019], [0.8, 0.019], [1, 0.012]], 10, 3);
  }
  const cocks = put(b, "gaugeCocks");
  grab("glass", mounts, [gs, gl - 0.005, gz], [0.12, 0.13, 0.44]);
  grab("tryCocks", cocks, [gs, gl + 0.22, gz], [0.12, 0.17, 0.42]);
  f.jobs.push(() => {
    const c = bench([0, 0, 0]);
    c.rod("white", [gs - 0.03, gl, gz - 0.17], [gs - 0.03, gl, gz + 0.17], 0.0135, 0.0135, 14, 0);
    const tube = put(c, "glassTube", undefined, millMaterial(kit.uniforms, null, 1, true));
    tube.renderOrder = 1;
    f.fine.push(tube);
  });

  // The lever of the safety valve lies on its stem, with a ball to hold it down.
  const vs = 49.25, vz = top + 0.4;
  b = bench([vs, l0 - 0.12, vz], 7);
  b.cut("steel", "s", about(vs, 0.009), bar([l0 - 0.12, vz], [l0 + 0.62, vz], 0.02, 0.013), { bevel: 0.003 });
  b.turned("iron", [vs, l0 + 0.53, vz - 0.2], [vs, l0 + 0.53, vz - 0.02], [[0, 0.03], [0.12, 0.07], [0.4, 0.082], [0.7, 0.07], [0.86, 0.03], [0.9, 0.012], [1, 0.012]], 22, 1).ring("iron", [vs, l0 + 0.53, vz], [0, 1, 0], 0.022, 0.006, 12, 5);
  b.rod("steel", [vs, l0, vz - 0.05], [vs, l0, vz], 0.012, 0.012, 10);
  const safety = put(b, "safety");
  // Lever of the whistle, and the two cords.
  const [ws, wl, wz] = B.whistle;
  b = bench([ws + 0.03, wl, wz - 0.09], 6);
  b.cut("brass", "l", about(wl, 0.006), bar([ws + 0.03, wz - 0.09], [ws + 0.24, wz - 0.06], 0.015, 0.011), { bevel: 0.002 });
  const trill = put(b, "whistleLever"), eye = [ws + 0.24, wl, wz + 0.62];
  const [fs, fz, fh] = cord;
  later("cordFront", () => {
    const c = bench([0, 0, 0], 6), high = wz + 0.62;
    c.pipe("rope", [[ws + 0.24, wl, wz - 0.06], eye, [fs - 0.02, fz, high + 0.02], [fs, fz, high], [fs, fz, fh + 0.5]], 0.0055, { bend: 0.03, n: 6 });
    // Eyes hang from the roof of the lean-to on wires.
    for (const p of [eye, [fs, fz, high + 0.02], [48.3, (wl + fz) / 2, high + 0.02]]) c.ring("iron", p, [1, 0, 0], 0.024, 0.006, 12, 5).rod("iron", [p[0], p[1], p[2] + 0.024], [p[0], p[1], 3.87 + (p[1] + 6.4) * 0.274], 0.004, 0.004, 6);
    return c;
  });
  b = bench([fs, fz, fh], 6);
  b.rod("rope", [fs, fz, fh + 0.1], [fs, fz, fh + 0.56], 0.0065, 0.0065, 7).ball("rope", [fs, fz, fh + 0.13], 0.014, 6).turned("ash", [fs, fz, fh - 0.03], [fs, fz, fh + 0.1], [[0, 0.013], [0.15, 0.02], [0.5, 0.022], [0.85, 0.018], [1, 0.01]], 14, 1);
  const pull = put(b, "whistlePullFire");
  grab("whistle", pull, [fs, fz, fh + 0.14], [0.14, 0.14, 0.46]);

  // What the plug leaves when it melts: made when it happens.
  let mess = null, out = 0;
  const drown = () => {
    const c = bench([0, 0, 0], 5), g = DECK + 0.0135, e = [front + 0.1, l0];
    let n = 23;
    const chance = () => (n = (n * 16807) % 2147483647) / 2147483647;
    // Water ran out under the door over the plates and the wharf, and took the ash along.
    const pool = (paint, s, l, a, w, z, shade) => { c.shade = shade; c.face(paint, ...Array.from({ length: 26 }, (_, i) => { const q = (i * 2 * PI) / 26, r = 1 + 0.13 * sin(q * 3 + l) + 0.09 * sin(q * 5 + s) + 0.05 * sin(q * 8); return [max(front + 0.055, s + a * r * cos(q)), l + w * r * sin(q), z]; })); };
    pool("soot", e[0] + 0.52, e[1] - 0.05, 0.66, 0.72, g, 1);
    pool("dust", e[0] + 0.34, e[1] + 0.02, 0.46, 0.52, g + 0.0015, 0.45);
    pool("soot", e[0] + 0.24, e[1] - 0.1, 0.27, 0.36, g + 0.003, 1.4);
    c.shade = 1;
    // A bank of it below the door, wet and grey.
    const bank = (x, y) => max(0, 1 - x) ** 1.4 * max(0, 1 - y * y) * (0.17 + 0.035 * sin(x * 13 + y * 9) + 0.025 * sin(y * 17));
    c.shade = 0.6;
    c.surface("dust", Array.from({ length: 11 }, (_, i) => Array.from({ length: 17 }, (_, j) => { const x = i / 10, y = j / 8 - 1; return [front + 0.055 + 0.42 * x, l0 + 0.4 * y * (1 - 0.25 * x), g + 0.003 + bank(x, y)]; })));
    c.shade = 1;
    for (let i = 0; i < 46; i++) { const x = chance() ** 1.5, y = 2 * chance() - 1; c.lump(i % 3 ? "soot" : "dust", [front + 0.08 + 0.95 * x, l0 + 0.6 * y * (0.6 + 0.5 * x), g + 0.006 + bank(x * 2, y)], 0.01 + 0.022 * chance(), chance); }
    // Half burnt slabs that came out with the water.
    for (const [s, l, w, long] of [[0.3, -0.16, 0.5, 0.42], [0.42, 0.22, -0.7, 0.34], [0.72, 0.02, 1.2, 0.27]]) c.turned("soot", [front + s, l0 + l, g + 0.045], [front + s + long * cos(w), l0 + l + long * sin(w), g + 0.03], [[0, 0], [0, 0.022], [0.3, 0.035], [0.7, 0.03], [1, 0.015], [1, 0]], 7);
    // The sill is streaked where it ran over.
    for (let i = 0; i < 7; i++) { const l = l0 - 0.27 + 0.09 * i, w = 0.012 + 0.014 * chance(); c.shade = 0.5 + 0.4 * chance(); c.face("dust", [F1 + 0.034, l - w, HOLE.z[0] - 0.045], [F1 + 0.034, l + w, HOLE.z[0] - 0.045], [F1 + 0.034, l + w * 0.4, DECK + 0.1 + 0.1 * chance()], [F1 + 0.034, l - w * 0.4, DECK + 0.1]); }
    mess = put(c, "wetAsh");
    f.fine.push(mess);
  };
  const donkey = feedPump(f);
  // Where the main pipe leaves the dome.
  const lights = place([front + 0.3, l0, door.z + 0.12]);
  let level = 0.5;
  return {
    f, places: {
      safety: place([vs, l0, vz + 0.05]), whistle: place([ws, wl, wz + 0.2]), firedoor: place([front + 0.05, l0, door.z]), pump: place(B.pump.at).setY(DECK + 0.55),
    },
    show(mill, time, dt, ease) {
      const { boiler, ctl } = mill, dead = mill.wrecked?.where === "boiler";
      if (dead && !mess) drown();
      if (mess && dead !== !!out) mess.visible = dead;
      out = dead ? 1 : 0;
      const glow = dead ? 0 : boiler.fire?.glow ?? 0;
      leaf.rotation.y += ((dead ? -2.25 : ctl.door ? -1.95 : 0) - leaf.rotation.y) * ease;
      // One hinge gave way, and it hangs askew.
      leaf.rotation.z = dead ? -0.075 : 0;
      const wide = min(1, abs(leaf.rotation.y) / 1.2), pull1 = 0.26 * (ctl.damper ? 1 : 0);
      ring.position.y += (cz - pull1 - ring.position.y) * ease * 0.7;
      weight.position.y = 0.1 + cz - ring.position.y;
      flue.rotation.z = 0.55 - ((cz - ring.position.y) / 0.26) * 1.1;
      const kg = boiler.pile ?? 0, shown = kg <= 0 ? 0 : max(1, min(PIECES, Math.round(kg / EACH)));
      if (pile.geometry.drawRange.count !== ends[shown]) pile.geometry.setDrawRange(0, ends[shown]);
      hand.rotation.x = -needle(boiler.pressure);
      const shake = mill.busy ? 0.008 * sin(time * 9) + 0.007 * sin(time * 13.7) : 0;
      level = min(1, max(0.001, (boiler.water ?? 0) + shake));
      water.scale.y = level;
      const blown = boiler.popped ? 0.03 + 0.012 * sin(time * 47) : 0;
      safety.rotation.x += (blown - safety.rotation.x) * ease;
      const blow = ctl.whistle ? 1 : 0;
      pull.position.y += (fh - 0.07 * blow - pull.position.y) * ease;
      trill.rotation.z += (0.3 * max(blow, boiler.whistle ?? 0) - trill.rotation.z) * ease;
      donkey(boiler, ctl, ease);
      // The fire shows through the open door and a little below the grate.
      for (const [uniforms, k] of glowing) { uniforms.power.value = max(0.012, glow * 0.7 * k); uniforms.time.value = time; }
      kit.uniforms.firePower.value = glow * (0.02 + 0.34 * wide) * (0.9 + 0.12 * sin(time * 8.1) + 0.1 * sin(time * 21));
      kit.uniforms.fire.value.copy(lights).applyMatrix4(kit.group.matrixWorld);
    },
  };
}

// A donkey pump: a small steam cylinder and a plunger on one bed, with a fly wheel.
function feedPump(f) {
  const { put, grab, later } = f, [ps, pl] = B.pump.at, z0 = DECK, z = z0 + 0.52, arm = 0.055, w = ps + 0.02, wl = pl + 0.2;
  const sc = [ps - 0.42, ps - 0.2], pc = [ps + 0.24, ps + 0.42];
  let b = bench([0, 0, 0], 5);
  for (const l of [-0.13, 0.13]) b.block("board", about(ps, 0.52), about(pl + l, 0.09), [z0, z0 + 0.26], 0.012);
  b.cut("green", "z", [z0 + 0.26, z0 + 0.32], rect(ps - 0.48, ps + 0.48, pl - 0.13, pl + 0.13, 0.03), { bevel: 0.01 });
  b.turned("iron", [sc[0], pl, z], [sc[1], pl, z], [[0, 0], [0, 0.085], [0.1, 0.1], [0.16, 0.1], [0.18, 0.082], [0.82, 0.082], [0.84, 0.1], [0.92, 0.1], [1, 0.085], [1, 0]], 26);
  band(b, "brass", (sc[0] + sc[1]) / 2, [pl, z], 0.083, 0.02, 0.003);
  b.block("green", [sc[0] + 0.03, sc[1] - 0.03], about(pl, 0.05), [z + 0.07, z + 0.17], 0.008);
  b.turned("green", [pc[0], pl, z], [pc[1], pl, z], [[0, 0], [0, 0.055], [0.25, 0.055], [0.3, 0.068], [0.9, 0.068], [1, 0.05], [1, 0]], 24);
  b.turned("copper", [pc[1] - 0.05, pl, z + 0.05], [pc[1] - 0.05, pl, z + 0.36], [[0, 0.03], [0.15, 0.03], [0.2, 0.055], [0.7, 0.06], [0.9, 0.04], [1, 0]], 22);
  for (const s of [sc[0] + 0.06, sc[1] - 0.05, pc[0] + 0.05, pc[1] - 0.03]) b.block("green", about(s, 0.02), about(pl, 0.075), [z0 + 0.31, z - 0.05], 0.006);
  for (const l of [pl - 0.07, wl - 0.055]) b.block("green", about(w, 0.03), about(l, 0.016), [z0 + 0.31, z + 0.03], 0.006).turned("brass", [w, l - 0.024, z], [w, l + 0.024, z], [[0, 0.034], [1, 0.034]], 16, 1);
  const body = put(b, "pump");
  // Crank shaft with the wheel, and the yoke that slides on its pin.
  b = bench([w, pl, z], 6);
  b.rod("steel", [w, pl - 0.09, z], [w, pl - 0.012, z], 0.016, 0.016, 14).rod("steel", [w, pl + 0.012, z], [w, wl + 0.03, z], 0.016, 0.016, 14).rod("steel", [w + arm, pl - 0.03, z], [w + arm, pl + 0.03, z], 0.013, 0.013, 12);
  for (const k of both) b.cut("steel", "l", about(pl + k * 0.024, 0.007), bar([w, z], [w + arm, z], 0.03, 0.022), { bevel: 0.002 });
  b.turned("claret", [w, wl - 0.024, z], [w, wl + 0.024, z], [[0, 0.165], [0, 0.198], [0.1, 0.2], [0.9, 0.2], [1, 0.198], [1, 0.165], [0, 0.165]], 40).turned("claret", [w, wl - 0.03, z], [w, wl + 0.03, z], [[0, 0.036], [1, 0.036]], 14, 1);
  for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; b.rod("claret", [w + 0.03 * cos(a), wl, z + 0.03 * sin(a)], [w + 0.17 * cos(a), wl, z + 0.17 * sin(a)], 0.012, 0.009, 8); }
  const wheel = put(b, "pumpWheel");
  b = bench([w, pl, z], 6);
  b.cut("steel", "l", about(pl, 0.012), rect(w - 0.036, w + 0.036, z - 0.088, z + 0.088, 0.02), { holes: [rect(w - 0.016, w + 0.016, z - 0.07, z + 0.07, 0.014)], bevel: 0.003 });
  b.rod("steel", [sc[1] - 0.06, pl, z], [w - 0.034, pl, z], 0.012, 0.012, 12).rod("steel", [w + 0.034, pl, z], [pc[0] + 0.07, pl, z], 0.02, 0.02, 14);
  const yoke = put(b, "pumpYoke");
  const tap = [sc[0] + 0.11, pl - 0.02, z + 0.3];
  b = bench(tap, 6);
  handWheel(b, "red", tap, [0, -1, 0], 0.05, 5);
  const valve = put(b, "pumpValve");
  grab("feed", valve, [ps - 0.02, pl, z + 0.02], [0.96, 0.5, 0.72]);
  later("pumpPipes", () => {
    const c = bench([0, 0, 0], 5), side = L1 + 0.12;
    globe(c, [tap[0], pl + 0.06, tap[2]], [0, 0, 1], [0, -1, 0], 0.013, 0.07);
    c.pipe("copper", [[tap[0], pl, z + 0.16], [tap[0], pl + 0.06, z + 0.2], [tap[0], pl + 0.06, 0.62], [48.6, pl + 0.06, 0.62], [48.6, l0 + 0.4, 0.95], [48.6, l0 + 0.3, zc + 0.6]], 0.014, { bend: 0.06 });
    // Feed water through a clack into the side of the setting.
    c.pipe("copper", [[pc[1] - 0.05, pl, z - 0.03], [pc[1] + 0.06, pl, z - 0.03], [pc[1] + 0.06, pl + 0.22, z - 0.03], [pc[1] + 0.06, pl + 0.22, z0 + 0.12], [49.75, pl + 0.22, z0 + 0.12], [49.75, side, z0 + 0.12], [49.75, side, -0.2], [49.75, L1 - 0.03, -0.2]], 0.021, { bend: 0.07 });
    c.turned("brass", [49.75, side, -0.72], [49.75, side, -0.5], [[0, 0.03], [0.1, 0.045], [0.25, 0.045], [0.3, 0.036], [0.55, 0.05], [0.8, 0.05], [0.85, 0.036], [1, 0.03]], 18, 1);
    // Where the mill had its fresh water from is not known. A pipe goes down through the wharf.
    c.pipe("iron", [[pc[0] + 0.07, pl, z - 0.04], [pc[0] + 0.07, pl - 0.18, z - 0.04], [pc[0] + 0.07, pl - 0.18, z0 - 0.4]], 0.025, { bend: 0.06 });
    c.pipe("iron", [[sc[0] + 0.07, pl + 0.06, z + 0.12], [sc[0] - 0.06, pl + 0.12, z + 0.12], [sc[0] - 0.06, pl + 0.12, z0 - 0.2]], 0.014, { bend: 0.05 });
    for (const [s, k] of [[sc[0], -1], [sc[1], 1]]) c.circle("worn", [s + k * 0.001, pl, z], [k, 0, 0], 0.068, 6, 0.008);
    c.turned("brass", [sc[1] - 0.005, pl, z], [sc[1] + 0.045, pl, z], [[0, 0.04], [0.5, 0.04], [0.55, 0.028], [1, 0.026]], 14, 3).turned("brass", [pc[0] - 0.045, pl, z], [pc[0], pl, z], [[0, 0.036], [0.4, 0.036], [0.5, 0.045], [1, 0.045]], 14, 2);
    oilCup(c, [w, pl - 0.07, z + 0.03], 0.012);
    c.studs("worn", both.flatMap((x) => both.map((y) => [ps + x * 0.42, pl + y * 0.1, z0 + 0.32])), [0, 0, 1], 0.013);
    return c;
  });
  return (boiler, ctl, ease) => {
    const a = boiler.pumpTheta ?? 0;
    wheel.rotation.z = a;
    yoke.position.x = w + arm * cos(a);
    valve.rotation.z += ((ctl.feed ? 5 : 0) - valve.rotation.z) * ease * 0.6;
  };
}
