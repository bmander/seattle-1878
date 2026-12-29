// Westlake Avenue at Thomas Street in 1902, as photograph JH has it: the grocery of William Graves on the southwest corner
// with the meat market and the cottage beside it, and across the avenue the drug store, its shed and the shop with the signs.
// Places are those of the Sanborn sheets of 1893 and 1905. Heights, windows, doors and signs are measured in JH
// (docs/research/lake-union.md). What stands behind the awnings is a guess.
import jh from "../../../data/later/lake-union/jh.json" with { type: "json" };
import { register } from "./index.js";
import { painted } from "./works-parts.js";
import { hooded } from "./church-parts.js";
import { course, long, measured } from "./denny-hotel-east-parts.js";

// The show windows and the door of a shop, from x0 to x1 along a wall, and the awning over them.
function shop(kit, wall, x0, x1, top, { trim = "brown", awning = 1.7, drop = 0.9, door = 0.5, cloth = "canvas" } = {}) {
  const p = kit.onWall(...wall), t = "plain/" + trim, mid = x0 + (x1 - x0) * door;
  for (const [a, b, foot] of [[x0 + 0.15, mid - 0.6, 0.55], [mid - 0.45, mid + 0.45, 0.05], [mid + 0.6, x1 - 0.15, 0.55]]) kit.quad(p(a, foot, 0.03), p(b, foot, 0.03), p(b, top - 0.75, 0.03), p(a, top - 0.75, 0.03), "plain/black");
  kit.fine(() => {
    for (const x of [x0, mid - 0.6, mid + 0.45, x1 - 0.15]) kit.bar(p, x, x + 0.15, 0, top - 0.6, 0.1, t);
    kit.bar(p, x0, x1, top - 1.35, top - 1.25, 0.08, t);
    kit.bar(p, x0, x1, 0.42, 0.55, 0.1, t);
    kit.bar(p, x0 - 0.05, x1 + 0.05, top - 0.2, top, 0.28, t);
    if (awning) kit.plane([p(x0, top - 0.6 - drop, awning), p(x1, top - 0.6 - drop, awning), p(x1, top - 0.55, 0.06), p(x0, top - 0.55, 0.06)], "deck/" + cloth);
  });
}
// A painted board on a wall, with lines of lettering [text, z, high].
function board(kit, wall, x0, x1, z0, z1, lines, { ground = "black", ink = "white", frame = "white" } = {}) {
  const p = kit.onWall(...wall);
  kit.quad(p(x0, z0, 0.05), p(x1, z0, 0.05), p(x1, z1, 0.05), p(x0, z1, 0.05), "plain/" + ground);
  kit.fine(() => {
    for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.09], [x0, x1, z1 - 0.09, z1], [x0, x0 + 0.09, z0, z1], [x1 - 0.09, x1, z0, z1]]) kit.bar(p, a, b, c, d, 0.08, "plain/" + frame);
    for (const [text, z, high, l = 0.08, r = 0.92] of lines) painted(kit, text, p(x0 + (x1 - x0) * l, 0, 0.1).slice(0, 2), p(x0 + (x1 - x0) * r, 0, 0.1).slice(0, 2), z, high, { ink });
  });
}
// A bay window of three sides on an upper floor.
function bay(kit, wall, x, { wide = 2.5, out = 0.75, z = 4.2, high = 3, plain, trim }) {
  const p = kit.onWall(...wall), at = (s, o) => p(s, 0, o).slice(0, 2), h = wide / 2, t = "plain/" + trim;
  const ring = [at(x - h, 0), at(x - h + 0.6, out), at(x + h - 0.6, out), at(x + h, 0)];
  for (let i = 0; i < 3; i++) {
    const w = [ring[i], ring[i + 1]];
    kit.wall(...w, high, plain, { from: z, foot: 0 });
    hooded(kit, ...w, long(w) / 2, 1, z + 0.95, 1.6, { w: i === 1 ? 0.85 : 0.5, trim, hood: false });
    course(kit, w, z, 0.1, 0.07, t);
    course(kit, w, z + 0.72, 0.09, 0.07, t);
  }
  const lid = (o, q) => [at(x - h - o, 0), at(x - h + 0.6 - o * 0.6, out + o), at(x + h - 0.6 + o * 0.6, out + o), at(x + h + o, 0)].map((c) => [...c, q]);
  kit.plane(lid(0.28, z + high), "deck/" + trim);
  kit.plane(lid(0.28, z + high + 0.16), "tarroof/tar");
  const a = lid(0.28, z + high);
  for (let i = 0; i < 3; i++) kit.quad(a[i], a[i + 1], [a[i + 1][0], a[i + 1][1], z + high + 0.16], [a[i][0], a[i][1], z + high + 0.16], t);
  kit.plane(lid(0, z).reverse(), "deck/" + trim);
}

const MORE = {
  // W. D. Graves, grocer. The family lived above the store.
  XD0001: {
    porch: false, foot: "boards", hood: false, on: "clapboard", over: 0,
    draw(kit, { m, wall, trim, plain, t }) {
      const front = wall("front"), side = wall("right"), n = long(front);
      bay(kit, front, n - 1.95, { plain, trim, z: 3.8, high: 3.1 });
      bay(kit, front, 2.1, { plain, trim, z: 3.8, high: 3.1 });
      shop(kit, front, 0.2, n - 0.05, 3.75, { awning: 1.9, drop: 0.7 });
      // The show window round the corner, with its cornice on two brackets.
      const p = kit.onWall(...side);
      kit.quad(p(0.2, 0.5, 0.03), p(1.5, 0.5, 0.03), p(1.5, 3.35, 0.03), p(0.2, 3.35, 0.03), "plain/black");
      kit.fine(() => {
        for (const x of [0, 1.45]) kit.bar(p, x, x + 0.2, 0, 3.4, 0.1, "plain/brown");
        for (const z of [0.4, 2.65, 3.35]) kit.bar(p, 0, 1.65, z, z + 0.1, 0.09, "plain/brown");
        kit.bar(p, -0.1, 1.8, 3.6, 3.78, 0.3, t);
        painted(kit, "W.D. GRAVES", p(0.3, 0, 0.06).slice(0, 2), p(1.4, 0, 0.06).slice(0, 2), 1.45, 0.24, { ink: "white" });
        painted(kit, "GROCER", p(0.4, 0, 0.06).slice(0, 2), p(1.3, 0, 0.06).slice(0, 2), 1.1, 0.26, { ink: "white" });
      });
      board(kit, side, 1.95, 7.85, 0.6, 4.25, [["W.D. Graves,", 3.15, 0.75, 0.12, 0.9], ["FINE", 2.6, 0.38, 0.42, 0.62], ["GROCER.", 1.5, 0.95, 0.06, 0.95], ["TEL MAIN 1160 – IND. A 7160", 0.82, 0.36, 0.05, 0.96]]);
      board(kit, side, 8.02, 8.95, 3.2, 3.65, [["Pearline", 3.28, 0.26]], { frame: "black" });
      board(kit, side, 8.02, 8.95, 1.75, 3.1, [["HENRY", 2.65, 0.24], ["GEORGE", 2.35, 0.24], ["5c CIGAR", 1.95, 0.2]], { frame: "black" });
      for (const w of [side, front, wall("left")]) course(kit, w, m.high - 0.16, 0.18, 0.16, t);
    },
  },
  XD0002: {
    porch: false, over: 0,
    draw(kit, { m, wall, t }) {
      const front = wall("front"), p = kit.onWall(...front), n = long(front);
      shop(kit, front, 0.1, n - 0.1, 3.4, { awning: 1.8 });
      kit.cornice([front[0], front[1]], m.high - 0.25, { high: 0.35, out: 0.4, skin: "white", style: "bracket", closed: false });
      void p;
    },
  },
  // The cottage at 921 Thomas Street, with a porch along the walk.
  XD0003: { over: 0.45, foot: "boards", hood: false },
  XD0004: {
    porch: false, over: 0.3,
    draw(kit, { m, wall, trim, plain, t }) {
      const front = wall("front"), side = wall("left"), n = long(side), p = kit.onWall(...front);
      kit.wall(...front, m.rise + 0.4, plain, { from: m.high, foot: 0 });
      kit.wall(front[1], front[0], m.rise + 0.4, plain, { from: m.high, foot: 0 });
      kit.fine(() => kit.bar(p, -0.12, long(front) + 0.12, m.high + m.rise + 0.35, m.high + m.rise + 0.6, 0.3, t));
      shop(kit, front, 0.2, long(front) - 0.2, 3.6, { trim });
      // Of the signs on the north wall only the ends of the lines show past the drug store.
      board(kit, side, n - 3.6, n - 0.1, 4.4, 6.6, [["ROCK", 5.6, 0.75, 0.3, 0.97], ["ER", 4.65, 0.75, 0.62, 0.97]]);
    },
  },
  LU0804: {
    porch: false, over: 0.35, hood: true,
    draw(kit, { m, wall, trim, plain, t }) {
      const front = wall("front"), side = wall("left"), n = long(side), p = kit.onWall(...front), l = long(front), top = m.high + m.rise + 0.1;
      // The false front hides the gable.
      kit.wall(...front, top - m.high, plain, { from: m.high, foot: 0 });
      kit.wall(front[1], front[0], top - m.high, plain, { from: m.high, foot: 0 });
      kit.fine(() => {
        kit.bar(p, -0.3, l + 0.3, top - 0.25, top, 0.6, t);
        kit.bar(p, -0.1, l + 0.1, top - 0.62, top - 0.52, 0.1, t);
        for (let k = 0; k < 7; k++) kit.bar(p, 0.1 + (k * (l - 0.35)) / 6, 0.25 + (k * (l - 0.35)) / 6, top - 0.62, top - 0.25, 0.4, t);
      });
      shop(kit, front, 0.15, l - 0.15, 4.6, { trim, awning: 1.8, drop: 1.1 });
      board(kit, side, n - 2.1, n - 0.2, 6.05, 6.75, [["DRUGS", 6.17, 0.46]], { ground: "white", ink: "black" });
    },
  },
  // The shed is of bare upright boards with posters on it.
  LU0833: {
    porch: false, on: "boards", over: 0.3, foot: "boards",
    draw(kit, { wall }) {
      const side = wall("left"), n = long(side), front = wall("front");
      for (const [x, z] of [[n - 2.6, 1.75], [n - 3.5, 1.3], [n - 1.7, 1.3]]) board(kit, side, x - 0.42, x + 0.42, z, z + 0.4, [["CRYSTAL", z + 0.2, 0.15], ["WHITE", z + 0.05, 0.13]], { ground: "white", ink: "black" });
      kit.wall(...front, 1.7, kit.facade({ on: "clapboard", paint: "white", bays: 0 }), { from: 3.2, foot: 0 });
      shop(kit, front, 0.3, long(front) - 0.2, 3.2, { awning: 0 });
    },
  },
  LU0810: {
    porch: false, over: 0.35,
    draw(kit, { m, wall }) {
      shop(kit, wall("front"), 0.3, long(wall("front")) - 0.3, 3.4, { awning: 1.4 });
      kit.gable([m.l, m.f, m.r, m.f + 1.4], m.high + 0.05, 1, { along: "v", over: 0.3, trim: "white" });
    },
  },
};
const house = (id) => measured(jh[id], { belts: [], ...MORE[id] });
register("lake-union-xd0001", house("XD0001"));
register("lake-union-xd0002", house("XD0002"));
register("lake-union-xd0003", house("XD0003"));
register("lake-union-xd0004", house("XD0004"));
register("lake-union-lu0804", house("LU0804"));
register("lake-union-lu0833", house("LU0833"));
register("lake-union-lu0810", house("LU0810"));
