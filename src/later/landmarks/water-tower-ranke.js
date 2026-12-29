// The Ranke mansion at Madison and Terry, as the plates DR and DS show it from the water tower
// about 1891. A porch of two floors under a gable looks to Terry, and a round tower with a cone
// of slates stands at the south side. A second cone looks over the ridge of the front roof.
//
// Measured in DR and DS: eaves, ridges, the dormer, the windows and bands of the tower, the
// arches of the porch, the great chimney. The round corner to the north, the porch to the east
// and the walls of brick under an attic of wood are from the Sanborn map of 1893. In both plates the
// house stands some 1.5 m farther out to the west than on the map, and here it stands as in them.
// Guessed: the sides that look north and east, the doors, and the colours. docs/research/water-tower.md
//
// Metres of the scene and elevations, as in water-tower-james.js.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening } from "./church-parts.js";

const TAU = 2 * Math.PI, long = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

register("tower-ranke", house((t) => {
  const { kit, X, Y, Z, P, trim, part, stack, posts } = t, floor = 41.1, white = "plain/" + trim, slate = "slateroof/slateroof";
  const brick = kit.facade({ on: "brick", paint: "brick", trim, bays: 0, belts: false, corners: false, foot: "stone" });
  const more = (n) => kit.facade({ on: "brick", paint: "brick", trim, storeys: 2, first: 3.7, bays: n, window: "sash", corners: false, foot: "stone", lit: 0.4 });
  const attic = kit.facade({ on: "shingles", paint: "brown", trim, bays: 0, belts: false, corners: false });
  const pale = kit.facade({ on: "scales", paint: trim, trim, bays: 0, belts: false, corners: false });
  const pane = (a, b, x, sill, head, w, o) => opening(kit, P(...a), P(...b), { x, y: Z(sill), w, h: head - sill, trim, bars: [1, 2], lit: 0.4, ring: 0.14, ...o });
  const W = 590.5, S = -274.5, E = 609.2, N = -258, F = 588.2, G = [-275.2, -265];
  kit.body([
    part(595.5, -273.9, E, N, 47.6, 54.8, { roof: "hip", storeys: 2, over: 0.5, skin: slate }),
    part(W, S, 600, G[1], 47.6, 52.1, { roof: "gable", ridge: "across", storeys: 2, over: 0.4, skin: slate }),
    part(W + 0.4, G[1], 598, N, 47.6, 51.6, { roof: "hip", storeys: 2, over: 0.4, skin: slate }),
  ], { dress: (s) => (s.side === "left" || s.side === "front" ? brick : more(Math.max(1, Math.round((s.long ?? 6) / 3.2)))) });
  // The roof of the gable goes on over the porch, whose upper floor opens in arches.
  const [y0, y1] = G, rise = 4.6, up = 44.75;
  kit.gable([X(F), Y(y0), X(W + 0.5), Y(y1)], Z(47.6), rise, { along: "u", trim, over: 0.4, ends: [0.45, 0], skin: slate });
  kit.wall(P(F, y1), P(F, y0), 0.02, pale, { from: Z(47.58), foot: 0, gable: rise, relief: false });
  kit.quad([...P(F, y0), Z(47.55)], [...P(W, y0), Z(47.55)], [...P(W, y1), Z(47.55)], [...P(F, y1), Z(47.55)], "deck/" + trim);
  for (const s of [-0.62, 0.62]) pane([F, y1], [F, y0], 5.1 + s, 48.35, 50.25, 0.85);
  kit.fine(() => {
    const p = kit.onWall(P(F, y1), P(F, y0));
    kit.bar(p, 0, y1 - y0, Z(47.4), Z(47.62), 0.16, white);
    kit.bar(p, 3.4, 6.8, Z(48.1), Z(48.24), 0.14, white);
    kit.bar(p, 3.7, 6.5, Z(50.42), Z(50.56), 0.14, white);
  });
  kit.flat([P(F, y0), P(W, y0), P(W, y1), P(F, y1)], Z(up), "deck/plank");
  for (const [a, b, n] of [[[W, y1], [F, y1], 1], [[F, y1], [F, y0], 4], [[F, y0], [W, y0], 1]]) {
    const l = long(a, b), at = (i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
    kit.wall(P(...a), P(...b), 0.45, pale, { from: Z(47.1), foot: 0, relief: false });
    kit.wall(P(...a), P(...b), 0.75, pale, { from: Z(up) - 0.55, foot: 0, relief: false });
    kit.rail(P(...a), P(...b), Z(up) + 0.2, { high: 0.65, skin: trim });
    for (let i = 0; i <= n; i++) {
      kit.post(P(...at(i)), Z(up) + 0.2, Z(47.2), 0.24, white);
      kit.post(P(...at(i)), Z(floor) - 0.2, Z(44.25), 0.32, white);
    }
    kit.fine(() => { for (let i = 0; i < n; i++) for (const [low, top] of [[up + 0.2, 47.35], [floor, 44.3]]) kit.arch(P(...a), P(...b), { at: ((i + 0.5) * l) / n, foot: Z(low), wide: l / n - 0.36, high: top - low, thick: 0.16, out: 0.03, skin: white, sides: 10, head: 2 }); });
  }
  // The lower porch goes round the corner, which is a quarter of a circle on a foot of stone,
  // and along the south side to the tower.
  const Q = [[F, y1]]; Q.push([F, y0]);
  for (let i = 1; i <= 4; i++) { const a = Math.PI + (i * Math.PI) / 8; Q.push([F + 2 + 2 * Math.cos(a), y0 + 1.9 * Math.sin(a)]); }
  Q.push([599.3, -277.1]);
  const stone = kit.facade({ on: "rustic", paint: "sandstone", trim: "sandstone", bays: 0, belts: false, corners: false, foot: "stone" });
  const foot = (a, b) => Math.min(-0.3, Math.min(kit.ground(...P(...a)), kit.ground(...P(...b))) - 0.3 - Z(floor));
  kit.flat([...Q.slice(1).map((q) => P(...q)), P(599.3, S), P(F, S)], Z(floor), "deck/plank");
  kit.flat([P(F, y0), P(W, y0), P(W, y1), P(F, y1)], Z(floor), "deck/plank");
  for (let i = 1; i < Q.length; i++) kit.wall(P(...Q[i - 1]), P(...Q[i]), i > 1 && i < 6 ? 0.75 : 0.02, stone, { from: Z(floor) - 0.03, foot: foot(Q[i - 1], Q[i]), relief: false });
  kit.wall(P(...Q.at(-1)), P(599.3, S), 0.02, stone, { from: Z(floor) - 0.03, foot: foot(Q.at(-1), [599.3, S]), relief: false });
  const inner = (q) => [Math.min(599.3, Math.max(F, q[0])), Math.max(q[1], S)];
  for (let i = 2; i < Q.length; i++) {
    const a = Q[i - 1], b = Q[i], c = inner(b), d = inner(a);
    kit.quad([...P(...a), Z(44.2)], [...P(...b), Z(44.2)], [...P(...c), Z(44.6)], [...P(...d), Z(44.6)], "tinroof/tin");
    kit.quad([...P(...d), Z(44.0)], [...P(...c), Z(44.0)], [...P(...b), Z(44.0)], [...P(...a), Z(44.0)], "deck/" + trim);
    kit.fine(() => kit.beam([...P(...a), Z(44.02)], [...P(...b), Z(44.02)], 0.22, 0.4, white));
  }
  posts([Q[3], Q[5], [593.2, -277], [598.2, -277]], floor, 43.9, 0.3);
  kit.rail(P(590.4, -277), P(598.2, -277), Z(floor), { high: 0.75, skin: trim });
  kit.solid(X(F), Y(-277.1), X(599.3), Y(y1));
  kit.steps(P(F, -267.6), [-1, 0], { wide: 2.4, top: Z(floor) - 0.05, skin: "sandstone", rails: false });
  door(kit, P(W, y1), P(W, y0), { x: 2.6, y: Z(floor), w: 1.4, h: 2.4, light: 0.5, trim, paint: "brown" });
  for (const x of [5.4, 8]) pane([W, y1], [W, y0], x, 41.8, 43.8, 1);
  for (const x of [2.6, 5.2, 8]) pane([W, y1], [W, y0], x, 45.2, 47, 1);
  for (const x of [592.4, 596.4]) for (const [a, b] of [[41.9, 43.8], [45.2, 47]]) pane([W, S], [600, S], x - W, a, b, 1.1);
  // The dormer over the south wall. Its roof runs down to the eave on the side of the tower.
  const [l, m, r, e] = [593.4, 594.95, 596.5, 598.4], D = S + 0.1, back = -269.2;
  kit.wall(P(l, D), P(r, D), 2.85, attic, { from: Z(47.6), foot: 0, gable: 1.5, relief: false });
  kit.wall(P(l, back), P(l, D), 2.85, attic, { from: Z(47.6), foot: 0, relief: false });
  kit.plane([[...P(r, D), Z(47.6)], [...P(e, D), Z(47.9)], [...P(r, D), Z(50.45)]], "shingles/brown");
  kit.gable([X(l), Y(D), X(r), Y(back)], Z(50.45), 1.5, { along: "v", trim, over: 0.35, ends: [0.35, 0], skin: slate });
  kit.quad([...P(r, D - 0.3), Z(50.35)], [...P(e, D - 0.3), Z(47.85)], [...P(e, back - 1), Z(47.85)], [...P(r, back), Z(50.35)], slate);
  for (const s of [-0.42, 0.42]) pane([l, D], [r, D], m - l + s, 48.75, 50.1, 0.72);
  // The tower. Two floors of windows between pale posts stand on dark brick, with bands between
  // them, and the cone hangs out a good half metre.
  const c = [600.9, -275.3], R = 1.95, ring = (k) => Array.from({ length: 16 }, (_, i) => P(c[0] + k * Math.cos((i * TAU) / 16 + TAU / 32), c[1] + k * Math.sin((i * TAU) / 16 + TAU / 32)));
  kit.turret({ at: P(...c), wide: 2 * R, sides: 16, high: Z(44.6), facade: brick, roof: "none", trim });
  kit.turret({ at: P(...c), wide: 2 * R, sides: 16, from: Z(44.6), high: 5.3, facade: pale, roof: "none", trim, foot: 0 });
  kit.spire(P(...c), R / Math.cos(Math.PI / 16), Z(49.9), 3.95, { sides: 16, over: 0.6, bell: 0.05, skin: slate, trim, finial: 1 });
  kit.fine(() => { for (const [z, k, h] of [[43.2, 1.97, 0.08], [44.65, 1.98, 0.16], [47.15, 2.0, 0.12], [47.75, 2.02, 0.14], [49.75, 2.05, 0.18]]) kit.band(ring(k), Z(z) - h, Z(z) + h, 0.1, white); });
  const B = ring(R + 0.02);
  for (let i = 0; i < 16; i++) {
    const a = B[i], b = B[(i + 1) % 16], my = (a[1] + b[1]) / 2 - Y(c[1]), w = long(a, b);
    if (my > 0.6) continue;
    for (const [low, top] of [[44.95, 46.95], [48, 49.5], [41.7, 43]]) opening(kit, a, b, { x: w / 2, y: Z(low), w: w - 0.2, h: top - low, bars: [1, 1], ring: 0.09, trim, sill: false, lit: 0.4 });
  }
  // A strip of roof ties the cone to the high roof behind it.
  kit.gable([X(598.1), Y(-275.4), X(600.9), Y(-268)], Z(49.9), 1.6, { along: "v", trim, over: 0.1, ends: [0.2, 0], skin: slate });
  kit.wall(P(598.1, -275.4), P(600.9, -275.4), 2.3, attic, { from: Z(47.6), foot: 0, gable: 1.6, relief: false });
  kit.wall(P(598.1, -268), P(598.1, -275.4), 2.3, attic, { from: Z(47.6), foot: 0, relief: false });
  // The second turret, at the corner to the north, with a cone of the same slope.
  const n = [593.4, -262.9];
  kit.turret({ at: P(...n), wide: 2.7, sides: 16, high: Z(51.7), facade: attic, roof: "none", trim });
  kit.spire(P(...n), 1.38, Z(51.7), 3, { sides: 16, over: 0.3, bell: 0.05, skin: slate, trim, finial: 0.9 });
  for (const x of [604.4, 607]) for (const [a, b] of [[41.9, 43.9], [45.2, 47]]) pane([601, -273.9], [E, -273.9], x - 601, a, b, 1);
  // The small porch by the kitchen, and the chimneys.
  kit.lean([X(604), Y(-275.7), X(608.8), Y(-273.9)], Z(43.6), Z(44.1), { up: "back", over: 0.2, trim, skin: "tinroof/tin" });
  posts([[604.2, -275.6], [608.6, -275.6]], floor, 43.5, 0.16);
  kit.flat([P(604, -275.7), P(608.8, -275.7), P(608.8, -273.9), P(604, -273.9)], Z(floor), "deck/plank");
  kit.steps(P(606.4, -275.7), [0, -1], { wide: 1.6, top: Z(floor) - 0.05, skin: "plank" });
  stack(598, -265.8, 50.6, 54.6, { wide: 1.25, deep: 0.8, skin: "brick/brick" });
  stack(606.2, -262, 51.5, 55.8, { wide: 0.8, deep: 0.8, skin: "brick/brick" });
}));
