// The houses at Front and Virginia Streets as photograph BU shows them, from the walk north of
// them, about 1884: 1725, 1723 and 1719 Front, the stable and the barn behind them, the plank
// house below Stewart, and the closets and sheds between.
//
// Measured in BU with the camera of seattle/fits/fit_belltown_1884.py: the north sides, the roofs,
// chimneys, windows and stairs. Depths follow the insurance map of 1888. BU sees no south and no
// west side, and of the fronts only their edge. What stands there is a guess.
//
// Every house is drawn in the frame of the streets: e metres east of the middle of Front Street,
// s metres north of Stewart, both along the streets, and heights as elevations of the scene.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { battens, courses, house, shingle } from "./belltown-parts.js";
import { door } from "./church-parts.js";

// 1725 Front. A steep roof along the lot, a porch to the street, a gallery on the north side, and at
// the back a lean-to of one room over a basement of rough boards.
register("front-1725", house(({ kit, P, Q, Z, low, part, white, planks, north, side, stick }) => {
  const [E, W, B, S, M, L] = [-15.2, -22.6, -25.9, 83.7, 88.2, 90.6], floor = -11.5;
  const main = part(W, S, E, M, -8.4, -5.4, { ridge: "across", over: 0.3 });
  const rear = part(B, S, W, L, -9.42, -8.3, { roof: "lean", up: "right", over: 0.25 });
  // Two blocks and not one, for the roof of the first would else run on over the second.
  for (const block of [main, rear]) kit.body([block], { facade: white });
  courses(kit, [Q(-14.9, 88.5, -8.55), Q(-22.7, 88.5, -8.55), Q(-22.7, 85.95, -5.4), Q(-14.9, 85.95, -5.4)], 22, shingle);
  // The rough grey boards of the basement.
  const grey = kit.facade({ on: "clapboard", paint: "grey", trim: "white", bays: 0, corners: true, foot: "boards" });
  for (const [a, b] of [[[W, L], [B, L]], [[B, L], [B, S]]]) {
    const [p, q] = [P(...a), P(...b)], d = Math.hypot(q[0] - p[0], q[1] - p[1]), out = [(q[1] - p[1]) / d * 0.03, -(q[0] - p[0]) / d * 0.03];
    kit.wall([p[0] + out[0], p[1] + out[1]], [q[0] + out[0], q[1] + out[1]], Z(-11.77) - Z(-13.4), grey, { from: Z(-13.4), foot: Z(-14), relief: false });
  }
  kit.fine(() => kit.bar(kit.onWall(P(W, L), P(B, L)), 0, W - B, Z(-11.83), Z(-11.72), 0.09, "plain/white"));
  kit.plane([Q(-22.72, L + 0.05, -13.1), Q(-23.63, L + 0.05, -13.1), Q(-23.63, L + 0.05, -11.85), Q(-22.72, L + 0.05, -11.85)], "plain/black");
  kit.fine(() => { for (const e of [-22.68, -23.67]) stick([e, L + 0.07, -13.1], [e, L + 0.07, -11.8], 0.09, "plain/white"); });
  north(L, -23.9, -24.86, -10.95, -9.32, { trim: "grey" });
  north(M, -16.6, -17.5, -10.85, -9.02, { trim: "grey" });
  north(M, -20.45, -21.35, -10.85, -9.02, { trim: "grey" });
  // The back door in the corner, under a small hood of boards, with its landing and stairs.
  door(kit, P(-18, M), P(W, M), { x: 3.95, y: Z(floor), w: 0.85, h: 2, light: 0.1, trim: "grey", paint: "brown" });
  kit.lean([...P(-22.6, M), ...P(-21.35, 89.4)], Z(-9.3), Z(-8.9), { up: "front", over: 0.08, skin: "tinroof/tin", trim: "grey", deep: 0.1 });
  kit.box(Q(-22.55, M, -11.72), Q(-20.9, 90.55, -11.6), "deck/plank", { under: true });
  // The gallery is a walk of planks on posts, with a thin low rail.
  kit.box(Q(-20.9, M, -11.72), Q(-13.9, 89.6, -11.6), "deck/plank", { under: true });
  for (const e of [-14.1, -16.3, -18.6, -20.8]) kit.post(P(e, 89.5), Math.min(Z(-12), kit.ground(...P(e, 89.5)) - 0.2), Z(-11.7), 0.14, "timber/pile");
  kit.fine(() => {
    stick([-13.95, 89.55, -11.0], [-20.8, 89.55, -11.0], 0.035, "plain/weathered");
    for (const e of [-13.95, -15.4, -17.2, -18.3, -19.7, -20.8]) stick([e, 89.55, -11.6], [e, 89.55, -10.98], 0.045, "plain/weathered");
    for (const [e, z] of [[-19.3, -12.9], [-20.3, -12.8]]) stick([e, 90.4, z], [e, 90.35, -11.3], 0.05, "plain/weathered");
  });
  // Six open treads to the yard, with a rail on the side of the lean-to.
  for (let i = 0; i < 6; i++) kit.box(Q(-22.7, 90.55 + i * 0.27, -11.9 - i * 0.215), Q(-21.45, 90.85 + i * 0.27, -11.86 - i * 0.215), "deck/plank", { under: true });
  for (const e of [-22.72, -21.43]) stick([e, 90.5, -11.8], [e, 92.25, -13.15], 0.05, "plain/weathered", 0.22);
  kit.fine(() => { stick([-22.74, 90.6, -10.85], [-22.74, 92.2, -12.1], 0.05, "plain/weathered", 0.08); stick([-22.74, 92.15, -13.2], [-22.74, 92.15, -12.05], 0.08, "plain/weathered"); });
  // The porch to the street. Its floor lies a little under the walk.
  const [A, F] = [-13.9, E];
  kit.box(Q(A, S, -11.7), Q(F, 88.2, -11.5), "deck/plank", { under: true });
  kit.lean([...P(F, S), ...P(A + 0.05, 88.3)], Z(-8.62), Z(-8.35), { up: "left", over: 0.15, skin: shingle, trim: "white" });
  for (const s of [88, 85.9, 83.9]) kit.post(P(-14.1, s), Z(-11.5), Z(-8.65), 0.16, "plain/white");
  const front = [[E, S], [E, M]];
  door(kit, P(...front[0]), P(...front[1]), { x: 2.25, y: Z(floor), w: 0.9, h: 2.1, light: 0.3, trim: "grey", paint: "brown" });
  for (const x of [0.95, 3.6]) side(...front, x, -10.85, 0.8, 1.75, { trim: "grey" });
  side([B, L], [B, S], 1.8, -10.95, 0.9, 1.6, { trim: "grey" });
  side([B, L], [B, S], 5, -10.95, 0.9, 1.6, { trim: "grey" });
  side([W, S], [E, S], 2, -10.85, 0.85, 1.8, { trim: "grey" });
  side([W, S], [E, S], 5.4, -10.85, 0.85, 1.8, { trim: "grey" });
  // Chimneys: brick on the ridge, a short one and a pipe with a hood on the south slope, a pipe at the
  // end of the ridge, and one of brick on the lean-to that a long white pipe carries on.
  kit.chimney(P(-19.15, 85.95), Z(-5.9), Z(-4.28), { wide: 0.5, deep: 0.5 });
  kit.chimney(P(-18.65, 84.8), Z(-6.9), Z(-4.72), { wide: 0.45, deep: 0.45, skin: "brick/sandstone" });
  kit.cylinder(P(-20.45, 84.8), Z(-6.9), Z(-5), 0.1, 0.1, { sides: 8, skin: "plain/iron" });
  kit.cylinder(P(-20.45, 84.8), Z(-5.05), Z(-4.9), 0.3, 0.12, { sides: 8, skin: "plain/iron" });
  kit.cylinder(P(-23.0, 85.7), Z(-8), Z(-4.5), 0.09, 0.09, { sides: 8, skin: "plain/iron" });
  kit.chimney(P(-25.4, 89.5), Z(-9.6), Z(-8.33), { wide: 0.46, deep: 0.46 });
  kit.cylinder(P(-25.4, 89.5), Z(-8.4), Z(-5.95), 0.1, 0.09, { sides: 8, skin: "plain/tin" });
  // A ladder lies on the roof, hung over the ridge by a hook.
  kit.fine(() => {
    const on = (t, e) => [e, 88.55 - t * 2.6, -8.55 + t * 3.15 + 0.12], skin = "plain/pile";
    for (const e of [-18.62, -19.02]) stick(on(0, e - 0.35), on(1.02, e), 0.06, skin);
    for (let i = 1; i < 14; i++) stick(on(i / 14, -18.62 - 0.35 * (1 - i / 14)), on(i / 14, -19.02 - 0.35 * (1 - i / 14)), 0.045, skin);
    for (const e of [-18.62, -18.2]) stick(on(0.98, e === -18.2 ? -18.7 : e), on(e === -18.2 ? 0.8 : 0.62, e + (e === -18.2 ? 0.55 : 0)), 0.06, skin);
    stick(on(0.8, -18.15), on(0.62, -18.62), 0.06, skin);
  });
  // The rail along the west edge of the walk, from the post at its north end to beyond Stewart, with the
  // heights of the walk. Posts of heavy scantling, one flat plank on top and one between.
  const walk = [[40, -10.93], [60, -11], [95, -11.3], [110, -10.7], [130, -9.7], [146.2, -8.76]], on = (s) => { const i = Math.max(1, walk.findIndex(([q]) => s <= q)), [a, b] = [walk[i - 1], walk[i]]; return a[1] + ((s - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };
  kit.fine(() => {
    for (let i = 0; i < 44; i++) {
      const [s, t] = [146.2 - i * 2.4, 146.2 - (i + 1) * 2.4];
      stick([-12.3, s, on(s) - 0.2], [-12.3, s, on(s) + 0.92], 0.13, "timber/weathered");
      for (const [h, thick] of [[0.95, 0.05], [0.5, 0.12]]) stick([-12.3, s, on(s) + h], [-12.3, t, on(t) + h], h > 0.9 ? 0.16 : 0.04, "timber/weathered", thick);
    }
    // Long squared timbers and two boulders in the hollow north of the fill.
    for (const [a, b, thick] of [[[-14.6, 144, -10.2], [-18.9, 134.8, -12], 0.16], [[-20.9, 135.2, -12.25], [-24.5, 143.5, -11.25], 0.22], [[-25.1, 144.2, -11.3], [-28.4, 144.6, -11.7], 0.16]]) stick(a, b, thick, "timber/canvas");
    for (const [e, s, z, r] of [[-25, 139.2, -12.1, 0.28], [-26.4, 145.3, -11.8, 0.4]]) kit.lathe(P(e, s), [[r, Z(z) - 0.1], [r * 1.05, Z(z) + r * 0.35], [r * 0.7, Z(z) + r * 0.9], [0, Z(z) + r * 1.1]], { sides: 7, skin: "plain/canvas" });
  });
  // A white post in the yard.
  stick([-33.5, 95, Math.min(-13.9, low(-33.5, 95))], [-33.5, 95, -12], 0.1, "plain/white");
  kit.solid(...P(-22.7, 88.2), ...P(-13.9, 90.6));
}));

// 1723 Front. Taller, with two chimneys on the ridge and a porch at the height of its floor, two
// metres above the lots.
register("front-1723", house(({ kit, P, Q, Z, part, white, north, side, stick }) => {
  const [E, W, B, S, M] = [-14.75, -21.9, -26.1, 75.75, 81.85], floor = -9.75;
  const main = part(W, S, E, M, -6.1, -3.48, { ridge: "across", storeys: 1.5, over: 0.3 });
  const rear = part(B, S + 0.4, W, M - 1.4, -9.3, -7.6, { roof: "lean", up: "right", over: 0.2 });
  // Two blocks and not one, for the roof of the first would else run on over the second.
  for (const block of [main, rear]) kit.body([block], { facade: white });
  courses(kit, [Q(-14.45, 82.15, -6.2), Q(-22.2, 82.15, -6.2), Q(-22.2, 78.8, -3.45), Q(-14.45, 78.8, -3.45)], 20, shingle);
  for (const e of [-15.95, -18.15]) {
    const top = e > -17 ? -2.75 : -2.53;
    kit.chimney(P(e, 78.8), Z(-4.2), Z(top), { wide: 0.38, deep: 0.38 });
    kit.fine(() => kit.box(Q(e - 0.26, 78.54, top - 0.3), Q(e + 0.26, 79.06, top - 0.05), "brick/darkbrick", { under: true }));
  }
  kit.box(Q(-13.35, S, floor - 0.2), Q(E, M, floor), "deck/plank", { under: true });
  kit.lean([...P(E, S), ...P(-13.4, M)], Z(-7.25), Z(-7), { up: "left", over: 0.15, skin: shingle, trim: "white" });
  for (const s of [S + 0.15, 78.8, M - 0.15]) kit.post(P(-13.5, s), Math.min(Z(-11.4), kit.ground(...P(-13.5, s)) - 0.1), Z(-7.3), 0.15, "plain/white");
  kit.fine(() => { for (const z of [-9.2, -8.95]) { stick([-13.5, S, z], [-13.5, 77.6, z], 0.05, "plain/white", 0.08); stick([-13.5, 79, z], [-13.5, M, z], 0.05, "plain/white", 0.08); stick([-13.5, M - 0.1, z], [E, M - 0.1, z], 0.05, "plain/white", 0.08); } });
  kit.steps(P(-13.35, 78.3), [1, 0], { wide: 1.1, top: Z(floor), skin: "plank", sides: "plank", rails: "white" });
  door(kit, P(E, S), P(E, M), { x: 2.6, y: Z(floor), w: 0.9, h: 2, light: 0.2, trim: "white", paint: "brown" });
  side([E, S], [E, M], 4.6, -9.1, 0.85, 1.7);
  side([E, S], [E, M], 1, -9.1, 0.85, 1.7);
  side([E, S], [E, M], 3.05, -5.9, 0.8, 1.3);
  for (const e of [-16.6, -20.2]) north(M, e, e - 0.85, -9.1, -7.4);
  side([W, S], [E, S], 1.9, -9.1, 0.85, 1.7);
  side([W, S], [E, S], 5.2, -9.1, 0.85, 1.7);
  side([B, M - 1.4], [B, S + 0.4], 2.1, -11.2, 0.85, 1.3);
  kit.solid(...P(E, S), ...P(-13.3, M));
}));

// 1719 Front. The same ridge again, seen over that of 1723.
register("front-1719", house(({ kit, P, Q, Z, part, white, north, side }) => {
  const [E, W, S, M] = [-14.2, -23, 69, 73.7], floor = -9.9;
  kit.body([part(W, S, E, M, -5.5, -3.45, { ridge: "across", storeys: 1.5, over: 0.3 })], { facade: white });
  courses(kit, [Q(-13.9, 74, -5.6), Q(-23.3, 74, -5.6), Q(-23.3, 71.35, -3.42), Q(-13.9, 71.35, -3.42)], 16, shingle);
  door(kit, P(E, S), P(E, M), { x: 1.1, y: Z(floor), w: 0.9, h: 2, light: 0.3, trim: "white", paint: "brown" });
  side([E, S], [E, M], 3.3, -9.25, 0.85, 1.7);
  side([E, S], [E, M], 2.35, -6.2, 0.8, 1.35);
  for (const e of [-16, -19, -22]) { north(M, e, e - 0.8, -9.25, -7.6); side([W, S], [E, S], -W + e - 0.4, -9.25, 0.8, 1.65); }
  side([W, M], [W, S], 2.35, -9.25, 0.8, 1.6);
  kit.steps(P(E, S + 1.1), [1, 0], { wide: 1.2, top: Z(floor), skin: "plank", sides: "white", rails: "white" });
}));

// A barn of upright boards. roofed says what lies on the roof: pale shingles, or boards.
const barn = (e0, s0, e1, s1, eave, ridge, foot, boarded) => house(({ kit, P, Q, Z, part, planks, stick }) => {
  const pale = boarded ? "boards/weathered" : "roof/weathered", mid = (s0 + s1) / 2;
  kit.body([part(e0, s0, e1, s1, eave, ridge, { ridge: "across", over: 0.22, skin: pale, trim: "weathered" })], { facade: planks });
  for (const [a, b] of [[[e1, s1], [e0, s1]], [[e0, s0], [e1, s0]], [[e1, s0], [e1, s1]], [[e0, s1], [e0, s0]]]) battens(kit, P(...a), P(...b), Z(foot), Z(eave) - 0.05);
  const slopes = [[Q(e1 + 0.2, s1 + 0.2, eave - 0.2), Q(e0 - 0.2, s1 + 0.2, eave - 0.2), Q(e0 - 0.2, mid, ridge + 0.02), Q(e1 + 0.2, mid, ridge + 0.02)], [Q(e0 - 0.2, s0 - 0.2, eave - 0.2), Q(e1 + 0.2, s0 - 0.2, eave - 0.2), Q(e1 + 0.2, mid, ridge + 0.02), Q(e0 - 0.2, mid, ridge + 0.02)]];
  if (!boarded) for (const s of slopes) courses(kit, s, 15, "roof/weathered");
  else kit.fine(() => {
    // Two boards lie along the ridge, and the joints of the roof run down the slope.
    for (const w of [-1, 1]) kit.quad(...((q) => (w > 0 ? q : [q[1], q[0], q[3], q[2]]))([Q(e1 + 0.24, mid + w * 0.34, ridge - 0.3), Q(e0 - 0.24, mid + w * 0.34, ridge - 0.3), Q(e0 - 0.24, mid, ridge + 0.08), Q(e1 + 0.24, mid, ridge + 0.08)]), "boards/plank");
    for (const [a, b, c, d] of slopes) for (let x = 0.04; x < 1; x += 0.045) {
      const on = (p, q) => p.map((v, i) => v + (q[i] - v) * x + (i === 2 ? 0.02 : 0));
      kit.beam(on(a, b), on(d, c), 0.035, 0.03, "plain/pile", { ends: false });
    }
  });
  // A wide door toward the street and a hatch over it.
  const a = P(e1, s0), b = P(e1, s1), p = kit.onWall(a, b), x = (s1 - s0) / 2, leaf = (x0, x1, z0, z1) => {
    kit.plane([p(x0, z0, 0.04), p(x1, z0, 0.04), p(x1, z1, 0.04), p(x0, z1, 0.04)], "boards/pile");
    kit.fine(() => { for (const z of [z0 + 0.25, z1 - 0.25]) kit.bar(p, x0, x1, z - 0.06, z + 0.06, 0.08, "plain/weathered"); });
  };
  leaf(x - 1.05, x + 1.05, Z(foot + 0.1), Z(Math.min(eave - 0.05, foot + 2.2)));
  leaf(x - 0.4, x + 0.4, Z(eave + 0.15), Z(eave + 0.95));
  stick([e1 + 0.3, s0 + 0.2, foot], [e1 + 0.05, s0 + 0.2, foot + 0.05], 0.1, "plain/pile");
});
register("stable-front-1719", barn(-48.4, 77.8, -42.3, 81.9, -12.95, -10.92, -15, false));
register("barn-front-1701", barn(-48.1, 41.2, -40.95, 44.9, -12.72, -10.68, -15.2, true));

// The plank house below Stewart. A gable to the north whose roof runs on over the west half.
register("plank-house-1623", house(({ kit, P, Q, Z, part, planks, north, side }) => {
  const [E, W, S, M, peak, turn] = [-43.9, -50.6, -4.2, 2.9, -45.75, -48.0], low = -15.9;
  const wood = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  const line = [[0, Z(-11.95)], [E - peak, Z(-10.52)], [E - turn, Z(-12.15)], [E - W, Z(-12.85)]], flip = line.map(([x, z]) => [E - W - x, z]).reverse();
  kit.wall(P(E, M), P(W, M), 3, wood, { top: line });
  kit.wall(P(W, S), P(E, S), 3, wood, { top: flip });
  kit.wall(P(E, S), P(E, M), Z(-11.95), wood);
  kit.wall(P(W, M), P(W, S), Z(-12.85), wood);
  const roof = [[E + 0.25, -12.1], [peak, -10.45], [turn, -12.07], [W - 0.3, -12.85]];
  for (let i = 1; i < roof.length; i++) {
    const [[a, h], [b, k]] = [roof[i - 1], roof[i]], up = i === 1 ? [[a, S - 0.25, h], [a, M + 0.25, h], [b, M + 0.25, k], [b, S - 0.25, k]] : [[a, S - 0.25, h], [a, M + 0.25, h], [b, M + 0.25, k], [b, S - 0.25, k]];
    kit.quad(...up.map((q) => Q(...q)), "roof/pile");
    kit.quad(...up.map(([e, s, z]) => Q(e, s, z - 0.09)).reverse(), "plain/pile");
    kit.quad(Q(a, M + 0.25, h - 0.09), Q(b, M + 0.25, k - 0.09), Q(b, M + 0.25, k), Q(a, M + 0.25, h), "plain/weathered");
    kit.quad(Q(b, S - 0.25, k - 0.09), Q(a, S - 0.25, h - 0.09), Q(a, S - 0.25, h), Q(b, S - 0.25, k), "plain/weathered");
  }
  battens(kit, P(E, M), P(W, M), Z(low), Z(-12.9), 0.36);
  battens(kit, P(E, S), P(E, M), Z(low), Z(-12.05), 0.36);
  north(M, -48.45, -49.3, -13.5, -12.85, { trim: "pile", bars: [1, 1], ring: 0.07, sill: false });
  door(kit, P(E, S), P(E, M), { x: 2.4, y: Z(-15.5), w: 0.9, h: 1.95, light: 0.05, trim: "weathered", paint: "pile" });
  side([E, S], [E, M], 5, -14.3, 0.8, 1.1, { trim: "weathered", bars: [2, 2] });
}));

// A closet with a gable to the north or a roof that slopes to the west.
const closet = (e0, s0, e1, s1, eave, ridge, foot, { lean = false, open = false, paint = "white" } = {}) => house(({ kit, P, Q, Z, part, planks, stick }) => {
  const light = kit.facade({ on: "clapboard", paint, trim: "white", bays: 0, foot: "boards" }), sides = open ? planks : light;
  kit.body([part(e0, s0, e1, s1, eave, ridge, lean ? { roof: "lean", up: "right", over: 0.18, skin: "boards/weathered", trim: "weathered" } : { ridge: "in", over: 0.2, skin: open ? "roof/pile" : shingle, trim: "white" })],
    { dress: (s) => (s.side === "back" || lean ? light : sides) });
  const p = kit.onWall(P(e1, s1), P(e0, s1)), w = e1 - e0;
  // The gable of the one is open, that of the other has a door below it.
  if (open) kit.plane([p(-0.02, Z(eave) + 0.02, 0.03), p(w + 0.02, Z(eave) + 0.02, 0.03), p(w / 2, Z(ridge) - 0.06, 0.03)], "plain/black");
  else if (!lean) kit.fine(() => {
    for (const x of [w / 2 - 0.33, w / 2 + 0.33]) kit.bar(p, x - 0.02, x + 0.02, Z(foot), Z(eave), 0.03, "plain/grey");
    kit.bar(p, w / 2 - 0.33, w / 2 + 0.33, Z(eave) - 0.03, Z(eave) + 0.02, 0.03, "plain/grey");
  });
  if (!lean) kit.fine(() => { for (const x of [-0.2, w + 0.2]) kit.beam(p(x, Z(eave) - ((ridge - eave) / (w / 2)) * 0.2, 0.2), p(w / 2, Z(ridge) + 0.02, 0.2), 0.05, 0.1, "plain/white", { ends: false }); });
});
register("closet-front-1719", closet(-38.2, 88.2, -37.1, 90, -12.52, -11.9, -14.2));
register("closet-front-1725", closet(-45.85, 96.4, -44.65, 98, -13.2, -12.45, -14.8, { open: true }));
register("bin-front-1725", closet(-27.65, 95.4, -26.7, 96.5, -12.5, -12.2, -13.6, { lean: true }));
register("closet-front-1713", closet(-45.2, 18, -43, 20, -14, -13.4, -15.6, {}));

// A shed behind the plank house. Only its north side shows over the roof before it.
register("shed-front-1617", house(({ kit, P, Z, part, planks, north }) => {
  kit.body([part(-52.6, -8.6, -47.6, -4.9, -11.65, -10.5, { ridge: "across", over: 0.2, skin: "roof/pile", trim: "weathered" })], { facade: planks });
  battens(kit, P(-47.6, -4.9), P(-52.6, -4.9), Z(-15.5), Z(-11.7), 0.36);
  north(-4.9, -50.6, -51.4, -13, -11.85, { trim: "weathered", bars: [1, 1], sill: false, ring: 0.08 });
}));

// The cannery on the shore at Pike, 390 metres from the camera of BU: walls of pale upright boards without
// windows, four small shutters below the eave and a tall stovepipe at the east end. Its plan is that of
// the map of 1888. In the frame of its record v runs to the east.
register("cannery-pike", (kit, record) => {
  const [w, d] = record.size, high = record.wall, rise = record.rise;
  const planks = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  kit.body([mass({ at: [0, 0], size: [w, d], high, rise, ridge: "in", over: 0.4, skin: "roof/shingle", trim: "weathered" })], { facade: planks });
  const q = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  q.forEach((a, i) => battens(kit, a, q[(i + 1) % 4], 0, high, 0.45));
  const north = kit.onWall(q[3], q[0]), sheet = (p, x, y, wide, tall, skin) => kit.plane([p(x, y, 0.06), p(x + wide, y, 0.06), p(x + wide, y + tall, 0.06), p(x, y + tall, 0.06)], skin);
  for (const x of [1.6, 4.4, 7.4, 10.4]) sheet(north, x, high - 1.1, 0.7, 0.7, "plain/plank");
  const back = kit.onWall(q[2], q[3]);
  sheet(back, w / 2 - 1.5, 0.1, 3, 2.9, "boards/pile");
  sheet(back, w / 2 - 0.8, high - 0.6, 1.6, 1.9, "boards/pile");
  kit.cylinder([0.4, d / 2 - 0.5], high + rise - 1, high + rise + 3.2, 0.17, 0.17, { sides: 8, skin: "plain/iron" });
  kit.cylinder([0.4, d / 2 - 0.5], high + rise + 3.15, high + rise + 3.5, 0.32, 0.2, { sides: 8, skin: "plain/iron" });
});
