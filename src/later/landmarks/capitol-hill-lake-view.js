// Two houses on Lake View Avenue, on the slope of Capitol Hill over Lake Union.
//
//   cap-hill-821-lake-view    the house with two gables below the plank walk, 821 Lake View
//   cap-hill-lake-view-bank   the cottage on the bank above, with a porch in its corner
//
// Measured: heights, roofs, windows and porches of the sides toward the south, in photograph JQ, whose camera is
// solved in seattle/fits/fit_capitol_hill.py. Plans follow the Sanborn map of 1893. The sides toward the lake and the
// north are guesses, and so are the colours.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { corners } from "./public-parts.js";



// The front looks up at the avenue. u runs to the north along it and v down to the lake. The main floor is level with
// the walk of the avenue, and the basement under it shows more and more of itself down the slope.
register("cap-hill-821-lake-view", (kit) => {
  const trim = "white", skin = "roof/weathered", floor = 3.5, eave = floor + 4.05, low = floor + 2.35;
  const f = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  const main = [-2.1, -4.85, 4.3, 2.7], [a, b, c, d] = corners(main), rise = 3.3;
  const rear = [-2.3, 2.7, 2.4, 6.1], back = corners(rear), wing = [-3.35, -1.36, -2.1, 2.5], [w0, w1, w2, w3] = corners(wing), peak = 2.05;
  // The block at the street has a steep gable at both ends.
  kit.wall(a, b, eave, f, { gable: rise });
  kit.wall(b, c, eave, f);
  kit.wall(c, d, eave, f, { gable: rise });
  kit.wall(d, a, eave, f);
  kit.gable(main, eave, rise, { along: "v", over: 0.35, skin, trim });
  // The rear is lower, under a roof of the same slope.
  kit.wall(back[1], back[2], low, f);
  kit.wall(back[2], back[3], low, f, { gable: 2.6 });
  kit.wall(back[3], back[0], low, f);
  kit.gable(rear, low, 2.6, { along: "v", over: 0.3, ends: [0, 0.3], skin, trim });
  // The side gable toward the south-west.
  kit.wall(w0, w1, eave, f);
  kit.wall(w2, w3, eave, f);
  kit.wall(w3, w0, eave, f, { gable: peak });
  kit.gable([wing[0], wing[1], 1.1, wing[3]], eave, peak, { along: "u", over: 0.3, ends: [0.35, 0], skin, trim });
  kit.chimney([0.3, 0], eave + 1.5, floor + 7.8);
  // The part toward the north on the map, under a lean roof.
  const bay = [4.3, -0.4, 5.6, 1.8], [e0, e1, e2, e3] = corners(bay);
  kit.wall(e0, e1, floor + 2.7, f);
  kit.wall(e1, e2, floor + 2.7, f);
  kit.wall(e2, e3, floor + 2.7, f);
  kit.lean(bay, floor + 2.7, floor + 3.5, { up: "left", over: 0.2, skin, trim });
  // The porch across the front.
  const porch = [-0.8, -6.2, 4.4, -4.85], head = floor + 2.95;
  kit.box([porch[0], porch[1], 1.2], [porch[2], porch[3], floor], "deck/plank");
  kit.lean(porch, head, head + 0.5, { up: "back", over: 0.2, skin, trim });
  for (const u of [porch[0] + 0.12, 1.4, porch[2] - 0.12]) kit.post([u, porch[1] + 0.12], floor, head, 0.24, trim);
  // The windows that JQ shows: a pair of narrow ones in the side gable, a wide one below it and a pair in the
  // basement, one beside the street and one in the rear.
  const side = (x, y, w, h, bars = [1, 2]) => opening(kit, w3, w0, { x, y: floor + y, w, h, trim, ring: 0.12, bars });
  side(1.75, 3.45, 0.42, 1.65), side(2.4, 3.45, 0.42, 1.65), side(2.3, 0.6, 1.1, 1.7, [2, 2]);
  side(1.95, -2.3, 0.5, 1.55), side(2.6, -2.3, 0.5, 1.55);
  opening(kit, d, a, { x: 5.85, y: floor + 0.45, w: 0.75, h: 1.7, trim, ring: 0.12, bars: [1, 2] });
  opening(kit, back[3], back[0], { x: 2.7, y: floor + 1.35, w: 0.75, h: 0.95, trim, ring: 0.12, bars: [2, 2] });
  // Guesses: the front, the north side and the rear.
  opening(kit, a, b, { x: 2.7, y: floor, w: 0.95, h: 2.15, trim, ring: 0.12, bars: [1, 1], sill: false });
  opening(kit, a, b, { x: 5, y: floor + 0.55, w: 0.9, h: 1.7, trim, ring: 0.12, bars: [1, 2] });
  opening(kit, a, b, { x: 3.2, y: floor + 4.2, w: 0.85, h: 1.5, trim, ring: 0.12, bars: [1, 2] });
  opening(kit, b, c, { x: 2.2, y: floor + 0.5, w: 0.8, h: 1.7, trim, ring: 0.12, bars: [1, 2] });
  opening(kit, back[2], back[3], { x: 2.35, y: floor + 0.5, w: 0.8, h: 1.5, trim, ring: 0.12, bars: [1, 2] });
  kit.fine(() => {
    for (const [p, q] of [[back[3], back[0]], [w3, w0], [w0, w1], [d, a]]) kit.bar(kit.onWall(p, q), 0, Math.hypot(q[0] - p[0], q[1] - p[1]), floor - 0.12, floor, 0.05, "plain/" + trim);
    kit.rail([porch[0] + 0.1, porch[1] + 0.1], [porch[2] - 0.1, porch[1] + 0.1], floor, { high: 0.8 });
  });
});

// Broadside to the slope. u runs toward the south-east along it, and v up the hill.
register("cap-hill-lake-view-bank", (kit) => {
  const trim = "white", skin = "roof/shingle", eave = 3.5, rise = 2.1, f = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  const main = [-5.9, -1.95, 5.3, 2.05], [a, b, c, d] = corners(main), gabled = [-5.9, -1.95, 2.2, 2.05];
  const wing = [-2.5, -4.1, 1.2, -1.95], [p, q, r, s] = corners(wing), floor = 0.75;
  kit.wall(a, s, eave, f);
  kit.wall(r, b, eave, f);
  kit.wall(b, c, eave, f);
  kit.wall(c, d, eave, f);
  kit.wall(d, a, eave, f, { gable: rise });
  kit.gable(gabled, eave, rise, { along: "u", over: 0.35, ends: [0.35, 0], skin, trim });
  // The south-east end has a lower hipped roof that leans on the gable.
  const mid = 0.05, o = 0.35, end = main[2] + o, y0 = main[1] - o, y1 = main[3] + o, z = eave - 0.12;
  kit.wall([gabled[2], main[1]], [gabled[2], main[3]], 0.02, f, { from: eave, foot: 0, gable: rise });
  kit.plane([[gabled[2], y0, z], [end, y0, z], [gabled[2], mid, eave + 1.7]], skin);
  kit.plane([[end, y0, z], [end, y1, z], [gabled[2], mid, eave + 1.7]], skin);
  kit.plane([[end, y1, z], [gabled[2], y1, z], [gabled[2], mid, eave + 1.7]], skin);
  kit.plane([[gabled[2], y1, z], [end, y1, z], [end, y0, z], [gabled[2], y0, z]], "boards/white");
  // The gable in front, with a spike on its peak.
  kit.wall(p, q, eave, f, { gable: 2 });
  kit.wall(q, r, eave, f);
  kit.wall(s, p, eave, f);
  kit.gable([wing[0], wing[1], wing[2], mid], eave, 2, { along: "v", over: 0.3, ends: [0.4, 0], skin, trim });
  kit.finial([-0.65, wing[1] - 0.35], eave + 2, 0.8, trim);
  kit.chimney([3.5, 0.05], eave + 0.8, eave + 2.3);
  opening(kit, p, q, { x: 1.85, y: 1.25, w: 0.95, h: 1.65, trim, ring: 0.13, bars: [1, 2] });
  // The porch in the corner by the end wall, under a low roof of its own.
  const l = wing[2], w = main[2], low = 2.95, front = -3.9;
  kit.box([l, front, 0], [w, main[1], floor], "deck/plank");
  kit.lean([l, front, w, main[1]], low, eave - 0.05, { over: 0.25, skin, trim });
  kit.wall([4.3, front + 0.1], [w, front + 0.1], low - floor, f, { from: floor, foot: 0 });
  for (const u of [l + 0.15, 2.3, 4.2]) kit.post([u, front + 0.1], floor, low, 0.15, trim);
  opening(kit, r, b, { x: 1, y: floor, w: 0.9, h: 2.1, trim, ring: 0.12, bars: [1, 1], sill: false });
  opening(kit, r, b, { x: 2.5, y: floor + 0.6, w: 0.85, h: 1.45, trim, ring: 0.12, bars: [1, 2] });
  // A small closed porch at the other side of the gable, on posts with a brace.
  kit.box([-5.4, -3.5, 0.9], [wing[0], main[1], 1], "deck/plank", { under: true });
  kit.lean([-5.4, -3.5, wing[0], main[1]], 2.9, 3.2, { over: 0.2, skin, trim });
  kit.wall([-4.8, -3.4], [wing[0], -3.4], 1.9, f, { from: 1, foot: 0 });
  for (const u of [-5.3, -4.8]) kit.post([u, -3.4], -0.6, 2.9, 0.13, trim);
  kit.fine(() => {
    kit.beam([-5.2, -3.4, -0.4], [-4.2, -3.4, 0.9], 0.1, 0.1, "plain/" + trim);
    kit.screen([l + 0.15, front + 0.1, low - 0.35], [4.2, front + 0.1, low - 0.35], 0.35, "fringe", trim);
  });
  for (const [x, wall] of [[2, [b, c]], [2.4, [c, d]], [7.6, [c, d]]]) opening(kit, ...wall, { x, y: 1.25, w: 0.85, h: 1.6, trim, ring: 0.12, bars: [1, 2] });
});
