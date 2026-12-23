// Hotel Denny on the south summit of Denny Hill, architect A. B. Jennings of New York,
// begun in 1889 and finished outside about 1890. It stood empty until 1903, when it opened
// as the Washington Hotel, and came down with the hill in 1906 and 1907.
//
// Measured: the plan, off the Sanborn map of 1893, with its turrets, the verandas, the
// dining room in the court and the number of storeys. Brick below, wood in the two upper
// storeys, as the map says. The heights are scaled from a photograph of the north side
// (Warner 513) and one from Fourth and Virginia. The front follows a photograph of 1903.
// Guessed: colours, the court, the backs of the wings.
import { register } from "./index.js";
import { corners, dormers, volume } from "./public-parts.js";

register("hotel-denny", (kit) => {
  const base = 3.4, each = 3.6, brickTop = base + 3 * each, eave = brickTop + 3.3, red = "brick/brick", stone = "ashlar/sandstone", white = "cream";
  const slate = "roof/shingle", shell = { on: "brick", paint: "brick", trim: "sandstone", storeys: 4, first: base, lit: 0.05, foot: "wall" };
  const wall = kit.facade({ ...shell, window: "lintelpair", every: 4.1 });
  const triple = kit.facade({ ...shell, window: "triple", every: 5.6 });
  const upper = kit.facade({ on: "shingles", paint: white, trim: "white", window: "triple", every: 5.6, lit: 0.05 });
  const upperPair = kit.facade({ ...upper, window: "lintelpair", every: 4.1 });
  const drum = kit.facade({ ...shell, window: "lintel", bays: 8 });
  const loggia = kit.facade({ on: "plain", paint: white, trim: white, window: "arch", bays: 1, lit: 0 });
  const ring = (rect, z) => {
    kit.band(corners(rect), z - 0.3, z + 0.35, 0.22, "plain/" + white);
    kit.fine(() => kit.band(corners(rect), base - 0.1, base + 0.2, 0.12, stone));
  };

  // The two wings, four floors of brick and one of wood under a steep roof with dormers.
  const west = [-30, -13.8, -16.5, 26.5], east = [17.4, -22, 31, 26.5];
  for (const [rect, outer] of [[west, "left"], [east, "right"]]) {
    volume(kit, rect, 0, brickTop, { all: wall, [outer]: triple, front: null });
    volume(kit, rect, brickTop, eave, { all: upperPair, [outer]: upper, front: upperPair }, { roof: "hip", rise: 6.2, over: 0.55, deck: 0.1, skin: slate, trim: white });
    ring(rect, brickTop);
    // Big arches over three floors between the piers of the long side, chimneys above.
    const out = outer === "right", a = out ? [rect[2], rect[1]] : [rect[0], rect[3]], b = out ? [rect[2], rect[3]] : [rect[0], rect[1]], l = rect[3] - rect[1], p = kit.onWall(a, b), n = Math.round(l / 5.6), cell = l / n;
    for (let i = 0; i < n; i++) kit.arch(a, b, { at: (i + 0.5) * cell, foot: base, wide: cell - 1.3, high: brickTop - base - 0.75, thick: 0.45, out: 0.22, skin: red, sides: 10, head: 1 });
    for (let i = 1; i < n; i++) {
      kit.bar(p, i * cell - 0.45, i * cell + 0.45, 0, eave + 0.4, 0.4, red);
      if (i % 2) {
        const u = out ? rect[2] - 0.7 : rect[0] + 0.7, v = out ? rect[1] + i * cell : rect[3] - i * cell;
        kit.chimney([u, v], eave - 0.4, eave + 4.6, { wide: 1.2, deep: 1, skin: red });
      }
    }
    const feet = Array.from({ length: n }, (_, i) => [out ? rect[2] - 0.75 : rect[0] + 0.75, (out ? rect[1] : rect[1]) + (i + 0.5) * cell]).filter(([, v]) => v > rect[1] + 5 && v < rect[3] - 5);
    dormers(kit, feet, outer, { wide: 2.5, high: 1.9, rise: 1.5, deep: 3, z: eave + 0.7, facade: kit.facade({ on: "shingles", paint: white, trim: "white", window: "pair", bays: 1, lit: 0 }), skin: slate });
    // A gable on the hip toward the back, with chimneys at its sides.
    const mid = (rect[0] + rect[2]) / 2;
    kit.dormer([mid, rect[3] - 0.4], "back", { wide: 5, high: 1.6, rise: 2.6, deep: 5, z: eave, facade: kit.facade({ on: "shingles", paint: white, trim: "white", window: "triple", bays: 1 }), skin: slate });
    for (const s of [-1, 1]) kit.chimney([mid + s * 3.6, rect[3] - 0.6], eave - 1, eave + 6, { wide: 1.2, deep: 0.8, skin: red });
  }

  // The range on the front: four floors, the upper half storey behind dormers.
  const main = [-25, -22, 18, -7];
  volume(kit, main, 0, brickTop, { front: kit.facade({ ...shell, window: "lintelpair", every: 4.4 }), back: wall, left: wall, right: null }, { roof: "gable", ridge: "across", rise: 6.4, over: 0.6, skin: slate, trim: white });
  ring(main, brickTop);
  const [a, b] = [[main[0], main[1]], [main[2], main[1]]];
  for (let x = -16.6; x < 18; x += 4.4) {
    if (Math.abs(x - 1) < 7.5) continue;
    kit.arch(a, b, { at: x - main[0], foot: base + each, wide: 2.9, high: 2.95, thick: 0.4, out: 0.14, skin: stone, sides: 10, head: 2 });
    dormers(kit, [[x, main[1] + 0.75]], "front", { wide: 1.9, high: 2, rise: 1.9, deep: 3.2, z: brickTop + 0.7, facade: kit.facade({ on: "plain", paint: "white", trim: "white", window: "pair", bays: 1, lit: 0 }), skin: slate });
  }
  for (const x of [-12, 13.5]) kit.chimney([x, -13], brickTop + 4, brickTop + 9, { wide: 1.6, deep: 1.1, skin: red });

  // The middle of the front: a pavilion with the great arch, two open turrets and the tower.
  const pav = [-5.6, -23.4, 7.6, -18], mid = 1;
  volume(kit, pav, 0, brickTop + 1.2, { ...{ left: { ...wall, bays: 0 }, right: { ...wall, bays: 0 } }, front: { ...wall, bays: 0 } }, { roof: "flat", trim: white });
  const [c, d] = [[pav[0], pav[1]], [pav[2], pav[1]]], q = kit.onWall(c, d);
  kit.wall([mid - 2.6, pav[1] - 0.12], [mid + 2.6, pav[1] - 0.12], brickTop + 1.2 - base - each, { ...wall, storeys: 2, first: each, window: "triple", bays: 1 }, { from: base + each, foot: 0 });
  kit.arch(c, d, { at: mid - pav[0], foot: base + each, wide: 4.6, high: 4.4, thick: 0.9, out: 0.3, skin: stone, sides: 16, head: 2 });
  for (const x of [-3.9, 5.9]) {
    kit.turret({ at: [x, pav[1] + 0.6], wide: 3.6, sides: 8, from: base, high: brickTop - base, facade: { ...drum, bays: 1, storeys: 3, first: each }, roof: "none", foot: 0 });
    kit.turret({ at: [x, pav[1] + 0.6], wide: 3.9, sides: 8, from: brickTop, high: 3.3, facade: loggia, roof: "cone", rise: 4.8, skin: slate, trim: white, finial: 1, foot: 0 });
  }
  const towerAt = [mid, -20.4], wide = 5.4, bell = brickTop + 5.6;
  kit.turret({ at: towerAt, wide, sides: 4, from: brickTop, high: bell - brickTop, facade: { ...shell, storeys: 1, bays: 1, window: "lintelpair" }, roof: "none", foot: 0 });
  // Its open storey, one round arch to each side, under a steep roof on a projecting gallery.
  const h = wide / 2, box = corners([mid - h, towerAt[1] - h, mid + h, towerAt[1] + h]);
  kit.flat(box, bell + 0.05, "deck/plank");
  for (const [u, v] of box) kit.box([u - (u > mid ? 0.95 : 0), v - (v > towerAt[1] ? 0.95 : 0), bell], [u + (u > mid ? 0 : 0.95), v + (v > towerAt[1] ? 0 : 0.95), bell + 5.2], red);
  for (let i = 0; i < 4; i++) {
    const [g, e] = [box[i], box[(i + 1) % 4]], w = kit.onWall(g, e, bell);
    // The wall over the arch, in steps of its curve.
    for (let k = 0; k < 10; k++) {
      const x0 = 0.95 + (k * (wide - 1.9)) / 10, x1 = x0 + (wide - 1.9) / 10, r = (wide - 1.9) / 2, y = (x) => 2.4 + Math.sqrt(Math.max(0, r * r - (x - wide / 2) ** 2));
      kit.plane([w(x0, y(x0), 0), w(x1, y(x1), 0), w(x1, 5.2, 0), w(x0, 5.2, 0)], red);
      kit.plane([w(x1, y(x1), -0.9), w(x0, y(x0), -0.9), w(x0, 5.2, -0.9), w(x1, 5.2, -0.9)], red);
      kit.quad(w(x0, y(x0), -0.9), w(x1, y(x1), -0.9), w(x1, y(x1), 0), w(x0, y(x0), 0), red);
    }
    kit.fine(() => {
      kit.arch(g, e, { at: wide / 2, foot: bell, wide: wide - 1.9, high: 2.4 + (wide - 1.9) / 2, thick: 0.35, out: 0.08, skin: stone, sides: 12, head: 2 });
      kit.rail(g, e, bell, { skin: white, high: 1 });
      const o = [0.4, -0.4].map((s, j) => [[g, e][j][0], [g, e][j][1], s]);
      for (const [u, v] of o) kit.beam([u, v, bell + 4.2], [mid + (u - mid) * 1.42, towerAt[1] + (v - towerAt[1]) * 1.42, bell + 5.2], 0.18, 0.25, "plain/" + white);
    });
  }
  kit.cornice(box, bell + 5, { high: 0.8, out: 0.7, skin: white, style: "bracket" });
  kit.spire(towerAt, wide / Math.SQRT2, bell + 5.8, 8, { sides: 4, over: 0.6, bell: 0.06, skin: slate, trim: white, finial: 1.6 });
  kit.fine(() => kit.cylinder(towerAt, bell + 13.8, bell + 20, 0.07, 0.03, { sides: 6, skin: "white" }));

  // The corners: a tower with eight sides and a round stair turret on the south west, the
  // round end of the east wing, turrets at the north ends.
  const sw = [-22.2, -19.9];
  kit.turret({ at: sw, wide: 6.4, sides: 8, from: 0, high: brickTop, facade: { ...drum, bays: 1 }, roof: "none" });
  kit.turret({ at: sw, wide: 6.6, sides: 8, from: brickTop, high: 3.6, facade: loggia, roof: "cone", rise: 7.6, skin: slate, trim: white, finial: 1.2, foot: 0 });
  for (const v of [-14.6, 25]) {
    kit.turret({ at: [-29.7, v], wide: 3.7, sides: 16, from: 0, high: eave + 0.4, facade: { ...drum, bays: 5, storeys: 5, window: "lintel" }, roof: "none" });
    kit.turret({ at: [-29.7, v], wide: 4, sides: 16, from: eave + 0.4, high: 3, facade: { ...loggia, window: "tall", bays: 8, storeys: 1 }, roof: "cone", rise: 6.6, skin: slate, trim: white, finial: 1, foot: 0 });
  }
  const se = [26.4, -21.8];
  kit.turret({ at: se, wide: 9.6, sides: 16, from: 0, high: brickTop, facade: { ...drum, bays: 16, window: "lintel" }, roof: "none" });
  kit.turret({ at: se, wide: 9.9, sides: 16, from: brickTop, high: eave - brickTop, facade: { ...upper, window: "sash", bays: 16, on: "shingles" }, roof: "cone", rise: 7.8, skin: slate, trim: white, finial: 1.2, foot: 0 });
  kit.band(Array.from({ length: 16 }, (_, i) => [se[0] + 4.95 * Math.cos((i * Math.PI) / 8), se[1] + 4.95 * Math.sin((i * Math.PI) / 8)]), brickTop - 0.3, brickTop + 0.3, 0.2, "plain/" + white);
  kit.turret({ at: [29.4, 25], wide: 4.6, sides: 8, from: brickTop - 0.2, high: eave - brickTop + 1.4, facade: { ...upper, window: "pair", bays: 1 }, roof: "cone", rise: 6.6, skin: slate, trim: white, finial: 1, foot: 0 });

  // In the court: the laundry below, the dining room above with its five-sided end.
  const hall = [[-7.4, -7], [9, -7], [9, 14], [4.4, 19.4], [-3.2, 19.4], [-7.4, 14.4]];
  const tall = kit.facade({ ...shell, storeys: 2, first: 3.8, window: "lintelpair", top: "roundpair" });
  kit.walls(hall, 9, (i) => (i ? { ...tall, bays: Math.max(1, Math.round(Math.hypot(hall[(i + 1) % 6][0] - hall[i][0], hall[(i + 1) % 6][1] - hall[i][1]) / 3.6)) } : null));
  const peak = [0.8, 9, 14], front = [0.8, -7, 14];
  for (let i = 1; i < 6; i++) {
    const [g, e] = [hall[i], hall[(i + 1) % 6]];
    kit.plane(i === 1 || i === 5 ? (i === 1 ? [[...g, 9], [...e, 9], peak, front] : [[...g, 9], [...e, 9], front, peak]) : [[...g, 9], [...e, 9], peak], slate);
  }
  volume(kit, [-16.6, -7, -7.4, 10.5], 0, 4.4, { all: { ...wall, storeys: 1 }, right: null, left: null, front: null }, { roof: "flat" });
  volume(kit, [9, -7, 17.4, 12], 0, 7.6, { all: { ...wall, storeys: 2 }, left: null, right: null, front: null }, { roof: "flat" });

  // The verandas along the three sides, brick arches below and a roofed gallery above.
  const post = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", ground: "arcade", storeys: 1, lit: 0 });
  const deck = base + 0.1, roof = deck + 3.3;
  function gallery(rect, sides) {
    const path = corners(rect);
    kit.solid(...rect);
    kit.flat(path, deck, "deck/plank");
    kit.flat(path, roof + 0.35, "tinroof/tin");
    sides.forEach((i) => {
      const [g, e] = [path[i], path[(i + 1) % 4]], l = Math.hypot(e[0] - g[0], e[1] - g[1]), n = Math.max(1, Math.round(l / 4)), p = kit.onWall(g, e);
      kit.wall(g, e, deck, { ...post, bays: n });
      kit.quad([...g, roof - 0.25], [...e, roof - 0.25], [...e, roof + 0.45], [...g, roof + 0.45], "plain/" + white);
      for (let k = 0; k <= n; k++) {
        const x = Math.min(l - 0.25, Math.max(0.25, (k * l) / n)), [u, v] = p(x, 0, -0.25);
        kit.post([u, v], deck, roof, 0.42, white);
      }
      kit.fine(() => {
        kit.rail(g, e, deck, { skin: white, high: 1 });
        kit.rail(g, e, roof + 0.45, { skin: white, high: 0.85 });
        for (let k = 0; k < n; k++) kit.arch(g, e, { at: ((k + 0.5) * l) / n, foot: deck, wide: l / n - 0.6, high: roof - deck - 0.3, thick: 0.25, out: 0.02, skin: "plain/" + white, sides: 10, head: 1 });
      });
    });
  }
  gallery([-33.2, -14, -30, 22.6], [0, 2, 3]);
  gallery([31, -15.2, 35, 31.5], [0, 1, 2, 3]);
  gallery([-31, -25.4, -2.4, -22], [0, 3]);
  gallery([4.4, -25.4, 21.6, -22], [0]);
  // The porch for carriages before the door, and the drive's great arch.
  const porch = [-2.4, -31.5, 4.4, -23.4], pp = corners(porch);
  kit.solid(...porch);
  for (const i of [0, 1, 3]) {
    const [g, e] = [pp[i], pp[(i + 1) % 4]], l = Math.hypot(e[0] - g[0], e[1] - g[1]), w = kit.onWall(g, e);
    for (const [s, t] of [[0, 1.1], [l - 1.1, l]]) kit.bar(w, s, t, kit.ground(...g) - 0.3, 6.4, 0.02, red, { ends: false });
    kit.arch(g, e, { at: l / 2, foot: 0, wide: l - 2.2, high: 5.6, thick: 1.1, out: 0.05, skin: stone, sides: 14, head: 1 });
    kit.quad(w(0, 5.5, 0.01), w(l, 5.5, 0.01), w(l, 7.1, 0.01), w(0, 7.1, 0.01), red);
  }
  kit.flat(pp, 7.1, "deck/plank");
  kit.fine(() => {
    kit.band(pp, 6.9, 7.2, 0.2, stone);
    for (const i of [0, 1, 3]) kit.rail(pp[i], pp[(i + 1) % 4], 7.15, { skin: white, high: 0.95 });
    kit.bar(q, 5, 8.2, base + 0.1, base + 3, 0.16, "plain/brown");
  });
  kit.steps([33, -15.2], [0, -1], { wide: 2.4, top: deck, skin: "plank", rails: white });
});
