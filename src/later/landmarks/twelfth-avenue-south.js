// Houses of Beacon Hill's north slope in EX of about 1890, FA of about 1898 and GA of about
// 1887: the cottages on Twelfth Avenue South and the houses below them on Eleventh, Tenth and
// Charles Street.
//
// Measured: places, lengths, eaves, ridges and the openings listed as `seen`, all on the sides
// that face the cameras, the south west and the south east. seattle/fits/fit_twelfth_avenue_south.py
// solves the boxes, and docs/research/twelfth-avenue-south.md has the numbers and their errors.
// Guesses: the sides that nobody photographed, the colours, the sash bars, the openings listed
// as `guessed`, and what a comment calls a guess. The frame is that of each record.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, opening, sides } from "./church-parts.js";

const box = (l, f, r, b, high, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, skin: "roof/shingle", over: 0.3, ...more });

// masses: the first is the main block. seen and guessed: openings as [mass, side, middle from
// the left end of the wall, sill, width, height, "door"], sides being front, right, back, left.
function house(kit, { masses, seen = [], guessed = [], chimneys = [], porches = [], paint = "white", trim = "white", on = "clapboard", foot = "boards", storeys = 1 }) {
  const facade = kit.facade({ on, paint, trim, bays: 0, storeys, corners: true, foot });
  kit.body(masses, { dress: () => facade, roofs: false });
  // Every roof by itself. "into" runs one on into its neighbour, [side, metres].
  for (const m of masses) {
    const [side, far] = m.into ?? [], to = { l: m.l - (side === "left" ? far : 0), f: m.f - (side === "front" ? far : 0), r: m.r + (side === "right" ? far : 0), b: m.b + (side === "back" ? far : 0) };
    kit.body([{ ...m, ...to, flush: side ?? m.flush }], { dress: () => null });
  }
  for (const [i, side, x, y, w, h, what] of [...seen, ...guessed]) {
    const m = masses[i], [a, b] = sides(m.l, m.f, m.r, m.b)[["front", "right", "back", "left"].indexOf(side)];
    if (what === "door") door(kit, a, b, { x, y, w, h, light: 0, trim, paint: "brown" });
    else opening(kit, a, b, { x, y, w, h, trim, ring: 0.11, bars: [2, 2] });
  }
  for (const [u, v, z0, z1, wide = 0.55] of chimneys) kit.chimney([u, v], z0, z1, { wide, deep: wide, skin: "brick/darkbrick" });
  for (const [rect, more] of porches) kit.veranda(rect, { trim, skin: "roof/shingle", foot: "posts", ...more });
}
const W = 0.85, H = 1.75;

// The row of like cottages. A hipped roof runs from front to back. Its slope goes on over a
// square bay on the left half of the front, lower than the main eave. On the right half a porch
// with a low roof of its own stands before the door. Two flues near the ends of the ridge.
register("twelfth-cottage", (kit, record) => {
  const [w, d] = record.size, high = record.wall, r = w / 2, b = d / 2, out = 1.5;
  house(kit, {
    paint: record.paint, trim: record.trim,
    masses: [box(-r, -b, r, b, high, { roof: "hip", rise: record.rise, over: 0.35 }), box(-r, -b - out, -0.15, -b, high - 0.75, { roof: "hip", rise: 1.35, over: 0.3, into: ["back", 2.2] })],
    seen: [[1, "front", 0.65, 0.75, 0.62, 1.8], [1, "front", 1.6, 0.75, 0.62, 1.8], [1, "front", 2.5, 0.75, 0.62, 1.8], [1, "left", out / 2, 0.75, 0.6, 1.8], [0, "front", w - 2.55, 0.05, 0.9, 2.1, "door"], [0, "front", w - 0.95, 0.7, 0.8, 1.7], [0, "left", 4.4, 1.2, 0.8, 1.9], [0, "left", 6.1, 1.2, 0.8, 1.9]],
    guessed: [[0, "right", 4.4, 1.2, 0.8, 1.9], [0, "right", 7.6, 1.2, 0.8, 1.9], [0, "back", 1.7, 1, 0.8, 1.6], [0, "back", 4.6, 0.05, 0.9, 2, "door"]],
    chimneys: [[-0.5, -b + 2.4, high + 1.2, high + record.rise + 0.35, 0.42], [-0.4, b - 3.7, high + 1.6, high + record.rise + 0.35, 0.42]],
    porches: [[[-0.1, -b - out, r, -b], { open: { front: true, right: true }, eave: 2.5, rise: 0.45, steps: "front", posts: 3 }], [[-r + 0.4, b, r - 0.2, b + 1.6], { open: { back: true, left: true, right: true }, eave: 2.4, rise: 0.5, steps: "back", posts: 3, foot: "lattice" }]],
  });
});

// 1107 South Twelfth, of dark boards, with the gable to the avenue. EX has three openings of
// different size on its south west wall and a chimney on the middle of the ridge.
register("twelfth-dark-cottage", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2;
  house(kit, {
    paint: "weathered", trim: "weathered", on: "boards",
    masses: [box(-r, -b, r, b, record.wall, { ridge: "in", rise: record.rise })],
    seen: [[0, "left", 1.0, 1.7, 0.6, 1.1], [0, "left", 2.9, 1.2, 0.95, 1.9], [0, "left", 6.4, 1.1, 0.8, 1.9]],
    guessed: [[0, "front", 2.2, 0.05, 0.9, 2.1, "door"], [0, "front", 4.8, 0.9, W, H], [0, "right", 3, 1, W, H], [0, "right", 6.8, 1, W, H], [0, "back", 3.5, 1, W, 1.5]],
    chimneys: [[0, 0, record.wall + record.rise - 0.4, record.wall + record.rise + 1.4, 0.5]],
    porches: [[[-r + 0.4, -b - 1.7, r - 0.4, -b], { eave: 2.5, rise: 0.6, steps: "front", posts: 4 }]],
  });
});

// 1006 South Eleventh. The house stands on tall posts over the slope, with boards nailed as
// braces between them. EX looks through below. A wide opening in the gable to the south east.
register("eleventh-post-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall;
  house(kit, {
    paint: "grey", trim: "grey", on: "boards", foot: "posts",
    masses: [box(-r, -b, r, b, high, { ridge: "in", rise: record.rise })],
    seen: [[0, "back", w * 0.55, 0.9, 1.15, 1.9]],
    guessed: [[0, "front", 1.7, 0.05, 0.9, 2.1, "door"], [0, "front", 3.7, 0.8, 0.8, 1.6], [0, "left", 2.6, 0.9, 0.8, 1.6], [0, "left", 6, 0.9, 0.8, 1.6]],
  });
});

// The house below it, with a lean-to along the south west side.
register("tenth-lean-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall;
  house(kit, {
    paint: "weathered", trim: "weathered", on: "boards",
    masses: [box(-r, -b, r, b, high, { ridge: "in", rise: record.rise }), box(-r - 1.7, -b, -r, b, 2.55, { roof: "lean", up: "right", rise: 0.7 }), box(-r + 1.2, -b - 3.6, r - 0.6, -b, 2.1, { roof: "lean", up: "right", rise: 1.0 })],
    guessed: [[1, "left", 2.2, 0.05, 0.9, 2, "door"], [1, "left", 5, 0.8, 0.8, 1.3], [0, "back", 3, 0.9, W, H], [0, "right", 2.4, 0.9, W, H], [0, "right", 5.4, 0.9, W, H]],
  });
});

// The double house on the avenue: a plain gable of two storeys to the south west. FA shows a
// short and a tall window upstairs, close together, and one below them.
register("twelfth-double-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2;
  house(kit, {
    storeys: 2, paint: "grey",
    masses: [box(-r, -b, r, b, record.wall, { ridge: "across", rise: record.rise, storeys: 2, over: 0.35 })],
    seen: [[0, "right", d * 0.49, 4.45, 0.75, 0.75], [0, "right", d * 0.73, 3.65, 0.75, 1.55], [0, "right", d * 0.69, 0.9, 0.7, 1.6]],
    guessed: [...[2.6, 7.9].flatMap((x) => [[0, "front", x, 0.05, 0.95, 2.1, "door"], [0, "front", x, 3.45, W, 1.6]]), ...[1.1, 5.2, 9.4].flatMap((x) => [[0, "front", x, 0.8, W, 1.7], [0, "back", x, 0.8, W, 1.7], [0, "back", x, 3.45, W, 1.6]]), [0, "left", d * 0.3, 0.8, W, 1.7], [0, "left", d * 0.7, 3.45, W, 1.6]],
  });
});

// 819 South Eleventh. In GA and EX it is one storey above an open foot. The gable lies off the
// middle there, drawn here in the middle. FA has the same wall one storey higher, with the
// same two windows and one repeated below. The walls that no picture shows are guesses.
const tenement = (kit, record, storeys) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall, up = high - 3.1, rows = Array.from({ length: storeys }, (_, i) => up - i * 3.1);
  const wall = rows.flatMap((y) => [[0, "left", d * 0.18, y + 0.85, 0.75, 1.7], [0, "left", d * 0.34, y + 0.85, 0.75, 1.7], [0, "left", d * 0.77, y + 0.85, 0.8, 1.6]]);
  house(kit, {
    storeys, foot: "posts",
    masses: [box(-r, -b, r, b, high, { ridge: "across", rise: record.rise, storeys })],
    seen: wall,
    guessed: rows.flatMap((y) => [[0, "front", 2, y + 0.85, 0.8, 1.7], [0, "front", 5, y + 0.05, 0.9, 2.1, "door"], [0, "right", 2.4, y + 0.85, 0.8, 1.7], [0, "back", 3.4, y + 0.85, 0.8, 1.7]]),
  });
};
register("eleventh-tenement", (kit, record) => tenement(kit, record, 2));
register("eleventh-tenement-low", (kit, record) => tenement(kit, record, 1));

// Eleventh and Plummer: one low storey under a hipped roof, white, with a gallery along the
// whole south west side. GA shows the boards cut to flat arches between its posts.
register("plummer-gallery-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2;
  house(kit, {
    masses: [box(-r, -b, r, b, record.wall, { roof: "hip", rise: record.rise })],
    seen: [[0, "front", w * 0.33, 0.05, 0.95, 2.2, "door"], [0, "front", w * 0.72, 0.05, 0.95, 2.2, "door"], [0, "front", w * 0.13, 0.75, W, H], [0, "front", w * 0.53, 0.75, W, H]],
    guessed: [[0, "right", d * 0.3, 0.8, W, H], [0, "right", d * 0.7, 0.8, W, H], [0, "left", d * 0.3, 0.8, W, H], [0, "left", d * 0.7, 0.8, W, H], [0, "back", w * 0.3, 0.8, W, H], [0, "back", w * 0.7, 0.8, W, H]],
    porches: [[[-r, -b - 2.1, r, -b], { open: { front: true, left: true, right: true }, eave: 2.6, rise: 0.4, posts: 6, steps: "left", foot: "boards" }]],
  });
});

// 822 South Tenth: two storeys under a roof that rises to a point with the flue in it, and a
// lower wing under a lean roof to the south east. One window above another near the south corner.
register("tenth-point-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall;
  house(kit, {
    storeys: 2,
    masses: [box(-r, -b, r, b, high, { roof: "hip", rise: record.rise, storeys: 2 }), box(-r + 0.3, b, r - 0.2, b + 2.4, 3.0, { roof: "lean", up: "front", rise: 1.15 })],
    seen: [[0, "right", d * 0.77, 3.65, 0.75, 1.5], [0, "right", d * 0.77, 0.5, 0.75, 1.7], [1, "right", 0.9, 0.75, 0.6, 1.3]],
    guessed: [[0, "front", 1.6, 0.8, W, 1.7], [0, "front", 4.2, 0.05, 0.95, 2.1, "door"], [0, "front", 1.6, 3.65, W, 1.5], [0, "front", 4.2, 3.65, W, 1.5], [0, "left", d * 0.35, 0.8, W, 1.7], [0, "left", d * 0.35, 3.65, W, 1.5], [0, "back", 2.9, 3.65, W, 1.5]],
    chimneys: [[0.2, 0.2, high + 1.4, high + record.rise + 1.3, 0.5]],
  });
});

// 904 Charles Street: a low gabled roof, and a gallery with white posts along the south west side.
register("charles-gallery-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall;
  house(kit, {
    masses: [box(-r, -b, r, b, high, { ridge: "across", rise: record.rise })],
    seen: [[0, "front", w * 0.23, 0.05, 0.95, 2.2, "door"], [0, "front", w * 0.55, 0.7, 0.85, 1.8], [0, "front", w * 0.84, 0.7, 0.85, 1.8]],
    guessed: [[0, "right", d * 0.5, 0.8, W, H], [0, "left", d * 0.5, 0.8, W, H], [0, "back", w * 0.25, 0.8, W, H], [0, "back", w * 0.7, 0.05, 0.9, 2.1, "door"]],
    porches: [[[-r, -b - 1.7, r, -b], { open: { front: true, left: true, right: true }, eave: 2.7, rise: 0.6, posts: 5, steps: "front", foot: "boards" }]],
  });
});

// A white box of two storeys above the cove, with a low wing to the north west. GA shows two
// small windows under the eave near the west corner, one below them and two in the wing.
register("cove-white-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall;
  house(kit, {
    storeys: 2,
    masses: [box(-r, -b, r, b, high, { ridge: "in", rise: record.rise, storeys: 2 }), box(-r, b, r, b + 3.4, 2.75, { roof: "lean", up: "front", rise: 0.8 })],
    seen: [[0, "left", 1.8, 4.2, 0.65, 0.9], [0, "left", 3.7, 3.6, 0.65, 1.1], [0, "left", 2.1, 0.75, 0.7, 1.8], [1, "left", 1.7, 0.75, 0.75, 1.5]],
    guessed: [[0, "front", 2, 0.05, 0.95, 2.1, "door"], [0, "front", 5.4, 0.8, W, 1.7], [0, "front", 2, 3.6, W, 1.5], [0, "front", 5.4, 3.6, W, 1.5], [0, "right", 3, 0.8, W, 1.7], [0, "right", 7, 0.8, W, 1.7], [0, "right", 5, 3.6, W, 1.5], [1, "back", 4, 0.05, 0.9, 2, "door"]],
  });
});

// 826 South Twelfth: one low storey, 22.6 m long. EX shows the whole south west side: pale boards
// with two windows, then a bay under a small gable with a door and two narrow windows, then dark
// boards with one window.
register("twelfth-long-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall;
  house(kit, {
    paint: record.paint, trim: record.trim, on: "boards",
    masses: [box(-r, -b, r, b, high, { ridge: "in", rise: record.rise }), box(r - 2.4, -b + 10.6, r + 0.12, -b + 14.2, high + 0.15, { ridge: "across", rise: 1.35, over: 0.2 })],
    seen: [[0, "right", 5.2, 0.8, 0.9, 1.7], [0, "right", 8.6, 0.8, 0.9, 1.7], [1, "right", 0.9, 0.05, 0.9, 2.1, "door"], [1, "right", 2.4, 0.7, 0.7, 1.8], [0, "right", 17.6, 0.8, 0.8, 1.7]],
    guessed: [[0, "front", 3, 0.8, W, 1.7], [0, "back", 3, 0.05, 0.9, 2.1, "door"], [0, "left", 4, 0.8, W, 1.7], [0, "left", 11, 0.05, 0.9, 2.1, "door"], [0, "left", 17, 0.8, W, 1.7]],
  });
});

// 816 South Tenth: two storeys, white. FA shows three windows above two in the long south west
// wall. The two porches are those of the map of 1893.
register("tenth-white-tenement", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2;
  house(kit, {
    paint: record.paint, storeys: 2,
    masses: [box(-r, -b, r, b, record.wall, { ridge: "in", rise: record.rise })],
    seen: [[0, "right", 1.4, 4.2, 0.85, 1.6], [0, "right", 5.4, 4.2, 0.85, 1.6], [0, "right", 9.75, 4.2, 0.85, 1.6], [0, "right", 5.4, 0.8, 0.85, 1.9], [0, "right", 9.75, 0.8, 0.85, 1.9]],
    guessed: [[0, "front", 2, 0.8, 0.85, 1.8], [0, "front", 5, 0.05, 0.9, 2.1, "door"], [0, "front", 2, 4.2, 0.85, 1.6], [0, "front", 5, 4.2, 0.85, 1.6], [0, "back", 2, 4.2, 0.85, 1.6], [0, "back", 5, 4.2, 0.85, 1.6], [0, "left", 3.5, 4.2, 0.85, 1.6], [0, "left", 9.5, 4.2, 0.85, 1.6]],
    porches: [[[-1.9, b, 3.3, b + 2.3], { open: { back: true, left: true, right: true }, eave: 2.6, rise: 0.4 }], [[-2.5, -b - 1.3, r, -b], { open: { front: true, left: true, right: true }, eave: 2.6, rise: 0.3 }]],
    chimneys: [[0, 1.5, record.wall + record.rise - 0.4, record.wall + record.rise + 1]],
  });
});

// The white house inside Charles Street. FA shows a short and a tall opening in the south west
// wall, GA two windows high in the gable to the south east.
register("charles-white-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2;
  house(kit, {
    paint: record.paint, storeys: 1.5,
    masses: [box(-r, -b, r, b, record.wall, { ridge: "across", rise: record.rise })],
    seen: [[0, "front", 1.0, 1.3, 0.75, 1.5], [0, "front", 4.6, 0.7, 0.85, 2], [0, "right", 2.3, 3.7, 0.7, 1.4], [0, "right", 4.2, 3.7, 0.7, 1.4]],
    guessed: [[0, "right", 1.8, 0.8, 0.85, 1.8], [0, "right", 4.7, 0.05, 0.9, 2.1, "door"], [0, "back", 1.6, 0.8, 0.85, 1.7], [0, "left", 3.2, 0.8, 0.85, 1.7]],
    chimneys: [[0, 0, record.wall + record.rise - 0.4, record.wall + record.rise + 1]],
  });
});

// Eleventh above Plummer. The map has one long narrow house. In FA its south east part is white
// with a door and a small window, and the rest is grey and lower.
register("eleventh-white-cottage", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, cut = b - 6.8;
  house(kit, {
    paint: record.paint, foot: "posts",
    masses: [box(-r, cut, r, b, record.wall, { ridge: "in", rise: record.rise })],
    seen: [[0, "right", 1.8, 0.6, 0.8, 1.9, "door"], [0, "right", 5.1, 1.2, 0.7, 0.9]],
    guessed: [[0, "left", 3.4, 0.9, 0.8, 1.5]],
    chimneys: [[0, cut + 2, record.wall + record.rise - 0.4, record.wall + record.rise + 0.8, 0.45]],
  });
  house(kit, { paint: "weathered", trim: "weathered", on: "boards", masses: [box(-r, -b, r, cut, record.wall - 0.7, { ridge: "in", rise: record.rise * 0.7 })], guessed: [[0, "front", 1.5, 0.05, 0.8, 1.7, "door"]] });
});

// A small cottage above Twelfth, in two halves in FA: the south east one under a gable to the
// south west, the other lower.
register("twelfth-half-cottage", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, low = record.wall - 0.6;
  house(kit, {
    paint: record.paint, trim: record.paint, on: "boards",
    masses: [box(-r, 0, r, b, record.wall, { ridge: "across", rise: record.rise }), box(-r, -b, r, 0, low, { ridge: "across", rise: 0.7 })],
    seen: [[0, "right", 1.7, 1.1, 0.8, 1.1]],
    guessed: [[1, "right", 1.7, 0.05, 0.8, 1.75, "door"], [1, "front", 3.5, 0.7, 0.8, 1], [0, "back", 3.5, 0.9, 0.8, 1.3]],
    chimneys: [[-1, b / 2, record.wall + record.rise - 0.4, record.wall + record.rise + 0.7, 0.45]],
  });
});

// 1124 Norman Street as EX, FA and the map of 1893 have it, 7 m south east of the house of CG. A
// gable to the south west stands before a hip roof, flush with it on the south east side. EX shows a
// window and a door in the gable, two tall windows beside, and a low part of grey boards to the left.
register("norman-white-house", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, high = record.wall, cut = r - 4.4;
  house(kit, {
    paint: record.paint,
    masses: [box(-r, -b + 3.4, r, b, high, { roof: "hip", rise: record.rise + 1.1 }), box(cut, -b, r, -b + 3.4, high, { ridge: "in", rise: record.rise, into: ["back", 1.6] }), box(cut - 2.8, -b + 0.4, cut, -b + 3.4, high - 1.2, { roof: "lean", up: "right", rise: 0.7 })],
    seen: [[1, "front", 1.4, 1.2, 0.95, 2.1], [1, "front", 3.25, 0.05, 0.95, 2.3, "door"], [1, "right", 1.5, 1.2, 0.8, 2.3], [0, "right", 2.3, 1.2, 0.8, 2.3]],
    guessed: [[0, "right", 5.6, 1.2, 0.8, 2.1], [0, "back", 1.8, 1, 0.85, 1.8], [0, "back", 4.4, 0.05, 0.9, 2.1, "door"], [0, "left", 5, 1, 0.85, 1.8]],
    chimneys: [[-0.6, 1.6, high + record.rise, high + record.rise + 2]],
  });
});

// The house below the tripod of CG, as EX has it: a gable of upright boards, and before it a low
// front under a lean roof with a small window, a tall one, a door and another tall window. The
// picture ends 1.5 m to the right of the last one, so the right end is a guess. The side wings are on the map.
register("near-house-front", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, l = -r - 1.6, f = -b - 3;
  house(kit, {
    paint: record.paint, trim: record.paint, on: "boards", foot: "posts",
    masses: [box(-r, -b, r, b, record.wall, { ridge: "in", rise: record.rise, over: 0.4 }), box(l, f, r, -b, 3, { roof: "lean", up: "back", rise: 1.15 }), box(l, -b, -r, -b + 4, 3.5, { roof: "lean", up: "right", rise: 0.8 }), box(r, -b + 0.2, r + 1.5, -b + 4.2, 2.9, { roof: "lean", up: "left", rise: 0.8 })],
    seen: [[1, "front", 1.6, 2.1, 0.85, 0.75], [1, "front", 3.65, 1.05, 0.8, 1.75], [1, "front", 5.2, 0.05, 0.95, 2.3, "door"], [1, "front", 6.7, 1, 0.75, 1.8]],
    guessed: [[0, "right", 7, 0.8, 0.85, 1.75], [0, "right", 9.4, 0.8, 0.85, 1.75], [0, "back", 3.8, 0.8, 0.85, 1.75], [0, "left", 2.6, 0.8, 0.85, 1.75]],
    chimneys: [[-0.6, 0.75, record.wall + record.rise - 0.6, record.wall + record.rise + 1.6, 0.6]],
  });
});

// The sheds that EX shows and no map has: upright boards and a plain roof. Where the picture shows
// an opening it is here. The doors on the far sides are guesses. A lean roof rises to the back, that of VC0003 to the right.
const OPEN = { VC0001: [[0, "front", 2.0, 3.35, 0.45, 0.5]], VC0008: [[0, "front", 2.0, 0.05, 0.75, 1.75, "door"]] };
register("twelfth-board-shed", (kit, record) => {
  const [w, d] = record.size, r = w / 2, b = d / 2, lean = record.roof === "lean";
  const seen = OPEN[record.id] ?? [], roof = lean ? { roof: "lean", up: record.id === "VC0003" ? "right" : "back" } : { ridge: record.ridge };
  house(kit, {
    paint: record.paint, trim: record.trim, on: "boards", foot: record.id === "VC0003" ? "posts" : "boards",
    masses: [box(-r, -b, r, b, record.wall, { ...roof, rise: record.rise, over: 0.2 })],
    seen, guessed: seen.some((o) => o[6]) ? [] : [[0, "back", w / 2, 0.05, 0.9, Math.min(1.9, record.wall - 0.1), "door"]],
  });
});
