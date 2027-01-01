import * as T from "three";
import { about, bench, both, fitter, nuts, three } from "../mill/millParts.js";
import { drawing, plate as plane } from "../machinery/workshop.js";
import { sparkMaterial, sparks } from "../power/powerSparks.js";
import { board, bulbs, house, lookout, over, roofAt } from "./lightPlan.js";
import { VOLTS } from "./lightElectric.js";
import { dial } from "./lightDials.js";
// The switchboard: planks of walnut on the wall, two bars of copper across them, and on them what
// Edison's people put on such a board: for each dynamo a regulator, that one turns by hand, a switch, an
// ampere meter and a piece of lead that melts in time. In the middle the indicator with a red lamp and a blue
// one. Below are the four wires. How it was laid out here nobody has written down, so it is our estimate.
const { PI, cos, sin, min, max } = Math;
const F = board.face, [Z0, Z1] = board.z;
const at = (x, y, z) => [over(x), F + y, z];
const X = [-0.36, 0.36]; // the switches of both dynamos
const REG = { x: 0.7, z: 1.5, r: 0.155, turn: 1.25 };
const BARS = [1.83, 1.76], MAIN = { hinge: 1.42, tip: 1.6 }, FEED = { x: [-0.45, -0.15, 0.15, 0.45], hinge: 1.06, tip: 1.19 };
export const wireNames = ["stores", "hotels", "streets", "shed"];
const LEAN = 1.05;

const card = (lines, w = 420, h = 110, size = 42) => drawing(w, h, (c) => {
  c.fillStyle = "#ddd2b8"; c.fillRect(0, 0, w, h);
  c.strokeStyle = "#54432a"; c.lineWidth = 3; c.strokeRect(6, 6, w - 12, h - 12);
  c.fillStyle = "#1f1a13"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
  lines.forEach((t, i) => c.fillText(t, w / 2, h / 2 + (i - (lines.length - 1) / 2) * size * 1.15, w - 30));
});

export function buildBoard(kit) {
  const f = fitter(kit), b = bench([0, 0, 0], 6);
  kit.shop ??= bench;
  const put = (x, y, z) => at(x, y, z), text = (lines, x, z, wide, high, size) => kit.label(card(lines, 420, Math.round((420 * high) / wide), size), at(x, 0.003, z), [-1, 0, 0], [0, 0, 1], wide, high);
  // --- Planks between two battens, in a frame. ---
  for (let i = 0; i < 7; i++) { const w = (Z1 - Z0) / 7; b.shade = 0.8 + 0.25 * Math.abs(sin(i * 4.1)); b.block("walnut", about(board.s, board.half), [F - 0.035, F], [Z0 + i * w + 0.001, Z0 + (i + 1) * w - 0.001], 0.004); }
  b.shade = 0.7;
  for (const x of both) b.block("walnut", about(over(x * 0.8), 0.045), [-3.43, F - 0.03], [Z0 - 0.1, Z1 + 0.1], 0.004);
  b.moulding("walnut", "l", F, 1, [[over(-board.half), Z0], [over(board.half), Z0], [over(board.half), Z1], [over(-board.half), Z1]], 0.045, 0.016);
  b.shade = 1;
  // --- The bars, on knobs of porcelain. ---
  const knob = (x, z, r = 0.017, high = 0.035) => b.turned("porcelain", at(x, 0, z), at(x, high, z), [[0, r], [0.3, r * 0.75], [0.6, r], [1, r * 0.8]], 14, 1);
  for (const z of BARS) { b.block("copper", about(over(0), 0.86), [F + 0.036, F + 0.044], about(z, 0.013), 0.001); for (const x of [-0.8, -0.12, 0.12, 0.8]) knob(x, z); }
  // --- A knife switch: two blades in clips of copper, tied by a bar of hard rubber. ---
  const blades = {};
  const knife = (id, x, { hinge, tip }, gap, wide) => {
    for (const k of both) {
      for (const z of [hinge, tip]) { b.block("copper", about(over(x + k * gap), wide * 1.7), [F, F + 0.01], about(z, 0.018), 0.001); for (const q of both) b.block("copper", about(over(x + k * gap) + q * 0.0055, 0.0016), [F + 0.01, F + 0.04], about(z, 0.013), 0.0005); }
      nuts(b, [at(x + k * gap, 0.01, hinge - 0.024), at(x + k * gap, 0.01, tip + 0.024)], [0, 1, 0], 0.007, { washer: false, end: 0.4 });
    }
    const o = at(x, 0.026, hinge), c = bench(o, 6), reach = tip - hinge;
    for (const k of both) c.block("copper", about(over(x + k * gap), 0.0032), [F + 0.013, F + 0.039], [hinge - 0.01, tip + 0.02], 0.001);
    c.block("rubber", about(over(x), gap + 0.014), [F + 0.034, F + 0.05], about(hinge + reach * 0.72, 0.012), 0.002);
    c.turned("rubber", at(x, 0.046, hinge + reach * 0.72), at(x, 0.135, hinge + reach * 0.72 + 0.012), [[0, 0.008], [0.3, 0.013], [0.75, 0.017], [1, 0.009]], 12, 1);
    blades[id] = f.put(c, "moves");
    f.grab(id, blades[id], at(x, 0.075, hinge + reach * 0.6), [gap * 2 + 0.1, 0.16, reach + 0.09]);
  };
  const lead = {}, pilots = {};
  const wire = (points, r = 0.0065) => b.pipe("rubber", points.map(([x, z, y = 0.012]) => at(x, y, z)), r, { bend: 0.02, n: 5 });
  X.forEach((x, i) => {
    const n = i + 1, side = i ? 1 : -1;
    knife("main" + n, x, MAIN, 0.045, 0.008);
    // The catch of lead between the switch and the bar: when it melts, the machine is off.
    b.block("porcelain", about(over(x - 0.045), 0.02), [F, F + 0.014], [1.665, 1.735], 0.003);
    const s = kit.shop([0, 0, 0]); s.block("tin", about(over(x - 0.045), 0.005), [F + 0.016, F + 0.02], [1.672, 1.728], 0.0005); lead[n] = f.put(s, "moves");
    wire([[x - 0.045, 1.63], [x - 0.045, 1.67]]); wire([[x - 0.045, 1.73], [x - 0.045, BARS[1], 0.03]]); wire([[x + 0.045, 1.63], [x + 0.045, BARS[0], 0.03]]);
    text([`DYNAMO No. ${n}`], x, 1.35, 0.2, 0.04, 40);
    // --- The regulator: a lever over a row of studs. ---
    const rx = side * REG.x;
    b.turned("slate", at(rx, 0, REG.z), at(rx, 0.02, REG.z), [[0, REG.r + 0.03], [0.8, REG.r + 0.03], [1, REG.r + 0.024]], 40, 1);
    for (let j = 0; j < 19; j++) { const a = PI / 2 + REG.turn - (j / 18) * 2 * REG.turn; b.turned("brass", at(rx + REG.r * cos(a), 0.02, REG.z + REG.r * sin(a)), at(rx + REG.r * cos(a), 0.028, REG.z + REG.r * sin(a)), [[0, 0.01], [0.8, 0.01], [1, 0.008]], 10, 1); }
    const o = at(rx, 0.034, REG.z), c = bench(o, 6);
    c.turned("brass", at(rx, 0.02, REG.z), at(rx, 0.05, REG.z), [[0, 0.022], [1, 0.02]], 16, 1).block("brass", about(over(rx), 0.009), [F + 0.031, F + 0.038], [REG.z - 0.03, REG.z + REG.r + 0.014], 0.002).turned("rubber", at(rx, 0.036, REG.z + REG.r - 0.035), at(rx, 0.1, REG.z + REG.r - 0.035), [[0, 0.008], [0.4, 0.015], [0.8, 0.017], [1, 0.01]], 12, 1);
    const arm = f.put(c, "moves"); pilots["arm" + n] = arm;
    f.grab("field" + n, null, at(rx, 0.05, REG.z + 0.02), [0.38, 0.13, 0.38]).userData.skin = arm;
    text([`REGULATOR No. ${n}`, "MORE  >"], rx, REG.z - 0.26, 0.24, 0.07, 38);
    wire([[rx, REG.z - 0.19], [rx - side * 0.13, REG.z - 0.21], [x + side * 0.1, MAIN.hinge - 0.05], [x + 0.045, MAIN.hinge - 0.03]], 0.004);
  });
  const amps = [1, 2].map((n) => dial(kit, b, put, [(n === 1 ? -1 : 1) * 0.5, 0, 2.13], 0.13, { full: 400, step: 100, fine: 20, words: ["AMPERES", "No. " + n], red: 255 }));
  const volts = dial(kit, b, put, [0, 0, 2.13], 0.155, { from: 60, full: 140, step: 10, fine: 2, words: ["VOLTS", "INDICATOR"], red: 110 });
  f.grab("volts", null, at(0, 0.03, 2.13), [0.34, 0.08, 0.34]).userData.shape = f.ghost(at(0, 0.02, 2.13), [0, 1, 0], 0.17, 0.05);
  for (const x of [-0.5, 0.5]) f.grab("ammeter", null, at(x, 0.03, 2.13), [0.28, 0.08, 0.28]).userData.shape = f.ghost(at(x, 0.02, 2.13), [0, 1, 0], 0.145, 0.05);
  // The red lamp and the blue one.
  const tell = [["high", 0.235, [2.6, 0.12, 0.05], "TOO HIGH"], ["low", -0.235, [0.12, 0.42, 2.6], "TOO LOW"]].map(([, x, tint, words]) => {
    b.turned("walnut", at(x, 0, 1.98), at(x, 0.022, 1.98), [[0, 0.036], [1, 0.03]], 18, 1).turned("brass", at(x, 0.022, 1.98), at(x, 0.045, 1.98), [[0, 0.017], [1, 0.016]], 14, 1);
    const material = new T.MeshBasicMaterial({ color: 0 }), ball = new T.Mesh(new T.SphereGeometry(0.024, 18, 12), material);
    ball.position.copy(three(at(x, 0.066, 1.98))); ball.name = "tell"; kit.group.add(ball);
    text([words], x, 1.918, 0.105, 0.028, 58);
    return { material, tint };
  });
  // --- The four wires, with their names on cards. ---
  const names = ["COMMERCIAL ST. STORES", "HOTELS", "STREET LAMPS", "STATION"];
  FEED.x.forEach((x, i) => {
    knife(wireNames[i], x, FEED, 0.032, 0.006);
    text([names[i]], x, 0.985, 0.285, 0.046, 31);
    for (const k of both) wire([[x + k * 0.032, FEED.tip + 0.02], [x + k * 0.032, FEED.tip + 0.09], [x + k * 0.032 * 1, FEED.tip + 0.1]], 0.005);
  });
  for (const [k, z] of [[-1, FEED.tip + 0.1], [1, FEED.tip + 0.118]]) { b.block("copper", about(over(0), 0.52), [F + 0.008, F + 0.013], about(z, 0.008), 0.0005); wire([[k * 0.05, z], [k * 0.05, BARS[k < 0 ? 1 : 0], 0.03]], 0.009); }
  // From the board the wires go up the wall, along under the ridge and out over the door.
  for (let i = 0; i < 3; i++) for (const k of both) {
    const s = over(FEED.x[i] + k * 0.032), up = 3.3 + 0.06 * i;
    b.pipe("rubber", [[s, F - 0.02, FEED.hinge - 0.02], [s, F - 0.045, FEED.hinge - 0.1], [s, F - 0.05, up], [s, F + 0.02, up], [s - 0.1, -0.35 + 0.12 * i + 0.03 * k, roofAt(0) - 0.5], [lookout.s[0] + 0.1, -0.35 + 0.12 * i + 0.03 * k, roofAt(0) - 0.42], [-7.1, -0.35 + 0.12 * i + 0.03 * k, roofAt(0) - 0.42]], 0.007, { bend: 0.06, n: 5 });
  }
  void bulbs; void house;
  f.put(b, "board");
  // An arc is a flash of blue at the switch that breaks it.
  const arcMaterial = sparkMaterial([1.4, 1.7, 2.6]), arcs = {};
  X.forEach((x, i) => { const p = three(at(x, 0.06, MAIN.tip)); const mesh = sparks([-1, 1].flatMap((k) => [0, 1, 2].map((j) => [p.x + k * 0.045, p.y + 0.02 * j - 0.02, p.z - 0.01 * j, 0.11])), arcMaterial, "arc" + i); kit.group.add(mesh); arcs[i + 1] = { mesh, at: at(x, 0.1, MAIN.tip) }; });
  void plane;
  return {
    grabs: f.grabs, arcs,
    places: { board: three(at(0, 0.1, 1.6)) },
    show(works, time) {
      const { ctl, machines, flash } = works;
      for (const id of [...wireNames, "main1", "main2"]) { const m = blades[id], to = ctl[id] ? 0 : LEAN; m.userData.now = (m.userData.now ?? to) + (to - (m.userData.now ?? to)) * 0.35; m.rotation.x = -m.userData.now * -1; }
      for (const n of [1, 2]) {
        pilots["arm" + n].rotation.z = (ctl["field" + n] * 2 - 1) * REG.turn;
        amps[n - 1].turn(max(0, machines[n - 1].amps) / 400);
        lead[n].visible = !machines[n - 1].blown;
        const arc = arcs[n], lit = flash?.n === n;
        arc.mesh.visible = lit;
        if (lit) { arcMaterial.uniforms.power.value = 0.4 + 1.6 * flash.power; arcMaterial.uniforms.beat.value = time * 40; }
      }
      // The indicator hangs on the bars, or while they are dead on the machine that comes up.
      const v = works.volts > 5 ? works.volts : Math.max(...machines.map((m) => m.volts));
      volts.turn((v - 60) / 80);
      const off = (v - VOLTS) / 5, on = v > 40;
      tell.forEach(({ material, tint }, i) => { const p = on ? min(1, max(0, (i ? -off : off) - 0.25)) : 0; material.color.setRGB(...tint.map((c, k) => (k === (i ? 2 : 0) ? 0.05 : 0.008) + c * p)); });
    },
  };
}
