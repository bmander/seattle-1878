// The second Central School, of brick, on the block between Madison and Marion, Sixth and Seventh,
// built by Boone and Meeker after the wooden one of 1883 had burnt, and opened in the autumn of 1889.
//
// Two tall floors over a basement of stone under a steep roof of tin with a deck, a pavilion of three
// floors in the middle of each long side, a clock tower on Madison Street and a lower tower with a
// pointed roof on Marion Street. A porch stands in each corner between a tower and the block, and a
// boarded stair in each corner between a pavilion and the block.
//
// Measured, by seattle/fits/fit_central_school_1889.py, which solves five photographs from the corners
// of Sixth and of Seventh with Madison together with CX of 1890: the plan, all heights, the windows of
// the north and west sides, the gables, both towers, the porches, the stairs and the stack. The
// details of the corbels, the gables and the porches follow a photograph of 1945 from the same corner.
// Guessed: that the east side is the mirror of the west side, the south side of the block that of the
// north side, how far the roofs of the pavilions run in, the vents on the deck, and all colours. The
// west side south of the pavilion is seen in CX: one window stands there that is blind in the north.
// See docs/research/central-school-1889.md.
//
// u runs south along Sixth Street and v east, so the front of the record looks to Sixth. z is 0 at the
// light course over the stone of the basement.
import { register } from "./index.js";
import { clock, corners, cresting, onto, raised } from "./public-parts.js";

// The planes of the walls: the block, the pavilions, the clock tower and the south tower.
const N = -19.28, S = 19.21, W = -14.2, E = 14.25;
const PN = -5.96, PS = 6.1, PW = -16.59, PE = 16.22, PIN = 8.5;
const TN = -23.43, TS = -16.06, TW = -3.65, TE = 3.72;
const MN = 15.98, MS = 23.19, MW = -3.55, ME = 3.64;
// Heights: the light courses, the eaves, the decks.
const UP = 4.55, COURSES = [0.02, 1.3, 4.4, 5.88, 8.99], EAVE = 11.11, DECK = 15.35, INSET = 1.78, OVER = 0.42;
const PEAVE = 14.72, PTOP = 21.4, PINSET = 3.34, SEAVE = 17.81, TBELT = 17, RECESS = 0.11;
// The openings of the doors in the towers, in the porches to the north and to the south, and their height.
const GATES = [[N, TN + 0.63], [S, MS - 0.63]].map(([a, b]) => [(a + b) / 2 - 0.92, (a + b) / 2 + 0.92]), GATE = 4.1;
// The middle of the small gables over the threes, on both halves.
const SMALL = 13.95, SOUTH = S + N; // u of the south half is SOUTH - u of the north half
const BRICK = "brick/brick", DARK = "brick/darkbrick", STONE = "rustic/sandstone", LIGHT = "plain/sandstone";
const METAL = "plain/terracotta", CORBEL = "plain/brick", GUTTER = "plain/maroon", ROOF = "tinroof/slateroof", IRON = "plain/iron", BLACK = "plain/black";
const SPAN = { one: 0.95, two: 2.28, three: 3.61 }, STEP = 1.33, HALF = 0.475;
const places = (sort) => (sort === "two" ? [-STEP / 2, STEP / 2] : sort === "three" ? [-STEP, 0, STEP] : [0]);

register("central-school", (raw, record) => {
  // On its own ground the photographs give the floor. Elsewhere it stands as high as here.
  if (Number.isFinite(record?.floor)) school(raw);
  else raised(raw, 1.7, [0, W - 5], [[TN, TW], [MS, TW], [MS, TE], [TN, TE], [N, W], [S, W], [S, E], [N, E]], school);
});

function school(kit) {
  const look = outfit(kit);
  walls(kit, look);
  roofs(kit);
  for (const s of [-1, 1]) pavilion(kit, look, s);
  for (const at of [-SMALL, SOUTH + SMALL]) for (const s of [-1, 1]) gablet(kit, look, at, s);
  clockTower(kit, look);
  southTower(kit, look);
  for (const end of [TN, MS]) for (const s of [-1, 1]) porch(kit, end, s);
  for (const u of [PN, PS]) for (const s of [-1, 1]) stair(kit, u, s);
  stacks(kit);
}

function outfit(kit) {
  const known = new Map(), base = { on: "brick", paint: "brick", trim: "sandstone", foot: "wall", lit: 0.1 };
  const keep = (key, f) => (known.has(key) || known.set(key, kit.facade({ ...base, ...f })), known.get(key));
  return {
    blank: keep("", { bays: 0 }),
    // One group of windows on each of the two floors.
    bay: (low, up) => keep(low + " " + up, { bays: 1, storeys: 2, first: UP, window: low ? "central" + low : "none", top: up ? "central" + up : "none" }),
    // One window of a style, for one floor.
    one: (window) => keep(window, { bays: 1, window }),
  };
}

// ---- walls
// A frame on the wall from a to b, which run along one axis: at(c) is how far along it the place c
// on that axis lies.
function frame(kit, a, b) {
  const k = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]) ? 0 : 1, way = Math.sign(b[k] - a[k]);
  const p = onto(kit, a, b), long = Math.abs(b[k] - a[k]);
  const spot = (x, out = 0) => p(x, 0, out).slice(0, 2);
  const piece = (x0, x1, z0, z1, f, out = 0, more = {}) => x1 - x0 > 0.01 && kit.wall(spot(x0, out), spot(x1, out), z1 - z0, f, { from: z0, foot: 0, ...more });
  // Looks along the wall by x, up by y and out of it by o.
  const face = (points, to, skin) => facing(kit, points, to && world(to), skin), world = ([x, y, o]) => (k ? [o * way, x * way, y] : [x * way, -o * way, y]);
  return { p, long, at: (c) => (c - a[k]) * way, spot, piece, face };
}
// The house is hollow in the record, so a face is seen only from the side that it looks to. This one
// looks the way that is given, or both ways where none is.
function facing(kit, points, way, skin) {
  const back = [points[1], points[0], ...points.slice(2).reverse()], n = [0, 0, 0];
  points.forEach((a, i) => { const b = points[(i + 1) % points.length]; for (let j = 0; j < 3; j++) { const [g, h] = [(j + 1) % 3, (j + 2) % 3]; n[j] += (a[g] - b[g]) * (a[h] + b[h]); } });
  const draw = (list) => (list.length === 4 ? kit.quad(...list, skin) : kit.plane(list, skin));
  if (!way) return void (draw(points), draw(back));
  draw(n[0] * way[0] + n[1] * way[1] + n[2] * way[2] > 0 ? points : back);
}
// The two lower floors between a and b. bays are [middle, sort below, sort above, {wide, top, plain}],
// the middle on the axis that the wall runs along: a shallow recess between piers, with its windows,
// panels of latticed brick under them and small corbels at its head.
function side(kit, look, a, b, bays, high = EAVE, { base = true, from = 0 } = {}) {
  const f = frame(kit, a, b), list = bays.map(([c, ...rest]) => [f.at(c), ...rest]).sort((g, h) => g[0] - h[0]);
  let last = 0;
  for (const [x, low, up, { wide, top = 9.72, plain, sort = low || up || "one", under = true } = {}] of list) {
    const h = (wide ?? SPAN[sort] + (sort === "one" ? 1 : 0.62)) / 2, w = SPAN[sort] / 2 + 0.15;
    f.piece(last, x - h, from, high, look.blank);
    f.piece(x - h, x - w, from, top, look.blank, -RECESS);
    f.piece(x + w, x + h, from, top, look.blank, -RECESS);
    f.piece(x - w, x + w, from, top, from ? look.one("central" + up) : look.bay(low || "", up || ""), -RECESS);
    f.piece(x - h, x + h, top, high, look.blank);
    last = x + h;
    kit.fine(() => {
      const q = (g, y, o = 0) => f.p(g, y, o - RECESS);
      for (const [e, o] of [[x - h, 0], [x + h, -RECESS]]) kit.quad(f.p(e, from, o), f.p(e, from, -RECESS - o), f.p(e, top, -RECESS - o), f.p(e, top, o), BRICK);
      kit.quad(q(x - h, top), q(x + h, top), f.p(x + h, top), f.p(x - h, top), BRICK);
      if (!plain) corbels(kit, q, x - h + 0.08, x + h - 0.08, top - 0.52, top, RECESS);
      for (const c of places(sort)) for (const y of [0.28, 4.74]) if (y > from) panel(kit, q, x + c, y, y > 1 ? 0.86 : 0.86);
      // A blind window is a sunk panel with a sill.
      for (const [is, y] of [[low, 1.4], [up, 5.95]]) if (!is && y > from) {
        kit.quad(q(x - HALF, y, 0.01), q(x + HALF, y, 0.01), q(x + HALF, y + 2.8, 0.01), q(x - HALF, y + 2.8, 0.01), DARK);
        kit.bar(q, x - HALF - 0.1, x + HALF + 0.1, y - 0.16, y, 0.08, LIGHT);
      }
    });
    if (base && under && low !== "") cellar(kit, (g, y, o = 0) => f.p(g, y, o + 0.08), x, sort);
  }
  f.piece(last, f.long, from, high, look.blank);
  return f;
}
// The two lower floors of a tower beside the block: a door in the porch, which is a real opening, and
// one window over it.
function flank(kit, look, a, b, window, gate) {
  const f = side(kit, look, a, b, [[window, "", "one", { sort: "one", wide: 1.5, under: false }]], 9.2, { from: UP }), [g, h] = gate.map(f.at).sort((p, q) => p - q);
  f.piece(0, g, 0, UP, look.blank);
  f.piece(g, h, GATE, UP, look.blank);
  f.piece(h, f.long, 0, UP, look.blank);
}
function panel(kit, q, x, y, high) {
  const c = HALF - 0.02;
  kit.quad(q(x - c, y, 0.012), q(x + c, y, 0.012), q(x + c, y + high, 0.012), q(x - c, y + high, 0.012), DARK);
  kit.screen(q(x - c, y, 0.035), q(x + c, y, 0.035), high, "lattice", "brick");
}
// Teeth of brick that carry the wall over a recess, in two steps.
function corbels(kit, p, x0, x1, z0, z1, out, { every = 0.29, skin = CORBEL } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / every)), w = (x1 - x0) / n, mid = z0 + (z1 - z0) * 0.45;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * w;
    kit.bar(p, x - w * 0.3, x + w * 0.3, mid, z1, out + 0.02, skin);
    kit.bar(p, x - w * 0.3, x + w * 0.02, z0, mid, out * 0.6, skin, { top: false });
  }
}
// The low arched windows of the basement, under those of the floors.
function cellar(kit, p, x, sort) {
  for (const c of places(sort)) {
    const m = x + c, h = 0.42, y0 = -1.45, spring = -0.72, arc = Array.from({ length: 7 }, (_, i) => [h * Math.cos((i * Math.PI) / 6), spring + 0.2 * Math.sin((i * Math.PI) / 6)]);
    kit.plane([p(m - h, y0, 0.012), p(m + h, y0, 0.012), ...arc.map(([g, y]) => p(m + g, y, 0.012))], "plain/black");
    kit.fine(() => {
      for (let i = 1; i < arc.length; i++) {
        const [g, j] = [arc[i - 1], arc[i]], far = ([u, y]) => [u * 1.42, spring + (y - spring) * 1.9 + 0.02];
        kit.quad(p(m + j[0], j[1], 0.05), p(m + g[0], g[1], 0.05), p(m + far(g)[0], far(g)[1], 0.05), p(m + far(j)[0], far(j)[1], 0.05), LIGHT);
      }
      kit.bar(p, m - 0.02, m + 0.02, y0, spring + 0.18, 0.03, "plain/brown", { top: false, under: false });
      kit.bar(p, m - h, m + h, -1.1, -1.05, 0.03, "plain/brown", { ends: false });
      kit.bar(p, m - h - 0.08, m + h + 0.08, y0 - 0.12, y0, 0.07, LIGHT);
    });
  }
}
// A pipe from the gutter down a pier.
const pipe = (kit, p, x, z0, z1, skin = LIGHT) => kit.fine(() => kit.beam(p(x, z0, 0.07), p(x, z1, 0.07), 0.09, 0.09, skin, { ends: false }));

const round = () => [
  [N, W], [PN, W], [PN, PW], [PS, PW], [PS, W], [S, W], [S, MW], [MS, MW], [MS, ME], [S, ME],
  [S, E], [PS, E], [PS, PE], [PN, PE], [PN, E], [N, E], [N, TE], [TN, TE], [TN, TW], [N, TW],
];
function walls(kit, look) {
  const path = round();
  let low = -2.4;
  for (const q of path) low = Math.min(low, kit.ground(...q) - 0.3);
  // The basement, a little wider than the walls, with a sloped course on its top.
  kit.band(path, low, -0.08, 0.08, STONE, { under: false, top: false });
  // The courses stop at the open doors, and the upper ones go all the way round.
  const [[n0, n1], [s0, s1]] = GATES, q = path.length, runs = [
    [[n1, TW], [N, TW], ...path.slice(0, 7), [s0, MW]], [[s1, MW], path[7], path[8], [s1, ME]], [[s0, ME], ...path.slice(9, q - 3), [n1, TE]], [[n0, TE], path[q - 3], path[q - 2], [n0, TW]],
  ];
  const course = (z0, z1, out, more) => { for (const run of z0 < GATE ? runs : [path]) kit.band(run, z0, z1, out, LIGHT, { closed: z0 >= GATE, under: false, ...more }); };
  course(-0.08, 0.02, 0.08, { lift: 0.08 });
  for (const z of COURSES) course(z - 0.08, z + 0.08, 0.035);
  // The long sides, half by half.
  for (const south of [false, true]) {
    const u = (c) => (south ? SOUTH - c : c);
    const bays = [
      [u(-17.75), "one", "one", { wide: 1.6 }], [u(-SMALL), "three", "three", { top: 9.2, plain: true }],
      [u(-10.05), south ? "one" : "", south ? "one" : "", { wide: 1.6, sort: "one", under: south }], [u(-7.2), "", "one", { wide: 1.6, sort: "one", under: false }],
    ];
    for (const v of [W, E]) {
      const ends = [[south ? PS : N, v], [south ? S : PN, v]];
      const f = side(kit, look, ...(v < 0 ? ends : ends.reverse()), bays);
      for (const c of [-16.83, -11.68, -9.12]) pipe(kit, f.p, f.at(u(c)), -1.3, c < -16 ? 10 : 9.9, c < -16 ? CORBEL : LIGHT);
      door(kit, f, f.at(u(-7.2)), 0.7);
    }
  }
  // Beside the towers.
  const near = [6.25, "one", "one", { wide: 1.5, under: false }], pair = [9.38, "two", "two", { wide: 2.8 }], far = [12.58, "one", "one", { wide: 1.8 }];
  const at = (s) => [near, pair, far].map(([c, ...r]) => [s * c, ...r]);
  for (const [a, b, s] of [[[N, E], [N, TE], 1], [[N, TW], [N, W], -1], [[S, W], [S, MW], -1], [[S, ME], [S, E], 1]]) {
    const f = side(kit, look, a, b, at(s));
    pipe(kit, f.p, f.at(s * 14.0), -1.7, 10.9);
    pipe(kit, f.p, f.at(s * 4.25), -1.7, 10.9);
  }
  // The cornice of the block, broken by the towers, the pavilions and the small gables.
  const g = [-SMALL - 2.35, -SMALL + 2.35], h = [SOUTH + SMALL - 2.35, SOUTH + SMALL + 2.35];
  for (const run of [
    [[N, TW], [N, W], [g[0], W]], [[g[1], W], [PN, W]], [[PS, W], [h[0], W]], [[h[1], W], [S, W], [S, MW]],
    [[S, ME], [S, E], [h[1], E]], [[h[0], E], [PS, E]], [[PN, E], [g[1], E]], [[g[0], E], [N, E], [N, TE]],
  ]) cornice(kit, run, EAVE);
}
// A string, tall brackets under a gutter, and the gutter.
function cornice(kit, path, z, { out = OVER, tall = 1, closed = false } = {}) {
  kit.band(path, z - tall - 0.1, z - tall + 0.06, 0.09, GUTTER, { closed });
  kit.band(path, z - 0.12, z + 0.02, out - 0.03, LIGHT, { closed, top: false });
  kit.band(path, z + 0.02, z + 0.2, out + 0.06, GUTTER, { closed });
  kit.fine(() => {
    const n = path.length;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = path[i], b = path[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 0.62)), p = onto(kit, a, b, z);
      for (let k = 0; k < m; k++) {
        const x = ((k + 0.5) * l) / m;
        kit.bar(p, x - 0.12, x + 0.12, -0.42, -0.12, out - 0.08, CORBEL, { top: false });
        kit.bar(p, x - 0.12, x + 0.12, -0.72, -0.42, out * 0.55, CORBEL, { top: false });
        kit.bar(p, x - 0.12, x + 0.12, 0.06 - tall, -0.72, out * 0.28, CORBEL, { top: false });
      }
    }
  });
}
// A door in the wall at the head of a boarded stair.
function door(kit, f, x, z) {
  kit.bar(f.p, x - 0.62, x + 0.62, z, 4.2, 0.06, "plain/brown", { under: false });
  kit.fine(() => {
    kit.bar(f.p, x - 0.46, x + 0.46, z + 0.04, z + 2.25, 0.09, "plain/maroon", { under: false });
    for (const y of [0.2, 1.25]) kit.bar(f.p, x - 0.32, x + 0.32, z + y, z + y + 0.8, 0.11, "plain/brown", { under: false });
    kit.quad(f.p(x - 0.46, z + 2.4, 0.075), f.p(x + 0.46, z + 2.4, 0.075), f.p(x + 0.46, 4.05, 0.075), f.p(x - 0.46, 4.05, 0.075), "glass/slate");
    kit.bar(f.p, x - 0.03, x + 0.03, z + 2.4, 4.05, 0.1, "plain/brown", { under: false });
  });
}
// The round of a segment or half circle over an opening, light, with a thin dark drip on it.
function hood(kit, p, x, half, spring, rise, thick = 0.24, out = 0.07) {
  const n = 8, R = (half * half + rise * rise) / (2 * rise), turn = Math.asin(Math.min(1, half / R)) * (rise > half ? -1 : 1), whole = rise > half ? Math.PI + turn : turn;
  const q = (i, s, o) => { const w = -whole + (2 * whole * i) / n; return p(x + s * Math.sin(w), spring + rise - R + s * Math.cos(w), o); };
  for (let i = 0; i < n; i++) {
    kit.quad(q(i, R, out), q(i + 1, R, out), q(i + 1, R + thick, out), q(i, R + thick, out), LIGHT);
    kit.quad(q(i, R + thick, out + 0.05), q(i + 1, R + thick, out + 0.05), q(i + 1, R + thick + 0.07, out + 0.05), q(i, R + thick + 0.07, out + 0.05), CORBEL);
    kit.quad(q(i, R + thick + 0.07, out + 0.05), q(i + 1, R + thick + 0.07, out + 0.05), q(i + 1, R + thick + 0.07, 0), q(i, R + thick + 0.07, 0), CORBEL);
  }
}

// ---- roofs
// Four slopes from a rectangle to a smaller one above it, given as [u0, v0, u1, v1].
function slopes(kit, low, z0, top, z1, skin = ROOF, sides = [0, 1, 2, 3]) {
  const [o, q] = [corners(low), corners(top)];
  for (const i of sides) {
    const j = (i + 1) % 4;
    kit.plane([[...o[i], z0], [...o[j], z0], [...q[j], z1], [...q[i], z1]], skin);
  }
  // Rolls of tin on the edges.
  kit.fine(() => { for (let i = 0; i < 4; i++) kit.beam([...o[i], z0], [...q[i], z1], 0.14, 0.14, "plain/slateroof", { ends: false }); });
}
// A railing of iron with a taller spike at each corner.
function crest(kit, path, z, high = 0.8, { closed = true, posts = true } = {}) {
  for (const way of [path, [...path].reverse()]) cresting(kit, way, z, high, { closed });
  kit.fine(() => {
    for (let i = 0; i < path.length - (closed ? 0 : 1); i++) {
      const a = path[i], b = path[(i + 1) % path.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(l / 0.95));
      for (let k = 0; k < m; k++) kit.beam([a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m, z], [a[0] + ((b[0] - a[0]) * k) / m, a[1] + ((b[1] - a[1]) * k) / m, z + high + 0.08], 0.03, 0.03, IRON, { ends: false });
    }
    if (posts) for (const a of path) kit.finial(a, z, high + 0.85, "iron");
  });
}
function roofs(kit) {
  const low = [N - OVER - 0.05, W - OVER - 0.05, S + OVER + 0.05, E + OVER + 0.05], top = [N + INSET, W + INSET, S - INSET, E - INSET];
  // The long slopes start at the wall behind the small gables, elsewhere at the gutter.
  const z0 = EAVE + 0.2, run = INSET + OVER + 0.05, cut = z0 + ((DECK - z0) * (OVER + 0.05)) / run;
  for (const [i, out, wall] of [[1, low[1], W], [3, low[3], E]]) {
    const deck = i === 1 ? top[1] : top[3], row = (list) => kit.plane(i === 1 ? list : list.reverse(), ROOF);
    const stops = [-SMALL - 2.35, -SMALL + 2.35, SOUTH + SMALL - 2.35, SOUTH + SMALL + 2.35];
    row([[low[0], out, z0], [stops[0], out, z0], [stops[0], deck, DECK], [top[0], deck, DECK]]);
    row([[stops[0], wall, cut], [stops[1], wall, cut], [stops[1], deck, DECK], [stops[0], deck, DECK]]);
    row([[stops[1], out, z0], [stops[2], out, z0], [stops[2], deck, DECK], [stops[1], deck, DECK]]);
    row([[stops[2], wall, cut], [stops[3], wall, cut], [stops[3], deck, DECK], [stops[2], deck, DECK]]);
    row([[stops[3], out, z0], [low[2], out, z0], [top[2], deck, DECK], [stops[3], deck, DECK]]);
  }
  slopes(kit, low, z0, top, DECK, ROOF, [1, 3]);
  kit.flat(corners(top), DECK + 0.1, "tarroof/tar");
  kit.band(corners(top), DECK - 0.16, DECK + 0.1, 0.1, GUTTER);
  // The deck has its railing where no tower and no pavilion stands in the way.
  const [n, w, s, e] = top, z = DECK + 0.1;
  for (const run of [
    [[n, TW - 0.7], [n, w], [PN - 0.6, w]], [[PS + 0.3, w], [s, w], [s, MW]], [[s, ME], [s, e], [PS + 0.3, e]], [[PN - 0.3, e], [n, e], [n, TE + 0.7]],
  ]) crest(kit, run, z, 0.8, { closed: false, posts: false });
  for (const a of corners(top)) kit.finial(a, z, 1.65, "iron");
}
// One of the two pavilions: the third floor, the great gable and the roof.
function pavilion(kit, look, s) {
  const v = s < 0 ? PW : PE, back = s < 0 ? -PIN : PIN, mid = (PN + PS) / 2;
  const a = [s < 0 ? PN : PS, v], b = [s < 0 ? PS : PN, v];
  const bays = [[mid - 4.2, "one", "one", { wide: 1.4 }], [mid, "three", "three", { top: 9.2, plain: true, wide: 4.6 }], [mid + 4.2, "one", "one", { wide: 1.4 }]];
  const f = side(kit, look, a, b, bays, 9.72), m = f.long / 2;
  for (const x of [m - 2.75, m + 2.75, m - 5.4, m + 5.4]) pipe(kit, f.p, x, -1.7, Math.abs(x - m) > 3 ? 13.4 : 9.6);
  // The narrow returns towards the block, with blind windows.
  const block = s < 0 ? W : E, n = (block + v) / 2;
  for (const [g, h] of [[[PN, block], [PN, v]], [[PS, v], [PS, block]]]) {
    const r = side(kit, look, ...(s < 0 ? [g, h] : [h, g]), [[n, "", "", { sort: "one", wide: 1.5, under: false }]], 9.72);
    kit.fine(() => {
      const x = r.at(n);
      kit.plane([r.p(x - 0.5, 10.6, 0.012), r.p(x + 0.5, 10.6, 0.012), r.p(x + 0.5, 12.4, 0.012), r.p(x + 0.25, 12.6, 0.012), r.p(x, 12.66, 0.012), r.p(x - 0.25, 12.6, 0.012), r.p(x - 0.5, 12.4, 0.012)], DARK);
      hood(kit, r.p, x, 0.5, 12.4, 0.26);
      corbels(kit, r.p, x - 0.62, x + 0.62, 12.85, 13.4, 0.1);
    });
  }
  // The third floor. Its side walls run in to where the roof of the block hides them.
  const box = [PN, Math.min(v, back), PS, Math.max(v, back)], w = 0.65;
  f.piece(0, m - 4.2 - w, 9.72, PEAVE, look.blank);
  for (const x of [m - 4.2, m + 4.2]) f.piece(x - w, x + w, 9.72, PEAVE, look.one("centralthird"));
  f.piece(m - 4.2 + w, m + 4.2 - w, 9.72, PEAVE, look.blank);
  f.piece(m + 4.2 + w, f.long, 9.72, PEAVE, look.blank);
  for (const u of [PN, PS]) {
    const g = [u, box[1]], h = [u, box[3]], r = frame(kit, ...(u === PN ? [h, g] : [g, h]));
    r.piece(0, r.long, 9.72, PEAVE, look.blank);
  }
  { const g = [PN, back], h = [PS, back], r = frame(kit, ...(s < 0 ? [h, g] : [g, h])); r.piece(0, r.long, DECK - 1, PEAVE, look.blank); }
  const outline = s < 0 ? [[PN, back], [PN, v], [PS, v], [PS, back]] : [[PS, back], [PS, v], [PN, v], [PN, back]];
  kit.band(outline, 10.49, 10.65, 0.035, LIGHT, { closed: false, under: false });
  kit.fine(() => {
    for (const x of [m - 4.2, m + 4.2]) {
      hood(kit, f.p, x, 0.475, 12.42, 0.24);
      corbels(kit, f.p, x - 0.62, x + 0.62, 12.85, 13.4, 0.1);
      panel(kit, f.p, x, 9.72, 0.7);
    }
  });
  for (const run of [[outline[0], outline[1], f.spot(m - 3.28)], [f.spot(m + 3.28), outline[2], outline[3]]]) cornice(kit, run, PEAVE, { tall: 1.1 });
  // The roof: as steep on the inner side, which no photograph shows.
  const o = OVER + 0.05, low = [box[0] - o, box[1] - o, box[2] + o, box[3] + o], top = [box[0] + PINSET, box[1] + PINSET, box[2] - PINSET, box[3] - PINSET];
  slopes(kit, low, PEAVE + 0.2, top, PTOP);
  kit.flat(corners(top), PTOP + 0.08, "tarroof/tar");
  kit.band(corners(top), PTOP - 0.16, PTOP + 0.08, 0.1, GUTTER);
  crest(kit, corners(top), PTOP + 0.08, 0.85);
  greatGable(kit, look, f, m);
  // A flagstaff on the roof towards the bay.
  if (s < 0) {
    kit.beam([0.2, -13.2, PTOP], [0.2, -13.2, 30.9], 0.11, 0.11, "plain/weathered", { ends: false });
    kit.fine(() => kit.lathe([0.2, -13.2], [[0.02, 30.85], [0.11, 30.95], [0.11, 31.05], [0.02, 31.15]], { sides: 8, skin: "plain/gold" }));
  }
}
// The gable that stands out from a pavilion on two corbelled piers, with one great window.
function greatGable(kit, look, f, m) {
  const OUT = 0.7, half = 3.28, foot = 15.36, line = (x) => foot + 1.063 * (half - Math.abs(x)), low = 10.3, neck = 0.91;
  const at = (x, z, out = OUT) => f.p(m + x, z, out);
  // The wall in three parts, the middle one with the window, whose head is a segment.
  const top = (x0, x1) => (x0 < 0 && x1 > 0 ? [[x1 - x0, line(x1)], [neck - x0, line(neck)], [-neck - x0, line(neck)], [0, line(x0)]] : [[x1 - x0, line(x1)], [0, line(x0)]]).map(([x, z]) => [x, z - low]);
  for (const [x0, x1] of [[-half, -2.05], [-2.05, 2.05], [2.05, half]])
    kit.wall(f.spot(m + x0, OUT), f.spot(m + x1, OUT), x0 < 0 && x1 > 0 ? 5 : line(half) - low, x0 < 0 && x1 > 0 ? look.one("centralgreat") : look.blank, { from: low, foot: 0, top: top(x0, x1) });
  for (const s of [-1, 1]) {
    // The outer cheek, and the piers that taper down to the wall.
    f.face([at(s * half, low), at(s * half, low, 0), at(s * half, foot, -0.4), at(s * half, foot)], [s, 0, 0], BRICK);
    const [g, h] = [s * half, s * 2.25];
    f.face([at(g, 9.0, 0), at(h, 9.0, 0), at(h, low), at(g, low)], [0, -1, 1], BRICK);
    for (const [x, e] of [[g, s], [h, -s]]) f.face([at(x, 9.0, 0), at(x, low), at(x, low, 0)], [e, 0, 0], BRICK);
  }
  kit.quad(at(-2.25, low, 0), at(2.25, low, 0), at(2.25, low), at(-2.25, low), BRICK);
  // Roofs behind the slanting copings, back to the roof of the pavilion.
  for (const s of [-1, 1]) {
    const e = s * (half + 0.22), ze = foot - 0.1;
    f.face([at(e, ze, OUT + 0.12), at(0, 18.95, OUT + 0.12), at(0, 18.95, -2.2), at(e, ze, -0.3)], [s, 1, 0], ROOF);
    kit.beam(at(s * (half + 0.1), foot + 0.02, OUT - 0.02), at(s * neck, line(neck) + 0.12, OUT - 0.02), 0.44, 0.2, GUTTER);
  }
  // The block on its top, with a little roof of its own.
  for (const [x0, x1, y0, y1] of [[-0.62, 0.62, 17.4, 19.0]]) {
    const q = [[x0, OUT], [x1, OUT], [x1, -0.25], [x0, -0.25]];
    q.forEach(([x, o], i) => { const [x2, o2] = q[(i + 1) % 4]; kit.quad(at(x, y0, o), at(x2, y0, o2), at(x2, y1, o2), at(x, y1, o), BRICK); });
    for (const o of [OUT, -0.25]) f.face([at(x0, y1, o), at(x1, y1, o), at(0, 19.72, o)], [0, 0, o - 0.2], METAL);
    for (const s of [-1, 1]) f.face([at(s * 0.9, 18.74, OUT + 0.14), at(0, 19.89, OUT + 0.14), at(0, 19.89, -0.4), at(s * 0.9, 18.74, -0.4)], null, GUTTER);
  }
  kit.fine(() => {
    kit.finial(at(0, 0, 0.25).slice(0, 2), 19.8, 1.7, "iron");
    const q = (x, z, o = 0) => at(x, z, OUT + o);
    // The posts and the bar of the great window, and the arch over it.
    for (const x of [-0.66, 0.66]) kit.bar(q, x - 0.13, x + 0.13, 10.72, 14.3, 0.03, METAL, { top: false, under: false });
    for (const x of [-1.32, 0, 1.32]) kit.bar(q, x - 0.5, x + 0.5, 13.15, 13.28, 0.03, METAL);
    hood(kit, q, 0, 1.86, 13.85, 0.62, 0.42, 0.08);
    kit.bar(q, -2.0, 2.0, 10.56, 10.72, 0.12, LIGHT);
    // Kneelers, teeth under the floor of the bay, and dark panels below.
    for (const s of [-1, 1]) kit.bar(q, s * half - 0.3, s * half + 0.3, foot - 0.32, foot - 0.02, 0.12, LIGHT);
    corbels(kit, (x, z, o) => at(x, z, o), -2.2, 2.2, 9.86, 10.3, 0.55, { every: 0.4 });
    for (const x of [-1.33, 0, 1.33]) panel(kit, (g, z, o) => at(g, z, o), x, 9.24, 0.58);
    // The stone with the date under a drip, and steps of brick that climb with the gable.
    const [a, b] = [f.spot(m - 0.72, OUT), f.spot(m + 0.72, OUT)];
    kit.letters("1889", a, b, 15.1, 0.62, { ink: "sandstone", board: "brick", out: 0.03 });
    kit.bar(q, -0.78, 0.78, 15.8, 15.9, 0.09, CORBEL);
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x = s * (0.32 + i * 0.42), z = 16.95 - i * 0.45;
      kit.bar(q, x - 0.17, x + 0.17, z, z + 0.3, 0.13, METAL);
      kit.bar(q, x - 0.17, x + 0.17, z - 0.42, z - 0.16, 0.07, METAL);
    }
  });
}
// The small gable over three windows, between two round columns with pointed caps.
function gablet(kit, look, at, s) {
  const v = s < 0 ? W : E, a = [at + s * 3, v], b = [at - s * 3, v], f = frame(kit, a, b), m = 3, OUT = 0.12;
  const p = (x, z, o = 0) => f.p(m + x, z, o), half = 2.1, foot = 11.95, line = (x) => foot + ((14.0 - foot) * (half - Math.abs(x))) / half;
  const q = (x, z, o = 0) => p(x, z, o + OUT);
  kit.wall(f.spot(m - half, OUT), f.spot(m - 0.8, OUT), 2.3, look.blank, { from: 9.2, foot: 0, top: [[half - 0.8, line(0.8) - 9.2], [0, foot - 9.2]] });
  kit.wall(f.spot(m - 0.8, OUT), f.spot(m + 0.8, OUT), 2.3, look.one("centralsmall"), { from: 9.2, foot: 0, top: [[1.6, line(0.8) - 9.2], [0.8, line(0) - 9.2], [0, line(0.8) - 9.2]] });
  kit.wall(f.spot(m + 0.8, OUT), f.spot(m + half, OUT), 2.3, look.blank, { from: 9.2, foot: 0, top: [[half - 0.8, foot - 9.2], [0, line(0.8) - 9.2]] });
  kit.quad(p(-half, 9.2, 0), p(half, 9.2, 0), p(half, 9.2, OUT), p(-half, 9.2, OUT), LIGHT);
  for (const g of [-1, 1]) {
    f.face([p(g * half, 9.2, 0), p(g * half, 9.2, OUT), p(g * half, foot, OUT), p(g * half, foot, -0.4)], [g, 0, 0], BRICK);
    f.face([p(g * (half + 0.15), foot - 0.12, OUT + 0.12), p(0, 14.1, OUT + 0.12), p(0, 14.1, -1.25), p(g * (half + 0.15), foot - 0.12, -0.35)], [g, 1, 0], ROOF);
    // The columns, from a corbel to a cone.
    const [u, w] = f.spot(m + g * 2.5, 0.12);
    kit.lathe([u, w], [[0.03, 8.85], [0.31, 10.2], [0.27, 10.48], [0.27, 11.75], [0.42, 12.0], [0.33, 12.12], [0.07, 13.7]], { sides: 8, skin: METAL });
  }
  kit.fine(() => {
    for (const g of [-1, 1]) {
      kit.beam(p(g * (half + 0.12), foot - 0.05, OUT + 0.06), p(g * 1.02, line(1.02) + 0.05, OUT + 0.06), 0.3, 0.16, GUTTER);
      // Over the middle the coping is a little hood that stands out farther.
      kit.beam(p(g * 1.2, line(1.2) + 0.12, OUT + 0.14), p(0, 14.18, OUT + 0.14), 0.5, 0.18, GUTTER);
      const [u, w] = f.spot(m + g * 2.5, 0.12);
      kit.lathe([u, w], [[0.33, 10.44], [0.36, 10.5], [0.33, 10.56]], { sides: 10, skin: GUTTER });
      kit.finial([u, w], 13.65, 0.75, "iron");
      for (let i = 0; i < 5; i++) kit.bar(q, g * (0.2 + i * 0.36) - 0.15, g * (0.2 + i * 0.36) + 0.15, 12.55 - i * 0.42, 13.0 - i * 0.42, 0.1, METAL);
    }
    hood(kit, q, 0, 0.55, 10.88, 0.26);
    kit.finial(p(0, 0, 0.1).slice(0, 2), 14.05, 0.9, "iron");
  });
}

// ---- the clock tower
function clockTower(kit, look) {
  const rect = [TN, TW, TS, TE], c = corners(rect), mid = [(TN + TS) / 2, (TW + TE) / 2], r = (TS - TN) / 2;
  // The lower floors: three windows to Madison Street, one over the porch on each flank.
  const north = side(kit, look, [TN, TE], [TN, TW], [[mid[1], "three", "three", { wide: 4.3, top: 9.2, plain: true }]], 9.2);
  for (const v of [TW, TE]) {
    const ends = [[N, v], [TN, v]];
    flank(kit, look, ...(v < 0 ? [ends[1], ends[0]] : ends), -21.25, GATES[0]);
  }
  // The third floor, whose windows are arched and nearly four metres high.
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4], f = frame(kit, a, b);
    // corners() begins with the side to Sixth Street, then come Marion, Seventh and Madison.
    const list = i === 3 ? [[f.at(mid[1]), "centraltallthree", 2.05]] : i === 1 ? [] : [[f.at(-21.25), "centraltall", 0.7]];
    let last = 0;
    for (const [x, window, w] of list) {
      f.piece(last, x - w, 9.2, TBELT, look.blank);
      f.piece(x - w, x + w, 9.2, TBELT, look.one(window));
      last = x + w;
      kit.fine(() => {
        const all = window === "centraltall" ? [0] : [-1.3, 0, 1.3];
        for (const g of all) {
          hood(kit, f.p, x + g, 0.475, 13.86, 0.26, 0.26, 0.09);
          panel(kit, f.p, x + g, 9.44, 0.66);
        }
        kit.bar(f.p, x - w + 0.06, x + w - 0.06, 10.28, 10.45, 0.12, LIGHT);
      });
    }
    f.piece(last, f.long, 9.2, TBELT, look.blank);
    if (i === 0 || i === 2) kit.fine(() => {
      // A blind arch beside the window, half behind the roof of the block.
      const x = f.at(-18.5);
      kit.quad(f.p(x - 0.48, 11.3, 0.012), f.p(x + 0.48, 11.3, 0.012), f.p(x + 0.48, 13.86, 0.012), f.p(x - 0.48, 13.86, 0.012), DARK);
      hood(kit, f.p, x, 0.475, 13.86, 0.26, 0.26, 0.09);
      for (const g of [f.at(-21.25), x]) kit.bar(f.p, g - 0.85, g + 0.85, 15.05, 15.2, 0.05, CORBEL);
    });
    if (i === 3) {
      const [g, h] = [f.spot(f.at(mid[1]) - 2.05, 0), f.spot(f.at(mid[1]) + 2.05, 0)];
      kit.letters("CENTRAL SCHOOL", g, h, 14.68, 0.66, { ink: "terracotta", board: "darkbrick", out: 0.03 });
      kit.fine(() => {
        const x = f.at(mid[1]);
        kit.bar(f.p, x - 2.15, x + 2.15, 14.56, 14.66, 0.1, METAL);
        kit.bar(f.p, x - 2.15, x + 2.15, 15.36, 15.46, 0.1, METAL);
        for (const s of [-1, 1]) kit.bar(f.p, x + s * 2.55 - 0.42, x + s * 2.55 + 0.42, 0.2, 15.5, 0.05, BRICK, { under: false });
      });
    }
    kit.fine(() => corbels(kit, f.p, 0.8, f.long - 0.8, 15.78, 16.42, 0.16, { every: 0.36 }));
    pipe(kit, f.p, i === 0 ? 0.32 : f.long - 0.32, -1.7, 15.7);
  });
  for (const z of [8.99]) kit.band(c, z - 0.08, z + 0.08, 0.035, LIGHT, { under: false });
  kit.band(c, 16.42, 16.72, 0.12, METAL, { top: false });
  kit.band(c, 16.72, TBELT, 0.24, GUTTER);
  // The stage of the clocks, faced with metal from here on.
  c.forEach((a, i) => clockFace(kit, a, c[(i + 1) % 4]));
  // A steep roof on the square, cut off by two ledges.
  const rise = 22, h = r - 0.1, sq = (u, v = u) => [mid[0] - u, mid[1] - v, mid[0] + u, mid[1] + v];
  slopes(kit, sq(h), rise, sq(0.62, 1.1), 30.0);
  kit.band(corners(sq(0.62, 1.1)), 30.0, 30.24, 0.16, GUTTER);
  slopes(kit, sq(0.6, 1.08), 30.24, sq(0.5, 1.0), 30.8, "plain/slateroof");
  kit.band(corners(sq(0.5, 1.0)), 30.8, 31.0, 0.12, GUTTER);
  slopes(kit, sq(0.48, 0.98), 31.0, sq(0.32, 0.95), 31.9, "plain/slateroof");
  kit.band(corners(sq(0.32, 0.95)), 31.88, 32.07, 0.07, GUTTER);
  // The top is a little platform with a railing of iron, as the photographs have it. A hatch in it is a guess.
  const [l0, r0] = [mid[1] - 0.95, mid[1] + 0.95], [h0, h1] = [mid[1] - 0.85, mid[1] + 0.15];
  for (const q of [[mid[0] - 0.32, l0, mid[0] - 0.27, r0], [mid[0] + 0.27, l0, mid[0] + 0.32, r0], [mid[0] - 0.27, l0, mid[0] + 0.27, h0], [mid[0] - 0.27, h1, mid[0] + 0.27, r0]]) kit.flat(corners(q), 32.07, GUTTER);
  crest(kit, corners(sq(0.32, 0.95)), 32.07, 1.0, { posts: false });
  for (const v of [-0.95, 0.95]) kit.fine(() => {
    kit.beam([mid[0], mid[1] + v, 32], [mid[0], mid[1] + v, 34.4], 0.05, 0.05, IRON, { ends: false });
    kit.finial([mid[0], mid[1] + v], 34.2, 0.7, "iron");
  });
  // Round turrets on the corners, of drums set on each other, with pointed caps.
  for (const a of c) {
    kit.lathe(a, [[0.05, 15.95], [0.55, 16.7], [1.04, 17.0], [1.04, 17.2], [0.74, 17.35], [0.74, 23.75], [1.0, 24.1], [0.8, 24.42], [0.5, 24.95], [0.05, 26.0]], { sides: 12, skin: METAL });
    kit.fine(() => {
      for (let z = 18.2; z < 23.6; z += 0.9) kit.lathe(a, [[0.745, z - 0.05], [0.785, z], [0.745, z + 0.05]], { sides: 14, skin: CORBEL });
      kit.lathe(a, [[1.06, 24.1], [1.08, 24.2], [0.84, 24.4]], { sides: 14, skin: GUTTER });
      kit.lathe(a, [[0.05, 25.9], [0.12, 26.02], [0.04, 26.12], [0.03, 26.75]], { sides: 6, skin: IRON });
      kit.beam([a[0], a[1] - 0.24, 26.45], [a[0], a[1] + 0.24, 26.45], 0.09, 0.12, IRON);
      kit.beam([a[0] - 0.24, a[1], 26.45], [a[0] + 0.24, a[1], 26.45], 0.09, 0.12, IRON);
    });
  }
}
// One side of the stage: dark panels under a row of brackets, then a gable with the clock in a
// pointed niche.
function clockFace(kit, a, b) {
  const f = frame(kit, a, b), m = f.long / 2, p = (x, z, o = 0) => f.p(m + x, z, o), SILL = 19.2, OUT = 0.42, IN = 0.08;
  const half = 2.78, foot = 21.85, apex = 25.55, line = (x) => foot + ((apex - foot) * (half - Math.abs(x))) / half;
  kit.quad(p(-m, TBELT), p(m, TBELT), p(m, 22.1), p(-m, 22.1), METAL);
  kit.bar(p, -3, 3, 18.95, SILL, 0.58, GUTTER);
  // The niche: two arcs that meet in a point.
  const w = 1.5, spring = 20.35, R = 2 * w, arc = Array.from({ length: 7 }, (_, i) => { const t = (i * Math.PI) / 18; return [w - R + R * Math.cos(t), spring + R * Math.sin(t)]; }), tip = arc[6][1];
  for (const s of [-1, 1]) {
    // Half of the gable with its half of the niche cut out, in strips from the arc to the coping.
    const flat = (row) => kit.plane(s > 0 ? row : row.reverse(), METAL), q = (x, z, o = OUT) => p(s * x, z, o);
    flat([q(w, SILL), q(half, SILL), q(half, foot), q(w, line(w))]);
    for (let i = 1; i < 7; i++) flat([q(arc[i][0], arc[i][1]), q(arc[i - 1][0], arc[i - 1][1]), q(arc[i - 1][0], line(arc[i - 1][0])), q(arc[i][0], line(arc[i][0]))]);
    f.face([q(w, SILL), q(w, SILL, IN), q(w, spring, IN), q(w, spring)], [-s, 0, 0], CORBEL);
    for (let i = 1; i < 7; i++) f.face([q(...arc[i - 1]), q(...arc[i - 1], IN), q(...arc[i], IN), q(...arc[i])], [-s, -0.5, 0], CORBEL);
    f.face([q(half, SILL), q(half, SILL, 0), q(half, foot, -0.3), q(half, foot)], [s, 0, 0], METAL);
    f.face([q(half + 0.12, foot - 0.12, OUT + 0.14), q(0, apex + 0.1, OUT + 0.14), q(0, apex + 0.1, -2.1), q(half + 0.12, foot - 0.12, -0.25)], [s, 1, 0], ROOF);
    kit.fine(() => {
      kit.beam(q(half + 0.1, foot - 0.05, OUT + 0.08), q(0, apex + 0.08, OUT + 0.08), 0.42, 0.2, GUTTER);
      kit.bar(p, s * half - 0.22, s * half + 0.22, foot - 0.62, foot - 0.12, OUT + 0.18, METAL);
      // Mouldings round the niche, on short colonnettes.
      for (const [k, o, t] of [[0.09, OUT + 0.08, 0.17], [0.36, OUT + 0.04, 0.1]]) for (let i = 1; i < 7; i++) {
        const g = ([x, z], j) => { const tt = (j * Math.PI) / 18; return q(x + k * Math.cos(tt), z + k * Math.sin(tt) + (j === 6 ? k * 0.35 : 0), o); };
        kit.beam(g(arc[i - 1], i - 1), g(arc[i], i), t, t, i % 2 ? METAL : METAL, { ends: false });
      }
      for (const [k, t] of [[0.12, 0.2], [0.42, 0.14]]) {
        kit.bar(p, s * (w + k) - t / 2, s * (w + k) + t / 2, SILL, spring - 0.18, OUT + 0.12, METAL, { under: false });
        kit.bar(p, s * (w + k) - t / 2 - 0.05, s * (w + k) + t / 2 + 0.05, spring - 0.18, spring + 0.02, OUT + 0.17, CORBEL);
      }
    });
  }
  kit.plane([p(-w, SILL, IN), p(w, SILL, IN), ...arc.slice(0, 6).map(([x, z]) => p(x, z, IN)), p(0, tip, IN), ...arc.slice(0, 6).reverse().map(([x, z]) => p(-x, z, IN))], METAL);
  // The dials. The early view from Sixth Street shows hands on a dial as dark as the niche, the later
  // ones a dark disc in a broad white ring and no hands.
  const g = f.spot(0, IN), h = f.spot(f.long, IN);
  kit.during(1850, 1891.5, () => clock(kit, g, h, 20.55, 1.05, { face: "brick", ring: "maroon", hour: 2.72, out: 0.09, hands: "sandstone" }));
  kit.during(1891.5, 1950, () => {
    const disc = (r, o, skin) => kit.plane(Array.from({ length: 24 }, (_, i) => p(r * Math.cos((i * Math.PI) / 12), 20.55 + r * Math.sin((i * Math.PI) / 12), IN + o)), skin);
    disc(1.2, 0.08, "plain/white");
    disc(0.82, 0.1, "plain/brown");
    kit.fine(() => {
      for (let i = 0; i < 6; i++) kit.beam(p(0.28 * Math.cos((i * Math.PI) / 6), 20.55 + 0.28 * Math.sin((i * Math.PI) / 6), IN + 0.12), p(-0.28 * Math.cos((i * Math.PI) / 6), 20.55 - 0.28 * Math.sin((i * Math.PI) / 6), IN + 0.12), 0.04, 0.02, METAL, { ends: false });
      disc(0.09, 0.14, "plain/gold");
    });
  });
  kit.fine(() => {
    // A rosette over the dial, and the frieze of panels, brackets and balls.
    kit.plane(Array.from({ length: 12 }, (_, i) => p(0.26 * Math.cos((i * Math.PI) / 6), 22.25 + 0.26 * Math.sin((i * Math.PI) / 6), IN + 0.05)), CORBEL);
    for (const x of [-0.85, 0.85]) {
      kit.bar(p, x - 0.62, x + 0.62, 17.12, 17.85, 0.03, "glass/slate", { under: false });
      for (const [x0, x1, z0, z1] of [[x - 0.7, x - 0.62, 17.05, 17.92], [x + 0.62, x + 0.7, 17.05, 17.92], [x - 0.7, x + 0.7, 17.85, 17.95]]) kit.bar(p, x0, x1, z0, z1, 0.09, METAL);
    }
    for (let i = 0; i < 8; i++) {
      const x = -2.35 + (i * 4.7) / 7;
      kit.bar(p, x - 0.13, x + 0.13, 18.35, 18.95, 0.42, METAL, { top: false });
      if (i % 2 || i === 0) { const o = f.spot(m + x, 0.3); kit.lathe(o, [[0.02, 17.98], [0.15, 18.08], [0.17, 18.2], [0.1, 18.34]], { sides: 8, skin: METAL }); }
    }
    kit.finial(p(0, 0, 0.3).slice(0, 2), apex, 1.75, "iron");
  });
}

// ---- the south tower
function southTower(kit, look) {
  const rect = [MN, MW, MS, ME], c = corners(rect), mid = [(MN + MS) / 2, (MW + ME) / 2], r = (MS - MN) / 2;
  side(kit, look, [MS, MW], [MS, ME], [[mid[1], "three", "three", { wide: 4.3, top: 9.2, plain: true }]], 9.2);
  for (const v of [MW, ME]) {
    const ends = [[S, v], [MS, v]];
    flank(kit, look, ...(v < 0 ? ends : ends.reverse()), 20.95, GATES[1]);
  }
  c.forEach((a, i) => {
    const b = c[(i + 1) % 4], f = frame(kit, a, b), x = i === 1 ? f.at(mid[1]) : f.at(20.95), w = i === 1 ? 2.05 : 0.7;
    if (i === 3) return f.piece(0, f.long, 9.2, SEAVE, look.blank);
    f.piece(0, x - w, 9.2, SEAVE, look.blank);
    f.piece(x - w, x + w, 9.2, SEAVE, look.one(i === 1 ? "centraltallthree" : "centraltall"));
    f.piece(x + w, f.long, 9.2, SEAVE, look.blank);
    kit.fine(() => {
      for (const g of i === 1 ? [-1.3, 0, 1.3] : [0]) {
        hood(kit, f.p, x + g, 0.475, 13.86, 0.26, 0.26, 0.09);
        panel(kit, f.p, x + g, 9.44, 0.66);
      }
      kit.bar(f.p, x - w + 0.06, x + w - 0.06, 10.28, 10.45, 0.12, LIGHT);
      if (i !== 1) kit.quad(f.p(f.at(18) - 0.48, 11.3, 0.012), f.p(f.at(18) + 0.48, 11.3, 0.012), f.p(f.at(18) + 0.48, 13.9, 0.012), f.p(f.at(18) - 0.48, 13.9, 0.012), DARK);
      corbels(kit, f.p, 0.5, f.long - 0.5, 15.6, 16.2, 0.12, { every: 0.36 });
    });
  });
  cornice(kit, c, SEAVE, { closed: true });
  // A pointed roof with a small gable on each slope and a pinnacle at each corner.
  const z0 = SEAVE + 0.2, h = r + OVER + 0.05, peak = 29.18, k = h / (peak - z0), sq = (u) => [mid[0] - u, mid[1] - u, mid[0] + u, mid[1] + u];
  slopes(kit, sq(h), z0, sq(0.06), peak);
  for (let i = 0; i < 4; i++) kit.at({ at: mid, turn: i * 90 }, () => {
    // Here -v is outward.
    const v = -(h - (19.7 - z0) * k) - 0.12, half = 1.45, eave = 22.3, top = 24.2, deep = (z) => -(h - (z - z0) * k) + 0.05;
    const line = (x) => eave + ((top - eave) * (half - Math.abs(x))) / half;
    kit.plane([[-half, v, 19.5], [half, v, 19.5], [half, v, eave], [0, v, top], [-half, v, eave]], METAL);
    for (const s of [-1, 1]) {
      facing(kit, [[s * half, v, 19.5], [s * half, v, eave], [s * half, deep(eave), eave]], [s, 0, 0], METAL);
      facing(kit, [[s * (half + 0.18), v - 0.14, eave - 0.2], [0, v - 0.14, top + 0.08], [0, deep(top), top + 0.08], [s * (half + 0.18), deep(eave - 0.2), eave - 0.2]], [s, 0, 1], ROOF);
    }
    kit.plane([[-0.55, v - 0.02, 20.1], [0.55, v - 0.02, 20.1], [0.55, v - 0.02, 21.5], [0.32, v - 0.02, 22.05], [0, v - 0.02, 22.5], [-0.32, v - 0.02, 22.05], [-0.55, v - 0.02, 21.5]], "plain/brown");
    kit.fine(() => {
      for (const s of [-1, 1]) {
        kit.beam([s * (half + 0.15), v - 0.08, eave - 0.12], [0, v - 0.08, top + 0.06], 0.3, 0.16, GUTTER);
        kit.beam([s * 0.62, v - 0.06, 20.0], [s * 0.62, v - 0.06, 21.5], 0.14, 0.12, METAL);
        kit.beam([s * 0.62, v - 0.06, 21.5], [s * 0.36, v - 0.06, 22.12], 0.14, 0.12, METAL);
        kit.beam([s * 0.36, v - 0.06, 22.12], [0, v - 0.06, 22.6], 0.14, 0.12, METAL);
        kit.beam([s * 1.05, v - 0.05, 19.6], [s * 1.05, v - 0.05, line(1.05) - 0.1], 0.16, 0.12, METAL);
      }
      kit.box([-half - 0.1, v - 0.16, 19.5], [half + 0.1, v, 19.72], CORBEL);
      for (let x = -0.4; x < 0.5; x += 0.2) kit.beam([x, v - 0.035, 20.15], [x, v - 0.035, 21.6], 0.05, 0.02, METAL, { ends: false });
      kit.finial([0, v], top, 1.2, "iron");
    });
    // The pinnacle stands in the corner of the roof.
    const g = h - 0.85;
    kit.lathe([-g, -g], [[0.38, z0], [0.38, 18.5], [0.3, 18.6], [0.3, 21.2], [0.46, 21.5], [0.05, 22.95]], { sides: 8, skin: METAL });
    kit.finial([-g, -g], 22.9, 0.8, "iron");
  });
  // The weathervane.
  kit.beam([...mid, peak - 0.2], [...mid, 32.4], 0.07, 0.07, IRON, { ends: false });
  kit.fine(() => {
    kit.lathe(mid, [[0.3, peak - 0.35], [0.12, peak], [0.2, peak + 0.25], [0.05, peak + 0.45]], { sides: 8, skin: IRON });
    kit.lathe(mid, [[0.04, 30.2], [0.15, 30.35], [0.04, 30.5]], { sides: 8, skin: IRON });
    for (const [u, v] of [[0.55, 0], [0, 0.55]]) kit.beam([mid[0] - u, mid[1] - v, 30.95], [mid[0] + u, mid[1] + v, 30.95], 0.04, 0.04, IRON);
    kit.beam([mid[0] - 0.5, mid[1] - 0.6, 31.7], [mid[0] + 0.5, mid[1] + 0.6, 31.7], 0.03, 0.06, "plain/gold");
    facing(kit, [[mid[0] - 0.5, mid[1] - 0.6, 31.5], [mid[0] - 0.5, mid[1] - 0.6, 31.92], [mid[0] - 0.18, mid[1] - 0.22, 31.7]], null, "plain/gold");
    kit.finial(mid, 32.3, 0.4, "gold");
  });
}

// ---- porches, stairs and stacks
// A porch in the corner between a tower and the block, with an arch on carved columns and steps
// between sloping cheeks. The doors stand open into the tower, see school/. end is the outer wall of
// the tower, s the side.
function porch(kit, end, s) {
  const north = end < 0, wall = north ? (s < 0 ? TW : TE) : s < 0 ? MW : ME, way = north ? 1 : -1, OUT = 0.9;
  const u0 = end + way * 0.63, u1 = north ? N : S, v = wall + s * OUT, m = (u0 + u1) / 2, long = Math.abs(u1 - u0);
  const a = [s < 0 ? Math.min(u0, u1) : Math.max(u0, u1), v], b = [s < 0 ? Math.max(u0, u1) : Math.min(u0, u1), v], f = frame(kit, a, b), { p } = f, c = long / 2;
  const half = 0.92, crown = 4.1, spring = 3.42, top = 5.14, arc = Array.from({ length: 9 }, (_, i) => { const t = Math.PI - (i * Math.PI) / 8; return [half * Math.cos(t), spring + (crown - spring) * Math.sin(t)]; });
  kit.solid(Math.min(u0, u1), Math.min(v, wall), Math.max(u0, u1), Math.max(v, wall));
  // The front with its arch, light stone over brick, and the cheek away from the block.
  for (const e of [-1, 1]) {
    f.face([[c + e * half, 0], [c + (e * long) / 2, 0], [c + (e * long) / 2, 2.6], [c + e * half, 2.6]].map((q) => p(...q)), [0, 0, 1], BRICK);
    f.face([[c + e * half, 2.6], [c + (e * long) / 2, 2.6], [c + (e * long) / 2, top], [c + e * half, top]].map((q) => p(...q)), [0, 0, 1], LIGHT);
    f.face([p(c + e * half, 0), p(c + e * half, 0, -OUT), p(c + e * half, spring, -OUT), p(c + e * half, spring)], [-e, 0, 0], BRICK);
  }
  for (let i = 1; i < 9; i++) {
    const [g, h] = [arc[i - 1], arc[i]];
    kit.quad(p(c + g[0], g[1]), p(c + h[0], h[1]), p(c + h[0], top), p(c + g[0], top), LIGHT);
    kit.quad(p(c + g[0], g[1], -OUT), p(c + h[0], h[1], -OUT), p(c + h[0], h[1]), p(c + g[0], g[1]), LIGHT);
  }
  facing(kit, [[u0, wall, 0], [u0, v, 0], [u0, v, top], [u0, wall, top]], [-way, 0, 0], BRICK);
  const under = kit.ground(m, v) - 0.3, box = (g, z0, z1, skin, more) => kit.box([Math.min(u0, u1) - g, Math.min(v - (s < 0 ? g : 0), wall), z0], [Math.max(u0, u1) + (north ? 0 : g), Math.max(v + (s > 0 ? g : 0), wall), z1], skin, more);
  kit.box([Math.min(u0, u1), Math.min(v, wall), under], [Math.max(u0, u1), Math.max(v, wall), 0], STONE);
  box(0.16, top - 0.16, top + 0.06, GUTTER, { under: true });
  box(0.02, top + 0.06, 5.6, LIGHT);
  kit.fine(() => {
    for (const e of [-1, 1]) {
      // A column with a carved capital, on a plinth.
      const [x, y] = p(c + e * (half + 0.2), 0, 0.14).slice(0, 2);
      kit.lathe([x, y], [[0.21, 0], [0.21, 0.22], [0.17, 0.3], [0.15, 0.38], [0.145, 2.42], [0.18, 2.48]], { sides: 10, skin: LIGHT });
      kit.lathe([x, y], [[0.17, 2.48], [0.2, 2.6], [0.29, 2.88], [0.3, 2.94]], { sides: 8, skin: LIGHT });
      kit.box([x - 0.3, y - 0.3, 2.94], [x + 0.3, y + 0.3, 3.1], LIGHT, { under: true });
      for (let i = 0; i < 8; i++) kit.beam([x + 0.17 * Math.cos((i * Math.PI) / 4), y + 0.17 * Math.sin((i * Math.PI) / 4), 2.55], [x + 0.29 * Math.cos((i * Math.PI) / 4), y + 0.29 * Math.sin((i * Math.PI) / 4), 2.86], 0.09, 0.05, LIGHT);
      kit.bar(p, c + e * (half + 0.2) - 0.3, c + e * (half + 0.2) + 0.3, 3.1, 3.42, 0.3, LIGHT);
    }
    // The ring of the arch, and leaves on the parapet.
    for (let i = 1; i < 9; i++) {
      const far = ([x, y]) => p(c + x * 1.28, spring + (y - spring) * 1.42, 0.09), near = ([x, y]) => p(c + x, y, 0.09);
      kit.quad(near(arc[i - 1]), near(arc[i]), far(arc[i]), far(arc[i - 1]), LIGHT);
      kit.quad(far(arc[i - 1]), far(arc[i]), p(c + arc[i][0] * 1.28, spring + (arc[i][1] - spring) * 1.42), p(c + arc[i - 1][0] * 1.28, spring + (arc[i - 1][1] - spring) * 1.42), LIGHT);
    }
    for (let i = 0; i < 7; i++) {
      const x = 0.3 + (i * (long - 0.6)) / 6;
      kit.plane(Array.from({ length: 8 }, (_, j) => p(x + 0.16 * Math.cos((j * Math.PI) / 4), 5.4 + (i % 2 ? 0.02 : 0.06) + 0.15 * Math.sin((j * Math.PI) / 4), 0.07)), CORBEL);
    }
  });
  // The steps. Their cheeks slope with them and end in a low block.
  const RUN = 3.9, foot = Math.min(-0.9, kit.ground(m, v + s * RUN) + 0.05), h = 1.02;
  kit.steps([m, v], [0, s], { wide: 2 * h, top: 0, skin: "ashlar/granite", sides: "ashlar/granite", tread: Math.max(0.28, RUN / Math.max(1, Math.floor(-foot / 0.18 + 1))) });
  for (const e of [-1, 1]) {
    const u = m + e * (h + 0.16), g = (d0, z, o) => [u + o, v + s * d0, z];
    for (const o of [-0.16, 0.16]) facing(kit, [g(0, foot - 0.3, o), g(RUN, foot - 0.3, o), g(RUN, foot + 0.32, o), g(0, 0.42, o)], [o, 0, 0], STONE);
    facing(kit, [g(0, 0.42, -0.16), g(0, 0.42, 0.16), g(RUN, foot + 0.32, 0.16), g(RUN, foot + 0.32, -0.16)], [0, 0, 1], LIGHT);
    facing(kit, [g(RUN, foot - 0.3, -0.16), g(RUN, foot - 0.3, 0.16), g(RUN, foot + 0.32, 0.16), g(RUN, foot + 0.32, -0.16)], [0, s, 0], STONE);
    kit.solid(u - 0.2, Math.min(v, v + s * RUN), u + 0.2, Math.max(v, v + s * RUN));
  }
}
// A stair of boards in the corner between a pavilion and the block, up to a door at u.
function stair(kit, u, s) {
  const v = s < 0 ? W : E, way = u < 0 ? -1 : 1, u0 = u + way * 0.04, u1 = u + way * 2.4, FLOOR = 0.7, LAND = 1.55, END = 5.95;
  const [l, r] = [Math.min(u0, u1), Math.max(u0, u1)], at = (d) => v + s * d, low = (d) => kit.ground((l + r) / 2, at(d)), foot = low(END), BOARD = "boards/weathered";
  kit.solid(l, Math.min(v, at(END)), r, Math.max(v, at(END)));
  const slope = (d) => FLOOR + ((foot + 0.12 - FLOOR) * (d - LAND)) / (END - LAND);
  for (const x of [l, r]) {
    // Closed at the sides to a coping that follows the steps.
    const out = (x === u1), g = (d, z) => [x, at(d), z];
    facing(kit, [g(LAND, foot - 0.3), g(END, foot - 0.3), g(END, slope(END) + 0.3), g(LAND, FLOOR + 0.28)], null, BOARD);
    if (out) {
      // The way into the basement, dark under the landing.
      facing(kit, [g(0, -0.2), g(LAND, -0.2), g(LAND, FLOOR + 0.28), g(0, FLOOR + 0.28)], null, BOARD);
      facing(kit, [g(LAND - 0.12, low(LAND) - 0.2), g(LAND, low(LAND) - 0.2), g(LAND, -0.2), g(LAND - 0.12, -0.2)], [way, 0, 0], BOARD);
      facing(kit, [[x - way * 0.35, at(0), low(0) - 0.2], [x - way * 0.35, at(LAND), low(LAND) - 0.2], [x - way * 0.35, at(LAND), -0.2], [x - way * 0.35, at(0), -0.2]], [way, 0, 0], BLACK);
    }
    kit.beam(g(0, FLOOR + 0.31), g(LAND, FLOOR + 0.31), 0.16, 0.07, LIGHT);
    kit.beam(g(LAND, FLOOR + 0.31), g(END + 0.05, slope(END) + 0.33), 0.16, 0.07, LIGHT);
  }
  facing(kit, [[l, at(0), FLOOR], [r, at(0), FLOOR], [r, at(LAND), FLOOR], [l, at(LAND), FLOOR]], [0, 0, 1], "deck/plank");
  facing(kit, [[l, at(LAND), FLOOR - 0.12], [r, at(LAND), FLOOR - 0.12], [r, at(END), foot], [l, at(END), foot]], [0, 0, 1], "deck/plank");
  kit.fine(() => {
    const n = Math.max(2, Math.round((FLOOR - foot) / 0.17)), run = (END - LAND) / n, rise = (FLOOR - foot) / n;
    for (let i = 0; i < n; i++) {
      const z = FLOOR - (i + 1) * rise, d = LAND + i * run;
      facing(kit, [[l, at(d), z], [r, at(d), z], [r, at(d), z + rise], [l, at(d), z + rise]], [0, s, 0], BOARD);
      facing(kit, [[l, at(d), z], [r, at(d), z], [r, at(d + run + 0.03), z], [l, at(d + run + 0.03), z]], [0, 0, 1], "deck/plank");
    }
  });
}
// Tall stacks with panels in three tiers and a corbelled top, and the vents on the deck.
function stacks(kit) {
  const tall = (u0, v0, u1, v1, z0, top) => {
    const c = corners([u0, v0, u1, v1]);
    kit.box([u0, v0, z0], [u1, v1, top], BRICK);
    kit.band(c, top - 0.62, top - 0.4, 0.09, BRICK);
    kit.band(c, top - 0.4, top - 0.12, 0.2, DARK);
    kit.fine(() => {
      kit.box([u0 + 0.12, v0 + 0.12, top], [u1 - 0.12, v1 - 0.12, top + 0.02], BLACK);
      kit.band(c, top - 0.12, top + 0.03, 0.14, DARK);
      c.forEach((a, i) => {
        const b = c[(i + 1) % 4], p = onto(kit, a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(l / 0.42));
        for (let z = top - 2.75; z > z0 + 0.2; z -= 2.05) {
          kit.bar(p, 0, l, z + 1.82, z + 1.98, 0.07, BRICK);
          for (let k = 0; k <= n; k++) { const x = Math.min(l - 0.07, Math.max(0.07, (k * l) / n)); kit.bar(p, x - 0.07, x + 0.07, z + 0.1, z + 1.82, 0.06, BRICK, { top: false }); }
        }
      });
    });
  };
  tall(PN - 0.12, -13.86, PN + 0.7, -12.0, 11.2, 21.16);
  tall(PS - 0.7, 7.1, PS + 0.12, 8.9, DECK - 0.4, 20.7);
  // A lower one stands beside it in CX, and a broad vent on the north half in the views from the north.
  kit.chimney([9.4, 8], DECK - 0.3, 18.9, { wide: 1.6, deep: 0.9, skin: BRICK });
  const low = [-11.8, -6.4, -9.2, -4.6];
  kit.box([low[0], low[1], DECK - 0.1], [low[2], low[3], 16.75], "boards/brown");
  kit.band(corners(low), 16.75, 17.0, 0.35, GUTTER);
  kit.flat(corners(low), 17.0, "tinroof/tin");
}
