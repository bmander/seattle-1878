// The power house and car house of the electric cars at Fifth and Pine, from outside. What is
// within stands in src/power, and both take their measures from src/power/powerPlan.js.
//
// The map of 1893 gives the plan, one storey over a basement, a wall of 28 feet at the Sixth
// Street end, the trusses, the fire wall and the chimneys, sixty feet over the roof. Koch
// draws the gable on Fifth with two doors for cars and a heavy cornice, and two rows of
// windows along Pine: we take the lower row for that of the basement, which comes out of the
// ground as the street falls to the east. Everything is seen from outside only (hollow in the
// record), so all faces have to look out. Ornament and the sign are guesses.
import { register } from "./index.js";
import { lantern, pipe } from "./works-parts.js";
import { UP, WINDOW, chimneys, cross, doors, house, step, windows } from "../../power/powerPlan.js";

const brick = (kit, more = {}) => kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "brick", foot: "stone", storeys: 1, first: 5, bays: 0, lit: 0.8, ...more });

register("consolidated-power", (kit) => {
  // From the frame of the house: u is south of the middle, v east of it, and z from the car floor.
  const h = house.half, d = house.long / 2, eave = house.eave - UP, rise = house.rise, f = brick(kit, { first: eave }), plain = { ...f, bays: 0 };
  const face = (a, b) => ({ a, b, at: (x) => [a[0] + ((b[0] - a[0]) * x) / Math.hypot(b[0] - a[0], b[1] - a[1]), a[1] + ((b[1] - a[1]) * x) / Math.hypot(b[0] - a[0], b[1] - a[1])], on: kit.onWall(a, b) });
  const west = face([-h, -d], [h, -d]), south = face([h, -d], [h, d]), east = face([h, d], [-h, d]), north = face([-h, d], [-h, -d]);
  const piece = (w, x0, x1, z0, z1, look = plain, more = {}) => kit.wall(w.at(x0), w.at(x1), z1 - z0, look, { from: z0, relief: look !== plain, ...more });
  // A sash with a light behind it, just before the wall w. x is its middle.
  const sash = kit.facade({ on: "glass", paint: "white", trim: "white", bays: 2, storeys: 2, window: "none", lit: 0.75 });
  const pane = (w, x, low, top) => {
    const [a, b] = [w.at(x - WINDOW / 2), w.at(x + WINDOW / 2)], out = [(w.b[1] - w.a[1]), -(w.b[0] - w.a[0])], n = Math.hypot(...out) / 0.03;
    kit.wall([a[0] + out[0] / n, a[1] + out[1] / n], [b[0] + out[0] / n, b[1] + out[1] / n], top - low, sash, { from: low - UP, foot: 0, relief: false });
  };
  const deep = -4.2; // below the ground on every side

  // --- The front on Fifth: x runs south from the north corner, so that it is h - l.
  const holes = [...doors.cars.map((q) => [h - q.l - q.wide / 2, h - q.l + q.wide / 2, q.high]), [h - doors.office.l - doors.office.wide / 2, h - doors.office.l + doors.office.wide / 2, doors.office.high]];
  const head = holes[0][2];
  let x = 0;
  for (const [from, to, high] of holes) {
    piece(west, x, from, 0, head, plain, { foot: deep });
    if (high < head) piece(west, from, to, high, head);
    piece(west, from, to, deep, 0);
    x = to;
  }
  piece(west, x, 2 * h, 0, head, plain, { foot: deep });
  piece(west, 0, 2 * h, head, eave, plain, { gable: rise });
  kit.fine(() => {
    // Stone heads, a course over them and one window for the office.
    for (const [from, to, high] of holes) kit.bar(west.on, from - 0.25, to + 0.25, high, high + 0.42, 0.09, "ashlar/sandstone");
    for (const [l, sill, top] of windows.west) {
      pane(west, h - l, sill, top);
      kit.bar(west.on, h - l - WINDOW / 2 - 0.12, h - l + WINDOW / 2 + 0.12, sill - UP - 0.14, sill - UP, 0.12, "ashlar/sandstone");
    }
    // Iron guards at the foot of the jambs, against the hubs.
    for (const [from, to] of holes.slice(0, 2)) for (const p of [from - 0.1, to + 0.1]) kit.bar(west.on, p - 0.09, p + 0.09, 0, 1.1, 0.14, "plain/iron");
  });
  kit.box([-step.l[1], step.s[0] - d, deep], [-step.l[0], -d, step.z - UP], "ashlar/sandstone");
  for (const p of [0.45, 2 * h - 0.45]) kit.bar(west.on, p - 0.45, p + 0.45, deep, eave, 0.2, "brick/brick");
  kit.cornice([west.a, west.b], eave - 0.25, { high: 0.7, out: 0.55, skin: "sandstone", style: "dentil", closed: false });
  for (const s of [-1, 1]) kit.beam([s * (h + 0.4), -d - 0.3, eave + 0.05], [0, -d - 0.3, eave + rise + 0.18], 0.6, 0.6, "ashlar/sandstone", { ends: true });
  kit.sign("SEATTLE CONSOLIDATED STREET RY.", [-h + 2.4, -d], [h - 2.4, -d], eave + 0.6, 0.62, { board: "white", ink: "black", out: 0.24 });

  // --- The long sides. s is measured from the front, and a bay is 4.1 m.
  const sides = (w, along, row, gaps) => {
    const run = (s0, s1, bays, more) => piece(w, ...[along(s0), along(s1)].sort((a, b) => a - b), 0, eave, bays ? { ...f, bays } : plain, more);
    let from = 0.4;
    run(0, from, 0, { foot: deep });
    for (const [g0, g1, high, bays] of gaps) {
      run(from, g0, bays, { foot: deep });
      const [p, q] = [along(g0), along(g1)].sort((a, b) => a - b);
      piece(w, p, q, high, eave);
      piece(w, p, q, deep, 0);
      from = g1;
    }
    run(from, 62.2, Math.round((62.2 - from) / 4.1), { foot: deep });
    run(62.2, 63.4, 0, { foot: deep });
    run(63.4, 77.4, 4, { foot: deep });
    run(77.4, house.long, 0, { foot: deep });
    // Panes of the basement, in the stone below the floor.
    for (const [s, sill, top] of row) {
      const p = along(s);
      pane(w, p, sill, top);
      kit.fine(() => {
        kit.bar(w.on, p - WINDOW / 2 - 0.12, p + WINDOW / 2 + 0.12, top - UP, top - UP + 0.2, 0.08, "ashlar/sandstone");
        kit.bar(w.on, p - WINDOW / 2 - 0.12, p + WINDOW / 2 + 0.12, sill - UP - 0.12, sill - UP, 0.1, "ashlar/sandstone");
      });
    }
    kit.fine(() => {
      for (let s = 0.55; s < 62; s += 4.1) if (!gaps.some(([a, b]) => s > a - 0.5 && s < b + 0.5)) kit.bar(w.on, along(s) - 0.24, along(s) + 0.24, deep, eave - 0.4, 0.13, "brick/brick");
      for (let s = 63.4; s < 78; s += 3.5) kit.bar(w.on, Math.max(0, along(s) - 0.24), Math.min(house.long, along(s) + 0.24), deep, eave - 0.4, 0.13, "brick/brick");
      kit.bar(w.on, 0, house.long, eave - 0.42, eave - 0.1, 0.2, "brick/brick");
    });
  };
  sides(south, (s) => s, windows.south.low, []);
  sides(north, (s) => house.long - s, windows.north.low, [[...doors.drive.s, doors.drive.high, 11]]);

  // --- The end on Sixth, with the door to the coal in the basement. x is l + h.
  const [c0, c1] = doors.stoke.l.map((l) => l + h), top = doors.stoke.high - UP;
  piece(east, 0, c0, deep, top);
  piece(east, c1, 2 * h, deep, top);
  piece(east, c0, c1, deep, -UP);
  piece(east, 0, 2 * h, top, 0.02);
  piece(east, 0, 2 * h, 0, eave, { ...f, bays: 4 }, { gable: rise, foot: 0 });
  kit.fine(() => {
    kit.bar(east.on, c0 - 0.25, c1 + 0.25, top, top + 0.35, 0.09, "ashlar/sandstone");
    kit.bar(east.on, 0, 2 * h, eave - 0.3, eave - 0.05, 0.2, "brick/brick");
  });

  // --- The roof of tar and gravel, the fire wall that goes through it, a lantern over the cars.
  const over = 0.25, drop = (over * rise) / h, roof = (u) => eave + rise * (1 - Math.abs(u) / h) + 0.02;
  for (const s of [-1, 1]) {
    const low = [s * (h + over), eave - drop + 0.02], ends = s > 0 ? [-d, d] : [d, -d];
    kit.plane([[low[0], ends[0], low[1]], [low[0], ends[1], low[1]], [0, ends[1], eave + rise + 0.02], [0, ends[0], eave + rise + 0.02]], "tarroof/tar");
    kit.fine(() => {
      const w = s > 0 ? south : north;
      kit.bar(w.on, 0, house.long, low[1] - 0.2, low[1], over + 0.02, "plain/weathered", { top: false });
      const v = (cross.fire[0] + cross.fire[1]) / 2 - d;
      kit.beam([s * (h + 0.2), v, eave + 0.35], [0, v, eave + rise + 0.5], 0.42, 0.85, "brick/brick");
    });
  }
  // The skylights of the repair shop, where powerRoof.js has its openings.
  for (const s of [43.6, 51.8]) for (const side of [-1, 1]) {
    const [a, b] = [side * 3.22, side * 4.52], v = side > 0 ? [s - 1.15 - d, s + 1.15 - d] : [s + 1.15 - d, s - 1.15 - d], up = 0.12;
    kit.plane([[b, v[0], roof(b) + up], [b, v[1], roof(b) + up], [a, v[1], roof(a) + up], [a, v[0], roof(a) + up]], kit.facade({ on: "glass", paint: "iron", trim: "iron", bays: 4, storeys: 1, window: "none", lit: 0.9 }));
    kit.fine(() => { for (const u of [a, b]) kit.beam([u, v[0], roof(u) + 0.05], [u, v[1], roof(u) + 0.05], 0.09, 0.18, "plain/iron"); for (const q of v) kit.beam([a, q, roof(a) + 0.05], [b, q, roof(b) + 0.05], 0.09, 0.18, "plain/iron"); });
  }
  // Lanterns with slats, over the cars and over the fires.
  for (const [from, to] of [[6, 34], [65.2, 75.6]]) lantern(kit, { from: from - d, to: to - d, u: 0, z: roof(0) - 0.6, wide: 3, high: 1.3, skin: "tarroof/tin" });
  // McDonald's picture of 1892 (CT) has the great chimney only, the map of 1893 both.
  chimneys.forEach(({ at: [s, l], r, top: up }, i) => {
    const build = () => pipe(kit, [-l, s - d], roof(l) - 0.3, up - UP, { wide: 2 * r, guys: 5, low: eave });
    if (i) kit.during(1892.5, 3000, build);
    else build();
  });
  // In the same picture the spent steam of the engines blows away over Pine Street.
  kit.smoke(-1.9, 63.3 - d, roof(1.9) + 1.5, 0.5);
});
