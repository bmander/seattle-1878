// The second house of Martin and Elizabeth Stacy, on the corner of Boren and Madison, later the
// home of the University Club. The outline and the porches are those of the map of 1893. The
// south and west sides are read off two photographs, which also show the large annex of later
// years to the east; that is left out. The north and east sides are guesses. Record frame: the
// front looks south to Madison, u runs east.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { cresting, door, hooded, opening, porch, sides } from "./church-parts.js";

register("stacy-second-house", (kit, record) => {
  const paint = record.paint ?? "maroon", trim = record.trim ?? "tan", t = "plain/" + trim, roof = "roof/shingle", tin = "tinroof/tin", brick = "brick/darkbrick";
  const first = 3.7, high = 7.2;
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 2, first, corners: true, belts: true, foot: "stone" });
  const part = (l, f, r, b, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, storeys: 2, first, roof: "hip", skin: roof, trim, over: 0.55, ...more });
  const M = [-4.7, -9.7, 7.3, 1], N = [-2, 0, 4.5, 5], E = [6, -9.9, 11.4, -2.2];
  kit.body([part(...M, { rise: 5.35 * 0.85, deck: 0.3 }), part(...N, { rise: 3.25 * 0.85 }), part(...E, { roof: "gable", ridge: "in", rise: 3 })], { dress: () => wall });
  cresting(kit, [[-0.9, -5.9], [3.5, -5.9], [3.5, -2.8], [-0.9, -2.8]], high + 5.35 * 0.85 * 0.7, 0.3, "iron", true);
  const o = { trim, w: 0.9 }, two = (a, b, x, n, more) => { hooded(kit, a, b, x, n, 0.7, 2.15, { ...o, ...more }); hooded(kit, a, b, x, n, 4.3, 1.9, { ...o, ...more }); };
  const F = [[-4.7, -9.7], [6, -9.7]], L = [[-4.7, 1], [-4.7, -9.7]], EF = [[6, -9.9], [11.4, -9.9]], ER = [[11.4, -9.9], [11.4, -2.2]];
  hooded(kit, ...F, 1.5, 1, 4.3, 1.9, o); hooded(kit, ...F, 1.5, 1, 0.7, 2.15, o); hooded(kit, ...F, 7.6, 1, 4.3, 1.9, { ...o, w: 0.8 });
  opening(kit, ...F, { x: 3.5, y: 0.2, w: 1, h: 2.7, head: "segment", trim, ring: 0.2, bars: [2, 3], sill: false, lit: 0.6 }); hooded(kit, ...F, 3.5, 1, 4.3, 1.9, o);
  hooded(kit, ...F, 9.4, 1, 4.3, 1.9, { ...o, w: 0.7 });
  two(...L, 9, 1); hooded(kit, ...L, 3, 1, 4.3, 1.9, o);
  two(...ER, 2.3, 2); two(...ER, 5.7, 1); two([11.4, -2.2], [7.3, -2.2], 2, 1); two([7.3, -2.2], [7.3, 1], 1.5, 1);
  for (const [a, b] of sides(...N).slice(1)) two(a, b, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 2);
  // The wing to the east: a canted bay above, three small lights in the gable.
  const bay = [[7.2, -9.9], [7.7, -10.8], [9.7, -10.8], [10.2, -9.9]];
  kit.walls(bay, 3.2, wall, { open: true, from: 3.5, foot: 0 });
  for (let i = 1; i < 4; i++) { const [a, b] = [bay[i - 1], bay[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); hooded(kit, a, b, l / 2, i === 2 ? 2 : 1, 4.3, 1.9, { trim, w: i === 2 ? 0.75 : 0.6, hood: false }); }
  kit.plane(bay.map((p) => [...p, 6.7]), tin); kit.fine(() => kit.cornice(bay, 6.45, { high: 0.3, out: 0.25, skin: trim, closed: false }));
  for (const x of [1.95, 2.7, 3.45]) opening(kit, ...EF, { x, y: high + 0.75, w: 0.5, h: 0.95, trim, ring: 0.1, bars: [1, 1], lit: 0.2 });
  const gp = kit.onWall(...EF, high);
  kit.fine(() => { kit.bar(gp, -0.1, 5.5, -0.1, 0.12, 0.2, t); for (const s of [-1, 1]) kit.beam(gp(2.7 + s * 2.8, -0.05, 0.42), gp(2.7, 2.95, 0.42), 0.12, 0.2, t, { ends: false }); });
  // The glass room below it with a balustrade on its flat roof.
  const G = [[5.2, -9.8], [5.2, -12], [10.6, -12], [10.6, -9.8]];
  kit.walls(G, 3.3, wall, { open: true }); kit.flat(G, 3.3, tin);
  hooded(kit, G[1], G[2], 1.6, 2, 0.5, 2.1, { ...o, hood: false, bars: [2, 3], lit: 0.7 }); hooded(kit, G[1], G[2], 3.9, 2, 0.5, 2.1, { ...o, hood: false, bars: [2, 3], lit: 0.7 }); hooded(kit, G[2], G[3], 1.1, 1, 0.5, 2.1, { ...o, hood: false }); hooded(kit, G[0], G[1], 1.1, 1, 0.5, 2.1, { ...o, hood: false });
  kit.fine(() => { kit.cornice(G, 2.95, { high: 0.35, out: 0.25, skin: trim, closed: false }); for (let i = 1; i < 4; i++) kit.rail(G[i - 1], G[i], 3.3, { high: 0.65, skin: trim }); });

  // The great chimney on the south wall, with panels, a stone band and three pots.
  const c = [3.1, -10], cp = kit.onWall([c[0] - 0.75, -10.45], [c[0] + 0.75, -10.45]);
  kit.box([c[0] - 0.75, -10.45, -1.6], [c[0] + 0.75, -9.4, 3.9], brick); kit.box([c[0] - 0.6, -10.35, 3.9], [c[0] + 0.6, -9.4, 12.2], brick);
  kit.box([c[0] - 0.85, -10.55, 3.75], [c[0] + 0.85, -9.4, 4], "ashlar/sandstone", { under: true });
  kit.box([c[0] - 0.72, -10.47, 11.7], [c[0] + 0.72, -9.28, 12.25], brick, { under: true });
  kit.fine(() => { for (const [y, h] of [[4.4, 2.3], [7.2, 1.4], [9, 2.4]]) for (const x of [0.25, 0.65, 1.05]) kit.bar(cp, x, x + 0.2, y, y + h, 0, brick); for (const x of [-0.4, 0, 0.4]) kit.lathe([c[0] + x, -9.9], [[0.16, 12.2], [0.13, 12.9], [0.17, 12.95], [0.17, 13.05]], { sides: 8, skin: "plain/terracotta" }); });
  kit.chimney([8.3, -3.4], high, 12.2, { wide: 0.7, deep: 1, skin: brick, pots: 2 });
  // The dormer with a curved head, and the gable with a balcony above the bay to Boren.
  const face = kit.facade({ on: "plain", paint, trim, bays: 0 });
  kit.at({ at: [0.2, -8], z: high + 1.1, turn: 0 }, () => { kit.wall([-0.55, 0], [0.55, 0], 1.1, face, { foot: -0.4 }); kit.gable([-0.55, 0, 0.55, 2], 1.1, 0.35, { along: "v", over: 0.15, ends: [0.15, 0], skin: roof, trim }); opening(kit, [-0.55, 0], [0.55, 0], { x: 0.55, y: 0.2, w: 0.65, h: 0.85, head: "segment", trim, ring: 0.1, bars: [2, 2], lit: 0.2 }); for (const s of [-1, 1]) kit.quad([s * 0.55, s > 0 ? 0 : 1.8, -0.4], [s * 0.55, s > 0 ? 1.8 : 0, -0.4], [s * 0.55, s > 0 ? 1.8 : 0, 1.1], [s * 0.55, s > 0 ? 0 : 1.8, 1.1], t); });
  const B = [[-4.7, 0.2], [-5.6, -0.6], [-5.6, -3], [-4.7, -3.8]];
  kit.walls(B, high, wall, { open: true }); kit.flat(B, high, tin);
  for (let i = 1; i < 4; i++) { const [a, b] = [B[i - 1], B[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); two(a, b, l / 2, i === 2 ? 2 : 1, { hood: false, w: i === 2 ? 0.85 : 0.75 }); }
  kit.fine(() => { kit.cornice(B, high - 0.4, { high: 0.4, out: 0.3, skin: trim, closed: false }); for (let i = 1; i < 4; i++) kit.rail(B[i - 1], B[i], high, { high: 0.8, skin: trim }); });
  kit.at({ at: [-4.75, -1.8], z: high, turn: 270 }, () => {
    kit.wall([-2.2, 0], [2.2, 0], 0.3, wall, { gable: 2.9, foot: -0.3 }); kit.gable([-2.2, 0, 2.2, 3.6], 0.3, 2.9, { along: "v", over: 0.4, ends: [0.5, 0], skin: roof, trim });
    opening(kit, [-2.2, 0], [2.2, 0], { x: 2.2, y: 0.05, w: 1.5, h: 2.1, head: "round", trim, ring: 0.18, bars: [3, 3], sides: 7, sill: false, lit: 0.4 });
    const p = kit.onWall([-2.2, 0], [2.2, 0], 0.3); kit.fine(() => { for (const s of [-1, 1]) kit.beam(p(2.2 + s * 2.3, -0.05, 0.45), p(2.2, 2.85, 0.45), 0.12, 0.2, t, { ends: false }); });
  });
  // The porch to Boren with an arch over its steps, and the terrace along Madison.
  porch(kit, [[-4.75, 3.4], [-8.4, 3.4], [-8.4, -3.9], [-4.75, -3.9]], [[-4.72, 1], [-5.4, 0.2], [-5.5, -3], [-4.72, -3.9]], { eave: 3, rise: 0.55, trim, skin: roof, foot: "lattice", thick: 0.2, over: 0.4, every: 2.6, arches: true, ways: [[1, 0.78, 2]], stairs: "plank" });
  door(kit, B[1], B[2], { x: 1.2, w: 1.1, h: 2.2, light: 0.4, trim, paint: "brown" });
  kit.box([-6.1, -10.9, -1.2], [2.2, -9.7, -0.05], "deck/plank"); kit.fine(() => { kit.rail([-6.1, -10.85], [2.2, -10.85], -0.05, { high: 0.8, skin: trim }); kit.rail([-6.05, -9.7], [-6.05, -10.85], -0.05, { high: 0.8, skin: trim }); });
});
