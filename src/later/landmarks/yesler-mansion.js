// The house of Henry and Sarah Yesler on the block between Third, Fourth, James and
// Jefferson. Record frame: the front looks west to Third, u runs south, v east.
//
// The plan is that of the map of 1893. The north side, the west front, the roofs and all
// heights are measured in photograph CR with its camera (docs/research/yesler-mansion.md).
// The south side follows two photographs from the south and the south-west that have no
// camera, scaled by the plan. The east side and the paint are guesses.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { apron, bargeTruss, cresting, flared, opening, porch } from "./church-parts.js";

register("yesler-mansion", (kit, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? "tan", t = "plain/" + trim, roof = "roof/shingle", tin = "tinroof/tin", dark = "plain/" + paint;
  const first = 5, high = 9.35, eave = 0.75;
  const wall = kit.facade({ on: "clapboard", paint, trim, window: "queen", storeys: 2, first, corners: true, belts: true, foot: "basement", lit: 0.35 });
  const bare = { ...wall, bays: 0 };
  const part = (m) => mass({ high, storeys: 2, first, skin: roof, trim, over: eave, roof: "gable", ...m });
  const between = (u0, v0, u1, v1, m) => part({ at: [(u0 + u1) / 2, (v0 + v1) / 2], size: [u1 - u0, v1 - v0], ...m });
  const main = between(-8.4, -12.5, 8, 4.6, { roof: "hip", rise: 8.2, deck: 0.65 });
  const back = between(-6, 3, 6.7, 15.7, { roof: "hip", rise: 6.8, high: 8.6 });
  const north = between(-9.4, -4.25, -2, 2.35, { ridge: "across", rise: 3.3 });
  const south = between(3, -2, 9.6, 2.3, { ridge: "across", rise: 2.5, high: 10.1 });
  const bow = between(3.1, -13.1, 7.6, -8, { roof: "hip", rise: 2.25 });
  const small = between(-6.8, 8.1, -3, 11.9, { ridge: "across", rise: 1.9, high: 8.5 });
  const link = between(-7.2, -1, -3.2, 5.6, { roof: "hip", rise: 2, high: 7.75 });
  const all = [main, back, north, south, bow, small, link];
  // The windows of the north and west sides stand where the photograph has them.
  kit.body(all, { roofs: false, dress: ({ mass: m, side, long }) => {
    if (m === south && side === "right") return { ...wall, window: "triple", top: "triple", bays: 1, attic: 1, scales: true };
    if (side === "left" || side === "front") return { ...bare, scales: m === north };
    return { ...wall, bays: long < 2 ? 0 : Math.max(1, Math.round(long / 3.2)) };
  } });

  // ---- roofs
  // A hip at 45 degrees is cut off at 12.2 m. The high middle goes on from it, on the north in
  // the same plane, with steeper ends and a cap whose eaves are at 15 m.
  const cut = 12.2, top = 16.35, lip = 15.05;
  const rects = (m) => [m.l, m.f, m.r, m.b];
  kit.hip(rects(main), high, 8.2, { over: eave, skin: roof, trim, deck: 1 - (cut - high) / 8.2 });
  const ring = ([a, b, c, d], y) => [[a, b, y], [c, b, y], [c, d, y], [a, d, y]];
  const frustum = (low, up) => { for (let i = 0; i < 4; i++) kit.plane([low[i], low[(i + 1) % 4], up[(i + 1) % 4], up[i]].filter((q, k, l) => !k || Math.hypot(q[0] - l[k - 1][0], q[1] - l[k - 1][1]) > 0.02), roof); };
  const ridge = [[-1.5, -5.7], [-1.5, -2.3]], crown = [[...ridge[0], top], [...ridge[0], top], [...ridge[1], top], [...ridge[1], top]];
  frustum(ring([-5.6, -8.05, 2.6, -0.85], cut), ring([-2.8, -6.55, -0.2, -1.55], lip));
  frustum(ring([-2.8, -7.1, -0.2, -0.95], lip), crown);
  kit.eaves([[-2.8, -7.1], [-0.2, -7.1], [-0.2, -0.95], [-2.8, -0.95]], lip, { trim, deep: 0.1, over: 0.3 });
  cresting(kit, ridge, top, 0.4, "iron");
  kit.hip(rects(back), back.high, back.rise, { over: 0.5, skin: roof, trim, deck: 0.52 });
  { const i = 6.35 * 0.48; cresting(kit, [[back.r - i, back.b - i], [back.l + i, back.b - i], [back.l + i, 3]], back.high + back.rise * 0.48, 0.42, "iron"); }
  kit.gable(rects(north), high, north.rise, { along: "u", over: eave, ends: [0.55, 0], skin: roof, trim });
  kit.gable(rects(south), south.high, south.rise, { along: "u", over: eave, ends: [0.7, 0], skin: roof, trim, clip: 0.8 });
  kit.gable(rects(small), small.high, small.rise, { along: "u", over: 0.55, ends: [0.55, 0], skin: roof, trim });
  kit.hip(rects(bow), high, bow.rise, { over: eave, skin: roof, trim });
  kit.hip(rects(link), link.high, link.rise, { over: 0.65, skin: roof, trim });
  cresting(kit, [[-9.6, -0.95], [-5.1, -0.95]], high + north.rise, 0.36, "iron");
  cresting(kit, [[-7, 10], [-4.3, 10]], small.high + small.rise, 0.3, "iron");

  // Windows under both ends of the cap, and a hipped dormer with two on the north slope.
  const pane = { trim, bars: [2, 2], sill: true, ring: 0.1, lit: 0.1 };
  const perch = ([u, v], turn, foot, { wide, deep, up, rise, lights, w: broad, h: tall }) => kit.at({ at: [u, v], z: foot, turn }, () => {
    const h = wide / 2, face = { ...bare, belts: false, corners: true, on: "scales" };
    kit.walls([[-h, 0], [h, 0], [h, deep], [-h, deep]], up, face, { foot: -0.4 });
    if (rise) kit.hip([-h, 0, h, deep], up, rise, { over: 0.4, skin: roof, trim });
    for (let i = 0; i < lights; i++) opening(kit, [-h, 0], [h, 0], { ...pane, x: h + (i - (lights - 1) / 2) * (broad + 0.14), y: 0.1, w: broad, h: tall });
  });
  perch([-1.5, -6.7], 0, 13.75, { wide: 1.5, deep: 1.6, up: 1.25, lights: 1, w: 0.8, h: 0.95 });
  perch([-1.5, -1.3], 180, 13.75, { wide: 1.5, deep: 1.6, up: 1.25, lights: 1, w: 0.8, h: 0.95 });
  perch([-5.3, -4.27], 270, 12.35, { wide: 1.96, deep: 3.4, up: 1.92, rise: 1.2, lights: 2, w: 0.72, h: 1.05 });
  cresting(kit, [[-4.3, -4.27], [-2.4, -4.27]], 15.47, 0.3, "iron");
  for (const [q, y, h] of [[ridge[0], top, 0.9], [ridge[1], top, 0.9], [[-4.3, -4.27], 15.47, 0.8], [[-9.8, -0.95], high + north.rise, 0.9], [[-7.2, 10], small.high + small.rise, 0.8], [[-5.35, -14.35], 12.35, 1], [[-0.2, -11.75], 13.15, 0.8]])
    kit.finial(q, y, h, "iron");

  // The gable of the west front stands forward over a bay, and its foot is higher than the eave beside it.
  const g = { c: -5.35, half: 2.75, z: 9.6, front: -14.45, wall: -13.8 };
  kit.gable([g.c - g.half, g.front, g.c + g.half, -7.8], g.z, g.half, { along: "v", over: 0, ends: [0, 0], skin: roof, trim });
  const attic = [[-7.2, 8.9], [-3.5, 8.9], [-3.5, 10.45], [g.c, 12.25], [-7.2, 10.45]].map(([u, y]) => [u, g.wall, y]);
  kit.plane(attic, "scales/" + paint);
  for (const u of [-7.2, -3.5]) kit.quad([u, g.wall, 8.9], [u, -12, 8.9], [u, -12, 10.45], [u, g.wall, 10.45], "boards/" + paint);
  kit.plane([[-7.2, g.wall, 8.9], [-3.5, g.wall, 8.9], [-3.5, -12.4, 8.9], [-7.2, -12.4, 8.9]], "deck/" + trim);
  bargeTruss(kit, [g.c - g.half, g.wall], [g.c + g.half, g.wall], g.z, g.half, { out: 0.66, trim, share: 0.4, thick: 0.13 });
  cresting(kit, [[g.c, g.front + 0.2], [g.c, -7.9]], g.z + g.half, 0.36, "iron");
  for (const x of [1.15, 1.85, 2.55]) opening(kit, [-7.2, g.wall], [-3.5, g.wall], { ...pane, x, y: 9.35, w: 0.52, h: 1.05, bars: [1, 2] });
  kit.quad([-6.95, -14.5, 7.95], [-4.1, -14.5, 7.95], [-4.1, g.wall, 8.75], [-6.95, g.wall, 8.75], roof);

  // ---- walls
  // A window of n lights with a low light of small panes over each.
  const lights = (a, b, x, y, many, broad, tall, o = {}) => {
    const step = broad + 0.2;
    for (let i = 0; i < many; i++) {
      const c = x + (i - (many - 1) / 2) * step;
      opening(kit, a, b, { x: c, y, w: broad, h: tall * 0.71, trim, ring: 0.1, bars: [1, 2], lit: 0.3, ...o });
      opening(kit, a, b, { x: c, y: y + tall * 0.75, w: broad, h: tall * 0.25, trim, ring: 0.1, bars: [3, 2], sill: false, lit: 0.1, ...o });
    }
    const p = kit.onWall(a, b), h = (many * step) / 2 + 0.08;
    kit.fine(() => {
      kit.bar(p, x - h, x + h, y + tall + 0.1, y + tall + 0.24, 0.16, t);
      for (const q of [x - h, x + h - 0.12]) kit.bar(p, q, q + 0.12, y - 0.15, y + tall + 0.1, 0.09, t);
    });
  };
  const N = (m) => [[m.l, m.b], [m.l, m.f]], W = (m) => [[m.l, m.f], [m.r, m.f]];
  // Seen from the north x runs west, so a place v is m.b - v along the wall.
  lights(...N(north), north.b + 0.85, 5.2, 3, 0.82, 2.6);
  for (const x of [-0.84, 0, 0.84]) opening(kit, ...N(north), { ...pane, x: north.b + 0.87 + x, y: 9.65, w: 0.68, h: 1.05, bars: [3, 2] });
  lights(...N(main), main.b + 5.75, 5.2, 1, 0.92, 2.7);
  lights(...N(main), main.b + 5.65, 0.75, 1, 0.92, 2.65);
  lights(...N(main), main.b + 10.6, 0.75, 2, 0.9, 2.65);
  lights(...N(back), back.b - 13.55, 5.2, 1, 0.7, 2);
  lights(...N(back), back.b - 13.4, 0.8, 2, 0.85, 2.5);
  lights(...N(small), small.b - 9.85, 5.2, 2, 0.8, 2);
  lights(...N(small), small.b - 10, 0.8, 2, 0.85, 2.5);
  opening(kit, ...N(link), { x: link.b - 4.9, y: 5.9, w: 0.7, h: 0.95, trim, ring: 0.1, bars: [2, 2], lit: 0.2 });
  opening(kit, ...N(link), { x: link.b - 4.2, y: 0, w: 1.7, h: 2.9, trim, ring: 0.16, bars: [2, 1], sill: false });
  // Between that bay and the hipped part the upper floor is an open recess.
  { const p = kit.onWall(...W(main)); kit.quad(p(6.1, 5.3, 0.02), p(10.9, 5.3, 0.02), p(10.9, 7.7, 0.02), p(6.1, 7.7, 0.02), "plain/black"); kit.fine(() => { for (const x of [6.1, 8.5, 10.9]) kit.bar(p, x - 0.08, x + 0.08, 5.1, 7.7, 0.1, t); kit.bar(p, 6, 11, 7.7, 7.9, 0.12, t); }); kit.rail([-2.3, -12.6], [2.5, -12.6], 5.1, { high: 0.8, skin: trim }); }
  opening(kit, ...W(main), { x: 9.6, y: 0, w: 2, h: 3.0, trim, bars: [4, 1], sill: false, ring: 0.2 });
  for (const y of [0.75, 5.2]) lights(...W(bow), 2, y, 1, 0.6, 2.45);

  // The bay under the west gable and the one under the north wing.
  const around = (path, from, to, foot) => { for (let i = 1; i < path.length; i++) kit.wall(path[i - 1], path[i], to - from, { ...bare, storeys: 1, belts: false }, { from, foot }); };
  const west = [[-8.05, -12.5], [-6.85, -13.85], [-4.2, -13.85], [-3, -12.5]];
  around(west, 0, 8.95);
  for (const y of [0.75, 5.1]) {
    lights(west[0], west[1], 1.05, y, 1, 0.85, y > 1 ? 2.2 : 2.6);
    lights(west[1], west[2], 1.325, y, 2, 0.78, 2.6);
    lights(west[2], west[3], 0.9, y, 1, 0.8, y > 1 ? 2.2 : 2.6);
  }
  const side = [[-9.4, 1.5], [-11.25, 0.7], [-11.25, -2.35], [-9.4, -3.1]];
  around(side, 0, 3.9);
  lights(side[0], side[1], 1, 0.35, 1, 0.9, 3);
  lights(side[1], side[2], 1.52, 0.35, 3, 0.72, 3);
  lights(side[2], side[3], 1, 0.35, 1, 0.9, 3);
  const cover = { out: 0.5, lean: 1, rise: 0.75, skin: tin, trim, crest: "iron", flat: true };
  apron(kit, side, 3.93, cover);

  kit.fine(() => {
    // Paired boards with small capitals at the corners, and brackets under the eaves.
    const pilaster = (a, b, x, y0 = 0.1, y1 = high - 0.75) => {
      const p = kit.onWall(a, b);
      kit.bar(p, x - 0.17, x + 0.17, y0, y1, 0.1, t);
      kit.bar(p, x - 0.24, x + 0.24, y1 - 0.75, y1 - 0.62, 0.17, t);
      kit.bar(p, x - 0.24, x + 0.24, y1 - 0.14, y1, 0.2, t);
      kit.beam(p(x, y1 - 0.1, 0.1), p(x, y1 - 0.06, 0.6), 0.16, 0.18, t);
    };
    pilaster(...N(north), 0.2);
    pilaster(...N(north), 6.4);
    pilaster([-9.4, -4.25], [-8.4, -4.25], 0.2);
    pilaster(...N(main), 16.9);
    pilaster(...W(main), 0.2);
    pilaster(...W(bow), 0.2);
    pilaster(...N(small), 3.6, 0.1, small.high - 0.6);
    // A slatted frieze under the eaves.
    for (const [a, b, h] of [[...N(main), high], [...N(north), high], [...W(main), high], [...W(bow), high], [...N(back), back.high], [...N(small), small.high], [[8, -12.5], [8, 4.6], high], [[6.7, 3], [6.7, 15.7], back.high]]) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), many = Math.round(l / 1.1);
      kit.bar(p, 0, l, h - 1.18, h - 1.06, 0.07, t);
      for (let i = 0; i <= many; i++) {
        const x = Math.min(l - 0.1, Math.max(0.1, (i * l) / many));
        kit.beam(p(x, h - 1.0, 0.04), p(x, h - 0.76, 0.6), 0.1, 0.12, t, { ends: false });
      }
    }
    // The belt between the storeys flares out in shingles over the windows below.
    for (const [a, b, x0, x1] of [[...N(main), 0, 13.2], [...N(north), 0, 6.6], [[-9.4, -4.25], [-8.4, -4.25], 0, 1], [...N(back), 0, 12.7]]) {
      const p = kit.onWall(a, b);
      kit.quad(p(x0, 3.95, 0.16), p(x1, 3.95, 0.16), p(x1, 4.95, 0.03), p(x0, 4.95, 0.03), "scales/" + paint);
      kit.quad(p(x0, 3.95, 0), p(x1, 3.95, 0), p(x1, 3.95, 0.16), p(x0, 3.95, 0.16), t);
      kit.bar(p, x0, x1, 4.93, 5.06, 0.08, t);
    }
  });
  // The shingled hood across the foot of the north gable.
  { const p = kit.onWall(...N(north)); kit.quad(p(-0.7, high - 0.55, 0.6), p(7.3, high - 0.55, 0.6), p(6.3, high + 0.15, 0.02), p(0.3, high + 0.15, 0.02), roof); kit.quad(p(-0.7, high - 0.7, 0.6), p(7.3, high - 0.7, 0.6), p(7.3, high - 0.55, 0.6), p(-0.7, high - 0.55, 0.6), t); }
  bargeTruss(kit, ...N(north), high, north.rise, { out: 0.5, trim, share: 0.3, thick: 0.13, king: false });
  bargeTruss(kit, ...N(small), small.high, small.rise, { out: 0.5, trim, share: 0.36, thick: 0.12, king: false });

  // ---- dormers: a wide one in the middle of the front, a small gable on the hip beside the
  // tower, and two on the south.
  const window = kit.facade({ on: "scales", paint, trim, window: "pair", bays: 1, corners: true, lit: 0.2 });
  kit.dormer([-0.2, -11.6], "front", { wide: 3.4, high: 1.85, rise: 1.5, deep: 4.6, facade: { ...window, window: "triple" }, skin: roof, z: 9.8 });
  kit.dormer([4.75, -12.6], "front", { wide: 1.9, high: 0.75, rise: 0.95, deep: 2.6, over: 0.3, out: 0.5, facade: { ...window, window: "slit" }, skin: roof, z: 9.75 });
  kit.dormer([6.6, -4.8], "right", { wide: 2.4, high: 1.75, rise: 1.4, deep: 3.4, facade: window, skin: roof, z: 10 });
  kit.dormer([5.2, 6.2], "right", { wide: 1.9, high: 1.1, rise: 1.0, deep: 2.6, facade: { ...window, window: "barn" }, skin: roof, z: 9.8 });

  // ---- the tower, turned a third of the way to the corner, with a steep roof that flares
  kit.at({ at: [8.15, -12.6], turn: -33 }, () => {
    const h = 1.12, wide = 2 * h, up = 12.8, path = [[-h, -h], [h, -h], [h, h], [-h, h]];
    kit.walls(path, up, { ...bare, belts: false });
    flared(kit, path, up, 3.6, { out: 0.5, lift: 0.7, top: 0.14, skin: roof, trim });
    cresting(kit, path.map(([x, y]) => [x * 0.14, y * 0.14]), up + 3.6, 0.5, "iron", true);
    kit.finial([0, 0], up + 3.6, 1.6, "iron");
    for (let i = 0; i < 4; i++) {
      const a = path[i], b = path[(i + 1) % 4];
      for (const [y, tall] of [[0.8, 2.6], [5.2, 2.35], [9.85, 1.75]]) lights(a, b, h, y, i % 2 ? 1 : 2, i % 2 ? 0.95 : 0.72, tall);
      kit.fine(() => {
        const p = kit.onWall(a, b);
        for (const x of [0.12, h, wide - 0.12]) kit.beam(p(x, up - 0.8, 0.04), p(x, up - 0.22, 0.42), 0.1, 0.12, t);
        for (const [x0, x1] of [[0, 0.24], [wide - 0.24, wide]]) kit.bar(p, x0, x1, 0, up - 0.7, 0.07, t);
        kit.bar(p, 0, wide, 9.5, 9.68, 0.14, t);
        kit.quad(p(0, 8.35, 0.2), p(wide, 8.35, 0.2), p(wide, 9.5, 0.04), p(0, 9.5, 0.04), "scales/" + paint);
      });
    }
  });

  // ---- chimneys with panels. The one on the north wall stands on a stepped foot of pale stone.
  for (const [[u, v], z0, z1, wide, deep] of [[[-8.85, -8.78], 5.7, 12.55, 0.65, 1.02], [[-4.95, 7.75], 0, 11.6, 0.8, 0.9], [[7.1, 9.9], first, 12, 0.8, 1.3], [[6.1, -8.5], 9.5, 14.7, 0.6, 1], [[7.4, -6.2], 9, 14.8, 0.75, 0.8]]) {
    kit.chimney([u, v], z0, z1, { wide, deep, skin: "brick/darkbrick" });
    kit.fine(() => {
      for (const y of [-1, 0, 1]) for (const x of [-1, 1]) kit.box([u + x * wide * 0.5 - 0.05, v + y * deep * 0.4 - 0.08, z0 + 0.9], [u + x * wide * 0.5 + 0.05, v + y * deep * 0.4 + 0.08, z1 - 0.5], "brick/darkbrick", { top: false });
      for (const y of [-1, 1]) for (const x of [-1, 1]) kit.box([u + x * wide * 0.36 - 0.08, v + y * deep * 0.5 - 0.05, z0 + 0.9], [u + x * wide * 0.36 + 0.08, v + y * deep * 0.5 + 0.05, z1 - 0.5], "brick/darkbrick", { top: false });
    });
  }
  kit.box([-9.28, -9.3, 5.3], [-8.4, -7.95, 5.75], "ashlar/granite", { under: true });
  kit.box([-9.05, -8.3, 5.75], [-8.4, -8, 6.6], "ashlar/granite");

  // ---- porches. A short sloped roof goes all round them, with cresting where it ends below a flat one.
  const o = { eave: 3.93, rise: 0.75, lean: 1, trim, skin: tin, foot: "basement", under: paint, pairs: true, crest: "iron", over: 0.5, frieze: "braces", every: 3 };
  porch(kit, [[-8.4, -8.45], [-11.3, -8.95], [-11.4, -12.2], [-11.9, -13.9], [-10.7, -16], [-8.9, -16.85], [-7.9, -16.1], [-2.1, -16.1], [1.1, -16.9], [3.4, -16.2], [6.3, -16.3], [8.3, -16.6], [10, -16.2], [11, -14.8], [11.3, -13], [11.3, -10], [8, -9.9]],
    [[-8.4, -8.5], [-8.4, -9.4], [-8.4, -11.2], [-8.4, -12.3], [-8.4, -12.5], [-8.1, -12.5], [-6.8, -13.8], [-3.5, -13.2], [1.1, -12.5], [3.1, -12.9], [5.6, -13.1], [7.2, -13.8], [8.4, -14.1], [9.5, -12.7], [9, -11.6], [8, -10.4], [8, -10]], { ...o, ways: [[7, 0.98, 3], [14, 0.6, 2.8]] });
  // Under its deck the west side is open behind upright slats.
  const base = [[-8.9, -16.85], [-7.9, -16.1], [-2.1, -16.1], [1.1, -16.9], [3.4, -16.2], [6.3, -16.3]];
  kit.fine(() => { for (let i = 1; i < base.length; i++) if (i !== 3) {
    const [a, b] = [base[i - 1], base[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), many = Math.round(l / 0.42);
    for (let k = 0; k <= many; k++) kit.bar(p, (k * l) / many - 0.06, (k * l) / many + 0.06, Math.min(kit.ground(...p((k * l) / many, 0, 0).slice(0, 2)), -0.2) - 0.2, -0.1, 0.06, t);
  } });
  // The bow of one storey on the south.
  const round = [[8, -10], [11.3, -9.8], [12, -8.6], [12.5, -7], [12.5, -5], [12, -3.4], [11.3, -2.1], [9.6, -2]];
  around(round, 0, 3.9);
  for (let i = 1; i < 6; i++) { const [a, b] = [round[i], round[i + 1]]; lights(a, b, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 0.75, 1, 0.95, 2.6); }
  apron(kit, round, 3.93, cover);
  // The porch on the north side, and the roof on posts over the drive.
  porch(kit, [[-6, 15.7], [-9.1, 15.7], [-9.1, 7], [-9.1, 2.35]], [[-6, 15.6], [-6, 15.5], [-6.8, 7], [-7.2, 2.4]], { ...o, over: 0.45, every: 2.9, ways: [[2, 0.5, 2.6]] });
  const drive = [[-9.1, 7], [-14.35, 7], [-14.35, 2.1], [-9.1, 2.1]];
  apron(kit, drive, 3.93, cover);
  kit.gable([-14.9, 3.45, -13.6, 5.35], 4, 0.65, { along: "u", over: 0.1, ends: [0.05, 0.6], skin: tin, trim });
  kit.plane([[-14.88, 5.35, 4], [-14.88, 3.45, 4], [-14.88, 4.4, 4.62]], "scales/" + paint);
  kit.quad([-14.4, 2, 3.62], [-14.4, 7.1, 3.62], [-9.1, 7.1, 3.62], [-9.1, 2, 3.62], "deck/" + paint);
  kit.fine(() => {
    for (const v of [2.35, 6.75]) {
      const foot = Math.min(kit.ground(-14.1, v), -0.4) - 0.3;
      for (const d of [-0.22, 0.22]) kit.lathe([-14.1, v + d], [[0.12, -0.3], [0.12, 0.1], [0.075, 0.2], [0.07, 2.7], [0.12, 2.85], [0.12, 3.5]], { sides: 8, skin: t });
      kit.lathe([-13.6, v], [[0.12, -0.3], [0.12, 0.1], [0.075, 0.2], [0.07, 2.7], [0.12, 2.85], [0.12, 3.5]], { sides: 8, skin: t });
      kit.box([-14.42, v - 0.48, foot], [-13.35, v + 0.48, -0.3], "ashlar/sandstone");
    }
    kit.screen([-14.2, 6.6, 3.05], [-14.2, 2.5, 3.05], 0.4, "braces", trim);
    for (const v of [2.2, 6.9]) kit.screen([-14, v, 3.05], [-9.2, v, 3.05], 0.4, "braces", trim);
  });
  // The long porch on the south side.
  porch(kit, [[8.2, 2.3], [9.3, 2.4], [9.3, 15.6], [6.7, 15.6]], [[7.9, 2.35], [6.7, 2.9], [6.7, 15.4], [6.7, 15.5]], { ...o, every: 2.8, ways: [[1, 0.19, 2.9]] });
});
