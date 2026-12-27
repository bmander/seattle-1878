import { plate } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { cornice, frame, leaf, lining, piece, side, toned } from "../hotel/hotelWood.js";
import { bookcase, books, clockHands, dial, drawers, fern, fireplace, framed, mirror, oilLamp, organ, rocker, score, set, stool, table, upholstered, vase } from "./furnish.js";
import { curtains, deck, papered, sash } from "./joinery.js";
import { sheets } from "./surfaces.js";
import { bay, hall, lamps, parlour, parlourThings as its, windows } from "./towerPlan.js";
import { seen } from "./towerRooms.js";
import { when } from "../time.js";
// The front parlour of the house with the tower, whose foot is its bay window. The room is a
// guess. On its walls hang photographs of the town that somebody could buy by 1885, first of
// all the mill to which the owners owed the house, see docs/phonograph.md.
const { PI, cos, sin } = Math, mid = ([a, b, c, d]) => [(a + b) / 2, (c + d) / 2];

export function buildParlour(kit) {
  const b = lining(), g = lining(), sheet = sheets(kit), [x0, x1] = parlour.x, [y0, y1] = parlour.y, top = parlour.high;
  const W = side([x0, y0], [x1, y0]), S = side([x1, y0], [x1, y1]), E = side([x1, y1], [x0, y1]), N = side([x0, y1], [x0, y0]);
  const how = { name: "parlour", dado: 0, skirt: 0.24, frieze: 0.4, crown: 0.36, moulded: false, tone: 0.75 }, dress = (wall, x, cuts = []) => papered(b, sheet, wall.put, x, [0, top], cuts, how);
  const door = parlour.door.map((y) => y1 - y).reverse(), mouth = bay.x.map((x) => x - x0);
  dress(W, [0, W.long], [[...mouth, 0, bay.head]]), dress(S, [0, S.long]), dress(E, [0, E.long]), dress(N, [0, N.long], [[...door, 0, parlour.head]]);
  for (const wall of [W, S, E, N]) toned(b, 1, () => cornice(b, wall.put, [0, wall.long], top));
  toned(b, 1, () => b.face("plaster", [x0, y0, top], [x0, y1, top], [x1, y1, top], [x1, y0, top]));
  deck(b, [x0, x1, y0, y1], 0, { deep: 0.06 }), deck(b, [hall.x[1], x0, ...parlour.door], 0, { deep: 0.06, along: "x" });
  // The door into the hall, turned back against the wall.
  toned(b, 0.75, () => {
    frame(b, N.put, door, [0, parlour.head], 0.12, true, false, 0.01);
    leaf(b, (x, d, z) => [x0 + 0.085 + d, parlour.door[1] + 0.02 + x, z], parlour.door[1] - parlour.door[0] - 0.02, [0.012, parlour.head - 0.01], { knob: 0.77 });
  });

  // --- The bay in the foot of the tower. ---
  const [u0, u1] = bay.x, [v0, v1] = bay.y, bw = side([u0, v0], [u1, v0]), bs = side([u1, v0], [u1, v1]), bn = side([u0, v1], [u0, v0]), small = { ...how, frieze: 0, crown: 0.13, moulded: true };
  const lights = windows.parlour.map((q) => [q.x - q.half - u0, q.x + q.half - u0, ...q.z]);
  papered(b, sheet, bw.put, [0, bw.long], [0, bay.head], lights, small);
  for (const wall of [bs, bn]) papered(b, sheet, wall.put, [0, wall.long], [0, bay.head], [], small);
  toned(b, 1, () => b.face("plaster", [u0, v0, bay.head], [u0, v1, bay.head], [u1, v1, bay.head], [u1, v0, bay.head]));
  deck(b, [u0, u1, v0, v1], 0, { deep: 0.06 });
  toned(b, 0.78, () => frame(b, W.put, mouth, [0, bay.head], 0.13, false, false, 0.1));
  for (const q of lights) sash(kit, b, bw.put, q.slice(0, 2), q.slice(2), { wide: 0.085, cap: false, deep: 0.09 });
  curtains(b, sheet, bw.put, [lights[0][0], lights[0][1]], lights[0].slice(2), {}), curtains(b, sheet, bw.put, [lights[1][0], lights[1][1]], lights[1].slice(2), {});
  // One pair of heavy curtains goes over both windows.
  curtains(b, sheet, bw.put, [lights[0][0] - 0.12, lights[1][1] + 0.12], lights[0].slice(2), { lace: 0, drapes: "plush", floor: 0.01, over: 0.12, y: 0.085 });
  fern(b, set([...mid(its.fern), 0], 0));

  // --- The chimneypiece. ---
  const [c0, , d0, d1] = its.breast, fire = [c0, (d0 + d1) / 2, 0], face = side([c0, d0], [c0, d1]), hole = [face.long / 2 - 0.47, face.long / 2 + 0.47, 0, 0.9];
  dress(face, [0, face.long], [hole]);
  for (const wall of [side([x1, d0], [c0, d0]), side([c0, d1], [x1, d1])]) { dress(wall, [0, wall.long]); toned(b, 1, () => cornice(b, wall.put, [0, wall.long], top)); }
  toned(b, 1, () => cornice(b, face.put, [0, face.long], top, "cream", [1, 1]));
  const hearth = set(fire, 1), shelf = 1.115;
  fireplace(b, g, hearth);
  mirror(kit, b, g, hearth, [-0.52, 0.52], [1.24, 2.42], 0.02);
  // Its gilt frame, with a round head, and a crest.
  for (const s of [-1, 1]) { piece(b, "gilt", hearth, s > 0 ? [0.52, 0.6] : [-0.6, -0.52], [0, 0.05], [1.16, 2.5]); piece(b, "gilt", hearth, s > 0 ? [0.505, 0.52] : [-0.52, -0.505], [0, 0.034], [1.24, 2.42]); b.ball("gilt", hearth(s * 0.56, 0.05, 2.46), 0.035, 8); }
  for (const z of [[1.16, 1.24], [2.42, 2.5]]) piece(b, "gilt", hearth, [-0.52, 0.52], [0, 0.05], z);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.pipe("gilt", [hearth(0, 0.04, 2.5), hearth(s * (0.05 + i * 0.05), 0.05, 2.62 - i * 0.018), hearth(s * (0.1 + i * 0.075), 0.04, 2.52)], 0.012, { bend: 0.05, n: 6 });
  b.ball("gilt", hearth(0, 0.05, 2.56), 0.04, 8);
  // A clock like a temple, two vases and two candles.
  const moves = kit.moving(), on = (x, y, z) => hearth(x, 0.12 + y, shelf + z);
  toned(b, 1.6, () => { piece(b, "slate", on, [-0.19, 0.19], [-0.07, 0.07], [0, 0.04]); piece(b, "slate", on, [-0.16, 0.16], [-0.055, 0.05], [0.04, 0.24]); piece(b, "slate", on, [-0.18, 0.18], [-0.065, 0.065], [0.24, 0.265]); b.face("slate", on(-0.18, 0.06, 0.265), on(0.18, 0.06, 0.265), on(0, 0.06, 0.34)); for (const s of [-1, 1]) { b.face("slate", on(s * 0.18, 0.06, 0.265), on(0, 0.06, 0.34), on(0, -0.06, 0.34), on(s * 0.18, -0.06, 0.265)); } });
  for (const x of [-0.14, -0.1, 0.1, 0.14]) b.turned("gilt", on(x, 0.056, 0.04), on(x, 0.056, 0.24), [[0, 0.012], [0.06, 0.009], [0.92, 0.008], [1, 0.013]], 8);
  kit.hang(plate(kit.paper(dial(256)), on(0, 0.0515, 0.145), [0, -1, 0], [0, 0, 1], 0.155, 0.155)), b.ring("brass", on(0, 0.051, 0.145), [1, 0, 0], 0.08, 0.004, 28, 5);
  const tell = clockHands(kit, moves, on, [0, 0.053, 0.145], 0.068);
  for (const s of [-1, 1]) {
    vase(b, on, [s * 0.36, 0], 0, 0.25, s > 0 ? "claret" : "claret", 1.3), b.ring("gilt", on(s * 0.36, 0, 0.245), [0, 0, 1], 0.066, 0.004, 20, 5);
    b.turned("brass", on(s * 0.6, 0, 0), on(s * 0.6, 0, 0.2), [[0, 0.05], [0.05, 0.05], [0.1, 0.015], [0.4, 0.02], [0.6, 0.011], [0.9, 0.022], [1, 0.022]], 14, 1), b.rod("cream", on(s * 0.6, 0, 0.2), on(s * 0.6, 0, 0.33), 0.011, 0.01, 10);
  }
  // Tongs, a poker and a scuttle.
  for (const [i, x] of [[0, 0.7], [1, 0.73]]) { b.rod("brass", hearth(x, 0.12, 0.01), hearth(x + 0.01, 0.045, 0.72), 0.006, 0.006, 7); b.ball("brass", hearth(x + 0.01, 0.045, 0.73 + i * 0.01), 0.016, 6); }
  b.turned("bronze", hearth(-0.74, 0.26, 0), hearth(-0.74, 0.2, 0.32), [[0, 0.09], [0.05, 0.1], [0.5, 0.14], [1, 0.15], [0.96, 0.14], [0.6, 0.12]], 22);

  // --- What stands in the room. ---
  // Pictures first, as somebody sees them who comes in.
  const south = (y) => seen(S, y - y0), east = (x) => seen(E, x1 - x), north = (y) => seen(N, y1 - y), gilt = { frame: "walnut", mat: 0.06 };
  framed(kit, b, g, east(0.075), 0, 1.82, 0.95, 0.641, "mill-1882", { ...gilt, nail: 0.5 });
  framed(kit, b, g, south(-4.475), 0, 1.82, 0.78, 0.51, "town-1882", { ...gilt, nail: 0.56 });
  framed(kit, b, g, north(-4.42), 0, 1.8, 0.56, 0.335, "arch-1868", { nail: 0.6 });
  sheet.face("carpet", [[-0.6, -4.55, 0.006], [2.5, -4.55, 0.006], [2.5, -1.45, 0.006], [-0.6, -1.45, 0.006]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  upholstered(b, set([mid(its.settee)[0], y1 - 0.36, 0], 2), 1.5, { backs: 3 });
  const turned = (at, w) => (x, y, z = 0) => { const c = cos(w), s = sin(w); return [at[0] + x * s + y * c, at[1] - x * c + y * s, z]; }; // y looks along the angle w
  upholstered(b, turned(mid(its.chair), 2.2), 0.7, { paint: "moss" });
  rocker(b, turned(mid(its.rocker), 0.75));
  const music = organ(kit, b, g, set([mid(its.organ)[0], y1 - 0.27, 0], 2)), back = 0.3 / Math.hypot(1, 0.3);
  kit.hang(plate(kit.paper(score()), music(0, 0.2 - 0.3 * 0.16 + 0.016, 0.97 + 0.16), [1, 0, 0], [0, back, 1 / Math.hypot(1, 0.3)], 0.37, 0.28));
  for (const s of [-1, 1]) vase(b, music, [s * 0.42, 0.11], 1.525, 0.17, "porcelain", s > 0 ? 1 : 0.95);
  stool(b, set([...mid(its.stool), 0], 0));
  bookcase(b, g, set([x1 - 0.15, mid(its.books)[1], 0], 1), 1.12, 2.15);
  const chest = set([x1 - 0.225, mid(its.desk)[1], 0], 1);
  toned(b, 0.95, () => drawers(b, chest, 1.0, 0.43, 0.98, { rows: 4 }));
  books(b, (x, y, z) => chest(x, y, z), [-0.42, -0.12], 0.08, 0.981, 0.2, 4), vase(b, chest, [0.26, 0], 0.981, 0.3, "slate", 1.8);
  // The table under the lamp: an album, a glass for looking at views, and flowers.
  const T = its.table[4], desk = set([...mid(its.table), 0], 0);
  table(b, desk, 0.5, T);
  const album = (x, y, z) => desk(-0.22 + x * 0.94 - y * 0.34, 0.12 + x * 0.34 + y * 0.94, T + 0.004 + z);
  piece(b, "claret", album, [-0.13, 0.13], [-0.1, 0.1], [0, 0.05]), piece(b, "gilt", album, [-0.127, 0.133], [-0.097, 0.097], [0.006, 0.044]), piece(b, "claret", album, [-0.13, 0.135], [-0.1, 0.1], [0.044, 0.05]);
  const view = (x, y, z) => desk(0.2 + x * 0.7 + y * 0.7, -0.2 - x * 0.7 + y * 0.7, T + 0.05 + z);
  piece(b, "walnut", view, [-0.085, 0.085], [-0.03, 0.05], [-0.045, 0.045]), piece(b, "walnut", view, [-0.012, 0.012], [0.05, 0.26], [-0.045, -0.032]), piece(b, "cream", view, [-0.088, 0.088], [0.2, 0.203], [-0.04, 0.045]);
  const pot = desk(0.2, 0.22, T);
  vase(b, desk, [0.2, 0.22], T, 0.17);
  for (let i = 0; i < 46; i++) { const w = i * 2.4, r = 0.02 + 0.095 * Math.sqrt(chance(i, 2)), h = 0.26 + 0.1 * chance(3, i) - r * 0.5, p = [pot[0] + r * cos(w), pot[1] + r * sin(w), T + h]; b.rod("fern", [pot[0] + 0.01 * cos(w), pot[1] + 0.01 * sin(w), T + 0.16], p, 0.002, 0.002, 4); toned(b, 1 + chance(i, 6), () => b.ball(["claret", "fern", "cream", "fern", "wine", "gold"][i % 6], p, 0.011 + 0.007 * chance(i, 7), 5)); }

  // --- The lamp that hangs over it, under a rose of plaster. ---
  const [lx, ly, lz] = lamps[6];
  b.turned("plaster", [lx, ly, top], [lx, ly, top - 0.07], [[0, 0.42], [0.2, 0.4], [0.3, 0.33], [0.45, 0.3], [0.5, 0.18], [0.8, 0.13], [1, 0.05]], 44, 3);
  for (let i = 0; i < 16; i++) { const w = (i * PI) / 8, at = (r, s, h) => [lx + r * cos(w) - s * sin(w), ly + r * sin(w) + s * cos(w), top - h]; b.face("plaster", at(0.13, 0, 0.085), at(0.22, 0.036, 0.058), at(0.31, 0, 0.042), at(0.22, -0.036, 0.058)); }
  oilLamp(b, g, [lx, ly, lz], { shade: true, font: "porcelain" });
  b.ring("brass", [lx, ly, lz - 0.1], [0, 0, 1], 0.075, 0.006, 26, 6), b.ring("brass", [lx, ly, lz + 0.005], [0, 0, 1], 0.156, 0.006, 32, 6);
  for (let i = 0; i < 3; i++) {
    const w = (i * 2 * PI) / 3 + 0.5, at = (r, h) => [lx + r * cos(w), ly + r * sin(w), lz + h];
    b.pipe("brass", [at(0.075, -0.1), at(0.17, -0.12), at(0.2, 0.0), at(0.156, 0.01)], 0.006, { bend: 0.05, n: 7 });
    b.rod("brass", at(0.158, 0.01), [lx + 0.03 * cos(w), ly + 0.03 * sin(w), top - 0.42], 0.0035, 0.0035, 5);
  }
  for (let i = 0; i < 32; i++) { const w = (i * PI) / 16; g.turned("white", [lx + 0.156 * cos(w), ly + 0.156 * sin(w), lz - 0.005], [lx + 0.156 * cos(w), ly + 0.156 * sin(w), lz - 0.075], [[0, 0.002], [0.4, 0.006], [0.7, 0.008], [1, 0.001]], 5); }
  b.turned("brass", [lx, ly, top - 0.43], [lx, ly, top - 0.4], [[0, 0.035], [1, 0.02]], 16, 1), b.rod("brass", [lx, ly, top - 0.42], [lx, ly, top - 0.05], 0.006, 0.006, 8);
  b.turned("brass", [lx, ly, lz + 0.26], [lx, ly, lz + 0.29], [[0, 0.055], [1, 0.02]], 16);

  kit.add(b, "Parlour"), kit.clear(g, "Glass of the parlour"), sheet.done("Parlour");
  return { show: () => tell(when.hour) };
}

