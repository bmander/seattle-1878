import { UP, beltPit, cross, doors, engine, hole, inner, posts, shaft, tracks } from "./powerPlan.js";
import { LOWER, PI, about, abs, both, chance, cos, inside, max, min, order, piece, round, sin, without } from "./powerWalls.js";
import { barrel, oilCan } from "./powerThings.js";
// What one walks on in the power house, and what carries it: earth and planks in the smithy,
// boards on sleepers by the engines and dynamos, where a dry foot is worth something beside
// five hundred volts, brick and iron plates before the fires, and over them the car floor on
// its joists, girders and posts. Then the pits, and the oil room under the walk of Pine. The
// map gives the two rows of posts, the basement and the oil room lined with iron. The rest
// is common practice of the time. (The heights for the feet are in powerFloors.js.)
const [S0, S1] = inner.s, [L0, L1] = inner.l, flat = (x, y, z) => [x, y, z];
export const pitAt = tracks.l[tracks.pit.track];
export const PIT = { s: tracks.pit.s, l: about(pitAt, tracks.pit.half), z: UP - tracks.pit.deep }; // between the rails upstairs
const wheels = both.map((way) => [beltPit.s[0], engine.pit.s[1], ...order(way * engine.pit.l[0], way * engine.pit.l[1])]); // belt and wheel share one pit
const line = [...shaft.pit.s, L0, L1], CURB = 0.13;
const grown = ([a, b, c, d], e) => [a - e, b + e, c - e, d + e];
const smith = [cross.smithy - 0.12, cross.smithy + 0.12];

// Planks along s, none as wide as the next. top is the level of their upper side.
function planking(b, [s0, s1], [l0, l1], top, cuts, { seed = 0, wide = 0.2, more = 0.09, long = 3.6, dark = () => 1, tone = 1 } = {}) {
  b.along = "s";
  for (let l = l0, i = 0; l < l1 - 0.01; i++) {
    let w = wide + more * chance(i, seed + 71);
    if (l1 - l - w < 0.13) w = l1 - l;
    for (let s = s0, n = 0; s < s1 - 0.01; n++) {
      let e = s + long * (n ? 0.8 + 0.7 * chance(i, n + seed) : 0.35 + 0.8 * chance(i, seed + 5));
      if (s1 - e < 1.1) e = s1;
      const dice = chance(i * 3.1 + seed, n + 1), [paint, shade] = dice < 0.6 ? ["board", 1.2] : dice < 0.76 ? ["oak", 0.72] : dice < 0.95 ? ["grey", 0.95] : ["fir", 0.6];
      const z = top - 0.003 * chance(i, n + 60), gap = 0.003 + 0.005 * chance(i, 91);
      for (const [p, q, c, d] of without([s, e - 0.004, l, l + w - gap], cuts)) {
        const pieces = max(1, round((q - p) / 2.4));
        for (let k = 0; k < pieces; k++) {
          const [u, v] = [k, k + 1].map((x) => p + ((q - p) * x) / pieces);
          b.shade = tone * shade * (0.8 + 0.4 * chance(i * 1.7, n + 40)) * dark((u + v) / 2, (c + d) / 2);
          b.face(paint, [u, c + 0.006, z], [v, c + 0.006, z], [v, d - 0.006, z], [u, d - 0.006, z]);
          b.shade *= 0.6;
          b.face(paint, [u, c, z - 0.012], [v, c, z - 0.012], [v, c + 0.006, z], [u, c + 0.006, z]).face(paint, [u, d - 0.006, z], [v, d - 0.006, z], [v, d, z - 0.012], [u, d, z - 0.012]);
        }
      }
      s = e;
    }
    l += w;
  }
  b.shade = 0.35 * tone;
  for (const [p, q, c, d] of without([s0, s1, l0, l1], cuts)) b.face("floor", [p, c, top - 0.013], [q, c, top - 0.013], [q, d, top - 0.013], [p, d, top - 0.013]);
  b.along = null;
}
const near = (x, a, w) => Math.exp(-(((x - a) / w) ** 2));
// Grease drips along the tracks, and feet have cleaned the ways beside them.
const used = (s, l) => (1 - 0.34 * near(l, tracks.l[0], 0.55) * (s < tracks.s[0][1] ? 1 : 0) - 0.34 * near(l, tracks.l[1], 0.55) * (s < tracks.s[1][1] ? 1 : 0)) * (1 + 0.22 * near(l, 2.4, 0.7) + 0.2 * near(l, -3.6, 0.7) + 0.25 * near(l, 0, 0.6) * (s > 36 ? 1 : 0));
export function decks() {
  const b = inside(5);
  // The engine room, with a way worn along the middle and before the dynamos.
  planking(b, [smith[1], cross.fire[0]], [L0, L1], 0, [grown(line, CURB), ...wheels.map((w) => grown(w, CURB))], { seed: 3, tone: 0.72, dark: (s, l) => 1 + 0.2 * near(l, 0, 1.0) + 0.15 * near(s, 38.9, 0.6) - 0.15 * near(s, 49, 9) * near(abs(l), 7.5, 1.2) });
  // The car floor, over everything.
  planking(b, [S0, cross.fire[0]], [L0, L1], UP, [[...PIT.s, ...PIT.l], [...hole.s, ...hole.l]], { seed: 17, wide: 0.22, long: 4.4, dark: used });
  // It runs out through the doors to the walk.
  for (const d of doors.cars) planking(b, [-0.02, S0], about(d.l, d.wide / 2), UP, [], { seed: d.l, dark: () => 0.8 });
  b.shade = 0.8;
  piece(b, "stone", flat, [-0.03, S0 + 0.02], about(doors.office.l, doors.office.wide / 2), [UP - 0.14, UP + 0.008]);
  piece(b, "oak", flat, doors.drive.s, [L1 - 0.02, L1 + 0.41], [UP - 0.2, UP + 0.006]);
  // The smith wants earth under his feet, with cinders trodden into it.
  const n = 60, m = 28, at = (i, j) => { const s = S0 + ((smith[0] - S0) * i) / n, l = L0 + ((L1 - L0) * j) / m; return [s, l, -0.02 - 0.007 * (sin(s * 1.9 + 2 * sin(l * 1.1)) + sin(l * 2.7 - s * 0.8))]; };
  b.shade = 0.62;
  b.surface("dust", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i, j))));
  // Planks to walk on, from the dynamos to the fire and down the room.
  const board = (s, l, seed) => { b.shade = 0.75 + 0.45 * chance(seed, 2); const e = 0.02 * (chance(seed, 3) - 0.5); piece(b, chance(seed, 5) < 0.6 ? "board" : "grey", (x, y, z) => [x, y + e * (x - s[0]) * 0.4, z], s, l, [-0.03, 0.011 + 0.004 * chance(seed, 4)]); };
  for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) { const to = smith[0] - 0.02 - 4 * i - (i ? 0.7 * k : 0), from = max(5.4, smith[0] - 0.02 - 4 * (i + 1) - 0.7 * k); if (to - from > 0.6) board([from, to - 0.02], [-0.45 + 0.3 * k, -0.165 + 0.3 * k], i * 7 + k); }
  for (let k = 0; k < 5; k++) for (let i = 0; i < 2; i++) board([31.9 + 0.27 * k, 32.15 + 0.27 * k], i ? [-6.1, -3.35] : [-3.33, -0.47], 40 + i * 5 + k);
  // Sills of the doors between.
  b.shade = 0.75;
  piece(b, "stone", flat, [smith[0] - 0.02, smith[1] + 0.02], doors.smithy.l, [-0.1, 0.014]);
  piece(b, "worn", flat, [cross.fire[0] - 0.03, cross.fire[1] + 0.03], doors.fire.l, [-0.1, 0.016]);
  b.block("stone", [S1 - 0.02, 78.6], doors.stoke.l, [-0.1, 0.2], 0.015);
  piece(b, "worn", flat, [S1 - 0.028, S1 + 0.04], doors.stoke.l, [0.0, 0.205]);
  // Curbs round the pits: timber by the shaft, dressed stone where the wheels turn.
  b.shade = 0.7;
  for (const s of [line[0] - CURB, line[1]]) piece(b, "oak", flat, [s, s + CURB], [L0, L1], [-0.13, 0.004]);
  b.shade = 0.95;
  for (const [s0, s1, l0, l1] of wheels) {
    for (const l of [[l0 - CURB, l0], [l1, l1 + CURB]]) for (let i = 0; i < 7; i++) b.block("stone", [s0 - CURB + ((s1 - s0 + 2 * CURB) * i) / 7 + 0.004, s0 - CURB + ((s1 - s0 + 2 * CURB) * (i + 1)) / 7 - 0.002], l, [-0.12, 0.016], 0.008);
    for (const s of [[s0 - CURB, s0], [s1, s1 + CURB]]) b.block("stone", s, [l0, l1], [-0.12, 0.016], 0.008);
  }
  return b;
}
// The brick of floors and pits. It goes into the mesh of the walls.
export function paving(b) {
  b.along = "s";
  b.shade = 1;
  const face = (...q) => b.face("brick", ...q);
  for (const [p, q, c, d] of without([cross.fire[1], S1, L0, L1], [PLATES])) face([p, c, 0], [q, c, 0], [q, d, 0], [p, d, 0]);
  const box = ([s0, s1, l0, l1], z) => {
    b.open = 4; face([s0, l0, z], [s1, l0, z], [s1, l1, z], [s0, l1, z]);
    b.open = 5; const r = [[s0, l0], [s1, l0], [s1, l1], [s0, l1]]; r.forEach((p, i) => { const q = r[(i + 1) % 4]; face([...p, z], [...q, z], [...q, 0], [...p, 0]); });
  };
  box(line, shaft.pit.z);
  for (const w of wheels) box(w, beltPit.z);
}
// Iron plates where the coal is thrown, in two rows along the fronts.
const PLATES = [72.85, 75.05, -7.35, L1];
export function plates() {
  const b = inside(5), [s0, s1, l0, l1] = PLATES, n = 14, w = (l1 - l0) / n;
  b.shade = 0.3; b.face("soot", [s0, l0, -0.004], [s1, l0, -0.004], [s1, l1, -0.004], [s0, l1, -0.004]);
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
    const s = j ? [s0 + 1.1, s1] : [s0, s0 + 1.096], l = [l0 + i * w, l0 + (i + 1) * w - 0.006], z = 0.004 * chance(i, j);
    b.shade = 0.75 + 0.4 * chance(i, j + 4);
    b.block("cast", s, l, [-0.012, 0.004 + z], 0.004);
    // A rough face, that no boot slides on when it is wet.
    b.shade *= 1.15;
    for (let p = 0; p < 9; p++) for (let q = 0; q < 10; q++) { const x = s[0] + 0.07 + p * 0.119, y = l[0] + 0.06 + q * 0.115, k = (p + q) % 2 ? 1 : -1, e = 0.03, d = 0.008; b.face("worn", [x - e, y - k * e, 0.0052 + z], [x + d, y - k * d, 0.0056 + z], [x + e, y + k * e, 0.0052 + z], [x - d, y + k * d, 0.0056 + z]); }
  }
  return b;
}

// --- What carries the car floor. In the engine room the timber is whitewashed like the walls.
const STEP = 0.46, joists = Array.from({ length: 134 }, (_, k) => 0.78 + STEP * k).filter((s) => abs(s - cross.smithy) > 0.2 && s < 62.3);
const wood = (s) => (s < cross.smithy ? ["floor", 0.95] : ["weather", 1.5]);
const stairwell = [hole.s[0] - 0.1, hole.l[0] - 0.1, hole.l[1] + 0.1]; // the trimmer, and the headers at both ends of the hole
export function frame() {
  const b = inside(4), [G0, G1] = posts.l;
  // The planks from below.
  b.along = "s";
  for (let l = L0, i = 0; l < L1 - 0.01; i++) {
    const w = min(L1 - l, 0.24 + 0.05 * chance(i, 3));
    for (let s = S0, n = 0; s < cross.fire[0]; n++) {
      const e = min(cross.fire[0], s + 3.5 + 2 * chance(i, n + 9));
      for (const [p, q, c, d] of without([s, e - 0.004, l, l + w - 0.004], [grown([...PIT.s, ...PIT.l], 0.24), [...hole.s, ...hole.l], [...smith, L0, L1]])) { const [paint, tone] = wood(p); b.shade = tone * (0.72 + 0.35 * chance(i, n + 2)); b.face(paint, [p, c, LOWER], [q, c, LOWER], [q, d, LOWER], [p, d, LOWER]); }
      s = e;
    }
    l += w;
  }
  // Joists from wall to girder and from girder to girder, lapped side by side where they meet.
  for (const [k, s] of joists.entries()) for (const [i, l] of [[L0, G0 + 0.2], [G0 - 0.2, G1 + 0.2], [G1 - 0.2, L1]].entries()) {
    const x = s + (i === 1 ? 0.1 : 0), over = [x, x + 0.09], [paint, tone] = wood(s);
    b.shade = tone * (0.8 + 0.3 * chance(k, i)); b.along = "l";
    const cut = (q) => piece(b, paint, flat, over, q, [3.25, LOWER], 47);
    if (i === 2 && x + 0.09 > stairwell[0]) { cut([l[0], stairwell[1]]); cut([stairwell[2], l[1]]); continue; }
    if (i === 2 && x + 0.09 > PIT.s[0] - 0.12 && x < PIT.s[1] + 0.12) { cut([l[0], PIT.l[0] - 0.24]); cut([PIT.l[1] + 0.24, l[1]]); continue; }
    cut(l);
  }
  // Trimmers of the stairs, and a lining of boards in the thickness of the floor.
  const [white, tone] = wood(60); b.along = null; b.shade = tone * 0.9;
  piece(b, white, flat, [stairwell[0] - 0.1, stairwell[0] + 0.07], [G1, L1], [3.2, LOWER]);
  for (const l of stairwell.slice(1)) piece(b, white, flat, [stairwell[0] + 0.07, cross.fire[0]], order(l, l + (l < 5 ? 0.07 : -0.07)), [3.22, LOWER]);
  b.shade = 0.8;
  piece(b, "board", flat, [hole.s[0] - 0.025, hole.s[0]], hole.l, [3.2, UP + 0.012]);
  for (const l of hole.l) piece(b, "board", flat, hole.s, order(l, l + (l < 5 ? -0.025 : 0.025)), [3.2, UP + 0.012]);
  // Girders, bolsters and posts.
  const stops = [S0, ...posts.s, cross.fire[0]];
  for (const l of posts.l) {
    for (let i = 1; i < stops.length; i++) for (const [p, q] of without([stops[i - 1] + 0.004, stops[i] - 0.004, 0, 1], [[...smith, 0, 1]])) { const [paint, t] = wood((p + q) / 2); b.shade = t * (0.85 + 0.2 * chance(i, l)); b.block(paint, [p, q], about(l, 0.15), [2.92, 3.25], 0.014); }
    for (const [i, s] of posts.s.entries()) {
      const [paint, tone] = wood(s), h = posts.wide / 2;
      b.shade = tone * 0.85; b.along = "s";
      b.cut(paint, "l", about(l, 0.15), [[s - 0.52, 2.72], [s + 0.52, 2.72], [s + 0.68, 2.84], [s + 0.68, 2.918], [s - 0.68, 2.918], [s - 0.68, 2.84]], { bevel: 0.01 });
      b.along = null;
      b.shade = tone * (0.85 + 0.15 * chance(i, l + 9));
      b.block(paint, about(s, h), about(l, h), [s < cross.smithy ? 0.1 : 1.35, 2.718], 0.024);
      // Paint to the height of a shoulder, so that one sees them in the dark and can wipe them.
      if (s > cross.smithy) { b.shade = 1; b.block("green", about(s, h + 0.002), about(l, h + 0.002), [0.1, 1.35], 0.024); }
      b.shade = 0.8; b.block("stone", about(s, 0.19), about(l, 0.19), [-0.06, 0.1], 0.02);
      b.shade = 0.8; b.block("cast", about(s, h + 0.014), about(l, h + 0.014), [0.1, 0.17], 0.006);
    }
  }
  return b;
}
// Iron dogs over the joints, bolts, and the bridging that keeps the joists from turning.
export function frameIron() {
  const b = inside(4);
  for (const l of posts.l) for (const s of posts.s) for (const q of both) {
    const y = l + q * 0.15, dog = (z, dx) => b.pipe("iron", [[s - dx, y - q * 0.03, z - 0.01], [s - dx, y + q * 0.016, z], [s + dx, y + q * 0.016, z + 0.008], [s + dx, y - q * 0.03, z - 0.002]], 0.009, { bend: 0.012, n: 6 });
    b.shade = 0.8;
    dog(3.0, 0.16); dog(3.15, 0.19);
    b.studs("worn", [-0.42, 0.42].flatMap((x) => [2.99, 2.82].map((z) => [s + x, y + q * 0.0015, z])), [0, q, 0], 0.02, 0.7);
  }
  const all = joists.filter((s) => (s < PIT.s[0] - 0.8 || s > PIT.s[1] + 0.8) && s < 60.6);
  for (const [k, s] of all.entries()) {
    if (!all[k + 1] || all[k + 1] - s > 0.6) continue;
    for (const [i, l] of [-5.95, 0, 5.95].entries()) for (const q of both) {
      const x = s + (i === 1 ? 0.1 : 0) + 0.09, w = STEP - 0.09, [paint, tone] = wood(s), y = l + q * 0.03, z = q < 0 ? [3.29, 3.43] : [3.43, 3.29];
      b.shade = tone * (0.7 + 0.35 * chance(k, i + q)); b.along = "s";
      for (const e of both) {
        b.face(paint, [x, y - 0.022, z[0] + e * 0.02], [x + w, y - 0.022, z[1] + e * 0.02], [x + w, y + 0.022, z[1] + e * 0.02], [x, y + 0.022, z[0] + e * 0.02]);
        b.face(paint, [x, y + e * 0.022, z[0] - 0.02], [x + w, y + e * 0.022, z[1] - 0.02], [x + w, y + e * 0.022, z[1] + 0.02], [x, y + e * 0.022, z[0] + 0.02]);
      }
      b.along = null;
    }
  }
  return b;
}
// The pit under the north track. From above it is a trench between the rails with steps at
// one end, from below a long box of planks that hangs in the ceiling of the smithy. Two beams
// from the wall to the posts carry it, and the heavy timbers under the rails with it.
export function carPit() {
  const b = inside(4), [s0, s1] = PIT.s, [l0, l1] = PIT.l, z = PIT.z, plank = 0.05;
  for (const l of [[l0 - 0.24, l0], [l1, l1 + 0.24]]) { b.shade = 0.75; b.block("oak", [s0 - 0.35, s1 + 0.35], l, [2.95, LOWER + 0.05], 0.01); piece(b, "oak", flat, [s0, s1], l[0] < l0 ? [l0 - 0.03, l0] : [l1, l1 + 0.03], [LOWER, UP - 0.002]); }
  for (const s of [[s0 - 0.2, s0], [s1, s1 + 0.2]]) { b.shade = 0.85; b.block("floor", s, [posts.l[1], l0 - 0.24], [3.0, LOWER], 0.01); b.block("floor", s, [l1 + 0.24, L1], [3.0, LOWER], 0.01); b.shade = 0.75; piece(b, "oak", flat, s, [l0, l1], [2.95, UP - 0.013]); }
  // Its sides and its bottom, two inches thick, black with drips.
  const side = (l) => { for (let i = 0; i < 3; i++) for (const [a, c] of [[s0, 26 + i], [26.004 + i, s1]]) { b.shade = 0.6 + 0.35 * chance(i, a + l[0]); piece(b, i % 3 ? "floor" : "board", flat, [a, c], l, [z + ((2.95 - z) * i) / 3, z + ((2.95 - z) * (i + 1)) / 3 - 0.004]); } };
  side([l0 - plank, l0]); side([l1, l1 + plank]);
  for (const s of [[s0 - plank, s0], [s1, s1 + plank]]) { b.shade = 0.7; piece(b, "floor", flat, s, [l0 - plank, l1 + plank], [z, 2.95]); }
  for (let i = 0; i < 5; i++) { b.shade = 0.45 + 0.25 * chance(i, 8); piece(b, "floor", flat, [s0 - plank, s1 + plank], [l0 - plank + (i * (l1 - l0 + 2 * plank)) / 5, l0 - plank + ((i + 1) * (l1 - l0 + 2 * plank)) / 5 - 0.005], [z - plank, z]); }
  for (const s of [24.28, 28.72]) {
    b.shade = 0.9; b.block("floor", about(s, 0.11), [posts.l[1] - 0.2, L1], [z - plank - 0.26, z - plank], 0.012);
    for (const l of [l0 - 0.12, l1 + 0.12]) { b.shade = 0.8; b.block("floor", about(s, 0.08), about(l, 0.069), [z - plank, 2.95], 0.01); }
    b.shade = 0.85; b.block("floor", about(s, 0.12), about(posts.l[1], 0.14), [z - plank - 0.62, z - plank - 0.262], 0.012);
    const [p, q] = s < 26 ? [24 - 0.2, s + 0.16] : [s - 0.16, 29 + 0.2];
    for (const h of [2.02, 1.88]) b.rod("iron", [p, posts.l[1], h], [q, posts.l[1], h], 0.012, 0.012, 7);
  }
  // Battens below, steps at the west end, iron on the edges and pools of oil.
  for (let s = s0 + 0.6; s < s1; s += 1.36) { b.shade = 0.75; piece(b, "board", flat, about(s, 0.06), [l0 - plank, l1 + plank], [z - plank - 0.03, z - plank]); }
  for (let i = 0; i < 4; i++) { b.shade = 0.9; piece(b, "oak", flat, [s0 + 0.01, s0 + 0.24 * (4 - i) - 0.02], [l0 + 0.3, l1 - 0.3], [z + 0.23 * i + 0.185, z + 0.23 * i + 0.225]); }
  for (const l of [l0 + 0.32, l1 - 0.32]) { b.shade = 0.75; b.along = [0.7, 0, -0.7]; b.cut("oak", "l", about(l, 0.02), [[s0 + 0.01, z], [s0 + 1.0, z], [s0 + 0.05, z + 0.92], [s0 + 0.01, z + 0.92]]); b.along = null; }
  b.shade = 0.7;
  for (const l of [l0, l1]) piece(b, "worn", flat, [s0, s1], about(l, 0.012), [UP - 0.05, UP + 0.001]);
  for (const s of [s0, s1]) piece(b, "worn", flat, about(s, 0.012), [l0, l1], [UP - 0.05, UP + 0.001]);
  for (const [s, r] of [[25.4, 0.4], [27.6, 0.3], [29.1, 0.24]]) b.face("oiled", ...Array.from({ length: 14 }, (_, i) => { const w = (i * PI) / 7, q = r * (0.8 + 0.3 * chance(i, s)); return [s + 1.3 * q * cos(w), pitAt + 0.1 + q * 0.8 * sin(w), z + 0.002]; }));
  return b;
}

// --- The oil room under the walk of Pine Street. The ground there lies about a metre over the
// floor of the engine room, so it had to be sunk, and one bends the head at the door.
const OIL = { s: [46.6, 48.95], l: [-11.25, -9.21], z: [-0.95, 0.88] };
export function oilRoom() {
  const b = inside(0), { s: [s0, s1], l: [l0, l1], z: [z0, z1] } = OIL, [d0, d1] = doors.oil.s, m = (d0 + d1) / 2;
  // Sheets of iron on every side, lapped and riveted.
  const sheet = (put, x0, x1, y0, y1, seed) => {
    const n = max(1, round((x1 - x0) / 0.8)), out = put(0, 0, 1).map((v, j) => v - put(0, 0, 0)[j]);
    for (let i = 0; i < n; i++) {
      const [a, c] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n), e = i % 2 ? 0.004 : 0;
      b.shade = 0.8 + 0.5 * chance(i, seed); b.along = null;
      b.face(chance(i, seed + 2) < 0.4 ? "rust" : "iron", put(a - 0.02, y0, e), put(c + 0.02, y0, e), put(c + 0.02, y1, e), put(a - 0.02, y1, e));
      b.shade = 0.7; b.studs("worn", Array.from({ length: 12 }, (_, k) => put(a, y0 + 0.06 + ((y1 - y0 - 0.12) * k) / 11, 0.004)), out, 0.009, 0.5);
    }
  };
  sheet((x, y, e) => [x, l0 + e, y], s0, s1, z0, z1, 1);
  sheet((x, y, e) => [s0 + e, x, y], l0, l1, z0, z1, 2); sheet((x, y, e) => [s1 - e, x, y], l0, l1, z0, z1, 3);
  sheet((x, y, e) => [x, y, z1 - e], s0, s1, l0, l1, 4); sheet((x, y, e) => [x, y, z0 + e], s0, s1, l0, l1, 5);
  sheet((x, y, e) => [x, l1 - e, y], s0, d0, z0, z1, 6); sheet((x, y, e) => [x, l1 - e, y], d1, s1, z0, z1, 7);
  b.shade = 0.8;
  b.face("iron", [d0, l1 + 0.02, z1 - 0.01], [d1, l1 + 0.02, z1 - 0.01], [d1, l1 + 0.02, doors.oil.high], [d0, l1 + 0.02, doors.oil.high]);
  b.face("iron", [d0, l1, z0], [d1, l1, z0], [d1, l1, 0], [d0, l1, 0]);
  piece(b, "stone", flat, doors.oil.s, [l1, L0 + 0.01], [-0.12, 0.008]);
  for (const s of [s0 + 0.55, s1 - 0.55]) piece(b, "rust", flat, about(s, 0.05), [l0, l1], [z1 - 0.12, z1 - 0.005]);
  // Steps of iron.
  for (let i = 1; i < 4; i++) { const l = l1 - 0.2 * i, z = -0.24 * i; b.shade = 0.8; piece(b, "worn", flat, [m - 0.36, m + 0.36], [l, l + 0.21], [z - 0.02, z]); }
  for (const s of [m - 0.38, m + 0.36]) piece(b, "rust", (x, y, z) => [x, l1 - y * 0.76, z0 * y + z], [s, s + 0.02], [0, 1], [-0.12, 0.02]);
  // Barrels on a skid with their taps, and one on end with a pump in it.
  for (const l of [l0 + 0.12, l0 + 0.72]) piece(b, "oak", flat, [s0 + 0.06, s0 + 1.45], about(l, 0.05), [z0, z0 + 0.12]);
  for (const [i, s] of [s0 + 0.4, s0 + 1.08].entries()) {
    barrel(b, [s, l0 + 0.03, z0 + 0.42], [s, l0 + 0.89, z0 + 0.42], 0.3, { tone: 0.75 + 0.2 * i, seed: 4 + i });
    b.rod("brass", [s, l0 + 0.88, z0 + 0.22], [s, l0 + 1.0, z0 + 0.21], 0.014, 0.011, 8).rod("brass", [s, l0 + 0.96, z0 + 0.21], [s, l0 + 0.96, z0 + 0.27], 0.005, 0.005, 6).rod("brass", [s - 0.03, l0 + 0.96, z0 + 0.27], [s + 0.03, l0 + 0.96, z0 + 0.27], 0.006, 0.006, 6);
    b.turned("tin", [s, l0 + 1.0, z0 + 0.01], [s, l0 + 1.0, z0 + 0.08], [[0, 0.11], [1, 0.13]], 14, 2);
  }
  barrel(b, [s1 - 0.42, l0 + 0.38, z0], [s1 - 0.42, l0 + 0.38, z0 + 0.88], 0.29, { tone: 0.7, seed: 9 });
  b.shade = 0.8; b.rod("iron", [s1 - 0.42, l0 + 0.5, z0 + 0.86], [s1 - 0.42, l0 + 0.5, z0 + 1.3], 0.02, 0.02, 9).pipe("iron", [[s1 - 0.42, l0 + 0.5, z0 + 1.22], [s1 - 0.42, l0 + 0.78, z0 + 1.22], [s1 - 0.42, l0 + 0.78, z0 + 1.08]], 0.012, { bend: 0.05, n: 7 });
  b.shade = 0.75; piece(b, "iron", flat, [s1 - 0.3, s1 - 0.01], [l0 + 0.95, l1 - 0.1], [-0.12, -0.105]);
  for (let i = 0; i < 4; i++) oilCan(b, [s1 - 0.16, l0 + 1.08 + 0.24 * i, -0.104], 0.9 + 0.5 * chance(i, 3), 2 + i, i % 2 ? "copper" : "tin");
  for (let i = 0; i < 3; i++) { b.shade = 0.8; const l = l0 + 1.1 + 0.3 * i; b.turned("tin", [s1 - 0.2, l, z0], [s1 - 0.2, l, z0 + 0.36], [[0, 0.12], [0.7, 0.12], [0.85, 0.05], [1, 0.045]], 14, 3); }
  return b;
}
