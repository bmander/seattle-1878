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
function opening(kit, p, x, wide, z0, z1, { glass = true, trim = "white", bars = [1, 3], pane = "plain/iron" } = {}) {
  const l = x - wide / 2, r = x + wide / 2, m = 0.16;
  kit.quad(p(l, z0, 0.03), p(r, z0, 0.03), p(r, z1, 0.03), p(l, z1, 0.03), glass ? pane : "plain/black");
  kit.fine(() => {
    for (const [a, b, c, d] of [[l - m, l, z0 - m, z1 + m], [r, r + m, z0 - m, z1 + m], [l, r, z0 - m, z0], [l, r, z1, z1 + m]]) kit.bar(p, a, b, c, d, 0.07, "plain/" + trim);
    if (!glass) return;
    for (let i = 1; i <= bars[0]; i++) { const u = l + (wide * i) / (bars[0] + 1); kit.bar(p, u - 0.03, u + 0.03, z0, z1, 0.05, "plain/" + trim); }
    for (let i = 1; i <= bars[1]; i++) { const y = z0 + ((z1 - z0) * i) / (bars[1] + 1); kit.bar(p, l, r, y - 0.035, y + 0.035, 0.055, "plain/" + trim); }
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
    else opening(kit, south, x, 0.86, 6.58, 8.08, { glass: i > 3 || !i, pane: i ? "plain/iron" : "plain/grey" });
  }
  // The door for boards has a white sill, and a post and ends of boards in it.
  kit.fine(() => {
    kit.bar(south, 32.95 - WEST, 35.15 - WEST, 5.25, 5.78, 0.08, "plain/white");
    kit.bar(south, 34.25 - WEST, 34.4 - WEST, 5.85, 8.1, 0.05, "timber/cream");
    kit.bar(south, 33.4 - WEST, 34.9 - WEST, 6.55, 6.8, 0.06, "timber/cream");
    // The wall lies in deep shade under the long lean-to, bare of paint. Boards stand against it.
    kit.bar(south, 25.4 - WEST, LONG - WEST, 1.8, 5.05, 0.03, "boards/black");
    for (const [x, w, t] of [[34, 0.3, 3.9], [34.45, 0.25, 4.2], [35.1, 0.35, 4], [35.9, 0.2, 3.7], [36.5, 0.4, 4.1], [36.95, 0.3, 3.8]]) kit.bar(south, x - WEST, x + w - WEST, 1.8, t, 0.1, "timber/plank");
  });
  opening(kit, south, 10.75 - WEST, 0.9, 3.9, 4.8, {});
  // The gable to Seventh Avenue, with its door and four windows, and the painted sign.
  for (const [y, open] of [[1.8, 1], [3.65, 1], [7.3, 1], [9.2, 0]]) opening(kit, east, y, 0.84, 6.5, 8.1, { glass: !open, pane: "plain/grey" });
  opening(kit, east, 5.55, 1.1, 5.92, 8, { glass: false });
  // Below the sign the wall is dark behind the platform, with a door of new boards and pale boards before the next opening.
  kit.fine(() => {
    kit.bar(east, 0.5, 10.9, 1.83, 4.95, 0.03, "boards/pile");
    kit.bar(east, 0.75, 4.1, 3.75, 4.72, 0.07, "boards/tan");
    kit.bar(east, 0.85, 4.1, 3.4, 3.62, 0.07, "timber/cream");
    for (const [y, w, z] of [[6.75, 0.4, 3.75], [7.3, 0.55, 3.6], [7.95, 0.6, 3.6], [8.65, 0.45, 3.7], [9.95, 0.5, 3.8]]) kit.bar(east, y, y + w, z, 4.92, 0.07, "timber/cream");
  });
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
  // An open slit beside the corner post, and a paler board on the south side.
  kit.fine(() => {
    kit.quad(at(5.93, -7.65, floor + 0.05), at(5.93, -7.2, floor + 0.05), at(5.93, -7.2, 6.95), at(5.93, -7.65, 6.95), "plain/black");
    kit.quad(at(2.9, -7.83, 3.6), at(3.6, -7.83, 3.6), at(3.6, -7.83, 5.2), at(2.9, -7.83, 5.2), "boards/tan");
    kit.beam(at(-0.3, -8.12, 5.28), at(6.2, -8.12, 7.08), 0.06, 0.2, "timber/tan"), kit.beam(at(6.18, -8.1, 7.06), at(6.18, 0, 7.06), 0.06, 0.16, "timber/tan");
    for (const [y, z] of [[-2.2, 6.6], [-1.6, 6.2], [-1.1, 6]]) kit.beam(at(7.5, y, 3.8), at(6.9, y + 0.7, z), 0.12, 0.12, "timber/tan");
  });
  // Under the room and beside it a roof on posts. It goes up from the west to the floor of the room, on level behind the
  // corner post, and down again to the east. EK has its front edge, its two posts and its braces.
  const north = -0.05, front = -8.1, slab = (x0, z0, x1, z1, skin = "roof/plank") => {
    kit.plane([at(x0, front, z0), at(x1, front, z1), at(x1, north, z1), at(x0, north, z0)], skin);
    kit.fine(() => {
      kit.plane([at(x0, north, z0 - 0.12), at(x1, north, z1 - 0.12), at(x1, front, z1 - 0.12), at(x0, front, z0 - 0.12)], "deck/pile");
      kit.beam(at(x0, front - 0.03, z0 - 0.06), at(x1, front - 0.03, z1 - 0.06), 0.06, 0.18, "timber/tan");
    });
  };
  slab(-1.8, 0.92, 4.85, 3.3), slab(4.85, 3.35, 11.9, 3.62, "deck/pile"), slab(11.9, 3.66, 17.2, 1.86);
  kit.fine(() => kit.beam(at(17.2, front, 1.8), at(17.2, north, 1.8), 0.06, 0.16, "timber/tan"));
  for (const x of [5.5, 12.1]) for (const y of [-7.8, -4, -0.6]) {
    kit.post(at(x, y), -1.4, 3.4, 0.24, "timber/plank");
    kit.fine(() => { for (const s of x < 6 ? [-1] : [-1, 1]) kit.beam(at(x, y, 1.5), at(x + s * 1.6, y, x < 6 ? 2.35 : 2.95), 0.12, 0.14, "timber/plank", { ends: false }); });
  }
  for (const [x, y] of [[16.9, -7.8], [16.9, -4], [14.5, -2], [-1.4, -7.8], [-1.4, -4]]) kit.post(at(x, y), -1.4, x < 0 ? 1 : x > 16 ? 1.8 : 2.7, 0.18, open);
  // New strips and lost shingles on the roof.
  kit.fine(() => { for (const [x, y] of [[13.1, -2.6], [13.6, -2.2]]) kit.beam(at(x, y, 3.33 - (x - 13) * 0.34), at(x + 2.3, y - 0.4, 2.55 - (x - 13) * 0.34), 0.13, 0.04, "timber/cream"); });
  // The cabin of the cut-off saw, up on posts.
  const cabin = span(at, 21.4, -5.4, 25.35, 0);
  hall(kit, { ...shed(cabin), from: 1.62, high: 2.55, rise: 1.45, along: "u", facade: boards(kit, { on: "clapboard", paint: "grey" }), foot: 0, over: 0.3, skin: "roof/plank" });
  kit.fine(() => { for (const y of [-1.2, -0.9, -0.6]) kit.beam(at(23.5, y - 0.6, 5.72), at(25.3, y - 0.2, 4.35), 0.18, 0.04, "timber/cream"); });
  opening(kit, kit.onWall(at(21.4, -5.4), at(25.35, -5.4)), 1.95, 0.9, 1.9, 3.75, { glass: false, trim: "weathered" });
  for (const x of [21.6, 25.15]) for (const y of [-5.2, -2.6]) kit.post(at(x, y), -0.9, 1.62, 0.25, open);
  // The long platform under a lean-to, and boards stacked on it.
  const walk = span(at, 25.35, -2.1, LONG, 0);
  kit.box([walk[0], walk[1], 1.55], [walk[2], walk[3], 1.8], "deck/plank", { under: true });
  kit.plane([at(24.6, -2.15, 3.98), at(LONG, -2.15, 4.15), at(LONG, 0, 5.28), at(24.6, 0, 5.2)], "roof/plank");
  kit.fine(() => { kit.beam(at(25.4, -0.06, 5.3), at(LONG, -0.06, 5.38), 0.06, 0.26, "plain/cream"), kit.beam(at(24.6, -2.17, 3.9), at(LONG, -2.17, 4.07), 0.05, 0.16, "timber/cream"); });
  kit.fine(() => kit.plane([at(24.6, 0, 5.05), at(LONG, 0, 5.12), at(LONG, -2.15, 4), at(24.6, -2.15, 3.84)], "deck/weathered"));
  // Its posts where EK has them. The farther ones are behind the boards.
  for (const x of [27.8, 33.9, 37.5, 42.6, 47.45]) kit.post(at(x, -1.95), -0.9, 4.05, 0.22, "timber/plank");
  // Boards close the ground floor at the east end, with a narrow door.
  kit.quad(at(41.5, -2, -0.9), at(LONG, -2, -0.9), at(LONG, -2, 1.55), at(41.5, -2, 1.55), "boards/plank");
  kit.quad(at(47.62, -2, -0.9), at(47.62, 0.1, -0.9), at(47.62, 0.1, 1.55), at(47.62, -2, 1.55), "boards/plank");
  kit.fine(() => kit.quad(at(46.9, -2.03, -0.6), at(47.35, -2.03, -0.6), at(47.35, -2.03, 1.3), at(46.9, -2.03, 1.3), "plain/black"));
  // The platform to the street with its roof, on heavy posts.
  const deck = span(at, LONG, 0.84, 55.35, DEEP);
  kit.box([deck[0], deck[1], 1.55], [deck[2], deck[3], 1.83], "deck/plank", { under: true });
  // The roof has a short slope to the south and a long one to the north, where a dark wall closes it with a row of gaps on top.
  const eaves = [[4.15, 5.13], [6.6, 5.9], [12.6, 4.1]], roofs = (y0, z0, y1, z1) => {
    kit.plane([at(55.2, y0, z0), at(55.2, y1, z1), at(LONG, y1, z1), at(LONG, y0, z0)], "roof/plank");
    kit.fine(() => {
      kit.plane([at(LONG, y0, z0 - 0.12), at(LONG, y1, z1 - 0.12), at(55.2, y1, z1 - 0.12), at(55.2, y0, z0 - 0.12)], "deck/pile");
      kit.beam(at(55.22, y0, z0 - 0.06), at(55.22, y1, z1 - 0.06), 0.06, 0.18, "timber/weathered");
    });
  };
  roofs(...eaves[0], ...eaves[1]), roofs(...eaves[1], ...eaves[2]);
  kit.quad(at(LONG, 11, 1.83), at(54.9, 11, 1.83), at(54.9, 11, 4.5), at(LONG, 11, 4.5), "boards/pile");
  kit.fine(() => {
    kit.beam(at(LONG, 4.15, 5.05), at(55.2, 4.15, 5.05), 0.06, 0.16, "timber/tan");
    for (let x = 48.2; x < 54.6; x += 0.92) kit.quad(at(x, 10.97, 4.12), at(x + 0.32, 10.97, 4.12), at(x + 0.32, 10.97, 4.28), at(x, 10.97, 4.28), "plain/cream");
    kit.beam(at(55, 4.2, 5.05), at(55, 6, 4.5), 0.12, 0.14, "timber/tan");
    kit.box([...at(55.05, 9.9), 1.83], [...at(54.9, 11.1), 4.4], "boards/plank");
  });
  for (const x of [50, 55]) kit.post(at(x, 6.05), 1.83, 5.7, 0.26, "timber/plank");
  // Two heavy posts with brackets at the street, a light one at the corner, and what is under the deck in the dark.
  for (const x of [50, 54.85]) for (const y of [6.6, 11]) {
    kit.post(at(x, y), -0.9, 1.6, 0.42, open);
    kit.fine(() => { for (const s of [-1, 1]) kit.beam(at(x, y, 0.2), at(x, y + s * 1.05, 1.5), 0.3, 0.3, open, { ends: false }); });
  }
  kit.post(at(55, 1), -0.9, 1.6, 0.22, "timber/tan"), kit.post(at(50.2, 1.1), -0.9, 1.6, 0.22, "timber/tan");
  kit.quad(at(47.7, 2.2, -0.9), at(53.6, 2.2, -0.9), at(53.6, 2.2, 1.55), at(47.7, 2.2, 1.55), "boards/pile"), kit.quad(at(53.6, 2.2, -0.9), at(53.6, 4.9, -0.9), at(53.6, 4.9, 1.55), at(53.6, 2.2, 1.55), "boards/pile");
  kit.fine(() => kit.beam(at(55.2, 0.9, 1.6), at(55.2, DEEP, 1.6), 0.25, 0.35, "timber/weathered"));
  // The yard is trodden earth and bark, much darker in EK than the new boards.
  kit.flat([[-2, -59.5], [79, -59.5], [79, 27], [75, 33], [56, 33], [48, 28], [47.6, 0], [-2, 0]].map(([x, y]) => at(x, y)), YARD_FLOOR + 0.03, "tarroof/pile");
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
  const part = (v0, v1, ends) => { kit.gable([-h, v0, h, v1], high, rise, { along: "v", over: 0.65, ends, skin: "roof/plank", trim: "weathered" }); };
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
  for (const x of [7.75, 10.1]) opening(kit, p, x, 0.9, 4.9, 6.42, { bars: [2, 3], pane: "plain/black" });
  // The wide door near the east corner, and small gaps under the eave of the east side.
  kit.quad(p(13.98, -0.6, 0.03), p(15.9, -0.6, 0.03), p(15.9, 2.65, 0.03), p(13.98, 2.65, 0.03), "plain/black");
  const e = kit.onWall(b, [h, -front]);
  kit.fine(() => { for (const y of [15.6, 17.4, 19.2, 21, 22.8]) kit.quad(e(y, 1.75, 0.03), e(y + 0.5, 1.75, 0.03), e(y + 0.5, 2.25, 0.03), e(y, 2.25, 0.03), "plain/black"); });
  // New shingles lie on the roof near the ridge.
  kit.fine(() => { for (let i = 0; i < 6; i++) kit.beam([1.6 + 0.35 * i, front + 13 + 0.3 * i, high + rise - 0.75 - 0.17 * i], [1.9 + 0.35 * i, front + 16.5 + 0.2 * i, high + rise - 0.85 - 0.17 * i], 0.16, 0.05, "plain/cream"); });
});
