// Hotel Denny on the south summit of Denny Hill, architect A. B. Jennings of New York,
// begun in 1889 and finished outside about 1890. It stood empty until 1903, when it opened
// as the Washington Hotel, and came down with the hill in 1906 and 1907.
//
// Measured: the plan, off the Sanborn map of 1893, with its turrets, the verandas, the
// dining room in the court and the number of storeys. Brick below, wood in the two upper
// storeys, as the map says. The heights are scaled from a photograph of the north side
// (Warner 513) and one from Fourth and Virginia. The front follows a photograph of 1903. The
// court with the dining hall follows one from Third and Lenora of about 1892, and what
// hotel/hallPlan.js has from within.
// Guessed: colours, the backs of the wings.
//
// One can walk into the lobby and the dining hall, which hotel/ builds. So everything here looks
// outward (hollow in the record), the front has a real opening for the door, and no wall runs
// through the rooms.
// The porch has the broad stair of the architect's drawing and of an advertisement of 1903.
import * as dining from "../../hotel/hallPlan.js";
import { arch as over, entry, flight, porch as stair, rear, SITE, UP } from "../../hotel/hotelPlan.js";
import { grow } from "../build.js";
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
  // Courses round a part of the house. The lower one is only on the walls that show, for
  // the floor of the lobby is at its height.
  const ring = (rect, z, ...low) => {
    kit.band(corners(rect), z - 0.3, z + 0.35, 0.22, "plain/" + white);
    kit.fine(() => low.forEach((path) => kit.band(path, base - 0.1, base + 0.2, 0.12, stone, { closed: false })));
  };

  // The two wings, four floors of brick and one of wood under a steep roof with dormers.
  const west = [-30, -13.8, -16.5, 26.5], east = [17.4, -22, 31, 26.5];
  for (const [rect, outer] of [[west, "left"], [east, "right"]]) {
    volume(kit, rect, 0, brickTop, { all: wall, [outer]: triple, front: null, ...(outer === "left" && { right: null }) });
    if (outer === "left") kit.wall([rect[2], -7], [rect[2], rect[3]], brickTop, { ...wall, bays: 8 });
    volume(kit, rect, brickTop, eave, { all: upperPair, [outer]: upper, front: upperPair }, { roof: "hip", rise: 6.2, over: 0.55, deck: 0.1, skin: slate, trim: white });
    ring(rect, brickTop, outer === "left" ? [[rect[2], -7], [rect[2], rect[3]], [rect[0], rect[3]], [rect[0], rect[1]], [-25, rect[1]]] : [[18, rect[1]], [rect[2], rect[1]], [rect[2], rect[3]], [rect[0], rect[3]], [rect[0], -7]]);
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
  // Toward the court the wall goes up a storey more, and the roof starts above it.
  const spine = [(main[1] + main[3]) / 2, brickTop + 6.4], fall = 0.6;
  kit.plane([[main[0], main[1] - fall, brickTop - fall * 0.85], [main[2], main[1] - fall, brickTop - fall * 0.85], [main[2], ...spine], [main[0], ...spine]], slate);
  kit.plane([[main[2], main[3] + fall, eave - fall * 0.41], [main[0], main[3] + fall, eave - fall * 0.41], [main[0], ...spine], [main[2], ...spine]], slate);
  kit.eaves([[main[0], main[1] - fall], [main[2], main[1] - fall]], brickTop - fall * 0.85, { trim: white, over: fall, closed: false });
  kit.eaves([[main[2], main[3] + fall], [main[0], main[3] + fall]], eave - fall * 0.41, { trim: white, over: fall, closed: false });
  kit.band([[main[0], main[1]], [main[2], main[1]]], brickTop - 0.3, brickTop + 0.35, 0.22, "plain/" + white, { closed: false });
  kit.fine(() => [[[main[0], main[1]], [-5.6, main[1]]], [[7.6, main[1]], [main[2], main[1]]]].forEach((path) => kit.band(path, base - 0.1, base + 0.2, 0.12, stone, { closed: false })));
  // The wall behind the dining hall is bare, and open where the door and the arch are.
  const [su] = SITE.shift, h0 = dining.mid - dining.face + su, h1 = dining.mid + dining.face + su, court = { ...wall, storeys: 5 }, gap = [rear.x[0] - 0.1, rear.x[1] + 0.1, over.x - 1.2, over.x + 1.2].map((x) => x + su);
  const behind = (u0, u1, z0, z1) => kit.wall([u1, main[3]], [u0, main[3]], z1 - z0, { ...wall, bays: 0 }, z0 ? { from: z0, foot: 0 } : {});
  kit.wall([main[2], main[3]], [h1, main[3]], eave, { ...court, bays: 2 });
  kit.wall([h0, main[3]], [main[0], main[3]], eave, { ...court, bays: 5 });
  kit.wall([h1, main[3]], [h0, main[3]], eave - 10.45, { ...wall, storeys: 2, first: 3.5, bays: 2 }, { from: 10.45, foot: 0 });
  behind(h0, h1, 0, UP - 0.05);
  behind(gap[1], h1, UP - 0.05, UP + 2.95);
  behind(h0, gap[0], UP - 0.05, UP + 2.95);
  behind(h0, gap[2], UP + 2.95, UP + 5.8);
  behind(gap[3], h1, UP + 2.95, UP + 5.8);
  behind(h0, h1, UP + 5.8, 10.45);
  const [a, b] = [[main[0], main[1]], [main[2], main[1]]];
  // Bays of 4.4 m on either side of the pavilion, as the windows of the lobby lie.
  for (const [u0, u1, bays] of [[main[0], -22.4, 0], [-22.4, -4.8, 4], [6.8, 15.6, 2], [15.6, main[2], 0]]) kit.wall([u0, main[1]], [u1, main[1]], brickTop, { ...wall, bays });
  for (const x of [-15.8, -11.4, -7, 9, 13.4]) {
    kit.arch(a, b, { at: x - main[0], foot: base + each, wide: 2.9, high: 2.95, thick: 0.4, out: 0.14, skin: stone, sides: 10, head: 2 });
    dormers(kit, [[x, main[1] + 0.75]], "front", { wide: 1.9, high: 2, rise: 1.9, deep: 3.2, z: brickTop + 0.7, facade: kit.facade({ on: "plain", paint: "white", trim: "white", window: "pair", bays: 1, lit: 0 }), skin: slate });
  }
  for (const x of [-12, 13.5]) kit.chimney([x, -13], brickTop + 4, brickTop + 9, { wide: 1.6, deep: 1.1, skin: red });

  // The middle of the front: a pavilion with the great arch, two open turrets and the tower.
  const pav = [-5.6, -23.4, 7.6, -18], mid = 1;
  const bare = { ...wall, bays: 0 }, sheet = (u0, u1, z0, z1) => kit.wall([u0, pav[1]], [u1, pav[1]], z1 - z0, bare, z0 ? { from: z0, foot: 0 } : {});
  volume(kit, [pav[0], pav[1], pav[2], main[1]], 0, brickTop + 1.2, { left: bare, right: bare });
  volume(kit, [pav[0], main[1], pav[2], pav[3]], brickTop - 0.1, brickTop + 1.2, { all: bare, front: null });
  kit.flat(corners(pav), brickTop + 1.2, "tarroof/tar");
  // The opening of the door, with its side lights and the lights over it.
  const gate = [entry.lights[0][0] - 0.1, entry.lights[1][1] + 0.1].map((x) => x + SITE.shift[0]), lintel = base + 0.1 + entry.over[1] + 0.1;
  sheet(pav[0], pav[2], 0, base + 0.1);
  sheet(pav[0], gate[0], base + 0.1, lintel);
  sheet(gate[1], pav[2], base + 0.1, lintel);
  sheet(pav[0], pav[2], lintel, brickTop + 1.2);
  const [c, d] = [[pav[0], pav[1]], [pav[2], pav[1]]];
  kit.wall([mid - 2.6, pav[1] - 0.12], [mid + 2.6, pav[1] - 0.12], brickTop + 1.2 - base - each, { ...wall, storeys: 2, first: each, window: "triple", bays: 1 }, { from: base + each, foot: 0 });
  kit.arch(c, d, { at: mid - pav[0], foot: base + each, wide: 4.6, high: 4.4, thick: 0.9, out: 0.3, skin: stone, sides: 16, head: 2 });
  for (const x of [-3.9, 5.9]) {
    // Only what is before the walls. The rest would stand in the lobby.
    const r = 1.8 / Math.cos(Math.PI / 8), path = Array.from({ length: 8 }, (_, i) => [x + r * Math.cos(((i + 0.5) * Math.PI) / 4), pav[1] + 0.6 + r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
    path.forEach((p, i) => {
      const e = path[(i + 1) % 8], inner = Math.abs((p[0] + e[0]) / 2 - mid) < pav[2] - mid, back = inner ? pav[1] : main[1];
      if (Math.min(p[1], e[1]) >= back) return;
      const cut = ([u, v], [s, t]) => (v > back ? [u + ((s - u) * (v - back)) / (v - t), back] : [u, v]), whole = Math.max(p[1], e[1]) <= back + 0.3;
      kit.wall(cut(p, e), cut(e, p), brickTop - base, { ...drum, bays: whole ? 1 : 0, storeys: 3, first: each }, { from: base, foot: 0 });
    });
    kit.plane(path.map(([u, v]) => [u, v, base]).reverse(), stone);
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

  // --- In the court: the laundry below, the dining hall above. ---
  const at = ([x, y], z) => (z === undefined ? [x + su, y + SITE.shift[1]] : [x + su, y + SITE.shift[1], z + UP]), D = dining, ring8 = grow(D.corners.map((p) => at(p)), D.thick), out8 = grow(ring8, 0.45);
  // In the north the eaves lie close to the wall, for the heads of the windows go through them.
  // In the south the roof ends at the wall of the front range.
  for (const [i, j, n] of [[4, 3, ring8[4][1] + 0.05], [5, 6, ring8[4][1] + 0.05], [0, 7, main[3] + 0.03], [1, 2, main[3] + 0.03]]) { const [u, v] = out8[i], [s, t] = out8[j]; out8[i] = [u + ((s - u) * (v - n)) / (v - t), n]; }
  const top = D.eave + UP + 0.3, lip = top - 0.45 * D.slope, crest = D.ridge + UP + 0.4, tips = [D.first, D.last].map((y) => [...at([D.mid, y]), crest]);
  const glazing = { on: "glass", paint: "slate", trim: white, window: "none", lit: 0 };
  const cellar = { ...wall, window: "lintelpair" };
  // A window of our own: dark glass, its bars and its stones. x along the wall, z from the lobby floor.
  const pane = (p, x0, x1, z0, z1, { mullions = 0, bow = false } = {}) => {
    const c = (x0 + x1) / 2, r = (x1 - x0) / 2, n = 10, [u0, v0, from] = p(x0, z0, 0.03), [u1, v1] = p(x1, z0, 0.03);
    const curve = Array.from({ length: n + 1 }, (_, i) => [r + r * Math.cos((Math.PI * i) / n), z1 - z0 + r * Math.sin((Math.PI * i) / n)]);
    kit.wall([u0, v0], [u1, v1], z1 - z0, { ...glazing, bays: mullions + 1, storeys: Math.max(1, Math.round((z1 - z0) / 1.3)) }, { from, foot: 0, relief: false, ...(bow && { top: curve }) });
    const bar = (a, b, q, t, o = 0.08) => kit.bar(p, a, b, q, t, o, "plain/" + white, { ends: false });
    for (let i = 1; i <= mullions; i++) { const x = x0 + ((x1 - x0) * i) / (mullions + 1); bar(x - 0.07, x + 0.07, z0, bow ? z1 + r * 0.98 : z1); }
    kit.bar(p, x0 - 0.12, x1 + 0.12, z0 - 0.18, z0, 0.12, stone);
    if (!bow) kit.bar(p, x0 - 0.15, x1 + 0.15, z1, z1 + 0.25, 0.06, stone);
    kit.fine(() => { for (const z of [(z0 + z1) / 2, ...(bow ? [z1] : [])]) bar(x0, x1, z - 0.04, z + 0.04, 0.07); for (const x of [x0, x1]) bar(x - 0.04, x + 0.04, z0, z1, 0.07); });
  };
  for (let i = 1; i < 8; i++) {
    const g = ring8[i], e = ring8[(i + 1) % 8], long = Math.hypot(e[0] - g[0], e[1] - g[1]), skew = (long - D.long(i)) / 2, p = kit.onWall(g, e, UP);
    const covered = { 2: 3, 6: 2, 7: 1 }[i];
    kit.wall(g, e, UP - 0.1, { ...cellar, storeys: 1, bays: covered || i === 4 ? 0 : i === 3 || i === 5 ? 2 : 1 });
    // Where the annex stands the wall begins above its rooms, which open into the hall.
    const bare = (x0, x1, z0) => kit.wall([...p(x0, 0, 0)].slice(0, 2), [...p(x1, 0, 0)].slice(0, 2), top - z0, { ...wall, bays: 0 }, { from: z0, foot: 0 });
    const cut = i === 6 ? D.annex.y.map((y, k) => D.last + skew - y - (k ? 0.35 : -0.35)).sort((x, y) => x - y) : [0, 0];
    bare(0, cut[0], UP - 0.1);
    bare(...cut, UP + D.annex.high + 0.2);
    bare(cut[1], long, UP - 0.1);
    for (const [x0, x1, z0, z1] of D.windows[i] ?? []) pane(p, x0 + skew, x1 + skew, z0, z1, { mullions: x1 - x0 > 1.25 ? 1 : 0 });
    if (i !== 4) continue;
    // The north end. Its round heads rise through the eaves under small gables.
    for (const [x, w, z0, spring] of D.arches) {
      if (!x) continue;
      const c = long / 2 - x, r = w + 0.35, foot = spring + UP + 0.35, tip = foot + w + 0.45, back = (z) => -(z - lip) / ((crest - lip) / (D.north - D.last + D.thick));
      kit.wall([...p(c - r, 0, 0.02)].slice(0, 2), [...p(c + r, 0, 0.02)].slice(0, 2), foot - top + 0.6, { ...wall, bays: 0 }, { from: top - 0.6, foot: 0, gable: w + 0.45 });
      for (const s of [-1, 1]) { const q = [[r, 0.2, foot], [0, 0.2, tip], [0, back(tip), tip], [r, back(foot), foot]].map(([x, o, z]) => p(c + s * x, z - UP + 0.05, o)); kit.plane(s > 0 ? q.reverse() : q, slate); }
      pane(p, c - w, c + w, z0, spring, { mullions: 1, bow: true });
      kit.arch(g, e, { at: c, foot: UP + z0, wide: 2 * w, high: spring + w - z0, thick: 0.3, out: 0.07, skin: stone, sides: 12, head: 2 });
      pane(kit.onWall(g, e, 0), c - 0.95, c + 0.95, 0.75, 2.7, { mullions: 1 });
    }
    // The chimney stands before the wall, goes in twice, and has the third window in it.
    const [cu, cv] = p(long / 2, 0, 0), deep = 0.55, behind_ = cv - 0.2, half = D.arches[2][1], [, , low, spring] = D.arches[2], face = cv + deep, foot = Math.min(kit.ground(cu, face), 0) - 0.4;
    // It has no back, for one looks out of the hall through its window.
    kit.plane([[cu + 1.55, face, foot], [cu - 1.55, face, foot], [cu - 1.55, face, UP + 7.2], [cu + 1.55, face, UP + 7.2]], red);
    for (const s of [-1, 1]) { const x = cu + s * 1.55, q = [[x, behind_, foot], [x, face, foot], [x, face, UP + 7.2], [x, behind_, UP + 7.2]]; kit.plane(s > 0 ? q : q.reverse(), red); }
    kit.plane([[cu + 1.55, face, UP + 7.2], [cu - 1.55, face, UP + 7.2], [cu - 0.85, face, UP + 10], [cu + 0.85, face, UP + 10]], red);
    for (const s of [-1, 1]) { const q = [[cu + s * 1.55, face, UP + 7.2], [cu + s * 0.85, face, UP + 10], [cu + s * 0.85, behind_, UP + 10], [cu + s * 1.55, behind_, UP + 7.2]]; kit.plane(s > 0 ? q : q.reverse(), red); }
    kit.plane([[cu - 1.55, behind_, UP + 7.2], [cu + 1.55, behind_, UP + 7.2], [cu + 0.85, behind_, UP + 10], [cu - 0.85, behind_, UP + 10]], red);
    kit.box([cu - 0.85, behind_, UP + 9.9], [cu + 0.85, face, UP + 14.2], red);
    kit.fine(() => kit.band(corners([cu - 0.85, behind_, cu + 0.85, face]), UP + 14, UP + 14.25, 0.1, stone));
    kit.chimney([cu, cv], UP + 14.2, UP + 18.4, { wide: 0.95, deep: 0.8, skin: red });
    const q = kit.onWall([cu + 1.55, face], [cu - 1.55, face], UP);
    pane(q, 1.55 - half, 1.55 + half, low, spring, { bow: true });
    kit.arch([cu + 1.55, face], [cu - 1.55, face], { at: 1.55, foot: UP + low, wide: 2 * half, high: spring + half - low, thick: 0.28, out: 0.07, skin: stone, sides: 12, head: 2 });
  }
  // The roof, with one dormer to either side.
  const lipped = (i) => [...out8[i % 8], lip];
  kit.plane([lipped(2), lipped(3), tips[1], tips[0]], slate);
  kit.plane([lipped(6), lipped(7), tips[0], tips[1]], slate);
  for (const [i, tip] of [[1, 0], [3, 1], [4, 1], [5, 1], [7, 0]]) kit.plane([lipped(i), lipped(i + 1), tips[tip]], slate);
  // The south end is higher, for the arch from the lobby opens under it.
  const [left, right] = [0, 1].map((i) => [...out8[i], UP + D.gable + 0.45]);
  kit.plane([left, right, tips[0]], slate);
  kit.plane([lipped(1), tips[0], right], slate);
  kit.plane([lipped(0), left, tips[0]], slate);
  kit.eaves([...out8.slice(1), out8[0]], lip, { trim: white, over: 0.05, closed: false });
  // Each ends on the slope, for the hall is open to its roof.
  const dd = D.dormer, wood = "shingles/" + white, height = (h) => top + D.slope * h, inFrom = (z) => (z - top) / D.slope;
  for (const s of [-1, 1]) {
    const q = (h, y, z) => { const [u, v] = at([D.mid + s * (D.half - h), y]); return [u, v, z]; }, face = (skin, ...p) => kit.plane(s > 0 ? p : p.reverse(), skin);
    const h0 = dd.back - 0.3, [y0, y1] = [dd.y - dd.half - 0.2, dd.y + dd.half + 0.2], low = height(h0) - 0.1, wall_ = UP + dd.eave + 0.2, tip = UP + dd.ridge + 0.4;
    face(wood, q(h0, y0, low), q(h0, y1, low), q(h0, y1, wall_), q(h0, dd.y, tip - 0.12), q(h0, y0, wall_));
    for (const [y, w] of [[y0, -1], [y1, 1]]) {
      const cheek = [q(h0, y, low), q(h0, y, wall_), q(inFrom(wall_), y, wall_)], out = y + w * 0.25, z = wall_ - 0.25 * (tip - wall_) / (dd.half + 0.2);
      face(wood, ...(w > 0 ? cheek.reverse() : cheek));
      const roof = [q(h0 - 0.3, out, z), q(h0 - 0.3, dd.y, tip), q(inFrom(tip), dd.y, tip), q(inFrom(z), out, z)];
      face(slate, ...(w > 0 ? roof.reverse() : roof));
    }
    const g = q(h0, s > 0 ? y0 : y1, 0), e = q(h0, s > 0 ? y1 : y0, 0), p = kit.onWall(g, e, UP), c = dd.half + 0.2;
    for (const [x0, x1] of [[-dd.outer, -dd.light - 0.12], [dd.light + 0.12, dd.outer]]) pane(p, c + x0, c + x1, dd.sill, dd.head);
    pane(p, c - dd.light, c + dd.light, dd.sill, dd.spring, { bow: true });
  }

  // The annex on the west with its kitchen below. Between it and the front lies an open court.
  const [ax, ay] = [[D.annex.x[0] - 0.35 + su, ring8[7][0]], D.annex.y.map((y, k) => y + (k ? 0.35 : -0.35) + SITE.shift[1])], high = UP + D.annex.high + 0.3;
  for (const [g, e, list] of [[[ax[0], ay[0]], [ax[1], ay[0]], D.annex.south.map(([x, w, ...z]) => [x - w + su - ax[0], x + w + su - ax[0], ...z])], [[ax[1], ay[1]], [ax[0], ay[1]], D.annex.north.map(([x, w, ...z]) => [ax[1] - x - w - su, ax[1] - x + w - su, ...z])]]) {
    kit.wall(g, e, UP - 0.1, { ...cellar, storeys: 1, bays: 5, window: "lintel" });
    kit.wall(g, e, high - UP + 0.1, { ...wall, bays: 0 }, { from: UP - 0.1, foot: 0 });
    for (const w of list) pane(kit.onWall(g, e, UP), ...w);
  }
  kit.hip([ax[0] - 1.6, ay[0], ax[1] - 0.45, ay[1]], high, 1.7, { over: 0.4, skin: slate, trim: white });
  // The passage in the corner behind the stairs, with a door to the court.
  const nook = [ring8[0], at([-7.3, 8.9]), ring8[0].map((x, k) => x + (ring8[7][k] - x) * 0.76)];
  kit.wall(nook[2], nook[1], UP + 0.4, { ...wall, storeys: 1, bays: 1, ground: "door", door: 0 });
  kit.plane([[...nook[2], UP + 0.4], [...nook[1], UP + 0.4], [...nook[0], UP + 0.4]], "tarroof/tar");
  // The passage on the east: open below, one low storey above, and wooden stores behind it.
  const [ex, ey] = [[ring8[2][0], east[0] + 0.05], [16.2, 27.4].map((y) => y + SITE.shift[1])], bridge = { ...wall, storeys: 1, window: "lintel" };
  for (const [g, e] of [[[ex[0], ey[0]], [ex[1], ey[0]]], [[ex[1], ey[1]], [ex[0], ey[1]]]]) {
    kit.wall(g, e, 3.35, { ...bridge, bays: 4 }, { from: UP, foot: 0 });
    kit.bar(kit.onWall(g, e), 0, Math.abs(e[0] - g[0]), UP - 0.3, UP, 0.05, stone);
  }
  kit.plane([[ex[0], ey[1], UP - 0.3], [ex[1], ey[1], UP - 0.3], [ex[1], ey[0], UP - 0.3], [ex[0], ey[0], UP - 0.3]], "plain/brown");
  kit.flat([[ex[0], ey[0]], [ex[1], ey[0]], [ex[1], ey[1]], [ex[0], ey[1]]], UP + 3.35, "tarroof/tar");
  const store = kit.facade({ on: "boards", paint: "grey", trim: "white", window: "sash", storeys: 2, first: 3.4, bays: 2, lit: 0 });
  volume(kit, [13.4 + su, main[3], ex[1], ey[0] - 0.05], 0, 6.4, { left: store }, { roof: "flat" });

  // The verandas along the three sides, brick arches below and a roofed gallery above.
  const post = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", ground: "arcade", storeys: 1, lit: 0 });
  const deck = base + 0.1, roof = deck + 3.3;
  // floors are the parts of it that lie before the walls.
  function gallery(rect, sides, floors = [rect]) {
    const path = corners(rect);
    kit.solid(...rect);
    for (const part of floors.map(corners)) {
      kit.flat(part, deck, "deck/plank");
      kit.flat(part, roof + 0.35, "tinroof/tin");
      kit.plane(part.map(([u, v]) => [u, v, roof - 0.02]).reverse(), "plain/" + white);
    }
    sides.forEach((i) => {
      const [g, e] = [path[i], path[(i + 1) % 4]], l = Math.hypot(e[0] - g[0], e[1] - g[1]), n = Math.max(1, Math.round(l / 4)), p = kit.onWall(g, e);
      kit.wall(g, e, deck, { ...post, bays: n });
      kit.quad([...g, roof - 0.25], [...e, roof - 0.25], [...e, roof + 0.45], [...g, roof + 0.45], "plain/" + white);
      kit.quad([...e, roof - 0.25], [...g, roof - 0.25], [...g, roof], [...e, roof], "plain/" + white);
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
  gallery([-31, -25.4, -2.4, -22], [0, 3], [[-31, -25.4, pav[0], -22], [pav[0], -25.4, -2.4, pav[1]]]);
  gallery([4.4, -25.4, 21.6, -22], [0], [[4.4, -25.4, pav[2], pav[1]], [pav[2], -25.4, 21.6, -22]]);
  // The porch: brick posts under a flat beam, and below it a broad stair from the drive to
  // the deck, between low walls.
  const porch = [-2.4, -31.5, 4.4, -25.4], pp = corners(porch), under = 6.4, foot = Math.min(...pp.map(([u, v]) => kit.ground(u, v)), 0) - 0.3;
  for (const s of [0, 1]) {
    const u = s ? porch[2] - 0.45 : porch[0] + 0.45;
    for (const v of [porch[1] + 0.45, porch[3] - 0.45]) {
      kit.box([u - 0.45, v - 0.45, foot], [u + 0.45, v + 0.45, under], red);
      kit.fine(() => { for (const [z, h] of [[deck + 0.9, 0.22], [under - 0.3, 0.3]]) kit.box([u - 0.5, v - 0.5, z], [u + 0.5, v + 0.5, z + h], stone, { under: true }); });
    }
    // The side wall falls with the stair.
    const [p, e] = s ? [porch[2] - stair.wall, porch[2]] : [porch[0], porch[0] + stair.wall], line = [[porch[1] + 0.9, 0.95], [porch[1] + 1.3, 0.95], [porch[3] - 0.9, deck + 0.75], [porch[3], deck + 0.75]];
    const edge = [[porch[3], foot], [porch[1] + 0.9, foot], ...line];
    kit.plane(edge.map(([v, z]) => [p, v, z]), "plain/" + white);
    kit.plane([edge[1], edge[0], ...[...line].reverse()].map(([v, z]) => [e, v, z]), "plain/" + white);
    for (let i = 1; i < 4; i++) kit.quad([p, ...line[i - 1]], [e, ...line[i - 1]], [e, ...line[i]], [p, ...line[i]], "plain/" + white);
    kit.solid(p, porch[1], e, porch[3]);
  }
  const rise = UP / stair.n, [f0, f1] = flight.x.map((x) => x + SITE.shift[0]), low = flight.y[0] + SITE.shift[1];
  for (let i = 0; i < stair.n; i++) {
    const v = low + i * stair.tread, z = deck - UP + i * rise;
    kit.quad([f0, v, i ? z : foot], [f1, v, i ? z : foot], [f1, v, z + rise], [f0, v, z + rise], stone);
    kit.quad([f0, v, z + rise], [f1, v, z + rise], [f1, v + stair.tread, z + rise], [f0, v + stair.tread, z + rise], stone);
  }
  kit.flat(corners([porch[0], porch[3], porch[2], pav[1]]), deck, "deck/plank");
  const cover = [porch[0], porch[1], porch[2], pav[1]], lid = corners(cover), inner = corners([porch[0] + 0.7, porch[1] + 0.7, porch[2] - 0.7, porch[3] - 0.1]);
  for (const i of [0, 1, 3]) {
    const [g, e] = [lid[i], lid[(i + 1) % 4]], [m, k] = [inner[i], inner[(i + 1) % 4]];
    kit.quad([...g, under], [...e, under], [...e, 7.15], [...g, 7.15], "plain/" + white);
    kit.quad([...k, under], [...m, under], [...m, 6.95], [...k, 6.95], "plain/" + white);
    kit.quad([...e, under], [...g, under], [...m, under], [...k, under], "plain/" + white);
  }
  kit.plane(corners([porch[0], porch[1], porch[2], pav[1]]).map(([u, v]) => [u, v, 6.95]).reverse(), "plain/" + white);
  kit.flat(lid, 7.15, "deck/plank");
  kit.fine(() => {
    kit.band(lid, 6.9, 7.2, 0.2, "plain/" + white);
    for (const i of [0, 1, 3]) kit.rail(lid[i], lid[(i + 1) % 4], 7.15, { skin: white, high: 0.95 });
  });
  kit.steps([33, -15.2], [0, -1], { wide: 2.4, top: deck, skin: "plank", rails: white });
});
