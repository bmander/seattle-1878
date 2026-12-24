// Street cars: horse cars of 1884, cable trains and cars of 1887 to 1893, electric
// cars from 1889. The middle is at s = 0 and z is up from the rail. Both ends of most
// of them are alike. Nobody is aboard, and no horse stands before them.
import { randomSeries } from "../../evening.js";
import { both, house, mix, post, railing, rope, spar, toned } from "./kit.js";
import { wheel } from "./rolling.js";
import { trolleyCar } from "./electricCar.js";

const { PI, abs, cos, sin } = Math;
const order = (a, b) => (a < b ? [a, b] : [b, a]);
const words = (sign, text, s, l, z, wide, high, ink) => { if (text) for (const side of both) sign?.({ text, at: [s, side * l, z], side, wide, high, ink }); };

// The truck: two axles close together, springs above their boxes.
function running(b, base, r, g, fine, { arms = 8, motor = false } = {}) {
  for (const s of [-base / 2, base / 2]) {
    for (const side of both) {
      wheel(b, s, side * g, r, side, fine, { arms, wide: 0.08 });
      b.box("iron", [s - 0.09, s + 0.09], order(side * (g + 0.06), side * (g + 0.17)), [r - 0.09, r + 0.11]);
    }
    b.rod("iron", [s, -g - 0.1, r], [s, g + 0.1, r], 0.04, 0.04, 6);
  }
  if (motor) {
    for (const side of both) b.box("frame", [-base / 2 - 0.45, base / 2 + 0.45], order(side * (g + 0.08), side * (g + 0.14)), [r - 0.06, r + 0.08]);
    b.box("frame", [-base / 2 + 0.1, base / 2 - 0.1], [-0.45, 0.45], [0.2, r + 0.2]);
  }
}
const roofSkin = (b, s0, s1, w, z, rise, droop, fine, paint = "cream") => {
  const n = fine ? 10 : 6, m = fine ? 8 : 4, h = (s1 - s0) / 2, mid = (s0 + s1) / 2;
  b.surface(paint, Array.from({ length: m + 1 }, (_, i) => { const u = (i / m) * 2 - 1, k = droop * Math.max(0, (abs(u) - 0.68) / 0.32) ** 2; return Array.from({ length: n + 1 }, (_, j) => { const a = (PI * j) / n; return [mid + u * h, -w * cos(a) * (1 - 0.35 * Math.max(0, (abs(u) - 0.86) / 0.14) ** 2), z - k + rise * sin(a) ** 0.85]; }); }));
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
  running(b, o.base, o.r ?? 0.38, o.gauge ?? 0.53, fine, { motor: o.motor });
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
      if (fine) b.box(o.paint, [s0, s1], order(l, side * (w - 0.015)), [z + 1.32, z + 1.35]);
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
      for (const s of [half + 0.08, h - 0.12]) post(b, "brass", way * s, side * (w - 0.14), z - 0.06, top, 0.018);
    }
    if (o.vestibule) {
      const row = (y) => [-1, -0.45, 0.45, 1].map((x) => [way * (h - (abs(x) > 0.5 ? 0.28 : 0.02)), x * (w - 0.08), y]);
      for (const [y0, y1, paint, t] of [[z - 0.06, z + 0.9, o.panel, 1], [z + 0.9, z + 0.98, o.paint, 1], [top - 0.35, top, o.paint, 1]]) toned(b, t, () => { const [p, q] = [row(y0), row(y1)]; for (let i = 1; i < 4; i++) b.face(paint, p[i - 1], p[i], q[i], q[i - 1]); });
      const [p, q] = [row(z + 0.98), row(top - 0.35)];
      for (let i = 0; i < 4; i++) b.rod(o.paint, p[i], q[i], 0.04, 0.04, 4);
      toned(b, 0.8, () => { for (let i = 1; i < 4; i++) b.face("jacket", ...[[p, i - 1, 0.1], [p, i - 1, 0.9], [q, i - 1, 0.9], [q, i - 1, 0.1]].map(([row2, j, k]) => row2[j].map((x, c) => mix(x, row2[j + 1][c], k) - (c === 0 ? way * 0.01 : 0)))); });
    } else dash(b, way * (h - 0.2), way, w - 0.12, z - 0.06, fine, o.dash ?? o.panel);
    b.box("iron", order(way * (h - 0.1), way * (h + 0.12)), [-0.08, 0.08], [0.42, 0.52]);
  }
  roofSkin(b, -h + 0.02, h - 0.02, w + 0.1, top, 0.26, o.monitor ? 0.06 : 0.12, fine, o.roof);
  b.box(o.paint, [-h + 0.35, h - 0.35], [-w - 0.03, w + 0.03], [top - 0.05, top]);
  if (o.monitor) monitor(b, -half * 0.86, half * 0.86, w * 0.52, top + 0.16, 0.34, o.paint, random, fine, o.vestibule ? 0.6 : 0.95);
  if (o.pole) {
    // The trolley pole, tied down where no wire hangs, else up at the wire.
    const zt = top + (o.monitor ? 0.62 : 0.3);
    b.box("iron", [-0.35, 0.35], [-0.2, 0.2], [zt - 0.1, zt + 0.12]);
    spar(b, "ash", [0.1, 0, zt + 0.12], [-3.4, 0, o.pole], 0.028, 0.018, 5);
    b.rod("brass", [-3.4, -0.03, o.pole + 0.03], [-3.4, 0.03, o.pole + 0.03], 0.06, 0.06, 8);
    rope(b, [-3.4, 0, o.pole], [-h + 0.1, 0.3, z + 0.9], 0.008, "rope");
  }
  words(sign, o.company, 0, w - 0.02, z + 0.12, body * 0.94, 0.26, "#201713");
  words(sign, o.line, 0, w + 0.025, top - 0.18, body * 0.94, 0.2, o.band ? "#e8dcb8" : "#3a1d14");
  words(sign, o.number, 0, w + 0.02, z + 0.52, 0.42, 0.25, "#d2ab55");
  if (o.front) for (const way of both) sign?.({ text: o.front, at: [way * (h + (o.vestibule ? 0.02 : 0.03)), 0, z + 0.5], face: way, side: 1, wide: 1.1, high: 0.3, ink: "#d2ab55" });
  if (fine) for (const way of both) { b.box("black", order(way * (h + 0.02), way * (h + 0.22)), [-0.14, 0.14], [z + 0.95, z + 1.25]); toned(b, 0.35, () => b.turned("lit", [way * (h + 0.22), 0, z + 1.1], [way * (h + 0.23), 0, z + 1.1], [[0, 0.1], [1, 0]], 12)); }
}

// Benches under a roof on posts: the summer horse car and the grip car.
function openCar(b, o, fine, sign) {
  const { long, wide, floor: z, wall } = o, h = long / 2, w = wide / 2, top = z + wall;
  running(b, o.base, o.r ?? 0.36, o.gauge ?? 0.53, fine);
  b.box("frame", [-h + 0.2, h - 0.2], [-w + 0.2, w - 0.2], [z - 0.16, z - 0.06]);
  b.box("board", [-h + 0.1, h - 0.1], [-w + 0.06, w - 0.06], [z - 0.06, z]);
  const n = o.benches, room = long - 2 * (o.ends ?? 0.9), d = room / n;
  for (let i = 0; i <= n; i++) for (const side of both) post(b, o.paint, -room / 2 + i * d, side * (w - 0.08), z, top, 0.032);
  if (!o.grip) for (let i = 0; i < n; i++) {
    const s = -room / 2 + (i + 0.5) * d;
    b.box("ash", [s - 0.22, s + 0.22], [-w + 0.1, w - 0.1], [z + 0.4, z + 0.44]);
    b.box("ash", [s - 0.03, s + 0.03], [-w + 0.1, w - 0.1], [z + 0.62, z + 0.88]);
    for (const l of [-w + 0.14, w - 0.14]) b.box("walnut", [s - 0.2, s + 0.2], [l - 0.03, l + 0.03], [z, z + 0.4]);
  } else {
    // Seats face out along both sides, the levers of the grip stand in the middle.
    for (const side of both) {
      b.box("ash", [-room / 2, room / 2], order(side * (w - 0.55), side * (w - 0.12)), [z + 0.4, z + 0.44]);
      b.box("ash", [-room / 2, room / 2], order(side * (w - 0.6), side * (w - 0.55)), [z + 0.5, z + 0.9]);
      b.box(o.panel, [-room / 2, room / 2], order(side * (w - 0.52), side * (w - 0.48)), [z, z + 0.4]);
    }
    b.rod("steel", [0, 0, z], [-0.28, 0, z + 1.3], 0.03, 0.02, 6).rod("steel", [0.35, 0.12, z], [0.2, 0.12, z + 1.15], 0.025, 0.018, 6);
    b.cut("iron", "l", [-0.03, 0.03], [[-0.3, z], [0.3, z], [0.2, z + 0.5], [-0.2, z + 0.5]]);
  }
  for (const side of both) {
    b.box("board", [-room / 2 - 0.1, room / 2 + 0.1], order(side * (w - 0.02), side * (w + 0.22)), [0.32, 0.36]);
    for (const s of [-room / 2, 0, room / 2]) post(b, "iron", s, side * (w - 0.01), 0.32, z - 0.1, 0.018);
  }
  for (const side of both) b.box("cream", [-room / 2 - 0.1, room / 2 + 0.1], order(side * (w - 0.06), side * (w - 0.02)), [z - 0.2, z]);
  for (const way of both) dash(b, way * (h - 0.2), way, w - 0.12, z, fine, o.panel);
  for (const way of both) for (const side of both) post(b, "brass", way * (h - 0.22), side * (w - 0.14), z, top, 0.018);
  roofSkin(b, -h + 0.02, h - 0.02, w + 0.14, top, 0.26, 0.1, fine, o.roof);
  b.box(o.paint, [-h + 0.35, h - 0.35], [-w - 0.02, w + 0.02], [top - 0.14, top]);
  if (o.monitor) monitor(b, -h * 0.55, h * 0.55, w * 0.5, top + 0.18, 0.3, o.paint, randomSeries(8), fine);
  words(sign, o.company, 0, w - 0.01, z - 0.1, room * 0.8, 0.19, "#201713");
  words(sign, o.line, 0, w + 0.03, top - 0.07, room * 0.7, 0.16, "#3a1d14");
  if (o.number) for (const way of both) sign?.({ text: o.number, at: [way * (h + 0.0), 0, z + 0.5], face: way, side: 1, wide: 0.4, high: 0.4, ink: "#d2ab55" });
  for (const way of both) b.box("iron", order(way * (h - 0.1), way * (h + 0.1)), [-0.08, 0.08], [0.42, 0.52]);
}

// The car that is both grip and trailer: open before, closed behind.
function combination(b, o, fine, sign) {
  const { long, wide, floor: z, wall } = o, h = long / 2, w = wide / 2, top = z + wall, s1 = h - o.open, random = randomSeries(12), s0 = -h + 0.75, body = s1 - s0, n = o.windows, d = body / n;
  for (const s of [-o.base / 2, o.base / 2]) {
    for (const x of [-0.55, 0.55]) for (const side of both) wheel(b, s + x, side * 0.53, 0.33, side, fine, { wide: 0.08 });
    b.box("frame", [s - 0.8, s + 0.8], [-0.62, 0.62], [0.28, 0.42]);
  }
  b.box("frame", [-h + 0.15, h - 0.15], [-w + 0.25, w - 0.25], [z - 0.16, z - 0.05]);
  b.box("board", [-h + 0.05, h - 0.1], [-w + 0.06, w - 0.06], [z - 0.05, z]);
  for (const side of both) {
    b.surface(o.panel, [[z - 0.16, w - 0.14], [z + 0.3, w - 0.05], [z + 0.78, w]].map(([y, l]) => [s0, s1].map((s) => [s, side * l, y])));
    b.surface("cream", [[z - 0.18, w - 0.11], [z + 0.2, w - 0.05]].map(([y, l]) => [s0, s1].map((s) => [s, side * l, y])));
    b.box(o.paint, [s0, s1], order(side * (w - 0.06), side * (w + 0.015)), [z + 0.76, z + 0.84]);
    for (let i = 0; i <= n; i++) b.box(o.paint, [s0 + i * d - 0.05, s0 + i * d + 0.05], order(side * (w - 0.06), side * w), [z + 0.8, top - 0.2]);
    for (let i = 0; i < n; i++) { const lit = random() < 0.7, a = s0 + i * d + 0.05, c = a + d - 0.1, l = side * (w - 0.035); toned(b, lit ? 0.18 : 0.8, () => b.face(lit ? "lit" : "jacket", [a, l, z + 0.84], [c, l, z + 0.84], [c, l, top - 0.25], [a, l, top - 0.25])); }
    // The open end: seats that face out, posts, a step along the side.
    b.box("ash", [s1 + 0.12, h - 0.95], order(side * (w - 0.52), side * (w - 0.1)), [z + 0.4, z + 0.44]);
    b.box("ash", [s1 + 0.12, h - 0.95], order(side * (w - 0.57), side * (w - 0.52)), [z + 0.5, z + 0.88]);
    b.box(o.panel, [s1 + 0.12, h - 0.95], order(side * (w - 0.5), side * (w - 0.46)), [z, z + 0.4]);
    for (const s of [mix(s1, h - 0.95, 0.5), h - 0.95, h - 0.22]) post(b, o.paint, s, side * (w - 0.08), z, top, 0.03);
    b.box("board", [s1 + 0.1, h - 0.3], order(side * (w - 0.02), side * (w + 0.2)), [0.32, 0.36]);
    b.box("board", [-h + 0.15, s0 - 0.1], order(side * (w - 0.1), side * (w + 0.14)), [0.32, 0.36]);
    for (const s of [s1 + 0.15, h - 0.4, -h + 0.2, s0 - 0.15]) post(b, "iron", s, side * (w - 0.05), 0.32, z - 0.05, 0.018);
    post(b, "brass", -h + 0.2, side * (w - 0.12), z, top, 0.02);
  }
  for (const s of [s0, s1]) { b.box(o.paint, [s - 0.03, s + 0.03], [-w + 0.05, w - 0.05], [z, top]); for (const way of both) b.face("jacket", ...[[-0.32, z], [0.32, z], [0.32, top - 0.2], [-0.32, top - 0.2]].map(([l, y]) => [s + way * 0.035, l, y])); }
  b.rod("steel", [h - 1.7, 0, z], [h - 1.95, 0, z + 1.3], 0.03, 0.02, 6).rod("steel", [h - 1.35, 0.12, z], [h - 1.5, 0.12, z + 1.15], 0.025, 0.018, 6);
  dash(b, h - 0.2, 1, w - 0.1, z, fine, o.panel);
  railing(b, [[-h + 0.12, -w + 0.12, z], [-h + 0.12, w - 0.12, z]], 0.9, { paint: "iron", r: 0.015, every: 0.3 }, fine);
  roofSkin(b, -h + 0.02, h - 0.02, w + 0.12, top, 0.26, 0.08, fine, o.roof);
  b.box(o.paint, [-h + 0.3, h - 0.3], [-w - 0.02, w + 0.02], [top - 0.18, top]);
  monitor(b, -h * 0.74, h * 0.74, w * 0.52, top + 0.16, 0.36, o.paint, random, fine, 0.5);
  words(sign, o.company, (s0 + s1) / 2, w - 0.02, z + 0.03, body * 0.92, 0.24, "#201713");
  words(sign, o.line, 0, w + 0.03, top - 0.09, long * 0.6, 0.18, "#3a1d14");
  sign?.({ text: o.number, at: [h + 0.02, 0, z + 0.5], face: 1, side: 1, wide: 0.45, high: 0.42, ink: "#d2ab55" });
  b.box("black", [h, h + 0.22], [-0.15, 0.15], [z + 0.95, z + 1.27]);
  toned(b, 0.35, () => b.turned("lit", [h + 0.22, 0, z + 1.11], [h + 0.23, 0, z + 1.11], [[0, 0.11], [1, 0]], 12));
}

export const streetcars = {
  // No. 4 in September 1884, UW prosch_washington 155, and 1887 to 1888, warner 606.
  "horse-car": { draw: closed, look: "UW prosch_washington 155 and warner 606", long: 5.9, body: 4.1, wide: 2, base: 1.75, floor: 0.75, wall: 2.0, windows: 6, paint: "cream", panel: "claret", rocker: "cream", roof: "cream", company: "SEATTLE STREET RAILWAY", band: "claret", line: "SECOND & FRONT STS", number: "4", gauge: 0.5 },
  "horse-car-open": { draw: openCar, look: "UW warner 606", long: 5.8, wide: 2, base: 1.75, floor: 0.75, wall: 2.0, benches: 4, paint: "cream", panel: "claret", roof: "cream", company: "SEATTLE STREET RAILWAY", number: "5", gauge: 0.5 },
  "grip-front": { draw: openCar, grip: true, look: "Dorpat, 28 May 2020: grip No. 6 with trailer No. 2, June 1889", long: 4.9, wide: 2.05, base: 1.7, floor: 0.78, wall: 2.05, benches: 3, ends: 0.8, paint: "cream", panel: "olive", roof: "cream", monitor: true, company: "FRONT ST. CABLE RY.", number: "6" },
  "trailer-front": { draw: closed, look: "Dorpat, 28 May 2020", long: 6.4, body: 4.6, wide: 2.05, base: 1.85, floor: 0.75, wall: 2.0, windows: 6, paint: "cream", panel: "olive", roof: "cream", monitor: true, company: "FRONT STREET CABLE RAILWAY", number: "2", gap: 0.4 },
  "grip-yesler": { draw: openCar, grip: true, look: "build after the Front Street grip, no photograph found", long: 4.7, wide: 2.05, base: 1.65, floor: 0.78, wall: 2.05, benches: 3, ends: 0.8, paint: "cream", panel: "wine", roof: "cream", company: "LAKE WASHINGTON", number: "3" },
  "trailer-yesler": { draw: closed, look: "build after the Front Street trailer, no photograph found", long: 6.6, body: 4.8, wide: 2.05, base: 1.9, floor: 0.75, wall: 2.0, windows: 6, paint: "cream", panel: "wine", roof: "cream", monitor: true, company: "SEATTLE & LAKE WASHINGTON", line: "LESCHI PARK", number: "3", gap: 0.4 },
  // First at Cherry in 1890, UW boydBraas 4.
  "cable-front": { draw: combination, look: "UW boydBraas 4", long: 9, open: 3.2, wide: 2.2, base: 5, floor: 0.8, wall: 2.1, windows: 6, paint: "cream", panel: "olive", roof: "cream", company: "FRONT STREET CABLE RAILWAY", number: "15" },
  "cable-madison": { draw: combination, look: "UW seattle 175 for the type, colours guessed", long: 9.4, open: 3.4, wide: 2.25, base: 5.2, floor: 0.8, wall: 2.1, windows: 6, paint: "cream", panel: "claret", roof: "cream", company: "MADISON STREET CABLE RY.", line: "MADISON PARK", number: "9" },
  // No. 8 about 1890, MOHAI imlsmohai 2866. The colours are guessed from the greys.
  electric: { draw: trolleyCar, motor: true, look: "MOHAI imlsmohai 2866", long: 7, body: 4.9, wide: 2.15, base: 1.85, floor: 0.88, wall: 1.95, windows: 6, arch: 0.09, paint: "cream", panel: "wine", rocker: "cream", dash: "black", roof: "cream", monitor: true, board: true, pole: 5.8, company: "SEATTLE ELECTRIC RAILWAY CO.", number: "8", front: "LAKE UNION" },
  // Car No. 1 of the line to Fremont and Green Lake, UW laroche 47. Square windows, a pale dash.
  "electric-green-lake": { draw: trolleyCar, motor: true, look: "UW laroche 47", long: 7, body: 4.9, wide: 2.15, base: 1.85, floor: 0.88, wall: 1.95, windows: 6, paint: "ash", panel: "wine", rocker: "cream", dash: "cream", dashInk: "#3a2a1c", roof: "cream", monitor: true, pole: 5.8, company: "GREEN LAKE ELECTRIC RAILWAY COMPANY", line: "LAKE UNION FREMONT AND EDGEWATER", number: "1", front: "GREEN LAKE" },
  "electric-consolidated": { draw: trolleyCar, motor: true, look: "UW seattle 64 and 882", long: 8.4, body: 3.9, wide: 2.25, base: 2, floor: 0.92, wall: 2.05, windows: 4, panes: 6, paint: "ash", panel: "wine", rocker: "cream", roof: "cream", monitor: true, vestibule: true, band: "wine", pole: 5.8, line: "SEATTLE CONSOLIDATED STREET RAILWAY COMPANY", number: "27", front: "GREEN LAKE" },
};
for (const spec of Object.values(streetcars)) { spec.far = 520; spec.near = 38; spec.beam = spec.wide; }
