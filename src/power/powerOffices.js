import * as T from "three";
import { drawing, plate } from "../machinery/workshop.js";
import { house, offices, UP } from "./powerPlan.js";
import { powerMaterial } from "./powerPaint.js";
import { PI, TAU, about, abs, both, chance, coat, cos, hat, lying, make, mix, sheet, shelf, sin, slab, stick, stove, sum, tin, toned, upS, wallE, wallN, wallS, wallW, handWheel } from "./powerThings.js";
// The offices beside the car doors, that the map marks "Office". The first room is for the
// public and the clerk, the second for the superintendent, the third for the books and the
// conductors. Who sat where, and on what, is ours.
const Z = [0, 0, 1], X = [1, 0, 0], Y = [0, 1, 0], z = (h) => UP + h, HALF = 0.06;
const [R1, R2] = offices.rooms, FACE = offices.l[1] - HALF, SOUTH = offices.l[0], END = offices.s[1] - HALF;
const nIn = wallN(FACE, UP), e1 = wallE(R1 - HALF, UP), w2 = wallW(R1 + HALF, UP), e2 = wallE(R2 - HALF, UP), w3 = wallW(R2 + HALF, UP), e3 = wallE(END, UP), w1 = wallW(offices.s[0], UP);

// Several drawn papers on one picture, and so in one mesh. Each has its cell [x, y, w, h] on
// the picture, its place on the wall, and draws itself.
export function papers(kit, name, wide, high, list, parent = null) {
  const pos = [], normal = [], uv = [];
  for (const { cell: [x, y, w, h], at, right, up = Z, size } of list) {
    const g = plate(null, at, right, up, ...size).geometry, u = g.attributes.uv.array;
    pos.push(...g.attributes.position.array); normal.push(...g.attributes.normal.array);
    for (let i = 0; i < u.length; i += 2) uv.push((x + u[i] * w) / wide, 1 - (y + (1 - u[i + 1]) * h) / high);
  }
  const g = new T.BufferGeometry();
  for (const [key, a, n] of [["position", pos, 3], ["normal", normal, 3], ["uv", uv, 2]]) g.setAttribute(key, new T.BufferAttribute(new Float32Array(a), n));
  g.computeBoundingSphere();
  const texture = drawing(wide, high, (c) => { for (const { cell: [x, y, w, h], draw } of list) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); draw(c, w, h); c.restore(); } });
  const mesh = new T.Mesh(g, powerMaterial(kit.uniforms, texture));
  mesh.name = name;
  (parent ?? kit.group).add(mesh);
  return mesh;
}
export const serif = "Georgia, 'Times New Roman', serif";
export const print = (c, text, x, y, size, { ink = "#2c2318", bold = true, align = "center", face = serif, most } = {}) => { c.font = `${bold ? "bold " : ""}${size}px ${face}`; c.fillStyle = ink; c.textAlign = align; c.textBaseline = "middle"; c.fillText(text, x, y, most); };
const paper = (c, w, h, tone = "#c9bb92") => { c.fillStyle = tone; c.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(110,80,40,${0.03 + 0.04 * chance(i, w)})`; c.beginPath(); c.arc(w * chance(i, 1), h * chance(i, 2), 4 + 26 * chance(i, 3), 0, TAU); c.fill(); } };

// The map of the town: water, streets, and the lines in red. A sketch, no survey.
function town(c, w, h) {
  paper(c, w, h, "#c8ba92");
  const area = (list) => { c.beginPath(); list.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.closePath(); };
  const water = [[[0.03, 0.12], [0.2, 0.12], [0.22, 0.2], [0.3, 0.33], [0.36, 0.43], [0.42, 0.53], [0.46, 0.64], [0.45, 0.76], [0.5, 0.86], [0.49, 0.95], [0.03, 0.95]], [[0.88, 0.12], [0.86, 0.26], [0.9, 0.4], [0.87, 0.52], [0.9, 0.68], [0.88, 0.8], [0.91, 0.95], [0.97, 0.95], [0.97, 0.12]], [[0.55, 0.12], [0.53, 0.2], [0.55, 0.3], [0.59, 0.36], [0.63, 0.31], [0.62, 0.2], [0.66, 0.12]]];
  c.save(); c.beginPath(); c.rect(0.03 * w, 0.12 * h, 0.94 * w, 0.83 * h); c.clip();
  // The streets run with the shore north of Pine, and with the compass south of the hills.
  const grid = (x, y, angle, n, m, a, b) => { c.save(); c.translate(x * w, y * h); c.rotate(angle); c.strokeStyle = "rgba(90,70,45,.55)"; c.lineWidth = 0.8; for (let i = 0; i <= n; i++) { c.beginPath(); c.moveTo(i * a, 0); c.lineTo(i * a, m * b); c.stroke(); } for (let j = 0; j <= m; j++) { c.beginPath(); c.moveTo(0, j * b); c.lineTo(n * a, j * b); c.stroke(); } c.restore(); };
  grid(0.45, 0.6, 0, 24, 20, 9, 9); grid(0.4, 0.38, 0.62, 13, 12, 9, 9); grid(0.6, 0.36, 0, 15, 15, 9, 9); grid(0.26, 0.13, 0, 13, 13, 9, 9);
  for (const list of water) { area(list); c.fillStyle = "#a9b9b0"; c.fill(); c.strokeStyle = "#6c7d78"; c.lineWidth = 1.6; c.stroke(); for (let k = 1; k < 4; k++) { c.save(); area(list); c.clip(); c.strokeStyle = `rgba(80,100,98,${0.4 - k * 0.09})`; c.lineWidth = k * 6; c.stroke(); c.restore(); } }
  const line = (list) => { c.strokeStyle = "#a52a1c"; c.lineWidth = 3.2; c.lineJoin = "round"; c.beginPath(); list.forEach(([x, y], i) => (i ? c.lineTo(x * w, y * h) : c.moveTo(x * w, y * h))); c.stroke(); };
  line([[0.5, 0.88], [0.5, 0.7], [0.49, 0.62], [0.42, 0.45], [0.34, 0.32], [0.33, 0.15]]); line([[0.49, 0.62], [0.55, 0.54], [0.63, 0.54], [0.63, 0.42], [0.76, 0.42]]); line([[0.47, 0.56], [0.53, 0.49], [0.52, 0.38], [0.5, 0.26], [0.45, 0.14]]); line([[0.5, 0.7], [0.62, 0.74], [0.74, 0.86]]);
  c.fillStyle = "#2c2318"; c.beginPath(); c.arc(0.53 * w, 0.49 * h, 5, 0, TAU); c.fill();
  c.restore();
  c.strokeStyle = "#3a2c1c"; c.lineWidth = 3; c.strokeRect(0.03 * w, 0.12 * h, 0.94 * w, 0.83 * h); c.lineWidth = 1; c.strokeRect(0.022 * w, 0.108 * h, 0.956 * w, 0.854 * h);
  print(c, "THE CITY AND ITS CAR LINES", w / 2, 0.055 * h, 22); c.save(); c.translate(0.15 * w, 0.62 * h); c.rotate(-0.9); print(c, "ELLIOTT BAY", 0, 0, 16, { ink: "#4a5c58" }); c.restore(); c.save(); c.translate(0.935 * w, 0.5 * h); c.rotate(-PI / 2); print(c, "LAKE WASHINGTON", 0, 0, 13, { ink: "#4a5c58" }); c.restore(); print(c, "L. UNION", 0.592 * w, 0.2 * h, 10, { ink: "#4a5c58" });
  c.strokeStyle = "#2c2318"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0.1 * w, 0.32 * h); c.lineTo(0.1 * w, 0.19 * h); c.lineTo(0.09 * w, 0.23 * h); c.moveTo(0.1 * w, 0.19 * h); c.lineTo(0.11 * w, 0.23 * h); c.stroke(); print(c, "N", 0.1 * w, 0.165 * h, 14);
}
// A leaf of a calendar with a month and its days, and no year on it.
function month(c, w, h) {
  paper(c, w, h, "#cfc4a4"); c.fillStyle = "#7b2a1f"; c.fillRect(0, 0, w, h * 0.24); print(c, "MAY", w / 2, h * 0.13, h * 0.15, { ink: "#efe2bd" });
  ["S", "M", "T", "W", "T", "F", "S"].forEach((d, i) => print(c, d, (w * (i + 0.65)) / 7.3, h * 0.31, h * 0.06, { ink: "#7b2a1f" })); for (let d = 1; d <= 31; d++) { const k = d + 1; print(c, String(d), (w * ((k % 7) + 0.65)) / 7.3, h * (0.42 + 0.115 * Math.floor(k / 7)), h * 0.075); if (d < 12) { c.strokeStyle = "rgba(40,50,90,.7)"; c.beginPath(); c.moveTo((w * ((k % 7) + 0.4)) / 7.3, h * (0.45 + 0.115 * Math.floor(k / 7))); c.lineTo((w * ((k % 7) + 0.9)) / 7.3, h * (0.39 + 0.115 * Math.floor(k / 7))); c.stroke(); } }
}
const notice = (rows) => (c, w, h) => { paper(c, w, h, "#cdbf98"); c.strokeStyle = "#2c2318"; c.lineWidth = 2; c.strokeRect(6, 6, w - 12, h - 12); rows.forEach(([text, y, size, bold = true]) => print(c, text, w / 2, h * y, size, { bold, most: w * 0.88 })); };
const sign = (text) => (c, w, h) => { c.fillStyle = "#2a211a"; c.fillRect(0, 0, w, h); print(c, text, w / 2, h * 0.54, h * 0.62, { ink: "#d1a445", most: w * 0.92 }); };

// --- Furniture that comes more than once. ---
const round2 = ([s, l], turn) => (x, y, h) => [s + x * cos(turn) - y * sin(turn), l + x * sin(turn) + y * cos(turn), z(h)];
// A chair. It looks along turn.
export function chair(b, at, turn = 0, { arms = false, paint = "oak", swivel = false, high = 0.45 } = {}) {
  const p = round2(at, turn), t = (a, c, r = 0.017) => b.turned(paint, a, c, [[0, r * 0.7], [0.15, r], [0.5, r * 1.15], [0.85, r], [1, r * 0.8]], 7), was = b.shade;
  b.shade = 0.85;
  if (swivel) { for (let i = 0; i < 4; i++) { const w = PI / 4 + (i * PI) / 2; stick(b, paint, p(0.05 * cos(w), 0.05 * sin(w), 0.13), p(0.3 * cos(w), 0.3 * sin(w), 0.055), 0.045, 0.045, Z); const q = p(0.28 * cos(w), 0.28 * sin(w), 0); b.rod("iron", sum(q, Z, 0.0), sum(q, Z, 0.045), 0.02, 0.018, 8); } b.rod("iron", p(0, 0, 0.1), p(0, 0, high - 0.03), 0.022, 0.022, 10); } else {
    for (const y of both) { t(p(0.19, y * 0.2, 0), p(0.16, y * 0.16, high)); t(p(-0.21, y * 0.19, 0), p(-0.17, y * 0.15, high)); t(p(0.178, y * 0.185, 0.18), p(-0.196, y * 0.175, 0.18), 0.011); }
    t(p(0.178, -0.185, 0.24), p(0.178, 0.185, 0.24), 0.011);
  }
  const seat = Array.from({ length: 14 }, (_, i) => { const w = (i * TAU) / 14, e = Math.sign(cos(w)) * abs(cos(w)) ** 0.6, f = Math.sign(sin(w)) * abs(sin(w)) ** 0.6; return p(0.215 * e, 0.215 * f * (e > 0 ? 1 : 0.92), 0).slice(0, 2); }); b.cut(paint, "z", [z(high - 0.015), z(high + 0.02)], seat, { bevel: 0.007 });
  for (let i = 0; i < 6; i++) { const y = (i - 2.5) * 0.066; b.rod(paint, p(-0.18, y, high), p(-0.255, y * 1.12, high + 0.42), 0.008, 0.008, 5, 0); }
  b.surface(paint, [0, 0.02, 0.09, 0.11].map((h) => Array.from({ length: 9 }, (_, i) => { const y = (i / 8 - 0.5) * 0.44; return p(-0.24 - 0.012 - 0.04 * h + 0.3 * y * y, y, high + 0.38 + h); }))); b.surface(paint, [0.11, 0.09, 0.02, 0].map((h) => Array.from({ length: 9 }, (_, i) => { const y = (i / 8 - 0.5) * 0.44; return p(-0.264 - 0.012 - 0.04 * h + 0.3 * y * y, y, high + 0.38 + h); })));
  if (arms) for (const y of both) { stick(b, paint, p(-0.24, y * 0.225, high + 0.22), p(0.17, y * 0.25, high + 0.22), 0.05, 0.02, Z); for (const x of [0.13, -0.02]) t(p(x, y * 0.2, high), p(x, y * 0.24, high + 0.21), 0.011); }
  b.shade = was;
}
// A row of ledgers on a shelf. Some lean, some are away.
export function ledgers(b, at, [x0, x1], h, deep, seed = 1, tall = 0.27) {
  const was = b.shade;
  for (let x = x0, i = 0; x < x1 - 0.03; i++) {
    const w = 0.026 + 0.034 * chance(i, seed), high = tall * (0.75 + 0.25 * chance(i, seed + 1)), d = deep * (0.75 + 0.2 * chance(i, seed + 2));
    if (chance(i, seed + 3) < 0.08) { x += 0.07; continue; }
    const paint = ["leather", "leather", "claret", "black", "green", "rope"][Math.floor(6 * chance(i, seed + 4))]; b.shade = 0.6 + 0.4 * chance(i, seed + 5);
    slab(b, paint, at, [x, x + w - 0.002], [0.02, d], [h, h + high], 0); if (paint !== "rope") { b.shade = 0.8; for (const q of [0.72, 0.84]) sheet(b, i % 2 ? "gold" : "red", at, [x + 0.002, x + w - 0.004], [h + high * q, h + high * (q + 0.03)], d + 0.0008); }
    x += w;
  }
  b.shade = was;
}
// An open book, a pen, an inkwell.
const inkwell = (b, p, paint = "jacket") => { b.turned(paint, p, sum(p, Z, 0.05), [[0, 0.03], [0.55, 0.031], [0.7, 0.014], [1, 0.017]], 12, 1); b.rod("ash", sum(p, [0.004, 0, 0.03], 1), sum(p, [0.06, 0.03, 0.17], 1), 0.004, 0.0025, 5); };
const book = (b, p, w, d, turn, h = 0.03) => { for (const k of both) { b.shade = 0.85; const c = [p[0] + k * cos(turn) * w * 0.25, p[1] + k * sin(turn) * w * 0.25, p[2]]; stick(b, "claret", sum(c, [sin(turn), -cos(turn), 0], d * 0.51, Z, 0.002), sum(c, [sin(turn), -cos(turn), 0], -d * 0.51, Z, 0.002), w * 0.51, 0.004, Z); b.shade = 1; stick(b, "cream", sum(c, [sin(turn), -cos(turn), 0], d * 0.49, Z, h / 2), sum(c, [sin(turn), -cos(turn), 0], -d * 0.49, Z, h / 2), w * 0.49, h * (k > 0 ? 0.8 : 1), Z); b.shade = 0.35; for (let i = 0; i < 9; i++) { const y = (i / 9 - 0.42) * d * 0.85, o = sum(c, [sin(turn), -cos(turn), 0], y, Z, h * (k > 0 ? 0.9 : 1) + 0.0008); lying(b, "blue", o, w * (0.25 + 0.15 * chance(i, k)), 0.004, turn); } } b.shade = 0.9; };

// --- The first room. ---
const BAR = { s: [2.35, 5.1], l: [-7.58, -7.11], high: 1.06 };
function clerk() {
  const b = make(3), { s: [s0, s1], l: [l0, l1], high } = BAR, front = wallS(l1 - 0.03, UP);
  // The counter: panels toward the public, open shelves toward the clerk, one leg back to the wall.
  b.shade = 0.8; b.block("walnut", [s0 - 0.04, s1 + 0.04], [l0 - 0.03, l1 + 0.04], [z(high - 0.04), z(high)], 0.012).block("walnut", [s0 - 0.04, s0 + 0.38], [SOUTH, l0], [z(high - 0.04), z(high)], 0.012);
  b.shade = 0.85; b.box("oak", [s0, s1], [l1 - 0.05, l1 - 0.03], [z(0), z(high - 0.04)]).box("oak", [s0, s0 + 0.02], [SOUTH, l1 - 0.03], [z(0), z(high - 0.04)]).box("oak", [s1 - 0.025, s1], [l0, l1 - 0.03], [z(0), z(high - 0.04)]);
  b.shade = 0.75; slab(b, "walnut", front, [s0 - 0.015, s1 + 0.015], [0, 0.03], [0, 0.13], 0.006); for (let i = 0; i <= 5; i++) { const x = mix(s0 + 0.045, s1 - 0.045, i / 5); slab(b, "walnut", front, [x - 0.045, x + 0.045], [0, 0.018], [0.13, high - 0.04], 0.004); } slab(b, "walnut", front, [s0, s1], [0, 0.018], [0.13, 0.2], 0.004); b.block("walnut", [s0, s1], [l1 - 0.03, l1 - 0.012], [z(high - 0.13), z(high - 0.04)], 0.004);
  const side = (x, y, h) => [s0 - y, x, z(h)]; for (const x of [SOUTH + 0.05, (SOUTH + l1) / 2, l1 - 0.09]) slab(b, "walnut", side, [x - 0.045, x + 0.045], [0, 0.018], [0.13, high - 0.04], 0.004); slab(b, "walnut", side, [SOUTH, l1 - 0.03], [0, 0.03], [0, 0.13], 0.006);
  b.shade = 0.65; for (const h of [0.12, 0.5]) b.box("board", [s0 + 0.03, s1 - 0.03], [l0 + 0.03, l1 - 0.05], [z(h - 0.02), z(h)]); for (const x of [3.1, 4.2]) b.box("board", [x - 0.01, x + 0.01], [l0 + 0.02, l1 - 0.05], [z(0), z(high - 0.04)]);
  const under = wallN(l1 - 0.05, UP); ledgers(b, under, [3.15, 4.15], 0.5, 0.36, 5); for (let i = 0; i < 4; i++) tin(b, [4.35 + i * 0.18, l0 + 0.2, z(0.5)], 0.06, 0.15 + 0.05 * chance(i), i % 2 ? "copper" : "tin");
  // The ticket boxes: a rack with a flap for each line, rolls in front of it, and a bell.
  b.shade = 0.85; const r = [3.0, 3.72], y = l0 + 0.05; b.box("oak", r, [y, y + 0.012], [z(high), z(high + 0.34)]); for (let i = 0; i <= 4; i++) { const x = mix(r[0], r[1], i / 4); b.box("oak", about(x, 0.006), [y, y + 0.14], [z(high), z(high + 0.34)]); } for (let j = 0; j <= 3; j++) b.box("oak", r, [y, y + 0.14], [z(high + 0.11 * j), z(high + 0.11 * j + 0.01)]);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const n = 2 + 5 * chance(i, j + 7); b.shade = 0.95; b.box(["red", "cream", "green", "rope"][(i + j) % 4], about(mix(r[0], r[1], (i + 0.5) / 4), 0.035), [y + 0.03, y + 0.12], [z(high + 0.11 * j + 0.01), z(high + 0.11 * j + 0.012 + 0.012 * n)]); }
  for (const [x, p] of [[3.95, "red"], [4.08, "cream"]]) b.turned(p, [x, l0 + 0.16, z(high)], [x, l0 + 0.16, z(high + 0.03)], [[0, 0.01], [0, 0.05], [1, 0.05], [1, 0.01]], 18);
  b.shade = 0.9; const g = [2.95, l1 - 0.1, z(high)]; b.turned("walnut", g, sum(g, Z, 0.02), [[0, 0.05], [1, 0.045]], 16, 1).turned("brass", sum(g, Z, 0.03), sum(g, Z, 0.075), [[0, 0.05], [0.3, 0.047], [0.8, 0.028], [1, 0.006]], 18).rod("brass", sum(g, Z, 0.07), sum(g, Z, 0.092), 0.006, 0.009, 7);
  // The till, a book for lost things, a lamp.
  b.shade = 0.8; b.block("walnut", [4.35, 4.75], [l0 + 0.04, l1 - 0.08], [z(high), z(high + 0.13)], 0.008); b.block("oak", [4.37, 4.73], [l0 + 0.03, l0 + 0.04], [z(high + 0.02), z(high + 0.11)], 0.002).ball("brass", [4.55, l0 + 0.02, z(high + 0.065)], 0.013, 6); for (let i = 0; i < 7; i++) b.turned(i % 3 ? "brass" : "bright", [4.42 + 0.045 * i, l0 + 0.2 + 0.06 * chance(i), z(high + 0.13)], [4.42 + 0.045 * i, l0 + 0.2 + 0.06 * chance(i), z(high + 0.135 + 0.018 * chance(i, 2))], [[0, 0.013], [1, 0.013]], 9, 3);
  book(b, [2.64, l0 + 0.2, z(high)], 0.42, 0.27, 0.12, 0.022); inkwell(b, [2.92, l0 + 0.1, z(high)]);
  lampOn(b, [4.93, l0 + 0.24, z(high)], 0.42);
  // Spittoon, the bench for those who wait, a rack for umbrellas left in the cars.
  b.turned("brass", [2.9, FACE - 0.25, z(0)], [2.9, FACE - 0.25, z(0.17)], [[0, 0.09], [0.35, 0.13], [0.7, 0.09], [1, 0.14]], 18, 2);
  const [a, c] = [-6.35, -5.12]; b.shade = 0.85; for (let i = 0; i < 4; i++) slab(b, "ash", w1, [a, c], [0.07 + i * 0.1, 0.16 + i * 0.1], [0.42, 0.45], 0.005); for (let i = 0; i < 3; i++) slab(b, "ash", w1, [a, c], [0.02 + 0.012 * (2 - i), 0.04 + 0.012 * (2 - i)], [0.55 + i * 0.12, 0.64 + i * 0.12], 0.004); for (const x of [a + 0.1, (a + c) / 2, c - 0.1]) { slab(b, "cast", w1, [x - 0.02, x + 0.02], [0.03, 0.45], [0.38, 0.42], 0.004); for (const q of [0.07, 0.41]) slab(b, "cast", w1, [x - 0.02, x + 0.02], [q - 0.02, q + 0.02], [0, 0.38], 0.004); stick(b, "cast", w1(x, 0.05, 0.42), w1(x, 0.015, 0.9), 0.04, 0.018, X); }
  // Behind the counter: the high desk between the windows with its stool.
  const S = upS, [d0, d1] = [3.6, 5.2]; b.shade = 0.82; for (const x of [d0 + 0.05, d1 - 0.05]) for (const q of [0.08, 0.56]) b.turned("oak", S(x, q, 0), S(x, q, 1.0), [[0, 0.02], [0.08, 0.032], [0.12, 0.024], [0.75, 0.034], [0.8, 0.026], [0.84, 0.036], [1, 0.036]], 9);
  slab(b, "oak", S, [d0 + 0.02, d1 - 0.02], [0.05, 0.59], [0.9, 1.03], 0.005); b.cut("oak", "s", [d0, d1], [[SOUTH + 0.02, z(1.03)], [SOUTH + 0.64, z(1.03)], [SOUTH + 0.64, z(1.07)], [SOUTH + 0.24, z(1.2)], [SOUTH + 0.02, z(1.2)]], { bevel: 0.006 }); b.rod("oak", S(d0 + 0.05, 0.56, 0.2), S(d1 - 0.05, 0.56, 0.2), 0.016, 0.016, 8);
  b.rod("brass", S(d0 + 0.06, 0.05, 1.36), S(d1 - 0.06, 0.05, 1.36), 0.007, 0.007, 7); for (const x of [d0 + 0.06, (d0 + d1) / 2, d1 - 0.06]) b.rod("brass", S(x, 0.05, 1.2), S(x, 0.05, 1.36), 0.007, 0.007, 7);
  // The day book lies open on the slope.
  const slope = (x, q, h = 0) => S(x, 0.24 + q, 1.2 - 0.325 * q + h); for (const k of both) { b.shade = 1; b.surface("cream", [0.03, 0.36].map((q) => Array.from({ length: 6 }, (_, i) => { const x = i / 5; return slope(4.4 + k * (0.01 + 0.26 * x), q, 0.012 + 0.02 * sin(PI * (0.25 + 0.7 * x))); }))); b.shade = 0.35; for (let i = 0; i < 11; i++) { const q = 0.07 + i * 0.024; b.face("blue", slope(4.4 + k * 0.06, q, 0.034), slope(4.4 + k * (0.16 + 0.07 * chance(i, k)), q, 0.033), slope(4.4 + k * (0.16 + 0.07 * chance(i, k)), q + 0.004, 0.031), slope(4.4 + k * 0.06, q + 0.004, 0.031)); } } b.shade = 0.8; b.face("claret", slope(4.1, 0.01, 0.004), slope(4.7, 0.01, 0.004), slope(4.7, 0.38, 0.004), slope(4.1, 0.38, 0.004));
  inkwell(b, S(3.8, 0.13, 1.2)); inkwell(b, S(3.92, 0.13, 1.2), "red"); ledgers(b, (x, q, h) => S(x, q, h), [4.75, 5.1], 1.2, 0.2, 9, 0.24);
  const m = [4.35, SOUTH + 0.72]; b.shade = 0.85; b.turned("oak", [...m, z(0.7)], [...m, z(0.735)], [[0, 0.15], [0.5, 0.165], [1, 0.15]], 18, 1); for (let i = 0; i < 4; i++) { const w = PI / 4 + (i * PI) / 2; b.turned("oak", [m[0] + 0.2 * cos(w), m[1] + 0.2 * sin(w), z(0)], [m[0] + 0.1 * cos(w), m[1] + 0.1 * sin(w), z(0.7)], [[0, 0.013], [0.4, 0.019], [1, 0.014]], 7); } b.ring("oak", [...m, z(0.24)], Z, 0.166, 0.009, 18, 5);
  // The letter press on its stand by the east wall, the copy books under it.
  const [p, q] = [R1 - HALF - 0.32, -8.15]; b.shade = 0.8; b.block("oak", about(p, 0.27), about(q, 0.3), [z(0.7), z(0.74)], 0.006); for (const x of both) for (const w of both) b.block("oak", about(p + x * 0.23, 0.025), about(q + w * 0.26, 0.025), [z(0), z(0.7)], 0.004); b.box("board", about(p, 0.24), about(q, 0.27), [z(0.25), z(0.27)]); ledgers(b, wallE(p + 0.24, UP), [q - 0.24, q + 0.24], 0.27, 0.4, 13, 0.3);
  b.shade = 0.9; b.block("cast", about(p, 0.15), about(q, 0.19), [z(0.74), z(0.775)], 0.008); b.block("leather", about(p, 0.125), about(q, 0.16), [z(0.775), z(0.82)], 0.004).block("cream", about(p, 0.12), about(q, 0.155), [z(0.82), z(0.83)], 0); b.block("cast", about(p, 0.14), about(q, 0.175), [z(0.83), z(0.86)], 0.007); b.pipe("cast", [[p, q - 0.185, z(0.76)], [p, q - 0.185, z(1.0)], [p, q, z(1.07)], [p, q + 0.185, z(1.0)], [p, q + 0.185, z(0.76)]], 0.024, { bend: 0.09, n: 8 }); b.rod("bright", [p, q, z(0.86)], [p, q, z(1.16)], 0.017, 0.017, 12); b.turned("cast", [p, q, z(1.02)], [p, q, z(1.09)], [[0, 0.03], [0.5, 0.042], [1, 0.03]], 14, 1); handWheel(b, "cast", [p, q, z(1.15)], Z, 0.17, 4);
  // Pigeon holes on the wall over it.
  b.shade = 0.8; const E = e1; slab(b, "oak", E, [-8.65, -7.55], [0, 0.01], [1.35, 2.05], 0); for (let i = 0; i <= 6; i++) { const x = mix(-8.65, -7.55, i / 6); slab(b, "oak", E, [x - 0.006, x + 0.006], [0, 0.24], [1.35, 2.05], 0); } for (let j = 0; j <= 4; j++) slab(b, "oak", E, [-8.65, -7.55], [0, 0.24], [1.35 + j * 0.174, 1.362 + j * 0.174], 0); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if (chance(i, j + 3) < 0.72) { b.shade = 0.9; const x = mix(-8.65, -7.55, (i + 0.5) / 6); slab(b, ["cream", "white", "rope"][(i + j) % 3], E, [x - 0.07, x + 0.07], [0.05, 0.2 + 0.05 * chance(i, j)], [1.364 + j * 0.174, 1.37 + j * 0.174 + 0.07 * chance(i, j + 1)], 0); }
  return b;
}
// A lamp of oil with a green shade.
export function lampOn(b, p, high = 0.45) {
  const was = b.shade; b.shade = 0.9;
  b.turned("brass", p, sum(p, Z, high * 0.42), [[0, 0.075], [0.08, 0.078], [0.2, 0.03], [0.4, 0.018], [0.5, 0.05], [0.8, 0.062], [1, 0.02]], 16, 1); b.turned("jacket", sum(p, Z, high * 0.42), sum(p, Z, high), [[0, 0.022], [0.2, 0.034], [0.5, 0.02], [1, 0.018]], 12); b.turned("porcelain", sum(p, Z, high * 0.58), sum(p, Z, high * 0.82), [[0, 0.125], [0.5, 0.09], [1, 0.032]], 20); b.turned("green", sum(p, Z, high * 0.582), sum(p, Z, high * 0.824), [[0, 0.128], [0.5, 0.093], [1, 0.034]], 20);
  b.shade = was;
}

// --- The superintendent. ---
const DESK = [-8.3, -6.85], STOVE = [7.3, -5.96];
function chief() {
  const b = make(3), E = e2, [x0, x1] = DESK, T0 = 0.76, D = 0.82;
  // The rug, with a border and a pattern of lozenges.
  const rug = [[7.95, 10.75], [-7.95, -6.15]], layer = (paint, d, h, t) => { b.shade = t; b.box(paint, [rug[0][0] + d, rug[0][1] - d], [rug[1][0] + d, rug[1][1] - d], [z(0), z(h)]); }; layer("claret", 0, 0.008, 0.7); layer("rope", 0.12, 0.011, 0.7); layer("blue", 0.16, 0.014, 0.8); layer("claret", 0.32, 0.017, 0.8);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const c = [mix(8.42, 10.28, i / 8), mix(-7.5, -6.6, j / 4)], r = (i + j) % 2 ? 0.05 : 0.085; b.shade = 0.8; b.face((i + j) % 2 ? "rope" : i % 3 ? "blue" : "green", [c[0] - r, c[1], z(0.0195)], [c[0], c[1] - r, z(0.0195)], [c[0] + r, c[1], z(0.0195)], [c[0], c[1] + r, z(0.0195)]); }
  for (const k of [0, 1]) for (let i = 0; i < 36; i++) { b.shade = 0.7 + 0.3 * chance(i, k); const y = mix(...rug[1], (i + 0.5) / 36), x = rug[0][k]; b.face("cream", ...[[0, -0.012], [1, -0.008], [1, 0.012], [0, 0.012]].map(([p, q]) => [x + (k ? 1 : -1) * 0.06 * p, y + q, z(0.003)])); }
  // The desk with its roll pushed up.
  for (const a of [x0, x1 - 0.42]) { b.shade = 0.8; slab(b, "oak", E, [a, a + 0.42], [0.05, D - 0.06], [0.06, T0 - 0.03], 0.005); slab(b, "walnut", E, [a - 0.01, a + 0.43], [0.04, D - 0.05], [0, 0.07], 0.005); for (let i = 0; i < 4; i++) { const h = 0.1 + i * 0.155; b.shade = 0.85 + 0.15 * chance(i, a); slab(b, "oak", E, [a + 0.03, a + 0.39], [D - 0.06, D - 0.045], [h, h + 0.14], 0.004); b.shade = 0.9; for (const q of [0.13, 0.29]) b.ball("brass", E(a + q, D - 0.035, h + 0.07), 0.011, 5); } }
  b.shade = 0.85; slab(b, "oak", E, [x0 - 0.02, x1 + 0.02], [0.02, D], [T0 - 0.035, T0], 0.01); b.shade = 0.7; slab(b, "oak", E, [x0 + 0.42, x1 - 0.42], [0.06, 0.08], [0.1, T0 - 0.035], 0); b.shade = 0.85; slab(b, "oak", E, [x0 + 0.43, x1 - 0.43], [D - 0.1, D - 0.05], [T0 - 0.12, T0 - 0.035], 0.004);
  const cheek = [[0.03, T0], [D - 0.06, T0], [D - 0.07, T0 + 0.06], ...Array.from({ length: 8 }, (_, i) => { const w = (i / 7) * (PI / 2); return [0.36 + 0.38 * cos(w) * 0.95, T0 + 0.1 + 0.38 * sin(w)]; }), [0.03, T0 + 0.48]]; for (const x of [x0, x1 - 0.03]) b.cut("oak", "l", [x, x + 0.03], cheek.map(([q, h]) => [E(0, q, 0)[0], z(h)]), { bevel: 0.004 }); slab(b, "oak", E, [x0 - 0.01, x1 + 0.01], [0.02, 0.4], [T0 + 0.48, T0 + 0.51], 0.008);
  b.shade = 0.75; for (let i = 0; i < 6; i++) { const w = PI / 2 - i * 0.1, q = 0.36 + 0.36 * cos(w), h = T0 + 0.1 + 0.36 * sin(w); b.rod("oak", E(x0 + 0.03, q, h), E(x1 - 0.03, q, h), 0.014, 0.014, 6, 0); }
  // Its pigeon holes with papers, two drawers in the middle.
  const k0 = x0 + 0.04, k1 = x1 - 0.04, n = 9; b.shade = 0.75; slab(b, "walnut", E, [k0, k1], [0.03, 0.04], [T0, T0 + 0.47], 0); for (let i = 0; i <= n; i++) { const x = mix(k0, k1, i / n); slab(b, "oak", E, [x - 0.005, x + 0.005], [0.04, 0.27], [T0, T0 + 0.45], 0); } for (const h of [0.09, 0.27, 0.45]) slab(b, "oak", E, [k0, k1], [0.04, 0.27], [T0 + h, T0 + h + 0.009], 0);
  for (let i = 0; i < n; i++) { const x = mix(k0, k1, (i + 0.5) / n); b.shade = 0.85; slab(b, "oak", E, [x - 0.07, x + 0.07], [0.26, 0.272], [T0 + 0.008, T0 + 0.085], 0.002); b.ball("brass", E(x, 0.278, T0 + 0.047), 0.007, 5); for (const h of [0.1, 0.28]) if (chance(i, h) < 0.75) { b.shade = 0.9; const m = 1 + Math.floor(3 * chance(i, h + 1)); for (let q = 0; q < m; q++) slab(b, ["cream", "white", "rope"][(i + q) % 3], E, [x - 0.06 + q * 0.035, x - 0.035 + q * 0.035], [0.06, 0.2 + 0.05 * chance(i, q)], [T0 + h, T0 + h + 0.09 + 0.05 * chance(q, i)], 0); } }
  b.shade = 0.8; slab(b, "green", E, [x0 + 0.42, x1 - 0.42], [0.34, D - 0.06], [T0, T0 + 0.004], 0); b.shade = 1; for (let i = 0; i < 4; i++) lying(b, i % 2 ? "white" : "cream", E(-7.6 + 0.09 * i, 0.55 + 0.06 * chance(i), T0 + 0.005 + 0.0006 * i), 0.27, 0.2, 0.2 * (chance(i, 4) - 0.5)); inkwell(b, E(-7.95, 0.4, T0)); inkwell(b, E(-7.87, 0.4, T0), "red"); lampOn(b, E(-7.05, 0.46, T0), 0.5); b.shade = 0.9; book(b, E(-8.08, 0.6, T0), 0.3, 0.2, PI / 2 + 0.1, 0.014);
  chair(b, [R2 - HALF - 1.22, -7.55], 0.25, { arms: true, swivel: true, paint: "walnut" }); chair(b, [8.4, -8.35], PI / 2 - 0.2); 
  // The safe: iron, painted black, with a line of gold, a dial and a handle.
  const S = upS, [a, c] = [7.32, 8.02]; for (const x of [a + 0.1, c - 0.1]) for (const q of [0.12, 0.56]) b.turned("cast", S(x - 0.025, q, 0.045), S(x + 0.025, q, 0.045), [[0, 0.045], [1, 0.045]], 12); b.shade = 0.9; slab(b, "black", S, [a, c], [0.04, 0.66], [0.08, 1.1], 0.02); slab(b, "black", S, [a + 0.05, c - 0.05], [0.66, 0.685], [0.14, 1.04], 0.01);
  const d = 0.6865; for (const [u, v, w, h] of [[a + 0.09, c - 0.09, 0.19, 0.196], [a + 0.09, c - 0.09, 0.985, 0.991]]) sheet(b, "gold", S, [u, v], [w, h], d); for (const x of [a + 0.09, c - 0.096]) sheet(b, "gold", S, [x, x + 0.006], [0.19, 0.991], d); b.turned("bright", S(7.67, 0.685, 0.66), S(7.67, 0.715, 0.66), [[0, 0.045], [0.4, 0.045], [0.5, 0.028], [1, 0.024]], 18, 1); b.rod("brass", S(7.8, 0.68, 0.52), S(7.8, 0.73, 0.52), 0.012, 0.012, 8).rod("brass", S(7.8, 0.73, 0.545), S(7.8, 0.73, 0.43), 0.012, 0.009, 8); for (const h of [0.28, 0.9]) b.rod("worn", S(a + 0.045, 0.675, h - 0.05), S(a + 0.045, 0.675, h + 0.05), 0.015, 0.015, 8);
  // On the safe an insulator that serves as a weight, and a box of cigars.
  b.shade = 0.9; b.turned("porcelain", S(7.5, 0.35, 1.1), S(7.5, 0.35, 1.22), [[0, 0.05], [0.4, 0.045], [0.45, 0.03], [0.6, 0.036], [1, 0.02]], 14, 1); slab(b, "ash", S, [7.68, 7.9], [0.25, 0.4], [1.1, 1.155], 0.003); slab(b, "gold", S, [7.72, 7.86], [0.4, 0.4008], [1.115, 1.14], 0);
  // The frame of the map, the nail and the leaf of the calendar, coat and hat.
  const W = w2; b.shade = 0.8; for (const [u, v] of [[[-8.28, -6.72], [1.12, 1.16]], [[-8.28, -6.72], [2.18, 2.22]]]) slab(b, "walnut", W, u, [0, 0.025], v, 0.005); for (const x of [-8.28, -6.76]) slab(b, "walnut", W, [x, x + 0.04], [0, 0.025], [1.16, 2.18], 0.005);
  coat(b, nIn, 10.4, 1.72, "soot", 1.3, 1.02, 3); hat(b, nIn, 10.85, 1.84, "drab", 0.8, 0.1); b.shade = 0.8; slab(b, "walnut", nIn, [10.2, 11.1], [0, 0.02], [1.66, 1.76], 0.004);
  const roof = house.eave + house.rise * (1 - abs(STOVE[1]) / house.half); b.shade = 0.9; stove(b, [...STOVE, z(0)], { r: 0.23, high: 0.95, top: roof, pipe: 0.07, way: 0 }); b.shade = 0.7; b.turned("black", [STOVE[0] + 0.02, STOVE[1] - 0.5, z(0)], [STOVE[0] + 0.02, STOVE[1] - 0.5, z(0.3)], [[0, 0.09], [0.05, 0.11], [1, 0.155]], 14, 2); for (let i = 0; i < 12; i++) { let k = 0; const w = 6 * chance(i, 1), r = 0.1 * chance(i, 2); b.lump("coal", [STOVE[0] + 0.02 + r * cos(w), STOVE[1] - 0.5 + r * sin(w), z(0.27)], 0.035, () => chance(i + k++, 3)); }
  return b;
}
// --- Books and conductors. ---
function books() {
  const b = make(3), S = upS, [x0, x1] = [11.75, 14.2], hs = [0.12, 0.48, 0.84, 1.2, 1.56, 1.92];
  b.shade = 0.78; for (let i = 0; i <= 3; i++) { const x = mix(x0, x1, i / 3); slab(b, "oak", S, [x - 0.014, x + 0.014], [0, 0.36], [0, 2.24], 0); } for (const h of [...hs, 2.24]) slab(b, "oak", S, [x0, x1], [0, 0.36], [h - 0.025, h], 0); toned(b, 0.45, () => slab(b, "oak", S, [x0, x1], [0, 0.01], [0, 2.24], 0)); slab(b, "oak", S, [x0 - 0.03, x1 + 0.03], [0, 0.4], [2.24, 2.28], 0.008);
  hs.forEach((h, j) => { for (let i = 0; i < 3; i++) { const a = mix(x0, x1, i / 3) + 0.02, c = mix(x0, x1, (i + 1) / 3) - 0.02; if (chance(i, j) < 0.2) { for (let k = 0; k < 3; k++) { b.shade = 0.8 + 0.2 * chance(k, i + j); slab(b, "rope", S, [a + 0.03 + k * 0.25, a + 0.24 + k * 0.25], [0.03, 0.31], [h, h + 0.2 + 0.06 * chance(k, j)], 0.004); } } else ledgers(b, S, [a, mix(a, c, 0.6 + 0.4 * chance(i, j + 5))], h, 0.34, i * 7 + j * 3, 0.3); } });
  // The table under the window, where the conductors count their nickels, with a box for each run.
  const [t0, t1] = [14.42, 15.7]; b.shade = 0.85; slab(b, "oak", S, [t0, t1], [0.04, 0.78], [0.72, 0.75], 0.007); slab(b, "oak", S, [t0 + 0.05, t1 - 0.05], [0.1, 0.72], [0.63, 0.72], 0.004); for (const x of [t0 + 0.07, t1 - 0.07]) for (const q of [0.12, 0.7]) b.turned("oak", S(x, q, 0), S(x, q, 0.72), [[0, 0.02], [0.1, 0.032], [0.7, 0.034], [0.8, 0.026], [1, 0.034]], 9);
  for (let i = 0; i < 3; i++) { const x = 14.6 + i * 0.3; b.shade = 0.85; slab(b, "tin", S, [x, x + 0.2], [0.1, 0.24], [0.75, 0.87], 0.006); b.ring("brass", S(x + 0.1, 0.17, 0.875), Y, 0.025, 0.004, 10, 5); } for (let i = 0; i < 22; i++) { b.shade = 0.9; const p = S(14.75 + 0.5 * chance(i, 1), 0.42 + 0.22 * chance(i, 2), 0.75); b.turned("bright", p, sum(p, Z, 0.0025 + 0.012 * (i % 5 === 0)), [[0, 0.0105], [1, 0.0105]], 8, 3); } book(b, S(15.4, 0.5, 0.75), 0.34, 0.22, 0.1, 0.02); inkwell(b, S(15.52, 0.22, 0.75));
  chair(b, [14.98, SOUTH + 1.12], -PI / 2 + 0.3);
  // Lockers of the conductors on the west wall, caps on top, coats of blue on the north one.
  const E = w3, [a, c] = [-7.95, -5.95]; b.shade = 0.78; slab(b, "matched", E, [a, c], [0, 0.4], [0.05, 1.85], 0.004); slab(b, "oak", E, [a - 0.03, c + 0.03], [0, 0.44], [1.85, 1.89], 0.006); for (let i = 0; i < 5; i++) { const x = a + 0.02 + i * 0.394; b.shade = 0.8 + 0.2 * chance(i, 5); slab(b, "matched", E, [x, x + 0.372], [0.4, 0.42], [0.1, 1.8], 0.002); b.shade = 0.6; for (let j = 1; j < 4; j++) sheet(b, "matched", E, [x + j * 0.094 - 0.003, x + j * 0.094 + 0.003], [0.11, 1.79], 0.4212); b.shade = 0.9; b.ball("worn", E(x + 0.34, 0.43, 0.95), 0.014, 5); b.studs("brass", [E(x + 0.19, 0.42, 1.66)], X, 0.022, 0.2); }
  for (const x of [-7.6, -6.7, -6.35]) { b.shade = 0.8; const p = E(x, 0.22, 1.89); b.turned("frame", p, sum(p, Z, 0.09), [[0, 0.085], [0.45, 0.084], [0.6, 0.105], [1, 0.1]], 16, 1); b.turned("brass", sum(p, Z, 0.02), sum(p, Z, 0.028), [[0, 0.0865], [1, 0.0865]], 16); b.shade = 0.6; b.turned("leather", sum(p, X, 0.055), sum(p, [0.055, 0, 0.006], 1), [[0, 0.075], [1, 0.07]], 12, 1); }
  slab(b, "board", nIn, [12.05, 13.15], [0, 0.022], [1.62, 1.74], 0.004); coat(b, nIn, 12.3, 1.66, "frame", 1.7, 0.95, 4); coat(b, nIn, 12.7, 1.66, "frame", 1.4, 0.95, 7); hat(b, nIn, 13.02, 1.72, "soot", 1.2, 0.1);
  // Three registers wait for repair on a shelf: a dial and a cord that the conductor pulls.
  shelf(b, e3, -7.65, -6.35, 0.98, 0.26); for (let i = 0; i < 3; i++) { const x = -7.35 + i * 0.45; b.shade = 0.9; b.turned(i === 1 ? "bright" : "brass", e3(x, 0.08, 1.13), e3(x, 0.19, 1.13), [[0, 0.14], [0.6, 0.145], [0.8, 0.12], [1, 0.11]], 22, 1); b.turned("white", e3(x, 0.19, 1.13), e3(x, 0.1915, 1.13), [[0, 0.1], [1, 0.1]], 22, 3); stick(b, "black", e3(x, 0.194, 1.13), e3(x + 0.05, 0.194, 1.19), 0.008, 0.002, X); }
  return b;
}
export const officeSolids = [
  [BAR.s[0] - 0.05, BAR.s[1] + 0.05, ...BAR.l], [BAR.s[0] - 0.05, BAR.s[0] + 0.4, SOUTH, BAR.l[0]], [3.6, 5.2, SOUTH, SOUTH + 0.65], [4.18, 4.52, SOUTH + 0.65, SOUTH + 0.89], [R1 - 0.65, R1 - 0.06, -8.7, -7.5], [offices.s[0], 0.92, -6.4, -5.05],
  [R2 - 0.9, R2 - 0.06, DESK[0], DESK[1]], [R2 - 1.55, R2 - 1.0, -7.8, -7.3], [7.3, 8.05, SOUTH, SOUTH + 0.7], [8.15, 8.65, -8.6, -8.1], [STOVE[0] - 0.32, STOVE[0] + 0.32, STOVE[1] - 0.68, STOVE[1] + 0.36],
  [11.7, 14.25, SOUTH, SOUTH + 0.4], [14.4, 15.75, SOUTH, SOUTH + 0.8], [14.75, 15.2, SOUTH + 0.9, SOUTH + 1.35], [R2, R2 + 0.5, -8.0, -5.9], [END - 0.3, END, -7.7, -6.3],
];
export function buildOffices(f, kit) {
  f.later("clerk", clerk); f.later("superintendent", chief); f.later("books", books);
  f.jobs.push(() => {
    const L = (x, h, y = 0.012) => w2(x, y, h), wall = (at, right) => ({ at, right });
    papers(kit, "papers of the offices", 1024, 768, [
      { cell: [0, 0, 720, 480], ...wall(L(-7.5, 1.67), Y), size: [1.48, 1.02], draw: town },
      { cell: [730, 0, 200, 260], ...wall(e2(-6.35, 0.008, 1.62), [0, -1, 0]), size: [0.3, 0.39], draw: month },
      { cell: [730, 270, 290, 360], ...wall(w1(-8.25, 0.008, 1.62), Y), size: [0.42, 0.52], draw: notice([["PASSENGERS", 0.12, 34], ["will please have", 0.24, 22, false], ["the fare ready", 0.32, 22, false], ["and leave the car", 0.45, 22, false], ["ONLY WHEN IT STANDS", 0.55, 21], ["No smoking inside", 0.69, 21, false], ["Dogs on the platform", 0.78, 21, false], ["THE COMPANY", 0.91, 18]]) },
      { cell: [0, 490, 420, 70], ...wall([mix(...BAR.s, 0.5), BAR.l[1] - 0.008, z(0.78)], [-1, 0, 0]), size: [0.78, 0.13], draw: sign("TICKETS") },
    ]);
  });
}
