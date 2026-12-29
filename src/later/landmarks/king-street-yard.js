// The yard at the foot of King Street before the fire of 1889, off the photograph JX of about 1886.
// It looks east from the coal wharf and shows the west sides. Plans: the map of 1888. Heights and
// openings are measured in JX, docs/research/south-of-jackson.md has them. What the west side does not
// show is a guess, and a comment names it.
import { register } from "./index.js";
import { corners } from "../build.js";
import { door, opening } from "./church-parts.js";
import { gap, onDeck, slider } from "./works-parts.js";

const look = (kit, on, paint, trim = paint) => kit.facade({ on, paint, trim, bays: 0, storeys: 1, foot: "boards" });

// Seattle Brass and Bell Foundry with the repair shop before it. The west side is the front, so u runs south.
register("brass-bell-foundry", (kit) => {
  onDeck(kit);
  const N = -9.1, S = 9.1, W = -7.2, F = -0.6, E = 7.2, step = N + 11.7, low = 3.7, eave = 4.3, rise = 2.75, mid = (F + E) / 2, pitch = rise / (mid - F);
  const f = look(kit, "boards", "weathered"), roof = "roof/shingle", in_ = 1.4, meet = eave + in_ * pitch;
  const front = [[N, W], [step, W]], back = [[step, F], [S, F]];
  kit.wall(...front, low, f);
  kit.wall([step, W], [step, F], low, f, { top: [[F - W, eave], [0, low]] });
  kit.wall(...back, eave, f);
  kit.wall([S, F], [S, E], eave, f, { gable: rise });
  kit.wall([S, E], [N, E], eave, f);
  kit.wall([N, E], [N, F], eave, f, { gable: rise });
  kit.wall([N, F], [N, W], low, f, { top: [[F - W, low], [0, eave]] });
  kit.gable([N, F, S, E], eave, rise, { along: "u", over: 0.3, trim: "weathered" });
  // The roof of the repair shop is flatter and runs up onto the slope of the foundry, with a hip at its south end.
  const o = 0.3, fall = (meet - low) / (F + in_ - W), out = [low - o * fall, W - o];
  kit.plane([[step + o, out[1], out[0]], [step - 2.2, F + in_, meet + 0.04], [N - o, F + in_, meet + 0.04], [N - o, out[1], out[0]]].reverse(), roof);
  kit.plane([[step + o, out[1], out[0]], [step + o, F, eave + 0.04], [step - 2.2, F + in_, meet + 0.04]], roof);
  kit.fine(() => {
    kit.bar(kit.onWall([N - o, out[1]], [step + o, out[1]]), 0, step - N + 2 * o, out[0] - 0.17, out[0], 0.03, "plain/weathered");
    // Three skylights near the ridge.
    for (const x of [4.45, 9.2, 13.97]) {
      const on = (u, z, h = 0.06) => [N + u, mid - (eave + rise - z) / pitch, z + h], [a, b, lo, hi] = [x - 0.58, x + 0.58, 5.7, 6.6];
      kit.quad(on(a, lo), on(b, lo), on(b, hi), on(a, hi), "plain/slate");
      for (let i = 0; i <= 4; i++) kit.beam(on(a + (i * 1.16) / 4, lo, 0.08), on(a + (i * 1.16) / 4, hi, 0.08), 0.07, 0.07, "plain/white", { ends: false });
      for (const z of [lo, hi]) kit.beam(on(a, z, 0.08), on(b, z, 0.08), 0.09, 0.08, "plain/white");
    }
  });
  const w = { w: 0.62, h: 1.5, trim: "white", ring: 0.1, bars: [3, 4], lit: 0.2 };
  for (const x of [2.4, 6.8, 10.63]) opening(kit, ...front, { x, y: 1.53, ...w });
  for (const x of [12.07, 14.82]) opening(kit, ...back, { x: x - 11.7, y: 2.27, ...w });
  door(kit, ...front, { x: 4.96, y: 0.05, w: 0.85, h: 2.4, light: 0, ring: 0.05, trim: "weathered", paint: "weathered" });
  // The north end on Jackson is a guess: the office has a door and a window, the foundry a wide door.
  door(kit, [N, F], [N, W], { x: 4.6, y: 0.05, w: 0.95, h: 2.2, trim: "white" });
  opening(kit, [N, F], [N, W], { x: 2.2, y: 1.1, ...w });
  slider(kit, [N, E], [N, F], 3.9, { wide: 2.4, high: 2.9, skin: "weathered" });
});

// The warehouse of the Standard Oil Company. The track cuts off its corner at the south west.
register("standard-oil-1888", (kit, record) => {
  onDeck(kit);
  const [w, d] = record.size, l = w / 2, b = d / 2, eave = 3.65, rise = 5.15, x = 13.4, y = 2.9, cut = eave + (rise * (w - x)) / l;
  const f = look(kit, "clapboard", "weathered"), west = [[-l, -b], [x - l, -b]];
  kit.wall(...west, eave, f, { top: [[x, cut], [l, eave + rise], [0, eave]] });
  kit.wall([x - l, -b], [l, y - b], cut, f, { top: [[Math.hypot(w - x, y), eave], [0, cut]] });
  kit.wall([l, y - b], [l, b], eave, f);
  kit.wall([l, b], [-l, b], eave, f, { gable: rise });
  kit.wall([-l, b], [-l, -b], eave, f);
  // The roof follows the cut corner.
  const o = 0.4, k = rise / l, z = eave - o * k, top = eave + rise, e = b + o;
  kit.plane([[-l - o, -e, z], [0, -e, top], [0, e, top], [-l - o, e, z]], "roof/shingle");
  kit.plane([[l + o, e, z], [0, e, top], [0, -e, top], [x - l + 0.25, -e, cut - 0.25 * k], [l + o, y - b - 0.3, z]], "roof/shingle");
  kit.fine(() => {
    for (const [p, q] of [[[-l - o, -e, z], [0, -e, top]], [[0, -e, top], [x - l + 0.25, -e, cut - 0.25 * k]], [[-l - o, e, z], [0, e, top]], [[0, e, top], [l + o, e, z]]]) kit.beam([...p.slice(0, 2), p[2] - 0.1], [...q.slice(0, 2), q[2] - 0.1], 0.08, 0.22, "plain/weathered");
  });
  gap(kit, ...west, 7.55, { wide: 2.5, high: 2.75 });
  // The front on Commercial Street is out of sight. A wide door and the name on the map are a guess.
  slider(kit, [l, b], [-l, b], l, { wide: 3, high: 3 });
  kit.sign("STANDARD OIL CO.", [l - 2.5, b], [2.5 - l, b], 3.9, 0.75, { board: "white", ink: "black" });
});

// Three stores in a row on Commercial Street at the corner of King. Their fronts look west.
const store = (kit, record, { paint, body = "weathered", high, wall, rise }) => {
  onDeck(kit);
  const [w, d] = record.size, l = w / 2, b = d / 2, f = look(kit, "boards", body), front = [[-l, -b], [l, -b]];
  kit.wall([l, -b], [l, b], wall, f);
  kit.wall([l, b], [-l, b], wall, f, { gable: rise });
  kit.wall([-l, b], [-l, -b], wall, f);
  kit.gable([-l, -b + 0.15, l, b], wall, rise, { over: 0.12, ends: [0, 0.25], trim: body });
  kit.box([-l - 0.1, -b - 0.12, -0.1], [l + 0.1, -b + 0.12, high], "clapboard/" + paint);
  kit.box([-l - 0.16, -b - 0.24, high - 0.1], [l + 0.16, -b + 0.16, high + 0.08], "plain/" + paint, { under: true });
  return [[-l, -b - 0.12], [l, -b - 0.12]];
};

register("water-company-office", (kit, record) => {
  // The words on the board can not be read.
  const front = store(kit, record, { paint: "white", high: 4.72, wall: 3.3, rise: 1.1 }), p = kit.onWall(...front);
  kit.bar(p, 1.45, 5.1, 3.2, 3.98, 0.06, "plain/cream");
  kit.fine(() => { for (const y of [3.14, 3.94]) kit.bar(p, 1.4, 5.15, y, y + 0.08, 0.09, "plain/slate"); });
  opening(kit, ...front, { x: 1.3, y: 1.05, w: 0.7, h: 1.2, bars: [2, 2], ring: 0.08 });
  opening(kit, ...front, { x: 5.35, y: 0.75, w: 0.62, h: 1.1, bars: [2, 2], ring: 0.08 });
  for (const x of [2.78, 3.5]) door(kit, ...front, { x, y: 0.05, w: 0.66, h: 2.15, ring: 0.06, paint: "slate", light: 0.6 });
});

register("commercial-14", (kit, record) => {
  // JX shows the plain white front above the awning. The shop below and the awning's posts are guesses, their place is on the map.
  const [w, d] = record.size, front = store(kit, record, { paint: "white", high: 6.2, wall: 3.9, rise: 1.5 }), v = -d / 2 - 0.12;
  door(kit, ...front, { x: w / 2, y: 0.05, w: 1.1, h: 2.2 });
  for (const x of [0.22, 0.78]) opening(kit, ...front, { x: w * x, y: 0.7, w: w * 0.27, h: 1.7, bars: [3, 1], lit: 0.4 });
  kit.lean([-w / 2, v - 4, w / 2, v], 2.7, 3.1, { up: "back", over: 0.05, trim: "weathered" });
  for (const u of [-w / 2 + 0.15, 0, w / 2 - 0.15]) kit.post([u, v - 3.8], 0, 2.72, 0.14, "plain/weathered");
});

register("seamens-union", (kit, record) => {
  // One slope of roof, from the wall of the store beside it down to the south.
  onDeck(kit);
  const [w, d] = record.size, l = w / 2, b = d / 2, high = 6.1, low = 4.3, f = look(kit, "boards", "weathered"), front = [[-l, -b], [l, -b]];
  kit.wall(...front, high, f, { top: [[w, low], [0, high]] });
  kit.wall([l, -b], [l, b], low, f);
  kit.wall([l, b], [-l, b], high, f, { top: [[w, high], [0, low]] });
  kit.wall([-l, b], [-l, -b], high, f);
  kit.lean([-l, -b, l, b], low, high, { up: "left", over: 0.15, trim: "weathered" });
  // The openings are a guess, wagons and a shed stand before them.
  door(kit, ...front, { x: w * 0.68, y: 0.05, w: 0.95, h: 2.15, trim: "weathered" });
  opening(kit, ...front, { x: w * 0.3, y: 0.95, w: 0.9, h: 1.4, bars: [2, 2], trim: "weathered" });
});

// Locomotive house of the Columbia & Puget Sound Railroad, with an iron warehouse in its south end.
// The front is the north end, so u runs west and v south.
register("king-street-locomotive-house", (kit, record) => {
  onDeck(kit);
  const [w, d] = record.size, l = w / 2, b = d / 2, eave = 3.4, rise = 2.4, wide = l + 4, end = 9 - b, side = 3.15;
  const f = look(kit, "clapboard", "grey", "white"), top = eave + rise, path = corners([-l, -b, l, b]);
  kit.wall([-l, -b], [wide, -b], side, f, { top: [[wide + l, side], [l, top], [0, eave]] });
  kit.wall([wide, -b], [wide, end], side, f);
  kit.wall([wide, end], [l, end], side, f, { top: [[4, side + (4 * (top - side)) / wide], [0, side]] });
  kit.wall([l, end], [l, b], eave, f);
  kit.wall(path[2], path[3], eave, f, { gable: rise });
  kit.wall(path[3], path[0], eave, f);
  kit.gable([-l, -b, l, b], eave, rise, { over: 0.35, trim: "white" });
  // The slope over the wider north end.
  const fall = (top - side) / wide;
  kit.plane([[wide + 0.35, end + 0.2, side - 0.35 * fall], [wide + 0.35, -b - 0.35, side - 0.35 * fall], [0, -b - 0.35, top + 0.03], [0, end + 0.2, top + 0.03]], "roof/shingle");
  // The ventilator on the ridge.
  kit.box([-1.1, 16.4 - b, top - 0.6], [1.1, 20 - b, top + 0.75], "boards/weathered");
  kit.gable([-1.1, 16.4 - b, 1.1, 20 - b], top + 0.75, 0.3, { over: 0.25, trim: "weathered" });
  const west = [[l, end], [l, b]];
  for (let x = 13.64; x < d - 0.5; x += 1.812) opening(kit, ...west, { x: x - 9, y: 1.1, w: 0.62, h: 1.12, ring: 0.08, bars: [2, 2], lit: 0.12 });
  // The map leads six tracks in from the turntable on the east, and JX has the north end open. The size of the doors is a guess.
  for (let i = 0; i < 6; i++) gap(kit, path[3], path[0], d - 2.4 - i * 3.6, { wide: 2.9, high: 3.15, trim: "white" });
  gap(kit, [-l, -b], [wide, -b], l, { wide: 3.4, high: 3.6, trim: "white" });
  slider(kit, path[2], path[3], l, { wide: 3, high: 3, skin: "grey", trim: "white" });
});
