// Newell's saw mill in South Seattle, and the planing mill beside it, about 1902.
//
// newell-mill, newell-yard, newell-planing: the plan is sheet 83 of the Sanborn map of 1904. Heights,
// windows, signs, barrels and stacks are read in photograph EK, whose camera seattle/fits/fit_newell.py
// solves. They are good to about 0.7 m together and to 0.2 m among each other. EK shows the south and
// east sides. The sides to the north and the water, the logway and the roofs behind the ridge are guesses.
//
// Everything is given in the frame of the fit: x runs east along the mill and y north, both from the south
// west corner of its walls. The mill faces east, so u is y and v runs against x.
import { register } from "./index.js";
import { corners } from "../build.js";
import { curved, hall, logway, painted, pipe, tank } from "./works-parts.js";

const LONG = 47.6, DEEP = 11.15, WEST = 9.05;
const boards = (kit, more = {}) => kit.facade({ on: "boards", paint: "weathered", trim: "weathered", window: "barn", foot: "posts", storeys: 1, first: 9, bays: 0, lit: 0.2, ...more });
const from = (cx, cy) => (x, y, ...z) => [y - cy, cx - x, ...z];
// The rectangle between two corners in the frame of the fit.
const span = (at, x0, y0, x1, y1) => { const [u0, v1] = at(x0, y0), [u1, v0] = at(x1, y1); return [u0, v0, u1, v1]; };
const shed = (rect) => ({ at: [(rect[0] + rect[2]) / 2, (rect[1] + rect[3]) / 2], size: [rect[2] - rect[0], rect[3] - rect[1]] });

// An opening with a casing, and sashes in it if it is glazed.
function opening(kit, p, x, wide, z0, z1, { glass = true, trim = "white", bars = [1, 2], pane = "plain/iron" } = {}) {
  const l = x - wide / 2, r = x + wide / 2, m = 0.13;
  kit.quad(p(l, z0, 0.03), p(r, z0, 0.03), p(r, z1, 0.03), p(l, z1, 0.03), glass ? pane : "plain/black");
  kit.fine(() => {
    for (const [a, b, c, d] of [[l - m, l, z0 - m, z1 + m], [r, r + m, z0 - m, z1 + m], [l, r, z0 - m, z0], [l, r, z1, z1 + m]]) kit.bar(p, a, b, c, d, 0.07, "plain/" + trim);
    if (!glass) return;
    for (let i = 1; i <= bars[0]; i++) { const u = l + (wide * i) / (bars[0] + 1); kit.bar(p, u - 0.025, u + 0.025, z0, z1, 0.05, "plain/" + trim); }
    for (let i = 1; i <= bars[1]; i++) { const y = z0 + ((z1 - z0) * i) / (bars[1] + 1); kit.bar(p, l, r, y - 0.03, y + 0.03, 0.055, "plain/" + trim); }
  });
}

register("newell-mill", (kit) => {
  const at = from(LONG / 2, DEEP / 2), f = boards(kit, { paint: "barn" }), high = 8.42, rise = 3.06, floor = 2.2;
  // The long hall, its saws on the upper floor and its feet on piles.
  const main = span(at, WEST, 0, LONG, DEEP);
  hall(kit, { ...shed(main), from: floor, high: high - floor, rise, facade: f, foot: 0, over: 0.44, ends: [0.41, 0.26], skin: "roof/weathered" });
  kit.piles(corners(main), floor, { thick: 0.36, every: 3.9 });
  kit.wall(at(LONG, 0.3), at(LONG, DEEP - 0.3), floor + 0.6, boards(kit, { on: "boards", paint: "brown" }), { from: -0.4, foot: -0.8 });
  const south = kit.onWall(at(WEST, 0), at(LONG, 0)), east = kit.onWall(at(LONG, 0), at(LONG, DEEP));
  // Windows of the south side, one each 3.85 m. The farthest three to the east have lost their sashes, and boards go out by the door.
  for (let i = 0; i < 10; i++) {
    const x = 45.46 - 3.85 * i - WEST;
    if (i === 3) opening(kit, south, x, 1.8, 5.85, 8.1, { glass: false });
    else opening(kit, south, x, 1, 6.58, 8.08, { glass: i > 3 || !i, pane: i ? "plain/iron" : "plain/grey" });
  }
  opening(kit, south, 10.75 - WEST, 0.9, 3.9, 4.8, {});
  // The gable to Seventh Avenue, with its door and four windows, and the painted sign.
  for (const [y, open] of [[1.8, 1], [3.65, 1], [7.3, 1], [9.2, 0]]) opening(kit, east, y, 1, 6.5, 8.1, { glass: !open, pane: "plain/grey" });
  opening(kit, east, 5.55, 1.1, 5.92, 8, { glass: false });
  opening(kit, east, 9, 1.4, 3.3, 4.6, { glass: false });
  const a = at(LONG, 0), b = at(LONG, DEEP);
  kit.fine(() => {
    curved(kit, "SASH, DOORS", a, b, (t) => [2.1 + 7.3 * t, 9.12 + 0.72 * Math.sin(Math.PI * t)], 0.5);
    painted(kit, "&", east(5.35, 0, 0.06).slice(0, 2), east(5.85, 0, 0.06).slice(0, 2), 9.18, 0.36);
    painted(kit, "MOULDINGS", east(3.1, 0, 0.06).slice(0, 2), east(8.1, 0, 0.06).slice(0, 2), 8.42, 0.48);
    painted(kit, "NEWELL'S", east(0.85, 0, 0.06).slice(0, 2), east(4.7, 0, 0.06).slice(0, 2), 5.5, 0.62);
    painted(kit, "MILL", east(7.9, 0, 0.06).slice(0, 2), east(9.75, 0, 0.06).slice(0, 2), 5.5, 0.62);
    // Barrels of water on the ridge, against sparks.
    for (const x of [9.4, 13, 20.4, 28.1, 43.3]) {
      const [u, v] = at(x, DEEP / 2), z = high + rise;
      kit.box([u - 0.4, v - 0.4, z - 0.35], [u + 0.4, v + 0.4, z + 0.08], "boards/weathered");
      kit.lathe([u, v], [[0.27, z + 0.08], [0.35, z + 0.5], [0.27, z + 0.95], [0.22, z + 0.93]], { sides: 9, skin: "boards/tan" });
    }
    const pole = at(LONG - 0.1, DEEP / 2);
    kit.cylinder(pole, high + rise - 0.2, 16.7, 0.07, 0.03, { sides: 6, skin: "plain/white" });
  });
  // The low west end over the water, where the logs come up.
  const low = span(at, 0, 0, WEST, DEEP);
  hall(kit, { ...shed(low), from: floor, high: 3.4, rise: 2.2, facade: f, foot: 0, over: 0.3, ends: [0, 0.3] });
  kit.piles(corners(low), floor, { thick: 0.36, every: 3 });
  logway(kit, at(-0.1, 7.2), [0, 1], { long: 19.5, wide: 3.2, top: floor + 0.4, end: -5 });
});

register("newell-yard", (kit, record, plan) => {
  // What stands round the saw mill. The record is the row of rooms behind it.
  const { w, d } = plan.q, at = from(d / 2, DEEP + w / 2), f = boards(kit), open = "timber/pile";
  const room = (x0, y0, x1, y1, high, rise, along, more = {}) => { const r = span(at, x0, y0, x1, y1); return hall(kit, { ...shed(r), high, rise, along, facade: f, ...more }); };
  // Behind the mill: the grinding, dynamo and filing rooms under one slope, the turning shop, the boilers, the bin for sawdust.
  const row = span(at, 0, DEEP, 35.5, 18), p = corners(row);
  kit.walls(p, 4.6, f);
  kit.lean(row, 4.6, 6.7, { up: "left", over: 0.3, skin: "tarroof/tar", trim: "weathered" });
  room(21, 18, 35.5, 26, 4.4, 2, "v");
  room(9.5, 18, 21, 36, 5, 2.3, "u", { skin: "tinroof/iron" });
  room(6, 30.7, 10.7, 43.2, 7, 0.9, "u", { ends: [0.2, 0.2] });
  pipe(kit, at(12.7, 28.4), 5.4, 19.4, { wide: 1.05, guys: 8, low: 5.5 });
  pipe(kit, at(12.9, 33.5), 5.4, 22.9, { wide: 1.05, guys: 8, low: 5.5 });
  for (const y of [28.3, 31.9]) tank(kit, at(24, y), { base: 3.7, wide: 2.6, high: 2.6, roof: false });

  // On the south side: a room for storage on posts, its roof sloping to the west.
  const store = span(at, 0, -7.8, 5.9, 0), q = corners(store), floor = 3.45;
  const slope = (x) => 5.4 + (1.65 * x) / 5.9;
  const side = (x0, y0, x1, y1) => kit.plane([at(x0, y0, floor), at(x1, y1, floor), at(x1, y1, slope(x1)), at(x0, y0, slope(x0))], "boards/weathered");
  side(0, -7.8, 5.9, -7.8), side(5.9, -7.8, 5.9, 0), side(5.9, 0, 0, 0), side(0, 0, 0, -7.8);
  kit.plane([at(-0.25, -8.1, 5.33), at(6.15, -8.1, 7.12), at(6.15, 0, 7.12), at(-0.25, 0, 5.33)], "roof/shingle");
  kit.piles(q, floor, { thick: 0.3, every: 3 });
  // Beside it a gable on posts.
  const gable = span(at, 6, -7.6, 19.1, -0.05);
  kit.gable(gable, 2.55, 1.5, { along: "u", over: 0.2, skin: "roof/shingle", trim: "weathered" });
  for (const x of [6.3, 12.5, 18.8]) for (const y of [-7.4, -3.7]) kit.post(at(x, y), -0.9, x === 12.5 ? 3.9 : 2.6, 0.24, open);
  kit.fine(() => { for (const y of [-7.4, -3.7]) kit.beam(at(6, y, 2.5), at(19.1, y, 2.5), 0.18, 0.24, open); });
  // The cabin of the cut-off saw, up on posts.
  const cabin = span(at, 21.4, -5.4, 25.35, 0);
  hall(kit, { ...shed(cabin), from: 1.62, high: 2.55, rise: 1.45, along: "u", facade: boards(kit, { on: "clapboard" }), foot: 0, over: 0.3 });
  opening(kit, kit.onWall(at(21.4, -5.4), at(25.35, -5.4)), 1.95, 0.9, 1.9, 3.75, { glass: false, trim: "weathered" });
  for (const x of [21.6, 25.15]) for (const y of [-5.2, -2.6]) kit.post(at(x, y), -0.9, 1.62, 0.25, open);
  // The long platform under a lean-to, and boards stacked on it.
  const walk = span(at, 25.35, -2.1, LONG, 0);
  kit.box([walk[0], walk[1], 1.55], [walk[2], walk[3], 1.8], "deck/plank", { under: true });
  kit.plane([at(24.6, -2.15, 3.98), at(LONG, -2.15, 4.15), at(LONG, 0, 5.28), at(24.6, 0, 5.2)], "roof/shingle");
  kit.fine(() => kit.plane([at(24.6, 0, 5.05), at(LONG, 0, 5.12), at(LONG, -2.15, 4), at(24.6, -2.15, 3.84)], "deck/weathered"));
  for (let x = 25.6; x < LONG; x += 4.35) kit.post(at(x, -1.95), -0.9, 4.05, 0.24, open);
  // The platform to the street with its roof, on heavy posts.
  const deck = span(at, LONG, 0.84, 55.35, DEEP);
  kit.box([deck[0], deck[1], 1.55], [deck[2], deck[3], 1.83], "deck/plank", { under: true });
  kit.gable(span(at, LONG, 3.2, 54.7, DEEP), 4.5, 1.42, { along: "v", over: 0.4, ends: [0.3, 0], skin: "roof/shingle", trim: "weathered" });
  for (const x of [49.4, 54.4]) for (const y of [1.1, 3.4, 7.2, 10.9]) {
    kit.post(at(x, y), -0.9, 1.6, 0.42, open);
    if (y > 3) kit.post(at(x, y), 1.83, y === 7.2 ? 5.7 : 4.5, 0.24, open);
    kit.fine(() => { for (const s of [-1, 1]) kit.beam(at(x, y, 0.5), at(x, y + s * 1, 1.5), 0.2, 0.24, open, { ends: false }); });
  }
  kit.fine(() => kit.beam(at(55.2, 0.9, 1.6), at(55.2, DEEP, 1.6), 0.25, 0.35, "timber/weathered"));
  // The yard is trodden earth and bark, much darker in EK than the new boards.
  kit.flat([[-2, -55], [79, -55], [79, 26], [48, 26], [47.6, 0], [-2, 0]].map(([x, y]) => at(x, y)), YARD_FLOOR + 0.03, "tarroof/pile");
  // Lumber in the yard in the years before EK. What EK shows is in south-seattle-mill.js. How it lay before is a guess.
  kit.during(1850, 1901.9, () => { for (const pile of YARD) boardsAt(kit, at, ...pile); });
});
// x, y, length, width and height above Seventh Avenue. They lie along the mill, on the lower ground of the yard.
const YARD_FLOOR = -0.64;
const YARD = [
  [34, -5.5, 9, 3.4, 1.6], [47, -4.6, 7, 2.2, 1.1], [57, -20, 6.5, 2.4, 1.2], [48.5, -14, 7, 2.4, 0.5], [38, -18.5, 8, 3, 1.1], [29, -15, 9, 3.2, 1],
  [20, -13.5, 7, 3, 0.6], [51, -24.5, 7.5, 3, 1.3], [40, -26, 8, 2.8, 0.8], [60, -30, 7, 3, 0.9], [15, -20, 8, 3, 0.5], [28, -25, 8, 3, 0.6],
];

function boardsAt(kit, at, x, y, long, wide, high) {
  const [u0, v0] = at(x + long / 2, y - wide / 2), [u1, v1] = at(x - long / 2, y + wide / 2), low = -0.75;
  kit.box([u0, v0, low + 0.2], [u1, v1, high], "clapboard/cream");
  kit.fine(() => {
    for (let z = low + 0.55; z < high - 0.1; z += 0.42) kit.box([u0 - 0.05, v0 - 0.05, z], [u1 + 0.05, v1 + 0.05, z + 0.04], "timber/weathered");
    // The top boards lie loose, and some stick out.
    const n = Math.round(wide / 0.32);
    for (let i = 0; i < n; i++) { const u = u0 + ((i + 0.5) * (u1 - u0)) / n, s = ((i * 7 + Math.round(x)) % 5) * 0.16; kit.box([u - 0.14, v0 - s, high], [u + 0.14, v1 - s * 0.6 + 0.2, high + 0.05], "plain/cream"); }
    for (const v of [v0 + 0.6, v1 - 0.6]) kit.box([u0, v - 0.12, low - 0.2], [u1, v + 0.12, low + 0.2], "timber/weathered");
  });
}

register("newell-planing", (kit) => {
  // Low, white and wide. In EK it is 24 m long, and on the map of 1904 it goes on to the edge of the wharf.
  const f = boards(kit, { paint: "white", trim: "white", foot: "boards" }), h = 9.45, front = -18.45, high = 3.6, rise = 4.68, first = 23.85;
  const part = (v0, v1, ends) => { kit.gable([-h, v0, h, v1], high, rise, { along: "v", over: 0.65, ends, skin: "roof/shingle", trim: "white" }); };
  const sides = (v0, v1) => { kit.wall([h, v0], [h, v1], high, f); kit.wall([-h, v1], [-h, v0], high, f); };
  const a = [-h, front], b = [h, front];
  kit.wall(a, b, high, f, { gable: rise });
  sides(front, front + first);
  part(front, front + first, [0.65, 0]);
  kit.during(1850, 1903.2, () => kit.wall([h, front + first], [-h, front + first], high, f, { gable: rise }));
  kit.during(1903.2, 1915, () => {
    sides(front + first, -front);
    part(front + first, -front, [0, 0.65]);
    kit.wall([h, -front], [-h, -front], high, f, { gable: rise });
  });
  const p = kit.onWall(a, b);
  for (const x of [7.75, 10.1]) opening(kit, p, x, 1.15, 4.9, 6.42, { bars: [2, 1], pane: "plain/iron" });
  // New shingles lie on the roof near the ridge.
  kit.fine(() => { for (let i = 0; i < 6; i++) kit.beam([1.6 + 0.35 * i, front + 13 + 0.3 * i, high + rise - 0.75 - 0.17 * i], [1.9 + 0.35 * i, front + 16.5 + 0.2 * i, high + rise - 0.85 - 0.17 * i], 0.16, 0.05, "plain/plank"); });
});
