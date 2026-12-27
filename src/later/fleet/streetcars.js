// Street cars: horse cars of 1884, cable trains and cars of 1887 to 1893, electric
// cars from 1889. The middle is at s = 0 and z is up from the rail. Both ends of most
// of them are alike. Nobody is aboard. Two horses stand before a horse car.
import { randomSeries } from "../../evening.js";
import { both, house, mix, post, toned } from "./kit.js";
import { wheel } from "./rolling.js";
import { trolleyCar } from "./electricCar.js";

const { PI, abs, cos, sin } = Math;
const order = (a, b) => (a < b ? [a, b] : [b, a]);
const words = (sign, text, s, l, z, wide, high, ink) => { if (text) for (const side of both) sign?.({ text, at: [s, side * l, z], side, wide, high, ink }); };

// Metres from the end of a horse car to the middle of its horses, and to their noses.
export const HITCH = 2.45, LEAD = 4;
// The bar at the car that both pull, with a singletree for each. l is that of a horse.
export const ABREAST = 0.5;
export function hitch(b, o) {
  const s = o.long / 2;
  b.rod("iron", [s + 0.05, 0, 0.47], [s + 0.2, 0, 0.5], 0.02, 0.02, 5);
  b.rod("ash", [s + 0.2, -0.62, 0.5], [s + 0.2, 0.62, 0.5], 0.03, 0.03, 6);
  for (const l of both) b.rod("ash", [s + 0.3, l * ABREAST - 0.3, 0.53], [s + 0.3, l * ABREAST + 0.3, 0.53], 0.022, 0.022, 6);
}
// The horses from afar. machinery/horses.js has those that walk.
function team(b, o) {
  const at = o.long / 2 + HITCH;
  hitch(b, o);
  o.team.forEach((coat, i) => {
    const l = both[i] * ABREAST, p = (s, z, x = 0) => [at + s, l + x, z];
    b.turned(coat, p(-1.02, 1.28), p(0.84, 1.2), [[0, 0.1], [0.12, 0.29], [0.35, 0.33], [0.7, 0.34], [0.88, 0.25], [1, 0.06]], 8);
    b.turned(coat, p(0.5, 1.36), p(1.14, 1.96), [[0, 0.24], [0.5, 0.15], [1, 0.1]], 7).turned(coat, p(1.06, 1.98), p(1.53, 1.44), [[0, 0.06], [0.3, 0.12], [0.75, 0.07], [1, 0.04]], 7);
    b.turned("mane", p(-1, 1.47), p(-1.18, 0.62), [[0, 0.04], [0.5, 0.075], [1, 0.02]], 5);
    for (const x of both) {
      b.turned(coat, p(0.5, 1.15, x * 0.16), p(0.5, 0.55, x * 0.16), [[0, 0.11], [1, 0.05]], 5).turned("mane", p(0.5, 0.56, x * 0.16), p(0.52, 0, x * 0.16), [[0, 0.045], [1, 0.06]], 5);
      b.turned(coat, p(-0.7, 1.2, x * 0.16), p(-0.82, 0.56, x * 0.16), [[0, 0.15], [1, 0.05]], 5).turned("mane", p(-0.82, 0.58, x * 0.16), p(-0.76, 0, x * 0.16), [[0, 0.045], [1, 0.06]], 5);
      b.rod("leather", p(0.56, 1.12, x * 0.29), [o.long / 2 + 0.3, l + x * 0.28, 0.53], 0.016, 0.016, 3);
    }
  });
}

// The truck: two axles close together, springs above their boxes.
function running(b, base, r, g, fine, { arms = 8, wheels = true } = {}) {
  for (const s of [-base / 2, base / 2]) {
    for (const side of both) {
      if (wheels) wheel(b, s, side * g, r, side, fine, { arms, wide: 0.08 });
      b.box("iron", [s - 0.09, s + 0.09], order(side * (g + 0.06), side * (g + 0.17)), [r - 0.09, r + 0.11]);
    }
    b.rod("iron", [s, -g - 0.1, r], [s, g + 0.1, r], 0.04, 0.04, 6);
  }
}
// How far the roof sinks and draws in toward its ends, u from -1 to 1.
const sink = (u, droop) => droop * Math.max(0, (abs(u) - 0.68) / 0.32) ** 2;
const draw = (u, tuck) => 1 - tuck * Math.max(0, (abs(u) - 0.86) / 0.14) ** 2;
const roofSkin = (b, s0, s1, w, z, rise, droop, fine, paint = "cream", tuck = 0.35) => {
  const n = fine ? 10 : 6, m = fine ? 8 : 4, h = (s1 - s0) / 2, mid = (s0 + s1) / 2;
  b.surface(paint, Array.from({ length: m + 1 }, (_, i) => { const u = (i / m) * 2 - 1; return Array.from({ length: n + 1 }, (_, j) => { const a = (PI * j) / n; return [mid + u * h, -w * cos(a) * draw(u, tuck), z - sink(u, droop) + rise * sin(a) ** 0.85]; }); }));
};
// A deck roof: a row of small panes along the middle.
function monitor(b, s0, s1, half, z, high, paint, random, fine, ends = 0.45) {
  house(b, { s0, s1, half, z, high, paint, roof: null, random, win: { step: 0.8, wide: 0.55, high: high * 0.55, sill: high * 0.25, lit: 0.5, frame: paint } }, fine);
  roofSkin(b, s0 - ends, s1 + ends, half + 0.12, z + high, 0.1, high * 0.8, fine);
}
// The curved board at the end of a platform with its brake.
function dash(b, s, way, w, z, fine, paint, brake = true) {
  const row = (y) => Array.from({ length: 7 }, (_, i) => { const x = (i / 6) * 2 - 1; return [s + way * (0.18 * (1 - x ** 4)), x * w, y]; });
  b.surface(paint, [row(z + 0.02), row(z + 0.95)]);
  if (brake) { b.rod("brass", [s + way * 0.02, w * 0.35, z], [s + way * 0.02, w * 0.35, z + 1.15], 0.018, 0.018, 6); b.rod("brass", [s + way * 0.02, w * 0.35, z + 1.15], [s - way * 0.22, w * 0.35, z + 1.18], 0.015, 0.015, 5); }
}

// A closed car with a platform at each end.
function closed(b, o, fine, sign) {
  const { long, wide, body, floor: z, wall } = o, h = long / 2, w = wide / 2, half = body / 2, top = z + wall, random = randomSeries(o.seed ?? 3);
  running(b, o.base, o.r ?? 0.38, o.gauge ?? 0.53, fine, { wheels: o.wheels });
  if (o.team) team(b, o);
  b.box("frame", [-h + 0.15, h - 0.15], [-w + 0.25, w - 0.25], [z - 0.16, z]);
  // The panel below the belt curves in, as on a carriage.
  for (const side of both) {
    toned(b, o.tone ?? 1, () => b.surface(o.panel, [[z - 0.12, w - 0.16], [z + 0.3, w - 0.07], [z + 0.78, w]].map(([y, l]) => [-half, half].map((s) => [s, side * l, y]))));
    toned(b, o.beltTone ?? 1, () => b.surface(o.rocker ?? "cream", [[z - 0.14, w - 0.13], [z + 0.24, w - 0.06]].map(([y, l]) => [-half, half].map((s) => [s, side * l, y]))));
    b.box(o.paint, [-half, half], order(side * (w - 0.06), side * (w + 0.015)), [z + 0.76, z + 0.84]);
    b.box(o.band ?? o.paint, [-half, half], order(side * (w - 0.06), side * (w + 0.01)), [top - 0.3, top]);
    const n = o.windows, d = body / n;
    for (let i = 0; i <= n; i++) b.box(o.paint, [-half + i * d - 0.05, -half + i * d + 0.05], order(side * (w - 0.06), side * w), [z + 0.8, top - 0.25]);
    for (let i = 0; i < n; i++) {
      const s0 = -half + i * d + 0.05, s1 = s0 + d - 0.1, l = side * (w - 0.035), lit = random() < (o.lit ?? 0.7);
      toned(b, lit ? 0.18 : 0.8, () => b.face(lit ? "lit" : "jacket", [s0, l, z + 0.84], [s1, l, z + 0.84], [s1, l, top - 0.3], [s0, l, top - 0.3]));
      if (fine && !o.pane) b.box(o.paint, [s0, s1], order(l, side * (w - 0.015)), [z + 1.32, z + 1.35]);
    }
  }
  for (const way of both) {
    b.box(o.paint, order(way * (half - 0.05), way * half), [-w + 0.05, w - 0.05], [z, top]);
    for (const l of [-w * 0.6, w * 0.6]) toned(b, 0.18, () => b.face("lit", ...[[-0.2, z + 0.9], [0.2, z + 0.9], [0.2, top - 0.35], [-0.2, top - 0.35]].map(([x, y]) => [way * (half + 0.01), l + x, y])));
    b.face("jacket", ...[[-0.32, z], [0.32, z], [0.32, top - 0.25], [-0.32, top - 0.25]].map(([x, y]) => [way * (half + 0.01), x, y]));
    // Platform, step, posts.
    b.box("board", order(way * half, way * (h - 0.05)), [-w + 0.12, w - 0.12], [z - 0.14, z - 0.06]);
    for (const side of both) {
      b.box("board", order(way * (half + 0.1), way * (half + 0.62)), order(side * (w - 0.18), side * (w + 0.1)), [0.33, 0.37]);
      for (const s of [half + 0.12, half + 0.6]) post(b, "iron", way * s, side * (w - 0.17), 0.33, z - 0.08, 0.015);
      if (o.pane) { if (fine) b.pipe("iron", [[way * half, side * (w - 0.1), top - 0.5], [way * (half + 0.14), side * (w - 0.1), top - 0.2], [way * (half + 0.42), side * (w - 0.1), top - 0.02]], 0.014, { bend: 0.15, n: 4 }); }
      else for (const s of [half + 0.08, h - 0.12]) post(b, "brass", way * s, side * (w - 0.14), z - 0.06, top, 0.018);
    }
    dash(b, way * (h - 0.2), way, w - 0.12, z - 0.06, fine, o.dash ?? o.panel, o.brake);
    b.box("iron", order(way * (h - 0.1), way * (h + 0.12)), [-0.08, 0.08], [0.42, 0.52]);
  }
  roofSkin(b, -h + 0.02, h - 0.02, w + 0.1, top, 0.26, o.monitor ? 0.06 : 0.12, fine, o.roof);
  b.box(o.paint, [-h + 0.35, h - 0.35], [-w - 0.03, w + 0.03], [top - 0.05, top]);
  // A low box of ventilators along the middle of the roof.
  if (o.vent) b.box("jacket", [-o.vent, o.vent], [-0.36, 0.36], [top + 0.2, top + 0.42]);
  if (o.monitor) monitor(b, -half * 0.86, half * 0.86, w * 0.52, top + 0.16, 0.34, o.paint, random, fine, 0.95);
  words(sign, o.company, 0, w - 0.02, z + 0.12, body * 0.94, 0.26, "#201713");
  words(sign, o.line, 0, w + 0.025, top - 0.18, body * 0.94, 0.2, o.band ? "#e8dcb8" : "#3a1d14");
  words(sign, o.number, 0, w + 0.02, z + 0.52, 0.42, 0.25, "#d2ab55");
  if (fine && !o.pane && o.lamp !== false) for (const way of both) { b.box("black", order(way * (h + 0.02), way * (h + 0.22)), [-0.14, 0.14], [z + 0.95, z + 1.25]); toned(b, 0.35, () => b.turned("lit", [way * (h + 0.22), 0, z + 1.1], [way * (h + 0.23), 0, z + 1.1], [[0, 0.1], [1, 0]], 12)); }
}

// Benches under a roof on posts: the summer horse car.
function openCar(b, o, fine, sign) {
  const { long, wide, floor: z, wall } = o, h = long / 2, w = wide / 2, top = z + wall;
  running(b, o.base, o.r ?? 0.36, o.gauge ?? 0.53, fine, { wheels: o.wheels });
  if (o.team) team(b, o);
  b.box("frame", [-h + 0.2, h - 0.2], [-w + 0.2, w - 0.2], [z - 0.16, z - 0.06]);
  b.box("board", [-h + 0.1, h - 0.1], [-w + 0.06, w - 0.06], [z - 0.06, z]);
  const n = o.benches, room = long - 2 * (o.ends ?? 0.9), d = room / n;
  for (let i = 0; i <= n; i++) for (const side of both) post(b, o.paint, -room / 2 + i * d, side * (w - 0.08), z, top, 0.032);
  for (let i = 0; i < n; i++) {
    const s = -room / 2 + (i + 0.5) * d;
    b.box("ash", [s - 0.22, s + 0.22], [-w + 0.1, w - 0.1], [z + 0.4, z + 0.44]);
    b.box("ash", [s - 0.03, s + 0.03], [-w + 0.1, w - 0.1], [z + 0.62, z + 0.88]);
    for (const l of [-w + 0.14, w - 0.14]) b.box("walnut", [s - 0.2, s + 0.2], [l - 0.03, l + 0.03], [z, z + 0.4]);
  }
  for (const side of both) {
    b.box("board", [-room / 2 - 0.1, room / 2 + 0.1], order(side * (w - 0.02), side * (w + 0.22)), [0.32, 0.36]);
    for (const s of [-room / 2, 0, room / 2]) post(b, "iron", s, side * (w - 0.01), 0.32, z - 0.1, 0.018);
  }
  for (const side of both) b.box("cream", [-room / 2 - 0.1, room / 2 + 0.1], order(side * (w - 0.06), side * (w - 0.02)), [z - 0.2, z]);
  for (const way of both) dash(b, way * (h - 0.2), way, w - 0.12, z, fine, o.panel, o.brake);
  for (const way of both) for (const side of both) post(b, "brass", way * (h - 0.22), side * (w - 0.14), z, top, 0.018);
  roofSkin(b, -h + 0.02, h - 0.02, w + 0.14, top, 0.26, 0.1, fine, o.roof);
  b.box(o.paint, [-h + 0.35, h - 0.35], [-w - 0.02, w + 0.02], [top - 0.14, top]);
  if (o.monitor) monitor(b, -h * 0.55, h * 0.55, w * 0.5, top + 0.18, 0.3, o.paint, randomSeries(8), fine);
  words(sign, o.company, 0, w - 0.01, z - 0.1, room * 0.8, 0.19, "#201713");
  words(sign, o.line, 0, w + 0.03, top - 0.07, room * 0.7, 0.16, "#3a1d14");
  if (o.number) for (const way of both) sign?.({ text: o.number, at: [way * (h + 0.0), 0, z + 0.5], face: way, side: 1, wide: 0.4, high: 0.4, ink: "#d2ab55" });
  for (const way of both) b.box("iron", order(way * (h - 0.1), way * (h + 0.1)), [-0.08, 0.08], [0.42, 0.52]);
}

// --- Cable cars ---
// Drawn after grip No. 6 and trailer No. 2 of Front Street (Dorpat, 28 May 2020), grip No. 3
// and trailer No. 4 of the Yesler line (UW curtis 424) and the cars of Madison Street (UW
// seattle 274, MOHAI imlsmohai 7288). Measures are scaled from them by the men beside the cars.
// What moves in the car that one drives can be left out with wheels, levers and brake: false.
export const AISLE = 0.4; // half the width between the backs of the seats

// Where the axles lie, for the wheels that turn: [s, radius].
export const axles = (o) => (o.draw === combination ? [-1, 1].flatMap((x) => [-0.62, 0.62].map((y) => [(x * o.base) / 2 + y, 0.31])) : [-1, 1].map((x) => [(x * o.base) / 2, o.r ?? (o.grip ? 0.3 : 0.38)]));
export const gripAt = (o) => (o.open ? o.long / 2 - o.open * 0.55 : 0);
export function pair(b, s, r, fine) {
  for (const side of both) wheel(b, s, side * 0.53, r, side, fine, { arms: 6, wide: 0.08 });
  b.rod("iron", [s, -0.6, r], [s, 0.6, r], 0.04, 0.04, 6);
}
// A turned finial on the roof, over the lamp.
const lampVent = (b, s, z, fine) => b.turned("cream", [s, 0, z], [s, 0, z + 0.3], [[0, 0.19], [0.18, 0.2], [0.3, 0.12], [0.5, 0.1], [0.55, 0.15], [0.72, 0.09], [0.9, 0.03], [1, 0]], fine ? 14 : 6);
// Seats back to back along both sides. One sits with the face to the street and the feet on the ledge.
function benches(b, s0, s1, w, z, o, fine) {
  for (const side of both) {
    const at = (l) => side * l, seat = w - 0.32, back = AISLE + 0.05;
    toned(b, 0.85, () => b.box(o.box ?? "walnut", [s0, s1], order(at(seat - 0.05), at(back)), [z, z + 0.4]));
    if (fine) for (let i = 0, n = Math.max(1, Math.round((s1 - s0) / 0.8)); i < n; i++) { const d = (s1 - s0) / n; b.moulding("oak", "l", at(seat - 0.05), side, [[s0 + i * d + 0.03, z + 0.05], [s0 + (i + 1) * d - 0.03, z + 0.05], [s0 + (i + 1) * d - 0.03, z + 0.35], [s0 + i * d + 0.03, z + 0.35]], 0.05, 0.012); }
    // Slats, on a curve that leans to the middle of the car.
    const curve = (k) => (k < 0.42 ? [mix(seat, back + 0.05, k / 0.42), z + 0.44 - 0.03 * sin((k / 0.42) * PI)] : [back + 0.05 - 0.07 * ((k - 0.42) / 0.58) ** 0.8, mix(z + 0.45, z + 0.92, (k - 0.42) / 0.58)]);
    const n = fine ? 13 : 4;
    for (let i = 0; i < n; i++) {
      const [l0, z0] = curve(i / n), [l1, z1] = curve((i + (fine ? 0.86 : 1)) / n), up = i / n < 0.42 ? [0, 0.022] : [0.022, 0.004];
      b.cut("ash", "s", [s0, s1], [[at(l0), z0], [at(l1), z1], [at(l1 - up[0]), z1 - up[1]], [at(l0 - up[0]), z0 - up[1]]]);
    }
    b.box("walnut", [s0, s1], order(at(back - 0.05), at(back + 0.01)), [z + 0.9, z + 0.95]);
    if (fine) for (const [s, way] of [[s0, -1], [s1, 1]]) {
      b.cut("walnut", "s", [s, s + way * 0.03], [[at(back - 0.05), z], [at(seat - 0.02), z], [at(seat), z + 0.43], [at(back + 0.08), z + 0.44], [at(back), z + 0.95], [at(back - 0.05), z + 0.95]]);
      b.pipe("iron", [[s, at(back + 0.02), z + 0.76], [s, at(back + 0.2), z + 0.74], [s, at(seat - 0.04), z + 0.68], [s, at(seat - 0.03), z + 0.45]], 0.011, { bend: 0.08, n: 4 });
    }
  }
}
// Wooden posts behind the seats with curled brackets, thin pipes along the edge.
function posts(b, wood, iron, w, z, top, o, fine) {
  for (const side of both) {
    for (const s of wood) {
      const l = side * (AISLE + 0.02);
      b.box(o.post ?? "walnut", [s - 0.035, s + 0.035], order(l - 0.035, l + 0.035), [z, top + 0.08]);
      if (fine) for (const way of both) {
        b.pipe("iron", [[s + way * 0.035, l, top - 0.36], [s + way * 0.06, l, top - 0.12], [s + way * 0.26, l, top + 0.03]], 0.009, { bend: 0.12, n: 3 });
        b.ring("iron", [s + way * 0.085, l, top - 0.03], [0, 1, 0], 0.045, 0.006, 8, 3);
      }
    }
    for (const s of iron) post(b, "iron", s, side * (w - 0.1), z, top - 0.05, 0.017);
  }
}
// Bent ribs under the roof, and the board along its edge.
// Ribs under the roof of roofSkin, and the board along its edge, which follows it round the
// ends. The numbers are those of the roof.
function lining(b, s0, s1, w, z, rise, droop, o, fine, from = s0, tuck = 0.35) {
  const mid = (s0 + s1) / 2, h = (s1 - s0) / 2, out = 0.012, m = fine ? 8 : 4;
  // The roof is straight from one of its m stations to the next.
  const at = (s, a, down, by = 0) => {
    const x = Math.min(m - 1e-6, Math.max(0, (((s - mid) / h + 1) / 2) * m)), i = Math.floor(x), u = (k) => (k / m) * 2 - 1, both = (f) => mix(f(u(i)), f(u(i + 1)), x - i);
    return [s, -(w + by) * cos(a) * both((v) => draw(v, tuck)), z - both((v) => sink(v, droop)) + rise * sin(a) ** 0.85 - down];
  };
  if (fine) for (let i = 0, a = Math.max(from, s0 + 0.25), n = Math.round((s1 - 0.25 - a) / 0.75); i <= n; i++) {
    const s = mix(a, s1 - 0.25, i / n);
    for (let k = 0; k < 7; k++) { const [p, q] = [(PI * k) / 7, (PI * (k + 1)) / 7]; b.face("walnut", at(s, p, 0.055), at(s, q, 0.055), at(s, q, 0.012), at(s, p, 0.012)); }
  }
  const high = o.frieze ?? 0.09, spots = Array.from({ length: m + 1 }, (_, i) => mid + h * ((i / m) * 2 - 1));
  for (const a of [0, PI]) for (const by of [out, -0.03]) b.surface(o.edge ?? "cream", [0, high].map((d) => spots.map((s) => at(s, a, d - 0.015, by))));
  // Across the ends it hangs as an arch.
  for (const s of from === s0 ? [s0, s1] : [s1]) b.surface(o.edge ?? "cream", [0, high].map((d) => Array.from({ length: 7 }, (_, i) => at(s, (PI * i) / 6, d - 0.008))));
}
// The deck in the roof. Its ends lean, and its skin sweeps down over them.
function deck(b, s0, s1, half, z, high, o, fine, { lit = 0, random } = {}) {
  const paint = o.deckPaint ?? "cream", lean = 0.16, n = Math.max(2, Math.round((s1 - s0) / 0.7)), d = (s1 - s0) / n;
  for (const side of both) {
    b.face(paint, [s0 - lean, side * half, z], [s1 + lean, side * half, z], [s1, side * half, z + high], [s0, side * half, z + high]);
    if (lit) for (let i = 0; i < n; i++) toned(b, random() < lit ? 0.2 : 0.8, () => b.face(random() < lit ? "lit" : "jacket", ...[[0.06, 0.2], [d - 0.06, 0.2], [d - 0.06, 0.8], [0.06, 0.8]].map(([x, y]) => [s0 + i * d + x, side * (half + 0.012), z + high * y])));
  }
  for (const [s, way] of [[s0, -1], [s1, 1]]) {
    b.face(paint, [s + way * lean, -half, z], [s + way * lean, half, z], [s, half, z + high], [s, -half, z + high]);
    if (fine) b.moulding(paint, "s", s + way * (lean + 0.002), way, [[-half * 0.8, z + 0.06], [half * 0.8, z + 0.06], [half * 0.8, z + high * 0.8], [-half * 0.8, z + high * 0.8]], 0.02, 0.01);
  }
  roofSkin(b, s0 - 0.36, s1 + 0.36, half + 0.09, z + high, 0.07, 0.09, fine, o.roof);
}
// Woven wire in a frame of pipe, its top rail curled back at both ends.
function mesh(b, s, way, w, z, fine) {
  const high = 0.88, x = w - 0.1, r = 0.014;
  b.rod("iron", [s, -x, z + high], [s, x, z + high], r, r, 6).rod("iron", [s, -x, z + 0.04], [s, x, z + 0.04], r, r, 4);
  for (const l of [-x, 0, x]) post(b, "iron", s, l, z, z + high, r);
  const step = fine ? 0.115 : 0.24, tall = high - 0.1, z0 = z + 0.05;
  for (let l = -x - tall; l < x; l += step) for (const side of both) {
    const a = Math.max(l, -x), c = Math.min(l + tall, x);
    if (c - a > 0.02) b.turned("iron", [s, side * a, z0 + a - l], [s, side * c, z0 + c - l], [[0, 0.0028], [1, 0.0028]], 3);
  }
  if (fine) for (const side of both) b.pipe("iron", [[s, side * x, z + high], [s - way * 0.2, side * x, z + high], [s - way * 0.22, side * x, z + high - 0.24], [s - way * 0.03, side * x, z + high - 0.26]], 0.012, { bend: 0.1, n: 6 });
}
// Sills, axle boxes, drawbars, the wooden blocks of the track brake and the shank of the grip.
function underneath(b, o, w, z, fine) {
  const h = o.long / 2, list = axles(o), at = gripAt(o);
  for (const side of both) b.box("frame", [-h + 0.12, h - 0.12], order(side * (w - 0.06), side * (w - 0.18)), [z - 0.17, z - 0.045]);
  for (const s of [-h + 0.12, h - 0.2]) b.box("frame", [s, s + 0.08], [-w + 0.06, w - 0.06], [z - 0.17, z - 0.045]);
  b.box("frame", [-h + 0.2, h - 0.2], [-0.34, 0.34], [z - 0.13, z - 0.06]);
  for (const [s, r] of list) {
    if (o.wheels !== false) pair(b, s, r, fine);
    for (const side of both) b.box("iron", [s - 0.09, s + 0.09], order(side * 0.61, side * 0.72), [r - 0.09, z - 0.12]);
  }
  for (const side of both) {
    const l = side * 0.53, trucks = list.length > 2 ? [-o.base / 2, o.base / 2] : [0], long = list.length > 2 ? 0.52 : o.base - 0.75;
    for (const s of trucks) {
      b.box("ash", [s - long / 2, s + long / 2], order(l - 0.045, l + 0.045), [0.025, 0.12]);
      b.box("iron", [s - long / 2 + 0.05, s + long / 2 - 0.05], order(l - 0.035, l + 0.035), [0.12, 0.16]);
      if (fine) for (const x of both) b.rod("iron", [s + x * long * 0.3, l, 0.15], [s + x * long * 0.3, l, z - 0.1], 0.013, 0.013, 5);
      if (list.length > 2) b.box("frame", [s - 0.85, s + 0.85], order(side * 0.62, side * 0.7), [0.27, 0.36]);
    }
  }
  b.box("iron", [at - 0.16, at + 0.16], [-0.012, 0.012], [-0.03, z - 0.05]);
  for (const way of both) { b.box("iron", order(way * (h - 0.15), way * (h + 0.14)), [-0.05, 0.05], [0.4, 0.46]); if (fine) b.ring("iron", [way * (h + 0.17), 0, 0.43], [0, 0, 1], 0.055, 0.014, 12, 5); }
}
// The levers as they stand from afar. cableModel.js has those that one can work.
function levers(b, s, z) {
  b.rod("steel", [s, 0, z], [s - 0.25, 0, z + 1.28], 0.024, 0.016, 5).rod("steel", [s, -0.19, z], [s + 0.2, -0.19, z + 1.05], 0.02, 0.014, 5).rod("steel", [s, 0.19, z], [s + 0.2, 0.19, z + 1.05], 0.02, 0.014, 5);
  b.box("iron", [s - 0.3, s + 0.3], [-0.05, 0.05], [z + 0.4, z + 0.52]);
}

// The open car of James Street, UW boydBraas 96: one long bench on each side, set low,
// with six rests, a roof in two steps with a curtain round it, and a dash at each end.
function jamesCar(b, o, fine, sign) {
  const { long, wide, floor: z, wall, rests = 6 } = o, h = long / 2, w = wide / 2, top = z + wall, in0 = -h + 0.5, in1 = h - 0.5, rise = 0.15, low = z - 0.16, up = top + rise * 0.7;
  underneath(b, o, w, z, fine);
  b.box("board", [-h + 0.04, h - 0.04], [-w + 0.1, w - 0.1], [z - 0.045, z]);
  for (const side of both) b.box("board", [-h + 0.2, h - 0.2], order(side * (w - 0.3), side * w), [low - 0.03, low + 0.02]);
  benches(b, in0, in1, w, low, o, fine);
  if (fine) for (const side of both) for (let i = 1; i <= rests; i++) {
    const s = mix(in0, in1, i / (rests + 1)), l = side * (AISLE + 0.09);
    b.pipe("iron", [[s, l, low + 0.8], [s, l + side * 0.16, low + 0.72], [s, l + side * 0.2, low + 0.46]], 0.014, { bend: 0.06, n: 3 });
  }
  posts(b, [-h * 0.5, 0, h * 0.5], [-h + 0.14, h - 0.14], w, z, top, o, fine);
  if (o.levers !== false) levers(b, 0, z);
  for (const way of both) dash(b, way * (h - 0.1), way, w - 0.1, z - 0.04, fine, o.panel, false);
  roofSkin(b, -h - 0.16, h + 0.16, w + 0.07, top, rise, 0.05, fine, o.roof, 0.2);
  lining(b, -h - 0.16, h + 0.16, w + 0.07, top, rise, 0.05, { ...o, frieze: 0.26 }, fine, -h - 0.16, 0.2);
  for (const side of both) b.box("walnut", [-h * 0.82, h * 0.82], order(side * (w + 0.075), side * (w + 0.1)), [top - 0.06, top + 0.01]);
  roofSkin(b, -h * 0.84, h * 0.84, w * 0.72, up, 0.24, 0.14, fine, o.roof, 0.2);
}
function gripCar(b, o, fine, sign) {
  const { long, wide, floor: z, wall, ends = 0.95 } = o, h = long / 2, w = wide / 2, top = z + wall, in0 = -h + ends, in1 = h - ends, rise = 0.17, half = 0.52, up = top + rise * 0.86;
  underneath(b, o, w, z, fine);
  b.box("board", [-h + 0.04, h - 0.04], [-w, w], [z - 0.045, z]);
  benches(b, in0, in1, w, z, o, fine);
  posts(b, [in0 + 0.03, 0, in1 - 0.03].flatMap((s, i) => (i === 1 && long > 5.4 ? [-0.6, 0.6] : [s])), [-h + 0.16, in0 - 0.04, in1 + 0.04, h - 0.16].concat(fine ? [0.02] : []), w, z, top, o, fine);
  if (o.levers !== false) levers(b, 0, z);
  for (const way of both) mesh(b, way * (h - 0.1), way, w, z, fine);
  roofSkin(b, -h - 0.16, h + 0.16, w + 0.07, top, rise, 0.06, fine, o.roof);
  lining(b, -h - 0.16, h + 0.16, w + 0.07, top, rise, 0.06, o, fine);
  deck(b, -h * 0.55, h * 0.55, half, up, 0.27, o, fine);
  lampVent(b, 0, up + 0.32, fine);
  for (const way of both) sign?.({ text: o.number, at: [way * (h * 0.55 + 0.1), 0, up + 0.13], face: way, side: 1, wide: 0.3, high: 0.18, ink: "#3a1d14" });
}

// The trailer is a closed car, with a board on its roof that names the end of the line.
function trailer(b, o, fine, sign) {
  closed(b, o, fine, sign);
  const { long, body, wide, floor: z, wall } = o, h = long / 2, top = z + wall + 0.62;
  if (o.board) {
    b.box("cream", [-body * 0.44, body * 0.44], [-0.03, 0.03], [top, top + 0.42]);
    for (const side of both) sign?.({ text: o.board, at: [0, side * 0.035, top + 0.21], side, wide: body * 0.85, high: 0.38, ink: "#4a4038" });
  }
  for (const s of o.board ? [] : [-body * 0.3, body * 0.3]) lampVent(b, s, top - 0.04, fine);
  // Springs over the boxes, and the drawbar to the grip.
  if (fine) for (const s of [-o.base / 2, o.base / 2]) for (const side of both) { b.turned("iron", [s, side * 0.65, 0.5], [s, side * 0.65, z - 0.14], [[0, 0.075], [0.2, 0.05], [0.4, 0.075], [0.6, 0.05], [0.8, 0.075], [1, 0.05]], 8); b.box("frame", [s - 0.32, s + 0.32], order(side * 0.61, side * 0.68), [0.44, 0.5]); }
  b.box("iron", [h, h + (o.gap ?? 0.4)], [-0.03, 0.03], [0.4, 0.45]);
}

// The car that is both grip and trailer: open before, closed behind.
function combination(b, o, fine, sign) {
  const { long, wide, floor: z, wall } = o, h = long / 2, w = wide / 2, top = z + wall, s1 = h - o.open, random = randomSeries(12), s0 = -h + 0.85, body = s1 - s0, n = o.windows, d = body / n, rise = 0.19, front = h - 0.95, up = top + rise * 0.88;
  underneath(b, o, w, z, fine);
  b.box("board", [-h + 0.05, h - 0.04], [-w + 0.02, w - 0.02], [z - 0.045, z]);
  for (const side of both) {
    // The panel below the windows is hollow, the one under it leans in to the sill.
    b.surface(o.panel, [[z + 0.26, w - 0.05], [z + 0.45, w - 0.035], [z + 0.78, w]].map(([y, l]) => [s0, s1].map((s) => [s, side * l, y])));
    b.surface(o.rocker ?? "cream", [[z - 0.12, w - 0.16], [z + 0.27, w - 0.045]].map(([y, l]) => [s0, s1].map((s) => [s, side * l, y])));
    if (fine) { b.box("gold", [s0 + 0.06, s1 - 0.06], order(side * (w - 0.025), side * (w - 0.018)), [z + 0.42, z + 0.43]); b.box("gold", [s0 + 0.06, s1 - 0.06], order(side * (w - 0.004), side * (w + 0.004)), [z + 0.72, z + 0.73]); }
    b.box(o.paint, [s0, s1], order(side * (w - 0.06), side * (w + 0.015)), [z + 0.76, z + 0.84]);
    for (let i = 0; i <= n; i++) b.box(o.paint, [s0 + i * d - 0.05, s0 + i * d + 0.05], order(side * (w - 0.06), side * w), [z + 0.8, top - 0.12]);
    for (let i = 0; i < n; i++) {
      const lit = random() < 0.7, a = s0 + i * d + 0.05, c = a + d - 0.1, l = side * (w - 0.035);
      toned(b, lit ? 0.18 : 0.8, () => b.face(lit ? "lit" : "jacket", [a, l, z + 0.84], [c, l, z + 0.84], [c, l, top - 0.25], [a, l, top - 0.25]));
      if (fine) b.box(o.paint, [a, c], order(l, side * (w - 0.015)), [z + 1.36, z + 1.39]);
    }
    // The step to the platform behind.
    b.box("board", [-h + 0.12, s0 - 0.1], order(side * (w - 0.12), side * (w + 0.12)), [0.33, 0.37]);
    for (const s of [-h + 0.17, s0 - 0.15]) post(b, "iron", s, side * (w - 0.05), 0.33, z - 0.05, 0.016);
    post(b, "iron", -h + 0.16, side * (w - 0.1), z, top, 0.018);
  }
  for (const [s, way] of [[s0, -1], [s1, 1]]) {
    b.box(o.paint, [s - 0.03, s + 0.03], [-w + 0.05, w - 0.05], [z, top]);
    const face = s + way * 0.035;
    b.face("jacket", ...[[-0.32, z], [0.32, z], [0.32, top - 0.2], [-0.32, top - 0.2]].map(([l, y]) => [face, l, y]));
    for (const side of both) toned(b, 0.18, () => b.face("lit", ...[[0.42, z + 0.98], [w - 0.14, z + 0.98], [w - 0.14, top - 0.28], [0.42, top - 0.28]].map(([l, y]) => [face, side * l, y])));
  }
  benches(b, s1 + 0.1, front, w, z, o, fine);
  posts(b, [front - 0.03, mix(s1, front, 0.5)], [h - 0.16, front + 0.04, mix(s1, front, 0.5)], w, z, top, o, fine);
  if (o.levers !== false) levers(b, gripAt(o), z);
  // The dash is two painted panels with a round lamp between them.
  const f = h - 0.09, face = f + 0.022;
  b.box(o.paint, [f - 0.02, f + 0.02], [-w + 0.06, w - 0.06], [z - 0.02, z + 0.9]);
  b.box("walnut", [f - 0.035, f + 0.035], [-w + 0.04, w - 0.04], [z + 0.88, z + 0.93]);
  for (const side of both) {
    b.face(o.panel, ...[[0.24, z + 0.14], [w - 0.14, z + 0.14], [w - 0.14, z + 0.78], [0.24, z + 0.78]].map(([l, y]) => [face, side * l, y]));
    if (fine) b.moulding("gold", "s", face, 1, [[0.24, z + 0.14], [w - 0.14, z + 0.14], [w - 0.14, z + 0.78], [0.24, z + 0.78]].map(([l, y]) => [side * l, y]), 0.018, 0.008);
  }
  b.turned("iron", [f, 0, z + 0.52], [f + 0.07, 0, z + 0.52], [[0, 0.17], [0.8, 0.17], [1, 0.15], [1, 0.12]], fine ? 24 : 10);
  if (o.lamp !== false) toned(b, 0.35, () => b.turned("lit", [f + 0.045, 0, z + 0.52], [f + 0.05, 0, z + 0.52], [[0, 0.13], [1, 0]], fine ? 20 : 8));
  b.surface(o.panel, [z - 0.02, z + 0.86].map((y) => Array.from({ length: 7 }, (_, i) => { const x = (i / 6) * 2 - 1; return [-h + 0.08 - 0.12 * (1 - x ** 4), x * (w - 0.1), y]; })));
  if (o.brake !== false) b.rod("brass", [-h + 0.12, 0.42, z], [-h + 0.12, 0.42, z + 1.12], 0.018, 0.018, 6).rod("brass", [-h + 0.12, 0.42, z + 1.12], [-h + 0.32, 0.42, z + 1.15], 0.014, 0.014, 5);
  roofSkin(b, -h - 0.02, h + 0.14, w + 0.1, top, rise, 0.09, fine, o.roof, 0.14);
  lining(b, -h - 0.02, h + 0.14, w + 0.1, top, rise, 0.09, { ...o, edge: o.band ?? o.panel, frieze: 0.2 }, fine, s1 + 0.1, 0.14);
  deck(b, s0 + 0.1, mix(s1, h, 0.45), w * 0.52, up, 0.32, o, fine, { lit: 0.5, random });
  for (const s of [mix(s0, s1, 0.35), mix(s1, h, 0.3)]) lampVent(b, s, up + 0.38, fine);
  words(sign, o.company, (s0 + s1) / 2, w - 0.08, z + 0.08, body * 0.92, 0.24, "#201713");
  words(sign, o.line, 0, w + 0.12, top - 0.085, long * 0.78, 0.16, "#e2c98a");
  words(sign, o.number, (s0 + s1) / 2, w + 0.008, z + 0.57, 0.42, 0.22, "#d2ab55");
  (o.front ?? [o.number, o.number]).forEach((text, i) => sign?.({ text, at: [face + 0.006, (i ? -1 : 1) * (w * 0.5 + 0.05), z + 0.46], face: 1, side: 1, wide: w - 0.45, high: o.front ? 0.34 : 0.28, ink: "#e2c98a" }));
}

export const streetcars = {
  // No. 4 in September 1884, UW prosch_washington 155, and 1887 to 1888, warner 606.
  "horse-car": { draw: closed, look: "UW curtis 2035, measured, and warner 606", long: 5.7, body: 3.9, wide: 2, base: 1.67, r: 0.36, floor: 0.6, wall: 1.9, windows: 5, vent: 1.25, paint: "cream", panel: "claret", rocker: "cream", roof: "cream", company: "SEATTLE STREET RAILWAY", band: "claret", line: "SECOND & FRONT STS", number: "4", gauge: 0.72, team: ["brown", "bay"] },
  "horse-car-open": { draw: openCar, look: "UW warner 606", long: 5.8, wide: 2, base: 1.75, floor: 0.75, wall: 2.0, benches: 4, paint: "cream", panel: "claret", roof: "cream", company: "SEATTLE STREET RAILWAY", number: "5", gauge: 0.72, team: ["brown", "brown"] },
  "grip-front": { draw: gripCar, grip: true, look: "Dorpat, 28 May 2020: grip No. 6 with trailer No. 2, June 1889", long: 4.9, wide: 2.2, base: 1.7, floor: 0.62, wall: 2.12, paint: "walnut", panel: "walnut", roof: "cream", number: "6", gap: 0.4 },
  "trailer-front": { draw: trailer, look: "Dorpat, 28 May 2020", long: 6.4, body: 4.6, wide: 2.1, base: 1.85, floor: 0.75, wall: 2.0, windows: 7, paint: "cream", panel: "olive", band: "olive", roof: "cream", monitor: true, pane: true, company: "FRONT ST. CABLE RAILWAY CO.", line: "FRONT, SECOND & DEPOT STS.", number: "2" },
  "grip-yesler": { draw: gripCar, grip: true, look: "UW curtis 424 and MOHAI imlsmohai 2723: grip No. 3 with trailer No. 4, late 1888", long: 4.7, wide: 2.2, base: 1.65, floor: 0.62, wall: 2.12, paint: "walnut", panel: "walnut", roof: "cream", number: "3", gap: 0.4 },
  "trailer-yesler": { draw: trailer, look: "UW curtis 424 and MOHAI imlsmohai 2723", long: 6.2, body: 4.4, wide: 2.1, base: 1.85, floor: 0.75, wall: 2.0, windows: 5, paint: "cream", panel: "black", band: "wine", dash: "cream", roof: "cream", monitor: true, pane: true, company: "SEATTLE CONSTRUCTION CO.", line: "SECOND, MILL & JACKSON STS.", board: "LAKE WASHINGTON", number: "4" },
  // Cars with levers for both ways, on one truck, from an account of the line. No early photograph found.
  "grip-james": { draw: jamesCar, grip: true, look: "UW boydBraas 96, about 1891, seen from one side; the size, the ends and the colours are guessed", long: 6.2, wide: 2.2, base: 1.9, floor: 0.45, wall: 2.2, paint: "walnut", panel: "ash", box: "ash", roof: "cream", number: "2" },
  // First at Cherry in 1890, UW boydBraas 4.
  "cable-front": { draw: combination, look: "UW boydBraas 4", long: 8.6, open: 3.3, wide: 2.2, base: 4.9, floor: 0.68, wall: 2.12, windows: 5, paint: "cream", panel: "olive", roof: "cream", company: "FRONT ST. CABLE RAILWAY CO.", line: "FRONT, SECOND & DEPOT STS.", number: "15" },
  "cable-madison": { draw: combination, look: "UW seattle 274, MOHAI imlsmohai 7288, colours guessed", long: 8.8, open: 3.4, wide: 2.25, base: 5, floor: 0.68, wall: 2.12, windows: 5, paint: "cream", panel: "claret", roof: "cream", company: "MADISON STREET CABLE RY.", line: "LAKE WASHINGTON AND MADISON PARK", front: ["LAKE|WASHINGTON", "MADISON|STREET"], number: "9" },
  // No. 8 about 1890, MOHAI imlsmohai 2866. The colours are guessed from the greys.
  electric: { draw: trolleyCar, motor: true, look: "MOHAI imlsmohai 2866", long: 7, body: 4.9, wide: 2.15, base: 1.85, floor: 0.88, wall: 1.95, windows: 6, arch: 0.09, paint: "cream", panel: "wine", rocker: "cream", dash: "black", roof: "cream", monitor: true, board: true, pole: 5.8, company: "SEATTLE ELECTRIC RAILWAY CO.", number: "8", front: "LAKE UNION" },
  // Car No. 1 of the line to Fremont and Green Lake, UW laroche 47. Square windows, a pale dash.
  "electric-green-lake": { draw: trolleyCar, motor: true, look: "UW laroche 47", long: 7, body: 4.9, wide: 2.15, base: 1.85, floor: 0.88, wall: 1.95, windows: 6, paint: "ash", panel: "wine", rocker: "cream", dash: "cream", dashInk: "#3a2a1c", roof: "cream", monitor: true, pole: 5.8, company: "GREEN LAKE ELECTRIC RAILWAY COMPANY", line: "LAKE UNION FREMONT AND EDGEWATER", number: "1", front: "GREEN LAKE" },
  "electric-consolidated": { draw: trolleyCar, motor: true, look: "UW seattle 64 and 882", long: 8.4, body: 3.9, wide: 2.25, base: 2, floor: 0.92, wall: 2.05, windows: 4, panes: 6, paint: "ash", panel: "wine", rocker: "cream", roof: "cream", monitor: true, vestibule: true, band: "wine", pole: 5.8, line: "SEATTLE CONSOLIDATED STREET RAILWAY COMPANY", number: "27", front: "GREEN LAKE" },
};
for (const spec of Object.values(streetcars)) { spec.far = 520; spec.near = 38; spec.beam = spec.wide; }
