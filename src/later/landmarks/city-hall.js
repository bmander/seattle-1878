// The court house of 1882 at Third and Jefferson and what the city made of it.
//
// county-court-house: a box of two floors on a high basement, 20.3 m deep, with a tower that stands over an
// open porch, and stairs down on both sides of it. Photograph EO shows the front and the north side.
// county-court-house-1888: the same with its back made longer, on the map of 1888.
//
// city-hall: from 1890 on, with a wide porch, boarded stairs, the passage, the stable of the police patrol, the
// police station and the jail. People called it the Katzenjammer Castle. It has three states:
//   to LOFT   the stable has one floor, with a sunburst over its door (EP of about 1895, EQ of 4 July 1899)
//   to BOXES  the stable has a second floor under a long awning (ES of about 1900)
//   later     two rooms stand on top of it and one on the police station (ET of about 1902, map of 1905)
// The backs, the jail and the colours are guesses, and so are the years of the porch on Jefferson.
//
// Everything is given in the frame of seattle/fits/fit_city_hall.py: u from the north corner of the front to the
// south, v into the building from the front of the hall, z from the board round the hall at its main floor.
// The six cameras of that fit give the sizes, good to about 0.2 m on the front and 0.5 m on the police station.
import { register } from "./index.js";
import { corners } from "../build.js";
import { opening } from "./church-parts.js";
import { onto, volume } from "./public-parts.js";

const WIDE = 12.4, DEEP = 31.11, SHORT = 20.34, EAVE = 9.09, TOP = 11.78;
const PASSAGE = 19.91, STABLE = 27.78, CORNICE = 4.48, LOW = 1.37;
const EVER = 3000, CLOTH = 1897, NORTH = 1897, GABLE = 1898.4, LOFT = 1899.9, BOXES = 1902.2;
const TOWER = [4.73, -1.43, 7.71, 1.32];
const all = (kit, more) => kit.facade({ on: "clapboard", paint: "white", trim: "brown", window: "sash", foot: "wall", lit: 0.3, bays: 0, corners: true, ...more });

// Windows in a wall from a to b: middle, sill, width and height of each. They have two lights to a sash.
const windows = (kit, a, b, trim, list, more = {}) => {
  for (const [x, y, w, h, own] of list) opening(kit, a, b, { x, y, w, h, trim, sash: "tan", ring: 0.17, out: 0.07, bars: [2, 2], hood: 0.12, lit: 0.3, ...more, ...own });
};

// The top of the hall and of its tower: a wide flat eave, a roof, and a cresting of wood like battlements. That of the tower is low
// and of tin, that of the hall a dark hip whose ridge ET has 2.6 m above the eave.
function crown(kit, [x0, y0, x1, y1], z, over, rise, trim, white, roof = { skin: "tinroof/tin", deck: 0.6 }) {
  const path = corners([x0 - over, y0 - over, x1 + over, y1 + over]);
  kit.flat(path.slice().reverse(), z, "plain/" + trim);
  kit.band(path, z, z + 0.32, 0.02, "plain/" + trim);
  kit.hip([x0, y0, x1, y1], z + 0.32, rise, { over, trim, ...roof });
  kit.band(corners([x0, y0, x1, y1]), z - 0.55, z, 0.06, "plain/" + trim);
  kit.fine(() => {
    const o = over - 0.22, top = corners([x0 - o, y0 - o, x1 + o, y1 + o]), skin = "plain/" + white;
    top.forEach((a, i) => {
      const b = top[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z + 0.32), n = Math.max(3, Math.round(long / 0.66));
      kit.box([...p(0.02, 0, 0.05).slice(0, 2), z + 0.32], [...p(long - 0.02, 0, -0.05).slice(0, 2), z + 0.6], skin);
      for (let k = 1; k < n; k++) {
        const x = (k * long) / n;
        kit.box([...p(x - 0.13, 0, 0.06).slice(0, 2), z + 0.6], [...p(x + 0.13, 0, -0.06).slice(0, 2), z + 0.74], skin);
        kit.box([...p(x - 0.19, 0, 0.09).slice(0, 2), z + 0.74], [...p(x + 0.19, 0, -0.09).slice(0, 2), z + 0.82], skin);
      }
      kit.box([a[0] - 0.2, a[1] - 0.2, z + 0.32], [a[0] + 0.2, a[1] + 0.2, z + 1.02], skin);
      kit.box([a[0] - 0.26, a[1] - 0.26, z + 1.02], [a[0] + 0.26, a[1] + 0.26, z + 1.1], skin);
    });
  });
}

// Part of a sunburst of wood: a half or a quarter disc of rays in a moulded arch, from angle to angle.
function sunburst(kit, p, x, y, r, from, to, trim) {
  const n = Math.round((to - from) / 0.2), at = (w, s, o) => p(x + s * Math.cos(w), y + s * Math.sin(w), o), w = (i) => from + ((to - from) * i) / n;
  kit.plane([p(x, y, 0.05), ...Array.from({ length: n + 1 }, (_, i) => at(w(i), r, 0.05))], "plain/white");
  kit.fine(() => {
    for (let i = 0; i < n; i++) {
      kit.quad(at(w(i + 1), r, 0.12), at(w(i), r, 0.12), at(w(i), r + 0.16, 0.12), at(w(i + 1), r + 0.16, 0.12), "plain/" + trim);
      kit.quad(at(w(i + 1), r + 0.16, 0.12), at(w(i), r + 0.16, 0.12), at(w(i), r + 0.16, -0.05), at(w(i + 1), r + 0.16, -0.05), "plain/" + trim);
      kit.beam(at(w(i + 0.5), 0.2, 0.06), at(w(i + 0.5), r - 0.06, 0.06), 0.05, 0.03, "plain/tan", { ends: false });
    }
  });
}

// A round flue at a place of the roof, with a flat disc at each of the heights of the list.
function vent(kit, at, foot, discs, r, wide, skin) {
  const row = [[r, foot]];
  for (const z of discs) row.push([r, z - 0.16], [wide, z - 0.1], [wide, z - 0.03], [r, z]);
  kit.lathe(at, [...row, [0, discs.at(-1)]], { sides: 10, skin });
}

function house(kit, { deep, trim, north, back }) {
  const wall = all(kit, { trim }), low = all(kit, { trim, on: "boards", corners: false }), [l, f, r, b] = TOWER;
  const front = [[0, 0], [WIDE, 0]], side = [[0, deep], [0, 0]], south = [[WIDE, 0], [WIDE, deep]], rear = [[WIDE, deep], [0, deep]];
  // Walls down to the board at the main floor, and those of the basement under it.
  for (const e of [front, side, south, rear]) {
    kit.wall(...e, EAVE - 0.05, wall, { from: 0.05, foot: 0 });
    kit.wall(...e, 0.05, e === side ? low : { ...wall, corners: false });
  }
  kit.band(corners([0, 0, WIDE, deep]), -0.2, 0.2, 0.05, "plain/" + trim);
  windows(kit, ...front, trim, [2.51, 9.8].flatMap((x) => [[x, 5.2, 1, 2.7], [x, 0.85, 1, 2.25]]));
  windows(kit, ...side, trim, north.flatMap((v) => (Array.isArray(v) ? [] : [[deep - v, 5.2, 0.95, 2.65], [deep - v, 0.88, 0.95, 2.25]])));
  windows(kit, ...side, trim, north.filter(Array.isArray).map(([v, ...q]) => [deep - v, ...q]));
  windows(kit, ...south, trim, [3.1, 8.2, 12, 15.1, 18.1, ...(back ? [23, 26, 29.3] : [])].map((v) => [v, 5.2, 0.95, 2.65]));
  windows(kit, ...rear, trim, back ? [1.5, 3.9, 5.9, 7, 8.7, 9.8, 11.4].flatMap((u, i) => [[u, 5.2, 0.85, 2.4], ...(i % 2 && i !== 3 ? [] : [[u, 0.9, 0.85, 2.1]])]) : [2, 6.2, 10.4].flatMap((u) => [[u, 5.2, 0.95, 2.6], [u, 0.9, 0.95, 2.1]]));
  crown(kit, [0, 0, WIDE, deep], EAVE, 0.73, 2.64, trim, "white", { skin: "roof/shingle" });

  // The tower stands on the posts of the porch, with an arched window and a round louvre above.
  volume(kit, TOWER, 3.6, TOP, wall);
  kit.flat(corners(TOWER).reverse(), 3.6, "plain/" + trim);
  crown(kit, TOWER, TOP, 0.74, 0.5, trim, "white");
  const a = [l, f], c = [r, f], p = onto(kit, a, c), m = (r - l) / 2 - 0.06;
  opening(kit, a, c, { x: m, y: 5.36, w: 0.95, h: 2.75, head: "round", sides: 10, trim, sash: "white", ring: 0.2, out: 0.09, bars: [2, 3], lit: 0.4 });
  kit.plane(Array.from({ length: 18 }, (_, i) => p(m + 0.5 * Math.cos((i * Math.PI) / 9), 10.05 + 0.5 * Math.sin((i * Math.PI) / 9), 0.04)), "plain/black");
  kit.fine(() => {
    const at = (i, s, o) => p(m + s * Math.cos((i * Math.PI) / 9), 10.05 + s * Math.sin((i * Math.PI) / 9), o);
    for (let i = 0; i < 18; i++) {
      kit.quad(at(i + 1, 0.5, 0.1), at(i, 0.5, 0.1), at(i, 0.7, 0.1), at(i + 1, 0.7, 0.1), "plain/" + trim);
      kit.quad(at(i + 1, 0.7, 0.1), at(i, 0.7, 0.1), at(i, 0.7, 0), at(i + 1, 0.7, 0), "plain/" + trim);
    }
    for (let i = -3; i < 4; i++) { const y = i * 0.13, w = Math.sqrt(0.24 - y * y); kit.bar(p, m - w, m + w, 10.02 + y, 10.08 + y, 0.08, "plain/weathered", { ends: false }); }
  });
  // The door behind the porch, with a light at each side.
  windows(kit, ...front, trim, [[5.95, 0.05, 0.62, 2.75, { bars: [1, 3], sill: false, hood: 0 }], [6.6, 0.05, 0.62, 2.75, { bars: [1, 3], sill: false, hood: 0 }], [5, 0.6, 0.5, 2.2], [7.5, 0.6, 0.5, 2.2]]);
  // A vent of tin with two discs on the ridge, measured in ER and ET.
  vent(kit, [5.85, 7.47], 11.6, [12.5, 12.9], 0.26, 0.42, "tinroof/tin");
}

// The porch and the stairs of 1882, under the tower and no wider than it.
function openStairs(kit) {
  const [l, f, r] = TOWER, wood = "white", mid = (l + r) / 2, floor = 0.05;
  kit.solid(l, f, r, 0);
  kit.box([l, f, floor - 0.16], [r, 0, floor], "deck/plank", { under: true });
  kit.walls([[l, 0], [l, f], [r, f], [r, 0]], 0.02, all(kit, { trim: wood, corners: false }), { open: true });
  kit.band(corners([l - 0.35, f - 0.35, r + 0.35, 0]), 3.75, 4.1, 0.05, "plain/white");
  kit.flat(corners([l - 0.35, f - 0.35, r + 0.35, 0]), 4.1, "tinroof/tin");
  for (const u of [l + 0.13, r - 0.13]) for (const v of [f + 0.13, -0.13]) {
    kit.post([u, v], floor, 3.6, 0.2, wood);
    kit.fine(() => { kit.post([u, v], floor, 0.35, 0.3, wood); kit.post([u, v], 3.25, 3.4, 0.32, wood); });
  }
  kit.rail([l, f + 0.1], [r, f + 0.1], floor, { skin: wood, pattern: "spindles", high: 0.92 });
  for (const s of [-1, 1]) {
    const from = [mid + s * (r - mid), f / 2], end = kit.steps(from, [s, 0], { wide: -f - 0.1, top: floor, skin: "plank", tread: 0.26 }), n = Math.round(end / 0.26);
    kit.fine(() => {
      const a = [from[0], f + 0.08, floor], b = [from[0] + s * end, f + 0.08, floor - (n + 1) * 0.18 + 0.1];
      kit.screen(...(s > 0 ? [a, b] : [b, a]), 0.86, "spindles", wood);
      kit.beam([a[0], a[1], a[2] + 0.9], [b[0], b[1], b[2] + 0.9], 0.12, 0.09, "plain/white");
      kit.post(b, b[2] - 0.6, b[2] + 1.05, 0.2, wood);
    });
  }
}

// The wide porch of the City Hall, and stairs behind a wall of boards that slopes down with them.
function boardedStairs(kit, trim) {
  const l = 3.97, r = 8.48, f = -2.82, boards = all(kit, { on: "boards", corners: false, trim: "white" }), p = onto(kit, [0, f], [16, f]);
  kit.solid(-1.4, f, 14, 0);
  kit.box([l, f, -0.16], [r, 0, 0.02], "deck/plank", { under: true });
  kit.wall([l, f], [r, f], 0.72, boards, { from: 0.02, foot: -5.4, relief: false });
  // The boards beside the stairs: along the hand rail, and to the south on to the arch of the passage.
  const slope = (points) => kit.plane(points.map(([u, z]) => [u, f, z]), "boards/white");
  slope([[-1.05, -5.4], [l, -5.4], [l, 0.74], [-1.05, -3.2]]);
  slope([[r, -5.4], [13.57, -5.4], [13.57, -3.31], [r, 0.74]]);
  slope([[13.57, -5.4], [16, -5.4], [16, -3.31], [13.57, -3.31]]);
  const back = (points) => kit.plane(points.map(([u, z]) => [u, f + 0.09, z]).reverse(), "boards/weathered");
  back([[-1.05, -5.4], [l, -5.4], [l, 0.74], [-1.05, -3.2]]);
  back([[r, -5.4], [13.57, -5.4], [13.57, -3.31], [r, 0.74]]);
  back([[13.57, -5.4], [16, -5.4], [16, -3.31], [13.57, -3.31]]);
  for (const s of [-1, 1]) kit.steps([s < 0 ? l : r, f / 2], [s, 0], { wide: -f - 0.2, top: 0.02, skin: "plank", tread: 0.228, rails: "white" });
  // Four posts from the walk to the roof, two at each end.
  for (const u of [l, 4.72, 7.68, r]) kit.post([u, f - 0.02], -5, 3.6, 0.17, trim);
  for (const u of [l, r]) kit.post([u, -0.12], 0, 3.6, 0.17, trim);
  const roof = [l - 0.33, f - 0.33, r + 0.33, 0];
  kit.walls(corners(roof), 0.68, all(kit, { on: "plain", corners: false }), { from: 3.6, foot: 0 });
  kit.flat(corners(roof).reverse(), 3.6, "plain/weathered");
  kit.flat(corners(roof), 4.28, "tinroof/tin");
  kit.band(corners(roof), 4.2, 4.34, 0.08, "plain/" + trim);
  kit.band(corners(roof), 3.54, 3.66, 0.05, "plain/" + trim);
  kit.fine(() => {
    kit.bar(p, l, r, 0.7, 0.8, 0.09, "plain/" + trim);
    kit.beam([-1.05, f, -3.17], [l, f, 0.78], 0.2, 0.09, "plain/" + trim);
    kit.beam([r, f, 0.78], [13.57, f, -3.28], 0.2, 0.09, "plain/" + trim);
    kit.beam([13.57, f, -3.28], [16, f, -3.28], 0.16, 0.08, "plain/" + trim);
    kit.post([16, f], -5, -3.05, 0.2, trim);
    // Squares of thin wood below the roof, the frieze over it.
    for (const [a, b, y] of [[l, 5.5, 3.02], [6.9, r, 3.02]]) kit.screen([a, f, y], [b, f, y], 0.56, "lattice", trim);
    for (const [y0, y1] of [[3.72, 4.14]]) for (let i = 0; i < 9; i++) { const u = l - 0.25 + (i * (r - l + 0.5)) / 9; kit.bar(p, u + 0.07, u + 0.46, y0 + 0.05, y1 - 0.05, 0.36, "plain/tan"); }
  });
  // The street door under its small roof, a light at each side, and a low door under the stairs.
  const w = [[0, f], [16, f]];
  windows(kit, ...w, trim, [[6.19, -4, 0.86, 2.42, { bars: [2, 2], sill: false, hood: 0 }], [4.34, -3.6, 0.44, 2.37, { bars: [1, 3] }], [8.06, -3.6, 0.44, 2.37, { bars: [1, 3] }]]);
  kit.fine(() => {
    kit.lean([5.55, f - 0.62, 6.83, f], -1.36, -0.98, { up: "back", over: 0.04, skin: "corrugated/tin", trim });
    for (const u of [5.6, 6.78]) kit.beam([u, f, -1.85], [u, f - 0.55, -1.36], 0.06, 0.06, "plain/" + trim);
    for (const [u0, u1, y0, y1] of [[9.34, 9.44, -4.2, -2.75], [10.16, 10.26, -4.2, -2.75], [9.34, 10.26, -2.75, -2.65]]) kit.bar(p, u0, u1, y0, y1, 0.05, "plain/tan");
    kit.box([5.5, f - 0.55, -4.6], [6.9, f, -4.02], "deck/plank");
  });
}

// The double stair on Jefferson Street: a porch before the main floor and two flights up the hill.
function northPorch(kit) {
  const o = -1.9, half = -1, trim = "brown", b = "boards/white";
  const deck = (u0, v0, u1, v1) => kit.box([u0, v0, -0.42], [u1, v1, -0.2], "deck/plank", { under: true });
  deck(half, 4, 0, 11.9), deck(o, 4, half, 8), deck(o, 10.4, half, 11.9);
  kit.solid(o, 4, 0, 13.6);
  kit.lean([o, 3.7, 0, 12.2], 2.55, 3.3, { up: "right", over: 0.25, skin: "tinroof/tin", trim });
  kit.box([o - 0.2, 3.5, 2.45], [0, 12.4, 2.53], "plain/" + trim, { under: true });
  for (const v of [4.05, 8, 10.45, 11.85]) kit.post([o + 0.08, v], -4, 2.6, 0.13, trim);
  kit.fine(() => {
    for (const [u0, v0, u1, v1] of [[o, 4, 0, 4.08], [o, 4, o + 0.08, 8], [o, 10.4, o + 0.08, 11.9], [half - 0.08, 8, half, 10.4]]) kit.box([u0, v0, -0.3], [u1, v1, 0.5], b, { under: true });
    kit.box([o, 4, 2.3], [o + 0.12, 11.95, 2.55], "plain/" + trim);
  });
  kit.steps([(o + half) / 2, 8], [0, 1], { wide: 0.8, top: -0.2, skin: "plank", rails: trim, tread: 0.2 });
  kit.steps([half / 2, 11.9], [0, 1], { wide: 0.95, top: -0.2, skin: "plank", rails: trim, tread: 0.2 });
}

// The gallery before the rooms over the passage, from the stairs to `end`.
function gallery(kit, end) {
  const f = -1.14, trim = "brown";
  kit.box([WIDE, f, -0.27], [end, 0, 0], "deck/plank", { under: true });
  kit.rail([WIDE, f + 0.06], [end, f + 0.06], 0, { skin: trim, pattern: "spindles", high: 0.95 });
  kit.rail([end - 0.05, f], [end - 0.05, 0], 0, { skin: trim, pattern: "spindles", high: 0.95 });
  kit.fine(() => {
    for (let u = WIDE + 0.1; u < end + 0.1; u += (end - WIDE - 0.2) / 3) kit.post([u, f + 0.06], -0.2, 1.05, 0.12, trim);
    for (const u of [16.4, end - 0.3]) kit.beam([u, 0, -1.15], [u, f + 0.15, -0.25], 0.12, 0.14, "plain/" + trim);
  });
}

function annex(kit) {
  let trim, wall;
  const paint = (t) => (trim = t, wall = all(kit, { trim: t }));
  // The frames and boards are dark until ES, and light in ET.
  const eras = (from, draw) => { for (const [a, b, t] of [[from, BOXES, "brown"], [BOXES, EVER, "white"]]) kit.during(a, b, () => { paint(t); draw(); }); };
  const F = [[0, 0], [STABLE, 0]], S = [[STABLE, 0], [STABLE, 15.2]], p = onto(kit, ...F);
  const list = (rows, more) => windows(kit, ...F, trim, rows, more);
  const door = (u) => list([[u, 0.05, 0.95, 2.6, { bars: [2, 3], sill: false }]]);
  const top = (path, z) => { kit.band(path, z - 0.42, z - 0.12, 0.05, "plain/" + trim, { closed: false }); kit.band(path, z - 0.12, z, 0.3, "plain/" + trim, { closed: false }); };
  // The passage: open from the street below, rooms above, and a yard between it and its other half.
  const yard = 7.8, body = (from, to, high) => {
    kit.wall([from, 0], [to, 0], high, { ...wall, corners: true });
    kit.wall([to, 0], [to, yard], high, { ...wall, corners: false }, { from: 0, foot: -5.4 });
    kit.wall([to, yard], [from, yard], high, { ...wall, corners: false });
  };
  eras(0, () => {
    body(WIDE, PASSAGE, CORNICE);
    kit.flat(corners([WIDE, 0, PASSAGE, yard]), CORNICE - 0.35, "tarroof/tar");
    kit.bar(p, 13.6, 16.3, -5.2, -0.5, 0.02, "plain/black");
    kit.fine(() => {
      for (const u of [13.5, 16.25]) kit.bar(p, u, u + 0.16, -5.2, -0.34, 0.08, "plain/" + trim);
      kit.bar(p, 13.5, 16.41, -0.5, -0.32, 0.08, "plain/" + trim);
      for (const i of [0, 1, 2]) kit.box([13.8, -1.2 + i * 0.35, -4.9], [16.2, 0, -4.35 + i * 0.17], "deck/plank");
    });
    list([[15.4, 0.82, 1, 2]]);
    door(13.36);
  });
  paint("brown");
  // The quarter of a sun over the passage is in ER and no more in ET.
  kit.during(0, BOXES, () => sunburst(kit, onto(kit, [WIDE + 0.03, -0.02], [STABLE, -0.02]), 0, CORNICE, 1.1, 0, Math.PI / 2, trim));

  // The stable of the police patrol, with a wagon door that slides or folds back.
  const wagon = (l, r, high, leaves) => {
    kit.bar(p, l, r, -5.2, high, 0.02, "plain/black");
    kit.fine(() => {
      for (const [a, b] of leaves) {
        kit.bar(p, a, b, -4.55, high, 0.1, "boards/" + (high > -1.6 ? "white" : "weathered"));
        kit.beam(p(a + 0.1, -4.4, 0.13), p(b - 0.1, -3.1, 0.13), 0.05, 0.13, "plain/" + trim);
        kit.beam(p(a + 0.1, -2.9, 0.13), p(b - 0.1, high - 0.15, 0.13), 0.05, 0.13, "plain/" + trim);
        for (const y of [-4.55, -3.06, high - 0.13]) kit.bar(p, a, b, y, y + 0.13, 0.13, "plain/" + trim);
      }
      kit.bar(p, l - 0.12, r + 0.12, high, high + 0.16, 0.14, "plain/" + trim);
    });
  };
  const box = (high) => {
    kit.wall([PASSAGE, 0], [STABLE, 0], high, wall);
    kit.wall(...S, high, wall);
    kit.wall([STABLE, 15.2], [WIDE + 3.9, 15.2], high, wall);
    kit.wall([WIDE + 3.9, 15.2], [WIDE + 3.9, yard], high, wall);
  };
  kit.during(0, LOFT, () => {
    box(LOW);
    kit.hip([WIDE + 3.9, 0.4, STABLE - 0.2, 15.1], LOW - 0.25, 1.15, { over: 0, skin: "tarroof/tar", trim, deck: 0.4 });
    top([[PASSAGE, 0], [STABLE, 0], [STABLE, 15.2]], LOW);
    top([[WIDE, 0], [PASSAGE, 0], [PASSAGE, 7.8]], CORNICE);
    list([[18.23, 0.9, 1, 1.95], [18, -3.7, 0.95, 2.1], [25.6, -3.75, 0.95, 2.1]]);
    kit.fine(() => kit.bar(p, 17.35, 26.6, -1.12, -0.98, 0.3, "plain/" + trim));
    wagon(21.75, 23.4, -1.67, [[20.1, 21.7], [23.45, 25]]);
    sunburst(kit, p, 22.03, -0.31, 1.05, 0, Math.PI, trim);
    sunburst(kit, onto(kit, [PASSAGE + 0.03, -0.02], [STABLE, -0.02]), 0, LOW, 1.15, 0, Math.PI / 2, trim);
    gallery(kit, 16.55);
  });
  kit.during(CLOTH, LOFT, () => kit.fine(() => kit.lean([WIDE - 0.1, -1.05, 16.5, 0], 2.95, 3.55, { up: "back", over: 0, skin: "canvas/canvas", trim: "canvas" })));
  // The floor over the stable, its long awning of iron, and the gallery that reaches it now.
  eras(LOFT, () => {
    box(CORNICE);
    kit.flat(corners([WIDE + 3.9, 0, STABLE, 15.2]), CORNICE - 0.35, "tarroof/tar");
    top([[WIDE, 0], [STABLE, 0], [STABLE, 15.2]], CORNICE);
    list([[17.26, 1.05, 0.9, 1.75], [21.24, 1.05, 0.9, 1.75], [22.9, 1.05, 0.9, 1.75], [25.65, 1.05, 0.95, 1.75], [18.15, -3.2, 0.95, 1.65], [25.72, -3.75, 0.95, 2.1]]);
    door(19.58);
    windows(kit, ...S, trim, [1.75, 6.9, 8.4, 10.3, 11.85].map((v) => [v, 1.15, 0.8, 1.95]));
    kit.during(0, BOXES, () => wagon(20.31, 23.54, -1.5, [[20.35, 21.9], [21.95, 23.5]]));
    // In ET the two leaves are pushed aside.
    kit.during(BOXES, EVER, () => wagon(20.2, 23.2, -1.5, [[18.4, 20.15], [23.25, 25.05]]));
    kit.lean([18.3, -0.55, 25.1, 0], -1.35, -1, { up: "back", over: 0, skin: "corrugated/tin", trim });
    sunburst(kit, p, 22.03, -0.31, 1, 0, Math.PI, trim);
    kit.lean([WIDE + 0.1, -1.6, STABLE + 0.35, 0], 2.62, 3.55, { up: "back", over: 0, skin: "corrugated/grey", trim: "weathered" });
    kit.fine(() => { for (const u of [14.4, 16.4, 18.6, 20.4, 22.1, 24.3, 27.5]) kit.beam([u, 0, 1.75], [u, -1.45, 2.62], 0.07, 0.07, "plain/" + trim); });
    gallery(kit, 20.76);
    // The board on the porch roof.
    kit.fine(() => kit.sign("CITY · HALL.", [3.64, -3.2], [8.81, -3.2], 3.66, 0.62, { ink: "white", board: "black", out: 0.1 }));
  });
  // Two rooms on top, with a low roof between them.
  kit.during(BOXES, EVER, () => {
    const high = 9.14, room = (l, r, b, rows) => {
      volume(kit, [l, 0, r, b], CORNICE, high, { all: wall }, { roof: "none" });
      kit.flat(corners([l, 0, r, b]), high - 0.02, "tarroof/tar");
      kit.band(corners([l, 0, r, b]), high - 0.2, high, 0.16, "plain/" + trim);
      kit.fine(() => { for (const [a, b2, x, w, y] of rows) awning(kit, a, b2, x, w, y); });
    };
    list([[14.62, 5.45, 1.2, 1.95], [21.65, 5.95, 0.95, 2], [22.85, 5.95, 0.95, 2], [25.55, 5.95, 0.95, 2], [26.7, 5.95, 0.95, 2]]);
    const south = [1.6, 3.5, 5.4, 7.4, 9.3, 11.2, 13];
    windows(kit, ...S, trim, south.map((v) => [v, 5.95, 0.9, 2]));
    room(WIDE, 17.6, 15.2, []);
    room(21, STABLE, 15.2, [[...F, 22.25, 2.5, 7.95], [...F, 26.1, 2.5, 7.95], ...south.map((v) => [...S, v, 1.15, 7.95])]);
    kit.chimney([19.2, 6], CORNICE - 0.4, 7.4);
  });
}

// An awning of cloth, let down over a window whose middle lies x metres along the wall, with flaps that hang at both sides.
function awning(kit, a, b, x, w, y) {
  const p = kit.onWall(a, b), l = x - w / 2, r = x + w / 2, skin = "plain/canvas";
  kit.quad(p(l, y - 0.5, 0.55), p(r, y - 0.5, 0.55), p(r, y + 0.1, 0.03), p(l, y + 0.1, 0.03), skin);
  kit.fine(() => {
    for (const [u, s] of [[l, 1], [r, -1]]) {
      const flap = [p(u, y + 0.1, 0.04), p(u, y - 0.5, 0.55), p(u + s * 0.05, y - 1.5, 0.22), p(u + s * 0.12, y - 1.1, 0.06)];
      kit.plane(flap, skin); kit.plane(flap.slice().reverse(), skin);
    }
    const n = Math.max(2, Math.round(w / 0.4));
    for (let i = 0; i < n; i++) {
      const u = l + (w * i) / n, v = l + (w * (i + 1)) / n, hang = i % 2 ? 0.28 : 0.16;
      for (const q of [[p(u, y - 0.5 - hang, 0.55), p(v, y - 0.5 - 0.44 + hang, 0.55), p(v, y - 0.5, 0.55), p(u, y - 0.5, 0.55)]]) { kit.quad(...q, skin); kit.quad(...q.reverse(), skin); }
    }
  });
}

// Behind the yard: the rooms over the back of the passage, the vaults and the steam heater, both of brick.
function rear(kit) {
  const wall = all(kit), brick = kit.facade({ on: "brick", paint: "white", trim: "brown", window: "none", foot: "brick" });
  const r = [WIDE, 9.8, 16.3, 25.6], v = [WIDE, 25.6, 16.6, 30];
  volume(kit, r, 0, 7.2, { all: wall, left: null }, { roof: "none" });
  kit.lean(r, 7.2, 7.55, { up: "left", over: 0.15, skin: "tinroof/tin", trim: "brown" });
  windows(kit, [16.3, 9.8], [16.3, 25.6], "brown", [2, 5.5, 9, 12.5].flatMap((x) => [[x, 0.9, 0.9, 1.9], [x, 4.4, 0.9, 1.9]]));
  volume(kit, v, 0, 8.6, brick, { roof: "flat" });
  windows(kit, [WIDE, 25.6], [16.6, 25.6], "brown", [[2.4, 7.65, 0.7, 0.8]]);
  volume(kit, [8.6, DEEP, 12.5, 34.9], 0, 2.9, kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "none", foot: "brick" }), { roof: "flat" });
  kit.stack([9.3, 32], 2.4, 11.2, { wide: 0.75 });
}

// The police station with the jail behind it, under one low hipped roof. Its floor lies 2.5 m below that of the hall.
function police(kit, trim) {
  const floor = -2.5, eave = 1.35, wall = all(kit, { trim }), l = 27.5, r = 37.8, f = 14.5, b = 34.6, jail = 18.9;
  const under = all(kit, { on: "boards", corners: false }), F = [[l, f], [r, f]], S = [[r, f], [r, b]];
  volume(kit, [l, f, r, b], floor, eave, { all: wall, left: null });
  volume(kit, [jail, 17.6, l, b], floor, eave, { all: wall, right: null });
  for (const [a, c] of [F, S, [[r, b], [jail, b]], [[jail, b], [jail, 17.6]], [[jail, 17.6], [l, 17.6]]]) kit.wall(a, c, 0.06, under, { from: floor - 0.06, foot: -4.2 });
  kit.band(corners([l, f, r, b]), floor - 0.14, floor + 0.1, 0.05, "plain/" + trim);
  windows(kit, ...F, trim, [[1.5, -1.95, 0.95, 2.1], [8.55, -1.95, 0.95, 2.1]]);
  windows(kit, ...S, trim, [[0.95, -1.35, 0.8, 1.8], ...[6, 12.6, 16.4].map((x) => [x, -1.85, 0.9, 2])]);
  windows(kit, [jail, b], [jail, 17.6], trim, [3, 6.2, 9.4, 12.6].map((x) => [x, -0.9, 0.6, 0.7, { bars: [5, 1], hood: 0 }]));
  windows(kit, [r, b], [jail, b], trim, [2.5, 6, 11, 14, 17].map((x) => [x, -0.9, 0.6, 0.7, { bars: [5, 1], hood: 0 }]));
  // The double door stands back in the shade of the porch.
  const p = onto(kit, ...F, floor);
  kit.bar(p, 4.2, 6.3, 0, 3, 0.02, "plain/black");
  kit.fine(() => {
    for (const [a, c] of [[4.12, 4.26], [6.24, 6.38]]) kit.bar(p, a, c, 0, 3.05, 0.09, "plain/" + trim);
    kit.bar(p, 4.12, 6.38, 2.98, 3.14, 0.1, "plain/" + trim);
  });
  // The roof over both, from an eave at one height to a ridge.
  const e = 0.45, [x0, y0, x1, y1] = [jail - e, f - e, r + e, b + e], g = [22.8, 23.9, 5.5], h = [33, 23.9, 5.5], z = eave - 0.05, skin = "roof/shingle";
  kit.plane([[x0, y0, z], [x1, y0, z], h, g], skin);
  kit.plane([[x1, y0, z], [x1, y1, z], h], skin);
  kit.plane([[x1, y1, z], [x0, y1, z], g, h], skin);
  kit.plane([[x0, y1, z], [x0, y0, z], g], skin);
  kit.flat(corners([x0, y0, x1, y1]).reverse(), z - 0.02, "deck/weathered");
  kit.band(corners([x0, y0, x1, y1]), z - 0.2, z + 0.04, 0.03, "plain/" + trim);
  // The chimney is gone in ET, and the pole for the flag stands on the new gable there.
  kit.during(0, BOXES, () => kit.chimney([26.2, 20.5], 2.9, 6.9));
  kit.during(0, GABLE, () => kit.cylinder([33.1, 16.6], 2.1, 12.4, 0.09, 0.04, { sides: 6, skin: "plain/white" }));
  kit.during(GABLE, EVER, () => kit.cylinder([31.7, 14.6], 2.9, 10.6, 0.08, 0.04, { sides: 6, skin: "plain/white" }));

  // The platform before the door, and broad steps down to the walk.
  // The edge to the south follows Yesler Way, and boards hide what is under it.
  const o = 12.1, edge = 35.75, deck = [l + 0.1, o, edge, f], s0 = 31.1, s1 = 34.3, wood = "white";
  const plan = [[deck[0], o], [edge, o], [r, f], [deck[0], f]];
  kit.solid(...deck);
  kit.flat(plan, floor, "deck/plank");
  kit.flat(plan.slice().reverse(), floor - 0.18, "deck/plank");
  kit.band(plan, floor - 0.18, floor, 0.03, "deck/plank", { top: false });
  for (const [a, c] of [[plan[0], plan[1]], [plan[1], [39.6, 18.3]]]) kit.wall(a, c, 0.02, under, { from: floor - 0.18, foot: -4 });
  const flight = (u0, u1) => {
    kit.steps([(u0 + u1) / 2, o], [0, -1], { wide: u1 - u0, top: floor, skin: "plank", rails: "weathered", tread: 0.3 });
    for (const [a, c] of [[deck[0], u0], [u1, edge]]) kit.rail([a, o + 0.06], [c, o + 0.06], floor, { skin: wood });
  };
  kit.rail([edge, o + 0.06], [r, f], floor, { skin: wood });
  // A round hood on pairs of columns first.
  kit.during(0, GABLE, () => {
    const c = (s0 + s1) / 2;
    flight(s0, s1);
    for (const u of [s0 + 0.05, s0 + 0.5, s1 - 0.5, s1 - 0.05]) kit.post([u, o + 0.2], floor, 1, 0.17, wood);
    kit.box([s0 - 0.2, o - 0.05, 0.95], [s1 + 0.2, f, 1.3], "plain/" + trim, { under: true });
    kit.lathe([c, o + 1.7], [[2.02, 1.3], [2.05, 1.5], [1.9, 1.85], [1.5, 2.25], [0.85, 2.5], [0.2, 2.62], [0.06, 2.8], [0.14, 2.95], [0, 3.2]], { sides: 16, skin: "tinroof/grey" });
  });
  // Then a gable with an arch a little farther north, before a gable of the roof itself, and a roof on turned posts to both sides.
  kit.during(GABLE, EVER, () => {
    const a = 30.4, c = 33.2, m = (a + c) / 2, e = 0.95, shed = { up: "back", over: 0.12, skin: "roof/shingle", trim: wood };
    flight(a, c);
    kit.lean([deck[0], o, a, f], 0.75, eave - 0.1, shed);
    kit.plane([[c, o - 0.12, 0.75], [edge + 0.1, o - 0.12, 0.75], [r + 0.1, f - 0.1, 0.9], [r, f, eave - 0.1], [c, f, eave - 0.1]], "tinroof/tin");
    kit.plane([[c, o - 0.12, 0.72], [c, f, eave - 0.13], [r, f, eave - 0.13], [r + 0.1, f - 0.1, 0.87], [edge + 0.1, o - 0.12, 0.72]], "plain/white");
    kit.beam([c, o, 0.66], [edge, o, 0.66], 0.1, 0.14, "plain/white");
    kit.beam([edge, o, 0.66], [r, f - 0.1, 0.72], 0.1, 0.14, "plain/white");
    kit.gable([a, o, c, 17.5], e, 1.35, { along: "v", over: 0.35, ends: [0.3, 0], skin, trim: wood });
    kit.wall([a, o], [c, o], e - 0.6, all(kit, { paint: "white", trim: wood, corners: false }), { from: e - 0.05, foot: 0, gable: 1.35 });
    kit.gable([m - 1.35, f - 0.35, m + 1.35, 18.5], 1.8, 1.3, { along: "v", over: 0.2, ends: [0.2, 0], skin, trim: wood });
    kit.wall([m - 1.35, f - 0.35], [m + 1.35, f - 0.35], 0.6, all(kit, { paint: "white", trim: wood, corners: false }), { from: 1.2, foot: 0, gable: 1.3 });
    for (const [u, v] of [[deck[0] + 0.1, o + 0.12], [a, o + 0.12], [c, o + 0.12], [edge - 0.05, o + 0.12], [r - 0.1, f - 0.1]]) kit.post([u, v], floor, 0.8, 0.15, wood);
    kit.fine(() => {
      kit.arch([a, o], [c, o], { at: (c - a) / 2, foot: -0.8, wide: c - a - 0.25, high: 1.55, thick: 0.14, out: 0.1, skin: "plain/white", sides: 14 });
      const w = onto(kit, [a, o], [c, o], e), h = (c - a) / 2;
      kit.bar(w, h - 0.05, h + 0.05, 0.1, 1.2, 0.08, "plain/" + trim, { top: false, under: false });
      kit.bar(w, h - 0.75, h + 0.75, 0.5, 0.6, 0.08, "plain/" + trim);
    });
    // A low fence of boards with a rail, from the stable to the steps.
    kit.fine(() => {
      const a = [STABLE + 0.2, -0.3], c = [30.2, 8.6], g = kit.ground(...a), t = 6;
      kit.wall(a, c, 0.55, under, { from: Math.max(g, -5.5), foot: -0.5 });
      for (let i = 0; i <= t; i++) kit.post([a[0] + ((c[0] - a[0]) * i) / t, a[1] + ((c[1] - a[1]) * i) / t], g, g + 1.05, 0.1, wood);
      kit.beam([...a, g + 1.05], [...c, g + 1.05], 0.1, 0.07, "plain/white");
    });
  });
  // The room on the ridge with its bridge from the stable, a dormer under a hipped roof of tin, and a wing of two parts along Yesler.
  kit.during(BOXES, EVER, () => {
    const up = [22.7, 23.3, 31.6, 27.3], top = 8.65, white = all(kit, { trim: "white" }), glass = { ring: 0.12, sash: "white" };
    volume(kit, up, 3.6, top, { all: white }, { roof: "flat" });
    kit.band(corners(up), top - 0.2, top + 0.04, 0.14, "plain/white");
    windows(kit, [up[0], up[1]], [up[2], up[1]], "white", [1.75, 3.55, 5.35, 7.15].map((x) => [x, 5.75, 0.85, 1.7]), glass);
    windows(kit, [up[2], up[1]], [up[2], up[3]], "white", [0.95, 2.5].map((x) => [x, 5.85, 0.8, 1.6]), glass);
    kit.beam([18.3, 14.4, 4.75], [23.6, 23.3, 4.75], 1.1, 0.25, "deck/plank");
    kit.fine(() => { for (const d of [-0.42, 0.42]) { const a = [18.3 + d, 14.4 - d / 2, 5.8], c = [23.6 + d, 23.3 - d / 2, 5.8]; kit.beam(a, c, 0.07, 0.07, "plain/white"); for (let i = 0; i < 6; i++) kit.post([a[0] + ((c[0] - a[0]) * i) / 5, a[1] + ((c[1] - a[1]) * i) / 5], 4.8, 5.8, 0.08, wood); } });
    const d = [32.8, 22.9, 36.5, 24.75];
    volume(kit, d, 1.6, 4.5, { all: white, left: null }, { roof: "none" });
    kit.hip(d, 4.5, 0.85, { over: 0.35, skin: "tinroof/tin", trim: "white" });
    windows(kit, [d[2], d[1]], [d[2], d[3]], "white", [0.5, 1.35].map((x) => [x, 2.75, 0.55, 1.55]), glass);
    // A ladder lies on the roof under the dormer.
    kit.fine(() => {
      const a = [36.65, 23.6, 2.7], c = [38.2, 22.4, 1.4], at = (t, s) => [a[0] + (c[0] - a[0]) * t + 0.12 * s, a[1] + (c[1] - a[1]) * t + 0.16 * s, a[2] + (c[2] - a[2]) * t];
      for (const s of [-1, 1]) kit.beam(at(0, s), at(1, s), 0.05, 0.07, "plain/white", { ends: false });
      for (let i = 1; i < 7; i++) kit.beam(at(i / 7, -1), at(i / 7, 1), 0.04, 0.04, "plain/white", { ends: false });
    });
    const foot = floor + 0.4, wing = (path, high, rise) => {
      for (let i = 0; i < path.length - 1; i++) {
        kit.wall(path[i], path[i + 1], high, white, { from: foot, foot: 0 });
        kit.wall(path[i], path[i + 1], 0.04, under, { from: foot, foot: -4 });
      }
      kit.band(path, high - 0.16, high + 0.06, 0.18, "plain/white", { closed: false });
      const n = path.length;
      kit.plane([...path.map(([u, v]) => [u, v, high + 0.06]), [r, path[n - 1][1], high + rise], [r, path[0][1], high + rise]], "tinroof/tin");
    };
    const a = [r, 17.65], b1 = [39.95, 18.7], c = [42.7, 23.4], e = [44.1, 25.8];
    wing([a, b1, c, [r, 25.4]], 0.95, 0.25);
    windows(kit, a, b1, "white", [[1.35, -1.35, 0.7, 1.75]], glass);
    windows(kit, b1, c, "white", [[1.95, -1.55, 0.7, 1.9], [2.97, -1.55, 0.7, 1.9]], glass);
    wing([c, e, [e[0] - 1.6, 28.8], [r, 28.8]], 1.25, 0.05);
  });
  // The heating boiler behind its walls of brick, with an iron chimney of 35 feet, and the shed at the tip of the lot.
  const brick = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "none", foot: "brick" }), low = kit.ground(43, 33);
  volume(kit, [38.8, 30.9, 46, 34.7], low, low + 3, brick, { roof: "flat" });
  kit.wall([38.8, 30.9], [46, 30.9], 0.1, brick, { from: low, foot: -2.5 });
  kit.stack([43.8, 32.9], low + 2.5, low + 10.7, { wide: 0.7, skin: "iron" });
  volume(kit, [46, 30.9, 48.9, 34.7], low, low + 2.4, { all: { ...under, window: "barn", bays: 1 } });
  kit.wall([46, 30.9], [48.9, 30.9], 0.1, under, { from: low, foot: -2.5 });
  kit.wall([48.9, 30.9], [48.9, 34.7], 0.1, under, { from: low, foot: -2.5 });
  kit.lean([46, 30.9, 48.9, 34.7], low + 2.4, low + 2.9, { up: "back", over: 0.2, skin: "tarroof/tar", trim: "weathered" });
}

// The middle of the hall is where the record has it, half its depth behind the front.
const hall = (deep, draw) => (kit) => kit.at({ at: [-WIDE / 2, -deep / 2] }, () => draw(kit));

register("county-court-house", hall(SHORT, (kit) => {
  house(kit, { deep: SHORT, trim: "white", north: [3.1, 8.1, 12, 15.1, 18.4] });
  openStairs(kit);
}));

// The state on the map of 1888: longer at the back, nothing beside it yet.
register("county-court-house-1888", hall(DEEP, (kit) => {
  house(kit, { deep: DEEP, trim: "white", north: [3.1, 8.2, 12, 15.1, 18.1, 20.4, 23, 26, 29.6], back: true });
  openStairs(kit);
}));

register("city-hall", hall(DEEP, (kit) => {
  // A double door to Jefferson Street at the back, and three windows in the basement.
  const upper = [6.1, 20.4, 26].map((v) => [v, 5.2, 0.95, 2.65]), basement = [1.35, 3.55, 6.3].map((v) => [v, -2.55, 0.9, 2.1]);
  // The frames and boards are darker than the walls in EP and ES, and light in ET.
  for (const [from, to, trim] of [[0, BOXES, "brown"], [BOXES, EVER, "white"]]) kit.during(from, to, () => house(kit, { deep: DEEP, trim, back: true, north: [3.1, 8.2, 12, 15.1, 18.1, 23, 29.6, ...upper, ...basement, [6.1, 0.88, 0.95, 2.25], [20.2, 0.88, 0.95, 2.25], [26, 0.3, 1.9, 2.85, { bars: [4, 3], sill: false }]] }));
  // The flues of ER and EP, and the two dark ones of ET on the ridge.
  kit.during(0, BOXES, () => {
    kit.box([5.95, 9.65, 11.4], [6.45, 10.15, 13.5], "brick/darkbrick");
    vent(kit, [6.2, 9.9], 13.5, [14.05], 0.3, 0.45, "tinroof/iron");
    kit.box([11.45, 6.32, EAVE], [11.95, 6.82, 11.2], "brick/darkbrick");
    kit.box([11.36, 6.23, 11.2], [12.04, 6.91, 11.5], "brick/darkbrick", { under: true });
  });
  kit.during(BOXES, EVER, () => { for (const [v, z] of [[11.9, 13.05], [14.6, 13.4]]) vent(kit, [6.2, v], 11.6, [z], 0.27, 0.42, "tinroof/iron"); });
  kit.cylinder([6.6, -0.1], TOP + 0.6, 18.5, 0.08, 0.04, { sides: 6, skin: "plain/white" });
  for (const [from, to, trim] of [[0, BOXES, "brown"], [BOXES, EVER, "white"]]) kit.during(from, to, () => boardedStairs(kit, trim));
  kit.during(NORTH, EVER, () => northPorch(kit));
  annex(kit);
  rear(kit);
  for (const [from, to, trim] of [[0, BOXES, "brown"], [BOXES, EVER, "white"]]) kit.during(from, to, () => police(kit, trim));
}));
