// The foot of Main Street and the wharf before King Street in the winter of 1887 to 1888,
// as photograph CC shows them.
//
// The walls, eaves and ridges of the depot, the St. Elmo Hotel, the shops, the Union Livery
// and the New England Hotel are solved with the camera of CC in
// seattle/fits/fit_king_street_1888.py. The openings, signs, stairs and the things on the
// wharf are read off CC on those walls and on the deck. CC sees west and south sides only,
// so the north and east sides are guesses, unless the map of April 1888 has a door or a
// stair there. docs/research/king-street-1888.md tells what is measured and what is not.
import { register } from "./index.js";
import { corners } from "../build.js";
import { door, sash } from "./commercial-1865.js";
import { gap, hall, onDeck, painted } from "./works-parts.js";

const wood = (kit, paint, more = {}) => kit.facade({ on: "clapboard", paint, trim: paint, bays: 0, corners: true, foot: "boards", lit: 0, ...more });
const boards = (kit, paint, more = {}) => wood(kit, paint, { on: "boards", corners: false, ...more });
const ring = ({ w, d }) => corners([-w / 2, -d / 2, w / 2, d / 2]);

// A sash window with a small roof over it, as on the depot and the hotel.
function hooded(kit, p, x, y0, y1, wide, { trim = "plain/buff", up = 4 } = {}) {
  sash(kit, p, x - wide / 2, x + wide / 2, y0, y1, { trim, up });
  kit.bar(p, x - wide / 2 - 0.25, x + wide / 2 + 0.25, y1 + 0.12, y1 + 0.24, 0.2, trim);
}
// What is left of a window from across the water: a light casing and a dark pane.
function pane(kit, p, x, y0, y1, wide, trim) {
  kit.bar(p, x - wide / 2 - 0.12, x + wide / 2 + 0.12, y0 - 0.14, y1 + 0.12, 0.03, trim, { ends: false, top: false, under: false });
  kit.bar(p, x - wide / 2, x + wide / 2, y0, y1, 0.036, "plain/black", { ends: false, top: false, under: false });
}
// Strips over the joints of upright boards. free lists what they leave open: [x0, x1, y0, y1].
function battens(kit, a, b, top, { every = 0.42, skin = "plain/canvas", from = 0, free = [] } = {}) {
  const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  kit.fine(() => {
    for (let x = every / 2; x < l; x += every) {
      let rows = [[from, top(x)]];
      for (const [x0, x1, y0, y1] of free) if (x > x0 - 0.06 && x < x1 + 0.06) rows = rows.flatMap(([l, h]) => [[l, Math.min(h, y0)], [Math.max(l, y1), h]]);
      for (const [l, h] of rows) if (h - l > 0.05) kit.bar(p, x - 0.045, x + 0.045, l, h, 0.035, skin, { top: false, under: false });
    }
  });
}
const slope = (l, high, rise) => (x) => high + rise * (1 - Math.abs(x - l / 2) / (l / 2)) - 0.1;

register("king-depot-1887", (kit, record, { q }) => {
  // PS0081. u runs east along Main Street, v north along the tracks.
  onDeck(kit);
  const { w, d } = q, high = record.wall, rise = record.rise, paint = record.paint ?? "brown", [a, b, c, e] = ring(q), f = wood(kit, paint, { trim: paint });
  kit.wall(a, b, high, f, { gable: rise });
  kit.wall(b, c, high, f);
  kit.wall(c, e, high, f, { gable: rise });
  kit.wall(e, a, high, f);
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "v", over: 0.78, ends: [0.82, 0.82], trim: "brown", deep: 0.2 });
  // Two chimneys with a wide cap, and the round head of a vent, all on the ridge.
  for (const v of [6.55, -5.4]) kit.chimney([0, v], high + rise - 0.3, high + rise + 1.55, { wide: 0.75, deep: 0.75, skin: "brick/darkbrick" });
  kit.cylinder([0, -3.6], high + rise - 0.2, high + rise + 0.75, 0.3, 0.3, { sides: 8, skin: "plain/iron" });
  for (const [y0, y1, list] of [[4.9, 7, [1.72, 4.3, 7.92, 10.23, 13.82, 16.28, 19.82, 22.54, 25.43, 28.48]], [0.75, 3, [4.04, 7.67, 11.86, 13.97, 16.44, 19.98, 22.45, 25.1, 28.52]]]) for (const x of list) pane(kit, kit.onWall(e, a), x, y0, y1, 0.95, "plain/buff");
  for (const x of [1.87, 5.65]) for (const [y0, y1] of [[4.9, 7], [0.85, 3]]) pane(kit, kit.onWall(a, b), x, y0, y1, 0.95, "plain/buff");
  kit.bar(kit.onWall(e, a), 5.3, 6.35, 0, 2.65, 0.03, "plain/black");
  kit.fine(() => {
    // Brackets in pairs under the eaves, and along the verge of the south gable.
    for (const [g, h] of [[e, a], [b, c]]) { const p = kit.onWall(g, h); for (let x = 0.5; x < d; x += 0.95) kit.beam(p(x, high - 0.62, 0.04), p(x, high - 0.16, 0.66), 0.11, 0.14, "plain/brown", { ends: false }); }
    const south = kit.onWall(a, b), west = kit.onWall(e, a), east = kit.onWall(b, c);
    for (let x = 0.5; x < w; x += 0.84) { const y = high + rise * (1 - Math.abs(x - w / 2) / (w / 2)); kit.beam(south(x, y - 0.55, 0.04), south(x, y - 0.1, 0.7), 0.11, 0.14, "plain/brown", { ends: false }); }
    for (const x of [1.87, 5.65]) { hooded(kit, south, x, 4.9, 7.0, 0.95); hooded(kit, south, x, 0.85, 3.0, 0.95); }
    const upper = [1.72, 4.3, 7.92, 10.23, 13.82, 16.28, 19.82, 22.54, 25.43, 28.48], lower = [4.04, 7.67, 11.86, 13.97, 16.44, 19.98, 22.45, 25.1, 28.52];
    for (const p of [west, east]) {
      for (const x of upper) hooded(kit, p, p === west ? x : d - x, 4.9, 7.0, 0.95);
      if (p === west) for (const x of lower) hooded(kit, p, x, 0.75, 3.0, 0.95);
      else for (const x of [4, 13, 22, 27]) hooded(kit, p, x, 0.85, 3.0, 0.95);
    }
    // Three narrow doors in light frames, and a wide one that stands open.
    for (const x of [1.2, 9.98, 17.7]) { door(kit, west, x - 0.42, x + 0.42, 2.4, { leaf: "boards/canvas", trim: "plain/buff", glass: 0.9 }); kit.bar(west, x - 0.7, x + 0.7, 2.6, 2.74, 0.2, "plain/buff"); }
    door(kit, west, 5.3, 6.35, 2.65, { leaf: "plain/black", trim: "plain/buff" });
    for (const x of [9.5, 18]) door(kit, east, x, x + 1.05, 2.65, { leaf: "boards/brown", trim: "plain/buff", glass: 0.9 });
    // The flight of stairs to the offices, on the east side, from the map.
    for (let i = 0; i < 14; i++) kit.box([w / 2 + 0.05, d / 2 - 9.4 + i * 0.32, 0], [w / 2 + 1.25, d / 2 - 9.08 + i * 0.32, 0.28 * (i + 1)], "plank", { under: false });
  });
});

register("st-elmo-1887", (kit, record, { q }) => {
  // PS0952. The front is the south side, on Main Street.
  onDeck(kit, 0.75);
  const { w, d } = q, paint = record.paint ?? "brown", [a, b, c, e] = ring(q), side = record.wall, top = 8.3, f = wood(kit, paint);
  kit.wall(a, b, top, f);
  kit.wall(b, c, side, f);
  kit.wall(c, e, side, f);
  kit.wall(e, a, side, f);
  // A low roof behind the false front, with a chimney on each end of its west slope.
  const back = [a[0], a[1] + 0.15, c[0], c[1]];
  kit.hip(back, side, record.rise, { over: 0.3, trim: "brown" });
  kit.quad([b[0], b[1] + 0.14, side - 0.2], [a[0], a[1] + 0.14, side - 0.2], [a[0], a[1] + 0.14, top], [b[0], b[1] + 0.14, top], "boards/weathered");
  for (const [g, h] of [[[a[0], a[1] + 0.14], a], [b, [b[0], b[1] + 0.14]]]) kit.quad([...g, side - 0.2], [...h, side - 0.2], [...h, top], [...g, top], "clapboard/" + paint);
  for (const v of [6.2, -3.1]) kit.chimney([a[0] + 1.6, v], side + 0.2, side + 1.45, { wide: 0.55, deep: 0.55, skin: "brick/canvas" });
  for (const u of [-3.2, 3.4]) kit.chimney([u, -5.6], side + 0.9, side + 2.55, { wide: 0.6, deep: 0.6 });
  kit.box([a[0] - 0.3, a[1] - 0.55, top - 0.12], [b[0] + 0.3, a[1] + 0.2, top + 0.08], "plain/brown", { under: true });
  const south = kit.onWall(a, b), west = kit.onWall(e, a), eaves = 4.05;
  for (const [x, wide] of [[2.05, 1.05], [5.2, 1.05], [6.0, 0.75], [8.35, 0.85], [9.75, 0.85], [12.5, 0.9]]) pane(kit, south, x, 4.5, 5.95, wide, "plain/tan");
  for (const x of [4.85, 8.15, 11.3, 14.2]) pane(kit, west, x, 3.95, 5.9, 0.84, "plain/tan");
  kit.bar(south, 0.2, w - 0.2, 0, 3.9, 0.02, "plain/black", { ends: false });
  painted(kit, "ST ELMO HOTEL", [a[0] + 0.45, a[1] - 0.04], [b[0] - 0.25, b[1] - 0.04], 6.25, 1.15, { ink: "white" });
  painted(kit, "ST. ELMO", [a[0] - 0.04, 6.85], [a[0] - 0.04, -7.6], 5.1, 1.1, { ink: "tan" });
  painted(kit, "HOTEL", [a[0] - 0.04, 5.6], [a[0] - 0.04, -7.2], 3.85, 1.0, { ink: "tan" });
  kit.fine(() => {
    for (let x = 0.15; x < w; x += 0.72) kit.bar(south, x, x + 0.14, top - 0.62, top - 0.12, 0.42, "plain/brown");
    kit.bar(south, 0, w, top - 0.72, top - 0.62, 0.1, "plain/brown");
    for (const [x, wide] of [[2.05, 1.05], [5.2, 1.05], [6.0, 0.75], [8.35, 0.85], [9.75, 0.85], [12.5, 0.9]]) sash(kit, south, x - wide / 2, x + wide / 2, 4.5, 5.95, { trim: "plain/tan" });
    for (const x of [4.85, 8.15, 11.3, 14.2]) sash(kit, west, x - 0.42, x + 0.42, 3.95, 5.9, { trim: "plain/tan", up: 2 });
    for (const x of [5.05, 9.9]) sash(kit, west, x - 0.35, x + 0.35, 1.6, 2.5, { trim: "plain/tan", up: 2 });
    // Doors and lit windows in the shade of the porch.
    for (const [x, wide] of [[0.9, 0.8], [2.0, 0.8], [5.3, 0.9], [6.7, 0.9], [9.9, 0.8], [12.2, 1.2], [13.6, 0.8]]) sash(kit, south, x - wide / 2, x + wide / 2, 0.75, 2.6, { trim: "plain/tan", up: 2 });
    for (const x of [3.2, 7.9, 10.8]) door(kit, south, x, x + 1, 2.45, { leaf: "boards/brown", trim: "plain/tan", glass: 1.1 });
    // A sheet stretched before the windows west of the middle.
    kit.quad(south(0.55, 4.35, 0.3), south(4.3, 4.35, 0.3), south(4.55, 5.35, 0.3), south(0.35, 5.35, 0.3), "canvas/canvas");
    for (const [x, y] of [[2, 6.02], [8.6, 6.02]]) kit.bar(south, x - 0.5, x + 0.5, y, y + 0.06, 0.12, "plain/tan");
  });
  // The porch over the walk, with sawn brackets painted white.
  const front = a[1] - 3.1, posts = [-7.2, -5.85, -1.65, 2.2, 6.9];
  kit.box([a[0], front - 0.15, -0.14], [b[0], a[1], 0], "deck/plank", { under: true });
  kit.quad([a[0] - 0.1, front - 0.3, eaves - 0.1], [b[0] + 0.1, front - 0.3, eaves - 0.1], [b[0] + 0.1, a[1], eaves + 0.3], [a[0] - 0.1, a[1], eaves + 0.3], "roof/shingle");
  kit.quad([a[0] - 0.1, a[1], eaves - 0.16], [b[0] + 0.1, a[1], eaves - 0.16], [b[0] + 0.1, front - 0.3, eaves - 0.16], [a[0] - 0.1, front - 0.3, eaves - 0.16], "boards/brown");
  kit.box([a[0] - 0.1, front - 0.3, eaves - 0.3], [b[0] + 0.1, front - 0.2, eaves - 0.08], "plain/brown", { under: true });
  for (const u of posts) {
    kit.post([u, front], -0.75, eaves - 0.2, 0.17, "plain/tan");
    kit.fine(() => {
      for (const k of [-1, 1]) if (u + k > a[0] && u + k < b[0]) {
        let was = [u + k * 0.08, front, eaves - 1.15];
        for (let i = 1; i < 6; i++) { const t = (i * Math.PI) / 10, now = [u + k * (0.08 + 0.95 * (1 - Math.cos(t))), front, eaves - 1.15 + 0.85 * Math.sin(t)]; kit.beam(was, now, 0.08, 0.16, "plain/white", { ends: false }); was = now; }
      }
    });
  }
  // The tall white pole that stands before the south-west corner.
  kit.cylinder([a[0] - 0.35, front - 0.2], -0.8, 7.6, 0.13, 0.11, { sides: 7, skin: "plain/white" });
});

register("main-street-shops-1887", (kit, record, { q }) => {
  // PS0086, 119 to 125 Main. The front looks north, so CC sees the west gable and the roof.
  onDeck(kit, 0.75);
  const { w, d } = q, high = record.wall, rise = record.rise, paint = record.paint ?? "buff", [a, b, c, e] = ring(q), f = wood(kit, paint);
  // The show windows of the front are a guess after the shops on the map.
  kit.wall(a, b, high, { ...f, ground: "shop", storeys: 1, first: high, lit: 0.4 });
  kit.wall(b, c, high, f, { gable: rise });
  kit.wall(c, e, high, f);
  kit.wall(e, a, high, f, { gable: rise });
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "u", over: 0.35, ends: [0.3, 0.3], trim: "brown", deep: 0.14 });
  kit.fine(() => {
    const p = kit.onWall(b, c);
    kit.bar(p, 1.5, 5.0, 3.02, 3.2, 0.3, "plain/brown");
    // A pair of doors with glass, behind which goods hang.
    for (const x of [1.9, 3.18]) door(kit, p, x, x + 1.22, 2.95, { leaf: "plain/brown", trim: "plain/brown", glass: 2.2 });
    sash(kit, p, 5.4, 6.3, 3.55, 5.1, { trim: "plain/brown" });
    kit.bar(p, 8.05, 9.0, 0.45, 1.75, 0.05, "plain/black");
    kit.quad(p(8.05, 0.45, 0.07), p(8.05, 0.45, 0.6), p(8.05, 1.75, 0.6), p(8.05, 1.75, 0.07), "boards/canvas");
    sash(kit, p, 9.95, 10.75, 1.15, 2.25, { trim: "plain/brown", up: 2 });
    kit.bar(p, d - 0.35, d + 0.05, 0, high - 0.1, 0.12, "plain/white");
  });
  for (const u of [-6, 3.5]) kit.chimney([u, 0.4], high + rise - 0.4, high + rise + 0.95, { wide: 0.5, deep: 0.5 });
});

register("union-livery-1887", (kit, record, { q }) => {
  // PS0339. The street front is the east end on the alley; CC sees the west gable over the
  // water and the south side. u runs north, v west.
  onDeck(kit, 0.75);
  const { w, d } = q, high = record.wall, rise = record.rise, [a, b, c, e] = ring(q), dark = boards(kit, "weathered"), pale = boards(kit, "canvas");
  const inner = -d / 2, south = kit.onWall(e, a), west = kit.onWall(c, e), l = d;
  kit.wall(a, b, high, dark, { gable: rise });
  kit.wall(b, c, high, dark);
  kit.wall(c, e, high, dark, { gable: rise });
  kit.wall(e, a, high, pale);
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "v", over: 0.3, ends: [0.1, 0.25], trim: "brown", deep: 0.12 });
  battens(kit, c, e, slope(w, high, rise), { every: 0.36, free: [[2.05, 6.2, 0.85, 3.05], [4.6, 6.15, 4.75, 6.95], [6.6, 9.5, 2.1, 3.2]] });
  battens(kit, e, a, () => high - 0.05, { every: 0.36, skin: "plain/white", free: [2.45, 7.1, 11.75, 16.4].map((x) => [x - 0.5, x + 0.5, 3.3, 4.45]) });
  kit.fine(() => {
    // The loft door stands open, with one light leaf swung back to the north.
    kit.bar(west, 4.65, 6.15, 4.8, 6.9, 0.04, "plain/black");
    kit.bar(west, 2.15, 4.6, 4.8, 6.9, 0.13, "boards/canvas");
    for (const [x0, y0, x1, y1] of [[2.2, 6.6, 4.5, 4.95]]) kit.beam(west(x0, y0, 0.17), west(x1, y1, 0.17), 0.05, 0.1, "plain/weathered", { ends: false });
    for (const y of [4.8, 6.75]) kit.bar(west, 2.15, 4.6, y, y + 0.14, 0.18, "plain/canvas");
    kit.bar(west, 5.2, 6.0, 7.75, 7.98, 0.06, "plain/white");
    // The torn end of a painted sign, whose words cannot be read.
    kit.bar(west, 0.35, 2.05, 4.1, 5.0, 0.06, "boards/grey");
    // Doors at the head of the incline.
    kit.bar(west, 2.05, 6.25, 0.88, 3.05, 0.03, "plain/black");
    kit.bar(west, 2.05, 3.75, 0.95, 3.0, 0.1, "boards/canvas");
    kit.bar(west, 4.55, 6.25, 0.95, 3.0, 0.1, "boards/canvas");
    kit.bar(west, 6.65, 9.45, 2.12, 3.18, 0.09, "plain/black");
    for (const x of [2.45, 7.1, 11.75, 16.4]) sash(kit, south, x - 0.42, x + 0.42, 3.42, 4.3, { trim: "plain/canvas", across: 2, up: 3 });
  });
  painted(kit, "REAL ESTATE", [c[0] - 6.8, d / 2 + 0.12], [c[0] - 9.3, d / 2 + 0.12], 2.5, 0.32, { ink: "tan" });
  // The lower half towards the alley, with a boarded head over its south door.
  const low = [a[0], inner - 13.8, b[0] + 0.4, inner], z = 4.95, top = 3.55, lowp = corners(low);
  kit.wall(lowp[0], lowp[1], z, dark, { gable: top });
  kit.wall(lowp[1], lowp[2], z, dark);
  kit.wall(lowp[3], lowp[0], z, pale);
  kit.gable(low, z, top, { along: "v", over: 0.3, ends: [0.25, 0], trim: "brown", deep: 0.12 });
  kit.box([a[0] - 0.05, inner - 0.6, z - 0.3], [a[0] + 2.6, inner + 2.9, 7.0], "boards/weathered", { top: false });
  kit.box([a[0] - 0.35, inner - 0.75, 7.0], [a[0] + 2.7, inner + 3, 7.18], "boards/brown", { under: true });
  // A small box, the wash room under its own slope, and the low white row with the harness
  // room and the office, all against the south side.
  const s = a[0], shed = (v0, v1, out, h0, h1, skin, more = {}) => {
    const r = [s - out, v0, s, v1], p = corners(r), g = boards(kit, skin), k = boards(kit, more.end ?? skin);
    // Low side at u = s - out.
    kit.wall(p[3], p[0], h0, g);
    for (const [i, j, lift] of [[0, 1, [[out, h1], [0, h0]]], [2, 3, [[out, h0], [0, h1]]]]) kit.wall(p[i], p[j], h0, k, { top: lift });
    kit.plane([[s - out - 0.25, v1 + 0.12, h0 - 0.05], [s - out - 0.25, v0 - 0.12, h0 - 0.05], [s, v0 - 0.12, h1 + 0.03], [s, v1 + 0.12, h1 + 0.03]], "roof/" + (more.roof ?? "weathered"));
    return kit.onWall(p[3], p[0]);
  };
  const at = (plat) => -(plat + 68.335);
  shed(at(-63.8), at(-65.1) + 0.2, 1.6, 2.95, 3.45, "weathered");
  const wash = shed(at(-57.9), at(-63.8), 4.6, 3.45, 4.65, "canvas", { end: "weathered" });
  const row = shed(at(-42.6), at(-55.8), 4.4, 3.5, 4.75, "white", { end: "weathered", roof: "shingle" });
  kit.fine(() => {
    kit.bar(wash, 2.75, 3.1, 1.95, 2.55, 0.05, "plain/black");
    const p = kit.onWall([s, at(-63.8)], [s - 4.6, at(-63.8)]);
    kit.bar(p, 1.7, 2.8, 2.15, 3.1, 0.05, "plain/black");
    for (const x of [2.6, 5.3, 8.5, 10.6]) for (const y of [1.55, 2.6]) sash(kit, row, x - 0.4, x + 0.4, y, y + 0.72, { trim: "plain/white", up: 2 });
    for (const x of [4.2, 7.9]) kit.bar(row, x - 0.8, x + 0.8, 0.45, 0.72, 0.35, "plain/brown");
    kit.cylinder([s - 2.6, at(-49.2)], 3.9, 5.9, 0.16, 0.16, { sides: 8, skin: "plain/canvas" });
  });
  // The incline from Main Street and the platform before the west doors, with a white rail.
  const f = d / 2, landing = 0.85, foot = -0.62;
  kit.box([-1.6, f, landing - 0.18], [w / 2 - 1.9, f + 3.1, landing], "deck/plank", { under: true });
  const run = [[w / 2 - 1.9, landing], [w / 2 + 12.5, foot]];
  kit.quad([run[1][0], f + 0.15, run[1][1]], [run[1][0], f + 3.1, run[1][1]], [run[0][0], f + 3.1, run[0][1]], [run[0][0], f + 0.15, run[0][1]], "deck/plank");
  kit.quad([run[1][0], f + 3.1, foot - 0.2], [run[0][0], f + 3.1, landing - 0.2], [run[0][0], f + 3.1, landing], [run[1][0], f + 3.1, foot + 0.02], "plain/weathered");
  for (const u of [-1.4, 1.2]) for (const v of [f + 0.4, f + 2.9]) kit.post([u, v], -4, landing - 0.1, 0.24, "timber/pile");
  const rail = [[-1.6, landing], ...run];
  kit.fine(() => {
    for (let i = 1; i < 3; i++) for (const y of [1.0, 0.5]) kit.beam([rail[i - 1][0], f + 3.05, rail[i - 1][1] + y], [rail[i][0], f + 3.05, rail[i][1] + y], 0.07, 0.13, "plain/canvas");
    for (let u = -1.55; u < run[1][0]; u += 2.3) { const k = Math.max(0, (u - run[0][0]) / (run[1][0] - run[0][0])), y = landing + (foot - landing) * k; kit.box([u, f + 2.98, y - 0.05], [u + 0.1, f + 3.1, y + 1.05], "plain/canvas"); }
  });
});

register("new-england-hotel-1888", (kit, record, { q }) => {
  // VK0001. The front looks east to Commercial Street. CC has the back over the alley and the
  // long south side; MOHAI 6050 has the front and the south side in July 1888.
  const { w, d } = q, paint = "white", rear = "buff", [a, b, c, e] = ring(q), high = record.wall, back = high + 1.6;
  const f = wood(kit, paint, { storeys: 3, first: 4.3, window: "none", foot: "boards" }), g = wood(kit, rear);
  const south = kit.onWall(e, a), front = kit.onWall(a, b), west = kit.onWall(c, e);
  kit.wall(a, b, high, { ...f, ground: "shop", lit: 0.5 });
  kit.wall(b, c, high, g);
  kit.wall(c, e, back, g);
  kit.wall(e, a, high, f);
  // The back stands up over the roof with a cornice of its own.
  const v1 = d / 2 - 0.18;
  kit.quad([e[0], v1, high - 0.3], [c[0], v1, high - 0.3], [c[0], v1, back], [e[0], v1, back], "boards/weathered");
  for (const u of [e[0], c[0]]) for (const k of [0, 1]) { const p = [[u, d / 2, high - 0.2], [u, v1, high - 0.2], [u, v1, back], [u, d / 2, back]]; kit.plane(k ? p.reverse() : p, "clapboard/" + rear); }
  kit.box([e[0] - 0.3, v1 - 0.05, back - 0.05], [c[0] + 0.3, d / 2 + 0.55, back + 0.12], "plain/brown", { under: true });
  kit.box([e[0] - 0.1, d / 2, back - 0.75], [c[0] + 0.1, d / 2 + 0.22, back - 0.05], "plain/brown", { under: true });
  kit.gable([a[0], a[1], c[0], v1], high, 1.15, { along: "v", over: 0.02, ends: [0, 0], skin: "tinroof/tar", trim: "brown" });
  kit.plane([[...a, high], [...b, high], [0, a[1], high + 1.15]], "clapboard/" + paint);
  kit.cornice([[...e], [...a], [...b], [...c]].map(([u, v]) => [u, v]), high, { high: 0.75, out: 0.6, skin: "brown", style: "bracket", every: 2.1, closed: false });
  // The point in the middle of the front.
  kit.fine(() => kit.pediment([-2.6, a[1] - 0.35], [2.6, a[1] - 0.35], high, 1.3, { out: 0.15, skin: "brown" }));
  painted(kit, "NEW ENGLAND HOTEL", [c[0] - 0.9, d / 2 + 0.05], [e[0] + 1.0, d / 2 + 0.05], back - 2.05, 1.0, { ink: "brown" });
  kit.chimney([5.5, d / 2 - 1.2], high, back + 1.5, { wide: 0.65, deep: 0.65 });
  for (const [u, v] of [[-6.5, 9], [-6.5, 1.5], [-6.5, -8], [5, -4]]) kit.chimney([u, v], high, high + 1.9, { wide: 0.55, deep: 0.55 });
  const from = (plat) => plat + 38.04;
  for (const x of [-36.77, -33.58, -30.68, -27.97, -25.35, -22.68, -17.97, -15.19, -12.63, -7.25, -4.98].map(from)) pane(kit, south, x, 8.95, 10.65, 0.84, "plain/white");
  for (const [x, y0, y1, wide] of [[1.9, 9.35, 11.25, 0.85], [5.9, 9.4, 11.3, 0.85], [11.4, 8.2, 10.0, 0.95], [15.8, 8.8, 10.2, 0.9], [4.2, 9.4, 11.45, 0.95], [8.6, 8.2, 11.7, 1.35], [13.7, 8.2, 10.4, 0.95]]) pane(kit, west, x, y0, y1, wide, "plain/canvas");
  kit.fine(() => {
    for (const x of [-36.77, -33.58, -30.68, -27.97, -25.35, -22.68, -17.97, -15.19, -12.63, -7.25, -4.98].map(from)) sash(kit, south, x - 0.42, x + 0.42, 8.95, 10.65, { trim: "plain/white" });
    // The row below is hidden by the stable. It follows the top floor.
    for (const x of [1.4, 4.6, 7.6, 10.3, 13, 15.6, 20.3, 23, 25.6, 31, 33.2]) sash(kit, south, x - 0.42, x + 0.42, 5.3, 7.1, { trim: "plain/white" });
    for (let i = 0; i < 5; i++) for (const y of [5.2, 8.9]) (y < 6 && i === 2 ? door(kit, (x, h, o) => front(x, h + 4.55, o), 8.75, 9.77, 2.3, { glass: 1.4 }) : sash(kit, front, 2.1 + i * 3.58 - 0.45, 2.1 + i * 3.58 + 0.45, y, y + 1.75, { trim: "plain/white" }));
    // The back: windows, and doors to the outside stairs.
    for (const [x, y0, y1, wide] of [[1.9, 9.35, 11.25, 0.85], [5.9, 9.4, 11.3, 0.85], [11.4, 8.2, 10.0, 0.95], [15.8, 8.8, 10.2, 0.9]]) sash(kit, west, x - wide / 2, x + wide / 2, y0, y1, { trim: "plain/canvas" });
    for (const [x, y0, y1, wide] of [[4.2, 9.4, 11.45, 0.95], [8.6, 8.2, 11.7, 1.35], [13.7, 8.2, 10.4, 0.95]]) door(kit, (h, y, o) => west(h, y + y0, o), x - wide / 2, x + wide / 2, y1 - y0, { leaf: "boards/brown", trim: "plain/canvas" });
  });
  // The gallery and the stairs down to the alley.
  const deck = (x0, x1, y, out = 1.5) => {
    const [l, r] = [c[0] - x1, c[0] - x0];
    kit.box([l, d / 2, y - 0.15], [r, d / 2 + out, y], "deck/plank", { under: true });
    kit.fine(() => { for (const h of [0.5, 1]) kit.beam([l, d / 2 + out, y + h], [r, d / 2 + out, y + h], 0.06, 0.09, "plain/weathered"); });
    for (let u = l; u <= r + 0.01; u += (r - l) / Math.max(1, Math.round((r - l) / 2.4))) kit.post([u, d / 2 + out - 0.08], kit.ground(u, d / 2 + out) - 0.2, y + 1, 0.13, "timber/weathered");
  };
  const flight = (x0, y0, x1, y1, out) => {
    const n = Math.round(Math.abs(y0 - y1) / 0.2), u = (x) => c[0] - x;
    kit.fine(() => { for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n, y = y0 + ((y1 - y0) * (i + 1)) / n, [l, r] = [u(x), u(x + (x1 - x0) / n)].sort((p, q) => p - q); kit.box([l, d / 2 + out - 1.1, y - 0.05], [r + 0.03, d / 2 + out, y], "plank", { under: true }); } });
    kit.beam([u(x0), d / 2 + out, y0 - 0.1], [u(x1), d / 2 + out, y1 - 0.1], 0.07, 0.26, "timber/weathered");
    kit.fine(() => kit.beam([u(x0), d / 2 + out, y0 + 0.95], [u(x1), d / 2 + out, y1 + 0.95], 0.06, 0.09, "plain/weathered"));
  };
  deck(1.2, 6.7, 9.35);
  flight(6.7, 9.35, 8.6, 8.15, 1.5);
  deck(8.6, 14.6, 8.15);
  flight(14.6, 8.15, 18.4, 4.3, 1.5);
  flight(1.2, 9.35, -0.6, 7.6, 1.5);
  // The balcony over the walk of Commercial Street.
  const out = a[1] - 3.4;
  kit.box([a[0], out, 4.12], [b[0], a[1], 4.3], "deck/plank", { under: true });
  for (let i = 0; i < 5; i++) kit.post([a[0] + 0.2 + (i * (w - 0.4)) / 4, out + 0.1], kit.ground(a[0] + i * 4, out) - 0.2, 4.15, 0.17, "plain/brown");
  kit.rail([a[0], out + 0.06], [b[0], out + 0.06], 4.3, { high: 1, pattern: "spindles", skin: "brown" });
});

register("washington-warehouse-1887", (kit, record, { q }) => {
  // PS0089. A long store of upright boards. CC sees its south side and the roof.
  onDeck(kit);
  const { w, d } = q, high = record.wall, rise = record.rise, [a, b, c, e] = ring(q), f = boards(kit, "weathered");
  hall(kit, { size: [w, d], high, rise, along: "u", facade: f, trim: "weathered", over: 0.35, skin: "roof/weathered" });
  const p = kit.onWall(a, b);
  for (const [x, y0, y1] of [[6.1, 4.9, 6.45], [17.1, 4.9, 6.5], [18.6, 2.45, 4.0]]) pane(kit, p, x, y0, y1, 0.72, "plain/canvas");
  kit.fine(() => {
    for (const [x, y0, y1] of [[6.1, 4.9, 6.45], [17.1, 4.9, 6.5], [18.6, 2.45, 4.0]]) sash(kit, p, x - 0.36, x + 0.36, y0, y1, { trim: "plain/canvas" });
    // A door that was boarded up, and leaves its outline.
    kit.bar(p, 8.35, 10.45, 3.33, 3.45, 0.04, "plain/brown");
    kit.bar(p, 10.33, 10.45, 0.2, 3.33, 0.04, "plain/brown");
  });
  gap(kit, b, c, d / 2, { wide: 3, high: 3.2 });
});

register("wharf-derrick-1887", (kit, record) => {
  // VK0002. The raised hoist on the wharf before the coal dock, with the rails, kerbs and
  // stairs of that wharf. u runs east, v north, both from the foot of the mast.
  onDeck(kit, 0);
  const old = "timber/weathered", pale = "timber/tan", mast = 9.8, base = -0.35, head = -0.65;
  for (const v of [-0.11, 0.11]) kit.beam([base, v, 0], [head, v, mast], 0.2, 0.2, v < 0 ? pale : old);
  const foot = [-2.75, 2.8], leg = [-0.8, 0.1];
  for (const k of [-0.36, 0.36]) kit.beam([foot[0] + k * 0.7, foot[1] + k * 0.7, 0], [leg[0], leg[1] + k * 0.4, mast - 0.25], 0.16, 0.24, pale);
  kit.fine(() => {
    // Rungs between the two timbers of the leg.
    for (let i = 1; i < 14; i++) { const t = i / 15, q = (k) => [foot[0] + k * 0.7 + (leg[0] - foot[0] - k * 0.7) * t, foot[1] + k * 0.7 + (leg[1] + k * 0.4 - foot[1] - k * 0.7) * t, (mast - 0.25) * t]; kit.beam(q(-0.36), q(0.36), 0.06, 0.09, old); }
    kit.cylinder([head, 0], mast - 0.4, mast - 0.25, 0.22, 0.22, { sides: 10, skin: "plain/iron" });
  });
  for (const [z, share] of [[5.75, 0.6], [2.75, 0.27]]) kit.beam([foot[0] * (1 - share) + leg[0] * share - 0.1, foot[1] * (1 - share), z], [-0.25, 0, z], 0.2, 0.28, pale);
  kit.box([head - 0.16, -0.3, mast - 0.03], [head + 0.16, 0.3, mast + 0.15], "timber/brown", { under: true });
  // Sills on the deck, and a loose spar that leans against the head.
  kit.beam([-4.1, 3.6, 0.2], [0.4, 0.75, 0.2], 0.42, 0.4, pale);
  kit.beam([-0.6, -0.9, 0.17], [0.55, 1.1, 0.17], 0.36, 0.34, old);
  kit.beam([-1.5, -0.45, 0], [-0.75, 0.2, 9.1], 0.1, 0.1, "timber/canvas");
  kit.beam([-3.4, 1.2, 0.1], [-2.6, 1.7, 0.1], 0.2, 0.2, pale);
  kit.fine(() => { kit.beam([-1.05, 0.2, 0.75], [0.05, 0.9, 0.75], 0.3, 0.3, old); });
  // Kerbs, and the rails at both edges. Some of the boards are gone.
  const W = -9.95, E = 0.05, n = 5.9, s = -28;
  for (const u of [W, E]) kit.box([u - 0.14, s, 0], [u + 0.14, u === W ? n : u + n - 7.2, 0.28], old);
  kit.beam([E - 0.55, -12, 0.12], [E - 0.45, -19.6, 0.12], 0.24, 0.24, old);
  const west = [4.95, 2.8, 0.75, -1.25, -3.15, -5.15, -7.35, -8.95, -11, -13, -15.45, -17.95, -23.05, -25];
  for (const v of west) kit.box([W - 0.18, v - 0.08, -0.45], [W - 0.04, v + 0.08, 1.12], pale);
  const east = [-0.9, -3.45, -5.8, -8.2, -10.6, -13.3, -17.65, -19.95, -22.85, -25.6, -28];
  for (const v of east) kit.box([E + 0.15, v - 0.08, -0.4], [E + 0.29, v + 0.08, 0.95], pale);
  const board = (u, v0, v1, z, high = 0.17) => kit.box([u - 0.035, v1, z], [u + 0.035, v0, z + high], old, { under: true });
  kit.fine(() => {
    board(W - 0.01, 5.6, -8.95, 1.0, 0.1);
    for (const [v0, v1] of [[-1.25, -13], [-15.2, -22.9]]) board(W, v0, v1, 0.52, 0.2);
    kit.beam([W - 0.1, -23.05, 1.1], [W - 0.1, -28, 1.05], 0.08, 0.12, old);
    board(W, -25, -28, 0.5, 0.2);
    // The loose top rail hangs from its post.
    kit.beam([W + 0.9, -24.1, 1.35], [W - 0.4, -19.2, 0.1], 0.07, 0.13, old);
    board(E + 0.12, -0.7, -28, 0.84, 0.1);
    for (const [v0, v1] of [[-0.7, -13.3], [-20, -28]]) board(E + 0.12, v0, v1, 0.4, 0.18);
    kit.bar(kit.onWall([E + 0.05, -8.8], [E + 0.05, -9.6]), 0, 0.8, 0.4, 0.64, 0.03, "plain/white");
  });
  // Steps with a rail go down to the track at the north-east corner.
  for (let i = 0; i < 5; i++) kit.box([0.3 + i * 0.42, 0.5, -0.2 * (i + 1) - 0.08], [0.76 + i * 0.42, 2.0, -0.2 * (i + 1)], "plank", { under: true });
  kit.fine(() => { for (const v of [0.5, 2.0]) { kit.beam([0.2, v, 0.95], [2.5, v, -0.1], 0.07, 0.12, old); for (const u of [0.3, 1.4, 2.45]) kit.box([u - 0.05, v - 0.05, -1.3], [u + 0.05, v + 0.05, 1.0 - (u * 1.05) / 2.3], pale); } });
  // Caps of the bents show their ends beyond the west edge.
  for (const v of [2.9, 0.1, -2.7, -5.5, -8.3, -11.1, -13.9, -16.7]) kit.box([W - 0.75, v - 0.18, -0.95], [W + 0.4, v + 0.18, -0.55], pale, { under: true });
});

register("dock-fence-1887", (kit, record, { q }) => {
  // VK0003. The boarded rail along the track before the City Dock, the piles that lean and
  // stand by themselves in the water, and the stones of the shore under the trestle.
  // u runs east, v north, from the west end of the fence. The floor is the planking of the track.
  onDeck(kit, 0);
  const l = 14.6, posts = [0.05, 2.75, 5.5, 8, 10.6, 12.4, 14.5];
  kit.box([0, 0, 0.02], [l, 0.05, 0.3], "boards/canvas", { under: true });
  kit.box([0, 0, 0.36], [l, 0.05, 0.98], "boards/canvas", { under: true });
  for (const u of posts) kit.box([u - 0.07, -0.14, -0.3], [u + 0.07, 0.0, 1.05], "plain/tan");
  // The kerb of two timbers along the edge of the dock, which goes on where the fence ends.
  const edge = [[l, 0], [19.1, 0], [27.1, -1.2], [34.1, -2.7], [41.4, -5.4], [53.1, -11.1], [62.1, -17.9]], deck = (i) => 0.62 + Math.min(i, 4) * 0.03;
  for (let i = 1; i < edge.length; i++) {
    const [p, q] = [edge[i - 1], edge[i]];
    for (const [y, high] of [[0.17, 0.33], [-0.2, 0.3]]) kit.beam([...p, deck(i - 1) + y], [...q, deck(i) + y], 0.28, high, "timber/canvas");
  }
  // The white stringer at the outer edge of the planked track.
  kit.box([-0.5, -4.75, -0.34], [l, -4.45, 0.02], "timber/canvas", { under: true });
  const water = -54.65 - kit.oz;
  for (const [u, v, top] of [[17.5, -3.2, -0.75], [19.6, -2.6, -0.7], [13.6, -3.4, -0.9], [22.4, -0.8, -0.5], [25.5, 1.2, -0.4], [11.2, -1.6, -0.9]]) kit.cylinder([u, v], water - 1.5, top, 0.2, 0.18, { sides: 8, skin: "timber/pile" });
  kit.beam([5.75, -5.1, water - 0.5], [6.5, -5.0, 0.35], 0.32, 0.32, "timber/tan");
  // Broken stone under the bents, higher towards the town. The top of each heap in metres over the water.
  const heap = (u0, u1, v0, v1, top, seed) => {
    const m = 13, n = 8, rough = (i, j) => { const x = Math.sin(i * 12.9 + j * 78.2 + seed) * 437.5; return x - Math.floor(x); };
    const at = (i, j) => { const x = i / m, y = j / n, h = Math.min(1, x * 3.2) * Math.min(1, (1 - x) * 5 + 0.3) * Math.min(1, 1.5 * y); return [u0 + (u1 - u0) * x, v0 + (v1 - v0) * y, water - 0.25 + (top + 0.25) * h * (0.75 + 0.5 * rough(i, j))]; };
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) kit.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), rough(j, i) > 0.5 ? "plain/tan" : "plain/weathered");
    kit.fine(() => { for (let i = 1; i < m; i++) for (let j = 1; j < n; j++) { const [u, v, z] = at(i + rough(i, j) - 0.5, j), s = 0.12 + 0.25 * rough(j, i + 3); kit.box([u - s, v - s * 0.8, z - s], [u + s, v + s * 0.8, z + s * 0.7], rough(i, j) > 0.6 ? "plain/canvas" : "plain/tan"); } });
  };
  heap(23.5, 35, -8, 1, 0.9, 1);
  heap(30, 46, -14.5, -1, 1.4, 2);
  heap(38, 58, -21, -5, 1.9, 3);
  kit.beam([25.5, -4.2, water + 0.35], [30.8, -3.4, water + 0.75], 0.42, 0.42, "timber/tan");
});

register("main-street-billboard-1887", (kit, record, { q }) => {
  // PS0083 and what joins it: a dark board fence, a low shed hung with bills, and a long white
  // hoarding whose bills cannot be read. u runs east, v north; the shed is the main block.
  onDeck(kit);
  const { w, d } = q, [a, b, c, e] = ring(q), high = record.wall, dark = boards(kit, "weathered");
  for (const [g, h] of [[a, b], [b, c], [c, e], [e, a]]) kit.wall(g, h, high, dark);
  kit.lean([a[0], a[1], c[0], c[1]], high, high + 0.45, { up: "back", over: 0.25, trim: "brown", skin: "roof/shingle" });
  const p = kit.onWall(a, b);
  kit.fine(() => {
    for (const [x, wide, skin] of [[0.25, 0.85, "plain/tan"], [1.2, 0.75, "plain/canvas"], [2.05, 0.9, "plain/brown"], [3.05, 0.55, "plain/canvas"], [3.65, 0.6, "plain/tan"]]) if (x + wide < w) kit.bar(p, x, x + wide, 0.35, 2.15, 0.04, skin);
  });
  // The hoarding, 7 m long, runs on to the corner of the hotel.
  const s = [b[0] + 0.1, a[1] - 0.7], t = [s[0] + 7.1, s[1] - 0.6], r = kit.onWall(s, t);
  kit.wall(s, t, 2.9, boards(kit, "canvas"));
  kit.wall(t, s, 2.9, dark);
  kit.fine(() => {
    for (const [x, wide, y, tall, skin] of [[0.7, 0.8, 0.9, 1, "plain/weathered"], [1.9, 3.1, 0.35, 2.2, "plain/tan"], [5.25, 1.5, 0.3, 2.3, "plain/white"]]) kit.bar(r, x, x + wide, y, y + tall, 0.03, skin);
    for (const x of [1.4, 3.6, 5.8]) kit.beam(r(x, 0, -1.2), r(x, 2.6, -0.05), 0.09, 0.09, "timber/weathered");
  });
  kit.wall([t[0] + 0.15, t[1] + 1.2], [t[0] + 3.2, t[1] + 3.6], 2.6, boards(kit, "canvas"));
  // The dark fence toward the depot.
  const m = [e[0] - 0.1, a[1] + 0.4], k = [m[0] - 2.6, m[1] + 1.9];
  kit.wall(k, m, 2.95, dark);
  kit.wall(m, k, 2.95, dark);
});

register("brunswick-range-1887", (kit, record, { q }) => {
  // VK0005. A light house of two floors behind the depot, with its gable to the south, and a
  // lean-to before it. CC alone shows it.
  onDeck(kit);
  const { w, d } = q, high = record.wall, rise = record.rise, f = wood(kit, "canvas"), [a, b, c, e] = hall(kit, { size: [w, d], high, rise, along: "v", facade: f, trim: "canvas", over: 0.4 }).path;
  const p = kit.onWall(a, b), r = kit.onWall(e, a);
  for (const x of [2.0, 4.4]) pane(kit, p, x, 5.6, 7.1, 0.84, "plain/white");
  for (const x of [d - 1.4, d - 4.6, d - 8, d - 11.5]) pane(kit, r, x, 5.6, 7.1, 0.84, "plain/white");
  kit.fine(() => {
    for (const x of [2.0, 4.4]) sash(kit, p, x - 0.42, x + 0.42, 5.6, 7.1, { trim: "plain/white" });
    for (const x of [d - 1.4, d - 4.6, d - 8, d - 11.5]) sash(kit, r, x - 0.42, x + 0.42, 5.6, 7.1, { trim: "plain/white" });
  });
  // The lean-to has light boards to the south and a dark west end.
  const l = [a[0] - 2.6, a[1] - 3.5, a[0] + 5, a[1]], g = corners(l), h0 = 3.75, h1 = 6.1;
  kit.wall(g[0], g[1], h0, wood(kit, "canvas"));
  kit.wall(g[1], g[2], h0, boards(kit, "weathered"), { top: [[3.5, h1], [0, h0]] });
  kit.wall(g[3], g[0], h0, boards(kit, "weathered"), { top: [[3.5, h0], [0, h1]] });
  kit.lean(l, h0, h1, { up: "back", over: 0.15, trim: "weathered", skin: "roof/weathered" });
});

register("marshall-block-1888", (kit, record, { q }) => {
  // PS0145. Front to Commercial Street, a guess. CC has the back and the south side over the
  // roofs of Main Street: a painted sign, a plain cornice and small windows under the roof.
  const { w, d } = q, high = record.wall, [a, b, c, e] = ring(q), f = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", storeys: 2, first: 5.4, bays: 6, window: "arch", lit: 0.4 }), plain = kit.facade({ on: "brick", paint: "brick", trim: "brick", storeys: 2, first: 5.4, bays: 0 });
  kit.wall(a, b, high, { ...f, ground: "shop" });
  kit.wall(b, c, high, { ...plain, paint: "white" }); // CO, from the north
  for (const [g, h] of [[c, e], [e, a]]) kit.wall(g, h, high, plain);
  kit.flat([a, b, c, e], high - 0.5, "tarroof/tar");
  kit.parapet([a, b, c, e], high - 0.5, 0.5, "brick/brick", { cap: "brown", thick: 0.3 });
  kit.cornice([a, b], high, { high: 0.9, out: 0.5, skin: "sandstone", closed: false });
  const back = d / 2 + 0.05, south = kit.onWall(e, a), dark = kit.onWall(c, e);
  kit.bar(dark, 0.3, w - 0.2, high - 3.1, high - 0.6, 0.03, "plain/brown");
  painted(kit, "SAN FRANCISCO STORE", [c[0] - 0.5, back], [e[0] + 0.4, back], high - 1.85, 0.95, { ink: "canvas" });
  painted(kit, "DRY GOODS", [c[0] - 0.5, back], [c[0] - 9.2, back], high - 3.05, 0.95, { ink: "canvas" });
  kit.fine(() => {
    for (const x of [16, 21, 26, 29.5]) kit.bar(south, x - 0.5, x + 0.5, high - 2.1, high - 1.1, 0.05, "plain/black");
    for (const x of [10.6, 17.8, 29.0]) kit.bar(south, x - 0.2, x + 0.2, high - 2.6, high - 0.4, 0.12, "brick/brick");
    kit.bar(south, 0.1, 6.3, high - 4.6, high - 0.7, 0.03, "plain/canvas");
  });
});

register("switch-stand-1887", (kit, record) => {
  // VK0006. A post beside the points with a white target, turned to the wharf.
  const h = record.wall;
  kit.box([-0.45, -0.3, 0], [0.45, 0.3, 0.16], "plain/weathered");
  kit.post([0, 0], 0.1, h - 0.25, 0.1, "plain/iron");
  kit.box([-0.28, -0.03, h - 0.55], [0.28, 0.03, h], "plain/white");
  kit.fine(() => kit.beam([0, 0, 0.7], [0.55, 0, 0.3], 0.05, 0.05, "plain/iron"));
});

register("brunswick-roof-1879", (kit, record, { q }) => {
  // VK0007. A low hip with a long lantern, on top of S127 of the town of 1878.
  const { w, d } = q, foot = corners([-w / 2, -d / 2, w / 2, d / 2]), lamp = corners([-3.6, -2.4, 3.6, 2.4]), z0 = 0.4, z1 = 4.0, z2 = 4.85;
  const skin = "roof/weathered", low = kit.facade({ on: "plain", paint: "weathered", bays: 0 });
  kit.walls(foot, z0 + 0.6, low, { from: -0.6 });
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    kit.quad([...foot[i], z0], [...foot[j], z0], [...lamp[j], z1], [...lamp[i], z1], skin);
  }
  kit.walls(lamp, z2 - z1, kit.facade({ on: "plain", paint: "canvas", bays: 0 }), { from: z1 });
  // The roof of the lantern, a little wider than its walls.
  const eave = corners([-3.9, -2.7, 3.9, 2.7]), ridge = [[-2.4, 0, z2 + 0.45], [2.4, 0, z2 + 0.45]], e = eave.map((p) => [...p, z2]);
  kit.quad(e[0], e[1], ridge[1], ridge[0], skin);
  kit.quad(e[2], e[3], ridge[0], ridge[1], skin);
  kit.plane([e[1], e[2], ridge[1]], skin);
  kit.plane([e[3], e[0], ridge[0]], skin);
});
