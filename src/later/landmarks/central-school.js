// The Central School on the block between Madison and Marion, Sixth and Seventh, in the
// two buildings that stood there, and the office of the school board beside it.
//
// central-school-1883: a white box of wood with a clock tower, opened in 1883 and burnt in
// April 1888. It follows a photograph of about 1886 taken from Denny Hill, which shows
// the front to Madison Street and the west side. No plan of it was found: all lengths are
// scaled from the picture and are guesses.
//
// central-school: the brick building of 1889 with the tall clock tower at its north end.
// The plan, the basement of stone and the attic of wood are off the Sanborn map of 1893.
// The look follows a photograph in the Museum of History and Industry and one by La
// Roche, both from the north west. Guessed: the back and the south end.
//
// school-board-office: brick, one floor, map of 1893 and a picture by La Roche.
import { register } from "./index.js";
import { clock, corners, cresting, dormers, onto, raised, volume } from "./public-parts.js";

register("central-school-1883", (raw) => raised(raw, 1.5, [0, -12], [[-13, -9], [13, -9], [13, 9], [-13, 9]], (kit) => {
  const w = 13, d = 9, first = 4.4, eave = 8.9, trim = "white";
  const wall = kit.facade({ on: "clapboard", paint: "white", trim, storeys: 2, first, window: "school", every: 2.6, corners: true, belts: true, foot: "basement", lit: 0.15 });
  const rect = [-w, -d, w, d], mid = [-3.6, -d - 0.9, 3.6, -d];
  volume(kit, rect, 0, eave, wall);
  // A steep lower slope, then a flat one up to a railed deck, as the picture shows.
  kit.mansard(rect, eave, 2.3, { inset: 2.6, over: 0.7, skin: "roof/shingle", top: "roof/shingle", trim });
  kit.fine(() => kit.cornice(corners(rect), eave - 0.6, { high: 0.6, out: 0.55, skin: trim, style: "bracket", every: 1.3 }));
  kit.hip([-w + 2.6, -d + 2.6, w - 2.6, d - 2.6], eave + 2.3, 1.9, { over: 0, deck: 0.35, trim });
  volume(kit, mid, 0, eave, { front: { ...wall, bays: 3, every: 0, window: "school", top: "round", ground: "door", door: 1, attic: 1 }, left: { ...wall, bays: 0, every: 0 }, right: { ...wall, bays: 0, every: 0 } });
  kit.wall([mid[0], mid[1]], [mid[2], mid[1]], 0.02, { ...wall, bays: 0, every: 0, attic: 1 }, { from: eave, foot: 0, gable: 2.6 });
  kit.gable([mid[0], mid[1], mid[2], -d + 4], eave, 2.6, { along: "v", over: 0.6, ends: [0.6, 0], trim });
  for (const [side, list] of [["front", [[-8.4, -d + 0.9], [8.4, -d + 0.9]]], ["left", [[-w + 0.9, 0]]], ["right", [[w - 0.9, 0]]], ["back", [[-6, d - 0.9], [6, d - 0.9]]]]) dormers(kit, list, side, { wide: 1.8, high: 1.3, rise: 0.9, deep: 2, z: eave + 0.6, facade: { ...wall, storeys: 1, first: 0, every: 0, bays: 1, window: "sash", belts: false, corners: false } });
  const deck = corners([-3.4, -2.2, 3.4, 2.2]), dz = eave + 4.1;
  kit.flat(deck, dz + 0.02, "deck/plank");
  kit.fine(() => deck.forEach((a, i) => kit.rail(a, deck[(i + 1) % 4], dz, { skin: trim, high: 0.95 })));
  // The clock tower: a base, an open stage, a stage with leaning sides and four clocks.
  const at = [0, -0.4], h = 1.9, sq = (k) => corners([at[0] - k, at[1] - k, at[0] + k, at[1] + k]);
  kit.walls(sq(h), 2.2, { ...wall, storeys: 1, bays: 0, every: 0, foot: "wall" }, { from: dz, foot: -1.5 });
  kit.belfry({ at, wide: 2 * h, from: dz + 2.2, high: 2.8, skin: trim, roof: "flat", rise: 0.3, posts: 2, finial: 0 });
  const c0 = dz + 5.4, c1 = c0 + 2.9, [lo, hi] = [sq(1.95), sq(1.5)];
  lo.forEach((a, i) => {
    const b = lo[(i + 1) % 4], c = hi[(i + 1) % 4], e = hi[i];
    kit.quad([...a, c0], [...b, c0], [...c, c1], [...e, c1], "clapboard/white");
    clock(kit, [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2], [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2], (c0 + c1) / 2, 0.95, { out: 0.24 });
  });
  kit.band(sq(1.95), c0 - 0.2, c0 + 0.1, 0.35, "plain/" + trim);
  kit.band(sq(1.5), c1, c1 + 0.35, 0.4, "plain/" + trim);
  kit.flat(sq(1.9), c1 + 0.35, "tinroof/tin");
  cresting(kit, sq(1.6), c1 + 0.35, 0.8, { skin: "iron" });
  for (const u of [-9, 9]) kit.chimney([u, 3], eave + 2, eave + 6.4, { wide: 0.8, deep: 0.8 });
  kit.steps([0, mid[1]], [0, -1], { wide: 3.2, skin: "plank", rails: trim });
  kit.steps([0, d], [0, 1], { wide: 2, skin: "plank", rails: trim });
}));

register("central-school", (raw) => raised(raw, 2, [-20, -15], [[-19, -12.5], [20, -12.5], [20, 15.5], [-19, 15.5]], (kit) => {
  const each = 4.45, eave = 3 * each, brick = "brick/brick", stone = "sandstone", light = "plain/sandstone", slate = "slateroof/slateroof";
  const wall = kit.facade({ on: "brick", paint: "brick", trim: stone, storeys: 3, first: each, window: "lintelpair", every: 3.7, piers: true, foot: "stone", lit: 0.12 });
  const one = { ...wall, storeys: 1, first: 0 }, attic = 4.6;
  const main = [-19, -12.5, 20, 15.5], mid = [-5.6, -15, 6.5, 17.5];
  volume(kit, main, 0, eave, wall);
  kit.mansard(main, eave, attic, { inset: 2.4, over: 0.5, skin: slate, trim: stone });
  volume(kit, mid, 0, eave + 1.6, { all: { ...wall, every: 0, bays: 0 }, front: { ...wall, every: 0, bays: 3 }, back: { ...wall, every: 0, bays: 3 } });
  kit.mansard(mid, eave + 1.6, attic + 1.9, { inset: 2.6, over: 0.45, skin: slate, trim: stone });
  // Light courses round everything at each floor and under the sills.
  const round = [[-19, -12.5], [mid[0], -12.5], [mid[0], mid[1]], [mid[2], mid[1]], [mid[2], -12.5], [20, -12.5], [20, 15.5], [mid[2], 15.5], [mid[2], mid[3]], [mid[0], mid[3]], [mid[0], 15.5], [-19, 15.5]];
  for (let k = 0; k < 3; k++) {
    kit.band(round, k * each - 0.05, k * each + 0.25, 0.12, light);
    kit.fine(() => kit.band(round, k * each + 3.15, k * each + 3.32, 0.08, light));
  }
  kit.cornice(round, eave - 0.7, { high: 0.9, out: 0.45, skin: "brick", style: "corbel", every: 0.75 });
  kit.band(round, eave + 0.1, eave + 0.35, 0.5, light);
  // Gabled windows of wood in the steep roof, with small spikes.
  const dress = kit.facade({ on: "plain", paint: "sandstone", trim: stone, window: "pair", bays: 1, lit: 0.05 });
  const set = { wide: 2.3, high: 2.2, rise: 2.2, deep: 2.6, z: eave + 0.6, facade: dress, skin: slate };
  dormers(kit, [-15.2, -9.8, 11, 16.2].map((u) => [u, -11.6]), "front", set);
  dormers(kit, [-15.2, -9.8, 11, 16.2].map((u) => [u, 14.6]), "back", set);
  dormers(kit, [-9, 10.5].map((v) => [-18.1, v]), "left", set);
  dormers(kit, [-8, 10.5].map((v) => [19.1, v]), "right", set);
  // On the middle, a high gable of brick between two pinnacles, on both fronts.
  for (const [a, b] of [[[mid[0], mid[1]], [mid[2], mid[1]]], [[mid[2], mid[3]], [mid[0], mid[3]]]]) {
    const p = onto(kit, a, b, eave + 1.6), l = mid[2] - mid[0], c = l / 2, way = a[1] < 0 ? 1 : -1;
    const g0 = p(c - 2.5, 0, 0.12), g1 = p(c + 2.5, 0, 0.12);
    kit.wall(g0.slice(0, 2), g1.slice(0, 2), 3, { ...one, every: 0, bays: 1, window: "roundtriple" }, { from: eave + 1.6, foot: 0, gable: 3 });
    const rect = a[1] < 0 ? [Math.min(g0[0], g1[0]), g0[1], Math.max(g0[0], g1[0]), g0[1] + 4.6] : [Math.min(g0[0], g1[0]), g0[1] - 4.6, Math.max(g0[0], g1[0]), g0[1]];
    kit.gable(rect, eave + 4.6, 3, { along: "v", over: 0.15, ends: way > 0 ? [0.1, 0] : [0, 0.1], skin: slate, trim: stone });
    for (const s of [-1, 1]) kit.plane((s * way < 0 ? [[rect[0], rect[1]], [rect[0], rect[3]]].reverse() : [[rect[2], rect[1]], [rect[2], rect[3]]]).flatMap((q, i, two) => (i ? [[...two[0], eave + 1.6], [...two[1], eave + 1.6], [...two[1], eave + 4.6], [...two[0], eave + 4.6]] : [])), brick);
    kit.fine(() => {
      for (const x of [c - 2.6, c + 2.6]) {
        const [u, v] = p(x, 0, 0.05);
        kit.turret({ at: [u, v], wide: 0.7, sides: 8, from: eave + 0.6, high: 4.8, facade: { ...one, every: 0, bays: 0 }, roof: "cone", rise: 1.7, skin: light, trim: stone, over: 0.12, finial: 0.7, foot: 0 });
      }
      kit.finial([...p(c, 0, -0.1).slice(0, 2)], eave + 7.5, 1.2, "iron");
    });
  }
  const mt = eave + attic, top = [main[0] + 2.4, main[1] + 2.4, main[2] - 2.4, main[3] - 2.4];
  cresting(kit, corners(top), mt, 0.8);
  cresting(kit, corners([mid[0] + 2.6, mid[1] + 2.6, mid[2] - 2.6, mid[3] - 2.6]), mt + 3.5, 0.9);
  for (const v of [-7.5, 10]) kit.chimney([v < 0 ? mid[0] + 0.9 : mid[2] - 0.9, v], eave + 1.6, mt + 5.6, { wide: 1.1, deep: 3, skin: brick });

  // The tower at the north end: buttressed corners that turn into pinnacles, a gable with
  // a clock on every side, a steep roof with a crest.
  const t = [-24.5, -2.1, -17, 5.4], at = [(t[0] + t[2]) / 2, (t[1] + t[3]) / 2], h = (t[2] - t[0]) / 2, belt = eave + 6.4, up = belt + 5.4;
  const path = corners(t), shaft = { ...one, every: 0, bays: 0 };
  volume(kit, t, 0, eave, { all: { ...wall, every: 0, bays: 1, window: "roundpair" }, front: { ...wall, every: 0, bays: 1, window: "roundpair", ground: "blank", door: 1 }, left: { ...wall, every: 0, bays: 1, window: "roundpair", ground: "blank", door: 1 } });
  kit.walls(path, belt - eave, { ...shaft, bays: 1, window: "roundtriple" }, { from: eave, foot: 0 });
  kit.walls(path, up - belt, shaft, { from: belt, foot: 0 });
  for (const z of [0, each, 2 * each, eave, belt]) kit.band(path, z - 0.05, z + 0.28, 0.14, light);
  kit.cornice(path, belt - 0.8, { high: 0.8, out: 0.35, skin: "brick", style: "corbel", every: 0.6 });
  path.forEach((a, i) => {
    const b = path[(i + 1) % 4], p = onto(kit, a, b, up), l = 2 * h, rise = 4.8;
    kit.plane([p(0.6, 0, 0.1), p(l - 0.6, 0, 0.1), p(h, rise, 0.1)], brick);
    kit.plane([p(0.6, 0, 0.1), p(h, rise, 0.1), p(h, rise, -h * 0.8)], slate);
    kit.plane([p(h, rise, 0.1), p(l - 0.6, 0, 0.1), p(h, rise, -h * 0.8)], slate);
    clock(kit, a, b, up - 0.6, 1.35, { out: 0.2 });
    kit.fine(() => {
      for (const x of [0.6, l - 0.6]) kit.beam(p(x, -0.1, 0.2), p(h, rise, 0.2), 0.3, 0.3, light);
      kit.arch(a, b, { at: h, foot: belt + 0.6, wide: 4, high: up - belt + 1.6, thick: 0.35, out: 0.2, skin: light, sides: 14 });
      for (const x of [h - 1, h, h + 1]) kit.bar(p, x - 0.34, x + 0.34, belt + 0.9 - up, belt + 2.9 - up, 0.04, "plain/black");
      kit.finial([...p(h, 0, 0.1).slice(0, 2)], up + rise, 1, "iron");
      for (const x of [0.45, l - 0.45]) kit.bar(kit.onWall(a, b), x - 0.45, x + 0.45, 0, belt - 0.8, 0.18, brick, { under: false });
    });
    kit.turret({ at: a, wide: 1.25, sides: 8, from: belt - 0.3, high: up - belt + 2.6, facade: { ...shaft, on: "brick" }, roof: "cone", rise: 3, skin: light, trim: stone, over: 0.15, finial: 0.9, foot: 0 });
  });
  const pk = corners([at[0] - 1.1, at[1] - 0.6, at[0] + 1.1, at[1] + 0.6]);
  path.forEach((a, i) => kit.quad([...a, up + 0.3], [...path[(i + 1) % 4], up + 0.3], [...pk[(i + 1) % 4], up + 9.6], [...pk[i], up + 9.6], slate));
  kit.flat(pk, up + 9.6, slate);
  cresting(kit, pk, up + 9.6, 0.9);
  for (const u of [-1.1, 1.1]) kit.finial([at[0] + u, at[1]], up + 9.6, 1.9, "iron");
  // The porches at the foot of the tower and the smaller tower at the south end.
  kit.fine(() => {
    for (const [i, x] of [[0, h], [2, h]]) {
      const a = path[i], b = path[(i + 1) % 4], p = kit.onWall(a, b);
      kit.bar(p, x - 1.3, x + 1.3, 0, 3.2, 0.03, "plain/brown");
      kit.arch(a, b, { at: x, foot: 0, wide: 2.7, high: 4, thick: 0.5, out: 0.25, skin: light, sides: 12 });
    }
  });
  const s = [20, -3, 23.6, 4];
  volume(kit, s, 0, eave + 2.4, { all: { ...wall, every: 0, bays: 0 }, right: { ...wall, every: 0, bays: 2, window: "round" }, left: null });
  for (let k = 0; k < 4; k++) kit.band(corners(s), k * each - 0.05, k * each + 0.25, 0.13, light);
  kit.cornice(corners(s), eave + 1.7, { high: 0.8, out: 0.35, skin: "brick", style: "corbel", every: 0.6 });
  kit.pyramid([21.8, 0.5], 5, eave + 2.4, 6.4, { skin: slate, trim: stone, over: 0.2, finial: 1.4 });
  kit.steps([-24.5 + h, t[1]], [0, -1], { wide: 3, skin: "sandstone", solid: true });
  kit.steps([-24.5 + h, t[3]], [0, 1], { wide: 3, skin: "sandstone", solid: true });
  for (const [v, w] of [[s[1], -1], [s[3], 1]]) kit.steps([21.8, v], [0, w], { wide: 2.4, skin: "sandstone", solid: true });
  for (const u of [mid[0] - 0.9, mid[2] + 0.9]) for (const [v, w] of [[-12.5, -1], [15.5, 1]]) kit.steps([u, v], [0, w], { wide: 1.7, skin: "sandstone", solid: true });
}));

register("school-board-office", (raw) => raised(raw, 1.3, [-12, 0], [[-11.5, -4], [11.8, -4], [11.8, 4], [-11.5, 4]], (kit) => {
  // The door is in the gable at the west end, as in the picture by La Roche.
  const trim = "sandstone", rect = [-9.6, -4, 11.8, 4], eave = 4.4, light = "plain/sandstone";
  const wall = kit.facade({ on: "brick", paint: "brick", trim, window: "lintel", every: 3.6, foot: "stone", lit: 0.35 });
  volume(kit, rect, 0, eave, wall, { roof: "hip", rise: 3.6, over: 0.6, skin: "tinroof/tin", trim, deck: 0.1 });
  kit.band(corners(rect), 0.55, 0.75, 0.08, light);
  kit.cornice(corners(rect), eave - 0.6, { high: 0.6, out: 0.35, skin: "brick", style: "corbel", every: 0.5 });
  const g = [-11.5, -2.6, -8.6, 2.6];
  volume(kit, g, 0, eave + 0.2, { all: { ...wall, every: 0, bays: 0 }, right: null }, { roof: "gable", ridge: "across", rise: 2.6, over: 0.1, ends: [0.1, 0], skin: "tinroof/tin", trim });
  const a = [g[0], g[3]], b = [g[0], g[1]];
  kit.fine(() => {
    const p = kit.onWall(a, b);
    kit.bar(p, 1.7, 3.5, 0, 2.5, 0.03, "plain/brown");
    kit.arch(a, b, { at: 2.6, foot: 0, wide: 1.9, high: 3.5, thick: 0.45, out: 0.16, skin: light, sides: 14 });
    kit.letters("SUPT. OF SCHOOLS", a, b, 3.95, 0.36, { ink: "sandstone", out: 0.05 });
    for (const x of [0.2, 5]) kit.turret({ at: p(x, 0, 0).slice(0, 2), wide: 0.5, sides: 8, from: eave - 1.4, high: 3, facade: { ...wall, bays: 0, every: 0 }, roof: "cone", rise: 0.9, trim, skin: light, over: 0.08, finial: 0.4, foot: 0 });
  });
  kit.chimney([1.5, 0], eave + 2.4, eave + 5.6, { wide: 1.2, deep: 0.8, skin: "brick/brick" });
  kit.steps([g[0], 0], [-1, 0], { wide: 2.4, skin: trim, solid: true });
}));
