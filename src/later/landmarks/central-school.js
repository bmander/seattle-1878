// The brick Central School on the block between Madison and Marion, Sixth and Seventh, and
// the office of the school board beside it. The wooden school of 1883 that stood here before
// is in central-school-1883.js.
//
// central-school: the brick building of 1889 with the tall clock tower at its north end.
// The plan, the basement of stone and the attic of wood are off the Sanborn map of 1893.
// The look follows a photograph in the Museum of History and Industry and one by La
// Roche, both from the north west. The heights and the south end are measured on photograph
// CX: two tall storeys over a low basement, the attic in the steep roof, a third floor of
// brick only in the middle, and a south tower as broad as the north one with a plain steep
// roof. The survey of the photographs puts the tops of both towers within a metre of these.
// Guessed: the back.
//
// school-board-office: brick, one floor, map of 1893 and a picture by La Roche.
import { register } from "./index.js";
import { clock, corners, cresting, dormers, onto, raised, volume } from "./public-parts.js";

register("central-school", (raw) => raised(raw, 0.55, [-20, -15], [[-19, -12.5], [20, -12.5], [20, 15.5], [-19, 15.5]], (kit) => {
  const each = 4.55, eave = 10.8, crown = 14.9, brick = "brick/brick", stone = "sandstone", light = "plain/sandstone", slate = "slateroof/slateroof";
  const wall = kit.facade({ on: "brick", paint: "brick", trim: stone, storeys: 2, first: each, window: "classroom", every: 2.45, piers: true, foot: "stone", lit: 0.12 });
  const one = { ...wall, storeys: 1, first: 0 }, attic = 5.2;
  const main = [-19, -12.5, 20, 15.5], mid = [-5.6, -15, 6.5, 17.5];
  volume(kit, main, 0, eave, wall);
  kit.mansard(main, eave, attic, { inset: 2.4, over: 0.5, skin: slate, trim: stone });
  volume(kit, mid, 0, crown, { all: { ...wall, storeys: 3, every: 0, bays: 0 }, front: { ...wall, storeys: 3, every: 0, bays: 5 }, back: { ...wall, storeys: 3, every: 0, bays: 5 } });
  kit.mansard(mid, crown, 5.8, { inset: 3.4, over: 0.45, skin: slate, trim: stone });
  // Light courses round everything at each floor and under the sills.
  const round = [[-19, -12.5], [mid[0], -12.5], [mid[0], mid[1]], [mid[2], mid[1]], [mid[2], -12.5], [20, -12.5], [20, 15.5], [mid[2], 15.5], [mid[2], mid[3]], [mid[0], mid[3]], [mid[0], 15.5], [-19, 15.5]];
  for (const z of [0, each, 9.35]) {
    kit.band(round, z - 0.05, z + 0.2, 0.12, light);
    if (z < 9) kit.fine(() => kit.band(round, z + 1.75, z + 1.92, 0.08, light));
  }
  kit.band(corners(mid), 11.3, 11.5, 0.14, light);
  kit.cornice(corners(mid), crown - 0.55, { high: 0.7, out: 0.4, skin: "brick", style: "corbel", every: 0.75 });
  kit.cornice(round, eave - 0.7, { high: 0.9, out: 0.45, skin: "brick", style: "corbel", every: 0.75 });
  kit.band(round, eave + 0.1, eave + 0.35, 0.5, light);
  // One gable of brick on each wing, flush with the wall, between two small pinnacles.
  for (const u of [-11.4, 12.4]) for (const [v, facing, way] of [[-12.5, "front", -1], [15.5, "back", 1]]) {
    kit.dormer([u, v + way * 0.12], facing, { wide: 4.4, high: 1.2, rise: 3.1, deep: 3.2, z: eave - 0.6, facade: { ...one, every: 0, bays: 1, window: "slit", foot: "wall" }, skin: slate, trim: stone });
    kit.fine(() => { for (const x of [-2.3, 2.3]) kit.turret({ at: [u + x, v + way * 0.15], wide: 0.6, sides: 8, from: eave - 0.9, high: 3, facade: { ...one, every: 0, bays: 0 }, roof: "cone", rise: 1.3, skin: light, trim: stone, over: 0.1, finial: 0.5, foot: 0 }); });
  }
  // On the middle, a high gable of brick between two pinnacles, on both fronts.
  const sill = 11.6;
  for (const [a, b] of [[[mid[0], mid[1]], [mid[2], mid[1]]], [[mid[2], mid[3]], [mid[0], mid[3]]]]) {
    const p = onto(kit, a, b, sill), l = mid[2] - mid[0], c = l / 2, way = a[1] < 0 ? 1 : -1;
    const g0 = p(c - 2.5, 0, 0.12), g1 = p(c + 2.5, 0, 0.12), high = 4.4;
    kit.wall(g0.slice(0, 2), g1.slice(0, 2), high, { ...one, every: 0, bays: 1, window: "roundtriple" }, { from: sill, foot: 0, gable: 3.2 });
    const rect = a[1] < 0 ? [Math.min(g0[0], g1[0]), g0[1], Math.max(g0[0], g1[0]), g0[1] + 4.6] : [Math.min(g0[0], g1[0]), g0[1] - 4.6, Math.max(g0[0], g1[0]), g0[1]];
    kit.gable(rect, sill + high, 3.2, { along: "v", over: 0.15, ends: way > 0 ? [0.1, 0] : [0, 0.1], skin: slate, trim: stone });
    for (const s of [-1, 1]) kit.plane((s * way < 0 ? [[rect[0], rect[1]], [rect[0], rect[3]]].reverse() : [[rect[2], rect[1]], [rect[2], rect[3]]]).flatMap((q, i, two) => (i ? [[...two[0], sill], [...two[1], sill], [...two[1], sill + high], [...two[0], sill + high]] : [])), brick);
    kit.fine(() => {
      for (const x of [c - 2.6, c + 2.6]) {
        const [u, v] = p(x, 0, 0.05);
        kit.turret({ at: [u, v], wide: 0.7, sides: 8, from: sill - 1, high: 6.2, facade: { ...one, every: 0, bays: 0 }, roof: "cone", rise: 1.7, skin: light, trim: stone, over: 0.12, finial: 0.7, foot: 0 });
      }
      kit.finial([...p(c, 0, -0.1).slice(0, 2)], sill + high + 3.1, 1.2, "iron");
    });
  }
  const mt = eave + attic, top = [main[0] + 2.4, main[1] + 2.4, main[2] - 2.4, main[3] - 2.4];
  cresting(kit, corners(top), mt, 0.8);
  cresting(kit, corners([mid[0] + 3.4, mid[1] + 3.4, mid[2] - 3.4, mid[3] - 3.4]), crown + 5.8, 0.7);
  for (const [u, v] of [[mid[0] - 0.7, -7.5], [mid[0] - 0.7, 10], [14.6, -5], [14.6, 9]]) kit.chimney([u, v], mt - 0.1, mt + (u < 0 ? 4.6 : 3), { wide: 1.5, deep: 1.1, skin: brick });
  // A second roof over the hall of the south wing.
  kit.hip([5.5, -2.5, 15.5, 6.5], mt, 3.6, { over: 0.2, skin: slate, trim: stone });

  // The tower at the north end: buttressed corners that turn into pinnacles, a gable with
  // a clock on every side, a steep roof with a crest.
  const t = [-24.5, -2.1, -17, 5.4], at = [(t[0] + t[2]) / 2, (t[1] + t[3]) / 2], h = (t[2] - t[0]) / 2, belt = eave + 5.8, up = belt + 4.6;
  const path = corners(t), shaft = { ...one, every: 0, bays: 0 };
  volume(kit, t, 0, eave, { all: { ...wall, every: 0, bays: 1, window: "classroom" }, front: { ...wall, every: 0, bays: 1, window: "roundpair", ground: "blank", door: 1 }, left: { ...wall, every: 0, bays: 1, window: "roundpair", ground: "blank", door: 1 } });
  kit.walls(path, belt - eave, { ...shaft, bays: 1, window: "roundtriple" }, { from: eave, foot: 0 });
  kit.walls(path, up - belt, shaft, { from: belt, foot: 0 });
  for (const z of [0, each, 9.35, belt]) kit.band(path, z - 0.05, z + 0.28, 0.14, light);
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
  const s = [16.3, -3.3, 23.8, 4.2], se = 17.4, sa = corners(s), sm = [20.05, 0.45], shut = { ...shaft, bays: 1 };
  volume(kit, s, 0, eave, { all: { ...wall, every: 0, bays: 0 }, right: { ...wall, every: 0, bays: 2 }, front: { ...wall, every: 0, bays: 1, ground: "blank", door: 1 } });
  volume(kit, s, eave, se, { all: { ...shaft }, right: { ...shut, window: "lintelpair" }, front: { ...shut, window: "classroom" }, back: { ...shut, window: "classroom" } });
  for (const z of [0, each, 9.35]) kit.band(sa, z - 0.05, z + 0.2, 0.13, light);
  kit.cornice(sa, se - 0.75, { high: 0.85, out: 0.4, skin: "brick", style: "corbel", every: 0.6 });
  kit.pyramid(sm, 7.5, se, 10, { skin: slate, trim: stone, over: 0.45, finial: 2.6 });
  // A gablet on every side of the roof and a pinnacle at every corner of it.
  for (const [q, facing] of [[[20.05, -2.35], "front"], [[20.05, 3.25], "back"], [[22.85, 0.45], "right"], [[17.25, 0.45], "left"]]) kit.dormer(q, facing, { z: se + 2, wide: 2.1, high: 1.5, rise: 2, deep: 1.7, facade: { ...shut, window: "slit", foot: "wall" }, skin: slate, trim: stone });
  kit.fine(() => {
    for (const a of sa) kit.turret({ at: [a[0] + (sm[0] - a[0]) * 0.13, a[1] + (sm[1] - a[1]) * 0.13], wide: 0.9, sides: 8, from: se, high: 2.4, facade: { ...shaft }, roof: "cone", rise: 2.2, skin: light, trim: stone, over: 0.1, finial: 0.6, foot: 0 });
    for (const i of [0, 2]) {
      const a = sa[i], b = sa[(i + 1) % 4], p = kit.onWall(a, b);
      kit.bar(p, 2.45, 5.05, 0, 3.3, 0.03, "plain/brown");
      kit.arch(a, b, { at: 3.75, foot: 0, wide: 2.7, high: 3.9, thick: 0.5, out: 0.25, skin: light, sides: 12 });
    }
  });
  kit.steps([-24.5 + h, t[1]], [0, -1], { wide: 3, skin: "sandstone", solid: true });
  kit.steps([-24.5 + h, t[3]], [0, 1], { wide: 3, skin: "sandstone", solid: true });
  for (const [v, w] of [[s[1], -1], [s[3], 1]]) kit.steps([20.05, v], [0, w], { wide: 2.4, skin: "sandstone", solid: true });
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
