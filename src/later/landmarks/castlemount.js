// Castlemount, the house of Granville Haller on the corner of Minor and James. The outline is
// that of the map of 1893, the west, south and east sides are read off three photographs. The
// heights follow from the width of the tower in them. The north side and the colours are
// guesses. Record frame: the front looks west to Minor, u runs south to James.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { brackets, cresting, door, flared, hooded, opening, porch, sides } from "./church-parts.js";

register("castlemount", (kit, record) => {
  const paint = record.paint ?? "tan", trim = record.trim ?? "buff", t = "plain/" + trim, roof = "roof/shingle", tin = "tinroof/tin";
  const first = 4.3, high = 8.9;
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 2, first, corners: true, belts: true, foot: "basement" });
  const main = mass({ at: [0, 1.1], size: [15, 15.4], high, storeys: 2, first, roof: "hip", rise: 7.5 * 0.24, deck: 0.45, skin: roof, trim, over: 0.8 });
  const wing = mass({ at: [-3.9, 11.9], size: [6.8, 6.4], high: 7.6, storeys: 2, first, roof: "hip", rise: 3.2 * 0.35, deck: 0.1, skin: roof, trim, over: 0.6 });
  const rear = mass({ at: [-4.75, 17.7], size: [5.1, 5.6], high: 7, storeys: 2, first, roof: "hip", rise: 2.55 * 0.4, skin: roof, trim, over: 0.55 });
  kit.body([main, wing, rear], { dress: () => wall });
  const o = { trim }, two = (a, b, x, n, more) => { hooded(kit, a, b, x, n, 0.85, 2.45, { ...o, ...more }); hooded(kit, a, b, x, n, 5.15, 2.05, { ...o, ...more }); };
  const [F, R, B, L] = sides(-7.5, -6.6, 7.5, 8.8);
  two(...F, 10.6, 1); two(...F, 13, 1); two(...F, 3.1, 1);
  two(...R, 2.6, 2); two(...R, 12.8, 2); two(...B, 2.5, 2); two(...L, 5, 2); two(...L, 10.5, 1);
  brackets(kit, [F, R, B, L], high, { trim, every: 1.9, out: 0.62, drop: 0.2 });
  hooded(kit, [-0.5, 8.8], [-0.5, 15.1], 5.2, 1, 5, 1.7, o);
  for (const x of [1.5, 3.8]) { hooded(kit, [-7.3, 20.5], [-7.3, 8.8], x + 1, 1, 0.9, 2, o); hooded(kit, [-7.3, 20.5], [-7.3, 8.8], x + 1, 1, 4.9, 1.6, o); }
  hooded(kit, [-2.2, 15.1], [-2.2, 20.5], 2.7, 1, 4.9, 1.6, o); hooded(kit, [-2.2, 20.5], [-7.3, 20.5], 2.5, 2, 4.9, 1.6, o);
  brackets(kit, sides(-7.3, 15.1, -2.2, 20.5).slice(1), 7, { trim, every: 1.7, out: 0.4, drop: 0.24 });
  // The balustrade round the deck of the roof.
  const deck = [[-3.6, -2], [3.6, -2], [3.6, 4.6], [-3.6, 4.6]], up = high + 1.05;
  kit.fine(() => deck.forEach((p, i) => { kit.rail(p, deck[(i + 1) % 4], up, { high: 0.7, skin: trim }); kit.post(p, up, up + 0.95, 0.22, t); }));

  // Bays of two floors with a cap like a bell: a wide one to James, a narrow one behind the
  // northwest corner, a round one on it.
  const bay = (path, n, z, { crest = true, open = true, rise = 2.1 } = {}) => {
    kit.walls(path, high, wall, { open });
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.65) continue;
      const k = l > 3 ? n : 1, w = Math.min(0.85, l - 0.42);
      two(a, b, l / 2, k, { w, hood: l > 1 });
      kit.fine(() => { const p = kit.onWall(a, b); kit.bar(p, 0, l, first + 0.1, first + 0.35, 0.25, t); });
    }
    brackets(kit, path.slice(1).map((q, i) => [path[i], q]), high, { trim, every: 1.4, out: 0.45, drop: 0.12, pairs: false });
    flared(kit, z, high + 0.02, rise, { out: 0.75, lift: 0.8, waist: 0.86, top: 0.62, skin: roof, trim });
    const c = z.reduce((s, p) => [s[0] + p[0] / z.length, s[1] + p[1] / z.length], [0, 0]);
    if (crest) cresting(kit, z.map((p) => [c[0] + (p[0] - c[0]) * 0.62, c[1] + (p[1] - c[1]) * 0.62]), high + rise, 0.5, "iron", true);
  };
  bay([[7.5, -1.2], [8.35, -1.2], [8.35, 3.3], [7.5, 3.3]], 3, [[5.7, -1.2], [8.35, -1.2], [8.35, 3.3], [5.7, 3.3]]);
  bay([[-7.5, 7.9], [-8.6, 7.3], [-8.6, 5.5], [-7.5, 4.9]], 1, [[-8.6, 4.9], [-6.3, 4.9], [-6.3, 7.9], [-8.6, 7.9]], { rise: 1.6 });
  const oct = Array.from({ length: 8 }, (_, i) => [-7.35 + 1.45 * Math.cos(((i - 0.5) * Math.PI) / 4), -5.95 + 1.45 * Math.sin(((i - 0.5) * Math.PI) / 4)]);
  bay([3, 4, 5, 6, 7, 0].map((i) => oct[i]), 1, oct, { rise: 2.3 });

  // The tower over the door, with balconies under its windows.
  const box = [[-3, -7.15], [1.5, -7.15], [1.5, -2.6], [-3, -2.6]], z = 14.1;
  kit.walls(box, z, wall);
  hooded(kit, box[0], box[1], 2.25, 2, 5.15, 2.05, { ...o, w: 0.75 });
  door(kit, box[0], box[1], { x: 2.25, w: 1.6, h: 2.3, light: 0.6, trim, paint: "brown" });
  for (let i = 0; i < 4; i++) {
    const [a, b] = [box[i], box[(i + 1) % 4]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    hooded(kit, a, b, l / 2, 2, 10.7, 2.1, { ...o, w: 0.8, lit: 0.15 });
    kit.fine(() => {
      const q = (x, d) => p(x, 0, d).slice(0, 2);
      kit.bar(p, 0.75, l - 0.75, 9.9, 10.05, 0.85, t);
      for (const [g, h] of [[q(0.8, 0), q(0.8, 0.8)], [q(0.8, 0.8), q(l - 0.8, 0.8)], [q(l - 0.8, 0.8), q(l - 0.8, 0)]]) kit.rail(g, h, 10.05, { high: 0.6, skin: trim });
      for (const x of [1.1, l - 1.1]) kit.beam(p(x, 9.25, 0.05), p(x, 9.9, 0.7), 0.12, 0.18, t);
    });
  }
  brackets(kit, box.map((p, i) => [p, box[(i + 1) % 4]]), z, { trim, every: 1.5, out: 0.6, drop: 0.12 });
  flared(kit, box, z, 1.6, { out: 0.85, lift: 0.5, waist: 0.98, top: 0.8, skin: roof, trim });
  const c = [-0.75, -4.87], ring = box.map(([u, v]) => [c[0] + (u - c[0]) * 0.8, c[1] + (v - c[1]) * 0.8]);
  cresting(kit, ring, z + 1.6, 0.7, "iron", true);
  kit.post(c, z + 1.5, z + 7, 0.09, "white");

  // The porch, the covered walk before it with its stair, the conservatory, the kitchen porch.
  const po = { eave: 3.2, rise: 0.35, trim, skin: tin, foot: "lattice", thick: 0.17, every: 2 };
  porch(kit, [[-2.6, -7.2], [-2.6, -9], [1.2, -9], [1.2, -7.2]], [[-2.6, -7.18], [-2.5, -7.18], [1.1, -7.18], [1.2, -7.18]], { ...po, ways: [[1, 0.5, 1.7]] });
  kit.fine(() => { kit.rail([-2.6, -8.95], [1.2, -8.95], 3.6, { high: 0.6, skin: trim }); });
  const glass = [[2.5, 8.8], [2.5, 12], [1.6, 12.95], [-0.5, 12.95]];
  kit.walls(glass, 3, wall, { open: true });
  for (const [i, n] of [[0, 3], [1, 1], [2, 2]]) { const [a, b] = [glass[i], glass[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); hooded(kit, a, b, l / 2, n, 0.75, 1.85, { ...o, w: 0.72, hood: false, bars: [2, 3], lit: 0.7 }); }
  const mid = [0.4, 10.4, 4.1];
  for (let i = 1; i < 4; i++) { const q = (p) => [p[0] + (p[0] - 0.9) * 0.12, p[1] + (p[1] - 10.7) * 0.12, 3]; kit.plane([q(glass[i - 1]), q(glass[i]), mid], tin); }
  porch(kit, [[-7.2, 20.6], [-7.2, 22.8], [-2.3, 22.8], [-2.3, 20.6]].reverse(), [[-7.2, 20.55], [-7.1, 20.55], [-2.4, 20.55], [-2.3, 20.55]].reverse(), { ...po, eave: 2.7, rise: 0.4 });
  for (const [q, h] of [[[5, 5.6], 12.6], [[-5, 1], 12.4], [[4.6, -2.8], 12.2]]) kit.chimney(q, high, h, { wide: 0.8, deep: 1.1, skin: "brick/brick" });
  kit.chimney([-4.7, 15.4], 7, 9.6, { wide: 0.6, deep: 0.8, skin: "brick/brick" });
  for (const [a, b] of [F, R]) for (const x of [2.6, 12.4]) kit.fine(() => opening(kit, a, b, { x, y: -0.9, w: 0.9, h: 0.5, trim, ring: 0.08, bars: [2, 1], lit: 0.2 }));
});
