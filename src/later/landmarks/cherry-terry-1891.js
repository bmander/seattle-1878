// The houses in the foreground of photograph DT, about Cherry, Terry and Boren in 1891: 1002
// Cherry with the sheds on its alley, the cottage across the street, 923 and 919 Cherry, the
// double house 701 and 703 Boren, and 1120 Jefferson further off.
//
// Measured with the camera of seattle/fits/fit_coppins.py: walls, eaves, ridges, chimneys and
// the windows of the sides that the photograph shows, which are those to the north and west.
// Outlines follow the Sanborn map of 1893 where a house is on it. The other sides, the doors
// and all colours are guesses. See docs/research/coppins-water-works.md.
//
// Places are those of the walk in metres and heights are elevations, as in the picture.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { bargeTruss, door, opening, sides } from "./church-parts.js";

const roof = "roof/shingle";
// Draws in the places of the walk, whichever way the record is turned. y makes an elevation a
// height above the ground floor.
const inWalk = (draw) => (kit, record) => {
  const [u, v] = record.at, t = ((record.turn ?? 0) * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
  kit.at({ at: [-u * c - v * s, u * s - v * c], turn: -(record.turn ?? 0) }, () => draw(kit, (z) => z - record.floor, record));
};
// A block from west, south, east, north, eave and ridge.
const part = (y, [l, f, r, b], eave, ridge, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high: y(eave), rise: Math.max(0.05, ridge - eave), skin: roof, over: 0.3, ...more });
const boards = (kit, paint, trim, more) => kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "boards", ...more });
// Windows in a side of a block: middles along it, sill and head as elevations.
const lights = (kit, y, [l, f, r, b], side, places, sill, head, w, more) => {
  const [S, E, N, W] = sides(l, f, r, b), wall = { south: S, east: E, north: N, west: W }[side];
  for (const p of places) opening(kit, ...wall, { x: { south: p - l, east: p - f, north: r - p, west: b - p }[side], y: y(sill), w, h: head - sill, bars: [1, 2], ...more });
};
const chimney = (kit, y, at, z0, z1, wide, skin = "brick/darkbrick") => {
  kit.chimney(at, y(z0), y(z1), { wide, deep: wide, skin });
  kit.fine(() => kit.box([at[0] - wide / 2 - 0.08, at[1] - wide / 2 - 0.08, y(z1) - 0.3], [at[0] + wide / 2 + 0.08, at[1] + wide / 2 + 0.08, y(z1) - 0.1], "plain/black", { under: true }));
};
// A narrow box of slats on the kerb, for a young tree or in place of one. It tapers upward.
const guard = (kit, p, q, high = 2.2) => kit.fine(() => {
  const foot = kit.ground(p, q) - 0.1, k = 0.34, t = 0.2, at = (s, o, z) => { const w = k + ((t - k) * z) / high; return [p + s * w, q + o * w, foot + z]; };
  for (const s of [-1, 1]) for (const o of [-1, 1]) kit.beam(at(s, o, 0), at(s, o, high), 0.08, 0.08, "plain/pile");
  for (const z of [0.5, 1.05, 1.6, high - 0.1]) for (const s of [-1, 1]) {
    kit.beam(at(-1, s, z), at(1, s, z), 0.05, 0.12, "plain/pile", { ends: false });
    kit.beam(at(s, -1, z), at(s, 1, z), 0.05, 0.12, "plain/pile", { ends: false });
  }
});

// 1002 Cherry, the white house of one tall floor. A long roof runs north, a gable looks west to
// Terry over a dark skirting, and two more roofs lie behind.
register("cherry-1002", inWalk((kit, y, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "grey", W = [580.6, -495.8, 584.8, -489.3], M = [580.6, -500.6, 592.4, -496];
  const wall = boards(kit, paint, paint, { foot: "boards" });
  kit.body([
    part(y, M, 43.7, 46.45, { ridge: "across", trim: paint }), part(y, W, 43.6, 46.45, { ridge: "in", trim: paint }),
    part(y, [585.2, -496, 588.9, -494.2], 43.8, 46.4, { ridge: "in", trim: paint }), part(y, [585.2, -503.2, 588.9, -500.6], 43.6, 46.1, { ridge: "in", trim: paint }),
  ], { dress: () => wall });
  // A lower gable in the corner behind the long roof.
  kit.body([part(y, [586.3, -494.2, 593.2, -491.3], 41.6, 43.7, { ridge: "in", trim: paint })], { dress: () => wall });
  const o = { trim, bars: [2, 2], ring: 0.12, lit: 0.3 };
  lights(kit, y, [580.6, -500.6, 580.6, -489.3], "west", [-491.3, -494.15, -497.5, -499.3], 40.85, 43.1, 0.85, o);
  lights(kit, y, [586.3, -494.2, 593.2, -491.3], "north", [592], 40.1, 41.7, 0.9, o);
  lights(kit, y, M, "south", [582.4, 591], 40.85, 43.1, 0.85, o); lights(kit, y, [585.2, -503.2, 588.9, -500.6], "south", [586.3], 40.85, 43.1, 0.85, o);
  lights(kit, y, M, "east", [-497.4, -499.3], 40.85, 43.1, 0.85, o);
  door(kit, [585.2, -503.2], [588.9, -503.2], { x: 2.7, w: 0.95, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.steps([587.9, -503.2], [0, -1], { wide: 1.4, top: 0, skin: "plank" });
  // The skirting of the west side is dark.
  kit.fine(() => { const p = kit.onWall([580.6, -489.3], [580.6, -500.6]); kit.bar(p, 0, 11.3, Math.min(-0.9, y(39.2)), 0, 0.05, "plain/weathered"); });
  chimney(kit, y, [582.75, -491.9], 45.6, 47.3, 0.45); chimney(kit, y, [587, -497.5], 45.8, 47.9, 0.5); chimney(kit, y, [582.4, -498.3], 45.9, 47.7, 0.45); chimney(kit, y, [592.2, -498.2], 45.8, 47.8, 0.45);
  for (const [p, q] of [[570.4, -493.5], [570.4, -504.5]]) guard(kit, p, q);
}));

// The sheds on the alley behind it: a stable of upright boards with a door at its north end, a
// hut beside it, and a long low roof to the north.
register("cherry-1002-sheds", inWalk((kit, y) => {
  const rough = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" }), S = [607.8, -500.6, 612, -491.9];
  kit.body([part(y, S, 43.05, 45.05, { ridge: "in", trim: "weathered", over: 0.2 })], { dress: () => rough });
  lights(kit, y, S, "west", [-493.2], 39.95, 42, 1.15, { trim: "weathered", bars: [1, 1], sill: false, lit: 0 });
  kit.body([part(y, [610.2, -491.6, 613.2, -489.5], 41.7, 42.6, { ridge: "across", trim: "weathered", over: 0.25 })], { dress: () => rough });
  kit.body([part(y, [613.4, -489.4, 619.4, -477.5], 41.3, 42.9, { roof: "lean", up: "right", trim: "weathered", over: 0.25 })], { dress: () => rough });
  lights(kit, y, [610.2, -491.6, 613.2, -489.5], "west", [-490.4], 39.9, 41.5, 0.8, { trim: "weathered", bars: [1, 1], sill: false, lit: 0 });
}));

// The cottage at the alley on the south side of Cherry, before the house with the mansard. Two
// steep gables, to the north and to the west, with a porch between them. The part behind is flat.
register("cherry-alley-cottage", inWalk((kit, y, record) => {
  const paint = record.paint ?? "tan", trim = record.trim ?? "brown", M = [597, -539.8, 607.2, -536.3], N = [602.6, -536.3, 606.9, -534.5], B = [597, -543.6, 604.5, -539.8];
  const wall = boards(kit, paint, trim), t = "plain/" + trim;
  kit.body([
    part(y, M, 44.8, 47.35, { ridge: "across", trim, over: 0.45 }), part(y, N, 44.8, 47.35, { ridge: "in", trim, over: 0.45 }),
    part(y, B, 45, 45, { roof: "flat", trim }),
  ], { dress: () => wall });
  const o = { trim, ring: 0.12, lit: 0.25 }, W = sides(...M)[3];
  // The west gable: a square bay with a hood, and a window above it.
  const bay = [596.35, -538.75, 597, -537.35];
  kit.body([part(y, bay, 44, 44.3, { roof: "lean", up: "right", trim, over: 0.2, storeys: 1 })], { dress: () => wall });
  lights(kit, y, bay, "west", [-538.05], 41.75, 43.7, 0.95, o); lights(kit, y, bay, "north", [596.68], 41.75, 43.6, 0.4, o);
  lights(kit, y, M, "west", [-538.05], 44.75, 46, 0.65, o); lights(kit, y, B, "west", [-542.4], 41.7, 43.6, 0.7, o); lights(kit, y, M, "west", [-539.45], 41.6, 43.9, 0.3, o);
  // The north gable has the same, narrower.
  const nose = [603.9, -534.5, 605.5, -534];
  kit.body([part(y, nose, 43.8, 44.1, { roof: "lean", up: "front", trim, over: 0.2 })], { dress: () => wall });
  lights(kit, y, nose, "north", [604.7], 41.8, 43.4, 0.9, o); lights(kit, y, N, "north", [604.75], 44.7, 45.75, 0.65, o);
  lights(kit, y, M, "north", [598.3, 599.7], 41.9, 43.4, 0.75, o);
  lights(kit, y, M, "east", [-538], 41.7, 43.5, 0.8, o); lights(kit, y, B, "south", [599, 602.4], 41.7, 43.5, 0.8, o);
  door(kit, [602.6, -536.3], [597, -536.3], { x: 1.1, w: 0.95, h: 2.1, light: 0.4, trim, paint: "brown" });
  door(kit, ...sides(...B)[3], { x: 3.3, w: 0.8, h: 2, light: 0, trim, paint: "brown" });
  kit.steps([597, -543.1], [-1, 0], { wide: 1, top: 0, skin: "plank", rails: trim });
  kit.veranda([597, -536.3, 602.6, -534.4], { open: { back: true, left: true }, steps: "back", gap: 601.7, trim, eave: 3, rise: 0.45, foot: "boards", style: "stick" });
  for (const [a, b, wide] of [[[597, -536.3], [597, -539.8], 3.5], [[606.9, -534.5], [602.6, -534.5], 4.3]]) bargeTruss(kit, a, b, y(44.8), 2.55, { trim, out: 0.4, share: 0.3, king: false });
  chimney(kit, y, [599, -539.4], 45.2, 47, 0.45, "plain/white"); chimney(kit, y, [604.4, -538.05], 46.6, 48.6, 0.45);
  // The tall white pole behind the west gable.
  kit.cylinder([600.6, -540.2], y(45), y(51), 0.09, 0.05, { sides: 6, skin: "white" });
  for (const [p, q] of [[569.3, -534.5], [569.2, -544.5], [569.1, -554], [569, -563.4], [569, -574.5]]) guard(kit, p, q);
}));

// 923 Cherry: boards framed by dark sticks, three windows on each floor, and a roof that comes
// down to the west over a side porch. A second gable looks west behind it.
register("cherry-923", inWalk((kit, y, record) => {
  const paint = record.paint ?? "sage", trim = record.trim ?? "brown", t = "plain/" + trim, M = [547, -538.1, 552.3, -529.8], X = [544.6, -536.6, 547, -531.6];
  const wall = boards(kit, paint, trim), ridge = 549.7, top = 48.1, west = 1.0;
  // The wall under the uneven gable, drawn here since its ridge is not in the middle.
  const east = 45.1, low = top - (ridge - 547) * west;
  for (const [a, b, line] of [
    [[M[2], M[3]], [M[0], M[3]], [[5.3, y(low)], [M[2] - ridge, y(top)], [0, y(east)]]],
    [[M[0], M[1]], [M[2], M[1]], [[5.3, y(east)], [ridge - M[0], y(top)], [0, y(low)]]],
  ]) kit.wall(a, b, y(low), wall, { top: line, relief: false });
  kit.wall([M[2], M[1]], [M[2], M[3]], y(east), wall); kit.wall([M[0], M[3]], [M[0], M[1]], y(low), wall);
  kit.solid(M[0], M[1], M[2], M[3]);
  const slope = (x) => y(x > ridge ? top - ((x - ridge) * (top - east)) / (M[2] - ridge) : top - (ridge - x) * west) + 0.08, f = M[1] - 0.4, b = M[3] + 0.45;
  const face = (x0, x1, q0, q1) => { const p = [[x0, q0, slope(x0)], [x1, q0, slope(x1)], [x1, q1, slope(x1)], [x0, q1, slope(x0)]]; kit.plane(p, roof); kit.plane(p.map(([m, n, z]) => [m, n, z - 0.1]).reverse(), t); };
  face(ridge, M[2] + 0.4, f, b); face(547, ridge, f, b); face(544.4, 547, -532, b);
  kit.fine(() => { for (const q of [b, f]) for (const [g, h] of [[ridge, M[2] + 0.4], [q === b ? 544.4 : 546.7, ridge]]) kit.beam([g, q, slope(g) - 0.1], [h, q, slope(h) - 0.1], 0.08, 0.26, t); });
  // The gable to the west, and the porch beside the front.
  kit.body([part(y, X, 45.3, top, { ridge: "across", trim, over: 0.35 })], { dress: () => wall, roofs: false });
  kit.gable([X[0], X[1], ridge, X[3]], y(45.3), top - 45.3, { along: "u", trim, over: 0.35, ends: [0.35, 0] });
  const P = [544.6, -531.6, 547, -529.9];
  kit.quad([P[0], P[1], -0.05], [P[2], P[1], -0.05], [P[2], P[3], -0.05], [P[0], P[3], -0.05], "deck/plank");
  kit.wall([546.2, P[3]], [P[0], P[3]], y(42.7), kit.facade({ on: "shingles", paint, trim, bays: 0, foot: "boards" })); kit.wall([P[0], P[3]], [P[0], P[1]], y(42.7), kit.facade({ on: "shingles", paint, trim, bays: 0, foot: "boards" }));
  door(kit, [547, -531.6], [544.6, -531.6], { x: 0.75, w: 0.95, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.gable([544.5, -530.6, 547.1, -529.7], y(43), 1.5, { along: "v", over: 0.2, ends: [0.2, 0], trim }); kit.wall([547.1, -529.72], [544.5, -529.72], 0.02, wall, { from: y(43), foot: 0, gable: 1.4, relief: false });
  const front = [[M[2], M[3]], [M[0], M[3]]], p = kit.onWall(...front), o = { trim, ring: 0.13, lit: 0.35 };
  for (const x of [551.35, 549.6, 547.85]) { opening(kit, ...front, { x: M[2] - x, y: y(44.05), w: 0.92, h: 1.65, bars: [1, 2], ...o }); opening(kit, ...front, { x: M[2] - x, y: y(40.75), w: 0.92, h: 2, bars: [1, 2], ...o }); }
  opening(kit, ...front, { x: M[2] - ridge, y: y(46.4), w: 0.75, h: 0.65, bars: [2, 2], ...o });
  // The sticks: boards at the floors and beside the windows.
  kit.fine(() => {
    for (const z of [40, 42.95, 46.05]) kit.bar(p, z > 46 ? 1.05 : 0, z > 46 ? 4.75 : 5.3, y(z) - 0.08, y(z) + 0.08, 0.07, t);
    for (const x of [1.72, 3.5]) kit.bar(p, x, x + 0.1, 0, y(45.95), 0.05, t);
  });
  lights(kit, y, M, "east", [-531.6, -535.5], 44.05, 45, 0.85, { ...o, bars: [1, 1] }); lights(kit, y, M, "east", [-531.6, -535.5], 40.75, 42.6, 0.85, o); lights(kit, y, M, "south", [548.6, 550.9], 40.75, 42.6, 0.85, o); lights(kit, y, M, "south", [549.7], 44.05, 45.6, 0.85, o);
  lights(kit, y, X, "west", [-534.1], 44, 45.6, 0.8, o); lights(kit, y, X, "west", [-534.1], 40.75, 42.6, 0.9, o);
  // White boards fill the head of the west gable.
  kit.wall([X[0] - 0.04, -533], [X[0] - 0.04, -535.2], 0.02, kit.facade({ on: "clapboard", paint: "white", trim, bays: 0 }), { from: y(46.6), foot: 0, gable: 1.3, relief: false });
  chimney(kit, y, [548.9, -534.6], 47.2, 49.7, 0.55);
}));

// 919 Cherry: one broad gable with an arched window under carved wood, a shingled band, and a
// sloping roof over the porch and the square bay beside it.
register("cherry-919", inWalk((kit, y, record) => {
  const paint = record.paint ?? "grey", trim = record.trim ?? "brown", t = "plain/" + trim, M = [536.2, -539.7, 542.3, -531.7], G = [536.2, -531.7, 542.3, -530.4];
  const wall = boards(kit, paint, trim), pale = kit.facade({ on: "shingles", paint: "cream", trim, bays: 0 });
  kit.body([part(y, [M[0], M[1], M[2], G[3]], 44.8, 48.15, { ridge: "in", trim, over: 0.4 })], { dress: ({ side }) => (side === "back" ? null : wall) });
  // The front stands open at the porch, east of the bay.
  const N = [[542.3, -530.4], [536.2, -530.4]], p = kit.onWall(...N), o = { trim, ring: 0.14, lit: 0.3 };
  kit.wall([540.2, -530.4], [536.2, -530.4], y(43.9), wall); kit.wall(...N, 0.9, wall, { from: y(43.9), foot: 0, gable: 3.35, relief: false });
  kit.wall([542.3, -532.1], [540.2, -532.1], y(43.9), wall, { foot: 0 }); kit.wall([540.2, -532.1], [540.2, -530.4], y(43.9), wall, { foot: 0 });
  kit.quad([540.2, -532.1, -0.05], [542.3, -532.1, -0.05], [542.3, -530, -0.05], [540.2, -530, -0.05], "deck/plank");
  opening(kit, [542.3, -532.1], [540.2, -532.1], { x: 1.2, y: y(41.1), w: 0.95, h: 1.5, bars: [1, 2], ...o });
  door(kit, [540.2, -532.1], [540.2, -530.4], { x: 0.85, w: 0.9, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.fine(() => { kit.post([542.15, -529.9], 0, y(43.1), 0.14, trim); kit.rail([540.3, -529.9], [542.15, -529.9], 0, { high: 0.8, skin: trim }); });
  // The bay under the roof of the porch.
  const B = [538.05, -530.4, 540.2, -529.7];
  kit.body([part(y, B, 43.1, 43.2, { roof: "none" })], { dress: () => wall });
  lights(kit, y, B, "north", [539.15], 40.8, 42.6, 1.1, { ...o, bars: [2, 2] }); lights(kit, y, B, "west", [-530.05], 40.8, 42.6, 0.4, o);
  kit.steps([541.3, -529.9], [0, 1], { wide: 1.4, top: -0.05, skin: "plank" });
  const lo = y(43.1), hi = y(44), out = -529.2;
  kit.plane([[543, out, lo], [537.7, out, lo], [538.2, -530.4, hi], [542.5, -530.4, hi]], roof); kit.plane([[537.7, out, lo], [537.7, -530.4, lo], [538.2, -530.4, hi]], roof); kit.plane([[543, -530.4, lo], [543, out, lo], [542.5, -530.4, hi]], roof);
  kit.quad([537.7, out, lo - 0.04], [543, out, lo - 0.04], [543, -530.4, lo - 0.04], [537.7, -530.4, lo - 0.04], t);
  kit.fine(() => { kit.bar(p, -0.4, 4.4, lo - 0.18, lo - 0.02, 1.2, t); });
  // A band of pale shingles, a board, the window and its fan.
  kit.wall([542.3, -530.36], [538.35, -530.36], 0.7, pale, { from: y(44.02), foot: 0, relief: false });
  kit.fine(() => kit.bar(p, 0, 6.1, y(44.75) - 0.08, y(44.75) + 0.08, 0.09, t));
  opening(kit, ...N, { x: 542.3 - 539.2, y: y(44.7), w: 1.45, h: 2.75, head: "round", bars: [3, 2], ...o, ring: 0.18 });
  kit.fine(() => {
    // Carved wood in the head of the arch, and dark barge boards that thicken to the peak.
    const c = 542.3 - 539.2, z = y(46.55);
    for (let i = 1; i < 6; i++) { const a = (Math.PI * i) / 6; kit.beam(p(c + 0.2 * Math.cos(a), z + 0.15, 0.1), p(c + 0.78 * Math.cos(a), z + 0.85 * Math.sin(a), 0.1), 0.09, 0.09, "plain/cream", { ends: false }); }
    kit.bar(p, c - 0.85, c + 0.85, z - 0.05, z + 0.08, 0.12, t);
  });
  bargeTruss(kit, ...N, y(44.8), 3.35, { trim, out: 0.36, share: 0.28, king: false });
  lights(kit, y, [M[0], M[1], M[2], G[3]], "north", [536.85], 40.9, 43, 0.95, o);
  for (const side of ["west", "east"]) lights(kit, y, M, side, [-533.8, -537.4], 40.9, 42.9, 0.85, o);
  lights(kit, y, M, "south", [537.8, 540.7], 40.9, 42.9, 0.85, o); lights(kit, y, M, "south", [539.25], 45, 46.6, 0.85, o);
  chimney(kit, y, [539.4, -537.8], 47.6, 50, 0.55);
  // An iron pipe through the west slope.
  kit.fine(() => kit.cylinder([537.7, -534.4], y(45.9), y(47.6), 0.09, 0.09, { sides: 6, skin: "iron" }));
}));

// The double house 701 and 703 Boren from behind. The upper floor of the rear wall is of pale
// boards, the lower of dark shingles, and the hipped roof stands back from it.
register("boren-701", inWalk((kit, y, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "white", wall = boards(kit, paint, trim, { storeys: 2, belts: true, foot: "basement" });
  const M = [638.6, -505, 647.4, -493.8], R = [636, -504, 638.6, -495], o = { trim, ring: 0.12, lit: 0.35 };
  const under = kit.facade({ on: "shingles", paint: "weathered", trim, bays: 0, foot: "basement" }), over = kit.facade({ on: "boards", paint, trim, bays: 0 });
  kit.body([part(y, M, 49, 53.2, { roof: "hip", trim, over: 0.5, storeys: 2 })], { dress: ({ side }) => (side === "left" ? null : wall) });
  kit.wall([M[0], M[3]], [M[0], M[1]], y(49), wall);
  for (const [a, b] of [[[R[2], R[3]], [R[0], R[3]]], [[R[0], R[3]], [R[0], R[1]]], [[R[0], R[1]], [R[2], R[1]]]]) { kit.wall(a, b, y(45.6), under); kit.wall(a, b, 48.9 - 45.6, over, { from: y(45.6), foot: 0 }); }
  kit.solid(...R); kit.quad([R[0], R[1], y(48.9)], [R[2], R[1], y(49)], [R[2], R[3], y(49)], [R[0], R[3], y(48.9)], "tarroof/tar");
  lights(kit, y, R, "west", [-499.6, -498.2], 47.6, 48.6, 0.75, { ...o, bars: [2, 1] }); lights(kit, y, R, "west", [-499.6, -498], 43.6, 45.3, 0.8, { ...o, trim: "brown" });
  for (const [s, places] of [["south", [640.6, 645.2]], ["north", [640.6, 645.2]]]) for (const [a, b] of [[44.1, 46], [47, 48.7]]) lights(kit, y, M, s, places, a, b, 0.9, o);
  for (const v of [-501.9, -496.9]) { kit.bay([M[2], v], "right", { wide: 2.8, out: 0.9, high: y(48.7), storeys: 2, facade: { ...wall, bays: 1 }, trim }); }
  for (const v of [-504.1, -494.7]) lights(kit, y, M, "east", [v], 47, 48.7, 0.8, o);
  for (const x of [5.05, 6.15]) door(kit, [M[2], M[1]], [M[2], M[3]], { x, w: 0.9, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.steps([M[2], -499.4], [1, 0], { wide: 2.4, top: 0, skin: "plank", rails: trim });
  kit.veranda([636.6, -506.6, 638.6, -504], { open: { front: true, left: true }, steps: "left", trim, eave: 2.4, rise: 0.4, foot: "boards" });
  chimney(kit, y, [643, -497.4], 51, 54.3, 0.6); chimney(kit, y, [643, -501.4], 51, 54.3, 0.6);
}));

// 1120 Jefferson, one of the pair of large houses above Boren. Its roof is a gambrel with a pale
// gable to the west.
register("jefferson-1120", inWalk((kit, y, record) => {
  const paint = record.paint ?? "tan", trim = record.trim ?? "white", M = [713.6, -683.9, 726, -672.2], mid = -678.05;
  const eave = y(58.4), knee = y(61), top = y(62.6), wall = boards(kit, paint, trim, { storeys: 2, belts: true, foot: "basement" }), pale = kit.facade({ on: "shingles", paint: "cream", trim, bays: 0 });
  kit.walls([[M[0], M[1]], [M[2], M[1]], [M[2], M[3]], [M[0], M[3]]], eave, wall); kit.solid(...M);
  // From the eave to the knee and from there to the ridge. n is 1 to the north and -1 to the south.
  const half = (M[3] - M[1]) / 2, at = (x, n, s, z) => [x, mid + n * s, z], [l, r] = [M[0] - 0.35, M[2] + 0.35], bend = half - 2;
  for (const n of [1, -1]) for (const [s0, z0, s1, z1] of [[half + 0.35, eave - 0.05, bend, knee], [bend, knee, 0, top]]) {
    const p = [at(l, n, s0, z0), at(r, n, s0, z0), at(r, n, s1, z1), at(l, n, s1, z1)];
    kit.plane(n < 0 ? p : p.reverse(), roof);
    kit.fine(() => { for (const x of [l, r]) kit.beam(at(x, n, s0, z0 - 0.1), at(x, n, s1, z1 - 0.1), 0.08, 0.24, "plain/" + trim); });
  }
  for (const [x, n, f] of [[M[0], 1, pale], [M[2], -1, pale]]) kit.wall([x, mid + n * half], [x, mid - n * half], 0.02, f, { from: eave, foot: 0, relief: false, top: [[2 * half, 0], [half + bend, knee - eave], [half, top - eave], [half - bend, knee - eave], [0, 0]] });
  const o = { trim, ring: 0.14, lit: 0.35 };
  lights(kit, y, M, "west", [-678.9, -677.2], 59.3, 60.7, 0.8, o); lights(kit, y, M, "east", [-678.05], 59.3, 60.7, 0.9, o);
  for (const [a, b] of [[52.4, 54.4], [55.6, 57.5]]) {
    lights(kit, y, M, "west", [-675, -680.9], a, b, 0.95, o); lights(kit, y, M, "east", [-675, -680.9], a, b, 0.95, o);
    lights(kit, y, M, "north", [716, 719, 722, 724.6], a, b, 0.9, o); lights(kit, y, M, "south", a < 55 ? [715.6, 724] : [715.6, 718.6, 721.2, 724], a, b, 0.9, o);
  }
  door(kit, [M[0], M[1]], [M[2], M[1]], { x: 6.2, w: 1.1, h: 2.3, light: 0.5, trim, paint: "brown" });
  kit.veranda([714.4, -686.1, 725.2, -683.9], { open: { front: true, left: true, right: true }, trim, eave: 2.8, foot: "lattice" });
  for (const x of [716.2, 720.4]) chimney(kit, y, [x, mid], 61.8, 64, 0.6);
}));
