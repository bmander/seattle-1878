import * as T from "three";
import { dial, lettering, needle } from "../machinery/drawings.js";
import { main, posts, pumps } from "./powerPlan.js";
import { about, bench, both, order, rounded, skirt, three } from "../mill/millParts.js";
import { bar, drawing, rect } from "../machinery/workshop.js";
import { bricks, globeAt, smallWheel } from "./powerFront.js";
import { COLD, HOT, lagged } from "./powerPipes.js";
// The pumps: two duplex steam pumps for the feed and a larger one for the fire, with their
// valves, the changeover of the suction, the board with gauge and thermometer, and the
// hydrant with its hose. The map has a heater, a steam fire pump and fifty feet of hose of
// an inch and a half. The form of the pumps is that of common ones of the time, two of them
// side by side on one bed, each moving the steam valve of the other.
const { PI, cos, sin, min, max, asin } = Math;
const E = [1, 0, 0], W = [-1, 0, 0], UPW = [0, 0, 1];
const AXIS = 0.72, SIDE = 0.15, STROKE = 0.16, PIN = 0.96, ARM = PIN - AXIS, SHORT = 0.055, BIG = 1.2;
const pivots = [-0.14, -0.06], FIRE = [pumps.fire.at[0] - 0.04, pumps.fire.at[1]];
const TAP = { z: 1.5, s: 0.2 }; // the hand wheels, so far before their pipes
const SOURCE = [60.64, -2.86, 0.6], BOARD = 60.93, DIAL = [-2.74, 1.67], WARM = [-3.05, 1.66], POST = [58, posts.l[0]];

// --- The shapes of a pump, around the middle of its bed. x runs toward the water end.
function body(paint) {
  const b = bench([0, 0, 0], 5);
  // The steam cylinders between their flanges, in planished iron.
  for (const y of [-SIDE, SIDE]) {
    b.turned("cast", [-0.79, y, AXIS], [-0.38, y, AXIS], [[0, 0], [0, 0.07], [0.02, 0.082], [0.05, 0.085], [0.05, 0.128], [0.12, 0.128], [0.12, 0.112], [0.88, 0.112], [0.88, 0.128], [0.95, 0.128], [0.95, 0.07], [1, 0.05], [1, 0]], 28);
    b.turned("jacket", [-0.735, y, AXIS], [-0.435, y, AXIS], [[0, 0.112], [0, 0.119], [1, 0.119], [1, 0.112]], 28);
    b.turned("bronze", [-0.38, y, AXIS], [-0.315, y, AXIS], [[0, 0.036], [0.4, 0.036], [0.45, 0.042], [0.75, 0.042], [0.78, 0.024], [1, 0.022], [1, 0.0165]], 14);
    b.turned("bronze", [0.27, y, AXIS], [0.2, y, AXIS], [[0, 0.05], [0.4, 0.05], [0.45, 0.058], [0.72, 0.058], [0.75, 0.034], [1, 0.03], [1, 0.021]], 16);
  }
  // One valve chest over both.
  skirt(b, paint, "z", 0.82, 1, rounded(rect(-0.72, -0.45, -0.225, 0.225), 0.02, 2), [[0.006, 0], [0, 0.012], [0, 0.13], [0.014, 0.138], [0.014, 0.16], [0.012, 0.162], [0.014, 0.165], [0.014, 0.188], [0.004, 0.194]]);
  b.turned("cast", [-0.57, 0, 1.01], [-0.57, 0, 1.075], [[0, 0.05], [0.45, 0.042], [0.5, 0.068], [1, 0.068], [1, 0.03]], 18);
  // The water end: a chest with its covers, the valves in the upper part.
  skirt(b, paint, "z", 0.5, 1, rounded(rect(0.27, 0.76, -0.27, 0.27), 0.05, 3), [[-0.02, 0], [0, 0.014], [0, 0.3], [0.018, 0.312], [0.018, 0.34], [0.015, 0.3425], [0.018, 0.345], [0.018, 0.372], [0.004, 0.382], [-0.03, 0.44], [-0.06, 0.46]]);
  for (const y of [-SIDE, SIDE]) b.turned(paint, [0.75, y, AXIS], [0.8, y, AXIS], [[0, 0.115], [0.5, 0.115], [0.6, 0.09], [1, 0.03], [1, 0]], 24);
  // The air chamber, of copper.
  b.turned("copper", [0.58, 0, 0.94], [0.58, 0, 1.45], [[0, 0.075], [0.04, 0.075], [0.05, 0.036], [0.13, 0.032], [0.2, 0.05], [0.32, 0.082], [0.46, 0.096], [0.6, 0.096], [0.76, 0.082], [0.88, 0.055], [0.96, 0.024], [0.965, 0.015], [1, 0.013], [1, 0]], 28);
  // Feet, and the trough between the two ends that ties them together.
  for (const [x, w] of [[-0.58, 0.05], [0.5, 0.09]]) b.cut(paint, "s", about(x, w), [[-0.25, 0.34], [0.25, 0.34], [0.25, 0.365], [0.2, 0.39], [0.17, 0.62], [-0.17, 0.62], [-0.2, 0.39], [-0.25, 0.365]], { bevel: 0.006 });
  for (const k of both) b.cut(paint, "l", about(k * 0.2, 0.014), [[-0.42, 0.55], [-0.3, 0.585], [0.14, 0.585], [0.28, 0.55], [0.28, 0.7], [0.18, 0.66], [-0.3, 0.66], [-0.42, 0.7]], { bevel: 0.004 });
  b.block(paint, [-0.36, 0.22], [-0.2, 0.2], [0.578, 0.594], 0.004);
  // The stand of the rockers, in the middle.
  b.cut(paint, "l", about(0, 0.022), [[-0.22, 0.59], [0.02, 0.59], [0.0, 0.64], [-0.02, 0.92], [-0.02, 0.985], [-0.18, 0.985], [-0.18, 0.92], [-0.2, 0.64]], { holes: [rect(-0.145, -0.055, 0.66, 0.86, 0.02).reverse()], bevel: 0.004 });
  return b;
}
function trim() {
  const c = bench([0, 0, 0], 5);
  for (const y of [-SIDE, SIDE]) {
    c.circle("worn", [-0.7685, y, AXIS], W, 0.107, 8, 0.0105, 1).circle("worn", [0.775, y, AXIS], E, 0.1, 8, 0.0105, 1);
    // Cocks to drain the cylinders, and an oiler on each.
    for (const x of [-0.72, -0.45]) c.rod("brass", [x, y, AXIS - 0.115], [x, y, AXIS - 0.165], 0.007, 0.007, 6).ball("brass", [x, y, AXIS - 0.15], 0.013, 6).block("brass", about(x, 0.004), order(y, y + (y > 0 ? 0.05 : -0.05)), about(AXIS - 0.15, 0.004), 0.001);
    // Steam goes down from the chest to both ends.
    for (const x of [-0.7, -0.47]) c.block("cast", about(x, 0.028), about(y, 0.05), [AXIS + 0.09, 0.83], 0.006);
    c.turned("bronze", [-0.45, y * 0.57, 0.905], [-0.395, y * 0.57, 0.905], [[0, 0.02], [0.4, 0.02], [0.45, 0.015], [1, 0.013], [1, 0.007]], 8);
  }
  c.studs("worn", [-0.7, -0.63, -0.51, -0.47].flatMap((x) => both.map((k) => [x, k * 0.222, 1.013])).concat(both.flatMap((k) => [-0.12, 0, 0.12].map((y) => [-0.585 + k * 0.133, y, 1.013]))), UPW, 0.011, 1);
  c.studs("worn", [0.3, 0.42, 0.54, 0.66, 0.74].flatMap((x) => both.map((k) => [x, k * 0.265, 0.877])).concat([-0.13, 0, 0.13].flatMap((y) => [[0.268, y, 0.877], [0.764, y, 0.877]])), UPW, 0.0115, 1);
  c.circle("worn", [0.58, 0, 0.96], UPW, 0.06, 6, 0.009, 1).studs("worn", [-0.58, 0.44, 0.56].flatMap((x) => both.map((k) => [x, k * 0.228, 0.365])), UPW, 0.014, 1);
  // Hand holes of the water valves, a name plate without a name, a cup for tallow.
  for (const x of [0.4, 0.62]) for (const k of both) c.turned("bronze", [x, k * 0.27, 0.68], [x, k * 0.292, 0.68], [[0, 0.055], [0.7, 0.055], [1, 0.045], [1, 0]], 14).studs("worn", [[x, k * 0.292, 0.68]], [0, k, 0], 0.018, 0.8);
  c.block("brass", [-0.64, -0.52], [0.225, 0.229], [0.87, 0.925], 0.002).rod("brass", [-0.5, 0.1, 1.01], [-0.5, 0.1, 1.05], 0.007, 0.007, 6).turned("brass", [-0.5, 0.1, 1.045], [-0.5, 0.1, 1.11], [[0, 0.007], [0.12, 0.017], [0.5, 0.022], [0.7, 0.02], [0.78, 0.012], [1, 0.005], [1, 0]], 12);
  return c;
}
// Piston and plunger on one rod, with the pin that drives a rocker.
function rod(x) {
  const b = bench([0, 0, 0], 6);
  return b.rod("bright", [-0.4, 0, AXIS], [0.3, 0, AXIS], 0.0165, 0.0165, 12).turned("worn", [x - 0.035, 0, AXIS], [x + 0.035, 0, AXIS], [[0, 0.02], [0.1, 0.03], [0.9, 0.03], [1, 0.02]], 14, 1).rod("bright", [x, -0.034, AXIS], [x, 0.034, AXIS], 0.0095, 0.0095, 8);
}
// The rocker over the rod on side k: its fork stands on that pin, its short arm on the
// stem of the other cylinder's valve. Both hang from one shaft.
function rocker(x, k) {
  const b = bench([x, 0, PIN], 6), y = k * SIDE, o = -k * SIDE * 0.57;
  b.rod("bright", [x, -0.185, PIN], [x, 0.185, PIN], 0.011, 0.011, 10);
  for (const e of both) b.cut("worn", "l", about(y + e * 0.031, 0.0045), [...bar([x, PIN], [x, PIN - ARM + 0.02], 0.022, 0.015, 5)], { bevel: 0.0015 }).cut("worn", "l", about(y + e * 0.031, 0.0045), rect(x - 0.0165, x + 0.0165, PIN - ARM - 0.022, PIN - ARM + 0.03, 0.006), { bevel: 0.0015 });
  b.turned("worn", [x, y - 0.036, PIN], [x, y + 0.036, PIN], [[0, 0.021], [1, 0.021]], 12, 1);
  return b.cut("worn", "l", about(o, 0.006), bar([x, PIN], [x, PIN - SHORT], 0.02, 0.012, 5), { bevel: 0.0015 }).rod("bright", [x, o - 0.018, PIN - SHORT], [x, o + 0.018, PIN - SHORT], 0.006, 0.006, 7);
}
const stem = (x) => {
  const b = bench([0, 0, 0], 6), z = PIN - SHORT;
  for (const e of both) b.block("worn", [x - 0.024, x + 0.012], about(e * 0.0115, 0.0035), about(z, 0.0115), 0.002);
  return b.block("worn", [x - 0.032, x - 0.02], about(0, 0.015), about(z, 0.0115), 0.002).rod("bright", [-0.46, 0, z], [x - 0.03, 0, z], 0.0065, 0.0065, 8);
};

export function pumpRoom(kit, f) {
  const { group, metal } = kit, spots = [...pumps.feed.map(({ at }) => ({ at, k: 1, paint: "castGreen" })), { at: FIRE, k: BIG, paint: "castRed" }];
  const make = (sh, name) => sh.mesh(metal, name).geometry, shapes = { rods: pivots.map((x) => make(rod(x), "rod")), rockers: pivots.map((x, i) => make(rocker(x, i ? 1 : -1), "rocker")), stems: [pivots[1], pivots[0]].map((x) => make(stem(x), "stem")) };
  const bodies = { castGreen: make(body("castGreen"), "pump"), castRed: make(body("castRed"), "pump") }, places = {};
  // rods[0] and stems[0] belong to the cylinder on the south side, rods[1] and stems[1] to the north.
  const sets = spots.map(({ at, k, paint }, n) => {
    const node = new T.Group(), hang = (geometry, name, y = 0) => { const mesh = new T.Mesh(geometry, metal); mesh.name = name + (n + 1); mesh.position.z = -y; node.add(mesh); return mesh; };
    node.position.copy(three([...at, 0]));
    node.scale.setScalar(k);
    group.add(node);
    hang(bodies[paint], "pump");
    places["pump" + (n + 1)] = three([at[0], at[1], 0.9 * k]);
    const set = { node, rods: shapes.rods.map((g, i) => hang(g, "pumpRod", (i ? 1 : -1) * SIDE)), rockers: shapes.rockers.map((g, i) => { const mesh = hang(g, "rocker"); mesh.position.set(pivots[i], PIN, 0); return mesh; }), stems: shapes.stems.map((g, i) => hang(g, "valveStem", (i ? 1 : -1) * SIDE * 0.57)), wheel: null };
    return set;
  });
  f.jobs.push(() => { const g = make(trim(), "pumpTrim"); for (const { node } of sets) { const mesh = new T.Mesh(g, metal); mesh.name = "pumpTrim"; node.add(mesh); f.fine.push(mesh); } });

  // --- Hand wheels of the steam to each pump. ---
  let b;
  const steamAt = spots.map(({ at, k }) => [at[0] - 0.57 * k, at[1]]), fireTap = [60.25, -4.35, 1.75];
  const taps = [[steamAt[0][0], steamAt[0][1], TAP.z], [steamAt[1][0], steamAt[1][1], TAP.z], fireTap];
  taps.forEach(([s, l, z], n) => {
    const r = n < 2 ? 0.078 : 0.098, at = [s - TAP.s, l, z];
    b = bench(at, 6);
    smallWheel(b, "castRed", at, W, r, 5);
    sets[n].wheel = f.put(b, "pumpWheel" + (n + 1));
    f.grab(["pump1", "pump2", "fire"][n], sets[n].wheel, at, [0.18, 0.27, 0.27]);
  });

  // --- The changeover of the suction: a cock with three ways. ---
  const [ss, sl, sz] = SOURCE;
  b = bench(SOURCE, 6);
  b.cut("bright", "s", about(ss, 0.008), bar([sl, sz], [sl, sz + 0.3], 0.028, 0.013, 6), { bevel: 0.002 }).turned("worn", [ss - 0.018, sl, sz], [ss + 0.02, sl, sz], [[0, 0], [0, 0.022], [1, 0.022]], 6).turned("ash", [ss, sl, sz + 0.28], [ss, sl, sz + 0.44], [[0, 0.013], [0.12, 0.018], [0.5, 0.022], [0.86, 0.018], [1, 0.008]], 12, 1);
  const source = f.put(b, "sourceLever");
  f.grab("source", source, [ss - 0.02, sl, sz + 0.24], [0.14, 0.42, 0.48]);

  // --- The board with the feed gauge and the thermometer. ---
  b = bench([BOARD, DIAL[0], DIAL[1]], 5);
  const G = 0.12, [gl, gz] = DIAL;
  b.turned("brass", [BOARD - 0.002, gl, gz], [BOARD - 0.062, gl, gz], [[0, G * 0.92], [0.2, G + 0.006], [0.82, G + 0.008], [0.9, G + 0.02], [1, G + 0.014], [1, G - 0.002], [0.82, G - 0.004], [0.82, 0]], 34);
  f.grab("feedGauge", f.put(b, "feedGauge"), [BOARD - 0.03, gl, gz], [0.12, 0.3, 0.3]);
  kit.label(dial(150), [BOARD - 0.0535, gl, gz], [0, -1, 0], UPW, 2 * G, 2 * G);
  b = bench([BOARD - 0.058, gl, gz], 6);
  b.cut("soot", "s", about(BOARD - 0.058, 0.001), [[gl - 0.006, gz - 0.04], [gl + 0.006, gz - 0.04], [gl + 0.003, gz + G * 0.5], [gl + 0.009, gz + G * 0.57], [gl, gz + G * 0.8], [gl - 0.009, gz + G * 0.57], [gl - 0.003, gz + G * 0.5]]).turned("soot", [BOARD - 0.054, gl, gz], [BOARD - 0.063, gl, gz], [[0, 0.01], [1, 0.008]], 10, 3);
  const hand = f.put(b, "feedHand"), [tl, tz] = WARM, foot = tz - 0.15, tall = 0.29;
  b = bench([BOARD, tl, tz], 5);
  // A scale of brass in a case, its bulb in a cup of oil on the hot pipe.
  b.block("walnut", [BOARD - 0.022, BOARD - 0.002], about(tl, 0.055), about(tz, 0.2), 0.006).turned("brass", [BOARD - 0.032, tl, tz - 0.27], [BOARD - 0.032, tl, tz - 0.17], [[0, 0.008], [0.1, 0.02], [0.6, 0.02], [0.7, 0.012], [1, 0.01]], 12, 1);
  f.grab("warmth", f.put(b, "thermometer"), [BOARD - 0.03, tl, tz], [0.1, 0.14, 0.44]);
  kit.label(drawing(80, 272, (c) => {
    c.fillStyle = "#d8bf83"; c.fillRect(0, 0, 80, 272);
    c.fillStyle = c.strokeStyle = "#1d1510"; c.textBaseline = "middle"; c.lineWidth = 1.5;
    c.font = "bold 13px Georgia,serif"; c.textAlign = "center"; c.fillText("FEED", 40, 9);
    c.font = "bold 12px Georgia,serif"; c.textAlign = "right";
    // From 32 to 212 degrees over the length of the tube.
    for (let t = 40; t <= 210; t += 10) { const y = 262 - ((t - 32) / 180) * (tall / 0.34) * 272, long = t % 50 === 0; c.beginPath(); c.moveTo(48, y); c.lineTo(long ? 66 : 58, y); c.stroke(); if (long) c.fillText(String(t), 34, y); }
  }), [BOARD - 0.0235, tl, tz], [0, -1, 0], UPW, 0.1, 0.34);
  b = bench([BOARD - 0.029, tl, foot], 6);
  b.rod("red", [BOARD - 0.029, tl, foot], [BOARD - 0.029, tl, foot + tall], 0.0032, 0.0032, 6);
  const mercury = f.put(b, "mercury");

  // --- The hose: rolled up on a saddle at the post, the nozzle in a clip. ---
  const [ps, pl] = POST, face = pl + posts.wide / 2, coil = [ps - 0.02, face + 0.055, 0.98], TURNS = 12, seg = 20;
  b = bench(coil, 5);
  // Flat when it is empty, edge outward, one turn upon the other.
  const spiral = (i, up = 0) => { const a = (i / seg) * 2 * PI, r = 0.095 + (i / seg) * 0.0168 + up; return [coil[0] + r * cos(a), coil[2] + r * sin(a) * (1 + 0.04 * sin(a))]; };
  for (let i = 0; i < TURNS * seg; i++) {
    const p = spiral(i), q = spiral(i + 1), P = spiral(i, 0.0145), Q = spiral(i + 1, 0.0145), m = spiral(i, 0.007), M = spiral(i + 1, 0.007), y = coil[1] + 0.028, at = ([s, z], l) => [s, l, z];
    b.shade = 0.8 + 0.12 * (Math.floor(i / seg) % 3) + 0.05 * sin(i * 0.9);
    b.face("duck", at(p, y - 0.005), at(q, y - 0.005), at(M, y), at(m, y)).face("duck", at(m, y), at(M, y), at(Q, y - 0.005), at(P, y - 0.005));
    if (i >= (TURNS - 1) * seg) b.face("duck", at(P, y - 0.005), at(Q, y - 0.005), at(Q, y - 0.055), at(P, y - 0.055));
  }
  b.shade = 1;
  const roll = f.put(b, "hoseCoil");
  f.grab("hose", roll, [coil[0], coil[1], coil[2]], [0.68, 0.12, 0.68]);
  // The nozzle, drawn along +s from its coupling at 0.
  const nozzle = (() => {
    const c = bench([0, 0, 0], 6);
    c.turned("brass", [0, 0, 0], [0.36, 0, 0], [[0, 0.02], [0, 0.034], [0.03, 0.036], [0.12, 0.036], [0.13, 0.026], [0.2, 0.024], [0.75, 0.0125], [0.86, 0.011], [0.87, 0.016], [0.97, 0.016], [1, 0.0125], [1, 0.0065]], 18).rod("duck", [-0.1, 0, 0], [0.01, 0, 0], 0.021, 0.024, 12);
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2; c.block("brass", about(0.028, 0.012), about(0.038 * cos(a), 0.006), about(0.038 * sin(a), 0.006), 0.002); }
    return f.put(c, "nozzle");
  })();
  const rest = { p: three([ps + 0.32, face + 0.04, 1.2]), q: new T.Quaternion().setFromEuler(new T.Euler(0, 0, -PI / 2)) }, held = { p: three([58.42, -2.74, 1.18]), q: new T.Quaternion().setFromEuler(new T.Euler(0, 0.04, -0.42)) };
  let tail = null, jet = null, held01 = 0;
  const bringOut = () => {
    let c = bench([0, 0, 0], 5);
    c.pipe("duck", [[ps + 0.2, coil[1] + 0.01, 0.76], [ps + 0.12, -2.8, 0.78], [ps + 0.1, -2.72, 0.95], [58.32, -2.74, 1.222], [58.4, -2.74, 1.19]], 0.022, { bend: 0.14, n: 12 });
    tail = f.put(c, "hoseTail");
    // The jet falls in a curve on the floor between the pumps and spreads there.
    c = bench([58.745, -2.752, 1.033], 8);
    for (let k = 0; k < 6; k++) {
      const w = (k * PI) / 3, line = Array.from({ length: 10 }, (_, i) => { const t = i / 9, o = 0.003 + 0.045 * t * t; return [58.745 + 1.32 * t, -2.752 - 0.06 * t + o * cos(w + t * 2), 1.033 - 0.6 * t - 0.42 * t * t + o * sin(w + t * 2)]; });
      c.pipe("water", line, 0.0055 + 0.002 * (k % 2), { bend: 0, n: 5 });
    }
    for (let k = 0; k < 22; k++) { const w = k * 2.4, r = 0.05 + 0.32 * ((k * 0.618) % 1), up = 0.02 + 0.13 * ((k * 0.37) % 1); c.pipe("water", [[60.06, -2.81, 0.02], [60.06 + r * 0.5 * cos(w), -2.81 + r * 0.4 * sin(w), 0.02 + up], [60.06 + r * cos(w), -2.81 + r * 0.8 * sin(w), 0.02 + up * 0.5]], 0.004, { n: 4, bend: 0.02 }); }
    jet = f.put(c, "jet");
  };

  // --- Foundations and all the pipes of the pumps. ---
  f.later("pumpPipes", () => {
    const c = bench([0, 0, 0], 5);
    for (const { at: [s, l], k } of spots) {
      const x = 0.8 * k, y = 0.28 * k, z = 0.29 * k;
      c.box("brick", about(s, x), about(l, y), [0, z]).block("stone", about(s, x + 0.025), about(l, y + 0.025), [z, 0.34 * k], 0.012);
      for (const w of both) { bricks(c, "l", l + w * y, w, about(s, x), [0, z], undefined, -9); bricks(c, "s", s + w * x, w, about(l, y), [0, z], undefined, -9); }
    }
    // Steam: a branch from the main, down to each chest through its valve.
    const high = 2.47, [a, d] = steamAt, L = 0.045;
    lagged(c, [[main.s, -2.86, main.z - 0.14], [main.s, -2.86, high], [a[0], -2.86, high]], L, { bend: 0.1 });
    for (const p of [a, d]) {
      lagged(c, [[p[0], -2.86, high], [p[0], p[1], high], [p[0], p[1], TAP.z + 0.1]], L, { bend: 0.12 });
      c.pipe("iron", [[p[0], p[1], TAP.z + 0.12], [p[0], p[1], 1.06]], 0.021, { n: 10 }).turned("cast", [p[0], p[1], 1.075], [p[0], p[1], 1.1], [[0, 0.068], [0.8, 0.068], [1, 0.03]], 16);
    }
    c.ball("duck", [a[0], -2.86, high], L * 1.25, 8);
    const [fs, fl, fz] = fireTap, [cs, cl] = steamAt[2];
    lagged(c, [[main.s, fl, main.z - 0.14], [main.s, fl, 2.45], [fs, fl, 2.45], [fs, fl, fz + 0.12]], L + 0.012, { bend: 0.1 });
    c.pipe("iron", [[fs, fl, fz + 0.14], [fs, fl, 1.48], [cs, fl, 1.48], [cs, cl, 1.48], [cs, cl, 1.27]], 0.03, { bend: 0.1, n: 12 }).turned("cast", [cs, cl, 1.29], [cs, cl, 1.32], [[0, 0.082], [0.8, 0.082], [1, 0.04]], 16);
    taps.forEach((p, n) => globeAt(c, p, UPW, W, n < 2 ? 0.024 : 0.034, TAP.s));
    spots.forEach(({ at: [s, l], k }, n) => {
      const X = (x) => s + x * k, Y = (y) => l + y * k, Z = (z) => z * k, r = 0.03 * k;
      // Spent steam goes down into the trench.
      c.pipe("iron", [[X(-0.66), Y(-0.22), Z(0.88)], [X(-0.66), Y(-0.31), Z(0.88)], [X(-0.66), Y(-0.31), 0]], 0.024 * k, { bend: 0.06, n: 9 }).turned("cast", [X(-0.66), Y(-0.226), Z(0.88)], [X(-0.66), Y(-0.25), Z(0.88)], [[0, 0.05 * k], [1, 0.05 * k], [1, 0]], 12);
      // Suction from below on the south side, the pressed water out on the north side.
      c.pipe("iron", [[X(0.51), Y(-0.26), Z(0.57)], [X(0.51), Y(-0.36), Z(0.57)], [X(0.51), Y(-0.36), 0]], 0.042 * k, { bend: 0.08, n: 12 }).turned("cast", [X(0.51), Y(-0.27), Z(0.57)], [X(0.51), Y(-0.3), Z(0.57)], [[0, 0.078 * k], [1, 0.078 * k], [1, 0]], 16);
      c.turned("cast", [X(0.51), Y(0.27), Z(0.82)], [X(0.51), Y(0.3), Z(0.82)], [[0, 0.07 * k], [1, 0.07 * k], [1, 0]], 16);
      const out = Y(0.36);
      if (n < 2) {
        c.pipe("iron", [[X(0.51), Y(0.27), Z(0.82)], [X(0.51), out, Z(0.82)], [X(0.51), out, COLD.z], [COLD.s, out, COLD.z]], r, { bend: 0.08, n: 12 });
        // A check valve, and over it one to shut the pump off.
        c.turned("bronze", [X(0.51), out, 1.12], [X(0.51), out, 1.36], [[0, 0.034], [0.02, 0.05], [0.14, 0.05], [0.16, 0.04], [0.3, 0.048], [0.45, 0.064], [0.66, 0.064], [0.8, 0.048], [0.84, 0.04], [0.86, 0.05], [0.98, 0.05], [1, 0.034]], 16).turned("bronze", [X(0.51), out, 1.25], [X(0.51) - 0.1, out, 1.25], [[0, 0.04], [0.55, 0.04], [0.57, 0.05], [0.82, 0.05], [0.84, 0.026], [1, 0.024], [1, 0]], 8);
        globeAt(c, [X(0.51), out, 1.66], UPW, [0, 1, 0], 0.03, 0.15); smallWheel(c, "cast", [X(0.51), out + 0.15, 1.66], [0, 1, 0], 0.07);
        c.turned("cast", [COLD.s, out - 0.06, COLD.z], [COLD.s, out + 0.06, COLD.z], [[0, 0.036], [0.05, 0.048], [0.95, 0.048], [1, 0.036]], 12);
      } else c.pipe("iron", [[X(0.51), Y(0.27), Z(0.82)], [X(0.51), out, Z(0.82)], [X(0.51), out, 0]], r * 1.3, { bend: 0.09, n: 12 });
    });
    // The relief valve on the feed main: too much pressure lifts it, and the water goes to the floor.
    const rl = -2.25;
    c.turned("bronze", [COLD.s, rl, COLD.z], [COLD.s, rl, COLD.z + 0.3], [[0, 0.03], [0.2, 0.026], [0.21, 0.044], [0.3, 0.044], [0.31, 0.034], [0.5, 0.038], [0.52, 0.046], [0.6, 0.046], [0.62, 0.03], [0.9, 0.026], [0.92, 0.014], [1, 0.012], [1, 0]], 16);
    c.pipe("iron", [[COLD.s + 0.03, rl, COLD.z + 0.12], [COLD.s + 0.13, rl, COLD.z + 0.12], [COLD.s + 0.13, rl, 0.12], [COLD.s + 0.05, rl, 0.03]], 0.016, { bend: 0.05, n: 8 });
    // The board hangs on two standards.
    for (const l of [-2.555, -3.2]) c.rod("iron", [BOARD + 0.045, l, 0], [BOARD + 0.045, l, COLD.z - 0.03], 0.016, 0.016, 9).turned("cast", [BOARD + 0.045, l, 0], [BOARD + 0.045, l, 0.05], [[0, 0.06], [0.3, 0.055], [0.5, 0.028], [1, 0.022]], 12);
    for (let i = 0; i < 3; i++) { c.shade = 0.9 + 0.1 * i; c.along = "l"; c.block("matched", [BOARD, BOARD + 0.026], [-3.22, -2.53], [1.415 + i * 0.17, 1.582 + i * 0.17], 0.004); }
    c.along = null; c.shade = 1;
    c.studs("brass", [-2.555, -3.2].flatMap((l) => [1.46, 1.88].map((z) => [BOARD, l, z])), W, 0.012, 0.6);
    // Pipes of the thickness of a finger to both of them, from the hot main.
    c.pipe("copper", [[HOT.s - 0.03, gl, HOT.z], [BOARD + 0.12, gl, HOT.z - 0.05], [BOARD + 0.06, gl, gz + 0.08], [BOARD + 0.02, gl, gz]], 0.0075, { bend: 0.06, n: 6 }).pipe("copper", [[HOT.s - 0.03, tl - 0.05, HOT.z], [BOARD + 0.1, tl - 0.05, HOT.z - 0.04], [BOARD + 0.06, tl - 0.02, 1.36], [BOARD - 0.032, tl, 1.33], [BOARD - 0.032, tl, tz - 0.27]], 0.0075, { bend: 0.05, n: 6 }).pipe("copper", [[BOARD - 0.032, tl, tz - 0.24], [BOARD - 0.02, tl - 0.09, tz - 0.25], [BOARD + 0.08, tl - 0.1, 1.5], [BOARD + 0.13, tl - 0.1, HOT.z - 0.02], [HOT.s - 0.03, tl - 0.11, HOT.z]], 0.0075, { bend: 0.05, n: 6 });
    // The cock with three ways, the pipes from the city main and the well, and the one to the pumps.
    const back = ss + 0.1, reach = 0.27;
    for (const k of both) c.pipe("iron", [[back, sl + k * reach, 0], [back, sl + k * reach, sz], [back, sl, sz]], 0.05, { bend: 0.1, n: 12 }).turned("cast", [back, sl + k * reach, 0.012], [back, sl + k * reach, 0.035], [[0, 0.105], [0.7, 0.105], [1, 0.08], [1, 0.05]], 16).turned("cast", [back, sl + k * 0.1, sz], [back, sl + k * 0.135, sz], [[0, 0.05], [0, 0.085], [1, 0.085], [1, 0.05]], 16);
    c.turned("bronze", [back, sl - 0.1, sz], [back, sl + 0.1, sz], [[0, 0.055], [0.3, 0.075], [0.7, 0.075], [1, 0.055]], 18, 1).turned("bronze", [back + 0.08, sl, sz], [ss + 0.012, sl, sz], [[0, 0.05], [0.5, 0.055], [0.55, 0.07], [0.8, 0.07], [0.85, 0.03], [1, 0.024], [1, 0]], 16);
    c.pipe("iron", [[back + 0.04, sl, sz], [back + 0.16, sl, sz], [back + 0.16, sl, 0]], 0.05, { bend: 0.08, n: 12 });
    // A quadrant behind the lever says where it points.
    const q = Array.from({ length: 13 }, (_, i) => -0.95 + (1.9 * i) / 12), ring = (r) => q.map((w) => [sl + r * sin(w), sz + r * cos(w)]);
    c.cut("iron", "s", about(ss + 0.03, 0.004), [...ring(0.345), ...ring(0.312).reverse()], { bevel: 0.001 }).cut("iron", "s", about(ss + 0.036, 0.004), rect(sl - 0.015, sl + 0.015, sz + 0.06, sz + 0.33));
    // Hydrant and hose rack at the post.
    const hs = ps + 0.24, hl = pl + 0.03, [cx, cy, cz] = coil;
    c.pipe("iron", [[hs, hl, 0], [hs, hl, 1.72]], 0.026, { n: 12 }).turned("cast", [hs, hl, 0.012], [hs, hl, 0.035], [[0, 0.075], [1, 0.05], [1, 0.026]], 14).turned("bronze", [hs, hl, 1.64], [hs, hl, 1.86], [[0, 0.03], [0.1, 0.036], [0.25, 0.036], [0.3, 0.046], [0.65, 0.046], [0.7, 0.03], [1, 0.012]], 16, 1).rod("steel", [hs, hl, 1.84], [hs, hl, 1.93], 0.007, 0.007, 7);
    smallWheel(c, "castRed", [hs, hl, 1.93], UPW, 0.065, 4);
    c.turned("bronze", [hs, hl + 0.02, 1.73], [hs, hl + 0.14, 1.73], [[0, 0.028], [0.5, 0.026], [0.52, 0.036], [0.9, 0.036], [1, 0.03], [1, 0]], 14);
    c.pipe("duck", [[hs, hl + 0.12, 1.73], [hs + 0.01, hl + 0.19, 1.7], [hs + 0.06, hl + 0.17, 1.45], [cx + 0.297, cy, cz + 0.1]], 0.019, { bend: 0.1, n: 10 });
    for (const z of [0.5, 1.3]) c.block("iron", [ps + posts.wide / 2 - 0.01, hs], about(hl, 0.018), about(z, 0.006), 0.002).turned("iron", [hs, hl, z - 0.018], [hs, hl, z + 0.018], [[0, 0.027], [0, 0.033], [1, 0.033], [1, 0.027]], 12);
    c.turned("castRed", [cx, face, cz], [cx, face + 0.012, cz], [[0, 0.075], [1, 0.07], [1, 0]], 20).turned("castRed", [cx, face, cz], [cx, cy + 0.034, cz], [[0, 0.084], [1, 0.084]], 22).turned("castRed", [cx, cy + 0.03, cz], [cx, cy + 0.04, cz], [[0, 0.084], [0.3, 0.13], [1, 0.13], [1, 0]], 26).studs("brass", [[cx, cy + 0.04, cz]], [0, 1, 0], 0.02, 0.6);
    for (const a of [0.6, 2.54, 4.71]) c.cut("castRed", "l", about(cy + 0.034, 0.003), bar([cx + 0.1 * cos(a), cz + 0.1 * sin(a)], [cx + 0.27 * cos(a), cz + 0.27 * sin(a)], 0.018, 0.012, 4));
    // A clip for the nozzle.
    c.block("iron", [ps + 0.14, ps + 0.36], [face, face + 0.012], about(1.02, 0.016), 0.002).ring("iron", [ps + 0.32, face + 0.04, 1.02], UPW, 0.027, 0.005, 14, 5);
    return c;
  });
  for (const [text, k] of [["CITY", 1], ["WELL", -1]]) kit.label(lettering(text, 160, 64, { ink: "#1d1510", ground: "#c39a4c", size: 0.8 }), [ss + 0.024, sl + k * 0.315, sz + 0.24], [0, -1, 0], UPW, 0.13, 0.05);

  // How far a piston stands from the middle, -1 to 1. It dwells a little at each end, till
  // the other one has moved its valve over.
  const way = (turns) => { const a = turns * 2 * PI, x = sin(a) + 0.16 * sin(3 * a) - 0.02 * sin(5 * a); return min(1, max(-1, x * 1.12)); };
  const q = new T.Quaternion();
  return {
    places: { ...places, hose: held.p.clone() },
    show(power, time, dt, ease) {
      const { ctl } = power;
      sets.forEach((set, n) => {
        const phase = power.pumps[n].phase, open = n < 2 ? ctl["pump" + (n + 1)] : ctl.fire ? 1 : 0;
        for (let i = 0; i < 2; i++) {
          const x = (STROKE / 2) * way(phase + i * 0.25), a = asin(x / ARM);
          set.rods[i].position.x = x;
          set.rockers[i].rotation.z = a;
          set.stems[1 - i].position.x = SHORT * sin(a);
        }
        set.wheel.rotation.x += (open * 11 - set.wheel.rotation.x) * ease * 0.5;
      });
      source.rotation.x += ((ctl.source ? 0.72 : -0.72) - source.rotation.x) * ease * 0.7;
      const { pressure, warm } = power.feedWater, shake = power.pumps.reduce((s, p) => s + (p.rate > 0.05 ? 0.025 * sin(p.phase * 4 * PI) : 0), 0);
      hand.rotation.x += (needle(max(0, pressure)) + (pressure > 20 ? shake : 0) - hand.rotation.x) * ease;
      mercury.scale.y = max(0.02, min(1, (warm * 1.8) / 180));
      // The nozzle in the hand, and the water if there is any.
      const jetting = Math.min(1, power.hose || 0), want = ctl.hose || jetting > 0.02 ? 1 : 0;
      if (want && !tail) bringOut();
      if (held01 !== want || want) {
        held01 += (want - held01) * ease * 0.7;
        if (Math.abs(held01 - want) < 0.004) held01 = want;
        nozzle.position.lerpVectors(rest.p, held.p, held01);
        nozzle.quaternion.copy(q.copy(rest.q).slerp(held.q, held01));
      } else if (!nozzle.userData.laid) { nozzle.position.copy(rest.p); nozzle.quaternion.copy(rest.q); nozzle.userData.laid = true; }
      if (tail) {
        tail.visible = held01 > 0.6;
        jet.visible = held01 > 0.8 && jetting > 0.05;
        jet.scale.set(0.55 + 0.45 * jetting, 1, 1 + 0.15 * sin(time * 31));
        jet.rotation.x = 0.03 * sin(time * 23);
      }
    },
  };
}
