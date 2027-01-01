import * as T from "three";
import { randomSeries } from "../evening.js";
import { tin } from "../machinery/firewood.js";
import { disc, rect, shop } from "../machinery/workshop.js";
import { cabLines } from "./engineBody.js";
// The inside of a cab: the backhead with its fittings, the levers and valves, the
// table with the book. src/machinery/manual.js draws the same controls at the same places.
const { PI, cos, sin, max } = Math;
const both = [-1, 1];
const order = (a, b) => (a < b ? [a, b] : [b, a]);

// What is fixed, or never touched.
export function inside(e) {
  const { spec, look, F, W, C, bh, Rb, cabBack, cabFront } = e, c = cabLines(e), b = shop();
  const { doorZ, doorW, doorH, glassL, glassZ, feedL, feedZ, throttleZ, hinge, lamp, top, table, tableL } = c;
  const s = (d) => bh - d; // back from the backhead
  b.open = 3;
  // --- Floor, walls and ceiling. ---
  for (let l = -W + 0.1; l < W - 0.1; l += 0.19) { b.shade = 0.8 + 0.35 * Math.abs(sin(l * 57)); b.box("floor", [look.tender ? look.tail ?? 0.26 : cabBack, cabFront - 0.05], [l, l + 0.184], [F - 0.05, F]); }
  b.shade = 1;
  if (e.road || look.wells) for (const s of look.axles) {
    // Where the drivers stand up through the floor they have iron covers.
    const q = e.r + 0.05, up = F - e.r, a = Math.asin(Math.min(1, up / q));
    if (q < up || s + q * cos(a) < cabBack || s - q * cos(a) > cabFront) continue;
    const arc = Array.from({ length: 13 }, (_, i) => { const w = a + ((PI - 2 * a) * i) / 12; return [Math.min(cabFront - 0.05, s + q * cos(w)), e.r + q * sin(w)]; });
    for (const side of both) b.cut("black", "l", order(...(look.wells ?? [0.62, 0.88]).map((l) => side * l)), arc, { bevel: 0.008 });
  }
  for (const side of both) {
    const l = side * (W - 0.045), [d0, d1] = look.door ?? [cabFront, cabFront];
    // Matched boards up to the sill, a rail over them, and ribs that carry the roof.
    for (const [a, z] of [[cabBack + 0.05, d0 - 0.03], [d1 + 0.03, cabFront - 0.05]]) if (z - a > 0.1) {
      const n = Math.round((z - a) / 0.085);
      for (let i = 0; i < n; i++) { b.shade = 0.85 + 0.3 * Math.abs(sin(i * 91 + side)); b.along = "z"; b.box("ash", [a + ((z - a) * i) / n + 0.003, a + ((z - a) * (i + 1)) / n], order(l, l - side * 0.01), [F, F + 0.92]); }
      b.shade = 1;
      b.along = null;
      b.block("walnut", [a, z], order(l, l - side * 0.035), [F + 0.92, F + 0.965], 0.01).block("walnut", [a, z], order(l, l - side * 0.02), [F, F + 0.09], 0.008);
    }
    b.block("walnut", [cabBack + 0.05, cabFront - 0.05], order(l, l - side * 0.03), [F + 1.93 - e.low, F + 1.985 - e.low], 0.012);
    if (e.door) b.moulding("walnut", "l", l, -side, e.door, 0.03, 0.012);
    for (const w of e.windows) b.moulding("walnut", "l", l, -side, w.map(([x, y], i, all) => [x + Math.sign(x - (all[0][0] + all[1][0]) / 2) * 0.03, y + (i < 2 ? -0.03 : 0.028)]), 0.032, 0.012);
  }
  for (let x = cabBack + 0.06; x < cabFront; x += (cabFront - cabBack - 0.14) / 4) {
    const rib = (lift) => Array.from({ length: 13 }, (_, i) => { const l = (W - 0.05) * (1 - i / 6); return [l, e.roof(l) + lift]; });
    b.cut("walnut", "s", [x, x + 0.035], [...rib(-0.002), ...rib(-0.045).reverse()], { bevel: 0.006 });
  }
  // --- The backhead: a flanged plate, stayed and riveted. ---
  const edge = Array.from({ length: 25 }, (_, i) => { const a = -0.08 * PI + (i * 1.16 * PI) / 24; return [Rb * cos(a), C + Rb * sin(a)]; });
  b.cut("black", "s", [bh, bh + 0.08], [...edge, [-Rb * 0.92, F], [Rb * 0.92, F]], { bevel: 0.03 });
  const q = Rb * 0.9;
  b.studs("black", Array.from({ length: 27 }, (_, i) => { const a = -0.05 * PI + (i * 1.1 * PI) / 26; return [bh, q * cos(a), C + q * sin(a)]; }), [-1, 0, 0], 0.013, 0.6);
  const stays = [];
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 6; j++) { const l = i * 0.115, z = F + 0.1 + j * 0.105; if ((l / 0.27) ** 2 + ((z - doorZ) / 0.23) ** 2 > 1 && Math.hypot(l, max(0, z - C)) < Rb * 0.8) stays.push([bh, l, z]); }
  b.studs("black", stays, [-1, 0, 0], 0.01, 0.6);
  // The door ring, a deflector over it and a shelf below.
  b.cut("iron", "s", [s(0.024), bh], disc(0, doorZ, doorW + 0.045, 32, (doorH + 0.045) / (doorW + 0.045)), { holes: [disc(0, doorZ, doorW, 32, doorH / doorW)], bevel: 0.008 });
  b.studs("worn", Array.from({ length: 12 }, (_, i) => { const a = (i * PI) / 6 + 0.26; return [s(0.024), (doorW + 0.024) * cos(a), doorZ + (doorH + 0.024) * sin(a)]; }), [-1, 0, 0], 0.009, 0.8);
  b.block("iron", [s(0.2), bh], [-0.24, 0.24], [doorZ - doorH - 0.07, doorZ - doorH - 0.045], 0.008);
  for (const l of [-0.18, 0.18]) b.pipe("iron", [[bh, l, doorZ - doorH - 0.17], [s(0.16), l, doorZ - doorH - 0.07]], 0.01);
  for (const z of [-0.07, 0.07]) b.block("iron", [s(0.055), bh], [doorW + 0.022, doorW + 0.05], [doorZ + z - 0.022, doorZ + z + 0.022], 0.006);
  b.rod("worn", [s(0.05), doorW + 0.036, doorZ - 0.11], [s(0.05), doorW + 0.036, doorZ + 0.11], 0.009);
  b.pipe("worn", [[s(0.02), -doorW - 0.03, doorZ + 0.02], [s(0.05), -doorW - 0.03, doorZ - 0.07], [s(0.02), -doorW - 0.06, doorZ - 0.13]], 0.005, { bend: 0.05 });
  // --- Gauge on its bracket and siphon, lamp on an arm. ---
  const [gs, , gz] = c.gauge, { G } = c;
  b.pipe("brass", [[bh + 0.03, 0, C + Rb - 0.03], [bh + 0.03, 0, gz - G - 0.06], [gs + 0.03, 0, gz - G - 0.03], [gs + 0.04, 0, gz]], 0.012, { bend: 0.05 });
  b.pipe("copper", [[s(0), 0.05, C + Rb * 0.86], [s(0.05), 0.05, C + Rb * 0.86], [s(0.05), 0.05, gz - G - 0.06], [gs + 0.02, 0.03, gz - G]], 0.007, { bend: 0.03 });
  b.turned("brass", [gs + 0.07, 0, gz], [gs - 0.018, 0, gz], [[0, 0], [0, G * 0.9], [0.2, G + 0.01], [0.82, G + 0.012], [0.9, G + 0.024], [1, G + 0.016], [1, G - 0.002], [0.86, G - 0.004]], 36);
  b.circle("brass", [gs - 0.012, 0, gz], [-1, 0, 0], G + 0.013, 6, 0.006, 0.8);
  b.pipe("iron", [[e.road ? bh : cabFront - 0.05, 0.235, lamp[2] - 0.2], [lamp[0] + 0.06, 0.235, lamp[2] - 0.2], [lamp[0], 0.235, lamp[2] - 0.13]], 0.009, { bend: 0.05 });
  b.turned("brass", [lamp[0], lamp[1], lamp[2] - 0.14], [lamp[0], lamp[1], lamp[2] - 0.045], [[0, 0.02], [0.02, 0.036], [0.15, 0.05], [0.45, 0.052], [0.66, 0.036], [0.78, 0.02], [0.84, 0.027], [1, 0.024]], 18, 1);
  b.turned("brass", [lamp[0] + 0.055, lamp[1], lamp[2] + 0.0], [lamp[0] + 0.035, lamp[1], lamp[2] + 0.0], [[0, 0], [0.2, 0.03], [1, 0.06], [1, 0.057], [0.3, 0.028]], 18);
  // --- Water glass between guards, gauge cocks over a drip pan. ---
  const g = s(0.07);
  for (const z of glassZ) {
    b.turned("brass", [bh, glassL, z], [s(0.085), glassL, z], [[0, 0.026], [0.14, 0.026], [0.2, 0.014], [0.55, 0.014], [0.62, 0.024], [1, 0.022]], 12, 3);
    b.turned("brass", [g, glassL, z - 0.028], [g, glassL, z + 0.028], [[0, 0.014], [0.3, 0.021], [0.7, 0.021], [1, 0.014]], 6, 1);
    b.rod("steel", [g, glassL, z], [g, glassL - 0.05, z], 0.006).ball("walnut", [g, glassL - 0.055, z], 0.012, 6);
  }
  for (const l of [-0.022, 0.022]) b.rod("brass", [g, glassL + l, glassZ[0]], [g, glassL + l, glassZ[1]], 0.0035);
  b.box("cream", [s(0.05), s(0.047)], [glassL - 0.018, glassL + 0.018], [glassZ[0] + 0.02, glassZ[1] - 0.02]);
  b.pipe("brass", [[g, glassL, glassZ[0] - 0.02], [g, glassL, F + 0.05]], 0.006);
  for (const j of [0, 1, 2]) {
    const l = 0.3 - 0.03 * j, z = C - 0.02 + j * 0.09;
    b.turned("brass", [bh, l, z], [s(0.09), l, z], [[0, 0.02], [0.12, 0.02], [0.18, 0.011], [0.6, 0.011], [0.66, 0.018], [0.9, 0.018], [1, 0.01]], 10, 3);
    b.pipe("brass", [[s(0.07), l, z], [s(0.07), l, z - 0.045]], 0.007);
    b.turned("walnut", [s(0.09), l, z], [s(0.125), l, z], [[0, 0.01], [0.3, 0.018], [0.8, 0.018], [1, 0.012]], 10, 3);
  }
  b.turned("copper", [s(0.07), 0.29, C - 0.12], [s(0.07), 0.29, C - 0.075], [[0, 0.008], [0.4, 0.03], [1, 0.045], [1, 0.042], [0.5, 0.026]], 14).pipe("copper", [[s(0.07), 0.29, C - 0.12], [s(0.07), 0.29, F + 0.06]], 0.008);
  // --- Feeds: pipe, valve body, and the injector itself. ---
  spec.feeds.forEach((f, i) => {
    const l = feedL(i), side = i ? 1 : -1;
    b.pipe("copper", [[s(0.02), l, F], [s(0.02), l, feedZ + 0.2], [cabFront + 0.02, l, feedZ + 0.2]], 0.021, { bend: 0.07 });
    if (f.kind === "injector") {
      b.turned("brass", [s(0.02), l, feedZ - 0.34], [s(0.02), l, feedZ - 0.05], [[0, 0.024], [0.03, 0.036], [0.1, 0.036], [0.13, 0.026], [0.28, 0.05], [0.36, 0.05], [0.5, 0.032], [0.64, 0.036], [0.72, 0.052], [0.82, 0.052], [0.88, 0.03], [1, 0.03]], 18, 1);
      b.pipe("copper", [[s(0.02), l, feedZ - 0.2], [s(0.02), l + side * 0.09, feedZ - 0.2], [s(0.02), l + side * 0.09, F]], 0.013, { bend: 0.04 });
      b.pipe("copper", [[s(0.02), l, feedZ + 0.02], [s(0.05), l - side * 0.05, feedZ + 0.28], [s(0.0), side * 0.12, C + Rb * 0.92]], 0.012, { bend: 0.1 });
    } else b.turned("brass", [s(0.02), l, feedZ - 0.2], [s(0.02), l, feedZ - 0.06], [[0, 0.024], [0.1, 0.036], [0.25, 0.036], [0.35, 0.05], [0.7, 0.05], [0.85, 0.034], [1, 0.024]], 16, 1);
    b.turned("brass", [s(0.02), l, feedZ - 0.045], [s(0.02), l, feedZ + 0.045], [[0, 0.028], [0.25, 0.036], [0.75, 0.036], [1, 0.028]], 14, 1);
    b.turned("brass", [s(0.03), l, feedZ], [s(0.09), l, feedZ], [[0, 0.03], [0.5, 0.026], [0.55, 0.018], [1, 0.014]], 12, 3);
  });
  // Blower valve with its pipe forward, and the throttle's stuffing box and link.
  b.turned("brass", [bh, 0.13, C + 0.17], [s(0.06), 0.13, C + 0.17], [[0, 0.026], [0.3, 0.026], [0.35, 0.016], [1, 0.013]], 12, 3);
  b.pipe("copper", [[s(0.03), 0.13, C + 0.17], [s(0.03), 0.18, C + 0.25], [bh + 0.03, 0.22, C + Rb * 0.9 + 0.03], [cabFront, 0.22, C + Rb * 0.92]], 0.009, { bend: 0.05 });
  b.rod("steel", [bh, 0, throttleZ], [s(0.1), 0, throttleZ], 0.014);
  b.turned("brass", [bh, 0, throttleZ], [s(0.055), 0, throttleZ], [[0, 0.062], [0.3, 0.062], [0.34, 0.04], [0.8, 0.04], [0.85, 0.05], [1, 0.05]], 18, 3);
  for (const l of [-0.044, 0.044]) b.rod("worn", [bh, l, throttleZ], [s(0.07), l, throttleZ], 0.006);
  b.turned("iron", [bh, hinge, throttleZ], [s(0.1), hinge, throttleZ], [[0, 0.03], [0.15, 0.026], [0.25, 0.015], [1, 0.015]], 12, 3);
  // --- The quadrant of the Johnson bar, notched. ---
  const [qs, ql, qz] = c.bar, turn = (a, q) => [qs + q * sin(a), qz + q * cos(a)], span = c.reach + 0.05;
  const arc = (q, n = 24) => Array.from({ length: n + 1 }, (_, i) => turn(-span + (2 * span * i) / n, q));
  for (const l of [ql - 0.03, ql + 0.018]) b.cut("steel", "l", [l, l + 0.012], [...arc(0.585), ...arc(0.62).reverse()], { bevel: 0.002 });
  for (let i = 0; i <= 24; i++) { const [x, z] = turn(-span + (2 * span * i) / 24, 0.624); b.box("steel", [x - 0.0045, x + 0.0045], [ql - 0.03, ql + 0.03], [z - 0.008, z + 0.006]); }
  for (const a of both) { const [x, z] = turn(a * span, 0.6); b.pipe("iron", [[x, ql, z], [qs + a * 0.24, ql, F + 0.12], [qs + a * 0.24, ql, F]], 0.014, { bend: 0.08 }); }
  b.block("iron", [qs - 0.07, qs + 0.07], [ql - 0.045, ql + 0.045], [F, F + 0.05], 0.01);
  // --- Seat, table, and what a crew keeps in a cab. ---
  const seat = [bh - 0.88, bh - 0.52], seatL = [-W + 0.055, -W + 0.36];
  b.block("walnut", seat, seatL, [F, F + 0.44], 0.01).moulding("walnut", "l", seatL[1], 1, rect(seat[0] + 0.03, seat[1] - 0.03, F + 0.05, F + 0.4), 0.03, 0.01);
  b.block("leather", [seat[0] - 0.01, seat[1] + 0.01], [seatL[0], seatL[1] + 0.012], [F + 0.44, F + 0.505], 0.024);
  for (const x of [0.09, 0.18, 0.27]) b.studs("brass", [[seat[0] + x, seatL[1] + 0.012, F + 0.47]], [0, 1, 0], 0.007, 0.8);
  b.block("walnut", table, tableL, [top - 0.026, top], 0.009);
  b.block("walnut", [table[0] + 0.03, table[1] - 0.03], [tableL[0] + 0.03, tableL[1]], [top - 0.1, top - 0.026], 0.006);
  b.moulding("walnut", "l", tableL[0] + 0.03, -1, rect(table[0] + 0.1, table[1] - 0.1, top - 0.09, top - 0.036), 0.008, 0.006).ball("brass", [(table[0] + table[1]) / 2, tableL[0] + 0.016, top - 0.063], 0.011, 6);
  for (const x of [table[0] + 0.05, table[1] - 0.05]) b.turned("walnut", [x, tableL[0] + 0.06, F], [x, tableL[0] + 0.06, top - 0.03], [[0, 0.016], [0.05, 0.024], [0.1, 0.014], [0.16, 0.022], [0.45, 0.016], [0.72, 0.027], [0.76, 0.017], [0.8, 0.028], [1, 0.026]], 14);
  // A tin cup, a watch on its chain, and a pencil beside the book.
  const cup = [table[1] - 0.09, tableL[1] - 0.1];
  b.turned("steel", [...cup, top], [...cup, top + 0.075], [[0, 0], [0, 0.033], [0.05, 0.034], [1, 0.037], [1, 0.034], [0.75, 0.033], [0.75, 0]], 18);
  b.ring("steel", [cup[0], cup[1] - 0.05, top + 0.04], [1, 0, 0], 0.02, 0.004, 14, 5);
  const watch = [table[0] + 0.09, tableL[0] + 0.1];
  b.turned("brass", [...watch, top], [...watch, top + 0.012], [[0, 0.02], [0.5, 0.025], [1, 0.021], [1, 0]], 18).turned("cream", [...watch, top + 0.0118], [...watch, top + 0.0126], [[0, 0.0195], [1, 0.0195], [1, 0]], 18);
  b.pipe("brass", [[watch[0], watch[1] + 0.026, top + 0.006], [watch[0] + 0.04, watch[1] + 0.05, top + 0.004], [watch[0] + 0.01, watch[1] + 0.09, top + 0.004], [watch[0] + 0.06, watch[1] + 0.1, top + 0.004]], 0.002, { bend: 0.03, n: 5 });
  // Oil cans keep warm on the shelf over the fire door.
  const can = [s(0.12), -0.13, doorZ - doorH - 0.045];
  // Where a hand carries things about, they are drawn by themselves.
  if (look.bunker || look.tender || look.woodbox) {
    b.turned("copper", can, [can[0], can[1], can[2] + 0.12], [[0, 0.042], [0.05, 0.044], [0.42, 0.042], [0.62, 0.02], [0.7, 0.012], [1, 0.007]], 18, 1);
    b.pipe("copper", [[can[0], can[1], can[2] + 0.115], [can[0] - 0.03, can[1], can[2] + 0.15], [can[0] - 0.1, can[1], can[2] + 0.2]], 0.004, { bend: 0.03 });
    b.pipe("copper", [[can[0] + 0.02, can[1], can[2] + 0.08], [can[0] + 0.07, can[1], can[2] + 0.08], [can[0] + 0.042, can[1], can[2] + 0.02]], 0.004, { bend: 0.03 });
    b.turned("steel", [s(0.1), 0.13, can[2]], [s(0.1), 0.13, can[2] + 0.1], [[0, 0.036], [0.7, 0.036], [0.76, 0.028], [0.9, 0.02], [1, 0.02]], 16, 1);
  }
  // A lantern, a coat and a cap on hooks at the back of the cab.
  const hook = [cabBack + 0.14, -(W - 0.14)], up = (z) => F + z - e.low;
  b.pipe("iron", [[hook[0], -(W - 0.05), up(1.86)], [hook[0], hook[1], up(1.86)], [hook[0], hook[1], up(1.82)]], 0.006, { bend: 0.03 });
  b.pipe("iron", [[hook[0], hook[1] - 0.06, up(1.62)], [hook[0], hook[1] - 0.05, up(1.78)], [hook[0], hook[1], up(1.82)], [hook[0], hook[1] + 0.05, up(1.78)], [hook[0], hook[1] + 0.06, up(1.62)]], 0.004, { bend: 0.04 });
  b.turned("steel", [...hook, up(1.46)], [...hook, up(1.74)], [[0, 0.062], [0.16, 0.062], [0.2, 0.045], [0.66, 0.045], [0.7, 0.062], [0.78, 0.055], [0.9, 0.03], [1, 0.03]], 16, 1);
  for (let i = 0; i < 4; i++) { const a = (i * PI) / 2 + 0.4; b.rod("steel", [hook[0] + 0.06 * cos(a), hook[1] + 0.06 * sin(a), up(1.5)], [hook[0] + 0.06 * cos(a), hook[1] + 0.06 * sin(a), up(1.66)], 0.003); }
  if (look.tender) return gangway(b, e);
  if (!look.bunker) return b;
  if (spec.fuel.name !== "coal") {
    // Leather gloves on the shelf edge, and an axe for the knots.
    b.pipe("ash", [[cabBack + 0.24, 0.62, F + 0.04], [cabBack + 0.1, 0.62, F + 0.85]], 0.015);
    b.cut("steel", "l", [0.608, 0.632], [[cabBack + 0.02, F + 0.76], [cabBack + 0.14, F + 0.8], [cabBack + 0.135, F + 0.86], [cabBack + 0.03, F + 0.87]], { bevel: 0.006 });
  }
  b.open = 8;

  return b;
}

// The way from the cab to the tender: an iron apron over the draw bar, and the coal at the gate, between
// the two legs of the tank. The rest of the tender is a vehicle by itself.
function gangway(b, e) {
  const { look, F, W } = e, { half, top } = heap(e), random = randomSeries(e.spec.key.length * 31 + 3), foot = F - 0.05;
  b.open = 7;
  b.box("worn", [-0.36, 0.3], [-half, half], [foot + 0.005, foot + 0.02]).block("iron", [-0.45, 0.4], [-0.07, 0.07], [0.8, 0.9], 0.01);
  b.block("frame", [0.27, 0.35], [-W + 0.15, W - 0.15], [0.74, F - 0.16], 0.01);
  const high = slope(e);
  b.surface("coal", Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const s = -0.42 - (0.75 * i) / 8, l = half * (-1 + j / 4); return [s, l, high(s, l) - 0.03]; })));
  for (let i = 0; i < 210 * half; i++) { const s = -0.46 - 0.68 * random(), l = half * 0.93 * (random() * 2 - 1); b.lump("coal", [s, l, high(s, l)], 0.035 + 0.065 * random() ** 2, random); }
  for (let i = 0; i < 18; i++) b.lump("coal", [-0.38 + 0.6 * random() ** 2, (random() - 0.5) * half, F + 0.005], 0.013 + 0.02 * random(), random);
  // Boards across the gate hold the foot of it.
  for (const z of [0, 0.17]) b.block("board", [-0.43, -0.39], [-half, half], [foot + z, foot + z + 0.15], 0.006);
  b.open = 8;
  return b;
}
// Half the width between the legs of her tender, and how high the coal lies there, in all and at a place.
const heap = ({ look }) => ({ half: look.tender[0], top: look.tender[1] });
const slope = (e) => { const { half, top } = heap(e), foot = e.F - 0.05; return (s, l) => foot + 0.12 + (top - foot - 0.12) * ((-0.42 - s) / 0.75) ** 0.8 * (1 - 0.18 * (l / half) ** 2); };

// Where one digs into the coal, or nothing in an engine that burns wood.
export function coalAt(e) {
  if (e.spec.fuel.name !== "coal" || !e.look.tender && !e.look.bunker) return null;
  if (!e.look.tender) return [e.cabBack - 0.02, 0, e.F + 0.3];
  const l = -heap(e).half * 0.45;
  return [-0.6, l, slope(e)(-0.6, l) + 0.02];
}
// The scoop, for as long as nobody has it in the hand: stuck into the heap of a tender, or leaning on the gate of a bunker.
export function scoopHere(e) {
  const b = shop(), { F, cabBack } = e;
  if (e.look.tender) {
    const { half } = heap(e), l = -half * 0.45, dip = [-0.66, l + 0.06, slope(e)(-0.66, l) + 0.06], grip = [-0.06, l - 0.08, F + 0.92];
    b.open = 7;
    b.pipe("ash", [dip, grip], 0.017).pipe("ash", [[grip[0], grip[1] - 0.06, grip[2]], [grip[0], grip[1] + 0.06, grip[2]]], 0.015);
    return b.surface("worn", [0, 0.5, 1].map((k) => [-1, -0.8, 0, 0.8, 1].map((x) => [dip[0] + 0.06 - k * 0.26, dip[1] + x * 0.12, dip[2] + 0.02 - 0.1 * k + (Math.abs(x) === 1 ? 0.045 : 0)])));
  }
  const a = [cabBack + 0.3, 0.46], z = F;
  b.open = 3;
  b.pipe("oak", [[a[0] - 0.06, a[1], z + 0.18], [a[0] - 0.17, a[1] + 0.02, z + 0.95]], 0.016);
  b.pipe("oak", [[a[0] - 0.17, a[1] - 0.04, z + 1.02], [a[0] - 0.17, a[1] + 0.08, z + 1.02]], 0.014);
  for (const k of both) b.rod("worn", [a[0] - 0.165, a[1] + 0.02, z + 0.92], [a[0] - 0.17, a[1] + 0.02 + k * 0.05, z + 1.02], 0.007);
  return b.surface("worn", [0, 0.3, 0.7, 1].map((k) => [-1, -0.8, 0, 0.8, 1].map((x) => [a[0] - 0.05 + k * 0.2 + (Math.abs(x) === 1 ? -0.03 : 0), a[1] + x * 0.12 * (1 - 0.12 * k), z + 0.21 * (1 - k) + 0.012 + (Math.abs(x) === 1 ? 0.05 * (1 - k) : 0)])));
}

// What the crew moves. Each turns about its own pivot, and can be taken by its grab.
export function controls(e, add, group, metal) {
  const { spec, look, F, C, bh, Rb, cabBack, cabFront } = e, c = cabLines(e), grabs = [], moving = {};
  const { doorZ, doorW, doorH, glassL, glassZ, feedL, feedZ, throttleZ, hinge, reach } = c;
  const inCab = (at) => { const sh = shop(at); sh.open = 3; return sh; };
  const grab = (name, node, at, size) => {
    const mesh = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), metal);
    mesh.position.set(at[0], at[2], -at[1]).sub(node === group ? new T.Vector3() : node.position);
    mesh.visible = false;
    mesh.name = name;
    node.add(mesh);
    grabs.push(mesh);
  };
  const put = (name, sh) => (moving[name] = add(sh, name));
  // A turned grip of wood with a brass ferrule.
  const grip = (sh, a, b, r, paint = "walnut") => sh.turned(paint, a, b, [[0, r * 0.7], [0.08, r * 0.85], [0.4, r * 1.05], [0.75, r * 0.95], [0.92, r * 1.1], [1, r * 0.7]], 14, 1).turned("brass", a, b, [[-0.06, r * 0.8], [0.06, r * 0.85]], 12, 1);

  // Throttle: a flat bar across the backhead, with a latch under the hand.
  const ts = bh - 0.1;
  let sh = inCab([ts, hinge, throttleZ]);
  sh.cut("steel", "s", [ts - 0.007, ts + 0.007], [[hinge + 0.03, throttleZ - 0.02], [hinge + 0.03, throttleZ + 0.02], [0.05, throttleZ + 0.026], [-0.05, throttleZ + 0.026], [-0.32, throttleZ + 0.013], [-0.32, throttleZ - 0.013], [-0.05, throttleZ - 0.026], [0.05, throttleZ - 0.026]], { bevel: 0.003 });
  sh.turned("brass", [ts - 0.014, 0, throttleZ], [ts + 0.014, 0, throttleZ], [[0, 0.026], [1, 0.026]], 14, 1).turned("worn", [ts - 0.016, hinge, throttleZ], [ts + 0.01, hinge, throttleZ], [[0, 0.02], [1, 0.024]], 6, 1);
  grip(sh, [ts, -0.31, throttleZ], [ts, -0.46, throttleZ], 0.02);
  sh.pipe("steel", [[ts - 0.012, -0.22, throttleZ + 0.02], [ts - 0.012, -0.3, throttleZ + 0.045], [ts - 0.012, -0.41, throttleZ + 0.05]], 0.006, { bend: 0.03 });
  grab("throttle", put("throttle", sh), [ts, -0.2, throttleZ], [0.12, 0.56, 0.11]);

  // The Johnson bar: a tapered flat bar, latch rod and spring.
  const [js, jl, jz] = c.bar;
  sh = inCab(c.bar);
  sh.cut("steel", "l", [jl - 0.009, jl + 0.009], [[js - 0.03, jz - 0.02], [js + 0.03, jz - 0.02], [js + 0.026, jz + 0.5], [js + 0.015, jz + 0.93], [js - 0.015, jz + 0.93], [js - 0.026, jz + 0.5]], { bevel: 0.003 });
  sh.turned("steel", [js, jl, jz + 0.9], [js, jl, jz + 1.1], [[0, 0.015], [0.1, 0.018], [0.5, 0.021], [0.85, 0.018], [0.93, 0.024], [1, 0.014]], 14, 1);
  sh.cut("steel", "l", [jl - 0.006, jl + 0.006], [[js + 0.03, jz + 0.86], [js + 0.042, jz + 0.86], [js + 0.046, jz + 1.05], [js + 0.036, jz + 1.05]], { bevel: 0.002 });
  sh.rod("steel", [js + 0.034, jl, jz + 0.6], [js + 0.034, jl, jz + 0.88], 0.006).block("worn", [js - 0.01, js + 0.045], [jl - 0.018, jl + 0.018], [jz + 0.585, jz + 0.635], 0.005);
  for (let i = 0; i < 5; i++) sh.ring("worn", [js + 0.034, jl, jz + 0.66 + i * 0.014], [0, 0, 1], 0.011, 0.0025, 10, 4);
  grab("reverse", put("reverse", sh), [js, jl, jz + 0.75], [0.14, 0.13, 0.72]);

  const at = c.brake;
  if (spec.lever) {
    sh = inCab([...at, F + 0.02]);
    sh.cut("iron", "l", [at[1] - 0.011, at[1] + 0.011], [[at[0] - 0.032, F], [at[0] + 0.032, F], [at[0] + 0.018, F + 0.9], [at[0] - 0.018, F + 0.9]], { bevel: 0.004 });
    grip(sh, [...at, F + 0.88], [...at, F + 1.12], 0.022, "oak");
    grab("brake", put("brake", sh), [...at, F + 0.75], [0.15, 0.14, 0.75]);
  } else {
    sh = inCab([...at, F + 0.98]);
    sh.turned("iron", [...at, F], [...at, F + 1.03], [[0, 0.03], [0.03, 0.03], [0.05, 0.016], [0.9, 0.016], [0.92, 0.03], [0.96, 0.034], [0.985, 0.024], [1, 0.012]], 14, 1);
    sh.ring("iron", [...at, F + 0.98], [0, 0, 1], 0.13, 0.013, 32, 8);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.4; sh.pipe("iron", [[at[0] + 0.02 * cos(a), at[1] + 0.02 * sin(a), F + 0.985], [at[0] + 0.07 * cos(a + 0.2), at[1] + 0.07 * sin(a + 0.2), F + 0.99], [at[0] + 0.13 * cos(a), at[1] + 0.13 * sin(a), F + 0.98]], 0.009, { bend: 0.04 }); }
    grip(sh, [at[0] - 0.12, at[1] - 0.05, F + 0.985], [at[0] - 0.12, at[1] - 0.05, F + 1.09], 0.017, "oak");
    grab("brake", put("brake", sh), [...at, F + 0.95], [0.32, 0.32, 0.26]);
  }

  const { low, sand } = c, ls = bh - 0.2;
  sh = inCab([ls, -low, F]);
  sh.cut("iron", "l", [-low - 0.006, -low + 0.006], [[ls - 0.018, F], [ls + 0.018, F], [ls + 0.01, F + 0.42], [ls - 0.01, F + 0.42]], { bevel: 0.002 }).ball("brass", [ls, -low, F + 0.44], 0.026, 9);
  grab("cocks", put("cocks", sh), [ls, -low, F + 0.3], [0.12, 0.11, 0.42]);
  // It comes out of the wall before it.
  const [wall, sl, sz] = sand, pin = [wall - 0.05, sl, sz + 1.1];
  sh = inCab(pin);
  sh.pipe("iron", [pin, [wall - 0.13, sl, sz + 1.12], [wall - 0.24, sl, sz + 1.16]], 0.009).turned("brass", [pin[0], sl - 0.02, pin[2]], [pin[0], sl + 0.02, pin[2]], [[0, 0.022], [1, 0.022]], 12, 1);
  grip(sh, [wall - 0.23, sl, sz + 1.156], [wall - 0.3, sl, sz + 1.182], 0.018);
  grab("sand", put("sand", sh), [wall - 0.2, sl, sz + 1.15], [0.2, 0.09, 0.12]);
  sh = inCab([ls, low, F]);
  sh.rod("iron", [ls, low, F - 0.3], [ls, low, F + 0.4], 0.01).ring("iron", [ls, low, F + 0.44], [1, 0, 0], 0.038, 0.008, 20, 6);
  for (let i = 0; i < 5; i++) sh.box("worn", [ls - 0.013, ls - 0.007], [low - 0.008, low + 0.008], [F + 0.1 + i * 0.05, F + 0.11 + i * 0.05]);
  grab("damper", put("damper", sh), [ls, low, F + 0.32], [0.12, 0.12, 0.34]);
  const wheelValve = (name, s, l, z, size, paint = "brass") => {
    const v = inCab([s, l, z]), n = 5;
    // The rim is scalloped, for a gloved hand.
    v.pipe(paint, Array.from({ length: n * 4 }, (_, i) => { const a = (i * 2 * PI) / (n * 4), q = size * (1 + 0.07 * cos(a * n)); return [s, l + q * cos(a), z + q * sin(a)]; }), size * 0.17, { closed: true, bend: size * 0.2, n: 7 });
    v.turned(paint, [s + 0.03, l, z], [s - 0.014, l, z], [[0, 0.008], [0.4, 0.008], [0.5, 0.015], [0.9, 0.013], [1, 0.006]], 10, 3);
    for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n; v.rod(paint, [s, l, z], [s, l + size * cos(a), z + size * sin(a)], size * 0.13, size * 0.1); }
    grab(name, put(name, v), [s, l, z], [0.1, size * 2 + 0.05, size * 2 + 0.05]);
  };
  wheelValve("blower", bh - 0.075, 0.13, C + 0.17, 0.034, "red");
  spec.feeds.forEach((f, i) => wheelValve("feed" + i, bh - 0.1, feedL(i), feedZ, 0.05));
  // Fire door: a dished plate on straps, with a register of air holes.
  sh = inCab([bh - 0.04, doorW + 0.036, doorZ]);
  const tall = doorH / doorW, holes = Array.from({ length: 6 }, (_, i) => { const a = (i * PI) / 3; return disc(0.075 * cos(a), doorZ + 0.055 * sin(a), 0.014, 8); });
  sh.cut("iron", "s", [bh - 0.05, bh - 0.03], disc(0, doorZ, doorW * 1.05, 32, tall), { holes, bevel: 0.007 });
  sh.circle("worn", [bh - 0.05, 0, doorZ], [-1, 0, 0], 0.025, 5, 0.007, 0.8);
  for (const z of [-0.07, 0.07]) {
    sh.cut("iron", "s", [bh - 0.062, bh - 0.048], [[-0.12, doorZ + z - 0.008], [doorW + 0.036, doorZ + z - 0.018], [doorW + 0.036, doorZ + z + 0.018], [-0.12, doorZ + z + 0.008]], { bevel: 0.004 });
    sh.studs("worn", [-0.09, 0.0, 0.1].map((l) => [bh - 0.062, l, doorZ + z]), [-1, 0, 0], 0.008, 0.8);
  }
  sh.turned("steel", [bh - 0.05, -doorW * 0.75, doorZ], [bh - 0.12, -doorW * 0.75, doorZ], [[0, 0.012], [0.4, 0.008], [0.6, 0.012], [0.85, 0.017], [1, 0.01]], 12, 3);
  grab("door", put("door", sh), [bh - 0.06, 0, doorZ], [0.1, 0.42, 0.34]);
  // The hole behind it is the same thing to the hand, wherever the door is.
  grab("door", group, [bh - 0.01, 0, doorZ], [0.08, 2 * doorW + 0.05, 2 * doorH + 0.05]);
  grabs.at(-1).userData.skin = moving.door;
  // Cords along the ceiling, in small brass eyes.
  for (const [name, l] of [["whistle", -0.4], ["bell", 0.4]]) {
    const z = F + 1.99 - e.low, s = bh - 0.42, cord = inCab([s, l, z]);
    cord.pipe("rope", [[cabFront - 0.02, l, z + 0.02], [s, l, z], [cabBack + 0.1, l, z + 0.03]], 0.0055, { bend: 0.05, n: 6 });
    cord.rod("rope", [s, l, z], [s, l, z - 0.2], 0.006).ball("rope", [s, l, z - 0.004], 0.013, 6);
    if (name === "bell") cord.turned("leather", [s, l, z - 0.32], [s, l, z - 0.18], [[0, 0.024], [0.25, 0.026], [0.5, 0.017], [0.8, 0.016], [1, 0.008]], 12, 1);
    else grip(cord, [s, l, z - 0.19], [s, l, z - 0.31], 0.019);
    grab(name, put(name + "Cord", cord), [s, l, z - 0.2], [0.14, 0.12, 0.28]);
  }
  if (e.look.tender) grab("fuel", group, [-0.42, 0, F + 0.5], [0.5, 2 * heap(e).half, 1]);
  else if (!spec.byHand) grab("fuel", group, [cabBack + 0.02, 0, F + 0.35], [0.34, 0.8, 0.75]);
  else {
    // Some of the wood has come out at the gate, and lies ready to the hand. The matches are on the shelf at the door.
    // Without a bunker the box in the cab has it all, and the hand goes to the top of it.
    const box = look.woodbox, mid = box && [(box[0] + box[1]) / 2, (box[2] + box[3]) / 2];
    sh = inCab([cabBack, 0, F]);
    if (box) for (let i = 0; i < 4; i++) sh.billet([mid[0], box[2] + 0.1 + i * 0.13, F + 0.9 + 0.01 * (i % 2)], box[1] - box[0] - 0.05, 0.05 + 0.004 * sin(i * 11), 5 + (i % 2));
    else     for (let i = 0; i < 11; i++) { const row = i < 6 ? 0 : 1; sh.shade = 0.8 + 0.4 * Math.abs(sin(i * 37)); sh.billet([cabBack + 0.13 + 0.03 * sin(i * 5), (i - (row ? 8 : 2.5)) * 0.105, F + 0.055 + 0.093 * row], 0.44, 0.052 + 0.005 * sin(i * 11), 5 + (i % 2)); }
    sh.shade = 1;
    if (box) grab("fuel", put("fuel", sh), [mid[0], mid[1], F + 0.6], [box[1] - box[0], box[3] - box[2], 0.8]);
    else grab("fuel", put("fuel", sh), [cabBack + 0.08, 0, F + 0.35], [0.44, 0.8, 0.75]);
    const shelf = [bh - 0.12, 0, doorZ - doorH - 0.045];
    grab("match", put("match", tin(inCab(shelf), shelf)), [shelf[0], 0, shelf[2] + 0.05], [0.13, 0.14, 0.13]);
  }
  grab("glass", group, [bh - 0.06, glassL, (glassZ[0] + glassZ[1]) / 2], [0.08, 0.1, 0.34]);
  grab("gauge", group, c.gauge, [0.1, 0.26, 0.26]);
  grab("tryCocks", group, [bh - 0.06, 0.27, C + 0.07], [0.1, 0.12, 0.28]);

  // The hand of the gauge.
  const [gs, , gz] = c.gauge, { G } = c;
  sh = inCab([gs - 0.012, 0, gz]);
  sh.face("soot", [gs - 0.012, 0.0045, gz - 0.028], [gs - 0.012, -0.0045, gz - 0.028], [gs - 0.012, 0, gz + G * 0.8]);
  sh.turned("soot", [gs - 0.008, 0, gz], [gs - 0.016, 0, gz], [[0, 0.01], [1, 0.007]], 12, 3);
  put("needle", sh);
  // Water in the glass. The mesh is one high at full scale.
  const foot = glassZ[0] + 0.022;
  sh = inCab([bh - 0.07, glassL, foot]);
  sh.open = 5;
  sh.rod("water", [bh - 0.07, glassL, foot], [bh - 0.07, glassL, glassZ[1] - 0.022], 0.0085);
  put("water", sh);
  // The book on the table, in cloth over boards.
  const { top, table, tableL } = c, book = [(table[0] + table[1]) / 2 - 0.05, (tableL[0] + tableL[1]) / 2 - 0.02, top];
  const lean = -0.22, right = [sin(lean), -cos(lean), 0], up = [cos(lean), sin(lean), 0];
  const flat = (x0, x1, y0, y1) => rect(x0, x1, y0, y1).map(([x, y]) => [book[0] + right[0] * x + up[0] * y, book[1] + right[1] * x + up[1] * y]);
  sh = inCab(book);
  for (const [z0, z1, m, paint] of [[0, 0.003, 0, "leather"], [0.003, 0.0155, 0.005, "cream"], [0.0155, 0.0185, 0, "leather"]]) sh.cut(paint, "z", [top + z0, top + z1], flat(-0.084 + (m ? 0.002 : 0), 0.084 - m, -0.115 + m, 0.115 - m));
  sh.cut("leather", "z", [top, top + 0.0185], flat(-0.0865, -0.082, -0.115, 0.115));
  put("book", sh);
  grab("manual", moving.book, [book[0], book[1], top + 0.03], [0.3, 0.26, 0.1]);

  return { grabs, moving, reach, book: { at: [book[0], book[1], top + 0.0193], right, up } };
}
