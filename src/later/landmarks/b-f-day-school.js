// The B. F. Day School in Fremont, of brick, by John Parkinson, 1892. James Stephen
// doubled it in 1901, and the plan became an H.
//
// The plan is off the atlas of 1908. The heights and the windows of the east side are
// measured in FJ (seattle/fits/fit_b_f_day.py). The south front, its porch and the steps
// follow a picture of 1900 in the brochure "Seattle and the Orient", see
// docs/research/b-f-day-school.md. Guessed: the north side before 1901 and after, the arch
// on the west side, taken to be that of the east side, and what is behind the arches.
//
// z = 0 is the course of stone over the basement, which is the ground floor.
import { register } from "./index.js";
import { corners } from "./public-parts.js";

const W = 33, D = 19.2, LINK = 10.1, IN = 5.7; // a pavilion east to west and north to south, the link, how far it lies back
const FLOOR = 4.95, EAVE = 11.5, LOW = 10.6, RISE = 4.8, CELLAR = 1.75;
const stone = "ashlar/sandstone", brick = "brick/brick", roof = "roof/weathered";

// A wall from a to b with groups of windows. parts are [metres from a, metres of wall, groups, "pair" or "three"].
function front(kit, a, b, high, parts, looks = {}) {
  const wide = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (x) => [a[0] + ((b[0] - a[0]) * x) / wide, a[1] + ((b[1] - a[1]) * x) / wide];
  const face = (q) => kit.facade({ on: "brick", paint: "brick", trim: "sandstone", storeys: 2, first: FLOOR, lit: 0.08, foot: "wall", ...looks, ...q });
  const wall = (x0, x1, q, low) => {
    const p = at(x0), r = at(x1);
    kit.wall(p, r, high, face(q), { foot: 0 });
    const down = [p, r].map((e) => Math.min(-0.3, kit.ground(...e) + CELLAR - 0.3));
    kit.wall(p, r, CELLAR, face({ ...low, storeys: 1, ground: "same" }), { from: -CELLAR, foot: down });
  };
  const none = { bays: 0, window: "none" };
  let x = 0;
  for (const [from, long, bays, kind, up = kind] of parts) {
    if (from > x + 0.05) wall(x, from, none, none);
    wall(from, from + long, { bays, window: "day" + kind, top: "day" + up, ...(kind === up ? {} : { window: "none" }) }, kind === up ? { bays, window: "daylow" + (kind === "three" ? "three" : "") } : none);
    x = from + long;
  }
  if (wide > x + 0.05) wall(x, wide, none, none);
}
const ENDS = [[1.5, 7.6, 2, "pair"], [10.1, 7.6, 2, "pair"]];
const THREES = [[1.6, 5.6, 1, "three"], [W / 2 - 2.8, 5.6, 1, "three"], [W - 7.2, 5.6, 1, "three"]];

// The two courses, the frieze and the cornice.
function courses(kit, path, high, closed = true) {
  kit.fine(() => {
    kit.band(path, -0.12, 0.14, 0.09, stone, { closed });
    kit.band(path, 0.92, 1.1, 0.06, stone, { closed });
    kit.band(path, high - 1.6, high - 1.42, 0.1, stone, { closed });
  });
  kit.cornice(path, high - 0.75, { high: 0.75, out: 0.6, skin: "sandstone", style: "bracket", every: 0.7, closed });
}

// One pavilion. Its long front lies at v = -D / 2. before: the first building with the
// porch. behind: the link meets its back.
function pavilion(kit, { porch, behind }) {
  const [l, f, r, b] = [-W / 2, -D / 2, W / 2, D / 2], rect = [l, f, r, b];
  front(kit, [l, f], [r, f], EAVE, porch ? [THREES[0], [W / 2 - 2.8, 5.6, 1, "none", "three"], THREES[2]] : THREES);
  front(kit, [r, f], [r, b], EAVE, ENDS);
  front(kit, [l, b], [l, f], EAVE, ENDS);
  if (behind) {
    const nook = [[1.1, 3.4, 1, "pair"]];
    front(kit, [r, b], [r - IN, b], EAVE, nook);
    front(kit, [l + IN, b], [l, b], EAVE, nook);
  } else front(kit, [r, b], [l, b], EAVE, THREES);
  courses(kit, corners(rect), EAVE);
  kit.hip(rect, EAVE, RISE, { over: 0.85, skin: roof, trim: "sandstone" });
  // The chimneys, with panels sunk into their long sides.
  for (const s of [-1, 1]) {
    const u = s * (W / 2 - 1.3);
    kit.box([u - 0.65, -1.25, EAVE - 0.4], [u + 0.65, 1.25, 19.2], brick);
    kit.box([u - 0.85, -1.45, 19.2], [u + 0.85, 1.45, 19.6], stone, { under: true });
    kit.fine(() => {
      for (const [p, q] of [[[u + 0.65, -1.25], [u + 0.65, 1.25]], [[u - 0.65, 1.25], [u - 0.65, -1.25]]]) {
        const w = kit.onWall(p, q);
        for (const [x0, x1] of [[0, 0.3], [1.1, 1.4], [2.2, 2.5]]) kit.bar(w, x0, x1, EAVE + 0.6, 18.6, 0.08, brick, { ends: true });
        kit.bar(w, 0, 2.5, 18.3, 18.7, 0.1, brick);
      }
    });
  }
}

// The porch of 1892: two piers, a pediment, and steps between cheeks.
function portico(kit) {
  const f = -D / 2, out = f - 2.7, half = 3.3, tall = 3.75, pale = "plain/sandstone";
  const low = Math.min(...[-half, half].map((u) => kit.ground(u, out))) - 0.3;
  kit.solid(-half, out, half, f);
  kit.box([-half, out, low], [half, f, 0], brick);
  kit.box([-half, out, 0], [half, f, 0.03], "deck/plank");
  for (const s of [-1, 1]) {
    const u = s * (half - 0.55);
    kit.box([u - 0.45, out + 0.1, 0], [u + 0.45, out + 1, tall], brick);
    kit.box([u - 0.45, f - 0.35, 0], [u + 0.45, f, tall], brick);
    kit.fine(() => kit.box([u - 0.55, out, tall - 0.3], [u + 0.55, out + 1.1, tall], pale, { under: true }));
  }
  kit.box([-half, out, tall], [half, f, tall + 0.65], pale, { under: true });
  kit.gable([-half, out, half, f], tall + 0.65, 1.5, { along: "v", over: 0.35, ends: [0.35, 0], skin: roof, trim: "sandstone" });
  kit.plane([[-half, out, tall + 0.65], [half, out, tall + 0.65], [0, out, tall + 2.15]], pale);
  kit.fine(() => {
    const p = kit.onWall([-W / 2, f], [W / 2, f]), m = W / 2;
    kit.bar(p, m - 1.1, m + 1.1, 0, 3.3, 0.05, "plain/brown");
    kit.bar(p, m - 0.9, m + 0.9, 2.45, 3.1, 0.07, "glass/black");
  });
  kit.steps([0, out], [0, -1], { wide: 3.4, skin: "ashlar/sandstone" });
  const run = Math.max(1, -kit.ground(0, out - 2)) * 1.7;
  for (const s of [-1, 1]) {
    const u = s * 1.95;
    kit.beam([u, out + 0.1, 0.2], [u, out - run, 0.35 - run / 1.7], 0.45, 0.8, brick);
    kit.box([u - 0.35, out - run - 0.7, Math.min(kit.ground(u, out - run), -run / 1.7) - 0.3], [u + 0.35, out - run, 0.75 - run / 1.7], stone);
  }
}

register("b-f-day-school-1892", (kit) => {
  pavilion(kit, { porch: true });
  portico(kit);
});

// A front of the link: three windows over a wide round arch, and the hall behind it.
function entry(kit, a, b) {
  const wide = LINK, r = 2.6, mid = 0.45, foot = -1.3, deep = 3.2, p = kit.onWall(a, b), on = (x, out = 0) => p(x, 0, out).slice(0, 2);
  const face = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", foot: "wall" });
  const side = (x0, x1) => kit.wall(on(x0), on(x1), FLOOR, face, {});
  side(0, wide / 2 - r);
  side(wide / 2 + r, wide);
  const n = 12, up = (x) => mid + Math.sqrt(Math.max(0, r * r - x * x));
  for (let i = 0; i < n; i++) {
    const [x0, x1] = [i, i + 1].map((k) => -r * Math.cos((k * Math.PI) / n));
    kit.wall(on(wide / 2 + x0), on(wide / 2 + x1), FLOOR - Math.min(up(x0), up(x1)), face, { from: Math.min(up(x0), up(x1)), foot: 0, relief: false });
  }
  const upper = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", bays: 1, window: "daythree", lit: 0.08 });
  kit.wall(on(0), on(2.2), LOW - FLOOR, face, { from: FLOOR, foot: 0 });
  kit.wall(on(2.2), on(wide - 2.2), LOW - FLOOR, upper, { from: FLOOR, foot: 0 });
  kit.wall(on(wide - 2.2), on(wide), LOW - FLOOR, face, { from: FLOOR, foot: 0 });
  // The hall: two walls, a back with a pair of doors, floor and ceiling.
  const [q0, q1] = [wide / 2 - r, wide / 2 + r];
  kit.wall(on(q0), on(q0, -deep), FLOOR, face, { from: 0, foot });
  kit.wall(on(q1, -deep), on(q1), FLOOR, face, { from: 0, foot });
  kit.wall(on(q0, -deep), on(q1, -deep), FLOOR, face, { from: 0, foot });
  kit.quad([...on(q0), foot], [...on(q1), foot], [...on(q1, -deep), foot], [...on(q0, -deep), foot], "deck/plank");
  kit.quad([...on(q0, -deep), 3.2], [...on(q1, -deep), 3.2], [...on(q1), 3.2], [...on(q0), 3.2], "plain/brown");
  kit.arch(a, b, { at: wide / 2, foot: mid, wide: 2 * r, high: r, thick: 0.75, out: 0.07, skin: brick, sides: 16, head: 2 });
  kit.fine(() => {
    const w = kit.onWall(on(q0, -deep), on(q1, -deep), foot);
    kit.bar(w, r - 1.2, r + 1.2, 0, 2.5, 0.06, "plain/brown");
    kit.bar(w, r - 1.2, r + 1.2, 2.6, 3.4, 0.06, "glass/black");
  });
  const m = on(wide / 2), way = [on(wide / 2, 1)[0] - m[0], on(wide / 2, 1)[1] - m[1]];
  kit.steps(m, way, { wide: 4.4, top: foot, skin: "ashlar/sandstone" });
}

// Its front is the one on Linden Avenue: u runs north, v west.
register("b-f-day-school", (kit) => {
  const off = (LINK + D) / 2, [e, w] = [-W / 2 + IN, W / 2 - IN], h = LINK / 2;
  kit.at({ at: [-off, 0], turn: -90 }, () => pavilion(kit, { behind: true }));
  kit.at({ at: [off, 0], turn: 90 }, () => pavilion(kit, { behind: true }));
  entry(kit, [-h, e], [h, e]);
  entry(kit, [h, w], [-h, w]);
  for (const line of [[[-h, e], [h, e]], [[h, w], [-h, w]]]) courses(kit, line, LOW, false);
  // The roof of the link runs into those of the pavilions.
  kit.gable([-h - 8.6, e, h + 8.6, w], LOW, RISE + 0.1, { along: "u", over: 0.7, ends: [0, 0], skin: roof, trim: "sandstone" });
});
