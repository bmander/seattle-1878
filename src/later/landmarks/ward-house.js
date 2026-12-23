// The Ward House of 1882 on Pike below Boren, where it stood until it was turned round in 1906.
// It still exists on another corner. The outline is that of the map of 1893, the north and east
// sides are read off a photograph taken before the move, the brackets off one of 1977. The back
// and the west side are guesses. Record frame: the front looks north to Pike, u runs west.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { brackets, door, hooded, opening, porch, sides } from "./church-parts.js";

register("ward-house", (kit, record) => {
  const paint = record.paint ?? "buff", trim = record.trim ?? "tan", t = "plain/" + trim, roof = "roof/shingle";
  const first = 3.6, high = 7;
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 2, first, corners: true, foot: "wall" });
  const part = (l, f, r, b, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, storeys: 2, first, roof: "hip", skin: roof, trim, over: 0.65, ...more });
  const M = [-3.7, -5.6, 5.2, 4.7], S = [-5.5, 0.3, 1, 4.7], K = [-3.7, 4.7, 3.4, 8.5];
  kit.body([part(...M, { rise: 4.45 * 0.42 }), part(...S, { rise: 2.2 * 0.42 }), part(...K, { high: 6.2, rise: 1.9 * 0.42, over: 0.5 })], { dress: () => wall });
  const o = { trim, w: 0.85, gap: 0.16 }, [F, R, , ] = sides(...M), B = [[1, 4.7], [-5.5, 4.7]], L = [[-5.5, 4.7], [-5.5, 0.3]], E = [[-5.5, 0.3], [-3.7, 0.3]], W = [[-3.7, 0.3], [-3.7, -3.9]];
  for (const [y, h] of [[0.7, 2.1], [4.2, 1.9]]) {
    for (const x of [2.4, 7.6]) hooded(kit, ...R, x, 1, y, h, o);
    hooded(kit, ...L, 2.2, 1, y, h, o); hooded(kit, ...E, 0.9, 1, y, h, { ...o, w: 0.7 });
    const [, g, b, l] = sides(...K); hooded(kit, ...g, 1.9, 1, y, h - 0.2, o); for (const x of [1.8, 5.2]) hooded(kit, ...b, x, 1, y, h - 0.2, o); hooded(kit, ...l, 1.9, 1, y, h - 0.2, o);
  }
  hooded(kit, ...F, 6.7, 2, 4.2, 1.9, o);
  brackets(kit, [F, R, L, B, E, W], high, { trim, every: 1.75, out: 0.5, drop: 0.24 });
  // A box with two windows on the front, on two brackets.
  const X = [[1.7, -5.6], [1.7, -6.3], [4.3, -6.3], [4.3, -5.6]];
  kit.walls(X, 3.4, wall, { open: true, from: -0.1, foot: 0 });
  hooded(kit, X[1], X[2], 1.3, 2, 0.7, 2.05, o);
  kit.flat(X, 3.3, "tinroof/tin"); kit.quad([...X[0], -0.1], [...X[3], -0.1], [...X[2], -0.1], [...X[1], -0.1], t);
  kit.fine(() => { kit.cornice(X, 2.95, { high: 0.35, out: 0.25, skin: trim, closed: false }); const p = kit.onWall(X[1], X[2]); for (const x of [0.15, 2.45]) kit.beam(p(x, -1, -0.68), p(x, -0.1, -0.05), 0.14, 0.2, t); });
  // The windows and the door of the basement, which is open to the street.
  hooded(kit, ...F, 6.7, 2, -2.35, 1.6, { ...o, hood: false }); hooded(kit, ...F, 0.9, 1, -2.1, 1.3, { ...o, hood: false });
  door(kit, ...F, { x: 2.35, y: -2.6, w: 0.95, h: 2, light: 0.1, trim, paint: "brown" });

  // The tower stands on the posts of the porch.
  const T = [-3.85, -7.15, -0.45, -3.75], up = 10.7, box = [[T[0], T[1]], [T[2], T[1]], [T[2], T[3]], [T[0], T[3]]];
  kit.walls(box, up - 3.1, wall, { from: 3.1, foot: 0 });
  kit.quad([T[0], T[1], 3.1], [T[0], T[3], 3.1], [T[2], T[3], 3.1], [T[2], T[1], 3.1], t);
  for (const [a, b] of sides(...T)) { for (const x of [0.95, 2.45]) { hooded(kit, a, b, x, 1, 7.9, 1.75, { ...o, w: 0.75, lit: 0.1 }); if (a[1] < -7 ) hooded(kit, a, b, x, 1, 4.2, 1.9, { ...o, w: 0.8 }); } }
  hooded(kit, box[3], box[0], 2.45, 1, 4.2, 1.9, { ...o, w: 0.8 });
  brackets(kit, sides(...T), up, { trim, every: 1.7, out: 0.52, drop: 0.14 });
  kit.hip([T[0], T[1], T[2], T[3]], up, 0.75, { over: 0.7, skin: roof, trim });
  porch(kit, [[-5.35, 0.25], [-5.35, -7.35], [-0.45, -7.35], [-0.45, -5.65]], [[-3.72, 0.25], [-3.86, -7.1], [-0.5, -7.1], [-0.46, -5.65]], { eave: 3.15, rise: 0.5, trim, skin: roof, thick: 0.16, over: 0.35, every: 1.7, skirt: false, ways: [[0, 0.16, 1.3]], stairs: trim });
  kit.fine(() => { for (const q of [[-5.25, -7.25], [-3.6, -7.25], [-2, -7.25], [-0.55, -7.25], [-5.25, -4.7], [-5.25, -2.4]]) kit.post(q, kit.ground(...q) - 0.3, -0.05, 0.16, t); kit.beam([-5.35, -7.3, -0.15], [-0.45, -7.3, -0.15], 0.2, 0.28, t); kit.beam([-5.3, 0.2, -0.15], [-5.3, -7.3, -0.15], 0.2, 0.28, t); });
  door(kit, ...F, { x: 1.7, w: 1.2, h: 2.2, light: 0.45, trim, paint: "brown" });
  hooded(kit, ...W, 2.4, 1, 0.7, 2, o); hooded(kit, ...W, 1.6, 1, 4.2, 1.9, o);
  kit.chimney([-1.6, 0.4], high, 10.2, { wide: 0.7, deep: 0.9, skin: "brick/brick" });
  kit.chimney([2.2, 4.4], high, 9.8, { wide: 0.6, deep: 0.8, skin: "brick/brick" });
});
