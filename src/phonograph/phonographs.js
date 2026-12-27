import * as T from "three";
import { drawing, plate, shop } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { cos, lining, piece, PI, raised, sin, toned } from "../hotel/hotelWood.js";
import { cushion, oilLamp } from "./furnish.js";
import { sheets } from "./surfaces.js";
import { high, lamps, levels, machine as its, rack, tower, trunk } from "./towerPlan.js";
import { cylinders, foils } from "./records.js";
// The two machines in the little room, on one stand, and what they play in the rack beside them.
// Until 1896 it is a tinfoil phonograph of the small kind that Edison's company sold for the
// parlor from 1879 on: a drum on a threaded shaft, a mouthpiece, and a crank. Then it is an
// Edison Home Phonograph in its first case, of which the lid is a box of its own, held by clips.
// The case has the measures of the one in the Smithsonian, 17 1/2 by 8 3/4 inches, and the
// cylinder its 2 3/16 by 4 1/4. All the rest is taken by eye.
const [mx, my] = its.at, [H, W] = its.half, TOP = its.high, Z = levels.bell;
// A point of the stand: x to its front, y to the right of who stands before it, z up.
const put = (x, y, z) => [mx + x, my + y, Z + z];
const BED = TOP + 0.172, AXIS = BED + 0.07; // the top of the case, and the middle of the cylinder over it
export const CYLINDER = { r: 0.0278, long: 0.108, from: -0.012 }; // and where its left end lies
const TRAVEL = CYLINDER.long - 0.014; // of the reproducer, from the first groove to the last
const DRUM = { r: 0.038, long: 0.1, axis: TOP + 0.098, travel: 0.05 }; // of the tinfoil phonograph
export const horn = put(0.1, -0.12, TOP + 0.44);

const serif = (px, bold = "") => `${bold} ${px}px Georgia, "Times New Roman", serif`;
const hand = (px) => `italic ${px}px "Snell Roundhand", "Apple Chancery", Georgia, serif`;
function lines(c, text, x, y, wide, step) {
  const words = text.split(" "), rows = [""];
  for (const w of words) { const next = (rows.at(-1) + " " + w).trim(); if (c.measureText(next).width > wide && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = next; }
  rows.forEach((row, i) => c.fillText(row, x, y + i * step));
  return y + rows.length * step;
}
const paper = (c, w, h, color, seed) => {
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "rgba(60,35,12,.13)";
  for (let k = 0; k < 46; k++) c.fillRect(w * chance(k, seed), h * chance(seed, k + 9), 40 * chance(k, 5) + 3, 1.5);
};
// The slip that somebody has pasted on the lid of a box.
const slip = (record, i) => drawing(256, 256, (c, w) => {
  paper(c, w, w, ["#b5a785", "#ad9d76", "#bcb08f"][i % 3], i);
  c.fillStyle = "#1f1710";
  c.textAlign = "center";
  c.textBaseline = "alphabetic";
  c.font = serif(104, "bold");
  c.fillText(String(i + 1), w / 2, 112);
  c.font = hand(31);
  lines(c, record.title, w / 2, 152, 190, 32);
});
// The band around the box, as far as one sees it from the front.
const band = (record, i) => drawing(256, 320, (c, w, h) => {
  paper(c, w, h, "#a38a5c", i + 20);
  c.fillStyle = c.strokeStyle = "#3a1d12";
  c.lineWidth = 3;
  c.strokeRect(9, 9, w - 18, h - 18);
  c.textAlign = "center";
  c.font = serif(27, "bold");
  let y = lines(c, record.title, w / 2, 64, 205, 30);
  c.font = serif(21, "italic");
  y = lines(c, record.by, w / 2, y + 12, 205, 24);
  c.font = serif(21);
  c.fillText(`${record.maker ? `${record.maker.split(" ")[0]} ` : ""}${record.n ?? ""}`.trim(), w / 2, Math.min(h - 28, y + 22));
});
// The envelope of the foil. The words are those on the envelope of 1878 that kept the real one.
const envelope = () => drawing(640, 384, (c, w, h) => {
  paper(c, w, h, "#b39c6a", 3);
  c.strokeStyle = "rgba(50,28,10,.5)";
  c.lineWidth = 3;
  c.strokeRect(5, 5, w - 10, h - 10);
  c.fillStyle = "#231812";
  c.textAlign = "center";
  c.font = hand(34);
  c.fillText("June 22, 1878", w / 2, 50);
  c.font = serif(42, "bold");
  c.fillText("RECORDED FOR ALL TIME.", w / 2, 122);
  c.font = serif(27);
  ["Specimen of", "Sound Vibrations on Tin Foil", "Spoken by the"].forEach((t, i) => c.fillText(t, w / 2, 170 + i * 34));
  c.font = serif(40, "bold");
  c.fillText("Edison Phonograph", w / 2, 288);
  c.font = serif(24);
  c.fillText("409 North Fourth Street, St. Louis.", w / 2, 338);
});
const banner = () => drawing(1024, 256, (c, w, h) => {
  c.clearRect(0, 0, w, h);
  c.fillStyle = "#8e1d18";
  c.strokeStyle = "#d9b45c";
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(60, 92), c.quadraticCurveTo(w / 2, 10, w - 60, 92), c.lineTo(w - 100, 150), c.lineTo(w - 60, 214), c.quadraticCurveTo(w / 2, 132, 60, 214), c.lineTo(100, 150), c.closePath();
  c.fill(), c.stroke();
  c.fillStyle = "#e8c874";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = serif(68, "bold");
  c.fillText("Edison Home Phonograph", w / 2, 116, w - 250);
});
const group = (kit, name, parent) => { const node = new T.Group(); node.name = name; parent.add(node); return node; };
// A funnel of thin metal or pasteboard from a to b, seen from without and within.
const funnel = (b, paint, a, e, r0, r1, flare = 1.7) => {
  const n = 9, k = Array.from({ length: n + 1 }, (_, i) => [i / n, r0 + (r1 - r0) * (i / n) ** flare]);
  b.turned(paint, a, e, k, 30);
  b.shade *= 0.72;
  b.turned(paint, a, e, k.map(([t, r]) => [t, r - 0.0015]).reverse(), 30);
  b.shade /= 0.72;
  b.ring(paint, e, [e[0] - a[0], e[1] - a[1], e[2] - a[2]], r1, 0.0022, 30, 6);
};

// --- The tinfoil phonograph. ---
function tinfoil(kit, home) {
  const A = put(0, 0, DRUM.axis), at = (x, y, z) => put(x, y, DRUM.axis + z), b = shop(), half = DRUM.long / 2, pillar = half + DRUM.travel / 2 + 0.014;
  b.block("black", [mx - 0.075, mx + 0.095], [my - pillar - 0.022, my + pillar + 0.022], [Z + TOP + 0.006, Z + TOP + 0.022], 0.005);
  for (const x of [-0.06, 0.08]) for (const y of [-pillar - 0.008, pillar + 0.008]) b.turned("black", put(x, y, TOP), put(x, y, TOP + 0.008), [[0, 0.011], [1, 0.013]], 12);
  // A line of gold round the iron.
  for (const [x, y] of [[[-0.068, 0.088], [-pillar - 0.015, -pillar - 0.013]], [[-0.068, 0.088], [pillar + 0.013, pillar + 0.015]], [[-0.068, -0.066], [-pillar - 0.015, pillar + 0.015]], [[0.086, 0.088], [-pillar - 0.015, pillar + 0.015]]])
    b.box("gilt", x.map((v) => mx + v), y.map((v) => my + v), [Z + TOP + 0.0218, Z + TOP + 0.0226]);
  // The two bearings. The left one has the thread in which the shaft goes.
  for (const s of [-1, 1]) {
    const y = s * pillar;
    b.cut("black", "l", [my + y - 0.008, my + y + 0.008], [[-0.034, TOP + 0.02], [0.034, TOP + 0.02], [0.012, DRUM.axis - 0.012], [0.014, DRUM.axis + 0.006], [0.006, DRUM.axis + 0.016], [-0.006, DRUM.axis + 0.016], [-0.014, DRUM.axis + 0.006], [-0.012, DRUM.axis - 0.012]].map(([x, z]) => [mx + x, Z + z]), { bevel: 0.003 });
    b.turned("brass", at(0, y - 0.011, 0), at(0, y + 0.011, 0), [[0, 0.0095], [1, 0.0095]], 16, 1);
  }
  const base = kit.add(b, "Tinfoil phonograph", home);
  // What turns and goes along: the shaft, the drum in its foil, a wheel that evens the hand, and the crank.
  const slide = group(kit, "Drum and shaft", home), spin = kit.pivot(...A, slide), d = shop(A), end = half + DRUM.travel + 0.05;
  d.rod("steel", at(0, -end - 0.012, 0), at(0, end, 0), 0.0055, 0.0055, 12);
  for (let i = 0; i < 30; i++) { const y = -end + 0.002 + i * 0.0026; d.ring("worn", at(0, y, 0), [0, 1, 0], 0.0056, 0.0007, 12, 4); }
  d.turned("brass", at(0, -half, 0), at(0, half, 0), [[0, DRUM.r - 0.003], [0.02, DRUM.r], [0.98, DRUM.r], [1, DRUM.r - 0.003]], 40, 1);
  const turn = kit.add(d, "Drum", spin), w = shop(A), far = -end - 0.006;
  w.turned("black", at(0, far - 0.007, 0), at(0, far + 0.007, 0), [[0, 0.036], [0, 0.044], [0.2, 0.046], [0.8, 0.046], [1, 0.044], [1, 0.036], [0, 0.036]], 36);
  for (let i = 0; i < 4; i++) { const q = (i * PI) / 2; w.rod("black", at(0, far, 0), at(0.038 * cos(q), far, 0.038 * sin(q)), 0.0045, 0.0035, 8); }
  w.turned("black", at(0, far - 0.009, 0), at(0, far + 0.009, 0), [[0, 0.01], [1, 0.01]], 14, 1);
  w.block("steel", [mx - 0.006, mx + 0.006], [my + end - 0.004, my + end + 0.003], [Z + DRUM.axis - 0.066, Z + DRUM.axis + 0.012], 0.002);
  w.turned("walnut", at(0, end + 0.002, -0.058), at(0, end + 0.052, -0.058), [[0, 0.006], [0.2, 0.0095], [0.7, 0.011], [1, 0.006]], 14, 1);
  const crank = kit.add(w, "Crank of the drum", spin);
  // The sheet, with a seam, and the traces of the point in rows as the cornet was loud or low.
  const f = shop(A), n = 34, wide = DRUM.long - 0.012;
  for (let i = 0; i < n; i++) {
    const y = -wide / 2 + (i * wide) / n, groove = i > 3 && i < 29;
    f.shade = groove ? 0.62 + 0.3 * chance(i, 4) : 0.95;
    f.turned("tin", at(0, y, 0), at(0, y + wide / n, 0), groove ? [[0, DRUM.r + 0.0012], [0.5, DRUM.r + 0.0006], [1, DRUM.r + 0.0012]] : [[0, DRUM.r + 0.0012], [1, DRUM.r + 0.0012]], 44);
  }
  f.shade = 0.7;
  f.box("tin", [mx + DRUM.r - 0.0005, mx + DRUM.r + 0.002], [my - wide / 2, my + wide / 2], [Z + DRUM.axis - 0.002, Z + DRUM.axis + 0.002]);
  const foil = kit.add(f, "Sheet of tinfoil", spin);
  // The mouthpiece on its arm, with a small funnel of tin, or nobody would hear it across a room.
  const P = put(0.078, 0, TOP + 0.026), nod = kit.pivot(...P, home), m = shop(P), face = DRUM.r + 0.0125;
  m.rod("steel", put(0.078, -0.03, TOP + 0.026), put(0.078, 0.03, TOP + 0.026), 0.005, 0.005, 10);
  for (const s of [-1, 1]) m.block("black", [P[0] - 0.006, P[0] + 0.006], [P[1] + s * 0.02 - 0.005, P[1] + s * 0.02 + 0.005], [P[2], Z + DRUM.axis - 0.02], 0.002);
  m.turned("black", at(face, 0, 0), at(face + 0.016, 0, 0), [[0, 0.02], [0.1, 0.031], [0.75, 0.031], [1, 0.022]], 28, 1);
  m.turned("brass", at(face - 0.002, 0, 0), at(face, 0, 0), [[0, 0.018], [1, 0.02]], 22, 1);
  m.rod("steel", at(face, 0, 0), at(DRUM.r + 0.0014, 0, 0), 0.0016, 0.0004, 6);
  m.shade = 0.9;
  funnel(m, "tin", at(face + 0.014, 0, 0), at(face + 0.135, 0, 0.055), 0.012, 0.046, 1.25);
  const mouth = kit.add(m, "Mouthpiece", nod);
  kit.grab("turn", at(0, end + 0.02, -0.02), [0.13, 0.07, 0.15], crank);
  kit.grab("turn", at(0, 0, 0), [0.08, 0.12, 0.08], turn);
  kit.grab("needle", at(face + 0.06, 0, 0.02), [0.13, 0.1, 0.1], mouth);
  return {
    base,
    show(machine) {
      spin.rotation.z = -machine.turned * 2 * PI;
      // To the left as the foil speaks, so that the point goes over it from left to right.
      slide.position.z = (machine.along - 0.5) * DRUM.travel;
      nod.rotation.z = -0.3 * machine.lift;
      foil.visible = !!machine.record;
    },
  };
}

// --- The Home Phonograph. ---
function homePhonograph(kit, home) {
  const b = lining(), OAK = 1.25, [cx, cy] = [0.111, 0.222], box = (x, y, z, e = 0.004, paint = "oak") => b.block(paint, x.map((v) => mx + v), y.map((v) => my + v), z.map((v) => Z + v), e);
  toned(b, OAK, () => {
    box([-cx - 0.012, cx + 0.012], [-cy - 0.012, cy + 0.012], [TOP, TOP + 0.022], 0.007);
    box([-cx - 0.004, cx + 0.004], [-cy - 0.004, cy + 0.004], [TOP + 0.022, TOP + 0.036], 0.006);
    box([-cx, cx], [-cy, cy], [TOP + 0.034, BED - 0.012]);
    box([-cx - 0.005, cx + 0.005], [-cy - 0.005, cy + 0.005], [BED - 0.018, BED - 0.004], 0.004);
  });
  // The clips from which it is called the suitcase, two before and two behind.
  for (const x of [-1, 1]) for (const y of [-0.15, 0.15]) {
    box([x * (cx + 0.005) - 0.003, x * (cx + 0.005) + 0.003], [y - 0.011, y + 0.011], [BED - 0.05, BED - 0.01], 0.001, "steel");
    b.rod("steel", put(x * (cx + 0.009), y - 0.013, BED - 0.03), put(x * (cx + 0.009), y + 0.013, BED - 0.03), 0.0026, 0.0026, 8);
  }
  const cabinet = kit.add(b, "Home Phonograph", home);
  // The bed plate and what stands on it.
  const p = shop(), at = (x, y, z) => put(x, y, AXIS + z), iron = (x, y, z, e = 0.003) => p.block("black", x.map((v) => mx + v), y.map((v) => my + v), z.map((v) => Z + v), e);
  iron([-cx + 0.008, cx - 0.008], [-cy + 0.008, cy - 0.008], [BED - 0.006, BED + 0.004]);
  for (const [x, y] of [[[-0.096, 0.096], [-0.206, -0.204]], [[-0.096, 0.096], [0.204, 0.206]], [[-0.096, -0.094], [-0.206, 0.206]], [[0.094, 0.096], [-0.206, 0.206]]]) p.box("gilt", x.map((v) => mx + v), y.map((v) => my + v), [Z + BED + 0.0036, Z + BED + 0.0046]);
  // Left and middle: the bearings of the shaft. Right: the gate that holds the end of the mandrel.
  const ROD = -0.052, ends = [-0.182, -0.03, 0.118];
  for (const y of ends) {
    iron([-0.016, 0.016], [y - 0.007, y + 0.007], [BED, AXIS + (y > 0 ? 0.008 : 0.016)]);
    iron([ROD - 0.01, 0.01], [y - 0.006, y + 0.006], [BED, BED + 0.026]);
    iron([ROD - 0.01, ROD + 0.01], [y - 0.006, y + 0.006], [BED, AXIS + 0.012]);
  }
  p.rod("bright", at(ROD, -0.19, 0), at(ROD, 0.126, 0), 0.0055, 0.0055, 12);
  // The straight edge on which the arm of the reproducer glides.
  iron([0.04, 0.046], [-0.03, 0.118], [AXIS - 0.03, AXIS - 0.012], 0.002);
  for (const y of [-0.026, 0.114]) iron([0.038, 0.048], [y - 0.006, y + 0.006], [BED, AXIS - 0.012]);
  kit.add(p, "Bed plate", home);
  // The mandrel with its pulley, the screw, and the cylinder on it.
  const A = at(0, 0, 0), spin = kit.pivot(...A, home), d = shop(A), { r, long, from } = CYLINDER;
  d.rod("bright", at(0, -0.19, 0), at(0, 0.122, 0), 0.0058, 0.0058, 12);
  for (let i = 0; i < 48; i++) d.ring("worn", at(0, -0.168 + i * 0.0027, 0), [0, 1, 0], 0.006, 0.0007, 12, 4);
  d.turned("bright", at(0, from - 0.006, 0), at(0, from + long + 0.008, 0), [[0, 0.0245], [0.04, 0.0245], [0.05, 0.0235], [0.98, 0.0212], [1, 0.0195]], 36, 1);
  d.turned("black", at(0, -0.205, 0), at(0, -0.19, 0), [[0, 0.03], [0.2, 0.031], [0.5, 0.027], [0.8, 0.031], [1, 0.03]], 30, 1);
  for (let i = 0; i < 6; i++) { const w = (i * PI) / 3; d.rod("gilt", at(0.012 * cos(w), -0.2055, 0.012 * sin(w)), at(0.024 * cos(w), -0.2055, 0.024 * sin(w)), 0.0016, 0.0016, 6); }
  const mandrel = kit.add(d, "Mandrel", spin), waxes = {};
  for (const wax of ["brown", "black"]) {
    const c = shop(A), paint = wax === "brown" ? "leather" : "rubber", n = 22, tone = wax === "brown" ? 1.45 : 1.05;
    c.shade = tone;
    // The two ends, with the hole through which the mandrel goes, and the rims without grooves.
    c.turned(paint, at(0, from, 0), at(0, from + 0.004, 0), [[0, 0.0236], [0, r - 0.0012], [0.3, r], [1, r]], 44);
    c.turned(paint, at(0, from + long - 0.005, 0), at(0, from + long, 0), [[0, r], [0.7, r], [1, r - 0.0012], [1, 0.0214]], 44);
    // The grooves catch the light in bands, as loud and quiet parts do.
    for (let i = 0; i < n; i++) { const y0 = from + 0.004 + (i * (long - 0.009)) / n; c.shade = tone * (0.86 + 0.26 * chance(i, wax.length)); c.turned(paint, at(0, y0, 0), at(0, y0 + (long - 0.009) / n, 0), [[0, r - 0.0002], [0.5, r - 0.0003], [1, r - 0.0002]], 44); }
    // A few scratches along it, or nobody would see it turn.
    for (let i = 0; i < 5; i++) { const w = 2 * PI * chance(i, 31), y = from + 0.01 + 0.07 * chance(i, 12); c.shade = 1.9; c.rod(paint, at((r - 0.0001) * cos(w), y, (r - 0.0001) * sin(w)), at((r - 0.0001) * cos(w + 0.05), y + 0.012 + 0.02 * chance(i, 3), (r - 0.0001) * sin(w + 0.05)), 0.0004, 0.0004, 4); }
    waxes[wax] = kit.add(c, `Cylinder of ${wax} wax`, spin);
    waxes[wax].visible = false;
  }
  // The carriage: a sleeve on the rod behind, an arm over the cylinder with the reproducer in its
  // ring, and to the left another one that a nut lets ride on the screw. The horn goes along.
  const start = from + 0.007, slide = group(kit, "Carriage", home), R = at(ROD, 0, 0), nod = kit.pivot(...R, slide), a = shop(R), y0 = start, over = r + 0.013;
  a.rod("black", at(ROD, y0 - 0.15, 0), at(ROD, y0 + 0.022, 0), 0.0095, 0.0095, 16);
  a.cut("black", "l", [my + y0 - 0.151, my + y0 - 0.137], [[ROD - 0.006, 0.006], [ROD + 0.006, 0.012], [0.004, 0.0115], [0.01, 0.006], [0.002, 0.0062], [ROD + 0.008, 0]].map(([x, z]) => [mx + x, Z + AXIS + z]));
  for (const s of [-1, 1]) a.block("black", [mx + ROD, mx + 0.05], [my + y0 + s * 0.029 - 0.004, my + y0 + s * 0.029 + 0.004], [Z + AXIS + over + 0.002, Z + AXIS + over + 0.011], 0.002);
  a.block("black", [mx + ROD - 0.008, mx + ROD + 0.008], [my + y0 - 0.033, my + y0 + 0.033], [Z + AXIS, Z + AXIS + over + 0.011], 0.003);
  a.block("black", [mx + 0.042, mx + 0.05], [my + y0 - 0.033, my + y0 + 0.033], [Z + AXIS - 0.01, Z + AXIS + over + 0.011], 0.003);
  const reach = kit.add(a, "Arm of the reproducer", nod), s = shop(R);
  s.turned("bright", at(0, y0, over), at(0, y0, over + 0.014), [[0, 0.018], [0.08, 0.027], [0.8, 0.028], [1, 0.022]], 30, 1);
  s.turned("brass", at(0, y0, over + 0.014), at(0, y0, over + 0.03), [[0, 0.012], [0.3, 0.0085], [1, 0.0085]], 18);
  s.rod("steel", at(0.004, y0, over), at(0.001, y0, r - 0.0003), 0.0022, 0.0008, 6);
  // Fourteen inches of brass, turned to the left so that one sees what it plays.
  const e0 = at(0, y0, over + 0.028), e1 = at(0, y0, over + 0.06), to = [0.42, -0.62, 0.6], l = Math.hypot(...to), e2 = e1.map((v, i) => v + (to[i] / l) * 0.03), e3 = e1.map((v, i) => v + (to[i] / l) * 0.35);
  s.shade = 0.72;
  s.pipe("brass", [e0, e1, e2], 0.0088, { bend: 0.02, n: 14 });
  funnel(s, "brass", e2, e3, 0.009, 0.082, 2.1);
  const speaker = kit.add(s, "Reproducer and horn", nod);
  // The lever that lets the motor go, and the crank of the spring at the right side.
  const B = put(0.07, 0.165, BED + 0.004), lever = kit.pivot(...B, home), g = shop(B);
  g.turned("brass", B, [B[0], B[1], B[2] + 0.012], [[0, 0.009], [1, 0.007]], 12, 3);
  g.block("bright", [B[0] - 0.004, B[0] + 0.004], [B[1] - 0.04, B[1] + 0.012], [B[2] + 0.009, B[2] + 0.013], 0.0015);
  g.ball("bright", [B[0], B[1] - 0.04, B[2] + 0.013], 0.006, 6);
  const brake = kit.add(g, "Brake", lever), C = put(0.02, cy, TOP + 0.095), wind = kit.pivot(...C, home), k = shop(C), out = (x, y, z) => [C[0] + x, C[1] + y, C[2] + z];
  k.turned("steel", C, out(0, 0.008, 0), [[0, 0.013], [1, 0.011]], 14, 3);
  k.pipe("steel", [C, out(0, 0.034, 0), out(0, 0.04, -0.085), out(0, 0.05, -0.085)], 0.0048, { bend: 0.01, n: 8 });
  k.turned("walnut", out(0, 0.046, -0.085), out(0, 0.1, -0.085), [[0, 0.007], [0.2, 0.011], [0.7, 0.013], [1, 0.007]], 14, 1);
  const crank = kit.add(k, "Crank", wind);
  // The lid lies on the shelf of the stand, its name to the front.
  const q = lining(), low = SHELF + 0.004, arch = (x, h) => Array.from({ length: 13 }, (_, i) => { const t = (i * PI) / 12; return [x * cos(t), h + 0.055 * sin(t)]; });
  q.shade = OAK;
  q.cut("oak", "l", [my - cy, my + cy], [[-cx, low], [cx, low], ...arch(cx, low + 0.085)].map(([x, z]) => [mx + x, Z + z]), { bevel: 0.003 });
  q.block("oak", [mx - cx - 0.005, mx + cx + 0.005], [my - cy - 0.005, my + cy + 0.005], [Z + low - 0.002, Z + low + 0.012], 0.004);
  kit.add(q, "Lid", home);
  const name = plate(kit.paper(banner()), put(cx + 0.0012, 0, low + 0.05), [0, 1, 0], [0, 0, 1], 0.26, 0.065);
  kit.hang(name, home);
  kit.grab("crank", out(0, 0.055, -0.03), [0.2, 0.12, 0.2], crank);
  kit.grab("needle", at(0, y0, over + 0.035), [0.08, 0.075, 0.07], speaker);
  kit.grab("needle", at(0, y0, over), [0.09, 0.07, 0.03], reach);
  kit.grab("turn", at(0, 0.05, 0), [0.056, 0.13, 0.056], mandrel);
  kit.grab("turn", [B[0], B[1] - 0.015, B[2] + 0.01], [0.04, 0.08, 0.035], brake);
  return {
    cabinet,
    show(machine) {
      const { record } = machine;
      spin.rotation.z = -machine.turned * 2 * PI;
      slide.position.z = -machine.along * TRAVEL;
      nod.rotation.z = 0.34 * machine.lift;
      lever.rotation.y = machine.brake ? 0 : 0.5;
      wind.rotation.z = -machine.wound * 2 * PI;
      for (const [wax, mesh] of Object.entries(waxes)) mesh.visible = record?.wax === wax;
    },
  };
}

const SHELF = 0.24; // of the stand
export function buildPhonographs(kit) {
  // The stand: four turned legs, a shelf, and a top with a drawer under it.
  const b = lining();
  toned(b, 0.95, () => {
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const x = sx * (H - 0.045), y = sy * (W - 0.035);
      b.turned("walnut", put(x, y, 0), put(x, y, TOP - 0.13), [[0, 0.012], [0.04, 0.02], [0.08, 0.014], [0.3, 0.02], [0.36, 0.024], [0.42, 0.02], [0.6, 0.017], [0.86, 0.022], [0.92, 0.015], [1, 0.022]], 14);
      b.block("walnut", [mx + x - 0.022, mx + x + 0.022], [my + y - 0.022, my + y + 0.022], [Z + TOP - 0.135, Z + TOP - 0.02], 0.004);
      b.block("walnut", [mx + x - 0.02, mx + x + 0.02], [my + y - 0.02, my + y + 0.02], [Z + SHELF - 0.03, Z + SHELF + 0.012], 0.004);
    }
    b.block("walnut", [mx - H + 0.03, mx + H - 0.03], [my - W + 0.02, my + W - 0.02], [Z + SHELF - 0.018, Z + SHELF], 0.004);
    b.block("walnut", [mx - H + 0.04, mx + H - 0.045], [my - W + 0.03, my + W - 0.03], [Z + TOP - 0.12, Z + TOP - 0.02], 0.003);
    b.block("walnut", [mx - H, mx + H], [my - W, my + W], [Z + TOP - 0.022, Z + TOP], 0.007);
  });
  const face = (u, o, z) => put(H - 0.045 + o, u, z);
  toned(b, 1.15, () => { piece(b, "walnut", face, [-0.17, 0.17], [0, 0.008], [TOP - 0.108, TOP - 0.032]); raised(b, face, [-0.15, 0.15], [TOP - 0.098, TOP - 0.042], { y: 0.008, high: 0.005, edge: 0.012, paint: "walnut" }); });
  for (const u of [-0.09, 0.09]) b.ball("brass", face(u, 0.02, TOP - 0.07), 0.009, 6);
  // --- The rack, with a step for the row behind. ---
  const [r0, r1] = rack.x, [s0, s1] = rack.y, base = Z + rack.z, mid = (s0 + s1) / 2, STEP = 0.075;
  toned(b, 0.8, () => {
    b.block("oak", [r0 - 0.015, r1 + 0.015], [s0 - 0.015, s1 + 0.015], [base - 0.022, base], 0.006);
    for (const u of [r0 + 0.015, r1 - 0.015]) for (const v of [s0 + 0.015, s1 - 0.015]) b.block("oak", [u - 0.014, u + 0.014], [v - 0.014, v + 0.014], [Z, base - 0.02], 0.004);
    b.box("oak", [r0, r1], [s0, s1], [Z + 0.16, Z + 0.175]);
    b.block("oak", [r0, r1], [mid - 0.04, s1 - 0.02], [base, base + STEP], 0.004);
  });
  kit.add(b, "Stand and rack");

  const moves = kit.moving(), tin = group(kit, "tinfoil", moves), wax = group(kit, "wax", moves), old = tinfoil(kit, tin), young = homePhonograph(kit, wax);
  // The boxes of the cylinders, round and of pasteboard, in two rows of four.
  const WIDE = (r1 - r0) / 4, R = 0.036, TALL = 0.118, boxes = cylinders.map((record, i) => {
    const x = r0 + WIDE * ((i % 4) + 0.5), y = i < 4 ? s0 + 0.09 : mid + 0.045, z = base + (i < 4 ? 0 : STEP), n = shop([x, y, z]), up = (h) => [x, y, z + h];
    n.shade = 0.5 + 0.14 * chance(i, 6);
    n.turned("duck", up(0), up(TALL * 0.8), [[0, R - 0.0015], [0.02, R - 0.0005], [1, R - 0.0005]], 30, 2);
    n.shade *= 0.82;
    n.turned("duck", up(TALL * 0.72), up(TALL), [[0, R + 0.0006], [0.95, R + 0.0006], [1, R - 0.0006]], 30, 1);
    const mesh = kit.add(n, `Box ${i + 1}`, wax);
    kit.hang(plate(kit.paper(slip(record, i)), up(TALL + 0.0006), [1, 0, 0], [0, 1, 0], 0.047, 0.047), mesh);
    // The band is a flat sheet that touches the round box in the middle.
    kit.hang(plate(kit.paper(band(record, i)), [x, y - R - 0.0008, z + 0.043], [1, 0, 0], [0, 0, 1], 0.036, 0.062), mesh);
    kit.grab(`record-${i + 1}`, [x, y, z + TALL / 2], [WIDE * 0.96, 0.076, TALL], mesh);
    return { record, mesh, home: mesh.position.y };
  });
  // The foil lies in the envelope of its show, which leans on the step. Beside it a roll of new foil.
  const E = [(r0 + r1) / 2 - 0.04, mid - 0.075, base + 0.004], LEAN = 0.03, h = 0.15, n = lining(), point = (x, y, z) => [E[0] + x, E[1] + y + (LEAN * z) / h, E[2] + z];
  n.at = E;
  toned(n, 0.7, () => piece(n, "duck", point, [-0.125, 0.125], [0.0012, 0.003], [0, h]));
  const cover = kit.add(n, "Envelope of the foil", tin), slope = Math.hypot(LEAN, h);
  kit.hang(plate(kit.paper(envelope()), point(0, 0, h / 2), [1, 0, 0], [0, LEAN / slope, h / slope], 0.25, slope), cover);
  kit.grab("record-1", point(0, 0, h / 2), [0.25, 0.05, h], cover);
  const roll = shop(), ry = mid + 0.06, rz = base + STEP + 0.019;
  roll.shade = 0.85;
  roll.turned("tin", [r0 + 0.08, ry, rz], [r1 - 0.09, ry, rz], [[0, 0.006], [0, 0.018], [1, 0.018], [1, 0.006]], 22);
  roll.shade = 0.95;
  roll.surface("tin", [0, 0.012, 0.03, 0.055].map((v) => [r0 + 0.082, r1 - 0.092].map((x) => [x, ry - 0.004 - v, base + STEP + 0.0015 + 0.005 * sin(v * 70)])));
  kit.add(roll, "Roll of tinfoil", tin);
  return {
    // The state of machine.js, and what stands there in this year.
    show(machine, time, dt, there = machine.byHand ? foils : cylinders) {
      tin.visible = machine.byHand;
      wax.visible = !machine.byHand;
      (machine.byHand ? old : young).show(machine);
      for (const { record, mesh, home } of boxes) { mesh.visible = there.includes(record); mesh.position.y = home + (record === machine.record ? 0.03 : 0); }
      cover.position.x = cover.userData.home ??= cover.position.x;
      cover.position.x += machine.byHand && machine.record ? 0.03 : 0;
    },
  };
}

// What else there is in the little room. Its lamp hangs from the peak, over the heads of those
// who listen.
function hanging(b, g, at) {
  oilLamp(b, g, at, { shade: true });
  const [x, y, z] = at, top = high - 0.02;
  b.rod("brass", [x, y, top - 0.02], [x, y, top + 0.02], 0.035, 0.035, 12);
  b.rod("iron", [x, y, z + 0.3], [x, y, top], 0.004, 0.004, 6);
  b.ring("iron", [x, y, z - 0.105], [0, 0, 1], 0.075, 0.004, 20, 5);
  for (const s of [-1, 1]) b.pipe("iron", [[x, y + s * 0.075, z - 0.105], [x, y + s * 0.18, z + 0.0], [x, y + s * 0.13, z + 0.22], [x, y, z + 0.3]], 0.004, { bend: 0.06, n: 10 });
  // A tin cap keeps its smoke from the boards.
  b.turned("steel", [x, y, z + 0.25], [x, y, z + 0.3], [[0, 0.1], [0.4, 0.07], [1, 0.012]], 18);
}
export function buildThings(kit) {
  const b = lining(), g = lining(), sheet = sheets(kit), [X, Y] = tower.mid, z = Z;
  hanging(b, g, lamps[4].slice(0, 3));
  // A trunk behind the hatch, with a cushion for who likes to sit.
  const [t0, t1] = trunk.x, [u0, u1] = trunk.y, h = trunk.z;
  toned(b, 0.9, () => {
    b.block("leather", trunk.x, trunk.y, [z + 0.01, z + h * 0.62], 0.01);
    b.block("leather", trunk.x, trunk.y, [z + h * 0.635, z + h * 0.86], 0.02);
    for (const k of [0.12, 0.5, 0.88]) { const x = t0 + (t1 - t0) * k; b.box("ash", [x - 0.02, x + 0.02], [u0 - 0.005, u1 + 0.005], [z + 0.01, z + h * 0.86 + 0.005]); }
    b.block("brass", [(t0 + t1) / 2 - 0.035, (t0 + t1) / 2 + 0.035], [u0 - 0.009, u0], [z + h * 0.46, z + h * 0.74], 0.002);
    for (const x of [t0, t1]) for (const q of [z + 0.02, z + h * 0.56]) b.block("bronze", [x - 0.006, x + 0.006], [u0 - 0.006, u0 + 0.05], [q, q + 0.05], 0.001);
  });
  cushion(b, "plush", (x, y, q) => [x, y, q], [t0 + 0.01, t1 - 0.2], [u0 + 0.01, u1 - 0.01], [z + h * 0.86, z + h + 0.04], { square: 0.2 });
  // An album that somebody has left there.
  toned(b, 1.2, () => { b.block("moss", [t1 - 0.18, t1 - 0.01], [u0 + 0.06, u0 + 0.3], [z + h * 0.87, z + h * 0.87 + 0.035], 0.004); });
  // The rug before the machine.
  const [x0, x1, y0, y1] = [X - 0.46, X + 0.19, Y - 0.68, Y + 0.45], q = z + 0.006;
  sheet.face("rug", [[x0, y0, q], [x1, y0, q], [x1, y1, q], [x0, y1, q]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (const y of [y0, y1]) for (let i = 0; i < 44; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / 44; b.rod("cream", [x, y, z + 0.004], [x + 0.006 * (chance(i, 3) - 0.5), y + (y === y0 ? -0.03 : 0.03), z + 0.003], 0.002, 0.002, 3); }
  kit.add(b, "Lamps and things"), kit.clear(g, "Glass of the lamp"), sheet.done("Room under the bell");
}
