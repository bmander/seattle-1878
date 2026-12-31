// Denny Hall of the State University, by Charles W. Saunders. The corner stone was laid on
// 4 July 1894 and the classes began in September 1895. It was called the Administration
// Building, and it held the whole university.
//
// Three sheets of the architect are left, dated 19 April 1894: the front, the back and the
// west end (UW Libraries, ac 1300, 1298 and 1297). All lengths here are pixels of the scan of
// the front, 4897 wide. Those of the other two are brought to them, the back by 1.06 and the
// west end by 1.15. SHEET in ../styles.js makes metres of them. u counts from the middle of
// the front, v from the front wall of the two ends, z from the main floor.
//
// How far the parts stand out, which the front cannot tell, is off the west end and off the
// photographs (seattle/fits/fit_denny_hall_uw.py). Where the building departs from the sheets
// the photographs count: the big chimneys are narrower, there are no small arcades under the
// middle windows, the clock is a wreath, and the wing has no chimneys.
//
// Guessed: the carving, which is only hinted at, the inside of the porch, the colours. The
// pictures show pale stone and pale brick, dark sashes, a dark lantern of wood.
import { register } from "./index.js";
import { SHEET } from "../styles.js";
import { round } from "../build.js";
import { raised } from "./public-parts.js";

const stone = "brick/canvas", base = "ashlar/canvas", cones = "slateroof/slate", pale = "plain/canvas", slates = "slateroof/slateroof", lead = "tinroof/tin", dark = "plain/brown", wood = "boards/brown", gutter = "plain/iron";
const BACK = 1172, DEEP = 1222, END = 1494, MIDDLE = 586; // the links, the corner parts, half the front, the ridge
const WING = [462, 2764], GROUND = -137, SECOND = 315, EAVE = 606;
const CENTRE = -165, RECESS = -150, TURRET = { u: 671, v: -99, r: 183 }, APSE = { u: 1786, v: 583, r: 352 };
const roofAt = (inside) => 634 + 0.964 * inside; // over a point so far inside the wall

const P = (u, v, z) => (z === undefined ? [u * SHEET, (v - MIDDLE) * SHEET] : [u * SHEET, (v - MIDDLE) * SHEET, z * SHEET]);
const m = (n) => n * SHEET;
const bow = (c, r, from, to) => { // points of a round front, degrees from the way the front looks
  const row = [];
  for (const a of [].concat(from, to)) row.push([c.u + r * Math.sin((a * Math.PI) / 180), c.v - r * Math.cos((a * Math.PI) / 180)]);
  return row;
};
const arcs = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);

// The kit in the pixels of the sheet.
function sheet(kit) {
  const face = (q) => kit.facade({ on: "brick", paint: "canvas", trim: "canvas", foot: "wall", lit: 0.04, bays: 0, window: "none", ...q });
  const plane = (points, skin) => kit.plane(points.map((p) => P(...p)), skin);
  const box = (a, b, skin, options) => kit.box(P(...a), P(...b), skin, options);
  const way = (path) => path.map((p) => P(...p));
  const band = (path, z0, z1, out, skin = pale, options = {}) => kit.band(way(path), m(z0), m(z1), m(out), skin, { closed: false, ...options });
  const wall = (a, b, z0, z1, q, options = {}) => kit.wall(P(...a), P(...b), m(z1 - z0), face(q), { from: m(z0), foot: 0, ...options });
  // The basement goes down into the ground.
  const low = (a, b, style = "none") => {
    const [p, r] = [P(...a), P(...b)], foot = [p, r].map((e) => Math.min(0, kit.ground(...e) - m(GROUND)) - 0.4);
    kit.wall(p, r, m(-GROUND), face({ on: "ashlar", bays: style === "none" ? 0 : 1, window: style, top: style }), { from: m(GROUND), foot });
  };
  // A wall of the basement and two floors. windows: [middle from a, basement, ground floor, upper floor, width of its piece].
  const front = (a, b, windows, { top = EAVE, base = true, lower = true } = {}) => {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), on = (x) => [a[0] + ((b[0] - a[0]) * x) / long, a[1] + ((b[1] - a[1]) * x) / long];
    const piece = (x0, x1, [, cellar = "none", first = "none", second = "none"]) => {
      if (x1 - x0 < 2) return;
      const [p, q] = [on(x0), on(x1)], none = first === "none" && second === "none";
      if (base) low(p, q, cellar);
      if (top <= SECOND + 60) return wall(p, q, 0, top, { bays: first === "none" ? 0 : 1, window: first, top: first });
      if (lower) wall(p, q, 0, top, { bays: none ? 0 : 1, storeys: 2, first: m(SECOND), window: first, top: second });
      else wall(p, q, SECOND, top, { bays: second === "none" ? 0 : 1, window: second, top: second });
    };
    let x = 0;
    for (const w of windows) {
      const half = (w[4] ?? 124) / 2;
      piece(x, w[0] - half, []);
      piece(Math.max(0, w[0] - half), Math.min(long, w[0] + half), w);
      x = w[0] + half;
    }
    piece(x, long, []);
  };
  // Rings of points one over the other, [[half along u, half along v, z], …].
  const loft = ([u, v], rows, skin) => {
    const ring = ([a, b, z]) => [[u - a, v - b, z], [u + a, v - b, z], [u + a, v + b, z], [u - a, v + b, z]];
    for (let i = 1; i < rows.length; i++)
      for (let k = 0; k < 4; k++) {
        const [p, q] = [ring(rows[i - 1]), ring(rows[i])], j = (k + 1) % 4;
        plane(rows[i][0] < 1 && rows[i][1] < 1 ? [p[k], p[j], q[j]] : [p[k], p[j], q[j], q[k]], skin);
      }
  };
  const turned = (u, v, rows, skin, sides = 8, turn) => kit.lathe(P(u, v), rows.map(([r, z]) => [m(r), m(z)]), { sides, skin, turn });
  const at = (u, v, turn, draw) => kit.at({ at: P(u, v), turn }, () => kit.at({ at: [0, m(MIDDLE)] }, draw));
  // A flight down to the ground from the edge at v, `half` to each side of u, its cheeks beyond it.
  const flight = (u, v, half, { rise = 8.8, run = 17.5, cheek = 0, ends = false, rail = false } = {}) => {
    const g = (y) => kit.ground(...P(u, y)) / SHEET;
    let n = 1;
    while (n < 30 && -n * rise > g(v - (n - 1) * run) + rise * 0.6) n++;
    kit.fine(() => {
      for (let i = 0; i < n; i++) {
        const [y, z] = [v - i * run, -i * rise];
        plane([[u - half, y, z - rise], [u + half, y, z - rise], [u + half, y, z], [u - half, y, z]], stone);
        if (i < n - 1) plane([[u - half, y - run, z - rise], [u + half, y - run, z - rise], [u + half, y, z - rise], [u - half, y, z - rise]], pale);
      }
    });
    const end = v - n * run, foot = Math.min(g(v), g(end)) - 25;
    plane([[u - half, end, -n * rise - 4], [u + half, end, -n * rise - 4], [u + half, v, -6], [u - half, v, -6]], pale);
    if (cheek)
      for (const s of [-1, 1]) {
        const [a, b] = [half, half + cheek].map((x) => u + s * x), [l, r] = [Math.min(a, b), Math.max(a, b)], z0 = 6, z1 = -n * rise + 22;
        plane([[l, v, foot], [l, end, foot], [l, end, z1], [l, v, z0]], stone);
        plane([[r, end, foot], [r, v, foot], [r, v, z0], [r, end, z1]], stone);
        plane([[l, end, foot], [r, end, foot], [r, end, z1], [l, end, z1]], stone);
        plane([[l - 4, end, z1], [r + 4, end, z1], [r + 4, v, z0], [l - 4, v, z0]], pale);
        if (ends) {
          box([l - 5, end - 34, foot], [r + 5, end, z1 + 6], stone);
          kit.fine(() => box([l - 10, end - 39, z1 + 6], [r + 10, end + 5, z1 + 16], pale, { under: true }));
        }
        if (rail) kit.fine(() => kit.beam(P(u + s * half, v, 60), P(u + s * half, end, z1 + 40), 0.05, 0.05, gutter));
      }
  };
  return { kit, face, plane, box, band, wall, low, front, loft, turned, at, flight, way };
}

// ---- walls
const HALL = ["hallbase", "hallarch", "hallflat"];

function ends(s) {
  s.front([-END, 0], [-854, 0], [[167, ...HALL], [328, ...HALL], [488, ...HALL]]);
  s.front([854, 0], [END, 0], [[152, ...HALL], [312, ...HALL], [473, ...HALL]]);
  // The two short sides. The low wings hide the middle of the ground floor.
  const [a, b] = [APSE.v - APSE.r, APSE.v + APSE.r];
  for (const g of [1, -1]) {
    const run = (v0, v1, list, options) => {
      const long = v1 - v0;
      if (g > 0) s.front([END, v0], [END, v1], list, options);
      else s.front([-END, v1], [-END, v0], list.map(([x, ...w]) => [long - x, ...w]).reverse(), options);
    };
    run(0, a, [[145, ...HALL]]);
    run(a, b, [[589 - a, "none", "none", "hallsmall", 134]], { base: false, lower: false });
    run(b, DEEP, [[1019 - b, ...HALL]]);
  }
}

function turrets(s) {
  const { kit } = s, cuts = [-90, -76, -62, -25, -19, 19, 25, 62, 76, 90];
  for (const g of [-1, 1]) {
    const c = { u: g * TURRET.u, v: TURRET.v }, path = bow(c, TURRET.r, cuts, []);
    for (let i = 1; i < cuts.length; i++) {
      const long = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      s.front(path[i - 1], path[i], cuts[i] - cuts[i - 1] > 30 ? [[long / 2, ...HALL, long]] : []);
    }
    const out = c.u + g * TURRET.r;
    s.front(...(g < 0 ? [[out, 0], [out, c.v]] : [[out, c.v], [out, 0]]), []);
    kit.solid(m(c.u - TURRET.r), m(c.v - TURRET.r - MIDDLE), m(c.u + TURRET.r), m(-MIDDLE));
    // The roof: a drum of lead, a cone, a tip.
    s.turned(c.u, c.v, [[205, EAVE], [190, EAVE + 8], [188, 640]], gutter, 24);
    s.turned(c.u, c.v, [[193, 640], [158, 672], [40, 966]], cones, 24);
    s.turned(c.u, c.v, [[43, 964], [5, 1068]], lead, 12);
    kit.fine(() => s.turned(c.u, c.v, [[6, 1060], [11, 1068], [11, 1072], [4, 1078], [2, 1100], [1, 1200]], gutter, 6));
  }
}

// The middle: a porch of three arches, three wide windows over it, and three gables.
function middle(s) {
  const { kit } = s, W = 394, back = -25, thick = 55, r = 85, spring = 166, crown = 74, bays = [-239.5, 0, 239.5];
  const arch = (x) => spring + crown * Math.sqrt(Math.max(0, 1 - (x / r) ** 2));
  s.wall([-W, CENTRE], [W, CENTRE], 303, EAVE, { bays: 0 });
  // The three windows on their own pieces, a hair before the plain wall.
  for (const u of bays) s.wall([u - 104, CENTRE - 0.6], [u + 104, CENTRE - 0.6], SECOND, EAVE, { bays: 1, window: "hallthree", top: "hallthree" });
  for (const g of [-1, 1]) {
    const slit = [[g < 0 ? 57 : 44, "hallcellar", "hallslit", "hallslithigh", 80]], a = [g < 0 ? -495 : W, RECESS], b = [g < 0 ? -W : 495, RECESS];
    s.front(a, b, slit);
    s.front(...(g < 0 ? [[-W, RECESS], [-W, CENTRE]] : [[W, CENTRE], [W, RECESS]]), []);
  }
  // The wall round the arches, in upright strips.
  const steps = arcs(-90, 90, 14).map((a) => r * Math.sin((a * Math.PI) / 180));
  let x = -W;
  for (const u of bays) {
    s.wall([x, CENTRE], [u - r, CENTRE], 0, 303, {});
    for (let i = 1; i < steps.length; i++) {
      const [p, q] = [steps[i - 1], steps[i]], [zp, zq] = [arch(p), arch(q)];
      s.plane([[u + p, CENTRE, zp], [u + q, CENTRE, zq], [u + q, CENTRE, 303], [u + p, CENTRE, 303]], pale);
      s.plane([[u + p, CENTRE + thick, zp], [u + q, CENTRE + thick, zq], [u + q, CENTRE, zq], [u + p, CENTRE, zp]], pale);
    }
    s.plane([[u - r, CENTRE, 0], [u - r, CENTRE + thick, 0], [u - r, CENTRE + thick, spring], [u - r, CENTRE, spring]], pale);
    s.plane([[u + r, CENTRE + thick, 0], [u + r, CENTRE, 0], [u + r, CENTRE, spring], [u + r, CENTRE + thick, spring]], pale);
    x = u + r;
  }
  s.wall([x, CENTRE], [W, CENTRE], 0, 303, {});
  s.low([-W, CENTRE], [W, CENTRE]);
  // Behind them the porch, its floor and ceiling, and three openings with round heads.
  const shade = { porch: true, paint: "granite" }, inside = "plain/granite";
  s.plane([[-W, CENTRE, 0], [W, CENTRE, 0], [W, back, 0], [-W, back, 0]], inside);
  s.plane([[-W, back, 262], [W, back, 262], [W, CENTRE + thick, 262], [-W, CENTRE + thick, 262]], "deck/tin");
  for (const u of bays) s.wall([u - 119.7, back], [u + 119.7, back], 0, 262, { ...shade, bays: 1, window: u ? "hallporch" : "halldoor", top: u ? "hallporch" : "halldoor" });
  s.wall([-W, back], [-359, back], 0, 262, shade);
  s.wall([359, back], [W, back], 0, 262, shade);
  s.plane([[-W + 6, CENTRE + thick, 0], [-W + 6, back, 0], [-W + 6, back, 262], [-W + 6, CENTRE + thick, 262]], "brick/granite");
  s.plane([[W - 6, back, 0], [W - 6, CENTRE + thick, 0], [W - 6, CENTRE + thick, 262], [W - 6, back, 262]], "brick/granite");
  // The backs of the piers.
  x = -W;
  for (const u of [...bays, null]) {
    const to = u === null ? W : u - r;
    s.plane([[to, CENTRE + thick, 0], [x, CENTRE + thick, 0], [x, CENTRE + thick, 262], [to, CENTRE + thick, 262]], pale);
    x = u + r;
  }
  kit.solid(m(-W), m(CENTRE - MIDDLE), m(W), m(-MIDDLE));
  kit.fine(() => {
    // The two leaves of the door: wood below the glass.
    s.box([-66, back - 3, 0], [66, back, 52], dark);
    for (const u of [-33, 33]) for (const w of [-14, 14]) s.box([u + w - 10, back - 5, 12], [u + w + 10, back - 3, 42], wood);
    // The piers have a plinth, a sunk field and a capital of leaves, and rings lie round the arches.
    const p = kit.onWall(P(-W, CENTRE), P(W, CENTRE)), bar = (u0, u1, z0, z1, out, skin = pale) => kit.bar(p, m(u0 + W), m(u1 + W), m(z0), m(z1), m(out), skin);
    for (const [u0, u1] of [[-W, -bays[2] - r], [-bays[2] + r, -r], [r, bays[2] - r], [bays[2] + r, W]]) {
      bar(u0, u1, 0, 30, 8);
      bar(u0, u1, 30, 36, 5);
      bar(u0 + 2, u1 - 2, 135, 158, 5);
      bar(u0 - (u0 > -W ? 6 : 0), u1 + (u1 < W ? 6 : 0), 158, 166, 11);
      for (let k = 0; k < 6; k++) {
        const u = u0 + 8 + (k * (u1 - u0 - 16)) / 5;
        for (const [z, o] of [[139, 8], [148, 9]]) bar(u - 4, u + 4, z, z + 7, o);
      }
      for (const [a, b, c, d] of [[u0 + 9, u1 - 9, 126, 130], [u0 + 9, u1 - 9, 42, 46], [u0 + 9, u0 + 12, 46, 126], [u1 - 12, u1 - 9, 46, 126]]) bar(a, b, c, d, 2);
    }
    for (const u of bays) {
      for (const [r0, r1, out] of [[r, r + 9, 4], [r + 9, 113, 2], [113, 120, 7]])
        for (let i = 0; i < 18; i++) {
          const [a, b] = [i, i + 1].map((k) => (Math.PI * k) / 18), q = (t, d, o) => p(m(u - d * Math.cos(t) + W), m(spring + (d - r + (r + (crown - r) * Math.sin(t))) * Math.sin(t)), m(o));
          kit.quad(q(b, r0, out), q(a, r0, out), q(a, r1, out), q(b, r1, out), stone);
          kit.quad(q(b, r1, out), q(a, r1, out), q(a, r1, 0), q(b, r1, 0), pale);
        }
    }
  });
  gables(s, W);
  s.flight(0, CENTRE - 9, 338, { rise: 9.33, run: 18, cheek: 58, ends: true });
  kit.solid(m(-W), m(-455 - MIDDLE), m(-338), m(CENTRE - MIDDLE));
  kit.solid(m(338), m(-455 - MIDDLE), m(W), m(CENTRE - MIDDLE));
}

// A wall that stands free, with a stepped top. top: [u, z] from left to right.
function slab(s, u0, u1, v, z0, high, top, thick, look, close = [true, true]) {
  const { kit } = s, order = [...top].reverse().map(([u, z]) => [m(u - u0), m(z - z0)]);
  kit.wall(P(u0, v), P(u1, v), m(high), s.face({ bays: 1, ...look }), { from: m(z0), foot: 0, top: order, relief: false });
  kit.wall(P(u1, v + thick), P(u0, v + thick), m(high), s.face({}), { from: m(z0), foot: 0, top: top.map(([u, z]) => [m(u1 - u), m(z - z0)]), relief: false });
  for (let i = 1; i < top.length; i++) {
    const [a, b] = [top[i - 1], top[i]];
    s.plane([[a[0], v - 5, a[1] + 4], [b[0], v - 5, b[1] + 4], [b[0], v + thick, b[1] + 4], [a[0], v + thick, a[1] + 4]], pale);
    kit.fine(() => s.plane([[a[0], v - 5, a[1] - 7], [b[0], v - 5, b[1] - 7], [b[0], v - 5, b[1] + 4], [a[0], v - 5, a[1] + 4]], pale));
  }
  if (close[0]) s.plane([[u0, v + thick, z0], [u0, v, z0], [u0, v, top[0][1]], [u0, v + thick, top[0][1]]], stone);
  if (close[1]) s.plane([[u1, v, z0], [u1, v + thick, z0], [u1, v + thick, top.at(-1)[1]], [u1, v, top.at(-1)[1]]], stone);
}

// Shafts before a gable, with a ball on each, and the ball on a gable.
const ball = (s, u, v, z, r = 12, foot = 24) => s.turned(u, v, [[7, z - foot], [7, z - 6], [12, z - 4], [12, z], [5, z + 2], [r * 0.75, z + 3 + r * 0.35], [r, z + 3 + r], [r * 0.7, z + 3 + r * 1.7], [0, z + 3 + 2 * r]], pale, 8);
function shaft(s, u, v, z0, z1, top, r = 13) {
  s.turned(u, v, [[3, z0 - 18], [r, z0], [r, z0 + 4], [r * 0.8, z0 + 8], [r * 0.8, z1 - 60], [r * 1.15, z1 - 58], [r * 1.15, z1 - 52], [r * 0.8, z1 - 50], [r * 0.8, z1], [r * 1.3, z1 + 3], [r * 1.3, z1 + 9], [r * 0.6, z1 + 12]], pale, 8);
  ball(s, u, v, top - 24, 11, top - z1 - 30);
}
// A half round field of carving under a ring of stones, on a wall in a frame whose v = 0 is the wall.
function lunette(s, u, v, z, r, ring, wreath) {
  const { kit } = s, p = kit.onWall(P(u - r, v), P(u + r, v), m(z)), n = 12;
  const q = (i, d, o) => p(m(r - d * Math.cos((Math.PI * i) / n)), m(d * Math.sin((Math.PI * i) / n)), m(o));
  for (let i = 0; i < n; i++) {
    for (const [r0, r1, out] of [[r, r + 7, 5], [r + 7, ring - 6, 2], [ring - 6, ring, 8]]) {
      kit.quad(q(i + 1, r0, out), q(i, r0, out), q(i, r1, out), q(i + 1, r1, out), stone);
      kit.quad(q(i + 1, r1, out), q(i, r1, out), q(i, r1, 0), q(i + 1, r1, 0), pale);
    }
    kit.plane([p(m(r), 0, m(1)), q(i + 1, r, 1), q(i, r, 1)].reverse(), "plain/sandstone");
  }
  // Leaves either side of a wreath or a shield.
  const disc = (d, o, skin) => kit.plane(Array.from({ length: 12 }, (_, i) => p(m(r + d * Math.cos((i * Math.PI) / 6)), m(r * 0.45 + d * Math.sin((i * Math.PI) / 6)), m(o))), skin);
  disc(wreath, 5, pale);
  disc(wreath * 0.72, 5.5, "plain/sandstone");
  disc(wreath * 0.5, 7, pale);
  for (const g of [-1, 1]) for (const [x, y, w, h] of [[0.52, 0.12, 0.2, 0.1], [0.68, 0.2, 0.12, 0.16], [0.5, 0.34, 0.1, 0.22], [0.42, 0.62, 0.12, 0.1]])
    kit.bar(p, m(r + g * x * r - (w * r) / 2), m(r + g * x * r + (w * r) / 2), m(y * r), m((y + h) * r), m(4), pale);
}

function gables(s, W) {
  const { kit } = s, v = CENTRE, thick = 42, peak = (u, half, low, cap, top) => [[u - half, low], [u - cap, top - 36], [u - cap, top], [u + cap, top], [u + cap, top - 36], [u + half, low]];
  const side = { window: "hallgable", top: "hallgable" };
  slab(s, -W, -144, v, EAVE, 200, [[-W, 896], [-348, 896], [-348, 861], ...peak(-248, 91, 861, 22, 981), [-144, 861]], thick, side, [true, false]);
  slab(s, -144, 144, v, EAVE, 230, [[-144, 886], [-133, 886], [-45, 1008], [-45, 1062], [-24, 1070], [-18, 1090], [0, 1097], [18, 1090], [24, 1070], [45, 1062], [45, 1008], [133, 886], [144, 886]], thick, { window: "hallgablethree", top: "hallgablethree" }, [false, false]);
  slab(s, 144, W, v, EAVE, 200, [[144, 861], ...peak(248, 91, 861, 22, 981), [348, 861], [348, 896], [W, 896]], thick, side, [false, true]);
  kit.fine(() => {
    for (const u of [-352, -144, 144, 352]) shaft(s, u, v - 9, 612, 905, 958);
    ball(s, 0, v + 10, 1124, 13, 28);
    for (const u of [-248, 248]) ball(s, u, v + 10, 1026, 12, 46), lunette(s, u, v, 773, 56, 103, 20);
    lunette(s, 0, v, 786, 95, 146, 40);
    for (const [u, z] of [[-248, 884], [0, 940], [248, 884]]) ball(s, u, v - 6, z, 9, 8);
    for (const [u, w] of [[-248, 66], [0, 104], [248, 66]]) s.box([u - w, v - 9, EAVE + 20], [u + w, v, EAVE + 28], pale, { under: true });
  });
  // The roofs behind: one ridge in the middle and a lower one at each side.
  const f = v + thick;
  for (const g of [-1, 1]) {
    const flip = (points) => s.plane((g > 0 ? points : [...points].reverse()).map(([u, y, z]) => [g * u, y, z]), slates);
    flip([[0, 412, 1031], [0, f, 1031], [200, f, 831], [200, 204, 831]]);
    flip([[200, 204, 831], [200, f, 831], [248, f, 878], [248, 253, 878]]);
    flip([[248, 253, 878], [248, f, 878], [410, f, 726], [410, 95, 726]]);
    const cheek = [[W, f, EAVE], [W, 100, EAVE + 6], [W, 105, 735], [W, f, 735]];
    s.plane((g > 0 ? cheek : [...cheek].reverse()).map(([u, y, z]) => [g * u, y, z]), "tinroof/tin");
    // The low slope between the gables and the turret.
    flip([[W, RECESS - 22, EAVE + 7], [TURRET.u, RECESS - 22, EAVE + 7], [TURRET.u, 60, 692], [W, 60, 692]]);
  }
}

// The two low round ends. The museum and the library lay there. The west one has a door
// to the front and only small lights high up.
function apse(s, g) {
  const { kit } = s, west = g < 0, c = { u: g * APSE.u, v: APSE.v }, [a, b] = [APSE.v - APSE.r, APSE.v + APSE.r], T = 363;
  const flat = (x0, x1, v, list) => s.front([x0, v], [x1, v], list, { top: T });
  const full = ["hallapselow", "hallapse"], high = ["hallapselow", "hallapsehigh"], long = APSE.u - END;
  if (west) {
    flat(-APSE.u, -END, a, [[long - 223, ...high], [long - 64, "none", "hallside"]]);
    flat(-END, -APSE.u, b, [[98, ...full], [232, ...high]]);
    s.flight(-1558, a - 4, 48, { cheek: 22, ends: false });
    kit.solid(m(-1640), m(a - 260 - MIDDLE), m(-END), m(a - MIDDLE));
  } else {
    flat(END, APSE.u, a, [[62, "hallcellar", "none"], [223, ...full]]);
    flat(APSE.u, END, b, [[long - 223, ...full], [long - 64, "hallapselow", "none"]]);
  }
  const cuts = [-90, -83, -67, -59, -43, -35, -19, -8, 8, 19, 35, 43, 59, 67, 83, 90].map((t) => t + g * 90), path = bow(c, APSE.r, cuts, []);
  for (let i = 1; i < cuts.length; i++) {
    const w = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]), window = cuts[i] - cuts[i - 1] === 16;
    s.front(path[i - 1], path[i], window ? [[w / 2, ...(west ? high : full), w]] : [], { top: T });
  }
  const rim = [...(west ? [[-END, b]] : [[END, a]]), ...bow(c, APSE.r, arcs(-90, 90, 24).map((t) => t + g * 90), []), ...(west ? [[-END, a]] : [[END, b]])];
  s.band(rim, 303, 319, 18);
  s.band(rim, 353, 366, 8);
  kit.fine(() => {
    s.band(rim, 56, 64, 6);
    s.band(rim, -3, 24, 9);
    s.band(rim, 319, 325, 10);
    if (west) for (const t of cuts.slice(1).map((e, i) => (e - cuts[i] === 16 ? (e + cuts[i]) / 2 : null)).filter((e) => e !== null)) {
      // The sunk fields under the small lights.
      const [p, q] = bow(c, APSE.r, [t - 6.3, t + 6.3], []), on = kit.onWall(P(...p), P(...q)), w = Math.hypot(p[0] - q[0], p[1] - q[1]);
      for (const [x0, x1, z0, z1] of [[0, w, 64, 70], [0, w, 162, 168], [0, 5, 70, 162], [w - 5, w, 70, 162]]) kit.bar(on, m(x0), m(x1), m(z0), m(z1), m(3), pale);
    }
  });
  // A flat roof of tin behind the rim, and on it a low roof of glass.
  kit.flat(s.way(rim), m(352), lead);
  const eaves = bow(c, 262, arcs(-90, 90, 8).map((t) => t + g * 90), []).map((p) => [...p, 372]), top = [c.u, c.v, 456], wall = [g * END, c.v, 456];
  const [p0, p1] = [eaves[0], eaves.at(-1)];
  for (let i = 1; i < eaves.length; i++) s.plane([eaves[i - 1], eaves[i], top], i === (west ? eaves.length - 1 : 1) ? "glass/black" : lead);
  s.plane([[g * END, p0[1], 372], p0, top, wall], west ? lead : "glass/black");
  s.plane([p1, [g * END, p1[1], 372], wall, top], west ? "glass/black" : lead);
  s.band([[g * END, p0[1]], ...eaves.map(([u, v]) => [u, v]), [g * END, p1[1]]], 350, 373, 2, dark, { under: false });
  kit.fine(() => {
    for (const e of eaves) kit.beam(P(...e), P(...top), 0.06, 0.05, dark);
    for (let k = 0; k < 6; k++) for (const y of [p0, p1]) {
      const u = g * (END + (k * (APSE.u - END)) / 6);
      kit.beam(P(u, y[1], 374), P(u, c.v, 457), 0.06, 0.05, dark);
    }
  });
  kit.solid(m(Math.min(g * END, g * (APSE.u + APSE.r))), m(a - MIDDLE), m(Math.max(g * END, g * (APSE.u + APSE.r))), m(b - MIDDLE));
}

// The back: two corner parts, the links between them and the wing of the assembly hall.
function back(s) {
  const { kit } = s, [w, end] = WING;
  s.front([END, DEEP], [899, DEEP], [[145, ...HALL], [303, ...HALL], [459, ...HALL]]);
  s.front([-899, DEEP], [-END, DEEP], [[136, ...HALL], [292, ...HALL], [450, ...HALL]]);
  s.front([899, DEEP], [899, BACK], []);
  s.front([-899, BACK], [-899, DEEP], []);
  s.front([899, BACK], [w, BACK], [[109, ...HALL], [271, ...HALL], [391, "none", "hallslit", "none", 60]]);
  s.front([-w, BACK], [-899, BACK], [[46, "none", "hallslit", "none", 60], [166, ...HALL], [328, ...HALL]]);
  const long = end - BACK, row = [[60, "none", "hallside", "hallflat", 118], ...[373, 547, 725, 904, 1086, 1404].map((x) => [x, ...HALL])];
  s.front([w, BACK], [w, end], row);
  s.front([-w, end], [-w, BACK], row.map(([x, ...q]) => [long - x, ...q]).reverse());
  s.front([w, end], [-w, end], [[w - 205, ...HALL], [w, ...HALL], [w + 205, ...HALL]]);
  kit.solid(m(-w), m(BACK - MIDDLE), m(w), m(end - MIDDLE));
  for (const g of [-1, 1]) {
    kit.solid(m(g > 0 ? 899 : -END), m(BACK - MIDDLE), m(g > 0 ? END : -899), m(DEEP - MIDDLE));
    s.at(g * (w + 4), BACK + 60, g * 90, () => s.flight(0, 0, 44, { cheek: 16 }));
  }
}

// ---- courses. The low ones stop at the porch and at the doors of the wing.
function courses(s) {
  const { kit } = s, [w, end] = WING, ring = (g) => bow({ u: g * TURRET.u, v: TURRET.v }, TURRET.r, arcs(-90, 90, 16), []);
  const near = (g) => ring(g).filter(([u, v]) => v < RECESS || Math.abs(u) > TURRET.u);
  const right = [[394, RECESS], ...near(1), [854, 0], [END, 0], [END, DEEP], [899, DEEP], [899, BACK], [w, BACK]];
  const left = right.map(([u, v]) => [-u, v]).reverse(), door = BACK + 118;
  const lows = [right, [[w, door], [w, end], [-w, end], [-w, door]], left];
  const whole = [[-394, CENTRE], [394, CENTRE], ...right, [w, end], [-w, end], ...left];
  s.band(whole, 303, 319, 18, pale, { closed: true });
  s.band(whole, 592, EAVE, 21, pale, { closed: true });
  s.band(whole, EAVE, 613, 23, gutter, { closed: true });
  kit.fine(() => {
    for (const path of lows) {
      s.band(path, -3, 24, 9);
      s.band(path, 56, 64, 6);
    }
    s.band(whole, 319, 326, 9, pale, { closed: true, under: false });
    s.band(whole, 353, 362, 6, pale, { closed: true });
    s.band(whole, 583, 592, 12, pale, { closed: true });
    // Small round arches on corbels under the eave of the middle and the turrets.
    for (const g of [-1, 1]) {
      const c = { u: g * TURRET.u, v: TURRET.v }, face = near(g).map(([u, v]) => [c.u + (u - c.u) * 1.0, v]);
      s.band(face, 568, 583, 8);
      for (let i = 0; i < 22; i++) {
        const t = ((-88 + i * 8.2) * Math.PI) / 180, p = [c.u + TURRET.r * Math.sin(t), c.v - TURRET.r * Math.cos(t)];
        if (p[1] < RECESS || Math.abs(p[0]) > TURRET.u) s.at(p[0], p[1], (t * 180) / Math.PI, () => s.box([-7, -8, 545], [7, 2, 568], pale, { under: true, top: false }));
      }
    }
    s.band([[-394, CENTRE], [394, CENTRE]], 568, 583, 8);
    for (let u = -385; u < 390; u += 26.5) s.box([u - 7, CENTRE - 8, 545], [u + 7, CENTRE, 568], pale, { under: true, top: false });
    // Pipes.
    for (const [a, b, x] of [[[END, 0], [END, DEEP], 252], [[END, 0], [END, DEEP], 902], [[w, BACK], [w, end], 217], [[w, BACK], [w, end], 1245], [[854, 0], [END, 0], 8]])
      for (const g of [1, -1]) {
        const on = g > 0 ? kit.onWall(P(...a), P(...b)) : kit.onWall(P(-b[0], b[1]), P(-a[0], a[1])), long = Math.hypot(b[0] - a[0], b[1] - a[1]), at = m(g > 0 ? x : long - x);
        const low = Math.abs(a[0]) === END ? 366 : GROUND + 6;
        kit.bar(on, at - 0.055, at + 0.055, m(low), m(562), 0.13, gutter);
        kit.bar(on, at - 0.13, at + 0.13, m(562), m(585), 0.22, gutter);
        for (const z of [low + 20, 340, 480]) kit.bar(on, at - 0.12, at + 0.12, m(z), m(z) + 0.06, 0.15, gutter);
      }
  });
}

// ---- roofs
function roofs(s) {
  const o = 22, z = roofAt(-o), F = -o, B = BACK + o, E = END + o, half = (B - F) / 2, R = E - half, top = roofAt(MIDDLE);
  const [w, end] = WING;
  s.plane([[-E, F, z], [E, F, z], [R, MIDDLE, top], [-R, MIDDLE, top]], slates);
  s.plane([[E, B, z], [-E, B, z], [-R, MIDDLE, top], [R, MIDDLE, top]], slates);
  const inner = 899 - o, mid = (E + inner) / 2, h = (E - inner) / 2, peak = z + 0.964 * h, D = DEEP + o;
  const W = w + o, V = end + o, ridge = z + 0.964 * W;
  for (const g of [1, -1]) {
    const turn = (points) => s.plane((g > 0 ? points : [...points].reverse()).map(([u, v, y]) => [g * u, v, y]), slates);
    turn([[E, F, z], [E, B, z], [R, MIDDLE, top]]);
    turn([[E, B, z], [E, D, z], [mid, D - h, peak], [mid, B - h, peak]]);
    turn([[E, D, z], [inner, D, z], [mid, D - h, peak]]);
    turn([[inner, D, z], [inner, B, z], [mid, B - h, peak], [mid, D - h, peak]]);
    turn([[W, B, z], [W, V, z], [0, V - W, ridge], [0, B - W, ridge]]);
  }
  s.plane([[W, V, z], [-W, V, z], [0, V - W, ridge]], slates);
  s.kit.fine(() => {
    const cap = (a, b) => s.kit.beam(P(...a), P(...b), 0.2, 0.12, lead);
    cap([-R, MIDDLE, top], [R, MIDDLE, top]);
    cap([0, B - W, ridge], [0, V - W, ridge]);
    for (const g of [-1, 1]) {
      cap([g * E, F, z], [g * R, MIDDLE, top]);
      cap([g * E, D, z], [g * mid, D - h, peak]);
      cap([g * W, V, z], [0, V - W, ridge]);
    }
  });
  // Lights in the roof, as frames a little over the slates: at both ends beside the chimneys and in front.
  const light = (points) => {
    s.plane(points, "glass/black");
    const n = points.length;
    s.kit.fine(() => points.forEach((p, i) => s.kit.beam(P(...p), P(...points[(i + 1) % n]), 0.14, 0.2, dark)));
  };
  for (const g of [-1, 1]) {
    for (const [v0, v1] of [[271, 405], [770, 906]]) {
      const q = [[v0, 160], [v1, 160], [v1, 245], [v0, 245]].map(([v, d]) => [g * (END - d), v, roofAt(d) + 7]);
      light(g > 0 ? q : q.reverse());
    }
    // The large one in front lies half behind the turret. It stands up on a frame of its own.
    const [a, b] = g > 0 ? [585, 742] : [-742, -585], [low, high] = [[231, roofAt(231)], [379, roofAt(379)]], up = 16;
    light([[a, low[0], low[1] + up], [b, low[0], low[1] + up], [b, high[0], high[1] + up], [a, high[0], high[1] + up]]);
    s.plane([[a, low[0], low[1]], [b, low[0], low[1]], [b, low[0], low[1] + up], [a, low[0], low[1] + up]], dark);
    s.plane([[b, low[0], low[1]], [b, high[0], high[1]], [b, high[0], high[1] + up], [b, low[0], low[1] + up]], dark);
    s.plane([[a, high[0], high[1]], [a, low[0], low[1]], [a, low[0], low[1] + up], [a, high[0], high[1] + up]], dark);
  }
}

// A dormer of wood under a pointed roof, looking to the front, or a wide one looking back.
function pointed(s, u, wide, style, { reach = 160, apex = 946 } = {}) {
  const { kit } = s, h = wide / 2, top = 779;
  s.wall([u - h, 0], [u + h, 0], 640, top, { on: "boards", paint: "brown", trim: "brown", bays: 1, window: style, top: style });
  s.plane([[u - h, 0, 610], [u + h, 0, 610], [u + h, 0, 640], [u - h, 0, 640]], dark);
  s.plane([[u + h, 0, 615], [u + h, reach, top], [u + h, 0, top]], wood);
  s.plane([[u - h, reach, top], [u - h, 0, 615], [u - h, 0, top]], wood);
  const o = h + 25, d = reach / 2 + 25;
  s.loft([u, reach / 2 - 10], [[o, d, top], [o * 0.66, d * 0.62, top + 42], [0, 0, apex]], slates);
  s.plane([[u - o, reach / 2 - 10 + d, top], [u + o, reach / 2 - 10 + d, top], [u + o, reach / 2 - 10 - d, top], [u - o, reach / 2 - 10 - d, top]], wood);
  kit.fine(() => {
    s.turned(u, reach / 2 - 10, [[7, apex - 14], [11, apex], [5, apex + 6], [8, apex + 14], [3, apex + 20], [1, apex + 84]], gutter, 6);
    for (const g of [-1, 1]) s.box([u + g * (h - 6) - 6, -7, 640], [u + g * (h - 6) + 6, 0, top], dark);
    s.box([u - h - 6, -10, 632], [u + h + 6, 0, 641], dark, { under: true });
  });
}

// A dormer of stone with a stepped gable, in a frame where v = 0 is the wall.
function gothic(s) {
  const { kit } = s, thick = 30, reach = 230;
  slab(s, -112, 112, -6, EAVE, 200, [[-112, 612], [-94, 650], [-88, 700], [-88, 812], [-70, 812], [-22, 868], [-22, 903], [22, 903], [22, 868], [70, 812], [88, 812], [88, 700], [94, 650], [112, 612]], thick, { window: "halldormer", top: "halldormer" });
  // The roof behind it runs into the big one.
  const v = thick - 6, at = (z) => (z - 634) / 0.964;
  s.plane([[0, at(866), 866], [0, v, 866], [82, v, 788], [82, at(788), 788]], slates);
  s.plane([[0, v, 866], [0, at(866), 866], [-82, at(788), 788], [-82, v, 788]], slates);
  s.plane([[76, v, 640], [76, at(790), 790], [76, v, 790]], lead);
  s.plane([[-76, at(790), 790], [-76, v, 640], [-76, v, 790]], lead);
  kit.fine(() => {
    for (const u of [-95, 95]) shaft(s, u, -12, 612, 822, 880, 10);
    ball(s, 0, 4, 930, 9, 30);
    ball(s, 0, -10, 836, 7, 6);
    const p = kit.onWall(P(-100, -6), P(100, -6));
    for (const [r0, r1, out] of [[50, 56, 5], [56, 80, 2], [80, 86, 7]])
      for (let i = 0; i < 12; i++) {
        const q = (k, r, o) => p(m(100 - r * Math.cos((Math.PI * k) / 12)), m(731 + r * Math.sin((Math.PI * k) / 12)), m(o));
        kit.quad(q(i + 1, r0, out), q(i, r0, out), q(i, r1, out), q(i + 1, r1, out), stone);
        kit.quad(q(i + 1, r1, out), q(i, r1, out), q(i, r1, 0), q(i + 1, r1, 0), pale);
      }
    s.box([-62, -14, 616], [62, -6, 625], pale, { under: true });
  });
}

// A chimney of stone with a band of teeth under its head.
function chimney(s, [u0, v0, u1, v1], z0, top) {
  s.box([u0, v0, z0], [u1, v1, top - 42], stone);
  s.box([u0 - 9, v0 - 9, top - 42], [u1 + 9, v1 + 9, top - 30], pale, { under: true });
  s.box([u0 + 1, v0 + 1, top - 30], [u1 - 1, v1 - 1, top], stone);
  s.kit.fine(() => {
    const path = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
    s.band(path, top - 48, top - 42, 6, pale, { closed: true });
    s.band(path, top - 66, top - 60, 4, pale, { closed: true });
    s.box([u0 + 10, v0 + 10, top], [u1 - 10, v1 - 10, top + 1], "plain/black");
    path.forEach((a, i) => {
      const b = path[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 13), p = s.kit.onWall(P(...a), P(...b));
      for (let k = 0; k < n; k++) s.kit.bar(p, m(((k + 0.25) * long) / n), m(((k + 0.75) * long) / n), m(top - 60), m(top - 48), m(6), pale, { top: false });
    });
  });
}

// The gable at each end with a chimney on both sides of it.
function endGable(s) {
  const { kit } = s, thick = 40;
  slab(s, -190, 190, -4, EAVE, 240, [[-190, 612], [-178, 660], [-171, 730], [-171, 905], [-100, 905], [-88, 868], [-28, 940], [-28, 980], [28, 980], [28, 940], [88, 868], [100, 905], [171, 905], [171, 730], [178, 660], [190, 612]], thick, { window: "hallend", top: "hallend" });
  for (const g of [-1, 1]) chimney(s, g > 0 ? [93, -2, 171, 62] : [-171, -2, -93, 62], 640, 1106);
  const at = (z) => (z - 634) / 0.964, v = 30;
  s.plane([[0, at(938), 938], [0, v, 938], [120, v, 838], [120, at(838), 838]], slates);
  s.plane([[0, v, 938], [0, at(938), 938], [-120, at(838), 838], [-120, v, 838]], slates);
  s.plane([[112, v, 640], [112, at(842), 842], [112, v, 842]], lead);
  s.plane([[-112, at(842), 842], [-112, v, 640], [-112, v, 842]], lead);
  kit.fine(() => {
    for (const u of [-107, 107]) shaft(s, u, -11, 612, 862, 918, 11);
    ball(s, 0, 8, 1026, 11, 46);
    ball(s, 0, -8, 884, 8, 6);
    // Carving fills the head of the window.
    lunette(s, 0, -4, 769, 56, 108, 16);
    s.box([-70, -13, 622], [70, -4, 631], pale, { under: true });
  });
}

// ---- the lantern: a square base, a rail, eight arches, a dome and a smaller lantern on it
function lantern(s) {
  const { kit } = s, c = [0, MIDDLE], h = 141, q = [[-h, MIDDLE - h], [h, MIDDLE - h], [h, MIDDLE + h], [-h, MIDDLE + h]];
  s.box([-h, MIDDLE - h, 990], [h, MIDDLE + h, 1236], dark);
  s.band(q, 1236, 1262, 10, dark, { closed: true });
  s.band(q, 1262, 1274, 27, dark, { closed: true });
  s.box([-h, MIDDLE - h, 1274], [h, MIDDLE + h, 1291], dark);
  kit.fine(() => {
    q.forEach((a, i) => {
      const b = q[(i + 1) % 4], p = kit.onWall(P(...a), P(...b)), bar = (x0, x1, z0, z1, out, skin = dark) => kit.bar(p, m(x0), m(x1), m(z0), m(z1), m(out), skin);
      for (let k = 0; k < 10; k++) bar(8 + k * 27.5, 22 + k * 27.5, 1240, 1262, 20);
      // A framed field with a lozenge in it, which the photographs have in place of the carving.
      for (const [x0, x1, z0, z1] of [[14, 268, 1212, 1222], [14, 268, 1076, 1086], [14, 24, 1086, 1212], [258, 268, 1086, 1212]]) bar(x0, x1, z0, z1, 6);
      kit.plane([p(m(141), m(1122), m(5)), p(m(178), m(1150), m(5)), p(m(141), m(1178), m(5)), p(m(104), m(1150), m(5))], dark);
      // The rail and its balusters.
      const n = 13;
      kit.beam(p(0, m(1336), m(-8)), p(m(2 * h), m(1336), m(-8)), m(16), m(11), dark);
      for (let k = 0; k < n; k++) {
        const x = 26 + (k * 230) / (n - 1), f = p(m(x), 0, m(-8));
        kit.lathe([f[0], f[1]], [[4, 1291], [6, 1300], [3, 1311], [6, 1322], [4, 1331]].map(([r, z]) => [m(r), m(z)]), { sides: 5, skin: dark });
      }
      const [u, v] = [a[0] - Math.sign(a[0]) * 13, a[1] - Math.sign(a[1] - MIDDLE) * 13];
      s.box([u - 13, v - 13, 1291], [u + 13, v + 13, 1337], dark);
      s.box([u - 17, v - 17, 1337], [u + 17, v + 17, 1343], dark, { under: true });
      s.turned(u, v, [[7, 1343], [7, 1350], [10, 1356], [7, 1372], [0, 1375]], dark, 8);
    });
  });
  s.band(q, 1296, 1340, -8, dark, { closed: true, under: false, top: false }); // the rail from afar
  // Eight sides with an open arch in each. One sees through them.
  const R = 82 / Math.cos(Math.PI / 8), ring = (r) => round([0, 0], r, 8).map(([u, v]) => [u, MIDDLE + v]), out = ring(R), inn = ring(R - 13), foot = 1291, spring = 1430, top = 1505;
  out.forEach((a, i) => {
    const b = out[(i + 1) % 8], long = Math.hypot(b[0] - a[0], b[1] - a[1]), open = 21, mid = long / 2;
    const on = (e, f, x, z) => [e[0] + ((f[0] - e[0]) * x) / long, e[1] + ((f[1] - e[1]) * x) / long, z];
    const head = (t) => [mid - open * Math.cos(t), spring + open * Math.sin(t)], n = 6;
    for (const [e, f, turned] of [[a, b, false], [inn[i], inn[(i + 1) % 8], true]]) {
      const put = (points) => s.plane((turned ? [...points].reverse() : points).map(([x, z]) => on(e, f, x, z)), turned ? dark : dark);
      put([[0, foot], [mid - open, foot], [mid - open, spring], [0, spring]]);
      put([[mid + open, foot], [long, foot], [long, spring], [mid + open, spring]]);
      put([[0, spring], [mid - open, spring], [mid - open, top], [0, top]]);
      put([[mid + open, spring], [long, spring], [long, top], [mid + open, top]]);
      for (let k = 0; k < n; k++) {
        const [p, q] = [head((k * Math.PI) / n), head(((k + 1) * Math.PI) / n)];
        put([p, q, [q[0], top], [p[0], top]]);
      }
    }
    kit.fine(() => {
      // Columns at the corners.
      s.turned(a[0], a[1], [[10, foot], [10, foot + 8], [7, foot + 12], [6, 1474], [11, 1486], [11, 1490]], dark, 8);
      const p = kit.onWall(P(...a), P(...b));
      kit.bar(p, m(mid - 4), m(mid + 4), m(spring + open - 2), m(spring + open + 14), m(4), dark);
    });
  });
  kit.flat(s.way(ring(R)), m(1500), dark);
  s.band(ring(R), 1490, 1510, 5, dark, { closed: true });
  s.band(ring(R), 1510, 1523, 19, dark, { closed: true });
  const dome = Array.from({ length: 7 }, (_, i) => [86 * Math.cos((i / 6) * 1.17), 1523 + 14 + 88 * Math.sin((i / 6) * 1.17)]);
  s.turned(0, MIDDLE, [[88, 1523], [88, 1535], ...dome, [30, 1624], [26, 1638]], lead, 8);
  kit.fine(() => {
    for (let k = 0; k < 8; k++) for (let i = 1; i < dome.length; i++) {
      const t = -Math.PI / 2 - Math.PI / 8 + (k * Math.PI) / 4, e = ([r, z]) => P((r + 1) * Math.cos(t), MIDDLE + (r + 1) * Math.sin(t), z);
      kit.beam(e(dome[i - 1]), e(dome[i]), 0.1, 0.08, dark);
    }
  });
  s.turned(0, MIDDLE, [[36, 1638], [36, 1643], [0, 1643]], dark, 8);
  for (const [u, v] of ring(27)) s.turned(u, v, [[5, 1643], [4, 1700]], dark, 5);
  s.turned(0, MIDDLE, [[0, 1698], [30, 1698], [30, 1712], [41, 1718], [41, 1722], [30, 1723], [28, 1738], [18, 1752], [6, 1758], [9, 1766], [5, 1776], [1, 1824]], dark, 8);
}

register("denny-hall", (raw) => {
  // The main floor lies sixteen steps over the ground before the front.
  const around = [[-END, 0], [END, 0], [END, DEEP], [WING[0], WING[1]], [-WING[0], WING[1]], [-END, DEEP]].map((p) => P(...p));
  raised(raw, m(-GROUND), P(0, -460), around, (kit) => {
    const s = sheet(kit);
    ends(s);
    turrets(s);
    middle(s);
    apse(s, 1);
    apse(s, -1);
    back(s);
    courses(s);
    roofs(s);
    for (const g of [-1, 1]) {
      s.at(0, 4, 0, () => pointed(s, g * 1165, 165, "hallpyramid"));
      s.at(g * 722, BACK - 4, 180, () => pointed(s, 0, 242, "hallpyramidpair", { apex: 960 }));
      s.at(g * END, 589, g * 90, () => endGable(s));
      for (const v of [1554, 1904, 2263]) s.at(g * WING[0], v, g * 90, () => gothic(s));
      for (const [v0, v1] of [[266, 436], [736, 906]]) chimney(s, g > 0 ? [850, v0, 914, v1] : [-914, v0, -850, v1], 820, 1233);
    }
    s.at(0, WING[1], 180, () => gothic(s));
    lantern(s);
  });
});
