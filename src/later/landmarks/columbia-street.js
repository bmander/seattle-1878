// Wooden buildings along Columbia Street between Second and Fourth avenues: the building of
// the Seattle Press, the Columbia House, the Eureka House, the Shorey Block, the Atkins
// Block and the shop of O. Cruse & Son.
//
// All are measured on photograph CX, which Warner & Randolph took late in 1890 from the
// Hinckley Block. seattle/fits/fit_columbia.py places its camera by the corners of the
// Sanborn map of 1893. Heights, windows and lettering of the walls that it shows are right to
// about a quarter of a metre. Outlines and storeys are those of the map. Guessed: the walls
// that face east and away from the camera, the shop fronts behind the poles, all colours.
import { register } from "./index.js";
import { corners } from "../build.js";
import { Front } from "./street-front.js";

const WHITE = "clapboard/white";

// A plain wall of clapboards from a to b, with the frame to put things on it.
function side(kit, a, b, high, { paint = "white", trim = "white", foot = "boards", ...more } = {}, options) {
  kit.wall(a, b, high, kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot, ...more }), options);
  return new Front(kit, a, b, { levels: [1, high], skin: "clapboard/" + paint, stone: "plain/" + trim, wood: trim });
}
// A window on the wall with boards round it. n sashes stand side by side.
function sash(f, x0, x1, y0, y1, { n = 1, trim = f.stone, hood = "cap", wood, lit = 0.3, up = 2 } = {}) {
  f.glass((x0 + x1) / 2, y0, x1 - x0, y1 - y0, { out: 0.03, across: n, up, lit, wood: wood ?? f.wood });
  f.kit.fine(() => {
    for (const [l, r] of [[x0 - 0.13, x0], [x1, x1 + 0.13]]) f.bar(l, r, y0, y1, 0.08, trim);
    for (let i = 1; i < n; i++) { const x = x0 + ((x1 - x0) * i) / n; f.bar(x - 0.07, x + 0.07, y0, y1, 0.07, trim); }
    f.bar(x0 - 0.18, x1 + 0.18, y0 - 0.1, y0, 0.14, trim);
    f.bar(x0 - 0.13, x1 + 0.13, y1, y1 + 0.14, 0.08, trim);
    if (hood === "cap") f.bar(x0 - 0.2, x1 + 0.2, y1 + 0.14, y1 + 0.22, 0.2, trim);
    // A small gable over the window, as on the Columbia House.
    if (hood === "gable") f.kit.pediment(f.at(x0 - 0.22, 0.02), f.at(x1 + 0.22, 0.02), y1 + 0.14, 0.18 + (x1 - x0) * 0.16, { out: 0.24, skin: trim.split("/")[1], trim: "brown" });
  });
}
const text = (f, words, x0, x1, z, high, o) => f.kit.letters(words, f.at(x0), f.at(x1), z, high, { out: 0.04, ...o });
const board = (f, words, x0, x1, z, high, o) => f.kit.sign(words, f.at(x0), f.at(x1), z, high, { out: 0.12, ...o });

// ---- The Seattle Press, 214 to 218 Columbia. Its name runs down the corner board of the
// west wall. The cornice on Columbia is deep and dark, the wall under it not white.
register("seattle-press", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path, eave = 9.45, low = 3;
  const look = { paint: "tan", trim: "brown" };
  const f = side(kit, a, b, eave, { ...look, storeys: 3, first: low, ground: "shop", belts: true });
  for (const [x0, x1] of [[0.95, 2.85], [4.65, 6.45], [8.9, 10.75], [13.05, 14.95]]) {
    sash(f, x0, x1, 6.25, 8.35, { n: 2, trim: "plain/brown" });
    sash(f, x0, x1, 3.35, 5.05, { n: 2, trim: "plain/brown" });
  }
  // A narrow bay of windows from floor to floor at the end next to the Columbia House.
  sash(f, 16.15, 17.7, 6.05, 8.5, { n: 2, trim: "plain/brown", hood: "" });
  sash(f, 16.15, 17.7, 3.2, 5.6, { n: 2, trim: "plain/brown", hood: "" });
  const w = side(kit, d, a, eave, look);
  for (const x of [1.6, 6, 10.4]) for (const [y0, y1] of [[6.45, 8.45], [3.1, 5.1]]) sash(w, x, x + 1, y0, y1, { trim: "plain/brown" });
  kit.fine(() => {
    // A pale board over the last window, and the dark strip with the name.
    w.bar(9.9, 11.3, 8.6, 9.4, 0.05, "clapboard/white");
    w.bar(11.4, 12.7, 0, eave, 0.05, "clapboard/barn");
    kit.letters("THE SEATTLE PRESS", w.at(11.75), w.at(12.35), 9.6, 0.6, { ink: "white", board: "barn", out: 0.07, down: 9.2 });
    board(f, "THE SEATTLE PRESS", 4.5, 13, low - 0.62, 0.5);
  });
  side(kit, b, c, eave, look, { relief: false });
  kit.wall(c, d, eave, kit.facade({ on: "clapboard", ...look, storeys: 3, first: low, window: "sash", bays: 5, foot: "boards" }));
  kit.flat(path, eave + 0.35, "tarroof/tar");
  kit.band(path, eave, eave + 0.4, 0.02, "plain/brown", { top: false });
  kit.cornice([d, a, b], eave - 0.55, { high: 0.95, out: 0.8, skin: "brown", every: 1.1, closed: false });
  for (const [x, y] of [[6.9, -0.8], [8.4, -2.9]]) kit.chimney([x - 2.2, y + 2], eave + 0.3, eave + 1.75, { wide: 0.75, deep: 0.65 });
});

// ---- The Columbia House at Third. The north and west walls are bare. The big old letters
// on the west wall have faded, the Seattle below them is newer.
register("columbia-house", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path, eave = 12.3;
  const brown = "plain/brown", hood = { trim: brown, hood: "gable", wood: "brown" };
  const f = side(kit, a, b, eave, { trim: "cream" });
  for (const [y0, y1] of [[8.55, 10.45], [5.25, 7.2], [1.65, 3.65]])
    for (const [x0, x1, n] of [[0.5, 2.0, 2], [4.0, 4.8, 1], [6.75, 8.15, 2], [10.6, 12.0, 2], [15.55, 16.35, 1]]) sash(f, x0, x1, y0, y1, { ...hood, n });
  const w = side(kit, d, a, eave, { trim: "cream" });
  text(w, "COLUMBIA HOUSE", 0.5, 8.9, 10.2, 1.2, { ink: "canvas", board: "white" });
  text(w, "Seattle", 5.2, 7.6, 9.2, 0.75, { ink: "white", board: "canvas" });
  // On Third Avenue a drug shop under the rooms.
  kit.wall(b, c, eave, kit.facade({ on: "clapboard", paint: "white", trim: "brown", storeys: 3, first: 4.4, window: "sash", ground: "shop", bays: 4, corners: true, foot: "boards" }));
  kit.wall(c, d, eave, kit.facade({ on: "clapboard", paint: "white", trim: "brown", storeys: 3, first: 4.4, window: "sash", ground: "same", bays: 5, corners: true, foot: "boards" }));
  board(new Front(kit, b, c, { levels: [1, eave] }), "COLUMBIA HOUSE", 1.5, 7.9, 4.35, 0.5);
  kit.flat(path, eave + 0.45, "tarroof/tar");
  kit.band(path, eave, eave + 0.5, 0.02, brown, { top: false });
  kit.cornice([a, b, c], eave - 0.35, { high: 1, out: 0.75, skin: "brown", every: 0.85, closed: false });
  for (const [x, y] of [[-5.8, 0.2], [3.2, -3.1]]) kit.chimney([x, y], eave + 0.4, eave + 1.95);
});

// ---- The Eureka House. The ground floor is of brick and carries bays of two storeys. The
// top of the side wall falls towards the back, and only two pairs of windows look west.
register("eureka-house", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path, l = 2 * v, brick = 1.6, eave = 8.7, back = 8, K = 12.8;
  const f = new Front(kit, a, b, { levels: [0, 2.35, eave], skin: WHITE, stone: "plain/white", foot: "brick/brick" });
  kit.wall(a, b, 2.35, kit.facade({ on: "brick", paint: "brick", trim: "bottle", ground: "shop", first: 2.35, door: 1, bays: 0, lit: 0.6 }));
  f.rect(0, 2 * u, 2.35, 9.5, WHITE);
  const face = kit.facade({ on: "clapboard", paint: "white", trim: "white", window: "sash", foot: "boards" });
  for (const x of [-u + 2.1, u - 2.1]) kit.bay([x, -v], "front", { wide: 3.4, out: 0.95, from: 2.45, high: eave - 2.5, facade: { ...face, first: 3.15 }, storeys: 2, roof: "flat" });
  for (const y of [2.75, 5.9]) sash(f, 2 * u / 2 - 0.45, 2 * u / 2 + 0.45, y, y + 1.9);
  const slope = [[l, 9.7], [K, 9.2], [0, back]];
  const top = (x) => (x > K ? 9.2 + ((x - K) / (l - K)) * 0.5 : back + (x / K) * 1.2);
  // Seen from outside, each side wall has its high end at the street.
  // Late in 1890 (CX) only the front part stood, 11.5 m deep, before the brick bakery of 1888.
  // The map of 1893 has the house as deep as the lot. The year between is a guess.
  const GREW = 1891.6, x9 = 8.4, y9 = v - x9, end9 = top(x9);
  const w = new Front(kit, d, a, { levels: [1, 9.5], skin: WHITE, stone: "plain/white", wood: "white" });
  const flank = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, foot: "boards" });
  kit.during(0, GREW, () => {
    kit.wall([-u, y9], a, 9.5, flank, { top: [[l - x9, 9.7], [K - x9, 9.2], [0, end9]] });
    kit.wall(b, [u, y9], 9.5, { ...face, bays: 3 }, { top: [[l - x9, end9], [l - K, 9.2], [0, 9.7]] });
    kit.wall([u, y9], [-u, y9], end9, kit.facade({ ...face, storeys: 3, first: 2.6, bays: 3 }));
    // The bakery: brick, one storey on a cellar, with a dark gable roof along the lot.
    kit.block({ at: [-1.6, (y9 + v) / 2], size: [6.6, v - y9], high: 5, facade: kit.facade({ on: "brick", paint: "brick", trim: "brick", storeys: 2, first: 2.6, window: "sash", bays: 3 }), roof: "gable", ridge: "in", rise: 2.5, over: 0.3 });
    kit.chimney([-1.6, y9 + 4.6], 6.8, 8.6, { skin: "plain/canvas" });
  });
  kit.during(GREW, 3000, () => {
    kit.wall(d, a, 9.5, flank, { top: slope });
    kit.wall(b, c, 9.5, face, { top: [[l, back], [l - K, 9.2], [0, 9.7]] });
    kit.wall(c, d, back, kit.facade({ ...face, storeys: 3, first: 2.6, bays: 3 }));
  });
  for (const [x0, x1, y0, y1] of [[9.5, 11.4, 6.3, 8.05], [12.86, 14.77, 4.63, 6.6]]) sash(w, x0, x1, y0, y1, { n: 2, hood: "" });
  // The name in three sizes: the first word rises to the right.
  text(w, "EUREKA", 14.33, 16.5, 8.15, 0.95, { ink: "black", board: "white" });
  text(w, "BAKERY", 16.68, 20.2, 8.0, 1.0, { ink: "black", board: "white" });
  text(w, "AND", 14.9, 15.5, 7.2, 0.45, { ink: "black", board: "white" });
  text(w, "CONFECTIONERY.", 15.62, 20.45, 7.12, 0.66, { ink: "black", board: "white" });
  // Below the bays the wall is of brick.
  w.bar(x9, l, Math.min(-0.3, kit.ground(-u, 0)) - 1.5, brick, 0.03, "brick/brick", { ends: false });
  kit.plane([[-u, -v, 9.2], [u, -v, 9.2], [u, v - K, 8.7], [-u, v - K, 8.7]], "tarroof/tar");
  const low9 = end9 - 0.45;
  kit.plane([[-u, v - K, 8.7], [u, v - K, 8.7], [u, y9, low9], [-u, y9, low9]], "tarroof/tar");
  kit.during(GREW, 3000, () => {
    w.bar(0, x9, Math.min(-0.3, kit.ground(-u, v)) - 1.5, brick, 0.03, "brick/brick", { ends: false });
    kit.plane([[-u, y9, low9], [u, y9, low9], [u, v, 7.6], [-u, v, 7.6]], "tarroof/tar");
  });
  // The backs of the side walls above the roof.
  for (const [s, turn] of [[-1, 1], [1, -1]]) {
    const pts = [[-v, 9.2, 9.7], [v - K, 8.7, 9.2], [y9, low9, end9]];
    for (let i = 1; i < 3; i++) {
      const [p, q] = [pts[i - 1], pts[i]], four = [[s * u, p[0], p[1]], [s * u, q[0], q[1]], [s * u, q[0], q[2]], [s * u, p[0], p[2]]];
      kit.quad(...(turn > 0 ? four : four.reverse()), WHITE);
    }
  }
  kit.cornice([[-u - 0.02, -v + 0.6], a, b, [u + 0.02, -v + 0.6]], eave - 0.15, { high: 0.55, out: 0.7, skin: "white", every: 0.8, closed: false });
  kit.fine(() => {
    f.bar(-0.05, 2 * u + 0.05, 9.42, 9.55, 0.16, "plain/white");
    board(f, "MILLINERY", 7.2, 10.9, 1.85, 0.45, { ink: "black", board: "white", out: 1.0 });
    board(f, "EUREKA HOUSE", 0.6, 5.2, 1.85, 0.45, { ink: "black", board: "white", out: 0.25 });
  });
  for (const [x, y] of [[-3.6, -0.2], [2.5, -2.2]]) kit.chimney([x, y], 8.2, 9.9, { skin: "plain/canvas" });
});

// ---- The Shorey Block on Third. Two box bays, a board along the whole front over the
// cornice, a smaller one in the middle.
register("shorey-block", (kit, record, plan) => {
  // The two wings of the record on the street are one front in the photograph.
  const l = -6.25, r = 5.85, f0 = -10, back = plan.q.d / 2, path = corners([l, f0, r, back]), [a, b, c, d] = path, eave = 9.5, shop = 2.95;
  const f = new Front(kit, a, b, { levels: [0, shop, eave], skin: WHITE, stone: "plain/white", foot: "boards/white" });
  kit.wall(a, b, shop, kit.facade({ on: "clapboard", paint: "white", trim: "brown", ground: "shop", first: shop, door: 1, bays: 0, lit: 0.6, foot: "boards" }));
  f.rect(0, f.l, shop, eave, WHITE);
  for (const y of [3.35, 6.8]) sash(f, 5.15, 6.95, y, y + 2.1, { n: 2 });
  // The bays: square, with two broad windows on each floor and panels under them.
  for (const x of [1.15, 8.3]) {
    const [u0, u1, v1] = [l + x, l + x + 2.5, f0 - 0.75], ring = [[u0, f0], [u0, v1], [u1, v1], [u1, f0]];
    for (let i = 0; i < 3; i++) kit.wall(ring[i], ring[i + 1], eave - 0.1 - 2.4, kit.facade({ on: "plain", paint: "white", trim: "white", bays: 0 }), { from: 2.4, foot: 0, relief: false });
    kit.plane([[u0, f0, 2.4], [u1, f0, 2.4], [u1, v1, 2.4], [u0, v1, 2.4]], "plain/white");
    const b1 = new Front(kit, ring[1], ring[2], { levels: [1, eave], skin: WHITE, stone: "plain/white", wood: "brown" });
    for (const y of [3.3, 6.8]) for (const s of [0.2, 1.33]) b1.glass(s + 0.485, y, 0.97, 2.05, { out: 0.03, lit: 0.35 });
    for (const [p, q] of [[ring[0], ring[1]], [ring[2], ring[3]]]) { const e = new Front(kit, p, q, { levels: [1, eave] }); for (const y of [3.3, 6.8]) e.glass(0.38, y, 0.4, 2.05, { out: 0.03, lit: 0.35 }); }
    kit.fine(() => {
      for (const y of [3.3, 6.8]) {
        for (const s of [0, 1.17, 2.37]) b1.bar(s, s + 0.16, y - 0.8, y + 2.15, 0.09);
        b1.bar(-0.08, 2.58, y - 0.14, y, 0.14);
        b1.bar(-0.12, 2.62, y + 2.05, y + 2.2, 0.18);
      }
      kit.band(ring, 5.55, 5.72, 0.22, "plain/white", { closed: false });
    });
  }
  // CV has five windows on the upper floor of the south side.
  for (const [p, q, bays] of [[b, c, 5], [c, d, 4], [d, a, 0]]) kit.wall(p, q, eave, kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 3, first: shop, window: "sash", bays, corners: true, foot: "boards" }));
  // In CV the south side goes up to a parapet with a white cornice, as high as the board on the front.
  kit.wall(b, c, 1, kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0 }), { from: eave, foot: 0, relief: false });
  kit.quad([...c, eave], [...b, eave], [...b, eave + 1], [...c, eave + 1], "plain/white");
  kit.cornice([b, c], eave + 0.7, { high: 0.35, out: 0.35, skin: "white", style: "plain", closed: false });
  kit.flat(path, eave + 0.1, "tarroof/tar");
  kit.band(path, eave, eave + 0.18, 0.02, "plain/white", { top: false });
  // The cornice goes out round the bays.
  kit.cornice([a, b], eave - 0.45, { high: 0.65, out: 1.0, skin: "white", every: 0.95, closed: false });
  // The board over the cornice, with its back and props.
  const B = { ink: "white", board: "black" };
  kit.box([l + 0.1, f0 - 0.1, eave + 0.2], [r - 0.1, f0, eave + 1.5], "boards/brown", { under: true });
  text(f, "HARDWARE, TOOLS, & C.", 0.1, f.l - 0.1, eave + 0.22, 1.26, { ...B, out: 0.13 });
  kit.fine(() => {
    for (let x = l + 1; x < r; x += 2.4) kit.beam([x, f0 + 0.05, eave + 1.3], [x, f0 + 1.6, eave + 0.15], 0.08, 0.08, "timber/weathered");
    board(f, "SHOREY BLOCK.", 4.0, 7.75, 6.08, 0.5, B);
    board(f, "HARDWARE & TOOLS", 2.6, 9.4, 2.35, 0.6, { ink: "canvas", board: "brown", out: 0.95 });
  });
  for (const [x, y] of [[1.9, -4], [5, -3]]) kit.chimney([x, y], eave, eave + 1.7);
  // The low rooms at the back of the map.
  for (const [u, v, w, dd] of [[4.7, 6.3, 3, 2.5], [0.2, 5.5, 3.9, 2.9]]) kit.block({ at: [u, Math.max(back + dd / 2, v)], size: [w, dd], high: 2.9, facade: kit.facade({ on: "boards", paint: "white", bays: 1, foot: "boards" }), roof: "lean", up: "front", rise: 0.7 });
});

// ---- The Atkins Block, three storeys and a cellar under a low hipped roof. The west wall
// has three windows to a floor. At its south end stand closets on a landing with stairs.
register("atkins-block", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path, eave = 9.55;
  const face = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 3, first: 3.0, window: "sash", corners: true, foot: "boards" });
  kit.wall(a, b, eave, { ...face, bays: 4, door: 1 });
  kit.wall(c, d, eave, { ...face, bays: 3 });
  kit.wall(d, a, eave, { ...face, bays: 4 });
  const w = side(kit, b, c, eave);
  for (const x of [3.85, 8.25, 12.55]) for (const top of [9.2, 6.1, 2.7]) sash(w, x, x + 0.9, top - 1.95, top, { hood: "" });
  kit.hip([-u, -v, u, v], eave + 0.12, 3.05, { over: 0.6, trim: "white" });
  // Over the entrance a lower gable runs out to the street, with a cresting of its own.
  kit.gable([-3.4, -v, 3.4, -v + 4.6], eave + 0.12, 1.55, { along: "v", over: 0.6, trim: "white" });
  kit.wall([-3.4, -v], [3.4, -v], 0.12, kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0 }), { from: eave, foot: 0, gable: 1.55, relief: false });
  kit.fine(() => kit.screen([0, -v - 0.5, eave + 1.62], [0, -v + 2.6, eave + 1.62], 0.38, "cresting", "white"));
  // A white cresting along the ridge, as CX shows it, and along the hip over the entrance.
  kit.fine(() => kit.screen([0, -v + u, eave + 3.12], [0, v - u, eave + 3.12], 0.42, "cresting", "white"));
  const [x0, x1, y1, deck] = [1.2, u, v + 1.75, 4.6];
  kit.wall([x0, y1], [x0, v], eave - deck - 0.25, kit.facade({ on: "clapboard", bays: 0 }), { from: deck, foot: 0 });
  kit.wall([x1, y1], [x0, y1], eave - deck - 0.25, kit.facade({ on: "clapboard", storeys: 2, bays: 1, window: "slit" }), { from: deck, foot: 0 });
  kit.wall([x1, v], [x1, y1], eave - deck - 0.25, kit.facade({ on: "clapboard", bays: 0 }), { from: deck, foot: 0 });
  kit.lean([x0, v, x1, y1], eave - 0.3, eave - 0.12, { up: "front", over: 0.25, skin: "tinroof/tin" });
  const foot = Math.min(kit.ground(x1, y1), kit.ground(x0, y1));
  kit.box([x0, v, deck - 0.12], [x1 + 0.2, y1 + 0.2, deck], "deck/plank", { under: true });
  kit.box([x0, v, 1.6], [x1 + 0.2, y1 + 0.2, 1.72], "deck/plank", { under: true });
  for (const x of [x0 + 0.1, (x0 + x1) / 2, x1 + 0.08]) kit.post([x, y1 + 0.08], foot - 0.3, deck, 0.16, "white");
  kit.fine(() => {
    kit.rail([x0, y1 + 0.1], [x1 + 0.1, y1 + 0.1], 1.72, { high: 0.9, pattern: "rail" });
    kit.steps([x1 - 1, y1 + 0.2], [0, 1], { wide: 1.1, top: 1.7, skin: "plank", rails: "white" });
  });
  for (const [x, y] of [[1.5, -2.5], [-2, 3.5]]) kit.chimney([x, y], eave + 1.6, eave + 3.9);
});

// ---- The shop of O. Cruse & Son at Fourth. A board as wide as the shop hides the roof.
register("cruse-shop", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path, eave = 3.75, sill = 1.45;
  const f = new Front(kit, a, b, { levels: [0, eave], skin: WHITE, stone: "plain/white", foot: "boards/white" }), l = f.l;
  // Two shop windows over bare boards and the door back between them, up a few steps.
  const [d0, d1] = [2.75, 4.05];
  f.rect(0, d0, 0, eave, WHITE);
  f.rect(d1, l, 0, eave, WHITE);
  f.rect(d0, d1, 3.55, eave, WHITE);
  kit.quad(f.p(d0, 0, 0), f.p(d0, 0, -0.9), f.p(d0, 3.55, -0.9), f.p(d0, 3.55, 0), WHITE);
  kit.quad(f.p(d1, 0, -0.9), f.p(d1, 0, 0), f.p(d1, 3.55, 0), f.p(d1, 3.55, -0.9), WHITE);
  kit.quad(f.p(d0, 0.9, 0), f.p(d1, 0.9, 0), f.p(d1, 0.9, -0.9), f.p(d0, 0.9, -0.9), "deck/plank");
  kit.quad(f.p(d0, 0, 0), f.p(d1, 0, 0), f.p(d1, 0.9, 0), f.p(d0, 0.9, 0), "boards/white");
  f.glass((d0 + d1) / 2, 0.9, d1 - d0, 2.65, { out: -0.88, wood: "brown", lit: 0.5 });
  for (const [x0, x1] of [[0.25, 2.55], [4.25, l - 0.3]]) sash(f, x0, x1, sill + 0.45, 3.6, { n: 3, hood: "", lit: 0.6, up: 1 });
  const face = kit.facade({ on: "clapboard", paint: "white", trim: "white", window: "cottage", foot: "boards" });
  kit.wall(b, c, eave, { ...face, bays: 1 });
  kit.wall(c, d, eave, face);
  kit.wall(d, a, eave, { ...face, bays: 1 });
  kit.lean([-u, -v, u, v], eave, eave + 0.9, { up: "front", over: 0.15 });
  // The board: a heading and three lines of trades. The last line cannot be read.
  const top = 8.1;
  kit.box([-u, -v - 0.12, eave], [u, -v, top], "boards/white", { under: true });
  const line = (words, x0, x1, z, high) => text(f, words, x0, x1, z, high, { ink: "black", board: "white", out: 0.14 });
  line("O. CRUSE & SON.", 0.9, l - 0.8, top - 0.85, 0.66);
  line("BUILDERS Contractors", 0.7, l - 0.6, top - 2.05, 0.85);
  line("Store Office and Saloon Fittings", 0.45, l - 0.5, top - 2.95, 0.62);
  line("General Jobbing", 1.2, l - 1.2, top - 3.7, 0.5);
  kit.fine(() => {
    f.bar(-0.05, l + 0.05, top - 1.05, top - 0.95, 0.17, "plain/brown");
    f.bar(-0.05, l + 0.05, top - 0.02, top + 0.08, 0.2, "plain/white");
    board(f, "Tailor shop", 4.4, l - 0.4, sill, 0.38, { ink: "black", board: "white" });
    for (const x of [0.4, u, l - 0.4]) kit.beam([-u + x, -v + 0.02, top - 0.4], [-u + x, -v + 2.6, eave + 0.5], 0.09, 0.09, "timber/weathered");
  });
  kit.steps(f.at((d0 + d1) / 2), [0, -1], { wide: 1.3, top: 0.9 });
});
