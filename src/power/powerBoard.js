import * as T from "three";
import { board, dynamo, dynamos, panels } from "./powerPlan.js";
import { about, bench, both, nuts, order, rounded, three, timber } from "../mill/millParts.js";
import { bar, disc, drawing, rect } from "../machinery/workshop.js";
import { powerMaterial } from "./powerPaint.js";
import { sparkMaterial, sparks } from "./powerSparks.js";
// The switchboard: eight panels of slate in a frame of iron with a cornice of oak. The
// first six belong to the dynamos, the last two to the wires that feed the cars. Boards
// like it stood in such houses about 1890, and this one is an estimate after them.
//
// It faces west. So the north is on the left of whoever reads it, and right is -l.
const { PI, cos, sin, min, max, abs, floor } = Math;
const F = board.s, BACK = F + 0.035, WIDE = board.panel, RIGHT = [0, -1, 0], UP = [0, 0, 1], TAU = 2 * PI;
const SLABS = [[board.z[0], 0.912], [0.918, 1.612], [1.618, board.z[1]]];
export const isFeeder = (i) => i > 5;

// --- Places on a panel: how far from its middle, and how high. ---
const VOLT = 2.115, AMP = 1.845, CASE = 0.116; // the round cases of the instruments
const WHEEL = 1.035;
const MAIN = { y: -0.1, gap: 0.045, z: [1.215, 1.395] }, EQUAL = { y: 0.155, z: [1.215, 1.395] }; // hinge and jaw of the knife switches
const LIGHT = { y: 0, gap: 0.032, z: [1.0, 1.12] };
const BREAK = { z: [1.33, 1.95], hinge: 1.525, tip: 1.765 };
const LEAN = 1.12, FLY = 0.98; // how far a knife switch and a breaker open, in radians
export const BUS = { s: 55.215, plus: 1.735, minus: 1.63, equal: 1.525, thick: 0.009, high: 0.06 };
// Where the cables of a dynamo come to the back of its panel: to the bus, equalizer, to the earth.
export const studs = panels.slice(0, 6).map((l) => [l + MAIN.y + MAIN.gap, l + EQUAL.y, l + MAIN.y - MAIN.gap]);
export const RACK = { s: 55.5, z: 2.6 }; // the bar behind the board that holds them
export const feederStud = [6, 7].map((i) => [BACK + 0.07, panels[i], BREAK.tip]);
export const lightStuds = both.map((k) => [BACK + 0.05, panels[7] + k * LIGHT.gap, LIGHT.z[1]]);
const SWING = { hinge: [F + 0.02, board.l[0] - 0.045], arm: 0.34, turn: 0.5, z: 1.98 }; // the bracket of the bus voltmeter

// --- What is drawn on the board, all on one sheet. ---
const serif = "Georgia, 'Times New Roman', serif", SPREAD = 1.95, LOW = 0.3; // sweep of a needle, and how far its pivot lies under the middle, in radii
export const lean = (share) => (min(1.03, max(-0.05, share)) - 0.5) * SPREAD;
export const scales = { volts: 600, amps: 200, feeder: 600 };
function face(c, R, { full, step, fine, words, marks = [], red }) {
  const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
  g.addColorStop(0, "#e2d8be"); g.addColorStop(1, "#d2c6a6");
  c.fillStyle = g;
  c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
  const py = R * LOW, a = (v) => -PI / 2 + lean(v / full), r = R * 1.02, at = (v, q) => [q * cos(a(v)), py + q * sin(a(v))];
  c.strokeStyle = c.fillStyle = "#1d1914";
  c.lineWidth = R * 0.011;
  c.beginPath(); c.arc(0, py, r, a(0), a(full)); c.stroke();
  c.beginPath(); c.arc(0, py, r * 0.945, a(0), a(full)); c.stroke();
  c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = 0; v <= full; v += fine) {
    const big = v % step === 0;
    c.lineWidth = R * (big ? 0.028 : 0.012);
    c.beginPath(); c.moveTo(...at(v, r * 0.945)); c.lineTo(...at(v, r * (big ? 1.075 : 1.0))); c.stroke();
    if (big) { c.font = `bold ${R * 0.158}px ${serif}`; const [x, y] = at(v, r * 0.82); c.fillText(v, x, y); }
  }
  if (red) { c.strokeStyle = "#a3201a"; c.lineWidth = R * 0.035; c.beginPath(); c.moveTo(...at(red, r * 0.945)); c.lineTo(...at(red, r * 1.1)); c.stroke(); }
  c.fillStyle = "#1d1914";
  c.font = `bold ${R * 0.17}px ${serif}`;
  c.fillText(words[0], 0, R * 0.06);
  c.font = `${R * 0.085}px ${serif}`;
  words.slice(1).forEach((w, i) => c.fillText(w, 0, R * (0.62 + i * 0.12)));
}
const CELL = 400, SHEET = [1600, 1200];
const cells = { volts: [0, 0, 400, 400], amps: [400, 0, 400, 400], feeder: [800, 0, 400, 400], field: [1200, 0, 400, 400], page: [0, 760, 640, 440], rules: [660, 760, 330, 440], plan: [1010, 760, 580, 440] };
const plates = [...dynamos.map((d) => `DYNAMO No. ${d.n}`), "FEEDER No. 1|WEST AND SOUTH", "FEEDER No. 2|NORTH AND EAST", "LIGHTS", "EARTH", "BUS BARS", "MAGNETO"];
plates.forEach((_, i) => (cells["plate" + i] = [(i % 4) * 400, 410 + floor(i / 4) * 112, 396, 104]));
function sheet() {
  return drawing(...SHEET, (c) => {
    const round = (name, make) => { const [x, y, w, h] = cells[name]; c.save(); c.translate(x + w / 2, y + h / 2); make(w / 2 - 2); c.restore(); };
    round("volts", (R) => face(c, R, { full: scales.volts, step: 100, fine: 20, words: ["VOLTS", "", ""], red: dynamo.volts }));
    round("amps", (R) => face(c, R, { full: scales.amps, step: 50, fine: 10, words: ["AMPERES"], red: dynamo.amps }));
    round("feeder", (R) => face(c, R, { full: scales.feeder, step: 100, fine: 20, words: ["AMPERES", "FEEDER"] }));
    // The plate behind the wheel of the rheostat.
    round("field", (R) => {
      c.fillStyle = "#c49a4e"; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      c.strokeStyle = c.fillStyle = "#23180a"; c.lineWidth = R * 0.02; c.beginPath(); c.arc(0, 0, R * 0.955, 0, TAU); c.stroke();
      c.textAlign = "center"; c.textBaseline = "middle";
      const from = PI * 0.75, sweep = PI * 1.5;
      for (let i = 0; i <= 20; i++) { const w = from + (sweep * i) / 20, q = i % 5 ? 0.86 : 0.8; c.lineWidth = R * (i % 5 ? 0.014 : 0.03); c.beginPath(); c.moveTo(R * 0.925 * cos(w), R * 0.925 * sin(w)); c.lineTo(R * q * cos(w), R * q * sin(w)); c.stroke(); }
      c.font = `bold ${R * 0.155}px ${serif}`;
      const arc = (text, mid, r, way) => { const chars = [...text], step = 0.135; chars.forEach((ch, i) => { const w = mid + way * (i - (chars.length - 1) / 2) * step; c.save(); c.translate(r * cos(w), r * sin(w)); c.rotate(w + (way * PI) / 2); c.fillText(ch, 0, 0); c.restore(); }); };
      arc("FIELD", PI / 2, R * 0.84, -1);
      arc("LESS", PI * 1.05, R * 0.7, 1); arc("MORE", -PI * 0.05, R * 0.7, 1);
    });
    plates.forEach((text, i) => {
      const [x, y, w, h] = cells["plate" + i], rows = text.split("|");
      const g = c.createLinearGradient(x, y, x + w, y + h);
      g.addColorStop(0, "#c79e50"); g.addColorStop(0.5, "#dcb668"); g.addColorStop(1, "#b98f45");
      c.fillStyle = g; c.fillRect(x, y, w, h);
      c.strokeStyle = c.fillStyle = "#23180a"; c.lineWidth = 3; c.strokeRect(x + 7, y + 7, w - 14, h - 14);
      c.textAlign = "center"; c.textBaseline = "middle";
      rows.forEach((row, j) => { c.font = `bold ${rows.length > 1 ? 36 : 46}px ${serif}`; c.fillText(row, x + w / 2, y + (h * (j + 0.54)) / rows.length + (rows.length > 1 ? (j ? -5 : 5) : 0), w - 40); });
    });
    paper(c);
  });
}
// The log, the rules on the wall, and a plan of the wires.
function paper(c) {
  const chance = (i) => { const v = sin(i * 127.1 + 3.7) * 43758.5453; return v - floor(v); };
  {
    const [x, y, w, h] = cells.page;
    c.fillStyle = "#ece2c8"; c.fillRect(x, y, w, h);
    const g = c.createLinearGradient(x + w / 2 - 50, 0, x + w / 2 + 50, 0);
    g.addColorStop(0, "rgba(90,70,40,0)"); g.addColorStop(0.5, "rgba(70,52,28,.55)"); g.addColorStop(1, "rgba(90,70,40,0)");
    c.fillStyle = g; c.fillRect(x + w / 2 - 50, y, 100, h);
    c.textBaseline = "middle"; c.textAlign = "center"; c.fillStyle = "#2b2118";
    for (const k of [0, 1]) {
      const x0 = x + 26 + k * (w / 2), wide = w / 2 - 52;
      c.fillStyle = "#2b2118"; c.font = `bold 19px ${serif}`; c.fillText(k ? "AMPERES" : "DYNAMO LOG", x0 + wide / 2, y + 28);
      c.font = `11px ${serif}`;
      ["HOUR", "1", "2", "3", "4", "5", "6"].forEach((t, i) => c.fillText(t, x0 + ((i + 0.5) * wide) / 7, y + 53));
      c.strokeStyle = "rgba(60,80,130,.55)"; c.lineWidth = 1;
      for (let i = 0; i < 17; i++) { c.beginPath(); c.moveTo(x0, y + 64 + i * 21); c.lineTo(x0 + wide, y + 64 + i * 21); c.stroke(); }
      c.strokeStyle = "rgba(150,40,30,.5)";
      for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(x0 + (i * wide) / 7, y + 44); c.lineTo(x0 + (i * wide) / 7, y + 400); c.stroke(); }
      c.fillStyle = "#1f2a4a"; c.font = `italic 14px ${serif}`;
      for (let r = 0; r < (k ? 9 : 16); r++) for (let i = 0; i < 7; i++) if (i === 0 || chance(r * 7 + i + k * 200) > 0.12) c.fillText(i ? floor(40 + 80 * chance(r + i * 31 + k * 77)) : `${((r + (k ? 4 : 5)) % 12) + 1}`, x0 + ((i + 0.5) * wide) / 7 + 3 * (chance(r * 3 + i) - 0.5), y + 75 + r * 21 + 2 * (chance(r + i * 5) - 0.5));
    }
  }
  {
    const [x, y, w, h] = cells.rules;
    c.fillStyle = "#e6dabb"; c.fillRect(x, y, w, h);
    c.fillStyle = c.strokeStyle = "#231c14"; c.lineWidth = 3; c.strokeRect(x + 12, y + 12, w - 24, h - 24);
    c.textAlign = "center"; c.textBaseline = "middle";
    const line = (t, z, size, font = "bold") => { c.font = `${font} ${size}px ${serif}`; c.fillText(t, x + w / 2, y + z, w - 50); };
    line("DANGER", 48, 42); line("500 VOLTS", 88, 27);
    ["Keep one hand in your pocket.", "Stand on the mat.", "Rubber gloves for all live work.", "Close the equalizer first,", "then the main switch.", "Bring the volts to those", "of the bus before you do.", "If a breaker opens, count ten", "before you close it again.", "No oil on the commutator.", "No visitors behind the board."].forEach((t, i) => line(t, 130 + i * 26, 18, "normal"));
  }
  {
    const [x, y, w, h] = cells.plan;
    c.fillStyle = "#1f4371"; c.fillRect(x, y, w, h);
    c.strokeStyle = c.fillStyle = "#cfdcea"; c.lineWidth = 1.6; c.strokeRect(x + 12, y + 12, w - 24, h - 24);
    c.textAlign = "center"; c.textBaseline = "middle"; c.font = `bold 20px ${serif}`; c.fillText("PLAN OF THE WIRES", x + w / 2, y + 36);
    const X = (i) => x + 60 + i * 66, lines = [[150, "+"], [175, "="], [200, "−"]];
    for (const [q, t] of lines) { c.beginPath(); c.moveTo(x + 36, y + q); c.lineTo(x + w - 36, y + q); c.stroke(); c.fillText(t, x + 26, y + q); }
    for (let i = 0; i < 6; i++) {
      c.beginPath(); c.arc(X(i), y + 340, 20, 0, TAU); c.stroke();
      c.font = `15px ${serif}`; c.fillText(i + 1, X(i), y + 340);
      lines.forEach(([q], k) => { const u = X(i) + (k - 1) * 13; c.beginPath(); c.moveTo(u, y + q); c.lineTo(u, y + 248); c.moveTo(u + 8, y + 252); c.lineTo(u, y + 274); c.lineTo(u, y + 323); c.stroke(); c.beginPath(); c.arc(u, y + q, 2.5, 0, TAU); c.fill(); });
      c.beginPath(); for (let j = 0; j < 7; j++) c.lineTo(X(i) - 18 + j * 6, y + 382 + (j % 2 ? 7 : -7)); c.stroke();
    }
    for (const i of [6, 7]) { const u = X(i); c.beginPath(); c.moveTo(u, y + 150); c.lineTo(u, y + 112); c.lineTo(u + 9, y + 92); c.moveTo(u, y + 90); c.lineTo(u, y + 62); c.lineTo(u - 5, y + 71); c.moveTo(u, y + 62); c.lineTo(u + 5, y + 71); c.stroke(); }
    c.beginPath(); c.moveTo(X(6), y + 200); c.lineTo(X(6), y + 290); c.stroke();
    for (const [k, r] of [[0, 18], [1, 12], [2, 6]]) { c.beginPath(); c.moveTo(X(6) - r, y + 290 + k * 6); c.lineTo(X(6) + r, y + 290 + k * 6); c.stroke(); }
  }
}
// Pictures cut from the sheet, all in one mesh: [cell, at, right, up, wide, high, round].
export function pictures(kit, texture, list, name) {
  const pos = [], normal = [], uv = [];
  for (const [cell, at, right, up, wide, high, round] of list) {
    const [x, y, w, h] = cells[cell], n = [right[1] * up[2] - right[2] * up[1], right[2] * up[0] - right[0] * up[2], right[0] * up[1] - right[1] * up[0]];
    const add = (i, j) => { const p = at.map((q, k) => q + right[k] * i * wide + up[k] * j * high); pos.push(p[0], p[2], -p[1]); normal.push(n[0], n[2], -n[1]); uv.push((x + w * (i + 0.5)) / SHEET[0], 1 - (y + h * (0.5 - j)) / SHEET[1]); };
    if (round) for (let i = 0; i < 32; i++) { add(0, 0); for (const k of [0, 1]) { const a = ((i + k) * TAU) / 32; add(0.496 * cos(a), 0.496 * sin(a)); } }
    else for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) add(i - 0.5, j - 0.5);
  }
  // The lamp before the board is strong. Paper behind glass takes only a part of it.
  const mesh = new T.Mesh(new T.BufferGeometry(), powerMaterial(kit.uniforms, texture, 0.25)), g = mesh.geometry;
  kit.group.add(mesh);
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new T.BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  g.computeBoundingSphere();
  mesh.name = name;
  return mesh;
}
// Round panes over the dials.
function panes(list, material) {
  const pos = [], normal = [], uv = [];
  for (const [at, right] of list) {
    // Leaning a little to the floor, so that they do not throw the lamp into the eyes.
    const n = [right[1] * 0.97, -right[0] * 0.97, -0.24];
    for (let i = 0; i < 24; i++) for (const k of [null, i, i + 1]) { const w = (k * TAU) / 24, q = k === null ? 0 : CASE * 0.97, x = q * cos(w), z = q * sin(w); pos.push(at[0] + right[0] * x, at[2] + z, -(at[1] + right[1] * x)); normal.push(n[0], n[2], -n[1]); uv.push(0, 0); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new T.BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  const mesh = new T.Mesh(g, material);
  mesh.renderOrder = 1;
  return mesh;
}

// --- The frame and the slabs. ---
function frame() {
  const b = bench([0, 0, 0], 5), [l0, l1] = board.l;
  panels.forEach((l, i) => {
    for (const [j, z] of SLABS.entries()) {
      b.shade = 0.92 + 0.14 * abs(sin(i * 3.7 + j * 2.3));
      b.block("slate", [F, BACK], about(l, WIDE / 2 - 0.003), z, 0.006);
      b.shade = 1;
      for (const y of both) for (const q of [z[0] + 0.05, z[1] - 0.05]) b.turned("brass", [F + 0.001, l + y * (WIDE / 2 - 0.032), q], [F - 0.009, l + y * (WIDE / 2 - 0.032), q], [[0, 0.0135], [0.5, 0.012], [1, 0.005]], 9, 3);
    }
  });
  // Uprights of angle iron behind every joint, stayed to the floor.
  for (let i = 0; i <= 8; i++) {
    const l = l1 - i * WIDE, y = i === 0 ? l - 0.022 : i === 8 ? l + 0.022 : l;
    b.box("iron", [BACK, BACK + 0.008], about(y, 0.022), [0, board.z[1] + 0.02]).box("iron", [BACK, BACK + 0.05], about(y, 0.004), [0, board.z[1] + 0.02]);
    if (i % 2 === 0) {
      b.rod("iron", [BACK + 0.045, y, 2.3], [board.back - 0.05, y, 0.03], 0.011, 0.011, 8).block("iron", [board.back - 0.13, board.back], about(y, 0.045), [0, 0.012], 0.003);
      b.studs("worn", [[board.back - 0.105, y, 0.012], [board.back - 0.02, y, 0.012]], UP, 0.01);
    }
  }
  for (const z of [0.31, 0.915, 1.615, 2.48]) b.box("iron", [BACK + 0.008, BACK + 0.014], [l0 + 0.005, l1 - 0.005], about(z, 0.022));
  // Oak round it: end posts, a plinth, a cornice with a low gable over the middle.
  for (const k of both) {
    const y = k * (l1 + 0.032);
    b.block("oak", [F - 0.03, F + 0.07], about(y, 0.031), [0, board.z[1]], 0.007);
    b.moulding("oak", "s", F - 0.03, -1, rect(y - 0.021, y + 0.021, 0.36, 2.42), 0.008, 0.006);
  }
  b.block("oak", [F - 0.022, F + 0.03], [l0 - 0.002, l1 + 0.002], [0, board.z[0] - 0.004], 0.006).block("oak", [F - 0.04, F + 0.03], [l0 - 0.07, l1 + 0.07], [0, 0.11], 0.008);
  for (let i = 0; i < 4; i++) { const m = l1 - (i + 0.5) * 2 * WIDE; b.moulding("oak", "s", F - 0.022, -1, rect(m - 0.5, m + 0.5, 0.15, 0.265), 0.014, 0.009); }
  const top = board.z[1], ogee = [[F + 0.08, 0], [F - 0.032, 0], [F - 0.032, 0.026], [F - 0.044, 0.03], [F - 0.046, 0.05], [F - 0.058, 0.066], [F - 0.082, 0.078], [F - 0.096, 0.094], [F - 0.1, 0.112], [F - 0.112, 0.116], [F - 0.112, 0.138], [F + 0.08, 0.138]].map(([s, z]) => [s, top + z]);
  b.cut("oak", "l", [l0 - 0.13, l1 + 0.13], ogee, { bevel: 0.002 });
  b.shade = 0.7;
  for (let i = 0; i < 56; i++) b.box("oak", [F - 0.049, F - 0.03], about(l0 - 0.03 + (i + 0.5) * 0.0811, 0.017), [top + 0.03, top + 0.054]);
  b.shade = 1;
  const gable = [[-1.12, 0], [1.12, 0], [1.12, 0.03], [0.9, 0.034], [0.45, 0.07], [0.2, 0.128], [0, 0.146], [-0.2, 0.128], [-0.45, 0.07], [-0.9, 0.034], [-1.12, 0.03]];
  b.cut("oak", "s", [F - 0.095, F - 0.05], gable.map(([y, z]) => [y, top + 0.137 + z]), { bevel: 0.006 });
  b.turned("oak", [F - 0.092, 0, top + 0.2], [F - 0.108, 0, top + 0.2], [[0, 0.05], [0.4, 0.05], [0.6, 0.038], [0.7, 0.038], [1, 0.012]], 24, 3);
  // The mat of ribbed rubber, on slats.
  const mat = [53.0, 54.62];
  for (let i = 0; i < 12; i++) b.box("board", about(mat[0] + 0.07 + (i * (mat[1] - mat[0] - 0.14)) / 11, 0.03), [l0 + 0.02, l1 - 0.02], [0, 0.014]);
  b.along = "l";
  b.shade = 1.3;
  b.block("rubber", mat, [l0, l1], [0.014, 0.021], 0.003);
  for (let i = 0; i < 54; i++) b.box("rubber", about(mat[0] + 0.03 + i * 0.0294, 0.007), [l0 + 0.025, l1 - 0.025], [0.02, 0.0245]);
  b.along = null;
  b.shade = 1;
  return b;
}
// The case of an instrument, round and of brass, from the slate out. at is the middle of
// its back, out the way it looks.
function drum() {
  const b = bench([0, 0, 0], 6), R = CASE;
  b.turned("brass", [0, 0, 0], [-0.068, 0, 0], [[0, R * 1.02], [0.06, R * 1.12], [0.16, R * 1.12], [0.2, R * 1.03], [0.7, R * 1.03], [0.74, R * 1.09], [0.9, R * 1.09], [1, R * 1.02], [1, R * 0.97], [0.8, R * 0.965]], 40);
  b.turned("brass", [0, 0, -R * 1.02], [0, 0, -R * 1.02 - 0.02], [[0, 0.0], [0.01, 0.011], [0.4, 0.011], [0.5, 0.007], [1, 0.007]], 10, 3);
  b.circle("brass", [-0.0105, 0, 0], [-1, 0, 0], R * 1.075, 3, 0.0055, 0.6, 0.5);
  // The little screw by which the needle is set, and the boss it turns on.
  b.turned("brass", [-0.046, 0, -R * LOW], [-0.06, 0, -R * LOW], [[0, 0.009], [0.6, 0.009], [1, 0.005]], 12, 3);
  return b;
}
// A needle, that points up. The pivot is its own zero.
function needle() {
  const b = bench([0, 0, 0], 8), r = CASE * 1.0;
  b.cut("soot", "s", [-0.0012, 0.0012], [[-0.0042, -0.022], [0.0042, -0.022], [0.0024, 0], [0.0021, r * 0.72], [0.0048, r * 0.78], [0.0006, r], [-0.0006, r], [-0.0048, r * 0.78], [-0.0021, r * 0.72], [-0.0024, 0]]);
  return b;
}
// The jaws and hinges of a knife switch, for the blades at the given l, on a face at s.
function jaws(b, s, ls, [z0, z1], k = 1) {
  for (const l of ls) for (const [z, jaw] of [[z0, false], [z1, true]]) {
    b.block("copper", [s - 0.012 * k, s], about(l, 0.015 * k), about(z, 0.02 * k), 0.002);
    for (const y of both) b.cut("copper", "l", about(l + y * 0.0062 * k, 0.0021 * k), jaw ? [[s - 0.01 * k, z - 0.017 * k], [s - 0.054 * k, z - 0.012 * k], [s - 0.06 * k, z], [s - 0.054 * k, z + 0.012 * k], [s - 0.01 * k, z + 0.017 * k]] : [[s - 0.01 * k, z - 0.014 * k], [s - 0.045 * k, z - 0.012 * k], [s - 0.056 * k, z], [s - 0.045 * k, z + 0.012 * k], [s - 0.01 * k, z + 0.014 * k]]);
    if (!jaw) nuts(b, both.map((y) => [s - 0.045 * k, l + y * 0.0085 * k, z]).slice(0, 1), [0, -1, 0], 0.007 * k, { washer: false, end: 0.4, paint: "copper" });
  }
}
// The blades with their bar and handle. They turn about the hinge, which is their zero.
function blades(ys, long, k = 1, reach = 0.085) {
  const b = bench([0, 0, 0], 7), w = max(...ys.map(abs)) + 0.016 * k;
  for (const y of ys) b.cut("copper", "l", about(y, 0.0037 * k), [[0.008 * k, -0.01 * k], [0.008 * k, long + 0.006 * k], [-0.004 * k, long + 0.02 * k], [-0.011 * k, long + 0.02 * k], [-0.011 * k, -0.01 * k]], { bevel: 0.0008 });
  if (ys.length > 1) b.block("rubber", [-0.026 * k, -0.007 * k], [-w, w], about(long * 0.7, 0.011 * k), 0.003);
  const z = ys.length > 1 ? long * 0.7 : long + 0.004 * k, from = ys.length > 1 ? -0.02 * k : -0.008 * k;
  b.turned("brass", [from, 0, z], [from - 0.02 * k, 0, z], [[0, 0.009 * k], [1, 0.008 * k]], 12);
  return b.turned("rubber", [from - 0.014 * k, 0, z], [from - reach * k, 0, z], [[0, 0.0095 * k], [0.1, 0.012 * k], [0.45, 0.0145 * k], [0.8, 0.013 * k], [0.93, 0.016 * k], [1, 0.009 * k]], 14, 1);
}
// The hand wheel of a field rheostat. Its spindle goes through the slate to the arm behind.
const ARM = { s: BACK + 0.085, r: 0.125 };
function wheel() {
  const b = bench([0, 0, 0], 7), at = [F - 0.062, 0, 0];
  b.ring("rubber", at, [1, 0, 0], 0.078, 0.0095, 26, 5);
  for (let i = 0; i < 5; i++) { const a = (i * TAU) / 5; b.pipe("rubber", [[at[0] + 0.008, 0, 0], [at[0] + 0.009, 0.04 * cos(a + 0.18), 0.04 * sin(a + 0.18)], [at[0], 0.076 * cos(a), 0.076 * sin(a)]], 0.0056, { bend: 0.02, n: 5 }); }
  b.turned("brass", [at[0] + 0.024, 0, 0], [at[0] - 0.02, 0, 0], [[0, 0.011], [0.3, 0.017], [0.7, 0.017], [0.75, 0.01], [1, 0.008]], 14, 3);
  b.rod("steel", [F - 0.04, 0, 0], [ARM.s + 0.02, 0, 0], 0.0075, 0.0075, 10);
  // A pointer over the plate.
  b.cut("steel", "s", [F - 0.026, F - 0.023], [[-0.004, 0.0], [0.004, 0.0], [0.0015, 0.112], [-0.0015, 0.112]]);
  b.cut("copper", "s", [ARM.s + 0.008, ARM.s + 0.014], bar([0, -0.03], [0, ARM.r], 0.012, 0.01), { bevel: 0.001 });
  b.turned("copper", [ARM.s - 0.001, 0, ARM.r], [ARM.s + 0.02, 0, ARM.r], [[0, 0.01], [0.5, 0.012], [1, 0.008]], 12, 3);
  return b.turned("brass", [ARM.s + 0.002, 0, 0], [ARM.s + 0.028, 0, 0], [[0, 0.02], [0.7, 0.018], [1, 0.009]], 14, 3);
}

// --- On the front, what does not move. ---
function fixtures() {
  const b = bench([0, 0, 0], 6);
  panels.forEach((l, i) => {
    if (isFeeder(i)) return;
    jaws(b, F, [l + MAIN.y - MAIN.gap, l + MAIN.y + MAIN.gap], MAIN.z);
    jaws(b, F, [l + EQUAL.y], EQUAL.z);
    b.turned("brass", [F, l, WHEEL], [F - 0.034, l, WHEEL], [[0, 0.024], [0.3, 0.022], [0.35, 0.014], [1, 0.013]], 16, 3);
    b.turned("brass", [F + 0.001, l, WHEEL], [F - 0.0095, l, WHEEL], [[0, 0.127], [0.6, 0.127], [1, 0.123], [1, 0.115]], 40);
    // Below, the main fuse: a strip of soft metal between two blocks, on marble.
    b.block("marble", [F - 0.02, F], about(l, 0.15), about(0.64, 0.1), 0.005);
    for (const y of both) {
      for (const z of [0.585, 0.695]) { b.block("copper", [F - 0.04, F - 0.02], about(l + y * 0.06, 0.02), about(z, 0.017), 0.002); b.turned("brass", [F - 0.04, l + y * 0.06, z], [F - 0.06, l + y * 0.06, z], [[0, 0.012], [0.8, 0.014], [1, 0.006]], 9, 3); }
      b.cut("tin", "s", [F - 0.0435, F - 0.0415], [[-0.014, 0.58], [0.014, 0.58], [0.014, 0.606], [0.0065, 0.622], [0.0065, 0.658], [0.014, 0.674], [0.014, 0.7], [-0.014, 0.7], [-0.014, 0.674], [-0.0065, 0.658], [-0.0065, 0.622], [-0.014, 0.606]].map(([p, z]) => [l + y * 0.06 + p, z]));
    }
    b.block("rubber", [F - 0.06, F - 0.02], about(l, 0.0045), about(0.64, 0.085), 0.002);
  });
  for (const i of [6, 7]) { breakerBase(b, panels[i]); arrester(b, panels[i]); }
  // The switch of the house lights.
  b.block("marble", [F - 0.02, F], about(panels[7], 0.085), about(1.06, 0.115), 0.005);
  jaws(b, F - 0.02, [panels[7] - LIGHT.gap, panels[7] + LIGHT.gap], LIGHT.z, 0.75);
  // The bracket of the bus voltmeter.
  const [hs, hl] = SWING.hinge;
  for (const z of [SWING.z - 0.17, SWING.z + 0.17]) { b.block("iron", about(hs, 0.026), order(hl + 0.012, hl - 0.016), about(z, 0.028), 0.004); b.turned("iron", [hs, hl - 0.024, z - 0.02], [hs, hl - 0.024, z + 0.02], [[0, 0.015], [1, 0.015]], 12, 1); }
  // Rims round the brass labels.
  for (const [cell, at, , , wide, high] of labels()) if (cell !== "field") b.block("brass", [at[0] + 0.0005, F + 0.001], about(at[1], wide / 2 + 0.003), about(at[2], high / 2 + 0.003), 0.001);
  return b;
}
// A breaker as they came up about 1890: a coil that pulls the latch, an arm that a spring
// throws open, and iron cheeks beside the contact, whose magnetism blows the arc out.
function breakerBase(b, l) {
  const f = F - 0.022, { hinge, tip } = BREAK;
  b.block("marble", [f, F], about(l, 0.15), BREAK.z, 0.006);
  b.studs("brass", both.flatMap((y) => [BREAK.z[0] + 0.03, BREAK.z[1] - 0.03].map((z) => [f, l + y * 0.125, z])), [-1, 0, 0], 0.01, 0.6);
  // The hinge and the contact.
  b.block("copper", [f - 0.014, f], about(l, 0.04), about(hinge, 0.028), 0.003);
  for (const y of both) b.cut("copper", "l", about(l + y * 0.03, 0.005), [[f - 0.01, hinge - 0.022], [f - 0.05, hinge - 0.018], [f - 0.066, hinge], [f - 0.05, hinge + 0.018], [f - 0.01, hinge + 0.022]], { bevel: 0.001 });
  b.rod("steel", [f - 0.05, l - 0.045, hinge], [f - 0.05, l + 0.045, hinge], 0.007, 0.007, 10);
  b.block("copper", [f - 0.034, f], about(l, 0.027), about(tip, 0.03), 0.003).block("coal", [f - 0.036, f - 0.008], about(l, 0.018), [tip + 0.032, tip + 0.06], 0.002);
  // The cheeks, lined with soapstone, on the core of the blowing coil.
  for (const y of both) {
    const cheek = [[f, tip - 0.035], [f - 0.09, tip - 0.02], [f - 0.125, tip + 0.03], [f - 0.125, tip + 0.1], [f - 0.09, tip + 0.135], [f, tip + 0.135]];
    b.cut("iron", "l", about(l + y * 0.0465, 0.0045), cheek, { bevel: 0.001 }).cut("lime", "l", about(l + y * 0.0385, 0.0035), cheek.map(([s, z]) => [s + 0.004, z]));
    b.turned("copper", [f - 0.045, l + y * 0.052, tip + 0.1], [f - 0.045, l + y * 0.112, tip + 0.1], [0, 1, 2, 3, 4, 5].flatMap((i) => [[(i + 0.04) / 6, 0.029], [(i + 0.3) / 6, 0.034], [(i + 0.7) / 6, 0.034], [(i + 0.96) / 6, 0.029]]), 20).turned("rubber", [f - 0.045, l + y * 0.112, tip + 0.1], [f - 0.045, l + y * 0.12, tip + 0.1], [[0, 0.037], [1, 0.037]], 20, 1);
    nuts(b, [[f - 0.045, l + y * 0.12, tip + 0.1]], [0, y, 0], 0.012, { washer: false, end: 0.5 });
  }
  // The tripping coil under it, of bent copper bar, with its plunger and the screw that sets it.
  const s = f - 0.052, z0 = BREAK.z[0] + 0.035, turns = 5;
  b.pipe("copper", [[f, l + 0.075, z0], [s, l + 0.075, z0], ...Array.from({ length: turns * 8 + 1 }, (_, i) => { const w = (i * TAU) / 8; return [s + 0.034 * sin(w + 1.57), l + 0.034 * cos(w + 1.57 - PI / 2), z0 + 0.004 + (i * 0.082) / (turns * 8)]; }), [s, l - 0.06, z0 + 0.088], [f, l - 0.06, hinge - 0.02]], 0.0065, { bend: 0, n: 6 });
  b.rod("iron", [s, l, z0 - 0.02], [s, l, hinge - 0.05], 0.016, 0.016, 14).turned("brass", [s, l, z0 - 0.05], [s, l, z0 - 0.02], [[0, 0.013], [0.5, 0.013], [0.55, 0.006], [1, 0.006]], 12, 1);
  b.block("brass", [f - 0.004, f], about(l + 0.105, 0.012), about(z0 + 0.05, 0.045), 0.001);
  for (let i = 0; i < 6; i++) b.box("soot", [f - 0.0046, f - 0.004], about(l + 0.105, i % 5 ? 0.005 : 0.009), about(z0 + 0.015 + i * 0.014, 0.0009));
}
// The arm of the breaker about its pin.
function breakerArm() {
  const b = bench([0, 0, 0], 7), long = BREAK.tip - BREAK.hinge;
  b.cut("copper", "l", about(0, 0.0125), [[0.008, -0.012], [-0.012, -0.012], [-0.022, 0.05], [-0.022, long + 0.01], [-0.006, long + 0.016], [-0.006, 0.06], [0.004, 0.03]], { bevel: 0.0015 });
  // A bow of thin copper leaves bridges the contact, and a coal beside it takes the arc.
  for (let i = 0; i < 5; i++) { const r = 0.0022 * i; b.cut("copper", "l", about(0, 0.022 - i * 0.001), [[0.012 - r, long - 0.03 + i * 0.002], [0.013 - r, long - 0.03 + i * 0.002], [-0.003 - r, long - 0.004], [0.013 - r, long + 0.024 - i * 0.002], [0.012 - r, long + 0.024 - i * 0.002], [-0.0048 - r, long - 0.004]]); }
  b.block("coal", [-0.016, 0.012], [-0.012, 0.012], [long + 0.036, long + 0.056], 0.002).cut("brass", "l", [-0.013, 0.013], [[-0.022, long], [-0.012, long + 0.03], [-0.012, long + 0.058], [-0.022, long + 0.058]]);
  b.turned("brass", [-0.02, 0, long - 0.055], [-0.05, 0, long - 0.055], [[0, 0.011], [1, 0.008]], 12);
  b.turned("rubber", [-0.044, 0, long - 0.055], [-0.155, 0, long - 0.055], [[0, 0.01], [0.08, 0.0135], [0.45, 0.0165], [0.82, 0.0145], [0.94, 0.0175], [1, 0.01]], 16, 1);
  // The spring that throws it.
  for (const y of both) b.turned("steel", [0, y * 0.0145, 0], [0, y * 0.024, 0], [0, 1, 2].flatMap((i) => [[(i + 0.05) / 3, 0.011], [(i + 0.5) / 3, 0.0145], [(i + 0.95) / 3, 0.011]]), 12);
  return b;
}
// A lightning arrester: a gap that a stroke can jump and the current cannot hold.
function arrester(b, l) {
  const f = F - 0.02, z = 0.63;
  b.block("marble", [f, F], about(l, 0.12), about(z, 0.16), 0.005);
  for (const k of both) {
    b.block("brass", [f - 0.03, f], about(l, 0.024), about(z + 0.035 + k * 0.05, 0.014), 0.002);
    b.cut("brass", "l", about(l, 0.012), [[f - 0.026, z + 0.035 + k * 0.045], [f - 0.026, z + 0.035 + k * 0.004], [f - 0.05, z + 0.035 + k * 0.016], [f - 0.075, z + 0.035 + k * 0.05], [f - 0.066, z + 0.035 + k * 0.056]], { bevel: 0.001 });
    b.cut("lime", "l", about(l + k * 0.03, 0.004), [[f, z - 0.035], [f - 0.08, z - 0.02], [f - 0.085, z + 0.1], [f, z + 0.115]]);
  }
  b.turned("copper", [f - 0.034, l - 0.04, z - 0.09], [f - 0.034, l + 0.04, z - 0.09], [0, 1, 2, 3, 4, 5, 6].flatMap((i) => [[(i + 0.05) / 7, 0.023], [(i + 0.5) / 7, 0.027], [(i + 0.95) / 7, 0.023]]), 18, 1);
  for (const k of both) b.block("cast", [f - 0.034, f], about(l + k * 0.047, 0.005), about(z - 0.09, 0.014), 0.002);
  b.pipe("copper", [[f - 0.012, l + 0.03, z - 0.07], [f - 0.012, l + 0.06, z - 0.03], [f - 0.012, l + 0.05, z - 0.02], [f - 0.012, l + 0.02, z - 0.015]], 0.003, { bend: 0.02, n: 5 });
  // Down to the plate in the wet ground.
  b.pipe("copper", [[f - 0.008, l - 0.045, z - 0.1], [f - 0.008, l - 0.07, z - 0.14], [f - 0.008, l - 0.07, 0.34], [F - 0.05, l - 0.07, 0.29], [F - 0.05, l - 0.07, -0.02]], 0.0045, { bend: 0.02, n: 6 });
  for (const q of [0.4, 0.2, 0.06]) b.block("porcelain", [(q > 0.3 ? f - 0.018 : F - 0.062), q > 0.3 ? F : F - 0.02], about(l - 0.07, 0.018), about(q, 0.01), 0.003);
}
const labels = () => [
  ...panels.map((l, i) => ["plate" + i, [F - 0.0025, l, isFeeder(i) ? 1.262 : 1.671], RIGHT, UP, isFeeder(i) ? 0.24 : 0.22, isFeeder(i) ? 0.063 : 0.058]),
  ["plate8", [F - 0.0025, panels[7], 0.967], RIGHT, UP, 0.12, 0.032], ["plate9", [F - 0.0025, panels[6], 0.967], RIGHT, UP, 0.12, 0.032],
];
export const PILOT = [F - 0.05, 2.375]; // s and z of the small lamps over the instruments
export const EARTH = both.map((k) => [F - 0.05, panels[6] - k * 0.085, 1.1]); // two that tell of a wire against the earth

// --- Behind the board. ---
function behind() {
  const b = bench([0, 0, 0], 3), [l0, l1] = board.l, { s, thick, high } = BUS, stud = (l, z, out, r = 0.0085) => { b.rod("copper", [BACK - 0.002, l, z], [BACK + out, l, z], r, r, 10); nuts(b, [[BACK, l, z]], [1, 0, 0], r * 1.7, { paint: "copper", end: 0, washer: false }); nuts(b, [[BACK + out - 0.02, l, z]], [1, 0, 0], r * 1.7, { paint: "copper", end: 0, washer: false }); };
  // The bars: to the trolley wire, to the earth, and the equalizer between them.
  for (const [z, from, to] of [[BUS.plus, l0 + 0.12, l1 - 0.08], [BUS.minus, l0 + 0.12, l1 - 0.08], [BUS.equal, panels[5] - 0.06, l1 - 0.04]]) b.block("copper", [s, s + thick], [from, to], about(z, high / 2), 0.0015);
  for (const i of [0, 1, 3, 5, 7, 8]) {
    const l = i === 0 ? l1 - 0.022 : i === 8 ? l0 + 0.022 : l1 - i * WIDE;
    if (i === 0 || i === 8) continue;
    b.block("cast", [BACK + 0.008, s - 0.045], about(l, 0.012), [1.48, 1.78], 0.004);
    for (const z of [BUS.plus, BUS.minus, BUS.equal]) if (z !== BUS.equal || i < 7) { b.turned("porcelain", [s - 0.046, l, z], [s, l, z], [[0, 0.022], [0.2, 0.024], [0.35, 0.015], [0.5, 0.023], [0.65, 0.015], [0.8, 0.022], [1, 0.018]], 12, 1); nuts(b, [[s + thick, l, z]], [1, 0, 0], 0.011, { end: 0.4 }); }
  }
  // Two lengths of bar are lapped and bolted in the middle.
  for (const z of [BUS.plus, BUS.minus, BUS.equal]) { b.block("copper", [s + thick, s + 2 * thick], about(0.28, 0.07), about(z, high / 2), 0.0015); nuts(b, both.flatMap((y) => both.map((k) => [s + 2 * thick, 0.28 + y * 0.04, z + k * 0.015])), [1, 0, 0], 0.009, { paint: "copper", end: 0.4 }); }
  const strap = (l, z0, z1, x) => { b.block("copper", [x, x + 0.006], about(l, 0.015), order(z0 - 0.015, z1 + 0.022), 0.001); nuts(b, [[s + thick, l, z1]], [1, 0, 0], 0.011, { paint: "copper", end: 0.5 }); };
  panels.forEach((l, i) => {
    if (isFeeder(i)) {
      // From the bar through the breaker, and up to the feeder.
      stud(l, BREAK.hinge, 0.05); stud(l, BREAK.tip, 0.09);
      b.pipe("copper", [[BACK + 0.03, l, BREAK.hinge], [BACK + 0.03, l + 0.11, BREAK.hinge], [BACK + 0.03, l + 0.11, BUS.plus], [s, l + 0.11, BUS.plus]], 0.009, { bend: 0.03, n: 8 });
      nuts(b, [[s + thick, l + 0.11, BUS.plus]], [1, 0, 0], 0.012, { paint: "copper", end: 0.5 });
      b.block("copper", [BACK + 0.05, BACK + 0.075], about(l, 0.02), [BREAK.tip - 0.02, BREAK.tip + 0.055], 0.002);
      for (const k of both) b.pipe("rubber", [[BACK + 0.005, l + k * 0.03, VOLT], [BACK + 0.03, l + k * 0.03, VOLT - 0.05], [BACK + 0.04, l + k * 0.02, 1.9], [BACK + 0.06, l + k * 0.01, BREAK.tip + 0.06]], 0.003, { bend: 0.04, n: 5 });
      return;
    }
    const plus = l + MAIN.y + MAIN.gap, minus = l + MAIN.y - MAIN.gap, equal = l + EQUAL.y;
    for (const y of [plus, minus]) stud(y, MAIN.z[0], 0.075);
    stud(plus, MAIN.z[1], 0.135); stud(minus, MAIN.z[1], 0.16); stud(equal, EQUAL.z[0], 0.075); stud(equal, EQUAL.z[1], 0.15);
    strap(plus, MAIN.z[1], BUS.plus, s - 0.0065); strap(minus, MAIN.z[1], BUS.minus, s + thick + 0.0005); strap(equal, EQUAL.z[1], BUS.equal, s - 0.0065);
    b.block("copper", [s - 0.0005, s + thick + 0.001], about(minus, 0.015), about(MAIN.z[1], 0.013), 0.001);
    rheostat(b, l, i);
    // Thin wires to the instruments.
    for (const [z, k] of [[VOLT, 1], [VOLT, -1], [AMP, 1], [AMP, -1]]) {
      stud(l + k * 0.03, z, 0.025, 0.004);
      thin(b, k > 0 ? "winding" : "rubber", [[BACK + 0.018, l + k * 0.03, z], [BACK + 0.028, l + k * 0.05, z - 0.04], [BACK + 0.022, l + (z === VOLT ? 0.2 : 0.17) + k * 0.012, z - 0.14], [BACK + 0.022, l + (z === VOLT ? 0.2 : 0.17) + k * 0.012, 1.45], [BACK + 0.03, l + (z === VOLT ? 0.2 : 0.17) + k * 0.012, 1.29], [BACK + 0.04, k > 0 ? plus : minus, MAIN.z[0] + 0.03]], 0.0028);
    }
  });
  // The bar that takes the weight of the cables, with porcelain in halves.
  const z = RACK.z;
  timber(b, [RACK.s + 0.03, RACK.s + 0.09], [l0 + 0.05, l1 - 0.05], about(z, 0.045), "oak");
  for (const l of [l0 + 0.08, -0.0, l1 - 0.08]) b.rod("iron", [BACK + 0.03, l, 2.46], [RACK.s + 0.06, l, z - 0.03], 0.009, 0.009, 8);
  for (const ls of studs) for (const l of ls) cleat(b, [RACK.s, l, z], "s", 1);
  // Bare copper, from the bar of the return down into the ground, to the rails.
  b.block("copper", [s + thick, s + thick + 0.008], about(-0.0, 0.02), [BUS.minus - 0.03, BUS.minus + 0.03], 0.001);
  for (const k of [-0.012, 0.012]) b.pipe("copper", [[s + 0.02, k, BUS.minus - 0.02], [s + 0.05, k, BUS.minus - 0.12], [s + 0.05, k, 0.4], [s + 0.05, k, -0.05]], 0.0095, { bend: 0.05, n: 8 });
  return b;
}
// Porcelain in two halves with a screw on both sides. toward: the axis it is fixed along,
// way the side of the wood.
export function cleat(b, [s, l, z], toward, way, r = 0.013, run = null) {
  const deep = r + 0.018, long = r + 0.022, thin = 0.012;
  const across = toward === "s" ? [about(l, long), about(z, thin)] : run === "l" ? [about(s, long), about(l, thin)] : [about(s, thin), about(l, long)];
  if (toward === "s") b.box("porcelain", order(s - way * (r + 0.008), s + way * deep), ...across);
  else b.box("porcelain", ...across, order(z - way * (r + 0.008), z + way * deep));
}
// Thin wire, bent by hand.
const thin = (b, paint, points, r) => { for (let i = 1; i < points.length; i++) b.rod(paint, points[i - 1], points[i], r, r, 4, 0); };
// The box of coils under each arm: spirals of iron wire in a frame, and a slate face with buttons.
function rheostat(b, l, i) {
  const s = ARM.s, n = 14;
  b.cut("slate", "s", [s - 0.028, s - 0.006], disc(l, WHEEL, 0.158, 28), { bevel: 0.003 });
  for (const y of both) for (const k of both) b.rod("iron", [BACK, l + y * 0.1, WHEEL + k * 0.1], [s - 0.028, l + y * 0.1, WHEEL + k * 0.1], 0.008, 0.008, 6, 0);
  for (let j = 0; j < n; j++) { const w = -PI / 4 + (j * 1.5 * PI) / (n - 1), p = [l + ARM.r * cos(w), WHEEL + ARM.r * sin(w)]; b.turned("copper", [s - 0.007, ...p], [s, ...p], [[0, 0.0105], [1, 0.0095]], 8, 3); }
  const s0 = s - 0.02, s1 = s + 0.27, z0 = 0.34, z1 = 0.79, w = 0.232;
  for (const z of [z0, z1]) { for (const y of both) b.box("cast", [s0, s1], about(l + y * w, 0.008), about(z, 0.014)); for (const x of [s0, s1]) b.box("cast", about(x, 0.008), about(l, w), about(z, 0.0135)); }
  for (const x of [s0, s1]) for (const y of both) b.box("cast", about(x, 0.0085), about(l + y * w, 0.0085), [0, z1]);
  for (let q = 0; q < 2; q++) for (let j = 0; j < 4; j++) {
    const at = [s0 + 0.08 + q * 0.13, l - 0.165 + j * 0.11], turns = 5;
    b.shade = 0.7 + 0.3 * abs(sin(i * 5 + j * 2.1 + q));
    b.turned("rust", [...at, z0 + 0.03], [...at, z1 - 0.03], Array.from({ length: turns }, (_, k) => [[(k + 0.02) / turns, 0.017], [(k + 0.5) / turns, 0.026]]).flat(), 5);
    b.shade = 1;
    for (const z of [z0 + 0.018, z1 - 0.018]) b.turned("porcelain", [...at, z - 0.014], [...at, z + 0.014], [[0, 0.017], [1, 0.014]], 7, 1);
    if (j < 3) b.rod("copper", [at[0], at[1], q ? z1 - 0.004 : z0 + 0.004], [at[0], at[1] + 0.11, q ? z1 - 0.004 : z0 + 0.004], 0.003, 0.003, 5);
  }
  for (const x of [s0 + 0.08, s0 + 0.21]) for (const z of [z0, z1]) b.box("cast", about(x, 0.012), about(l, w), about(z, 0.006));
  // Taps from the coils to the buttons.
  for (let j = 0; j < 6; j++) { const a = -PI / 4 + ((j * 2.4 + 0.5) * 1.5 * PI) / (n - 1), y = -0.17 + j * 0.068; thin(b, "winding", [[s - 0.026, l + ARM.r * cos(a), WHEEL + ARM.r * sin(a)], [s - 0.04, l + 0.17 * cos(a), WHEEL + 0.15 * sin(a)], [s - 0.03, l + y, 0.86], [s + 0.05, l + y, z1 + 0.01]], 0.0024); }
}

export function buildBoard(kit, f) {
  const { grabs, put, grab } = f, texture = sheet(), places = { board: three([F, 0, 1.6]) }, jobs = [];
  put(frame(), "boardFrame");
  const shapes = {}, node = new T.Group();
  node.name = "moves";
  kit.group.add(node);
  const copy = (key, make, name, at, parent = kit.group) => {
    const m = new T.Mesh((shapes[key] ??= make().mesh(kit.metal).geometry), kit.metal);
    m.position.copy(three(at));
    m.userData.at = at;
    m.name = name;
    parent.add(m);
    return m;
  };
  // The instruments, with one needle for each.
  const dials = [], needles = [], glass = [];
  const meter = (name, cell, l, z, read) => {
    const m = copy("drum", drum, name, [F, l, z]);
    dials.push([cell, [F - 0.045, l, z], RIGHT, UP, CASE * 1.95, CASE * 1.95, true]);
    glass.push([[F - 0.062, l, z], RIGHT]);
    needles.push({ at: three([F - 0.052, l, z - CASE * LOW]), turn: 0, read });
    return m;
  };
  const wheels = [], mains = [], equals = [], arms = [], flashes = [];
  panels.forEach((l, i) => {
    const n = i + 1;
    if (isFeeder(i)) {
      const k = i - 5;
      meter("feederMeter" + k, "feeder", l, VOLT, (p) => p.board.feeders[k - 1].amps / scales.feeder);
      const arm = copy("arm", breakerArm, "breaker" + k, [F - 0.072, l, BREAK.hinge], node);
      grab("feeder" + k, arm, [F - 0.14, l, BREAK.tip - 0.05], [0.2, 0.2, 0.36]);
      arms.push({ mesh: arm, at: 0 });
      places["breaker" + k] = three([F - 0.09, l, BREAK.tip]);
      const glow = sparkMaterial([1.5, 1.9, 3.0]);
      const flash = sparks(Array.from({ length: 9 }, (_, j) => [...three([F - 0.1 - 0.02 * j * 0.6, l + 0.02 * sin(j * 2.2), BREAK.tip + 0.02 + 0.03 * sin(j * 1.3)]).toArray(), 0.1 + 0.05 * (j % 3)]), glow, "arc" + k);
      node.add(flash);
      flashes.push({ flash, glow });
      return;
    }
    grab("volts" + n, meter("voltmeter" + n, "volts", l, VOLT, (p) => p.dynamos[i].volts / scales.volts), [F - 0.04, l, VOLT], [0.1, 0.25, 0.25]);
    grab("ammeter" + n, meter("ammeterCase" + n, "amps", l, AMP, (p) => p.dynamos[i].amps / scales.amps), [F - 0.04, l, AMP], [0.1, 0.25, 0.25]);
    const w = copy("wheel", wheel, "wheel" + n, [0, l, WHEEL], node), m = copy("main", () => blades([-MAIN.gap, MAIN.gap], MAIN.z[1] - MAIN.z[0]), "mainBlades" + n, [F - 0.045, l + MAIN.y, MAIN.z[0]], node), e = copy("equal", () => blades([0], EQUAL.z[1] - EQUAL.z[0]), "equalBlade" + n, [F - 0.045, l + EQUAL.y, EQUAL.z[0]], node);
    grab("field" + n, w, [F - 0.05, l, WHEEL], [0.13, 0.25, 0.2]);
    grab("main" + n, m, [F - 0.09, l + MAIN.y, 1.33], [0.2, 0.17, 0.25]);
    grab("equalizer" + n, e, [F - 0.09, l + EQUAL.y, 1.33], [0.2, 0.12, 0.25]);
    wheels.push(w); mains.push({ mesh: m, at: 0 }); equals.push({ mesh: e, at: 0 });
  });
  const light = copy("light", () => blades([-LIGHT.gap, LIGHT.gap], LIGHT.z[1] - LIGHT.z[0], 0.75), "lightSwitch", [F - 0.02 - 0.034, panels[7], LIGHT.z[0]], node), lit = { mesh: light, at: 0 };
  grab("light", light, [F - 0.08, panels[7], 1.07], [0.18, 0.18, 0.24]);
  // The bus voltmeter looks toward the middle of the board from its bracket.
  const { hinge: [hs, hl], arm, turn, z: bz } = SWING, right = [-sin(turn), -cos(turn), 0], out = [-cos(turn), sin(turn), 0], mid = [hs - 0.09 - arm * 0.3 * sin(turn), hl - 0.024 - arm * 0.62, bz];
  const bus = copy("bracket", () => {
    const c = bench(mid, 6), at = (x, y, z) => [mid[0] + right[0] * x - out[0] * y, mid[1] + right[1] * x - out[1] * y, z], R = CASE;
    // The same case, turned to its place.
    const ring = [[0, R * 1.02], [0.06, R * 1.12], [0.16, R * 1.12], [0.2, R * 1.03], [0.7, R * 1.03], [0.74, R * 1.09], [0.9, R * 1.09], [1, R * 1.02], [1, R * 0.97], [0.8, R * 0.965]];
    c.turned("brass", at(0, 0.034, bz), at(0, -0.034, bz), ring, 40).turned("brass", at(0, 0.034, bz), at(0, 0.03, bz), [[0, 0], [0, R * 1.02]], 30);
    c.turned("brass", at(0, -0.012, bz - R * LOW), at(0, -0.026, bz - R * LOW), [[0, 0.009], [0.6, 0.009], [1, 0.005]], 12, 3);
    // The arm: a frame of round iron on two pins.
    const pin = (z) => [hs, hl - 0.024, z];
    c.rod("iron", pin(bz - 0.22), pin(bz + 0.22), 0.009, 0.009, 12).turned("brass", pin(bz + 0.22), pin(bz + 0.25), [[0, 0.014], [0.6, 0.016], [1, 0.006]], 12, 3);
    for (const k of both) c.pipe("iron", [pin(bz + k * 0.2), at(-0.09, 0.045, bz + k * 0.075), at(0.02, 0.045, bz + k * 0.05)], 0.0075, { bend: 0.06, n: 8 });
    c.block("iron", about(at(0, 0.044, 0)[0], 0.012), about(at(0, 0.044, 0)[1], 0.03), about(bz, 0.07), 0.003);
    // Two flexible wires that hang in a loop to the board.
    for (const k of both) c.pipe("rubber", [at(k * 0.03, 0.04, bz - 0.05), at(k * 0.03, 0.06, bz - 0.2), [hs + 0.03, hl - 0.1 - k * 0.012, bz - 0.34], [hs + 0.05, hl - 0.03 - k * 0.012, bz - 0.24], [hs + 0.07, hl + 0.01, bz - 0.21 - k * 0.012]], 0.0035, { bend: 0.07, n: 6 });
    return c;
  }, "busMeter", mid);
  grab("bus", bus, [mid[0], mid[1], bz], [0.16, 0.26, 0.26]);
  const front = (d) => mid.map((v, k) => v + out[k] * d);
  dials.push(["volts", front(0.011), right, UP, CASE * 1.95, CASE * 1.95, true], ["plate10", [...front(0.0345).slice(0, 2), bz - CASE * 0.62], right, UP, 0.085, 0.022]);
  glass.push([front(0.028), right]);
  needles.push({ at: three([...front(0.018).slice(0, 2), bz - CASE * LOW]), turn: -Math.atan2(sin(turn), cos(turn)), read: (p) => p.board.volts / scales.volts });
  const faces = pictures(kit, texture, [...dials, ...labels(), ...panels.slice(0, 6).map((l) => ["field", [F - 0.0098, l, WHEEL], RIGHT, UP, 0.236, 0.236, true])], "faces");
  const pane = panes(glass, kit.glass);
  pane.name = "panes";
  kit.group.add(pane);
  const points = new T.InstancedMesh(needle().mesh(kit.metal).geometry, kit.metal, needles.length);
  points.name = "needles";
  points.frustumCulled = false;
  node.add(points);
  f.later("fixtures", fixtures);
  f.later("behindBoard", behind);

  const place = new T.Matrix4(), aim = new T.Object3D();
  aim.rotation.order = "YXZ";
  const shown = needles.map(() => 0);
  let first = true;
  // A thing on its way to an angle, fast or slow.
  const ease = (o, to, rate, dt) => { const d = to - o.at; o.at += abs(d) < rate * dt ? d : Math.sign(d) * rate * dt; o.mesh.rotation.z = o.at; };
  return {
    places, jobs, texture,
    show(power, time, dt = 1 / 60) {
      const { ctl } = power, step = min(0.1, dt || 0);
      needles.forEach((q, i) => {
        const to = lean(q.read(power) || 0);
        shown[i] += (to - shown[i]) * (first ? 1 : min(1, step * 9));
        aim.position.copy(q.at);
        aim.rotation.set(shown[i] + 0.004 * sin(time * 31 + i * 2) * min(1, abs(shown[i] + SPREAD / 2)), q.turn, 0);
        aim.updateMatrix();
        points.setMatrixAt(i, place.copy(aim.matrix));
      });
      points.instanceMatrix.needsUpdate = true;
      first = false;
      for (let i = 0; i < 6; i++) {
        const n = i + 1, d = power.dynamos[i];
        wheels[i].rotation.x = -0.75 * PI + 1.5 * PI * (ctl["field" + n] ?? 0);
        ease(mains[i], ctl["main" + n] && d.on !== false && !d.tripped ? 0 : LEAN, 7, step);
        ease(equals[i], ctl["equalizer" + n] ? 0 : LEAN, 7, step);
      }
      ease(lit, ctl.light ? 0 : LEAN, 7, step);
      for (let i = 0; i < 2; i++) {
        const x = power.board.feeders[i], { flash, glow } = flashes[i];
        ease(arms[i], x.open || !ctl["feeder" + (i + 1)] ? FLY : 0, x.open ? 22 : 7, step);
        flash.visible = x.arc > 0.01;
        if (flash.visible) { glow.uniforms.power.value = 2.4 * x.arc; glow.uniforms.beat.value = time * 40; }
      }
    },
  };
}
