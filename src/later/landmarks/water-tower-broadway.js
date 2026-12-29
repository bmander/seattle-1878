// Two things on Broadway that stand on the skyline of DT, 400 metres behind the houses on Cherry:
// the wooden tank tower at Jefferson, and the engine house of Chemical Engine No. 2 at Terrace.
//
// Measured: in DT the heights of both, to about 0.4 m, and the plan on the Sanborn map of 1893. The
// north front of the engine house follows a photograph of 1910 in the Seattle Municipal Archives
// (no. 11937), whose tower and roof stand as high as those of DT. Guessed: the other sides of the
// engine house and all colours, and the foot of the tank tower, which trees hide. The stair round
// the tank tower is Koch's. docs/research/water-tower.md
//
// Metres of the scene and elevations, as in water-tower-james.js.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening } from "./church-parts.js";

const TAU = 2 * Math.PI;

// Eight sides that lean in from 5.6 m at the foot to 3 m under a gallery, and a small round top.
register("tower-tank-broadway", house(({ kit, P, X, Y, Z }) => {
  const c = P(726.2, -721), foot = -0.6, neck = Z(61.6), deck = Z(62.7), skin = "clapboard/weathered", at = (a, r, z) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), z];
  kit.lathe(c, [[2.9, foot], [1.5, neck], [2.35, deck - 0.12], [2.45, deck - 0.12], [2.45, deck], [0, deck]], { sides: 8, skin });
  kit.cylinder(c, deck, Z(63.7), 0.95, 0.95, { sides: 8, skin });
  kit.lathe(c, [[1.15, Z(63.65)], [0, Z(64.4)]], { sides: 8, skin: "roof/shingle" });
  kit.fine(() => {
    for (let i = 0; i < 8; i++) kit.rail(at((i * TAU) / 8, 2.4, 0).slice(0, 2), at(((i + 1) * TAU) / 8, 2.4, 0).slice(0, 2), deck, { high: 0.85, skin: "weathered" });
    // The stair winds up the outside.
    const n = 44, r = (z) => 2.9 - ((z - foot) / (neck - foot)) * 1.4 + 0.35;
    for (let i = 0; i < n; i++) {
      const [z, w] = [0.1 + ((neck - 0.4) * i) / n, 0.1 + ((neck - 0.4) * (i + 1)) / n], a = (i / n) * TAU * 1.5, b = ((i + 1) / n) * TAU * 1.5;
      kit.beam(at(a, r(z), z), at(b, r(w), w), 0.7, 0.07, "deck/plank");
      kit.beam(at(a, r(z) + 0.35, z + 0.9), at(b, r(w) + 0.35, w + 0.9), 0.06, 0.06, "plain/weathered");
    }
  });
}));

// Shingles below, pale boards above, a round hose tower with an open top on the corner toward
// Broadway, and a steep roof with a cap of its own.
register("tower-engine-broadway", house((t) => {
  const { kit, P, X, Y, Z, trim, stack } = t, N = -808, G = Z(43.8), eave = Z(51.8), step = Z(48.3), low = "shingles/tan";
  const O = [[669, -824.6], [670.4, -824.6], [681.3, -809.6], [681.3, N], [669, N]].map((p) => P(...p));
  const I = [[670.7, -818.4], [671, -818.4], [677.9, -811.3], [677.9, -810.4], [671.4, -810.4]].map((p) => P(...p));
  const mid = P(674.6, -813), grow = (path, by) => path.map(([x, y]) => { const l = Math.hypot(x - mid[0], y - mid[1]); return [x + ((x - mid[0]) / l) * by, y + ((y - mid[1]) / l) * by]; });
  const plain = kit.facade({ on: "clapboard", paint: "cream", trim, bays: 0, corners: true, belts: false, foot: "boards" });
  const side = (bays) => kit.facade({ on: "clapboard", paint: "cream", trim, storeys: 2, first: 4.5, bays, window: "cottage", corners: true, foot: "boards", lit: 0.3 });
  O.forEach((a, i) => kit.wall(a, O[(i + 1) % 5], eave, [plain, side(5), plain, plain, side(4)][i]));
  // The shingles of the ground floor, with the belt that runs out under the upper one.
  O.forEach((a, i) => { const b = O[(i + 1) % 5], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (i !== 1 && i !== 4) kit.bar(kit.onWall(a, b), 0, l, Math.min(kit.ground(...a), kit.ground(...b)) - 0.3, Z(48.2), 0.06, low, { ends: false }); });
  // The roof: a steep skirt, and a hipped cap that stands out over it.
  const ring = (A, z0, B, z1) => A.forEach((a, i) => { const j = (i + 1) % A.length; kit.plane([[...a, z0], [...A[j], z0], [...B[j], z1]], "roof/shingle"); kit.plane([[...a, z0], [...B[j], z1], [...B[i], z1]], "roof/shingle"); });
  const wide = grow(O, 0.32), cap = grow(I, 0.4), top = P(674.6, -812.8);
  ring(wide, eave - 0.15, I, Z(53.8));
  kit.band(wide, eave - 0.4, eave - 0.12, 0.02, "plain/" + trim);
  kit.band(cap, Z(53.68), Z(53.84), 0.02, "plain/" + trim);
  cap.forEach((a, i) => kit.plane([[...a, Z(53.82)], [...cap[(i + 1) % 5], Z(53.82)], [...top, Z(55.95)]], "roof/shingle"));

  const A = P(681.3, N), B = P(669, N), at = (x) => 681.3 - x, p = kit.onWall(A, B);
  // The west half of the upper floor stands out over its door under a gable.
  const g0 = 674, g1 = 668.95, F = N + 0.6;
  kit.wall(P(g0, F), P(g1, F), Z(52.2) - step, { ...plain, corners: true }, { from: step, foot: step, gable: 2.8, relief: false });
  kit.wall(P(g0, N), P(g0, F), Z(52.2) - step, plain, { from: step, foot: step, relief: false });
  kit.wall(P(g1, F), P(g1, N), Z(52.2) - step, plain, { from: step, foot: step, relief: false });
  kit.plane([[...P(g1, N), step], [...P(g1, F), step], [...P(g0, F), step], [...P(g0, N), step]], "plain/" + trim);
  kit.gable([X(g1), Y(-812.5), X(g0), Y(F)], Z(52.2), 2.8, { along: "v", over: 0.4, ends: [0, 0.4], trim });
  const q = kit.onWall(P(g0, F), P(g1, F));
  kit.bar(q, -0.05, g0 - g1 + 0.05, step, Z(49.2), 0.07, low);
  kit.bar(q, 0, g0 - g1, Z(52.05), Z(52.3), 0.12, "plain/" + trim);
  for (const x of [672.6, 670.55]) opening(kit, P(g0, F), P(g1, F), { x: g0 - x, y: Z(49.35), w: 1, h: 2.4, trim, bars: [1, 2], ring: 0.15 });
  opening(kit, P(g0, F), P(g1, F), { x: (g0 - g1) / 2, y: Z(53), w: 0.35, h: 1.1, trim, bars: [1, 5], ring: 0.08 });
  // Three lights in one frame over the other door, and a little window in the roof.
  for (const d of [-0.68, 0, 0.68]) opening(kit, A, B, { x: at(675.75) + d, y: Z(49.4), w: 0.62, h: 2.3, trim, bars: [1, 2], ring: 0.07 });
  kit.dormer(P(675.3, -808.9), "back", { wide: 1.3, high: 0.7, rise: 0.35, deep: 1.6, z: Z(52.5), facade: kit.facade({ on: "shingles", paint: "tan", trim, bays: 1, window: "cottage", corners: false }) });
  // Two wide doors under round arches, panes above and boards below.
  for (const [x, w] of [[675.85, 3.1], [671.5, 3.4]]) {
    const c = at(x), r = w / 2, high = 4, spring = high - r * 0.62, rise = r * 0.62, foot = Math.min(kit.ground(...p(c, 0, 0.5).slice(0, 2)), 0) + 0.05;
    const curve = (R, h, out) => Array.from({ length: 13 }, (_, i) => p(c + R * Math.cos((i * Math.PI) / 12), G + spring + h * Math.sin((i * Math.PI) / 12), out));
    kit.bar(p, c - r - 0.22, c + r + 0.22, foot, G + spring, 0.1, "plain/" + trim);
    kit.plane(curve(r + 0.24, rise + 0.24, 0.1), "plain/" + trim);
    kit.plane(curve(r, rise, 0.13), "boards/cream");
    kit.bar(p, c - r, c + r, foot, G + spring, 0.13, "boards/cream");
    kit.fine(() => {
      kit.bar(p, c - 0.06, c + 0.06, foot, G + high - 0.02, 0.18, "plain/" + trim);
      for (const s of [-1, 1]) {
        const [a, b] = [c + s * 0.14, c + s * (r - 0.14)].sort((m, n) => m - n);
        kit.bar(p, a, b, G + 1.95, G + 2.8, 0.16, "glass/slate");
        for (let i = 0; i <= 6; i++) kit.bar(p, a + ((b - a) * i) / 6 - 0.03, a + ((b - a) * i) / 6 + 0.03, G + 1.95, G + 2.8, 0.18, "plain/" + trim);
        for (const y of [1.95, 2.37, 2.8]) kit.bar(p, a, b, G + y - 0.035, G + y + 0.035, 0.18, "plain/" + trim);
        for (const y of [0.25, 0.85, 1.4]) kit.bar(p, a, b, G + y, G + y + 0.09, 0.17, "plain/" + trim);
      }
    });
  }
  door(kit, A, B, { x: at(680.35), y: G + 0.1, w: 0.95, h: 2.45, light: 0, trim, paint: "maroon" });
  opening(kit, A, B, { x: at(678.6), y: Z(45.75), w: 0.9, h: 0.6, trim, bars: [4, 1], ring: 0.1 });
  // The hose tower. It hangs over the corner on a bowl, and its top is open between posts.
  const T = P(680.4, -808.7), R = 1.38;
  kit.lathe(T, [[0.2, Z(47.1)], [0.8, Z(47.3)], [1.2, Z(47.7)], [R, Z(48.2)], [R, Z(56.2)], [R + 0.08, Z(56.25)], [R + 0.08, Z(56.4)], [R - 0.1, Z(56.4)]], { sides: 20, skin: low });
  kit.lathe(T, [[R - 0.1, Z(56.4)], [0, Z(56.35)]], { sides: 20, skin: "tinroof/tin" });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3; kit.post([T[0] + (R - 0.16) * Math.cos(a), T[1] + (R - 0.16) * Math.sin(a)], Z(56.35), Z(57.65), 0.3, "cream"); }
  kit.lathe(T, [[R - 0.25, Z(57.6)], [R + 0.05, Z(57.6)], [R + 0.05, Z(57.75)], [R + 0.2, Z(57.75)]], { sides: 20, skin: "plain/" + trim });
  kit.lathe(T, [[R + 0.22, Z(57.72)], [1.35, Z(58)], [1.05, Z(58.6)], [0.62, Z(59.25)], [0.2, Z(59.75)], [0.22, Z(59.9)], [0.06, Z(60.1)]], { sides: 20, skin: "roof/shingle" });
  kit.fine(() => kit.lathe(T, [[0.05, Z(60)], [0.03, Z(63.8)], [0.07, Z(63.85)], [0, Z(63.95)]], { sides: 6, skin: "plain/white" }));
  // Narrow round-headed lights in the shaft, and the porch between the tower and the triple window.
  for (const [a, z] of [[1.62, 53.7], [0.35, 53.7], [2.9, 51.2]]) { const d = [Math.cos(a), Math.sin(a)], m = [T[0] + (R - 0.02) * d[0], T[1] + (R - 0.02) * d[1]]; opening(kit, [m[0] + 0.5 * d[1], m[1] - 0.5 * d[0]], [m[0] - 0.5 * d[1], m[1] + 0.5 * d[0]], { x: 0.5, y: Z(z), w: 0.38, h: 1.1, head: "round", trim, bars: [1, 3], ring: 0.07 }); }
  const L = 679.4, M = 677.2, e = N + 0.55;
  kit.bar(p, at(L), at(M), Z(48.5), Z(49.35), 0.6, low);
  kit.bar(p, at(L) + 0.1, at(M) - 0.1, Z(49.35), Z(51.1), 0.04, "plain/slate");
  kit.fine(() => kit.post(P(M + 0.2, N + 0.42), Z(49.35), Z(51.1), 0.24, "cream"));
  kit.plane([[...P(L + 0.2, e), Z(54.1)], [...P(L + 0.2, N - 0.6), Z(54.1)], [...P(M - 0.3, N - 0.6), Z(51.05)], [...P(M - 0.3, e), Z(51.05)]], "roof/shingle");
  kit.plane([[...P(L + 0.2, e), Z(51.1)], [...P(M - 0.3, e), Z(51.05)], [...P(L + 0.2, e), Z(54.05)]], low);
  kit.bar(p, at(L) - 0.2, at(M) + 0.3, Z(50.95), Z(51.12), 0.62, "plain/" + trim);
  stack(669.6, -813.5, 51, 55.2, { wide: 0.6, deep: 0.6 }); stack(669.6, -818.5, 50, 53.8, { wide: 0.6, deep: 0.6 });
}));
