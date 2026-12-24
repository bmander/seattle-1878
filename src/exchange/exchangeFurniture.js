import * as T from "three";
import { across, bell, bench, board, cells, chair, clock, counter, desk, list, rail, room, shelf, side, stove as heater, telegraph } from "./exchangePlan.js";
import { wallE, wallN, wallS, wallW } from "./exchangeRoom.js";
import { picture, pictureOf, scan } from "./scans.js";
import { subscribers } from "./subscribers.js";
import { about, chance, order, slab, stick, stove, sum } from "../power/powerThings.js";
import { drawing, shop } from "../machinery/workshop.js";
// What stands and hangs in the exchange besides the board: the arresters and the cable of the
// lines, the cells, the operator's chair and books, the list, the counter of the Western Union
// with its instruments, a telephone for the public, a desk, a bench and the stove. The company
// shared the house with the Western Union, says the directory of 1887. The things are ours.
const { PI, sin, cos, max, min } = Math;
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], both = [-1, 1], TAU = 2 * PI;
const [S0, S1] = room.s, [L0, L1] = room.l, H = room.high, serif = 'Georgia, "Times New Roman", serif';
const INK = "#2c2318";

// Papers and boards, painted on one canvas each. draw(c, w, h) works in a sheet w wide.
const sheet = (kit, w, h, at, right, up, size, draw, ground = "#ddd2b4") => {
  const texture = drawing(w, h, (c) => {
    c.fillStyle = ground; c.fillRect(0, 0, w, h);
    if (ground[1] > "8") for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(120,88,44,${0.02 + 0.04 * chance(i, w)})`; c.beginPath(); c.arc(w * chance(i, 1), h * chance(i, 2), w * (0.02 + 0.09 * chance(i, 3)), 0, TAU); c.fill(); }
    c.textBaseline = "middle";
    draw(c, w, h);
  });
  return kit.label(texture, at, right, up, ...size);
};
// A page of a scanned book on its paper, as soon as the picture has come.
const scanned = (kit, url, w, h, at, right, up, size, ground = "#e8dfc6") => {
  const texture = drawing(w, h, (c) => {
    c.fillStyle = ground; c.fillRect(0, 0, w, h);
    if (typeof Image === "undefined") return;
    const image = new Image();
    image.onload = () => { c.globalCompositeOperation = "multiply"; c.imageSmoothingQuality = "high"; c.drawImage(image, 0, 0, w, h); texture.needsUpdate = true; };
    image.src = url;
  });
  return kit.label(texture, at, right, up, ...size);
};
const text = (c, words, x, y, size, { bold = false, align = "center", ink = INK, most } = {}) => { c.font = `${bold ? "bold " : ""}${size}px ${serif}`; c.textAlign = align; c.fillStyle = ink; c.fillText(words, x, y, most); };
const lines = (c, words, x, y, size, wide, lead = 1.32) => {
  c.font = `${size}px ${serif}`; c.textAlign = "left"; c.fillStyle = INK;
  let row = "";
  for (const word of words.split(" ")) { if (c.measureText(`${row} ${word}`).width > wide && row) { c.fillText(row, x, y); y += size * lead; row = word; } else row = row ? `${row} ${word}` : word; }
  c.fillText(row, x, y);
  return y + size * lead * 1.35;
};
const leg = (b, paint, [s, l], z0, z1, r = 0.024) => b.turned(paint, [s, l, z0], [s, l, z1], [[0, r * 0.6], [0.05, r * 0.95], [0.12, r * 0.65], [0.45, r * 1.05], [0.75, r * 0.7], [0.8, r * 1.1], [0.84, r], [1, r]], 12, 1);
const frame = (b, put, [x0, x1], [z0, z1], wide = 0.03, paint = "walnut") => { for (const x of [[x0 - wide, x0], [x1, x1 + wide]]) slab(b, paint, put, x, [0, 0.022], [z0 - wide, z1 + wide], 0.004); for (const z of [[z0 - wide, z0], [z1, z1 + wide]]) slab(b, paint, put, [x0, x1], [0, 0.022], z, 0.004); };

// --- Behind and over the board: where the lines come in. ---
function lead(kit) {
  const b = shop(), z0 = 1.98, z1 = 2.6, l0 = 1.55, l1 = 2.85;
  slab(b, "walnut", wallW, [l0, l1], [0.012, 0.032], [z0, z1], 0.006);
  for (const z of [z0 + 0.05, z1 - 0.05]) slab(b, "brass", wallW, [l0 + 0.03, l1 - 0.03], [0.032, 0.036], [z - 0.008, z + 0.008], 0.001);
  // A hundred lightning arresters: two brass plates with teeth, a hair's breadth apart, on rubber.
  for (let k = 0; k < 100; k++) {
    const x = l0 + 0.09 + (k % 20) * 0.059, z = z1 - 0.13 - Math.floor(k / 20) * 0.092, p = (y, dx = 0, dz = 0) => wallW(x + dx, y, z + dz);
    b.box("rubber", [S0 + 0.032, S0 + 0.038], about(x, 0.019), about(z, 0.03));
    for (const w of both) b.box("brass", [S0 + 0.038, S0 + 0.0415], order(x + w * 0.0015, x + w * 0.015), about(z, 0.012));
    b.turned("brass", p(0.0415, -0.008), p(0.054, -0.008), [[0, 0.004], [0.4, 0.0035], [0.5, 0.006], [1, 0.005]], 7, 3).turned("brass", p(0.0415, 0.008), p(0.05, 0.008), [[0, 0.003], [1, 0.0035]], 6, 3);
    b.rod("bright", p(0.04, 0, -0.022), p(0.04, 0, -0.03), 0.002, 0.002, 4, 0);
  }
  // Laced cables: down from the arresters into the back of the case, and up to the roof.
  const cable = (points, r, bend = 0.12) => { b.pipe("green", points, r, { bend, n: 14 }); };
  cable([wallW(2.2, 0.05, z0 + 0.02), wallW(2.2, 0.07, 1.5), [-1.2, 2.2, 1.3], [-0.95, 2.2, 1.28], [board.back + 0.01, 2.2, 1.28]], 0.03);
  cable([wallW(2.0, 0.06, z1 - 0.02), wallW(2.0, 0.07, 3.0), wallW(2.0, 0.07, H + 0.01)], 0.034); cable([wallW(2.4, 0.06, z1 - 0.02), wallW(2.4, 0.07, 3.0), wallW(2.4, 0.07, H + 0.01)], 0.034);
  for (const [l, z] of [[2.0, 2.7], [2.0, 2.95], [2.0, 3.2], [2.4, 2.7], [2.4, 2.95], [2.4, 3.2]]) b.ring("rope", wallW(l, 0.068, z), Z, 0.0345, 0.0028, 18, 5);
  for (const z of [1.9, 1.75, 1.62]) b.ring("rope", wallW(2.2, 0.066, z), Z, 0.0305, 0.0026, 16, 5);
  // The ground plate's wire, which goes to the pipe of the water company.
  b.pipe("copper", [wallW(l1 - 0.05, 0.036, z0 + 0.05), wallW(l1 - 0.09, 0.02, z0 - 0.03), wallW(l1 - 0.09, 0.02, 0.02)], 0.003, { bend: 0.03, n: 6 });

  // --- The cells for the transmitter, in jars on a shelf by the partition. ---
  const [c0, c1] = cells.l, [k0, k1] = cells.s, mid = (k0 + k1) / 2;
  for (const z of [0.12, 0.52]) b.block("board", [k0, k1], [c0, c1], [z - 0.022, z], 0.003);
  for (const l of [c0 + 0.02, c1 - 0.02]) b.block("board", [k0, k1], about(l, 0.014), [0, 0.86], 0.003);
  b.block("board", [k0, k1 + 0.02], [c0 - 0.02, c1 + 0.02], [0.86, 0.885], 0.004);
  const jars = [];
  for (const [z, n] of [[0.12, 6], [0.52, 6]]) for (let i = 0; i < n; i++) {
    const l = c0 + 0.09 + i * 0.143, p = (h) => [mid, l, z + h];
    b.turned("water", p(0.004), p(0.115), [[0, 0.049], [1, 0.049]], 18, 1); // sal ammoniac in water
    b.turned("porcelain", p(0.006), p(0.165), [[0, 0.031], [0.95, 0.031], [1, 0.029]], 16, 1); // the porous pot
    b.block("coal", about(mid, 0.016), about(l, 0.005), [z + 0.16, z + 0.19], 0.002).turned("brass", p(0.186), p(0.205), [[0, 0.007], [0.5, 0.004], [1, 0.006]], 8, 1);
    b.rod("tin", [mid + 0.036, l + 0.02, z + 0.02], [mid + 0.036, l + 0.02, z + 0.2], 0.005, 0.005, 8);
    if (i) b.pipe("green", [[mid + 0.036, l + 0.02 - 0.143, z + 0.195], [mid + 0.03, l - 0.06, z + 0.235], p(0.2)], 0.0022, { bend: 0.03, n: 5 });
    const ring = [[0.052, 0], [0.052, 0.13], [0.043, 0.145], [0.045, 0.16]];
    for (let j = 0; j < 10; j++) for (let k = 1; k < 4; k++) { const q = (a, [r, h]) => [mid + r * cos((a * TAU) / 10), l + r * sin((a * TAU) / 10), z + h]; jars.push([q(j, ring[k - 1]), q(j + 1, ring[k - 1]), q(j + 1, ring[k]), q(j, ring[k])]); }
  }
  b.pipe("green", [[mid + 0.036, c1 - 0.07, 0.72], [mid, c1 + 0.06, 0.8], [-1.3, 1.5, 0.35], [-0.9, 1.85, 0.3], [board.back + 0.01, 1.85, 0.3]], 0.0035, { bend: 0.12, n: 6 });
  kit.jars = jars;

  // --- The night bell and its hammer, the clock. ---
  const [bs, bl, bz] = bell, on = (y, dl = 0, dz = 0) => [bs + y, bl + dl, bz + dz];
  b.block("walnut", [bs - 0.01, bs + 0.02], about(bl, 0.075), [bz - 0.19, bz + 0.08], 0.006).block("walnut", [bs + 0.02, bs + 0.07], about(bl, 0.05), [bz - 0.175, bz - 0.075], 0.008);
  b.turned("bright", on(0.035), on(0.075), [[0, 0.075], [0.15, 0.074], [0.5, 0.06], [0.85, 0.028], [1, 0.004]], 30).rod("brass", on(0.02), on(0.082), 0.005, 0.005, 8);
  kit.add(b, "The lines");
  const beat = kit.pivot(...on(0.045, 0, -0.1)), h = shop(on(0.045, 0, -0.1));
  beat.name = "moves";
  h.rod("bright", on(0.045, 0, -0.1), on(0.045, 0.045, -0.072), 0.002, 0.002, 6).ball("bright", on(0.045, 0.05, -0.069), 0.0085, 8);
  kit.add(h, "moves", beat);
  kit.places.bell = bell;
  kit.grab("bell", on(0.04, 0, -0.04), [0.1, 0.17, 0.28]);
  return beat;
}

function timepiece(kit) {
  const [s, l, z] = clock, r = 0.15, b = shop();
  // An octagon with a drop below it, where the pendulum goes behind a small glass.
  b.cut("walnut", "s", [s - 0.01, s + 0.075], Array.from({ length: 8 }, (_, i) => { const w = PI / 8 + (i * PI) / 4; return [l + 0.215 * cos(w), z + 0.215 * sin(w)]; }), { bevel: 0.012 });
  b.cut("walnut", "s", [s - 0.01, s + 0.055], [[l - 0.1, z - 0.18], [l + 0.1, z - 0.18], [l + 0.1, z - 0.3], [l + 0.05, z - 0.36], [l - 0.05, z - 0.36], [l - 0.1, z - 0.3]].reverse(), { bevel: 0.006 });
  b.turned("brass", [s + 0.072, l, z], [s + 0.09, l, z], [[0, r + 0.02], [0.7, r + 0.014], [1, r]], 40).rod("soot", [s + 0.056, l, z - 0.26], [s + 0.0565, l, z - 0.26], 0.045, 0.045, 24, 3);
  kit.add(b, "The clock");
  sheetDial(kit, [s + 0.079, l, z], r);
  const hands = [[0.55, 0.05], [0.86, 0.032]].map(([long, wide], k) => {
    const x = s + 0.083 + 0.003 * k, h = shop([x, l, z]);
    h.cut("black", "s", [x, x + 0.0015], [[l - r * wide * 0.6, z - r * 0.18], [l + r * wide * 0.6, z - r * 0.18], [l + r * wide * 1.3, z + r * long * 0.7], [l, z + r * long], [l - r * wide * 1.3, z + r * long * 0.7]]);
    const node = kit.pivot(x, l, z);
    node.name = "moves";
    kit.add(h, "moves", node);
    return node;
  });
  const bob = kit.pivot(s + 0.059, l, z - 0.12), p = shop([s + 0.059, l, z - 0.12]);
  bob.name = "moves";
  p.rod("brass", [s + 0.059, l, z - 0.22], [s + 0.059, l, z - 0.25], 0.0018, 0.0018, 5).turned("brass", [s + 0.057, l, z - 0.265], [s + 0.062, l, z - 0.265], [[0, 0.02], [0.6, 0.019], [1, 0.01]], 20, 3);
  kit.add(p, "moves", bob);
  return { hands, bob };
}
function sheetDial(kit, at, r) {
  const n = 256, texture = drawing(n, n, (c) => {
    c.clearRect(0, 0, n, n); c.fillStyle = "#e4dcc6"; c.beginPath(); c.arc(128, 128, 126, 0, TAU); c.fill();
    c.strokeStyle = c.fillStyle = "#1a1714"; c.lineWidth = 2;
    for (const q of [118, 109]) { c.beginPath(); c.arc(128, 128, q, 0, TAU); c.stroke(); }
    for (let i = 0; i < 60; i++) { const a = (i * PI) / 30; c.lineWidth = i % 5 ? 1.5 : 5; c.beginPath(); c.moveTo(128 + 109 * sin(a), 128 - 109 * cos(a)); c.lineTo(128 + 118 * sin(a), 128 - 118 * cos(a)); c.stroke(); }
    c.font = `bold 26px ${serif}`; c.textAlign = "center"; c.textBaseline = "middle";
    ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((t, i) => { const a = (i * PI) / 6; c.save(); c.translate(128 + 90 * sin(a), 128 - 90 * cos(a)); c.rotate(a); c.fillText(t, 0, 0); c.restore(); });
  });
  return kit.label(texture, at, Y, Z, 2 * r, 2 * r);
}

// --- What the operator has about her: the chair, the books, the list. ---
function sitting(kit) {
  const b = shop(), [cs, cl] = chair.at, z = chair.seat;
  // A high chair with a cane seat, its back to the street.
  const at = (x, y, h) => [cs + x, cl + y, h];
  for (const y of both) {
    b.turned("walnut", at(-0.17, y * 0.18, 0), at(-0.145, y * 0.16, z), [[0, 0.012], [0.1, 0.018], [0.45, 0.02], [0.8, 0.013], [0.84, 0.02], [1, 0.018]], 11, 1);
    b.pipe("walnut", [at(0.22, y * 0.17, 0), at(0.17, y * 0.165, z), at(0.21, y * 0.16, z + 0.28), at(0.27, y * 0.15, z + 0.47)], 0.0165, { bend: 0.12, n: 10 });
    for (const h of [0.16, 0.27]) b.rod("walnut", at(-0.16, y * 0.175, h), at(0.2, y * 0.168, h), 0.0085, 0.0085, 8);
  }
  for (const h of [0.21, 0.31]) b.rod("walnut", at(-0.158, -0.17, h), at(-0.158, 0.17, h), 0.0095, 0.0095, 8);
  b.cut("walnut", "z", [z - 0.018, z + 0.014], [[cs - 0.19, cl - 0.19], [cs + 0.19, cl - 0.175], [cs + 0.19, cl + 0.175], [cs - 0.19, cl + 0.19]], { holes: [[[cs - 0.15, cl - 0.15], [cs + 0.155, cl - 0.14], [cs + 0.155, cl + 0.14], [cs - 0.15, cl + 0.15]]], bevel: 0.006 });
  for (let i = 0; i < 22; i++) { const q = -0.146 + i * 0.0139; b.rod("ash", at(-0.152, q, z + 0.004), at(0.157, q * 0.95, z + 0.004), 0.0022, 0.0022, 4, 0).rod("ash", at(q, -0.152, z + 0.0065), at(q, 0.152, z + 0.0065), 0.0022, 0.0022, 4, 0); }
  b.surface("walnut", [0.41, 0.43, 0.5, 0.515].map((h) => Array.from({ length: 11 }, (_, i) => { const y = -0.155 + 0.031 * i; return at(0.235 + 0.1 * (h - 0.4) + 0.9 * (0.024 - y * y), y, z + h); }))).surface("walnut", [0.515, 0.5, 0.43, 0.41].map((h) => Array.from({ length: 11 }, (_, i) => { const y = -0.155 + 0.031 * i; return at(0.254 + 0.1 * (h - 0.4) + 0.9 * (0.024 - y * y), y, z + h); })));
  for (let i = 0; i < 5; i++) { const y = (i - 2) * 0.055; b.turned("walnut", at(0.17, y, z), at(0.262, y, z + 0.42), [[0, 0.006], [0.5, 0.0085], [1, 0.006]], 7, 0); }
  // A cushion of red cloth.
  b.block("claret", [cs - 0.15, cs + 0.15], [cl - 0.15, cl + 0.15], [z + 0.012, z + 0.045], 0.016);

  // --- The small table at her right hand, with the printed rules and a lamp's worth of paper. ---
  const [s0, s1] = side.s, [l0, l1] = side.l, T0 = side.z;
  b.block("walnut", [s0 - 0.02, s1 + 0.02], [l0 - 0.02, l1 + 0.02], [T0 - 0.022, T0], 0.006); b.block("walnut", [s0 + 0.02, s1 - 0.02], [l0 + 0.02, l1 - 0.02], [T0 - 0.1, T0 - 0.022], 0.003);
  for (const s of [s0 + 0.035, s1 - 0.035]) for (const l of [l0 + 0.035, l1 - 0.035]) leg(b, "walnut", [s, l], 0, T0 - 0.03, 0.02);
  b.block("board", [s0 + 0.03, s1 - 0.03], [l0 + 0.03, l1 - 0.03], [0.2, 0.218], 0.003);
  const mid = [(s0 + s1) / 2, (l0 + l1) / 2];
  // Lockwood's book in green cloth, open at the switch-board, on a sloping rest.
  const slope = (x, q, h = 0) => [mid[0] + 0.1 - q, mid[1] - 0.02 + x, T0 + 0.03 + q * 0.42 + h];
  b.face("walnut", slope(-0.17, 0), slope(0.17, 0), slope(0.17, 0.23), slope(-0.17, 0.23)); for (const x of [-0.17, 0.17]) b.face("walnut", slope(x, 0, 0), slope(x, 0.23, 0), [slope(x, 0.23)[0], slope(x, 0.23)[1], T0], [slope(x, 0)[0], slope(x, 0)[1], T0]);
  b.block("walnut", about(slope(0, 0)[0] + 0.006, 0.007), [mid[1] - 0.19, mid[1] + 0.15], [T0 + 0.02, T0 + 0.05], 0.002);
  b.face("green", slope(-0.142, 0.012, 0.004), slope(0.142, 0.012, 0.004), slope(0.142, 0.212, 0.004), slope(-0.142, 0.212, 0.004));
  for (const k of both) b.surface("cream", [0.018, 0.205].map((q) => Array.from({ length: 7 }, (_, i) => { const x = i / 6; return slope(k * (0.002 + 0.13 * x), q, 0.007 + 0.013 * sin(PI * (0.2 + 0.78 * x))); })));
  kit.add(b, "Chair and table");
  // Its two pages, pp. 84 and 85 of Lockwood, from the scan.
  for (const k of both) {
    const n = [0.42, 0, 1], u = 1 / Math.hypot(...n);
    scanned(kit, picture(scan("lockwood"), pictureOf(scan("lockwood"), k > 0 ? 85 : 84)), 594, 800, slope(k * 0.0655, 0.111, 0.0205), Y, [-1 * u, 0, 0.42 * u], [0.123, 0.166]);
  }
  kit.grab("books", slope(-0.02, 0.11, 0.03), [0.26, 0.32, 0.14]);
  // A second book lies flat below the rest: how to work this board.
  const c = shop(), L = [l1 - 0.115, l1 - 0.005], S = [s0 + 0.29, s1 - 0.01];
  c.block("claret", S, L, [T0, T0 + 0.004], 0.001).block("cream", [S[0] + 0.004, S[1] - 0.004], [L[0] + 0.003, L[1] - 0.004], [T0 + 0.004, T0 + 0.021], 0.001).block("claret", S, L, [T0 + 0.021, T0 + 0.025], 0.001);
  // A bell-metal cup with pencils, and the slips on which calls were counted.
  c.turned("copper", [s0 + 0.06, l0 + 0.06, T0], [s0 + 0.06, l0 + 0.06, T0 + 0.085], [[0, 0.028], [0.1, 0.026], [0.9, 0.031], [1, 0.034]], 18, 2);
  for (let i = 0; i < 3; i++) c.rod(["claret", "green", "ash"][i], [s0 + 0.06, l0 + 0.06, T0 + 0.01], [s0 + 0.06 + 0.03 * cos(i * 2.2), l0 + 0.06 + 0.03 * sin(i * 2.2), T0 + 0.16], 0.0038, 0.0038, 6);

  // --- The stand with the list. It leans toward her on the left. ---
  const { l, z: lz, wide, high } = list, w = -0.62, right = [sin(-w), cos(w), 0], face = [cos(w), -sin(-w), 0], base = [-0.36, l - 0.03];
  const p = (x, y, h) => [base[0] + right[0] * x + face[0] * -y * -1, base[1] + right[1] * x + face[1] * y, h];
  leg(c, "walnut", base, 0.05, lz - high / 2, 0.024);
  for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3 + 0.4; c.pipe("walnut", [[base[0], base[1], 0.2], [base[0] + 0.12 * cos(a), base[1] + 0.12 * sin(a), 0.14], [base[0] + 0.22 * cos(a), base[1] + 0.22 * sin(a), 0.012]], 0.013, { bend: 0.06, n: 8 }); }
  c.face("walnut", p(-wide / 2 - 0.02, 0, lz - high / 2 - 0.02), p(wide / 2 + 0.02, 0, lz - high / 2 - 0.02), p(wide / 2 + 0.02, 0, lz + high / 2 + 0.02), p(-wide / 2 - 0.02, 0, lz + high / 2 + 0.02));
  for (const x of both) stick(c, "walnut", p(x * (wide / 2 + 0.012), 0.004, lz - high / 2 - 0.03), p(x * (wide / 2 + 0.012), 0.004, lz + high / 2 + 0.03), 0.024, 0.018, face);
  for (const x of both) stick(c, "walnut", p(-wide / 2 - 0.02, 0.004, lz + x * (high / 2 + 0.012)), p(wide / 2 + 0.02, 0.004, lz + x * (high / 2 + 0.012)), 0.024, 0.018, face);
  kit.add(c, "Books and list");
  sheet(kit, 1024, 1496, p(0, 0.006, lz), right, Z, [wide, high], (q, W) => {
    text(q, "SUNSET TELEPHONE COMPANY", W / 2, 46, 34, { bold: true }); text(q, "Subscribers at Seattle, March 1883. Call by NUMBER.", W / 2, 86, 25);
    q.strokeStyle = INK; q.lineWidth = 2; q.beginPath(); q.moveTo(30, 108); q.lineTo(W - 30, 108); q.moveTo(W / 2, 118); q.lineTo(W / 2, 1480); q.stroke();
    subscribers.forEach((s, i) => { const k = i >= 45 ? 1 : 0, x = 30 + (k * W) / 2, y = 136 + (i - 45 * k) * 30; text(q, String(s.n), x + 34, y, 25, { bold: true, align: "right", ink: "#8a1f12" }); text(q, s.name.replace(/ \(.*/, ""), x + 48, y, 23, { align: "left", most: W / 2 - 92 }); });
  }, "#e6dcc0");
  kit.grab("list", p(0, 0.01, lz), [0.42, 0.44, high]);
}

// --- The Western Union: its counter to the public, the operator's table, a gravity battery. ---
function union(kit) {
  const b = shop(), { s: [s0, s1], l: [l0, l1], z } = counter;
  b.block("walnut", [s0 - 0.05, s1 + 0.07], [l0 - 0.05, l1], [z - 0.035, z], 0.01);
  b.box("oak", [s0 + 0.02, s1], [l0, l1], [0, z - 0.035]);
  for (const [k, put, span] of [[0, (x, y, h) => [s1 + y, x, h], [l0, l1]], [1, (x, y, h) => [x, l0 - y, h], [s0 + 0.02, s1]]]) {
    slab(b, "walnut", put, span, [0, 0.03], [0, 0.13], 0.005); slab(b, "walnut", put, span, [0, 0.02], [z - 0.13, z - 0.035], 0.004);
    const n = k ? 1 : 4;
    for (let i = 0; i <= n; i++) { const x = span[0] + 0.045 + ((span[1] - span[0] - 0.09) * i) / n; slab(b, "walnut", put, about(x, 0.045), [0, 0.018], [0.13, z - 0.13], 0.004); }
    for (let i = 0; i < n; i++) { const a = span[0] + 0.045 + ((span[1] - span[0] - 0.09) * i) / n + 0.075, c = a + (span[1] - span[0] - 0.09) / n - 0.15; if (c - a > 0.1) slab(b, "walnut", put, [a, c], [0, 0.01], [0.2, z - 0.2], 0.008); }
  }
  // Blanks on a slope with a chained pencil, a spindle, a bell to ring for service.
  const cs = (s0 + s1) / 2 + 0.05;
  for (let i = 0; i < 3; i++) { const l = l0 + 0.45 + i * 0.3; b.shade = 0.95 - 0.1 * i; b.block(["rope", "white", "cream"][i], about(cs, 0.075), about(l, 0.11), [z, z + 0.008 + 0.007 * i], 0.001); }
  b.shade = 1;
  b.turned("cast", [cs - 0.05, l0 + 0.18, z], [cs - 0.05, l0 + 0.18, z + 0.02], [[0, 0.045], [0.6, 0.042], [1, 0.012]], 18, 1).rod("bright", [cs - 0.05, l0 + 0.18, z], [cs - 0.05, l0 + 0.18, z + 0.17], 0.0022, 0.0006, 6);
  for (let i = 0; i < 6; i++) { const w = i * 0.7, h = z + 0.03 + i * 0.012, q = (x, y) => [cs - 0.05 + x * cos(w) - y * sin(w), l0 + 0.18 + x * sin(w) + y * cos(w), h + 0.002 * x * 10]; b.face(i % 2 ? "cream" : "rope", q(-0.06, -0.035), q(0.05, -0.035), q(0.05, 0.035), q(-0.06, 0.035)); }
  b.turned("walnut", [cs + 0.09, l0 + 0.2, z], [cs + 0.09, l0 + 0.2, z + 0.014], [[0, 0.042], [1, 0.038]], 20, 1).turned("bright", [cs + 0.09, l0 + 0.2, z + 0.022], [cs + 0.09, l0 + 0.2, z + 0.055], [[0, 0.04], [0.3, 0.037], [0.8, 0.02], [1, 0.005]], 22).rod("brass", [cs + 0.09, l0 + 0.2, z + 0.05], [cs + 0.09, l0 + 0.2, z + 0.068], 0.004, 0.006, 8);

  // The rail with a gate that keeps the public from the board.
  const { s, l: [r0, r1], z: rz } = rail;
  b.block("walnut", about(s, 0.035), [r0, r1], [rz - 0.03, rz], 0.009).block("walnut", about(s, 0.022), [r0, r1], [0.1, 0.135], 0.004);
  for (let l = r0 + 0.09; l < r1 - 0.05; l += 0.115) b.turned("walnut", [s, l, 0.135], [s, l, rz - 0.03], [[0, 0.011], [0.08, 0.017], [0.16, 0.01], [0.5, 0.0185], [0.84, 0.01], [0.92, 0.017], [1, 0.011]], 10, 0);
  b.block("walnut", about(s, 0.045), [r1, r1 + 0.09], [0, rz + 0.06], 0.006).turned("walnut", [s, r1 + 0.045, rz + 0.06], [s, r1 + 0.045, rz + 0.16], [[0, 0.03], [0.1, 0.045], [0.2, 0.02], [0.55, 0.044], [0.85, 0.032], [1, 0.002]], 18, 1);

  // --- The operator's table under the north window. ---
  const { s: [t0, t1], l: [u0, u1], z: h } = telegraph;
  b.block("oak", [t0 - 0.03, t1 + 0.03], [u0 - 0.03, u1], [h - 0.028, h], 0.006).block("oak", [t0 + 0.03, t1 - 0.03], [u0 + 0.03, u1 - 0.01], [h - 0.12, h - 0.028], 0.003);
  for (const x of [t0 + 0.05, t1 - 0.05]) for (const y of [u0 + 0.05, u1 - 0.05]) leg(b, "oak", [x, y], 0, h - 0.03, 0.028);
  const set = (x) => {
    const y = u0 + 0.24, q = (a, c, e = 0) => [x + a, y + c, h + e];
    // The key: a lever on a brass frame, with its black knob toward the operator.
    b.block("brass", about(x, 0.028), [y - 0.06, y + 0.06], [h, h + 0.005], 0.0015).block("brass", about(x, 0.005), [y - 0.07, y + 0.06], [h + 0.021, h + 0.028], 0.002);
    for (const k of both) b.block("brass", about(x + k * 0.017, 0.003), about(y, 0.007), [h + 0.004, h + 0.034], 0.001);
    b.rod("bright", q(-0.022, 0, 0.025), q(0.022, 0, 0.025), 0.003, 0.003, 8).turned("rubber", q(0, -0.078, 0.026), q(0, -0.078, 0.042), [[0, 0.008], [0.3, 0.015], [0.8, 0.016], [1, 0.012]], 18, 1).turned("brass", q(0, 0.045, 0.02), q(0, 0.045, 0.045), [[0, 0.003], [0.6, 0.003], [0.65, 0.008], [1, 0.007]], 12, 1);
    // The sounder: two coils, an armature lever and its anvil, in a box that throws the sound.
    const o = x + 0.24; b.block("walnut", about(o, 0.06), [y + 0.02, y + 0.17], [h, h + 0.014], 0.003);
    for (const k of both) b.turned("green", [o + k * 0.019, y + 0.12, h + 0.014], [o + k * 0.019, y + 0.12, h + 0.062], [[0, 0.0165], [0.08, 0.0165], [0.1, 0.0145], [0.9, 0.0145], [0.92, 0.0165], [1, 0.0165]], 16, 3);
    b.block("brass", about(o, 0.005), [y + 0.03, y + 0.15], [h + 0.07, h + 0.078], 0.001).block("bright", about(o, 0.034), about(y + 0.12, 0.007), [h + 0.066, h + 0.07], 0.001);
    b.pipe("brass", [[o, y + 0.04, h + 0.014], [o, y + 0.04, h + 0.095], [o, y + 0.075, h + 0.095]], 0.0045, { bend: 0.015, n: 8 });
    for (const k of both) b.pipe("green", [[x + k * 0.02, y + 0.06, h + 0.004], [x + k * 0.04, y + 0.2, h + 0.004], [x + k * 0.04, u1 - 0.02, h + 0.004]], 0.0018, { bend: 0.03, n: 5 });
  };
  set(t0 + 0.45); set(t0 + 1.35);
  b.block("cream", [t0 + 0.85, t0 + 1.08], [u0 + 0.06, u0 + 0.36], [h, h + 0.02], 0.001);
  // Gravity cells under the table: copper below, a zinc crowfoot above, blue and clear between.
  for (let i = 0; i < 9; i++) {
    const x = t0 + 0.14 + i * 0.215, y = u1 - 0.17, q = (e) => [x, y, e];
    b.turned("water", q(0.142), q(0.24), [[0, 0.064], [1, 0.064]], 20, 1).turned("tin", q(0.315), q(0.335), [[0, 0.05], [0.4, 0.03], [1, 0.012]], 5, 1).rod("tin", q(0.33), q(0.365), 0.006, 0.006, 8);
    b.pipe("green", [[x + 0.05, y, 0.15], [x + 0.058, y, 0.37], [x + 0.13, y, 0.39], [x + 0.215, y, 0.36]], 0.0024, { bend: 0.03, n: 5 });
    for (let j = 0; j < 12; j++) for (const [e, f, r, v] of [[0.14, 0.34, 0.068, 0.068], [0.34, 0.352, 0.068, 0.071]]) { const g = (a, k, c) => [x + k * cos((a * TAU) / 12), y + k * sin((a * TAU) / 12), c]; kit.jars.push([g(j, r, e), g(j + 1, r, e), g(j + 1, v, f), g(j, v, f)]); }
  }
  b.block("board", [t0 + 0.04, t1 - 0.04], [u1 - 0.27, u1 - 0.07], [0.12, 0.14], 0.003);
  kit.places.sounder = [t0 + 0.69, u0 + 0.36, h + 0.05];
  // A round stool.
  const o = [t0 + 0.75, u0 - 0.3];
  b.turned("oak", [...o, 0.47], [...o, 0.505], [[0, 0.14], [0.4, 0.165], [1, 0.155]], 24, 1); for (let i = 0; i < 4; i++) { const w = PI / 4 + (i * PI) / 2; b.turned("oak", [o[0] + 0.17 * cos(w), o[1] + 0.17 * sin(w), 0], [o[0] + 0.1 * cos(w), o[1] + 0.1 * sin(w), 0.47], [[0, 0.011], [0.4, 0.018], [1, 0.013]], 9, 0); } b.ring("oak", [...o, 0.17], Z, 0.142, 0.009, 24, 6);
  kit.add(b, "The Western Union");
}

// --- The rest of the room. ---
function office(kit) {
  const b = shop();
  stove(b, [...heater.at, 0], { r: heater.r, high: heater.high, way: PI * 0.8, pipe: 0.075, line: [[...heater.at, 2.75], [heater.at[0], L0 - 0.02, 2.75]] });
  b.turned("black", [4.55, L0 + 0.62, 0], [4.55, L0 + 0.62, 0.3], [[0, 0.09], [0.05, 0.11], [1, 0.15]], 18, 2); for (let i = 0; i < 16; i++) { let k = 0; const w = TAU * chance(i, 1), r = 0.1 * chance(i, 2); b.lump("coal", [4.55 + r * cos(w), L0 + 0.62 + r * sin(w), 0.27], 0.035, () => chance(i + k++, 3)); }
  // The bench for those who wait.
  const { s: [s0, s1], z } = bench;
  for (let i = 0; i < 4; i++) slab(b, "ash", wallS, [s0, s1], [0.07 + i * 0.085, 0.146 + i * 0.085], [z - 0.026, z], 0.005);
  for (let i = 0; i < 3; i++) slab(b, "ash", wallS, [s0, s1], [0.055 - 0.012 * i, 0.073 - 0.012 * i], [z + 0.1 + i * 0.115, z + 0.18 + i * 0.115], 0.004);
  for (const x of [s0 + 0.08, s1 - 0.08]) { for (const y of [0.1, 0.37]) slab(b, "ash", wallS, about(x, 0.022), [y - 0.022, y + 0.022], [0, z - 0.026], 0.004); stick(b, "ash", wallS(x, 0.09, z - 0.1), wallS(x, 0.04, z + 0.42), 0.042, 0.03, X); }

  // --- The manager's desk, with pigeon holes over it. ---
  const { s: [d0, d1], z: dz } = desk, deep = desk.l[1] - L0;
  slab(b, "walnut", wallS, [d0 - 0.02, d1 + 0.02], [0.01, deep], [dz - 0.03, dz], 0.007);
  for (const [x0, x1] of [[d0, d0 + 0.4], [d1 - 0.4, d1]]) {
    slab(b, "walnut", wallS, [x0, x1], [0.03, deep - 0.03], [0.06, dz - 0.03], 0.004); slab(b, "walnut", wallS, [x0 - 0.01, x1 + 0.01], [0.02, deep - 0.015], [0, 0.07], 0.004);
    for (let i = 0; i < 3; i++) { const g = [0.09 + i * 0.21, 0.28 + i * 0.21]; slab(b, "walnut", wallS, [x0 + 0.025, x1 - 0.025], [deep - 0.03, deep - 0.018], g, 0.005); b.turned("brass", wallS((x0 + x1) / 2, deep - 0.018, (g[0] + g[1]) / 2), wallS((x0 + x1) / 2, deep + 0.006, (g[0] + g[1]) / 2), [[0, 0.006], [0.4, 0.006], [0.6, 0.014], [1, 0.01]], 14, 3); }
  }
  slab(b, "walnut", wallS, [d0, d1], [0.012, 0.024], [dz, dz + 0.42], 0.003); slab(b, "walnut", wallS, [d0 - 0.02, d1 + 0.02], [0.01, 0.25], [dz + 0.42, dz + 0.445], 0.006);
  for (let i = 0; i <= 8; i++) { const x = d0 + ((d1 - d0) * i) / 8; slab(b, "walnut", wallS, about(min(d1 - 0.006, max(d0 + 0.006, x)), 0.006), [0.024, 0.22], [dz, dz + 0.42], 0.001); if (i < 8) for (let j = 0; j < 3; j++) { const e = dz + 0.14 * j; if (j) slab(b, "walnut", wallS, [x + 0.006, x + (d1 - d0) / 8 - 0.006], [0.024, 0.215], [e - 0.005, e + 0.005], 0.001); if (chance(i, j + 2) < 0.72) { b.shade = 0.9; slab(b, ["cream", "white", "rope"][(i + j) % 3], wallS, [x + 0.02, x + (d1 - d0) / 8 - 0.02], [0.04, 0.17 + 0.04 * chance(i, j)], [e + 0.006, e + 0.012 + 0.07 * chance(j, i)], 0.001); b.shade = 1; } } }
  // A day book, an ink stand, a green blotter.
  const m = (d0 + d1) / 2; b.box("green", about(m, 0.27), [L0 + 0.3, L0 + 0.62], [dz, dz + 0.004]);
  for (const k of both) { b.box("claret", order(m + k * 0.002, m + k * 0.2), [L0 + 0.32, L0 + 0.6], [dz + 0.004, dz + 0.007]); b.surface("cream", [0.33, 0.59].map((y) => Array.from({ length: 7 }, (_, i) => { const x = i / 6; return wallS(m + k * (0.002 + 0.19 * x), y, dz + 0.01 + 0.016 * sin(PI * (0.2 + 0.78 * x))); }))); }
  for (const [x, p] of [[0.42, "jacket"], [0.5, "claret"]]) b.turned(p, wallS(m + x, 0.35, dz), wallS(m + x, 0.35, dz + 0.055), [[0, 0.03], [0.55, 0.031], [0.72, 0.014], [1, 0.017]], 16, 1);
  b.rod("ash", wallS(m + 0.42, 0.355, dz + 0.03), wallS(m + 0.47, 0.42, dz + 0.17), 0.004, 0.0024, 6);
  // Its chair, turned a little away.
  const at = (x, y, h) => { const w = 1.9, c = [m - 0.1, 0.35]; return [c[0] + x * cos(w) - y * sin(w), c[1] + x * sin(w) + y * cos(w), h]; };
  for (const x of both) for (const y of both) b.turned("oak", at(x * 0.19, y * 0.18, 0), at(x * 0.15, y * 0.15, 0.44), [[0, 0.011], [0.2, 0.017], [0.55, 0.019], [1, 0.013]], 9, 0);
  b.cut("oak", "z", [0.44, 0.472], Array.from({ length: 16 }, (_, i) => { const w = (i * TAU) / 16; return at(0.21 * cos(w), 0.21 * sin(w), 0).slice(0, 2); }), { bevel: 0.008 });
  for (let i = 0; i < 7; i++) { const w = PI / 2 + ((i + 0.5) * PI) / 7; b.turned("oak", at(0.17 * cos(w), 0.18 * sin(w), 0.47), at(0.24 * cos(w), 0.235 * sin(w), 0.76), [[0, 0.006], [0.5, 0.01], [1, 0.006]], 7, 0); }
  b.pipe("oak", Array.from({ length: 11 }, (_, i) => { const w = PI / 2 - 0.12 + (i * (PI + 0.24)) / 10; return at(0.245 * cos(w), 0.24 * sin(w), 0.77); }), 0.018, { bend: 0.03, n: 10 });

  // --- A telephone for those who have none, by the door: a message for a coin. ---
  const put = (x, y, h) => wallE(3.1 - x, y, h), solid = (paint, x, y, h, bevel = 0.005) => slab(b, paint, put, x, y, h, bevel);
  solid("walnut", [-0.105, 0.105], [0, 0.02], [1.02, 1.86]); solid("walnut", [-0.09, 0.09], [0.02, 0.14], [1.56, 1.79], 0.007); solid("walnut", [-0.08, 0.08], [0.14, 0.152], [1.57, 1.78]);
  for (const k of both) b.turned("bright", put(k * 0.047, 0.152, 1.735), put(k * 0.047, 0.184, 1.735), [[0, 0.04], [0.35, 0.039], [0.75, 0.024], [1, 0.004]], 22).studs("brass", [put(k * 0.047, 0.182, 1.735)], [-1, 0, 0], 0.006, 0.8);
  b.rod("bright", put(0, 0.158, 1.66), put(0, 0.166, 1.735), 0.0022, 0.0022, 6).ball("bright", put(0, 0.166, 1.74), 0.0075, 8);
  b.rod("brass", put(0.09, 0.08, 1.64), put(0.118, 0.08, 1.64), 0.006, 0.006, 8).rod("brass", put(0.115, 0.08, 1.64), put(0.115, 0.08, 1.58), 0.005, 0.005, 8).turned("walnut", put(0.115, 0.08, 1.58), put(0.15, 0.08, 1.58), [[0, 0.008], [0.4, 0.0115], [1, 0.008]], 12, 1);
  solid("walnut", [-0.055, 0.055], [0.02, 0.085], [1.3, 1.45], 0.006); solid("walnut", [-0.05, 0.05], [0.085, 0.094], [1.305, 1.445]); b.turned("rubber", put(0, 0.094, 1.385), put(0, 0.11, 1.385), [[0, 0.032], [0.5, 0.032], [1, 0.028], [0.8, 0.02], [0.2, 0.007]], 26);
  b.pipe("brass", [put(-0.09, 0.07, 1.62), put(-0.118, 0.07, 1.62), put(-0.125, 0.1, 1.625)], 0.004, { bend: 0.01, n: 6 }); b.pipe("brass", [put(-0.09, 0.07, 1.62), put(-0.118, 0.07, 1.62), put(-0.125, 0.04, 1.625)], 0.004, { bend: 0.01, n: 6 });
  b.turned("rubber", put(-0.12, 0.07, 1.65), put(-0.12, 0.07, 1.49), [[0, 0.012], [0.04, 0.02], [0.12, 0.014], [0.7, 0.015], [0.78, 0.018], [0.86, 0.03], [0.95, 0.032], [1, 0.024]], 18, 1);
  b.pipe("green", [put(-0.12, 0.07, 1.65), put(-0.135, 0.09, 1.68), put(-0.15, 0.09, 1.5), put(-0.12, 0.07, 1.32), put(-0.07, 0.04, 1.28), put(-0.04, 0.03, 1.32)], 0.0032, { bend: 0.05, n: 6 });
  solid("walnut", [-0.09, 0.09], [0.02, 0.15], [1.03, 1.2], 0.006); b.cut("walnut", "l", about(3.1, 0.1), [[S1 - 0.02, 1.215], [S1 - 0.18, 1.205], [S1 - 0.18, 1.215], [S1 - 0.02, 1.25]], { bevel: 0.002 });
  // Frames for what hangs on the walls.
  frame(b, wallW, [2.98, 3.44], [1.42, 2.06]); frame(b, wallE, [2.62, 2.86], [1.5, 1.82], 0.018); frame(b, wallS, [3.3, 4.2], [1.5, 2.14]); frame(b, wallN, [2.2, 2.62], [1.28, 1.6], 0.018); frame(b, wallS, [0.45, 1.0], [1.5, 2.24]);
  kit.add(b, "The office");
  sheet(kit, 720, 1000, wallW(3.21, 0.008, 1.74), Y, Z, [0.46, 0.64], (c, w) => {
    text(c, "TO THE OPERATORS", w / 2, 58, 46, { bold: true });
    let y = 128;
    for (const rule of ["Answer every call at once. The first words are: Number, please?", "Say the number back, so that the subscriber may know that it was heard.", "Ring once, and take a minute before you ring again.", "Do not call more than three times.", "Raise the cam as soon as the two have begun to speak.", "Before you pull a plug, listen, and ask: All through?", "What you hear over the wires stays in this room.", "The office is open at all hours, day and night."]) { text(c, "•", 40, y, 30, { align: "left" }); y = lines(c, rule, 66, y, 30, w - 110); }
  });
  sheet(kit, 384, 512, wallE(2.74, 0.008, 1.66), [0, -1, 0], Z, [0.24, 0.32], (c, w) => { text(c, "PUBLIC", w / 2, 60, 52, { bold: true }); text(c, "TELEPHONE", w / 2, 116, 52, { bold: true }); lines(c, "Those who are not subscribers may speak from here with any office in the town for a moderate charge.", 34, 200, 32, w - 62); text(c, "Pay at the counter.", w / 2, 456, 32); });
  sheet(kit, 1024, 728, wallS(3.75, 0.008, 1.82), [-1, 0, 0], Z, [0.9, 0.64], (c, w, h) => {
    // A map of the telegraph up the coast, no more than a sketch.
    c.strokeStyle = "#4a6a74"; c.lineWidth = 3; c.beginPath(); c.moveTo(250, 40); c.bezierCurveTo(150, 170, 210, 260, 290, 330); c.bezierCurveTo(230, 440, 260, 560, 330, 700); c.stroke();
    c.strokeStyle = "#a3341f"; c.lineWidth = 5; c.beginPath(); c.moveTo(330, 90); c.lineTo(410, 170); c.lineTo(400, 235); c.lineTo(390, 330); c.lineTo(420, 480); c.lineTo(400, 690); c.moveTo(420, 480); c.lineTo(620, 420); c.lineTo(980, 450); c.moveTo(410, 170); c.lineTo(640, 230); c.stroke();
    for (const [n, x, y, big] of [["Victoria", 330, 90], ["SEATTLE", 410, 170, 1], ["Tacoma", 400, 235], ["Olympia", 390, 330], ["PORTLAND", 420, 480, 1], ["Walla Walla", 620, 420]]) { c.fillStyle = INK; c.beginPath(); c.arc(x, y, big ? 9 : 6, 0, TAU); c.fill(); text(c, n, x + 18, y - 4, big ? 30 : 24, { align: "left", bold: !!big }); }
    text(c, "WESTERN UNION", 760, 80, 48, { bold: true }); text(c, "LINES ON THE NORTH PACIFIC COAST", 760, 126, 21); c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(14, 14, w - 28, h - 28);
  });
  sheet(kit, 512, 390, wallN(2.41, 0.008, 1.44), [1, 0, 0], Z, [0.42, 0.32], (c, w) => { text(c, "WET CELLS.", w / 2, 80, 50, { bold: true }); lines(c, "Fill them on Mondays. Blue below, clear above. Do not shake the jars.", 40, 160, 34, w - 78); });
  sheet(kit, 560, 740, wallS(0.725, 0.008, 1.87), [-1, 0, 0], Z, [0.55, 0.74], (c, w) => {
    text(c, "MARCH", w / 2, 70, 64, { bold: true }); text(c, "1883", w / 2, 130, 48);
    const wide = 70, x0 = w / 2 - 3 * wide; ["S", "M", "T", "W", "T", "F", "S"].forEach((d, i) => text(c, d, x0 + i * wide, 210, 34, { bold: true }));
    for (let d = 1; d <= 31; d++) { const i = d + 3, x = x0 + (i % 7) * wide, y = 270 + Math.floor(i / 7) * 82; text(c, String(d), x, y, 40, { ink: i % 7 ? INK : "#a3341f" }); if (d === 7) { c.strokeStyle = "#a3341f"; c.lineWidth = 5; c.beginPath(); c.arc(x, y - 2, 32, 0, TAU); c.stroke(); } }
  });
}

// --- The bookshelf on the wall behind the small table: four books, each as large as its scan
// says and as thick as its leaves make it. Cloth and lettering of the spines are ours. ---
function books(kit) {
  const b = shop(), [s0, s1] = shelf.s, [l0, l1] = shelf.l, z = shelf.z, back = s0 + 0.012;
  b.block("walnut", [s0, s1], [l0, l1], [z - 0.02, z], 0.004).block("walnut", [s0, s1 - 0.03], [l0, l1], [shelf.low - 0.02, shelf.low], 0.004);
  // Two sides with a hollow in their front edge, and a rail at the back.
  for (const l of [l0 + 0.01, l1 - 0.01]) b.cut("walnut", "l", about(l, 0.01), [[s0, z - 0.42], [s0 + 0.05, z - 0.42], [s1 - 0.05, z - 0.36], [s1 - 0.02, z - 0.27], [s1 - 0.06, z - 0.16], [s1 - 0.01, z - 0.04], [s1, z + 0.02], [s1 - 0.05, z + 0.07], [s1 - 0.09, z + 0.2], [s0 + 0.05, z + 0.29], [s0, z + 0.29]], { bevel: 0.003 });
  b.block("walnut", [s0, back], [l0 + 0.02, l1 - 0.02], [z + 0.19, z + 0.25], 0.003);
  let l = l0 + 0.045;
  for (const book of [scan("meetings"), scan("poole"), scan("lockwood")]) {
    const [high, deep, thick] = book.size, front = s1 - 0.022, S = [front - deep, front], L = [l, l + thick], top = z + high;
    b.block(book.paint, S, [L[0], L[0] + 0.0025], [z, top], 0.001).block(book.paint, S, [L[1] - 0.0025, L[1]], [z, top], 0.001).block(book.paint, [front - 0.004, front], L, [z, top], 0.0018);
    b.box("cream", [S[0] + 0.004, front - 0.003], [L[0] + 0.002, L[1] - 0.002], [z + 0.003, top - 0.004]);
    // The title runs down the spine.
    const w = 1024, h = Math.round((w * (thick - 0.003)) / (high - 0.004)), [name, title, year] = book.spine;
    sheet(kit, w, h, [front + 0.0006, l + thick / 2, z + high / 2], [0, 0, -1], Y, [high - 0.004, thick - 0.003], (c) => {
      c.fillStyle = book.cloth; c.fillRect(0, 0, w, h);
      c.fillStyle = "#c9a04e"; for (const x of [26, 40, w - 44, w - 30]) c.fillRect(x, 0, 4, h);
      const size = min(h * 0.5, 62), ink = "#dcb662";
      if (h > 200) { text(c, name, w / 2 - 50, h * 0.34, size * 1.05, { bold: true, ink, most: 720 }); text(c, title, w / 2 - 50, h * 0.66, size * 0.9, { ink, most: 720 }); }
      else { text(c, name, 62, h / 2, size, { bold: true, ink, align: "left", most: 230 }); text(c, title, 545, h / 2, size * 0.8, { ink, most: 490 }); }
      text(c, year, w - 62, h / 2, size * 0.86, { ink, align: "right", most: 130 });
    }, book.cloth);
    kit.grab("scan-" + book.id, [front - deep / 2, l + thick / 2, z + high / 2], [deep + 0.02, thick + 0.004, high + 0.02]);
    l += thick + 0.0015;
  }
  // An iron book end. Then the rules of Victoria, a thin pamphlet that shows its cover.
  b.block("black", [s1 - 0.13, s1 - 0.03], [l + 0.001, l + 0.004], [z, z + 0.13], 0.001).block("black", [s1 - 0.13, s1 - 0.03], [l, l + 0.07], [z, z + 0.002], 0.0005);
  const thin = scan("victoria"), [high, wide, thick] = thin.size, tilt = 0.3, mid = l + 0.115 + wide / 2, u = 1 / Math.hypot(1, tilt);
  const lean = (x, h, d = 0) => [s1 - 0.075 - (tilt * h - d) * u, mid + x, z + 0.001 + (h + tilt * d) * u];
  const sheetOf = (d0, d1, paint, e) => { const c = (x, h, d) => lean(x * (wide / 2 - e), h ? high - e : e, d); b.face(paint, c(-1, 0, d1), c(1, 0, d1), c(1, 1, d1), c(-1, 1, d1)).face(paint, c(1, 0, d0), c(1, 0, d1), c(-1, 0, d1), c(-1, 0, d0)).face(paint, c(1, 1, d1), c(1, 1, d0), c(-1, 1, d0), c(-1, 1, d1)).face(paint, c(1, 0, d1), c(1, 0, d0), c(1, 1, d0), c(1, 1, d1)).face(paint, c(-1, 0, d0), c(-1, 0, d1), c(-1, 1, d1), c(-1, 1, d0)); };
  sheetOf(0, thick, "cream", 0.001); sheetOf(thick, thick + 0.0005, "olive", 0);
  scanned(kit, picture(thin, 0), 496, 800, lean(0, high / 2, thick + 0.0011), Y, [-tilt * u, 0, u], [wide, high], "#c4b795");
  b.block("walnut", about(s1 - 0.058, 0.007), about(mid, wide / 2 + 0.02), [z, z + 0.011], 0.002); // the strip that keeps it from sliding
  kit.grab("scan-victoria", lean(0, high / 2, 0.01), [0.11, wide + 0.02, high + 0.02]);
  // Below: boxes with the slips on which calls were counted, and a ball of twine.
  for (const [k, words] of [[0, "SLIPS"], [1, "TICKETS"]]) {
    const x = l0 + 0.13 + k * 0.17, L = about(x, 0.07), Z0 = shelf.low;
    b.block(k === 1 ? "drab" : "olive", [s0 + 0.02, s1 - 0.055], L, [Z0, Z0 + 0.1], 0.002).block(k === 1 ? "drab" : "olive", [s0 + 0.017, s1 - 0.052], [L[0] - 0.003, L[1] + 0.003], [Z0 + 0.072, Z0 + 0.104], 0.002);
    sheet(kit, 256, 110, [s1 - 0.0513, x, Z0 + 0.036], Y, Z, [0.084, 0.036], (c, w, h) => { c.strokeStyle = INK; c.lineWidth = 3; c.strokeRect(6, 6, w - 12, h - 12); text(c, words, w / 2, h / 2 + 2, 46, { bold: true }); });
  }
  b.ball("rope", [s1 - 0.1, l1 - 0.11, shelf.low + 0.04], 0.04, 18);
  kit.add(b, "The bookshelf");
}

export function buildFurniture(kit) {
  const beat = lead(kit), { hands, bob } = timepiece(kit);
  sitting(kit);
  union(kit);
  office(kit);
  books(kit);
  kit.group.add(jars(kit));
  kit.places.board = [board.face, across(0), 1.3];
  let blow = 0;
  return {
    show(exchange, time, dt) {
      const t = 9 + time / 3600;
      hands[0].rotation.x = -TAU * ((t % 12) / 12);
      hands[1].rotation.x = -TAU * (t % 1);
      bob.rotation.x = 0.11 * sin(time * 4.6);
      // The hammer trembles while the bell rings.
      const ringing = exchange.ctl.night && exchange.lines.some((l) => l.drop);
      blow = ringing ? 0.16 * Math.abs(sin(time * 41)) : 0;
      beat.rotation.x = blow;
    },
  };
}
const jars = (kit) => {
  const pos = [], normal = [];
  for (const q of kit.jars) {
    const u = q[1].map((x, i) => x - q[0][i]), v = q[3].map((x, i) => x - q[0][i]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], k = Math.hypot(...n) || 1;
    for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(q[i][0], q[i][2], -q[i][1]); normal.push(n[0] / k, n[2] / k, -n[1] / k); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(normal), 3)); g.setAttribute("uv", new T.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  const mesh = new T.Mesh(g, kit.glass);
  mesh.name = "Jars";
  return mesh;
};
