import * as T from "three";
import { coupler } from "./engineBody.js";
import { shoe, sideFrames } from "./engineGear.js";
import { randomSeries } from "../evening.js";
import { arched, engineMaterial, rect, shop } from "../machinery/workshop.js";
// The cars. s runs forward from the rear end, l to the left, z up from the rail. One
// drawing serves a whole train. It has a plain form for the distance.
const { PI, cos, sin, min, max, abs, round } = Math;
const both = [-1, 1], WHEEL = 0.33;
const order = (a, b) => (a < b ? [a, b] : [b, a]);

// Cars get a dusk of their own, without the lamp of a cab.
export function carMaterial() {
  const nowhere = () => ({ value: new T.Vector3(0, -900, 0) });
  return engineMaterial({ lamp: nowhere(), fire: nowhere(), lampPower: { value: 0 }, firePower: { value: 0 }, flicker: { value: 1 } });
}
// The coal of a car by itself, for cars that are filled and emptied. It sinks between the boards.
export function coalShape(spec, fine = true) {
  const b = shop();
  heap(b, spec.length, fine, randomSeries(43));
  return b;
}
const BRIM = 0.78 + 4 * 0.262, HALF = 0.9; // of a coal car: the top of its boards, and half its width
function heap(b, long, fine, random) {
  const at = (s, l) => { const u = (s / long) * 2 - 1, v = l / HALF; return BRIM - 0.13 + 0.4 * (1 - u * u * u * u) * (1 - v * v) + 0.05 * sin(s * 5.3) * sin(l * 6.1 + 1); };
  b.surface("coal", Array.from({ length: 15 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const s = 0.05 + ((long - 0.1) * i) / 14, l = (HALF - 0.055) * (-1 + j / 4); return [s, l, at(s, l) - 0.035]; })));
  for (let i = 0; i < (fine ? 720 : 90); i++) {
    const s = 0.1 + random() * (long - 0.2), l = (random() * 2 - 1) * (HALF - 0.11);
    b.lump("coal", [s, l, at(s, l) + random() * 0.02], fine ? 0.026 + 0.075 * random() ** 2 : 0.1 + 0.06 * random(), random);
  }
}
export function carShape(spec, fine = true) {
  const under = spec.trucks.map((s) => spec.length / 2 + s), b = shop();
  ({ coal: coalCar, flat: flatCar }[spec.kind] ?? coach)(b, spec, under, fine);
  const [first, last] = [under[0], under.at(-1)], one = under.length === 1;
  return { shape: b, pivots: one ? [first + spec.axles[1], first + spec.axles[0]] : [last, first] };
}
function wheels(b, s, fine) {
  for (const side of both) {
    if (fine) b.wheel("iron", [s, side * 0.5, WHEEL], WHEEL, side, { arms: 0 });
    else b.turned("worn", [s, side * 0.45, WHEEL], [s, side * 0.55, WHEEL], [[0, WHEEL + 0.026], [0.25, WHEEL + 0.026], [0.3, WHEEL], [1, WHEEL]], 18, 3);
  }
  b.rod("iron", [s, -0.46, WHEEL], [s, 0.46, WHEEL], 0.045, 0.045, fine ? 12 : 6);
}

// The painter's letters, as strokes on a grid of four by six.
const strokes = {
  A: [[0, 0, 2, 6, 4, 0], [0.8, 2, 3.2, 2]], E: [[4, 6, 0, 6, 0, 0, 4, 0], [0, 3, 3, 3]], L: [[0, 6, 0, 0, 4, 0]],
  R: [[0, 0, 0, 6, 3, 6, 4, 5, 4, 4, 3, 3, 0, 3], [2, 3, 4, 0]], S: [[4, 5, 3, 6, 1, 6, 0, 5, 0, 4, 1, 3, 3, 3, 4, 2, 4, 1, 3, 0, 1, 0, 0, 1]],
  T: [[0, 6, 4, 6], [2, 6, 2, 0]], W: [[0, 6, 1, 0, 2, 4, 3, 0, 4, 6]],
  "&": [[4, 0, 1, 4.6, 1.4, 6, 2.6, 6, 3, 4.8, 0.6, 2.4, 0.4, 1, 1.4, 0, 2.6, 0, 4, 2]], ".": [[0, 0, 0.6, 0]],
};
// Centred at s, on a side that looks to l. Letters are high metres tall.
export function write(b, paint, words, s, l, z, side, high, wide = 0.13) {
  const unit = high / 6, step = (c) => (c === " " ? 3 : c === "." ? 2 : 5.6) * unit, total = [...words].reduce((sum, c) => sum + step(c), 0);
  let x = -total / 2;
  for (const c of words) {
    for (const line of strokes[c] ?? [])
      for (let i = 2; i < line.length; i += 2) {
        const [x0, y0, x1, y1] = line.slice(i - 2, i + 2).map((v) => v * unit), long = Math.hypot(x1 - x0, y1 - y0);
        const nx = (-(y1 - y0) / long) * high * wide * 0.5, ny = ((x1 - x0) / long) * high * wide * 0.5, ex = ((x1 - x0) / long) * high * wide * 0.3, ey = ((y1 - y0) / long) * high * wide * 0.3;
        // Letters run to the right of someone who looks at that side.
        const at = (px, py) => [s - side * (x + px), l, z + py];
        const n = [0, side, 0];
        b.quad(paint, at(x0 - ex + nx, y0 - ey + ny), at(x1 + ex + nx, y1 + ey + ny), at(x1 + ex - nx, y1 + ey - ny), at(x0 - ex - nx, y0 - ey - ny), n, n, n, n);
      }
    x += step(c);
  }
}

// A four-wheel coal car with board sides, as bay.py builds those that stand still.
function coalCar(b, { load, length: long, axles }, [mid], fine) {
  const random = randomSeries(41), W = HALF, z0 = 0.78, plank = 0.262, stakes = [0.42, long / 2 - 0.42, long / 2 + 0.42, long - 0.42];
  const tone = () => { b.shade = fine ? 0.72 + 0.5 * random() : 0.95; };
  // Sills, end beams and floor.
  b.open = 5;
  b.shade = 0.8;
  for (const l of [-0.6, -0.2, 0.2, 0.6]) b.box("board", [0.02, long - 0.02], [l - 0.055, l + 0.055], [0.56, 0.74]);
  b.box("board", [0.04, long - 0.04], [-0.85, 0.85], [0.74, 0.78]);
  b.open = 8;
  for (const s of [-0.02, long - 0.14]) { b.along = "l"; tone(); b[fine ? "block" : "box"]("board", [s, s + 0.16], [-0.95, 0.95], [0.54, 0.76]); b.along = null; }
  // Boards, each of its own colour, with daylight between some of them.
  const flaw = () => (fine ? random() * 0.012 : 0);
  for (let j = 0; j < 4; j++) {
    const z = [z0 + j * plank + 0.004 + flaw() * 0.4, z0 + (j + 1) * plank - 0.005 - flaw() * 0.4];
    for (const side of both) {
      tone();
      const l = order(side * (W - 0.055), side * (W - flaw() * 0.5)), s = [0.03 + flaw(), long - 0.03 - flaw()];
      if (fine) b.block("board", s, l, z, 0.007); else b.box("board", s, l, z);
    }
    for (const s of [0.0, long - 0.055]) {
      tone();
      b.along = "l";
      if (fine) b.block("board", [s, s + 0.055], [-W, W], z, 0.007); else b.box("board", [s, s + 0.055], [-W, W], z);
      b.along = null;
    }
  }
  b.shade = 0.85;
  for (const side of both) for (const s of stakes) b.cut("oak", "s", [s - 0.05, s + 0.05], [[side * (W + 0.002), 0.6], [side * (W + 0.082), 0.6], [side * (W + 0.05), z0 + 4 * plank + 0.02], [side * (W + 0.002), z0 + 4 * plank + 0.02]], fine ? { bevel: 0.007 } : {});
  b.shade = 1;
  for (const side of both) b.box("iron", [0, long], order(side * (W - 0.058), side * (W + 0.006)), [z0 + 4 * plank, z0 + 4 * plank + 0.012]);
  for (const s of [0, long - 0.058]) b.box("iron", [s, s + 0.058], [-W, W], [z0 + 4 * plank, z0 + 4 * plank + 0.012]);
  const brim = z0 + 4 * plank;
  if (load) heap(b, long, fine, random);
  for (const s of axles.map((a) => mid + a)) wheels(b, s, fine);
  if (!fine) {
    for (const s of axles.map((a) => mid + a)) for (const side of both) b.box("iron", [s - 0.13, s + 0.13], order(side * 0.56, side * 0.68), [0.22, 0.6]);
    b.box("iron", [-0.2, long + 0.2], [-0.1, 0.1], [0.56, 0.72]);
    return;
  }
  // --- Near by: irons, bolts, doors, brakes, running gear. ---
  for (const side of both) {
    for (const s of stakes) {
      // A cast pocket holds the stake to the sill, and two bolts go through each board.
      b.moulding("iron", "l", side * (W + 0.076), side, rect(s - 0.075, s + 0.075, 0.6, 0.73), 0.02, 0.014).block("iron", [s - 0.075, s + 0.075], order(side * W, side * (W + 0.088)), [0.585, 0.605], 0.004);
      b.studs("worn", Array.from({ length: 4 }, (_, j) => [s, side * (W + 0.077 - 0.0075 * (j + 0.5) * 1.05), z0 + (j + 0.5) * plank]), [0, side, 0], 0.017, 0.7);
    }
    // Straps at the corners, and one along the middle.
    for (const [s, way] of [[0.0, 1], [long, -1]]) {
      b.block("iron", order(s - way * 0.006, s + way * 0.09), order(side * W, side * (W + 0.009)), [z0 - 0.02, brim + 0.01], 0.003);
      b.block("iron", order(s - way * 0.009, s), order(side * W, side * (W - 0.09)), [z0 - 0.02, brim + 0.01], 0.003);
      b.studs("worn", Array.from({ length: 4 }, (_, j) => [s + way * 0.05, side * (W + 0.009), z0 + (j + 0.5) * plank]), [0, side, 0], 0.013, 0.7);
      b.studs("worn", Array.from({ length: 4 }, (_, j) => [s - way * 0.009, side * (W - 0.05), z0 + (j + 0.5) * plank]), [-way, 0, 0], 0.013, 0.7);
    }
    write(b, "dust", "S&WW", long / 2, side * (W + 0.002), z0 + 2 * plank + 0.05, side, 0.15, 0.17);
    // Steps and a grab iron for the brakeman, at one corner of each side.
    const s = side > 0 ? long - 0.27 : 0.27;
    for (const z of [1.05, 1.4, 1.72]) b.pipe("worn", [[s - 0.14, side * W, z], [s - 0.14, side * (W + 0.065), z], [s + 0.14, side * (W + 0.065), z], [s + 0.14, side * W, z]], 0.009, { bend: 0.03 });
    b.pipe("worn", [[s - 0.15, side * 0.9, 0.6], [s - 0.13, side * 0.93, 0.34], [s + 0.13, side * 0.93, 0.34], [s + 0.15, side * 0.9, 0.6]], 0.012, { bend: 0.04 });
    // Pedestals, journal boxes and springs.
    for (const x of axles.map((a) => mid + a)) {
      b.cut("iron", "l", order(side * 0.585, side * 0.625), [[x - 0.24, 0.57], [x + 0.24, 0.57], [x + 0.13, 0.42], [x + 0.115, 0.17], [x - 0.115, 0.17], [x - 0.13, 0.42]], { holes: [rect(x - 0.082, x + 0.082, 0.205, 0.5)], bevel: 0.006 });
      b.block("iron", [x - 0.08, x + 0.08], order(side * 0.54, side * 0.69), [0.23, 0.43], 0.014).cut("iron", "l", order(side * 0.685, side * 0.71), arched(x - 0.06, x + 0.06, 0.25, 0.41, 0.03), { bevel: 0.007 });
      b.rod("worn", [x - 0.05, side * 0.7, 0.405], [x + 0.05, side * 0.7, 0.405], 0.01);
      b.spring("worn", [x, side * 0.605, 0.5], 0.62, { sag: 0.055, leaves: 4, wide: 0.06 });
    }
    // Truss rods below the middle.
    b.pipe("worn", [[0.0, side * 0.4, 0.6], [long / 2 - 0.4, side * 0.4, 0.42], [long / 2 + 0.4, side * 0.4, 0.42], [long, side * 0.4, 0.6]], 0.012, { bend: 0.08 });
  }
  b.studs("worn", both.flatMap((k) => [0.6, 0.2].map((l) => [-0.02, k * l, 0.65])), [-1, 0, 0], 0.018, 0.7).studs("worn", both.flatMap((k) => [0.6, 0.2].map((l) => [long + 0.02, k * l, 0.65])), [1, 0, 0], 0.018, 0.7);
  // The doors in the bottom, with the shaft and chains that drop them.
  for (const [a, z] of [[mid - 0.42, mid - 0.02], [mid + 0.02, mid + 0.42]]) {
    b.block("board", [a, z], [-0.5, 0.5], [0.5, 0.535], 0.006);
    for (const l of [-0.36, 0.36]) b.block("iron", [a - 0.02, z + 0.02], [l - 0.03, l + 0.03], [0.485, 0.502], 0.004);
  }
  b.rod("worn", [mid, -0.98, 0.56], [mid, 0.98, 0.56], 0.019);
  for (const l of [-0.3, 0.3]) for (let i = 0; i < 4; i++) b.ring("worn", [mid, l, 0.53 - i * 0.034], i % 2 ? [1, 0, 0] : [0, 1, 0], 0.017, 0.005, 8, 4);
  b.turned("iron", [mid, 0.98, 0.56], [mid, 1.01, 0.56], [[0, 0.07], [0.5, 0.07], [1, 0.06]], 10, 1).pipe("worn", [[mid, 1.0, 0.56], [mid + 0.03, 1.02, 0.5], [mid + 0.06, 1.01, 0.44]], 0.01);
  // Couplers, brake wheel with its ratchet, blocks and rods.
  coupler(b, 0, -1, 0.64, 0.22);
  coupler(b, long, 1, 0.64, 0.22);
  const staff = [long + 0.05, 0.62];
  b.rod("worn", [...staff, 0.42], [...staff, 2.12], 0.014).turned("iron", [...staff, 1.86], [...staff, 1.9], [[0, 0.05], [1, 0.05]], 8, 1);
  handWheel(b, [...staff, 2.12], 0.17);
  for (const z of [0.66, 1.84]) b.pipe("iron", [[long, 0.56, z], [staff[0] + 0.03, 0.56, z], [staff[0] + 0.03, 0.68, z], [long, 0.68, z]], 0.011, { bend: 0.03 });
  for (const [i, x] of axles.map((a) => mid + a).entries()) shoe(b, x, WHEEL, i ? -1 : 1, 0.6);
  b.pipe("worn", [[staff[0], 0.62, 0.45], [long - 0.3, 0.3, 0.44], [mid + 0.4, 0.12, 0.31], [mid - 0.42, 0.12, 0.31]], 0.011, { bend: 0.08 });
}
function handWheel(b, at, r) {
  b.ring("iron", at, [0, 0, 1], r, 0.013, 28, 7).ball("iron", at, 0.03, 8);
  for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; b.pipe("iron", [at, [at[0] + r * 0.5 * cos(a + 0.35), at[1] + r * 0.5 * sin(a + 0.35), at[2] - 0.012], [at[0] + r * cos(a), at[1] + r * sin(a), at[2]]], 0.009, { bend: 0.05 }); }
}

// A flat car on two trucks, for timber, rails and whatever else is long.
function flatCar(b, { length: long, axles }, under, fine) {
  const random = randomSeries(57), W = 0.98;
  b.open = 5;
  b.shade = 0.8;
  for (const l of [-0.66, -0.22, 0.22, 0.66]) b.box("board", [0.02, long - 0.02], [l - 0.06, l + 0.06], [0.66, 0.84]);
  b.open = 8;
  b.along = "l";
  const wide = fine ? 0.185 : 1.05, n = round(long / wide);
  for (let i = 0; i < n; i++) {
    b.shade = fine ? 0.7 + 0.5 * random() : 0.95;
    b[fine ? "block" : "box"]("board", [(i * long) / n + (fine ? 0.004 : 0), ((i + 1) * long) / n], [-W, W], [0.84, 0.895], ...(fine ? [0.006] : []));
  }
  for (const s of [-0.02, long - 0.14]) b.box("board", [s, s + 0.16], [-W, W], [0.62, 0.84]);
  b.along = null;
  b.shade = 0.85;
  for (const side of both) {
    b.box("board", [0, long], order(side * (W - 0.07), side * (W + 0.02)), [0.64, 0.835]);
    // Pockets for stakes, and the truss rods.
    if (fine) for (let i = 0; i < 6; i++) { const s = 0.6 + (i * (long - 1.2)) / 5; b.block("iron", [s - 0.06, s + 0.06], order(side * (W + 0.02), side * (W + 0.09)), [0.67, 0.81], 0.006); }
    b.pipe("worn", [[0.3, side * 0.45, 0.66], [long / 2 - 0.9, side * 0.45, 0.44], [long / 2 + 0.9, side * 0.45, 0.44], [long - 0.3, side * 0.45, 0.66]], 0.014, { bend: 0.08 });
  }
  b.shade = 1;
  for (const middle of under) {
    const [s0, s1] = axles.map((a) => middle + a);
    for (const s of [s0, s1]) wheels(b, s, fine);
    if (fine) sideFrames(b, s0, s1, 0.68);
    else for (const side of both) b.box("iron", [s0 - 0.1, s1 + 0.1], order(side * 0.6, side * 0.72), [0.28, 0.5]);
    b.box("iron", [middle - 0.12, middle + 0.12], [-0.66, 0.66], [0.46, 0.66]);
  }
  if (!fine) return void b.box("iron", [-0.2, long + 0.2], [-0.1, 0.1], [0.56, 0.72]);
  coupler(b, 0, -1, 0.7, 0.22);
  coupler(b, long, 1, 0.7, 0.22);
  const staff = [long + 0.05, 0.62];
  b.rod("worn", [...staff, 0.5], [...staff, 1.55], 0.014);
  handWheel(b, [...staff, 1.55], 0.17);
}

// A coach with open platforms, arched windows and a clerestory. Its lamps are lit.
function coach(b, { length: long, axles }, under, fine) {
  const a = 0.76, e = long - 0.76, W = 1.03, top = 2.86, floor = 0.9;
  const wins = [];
  for (let s = a + 0.4; s < e - 0.7; s += 0.84) wins.push([s, s + 0.5]);
  const shade = fine ? "inWood" : "lit", n = fine ? 7 : 3, holes = wins.map(([x, y]) => arched(x, y, 1.7, 2.42, 0.1, n));
  b.open = 5;
  b.box("frame", [0.1, long - 0.1], [-0.72, 0.72], [0.62, 0.8]);
  b.open = 8;
  for (const s of [-0.0, long - 0.14]) b[fine ? "block" : "box"]("wine", [s, s + 0.14], [-1.02, 1.02], [0.6, 0.86]);
  b.box("floor", [0, long], [-1.02, 1.02], [0.86, 0.9]);
  for (const side of both) {
    b.cut("wine", "l", [side * (W - 0.05), side * W], rect(a, e, 0.78, top), { holes, back: shade, edge: "walnut" });
    if (!fine) b.box("lit", [a + 0.1, e - 0.1], order(side * (W - 0.09), side * (W - 0.08)), [1.7, 2.42]);
    b.stripe("gold", "l", side * (W + 0.003), side, rect(a + 0.05, e - 0.05, 2.545, 2.8, 0.03), 0.01);
  }
  // Ends, with a door and a window on each side of it.
  const endWins = both.map((k) => arched(...order(k * 0.45, k * 0.83), 1.7, 2.42, 0.08, n)), way = arched(-0.3, 0.3, 1.62, 2.36, 0.1, n);
  for (const [s, k] of [[a, -1], [e, 1]]) {
    b.cut("wine", "s", [s - k * 0.05, s], [[-W, 0.78], [W, 0.78], [W, top], [0.52, 3.06], [-0.52, 3.06], [-W, top]], { holes: [...endWins, way], back: shade, edge: "walnut" });
    if (!fine) b.box("lit", order(s - k * 0.09, s - k * 0.08), [-0.85, 0.85], [1.7, 2.4]);
  }
  roof(b, long, fine);
  // Trucks.
  b.open = 6;
  for (const centre of under) {
    const [s0, s1] = axles.map((x) => centre + x);
    for (const s of [s0, s1]) wheels(b, s, fine);
    if (fine) {
      sideFrames(b, s0, s1, 0.68);
      b.block("oak", [centre - 0.13, centre + 0.13], [-0.74, 0.74], [0.42, 0.56], 0.012);
      b.turned("iron", [centre, 0, 0.56], [centre, 0, 0.64], [[0, 0.2], [1, 0.16]], 18);
      for (const [s, k] of [[s0, -1], [s1, 1]]) shoe(b, s, WHEEL, k, 0.56);
    } else {
      for (const side of both) b.box("frame", [s0 - 0.12, s1 + 0.12], order(side * 0.65, side * 0.71), [0.24, 0.5]);
      b.box("oak", [centre - 0.18, centre + 0.18], [-0.65, 0.65], [0.36, 0.64]);
    }
  }
  b.open = 8;
  for (const [s, k] of [[0, 1], [long, -1]]) platform(b, s, k, fine);
  if (!fine) return;

  // --- Near by: mouldings, panels, sashes, letters. ---
  for (const side of both) {
    const l = side * W;
    // Narrow matched boards below the windows, and a waist rail with a moulding.
    b.shade = 0.35;
    for (let s = a + 0.075; s < e - 0.05; s += 0.075) b.box("wine", [s - 0.0025, s + 0.0025], order(l, l + side * 0.0025), [0.84, 1.56]);
    b.shade = 1;
    b.block("wine", [a, e], order(l, l + side * 0.034), [1.58, 1.64], 0.014).block("wine", [a, e], order(l, l + side * 0.022), [0.78, 0.84], 0.01);
    b.block("wine", [a, e], order(l, l + side * 0.026), [2.48, 2.52], 0.011).block("wine", [a - 0.02, e + 0.02], order(l, l + side * 0.05), [2.8, top], 0.016);
    b.box("gold", [a, e], order(l, l + side * 0.035), [1.606, 1.614]);
    for (const [i, [x, y]] of wins.entries()) {
      b.moulding("wine", "l", l, side, arched(x - 0.034, y + 0.034, 1.665, 2.454, 0.104, n), 0.034, 0.016);
      b.stripe("gold", "l", l + side * 0.004, side, arched(x - 0.052, y + 0.052, 1.648, 2.474, 0.106, n), 0.006);
      const m = side * (W - 0.036);
      b.moulding("oak", "l", m, side, holes[i], 0.03, 0.02).box("oak", [x, y], order(m, m + side * 0.022), [2.04, 2.066]);
      b.block("wine", [x - 0.05, y + 0.05], order(l, l + side * 0.05), [1.655, 1.7], 0.01);
      const p = (y + (wins[i + 1]?.[0] ?? y + 0.34)) / 2;
      if (i < wins.length - 1) b.stripe("gold", "l", l + side * 0.003, side, arched(p - 0.075, p + 0.075, 1.74, 2.38, 0.03, 4), 0.005);
    }
    write(b, "gold", "SEATTLE & WALLA WALLA R. R.", long / 2, l + side * 0.004, 2.605, side, 0.135);
    for (const s of [a + 0.55, e - 0.55]) b.stripe("gold", "l", l + side * 0.003, side, rect(s - 0.32, s + 0.32, 0.98, 1.44, 0.05), 0.008);
    for (const s of [a, e]) b.block("wine", order(s, s + (s === a ? 0.05 : -0.05)), order(l, l + side * 0.016), [0.78, 2.8], 0.007);
    // Truss rods with posts and a turnbuckle.
    b.pipe("worn", [[1.6, side * 0.8, 0.66], [long / 2 - 0.95, side * 0.8, 0.3], [long / 2 + 0.95, side * 0.8, 0.3], [long - 1.6, side * 0.8, 0.66]], 0.014, { bend: 0.1 });
    b.turned("iron", [long / 2 - 0.13, side * 0.8, 0.3], [long / 2 + 0.13, side * 0.8, 0.3], [[0, 0.018], [0.1, 0.032], [0.9, 0.032], [1, 0.018]], 8, 1);
    for (const k of both) b.turned("iron", [long / 2 + k * 0.95, side * 0.8, 0.64], [long / 2 + k * 0.95, side * 0.8, 0.29], [[0, 0.06], [0.1, 0.03], [0.9, 0.024], [1, 0.034]], 12, 1);
  }
  for (const [s, k] of [[a, -1], [e, 1]]) {
    for (const [i, w] of endWins.entries()) {
      const c = both[i] * 0.64;
      b.moulding("wine", "s", s, k, arched(c - 0.222, c + 0.222, 1.668, 2.452, 0.084, n), 0.032, 0.015).moulding("oak", "s", s - k * 0.034, k, w, 0.03, 0.02);
      b.stripe("gold", "s", s + k * 0.003, k, rect(c - 0.19, c + 0.19, 0.98, 1.5, 0.03), 0.006);
    }
    // The door: panels, a pane, a brass knob.
    b.moulding("walnut", "s", s, k, arched(-0.37, 0.37, 0.88, 2.47, 0.12, n), 0.055, 0.024);
    b.moulding("walnut", "s", s, k, way, 0.03, 0.012);
    for (const w of [rect(-0.24, -0.03, 1.0, 1.54, 0), rect(0.03, 0.24, 1.0, 1.54, 0)]) b.moulding("walnut", "s", s, k, w, 0.026, 0.012);
    b.ball("brass", [s + k * 0.03, 0.27, 1.56], 0.026, 8);
  }
  // A smoke pipe for the stove, ventilators, and lamp chimneys along the roof.
  b.turned("black", [a + 0.6, 0.72, 2.9], [a + 0.6, 0.72, 3.72], [[0, 0.075], [0.75, 0.075], [0.76, 0.13], [0.8, 0.13], [0.84, 0.09], [0.9, 0.12], [1, 0.0]], 16);
  for (let s = 1.31; s < long; s += 2.6) b.turned("black", [s, 0, 3.4], [s, 0, 3.62], [[0, 0.1], [0.5, 0.075], [0.55, 0.12], [0.8, 0.12], [1, 0]], 14);
  passengers(b, wins, a, e, floor);
}

// The lower roof with its raised deck. Both bow down over the platforms.
function roof(b, long, fine) {
  const half = 1.16, rows = [], over = -0.06, ease = (t) => t * t * (3 - 2 * t);
  const drop = (s) => { const d = min(s - over, long - over - s) / 0.95; return d < 1 ? ease(max(0, d)) : 1; };
  const at = fine ? [over, 0.15, 0.35, 0.6, 0.9, long / 2, long - 0.9, long - 0.6, long - 0.35, long - 0.15, long - over] : [over, 0.4, 0.9, long - 0.9, long - 0.4, long - over];
  const m = fine ? 14 : 6, arch = (l) => 2.84 + 0.26 * (1 - (l / half) ** 2) ** 0.8;
  for (const s of at) rows.push(Array.from({ length: m + 1 }, (_, i) => { const l = half * (-1 + (2 * i) / m); return [s, l, arch(l) - 0.05 * (1 - drop(s)) * (1 - (l / half) ** 2)]; }));
  b.surface("roof", rows);
  // The deck: windows in its sides, and ends that come down like the bill of a duck.
  const deck = 0.52, out = deck + 0.1, crown = (l) => 3.36 + 0.09 * (1 - (l / out) ** 2);
  b.surface("roof", [0.8, long - 0.8].map((s) => Array.from({ length: 9 }, (_, i) => { const l = out * (-1 + i / 4); return [s, l, crown(l)]; })));
  for (const end of both) b.surface("roof", Array.from({ length: fine ? 9 : 4 }, (_, i) => {
    const t = i / ((fine ? 9 : 4) - 1), s = end < 0 ? over + 0.12 + t * 0.74 : long - over - 0.12 - t * 0.74, k = ease(t), w = deck * (0.62 + 0.38 * t);
    const base = (l) => arch(l) - 0.05 * (1 - drop(s)) * (1 - (l / half) ** 2) - 0.004, up = (l) => base(l) + 0.012 + (crown(l * 1.1) - base(l) - 0.012) * k;
    return [[s, -w, base(w)], ...Array.from({ length: 9 }, (_, j) => { const l = w * (-1 + j / 4); return [s, l, up(l)]; }), [s, w, base(w)]];
  }));
  for (const side of both) {
    const l = side * deck, panes = [];
    for (let s = 1.1; s < long - 1.4; s += 0.84) panes.push(rect(s, s + 0.56, 3.1, 3.27));
    b.cut("wine", "l", [l - side * 0.03, l], rect(0.86, long - 0.86, 2.98, 3.36), { holes: panes, back: fine ? "inPale" : "lit" });
    if (fine) for (const p of panes) b.moulding("oak", "l", l - side * 0.02, side, p, 0.018, 0.014);
    b.box("lit", [0.95, long - 0.95], order(l - side * 0.05, l - side * 0.045), [3.09, 3.28]);
    b.box("wine", [0.7, long - 0.7], order(side * (deck + 0.04), side * (deck + 0.098)), [3.345, 3.37]);
    b.box("wine", [over, long - over], order(side * (half - 0.03), side * (half + 0.006)), [2.8, 2.85]);
  }
  for (const s of [over, long - over - 0.03]) b.cut("wine", "s", [s, s + 0.03], [...Array.from({ length: 13 }, (_, i) => { const l = half * (1 - i / 6); return [l, arch(l) - 0.045 * (1 - (l / half) ** 2)]; }), ...Array.from({ length: 13 }, (_, i) => { const l = half * (-1 + i / 6); return [l, arch(l) - 0.045 * (1 - (l / half) ** 2) - 0.06]; })]);
  b.open = 3;
  for (const [paint, x, y] of [["inPale", 0.78, long - 0.78], ["ash", 0, 0.76], ["ash", long - 0.76, long]]) b.surface(paint, [x, y].map((s) => Array.from({ length: 7 }, (_, i) => { const l = 1.12 * (-1 + i / 3); return [s, l, abs(l) < 0.6 ? 2.99 : arch(l) - 0.07]; })));
  b.open = 8;
}

// Railings, steps, gates and brake of an open platform. k points into the car.
function platform(b, s, k, fine) {
  const x = s + k * 0.05;
  for (const l of [-0.93, 0.93]) b.rod("iron", [x, l, 0.9], [x, l, 2.86], 0.018, 0.018, fine ? 10 : 5);
  for (const side of both) {
    const l0 = side * 0.3, l1 = side * 0.93, count = fine ? 6 : 3;
    b.rod("iron", [x, l0, 1.74], [x, l1, 1.74], 0.02, 0.02, fine ? 10 : 5).rod("iron", [x, l0, 0.98], [x, l1, 0.98], 0.011, 0.011, 5);
    for (let i = 0; i <= count; i++) { const l = l0 + ((l1 - l0) * i) / count; b.rod("iron", [x, l, 0.9], [x, l, 1.74], i ? 0.008 : 0.016, i ? 0.008 : 0.016, 6); }
    // Two steps between iron cheeks.
    for (const [z, out] of [[0.34, 1.12], [0.61, 1.0]]) b[fine ? "block" : "box"]("oak", order(s + k * 0.12, s + k * 0.66), order(side * (out - 0.24), side * out), [z - 0.028, z]);
    if (!fine) continue;
    for (const c of [0.1, 0.67]) b.cut("wine", "s", order(s + k * c, s + k * (c + 0.018)), [[side * 0.76, 0.86], [side * 1.02, 0.86], [side * 1.13, 0.3], [side * 0.86, 0.3]], { bevel: 0.004 });
    for (let i = 0; i < 6; i++) {
      // A twist of scrollwork in the upper part of the rail.
      const l = l0 + ((l1 - l0) * (i + 0.5)) / count;
      b.ring("iron", [x, l, 1.64], [1, 0, 0], 0.042, 0.006, 14, 5);
    }
    b.pipe("brass", [[s + k * 0.7, side * 1.03, 1.0], [s + k * 0.7, side * 1.09, 1.04], [s + k * 0.7, side * 1.09, 1.68], [s + k * 0.7, side * 1.03, 1.72]], 0.012, { bend: 0.04 });
    b.pipe("iron", [[x, side * 0.93, 2.5], [x + k * 0.05, side * 0.9, 2.68], [x + k * 0.32, side * 0.86, 2.82]], 0.011, { bend: 0.15 });
  }
  if (!fine) return void b.box("iron", order(s, s - k * 0.3), [-0.09, 0.09], [0.6, 0.76]);
  for (let i = 0; i < 9; i++) { const l = -0.27 + i * 0.0675; b.ring("worn", [x, l, 1.66 - 0.09 * (1 - ((i - 4) / 4) ** 2)], i % 2 ? [1, 0, 0] : [0, 0, 1], 0.026, 0.0045, 10, 4); }
  b.rod("worn", [x - k * 0.05, 0.66, 0.5], [x - k * 0.05, 0.66, 1.98], 0.015).turned("iron", [x - k * 0.05, 0.66, 0.92], [x - k * 0.05, 0.66, 0.96], [[0, 0.055], [1, 0.055]], 8, 1);
  handWheel(b, [x - k * 0.05, 0.66, 1.98], 0.17);
  b.studs("worn", [-0.8, -0.45, 0.45, 0.8].map((l) => [s, l, 0.73]), [-k, 0, 0], 0.018, 0.7);
  coupler(b, s, -k, 0.68, 0.24);
}

// What one sees through the windows: seats, lamps, and people on their way home.
function passengers(b, wins, a, e, floor) {
  const random = randomSeries(77), pick = (list) => list[Math.floor(random() * list.length)];
  b.box("inDark", [a + 0.05, e - 0.05], [-0.97, 0.97], [floor, floor + 0.01]);
  for (const s of [a + 0.052, e - 0.052]) b.box("inWood", [s - 0.002, s + 0.002], [-0.96, 0.96], [floor, 1.7]);
  for (let s = a + 0.55; s < e - 1.3; s += 2.6 / 2) {
    if (round((s - a - 0.55) / 1.3) % 2) continue;
    b.turned("inLamp", [s, 0, 2.62], [s, 0, 2.78], [[0, 0.04], [0.4, 0.085], [1, 0.05]], 12, 1).rod("inDark", [s, 0, 2.78], [s, 0, 2.98], 0.012).turned("inPale", [s, 0, 2.79], [s, 0, 2.84], [[0, 0.14], [1, 0.05]], 14);
  }
  for (const [i, [x]] of wins.entries()) for (const side of both) {
    const s = x + 0.1, l = side * 0.62;
    // A seat for two, its back toward the rear.
    b.block("inPlush", [s, s + 0.42], [l - 0.33, l + 0.33], [floor + 0.33, floor + 0.46], 0.03).block("inPlush", [s - 0.06, s + 0.03], [l - 0.33, l + 0.33], [floor + 0.42, floor + 0.92], 0.03);
    b.block("inWood", [s - 0.07, s + 0.04], [l - 0.34, l + 0.34], [floor + 0.9, floor + 0.94], 0.012).box("inDark", [s + 0.02, s + 0.38], [l - 0.3, l + 0.3], [floor, floor + 0.33]);
    for (const seat of [0.17, -0.17]) if (random() < 0.56 && i < wins.length - 1) person(b, [s + 0.16, l + side * seat, floor + 0.46], pick, random);
  }
}
function person(b, [s, l, z], pick, random) {
  const cloth = pick(["inBlue", "inGreen", "inGrey", "inDark", "inDark"]), tall = 0.95 + 0.12 * random(), woman = random() < 0.35, turn = (random() - 0.5) * 0.05;
  const up = (k) => [s + 0.02 * k + turn * 0.3, l, z + k * tall];
  b.turned(cloth, up(0), up(0.55), [[0, 0.17], [0.3, 0.155], [0.7, 0.18], [0.9, 0.13], [1, 0.055]], 10, 1);
  b.pipe(cloth, [[s, l - 0.17, z + 0.44], [s + 0.07, l - 0.2, z + 0.2], [s + 0.24, l - 0.08, z + 0.13]], 0.045, { n: 6 }).pipe(cloth, [[s, l + 0.17, z + 0.44], [s + 0.07, l + 0.2, z + 0.2], [s + 0.24, l + 0.08, z + 0.13]], 0.045, { n: 6 });
  b.turned(cloth, [s + 0.04, l - 0.08, z + 0.05], [s + 0.4, l - 0.08, z + 0.04], [[0, 0.09], [1, 0.07]], 8, 1).turned(cloth, [s + 0.04, l + 0.08, z + 0.05], [s + 0.4, l + 0.08, z + 0.04], [[0, 0.09], [1, 0.07]], 8, 1);
  const head = up(0.68);
  b.ball("inSkin", head, 0.092, 7);
  if (woman) b.turned("inDark", [head[0] - 0.05, head[1], head[2] - 0.05], [head[0] - 0.02, head[1], head[2] + 0.13], [[0, 0.08], [0.4, 0.105], [0.8, 0.08], [1, 0]], 9);
  else b.turned("inDark", [head[0], head[1], head[2] + 0.035], [head[0] - 0.01, head[1], head[2] + 0.17], [[0, 0.15], [0.1, 0.15], [0.14, 0.092], [0.8, 0.088], [1, 0.06], [1, 0]], 10);
}
