// The second Occidental Hotel, on the wedge between Mill and James Streets: the building of
// 1884 and the longer one of 1887 to 1889, which reached Second Street. Burnt on 6 June 1889.
//
// Measured, in EB, DZ and CC by seattle/fits/fit_first_street_car.py: the whole front of 1884
// on Mill Street. Its windows, oriels and strips of quoins, the levels of its courses, the bank
// with its arches over a basement, the shops with their entrances and steps, and the count of
// dormers and chimneys. From the maps of 1884 and 1888: the other outlines, three storeys and a
// basement under a mansard, heights of 64 feet in the middle and 75 feet at the west tip.
// In DX and ED by seattle/fits/fit_mill_street_hotel.py: the west end with its pair of windows on
// each floor and its door, and the wall on James Street with the places of its three oriels.
// Guesses: the shops east of the second entrance, the front of 1888 beyond the old corner, the
// windows between the oriels on James Street and all colours.
import { register } from "./index.js";
import { grow } from "../build.js";
import { along, dormer, mansard, oriel, outline, piers, rank, span } from "./burnt-parts.js";

const two = { up: "hotel", n: 2 }, three = { up: "hotel", n: 3 }, one = { up: "hotel" };
const bay = (wide = 6) => ({ wide, oriel: 1 });
const glass = { low: { window: "roundpair" } };

// The front on Mill Street, in metres from its west corner: the east edges of the strips of
// quoins, the middles of the windows between them, and those of the oriels.
const STRIPS = [6.25, 11.42, 18.52, 25.84, 33.19, 38.1, 44.2], WINDOWS = [7.96, 10.03, 12.8, 14.99, 17.17, 27.2, 29.4, 31.58, 34.69, 36.85, 45.42, 47.51];
const HALF = 2.21, ORIELS = [3.45, 22.15, 41.04], DORMERS = [3.6, 36.6, 41.8, 47], CHIMNEYS = [11.8, 19.2, 26.6, 34.1, 39, 44.5];
// Below them: the arched windows of the bank, the openings of the basement as [from, to], and
// between the piers of the shops the glass and the recessed entrances.
const BANK = [2.6, 7.95, 9.95, 12.7, 14.95, 17.1], CELLAR = [[2.45, 3.65], [7.2, 10.45], [12.1, 13.2]];
const GLASS = [[19.46, 20.75], [23.58, 25.26], [26.4, 28.1], [30.71, 32.6], [36, 37.4], [38.6, 40.1], [42.75, 43.55], [44.6, 45.6], [48.1, 48.9]];
const DOORS = [[20.95, 23.07], [28.36, 30.33], [33.5, 35.5], [40.3, 42.4], [45.8, 47.8]];
// What the longer building had beyond.
const MORE = { strips: [49.9, 56.4, 62.9, 69.9], windows: [51.4, 53.4, 55, 64.2, 66.3, 68.4], oriels: [59.4], dormers: [52.4, 59.4, 66.3], chimneys: [49.3, 56.1, 62.6], glass: [[51.2, 52.6], [55.2, 55.9], [56.9, 58.2], [60.9, 62.2], [63.4, 65], [67.6, 69.1]], doors: [[52.9, 54.9], [58.4, 60.5], [65.3, 67.3]] };

register("occidental", (kit, record, plan) => {
  const ring = outline(plan), n = ring.length, long = n > 6;
  const low = 5.32, each = 4.97, floors = [low, each, each], top = low + 2 * each;
  const face = kit.facade({ on: "plain", paint: "canvas", trim: "cream", window: "hotel", lit: 0.4 });
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys: 3, first: low, lit: 0.25 });
  // The oriels are square boxes with four windows in front and a narrow one in each side.
  const hung = { out: 0.96, slant: 0.1, cresting: false, high: 1.15, brow: 0.6, side: 1, face: { ...face, window: "hotelslit", top: "hotelslit" }, window: "hotelfour" };
  const james = [{ wide: 2.4, ...one }, bay(4.92), { wide: 4.33, ...two }, { wide: 5.8, ...three }, bay(4.92), { wide: 5.7, ...three }, { wide: 4.18, ...two, low: "door" }, bay(4.92), { wide: 5.05, ...two, ...glass, low: "blank" }];
  const east = [{ wide: 2.4, ...one }, { wide: 6, ...three, low: "blank" }, bay(6), { wide: 6, ...three, low: "blank" }, { wide: 2.4, ...one, low: "blank" }];
  // Each front in turn: Mill Street from the tip, the cut corner, Second Street, James Street.
  const fronts = long ? { 1: [{ wide: 1, ...two }], 2: east, 8: james, 9: [{ wide: 1, low: "blank" }] }
    : { 1: [{ wide: 2.4, ...one }, bay(5.5), { wide: 2.4, ...one }], 4: james, 5: [{ wide: 1, low: "blank" }] };
  const tip = n - 1, chimneys = [];

  const deck = mansard(kit, ring, top + 0.75, 4.4, { inset: 1.35, cresting: false, skin: "slateroof/slateroof", trim: "cream" });
  mill(kit, ring[0], ring[1], { long, low, each, top, face, hung });
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], l = span(a, b), parts = fronts[i];
    if (!i) {
      kit.cornice([a, b], top - 0.35, { high: 1.15, out: 0.8, skin: "cream", every: 0.55, closed: false });
      const more = long ? MORE : { dormers: [], chimneys: [l - 0.6] };
      // Those over an oriel stand forward on it, in DX.
      for (const x of [...DORMERS, ...more.dormers]) {
        const fore = [...ORIELS, ...(long ? MORE.oriels : [])].some((m) => Math.abs(m - x) < 1);
        dormer(kit, a, b, x, top + 0.8, { wide: 3, n: 1, high: 3.2, deep: fore ? 2.5 : 1.7, face: { ...face, window: "roundtriple" }, rise: 0.8, back: fore ? -0.4 : 0.4 });
      }
      dormer(kit, a, b, 14.7, top + 1.6, { wide: 1.5, n: 1, high: 2.1, deep: 1.7, face: { ...face, window: "round" }, rise: 0.4, back: 0.4 });
      for (const x of [...CHIMNEYS, ...more.chimneys]) chimneys.push([a, b, x]);
      continue;
    }
    if (!parts) {
      kit.wall(a, b, top + 0.8, { ...rear, bays: Math.max(1, Math.round(l / 3.2)) });
      continue;
    }
    const { mids, edges } = rank(kit, a, b, { floors, parts, face, hung, piers: 0.62, out: 0.2, shop: { paint: "cream", trim: "maroon" } });
    kit.cornice([a, b], top - 0.35, { high: 1.15, out: 0.8, skin: "cream", every: 0.55, closed: false });
    // The foot of the wall is plastered.
    kit.quad(kit.onWall(a, b)(0, -2.6, 0.02), kit.onWall(a, b)(l, -2.6, 0.02), kit.onWall(a, b)(l, 0.02, 0.02), kit.onWall(a, b)(0, 0.02, 0.02), "plain/cream");
    if (i === tip) west(kit, a, b, { low, each, top });
    kit.fine(() => {
      const p = kit.onWall(a, b);
      // Pediments between the floors on the oriels, curved ones above the cornice.
      parts.forEach((q, k) => {
        if (q.oriel || parts.length === 1) pediments(kit, a, b, mids[k], Math.min(edges[k + 1] - edges[k], 4.6) * 0.42, q.oriel ? hung.out : 0.15, low + each, top);
      });
      // Columns before the shops, in pairs.
      if (parts.length > 5) parts.forEach((q, k) => {
        if (q.low && q.low !== "shop") return;
        const w = edges[k + 1] - edges[k], c = Math.max(1, Math.round(w / 2.1));
        for (let j = 0; j < c; j++) {
          const x = edges[k] + ((j + 0.5) * w) / c;
          kit.cylinder(p(x, 0, 0.2).slice(0, 2), 0.5, low - 0.75, 0.13, 0.11, { sides: 8, skin: "castiron/cream", cap: false });
          kit.bar(p, x - 0.2, x + 0.2, 0, 0.5, 0.36, "plain/cream");
          kit.bar(p, x - 0.2, x + 0.2, low - 0.75, low - 0.45, 0.36, "plain/cream");
        }
      });
      kit.bar(p, 0, l, low - 0.45, low + 0.16, 0.3, "plain/cream");
      parapet(kit, p, l, top);
    });
    // Dormers over the windows, chimneys between them.
    parts.forEach((q, k) => {
      const w = edges[k + 1] - edges[k], round = { ...face, window: "round" };
      if (i === tip) return;
      if (w > 5.4 && !q.oriel) for (const s of [-0.25, 0.25]) dormer(kit, a, b, mids[k] + s * w, top + 0.8, { wide: 1.65, high: 3.05, deep: 1.7, face: round, rise: 0.6, back: 0.4 });
      else if (w > 1.9) dormer(kit, a, b, mids[k], top + 0.8, { wide: q.oriel ? 3 : 1.65, n: 1, high: q.oriel ? 3.2 : 3.05, deep: q.oriel ? 2.5 : 1.7, face: q.oriel ? { ...face, window: "roundtriple" } : round, rise: q.oriel ? 0.8 : 0.6, back: q.oriel ? -0.4 : 0.4 });
      if (k && !(i === (long ? 8 : 4)) && k % 2 === 0) chimneys.push([a, b, edges[k]]);
    });
  }
  // On James Street, counted from the west in DX. The two farthest are guesses.
  for (const x of [12, 17.3, 23.8, 30.5, 37.5]) chimneys.push([ring[tip - 1], ring[tip], span(ring[tip - 1], ring[tip]) - x]);
  for (const [a, b, x] of chimneys) piers(kit, a, b, [x], top + 0.8, top + 5.1, { wide: 0.5, deep: 0.5, skin: "plain/canvas", cap: "plain/cream" });
  kit.fine(() => {
    // A chimney standing in the roof here and there.
    for (const [a, b, x] of chimneys.filter((_, i) => i % 3 === 1)) kit.chimney(along(a, b, x, -3.6), top + 4, top + 7, { wide: 0.9, deep: 0.7 });
  });

  // The tower-like mansard over the west tip.
  const a = ring[0], b = ring[1], j = ring[tip], i = ring[tip - 1], z = top + 0.8;
  const cap = [along(a, b, 0.05), along(a, b, 7.4), along(j, i, 7.4), along(j, i, 0.05)], up = grow(cap, -0.9), head = z + 4.85;
  for (let k = 0; k < 4; k++) kit.plane([[...cap[k], z], [...cap[(k + 1) % 4], z], [...up[(k + 1) % 4], head], [...up[k], head]], "slateroof/slateroof");
  kit.flat(up, head, "tarroof/tar");
  kit.cornice(up, head - 0.35, { high: 0.55, out: 0.3, skin: "cream", style: "plain" });
  const wide = span(j, a);
  dormer(kit, j, a, wide / 2, z + 0.9, { wide: 1.5, high: 2.45, deep: 1.7, face: { ...face, window: "round" }, rise: 0.8, back: 0.35 });
  piers(kit, j, a, [0.2, wide - 0.2], z, z + 4.1, { wide: 0.55, deep: 0.55, skin: "plain/canvas", cap: "plain/cream" });
  kit.post([(up[0][0] + up[2][0]) / 2, (up[0][1] + up[2][1]) / 2], head, head + 9, 0.12, "plain/white");

  // The way into the bank.
  kit.fine(() => {
    const p = kit.onWall(j, a), m = wide / 2, r = 1.38, rise = 0.85, foot = 3.25;
    const arc = Array.from({ length: 9 }, (_, k) => p(m + r * Math.cos((k * Math.PI) / 8), foot + rise * Math.sin((k * Math.PI) / 8), 0.04));
    kit.plane([p(m - r, 0.6, 0.04), p(m + r, 0.6, 0.04), ...arc], "plain/black");
    kit.bar(p, m - r, m + r, foot - 0.12, foot + 0.06, 0.12, "plain/brown");
    kit.bar(p, m - 0.05, m + 0.05, 0.6, foot, 0.1, "plain/maroon");
    kit.arch(j, a, { at: m, foot, wide: 2 * r, high: rise, thick: 0.35, out: 0.16, skin: "plain/cream" });
    for (const x of [m - r - 0.2, m + r + 0.2]) kit.bar(p, x - 0.18, x + 0.18, 0, foot, 0.2, "plain/cream");
    kit.letters("BANK", along(j, a, m - 0.7, 0.1), along(j, a, m + 0.7, 0.1), foot + 0.15, 0.36, { ink: "gold", board: "black" });
    kit.box([...along(j, a, m - 1.4, 1), 0].map((v, k) => v - (k < 2 ? 0.0 : 0)), [...along(j, a, m + 1.4, 1.02), 0.3], "plain/sandstone");
    // Brokers had the basement in DZ: a board cut to the arch, with an oval at each end. The line above the word cannot be read.
    // The places of the other two boards are guesses.
    if (long) {
      const q = kit.onWall(a, b), g = 0.13, cut = Array.from({ length: 9 }, (_, k) => [8.82 - 1.6 * Math.cos((k * Math.PI) / 8), -1.16 + 0.5 * Math.sin((k * Math.PI) / 8)]);
      // In strips, since the board is hollow below.
      const line = [[6.64, -1.1], ...cut.map(([x, y]) => [x, Math.max(-1.1, y)]), [10.84, -1.1]];
      for (let k = 0; k + 1 < line.length; k++) { const [u, v] = [line[k], line[k + 1]]; kit.plane([q(u[0], u[1], g), q(v[0], v[1], g), q(v[0], -0.1, g), q(u[0], -0.1, g)], "plain/tan"); }
      const oval = (m) => kit.plane(Array.from({ length: 14 }, (_, k) => q(m + 0.36 * Math.cos((k * Math.PI) / 7), -0.6 + 0.42 * Math.sin((k * Math.PI) / 7), g + 0.015)), "plain/white");
      oval(7.06); oval(10.42);
      kit.letters("BROKERS", along(a, b, 7.6, g), along(a, b, 9.92, g), -0.62, 0.34, { ink: "maroon", board: "buff" });
      [["REAL", -0.52], ["ESTATE", -0.76]].forEach(([w, z]) => kit.letters(w, along(a, b, 6.84, g + 0.03), along(a, b, 7.28, g + 0.03), z, 0.14, { ink: "black", board: "white" }));
      [["LOANS", -0.5], ["NEGOTIATED", -0.78]].forEach(([w, z]) => kit.letters(w, along(a, b, 10.16, g + 0.03), along(a, b, 10.68, g + 0.03), z, 0.13, { ink: "black", board: "white" }));
      // The rail along the opening before it, on posts.
      kit.beam(q(-1.2, -1.14, 1), q(12.3, -0.82, 1), 0.07, 0.07, "plain/weathered");
      for (const x of [-1, 1.5, 4, 6.65, 8.95, 11.35]) kit.beam(q(x, -1.95 + x * 0.012, 1), q(x, -1.13 + x * 0.025, 1), 0.06, 0.06, "plain/iron");
    }
    if (long) kit.letters("PUGET SOUND NATIONAL BANK", along(a, b, 0.9, 0.12), along(a, b, 5.6, 0.12), low - 0.6, 0.34, { ink: "black", board: "cream" });
    kit.letters("OCCIDENTAL HOTEL", along(a, b, 38.6, 0.12), along(a, b, 43.4, 0.12), low - 0.62, 0.4, { ink: "black", board: "cream" });
  });
});

// The narrow wall at the west: a pair of round windows on each floor in a light panel, between quoins.
function west(kit, a, b, { low, each, top }) {
  const p = kit.onWall(a, b), l = span(a, b), m = l / 2;
  for (const [y0, y1, z0, z1] of [[5.45, 10.05, 6.55, 9.65], [11.2, 14.9, 11.45, 14.33]]) {
    kit.bar(p, m - 1.24, m + 1.24, y0, y1, 0.08, "plain/cream");
    for (const s of [-0.5, 0.5]) {
      const x = m + s, r = 0.32;
      kit.plane([p(x - r, z0, 0.1), p(x + r, z0, 0.1), ...Array.from({ length: 9 }, (_, k) => p(x + r * Math.cos((k * Math.PI) / 8), z1 - r + r * Math.sin((k * Math.PI) / 8), 0.1))], "glass/black");
      kit.fine(() => {
        kit.arch(a, b, { at: x, foot: z1 - r, wide: 2 * r, high: r, thick: 0.13, out: 0.17, skin: "plain/cream", sides: 8 });
        kit.bar(p, x - r, x + r, (z0 + z1) / 2, (z0 + z1) / 2 + 0.07, 0.13, "plain/canvas");
      });
    }
    kit.fine(() => {
      for (const s of [-0.93, 0, 0.93]) kit.bar(p, m + s - 0.1, m + s + 0.1, z0, z1 - 0.32, 0.16, "plain/cream");
      kit.bar(p, m - 1.24, m + 1.24, z0 - 0.14, z0, 0.2, "plain/cream");
    });
  }
  kit.fine(() => {
    for (const x of [0.62, l - 1.22]) for (const y of [low, low + each]) for (let k = 0; k < 9; k++) kit.bar(p, x, x + 0.6, y + 0.72 + k * 0.42, y + 1.08 + k * 0.42, 0.09, k % 2 ? "plain/cream" : "plain/canvas");
  });
}

// Pediments on an oriel between its floors, and curved ones above the cornice.
function pediments(kit, a, b, m, wide, out, belt, top) {
  kit.pediment(along(a, b, m - wide, out), along(a, b, m + wide, out), belt - 0.1, 0.75, { skin: "cream", out: 0.28 });
  kit.pediment(along(a, b, m - wide, out + 0.45), along(a, b, m + wide, out + 0.45), top + 0.8, 0.85, { skin: "cream", out: 0.25, curved: true });
}
// A low wall before the dormers.
function parapet(kit, p, l, top) {
  kit.bar(p, 0, l, top + 0.8, top + 1.15, 0.12, "plain/cream");
  kit.bar(p, 0, l, top + 1.15, top + 1.65, -0.25, "plain/canvas");
}

function mill(kit, a, b, { long, low, each, top, face, hung }) {
  const l = span(a, b), p = kit.onWall(a, b), at = (x, out = 0) => along(a, b, x, out), cream = "plain/cream", buff = "plain/canvas", dark = "glass/black", iron = "castiron/black";
  const more = long ? MORE : { strips: [l], windows: [], oriels: [], glass: [], doors: [] }, join = (list, name) => [...list, ...more[name]].filter((q) => (Array.isArray(q) ? q[1] : q) <= l + 0.01);
  const strips = join(STRIPS, "strips"), oriels = join(ORIELS, "oriels"), panes = join(GLASS, "glass"), doors = join(DOORS, "doors"), shops = STRIPS[2];
  const blank = kit.facade({ ...face, bays: 0, window: "none", top: "none" }), white = kit.facade({ ...blank, paint: "cream" });
  // A strip of wall with windows about the places of a list, plain between them.
  const strip = (x0, x1, list, half, high, from, look) => {
    let x = x0;
    for (const m of list) {
      if (m - half > x + 0.05) kit.wall(at(x), at(m - half), high, blank, { from });
      kit.wall(at(m - half), at(m + half), high, look, { from });
      x = m + half;
    }
    if (x1 > x + 0.05) kit.wall(at(x), at(x1), high, blank, { from });
  };
  for (const k of [0, 1]) strip(0, l, join(WINDOWS, "windows"), 0.95, each, low + k * each, kit.facade({ ...face, storeys: 1, bays: 1 }));
  strip(0, shops, BANK, 1, low, 0, kit.facade({ ...face, storeys: 1, bays: 1, window: "hotelbank", top: "hotelbank", foot: "wall" }));
  for (const at of oriels) oriel(kit, a, b, { at, wide: 2 * HALF, from: low - 0.1, floors: [each + 0.1, each], ...hung });
  // The shops. Their fronts are glass between iron columns and panelled piers, and each has an
  // entrance set back 1.1 m behind steps.
  let x = shops;
  for (const [x0, x1] of [...doors, [l, l]]) {
    if (x0 > x) kit.wall(at(x), at(x0), low, white);
    if (x1 === x0) break;
    kit.wall(at(x0), at(x1), 0.02, white, { from: 0 });
    kit.wall(at(x0), at(x1), low - 4.5, white, { from: 4.5 });
    const [u, v, w, y] = [at(x0), at(x0 + 0.25, -1.1), at(x1 - 0.25, -1.1), at(x1)];
    for (const [c, d] of [[u, v], [v, w], [w, y]]) kit.wall(c, d, 4.5, white, { from: 0, foot: 0, relief: false });
    kit.flat([u, y, w, v], 0.01, "deck/plank");
    kit.flat([u, v, w, y], 4.5, cream);
    const q = kit.onWall(v, w), wide = span(v, w);
    kit.plane([q(0.15, 0.05, 0.03), q(wide - 0.15, 0.05, 0.03), q(wide - 0.15, 3.05, 0.03), q(0.15, 3.05, 0.03)], dark);
    kit.plane([q(0.15, 3.2, 0.03), q(wide - 0.15, 3.2, 0.03), q(wide - 0.15, 4.4, 0.03), q(0.15, 4.4, 0.03)], dark);
    x = x1;
    kit.fine(() => {
      // Flutes on the jambs.
      for (const [c, d] of [[u, v], [w, y]]) {
        const r = kit.onWall(c, d), s = span(c, d);
        for (const k of [0.18, 0.4, 0.62, 0.84]) kit.bar(r, k * s - 0.05, k * s + 0.05, 0.1, 4.3, 0.035, cream, { top: false, under: false });
        kit.bar(r, 0, s, 1.2, 1.35, 0.05, cream);
      }
      kit.steps(at((x0 + x1) / 2), [p(0, 0, 1)[0] - a[0], p(0, 0, 1)[1] - a[1]], { wide: x1 - x0 - 0.1, top: 0, skin: "plank", sides: "cream", solid: false });
      for (const c of [x0 - 0.12, x1 + 0.12]) kit.cylinder(at(c, 0.1), 0, 4.45, 0.1, 0.08, { sides: 8, skin: iron, cap: false });
    });
  }
  for (const [x0, x1] of panes) kit.plane([p(x0, 0.74, 0.03), p(x1, 0.74, 0.03), p(x1, 4.45, 0.03), p(x0, 4.45, 0.03)], dark);
  // The arches of the basement, dark under the bank.
  const cellar = CELLAR.map(([x0, x1], i) => {
    const m = (x0 + x1) / 2, h = (x1 - x0) / 2, foot = Math.max(-2.2, kit.ground(...at(m, 0.1)) - 0.05), rise = i === 1 ? 0.55 : h * 0.8, head = -0.66;
    return { m, h, foot, rise, head };
  });
  // The wall about them is plastered and lined as stone.
  kit.quad(p(0, -2.6, 0.015), p(shops, -2.6, 0.015), p(shops, 0.32, 0.015), p(0, 0.32, 0.015), cream);
  for (const { m, h, foot, rise, head } of cellar) kit.plane([p(m - h, foot, 0.06), p(m + h, foot, 0.06), ...Array.from({ length: 9 }, (_, k) => p(m + h * Math.cos((k * Math.PI) / 8), head - rise + rise * Math.sin((k * Math.PI) / 8), 0.06))], "plain/black");

  kit.fine(() => {
    // The courses: a cornice over the ground floor, a sill course and the belt.
    const free = (y0, y1, out, skin, options) => {
      let x = 0;
      for (const m of [...oriels, l + HALF]) {
        if (m - HALF > x) kit.bar(p, x, Math.min(l, m - HALF), y0, y1, out, skin, options);
        x = m + HALF;
      }
      if (x < l) kit.bar(p, x, l, y0, y1, out, skin, options);
    };
    kit.bar(p, 0, l, low - 0.14, low, 0.28, cream);
    kit.bar(p, 0, l, low - 0.3, low - 0.14, 0.14, cream, { top: false });
    kit.bar(p, 0, l, 4.49, 4.62, 0.12, cream);
    for (let x = 0.15; x < l; x += 0.3) kit.bar(p, x - 0.07, x + 0.07, low - 0.26, low - 0.15, 0.2, cream, { top: false });
    for (const k of [0, 1]) free(low + k * each + 0.68, low + k * each + 0.84, 0.13, cream);
    free(low + each - 0.18, low + each, 0.29, cream);
    free(low + each - 0.34, low + each - 0.18, 0.14, cream, { top: false });
    // Quoins, with a bracket under each course.
    for (const [i, s] of [0.62, ...strips].entries()) {
      const x0 = s - 0.62, x1 = s;
      for (const y of [low, low + each]) {
        for (let k = 0; k < 7; k++) kit.bar(p, x0, x1, y + 0.9 + k * 0.56, y + 1.36 + k * 0.56, 0.1, k % 2 ? cream : buff);
        kit.bar(p, x0 - 0.05, x1 + 0.05, y, y + 0.68, 0.15, cream);
      }
      for (const y of [low, low + each]) for (const c of [0.12, 0.5]) kit.bar(p, x0 + c - 0.08, x0 + c + 0.08, y - 0.72, y - 0.12, 0.34, cream);
      // Below them pilasters at the bank, and panelled piers at the shops.
      const shop = s > shops - 0.1;
      kit.bar(p, x0, x1, shop ? -0.35 : 0.1, 4.5, 0.12, cream);
      kit.bar(p, x0 + 0.14, x1 - 0.14, 1.3, 3.9, 0.15, buff);
      kit.bar(p, x0 - 0.06, x1 + 0.06, 3.95, 4.2, 0.17, cream);
      if (!shop || !i) for (let y = -0.55; y > -1.7; y -= 0.34) kit.bar(p, x0, x1, y - 0.28, y, 0.1, cream);
    }
    // Capitals beside the windows, at the foot of the arches.
    for (const m of join(WINDOWS, "windows")) for (const k of [0, 1]) {
      const y = low + k * each + 0.92 + 2.39;
      for (const s of [-1, 1]) {
        kit.bar(p, m + s * 0.68 - 0.15, m + s * 0.68 + 0.15, y, y + 0.17, 0.13, cream);
        kit.bar(p, m + s * 0.68 - 0.08, m + s * 0.68 + 0.08, low + k * each + 0.84, y, 0.07, cream, { top: false });
      }
      kit.bar(p, m - 0.1, m + 0.1, y + 0.48, y + 0.86, 0.13, cream);
    }
    for (const m of BANK) {
      for (const s of [-1, 1]) kit.bar(p, m + s * 0.8 - 0.13, m + s * 0.8 + 0.13, 3.2, 3.42, 0.14, cream);
      kit.bar(p, m - 0.11, m + 0.11, 3.88, 4.3, 0.14, cream);
    }
    // The bank: a sill under each group of windows, and the course over the basement.
    for (const [x0, x1] of [[0.6, 5.6], [6.4, 10.8], [11.6, 17.9]]) kit.bar(p, x0, x1, 0.32, 0.46, 0.2, cream);
    kit.bar(p, 0, shops, -0.48, -0.38, 0.07, cream);
    for (const { m, h, head, foot } of cellar) if (h < 1) kit.arch(a, b, { at: m, foot, wide: 2 * h, high: head - foot, thick: 0.25, out: 0.09, skin: cream });
    // Iron columns and white posts beside the glass, and the board under it.
    for (const [x0, x1] of panes) {
      kit.bar(p, x0, x1, 0.62, 0.74, 0.1, cream);
      kit.bar(p, x0 - 0.22, x0, 0.4, 4.5, 0.08, cream, { top: false });
      if (!doors.some(([c, d]) => Math.abs(c - x1) < 0.5 || Math.abs(d - x0) < 0.35)) kit.cylinder(at(x0 - 0.34, 0.08), 0.35, 4.45, 0.1, 0.08, { sides: 8, skin: iron, cap: false });
    }
    for (const m of oriels) pediments(kit, a, b, m, 1.9, hung.out, low + each, top);
    parapet(kit, p, l, top);
  });
}
