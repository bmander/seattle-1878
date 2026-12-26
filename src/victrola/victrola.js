import * as T from "three";
import { drawing, plate, shop } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { cos, lining, piece, PI, raised, sin, toned } from "../hotel/hotelWood.js";
import { ARM, pivot } from "./machine.js";
import { high, lamps, levels, machine as its, rack, tower, trunk } from "./towerPlan.js";
import { records } from "./records.js";
// The machine in the little room, and the records beside it: a floor cabinet with the horn
// folded away inside, as the Victor Talking Machine Company made them from 1906 on. This one is
// about as large as the Style XI of 1910. Its measures are taken by eye.
const [mx, my] = its.at, [H, W] = its.half, TOP = its.high, BOARD = 0.935, PLATTER = 0.965, DISC = 0.0055;
export const SPINDLE = -0.045; // the middle of the platter, to the right of the middle of the cabinet
const Z = levels.bell;
// A point of the cabinet: x to its front, y to the right of who stands before it, z up.
const put = (x, y, z) => [mx + x, my + y, Z + z];
export const horn = put(H, 0, 0.7);
const MAHOGANY = 1.55; // how much redder and paler than walnut it is

const serif = (px, bold = "") => `${bold} ${px}px Georgia, "Times New Roman", serif`;
function lines(c, text, x, y, wide, step) {
  const words = text.split(" "), rows = [""];
  for (const w of words) { const next = (rows.at(-1) + " " + w).trim(); if (c.measureText(next).width > wide && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = next; }
  rows.forEach((row, i) => c.fillText(row, x, y + i * step));
  return y + rows.length * step;
}
// The round label, with what is known of the side. There is no dog on it.
function label(record) {
  return drawing(512, 512, (c, w) => {
    const m = w / 2, red = record.seal === "red";
    c.clearRect(0, 0, w, w);
    c.fillStyle = red ? "#8c1a1c" : "#15110e";
    c.beginPath(); c.arc(m, m, m - 3, 0, 2 * PI); c.fill();
    c.strokeStyle = c.fillStyle = "#d8b25a";
    c.lineWidth = 5;
    c.beginPath(); c.arc(m, m, m - 16, 0, 2 * PI); c.stroke();
    c.textAlign = "center";
    c.textBaseline = "alphabetic";
    c.font = serif(66, "bold");
    c.fillText("Victor", m, 126);
    c.font = serif(24);
    c.fillText(record.day, m, 164);
    if (record.n) c.fillText(record.n, 88, m + 8);
    c.font = serif(37, "bold");
    let y = lines(c, record.title, m, 330, 400, 40);
    c.font = serif(25);
    y = lines(c, record.of, m, y - 2, 370, 28);
    c.font = serif(28, "italic");
    lines(c, record.by, m, y + 4, 310, 30);
    c.fillStyle = "#000";
    c.beginPath(); c.arc(m, m, 13, 0, 2 * PI); c.fill();
  });
}
// The paper sleeve: a hole in the middle, and what somebody has written on its upper edge.
function sleeve(record, i) {
  return drawing(512, 512, (c, w, h) => {
    c.fillStyle = ["#b69468", "#c2a274", "#a98a62"][i % 3];
    c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(60,35,12,.16)";
    for (let k = 0; k < 40; k++) c.fillRect(w * chance(k, i), h * chance(i, k + 9), 40 * chance(k, 5) + 3, 1.5);
    c.strokeStyle = "rgba(50,28,10,.55)";
    c.lineWidth = 3;
    c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = "#e9dfc4";
    c.fillRect(14, 12, w - 28, 62);
    c.fillStyle = "#1f1710";
    c.textAlign = "left";
    c.textBaseline = "middle";
    c.font = serif(34, "bold");
    c.fillText(`${i + 1}  ${record.title}`, 26, 34, w - 60);
    c.font = serif(21);
    c.fillText(`${record.by}, ${record.year}`, 28, 61, w - 60);
    c.textAlign = "center";
    c.fillStyle = "#15110e";
    c.beginPath(); c.arc(w / 2, h / 2 + 26, 92, 0, 2 * PI); c.fill();
    c.fillStyle = record.seal === "red" ? "#8c1a1c" : "#2a2019";
    c.beginPath(); c.arc(w / 2, h / 2 + 26, 84, 0, 2 * PI); c.fill();
    c.fillStyle = "#d8b25a";
    c.font = serif(30, "bold");
    c.fillText("Victor", w / 2, h / 2 - 8);
    c.font = serif(19);
    lines(c, record.title, w / 2, h / 2 + 52, 130, 21);
  });
}

export function buildVictrola(kit) {
  const b = lining(), wood = (tone, draw) => toned(b, MAHOGANY * tone, draw), M = "walnut", box = (x, y, z, paint = M) => piece(b, paint, put, x, y, z);
  // --- The cabinet. ---
  const x = [-H, H], y = [-W, W];
  wood(0.92, () => {
    // Four posts on curved feet, sides and back in panels.
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const px = sx * (H - 0.022), py = sy * (W - 0.022);
      b.block(M, [mx + px - 0.022, mx + px + 0.022], [my + py - 0.022, my + py + 0.022], [Z + 0.09, Z + TOP - 0.03], 0.006);
      b.turned(M, put(px, py, 0), put(px + sx * 0.0, py, 0.1), [[0, 0.018], [0.15, 0.026], [0.55, 0.017], [1, 0.03]], 12, 1);
    }
    for (const s of [-1, 1]) {
      const face = (u, o, z) => put(u, s * (W - 0.012 + o), z);
      piece(b, M, face, [-H + 0.03, H - 0.03], [-0.012, 0], [0.1, TOP - 0.03]);
      raised(b, face, [-H + 0.07, H - 0.07], [0.16, 0.54], { y: 0, high: 0.008, paint: M });
      raised(b, face, [-H + 0.07, H - 0.07], [0.6, 0.86], { y: 0, high: 0.008, paint: M });
    }
    box([-H + 0.004, -H + 0.016], [-W + 0.03, W - 0.03], [0.1, TOP - 0.03]);
    // The front: an apron, the rail between the doors, and the frame of the motor board.
    box([H - 0.03, H - 0.004], [-W + 0.03, W - 0.03], [0.09, 0.13]);
    box([H - 0.03, H - 0.004], [-W + 0.03, W - 0.03], [0.545, 0.575]);
    box([H - 0.03, H - 0.004], [-W + 0.03, W - 0.03], [0.845, TOP - 0.03]);
    box([-H + 0.02, H - 0.02], [-W + 0.02, W - 0.02], [0.555, 0.57]);
    // The rim on which the lid lies.
    for (const q of [[-W - 0.012, -W + 0.026], [W - 0.026, W + 0.012]]) b.block(M, [mx - H - 0.002, mx + H + 0.014], q.map((v) => my + v), [Z + TOP - 0.034, Z + TOP], 0.006);
    for (const q of [[-H - 0.002, -H + 0.026], [H - 0.026, H + 0.014]]) b.block(M, q.map((v) => mx + v), [my - W - 0.012, my + W + 0.012], [Z + TOP - 0.034, Z + TOP], 0.006);
  });
  // The lower doors are shut. Behind them is a place for more records.
  wood(1, () => {
    for (const s of [-1, 1]) {
      const face = (u, o, z) => put(H - 0.012 + o, s * u, z);
      piece(b, M, face, [0.002, W - 0.047], [-0.01, 0.006], [0.135, 0.54]);
      raised(b, face, [0.03, W - 0.075], [0.17, 0.505], { y: 0.006, high: 0.009, edge: 0.02, paint: M });
      b.ball("brass", face(0.018, 0.018, 0.36), 0.009, 6);
    }
  });
  // The mouth of the horn, dark, behind four slats that turn the sound.
  toned(b, 0.6, () => {
    const n = [[-W + 0.05, 0.585], [W - 0.05, 0.585], [W - 0.05, 0.84], [-W + 0.05, 0.84]].map(([u, z]) => put(H - 0.03, u, z)), k = [[-0.05, 0.68], [0.05, 0.68], [0.05, 0.76], [-0.05, 0.76]].map(([u, z]) => put(-H + 0.1, u, z));
    for (let i = 0; i < 4; i++) b.face("walnut", n[i], n[(i + 1) % 4], k[(i + 1) % 4], k[i]);
    b.face("soot", ...k);
  });
  wood(0.8, () => { for (let i = 0; i < 4; i++) { const u = -0.135 + i * 0.09; b.box(M, [mx + H - 0.09, mx + H - 0.012], [my + u - 0.005, my + u + 0.005], [Z + 0.585, Z + 0.84]); } });
  // The board over the motor, with what is let into it: the seat of the arm, the brake, the
  // regulator of the speed, and two cups for needles.
  wood(1.1, () => box([-H + 0.02, H - 0.024], [-W + 0.022, W - 0.022], [BOARD - 0.014, BOARD]));
  const O = put(0, SPINDLE, 0), knob = put(0.17, -0.19, BOARD);
  b.turned("brass", knob, [knob[0], knob[1], knob[2] + 0.02], [[0, 0.02], [0.4, 0.019], [0.5, 0.008], [1, 0.011]], 14, 3);
  for (const u of [0.13, 0.19]) { const p = put(0.205, u, BOARD); b.turned("steel", p, [p[0], p[1], p[2] + 0.014], [[0, 0.02], [1, 0.024], [0.99, 0.019], [0.3, 0.014], [0.3, 0]], 14); }
  // The lid stands open against the slope of the roof. Its lining has the name in gold.
  const lid = kit.pivot(...put(-H + 0.004, 0, TOP)), l = lining();
  l.at = put(-H + 0.004, 0, TOP);
  l.shade = MAHOGANY;
  const up = (u, o, z) => put(-H + 0.012 + o, u, TOP + z), D = 2 * H;
  piece(l, M, up, [-W - 0.008, W + 0.008], [-0.018, -0.006], [0.004, D]);
  for (const [q, z] of [[[-W - 0.012, -W + 0.014], [0.004, D]], [[W - 0.014, W + 0.012], [0.004, D]], [[-W, W], [D - 0.022, D]], [[-W, W], [0.004, 0.02]]]) piece(l, M, up, q, [-0.018, 0.028], z);
  kit.add(l, "Lid", lid);
  const name = drawing(512, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#d9b45c"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = serif(92, "italic bold"); c.fillText("Victrola", w / 2, h * 0.45); c.fillRect(w * 0.2, h * 0.88, w * 0.6, 5); });
  kit.label(name, up(0, -0.004, D * 0.56), [0, 1, 0], [0, 0, 1], 0.24, 0.06);
  // The stay that holds it.
  b.rod("brass", put(-H + 0.03, W - 0.02, TOP + 0.2), put(-0.02, W - 0.02, TOP - 0.02), 0.004, 0.004, 6);
  const cabinet = kit.add(b, "Victrola");

  // --- What moves. ---
  const moves = new T.Group();
  moves.name = "moves";
  kit.group.add(moves);
  // The platter with its felt, and one disc for each size.
  const spin = kit.pivot(O[0], O[1], Z + PLATTER, moves), p = shop([O[0], O[1], Z + PLATTER]), over = (r, z0, z1, paint, shape, n = 40) => p.turned(paint, [O[0], O[1], Z + z0], [O[0], O[1], Z + z1], shape.map(([k, q]) => [k, q * r]), n, 0);
  over(0.146, PLATTER - 0.022, PLATTER, "steel", [[0, 0.9], [0.15, 1], [0.95, 1], [1, 0.99]]);
  p.shade = 0.8;
  over(0.144, PLATTER - 0.001, PLATTER + 0.001, "green", [[0, 1], [1, 1], [1, 0]]);
  p.shade = 1;
  p.rod("steel", [O[0], O[1], Z + PLATTER], [O[0], O[1], Z + PLATTER + 0.016], 0.0035, 0.0025, 8);
  // Three bright marks on the edge, or nobody would see it turn.
  for (let i = 0; i < 12; i++) { const w = (i * PI) / 6; p.shade = 0.35; p.block("black", [O[0] + 0.146 * cos(w) - 0.004, O[0] + 0.146 * cos(w) + 0.004], [O[1] + 0.146 * sin(w) - 0.004, O[1] + 0.146 * sin(w) + 0.004], [Z + PLATTER - 0.016, Z + PLATTER - 0.005], 0.001); }
  const platter = kit.add(p, "Platter", spin), discs = {};
  for (const inches of [10, 12]) {
    const d = shop([O[0], O[1], Z + PLATTER]), r = inches * 0.0127, z = Z + PLATTER + 0.001, ring = (paint, a, c, h, tone) => { d.shade = tone; d.turned(paint, [O[0], O[1], z], [O[0], O[1], z + DISC], [[h, c], [h, a]], 56, 0); };
    d.shade = 1;
    d.turned("black", [O[0], O[1], z], [O[0], O[1], z + DISC], [[0, r * 0.99], [0.5, r], [1, r * 0.985], [1, r * 0.955]], 56, 0);
    // The grooves catch the light in bands, as loud and quiet parts do.
    const n = 13, r0 = r * 0.955, r1 = 0.047;
    for (let i = 0; i < n; i++) ring("black", r0 + ((r1 - r0) * i) / n, r0 + ((r1 - r0) * (i + 1)) / n, 1, 0.75 + 0.75 * chance(i, inches));
    ring("black", 0.047, 0.002, 1, 0.8);
    discs[inches] = kit.add(d, `Disc of ${inches} inches`, spin);
    discs[inches].visible = false;
  }
  const names = records.map(label), top = plate(kit.paper(names[0]), [O[0], O[1], Z + PLATTER + 0.001 + DISC + 0.0006], [0, 1, 0], [-1, 0, 0], 0.086, 0.086);
  kit.hang(top, spin);
  top.visible = false;
  // The arm: a tapering tube on its seat, a bend, and the sound box with the needle.
  const A = put(pivot[0], pivot[1] + SPINDLE, BOARD), arm = kit.pivot(...A, moves), nod = kit.pivot(A[0], A[1], A[2] + 0.075, arm), a = shop([A[0], A[1], A[2] + 0.075]), s = shop([...A]);
  s.turned("brass", A, [A[0], A[1], A[2] + 0.055], [[0, 0.034], [0.12, 0.034], [0.2, 0.024], [0.85, 0.021], [1, 0.024]], 20, 3);
  const axle = A[2] + 0.075, tip = Z + PLATTER + DISC + 0.001, reach = A[0] + ARM;
  a.turned("brass", [A[0], A[1], axle - 0.024], [A[0], A[1], axle + 0.02], [[0, 0.022], [0.5, 0.026], [0.9, 0.018], [1, 0.004]], 18, 1);
  a.rod("brass", [A[0], A[1], axle], [reach - 0.055, A[1], axle - 0.002], 0.0185, 0.0125, 16);
  a.pipe("brass", [[reach - 0.056, A[1], axle - 0.002], [reach - 0.022, A[1], axle - 0.002], [reach - 0.02, A[1], tip + 0.052]], 0.0125, { bend: 0.03, n: 14 });
  // It is turned a little against the groove, as it should be.
  const c = [reach - 0.012, A[1], tip + 0.045];
  a.turned("brass", [c[0], c[1] - 0.012, c[2]], [c[0], c[1] + 0.01, c[2]], [[0, 0.018], [0.1, 0.03], [0.85, 0.031], [1, 0.027]], 26, 1);
  a.turned("bright", [c[0], c[1] - 0.0125, c[2]], [c[0], c[1] - 0.012, c[2]], [[0, 0], [0.01, 0.022], [1, 0.022]], 22);
  a.rod("steel", [c[0] + 0.002, c[1] - 0.015, c[2]], [c[0] + 0.008, c[1] - 0.013, tip + 0.018], 0.0022, 0.0025, 7);
  a.rod("steel", [c[0] + 0.008, c[1] - 0.013, tip + 0.02], [reach, c[1] - 0.004, tip], 0.0016, 0.0004, 6);
  const tone = kit.add(a, "Tone arm", nod);
  kit.add(s, "Seat of the arm", arm);
  // The brake: a lever at the edge of the platter.
  const B = put(0.16, 0.095, BOARD), lever = kit.pivot(...B, moves), g = shop(B);
  g.turned("brass", B, [B[0], B[1], B[2] + 0.02], [[0, 0.011], [1, 0.009]], 12, 3);
  g.block("steel", [B[0] - 0.006, B[0] + 0.006], [B[1] - 0.05, B[1] + 0.035], [B[2] + 0.016, B[2] + 0.021], 0.002);
  g.block("leather", [B[0] - 0.012, B[0] + 0.004], [B[1] - 0.058, B[1] - 0.045], [B[2] + 0.01, B[2] + 0.027], 0.003);
  const brake = kit.add(g, "Brake", lever);
  // The crank on the right side.
  const C = put(0.03, W + 0.004, 0.895), wind = kit.pivot(...C, moves), k = shop(C);
  k.turned("brass", C, [C[0], C[1] + 0.012, C[2]], [[0, 0.02], [0.4, 0.02], [1, 0.012]], 14, 3);
  k.rod("steel", C, [C[0], C[1] + 0.05, C[2]], 0.0065, 0.0065, 10);
  k.pipe("steel", [[C[0], C[1] + 0.045, C[2]], [C[0], C[1] + 0.052, C[2]], [C[0], C[1] + 0.056, C[2] - 0.1], [C[0], C[1] + 0.07, C[2] - 0.1]], 0.006, { bend: 0.012, n: 8 });
  k.turned("walnut", [C[0], C[1] + 0.066, C[2] - 0.1], [C[0], C[1] + 0.128, C[2] - 0.1], [[0, 0.009], [0.2, 0.014], [0.7, 0.016], [1, 0.008]], 14, 1);
  const crank = kit.add(k, "Crank", wind);
  // The two doors before the horn.
  const leaves = [-1, 1].map((side) => {
    const E = put(H - 0.004, side * (W - 0.04), 0.71), node = kit.pivot(...E, moves), d = lining();
    d.at = E;
    d.shade = MAHOGANY;
    const face = (u, o, z) => [E[0] + o, E[1] - side * u, Z + z];
    piece(d, M, face, [0, W - 0.042], [-0.01, 0.004], [0.578, 0.842]);
    raised(d, face, [0.026, W - 0.068], [0.606, 0.814], { y: 0.004, high: 0.008, edge: 0.02, paint: M });
    d.ball("brass", face(W - 0.058, 0.014, 0.71), 0.008, 6);
    return { node, side, mesh: kit.add(d, side < 0 ? "Left door" : "Right door", node) };
  });

  // --- The records in their rack. ---
  const q = lining(), [r0, r1] = rack.x, [s0, s1] = rack.y, base = Z + rack.z;
  toned(q, 0.8, () => {
    q.block("oak", [r0 - 0.015, r1 + 0.015], [s0 - 0.015, s1 + 0.015], [base - 0.022, base], 0.006);
    for (const u of [r0 + 0.015, r1 - 0.015]) for (const v of [s0 + 0.015, s1 - 0.015]) q.block("oak", [u - 0.014, u + 0.014], [v - 0.014, v + 0.014], [Z, base - 0.02], 0.004);
    q.box("oak", [r0, r1], [s0, s1], [Z + 0.16, Z + 0.175]);
    for (const u of [r0 - 0.004, r1 - 0.008]) q.box("oak", [u, u + 0.012], [s0 + 0.01, s1 - 0.01], [base, base + 0.13]);
  });
  const step = (s1 - s0 - 0.08) / records.length, SIDE = 0.315, sleeves = records.map((record, i) => {
    const v = s0 + 0.03 + i * step, z = base + 0.004 + i * 0.034, lean = 0.045, m = (r0 + r1) / 2;
    // The steps on which they stand, the farther the higher.
    toned(q, 0.6, () => q.box("oak", [r0 + 0.008, r1 - 0.008], [v - 0.008, v + 0.026], [base, z]));
    const n = lining(), D3 = [m, v, z], point = (x, y, h) => [m + x, v + y + lean * (h / SIDE), z + h];
    n.at = D3;
    n.along = "s";
    toned(n, 1.35, () => piece(n, "split", point, [-SIDE / 2, SIDE / 2], [0.0012, 0.006], [0, SIDE]));
    const mesh = kit.add(n, `Sleeve ${i + 1}`), picture = plate(kit.paper(sleeve(record, i)), point(0, 0, SIDE / 2), [1, 0, 0], [0, lean, SIDE].map((v) => v / Math.hypot(lean, SIDE)), SIDE, Math.hypot(lean, SIDE));
    kit.hang(picture, mesh);
    kit.grab(`record-${i + 1}`, [m, v + 0.02, z + SIDE - (i === 0 ? SIDE / 2 : 0.03)], [SIDE, step * 0.95, i === 0 ? SIDE : 0.075], mesh);
    return { mesh, home: mesh.position.y };
  });
  kit.add(q, "Rack");

  // --- Where a hand can take hold. ---
  kit.grab("crank", [C[0], C[1] + 0.06, C[2] - 0.02], [0.26, 0.15, 0.26], cabinet);
  kit.grab("needle", [mx + 0.0, my + 0.14, Z + BOARD + 0.07], [0.4, 0.09, 0.09], tone);
  kit.grab("turn", [O[0], O[1], Z + PLATTER], [0.28, 0.28, 0.05], platter);
  kit.grab("turn", [B[0], B[1], B[2] + 0.02], [0.05, 0.1, 0.04], brake);
  for (const { mesh, side } of leaves) kit.grab("doors", put(H + 0.02, side * W * 0.42, 0.71), [0.05, W * 0.84, 0.27], mesh);
  const swing = [1, 1];
  return {
    horn,
    // The state of machine.js, and how far the crank has gone.
    show(machine, time, dt) {
      spin.rotation.y = -machine.turned * 2 * PI;
      arm.rotation.y = machine.arm;
      nod.rotation.z = 0.16 * machine.lift;
      lever.rotation.y = machine.brake ? 0 : 0.45;
      wind.rotation.z = -machine.wound * 2 * PI;
      leaves.forEach(({ node, side }, i) => {
        swing[i] += ((machine.doors ? 1 : 0) - swing[i]) * Math.min(1, dt * 6);
        node.rotation.y = side * swing[i] * 1.95;
      });
      const { record } = machine, at = record ? records.indexOf(record) : -1;
      for (const inches of [10, 12]) discs[inches].visible = record?.inches === inches;
      top.visible = at >= 0;
      if (at >= 0) top.material.uniforms.drawn.value = names[at];
      sleeves.forEach(({ mesh, home }, i) => { mesh.position.y = home; mesh.visible = true; if (i === at) mesh.position.y = home + 0.05; });
    },
    get swinging() { return swing.some((v) => Math.abs(v - swing[0]) > 1e-3) || Math.min(...swing) > 1e-3 && Math.max(...swing) < 0.999; },
  };
}

// The lamps on the way up, and what else there is in the little room.
function lamp(b, [x, y, z], bracket) {
  b.turned("brass", [x, y, z - 0.17], [x, y, z - 0.04], [[0, 0.05], [0.08, 0.052], [0.3, 0.075], [0.62, 0.07], [0.8, 0.03], [1, 0.028]], 18, 1);
  b.turned("lit", [x, y, z - 0.03], [x, y, z + 0.035], [[0, 0.011], [0.4, 0.015], [1, 0.002]], 9);
  for (let i = 0; i < 4; i++) { const w = (i * PI) / 2 + 0.4; b.rod("brass", [x + 0.03 * cos(w), y + 0.03 * sin(w), z - 0.045], [x + 0.036 * cos(w), y + 0.036 * sin(w), z + 0.0], 0.0015, 0.0015, 4); }
  if (!bracket) return;
  // An arm from the wall, which lies so far to the south.
  b.pipe("iron", [[x, y, z - 0.18], [x, y, z - 0.22], [x + bracket, y, z - 0.22]], 0.008, { bend: 0.03, n: 7 });
  b.block("iron", [x + bracket - 0.01, x + bracket], [y - 0.03, y + 0.03], [z - 0.3, z - 0.12], 0.003);
}
// The one in the little room hangs from the peak, over the heads of those who listen.
function hanging(b, at) {
  lamp(b, at);
  const [x, y, z] = at, top = high - 0.02;
  b.rod("brass", [x, y, top - 0.02], [x, y, top + 0.02], 0.035, 0.035, 12);
  b.rod("iron", [x, y, z + 0.3], [x, y, top], 0.004, 0.004, 6);
  b.ring("iron", [x, y, z - 0.105], [0, 0, 1], 0.082, 0.004, 20, 5);
  for (const s of [-1, 1]) b.pipe("iron", [[x, y + s * 0.082, z - 0.105], [x, y + s * 0.125, z + 0.05], [x, y + s * 0.09, z + 0.24], [x, y, z + 0.3]], 0.004, { bend: 0.06, n: 10 });
  // A tin cap keeps its smoke from the boards.
  b.turned("steel", [x, y, z + 0.25], [x, y, z + 0.3], [[0, 0.1], [0.4, 0.07], [1, 0.012]], 18);
}
export function buildThings(kit) {
  const b = lining(), [X, Y] = tower.mid, z = Z;
  lamp(b, lamps[0], 0.165), lamp(b, lamps[1], 0.165), lamp(b, lamps[2]), lamp(b, lamps[3], X + tower.p - lamps[3][0]), hanging(b, lamps[4]), lamp(b, lamps[5], X + tower.p - lamps[5][0]);
  // The table under the lamp in the attic reaches up to its foot.
  const [lx, ly, lz] = lamps[2];
  toned(b, 0.8, () => { b.block("cream", [lx - 0.13, lx + 0.13], [ly - 0.13, ly + 0.13], [levels.attic + 0.735, levels.attic + 0.74], 0.001); b.block("walnut", [lx - 0.09, lx + 0.09], [ly - 0.09, ly + 0.09], [levels.attic + 0.74, lz - 0.17], 0.01); });
  // A trunk behind the hatch.
  const [t0, t1] = trunk.x, [u0, u1] = trunk.y, h = trunk.z;
  toned(b, 0.9, () => {
    b.block("leather", trunk.x, trunk.y, [z + 0.01, z + h * 0.66], 0.01);
    b.block("leather", trunk.x, trunk.y, [z + h * 0.675, z + h], 0.03);
    for (const k of [0.12, 0.5, 0.88]) { const x = t0 + (t1 - t0) * k; b.box("fir", [x - 0.02, x + 0.02], [u0 - 0.005, u1 + 0.005], [z + 0.01, z + h + 0.005]); }
    b.block("brass", [(t0 + t1) / 2 - 0.035, (t0 + t1) / 2 + 0.035], [u0 - 0.009, u0], [z + h * 0.5, z + h * 0.78], 0.002);
  });
  // An album that somebody has left there.
  b.block("claret", [t0 + 0.42, t1 - 0.03], [u0 + 0.06, u0 + 0.3], [z + h + 0.004, z + h + 0.035], 0.004);
  // The rug before the machine.
  toned(b, 0.8, () => { b.box("wine", [X - 0.46, X + 0.19], [Y - 0.68, Y + 0.45], [z, z + 0.007]); b.box("gold", [X - 0.42, X + 0.15], [Y - 0.64, Y + 0.41], [z + 0.004, z + 0.0078]); b.box("green", [X - 0.4, X + 0.13], [Y - 0.62, Y + 0.39], [z + 0.004, z + 0.0085]); b.box("claret", [X - 0.3, X + 0.03], [Y - 0.52, Y + 0.29], [z + 0.004, z + 0.0092]); });
  kit.add(b, "Lamps and things");
}
