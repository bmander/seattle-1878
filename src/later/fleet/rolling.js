// Trains of the 1880s: engines, tenders, coaches and freight cars. The middle of
// each is at s = 0, z is up from the rail. The narrow gauge is the three feet of the
// Columbia & Puget Sound, all else runs on standard track.
import { randomSeries } from "../../evening.js";
import { airPump, cappedStack, plainDome } from "../../engines/fittings.js";
import { both, house, mix, post, railing, rope, spar, toned } from "./kit.js";

const { PI, cos, max, min, sin } = Math;
const gauges = { narrow: 0.457, standard: 0.7175 };
const arc = (n, a, b, at) => Array.from({ length: n + 1 }, (_, i) => at(a + ((b - a) * i) / n));

// A small wheel is a plate. Drivers and leading wheels have arms.
export function wheel(b, s, l, r, side, fine, { arms = 0, paint = "iron", weight = 0, wide = 0.12 } = {}) {
  const at = (x) => [s, l + side * x, r], n = fine ? 26 : 12;
  b.turned("worn", at(-wide / 2), at(wide / 2), [[0, r + 0.025], [0.25, r + 0.025], [0.3, r], [1, r - 0.005], [1, r * (arms ? 0.86 : 0.8)], ...(arms ? [[0, r * 0.86], [0, r + 0.025]] : [])], n);
  if (!arms) return b.turned(paint, at(wide / 2 - 0.02), at(wide / 2), [[0, r * 0.82], [0.2, r * 0.3], [1, r * 0.26], [1, 0]], n);
  b.turned(paint, at(-wide / 2), at(wide / 2 + 0.03), [[0, 0], [0, r * 0.18], [1, r * 0.18], [1, 0]], 10);
  const m = fine ? arms : 6;
  for (let i = 0; i < m; i++) {
    const a = ((i + 0.5) * 2 * PI) / m, p = (k) => [s + r * k * cos(a), l, r + r * k * sin(a)];
    b.turned(paint, p(0.12), p(0.88), [[0, r * 0.06], [1, r * 0.045]], fine ? 5 : 3);
  }
  if (weight) b.cut(paint, "l", [l - 0.04, l + 0.04], [...arc(8, PI - 0.75, PI + 0.75, (a) => [s + r * 0.88 * cos(a + weight), r + r * 0.88 * sin(a + weight)]), ...arc(8, PI + 0.75, PI - 0.75, (a) => [s + r * 0.52 * cos(a + weight), r + r * 0.52 * sin(a + weight)])]);
  return b;
}
const axle = (b, s, g, r, fine, o) => { for (const side of both) wheel(b, s, side * (g + 0.03), r, side, fine, o); b.rod("iron", [s, -g, r], [s, g, r], 0.05, 0.05, 6); };
// A truck of the diamond pattern.
function truck(b, s, g, { r = 0.42, base = 1.5, beam = "board" } = {}, fine) {
  for (const x of both) axle(b, s + (x * base) / 2, g, r, fine);
  for (const side of both) {
    const l = side * (g + 0.2);
    if (fine) {
      const line = (points) => b.pipe("frame", points.map(([x, z]) => [s + x, l, z]), 0.028, { n: 4, bend: 0.08 });
      line([[-base / 2, r + 0.13], [-0.28, r + 0.2], [0.28, r + 0.2], [base / 2, r + 0.13]]);
      line([[-base / 2, r + 0.06], [-0.28, r - 0.17], [0.28, r - 0.17], [base / 2, r + 0.06]]);
      for (const x of both) b.box("iron", [s + (x * base) / 2 - 0.11, s + (x * base) / 2 + 0.11], [l - 0.08, l + 0.08], [r - 0.12, r + 0.14]);
      b.box("frame", [s - 0.24, s + 0.24], [l - 0.06, l + 0.06], [r - 0.14, r + 0.17]);
    } else b.box("frame", [s - base / 2, s + base / 2], [l - 0.04, l + 0.04], [r - 0.08, r + 0.12]);
  }
  b.box(beam, [s - 0.16, s + 0.16], [-g - 0.25, g + 0.25], [r - 0.02, r + 0.24]);
}
const coupler = (b, s, way, z = 0.85) => { b.box("iron", way > 0 ? [s, s + 0.33] : [s - 0.33, s], [-0.09, 0.09], [z - 0.09, z + 0.09]); };
const words = (sign, text, s, l, z, wide, high, ink, caps) => { for (const side of both) sign?.({ text, at: [s, side * l, z], side, wide, high, ink, caps }); };

// --- Engines ---
function engine(b, o, fine, sign) {
  const { long, gauge, drivers, r, lead, boiler: R, axis, cab, stack } = o, g = gauges[gauge], h = long / 2;
  // All places are given from the front of the pilot back.
  const S = (x) => h - x;
  const front = S(o.front), fire = S(o.fire), cyl = S(o.cylinder);
  for (const x of drivers) axle(b, S(x), g, r, fine, { arms: 12, weight: 0.9, paint: o.wheels ?? "iron", wide: 0.14 });
  // Tires with their faces painted.
  if (o.tyre) for (const x of drivers) for (const side of both) { const l = side * (g + 0.1); b.turned(o.tyre, [S(x), l, r], [S(x), l + side * 0.006, r], [[0, r * 0.99], [1, r * 0.99], [1, r * 0.88], [0, r * 0.88]], fine ? 26 : 12); }
  for (const x of lead) axle(b, S(x), g, o.small, fine, { arms: 0 });
  if (lead.length > 1) for (const side of both) b.box("frame", [S(lead[1]) - 0.1, S(lead[0]) + 0.1], [side * (g + 0.14), side * (g + 0.18)].sort((p, q) => p - q), [o.small, o.small + 0.16]);
  // Frame, cylinders with their steam chests, rods. lift is how much higher the cylinders lie than the axles.
  const cz = r + (o.lift ?? 0);
  for (const side of both) {
    b.box("frame", [S(o.deck ?? o.cabEnd), front], [side * g - 0.06, side * g + 0.06], [r + 0.02, r + 0.2]);
    const l = side * (g + 0.33);
    b.turned("jacket", [cyl - 0.36, l, cz + 0.02], [cyl + 0.36, l, cz + 0.02], [[0, 0], [0, 0.3], [0.08, 0.3], [0.1, 0.27], [0.9, 0.27], [0.92, 0.3], [1, 0.3], [1, 0]], fine ? 20 : 10);
    b.box("black", [cyl - 0.3, cyl + 0.3], [l - 0.2, l + 0.2], [cz + 0.27, cz + 0.55]);
    const pins = drivers.map((x) => S(x)), a = 0.9 + (side > 0 ? PI / 2 : 0), dx = 0.28 * cos(a), dz = 0.28 * sin(a);
    const pin = (s) => [s + dx, l - side * 0.12, r + dz], main = pin(pins[min(1, pins.length - 1)]);
    b.rod("steel", pin(pins[0]), pin(pins.at(-1)), 0.045, 0.045, 5);
    const cross = [cyl - 0.95 + dx, l, cz + 0.02];
    b.rod("steel", [cyl - 0.3, l, cz + 0.02], cross, 0.035, 0.035, 6).rod("steel", cross, [main[0], l, main[2]], 0.05, 0.05, 5);
    for (const z of [-0.12, 0.16]) b.box("steel", [cyl - 1.45, cyl - 0.36], [l - 0.04, l + 0.04], [cz + z, cz + z + 0.05]);
    // The running board.
    const top = o.board ?? axis - 0.27;
    b.box(o.boardPaint ?? "wine", [S(o.hem ? o.cabEnd : o.cabStart), o.boards ? S(o.boards) : cyl + 0.4], [side * (g + 0.1), side * (o.wide / 2 - 0.05)].sort((p, q) => p - q), [top - 0.05, top]);
  }
  // Boiler, smokebox with its door, firebox.
  // swell is how much wider the boiler is over the firebox. A straight one is of one width.
  const sides = fine ? 30 : 14, swell = o.swell ?? 1.12;
  b.turned("jacket", [fire, 0, axis], [S(o.front + o.smoke), 0, axis], o.straight ? [[0, R * 1.02], [0.3, R * 1.02], [0.36, R], [1, R]] : [[0, R * swell], [0.34, R * swell], [0.5, R], [1, R]], sides);
  b.turned("soot", [S(o.front + o.smoke), 0, axis], [front, 0, axis], [[0, R * 1.02], [0.94, R * 1.02], [1, R * 0.96], [1, 0]], sides);
  b.turned("black", [front, 0, axis], [front + 0.12, 0, axis], [[0, R * 0.78], [0.4, R * 0.74], [1, R * 0.2], [1, 0]], sides);
  if (fine) for (const k of [0.25, 0.55, 0.8]) b.turned(o.bands ?? "brass", [mix(fire, S(o.front + o.smoke), k) - 0.03, 0, axis], [mix(fire, S(o.front + o.smoke), k) + 0.03, 0, axis], [[0, R * (k < 0.3 && !o.straight ? swell + 0.01 : 1.04)], [1, R * (k < 0.3 && !o.straight ? swell + 0.01 : 1.04)]], sides);
  b.box("frame", [S(o.cabStart + 0.5), S(o.firebox)], [-g + 0.05, g - 0.05], [r * 0.6, axis - R * 0.5]);
  b.box("black", [cyl - 0.35, cyl + 0.35], [-g - 0.1, g + 0.1], [r, axis - R * 0.6]);
  // Domes, bell, stack, lamp.
  const dome = (x, w, high, paint = "jacket") => b.turned(paint, [S(x), 0, axis + R * 0.86], [S(x), 0, axis + R + high], [[0, w * 1.3], [0.14, w * 1.05], [0.2, w], [0.74, w], [0.8, w * 1.06], [0.9, w * 0.8], [1, 0]], fine ? 20 : 10);
  const [sand, steam] = o.domes ?? [[0.26, 0.55], [0.34, 0.75]];
  if (o.plainDomes) for (const [x, [w, high]] of [[o.sand, sand], [o.steam, steam]]) plainDome(b, S(x), axis, R, w, high, "jacket", fine ? 18 : 12);
  else {
    dome(o.sand, ...sand, "black");
    dome(o.steam, ...steam);
  }
  if (o.pump) airPump(b, S(o.pump[0]), ...o.pump.slice(1), fine ? 10 : 8);
  if (fine) {
    const s = S(o.bell), z = axis + R;
    for (const side of both) b.rod("iron", [s, side * 0.22, z - 0.1], [s, side * 0.16, z + 0.5], 0.025, 0.025, 5);
    b.turned("brass", [s, 0, z + 0.12], [s, 0, z + 0.52], [[0, 0.19], [0.2, 0.15], [0.7, 0.11], [1, 0.03]], 14);
    const [l, z1, to] = o.rail ? [o.rail[0], o.rail[1], S(o.rail[2])] : [0.62 * R + 0.4, axis + R * 0.6, front - 0.1];
    for (const side of [1, -1]) b.pipe("brass", [[S(o.cabStart), side * l, z1], [to, side * l, z1]], 0.022, { n: 5 });
  }
  const sx = S(o.stackAt), foot = axis + R * 0.9, n = fine ? 22 : 11;
  if (stack === "diamond") b.turned("black", [sx, 0, foot], [sx, 0, o.top], [[0, 0.3], [0.1, 0.2], [0.42, 0.21], [0.66, 0.66], [0.72, 0.67], [1, 0.36], [1, 0.3], [0.9, 0.05]], n);
  else if (stack === "cap") b.turned("black", [sx, 0, foot], [sx, 0, o.top], [[0, 0.24], [0.06, 0.2], [0.09, 0.165], [0.9, 0.175], [0.93, 0.21], [0.98, 0.26], [1, 0.26], [1, 0.17], [0.94, 0.03]], n);
  else if (stack === "capped") cappedStack(b, sx, foot, o.top, 0.262, 0.46, 0.28, n);
  else b.turned("black", [sx, 0, foot], [sx, 0, o.top], [[0, 0.33], [0.12, 0.2], [0.9, 0.24], [0.91, 0.29], [1, 0.29], [1, 0.23], [0.94, 0.03]], n);
  const lamp = S(o.lamp), lz = axis + R * (o.lampLow ? 0.55 : 1.05) + (o.lampUp ?? 0), lh = o.lampHigh ?? 0.62;
  b.box("black", [lamp - 0.24, lamp + 0.24], [-0.28, 0.28], [lz, lz + lh]);
  if (o.vent) b.turned("black", [lamp, 0, lz + 0.6], [lamp, 0, lz + 0.62 + o.vent], [[0, 0.2], [0.2, 0.12], [0.6, 0.12], [0.62, 0.17], [0.8, 0.17], [1, 0.12], [1, 0]], n);
  if (o.lampHigh) b.turned("black", [lamp, 0, lz + lh], [lamp, 0, lz + lh + 0.26], [[0, 0.17], [0.2, 0.12], [0.75, 0.13], [0.8, 0.16], [1, 0.1], [1, 0]], n);
  b.turned("brass", [lamp + 0.24, 0, lz + lh / 2 - 0.01], [lamp + 0.29, 0, lz + lh / 2 - 0.01], [[0, 0.26], [1, 0.26]], n);
  toned(b, 0.3, () => b.turned("lit", [lamp + 0.27, 0, lz + lh / 2 - 0.01], [lamp + 0.28, 0, lz + lh / 2 - 0.01], [[0, 0.23], [1, 0]], n));
  b.box("black", o.lampUp ? [lamp - 0.3, lamp + 0.3] : [front - 0.1, lamp + 0.2], [-0.22, 0.22], [lz - 0.06, lz]);
  if (o.lampUp) b.box("black", [lamp - 0.2, lamp + 0.2], [-0.16, 0.16], [axis + R * 0.95, lz - 0.05]);
  // Pilot of slats, buffer beam.
  const bz = 0.95, bs = S(o.pilot);
  b.box(o.beamPaint ?? o.slats ?? "red", [bs - 0.12, bs + 0.08], [-o.wide / 2 + 0.12, o.wide / 2 - 0.12], [bz - 0.15, bz + 0.13]);
  const slats = fine ? 9 : 5;
  if (!o.step) for (const side of both) for (let i = 0; i <= slats; i++) {
    const k = i / slats, l = side * (o.wide / 2 - 0.2) * k, tip = [h - (h - bs) * k * 0.92, l, 0.13];
    spar(b, o.slats ?? "red", tip, [bs + 0.08, l * 0.8, bz - 0.05 + (o.rise ?? 0)], 0.04, 0.04, 4);
    if (i) { const j = (i - 1) / slats; spar(b, o.slats ?? "red", [h - (h - bs) * j * 0.92, side * (o.wide / 2 - 0.2) * j, 0.13], tip, 0.045, 0.045, 4); }
  }
  else b.box("board", [bs + 0.1, bs + 0.42], [-1.1, 1.1], [0.3, 0.35]).box("iron", [bs + 0.04, bs + 0.14], [-0.9, -0.8], [0.3, bz]).box("iron", [bs + 0.04, bs + 0.14], [0.8, 0.9], [0.3, bz]);
  coupler(b, bs, 1, bz);
  // Cab.
  const c0 = S(o.cabEnd), c1 = S(o.cabStart), w = o.wide / 2, floor = o.floor ?? 1.25, eave = o.eave, skirt = o.skirt ?? 0.35, hood = o.hood ?? 0.35, low = o.hem ?? floor - skirt;
  for (const side of both) {
    const l = [side * (w - 0.05), side * w].sort((p, q) => p - q);
    b.cut(cab, "l", l, [[c0 + 0.02, low], [c1, low], [c1, eave], [c0 + 0.02, eave]], { holes: [[[c0 + 0.16, floor + 0.95], [(c0 + c1) / 2 - 0.05, floor + 0.95], [(c0 + c1) / 2 - 0.05, eave - 0.2], [c0 + 0.16, eave - 0.2]], [[(c0 + c1) / 2 + 0.08, floor + 0.95], [c1 - 0.14, floor + 0.95], [c1 - 0.14, eave - 0.2], [(c0 + c1) / 2 + 0.08, eave - 0.2]]] });
  }
  // Where the sides of the cab end on the running boards, it is dark between those and its floor.
  if (o.hem) for (const side of both) b.box("black", [c0 + 0.02, c1], [side * (w - 0.05), side * (w - 0.01)].sort((p, q) => p - q), [floor - 0.06, o.hem]);
  b.box(cab, [c1 - 0.05, c1], [-w, w], [axis + R * 0.4, eave + 0.05]);
  for (const side of both) b.face("jacket", ...[[0.62, eave - 0.75], [0.95, eave - 0.75], [0.95, eave - 0.15], [0.62, eave - 0.15]].map(([l, z]) => [c1 + 0.01, side * w * l, z]));
  b.box("floor", [c0, c1], [-w, w], [floor - 0.06, floor]);
  b.box("soot", [c1 - 0.7, c1 - 0.05], [-0.55, 0.55], [floor, axis + R]);
  const rim = arc(10, 0, PI, (a) => [-(w + 0.12) * cos(a), eave + 0.03 + (o.crown ?? 0.26) * sin(a)]);
  if (o.leaf) for (const side of both) b.cut(cab, "l", [side * (w - 0.05), side * (w - 0.015)].sort((p, q) => p - q), [[c1, floor + 0.36], [c1 + o.leaf, floor + 0.36], [c1 + o.leaf, eave - 0.12], [c1, eave - 0.12]], { holes: [[[c1 + 0.05, floor + 1], [c1 + o.leaf - 0.05, floor + 1], [c1 + o.leaf - 0.05, eave - 0.2], [c1 + 0.05, eave - 0.2]]] });
  b.surface("roof", [c0 - hood, c1 + 0.12].map((s) => rim.map(([l, z]) => [s, l, z])));
  b.box(cab, [c0 - hood, c1 + 0.12], [-w - 0.12, w + 0.12], [eave - 0.03, eave + 0.03]);
  if (o.name) words(sign, o.name, (c0 + c1) / 2, w + 0.02, o.hem ? o.hem + 0.27 : floor + 0.35, c1 - c0 - 0.2, o.nameHigh ?? 0.26, "#c8a04a", o.caps);
  // Her number stands on the sand dome.
  if (o.numeral) words(sign, o.numeral, S(o.sand), sand[0] + 0.012, axis + R + 0.36, 0.2, 0.27, "#c8a04a");
  // A tank engine carries its water and coal behind the cab, on a truck of its own.
  if (o.tank) {
    const t0 = -h + 0.45, z1 = o.tank;
    b.box("black", [t0, c0 - 0.02], [-w + 0.05, w - 0.05], [floor - 0.1, z1]);
    b.box("coal", [t0 + 0.2, c0 - 0.3], [-w + 0.3, w - 0.3], [z1, z1 + 0.2]);
    for (const side of both) b.stripe("gold", "l", side * (w - 0.04), side, [[t0 + 0.12, floor + 0.05], [c0 - 0.12, floor + 0.05], [c0 - 0.12, z1 - 0.12], [t0 + 0.12, z1 - 0.12]], 0.02);
    truck(b, S(o.trail), g, { r: 0.38, base: 1.4 }, fine);
    b.box("frame", [t0 - 0.1, S(o.fire)], [-0.5, 0.5], [0.85, floor - 0.1]);
    coupler(b, t0 - 0.05, -1);
    words(sign, o.lettering, (t0 + c0) / 2, w - 0.02, mix(floor, z1, 0.5), c0 - t0 - 0.35, 0.3, "#c8a04a");
  }
}
function tender(b, o, fine, sign) {
  const h = o.long / 2, g = gauges[o.gauge], w = o.wide / 2, [t0, t1] = [-h + (o.tank?.[0] ?? 0.35), h - (o.tank?.[1] ?? 0.2)], z = o.deck ?? 1.02, deep = o.deck ? 0.3 : 0.22;
  for (const s of [-o.base / 2, o.base / 2]) truck(b, s + (o.shift ?? 0), g, { r: o.r ?? 0.38, base: o.truck ?? 1.35 }, fine);
  b.box("frame", [-h + 0.2, h - 0.1], [-w, w], [z - deep, z]);
  b.block(o.paint ?? "black", [o.tail ? -h + o.tail : t0, t1 - 0.7], [-w + 0.06, w - 0.06], [z, z + o.high], 0.05);
  for (const side of both) b.box(o.paint ?? "black", [t1 - 0.75, o.leg ? h - o.leg : t1], [side * w - side * 0.5, side * (w - 0.06)].sort((p, q) => p - q), [z, z + o.high]);
  // The flare of the coal boards, and the coal.
  b.surface(o.paint ?? "black", [[z + o.high, 0.06], [z + o.high + 0.22, -0.08]].map(([y, i]) => [[t1 - 0.1, w - i], [t0 + i, w - i], [t0 + i, -w + i], [t1 - 0.1, -w + i]].map(([s, l]) => [s, l, y])));
  const random = randomSeries(17);
  b.surface(o.wood ? "bark" : "coal", Array.from({ length: 8 }, (_, i) => Array.from({ length: 6 }, (_, j) => [mix(-0.2, t1 - 0.15, i / 7), mix(-w + 0.14, w - 0.14, j / 5), z + o.high + 0.1 + 0.45 * sin((PI * j) / 5) * (0.4 + 0.6 * sin((PI * (i + 1)) / 9)) * (0.8 + 0.4 * random())])));
  b.rod("black", [t0 + 0.55, 0, z + o.high], [t0 + 0.55, 0, z + o.high + 0.16], 0.24, 0.24, 12);
  coupler(b, -h + 0.2, -1);
  // Boxes for tools along the coal and across the back, and a line of gilt round the lettering.
  if (o.boxes) {
    for (const side of both) b.box("walnut", [h - 2.25, h - 0.8], [side * (w - 0.4), side * (w - 0.04)].sort((p, q) => p - q), [z + o.high + 0.18, z + o.high + 0.34]);
    b.box("walnut", [-h + 0.45, -h + 1.15], [-w + 0.3, w - 0.3], [z + o.high, z + o.high + 0.42]);
    if (fine) for (const side of both) b.stripe("gold", "l", side * (w - 0.056), side, [[-h + 0.77, z + 0.12], [h - 0.54, z + 0.12], [h - 0.54, z + o.high - 0.08], [-h + 0.77, z + o.high - 0.08]], 0.016);
  }
  if (o.lettering) words(sign, o.lettering, o.tank ? (t0 + t1) / 2 : o.boxes ? 0.14 : -0.3, w - 0.03, z + o.high * 0.52, o.tank ? t1 - t0 - 0.3 : o.boxes ? 3.8 : o.long - 1.9, o.tall ?? 0.32, o.ink ?? "#c8a04a", o.caps);
}

// --- Freight cars ---
export function under(b, o, fine) {
  const h = o.long / 2, g = gauges[o.gauge], w = o.wide / 2, z = o.floor;
  for (const s of [-o.base / 2, o.base / 2]) truck(b, s, g, { r: o.r ?? 0.42, base: o.gauge === "narrow" ? 1.25 : 1.52 }, fine);
  b.box(o.sill ?? "board", [-h, h], [-w, w], [z - 0.24, z]);
  // Truss rods under the floor.
  for (const l of fine ? [-0.6, 0.6] : []) b.pipe("iron", [[-h + 0.1, l, z - 0.24], [-0.9, l, z - 0.52], [0.9, l, z - 0.52], [h - 0.1, l, z - 0.24]], 0.02, { n: 4 });
  for (const way of both) {
    coupler(b, way * h, way, z - 0.14);
    if (o.brake !== false && way > 0) { b.rod("iron", [h + 0.08, w * 0.5, z - 0.2], [h + 0.08, w * 0.5, z + (o.shaft ?? 0.9)], 0.018, 0.018, 4); b.ring("iron", [h + 0.08, w * 0.5, z + (o.shaft ?? 0.9)], [0, 0, 1], 0.2, 0.014, 12, 4); }
  }
}
function boxCar(b, o, fine, sign) {
  const h = o.long / 2, w = o.wide / 2, z = o.floor, top = z + o.high, tone = o.tone ?? 1;
  under(b, { ...o, shaft: o.high + 0.55 }, fine);
  toned(b, tone, () => {
    b.along = "z";
    b.box(o.paint, [-h, h], [-w, w], [z, top]);
    for (const side of both) {
      const l = side * (w + 0.03);
      b.box(o.paint, [-0.85, 0.85], [side * w, side * (w + 0.05)].sort((p, q) => p - q), [z + 0.04, top - 0.08]);
      b.box("iron", [-1.75, 0.95], [side * w, l].sort((p, q) => p - q), [top - 0.06, top - 0.02]);
      if (fine) for (let s = -h + 0.3; s < h; s += 0.3) if (Math.abs(s) > 0.9) toned(b, tone * 0.72, () => b.face(o.paint, [s, side * (w + 0.004), z], [s + 0.02, side * (w + 0.004), z], [s + 0.02, side * (w + 0.004), top], [s, side * (w + 0.004), top]));
    }
    for (const way of both) b.cut(o.paint, "s", [way * h, way * (h - 0.04)].sort((p, q) => p - q), [[-w, top], [w, top], [0, top + 0.32]]);
    b.along = null;
  });
  for (const side of both) b.surface("roof", [[side * (w + 0.12), top - 0.03], [0, top + 0.35]].map(([l, y]) => [-h - 0.1, h + 0.1].map((s) => [s, l, y])));
  b.box("board", [-h - 0.12, h + 0.12], [-0.23, 0.23], [top + 0.4, top + 0.43]);
  if (fine) for (const [s, side] of [[h - 0.3, 1], [-h + 0.3, -1]]) for (let i = 0; i < 6; i++) b.rod("iron", [s - 0.2, side * (w + 0.05), z + 0.2 + i * 0.36], [s + 0.2, side * (w + 0.05), z + 0.2 + i * 0.36], 0.012, 0.012, 4);
  if (o.lettering) words(sign, o.lettering, -h * 0.56, w + 0.03, z + o.high * 0.62, h * 0.76, o.lettering.includes("|") ? 1.25 : 0.4, o.ink ?? "#d9d2bf");
  if (o.number) words(sign, o.number, h * 0.6, w + 0.03, z + o.high * 0.68, 0.9, 0.26, o.ink ?? "#d9d2bf");
}
function gondola(b, o, fine, sign) {
  const h = o.long / 2, w = o.wide / 2, z = o.floor, random = randomSeries(7 + Math.round(o.long * 10));
  under(b, { ...o, shaft: o.high + 0.4 }, fine);
  const planks = fine ? 4 : 1, t = o.high / planks;
  for (let i = 0; i < planks; i++) {
    const y = [z + i * t, z + (i + 1) * t - (fine ? 0.012 : 0)];
    toned(b, 0.85 + 0.3 * random(), () => {
      for (const side of both) b.box(o.paint, [-h, h], [side * (w - 0.06), side * w].sort((p, q) => p - q), y);
      for (const way of both) b.box(o.paint, [way * (h - 0.06), way * h].sort((p, q) => p - q), [-w, w], y);
    });
  }
  for (const side of both) for (let i = 0; i < 6; i++) { const s = mix(-h + 0.35, h - 0.35, i / 5); b.box("board", [s - 0.05, s + 0.05], [side * w, side * (w + 0.09)].sort((p, q) => p - q), [z - 0.2, z + o.high - 0.05]); }
  if (o.load !== false) b.surface("coal", Array.from({ length: fine ? 15 : 7 }, (_, i, all) => Array.from({ length: fine ? 8 : 5 }, (_, j) => { const u = (i / (fine ? 14 : 6)) * 2 - 1, v = (j / (fine ? 7 : 4)) * 2 - 1; return [u * (h - 0.08), v * (w - 0.08), z + o.high * 0.78 + 0.5 * (1 - u ** 4) * (1 - v * v) * (0.75 + 0.5 * random())]; })));
  else b.box("floor", [-h + 0.05, h - 0.05], [-w + 0.05, w - 0.05], [z, z + 0.03]);
  if (o.lettering) words(sign, o.lettering, 0, w + 0.1, z + o.high * 0.6, o.long * 0.7, 0.55, o.ink ?? "#d9d2bf");
}
function flatCar(b, o, fine) {
  const h = o.long / 2, w = o.wide / 2, z = o.floor, random = randomSeries(29);
  under(b, o, fine);
  if (o.load === "lumber") {
    for (let i = 0; i < 5; i++) toned(b, 0.85 + 0.45 * random(), () => { b.along = "s"; b.box("split", [-h + 0.3 + random() * 0.5, h - 0.3 - random() * 0.5], [-w + 0.15, w - 0.15], [z + 0.08 + i * 0.27, z + 0.33 + i * 0.27]); b.along = null; });
    for (const side of both) for (const s of [-h * 0.75, -h * 0.25, h * 0.25, h * 0.75]) post(b, "ash", s, side * (w - 0.06), z, z + 1.7, 0.06);
  } else if (o.load === "goods") {
    // Pale pieces of one kind in two tiers, after photograph FG. What they are cannot be read.
    const step = (2 * h - 0.2) / 6;
    for (let i = 0; i < 6; i++) for (const k of [0, 1]) { const s = -h + 0.1 + (i + 0.5) * step; b.box(k ? "ash" : "split", [s - step * 0.36, s + step * 0.36], [-1.1, 1.1], [z + 0.12 + k * 1.05, z + 0.93 + k * 1.05]); }
  } else if (o.load === "logs") for (const [l, y] of [[-0.8, 0.48], [0.1, 0.52], [0.9, 0.45], [-0.35, 1.25], [0.5, 1.22]]) { b.turned("bark", [-h + 0.2 + random(), l, z + y], [h - 0.2 - random(), l, z + y], [[0, 0.46], [1, 0.4]], fine ? 12 : 7); for (const s of both) b.turned("split", [s * (h - 0.75), l, z + y], [s * (h + 0.02), l, z + y], [[0, 0.41], [1, 0.41], [1, 0]], fine ? 12 : 7); }
}
// Long logs on two trucks without a car between them, chained to a bunk on each.
function logTrucks(b, o, fine) {
  const g = gauges[o.gauge], h = o.long / 2, z = 1.02, random = randomSeries(o.seed ?? 11), n = fine ? 12 : 7;
  for (const s of [-o.base / 2, o.base / 2]) {
    truck(b, s, g, { r: 0.42, base: 1.7 }, fine);
    b.box("walnut", [s - 0.16, s + 0.16], [-1.45, 1.45], [z - 0.24, z]);
    if (fine) for (const side of both) b.box("walnut", [s - 0.12, s + 0.12], [side * 1.35 - 0.1, side * 1.35 + 0.1], [z, z + 0.22]);
  }
  for (const [l, y, r] of [[-0.68, 0.6, 0.62], [0.64, 0.56, 0.58], [-0.05, 1.62, 0.56]]) {
    const [a, c] = [-h + random() * 0.9, h - random() * 0.9];
    toned(b, 0.75 + 0.4 * random(), () => {
      b.turned("bark", [a, l, z + y], [c, l, z + y - 0.04], [[0, r], [1, r * 0.88]], n);
      for (const [s, f, w] of [[a, -1, r], [c, 1, r * 0.88]]) b.turned("split", [s, l, z + y], [s + f * 0.03, l, z + y], [[0, w * 0.98], [1, w * 0.98], [1, 0]], n);
    });
  }
}
function coalHopper(b, o, fine) {
  // The four-wheel cars of the older mines were gone. These have two trucks and doors below.
  gondola(b, o, fine);
  b.cut("board", "l", [-0.5, 0.5], [[-1.1, o.floor - 0.2], [1.1, o.floor - 0.2], [0.4, 0.42], [-0.4, 0.42]]);
}

// --- Coaches ---
function coach(b, o, fine, sign) {
  const h = o.long / 2, w = o.wide / 2, g = gauges[o.gauge], z = o.floor ?? 1.15, wall = o.wall ?? 2.25, body = h - 0.85, random = randomSeries(o.seed ?? 5), paint = o.paint;
  const top = z + wall;
  for (const s of [-o.base / 2, o.base / 2]) truck(b, s, g, { r: 0.42, base: o.gauge === "narrow" ? 1.4 : 1.8 }, fine);
  b.box("frame", [-h, h], [-w + 0.12, w - 0.12], [z - 0.28, z - 0.02]);
  if (fine) for (const l of [-0.7, 0.7]) b.pipe("iron", [[-body, l, z - 0.28], [-1.5, l, z - 0.62], [1.5, l, z - 0.62], [body, l, z - 0.28]], 0.022, { n: 4 });
  // Windows between posts, and a baggage door where the coach is a combine.
  const door = o.baggage ? [body - o.baggage, body] : null;
  house(b, { s0: -body, s1: body, half: w, z: z - 0.1, high: wall + 0.1, paint, roof: null, random, win: { step: o.step ?? 0.86, wide: 0.56, high: 0.82, sill: 1.12, lit: o.lit ?? 0.8, frame: o.sash ?? "walnut", only: (s, l) => Math.abs(l) > w * 0.9 && !o.doors && !(door && s > door[0]) } }, fine);
  if (door) for (const side of both) { const s = (door[0] + door[1]) / 2; toned(b, 0.7, () => b.box(paint, [s - 0.75, s + 0.75], [side * w, side * (w + 0.04)].sort((p, q) => p - q), [z, z + 1.95])); }
  // Sliding doors that stand open, on a car without windows.
  for (const s of o.doors ?? []) for (const side of both) toned(b, 0.3, () => b.box(paint, [s - 0.7, s + 0.7], [side * w, side * (w + 0.03)].sort((p, q) => p - q), [z, z + 1.95]));
  for (const side of both) for (const [y, t] of [[z + 0.86, 0.05], [top - 0.12, 0.08], [z - 0.08, 0.05]]) b.box(o.trim ?? "gold", [-body, body], [side * w, side * (w + 0.015)].sort((p, q) => p - q), [y, y + t * 0.5]);
  for (const way of both) {
    // End doors, platforms, steps and rails.
    b.face("jacket", ...[[-0.38, z], [0.38, z], [0.38, z + 1.95], [-0.38, z + 1.95]].map(([l, y]) => [way * (body + 0.02), l, y]));
    toned(b, 0.25, () => b.face("lit", ...[[-0.25, z + 1.05], [0.25, z + 1.05], [0.25, z + 1.75], [-0.25, z + 1.75]].map(([l, y]) => [way * (body + 0.03), l, y])));
    b.box("board", [way * body, way * h].sort((p, q) => p - q), [-w + 0.1, w - 0.1], [z - 0.1, z - 0.02]);
    for (const side of both) {
      for (let i = 0; i < 3; i++) b.box("board", [way * (body + 0.12), way * (h - 0.05)].sort((p, q) => p - q), [side * (w - 0.32), side * (w + 0.02)].sort((p, q) => p - q), [0.42 + i * 0.24, 0.46 + i * 0.24]);
      post(b, "iron", way * (h - 0.06), side * (w - 0.35), z, top + 0.1, 0.025);
      railing(b, [[way * (h - 0.06), side * (w - 0.35), z], [way * (h - 0.06), side * 0.4, z]], 0.9, { paint: "iron", r: 0.018, every: 0.4 }, fine);
    }
    coupler(b, way * h, way, z - 0.2);
  }
  // Roof with its clerestory, drooping over the platforms.
  const roof = (s, k) => arc(fine ? 10 : 6, 0, PI, (a) => [s, -(w + 0.1) * cos(a), top - 0.04 - k + (0.42 - k * 0.3) * sin(a) ** 0.8]);
  b.surface("roof", [roof(-h - 0.1, 0.12), roof(-body, 0), roof(body, 0), roof(h + 0.1, 0.12)]);
  if (o.clerestory !== false) {
    house(b, { s0: -body + 0.3, s1: body - 0.3, half: 0.62, z: top + 0.24, high: 0.4, paint, roof: null, random, win: { step: 0.95, wide: 0.62, high: 0.2, sill: 0.14, lit: 0.9, frame: paint } }, fine);
    const up = (s, d) => arc(6, 0, PI, (a) => [s, -(0.76 - d) * cos(a), top + 0.63 - d + 0.12 * sin(a)]);
    b.surface("roof", [up(-body - 0.25, 0.25), up(-body + 0.35, 0), up(body - 0.35, 0), up(body + 0.25, 0.25)]);
  }
  if (o.cupola) {
    const s = o.cupola * h;
    house(b, { s0: s - 1, s1: s + 1, half: w * 0.72, z: top + 0.3, high: 0.85, paint, over: 0.18, random, win: { step: 0.8, wide: 0.5, high: 0.45, sill: 0.25, lit: 0.5, frame: "walnut" } }, fine);
  }
  if (o.stove !== false) b.rod("iron", [-body * 0.72, w * 0.55, top], [-body * 0.72, w * 0.55, top + 0.85], 0.08, 0.08, 8);
  if (o.lettering) words(sign, o.lettering, 0, w + 0.03, top - 0.17, body * 1.3, 0.2, o.ink ?? "#c8a04a");
  if (o.number) words(sign, o.number, 0, w + 0.03, z + 0.45, 0.8, 0.24, o.ink ?? "#c8a04a");
}

const box = { draw: boxCar, gauge: "standard", long: 10.4, base: 6.9, wide: 2.65, floor: 1.2, high: 2.05, paint: "claret", look: "MOHAI imlsmohai 3139, at the depot" };
const flat = { draw: flatCar, gauge: "standard", long: 10.4, base: 6.9, wide: 2.6, floor: 1.15, look: "UW laroche 125" };
export const rolling = {
  // Seattle, Lake Shore & Eastern "S. V. White", MOHAI imlsmohai 8532.
  consolidation: { draw: engine, look: "MOHAI imlsmohai 8532", gauge: "standard", long: 10.9, base: 4.3, wide: 2.75, front: 2.45, smoke: 1.3, fire: 8.6, firebox: 7.6, cylinder: 3.25, boiler: 0.76, axis: 2.12, r: 0.64, drivers: [4.55, 6.02, 7.3, 8.58], lead: [2.4], small: 0.4, pilot: 1.75, sand: 5.05, steam: 6.75, bell: 4.2, stackAt: 3.15, top: 4.35, lamp: 2.5, cabStart: 7.75, cabEnd: 10.1, eave: 3.45, floor: 1.4, cab: "walnut", stack: "straight", name: "S. V. WHITE", wheels: "wine" },
  "tender-slse": { draw: tender, look: "MOHAI imlsmohai 8532", gauge: "standard", long: 6.6, base: 3.5, wide: 2.65, high: 1.25, gap: 0.25, lettering: "SEATTLE, LAKE SHORE & EASTERN" },
  // The small tank engine of the same road, MOHAI imlsmohai 8503.
  forney: { draw: engine, look: "MOHAI imlsmohai 8503", gauge: "standard", long: 9.4, base: 5.2, wide: 2.55, front: 1.3, smoke: 0.95, fire: 5.1, firebox: 4.7, cylinder: 1.75, boiler: 0.6, axis: 1.95, r: 0.62, drivers: [2.95, 4.6], lead: [], small: 0.38, pilot: 0.75, step: true, sand: 2.9, steam: 3.75, bell: 4.45, stackAt: 1.75, top: 4.2, lamp: 1.4, lampLow: false, cabStart: 4.75, cabEnd: 6.75, eave: 3.35, floor: 1.25, cab: "black", stack: "straight", tank: 2.25, trail: 7.65, lettering: "S. L. S. & E." },
  // "A. A. Denny" of the Columbia & Puget Sound, MOHAI imlsmohai 5917.
  mogul: { draw: engine, look: "MOHAI imlsmohai 5917", gauge: "narrow", long: 8.6, base: 3, wide: 2.2, front: 1.95, smoke: 0.9, fire: 6.4, firebox: 5.6, cylinder: 2.35, boiler: 0.53, axis: 1.62, r: 0.5, drivers: [3.6, 4.85, 6.1], lead: [1.85], small: 0.32, pilot: 1.35, sand: 3.75, steam: 5, bell: 3.05, stackAt: 2.35, top: 3.6, lamp: 1.95, cabStart: 5.75, cabEnd: 7.7, eave: 2.9, floor: 1.1, cab: "walnut", stack: "diamond", name: "A. A. DENNY", wheels: "red" },
  "tender-narrow": { draw: tender, look: "MOHAI imlsmohai 5917", gauge: "narrow", long: 5.3, base: 2.7, wide: 2.05, high: 0.95, gap: 0.25, r: 0.33, lettering: "C. & P. S." },
  // No. 8 of the Columbia & Puget Sound. Lengths and heights are scaled from her photograph by her wheels of 36.5 inches.
  baldwin: { draw: engine, look: "PNRA WWAPC0106", gauge: "narrow", long: 8.95, base: 3.46, wide: 2.3, front: 1.38, smoke: 1.58, fire: 7.45, firebox: 5.65, cylinder: 2.6, boiler: 0.61, swell: 1.04, axis: 1.7, r: 0.4636, drivers: [3.76, 5, 5.97, 7.22], lead: [1.79], small: 0.305, pilot: 1.01, sand: 3.54, steam: 5.48, bell: 4.53, domes: [[0.33, 0.85], [0.37, 1]], stackAt: 2.53, top: 3.83, lamp: 1.55, vent: 0.38, cabStart: 6.99, cabEnd: 8.65, eave: 3.05, floor: 1.26, skirt: 0.06, hood: 0.8, crown: 0.16, leaf: 0.33, board: 1.27, boards: 3.31, cab: "olive", stack: "cap", slats: "black", wheels: "olive" },
  "tender-baldwin": { draw: tender, look: "PNRA WWAPC0106", gauge: "narrow", long: 5.42, base: 2.86, wide: 2.2, high: 0.87, gap: 0.15, r: 0.33, truck: 1.13, leg: 0.12, tail: 0.2, boxes: true, lettering: "C.        &        P.        S.        R.        R." },
  american: { draw: engine, look: "build typical of the Northern Pacific in the eighties", gauge: "standard", long: 10.2, base: 5.2, wide: 2.7, front: 2.05, smoke: 1.15, fire: 7.9, firebox: 6.7, cylinder: 2.75, boiler: 0.66, axis: 2.1, r: 0.8, drivers: [5.3, 7.75], lead: [2.05, 3.65], small: 0.38, pilot: 1.55, sand: 4.4, steam: 6.1, bell: 3.5, stackAt: 2.7, top: 4.35, lamp: 2.05, cabStart: 7.15, cabEnd: 9.35, eave: 3.45, floor: 1.4, cab: "walnut", stack: "straight", wheels: "red" },
  "tender-np": { draw: tender, look: "build typical", gauge: "standard", long: 6.4, base: 3.4, wide: 2.6, high: 1.2, gap: 0.25, lettering: "NORTHERN PACIFIC" },
  // No. 2 "D. H. Gilman" of the Seattle, Lake Shore & Eastern, measured in JMF21-05232.0 of the Pacific Northwest Railroad Archive.
  gilman: {
    draw: engine, look: "PNRA JMF21-05232.0", gauge: "standard", long: 10.68, base: 4.8, wide: 2.64, front: 1.73, smoke: 1.96, fire: 8.98, firebox: 7.18, cylinder: 3.35, lift: 0.17, boiler: 0.72, axis: 2.2, straight: true, r: 0.8, drivers: [6.83, 9.45], lead: [2.43, 4.28], small: 0.381, pilot: 1.73, rise: 0.13, rail: [0.5, 3.07, 3.48], beamPaint: "black", slats: "cream",
    sand: 5.66, steam: 8, domes: [[0.355, 0.75], [0.4, 1.2]], plainDomes: true, bell: 4.38, stackAt: 3.35, top: 4.59, lamp: 2.23, lampUp: 0.1, lampHigh: 0.78, pump: [7.9, -1.18, 1.62, 2.72], cabStart: 8.58, cabEnd: 10.38, hood: 0.9, eave: 3.48, floor: 1.68, hem: 1.93, boardPaint: "black", boards: 3.65, cab: "black", stack: "capped", bands: "jacket", tyre: "white", name: "D. H. Gilman", nameHigh: 0.35, numeral: "2", caps: true,
  },
  "tender-gilman": { draw: tender, look: "PNRA JMF21-05232.0", gauge: "standard", long: 5.3, base: 2.65, truck: 1.1, shift: -0.2, tank: [0.5, 0.4], wide: 2.6, deck: 1.29, high: 1.03, gap: 0.1, tall: 0.6, lettering: "Seattle, Lake Shore & Eastern Ry.", caps: true },
  coach: { draw: coach, look: "UW curtis 1201", gauge: "standard", long: 16.4, base: 11.4, wide: 2.85, paint: "wine", lettering: "NORTHERN PACIFIC" },
  "coach-slse": { draw: coach, look: "MOHAI imlsmohai 8503", gauge: "standard", long: 16.4, base: 11.4, wide: 2.85, paint: "wine", lettering: "SEATTLE, LAKE SHORE & EASTERN" },
  "combine-slse": { draw: coach, look: "MOHAI imlsmohai 8503", gauge: "standard", long: 16.4, base: 11.4, wide: 2.85, paint: "wine", baggage: 4.2, lettering: "SEATTLE, LAKE SHORE & EASTERN", seed: 9 },
  baggage: { draw: coach, look: "build typical", gauge: "standard", long: 15.4, base: 10.6, wide: 2.85, paint: "wine", baggage: 13.6, lettering: "NORTHERN PACIFIC EXPRESS" },
  // Three cars on Railroad Avenue in photograph DD. Their lengths are measured there, and no lettering can be read.
  "coach-dd": { draw: coach, look: "photograph DD", gauge: "standard", long: 16.4, base: 11.4, wide: 2.85, wall: 2.4, paint: "wine", lettering: "" },
  "mail-dd": { draw: coach, look: "photograph DD", gauge: "standard", long: 20.6, base: 15, wide: 2.85, wall: 2.4, paint: "wine", doors: [-2.5, 2.3], lettering: "" },
  "baggage-dd": { draw: coach, look: "photograph DD", gauge: "standard", long: 16.3, base: 11.2, wide: 2.85, wall: 2.4, paint: "wine", doors: [-4.8, 4.1], lettering: "" },
  "coach-narrow": { draw: coach, look: "MOHAI imlsmohai 5917", gauge: "narrow", long: 11.4, base: 7.6, wide: 2.3, floor: 0.95, wall: 2.05, paint: "wine", lettering: "COLUMBIA & PUGET SOUND" },
  // The first car of that train carries a raised look-out on its roof.
  "caboose-narrow": { draw: coach, look: "MOHAI imlsmohai 5917", gauge: "narrow", long: 9.2, base: 5.8, wide: 2.25, floor: 0.95, wall: 2.05, paint: "claret", clerestory: false, cupola: -0.35, step: 1, lit: 0.4, lettering: "C. & P. S." },
  caboose: { draw: coach, look: "build typical", gauge: "standard", long: 9.4, base: 5.6, wide: 2.7, wall: 2.1, paint: "claret", clerestory: false, cupola: 0.3, step: 1.9, lit: 0.5, lettering: "" },
  "box-slse": { ...box, lettering: "SEATTLE,|LAKE SHORE &|EASTERN RAILWAY", number: "528" },
  "box-np": { ...box, long: 10.2, tone: 0.85, lettering: "NORTHERN|PACIFIC", look: "UW laroche 125" },
  "box-plain": { ...box, long: 9.8, high: 1.95, paint: "claret", tone: 0.65, number: "1148" },
  "gondola-slse": { draw: gondola, look: "MOHAI imlsmohai 3139", gauge: "standard", long: 10.2, base: 6.8, wide: 2.65, floor: 1.15, high: 0.95, paint: "claret", load: false, lettering: "S. L. S. & E. RY." },
  flat, "flat-lumber": { ...flat, load: "lumber" }, "flat-logs": { ...flat, load: "logs" }, "flat-goods": { ...flat, load: "goods" },
  "log-trucks": { draw: logTrucks, look: "MOHAI imlsmohai 8527", gauge: "standard", long: 17, base: 11.4, wide: 2.9 },
  "coal-narrow": { draw: coalHopper, look: "Koch and UW prosch_washington 239, size estimated", gauge: "narrow", long: 7.6, base: 4.7, wide: 2.1, floor: 0.98, high: 0.95, r: 0.33, paint: "board", gap: 0.55 },
  "flat-narrow": { draw: flatCar, look: "build typical", gauge: "narrow", long: 8, base: 5.2, wide: 2.1, floor: 0.92, r: 0.33, load: "lumber" },
  "box-narrow": { draw: boxCar, look: "build typical", gauge: "narrow", long: 8, base: 5.2, wide: 2.15, floor: 0.95, high: 1.75, r: 0.33, paint: "claret", tone: 0.75, lettering: "C. & P. S." },
};
for (const spec of Object.values(rolling)) { spec.far ??= 900; spec.near ??= 45; spec.beam = spec.wide; }
