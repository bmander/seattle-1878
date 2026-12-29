// Houses at the south end of Lake Union and at the foot of Queen Anne Hill, as A. J. McDonald's
// views of about 1893 to 1896 show them (photographs JC to JF).
// Read by seattle/fits/read_lake_union.py, described in docs/research/lake-union.md.
//
// Measured: the sides towards the camera, their eaves, ridges, windows and doors. The plan is that
// of the Sanborn map of 1893. Guessed: the other sides, the colours and the sashes.
import jc from "../../../data/later/lake-union/jc.json" with { type: "json" };
import jd from "../../../data/later/lake-union/jd.json" with { type: "json" };
import je from "../../../data/later/lake-union/je.json" with { type: "json" };
import jf from "../../../data/later/lake-union/jf.json" with { type: "json" };
import { register } from "./index.js";
import { hooded, opening, porch } from "./church-parts.js";
import { SHINGLE, course, long, measured } from "./denny-hotel-east-parts.js";

const MORE = {
  // The big white house on High Street. Its veranda has arches between the posts and goes round the corner.
  LU0021: {
    porch: false, over: 0.55, belts: [], foot: "boards",
    draw(kit, { m, t, wall, blocks, trim }) {
      const w = 1.75, s = m.f + 5.9;
      porch(kit, [[m.l, m.f - w], [m.r + w, m.f - w], [m.r + w, s]], [[m.l, m.f], [m.r, m.f], [m.r, s]],
        { deck: -0.05, eave: 2.55, rise: 0.95, trim, arches: true, frieze: "", brackets: false, every: 3, foot: "boards", ways: [[1, 0.88, 1.2]] });
      const b = blocks[1];
      kit.veranda([b.r, b.f + 0.05, b.r + 1.2, b.f + 1.6], { open: { right: true, back: true }, eave: 2.5, rise: 0.4, trim, foot: "posts", steps: "back", style: "turned" });
      for (const side of ["right", "left", "front"]) course(kit, wall(side), m.high - 0.3, 0.3, 0.05, t);
    },
  },
  // A cottage with an arch of sawn work in its peak and shingles in bands of two colours.
  LU0022: {
    over: 0.55, porch: "turned",
    draw(kit, { m, wall, t }) {
      const front = wall("front"), n = long(front), p = kit.onWall(...front);
      for (const [z, on] of [[2.75, "cream"], [3.7, "tan"], [4.55, "cream"]]) course(kit, front, z, 0.42, 0.03, "plain/" + on);
      // The arch hangs under the edge of the roof, its feet on short brackets.
      const top = m.high + m.rise, r = n * 0.26;
      kit.arch(front[0], front[1], { at: n / 2, foot: top - 1.6, wide: 2 * r, high: 1.25, thick: 0.2, out: 0.5, skin: t, sides: 12, head: 1 });
      kit.fine(() => { for (const s of [-1, 1]) kit.bar(p, n / 2 + s * r - (s < 0 ? 0.75 : 0), n / 2 + s * r + (s > 0 ? 0.75 : 0), top - 1.72, top - 1.58, 0.5, t); });
    },
  },
  // The house of Clarence and Alice Bagley. The tower, the bay below it, the dormer and the west roof of the
  // veranda were measured in JE. Its south side and the panels are after two later photographs from the street.
  QA0189: {
    porch: false, over: 0.55, foot: "stone", door: "brown", scales: false,
    draw(kit, { m, blocks, plain, t, trim, wall }) {
      const wing = blocks[1], P = (u, v) => [u, v], white = "plain/white";
      // A frieze of panels under the eaves of the two west walls.
      for (const [side, b] of [["front", 0], ["front", 1], ["left", 1]]) {
        const w = wall(side, b), n = long(w), h = blocks[b].high, p = kit.onWall(...w);
        course(kit, w, h - 0.18, 0.18, 0.14, t);
        course(kit, w, h - 0.85, 0.09, 0.06, t);
        kit.fine(() => { for (let k = 0, c = Math.round(n / 1.5); k < c; k++) kit.bar(p, ((k + 0.28) * n) / c, ((k + 0.72) * n) / c, h - 0.6, h - 0.42, 0.05, t); });
      }
      // The dormer over the west eave, with one round-headed window.
      kit.dormer(P(-0.45, m.f + 0.1), "front", { wide: 4.3, high: 0.15, rise: 2.7, deep: 4, over: 0.45, z: m.high + 0.1, facade: plain });
      opening(kit, P(-2.6, m.f + 0.08), P(1.7, m.f + 0.08), { x: 2.15, y: m.high + 0.5, w: 0.8, h: 1.5, head: "round", trim, bars: [1, 2] });
      // The bay of eight sides at the corner, by the sheet of 1893, and the square tower. The tower stands at half a right
      // angle to the house, and 1.7 m behind the middle of the bay.
      const c = P(m.r - 0.6, m.f + 0.95), r = 1.75, half = 1.82, foot = 8.3, top = 12.4;
      const bay = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) * Math.PI) / 4, R = r / Math.cos(Math.PI / 8); return P(c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)); });
      kit.walls(bay, m.high - 0.1, plain);
      kit.solid(c[0] - r, c[1] - r, c[0] + r, c[1] + r);
      bay.forEach((a, i) => {
        const b = bay[(i + 1) % 8], u = (a[0] + b[0]) / 2, v = (a[1] + b[1]) / 2;
        if (u < m.r && v > m.f) return;
        for (const y of [0.8, 4.85]) opening(kit, a, b, { x: long([a, b]) / 2, y, w: 0.95, h: 1.95, trim, bars: [1, 2] });
        course(kit, [a, b], 3.75, 0.7, 0.1, SHINGLE);
        course(kit, [a, b], m.high - 0.75, 0.09, 0.06, t);
      });
      kit.cornice(bay, m.high - 0.05, { high: 0.35, out: 0.45, skin: trim, style: "plain" });
      kit.lathe(c, [[r + 0.65, m.high + 0.25], [r - 0.5, foot + 0.35]], { sides: 8, turn: Math.PI / 8, skin: SHINGLE });
      const o = P(c[0] - 1.2, c[1] + 1.2), d = half * Math.SQRT2;
      const shaft = [P(o[0], o[1] - d), P(o[0] + d, o[1]), P(o[0], o[1] + d), P(o[0] - d, o[1])];
      const lathe = (rows, skin) => kit.lathe(o, rows.map(([h, z]) => [h * Math.SQRT2, z]), { sides: 4, turn: 0, skin });
      kit.walls(shaft, top - foot + 1.2, plain, { from: foot - 1.2, foot: 0 });
      shaft.forEach((a, i) => {
        const w = [a, shaft[(i + 1) % 4]], p = kit.onWall(...w);
        for (const [y, h] of [[8.45, 1.4], [10.7, 1.3]]) for (const x of [half - 0.44, half + 0.44]) opening(kit, ...w, { x, y, w: 0.64, h, trim, bars: [2, 3], sill: false });
        for (const z of [9.9, 10.5, 12.1]) course(kit, w, z, 0.08, 0.07, t);
        kit.fine(() => {
          for (const x of [0.01, half - 0.99, half - 0.06, half + 0.86, 2 * half - 0.14]) kit.bar(p, x, x + 0.13, foot, top, 0.06, t);
          for (const x of [0.47, half - 0.44, half + 0.44, 2 * half - 0.47]) kit.bar(p, x - 0.17, x + 0.17, 10.12, 10.36, 0.07, t);
          for (const x of [0.47, 2 * half - 0.47]) kit.bar(p, x - 0.12, x + 0.12, 8.65, 9.65, 0.07, t);
        });
      });
      kit.cornice(shaft, top, { high: 0.4, out: 0.45, skin: trim, style: "bracket" });
      // The spire has three bands of shingles, the lowest dark and the highest light.
      lathe([[half + 0.4, top + 0.35], [half - 0.05, top + 0.6], [1.35, 14.3]], SHINGLE);
      lathe([[1.35, 14.3], [0.8, 15.65]], "roof/tin");
      lathe([[0.8, 15.65], [0.05, 17.7]], "roof/weathered");
      kit.lathe(o, [[0.05, 17.6], [0.14, 17.8], [0.05, 17.95], [0.17, 18.2], [0.01, 18.45]], { sides: 8, skin: white });
      // The veranda along the west side, from the kitchen wing to the bay.
      const deep = 2.1, end = c[0] - r - 0.05;
      porch(kit, [P(wing.l, wing.f - deep), P(m.l - 1, wing.f - deep), P(m.l - 1, m.f - deep), P(end, m.f - deep)], [P(wing.l, wing.f), P(m.l - 0.9, wing.f), P(m.l, m.f), P(end, m.f)],
        { deck: -0.05, eave: 3.35, rise: 1.25, trim: "white", arches: true, frieze: "", brackets: false, every: 2.9, foot: "boards", ways: [[2, 0.6, 2]] });
      for (const x of [1.6, 4.4]) hooded(kit, ...wall("front", 1), x, 1, 0.7, 2, { trim });
      for (const x of [2.2, 5.9]) hooded(kit, ...wall("front"), x, 2, 0.6, 2.2, { trim });
      // The gabled bay of two floors on the south side.
      const s = blocks[4], w = wall("right", 4);
      for (const y of [0.9, 4.9]) hooded(kit, ...w, long(w) / 2, 2, y, 1.9, { trim });
      course(kit, w, s.high - 0.75, 0.09, 0.06, t);
    },
  },
  LU0067: { porch: "turned", over: 0.35 },
  LU0075: { over: 0.4 },
  QA0188: { porch: "plain", over: 0.45, on: "clapboard" },
  QA0275: { over: 0.4 },
  LU0084: { porch: "turned" },
  LU0129: { porch: "turned" },
};

const house = (part, id) => measured(part[id], { belts: [], ...MORE[id] });
register("lake-union-lu0021", house(jc, "LU0021"));
register("lake-union-lu0022", house(jc, "LU0022"));
register("lake-union-lu0065", house(jc, "LU0065"));
register("lake-union-lu0067", house(jc, "LU0067"));
register("lake-union-lu0071", house(jc, "LU0071"));
register("lake-union-lu0072", house(jc, "LU0072"));
register("lake-union-lu0075", house(jc, "LU0075"));
register("lake-union-lu0076", house(jc, "LU0076"));
register("lake-union-lu0080", house(jc, "LU0080"));
register("lake-union-lu0084", house(jc, "LU0084"));
register("lake-union-lu0117", house(jc, "LU0117"));
register("lake-union-lu0118", house(jc, "LU0118"));
register("lake-union-lu0122", house(jc, "LU0122"));
register("lake-union-lu0129", house(jc, "LU0129"));
register("lake-union-lu0136", house(jc, "LU0136"));
register("lake-union-lu0158", house(jc, "LU0158"));
register("lake-union-lu0160", house(jc, "LU0160"));
register("lake-union-lu0162", house(jc, "LU0162"));
register("lake-union-lu0164", house(jc, "LU0164"));
register("lake-union-lu0176", house(jc, "LU0176"));
register("lake-union-qa0188", house(jd, "QA0188"));
register("lake-union-qa0272", house(jd, "QA0272"));
register("lake-union-qa0357", house(jd, "QA0357"));
register("lake-union-qa0358", house(jd, "QA0358"));
register("lake-union-qa0362", house(jd, "QA0362"));
register("lake-union-qa0363", house(jd, "QA0363"));
register("lake-union-qa0364", house(jd, "QA0364"));
register("lake-union-qa0365", house(jd, "QA0365"));
register("lake-union-qa0366", house(jd, "QA0366"));
register("lake-union-qa0367", house(jd, "QA0367"));
register("lake-union-qa0368", house(jd, "QA0368"));
register("lake-union-qa0372", house(jd, "QA0372"));
register("lake-union-lu0004", house(je, "LU0004"));
register("lake-union-lu0050", house(je, "LU0050"));
register("lake-union-qa0189", house(je, "QA0189"));
register("lake-union-qa0275", house(jf, "QA0275"));
