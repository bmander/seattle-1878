// The King County Court House on First Hill, Seventh to Eighth between Terrace and Alder,
// architect Willis A. Ritchie, opened in June 1891. Its tower was the highest thing in the
// view. Taken down in 1930 and 1931.
//
// Measured: the plan with its three pavilions, the portico, the side entrances and the steps up from
// Seventh, off the Sanborn map of 1893. The heights, the columns and the tower come out of two photographs
// solved together, CR and one from the south-west in the Museum of History and Industry (imlsmohai
// 5859), see docs/research/yesler-mansion.md. They give the tower 158 feet where the map
// prints 150. 5859 also gives the courses of the front, its windows and their hoods, the orders and the
// chimneys. The front and the south side follow Warner 109 and 15 too. After West Shore of 30
// November 1889 the basement is of rough blue sandstone, all above it of brick and iron, and Justice
// of copper. Guessed: the back, the roofs, the colours, the door to the portico, and what lies under the side
// entrances.
//
// One can walk in and climb to the lantern, see src/courthouse/. So the arches under the portico,
// the front door, the round windows, the stair house in the gallery and the lantern are open, all
// faces look out (hollow in the record), and what stands within is drawn there.
import { register } from "./index.js";
import { balustrade, column, entablature, face, framed, hoop, glazed, justice, pedestal, pediment, pilaster, PLAIN, slope, STONE } from "./court-house-parts.js";
import { corners, raised, volume } from "./public-parts.js";

const { PI, cos, sin, hypot, round, max, min } = Math;
// A wall from a to b between two heights, around holes [x0, x1, low, high] along it.
function holed(kit, a, b, low, high, f, holes) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), at = (x) => [a[0] + ((b[0] - a[0]) * x) / l, a[1] + ((b[1] - a[1]) * x) / l], xs = [...new Set([0, l, ...holes.flatMap((h) => h.slice(0, 2))])].sort((p, q) => p - q);
  for (let i = 1; i < xs.length; i++) {
    let z = low;
    for (const [, , y0, y1] of [...holes.filter((h) => h[0] < xs[i] - 1e-6 && h[1] > xs[i - 1] + 1e-6), [0, 0, high, high]]) {
      if (y0 > z + 0.004) kit.wall(at(xs[i - 1]), at(xs[i]), y0, f, { foot: z, relief: false });
      z = y1;
    }
  }
}
// The same wall with a round hole in its middle, whose centre is at the height z.
function pierced(kit, a, b, low, high, z, r, skin) {
  const l = hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), n = 8, m = l / 2, x = (i) => m - r * cos((i * PI) / n), y = (i) => r * sin((i * PI) / n), piece = (...q) => kit.plane(q.map(([u, v]) => p(u, v, 0)), skin);
  piece([0, low], [m - r, low], [m - r, high], [0, high]);
  piece([m + r, low], [l, low], [l, high], [m + r, high]);
  for (let i = 0; i < n; i++) {
    piece([x(i), low], [x(i + 1), low], [x(i + 1), z - y(i + 1)], [x(i), z - y(i)]);
    piece([x(i), z + y(i)], [x(i + 1), z + y(i + 1)], [x(i + 1), high], [x(i), high]);
  }
}
// The sides and the top of an opening [x0, x1, low, high] in a wall that is deep metres thick.
function reveal(kit, a, b, [x0, x1, low, high], deep, skin) {
  const p = kit.onWall(a, b);
  kit.quad(p(x0, low, 0), p(x0, low, -deep), p(x0, high, -deep), p(x0, high, 0), skin);
  kit.quad(p(x1, low, -deep), p(x1, low, 0), p(x1, high, 0), p(x1, high, -deep), skin);
  kit.quad(p(x0, high, 0), p(x0, high, -deep), p(x1, high, -deep), p(x1, high, 0), skin);
}
// What is level between two rings of as many corners. It looks up, or down.
const between = (kit, outer, inner, z, skin, up = true) => outer.forEach((a, i) => {
  const j = (i + 1) % outer.length, q = [[...a, z], [...outer[j], z], [...inner[j], z], [...inner[i], z]];
  kit.quad(...(up ? q : q.reverse()), skin);
});

// kit.flat lies face up whichever way its points run. This one is seen from below.
const ceiling = (kit, path, z, skin) => kit.plane(path.map((q) => [...q, z]).reverse(), skin);

const RECTS = { south: [-28, -17, -14.8, 11], north: [14.8, -17, 28.5, 11], middle: [-14.8, -17, 14.8, 8], rear: [-7, 7, 6.5, 18] };
// Heights over the floor of the basement storey: the floor of the offices, that of the court rooms,
// the course on which the columns stand, the foot of the entablature and the top of the walls.
const HALL = 3.1, COURTS = 7.6, COURSE = 4.1, BEAM = 13.25, EAVE = 14.6, LIP = BEAM + 2.05;
const LOW = [HALL + 1.12, HALL + 3.72], HIGH = [COURTS + 0.96, COURTS + 4.31]; // sill and head of the windows

register("king-county-court-house", (raw) => raised(raw, 0.3, [0, -21], [...corners(RECTS.south), ...corners(RECTS.north), ...corners(RECTS.rear)], (kit) => {
  const ROCK = "granite", rough = "rustic/" + ROCK, dressed = "plain/" + ROCK;
  const low = kit.facade({ on: "rustic", paint: ROCK, trim: ROCK, window: "courtbasepair", every: 4.2, lit: 0.15, foot: "stone" });
  const main = kit.facade({ on: "plain", paint: STONE, trim: STONE, storeys: 2, first: COURTS - HALL, window: "courtlowpair", top: "courthighpair", every: 4.2, lit: 0.2 }), blind = { ...main, every: 0, bays: 0, window: "none", top: "none" };
  const bareLow = { ...low, every: 0, bays: 0, window: "none" };
  // The strips, hoods and pilasters of a wall with so many bays.
  const dress = (a, b, bays, { half = 1.03, wide = 0.42, between = true, pier = 0.55, strips = true } = {}) => {
    const l = hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    kit.fine(() => {
      for (let k = 0; k < bays; k++) framed(kit, p, ((k + 0.5) * l) / bays, half, LOW, HIGH, strips);
      for (let k = 0; k <= bays; k++) {
        if (!between && k && k < bays) continue;
        const x = min(l - wide - 0.04, max(wide + 0.04, (k * l) / bays));
        pilaster(kit, p, x, wide, COURSE + 0.1, BEAM, 0.2, strips);
        // Rough piers of the basement carry them.
        kit.bar(p, max(0, x - pier), min(l, x + pier), -0.2, HALL - 0.15, 0.14, rough, { under: false });
      }
    });
  };
  for (const [name, rect] of Object.entries(RECTS)) {
    // The pavilions meet the middle within the house, where the corridor runs. Only behind it their corner shows.
    const inner = { south: "right", north: "left" }[name], hide = name === "middle" ? { left: null, right: null } : name === "rear" ? { front: null } : { [inner]: null };
    volume(kit, rect, 0, HALL, { all: low, ...hide, ...(name === "middle" && { front: null }) });
    volume(kit, rect, HALL, EAVE, { all: main, ...hide });
    if (inner) { const u = rect[inner === "right" ? 2 : 0], ends = inner === "right" ? [[u, 8], [u, 11]] : [[u, 11], [u, 8]]; kit.wall(...ends, HALL, bareLow); kit.wall(...ends, EAVE - HALL, blind, { from: HALL, foot: 0 }); }
    corners(rect).forEach((a, i, path) => {
      if (hide[["front", "right", "back", "left"][i]] === null) return;
      const b = path[(i + 1) % 4];
      dress(a, b, max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / 4.2)), { strips: i !== 2 && name !== "rear" });
    });
  }
  // The end pavilions step forward and have pediments of their own.
  const ends = [[-28, -18.2, -20.6, -17], [21.1, -18.2, 28.5, -17]];
  for (const rect of ends) {
    volume(kit, rect, 0, HALL, { all: bareLow, front: { ...low, bays: 2, every: 0, window: "courtbase" }, back: null });
    volume(kit, rect, HALL, EAVE, { all: blind, front: { ...main, bays: 2, every: 0, window: "courtlow", top: "courthigh" }, back: null }, { roof: "flat" });
    dress([rect[0], rect[1]], [rect[2], rect[1]], 2, { half: 0.4, wide: 0.54, between: false, pier: 0.75 });
  }
  // One outline round everything for the courses and the main cornice.
  const ring = [[-28, -18.2], [-20.6, -18.2], [-20.6, -17], [21.1, -17], [21.1, -18.2], [28.5, -18.2], [28.5, 11], [14.8, 11], [14.8, 8], [6.5, 8], [6.5, 18], [-7, 18], [-7, 8], [-14.8, 8], [-14.8, 11], [-28, 11]];
  const course = (path, closed) => { kit.band(path, HALL - 0.15, HALL + 0.12, 0.16, PLAIN, { closed }); kit.band(path, COURSE - 0.06, COURSE + 0.1, 0.26, PLAIN, { closed }); kit.fine(() => kit.band(path, COURSE - 0.18, COURSE - 0.06, 0.16, PLAIN, { closed, top: false })); };
  // It stops at the tall window on the portico.
  course([[1.97, -17], ...ring.slice(3), ...ring.slice(0, 3), [-1.67, -17]], false);
  entablature(kit, ring, BEAM);
  kit.parapet(ring, LIP, 0.6, PLAIN, { cap: STONE });

  // Slopes of slate behind the parapet round a flat of tin, all at one pitch, so that they meet in
  // straight lines. A guess, for nobody took the house from above.
  {
    const run = 4.3, foot = LIP - 0.12, top = foot + 1.1, [L, l, r, R] = [-28, -14.8, 14.8, 28.5], low = (u, v) => [u, v, foot], high = (u, v) => [u, v, top], flat = "tinroof/tin";
    for (const [a, b, s] of [[L, l, 1], [r, R, 1]]) {
      slope(kit, [low(a, -17), low(b, -17), high(b - run, -17 + run), high(a + run, -17 + run)]), slope(kit, [low(a, 11), low(b, 11), high(b - run, 11 - run), high(a + run, 11 - run)]);
      for (const [u, w] of [[a, s], [b, -s]]) slope(kit, [low(u, -17), low(u, 11), high(u + w * run, 11 - run), high(u + w * run, -17 + run)]);
      slope(kit, [high(a + run, -17 + run), high(b - run, -17 + run), high(b - run, 11 - run), high(a + run, 11 - run)], flat);
    }
    slope(kit, [low(l, -17), low(r, -17), high(r + run, -17 + run), high(l - run, -17 + run)]), slope(kit, [low(l, 8), low(r, 8), high(r + run, 8 - run), high(l - run, 8 - run)]);
    slope(kit, [high(l - run, -17 + run), high(r + run, -17 + run), high(r + run, 8 - run), high(l - run, 8 - run)], flat);
    slope(kit, [low(-7, 18), low(6.5, 18), high(6.5 - run, 18 - run), high(-7 + run, 18 - run)]);
    for (const [u, w] of [[-7, 1], [6.5, -1]]) slope(kit, [low(u, 8), low(u, 18), high(u + w * run, 18 - run), high(u + w * run, 8 - run)]);
    slope(kit, [high(-7 + run, 8 - run), high(6.5 - run, 8 - run), high(6.5 - run, 18 - run), high(-7 + run, 18 - run)], flat);
    // The glass over the two openings that light the hall.
    for (const [a, b] of [[-13.9, -8.6], [8.9, 14.2]]) {
      const [c, d] = [-5.2, -1.75], m = (c + d) / 2, z = top + 0.35, h = 1;
      kit.box([a - 0.15, c - 0.15, top - 0.1], [b + 0.15, d + 0.15, z], dressed);
      for (const [v, u, w, k] of [[c, a, b, 0.9], [d, b, a, -0.9]]) kit.quad([u, v, z], [w, v, z], [w - k, m, z + h], [u + k, m, z + h], "glass/black", b - a, 1.9);
      for (const [u, v, w, k] of [[a, d, c, 0.9], [b, c, d, -0.9]]) kit.quad([u, v, z], [u, w, z], [u + k, m, z + h], [u + k, m, z + h], "glass/black", d - c, 1.3);
      kit.fine(() => {
        kit.beam([a + 0.9, m, z + h], [b - 0.9, m, z + h], 0.14, 0.1, "plain/tin");
        for (const v of [c, d]) for (let i = 0; i <= 7; i++) { const u = a + ((b - a) * i) / 7; kit.beam([u, v, z], [min(b - 0.9, max(a + 0.9, u)), m, z + h], 0.06, 0.06, "plain/tin", { ends: false }); }
      });
    }
  }

  // The portico: six columns two floors high on the basement, coupled at either end, a pediment with a round
  // window, and Justice on top.
  const door = [-9.2, -21, 9.5, -17], base = corners(door), mid = (door[0] + door[2]) / 2;
  kit.solid(...door);
  // Three openings lead in under it, to the front door in the middle.
  const shady = { ...bareLow, paint: "grey" }, // no lamp and little sky gets in there
     arches = [-4.4, 0, 4.4].map((d) => [d - door[0] + mid - 1.35, d - door[0] + mid + 1.35, 0, 2.78]), wide = door[2] - door[0], gate = [-1.2 - door[0], 1.5 - door[0], 0, 2.6], f0 = door[1], f1 = f0 + 1, under = HALL - 0.2;
  for (const [x0, x1, bays] of [[-14.8, -10.57, 1], [-10.57, door[0], 0], [door[2], 10.57, 0], [10.57, 14.8, 1]]) kit.wall([x0, -17], [x1, -17], HALL, bays ? { ...low, every: 0, bays } : bareLow);
  holed(kit, base[0], base[1], -0.6, HALL, bareLow, arches);
  holed(kit, [door[2], f1], [door[0], f1], -0.6, under, shady, arches.map(([x0, x1, ...z]) => [wide - x1, wide - x0, ...z]).reverse());
  for (const hole of arches) reveal(kit, base[0], base[1], hole, 1, rough);
  for (const i of [1, 3]) kit.wall(base[i], base[(i + 1) % 4], HALL, bareLow);
  kit.wall([door[0], f1], [door[0], -17], under, shady, { foot: 0, relief: false });
  kit.wall([door[2], -17], [door[2], f1], under, shady, { foot: 0, relief: false });
  holed(kit, [door[0], -17], [door[2], -17], 0, under, shady, [gate]);
  reveal(kit, [door[0], -17], [door[2], -17], gate, 0.45, PLAIN);
  kit.flat(corners([door[0], f0 - 0.35, door[2], -17]), 0, "ashlar/" + ROCK);
  kit.quad([door[0], f0 - 0.35, -0.6], [door[2], f0 - 0.35, -0.6], [door[2], f0 - 0.35, 0], [door[0], f0 - 0.35, 0], dressed);
  ceiling(kit, corners([door[0], f1, door[2], -17]), under, "plain/grey");
  kit.flat(base, HALL, "ashlar/" + ROCK);
  const front = [[door[0], -17], [door[0], door[1]], [door[2], door[1]], [door[2], -17]];
  course(front, false);
  const feet = [[-8.4, -6.6], [-2.1], [2.35], [6.85, 8.7]].map((list) => [list[0] - 0.8, door[1] + 0.02, list.at(-1) + 0.8, door[1] + 1.62]);
  feet.forEach((q) => pedestal(kit, q, HALL, COURSE));
  for (const u of [-8.4, -6.6, -2.1, 2.35, 6.85, 8.7]) column(kit, [u, door[1] + 0.82], COURSE, BEAM, 0.58);
  // What the columns carry: a beam with a ceiling behind it.
  kit.box([door[0], door[1], BEAM], [door[2], -17, LIP], PLAIN);
  ceiling(kit, corners([door[0], door[1], door[2], -17]), BEAM, "deck/" + STONE);
  entablature(kit, front, BEAM, { closed: false });
  const gable = pediment(kit, front[1], front[2], LIP, 4.05, 11.7, { dentils: false });
  kit.fine(() => {
    // Its round window between two raised borders.
    const { p, l, top } = gable, y = 1.55, r = 0.78;
    hoop(kit, p, l / 2, y, r, r + 0.35, 0.2, { n: 20 }), glazed(kit, p, l / 2 - r, l / 2 + r, y - r, y + r, 0.05);
    for (const q of [[[-r, 0], [r, 0]], [[0, -r], [0, r]]]) kit.beam(p(l / 2 + q[0][0], y + q[0][1], 0.09), p(l / 2 + q[1][0], y + q[1][1], 0.09), 0.06, 0.06, PLAIN, { ends: false });
    for (const s of [-1, 1]) { const at = (x, h) => p(l / 2 + s * x, h, 0.07), q = [at(1.75, 0.38), at(5.9, 0.38), at(1.75, top(l / 2 + 1.75) - 1.35)]; q.forEach((a, i) => kit.beam(a, q[(i + 1) % 3], 0.12, 0.12, PLAIN)); }
    // The balustrade between the pedestals, and at both sides.
    const v = door[1] + 0.36;
    for (let i = 1; i < feet.length; i++) balustrade(kit, [feet[i - 1][2], v], [feet[i][0], v], HALL);
    for (const [x, s] of [[door[0], 1], [door[2], -1]]) balustrade(kit, [x + s * 0.3, door[1] + 1.62], [x + s * 0.3, -17], HALL);
    // One came out here by a window that goes down to the floor.
    const q = kit.onWall([-14.8, -17.1], [14.8, -17.1], HALL), x = 14.95, half = 1.62, head = 3.72;
    kit.bar(q, x - half, x + half, 0, head, 0.1, "plain/brown");
    for (const [x0, x1] of [[-half - 0.2, -half], [half, half + 0.2]]) kit.bar(q, x + x0, x + x1, 0, head + 0.2, 0.17, PLAIN);
    kit.bar(q, x - half - 0.2, x + half + 0.2, head, head + 0.2, 0.17, PLAIN), kit.bar(q, x - half - 0.35, x + half + 0.35, head + 0.2, head + 0.36, 0.34, PLAIN);
    for (let k = 0; k < 4; k++) {
      const a = x - half + 0.09 + k * 0.79, b = a + 0.7;
      kit.bar(q, a, b, 0.12, 0.62, 0.14, "plain/brown");
      for (const [y0, y1] of [[0.78, 1.82], [1.9, 2.72], [2.94, head - 0.12]]) { glazed(kit, q, a + 0.07, b - 0.07, y0, y1, 0.112); for (const [m, n, g, h] of [[a, a + 0.07, y0, y1], [b - 0.07, b, y0, y1], [a, b, y0 - 0.08, y0], [a, b, y1, y1 + 0.08]]) kit.bar(q, m, n, g, h, 0.15, "plain/brown"); }
    }
    // The piers under the columns, and a stone over each opening.
    const floor = kit.ground(mid, door[1]) + 0.1, w = kit.onWall(base[0], base[1]);
    for (const [l, , r] of feet) kit.box([l + 0.05, door[1] - 0.14, floor], [r - 0.05, door[1] + 0.4, HALL - 0.15], rough);
    for (const d of [-4.4, 0, 4.4]) { const x = d - door[0] + mid; kit.bar(w, x - 1.55, x + 1.55, 2.78, HALL - 0.15, 0.1, dressed); }
    // The frame of the front door.
    const g = kit.onWall([door[0], -17], [door[2], -17]);
    for (const [x0, x1, y0, y1] of [[gate[0] - 0.16, gate[0], 0, gate[3] + 0.16], [gate[1], gate[1] + 0.16, 0, gate[3] + 0.16], [gate[0], gate[1], gate[3], gate[3] + 0.16]]) kit.bar(g, x0, x1, y0, y1, 0.08, dressed);
  });
  {
    const at = [mid, door[1] + 0.35], z = LIP + 4;
    kit.box([at[0] - 0.62, at[1] - 0.62, z - 0.7], [at[0] + 0.62, at[1] + 0.62, z + 0.55], PLAIN);
    kit.fine(() => kit.band(corners([at[0] - 0.62, at[1] - 0.62, at[0] + 0.62, at[1] + 0.62]), z + 0.4, z + 0.58, 0.12, PLAIN));
    justice(kit, at, z + 0.55, [0, -1]);
  }
  for (const q of ends) pediment(kit, [q[0], q[1]], [q[2], q[1]], LIP, 2.05, 7);

  // The side entrances with two columns each, and a door to the basement in their shade.
  for (const s of [-1, 1]) {
    const wall = s < 0 ? -28 : 28.5, out = wall + s * 2.4, [l, r] = s < 0 ? [out, wall] : [wall, out], v0 = -6.6, v1 = -0.4, m = (v0 + v1) / 2;
    kit.solid(l, v0, r, v1);
    const [a, b] = s < 0 ? [[out, v1], [out, v0]] : [[out, v0], [out, v1]], [c, d] = [[wall, a[1]], [wall, b[1]]], hole = [1.75, 4.45, 0, 2.55], p = kit.onWall(c, d);
    kit.wall(c, a, HALL, bareLow), kit.wall(b, d, HALL, bareLow);
    holed(kit, a, b, -0.6, HALL, bareLow, [hole]);
    reveal(kit, a, b, hole, 2.4, "rustic/grey");
    // Behind it a door in the wall of the house.
    kit.quad(p(hole[0], 0, 0.12), p(hole[1], 0, 0.12), p(hole[1], 2.55, 0.12), p(hole[0], 2.55, 0.12), "plain/brown");
    kit.flat(corners([l, v0, r, v1]), 0.02, "ashlar/" + ROCK);
    kit.flat(corners([l, v0, r, v1]), HALL, "ashlar/" + ROCK);
    kit.fine(() => {
      for (const k of [0, 1]) for (const [y0, y1] of [[0.2, 0.85], [1, 2.3]]) for (const h of [0, 1]) { const x = hole[0] + 0.12 + k * 1.35 + h * 0.58; kit.bar(p, x, x + 0.5, y0, y1, 0.16, "plain/brown"); }
      const w = kit.onWall(a, b);
      kit.bar(w, hole[0] - 0.2, hole[1] + 0.2, 2.55, HALL - 0.15, 0.1, dressed);
      for (const x of [[0.05, 1.55], [4.65, 6.15]]) kit.bar(w, ...x, -0.3, HALL - 0.15, 0.14, rough);
      const q = out - s * 0.36;
      balustrade(kit, [q, v0 + 1.55], [q, v1 - 1.55], HALL);
      for (const v of [v0 + 0.3, v1 - 0.3]) balustrade(kit, [out - s * 1.5, v], [wall, v], HALL);
    });
    course([c, a, b, d], false);
    for (const v of [v0 + 0.8, v1 - 0.8]) { const u = out - s * 0.8; pedestal(kit, [u - 0.74, v - 0.74, u + 0.74, v + 0.74], HALL, COURSE); column(kit, [u, v], COURSE, BEAM, 0.55); }
    kit.box([l, v0, BEAM], [r, v1, LIP], PLAIN);
    ceiling(kit, corners([l, v0, r, v1]), BEAM, "deck/" + STONE);
    entablature(kit, [c, a, b, d], BEAM, { closed: false });
    pediment(kit, a, b, LIP, 2.05, 6);
    kit.steps([out, m], [s, 0], { wide: 3, top: 0.02, skin: dressed, solid: true });
  }
  // The tower: a base of eight sides with a round window in each, an open gallery of columns,
  // a cornice and a parapet, a ribbed dome with the four clocks before it, and a lantern.
  const at = [0.4, -3.4], g0 = 23.2, g1 = 30.05, c0 = 33.2, top = 40.2, ashlar = "ashlar/" + STONE;
  const eight = (r, turn = 0.5) => Array.from({ length: 8 }, (_, i) => [at[0] + r * Math.cos(((i + turn) * Math.PI) / 4), at[1] + r * Math.sin(((i + turn) * Math.PI) / 4)]);
  const blank = { ...blind, on: "ashlar", storeys: 1 }, stand = eight(5.75);
  stand.forEach((a, i) => pierced(kit, a, stand[(i + 1) % 8], EAVE, g0, 21.5, 0.75, ashlar));
  kit.fine(() => stand.forEach((a, i) => {
    const b = stand[(i + 1) % 8], l = hypot(b[0] - a[0], b[1] - a[1]), r = 0.75;
    hoop(kit, kit.onWall(a, b), l / 2, 21.5, r, r + 0.28, 0.14, { n: 20 });
    // Rough piers round the corners. They stay outside, for the room within has a corner there too.
    for (const [x0, x1] of [[-0.17, 0.72], [l - 0.72, l + 0.17]]) for (let z = EAVE; z < g0 - 0.5; z += 0.62) kit.bar(kit.onWall(a, b), x0, x1, z + 0.04, min(z + 0.6, g0 - 0.35), 0.4, "rustic/" + STONE);
  }));
  kit.band(stand, g0 - 0.35, g0 + 0.05, 0.42, PLAIN);
  kit.fine(() => kit.band(stand, g0 - 0.5, g0 - 0.35, 0.3, PLAIN, { top: false }));
  // The house of the stair within the columns, with a door to the west and windows.
  const house = eight(3.5), pane = [25.45, 27.5];
  house.forEach((a, i) => {
    const b = house[(i + 1) % 8], m = hypot(b[0] - a[0], b[1] - a[1]) / 2, hole = i === 5 ? [m - 0.52, m + 0.52, g0 + 1.1, 26.45] : [m - 0.42, m + 0.42, ...pane];
    holed(kit, a, b, g0 + 1.1, g1, blank, [hole]);
    kit.fine(() => {
      const p = kit.onWall(a, b), [x0, x1, z0, z1] = hole;
      for (const x of [x0 - 0.12, x1]) kit.bar(p, x, x + 0.12, z0, z1 + 0.12, 0.06, PLAIN);
      kit.bar(p, x0, x1, z1, z1 + 0.12, 0.06, PLAIN);
      if (i !== 5) kit.bar(p, x0 - 0.16, x1 + 0.16, z0 - 0.12, z0, 0.1, PLAIN);
    });
  });
  // Pedestals and rails under the columns.
  kit.walls(eight(5.9), 1.1, blank, { from: g0, foot: 0 });
  kit.band(eight(5.9), g0 + 0.98, g0 + 1.1, 0.12, PLAIN);
  between(kit, eight(5.9), eight(3.36), g0 + 1.1, ashlar);
  // Each column on a round pedestal as high as the balustrade.
  for (let i = 0; i < 8; i++) {
    const [q, next] = [i, i + 1].map((k) => eight(5.4)[k % 8]), foot = g0 + 1.1, d = 0.74 / hypot(next[0] - q[0], next[1] - q[1]), on = (t) => [q[0] + (next[0] - q[0]) * t, q[1] + (next[1] - q[1]) * t];
    kit.lathe(q, [[0.7, foot], [0.7, foot + 0.92]], { sides: 12, skin: PLAIN });
    kit.fine(() => {
      for (const [r, y0, y1] of [[0.76, 0, 0.14], [0.78, 0.84, 1]]) kit.lathe(q, [[0.7, foot + y0], [r, foot + y0], [r, foot + y1], [0, foot + y1]], { sides: 12, skin: PLAIN });
      kit.post(eight(3.62)[i], foot, g1, 0.42, STONE);
      const [u, v] = eight(3.62)[i];
      for (const [k, y0, y1] of [[0.29, 0, 0.3], [0.26, 5.35, 5.45], [0.3, 5.55, 5.75]]) kit.box([u - k, v - k, foot + y0], [u + k, v + k, foot + y1], PLAIN, { under: true });
      balustrade(kit, on(d), on(1 - d), foot, 0.98, 0.3);
    });
    column(kit, q, foot + 0.98, g1, 0.5, { sides: 12 });
  }
  const drum = eight(6);
  between(kit, drum, eight(3.4), g1 - 0.02, ashlar, false);
  kit.walls(drum, c0 - g1, { ...blind, storeys: 1 }, { from: g1, foot: 0 });
  between(kit, drum, eight(5.6), c0 - 0.03, "tinroof/tin");
  entablature(kit, drum, g1, { every: 0.58 });
  // Over the eave a low wall with four sunk panels to a side.
  kit.band(drum, c0 - 0.22, c0 + 0.05, 0.2, PLAIN);
  kit.fine(() => drum.forEach((a, i) => {
    const b = drum[(i + 1) % 8], p = kit.onWall(a, b, g1 + 2.05), l = hypot(b[0] - a[0], b[1] - a[1]);
    kit.bar(p, 0, l, 0, 0.16, 0.14, PLAIN, { ends: false });
    for (let k = 0; k <= 4; k++) { const x = 0.2 + ((l - 0.4) * k) / 4; kit.bar(p, x - 0.2, x + 0.2, 0.16, c0 - g1 - 2.27, 0.14, PLAIN, { top: false, under: false }); }
    for (let k = 0; k < 4; k++) { const x = 0.2 + ((l - 0.4) * (k + 0.5)) / 4; kit.quad(p(x - 0.33, 0.16, 0.01), p(x + 0.33, 0.16, 0.01), p(x + 0.33, 0.88, 0.01), p(x - 0.33, 0.88, 0.01), "plain/grey"); }
  }));
  // The dome has eight sides too. rows is how far they are off, and how high.
  const rows = [[5.4, c0], [5.25, 35.3], [4.8, 37], [3.97, 38.4], [2.9, 39.7], [2.42, top]], rib = rows.map(([r, z]) => eight(r / cos(PI / 8)).map((q) => [...q, z]));
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; kit.quad(rib[k - 1][i], rib[k - 1][j], rib[k][j], rib[k][i], "tinroof/tin"); }
  kit.fine(() => { for (let k = 1; k < rows.length; k++) for (let i = 0; i < 8; i++) kit.beam(rib[k - 1][i], rib[k][i], 0.2, 0.16, "plain/tin", { ends: false }); });
  // The clocks look along the four streets, each on a front of stone between two strips with a
  // round gable, which runs back to the dome and no further, for there is a room in it.
  const deep = (z) => { const i = max(1, rows.findIndex(([, h]) => h >= z)), [[r, y0], [q, y1]] = [rows[i - 1], rows[i]]; return 6 * cos(PI / 8) - r - ((q - r) * (z - y0)) / (y1 - y0) + 0.03; };
  for (let i = 0; i < 8; i += 2) {
    const a = drum[(i + 7) % 8], b = drum[i], l = hypot(b[0] - a[0], b[1] - a[1]), q = kit.onWall(a, b, c0), p = (x, y, o = 0) => q(l / 2 + x, y, o), half = l / 2 - 0.15, foot = 3.15, rise = 1.05, n = 12;
    const arc = (r, more = 0) => Array.from({ length: n + 1 }, (_, k) => [(half + more) * cos((k * PI) / n) , foot + (r + more) * sin((k * PI) / n)]), edge = [[-half, 0], [half, 0], ...arc(rise)];
    kit.plane(edge.map(([x, y]) => p(x, y)), PLAIN);
    for (let k = 1; k < edge.length; k++) {
      const [g, h] = [edge[k], edge[(k + 1) % edge.length]];
      kit.quad(p(...h), p(...g), p(...g, -deep(c0 + g[1])), p(...h, -deep(c0 + h[1])), k > 1 && k < edge.length - 1 ? "tinroof/tin" : ashlar);
    }
    // The round gable and the level eave under it.
    const [u, o] = [arc(rise), arc(rise, 0.24)];
    for (let k = 0; k < n; k++) for (const [w, x, y, z] of [[[u[k], 0.34], [o[k], 0.34], [o[k + 1], 0.34], [u[k + 1], 0.34]], [[o[k], 0.34], [o[k], -0.1], [o[k + 1], -0.1], [o[k + 1], 0.34]], [[u[k], 0], [u[k], 0.34], [u[k + 1], 0.34], [u[k + 1], 0]]]) kit.quad(...[w, x, y, z].map(([g, d]) => p(...g, d)), PLAIN);
    kit.bar(p, -half - 0.24, half + 0.24, foot - 0.02, foot + 0.16, 0.36, PLAIN);
    kit.fine(() => {
      kit.bar(p, -half - 0.1, half + 0.1, foot - 0.2, foot - 0.02, 0.22, PLAIN, { top: false });
      for (let k = 0; k < 9; k++) kit.bar(p, -1.9 + k * 0.475 - 0.08, -1.9 + k * 0.475 + 0.08, foot - 0.14, foot - 0.02, 0.31, PLAIN, { top: false });
      for (const s of [-1, 1]) {
        const x = s * (half - 0.2);
        kit.bar(p, x - 0.2, x + 0.2, 0, foot - 0.2, 0.13, PLAIN, { top: false, under: false });
        for (const [y0, y1] of [[0, 0.22], [foot - 0.42, foot - 0.2]]) kit.bar(p, x - 0.26, x + 0.26, y0, y1, 0.2, PLAIN);
      }
      // A square border round the dial.
      for (const [x0, x1, y0, y1] of [[-1.66, 1.66, 0.12, 0.24], [-1.66, 1.66, 2.78, 2.9], [-1.66, -1.56, 0.24, 2.78], [1.56, 1.66, 0.24, 2.78]]) kit.bar(p, x0, x1, y0, y1, 0.07, PLAIN);
    });
    face(kit, (x, y, o) => p(x, y + 1.56, o), 1.2, 7.4); // the room behind has them at the same place
  }
  // The lantern.
  const l0 = 41.85;
  kit.walls(eight(2.4), l0 - top, { ...blind, storeys: 1 }, { from: top, foot: 0 });
  between(kit, eight(2.4), eight(1.5), l0, "tinroof/tin");
  kit.band(eight(2.4), l0 - 0.35, l0, 0.2, PLAIN);
  kit.fine(() => {
    kit.band(eight(2.4), top, top + 0.2, 0.16, PLAIN), kit.band(eight(2.4), l0 - 0.5, l0 - 0.35, 0.1, PLAIN, { top: false });
    eight(2.4).forEach((a, i, all) => { const b = all[(i + 1) % 8], p = kit.onWall(a, b, top), l = hypot(b[0] - a[0], b[1] - a[1]); for (const [x0, x1, y0, y1] of [[0.2, l - 0.2, 0.34, 0.42], [0.2, l - 0.2, 0.96, 1.04], [0.2, 0.28, 0.42, 0.96], [l - 0.28, l - 0.2, 0.42, 0.96]]) kit.bar(p, x0, x1, y0, y1, 0.05, PLAIN); });
  });
  // Eight small columns carry its roof.
  eight(1.5).forEach((a) => {
    kit.cylinder(a, l0, 43.4, 0.13, 0.115, { sides: 8, skin: PLAIN, cap: false });
    kit.fine(() => {
      kit.box([a[0] - 0.2, a[1] - 0.2, l0], [a[0] + 0.2, a[1] + 0.2, l0 + 0.1], PLAIN);
      kit.lathe(a, [[0.18, l0 + 0.1], [0.19, l0 + 0.16], [0.13, l0 + 0.2]], { sides: 8, skin: PLAIN });
      kit.lathe(a, [[0.115, 43.06], [0.14, 43.1], [0.12, 43.13], [0.2, 43.28]], { sides: 8, skin: PLAIN });
      kit.box([a[0] - 0.21, a[1] - 0.21, 43.28], [a[0] + 0.21, a[1] + 0.21, 43.4], PLAIN, { under: true, top: false });
    });
  });
  ceiling(kit, eight(1.65), 43.4, PLAIN);
  // The roof swells over its eave, with a rib at each corner, and ends in a bulb with a spike.
  const cap = [[1.62, 43.4], [1.7, 43.62], [1.98, 43.68], [2.02, 43.9], [1.8, 43.98], [1.92, 44.45], [1.86, 44.95], [1.6, 45.45], [1.15, 45.95], [0.62, 46.35], [0.26, 46.62], [0.12, 46.85]].map(([r, z]) => eight(r).map((q) => [...q, z]));
  for (let k = 1; k < cap.length; k++) for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; kit.quad(cap[k - 1][i], cap[k - 1][j], cap[k][j], cap[k][i], k < 5 ? PLAIN : "tinroof/tin"); }
  kit.fine(() => { for (let k = 5; k < cap.length; k++) for (let i = 0; i < 8; i++) kit.beam(cap[k - 1][i], cap[k][i], 0.09, 0.08, "plain/tin", { ends: false }); });
  kit.lathe(at, [[0.14, 46.8], [0.24, 46.86], [0.12, 46.94], [0.36, 47.16], [0.42, 47.34], [0.32, 47.56], [0.12, 47.8], [0.05, 48], [0.01, 48.25]], { sides: 10, skin: "plain/tin" });

  // The way up from Seventh, which the map draws: steps as wide as here in the bank, and walls that swing
  // out from their head to the corners of the portico. It has more steps than the bank of the scene needs.
  {
    const [l, r] = [-5.5, 5.1], foot = -30.1, n = 8, [cy, rx, ry] = [-23.4, 4.6, 4.2], head = cy - ry, long = (head - foot) / n, z = (u, y, more = 0) => [u, y, kit.ground(u, y) + more], cheek = 0.42;
    const bend = (s) => Array.from({ length: 9 }, (_, i) => { const w = (i * PI) / 16; return [(s < 0 ? l : r) + s * rx * cos(w), cy - ry * sin(w)]; });
    const low = (a, b) => { kit.beam(z(...a, cheek - 0.36), z(...b, cheek - 0.36), 0.36, 0.9, rough), kit.beam(z(...a, cheek + 0.1), z(...b, cheek + 0.1), 0.46, 0.12, dressed); };
    for (const s of [-1, 1]) {
      const u = (s < 0 ? l : r) + s * 0.2, path = bend(s);
      kit.solid(u - 0.2, foot, u + 0.2, head);
      for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]]; kit.solid(min(a[0], b[0]) - 0.1, min(a[1], b[1]) - 0.1, max(a[0], b[0]) + 0.1, max(a[1], b[1]) + 0.1); }
    }
    kit.fine(() => {
      // Seventh falls to the south, and each step with it.
      for (let i = 0; i < n; i++) { const [y, y1] = [foot + i * long, foot + (i + 1) * long], [a, b, c, d] = [[l, y], [r, y], [r, y1], [l, y1]], up = (q) => [...q, kit.ground(q[0], y1) + 0.04]; kit.quad([...a, kit.ground(l, y) - 0.05], [...b, kit.ground(r, y) - 0.05], up(b), up(a), dressed), kit.quad(up(a), up(b), up(c), up(d), dressed); }
      const lawn = kit.ground(mid, -24) + 0.04, end = door[1] - 0.34;
      kit.flat([...bend(-1).slice(1).map(([u, v]) => [u, v]), ...bend(1).slice(1).reverse(), [r + rx, cy], [r + rx, end], [l - rx, end], [l - rx, cy]], lawn, "ashlar/" + ROCK);
      kit.quad(z(l, head), z(r, head), [r, head, lawn], [l, head, lawn], dressed);
      for (const s of [-1, 1]) {
        const u = (s < 0 ? l : r) + s * 0.2, path = bend(s);
        low([u, foot], [u, head]);
        for (let i = 1; i < path.length; i++) low(path[i - 1], path[i]);
        for (const [x, y] of [[u, foot - 0.2], [u, head], path[0]]) { const at = kit.ground(x, y); kit.box([x - 0.32, y - 0.32, at - 0.4], [x + 0.32, y + 0.32, at + 0.8], rough), kit.box([x - 0.38, y - 0.38, at + 0.8], [x + 0.38, y + 0.38, at + 0.92], dressed, { under: true }); }
      }
    });
  }
  // Low chimneys of stone behind the end pediments, as 5859 has them on the south, and two of brick for the boilers.
  for (const [u, v, wide, long, z] of [[26.7, -14.8, 1.7, 1.3, 17.7], [27, -8.4, 1.4, 1.7, 17.2], [27.2, -11.6, 0.8, 0.8, 16.5], [20.4, -13.4, 1.3, 0.8, 17]]) for (const s of [1, -1]) {
    const at = [s > 0 ? u : 0.5 - u, v], [l, f, r, b] = [at[0] - wide / 2, at[1] - long / 2, at[0] + wide / 2, at[1] + long / 2];
    kit.box([l, f, EAVE], [r, b, z], PLAIN);
    kit.fine(() => { kit.band(corners([l, f, r, b]), z - 0.36, z - 0.24, 0.07, PLAIN), kit.band(corners([l, f, r, b]), z - 0.16, z + 0.04, 0.16, PLAIN); kit.box([l + 0.2, f + 0.2, z], [r - 0.2, b - 0.2, z + 0.05], "plain/black"); });
  }
  kit.chimney([-23, 7], EAVE, 25.3, { wide: 1.4, deep: 1.4, skin: "brick/brick" });
  // The map has a stack of its own at the back of the house.
  kit.chimney([10.65, 9.1], -0.3, EAVE + 4.6, { wide: 1.9, deep: 2.1, skin: "brick/brick" });
  kit.steps([0, 18], [0, 1], { wide: 2.4, top: 0.1, skin: dressed });
}));
