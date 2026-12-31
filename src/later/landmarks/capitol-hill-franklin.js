// Three houses under Lake View Avenue and the laundry on Lake Union below them, about 1894.
//
//   cap-hill-1117-franklin    the square house with a hipped roof
//   cap-hill-1123-franklin    the narrow house with a gable to the street and a bay toward the lake
//   cap-hill-1122-east-park   the big house with two storeys, a bay and a low wing
//   cap-hill-laundry          the washing hall on its wharf, with the sheds round it and the iron chimney
//
// Measured: heights, roofs and the sides toward the south and west, in photograph JR, whose camera is solved in
// seattle/fits/fit_capitol_hill.py. The houses have the plans of the Sanborn map of 1893, the laundry that of 1905.
// The sides toward the north and east are guesses, and so are the colours.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { corners } from "./public-parts.js";

const trim = "white", clean = { trim, ring: 0.12, bars: [1, 2] };

// The three houses have u along the street to the north-east and v up the lot to the north-west.
register("cap-hill-1117-franklin", (kit) => {
  const skin = "roof/shingle", eave = 5.6, f = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  const main = [-3.6, -3.75, 3.6, 3.5], [a, b, c, d] = corners(main);
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) kit.wall(p, q, eave, f);
  kit.hip(main, eave, 1.7, { over: 0.75, skin, trim });
  kit.chimney([0, 0], eave + 1.2, 8.15);
  // Two windows one above the other and an opening of the basement, as JR has them.
  for (const [y, h] of [[3.55, 1.7], [1.25, 1.6]]) opening(kit, d, a, { ...clean, x: 2, y, w: 0.9, h });
  opening(kit, d, a, { ...clean, x: 2, y: 0.15, w: 0.8, h: 0.5, bars: [2, 1], sill: false });
  // The porch across the front.
  const porch = [-3.35, -5.7, 3.5, main[1]];
  kit.lean(porch, 2.75, 3.2, { up: "back", over: 0.2, skin, trim });
  kit.box([porch[0], porch[1], 0.2], [porch[2], porch[3], 0.35], "deck/plank", { under: true });
  for (const u of [-3.25, -1, 1.2, 3.4]) kit.post([u, porch[1] + 0.12], -0.6, 2.75, 0.16, trim);
  // Guesses: the front, the other sides and the small porch toward the lake.
  opening(kit, a, b, { ...clean, x: 3.7, y: 0.35, w: 0.95, h: 2.1, bars: [1, 1], sill: false });
  for (const x of [1.7, 5.6]) opening(kit, a, b, { ...clean, x, y: 0.95, w: 0.9, h: 1.5 }), opening(kit, a, b, { ...clean, x, y: 3.55, w: 0.9, h: 1.6 });
  for (const wall of [[b, c], [c, d]]) for (const x of [2, 5.2]) for (const y of [1.1, 3.55]) opening(kit, ...wall, { ...clean, x, y, w: 0.85, h: 1.55 });
  const side = [-5, 0.95, main[0], 3.5];
  kit.lean(side, 2.2, 2.7, { up: "right", over: 0.15, skin, trim });
  for (const v of [1.05, 3.4]) kit.post([-4.9, v], -0.8, 2.2, 0.14, trim);
});

register("cap-hill-1123-franklin", (kit) => {
  const skin = "roof/shingle", eave = 5.2, rise = 1.95, f = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  const main = [-2.55, -4.3, 2.55, 4.2], [a, b, c, d] = corners(main);
  kit.wall(a, b, eave, f, { gable: rise });
  kit.wall(b, c, eave, f);
  kit.wall(c, d, eave, f, { gable: rise });
  kit.wall(d, a, eave, f);
  kit.gable(main, eave, rise, { along: "v", over: 0.7, skin, trim });
  kit.chimney([0, -0.2], eave + 1.4, 8.2, { wide: 0.5, deep: 0.5 });
  // The bay toward the lake, under a roof that carries on that of the house.
  const bay = [-3.45, 0.95, main[0], 4.25], [p, q, r, s] = corners(bay);
  kit.wall(p, q, 3.6, f);
  kit.wall(r, s, 3.6, f);
  kit.wall(s, p, 3.3, f);
  kit.lean(bay, 3.3, 4.45, { up: "right", over: 0.25, skin, trim });
  for (const x of [0.75, 2.4]) opening(kit, s, p, { ...clean, x, y: 1, w: 0.85, h: 1.7 });
  // The round light in the gable of the front is seen, the rest of the front is a guess.
  opening(kit, a, b, { ...clean, x: 2.55, y: eave + 0.45, w: 0.75, h: 0.75, head: "round", sides: 8 });
  opening(kit, a, b, { ...clean, x: 1.5, y: 3.35, w: 0.85, h: 1.5 });
  opening(kit, a, b, { ...clean, x: 3.6, y: 3.35, w: 0.85, h: 1.5 });
  opening(kit, a, b, { ...clean, x: 3.7, y: 0.3, w: 0.95, h: 2.1, bars: [1, 1], sill: false });
  opening(kit, a, b, { ...clean, x: 1.5, y: 0.9, w: 0.95, h: 1.55 });
  for (const x of [2, 6]) opening(kit, b, c, { ...clean, x, y: 0.9, w: 0.85, h: 1.55 });
  opening(kit, c, d, { ...clean, x: 2.5, y: 0.9, w: 0.85, h: 1.55 });
  const porch = [-2.6, -6.35, 2.5, main[1]];
  kit.lean(porch, 2.55, 3, { up: "back", over: 0.2, skin, trim });
  kit.box([porch[0], porch[1], 0.15], [porch[2], porch[3], 0.3], "deck/plank", { under: true });
  for (const u of [-2.45, 0, 2.35]) kit.post([u, porch[1] + 0.12], -0.4, 2.55, 0.15, trim);
});

// Its street, East Park Drive, is at the back here, toward the north-west.
register("cap-hill-1122-east-park", (kit) => {
  const skin = "roof/shingle", eave = 5.6, f = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  const main = [-3.7, -4.2, 3.6, 4.4], [a, b, c, d] = corners(main);
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) kit.wall(p, q, eave, f);
  // A steep hipped roof with a short crest, and lower ones that lean on it to the north and east.
  kit.hip(main, eave, 4.4, { over: 0.45, skin, trim });
  kit.hip([-3.7, 0.2, -0.2, 4.2], eave, 2.95, { over: 0.4, skin, trim });
  kit.gable([0, -4.4, 3.6, -1], eave, 3.1, { along: "u", over: 0.4, ends: [0, 0.4], skin, trim });
  for (const [at, z] of [[[0, -0.65], 10], [[0, 0.75], 10], [[-1.95, 2.45], 8.5], [[3.85, -2.7], 8.7]]) kit.finial(at, z, 0.75, "black");
  kit.fine(() => kit.screen([0, -0.65, 9.95], [0, 0.75, 9.95], 0.3, "cresting", "black"));
  // The bay toward the lake: two storeys, the lower one set back behind the door at its north end.
  const up = [-4.85, -4.1, main[0], 0.2], low = [-4.85, -4.1, main[0], -0.75], [p, q, r, s] = corners(up), [k, l, m, n] = corners(low), split = 2.95;
  kit.wall(p, q, eave, f);
  kit.wall(n, k, split, f);
  kit.wall(m, n, split, f);
  kit.wall(s, p, eave - split, f, { from: split, foot: 0, gable: 1.75 });
  kit.wall(r, s, eave - split, f, { from: split, foot: 0 });
  kit.box([up[0], low[3], split - 0.12], [up[2], up[3], split], "boards/white", { under: true });
  kit.gable([up[0], up[1], 0, up[3]], eave, 1.75, { along: "u", over: 0.35, ends: [0.4, 0], skin, trim });
  kit.finial([up[0] - 0.4, -1.95], eave + 1.75, 0.7, trim);
  const wide = up[3] - up[1];
  opening(kit, s, p, { ...clean, x: wide - 2.35, y: 3.3, w: 0.95, h: 1.95 });
  opening(kit, s, p, { ...clean, x: wide - 2.35, y: 0.35, w: 0.95, h: 1.95 });
  opening(kit, d, a, { ...clean, x: 4.4, y: 0.2, w: 0.85, h: 2.1, bars: [1, 1], sill: false });
  // The open corner of the upper floor toward the south-east.
  opening(kit, a, b, { ...clean, x: 6.3, y: 3.5, w: 1, h: 1.7 });
  // The low wing toward the south, and a shed at its end.
  const wing = [-4.3, -8.25, 1.75, -4.2], [w0, w1, w2, w3] = corners(wing);
  kit.wall(w0, w1, 2.6, f, { gable: 2.45 });
  kit.wall(w1, w2, 2.6, f);
  kit.wall(w3, w0, 2.6, f);
  kit.gable(wing, 2.6, 2.45, { along: "v", over: 0.35, ends: [0.35, 0], skin, trim });
  for (const x of [0.9, 1.7]) opening(kit, w3, w0, { ...clean, x, y: 0.7, w: 0.5, h: 1.4 });
  const shed = [-3.7, -10.2, 1.7, wing[1]], [s0, s1, s2, s3] = corners(shed), rough = kit.facade({ on: "boards", paint: "white", trim, bays: 0, foot: "boards" });
  kit.wall(s0, s1, 1.8, rough);
  kit.wall(s1, s2, 1.8, rough);
  kit.wall(s3, s0, 1.8, rough);
  kit.lean(shed, 1.8, 2.5, { up: "back", over: 0.2, skin, trim });
  // Guesses: the porch and the windows toward the street, and the east side.
  const porch = [-3.6, main[3], 3.7, 6.9];
  kit.lean(porch, 2.7, 3.2, { up: "front", over: 0.25, skin, trim });
  kit.box([porch[0], porch[1], 0.15], [porch[2], porch[3], 0.35], "deck/plank", { under: true });
  for (const u of [-3.45, -1.1, 1.2, 3.55]) kit.post([u, porch[3] - 0.12], -0.4, 2.7, 0.17, trim);
  opening(kit, c, d, { ...clean, x: 3.6, y: 0.35, w: 1, h: 2.2, bars: [1, 1], sill: false });
  for (const x of [1.6, 5.7]) for (const y of [0.9, 3.5]) opening(kit, c, d, { ...clean, x, y, w: 0.95, h: 1.6 });
  for (const x of [2.2, 6.2]) for (const y of [0.9, 3.5]) opening(kit, b, c, { ...clean, x, y, w: 0.9, h: 1.6 });
});

// u runs along Eastlake Avenue to the north-east and v from its south gable at the street out over the lake.
register("cap-hill-laundry", (kit) => {
  const skin = "roof/shingle", eave = 5.3, ridge = 9.1, f = kit.facade({ on: "boards", paint: "barn", trim: "weathered", bays: 0, foot: "boards" });
  const plain = { trim: "weathered", ring: 0.1, bars: [2, 3] };
  const room = ([u0, v0, u1, v1], high, sides = [1, 1, 1, 1], gable = [0, 0, 0, 0]) => {
    const c = corners([u0, v0, u1, v1]);
    sides.forEach((on, i) => on && kit.wall(c[i], c[(i + 1) % 4], high, f, { gable: gable[i] }));
    return c;
  };
  // The wharf under all of it.
  kit.box([-10, 8.9, -0.3], [18, 27.4, -0.02], "deck/plank", { under: true });
  // The washing hall, two storeys, with one long roof from the street to the lake.
  const hall = [-3.55, 0, 3.55, 24], [a, b, c, d] = room(hall, eave, [1, 1, 1, 1], [ridge - eave, 0, ridge - eave, 0]);
  kit.gable(hall, eave, ridge - eave, { along: "v", over: 0.3, skin, trim: "weathered" });
  // Its gable at the street is lettered in JR, too small to read. The boards are left blank here.
  kit.bar(kit.onWall(a, b), 0.6, 6.5, eave - 0.45, eave - 0.05, 0.08, "plain/white");
  kit.bar(kit.onWall(a, b), 2.1, 5, eave + 0.7, eave + 1.25, 0.08, "plain/white");
  for (const x of [1.5, 5.6]) opening(kit, a, b, { ...plain, x, y: 2.9, w: 1, h: 1.6 });
  for (const wall of [[b, c], [d, a]]) for (let x = 2; x < 23; x += 3) opening(kit, ...wall, { ...plain, x, y: 3, w: 0.95, h: 1.4 });
  for (const x of [1.7, 3.55, 5.4]) opening(kit, c, d, { ...plain, x, y: 0.9, w: 1, h: 1.5 });
  // The sorting room with the office, and the marking room behind it, under lean roofs.
  const sort = [-8.6, 0, -3.55, 14.5], mark = [-7.8, 15.2, -3.55, 22];
  const [s0, s1, , s3] = room(sort, 3.2, [1, 0, 1, 1]);
  const [m0, , , m3] = room(mark, 3.8, [1, 0, 1, 1]);
  kit.lean(sort, 3.2, eave - 0.1, { up: "right", over: 0.25, skin, trim: "weathered" });
  kit.lean(mark, 3.8, eave - 0.1, { up: "right", over: 0.25, skin, trim: "weathered" });
  for (const x of [2.5, 6, 9.5, 12.8]) opening(kit, s3, s0, { ...plain, x, y: 1, w: 0.95, h: 1.4 });
  opening(kit, s0, s1, { ...plain, x: 2.6, y: 0.2, w: 1, h: 2.1, bars: [1, 1], sill: false });
  opening(kit, m3, m0, { ...plain, x: 3.4, y: 1, w: 0.95, h: 1.4 });
  // The shipping room, and the drying room, whose roof rises beside that of the hall.
  const ship = [3.55, 0, 9.3, 8.6], dry = [3.55, 8.6, 8.1, 14.5];
  room(ship, 3, [1, 1, 0, 0]);
  kit.lean(ship, 3, 4.6, { up: "left", over: 0.25, skin, trim: "weathered" });
  room(dry, 6.6, [1, 1, 1, 1], [1.8, 0, 1.8, 0]);
  kit.gable(dry, 6.6, 1.8, { along: "v", over: 0.25, skin, trim: "weathered" });
  // The boiler house, and the iron chimney, which stood nearer the hall than on the map of 1905.
  const boil = [10.2, 8.8, 17.2, 19.2], [, b1, b2] = room(boil, 3, [1, 1, 1, 1], [1.6, 0, 1.6, 0]);
  kit.gable(boil, 3, 1.6, { along: "v", over: 0.3, skin: "tinroof/tin", trim: "weathered" });
  for (const x of [2.5, 7.5]) opening(kit, b1, b2, { ...plain, x, y: 1, w: 1, h: 1.3 });
  kit.stack([7.4, 21], 0, 17.1, { wide: 0.8, skin: "iron" });
  // Three barrels of water on a stage beside the ridge, and the pipe from them.
  kit.box([0.5, 16.2, ridge - 0.45], [2.9, 23.6, ridge - 0.3], "deck/plank", { under: true });
  for (const v of [17.4, 20, 22.6]) kit.cylinder([1.7, v], ridge - 0.3, ridge + 0.85, 0.6, 0.55, { sides: 12, skin: "plain/weathered" });
  kit.beam([1.7, 22.6, ridge + 0.4], [5.8, 11.5, ridge + 0.1], 0.1, 0.1, "plain/iron");
  // West of it a barn at the street, and an open shed on posts over the shore.
  const barn = [-22.5, 0.5, -13.5, 8.9];
  room(barn, 3.1, [1, 1, 1, 1], [3.9, 0, 3.9, 0]);
  kit.gable(barn, 3.1, 3.9, { along: "v", over: 0.3, skin, trim: "weathered" });
  const open = [-24.3, 9.1, -8.9, 14];
  kit.box([open[0], open[1], -0.3], [-10, open[3], -0.02], "deck/plank", { under: true });
  kit.lean(open, 4.7, 5.3, { up: "back", over: 0.3, skin, trim: "weathered" });
  for (const v of [open[1] + 0.15, open[3] - 0.15]) for (let u = -24.1; u < -8.9; u += 3) kit.post([u, v], 0, v < 10 ? 4.7 : 5.2, 0.2, "timber/pile");
});
