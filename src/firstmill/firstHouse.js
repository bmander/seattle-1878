import { boarding, piece, without } from "../power/powerWalls.js";
import { about, bench, both } from "../mill/millParts.js";
import { barrel as cask, broom, bucket, coat, hat, lantern, oilCan, wad } from "../machinery/things.js";
import { chance } from "../maths.js";
import { barrel, bench as table, boiler, door, engine, house, inner, lanterns, open, pile, roofAt, saw, slabs } from "./firstPlan.js";
// The mill from within: a frame of hewn timber, clad with its own first boards, open to the south over a
// breast of boards, and at the end over the bay. What one can take is in firstFittings.js.
const { abs, sin, sqrt, min } = Math;
const [S0, S1] = inner.s, [L0, L1] = inner.l, H = house.eave;
export const wallN = (x, y, z) => [x, L0 + y, z], wallS = (x, y, z) => [x, L1 - y, z], wallE = (x, y, z) => [S0 + y, x, z], wallW = (x, y, z) => [S1 - y, x, z];
const slope = sqrt(house.half ** 2 + house.rise ** 2);

export function buildHouse(kit) {
  const b = bench([0, 0, 0], 5), beam = (put, x, y, z, paint = "fir", tone = 0.6) => { b.shade = tone; piece(b, paint, put, x, y, z); };
  // --- The floor of two-inch planks, with a slot for the fly wheel. ---
  const { wheel, crank } = engine, slot = [wheel.l - 0.17, wheel.l + 0.17, crank - 1, crank + 1];
  boarding(b, (x, y, z) => [z, x, y], [L0, L1], [S0 - 0.02, S1], { cuts: [slot], paint: "board", tone: 1.05, wide: 0.28, gap: 0.01, rough: 0.45 });
  b.shade = 0.5; b.box("board", [slot[2], slot[3]], [slot[0], slot[1]], [-0.26, -0.24]);
  for (const l of slot.slice(0, 2)) b.box("board", [slot[2], slot[3]], about(l, 0.012), [-0.26, 0.002]);
  for (const s of slot.slice(2)) b.box("board", about(s, 0.012), [slot[0], slot[1]], [-0.26, 0.002]);
  // --- Boards on edge outside of the frame. They were sawn here, so they are wide and rough. ---
  const how = { y: 0.004, paint: "board", tone: 1.35, wide: 0.3, gap: 0.011, rough: 0.5 }, gable = (l) => roofAt(l);
  boarding(b, wallN, [S0, S1], [0, H], how);
  boarding(b, wallS, [S0, S1], [0, H], { ...how, cuts: [[S0, S1, open.sill, open.head]] });
  boarding(b, wallE, [L0, L1], [0, gable], { ...how, cuts: [[-door.half, door.half, 0, door.high]] });
  boarding(b, wallW, [L0, L1], [0, gable], { ...how, cuts: [[open.bay[0], L1, 0, open.high]] });
  const posts = [S0 + 0.1, ...open.bays.slice(1).map(([a], i) => (a + open.bays[i][1]) / 2), S1 - 0.1];
  for (const s of posts) for (const put of [wallN, wallS]) {
    beam(put, about(s, 0.1), [0.005, 0.2], [0, H]);
    // Braces from every post to the plate.
    for (const k of both) if (abs(s + k * 0.8) < S1) { b.shade = 0.55; b.rod("fir", put(s + k * 0.08, 0.11, H - 0.95), put(s + k * 0.8, 0.11, H - 0.1), 0.05, 0.05, 5); }
  }
  for (const put of [wallN, wallS]) { beam(put, [S0, S1], [0.005, 0.2], [H - 0.2, H]); beam(put, [S0, S1], [0.005, 0.12], [0.02, 0.2]); }
  beam(wallN, [S0, S1], [0.005, 0.09], [1.6, 1.72]);
  for (const z of [open.sill, open.head]) beam(wallS, [S0, S1], [-0.03, 0.13], [z - 0.05, z + 0.05], "fir", 0.72);
  for (const l of [L0 + 0.1, -door.half - 0.1, door.half + 0.1, L1 - 0.1]) beam(wallE, about(l, 0.1), [0.005, 0.2], [0, roofAt(l)]);
  for (const l of [L0 + 0.1, open.bay[0] - 0.1, L1 - 0.1]) beam(wallW, about(l, 0.1), [0.005, 0.2], [0, roofAt(l)]);
  beam(wallE, [-3.9, 3.9], [0.005, 0.16], [door.high, door.high + 0.2]); beam(wallW, [-3.9, 3.9], [0.005, 0.2], [open.high, open.high + 0.24]);
  // --- The roof: poles for rafters, and the boards over them. ---
  for (const side of both) {
    boarding(b, (x, y, z) => [x, side * house.half * (1 - z / slope), H + (house.rise * z) / slope - 0.05 + y], [S0, S1], [0, slope], { paint: "board", tone: 0.7, wide: 0.3, gap: 0.014, rough: 0.45, backed: false });
    for (let i = 0; i < 17; i++) { const s = -9.5 + i * 1.19, at = (z) => [s, side * house.half * (1 - z / slope), H + (house.rise * z) / slope - 0.13]; b.shade = 0.5 + 0.15 * chance(i, side); b.rod("fir", at(0.05), at(slope), 0.062, 0.045, 6); }
  }
  // Tie beams, with a post to the ridge on each.
  for (const s of posts.slice(1, -1)) { b.shade = 0.55; b.block("fir", about(s, 0.09), [-3.95, 3.95], [H - 0.16, H + 0.06], 0.008); b.block("fir", about(s, 0.07), about(0, 0.07), [H + 0.06, H + house.rise - 0.16], 0.006); for (const k of both) b.rod("fir", [s, k * 2.6, H + 0.05], [s, k * 0.9, H + house.rise * 0.72], 0.05, 0.05, 5); }
  b.shade = 0.5; b.block("fir", [S0, S1], about(0, 0.05), [H + house.rise - 0.3, H + house.rise - 0.1], 0.006);

  // --- The bench between two posts, with what an engineer wants. ---
  const { s: [t0, t1], l: [k0, k1], z: tz } = table;
  b.shade = 0.85; b.block("fir", [t0, t1], [k0, k1], [tz - 0.06, tz], 0.006);
  for (const s of [t0 + 0.1, t1 - 0.1]) b.block("fir", about(s, 0.05), [k0 + 0.05, k1 - 0.05], [0, tz - 0.06], 0.005);
  oilCan(b, [1.25, -3.7, tz], 1.1, 0.5); wad(b, "linen", [0.95, -3.55, tz + 0.04], 0.09, 4);
  // A file, a hammer and a wrench for the saw and the nuts.
  b.shade = 0.9; b.block("worn", [0.72, 1.06], about(-3.42, 0.014), [tz, tz + 0.008], 0.002).rod("ash", [0.6, -3.42, tz + 0.01], [0.73, -3.42, tz + 0.006], 0.014, 0.008, 7);
  b.rod("ash", [1.1, -3.4, tz + 0.02], [1.42, -3.52, tz + 0.02], 0.014, 0.012, 7).block("iron", about(1.43, 0.025), about(-3.52, 0.065), [tz, tz + 0.05], 0.006);
  coat(b, wallN, 2.3, 1.75, "drab", 0.7, 0.85, 3); hat(b, wallN, 2.85, 1.8, "soot", 1); coat(b, wallN, 3.4, 1.75, "walnut", 0.8, 0.85, 5); broom(b, wallN, 4.2);
  bucket(b, [barrel.at[0] + 0.62, barrel.at[1] - 0.15, 0], { r: 0.14, high: 0.26, water: 0.5, seed: 2 });
  // --- Water from the springs on the hill: a trough of two boards, in through the wall and over the barrel. ---
  cask(b, [...barrel.at, 0], [...barrel.at, barrel.high], barrel.r, { open: 0.15, tone: 0.75 });
  b.shade = 0.9; b.turned("wet", [...barrel.at, 0.82], [...barrel.at, 0.822], [[0, barrel.r * 0.9], [1, 0.001]], 18);
  const [bs, bl] = barrel.at;
  for (const k of both) { b.shade = 0.85; b.face("board", [bs, L0 - 0.3, 1.42], [bs, bl, 1.36], [bs + k * 0.13, bl, 1.5], [bs + k * 0.13, L0 - 0.3, 1.56]).face("board", [bs + k * 0.13, L0 - 0.3, 1.56], [bs + k * 0.13, bl, 1.5], [bs, bl, 1.36], [bs, L0 - 0.3, 1.42]); }
  b.shade = 1; b.face("wet", [bs - 0.05, L0 - 0.3, 1.475], [bs + 0.05, L0 - 0.3, 1.475], [bs + 0.05, bl, 1.415], [bs - 0.05, bl, 1.415]);
  b.rod("water", [bs, bl + 0.01, 1.4], [bs, bl + 0.05, 0.82], 0.018, 0.012, 7, 0);
  // --- Sawdust in low drifts under the saw and behind it, one over the other, and a few splinters on them. ---
  for (let i = 0; i < 34; i++) {
    const q = chance(i, 1) ** 1.4, s = saw.s + 0.15 - 2.7 * q, l = saw.l - 0.12 + 0.75 * (chance(i, 2) - 0.5) * (1 - 0.3 * q), wide = (0.2 + 0.24 * chance(i, 3)) * (1 - 0.4 * q), high = (0.05 + 0.12 * chance(i, 4)) * (1 - 0.65 * q);
    b.shade = 0.95 + 0.25 * chance(i, 5);
    b.turned("sawdust", [s, l, 0], [s, l, high], [[0, wide], [0.3, wide * 0.72], [0.65, wide * 0.42], [0.9, wide * 0.17], [1, 0.004]], 14);
  }
  for (let i = 0; i < 40; i++) { const s = saw.s - 2.6 * chance(i, 11), l = saw.l - 0.1 + 1.2 * (chance(i, 12) - 0.5), a = 6 * chance(i, 13), d = 0.05 + 0.09 * chance(i, 14); b.shade = 0.9 + 0.3 * chance(i, 15); b.rod("split", [s, l, 0.006], [s + d * Math.cos(a), l + d * Math.sin(a), 0.01], 0.005, 0.003, 4); }
  for (const [s, l, z] of lanterns) { b.shade = 0.6; b.rod("iron", [s, l, z + 0.3], [s, l, min(H - 0.1, roofAt(l))], 0.004, 0.004, 4, 0); lantern(b, (x, y, h) => [s + x, l, h], 0, z + 0.3, 0); }
  // Bricks before the fire, and bearers under the lumber.
  for (let i = 0; i < 4; i++) for (let j = 0; j < 11; j++) { b.shade = 0.65 + 0.4 * abs(sin(i * 7.1 + j * 3.3)); b.box("brick", [boiler.s[0] - 1 + i * 0.205, boiler.s[0] - 0.805 + i * 0.205], [-3.88 + j * 0.124, -3.765 + j * 0.124], [0, 0.022]); }
  for (const s of [pile.s[0] + 0.4, (pile.s[0] + pile.s[1]) / 2, pile.s[1] - 0.4]) { b.shade = 0.75; b.block("board", about(s, 0.06), [pile.l[0] - 0.05, pile.l[1] + 0.05], [0, 0.1], 0.008); }
  // Stakes that keep the slabs off the wall and off the way.
  for (const l of slabs.l) for (const s of slabs.s) { b.shade = 0.7; b.rod("bark", [s, l, 0], [s, l, slabs.high + 0.15], 0.035, 0.03, 6); }
  void without;
  kit.add(b, "house");
  return {};
}
