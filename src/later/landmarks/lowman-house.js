// The house of James Lowman on the corner of Boren and Marion. The outline and the porches are
// those of the map of 1893, the west side is read off a photograph of July 1894 from the corner
// of the streets. That this is the house of the photograph follows from its porch, its bay and
// the free lawn beside it. The back and the south side are guesses. Record frame: the front
// looks west to Boren, u runs south.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, hooded, opening, porch, sides } from "./church-parts.js";

register("lowman-house", (kit, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "tan", t = "plain/" + trim, roof = "roof/shingle", tin = "tinroof/tin", brick = "brick/brick";
  const first = 3.6, high = 6.9;
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 2, first, corners: false, belts: true, foot: "stone" });
  const part = (l, f, r, b, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, storeys: 2, first, skin: roof, trim, over: 0.5, ...more });
  const M = [-2.9, -3.5, 2.4, 6.9], R = [2.4, -3.5, 6.6, 6.9], K = [-4.4, 6.9, 2.4, 12.2];
  kit.body([part(...M, { roof: "none" }), part(...R, { roof: "none" }), part(...K, { roof: "hip", rise: 2.65 * 0.9 })], { dress: () => wall });
  // One steep roof over the front half, which runs out over the porch of two floors.
  const l = -5.4, r = 2.4, f = -3.5, b = 6.9, rise = 5.4;
  kit.gable([l, f, r, b], high, rise, { along: "u", over: 0.55, ends: [0.45, 0.2], skin: roof, trim });
  for (const [a, d] of [[[l, b], [l, f]], [[r, f], [r, b]]]) { const p = kit.onWall(a, d, high); kit.plane([p(0, 0, 0), p(b - f, 0, 0), p((b - f) / 2, rise, 0)], "shingles/" + paint); kit.fine(() => { for (const s of [-1, 1]) kit.beam(p(5.2 + s * 5.4, -0.1, 0.36), p(5.2, rise - 0.08, 0.36), 0.1, 0.24, t, { ends: false }); }); }
  opening(kit, [l, b], [l, f], { x: 5.6, y: high + 1.4, w: 1.1, h: 1.3, trim, ring: 0.12, bars: [2, 2], lit: 0.3 });
  kit.flat([[r, f], [6.6, f], [6.6, b], [r, b]], high + 0.1, tin);
  kit.fine(() => { kit.cornice([[r, f], [6.6, f], [6.6, b], [r, b]], high - 0.35, { high: 0.45, out: 0.45, skin: trim, closed: false }); for (const [a, d] of [[[2.6, f + 0.1], [6.5, f + 0.1]], [[6.5, f + 0.1], [6.5, b - 0.1]]]) kit.rail(a, d, high + 0.1, { high: 0.85, skin: trim }); });
  const o = { trim, w: 0.9 }, two = (a, d, x, n, more) => { hooded(kit, a, d, x, n, 0.8, 1.95, { ...o, ...more }); hooded(kit, a, d, x, n, 4.3, 1.75, { ...o, ...more }); };
  const F = [[-2.9, f], [6.6, f]], S = [[6.6, f], [6.6, b]];
  hooded(kit, ...F, 7.6, 2, 0.8, 1.95, o); hooded(kit, ...F, 7.7, 1, 4.3, 1.75, o);
  two(...S, 2.6, 2); two([6.6, b], [2.4, b], 2, 2); two([2.4, 6.9], [2.4, 12.2], 2.6, 2); two([2.4, 12.2], [-4.4, 12.2], 1.8, 1); two([2.4, 12.2], [-4.4, 12.2], 5, 1);
  two([-2.9, 6.9], [-2.9, 3.2], 1.8, 1); hooded(kit, [-2.9, 3.1], [-2.9, f], 3, 2, 4.3, 1.75, o);
  // The canted bay and the gable with a round window that stands out over it.
  const cant = (path, top) => { kit.walls(path, top, wall, { open: true }); for (let i = 1; i < 4; i++) { const [a, d] = [path[i - 1], path[i]], w = Math.hypot(d[0] - a[0], d[1] - a[1]); two(a, d, w / 2, 1, { hood: false, w: i === 2 ? 1.05 : Math.min(0.85, w - 0.3) }); } };
  cant([[-2.5, f], [-1.6, -4.6], [0.7, -4.6], [1.6, f]], high);
  cant([[6.6, 1.9], [7.65, 2.8], [7.65, 5.4], [6.6, 6.8]], high);
  kit.flat([[6.6, 1.9], [7.65, 2.8], [7.65, 5.4], [6.6, 6.8]], high, tin);
  const g = [[-2.7, -4.7], [1.8, -4.7]], gp = kit.onWall(...g, high);
  kit.wall(...g, 0.02, kit.facade({ on: "shingles", paint, trim, bays: 0 }), { from: high, gable: 2.3, foot: 0 });
  kit.quad([-2.7, -4.7, high], [-2.7, -3.4, high], [1.8, -3.4, high], [1.8, -4.7, high], t);
  kit.gable([-2.7, -4.7, 1.8, -0.2], high, 2.3, { along: "v", over: 0.45, ends: [0.5, 0], skin: roof, trim });
  opening(kit, ...g, { x: 2.25, y: high + 0.5, w: 1, h: 0.95, head: "round", trim, ring: 0.16, bars: [2, 2], sides: 6, lit: 0.4 });
  kit.fine(() => { kit.bar(gp, -0.3, 4.8, -0.12, 0.1, 0.45, t); for (const s of [-1, 1]) kit.beam(gp(2.25 + s * 2.6, -0.25, 0.46), gp(2.25, 2.25, 0.46), 0.1, 0.2, t, { ends: false }); });
  // The tall chimney beside the bay.
  kit.box([2.15, -4.25, -1.4], [3.65, -3.4, 5.2], brick); kit.box([2.3, -4.15, 5.2], [3.5, -3.2, 12.6], brick); kit.box([2.2, -4.25, 12.2], [3.6, -3.1, 12.5], brick, { under: true });
  kit.chimney([-1.6, 6.2], high, 13, { wide: 0.7, deep: 0.8, skin: brick });
  // The dormer behind the flat roof.
  kit.at({ at: [4.6, 1.2], z: high + 0.1 }, () => { kit.wall([-0.8, 0], [0.8, 0], 1.3, wall, { gable: 1 }); kit.wall([0.8, 0], [0.8, 3.5], 1.3, wall); kit.wall([-0.8, 3.5], [-0.8, 0], 1.3, wall); kit.wall([0.8, 3.5], [-0.8, 3.5], 1.3, wall, { gable: 1 }); kit.gable([-0.8, 0, 0.8, 3.5], 1.3, 1, { along: "v", over: 0.3, skin: roof, trim }); opening(kit, [-0.8, 0], [0.8, 0], { x: 0.8, y: 0.3, w: 0.8, h: 0.95, trim, ring: 0.1, bars: [2, 2], lit: 0.2 }); });
  // The porch of two floors under the great roof, and the lower one before it.
  const po = { trim, skin: roof, foot: "lattice", thick: 0.22, every: 2.2, frieze: null, brackets: false };
  kit.at({ z: first + 0.1 }, () => {
    const board = kit.facade({ on: "clapboard", paint, trim, bays: 0 }), P = [[-2.9, 3.1], [l, 3.1], [l, f], [-2.9, f]];
    for (let i = 1; i < 4; i++) { kit.wall(P[i - 1], P[i], 0.95, board, { foot: -0.35 }); kit.wall(P[i - 1], P[i], 0.55, board, { from: 2.65, foot: 0 }); const n = i === 2 ? 5 : 2; for (let k = 0; k <= n; k++) kit.post([P[i - 1][0] + ((P[i][0] - P[i - 1][0]) * k) / n, P[i - 1][1] + ((P[i][1] - P[i - 1][1]) * k) / n], 0.9, 2.7, 0.26, t); }
    kit.flat([[l, f], [-2.9, f], [-2.9, 3.1], [l, 3.1]], 0.02, "deck/plank");
  });
  kit.walls([[-2.9, 6.9], [l, 6.9], [l, 3.1], [-2.9, 3.1]], high, wall, { open: true });
  two([l, 6.9], [l, 3.1], 1.9, 1);
  porch(kit, [[-5.4, 3.1], [-7.3, 3.1], [-7.3, -3.5], [-2.9, -3.55]], [[-5.42, 3.1], [-5.42, 3], [-5.42, -3.3], [-2.95, -3.5]], { ...po, eave: 3.05, rise: 0.5, ways: [[1, 0.5, 2]] });
  door(kit, [-2.9, 3.1], [-2.9, f], { x: 3, w: 1.2, h: 2.2, light: 0.4, trim, paint: "brown" });
  const Q = [-5.75, 8.5, -4.35, 11]; kit.walls([[-4.4, 11], [Q[0], 11], [Q[0], 8.5], [-4.4, 8.5]], 8.4, wall, { open: true }); kit.hip([Q[0], 8.5, -3, 11], 8.4, 1.2, { over: 0.4, skin: roof, trim }); kit.wall([-3, 8.5], [-3, 11], 2, wall, { from: 6.4, foot: 0 }); kit.wall([-4.4, 8.5], [-3, 8.5], 2, wall, { from: 6.4, foot: 0 }); kit.wall([-3, 11], [-4.4, 11], 2, wall, { from: 6.4, foot: 0 });
  hooded(kit, [Q[0], 11], [Q[0], 8.5], 1.25, 1, 5.6, 1.4, o); hooded(kit, [Q[0], 11], [Q[0], 8.5], 1.25, 1, 1.8, 1.4, o);
  porch(kit, [[2.4, 12.25], [2.4, 13.8], [-4.4, 13.8], [-4.4, 12.25]], [[2.4, 12.22], [2.3, 12.22], [-4.3, 12.22], [-4.4, 12.22]], { ...po, eave: 2.7, rise: 0.5 });
});
