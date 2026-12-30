// The Denny School on Battery Street between Fifth and Sixth, architect Stephen J. Meany,
// opened in 1884, the best of the wooden schools of its time.
//
// denny-school-1884: a square house of two floors over a basement, under a low hipped roof, a
// projection with a pediment on Battery Street and one behind, a belfry with a dome, and at both
// ends a stair house with a porch.
// denny-school: the same with the two wings that John Parkinson added in 1891. They stand off at
// the ends, joined to the old stair houses, with porches in the corners between.
//
// Measured, by seattle/fits/fit_denny_school.py, which solves four photographs from the corner of
// Fifth and Battery together: the heights of the floors, sills, heads, eaves and pediments, the
// places of the windows on the front and on the west side, the belfry, the chimneys, the porches
// on the west and the openings of the basement there. The plan is that of the Sanborn maps of
// 1888 and 1893 where they agree with it to the width of a line. Photographs JD and JF show the
// back from a kilometre and more: a projection like that in front, the same three windows to a wall.
// Guessed: that the east half is the mirror of the west half, the doors behind, the inner sides of
// the wings, the porches behind, and all colours.
import { register } from "./index.js";
import { corners, onto, raised } from "./public-parts.js";

// Metres over the ground floor. The roofs meet the crown of the cornice at EAVE, OVER metres out.
const UP = 4.7, FRIEZE = 10.88, EAVE = 12.1, OVER = 0.9;
const same = { u: (u) => u, v: (v) => v };
const plain = (paint) => "plain/" + paint;

function outfit(kit, paint, trim, foot) {
  const known = new Map(), base = { on: "clapboard", paint, trim, storeys: 2, first: UP, foot: "wall" };
  return {
    trim: plain(trim), paint: trim, body: "clapboard/" + paint, foot, roof: "tinroof/tin",
    // A piece of wall with one group of windows on each floor.
    bay: (low, up) => {
      const key = low + up;
      if (!known.has(key)) known.set(key, kit.facade({ ...base, bays: 1, window: low ? "denny" + low : "none", top: up ? "dennyup" + up : "none", lit: 0.1 }));
      return known.get(key);
    },
    blank: kit.facade({ ...base, bays: 0 }),
  };
}
const SPAN = { one: 1.0, two: 1.86, three: 2.76 };

// ---- windows
// A cap over a window: a small pediment, one cut flat at its top, or a shelf with a raised block.
function hood(kit, p, x, sort, up, skin) {
  const h = SPAN[sort] / 2 + 0.44, y = up ? 9.12 : 4.58, box = sort === "one" && up;
  kit.bar(p, x - h, x + h, y, y + 0.14, 0.34, skin);
  kit.bar(p, x - h + 0.08, x + h - 0.08, y - 0.13, y, 0.2, skin, { top: false });
  for (const s of [-1, 1]) {
    kit.bar(p, x + s * (h - 0.2) - 0.09, x + s * (h - 0.2) + 0.09, y - 0.52, y - 0.13, 0.17, skin, { top: false });
    if (up) kit.bar(p, x + s * (h - 0.2) - 0.06, x + s * (h - 0.2) + 0.06, y - 0.78, y - 0.52, 0.08, skin, { top: false });
  }
  const crown = (row) => {
    kit.plane([p(x - h, y + 0.14, 0.12), p(x + h, y + 0.14, 0.12), ...row.slice(1, -1).reverse().map(([a, b]) => p(x + a, b, 0.12))], skin);
    for (let i = 1; i < row.length; i++) kit.beam(p(x + row[i - 1][0], row[i - 1][1], 0.17), p(x + row[i][0], row[i][1], 0.17), 0.36, 0.1, skin);
  };
  if (box) {
    kit.bar(p, x - 0.42, x + 0.42, y + 0.14, y + 0.44, 0.24, skin);
    kit.bar(p, x - 0.5, x + 0.5, y + 0.44, y + 0.55, 0.34, skin);
  } else if (sort === "one") crown([[-h, y + 0.17], [0, y + 0.48], [h, y + 0.17]]);
  else if (up) {
    crown([[-h, y + 0.17], [-0.42, y + 0.55], [0.42, y + 0.55], [h, y + 0.17]]);
    kit.bar(p, x - 0.4, x + 0.4, y + 0.58, y + 0.76, 0.3, skin);
  } else crown([[-h, y + 0.17], [-h * 0.42, y + 0.5], [h * 0.42, y + 0.5], [h, y + 0.17]]);
}
function sill(kit, p, x, sort, up, skin) {
  const h = SPAN[sort] / 2 + 0.26, y = up ? 6.0 : 1.3;
  kit.bar(p, x - h, x + h, y - 0.13, y, 0.18, skin);
  for (const s of [-1, 1]) kit.bar(p, x + s * (h - 0.14) - 0.07, x + s * (h - 0.14) + 0.07, y - 0.32, y - 0.13, 0.12, skin, { top: false });
}

// A wall of two floors from a to b, which lie along the front or square to it. holes are
// [place, sort below, sort above, hood of the upper one], the place on the axis of the map that
// the wall runs along, with 0 for a floor without a window. on is how the half is mirrored.
function wall(kit, look, on, a, b, holes = [], { boards = [true, true], foot = look.foot, low } = {}) {
  let [p, q] = [a, b].map(([u, v]) => [on.u(u), on.v(v)]);
  if (on.flip) [p, q] = [q, p];
  const along = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) ? 0 : 1, long = Math.abs(q[along] - p[along]), way = Math.sign(q[along] - p[along]);
  const list = holes.map(([at, ...rest]) => [((along ? on.v(at) : on.u(at)) - p[along]) * way, ...rest]).sort((g, h) => g[0] - h[0]);
  const point = (x) => p.map((w, i) => (i === along ? w + way * x : w)), face = onto(kit, p, q);
  const piece = (x0, x1, f) => x1 - x0 > 0.02 && kit.wall(point(x0), point(x1), EAVE, f, { foot: 0 });
  let last = 0;
  for (const [x, below, above] of list) {
    const h = Math.max(SPAN[below] ?? 0, SPAN[above] ?? 0) / 2 + 0.2;
    piece(last, x - h, look.blank);
    piece(x - h, x + h, look.bay(below || "", above || ""));
    last = x + h;
  }
  piece(last, long, look.blank);
  // The basement, down to the ground.
  if (foot) {
    const n = Math.max(1, Math.round(long / 6)), low0 = (x) => Math.min(-0.2, kit.ground(...point(x)) - 0.3);
    for (let i = 0; i < n; i++) {
      const [x, y] = [(i * long) / n, ((i + 1) * long) / n];
      kit.quad([...point(x), low0(x)], [...point(y), low0(y)], [...point(y), 0], [...point(x), 0], foot);
    }
  }
  kit.fine(() => {
    for (const [x, below, above, link] of list) {
      if (below) hood(kit, face, x, below, false, look.trim), sill(kit, face, x, below, false, look.trim);
      if (above) (link ? shift(kit, face, x, look.trim) : hood(kit, face, x, above, true, look.trim)), sill(kit, face, x, above, true, look.trim);
    }
    kit.bar(face, 0, long, -0.06, 0.16, 0.1, look.trim, { ends: false });
    kit.bar(face, 0, long, FRIEZE - 0.1, FRIEZE + 0.02, 0.09, look.trim, { ends: false });
    // Boards at the corners, notched like quoins.
    boards.forEach((is, i) => {
      if (!is) return;
      const x0 = i ? long - 0.32 : 0, y0 = low ?? 0.16;
      kit.bar(face, x0, x0 + 0.32, y0, FRIEZE - 0.1, 0.05, look.trim, { top: false, under: false });
      for (let y = 0.3; y < FRIEZE - 0.4; y += 0.52) kit.bar(face, i ? x0 - 0.05 : x0, i ? x0 + 0.32 : x0 + 0.37, y, y + 0.36, 0.08, look.trim, { top: false, under: false });
    });
  });
  return { p, q, face, long, x: (at) => ((along ? on.v(at) : on.u(at)) - p[along]) * way };
}
// The upper windows of the links have a pediment.
function shift(kit, face, x, skin) {
  hood(kit, (a, b, out) => face(a, b + 4.6, out), x, "one", false, skin);
}

// ---- roofs
// The cornice at the eaves: a frieze, close modillions, a crown, and a scroll at each side of a corner.
function eaves(kit, look, path, { closed = true, scroll = true } = {}) {
  kit.band(path, FRIEZE, 11.44, 0.05, look.trim, { closed, top: false, under: false });
  kit.band(path, 11.44, 11.8, OVER - 0.12, look.trim, { closed, top: false });
  kit.band(path, 11.8, EAVE, OVER - 0.01, look.trim, { closed });
  kit.fine(() => {
    const n = path.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = path[i], b = path[(i + 1) % n], long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = onto(kit, a, b), m = Math.max(1, Math.round(long / 0.5));
      for (let k = 0; k <= m; k++) {
        const x = Math.min(long - 0.09, Math.max(0.09, (k * long) / m));
        kit.bar(p, x - 0.085, x + 0.085, 11.24, 11.44, 0.62, look.trim, { top: false });
      }
      if (scroll && long > 3) for (const x of [0.16, long - 0.16]) for (const [y0, y1, out] of [[10.35, 10.7, 0.16], [10.7, 11.0, 0.32], [11.0, 11.44, 0.68]]) kit.bar(p, x - 0.13, x + 0.13, y0, y1, out, look.trim, { top: false });
    }
  });
}
// A pediment over the wall from a to b, its foot on the crown of the cornice, a round vent in it.
function tympanum(kit, look, a, b, rise) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = onto(kit, a, b), lift = (OVER * rise) / (l / 2);
  kit.plane([p(0, EAVE - 0.05), p(l, EAVE - 0.05), p(l, EAVE + lift), p(l / 2, EAVE + lift + rise), p(0, EAVE + lift)], look.body);
  kit.fine(() => {
    const ring = (r, o, skin) => kit.plane(Array.from({ length: 16 }, (_, i) => p(l / 2 + r * Math.cos((i * Math.PI) / 8), 12.86 + r * Math.sin((i * Math.PI) / 8), o)), skin);
    ring(0.5, 0.05, look.trim);
    ring(0.33, 0.07, plain("black"));
    // Modillions under the slanting cornice, and its bed.
    for (const s of [-1, 1]) {
      const at = (x) => EAVE + lift + rise - (rise * x) / (l / 2);
      kit.beam(p(l / 2 + s * 0.02, at(0) - 0.24, 0.3), p(l / 2 + s * (l / 2 + 0.5), at(l / 2 + 0.5) - 0.24, 0.3), 0.6, 0.16, look.trim);
      for (let x = 0.3; x < l / 2; x += 0.47) kit.bar((a1, b1, o) => p(l / 2 + s * a1, b1, o), x - 0.08, x + 0.08, at(x) - 0.5, at(x) - 0.3, 0.55, look.trim, { top: false });
    }
  });
}
const roofOver = (half, peak) => {
  // The rise from the wall to the ridge, for a roof that is at EAVE where it ends.
  const rise = (peak - EAVE) / (1 + OVER / half);
  return [EAVE + peak - EAVE - rise, rise];
};

// ---- the belfry
function belfry(kit, look, wings) {
  const at = [0.4, -0.1], sq = (h) => corners([at[0] - h, at[1] - h, at[0] + h, at[1] + h]);
  // A square whose corners step in.
  const notched = (h, k = 0.3) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([s, t]) => {
    const o = [[s * h, t * (h - k)], [s * (h - k), t * (h - k)], [s * (h - k), t * h]];
    return (s * t > 0 ? o : o.reverse()).map(([u, v]) => [at[0] + u, at[1] + v]);
  });
  const ring = (path, z0, z1, skin) => path.forEach((a, i) => kit.quad([...a, z0], [...path[(i + 1) % path.length], z0], [...path[(i + 1) % path.length], z1], [...a, z1], skin));
  const slope = (low, z0, high, z1, skin) => low.forEach((a, i) => {
    const j = (i + 1) % low.length;
    kit.quad([...a, z0], [...low[j], z0], [...high[j], z1], [...high[i], z1], skin);
  });
  // The base, with a lattice round it on the deck of the roof before 1891.
  ring(sq(3.05), 14.2, 16.9, look.body);
  if (wings) {
    ring(sq(3.4), 14.2, 15.35, look.body);
    slope(sq(3.55), 15.35, sq(3.05), 15.6, look.trim);
  } else kit.fine(() => {
    const c = sq(3.55);
    c.forEach((a, i) => {
      const b = c[(i + 1) % 4];
      kit.screen([...a, 14.75], [...b, 14.75], 1.2, "lattice", look.paint);
      kit.beam([...a, 15.98], [...b, 15.98], 0.12, 0.1, look.trim);
      kit.post(a, 14.6, 16.1, 0.16, look.trim);
    });
  });
  kit.band(sq(3.05), 17.05, 17.4, 0.4, look.trim, { top: false });
  kit.band(sq(3.05), 17.4, 17.7, 0.52, look.trim);
  slope(sq(3.5), 17.7, sq(2.6), 18.02, "tinroof/tin");
  kit.band(sq(3.05), 16.75, 17.05, 0.06, look.trim, { top: false });
  const stage = notched(2.35);
  ring(notched(2.5), 17.95, 18.35, look.trim);
  kit.flat(notched(2.5), 18.35, look.trim);
  // The stage, with two arched sashes on each side.
  const SILL = 18.55, SPRING = 21.92, HALF = 0.385, TOP = 23.0;
  for (let i = 0; i < 4; i++) {
    const c = sq(2.35), a = c[i], b = c[(i + 1) % 4], p = onto(kit, a, b), mid = 2.35, k = 0.3, l = 4.7;
    // The corner, two narrow faces that look inward.
    for (const [x0, x1, x2] of [[k, mid - 0.72 - HALF, 0], [mid - 0.72 + HALF, mid + 0.72 - HALF, 1], [mid + 0.72 + HALF, l - k, 2]]) {
      kit.quad(p(x0, 18.3), p(x1, 18.3), p(x1, TOP), p(x0, TOP), look.body);
      // What is seen of the thickness of the wall.
      if (x2 !== 0) kit.quad(p(x0, SILL, -0.3), p(x0, SILL), p(x0, SPRING), p(x0, SPRING, -0.3), look.trim);
      if (x2 !== 2) kit.quad(p(x1, SILL), p(x1, SILL, -0.3), p(x1, SPRING, -0.3), p(x1, SPRING), look.trim);
      kit.quad(p(x1, 18.3, -0.3), p(x0, 18.3, -0.3), p(x0, TOP, -0.3), p(x1, TOP, -0.3), plain("slate"));
    }
    kit.quad(p(k, 18.3), p(k, 18.3, -k), p(k, TOP, -k), p(k, TOP), look.body);
    kit.quad(p(l - k, 18.3, -k), p(l - k, 18.3), p(l - k, TOP), p(l - k, TOP, -k), look.body);
    for (const x of [mid - 0.72, mid + 0.72]) {
      kit.quad(p(x - HALF, 18.3), p(x + HALF, 18.3), p(x + HALF, SILL), p(x - HALF, SILL), look.trim);
      // Over the arch, in strips, and the edge of the arch itself.
      const n = 6, g = (j) => [x - HALF * Math.cos((j * Math.PI) / n), SPRING + HALF * Math.sin((j * Math.PI) / n)];
      for (let j = 0; j < n; j++) kit.quad(p(...g(j)), p(...g(j + 1)), p(g(j + 1)[0], TOP), p(g(j)[0], TOP), look.body);
      kit.plane([p(x - HALF, SILL, -0.16), p(x + HALF, SILL, -0.16), ...Array.from({ length: n + 1 }, (_, j) => p(...g(n - j), -0.16))], "glass/black");
      kit.fine(() => {
        kit.arch(a, b, { at: x, foot: SILL, wide: 2 * HALF, high: SPRING + HALF - SILL, thick: 0.14, out: 0.07, skin: look.trim, sides: 8, head: 2 });
        kit.bar(p, x - 0.08, x + 0.08, SPRING + HALF - 0.02, SPRING + HALF + 0.26, 0.13, look.trim);
        for (const s of [-1, 1]) kit.bar(p, x + s * (HALF + 0.07) - 0.07, x + s * (HALF + 0.07) + 0.07, SILL, SPRING, 0.05, look.trim, { top: false, under: false });
        // A meeting rail and a bar on the glass.
        kit.beam(p(x - HALF, 20.3, -0.12), p(x + HALF, 20.3, -0.12), 0.05, 0.07, look.trim, { ends: false });
        kit.beam(p(x, SILL, -0.12), p(x, SPRING + HALF, -0.12), 0.03, 0.03, look.trim, { ends: false });
        kit.bar(p, x - HALF - 0.14, x + HALF + 0.14, SILL - 0.1, SILL, 0.14, look.trim);
      });
    }
    kit.fine(() => {
      // Pilasters with a round boss, and panels below the sills.
      for (const x of [k + 0.16, mid, l - k - 0.16]) {
        kit.bar(p, x - 0.13, x + 0.13, 18.4, 22.55, 0.08, look.trim, { under: false });
        kit.bar(p, x - 0.18, x + 0.18, 22.4, 22.6, 0.13, look.trim);
        kit.plane(Array.from({ length: 10 }, (_, j) => p(x + 0.09 * Math.cos((j * Math.PI) / 5), 22.1 + 0.09 * Math.sin((j * Math.PI) / 5), 0.1)), look.body);
      }
    });
    // A small pediment on the cornice.
    kit.plane([p(mid - 1.15, 23.72, 0.55), p(mid + 1.15, 23.72, 0.55), p(mid, 24.42, 0.55)], look.trim);
    for (const s of [-1, 1]) kit.quad(p(mid, 24.46, 0.72), p(mid + s * 1.25, 23.7, 0.72), p(mid + s * 1.25, 23.7, -0.1), p(mid, 24.46, -0.1), "slateroof/slateroof");
  }
  kit.flat(sq(2.1), TOP, look.trim);
  kit.band(stage, 22.6, 22.95, 0.08, look.trim, { top: false });
  kit.band(sq(2.35), 22.95, 23.35, 0.5, look.trim, { top: false });
  kit.band(sq(2.35), 23.35, 23.72, 0.73, look.trim);
  kit.fine(() => {
    for (const [h, z, out] of [[3.05, 16.85, 0.36], [2.35, 22.72, 0.46]]) sq(h).forEach((a, i) => {
      const p = onto(kit, a, sq(h)[(i + 1) % 4]), m = Math.round((2 * h) / 0.44);
      for (let k = 0; k <= m; k++) {
        const x = Math.min(2 * h - 0.08, Math.max(0.08, (k * 2 * h) / m));
        kit.bar(p, x - 0.075, x + 0.075, z, z + 0.22, out, look.trim, { top: false });
      }
    });
  });
  ring(sq(2.42), 23.72, 24.2, look.trim);
  // A dome of slate with four sides, and an eared round light in each.
  const rows = [[2.5, 24.2], [2.42, 24.9], [2.22, 25.7], [1.9, 26.5], [1.46, 27.2], [0.92, 27.75], [0.8, 27.82]];
  for (let k = 1; k < rows.length; k++) slope(sq(rows[k - 1][0]), rows[k - 1][1], sq(rows[k][0]), rows[k][1], "slateroof/slateroof");
  kit.flat(sq(0.8), 27.82, "tinroof/tin");
  kit.fine(() => {
    for (let i = 0; i < 4; i++) {
      const c = sq(2.42), a = c[i], b = c[(i + 1) % 4], p = onto(kit, a, b), m = 2.42;
      const disc = (r, y, o, skin) => kit.plane(Array.from({ length: 14 }, (_, w) => p(m + r * Math.cos((w * Math.PI) / 7), y + r * Math.sin((w * Math.PI) / 7), o)), skin);
      kit.bar(p, m - 0.62, m + 0.62, 25.1, 25.3, 0.12, look.trim);
      disc(0.6, 25.85, 0.1, look.trim);
      disc(0.4, 25.85, 0.13, plain("black"));
      kit.arch(a, b, { at: m, foot: 25.25, wide: 1.0, high: 1.12, thick: 0.16, out: 0.16, skin: look.trim, sides: 10, head: 2 });
      for (const s of [-1, 1]) kit.bar(p, m + s * 0.68 - 0.1, m + s * 0.68 + 0.1, 25.3, 25.72, 0.14, look.trim);
      // Ribs up the edges.
      for (let k = 1; k < rows.length - 1; k++) kit.beam([...sq(rows[k - 1][0])[i], rows[k - 1][1]], [...sq(rows[k][0])[i], rows[k][1]], 0.14, 0.14, plain("slateroof"), { ends: false });
    }
    const c = sq(0.8);
    c.forEach((a, i) => kit.screen([...a, 27.82], [...c[(i + 1) % 4], 27.82], 0.5, "cresting", "iron"));
    for (const a of c) kit.finial(a, 27.8, 0.95, "iron");
  });
  // Warner’s picture has a pole on it, that of 1884 none, and none is left with the wings.
  if (!wings) kit.during(1888, 1893.5, () => {
    kit.beam([...at, 27.7], [...at, 38.5], 0.14, 0.14, "plain/white", { ends: false });
    kit.fine(() => kit.lathe(at, [[0.02, 38.4], [0.15, 38.55], [0.15, 38.7], [0.02, 38.85]], { sides: 8, skin: "plain/gold" }));
  });
}

// ---- the old house
const MAIN = [-16.3, -13.9, 16.4, 13.4], CROSS = [-5.55, -16.3, 5.65, 16.2];
// The four ways to lay a quarter: as it stands on the south-west, and mirrored in u or v.
const mirrored = (du, dv) => ({ u: du === undefined ? same.u : (u) => du - u, v: dv === undefined ? same.v : (v) => dv - v, flip: (du === undefined) !== (dv === undefined) });
const quarters = (du, dv) => [mirrored(), mirrored(du), mirrored(undefined, dv), mirrored(du, dv)];

function lights(kit, p, list, { y = -1.18, wide = 0.55, high = 0.6, trim, arch = true }) {
  for (const x of list) {
    const h = wide / 2, top = arch ? [[h, high * 0.8], [h * 0.5, high * 0.96], [0, high], [-h * 0.5, high * 0.96], [-h, high * 0.8]] : [[h, high], [-h, high]];
    kit.plane([p(x - h, y, 0.025), p(x + h, y, 0.025), ...top.map(([a, b]) => p(x + a, y + b, 0.025))], "plain/black");
    kit.fine(() => {
      kit.bar(p, x - h - 0.06, x - h, y, y + high * 0.85, 0.05, trim, { top: false, under: false });
      kit.bar(p, x + h, x + h + 0.06, y, y + high * 0.85, 0.05, trim, { top: false, under: false });
      kit.bar(p, x - h - 0.08, x + h + 0.08, y - 0.07, y, 0.09, trim);
      kit.bar(p, x - 0.02, x + 0.02, y, y + high * 0.9, 0.045, trim, { top: false, under: false });
    });
  }
}
// A door with an arched light over it, two leaves with panels.
function door(kit, a, b, p, x, { foot = 0, wide = 1.62, high = 4.05, trim, leaf = "brown", cap = true }) {
  const h = wide / 2, spring = high - h, arc = Array.from({ length: 9 }, (_, i) => [h * Math.cos((i * Math.PI) / 8), spring + h * Math.sin((i * Math.PI) / 8)]);
  kit.plane([p(x - h, foot + 0.02, 0.03), p(x + h, foot + 0.02, 0.03), ...arc.map(([u, y]) => p(x + u, foot + y, 0.03))], plain(leaf));
  kit.fine(() => {
    kit.plane(arc.map(([u, y]) => p(x + u * 0.86, foot + (y - spring) * 0.86 + spring + 0.04, 0.05)), "glass/slate");
    for (let i = 1; i < 6; i++) kit.beam(p(x, foot + spring, 0.06), p(x - h * 0.86 * Math.cos((i * Math.PI) / 6), foot + spring + h * 0.86 * Math.sin((i * Math.PI) / 6), 0.06), 0.03, 0.05, trim, { ends: false });
    kit.bar(p, x - h, x + h, foot + spring - 0.12, foot + spring + 0.02, 0.07, trim);
    kit.bar(p, x - 0.03, x + 0.03, foot + 0.05, foot + spring - 0.12, 0.07, plain("black"));
    for (const s of [-1, 1]) for (const [y0, y1] of [[0.25, 1.05], [1.25, spring - 0.3]]) kit.bar(p, x + s * h * 0.5 - h * 0.32, x + s * h * 0.5 + h * 0.32, foot + y0, foot + y1, 0.06, plain(leaf));
    kit.arch(a, b, { at: x, foot, wide, high, thick: 0.17, out: 0.12, skin: trim, sides: 10, head: 2 });
    for (const s of [-1, 1]) kit.bar(p, x + s * (h + 0.085) - 0.085, x + s * (h + 0.085) + 0.085, foot, foot + spring, 0.12, trim, { top: false });
  });
  if (cap) kit.fine(() => {
    const w = h + 0.5, y = foot + high + 0.42;
    kit.bar(p, x - w, x + w, y, y + 0.14, 0.4, trim);
    for (const s of [-1, 1]) {
      kit.bar(p, x + s * (w - 0.2) - 0.1, x + s * (w - 0.2) + 0.1, y - 0.6, y, 0.2, trim, { top: false });
      kit.beam(p(x + s * w, y + 0.18, 0.2), p(x, y + 0.52, 0.2), 0.42, 0.11, trim);
    }
  });
}
function treads(kit, p, h, top, n, rise, tread) {
  for (let i = 0; i <= n; i++) {
    const z = top - i * rise, x = (i - 1) * tread;
    if (i) kit.quad(p(x, -h, z), p(x, h, z), p(x + tread + 0.03, h, z), p(x + tread + 0.03, -h, z), "deck/plank");
    kit.quad(p(i * tread, -h, z - rise), p(i * tread, h, z - rise), p(i * tread, h, z), p(i * tread, -h, z), "boards/weathered");
  }
}
// A flight straight out from a wall, between cheeks of boards with a pale cap.
function flight(kit, at, way, wide, look, top = 0) {
  const RISE = 0.18, TREAD = 0.3, p = (d, side, z) => [at[0] + way[0] * d - way[1] * side, at[1] + way[1] * d + way[0] * side, z], h = wide / 2;
  let n = 1;
  while (n < 40 && top - RISE * (n + 1) > kit.ground(...p(TREAD * (n + 1), 0)) + 0.05) n++;
  const run = n * TREAD;
  // From afar it is one slope.
  kit.quad(p(0, -h, top - RISE - 0.03), p(0, h, top - RISE - 0.03), p(run, h, top - RISE * (n + 1) - 0.03), p(run, -h, top - RISE * (n + 1) - 0.03), "deck/plank");
  kit.fine(() => treads(kit, p, h, top, n, RISE, TREAD));
  kit.fine(() => {
    const s = [-way[1], way[0]], low = top - RISE * n;
    for (const k of [-1, 1]) {
      const q = (d, z) => [at[0] + way[0] * d + s[0] * k * (wide / 2 + 0.12), at[1] + way[1] * d + s[1] * k * (wide / 2 + 0.12), z];
      kit.beam(q(0.55, top + 0.42), q(run + 0.35, low + 0.42), 0.34, 0.12, look.trim);
      kit.beam(q(0, top + 0.42), q(0.55, top + 0.42), 0.34, 0.12, look.trim);
      for (const o of [-0.12, 0.12]) {
        const w = (d, z) => [at[0] + way[0] * d + s[0] * (k * (wide / 2 + 0.12) + o), at[1] + way[1] * d + s[1] * (k * (wide / 2 + 0.12) + o), z];
        kit.plane([w(0, low - 0.3), w(run + 0.35, low - 0.3), w(run + 0.35, low + 0.4), w(0.55, top + 0.4), w(0, top + 0.4)], look.body);
      }
      kit.quad(q(run + 0.35, low - 0.3).map((c, i) => c - (i < 2 ? s[i] * 0.12 : 0)), q(run + 0.35, low - 0.3).map((c, i) => c + (i < 2 ? s[i] * 0.12 : 0)), q(run + 0.35, low + 0.4).map((c, i) => c + (i < 2 ? s[i] * 0.12 : 0)), q(run + 0.35, low + 0.4).map((c, i) => c - (i < 2 ? s[i] * 0.12 : 0)), look.body);
    }
  });
}

function house(kit, look, wings) {
  for (const on of quarters(0.1, -0.5)) {
    const back = on.v(0) !== 0, on2 = back ? { ...on, v: (v) => -0.1 - v } : on;
    // The front, from the west corner to the projection. With the wings its last window is a door.
    const f = wall(kit, look, on, [-16.3, -13.9], [-5.55, -13.9], [[-13.97, "one", "one"], [-10.72, "three", "three"], [-7.43 + (wings ? 0.42 : 0), wings ? 0 : "one", "one"]], { boards: on.flip ? [false, true] : [true, false] });
    if (look.foot) lights(kit, f.face, [-11.68, -10.54, -9.4].map(f.x), { trim: look.trim });
    if (wings) {
      const at = [on.u(-6.98), on.v(-13.9)], way = [0, back ? 1 : -1];
      door(kit, f.p, f.q, f.face, f.x(-6.98), { trim: look.trim });
      flight(kit, at, way, 1.9, look);
      kit.solid(at[0] - 1.2, Math.min(at[1], at[1] + way[1] * 2.6), at[0] + 1.2, Math.max(at[1], at[1] + way[1] * 2.6));
    }
    // The side, up to the stair house.
    const s = wall(kit, look, on, [-16.3, -4.9], [-16.3, -13.9], [[-11.55, "one", "one"], [-8.94, "two", "two"], [-6.26, "one", "one"]], { boards: on.flip ? [true, false] : [false, true] });
    if (!wings) lights(kit, s.face, [-6.3, -7.3].map(s.x), { trim: look.trim, wide: 0.8 });
    // The return of the projection, one window on a floor.
    wall(kit, look, on2, [-5.55, back ? -13.8 : -13.9], [-5.55, -16.3], [[-15.2, "one", "one"]], { boards: on.flip ? [true, false] : [false, true] });
    if (!on.flip === !back) {
      const c = wall(kit, look, { u: (u) => u, v: on2.v, flip: back }, [-5.55, -16.3], [5.65, -16.3], [[-3.2, "one", "one"], [0.19, "three", "three"], [3.57, "one", "one"]]);
      lights(kit, c.face, [-0.68, 0.4, 1.46].map(c.x), { trim: look.trim });
    }
  }
  const [z, rise] = roofOver(5.6, 14.55), q = corners(CROSS);
  // The hip rises to a deck round the belfry.
  const half = (MAIN[3] - MAIN[1]) / 2, slope = (14.7 - EAVE) / (10.1 + OVER);
  kit.hip(MAIN, EAVE + OVER * slope, half * slope, { over: OVER, skin: look.roof, trim: look.paint, deck: 1 - 10.1 / half, deep: 0.05 });
  kit.gable(CROSS, z, rise, { along: "v", over: OVER, ends: [OVER, OVER], skin: look.roof, trim: look.paint, deep: 0.05 });
  tympanum(kit, look, q[0], q[1], rise);
  tympanum(kit, look, q[2], q[3], rise);
  // One cornice round the outline of the main block and its projections, open where the ends join.
  const [l, f, r, b] = MAIN, [cl, cf, cr, cb] = CROSS;
  eaves(kit, look, [[l, -4.9], [l, f], [cl, f], [cl, cf], [cr, cf], [cr, f], [r, f], [r, -4.9]], { closed: false });
  eaves(kit, look, [[r, 4.4], [r, b], [cr, b], [cr, cb], [cl, cb], [cl, b], [l, b], [l, 4.4]], { closed: false });
  belfry(kit, look, wings);
}

// ---- before 1891: the stair houses and their porches
function stairs(kit, look, s) {
  const on = s < 0 ? mirrored() : mirrored(0.1), u = on.u, r = s < 0 ? [-24, -4.9, -16.3, 4.4] : [u(-16.3), -4.9, u(-24), 4.4], mid = -0.25;
  wall(kit, look, on, [-24, -4.9], [-16.3, -4.9], [], { boards: on.flip ? [false, true] : [true, false] });
  wall(kit, look, on, [-16.3, 4.4], [-24, 4.4], [], { boards: on.flip ? [true, false] : [false, true] });
  const e = wall(kit, look, on, [-24, 4.4], [-24, -4.9], [[mid, 0, "two"]]);
  const [z, rise] = roofOver(4.65, 14.35);
  kit.gable(r, z, rise, { along: "u", over: OVER, ends: s < 0 ? [OVER, 1.5] : [1.5, OVER], skin: look.roof, trim: look.paint, deep: 0.05 });
  tympanum(kit, look, e.p, e.q, rise);
  eaves(kit, look, [[-16.3, 4.4], [-24, 4.4], [-24, -4.9], [-16.3, -4.9]].map(([x, v]) => [u(x), v])[on.flip ? "reverse" : "slice"](), { closed: false });
  for (const x of [mid - 1.05, mid + 1.05]) door(kit, e.p, e.q, e.face, e.x(x), { trim: look.trim, wide: 1.5, high: 3.1, cap: false });
  // The porch: three posts at each outer corner on one pedestal, a deep entablature, a balcony.
  const far = -26.75, [v0, v1] = [mid - 2.85, mid + 2.85], box = (a, b, z0, z1, skin, o) => kit.box([Math.min(u(a[0]), u(b[0])), a[1], z0], [Math.max(u(a[0]), u(b[0])), b[1], z1], skin, o);
  const path = [[-24, v0], [far, v0], [far, v1], [-24, v1]].map(([x, v]) => [u(x), v]);
  const rim = on.flip ? path : [...path].reverse();
  kit.solid(Math.min(u(far), u(-24)), v0, Math.max(u(far), u(-24)), v1);
  const low = Math.min(kit.ground(u(far), v0), kit.ground(u(far), v1)) - 0.3;
  box([far, v0], [-24, v1], low, -0.02, look.foot);
  kit.flat([[far, v0], [-24, v0], [-24, v1], [far, v1]].map(([x, v]) => [u(x), v]), 0, "deck/plank");
  box([far, v0], [-24, v1], 3.4, 4.1, look.trim, { under: true });
  kit.band(rim, 4.1, 4.5, 0.42, look.trim, { closed: false });
  kit.flat(path, 4.5, "tinroof/tin");
  const posts = [[far + 0.22, v0 + 0.22], [far + 0.22, v0 + 0.74], [far + 0.74, v0 + 0.22], [far + 0.22, v1 - 0.22], [far + 0.22, v1 - 0.74], [far + 0.74, v1 - 0.22], [-24.18, v0 + 0.22], [-24.18, v1 - 0.22]];
  for (const [x, v] of posts) kit.post([u(x), v], 0.9, 3.4, 0.2, look.trim);
  for (const g of [v0, v1 - 0.96]) box([far, g], [far + 0.96, g + 0.96], 0, 0.85, look.trim);
  kit.fine(() => {
    for (const [x, v] of posts) for (const [z0, z1, w] of [[0.85, 1.05, 0.32], [3.12, 3.4, 0.32]]) kit.post([u(x), v], z0, z1, w, look.trim);
    for (let i = 0; i < 3; i++) {
      const a = rim[i], b = rim[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = onto(kit, a, b), m = Math.round(l / 0.4);
      for (let k = 0; k <= m; k++) kit.bar(p, Math.max(0.08, Math.min(l - 0.08, (k * l) / m)) - 0.07, Math.max(0.08, Math.min(l - 0.08, (k * l) / m)) + 0.07, 3.9, 4.1, 0.32, look.trim, { top: false });
      // The balcony: a rail of turned balusters between posts with caps.
      kit.screen([...a, 4.62], [...b, 4.62], 0.72, "spindles", look.paint);
      kit.beam([...a, 5.38], [...b, 5.38], 0.16, 0.1, look.trim);
      kit.beam([...a, 4.6], [...b, 4.6], 0.14, 0.1, look.trim);
      for (const x of i === 1 ? [0.12, l / 2, l - 0.12] : [0.12]) kit.bar((g, y, o) => p(g, y, o - 0.12), x - 0.14, x + 0.14, 4.5, 5.6, 0.26, look.trim);
      if (i !== 1) kit.screen([...a, 0.05], [...b, 0.05], 0.8, "spindles", look.paint);
    }
    // The opening between the posts closes with a flat arch.
    kit.arch(rim[1], rim[2], { at: 2.85, foot: 0, wide: 3.5, high: 3.3, thick: 0.22, out: 0.02, skin: look.trim, sides: 8, head: 1 });
  });
  flight(kit, [u(far), mid], [s, 0], 3.2, look);
  kit.chimney([u(-12.5), mid], 13, 15.8, { wide: 1.45, deep: 0.8 });
}

// ---- from 1891: the wings, the links and the porches between
// The steps through the wall of planks at Fifth and Battery, and the hydrant at the kerb. The
// wall itself and the yard behind it are in data/later/ground/yards-denny-school.json.
function corner(kit) {
  const at = [-35.4, -35.1], c = 0.57, s = 0.82, p = (d, side, z) => [at[0] - c * d + s * side, at[1] - s * d - c * side, z];
  const top = -2.55, n = 5, low = Math.min(top - 0.5, kit.ground(...p(1.9, 0))), rise = (top - low) / n;
  kit.quad(p(0, -1.55, top - 0.03), p(0, 1.55, top - 0.03), p(1.6, 1.55, low + 0.02), p(1.6, -1.55, low + 0.02), "deck/plank");
  kit.fine(() => {
    kit.quad(p(-1.2, -1.55, top), p(-1.2, 1.55, top), p(0.02, 1.55, top), p(0.02, -1.55, top), "deck/plank");
    treads(kit, p, 1.55, top, n - 1, rise, 0.4);
    const h = [-39.1, -42.4], z = kit.ground(...h);
    kit.lathe(h, [[0.17, z], [0.17, z + 0.06], [0.11, z + 0.08], [0.11, z + 0.6], [0.15, z + 0.62], [0.15, z + 0.68], [0.1, z + 0.78], [0.03, z + 0.85]], { sides: 8, skin: "plain/barn" });
    for (const way of [[0.2, 0], [0, -0.2]]) kit.beam([h[0] - way[0], h[1] - way[1], z + 0.5], [h[0] + way[0], h[1] + way[1], z + 0.5], 0.11, 0.11, "plain/barn");
  });
}
const WING = [-38.1, -13.7, -27.9, 13.2];
function wing(kit, look, s) {
  const middle = -0.25, on = s < 0 ? mirrored() : mirrored(1.1), [l, f, r, b] = WING, u = on.u;
  const rect = [Math.min(u(l), u(r)), f, Math.max(u(l), u(r)), b];
  // Towards Fifth the ground falls away and the basement is a storey of brick.
  const low = s < 0 ? "brick/darkbrick" : look.foot, ends = [[-36.3, "one", "one"], [-33.1, "three", "three"], [-29.9, "one", "one"]];
  wall(kit, look, on, [l, f], [r, f], ends);
  wall(kit, look, on, [r, b], [l, b], ends);
  const side = wall(kit, look, on, [l, b], [l, f], [[-11.2, "one", "one"], [-7.9, "three", "three"], [-4.7, "one", "one"], [0, "two", "two"], [4.7, "one", "one"], [7.9, "three", "three"], [11.2, "one", "one"]].map(([v, ...w]) => [v + middle, ...w]), { foot: low });
  // The side towards the old house has no window in front, by LC and LD, and one behind, by JD.
  wall(kit, look, on, [r, f], [r, -4.9], [], { boards: on.flip ? [false, true] : [true, false] });
  wall(kit, look, on, [r, 4.4], [r, b], [[11.2 + middle, "one", "one"]], { boards: on.flip ? [true, false] : [false, true] });
  const [z, rise] = roofOver(5.1, 14.57);
  kit.gable(rect, z, rise, { along: "v", over: OVER, ends: [OVER, OVER], skin: look.roof, trim: look.paint, deep: 0.05 });
  // The pediment on the long side runs back into the ridge.
  const gate = [middle - 5.1, middle + 5.1], reach = s < 0 ? [rect[0], gate[0], rect[0] + 5.1, gate[1]] : [rect[2] - 5.1, gate[0], rect[2], gate[1]];
  kit.gable(reach, z, rise, { along: "u", over: OVER, ends: s < 0 ? [OVER, 0] : [0, OVER], skin: look.roof, trim: look.paint, deep: 0.05 });
  const c = corners(rect);
  tympanum(kit, look, c[0], c[1], rise);
  tympanum(kit, look, c[2], c[3], rise);
  tympanum(kit, look, [u(l), s < 0 ? gate[1] : gate[0]], [u(l), s < 0 ? gate[0] : gate[1]], rise);
  eaves(kit, look, c);
  if (s < 0) {
    // The openings of the basement, all with small arched heads, as the picture of about 1902 has them.
    const at = side.x, o = { trim: look.trim };
    lights(kit, side.face, [11.56, 9.12, 8.21, 7.3, 4.8, 2.65, -2.45, -4.75].map(at), { ...o, y: -2.5, wide: 0.8, high: 1.4 });
    lights(kit, side.face, [-6.95, -7.6, -8.4, -9.05].map(at), { ...o, y: -2.5, wide: 0.5, high: 1.4 });
    const low0 = (v) => Math.max(v > 0 ? -4.7 : -4.15, kit.ground(l - 0.6, v) + 0.05);
    for (const v of [0.22, -11.25]) door(kit, side.p, side.q, side.face, at(v), { foot: low0(v), wide: v > 0 ? 1.7 : 1.4, high: (v > 0 ? -0.8 : -1.15) - low0(v), trim: look.trim, cap: false });
  } else lights(kit, side.face, [-7.0, -7.9, -8.8, 7.0, 7.9, 8.8].map((v) => side.x(v + middle)), { trim: look.trim });
  // A broad stack with panels in it. That of the east wing is lower and stands on the ridge.
  if (s > 0) return kit.chimney([33.4, -4], 13.4, 15.75, { wide: 2.9, deep: 0.9 });
  const [cu, cv] = [u(-32.6), -2.5];
  kit.chimney([cu, cv], 13.4, 18.6, { wide: 2.9, deep: 0.9 });
  kit.fine(() => {
    for (const [v, k] of [[cv - 0.45, 1], [cv + 0.45, -1]]) {
      const p = onto(kit, [cu - k * 1.45, v], [cu + k * 1.45, v]);
      for (let i = 0; i <= 5; i++) kit.bar(p, 0.02 + i * 0.52, 0.28 + i * 0.52, 15.2, 18.05, 0.07, "brick/darkbrick");
    }
  });
}
function link(kit, look, s) {
  const on = s < 0 ? mirrored() : mirrored(0.1), u = on.u, end = s < 0 ? -27.9 : 0.1 - 29.0, r = [Math.min(u(end), u(-16.3)), -4.9, Math.max(u(end), u(-16.3)), 4.4];
  const [z, rise] = roofOver(4.65, 14.35);
  kit.gable(r, z, rise, { along: "u", over: OVER, ends: [1.6, 1.6], skin: look.roof, trim: look.paint, deep: 0.05 });
  for (const half of [on, s < 0 ? mirrored(undefined, -0.5) : mirrored(0.1, -0.5)]) {
    const back = half.v(0) !== 0, w = wall(kit, look, half, [end, -4.9], [-16.3, -4.9], [[-24.2, 0, "one", true], [-22.03, "one", "one", true], [-19.8, "one", "one", true]], { boards: [false, false] });
    door(kit, w.p, w.q, w.face, w.x(-25.2), { trim: look.trim, wide: 1.6, high: 3.3, cap: false });
    eaves(kit, look, [w.p, w.q], { closed: false, scroll: false });
    // The porch in the corner: four posts on pedestals, a rail between, a flat roof with a parapet.
    const edge = half.v(-8), wallV = half.v(-4.9), o = back ? 1 : -1, x0 = r[0], x1 = r[2], FLOOR = -0.22;
    const [a, b] = back ? [[x1, edge], [x0, edge]] : [[x0, edge], [x1, edge]], q = onto(kit, a, b), l = x1 - x0;
    kit.solid(x0, Math.min(edge, wallV), x1, Math.max(edge, wallV));
    kit.flat(corners([x0, Math.min(edge, wallV), x1, Math.max(edge, wallV)]), FLOOR, "deck/plank");
    const under = Math.min(kit.ground(...a), kit.ground(...b)) - 0.3;
    kit.quad([...a, under], [...b, under], [...b, FLOOR], [...a, FLOOR], look.foot);
    kit.box([x0, Math.min(edge, wallV), 3.45], [x1, Math.max(edge, wallV), 4.12], look.trim, { under: true, top: false });
    kit.bar(q, 0, l, 4.12, 4.42, 0.42, look.trim, { ends: false });
    kit.flat(corners([x0, Math.min(edge, wallV), x1, Math.max(edge, wallV)]), 4.42, "tinroof/tin");
    kit.bar((g, y, k) => q(g, y, k - 0.1), 0, l, 4.42, 4.98, 0.12, look.trim, { ends: false });
    const posts = [-23.6, -21.4, -19.2, -17.0].map((g) => u(g));
    for (const g of posts) kit.post([g, edge - o * 0.16], 0.6, 3.45, 0.19, look.trim);
    kit.fine(() => {
      for (const g of posts) {
        for (const [z0, z1, t] of [[FLOOR, 0.62, 0.36], [0.62, 0.74, 0.44], [3.18, 3.45, 0.3]]) kit.post([g, edge - o * 0.16], z0, z1, t, look.trim);
      }
      for (let i = 1; i < 4; i++) {
        const g = [posts[i - 1], edge - o * 0.16], h = [posts[i], edge - o * 0.16];
        kit.screen([...g, FLOOR + 0.12], [...h, FLOOR + 0.12], 0.62, "rail", look.paint);
        kit.beam([...g, 0.58], [...h, 0.58], 0.12, 0.09, look.trim);
      }
      const m = Math.round(l / 0.42);
      for (let k = 0; k <= m; k++) kit.bar(q, Math.max(0.08, Math.min(l - 0.08, (k * l) / m)) - 0.07, Math.max(0.08, Math.min(l - 0.08, (k * l) / m)) + 0.07, 3.92, 4.12, 0.32, look.trim, { top: false });
      for (const g of [...posts, u(end) - Math.sign(u(end)) * 0.15]) kit.box([g - 0.13, edge - 0.14, 4.42], [g + 0.13, edge + 0.14, 5.12], look.trim);
      kit.beam([...a, 5.02], [...b, 5.02], 0.2, 0.09, look.trim);
    });
    flight(kit, [u((end - 23.8) / 2 - 0.05), edge], [0, o], 3.0, look, FLOOR);
    // The way down to the cellar: a sloping hatch against the wall of the old house.
    kit.fine(() => {
      const c = Math.min(u(-16.3), u(-18.2)), d = Math.max(u(-16.3), u(-18.2)), g = kit.ground((c + d) / 2, edge + o * 1.2);
      kit.box([c, Math.min(edge, edge + o * 2.4), g - 0.2], [d, Math.max(edge, edge + o * 2.4), g + 0.55], look.foot, { top: false });
      kit.plane([[c, edge, g + 1.25], [d, edge, g + 1.25], [d, edge + o * 2.5, g + 0.55], [c, edge + o * 2.5, g + 0.55]], "boards/weathered");
      for (const x of [c, d]) kit.plane([[x, edge, g + 0.5], [x, edge + o * 2.4, g + 0.5], [x, edge, g + 1.22]], look.foot);
    });
  }
  kit.chimney([u(-12.5), -0.25], 13, 15.8, { wide: 1.45, deep: 0.8 });
}

register("denny-school-1884", (raw) => raised(raw, 1.55, [0, -19], [[-16, -14], [16.5, -14], [16.5, 13.5], [-16, 13.5]], (kit) => {
  const look = outfit(kit, "white", "white", "clapboard/brown");
  house(kit, look, false);
  for (const s of [-1, 1]) stairs(kit, look, s);
}));

register("denny-school", (raw) => raised(raw, 1.55, [0, -19], [[-28, -14], [28.5, -14], [16.5, 13.5], [-16, 13.5]], (kit) => {
  const look = outfit(kit, "cream", "tan", "clapboard/brown");
  house(kit, look, true);
  for (const s of [-1, 1]) wing(kit, look, s), link(kit, look, s);
  corner(kit);
}));
