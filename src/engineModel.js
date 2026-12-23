import * as T from "three";
import { drawing, engineMaterial, glowMaterial, plate, shop } from "./workshop.js";
// The three engines and their cars, plank by plank. Each stands in its own frame:
// s forward from the rear coupler, l to the left, z up from the rail. The types,
// wheels and cylinders follow the sources in the README. The rest is an estimate
// after common practice of the 1870s.
const { PI, cos, sin, min, max, atan2, hypot, sqrt, abs } = Math;
const psi = 6.895;

export const shapes = {
  bode: {
    floor: 0.98, back: 2.2, cab: [0.7, 2.62], half: 1.02, boiler: [1.62, 0.43, 4.45], smoke: 5.02,
    stack: ["balloon", 4.74, 3.62], dome: 3.35, bell: 4.12, axles: [3.75, 2.95, 2.15], main: 1, cylinder: 4.7,
    saddle: true, frame: "red", rim: "red", cab_paint: "walnut", trim: "gold", roof: "black",
    letters: "GEO. C. BODE", number: "BALDWIN LOCOMOTIVE WORKS|No. 3603|PHILADELPHIA · 1874",
  },
  denny: {
    floor: 1.15, back: 3.35, cab: [1.6, 3.8], half: 1.06, boiler: [1.88, 0.52, 7.0], smoke: 7.75,
    stack: ["diamond", 7.38, 3.95], dome: 4.75, bell: 6.65, sand: 5.85, axles: [6.3, 5.4, 4.5], main: 1, cylinder: 7.36,
    truck: [2.05, 1.1], bunker: [0.32, 1.6], frame: "black", rim: "wine", cab_paint: "wine", trim: "gold", roof: "black", pilot: true,
    letters: "A. A. DENNY", number: "WM. MASON|TAUNTON · MASS.|1875", walschaerts: true,
  },
  seattle: {
    floor: 0.98, back: 2.2, cab: [0.72, 2.62], half: 1.04, boiler: [1.64, 0.45, 4.35], smoke: 4.98,
    stack: ["diamond", 4.68, 3.55], dome: 3.3, bell: 4.05, sand: 2.95, axles: [3.7, 2.15], main: 1, cylinder: 4.72,
    side: [2.68, 4.3], frame: "green", rim: "green", cab_paint: "green", trim: "gold", roof: "black",
    letters: "SEATTLE", number: "BALDWIN LOCOMOTIVE WORKS|No. 4108|PHILADELPHIA · 1877",
  },
};

const serif = "Georgia, 'Times New Roman', serif";
function lettering(words, wide, high, { ink = "#d8a742", ground = null, size = 0.74, border = false } = {}) {
  return drawing(wide, high, (c) => {
    if (ground) {
      c.fillStyle = ground;
      c.fillRect(0, 0, wide, high);
    }
    if (border) {
      c.strokeStyle = ink;
      c.lineWidth = high * 0.035;
      c.strokeRect(high * 0.05, high * 0.05, wide - high * 0.1, high * 0.9);
    }
    const rows = words.split("|");
    c.fillStyle = ink;
    c.textAlign = "center";
    c.textBaseline = "middle";
    rows.forEach((row, i) => {
      c.font = `bold ${(high * size) / rows.length}px ${serif}`;
      c.fillText(row, wide / 2, (high * (i + 0.54)) / rows.length, wide * 0.92);
    });
  });
}
// The dial of the steam gauge, in pounds, with a mark where the valve lifts.
const SWEEP = 1.5 * PI, FULL = 200;
// Radians clockwise from upright.
export const needle = (kPa) => (min(FULL, kPa / psi) / FULL - 0.5) * SWEEP;
const dial = (lifts) => drawing(256, 256, (c) => {
  c.translate(128, 128);
  c.fillStyle = "#efe6cf";
  c.beginPath();
  c.arc(0, 0, 127, 0, 2 * PI);
  c.fill();
  c.strokeStyle = c.fillStyle = "#221d18";
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (let p = 0; p <= FULL; p += 5) {
    const a = PI * 0.75 + (p / FULL) * SWEEP, big = p % 20 === 0;
    c.lineWidth = big ? 4 : 1.6;
    c.beginPath();
    c.moveTo(cos(a) * 118, sin(a) * 118);
    c.lineTo(cos(a) * (big ? 100 : 108), sin(a) * (big ? 100 : 108));
    c.stroke();
    if (p % 40 === 0) {
      c.font = `bold 23px ${serif}`;
      c.fillText(p, cos(a) * 80, sin(a) * 80);
    }
  }
  const a = PI * 0.75 + (lifts / FULL) * SWEEP;
  c.strokeStyle = "#a3201a";
  c.lineWidth = 6;
  c.beginPath();
  c.arc(0, 0, 113, a, PI * 2.25);
  c.stroke();
  c.fillStyle = "#4a4138";
  c.font = `13px ${serif}`;
  c.fillText("STEAM", 0, 36);
  c.fillText("LBS. PER SQ. INCH", 0, 53);
});
const cover = (title, color) => drawing(192, 264, (c) => {
  c.fillStyle = color;
  c.fillRect(0, 0, 192, 264);
  c.strokeStyle = c.fillStyle = "#e3c37b";
  c.lineWidth = 3;
  c.strokeRect(10, 10, 172, 244);
  c.lineWidth = 1;
  c.strokeRect(15, 15, 162, 234);
  c.textAlign = "center";
  const line = (text, y, size, font = "bold") => {
    c.font = `${font} ${size}px ${serif}`;
    c.fillText(text, 96, y, 150);
  };
  line("RULES", 62, 32);
  line("for the running of", 90, 15, "italic");
  line("LOCOMOTIVE", 117, 20);
  line(title.toUpperCase(), 150, 24);
  line("———", 178, 16);
  line("KEEP THIS BOOK", 206, 13);
  line("IN THE CAB", 223, 13);
});

// A round boiler or dome gets its courses and bands from here.
function band(sh, s, z, r) {
  sh.turned("brass", [s - 0.022, 0, z], [s + 0.022, 0, z], [[0, r], [0, r + 0.008], [1, r + 0.008], [1, r]], 26);
}

export function buildEngine(spec) {
  const look = shapes[spec.key], { floor: F, back: bh, half: W } = look;
  const [C, R, front] = look.boiler, L = spec.length, r = spec.drivers;
  const uniforms = {
    lamp: { value: new T.Vector3() }, fire: { value: new T.Vector3() },
    lampPower: { value: 0.03 }, firePower: { value: 0 }, flicker: { value: 1 },
  };
  const metal = engineMaterial(uniforms), hot = engineMaterial({ ...uniforms, lift: { value: 1 } });
  const group = new T.Group(), grabs = [], moving = {};
  group.name = spec.name;
  group.rotation.order = "YZX";
  const add = (sh, name, parent = group) => {
    const mesh = sh.mesh(metal, name);
    // Parts of a truck keep their place when the truck turns under the engine.
    if (parent !== group) mesh.position.sub(parent.position);
    parent.add(mesh);
    return (moving[name] = mesh);
  };
  const pivot = (s) => {
    const node = new T.Group();
    node.position.set(s, 0, 0);
    group.add(node);
    return node;
  };
  const label = (texture, at, right, up, wide, high, inside = 1, parent = group) => {
    const mesh = plate(engineMaterial(uniforms, texture, inside), at, right, up, wide, high);
    parent.add(mesh);
    return mesh;
  };

  // --- Frame, boiler and cab. Nothing here moves. ---
  const b = shop();
  const deck = F - 0.06, cabBack = look.cab[0], cabFront = look.cab[1];
  const under = look.truck ? [look.truck[1] - 0.5, cabFront - 0.1] : [0.32, L - 0.4];
  b.open = 5;
  for (const side of [-1, 1]) b.box("black", under, [side * 0.36 - 0.025, side * 0.36 + 0.025], [look.truck ? 0.72 : 0.42, deck - 0.02]);
  b.box("black", [0.3, cabFront], [-W + 0.015, W - 0.015], [deck - 0.1, deck], "floor");
  b.open = 8;
  // Running boards along the boiler, over the wheels.
  const nose = look.pilot ? L - 0.95 : L - 0.42;
  for (const side of [-1, 1]) {
    const edge = [side * (R - 0.02), side * (W - 0.1)].sort((x, y) => x - y);
    b.box("black", [cabFront - 0.05, nose], edge, [deck - 0.05, deck]);
    b.box(look.trim === "gold" ? "brass" : "steel", [cabFront - 0.05, nose], [side * (W - 0.1) - 0.008, side * (W - 0.1) + 0.008], [deck - 0.055, deck + 0.006]);
  }
  // Beams, link and pin couplers, steps.
  for (const [s, way] of [[0.2, -1], [L - 0.2, 1]]) {
    const beam = way < 0 ? [s, s + 0.16] : [s - 0.16, s];
    b.box("red", beam, [-0.92, 0.92], [0.48, 0.82]);
    b.box("iron", way < 0 ? [0.0, 0.2] : [L - 0.2, L], [-0.11, 0.11], [0.54, 0.74]);
    b.rod("steel", [way < 0 ? 0.07 : L - 0.07, 0, 0.5], [way < 0 ? 0.07 : L - 0.07, 0, 0.84], 0.018, 0.018, 6);
    for (const side of [-1, 1]) b.rod("steel", [s + way * 0.02, side * 0.8, 0.86], [s + way * 0.02, side * 0.8, 1.35], 0.013, 0.013, 5);
  }
  for (const side of [-1, 1])
    for (const [z, out] of [[0.34, 0.05], [0.64, 0]]) {
      const l = side * (W - 0.1 + out), s = cabBack + 0.32;
      b.box("iron", [s - 0.2, s + 0.2], [l - 0.13, l + 0.13].sort((x, y) => x - y), [z - 0.025, z]);
      for (const x of [-0.19, 0.19]) b.rod("iron", [s + x, side * (W - 0.14), deck - 0.05], [s + x, l, z], 0.012, 0.012, 5, 0);
    }
  if (look.pilot) {
    // The slats of the pilot, and the deck over it.
    b.box("black", [nose, L - 0.2], [-0.85, 0.85], [0.8, 0.86]);
    for (const side of [-1, 1])
      for (let j = 0; j < 6; j++)
        b.rod("red", [L - 0.38, side * j * 0.15, 0.8], [L - 0.04 - j * 0.075, side * j * 0.16, 0.12], 0.026, 0.026, 5);
    b.rod("red", [L - 0.02, 0, 0.12], [L - 0.42, 0.82, 0.12], 0.03, 0.03, 5).rod("red", [L - 0.02, 0, 0.12], [L - 0.42, -0.82, 0.12], 0.03, 0.03, 5);
  }
  // The boiler in its jacket, the smokebox and its door.
  const waist = bh + 0.95;
  b.turned("jacket", [bh, 0, C], [front, 0, C], [[0, R + 0.05], [(waist - bh) / (front - bh), R + 0.05], [(waist + 0.22 - bh) / (front - bh), R], [1, R]], 28);
  for (const s of [cabFront + 0.06, waist, waist + 0.3, (waist + front) / 2 + 0.1, front - 0.03]) band(b, s, C, s < waist + 0.05 ? R + 0.05 : R);
  b.turned("soot", [front, 0, C], [look.smoke, 0, C], [[0, R + 0.015], [1, R + 0.015]], 28);
  b.turned("black", [look.smoke, 0, C], [look.smoke + 0.09, 0, C], [[0, R + 0.03], [0.2, R + 0.03], [0.3, R * 0.8], [0.8, R * 0.5], [1, 0]], 28);
  b.rod("steel", [look.smoke + 0.08, 0, C], [look.smoke + 0.13, 0, C], 0.03, 0.02, 8);
  b.rod("steel", [look.smoke + 0.12, -0.12, C - 0.05], [look.smoke + 0.12, 0.12, C + 0.05], 0.012, 0.012, 6);
  // Firebox between the frames, ashpan and saddle.
  b.open = 4;
  b.box("black", [bh + 0.02, waist], [-0.33, 0.33], [0.5, C]);
  b.box("soot", [bh + 0.1, waist - 0.1], [-0.3, 0.3], [0.3, 0.5]);
  b.box("black", [look.cylinder - 0.26, look.cylinder + 0.26], [-0.4, 0.4], [r * 0.9, C - R * 0.7]);
  b.open = 8;
  // Dome with its bands, safety valve and whistle.
  const dome = (s, wide, high, paint = "jacket") => {
    const z = C + R * 0.9;
    b.turned("brass", [s, 0, z], [s, 0, z + 0.1], [[0, wide * 1.45], [0.5, wide * 1.2], [1, wide * 1.02]], 24);
    b.turned(paint, [s, 0, z + 0.1], [s, 0, z + high], [[0, wide], [0.82, wide], [1, wide * 0.9]], 24);
    b.turned("brass", [s, 0, z + high], [s, 0, z + high + wide * 0.62], [[0, wide * 1.12], [0.1, wide * 1.14], [0.25, wide * 0.95], [0.6, wide * 0.66], [0.9, wide * 0.25], [1, 0]], 24);
    return z + high + wide * 0.6;
  };
  const crown = dome(look.dome, 0.2, look.saddle ? 0.62 : 0.5);
  if (look.sand) dome(look.sand, 0.16, 0.34, "black");
  const whistle = [look.dome - 0.05, -0.1, crown - 0.02];
  b.rod("brass", whistle, [whistle[0], whistle[1], whistle[2] + 0.1], 0.016, 0.016, 8);
  b.turned("brass", [whistle[0], whistle[1], whistle[2] + 0.1], [whistle[0], whistle[1], whistle[2] + 0.36], [[0, 0.03], [0.08, 0.042], [0.12, 0.012], [0.26, 0.012], [0.27, 0.04], [0.92, 0.04], [1, 0.01]], 14);
  const valve = [look.dome + 0.05, 0.1, crown - 0.02];
  b.turned("brass", valve, [valve[0], valve[1], valve[2] + 0.2], [[0, 0.03], [0.3, 0.022], [0.5, 0.034], [0.9, 0.034], [1, 0.02]], 12, 3);
  b.rod("steel", [valve[0], valve[1], valve[2] + 0.17], [look.dome - 0.38, valve[1], valve[2] + 0.14], 0.009, 0.009, 5);
  // Stack.
  const [kind, stackAt, stackTop] = look.stack, foot = C + R * 0.85, tall = stackTop - foot;
  b.turned("black", [stackAt, 0, foot], [stackAt, 0, foot + 0.12], [[0, 0.24], [0.4, 0.17], [1, 0.13]], 20);
  if (kind === "balloon")
    b.turned("soot", [stackAt, 0, foot], [stackAt, 0, stackTop], [[0, 0.125], [0.36, 0.13], [0.42, 0.17], [0.84, 0.47], [0.87, 0.49], [0.89, 0.49], [0.99, 0.32], [1, 0.33], [1, 0.27], [0.9, 0.2]], 26);
  else
    b.turned("soot", [stackAt, 0, foot], [stackAt, 0, stackTop], [[0, 0.13], [0.5, 0.135], [0.56, 0.16], [0.74, 0.36], [0.76, 0.375], [0.78, 0.36], [0.97, 0.2], [0.98, 0.215], [1, 0.215], [1, 0.15], [0.9, 0.13]], 26);
  // The bell in its yoke hangs below, and swings. Headlamp on its bracket before the stack.
  for (const side of [-1, 1]) b.rod("iron", [look.bell, side * 0.15, C + R * 0.9], [look.bell, side * 0.15, C + R + 0.42], 0.018, 0.018, 6);
  const lampAt = [look.smoke + 0.02, C + R + 0.3];
  b.box("walnut", [lampAt[0] - 0.02, lampAt[0] + 0.04], [-0.22, 0.22], [C + R * 0.86, C + R + 0.05]);
  b.box("black", [lampAt[0] - 0.16, lampAt[0] + 0.2], [-0.19, 0.19], [C + R + 0.05, C + R + 0.55]);
  b.turned("black", [lampAt[0] + 0.02, 0, C + R + 0.55], [lampAt[0] + 0.02, 0, C + R + 0.73], [[0, 0.12], [0.5, 0.07], [0.55, 0.1], [1, 0.05]], 12, 3);
  b.ring("brass", [lampAt[0] + 0.205, 0, lampAt[1]], [1, 0, 0], 0.16, 0.017, 24, 6);
  // Water: a saddle tank, side tanks, or a tank behind the cab with the coal on top.
  if (look.saddle) {
    const n = 18, wide = R + 0.23, s0 = cabFront + 0.06, s1 = front - 0.08, low = C - 0.1;
    const arch = (q, grow = 0) => {
      const a = (q * PI) / n;
      return [(wide + grow) * cos(a) * (1 - 0.05 * sin(a)), low + (wide + grow) * 0.98 * sin(a) + 0.04];
    };
    for (let i = 0; i < n; i++) {
      const [l0, z0] = arch(i), [l1, z1] = arch(i + 1), n0 = arch(i, 1), n1 = arch(i + 1, 1);
      const u = [0, n0[0] - l0, n0[1] - z0], v = [0, n1[0] - l1, n1[1] - z1];
      b.tri("green", [s0, l0, z0], [s1, l0, z0], [s1, l1, z1], u, u, v);
      b.tri("green", [s0, l0, z0], [s1, l1, z1], [s0, l1, z1], u, v, v);
      for (const [s, way] of [[s0, -1], [s1, 1]]) b.tri("green", [s, 0, low], [s, l0, z0], [s, l1, z1], [way, 0, 0]);
    }
    for (const side of [-1, 1]) b.box("green", [s0, s1], [side * wide - 0.02, side * wide + 0.02], [low - 0.12, low + 0.05]);
    for (const s of [s0 + 0.03, s1 - 0.03]) for (let i = 0; i < n; i++) b.rod("brass", [s, ...arch(i, 0.006)], [s, ...arch(i + 1, 0.006)], 0.014, 0.014, 5, 0);
    b.turned("black", [s1 - 0.3, 0.22, low + wide * 0.9], [s1 - 0.3, 0.22, low + wide + 0.12], [[0, 0.13], [0.9, 0.13], [1, 0.11]], 14, 3);
  }
  if (look.side)
    for (const side of [-1, 1]) {
      const l = [side * (R + 0.02), side * (W - 0.09)].sort((x, y) => x - y), z = [deck, deck + 0.78];
      b.box("green", look.side, l, z, "black");
      const face = side * (W - 0.088);
      for (const [a, c] of [[0.05, 0.05], [0.09, 0.09]]) {
        const [s0, s1] = [look.side[0] + a, look.side[1] - a], paint = a > 0.06 ? "green" : "gold";
        b.box(paint, [s0, s1], [face, face + side * (paint === "gold" ? 0.003 : 0.006)].sort((x, y) => x - y), [z[0] + c, z[1] - c]);
      }
      b.rod("black", [look.side[1] - 0.25, side * (W - 0.32), z[1]], [look.side[1] - 0.25, side * (W - 0.32), z[1] + 0.07], 0.12, 0.12, 14);
    }
  if (look.bunker) {
    const [s0, s1] = look.bunker;
    for (const side of [-1, 1]) b.box("wine", [s0, s1], [side * (W - 0.06) - 0.02, side * (W - 0.06) + 0.02], [deck, F + 1.0]);
    b.box("wine", [s0 - 0.02, s0 + 0.02], [-W + 0.06, W - 0.06], [deck, F + 1.0]);
    for (const side of [-1, 1]) b.box("gold", [s0 + 0.08, s1 - 0.08], [side * (W - 0.038) - 0.003, side * (W - 0.038) + 0.003], [deck + 0.1, deck + 0.115]).box("gold", [s0 + 0.08, s1 - 0.08], [side * (W - 0.038) - 0.003, side * (W - 0.038) + 0.003], [F + 0.9, F + 0.915]);
  } else {
    b.box("black", [0.3, 0.34], [-W + 0.08, W - 0.08], [deck, F + 0.95]);
    for (const side of [-1, 1]) b.box("black", [0.3, cabBack], [side * (W - 0.1) - 0.02, side * (W - 0.1) + 0.02], [deck, F + 0.95]);
  }
  // Fuel behind the crew, piled against a low gate.
  const pile = look.bunker?.[0] ?? 0.34, random = lottery(spec.key.length * 97 + 5);
  if (spec.fuel.name === "coal") {
    b.open = 6;
    for (let i = 0; i < 170; i++) {
      const s = pile + 0.13 + random() * (cabBack - pile - 0.26), l = (random() * 2 - 1) * (W - 0.24);
      const z = F + 0.62 + 0.28 * (1 - (l / W) ** 2) * (1 - 0.5 * (s - pile) / (cabBack - pile)) + random() * 0.05;
      b.ball("coal", [s, l, z], 0.05 + random() * 0.06, 4);
    }
    for (let i = 0; i < 26; i++) b.ball("coal", [cabBack + random() * 0.2, (random() * 2 - 1) * 0.3, F + random() * 0.05], 0.03 + random() * 0.035, 4);
    b.box("coal", [pile + 0.02, cabBack], [-W + 0.12, W - 0.12], [deck, F + 0.66]);
  } else {
    b.open = 6;
    for (let row = 0; row < 9; row++)
      for (let i = 0; i < 13; i++)
        b.billet([(pile + cabBack) / 2 + (random() - 0.5) * 0.04, -W + 0.2 + i * 0.137 + (row % 2) * 0.06, deck + 0.07 + row * 0.112], cabBack - pile - 0.05, 0.058 + random() * 0.012, 5);
  }
  b.open = 8;

  // The cab: panelled sides with an open window, posts, an arched roof.
  const eaves = F + 2.02, ridge = F + 2.26, wood = look.cab_paint;
  for (const side of [-1, 1]) {
    b.wall(wood, "oak", "l", side * W, side, [cabBack, cabFront], [deck, eaves], [[cabBack + 0.62, cabFront - 0.24, F + 1.02, F + 1.86], [cabBack + 0.02, cabBack + 0.54, F - 0.02, F + 1.86]]);
    const l = side * (W + 0.024);
    for (const z of [F + 0.12, F + 0.86]) b.box("gold", [cabBack + 0.68, cabFront - 0.1], [l - 0.003, l + 0.003], [z, z + 0.014]);
    for (const s of [cabBack + 0.68, cabFront - 0.114]) b.box("gold", [s, s + 0.014], [l - 0.003, l + 0.003], [F + 0.12, F + 0.874]);
    b.rod("steel", [cabBack + 0.57, side * (W + 0.05), F + 0.1], [cabBack + 0.57, side * (W + 0.05), F + 1.35], 0.014, 0.014, 6);
    b.rod("oak", [cabBack + 0.62, side * W, F + 1.03], [cabFront - 0.24, side * W, F + 1.03], 0.035, 0.035, 8);
  }
  const panes = [[-W + 0.13, -0.13, F + 1.2, F + 1.86], [0.13, W - 0.13, F + 1.2, F + 1.86]];
  b.wall(wood, "oak", "s", cabFront, 1, [-W, W], [deck, eaves], [...panes, [-R * 0.8, R * 0.8, deck, C + R * 0.6]]);
  b.wall(wood, "oak", "s", cabBack, -1, [-W, W], [F + 1.86, eaves]);
  b.wall("iron", "iron", "s", cabBack, -1, [-W, W], [deck, F + 0.95], [[-0.3, 0.3, F, F + 0.5]]);
  const arc = 12, over = 0.12;
  const slope = (i) => { const u = -1 + (2 * i) / arc; return [u * (W + over), eaves - 0.03 + (ridge - eaves + 0.03) * (1 - u * u)]; };
  for (let i = 0; i < arc; i++) {
    const [l0, z0] = slope(i), [l1, z1] = slope(i + 1), s0 = cabBack - 0.22, s1 = cabFront + 0.2;
    b.open = 8;
    b.face(look.roof, [s0, l0, z0 + 0.045], [s1, l0, z0 + 0.045], [s1, l1, z1 + 0.045], [s0, l1, z1 + 0.045]);
    b.open = 2;
    b.face("board", [s0, l0, z0], [s0, l1, z1], [s1, l1, z1], [s1, l0, z0]);
    b.open = 8;
    for (const s of [s0, s1]) b.face(wood, [s, l0, z0], [s, l1, z1], [s, l1, z1 + 0.045], [s, l0, z0 + 0.045]);
    for (const s of [cabBack, cabFront]) b.face(wood, [s, l0, eaves - 0.02], [s, l1, eaves - 0.02], [s, l1, z1], [s, l0, z0]);
  }

  // --- The backhead and what is fixed to it. ---
  b.open = 3;
  const Rb = R + 0.05, edge = [];
  for (let i = 0; i <= 18; i++) { const a = -0.08 * PI + (i * 1.16 * PI) / 18; edge.push([bh, Rb * cos(a), C + Rb * sin(a)]); }
  edge.push([bh, -Rb * 0.92, F], [bh, Rb * 0.92, F]);
  b.face("black", ...edge);
  for (let i = 0; i < edge.length; i++) {
    const p = edge[i], q = edge[(i + 1) % edge.length];
    b.rod("iron", p, q, 0.014, 0.014, 5, 0);
    if (i < 18) b.ball("iron", [bh - 0.006, p[1] * 0.93, C + (p[2] - C) * 0.93], 0.011, 4);
  }
  const doorZ = C - 0.24, doorW = 0.19, doorH = 0.145;
  for (let i = 0; i < 24; i++) {
    const p = (j) => [bh - 0.018, (doorW + 0.022) * cos((j * PI) / 12), doorZ + (doorH + 0.022) * sin((j * PI) / 12)];
    b.rod("iron", p(i), p(i + 1), 0.017, 0.017, 6, 0);
  }
  b.box("iron", [bh - 0.2, bh], [-0.24, 0.24], [doorZ - doorH - 0.07, doorZ - doorH - 0.045]);
  // Steam gauge on its bracket, with the lamp that lights it.
  const gaugeAt = [bh - 0.05, 0, F + 1.44], G = 0.115;
  b.rod("brass", [bh + 0.05, 0, C + Rb - 0.02], [bh + 0.02, 0, gaugeAt[2]], 0.012, 0.012, 6);
  b.rod("brass", [gaugeAt[0], 0, gaugeAt[2]], [gaugeAt[0] + 0.07, 0, gaugeAt[2]], G + 0.012, G, 26);
  b.ring("brass", [gaugeAt[0] - 0.002, 0, gaugeAt[2]], [1, 0, 0], G + 0.004, 0.011, 28, 6);
  const lamp = [bh - 0.12, 0.235, F + 1.4];
  b.rod("iron", [cabFront, 0.235, lamp[2] - 0.12], [lamp[0], 0.235, lamp[2] - 0.12], 0.009, 0.009, 5);
  b.turned("brass", [lamp[0], lamp[1], lamp[2] - 0.13], [lamp[0], lamp[1], lamp[2] - 0.045], [[0, 0.045], [0.5, 0.05], [0.8, 0.02], [1, 0.024]], 12, 1);
  // Water glass on the right, three gauge cocks on the left.
  const glassL = -0.3, glassZ = [C - 0.06, C + 0.2];
  for (const z of glassZ) b.rod("brass", [bh, glassL, z], [bh - 0.075, glassL, z], 0.014, 0.014, 8).ball("brass", [bh - 0.07, glassL, z], 0.022, 6);
  for (const l of [-0.02, 0.02]) b.rod("brass", [bh - 0.07, glassL + l, glassZ[0]], [bh - 0.07, glassL + l, glassZ[1]], 0.0035, 0.0035, 5, 0);
  b.box("cream", [bh - 0.05, bh - 0.047], [glassL - 0.017, glassL + 0.017], [glassZ[0] + 0.02, glassZ[1] - 0.02]);
  for (const j of [0, 1, 2]) {
    const l = 0.3 - 0.03 * j, z = C - 0.02 + j * 0.09;
    b.rod("brass", [bh, l, z], [bh - 0.08, l, z], 0.01, 0.01, 7).rod("brass", [bh - 0.07, l, z], [bh - 0.07, l, z - 0.04], 0.007, 0.007, 6);
    b.rod("walnut", [bh - 0.08, l, z], [bh - 0.11, l, z], 0.014, 0.012, 7);
  }
  // Pipes to the feeds: one low on each side.
  const feedL = (i) => (i ? 1 : -1) * (Rb + 0.09), feedZ = C - 0.1;
  spec.feeds.forEach((f, i) => {
    const l = feedL(i);
    b.rod("copper", [bh - 0.02, l, F], [bh - 0.02, l, feedZ], 0.021, 0.021, 9, 0).rod("copper", [bh - 0.02, l, feedZ], [cabFront + 0.1, l, feedZ], 0.021, 0.021, 9, 0);
    if (f.kind === "injector") b.turned("brass", [bh - 0.02, l, feedZ - 0.27], [bh - 0.02, l, feedZ - 0.02], [[0, 0.022], [0.15, 0.045], [0.5, 0.034], [0.75, 0.05], [1, 0.03]], 12, 1);
    else b.turned("brass", [bh - 0.02, l, feedZ - 0.09], [bh - 0.02, l, feedZ + 0.03], [[0, 0.028], [0.5, 0.04], [1, 0.028]], 12, 1);
    b.rod("brass", [bh - 0.02, l, feedZ], [bh - 0.09, l, feedZ], 0.012, 0.012, 7);
  });
  b.rod("brass", [bh, 0.13, C + 0.2], [bh - 0.06, 0.13, C + 0.2], 0.01, 0.01, 7);
  b.rod("steel", [bh, 0, C + Rb * 0.62], [bh - 0.1, 0, C + Rb * 0.62], 0.014, 0.014, 8);
  b.turned("brass", [bh, 0, C + Rb * 0.62], [bh - 0.05, 0, C + Rb * 0.62], [[0, 0.045], [0.4, 0.045], [0.5, 0.03], [1, 0.03]], 12, 3);
  const throttleZ = C + Rb * 0.62, hinge = 0.24;
  b.rod("iron", [bh, hinge, throttleZ], [bh - 0.1, hinge, throttleZ], 0.014, 0.014, 6);
  // The quadrant that holds the Johnson bar, notched.
  const barL = -(W - 0.17), barS = bh - 0.16, barZ = F + 0.02, reach = 0.36;
  const notch = (a, q, l) => [barS + q * sin(a), l, barZ + q * cos(a)];
  for (let i = 0; i < 16; i++) {
    const a = (j) => (-1 + j / 8) * (reach + 0.05);
    for (const l of [barL - 0.028, barL + 0.028]) b.rod("steel", notch(a(i), 0.6, l), notch(a(i + 1), 0.6, l), 0.011, 0.011, 5, 0);
    b.box("steel", [notch(a(i), 0.61, 0)[0] - 0.004, notch(a(i), 0.61, 0)[0] + 0.004], [barL - 0.045, barL - 0.015], [notch(a(i), 0.61, 0)[2] - 0.01, notch(a(i), 0.61, 0)[2] + 0.014]);
  }
  for (const a of [-1, 1]) b.rod("iron", notch(a * (reach + 0.05), 0.6, barL + 0.028), [barS + a * 0.2, barL + 0.028, F], 0.013, 0.013, 5, 0);
  // A seat box for the engineer, a small table for the fireman's side, with the book.
  b.box("walnut", [cabBack + 0.62, cabBack + 0.98], [-W + 0.04, -W + 0.36], [F, F + 0.5], "leather");
  const top = F + 0.84, table = [bh - 1.02, bh - 0.52], tableL = [W - 0.52, W - 0.05];
  b.box("walnut", table, tableL, [top - 0.028, top]);
  b.box("walnut", [table[0] + 0.03, table[1] - 0.03], [tableL[0] + 0.03, tableL[1]], [top - 0.085, top - 0.028]);
  for (const s of [table[0] + 0.05, table[1] - 0.05]) b.turned("walnut", [s, tableL[0] + 0.06, F], [s, tableL[0] + 0.06, top - 0.03], [[0, 0.016], [0.2, 0.026], [0.5, 0.017], [0.8, 0.027], [1, 0.022]], 9);
  // What a crew leaves on a table: a tin cup and a watch. The oil can waits on the backhead shelf.
  const cup = [table[1] - 0.09, tableL[1] - 0.1];
  b.turned("steel", [...cup, top], [...cup, top + 0.075], [[0, 0], [0, 0.033], [1, 0.037], [1, 0.034], [0.75, 0.033], [0.75, 0]], 14);
  b.ring("steel", [cup[0], cup[1] - 0.05, top + 0.04], [1, 0, 0], 0.02, 0.004, 12, 4);
  b.turned("copper", [bh - 0.12, -0.13, doorZ - doorH - 0.045], [bh - 0.12, -0.13, doorZ - doorH + 0.075], [[0, 0.04], [0.45, 0.04], [0.7, 0.014], [1, 0.006]], 12, 1);
  b.rod("copper", [bh - 0.12, -0.13, doorZ - doorH + 0.07], [bh - 0.2, -0.13, doorZ - doorH + 0.13], 0.005, 0.003, 5);
  // Scoop, or the fireman's gloves on the woodpile.
  if (spec.fuel.name === "coal") {
    b.rod("oak", [cabBack + 0.14, 0.46, F + 0.12], [cabBack + 0.08, 0.5, F + 1.0], 0.016, 0.016, 7);
    b.rod("oak", [cabBack + 0.08, 0.44, F + 1.0], [cabBack + 0.08, 0.56, F + 1.0], 0.014, 0.014, 6);
    b.face("steel", [cabBack + 0.18, 0.34, F + 0.16], [cabBack + 0.18, 0.58, F + 0.16], [cabBack + 0.26, 0.55, F + 0.01], [cabBack + 0.26, 0.37, F + 0.01]);
  }
  add(b, "body");

  // --- Wheels and rods. ---
  const drive = look.truck ? pivot(look.axles[look.main]) : group;
  const trail = look.truck ? pivot((look.truck[0] + look.truck[1]) / 2) : null;
  const wheelsets = [], follow = [];
  look.axles.forEach((s, i) => {
    const w = shop([s, 0, r]);
    w.open = 6;
    for (const side of [-1, 1]) {
      const crank = side > 0 ? 0 : -PI / 2;
      w.wheel(look.rim, look.rim, [s, side * 0.5, r], r, side, { arms: 10, weight: i === look.main ? 0.75 : 0.5, crank });
      const p = [s + spec.stroke / 2 * cos(crank), r + spec.stroke / 2 * sin(crank)];
      w.rod(look.rim, [s, side * 0.55, r], [s, side * 0.575, r], r * 0.16, r * 0.16, 10);
      w.rod("steel", [p[0], side * 0.54, p[1]], [p[0], side * (i === look.main ? 0.75 : 0.66), p[1]], 0.03, 0.03, 10);
    }
    w.rod("iron", [s, -0.5, r], [s, 0.5, r], 0.05, 0.05, 10);
    wheelsets.push(add(w, "axle" + i, drive));
  });
  for (const s of look.truck ?? []) {
    const w = shop([s, 0, 0.33]);
    w.open = 6;
    for (const side of [-1, 1]) w.wheel("wine", "wine", [s, side * 0.5, 0.33], 0.33, side, { arms: 8 });
    w.rod("iron", [s, -0.5, 0.33], [s, 0.5, 0.33], 0.045, 0.045, 8);
    follow.push(add(w, "trailer" + s, trail));
  }
  if (look.truck) {
    const f = shop();
    f.open = 5;
    for (const side of [-1, 1]) {
      f.box("black", [look.axles[2] - 0.6, look.cylinder + 0.3], [side * 0.38 - 0.03, side * 0.38 + 0.03], [r - 0.08, r + 0.14]);
      for (const s of look.axles) f.box("iron", [s - 0.1, s + 0.1], [side * 0.38 - 0.045, side * 0.38 + 0.045], [r - 0.14, r + 0.2]);
    }
    f.box("black", [look.axles[1] - 0.2, look.axles[1] + 0.2], [-0.38, 0.38], [r + 0.02, r + 0.3]);
    add(f, "truck", drive);
    const t = shop();
    t.open = 5;
    for (const side of [-1, 1]) t.box("black", [look.truck[1] - 0.2, look.truck[0] + 0.2], [side * 0.62 - 0.025, side * 0.62 + 0.025], [0.27, 0.42]);
    t.box("black", [look.truck[1] + 0.25, look.truck[0] - 0.25], [-0.62, 0.62], [0.4, 0.7]);
    add(t, "trailing", trail);
  }
  // Cylinders, guides and steam chests turn with the driving wheels.
  const bore = spec.bore / 2 + 0.045, cyl = look.cylinder, z0 = r, stroke = spec.stroke, outL = 0.75;
  const k = shop();
  k.open = 6;
  const cylBack = cyl - stroke / 2 - 0.09;
  for (const side of [-1, 1]) {
    const l = side * outL;
    k.turned(look.frame === "black" ? "wine" : look.frame, [cylBack, l, z0], [cyl + stroke / 2 + 0.09, l, z0], [[0, bore], [1, bore]], 20);
    for (const [s, way] of [[cylBack, -1], [cyl + stroke / 2 + 0.09, 1]]) k.turned("brass", [s, l, z0], [s + way * 0.045, l, z0], [[0, bore + 0.012], [0.4, bore + 0.012], [0.6, bore * 0.8], [1, bore * 0.55]], 20, 3);
    k.box("black", [cyl - 0.2, cyl + 0.2], [l - 0.1, l + 0.1], [z0 + bore - 0.02, z0 + bore + 0.16]);
    k.box("black", [cyl - 0.16, cyl + 0.16], [min(l, side * 0.34), max(l, side * 0.34)], [z0 - 0.05, z0 + bore]);
    for (const z of [0.062, -0.062]) k.box("steel", [cylBack - stroke - 0.2, cylBack], [l - 0.022, l + 0.022], [z0 + z - 0.011, z0 + z + 0.011]);
    k.box("iron", [cylBack - stroke - 0.24, cylBack - stroke - 0.19], [min(l + side * 0.03, side * 0.36), max(l + side * 0.03, side * 0.36)], [z0 - 0.1, z0 + 0.12]);
    for (const s of [cylBack + 0.07, cyl + stroke / 2 + 0.03]) k.rod("brass", [s, l, z0 - bore], [s, l, z0 - bore - 0.07], 0.012, 0.012, 7);
    for (const [i, f] of spec.feeds.entries())
      if (f.kind === "pump" && (i ? 1 : -1) === side) k.rod("brass", [cylBack - 0.2, l - side * 0.09, z0 - 0.02], [cylBack - 0.55, l - side * 0.09, z0 - 0.02], 0.035, 0.035, 10);
  }
  add(k, "cylinders", drive);
  // Pins at rest: the left crank points ahead, the right one leads it by a quarter.
  const pin0 = look.axles[look.main], arm = stroke / 2;
  const long = cylBack - stroke / 2 - 0.12 - pin0; // main rod, middle of the crosshead travel
  const sides = [-1, 1].map((side) => {
    const a = side * 0.625, c = side * 0.72;
    const couple = shop([pin0, 0, r]);
    couple.open = 7;
    const [first, last] = [look.axles[0], look.axles.at(-1)];
    couple.box("steel", [last, first], [a - 0.018, a + 0.018], [r - 0.032, r + 0.032]);
    for (const s of look.axles) couple.rod("brass", [s, a - 0.026, r], [s, a + 0.026, r], 0.058, 0.058, 12);
    const rod = shop([pin0, 0, r]);
    rod.open = 7;
    rod.face("steel", [pin0, c + 0.02, r - 0.042], [pin0 + long, c + 0.02, r - 0.028], [pin0 + long, c + 0.02, r + 0.028], [pin0, c + 0.02, r + 0.042]);
    rod.face("steel", [pin0, c - 0.02, r - 0.042], [pin0 + long, c - 0.02, r - 0.028], [pin0 + long, c - 0.02, r + 0.028], [pin0, c - 0.02, r + 0.042]);
    for (const z of [-1, 1]) rod.face("steel", [pin0, c - 0.02, r + z * 0.042], [pin0 + long, c - 0.02, r + z * 0.028], [pin0 + long, c + 0.02, r + z * 0.028], [pin0, c + 0.02, r + z * 0.042]);
    rod.rod("brass", [pin0, c - 0.03, r], [pin0, c + 0.03, r], 0.07, 0.07, 12).rod("brass", [pin0 + long, c - 0.026, r], [pin0 + long, c + 0.026, r], 0.045, 0.045, 10);
    const head = shop([pin0 + long, 0, r]);
    head.open = 7;
    head.box("steel", [pin0 + long - 0.08, pin0 + long + 0.08], [side * outL - 0.03, side * outL + 0.03], [r - 0.052, r + 0.052]);
    head.rod("steel", [pin0 + long, side * outL, r], [cyl, side * outL, r], 0.02, 0.02, 9);
    spec.feeds.forEach((f, i) => {
      if (f.kind === "pump" && (i ? 1 : -1) === side) head.rod("steel", [pin0 + long, side * (outL - 0.09), r - 0.02], [cylBack - 0.3, side * (outL - 0.09), r - 0.02], 0.014, 0.014, 7);
    });
    const parts = { side, couple: add(couple, "coupling" + side, drive), rod: add(rod, "main" + side, drive), head: add(head, "crosshead" + side, drive) };
    const stemZ = z0 + bore + 0.07;
    const stem = shop([cyl - 0.2, 0, stemZ]);
    stem.open = 7;
    stem.rod("steel", [cyl - 0.6, side * outL, stemZ], [cyl - 0.1, side * outL, stemZ], 0.012, 0.012, 7);
    parts.stem = add(stem, "stem" + side, drive);
    if (look.walschaerts) {
      // Return crank, eccentric rod and the slotted link that it rocks.
      const linkS = cylBack - stroke - 0.12, linkZ = stemZ;
      const link = shop([linkS, 0, linkZ]);
      link.open = 7;
      for (const x of [-0.022, 0.022]) link.box("steel", [linkS + x - 0.007, linkS + x + 0.007], [side * (outL + 0.05) - 0.02, side * (outL + 0.05) + 0.02], [linkZ - 0.2, linkZ + 0.16]);
      link.rod("brass", [linkS, side * outL, linkZ], [linkS, side * (outL + 0.1), linkZ], 0.022, 0.022, 9);
      parts.link = add(link, "link" + side, drive);
      const ecc = shop([linkS, 0, linkZ - 0.2]);
      ecc.open = 7;
      const reachBack = linkS - pin0;
      ecc.rod("steel", [linkS, side * (outL + 0.06), linkZ - 0.2], [linkS - reachBack, side * (outL + 0.06), linkZ - 0.2], 0.014, 0.014, 6);
      parts.ecc = add(ecc, "eccentric" + side, drive);
      parts.eccLong = reachBack;
      parts.linkAt = [linkS, linkZ];
      const slide = shop([linkS, 0, linkZ]);
      slide.open = 7;
      slide.rod("steel", [linkS, side * outL, linkZ], [cyl - 0.55, side * outL, linkZ], 0.012, 0.012, 6).rod("brass", [linkS, side * (outL - 0.02), linkZ], [linkS, side * (outL + 0.08), linkZ], 0.024, 0.024, 8);
      parts.slide = add(slide, "radius" + side, drive);
    }
    return parts;
  });

  // --- Things that the crew moves. Each turns about its own pivot. ---
  const inCab = (at) => { const sh = shop(at); sh.open = 3; return sh; };
  const grab = (name, node, at, size) => {
    const mesh = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), metal);
    mesh.position.set(at[0], at[2], -at[1]).sub(node === group ? new T.Vector3() : node.position);
    mesh.visible = false;
    mesh.name = name;
    mesh.userData = { control: name, node };
    node.add(mesh);
    grabs.push(mesh);
  };
  let sh = inCab([bh - 0.1, hinge, throttleZ]);
  sh.rod("steel", [bh - 0.1, hinge + 0.03, throttleZ], [bh - 0.1, -0.34, throttleZ], 0.015, 0.012, 8);
  sh.rod("walnut", [bh - 0.1, -0.31, throttleZ], [bh - 0.1, -0.46, throttleZ], 0.018, 0.022, 9);
  sh.rod("steel", [bh - 0.1, -0.29, throttleZ + 0.035], [bh - 0.1, -0.4, throttleZ + 0.045], 0.006, 0.006, 6);
  grab("throttle", add(sh, "throttle"), [bh - 0.1, -0.2, throttleZ], [0.12, 0.56, 0.11]);

  sh = inCab([barS, barL, barZ]);
  sh.box("steel", [barS - 0.02, barS + 0.02], [barL - 0.009, barL + 0.009], [barZ, barZ + 0.92]);
  sh.rod("steel", [barS, barL, barZ + 0.9], [barS, barL, barZ + 1.08], 0.017, 0.019, 9);
  sh.box("steel", [barS + 0.028, barS + 0.038], [barL - 0.007, barL + 0.007], [barZ + 0.86, barZ + 1.03]);
  sh.rod("steel", [barS + 0.026, barL, barZ + 0.62], [barS + 0.026, barL, barZ + 0.88], 0.006, 0.006, 5);
  grab("reverse", add(sh, "reverse"), [barS, barL, barZ + 0.75], [0.14, 0.13, 0.72]);

  const lever = spec.brake.startsWith("Hand lever"), brakeAt = [bh - 0.16, W - 0.17];
  if (lever) {
    sh = inCab([...brakeAt, F + 0.02]);
    sh.box("iron", [brakeAt[0] - 0.024, brakeAt[0] + 0.024], [brakeAt[1] - 0.011, brakeAt[1] + 0.011], [F + 0.02, F + 0.92]);
    sh.rod("oak", [...brakeAt, F + 0.88], [...brakeAt, F + 1.1], 0.02, 0.023, 9);
    grab("brake", add(sh, "brake"), [...brakeAt, F + 0.75], [0.15, 0.14, 0.75]);
  } else {
    sh = inCab([...brakeAt, F + 0.98]);
    sh.rod("iron", [...brakeAt, F], [...brakeAt, F + 1.02], 0.016, 0.016, 8);
    sh.ring("iron", [...brakeAt, F + 0.98], [0, 0, 1], 0.13, 0.013, 24, 6);
    for (let i = 0; i < 4; i++) sh.rod("iron", [...brakeAt, F + 0.985], [brakeAt[0] + 0.13 * cos(i * PI / 2 + 0.4), brakeAt[1] + 0.13 * sin(i * PI / 2 + 0.4), F + 0.98], 0.009, 0.009, 5);
    sh.rod("oak", [brakeAt[0] - 0.12, brakeAt[1] - 0.05, F + 0.98], [brakeAt[0] - 0.12, brakeAt[1] - 0.05, F + 1.08], 0.014, 0.017, 8);
    grab("brake", add(sh, "brake"), [...brakeAt, F + 0.95], [0.32, 0.32, 0.26]);
  }

  sh = inCab([bh - 0.2, -(Rb + 0.13), F]);
  sh.rod("iron", [bh - 0.2, -(Rb + 0.13), F], [bh - 0.2, -(Rb + 0.13), F + 0.44], 0.013, 0.012, 7).ball("brass", [bh - 0.2, -(Rb + 0.13), F + 0.45], 0.026, 7);
  grab("cocks", add(sh, "cocks"), [bh - 0.2, -(Rb + 0.13), F + 0.3], [0.12, 0.11, 0.42]);
  sh = inCab([cabFront - 0.05, -0.36, F + 1.1]);
  sh.rod("iron", [cabFront - 0.05, -0.36, F + 1.1], [cabFront - 0.24, -0.36, F + 1.16], 0.01, 0.01, 7).ball("walnut", [cabFront - 0.25, -0.36, F + 1.165], 0.022, 7);
  grab("sand", add(sh, "sand"), [cabFront - 0.2, -0.36, F + 1.15], [0.2, 0.09, 0.12]);
  sh = inCab([bh - 0.2, Rb + 0.13, F]);
  sh.rod("iron", [bh - 0.2, Rb + 0.13, F - 0.3], [bh - 0.2, Rb + 0.13, F + 0.4], 0.01, 0.01, 7).ring("iron", [bh - 0.2, Rb + 0.13, F + 0.44], [1, 0, 0], 0.038, 0.008, 16, 5);
  grab("damper", add(sh, "damper"), [bh - 0.2, Rb + 0.13, F + 0.32], [0.12, 0.12, 0.34]);
  const wheelValve = (name, s, l, z, size, paint = "brass") => {
    const v = inCab([s, l, z]);
    v.ring(paint, [s, l, z], [1, 0, 0], size, 0.0075, 18, 5).rod("steel", [s + 0.03, l, z], [s - 0.012, l, z], 0.008, 0.008, 6);
    for (let i = 0; i < 3; i++) v.rod(paint, [s, l, z], [s, l + size * cos(i * 2.094), z + size * sin(i * 2.094)], 0.0055, 0.0055, 5, 0);
    grab(name, add(v, name), [s, l, z], [0.1, size * 2 + 0.05, size * 2 + 0.05]);
  };
  wheelValve("blower", bh - 0.075, 0.13, C + 0.2, 0.034, "red");
  spec.feeds.forEach((f, i) => wheelValve("feed" + i, bh - 0.1, feedL(i), feedZ, 0.05));
  // Fire door on its hinge, with air holes.
  sh = inCab([bh - 0.04, doorW + 0.03, doorZ]);
  for (let i = 0; i < 24; i++) {
    const p = (j, s) => [s, doorW * 1.04 * cos((j * PI) / 12), doorZ + doorH * 1.05 * sin((j * PI) / 12)];
    for (const s of [bh - 0.032, bh - 0.05]) sh.tri("iron", [s, 0, doorZ], p(i, s), p(i + 1, s), [s < bh - 0.04 ? -1 : 1, 0, 0]);
    sh.rod("iron", p(i, bh - 0.041), p(i + 1, bh - 0.041), 0.01, 0.01, 5, 0);
  }
  for (const z of [-0.07, 0.07]) sh.box("iron", [bh - 0.06, bh - 0.048], [-0.1, doorW + 0.04], [doorZ + z - 0.012, doorZ + z + 0.012]);
  sh.rod("steel", [bh - 0.05, -doorW * 0.75, doorZ], [bh - 0.11, -doorW * 0.75, doorZ], 0.009, 0.013, 8);
  grab("door", add(sh, "door"), [bh - 0.06, 0, doorZ], [0.1, 0.42, 0.34]);
  // Cords along the ceiling.
  for (const [name, l] of [["whistle", -0.4], ["bell", 0.4]]) {
    const z = F + 1.99, s = bh - 0.42;
    const still = inCab([s, l, z]);
    still.rod("rope", [cabFront, l, z + 0.02], [s, l, z], 0.0055, 0.0055, 5, 0).rod("rope", [s, l, z], [cabBack, l, z + 0.03], 0.0055, 0.0055, 5, 0);
    still.rod("rope", [s, l, z], [s, l, z - 0.2], 0.006, 0.006, 5, 0).turned(name === "bell" ? "leather" : "walnut", [s, l, z - 0.3], [s, l, z - 0.19], [[0, 0.013], [0.3, 0.021], [0.7, 0.015], [1, 0.012]], 9, 1);
    grab(name, add(still, name + "Cord"), [s, l, z - 0.2], [0.14, 0.12, 0.28]);
  }
  grab("fuel", group, [cabBack + 0.02, 0, F + 0.35], [0.34, 0.8, 0.75]);
  grab("glass", group, [bh - 0.06, glassL, (glassZ[0] + glassZ[1]) / 2], [0.08, 0.1, 0.34]);
  grab("gauge", group, gaugeAt, [0.1, 0.26, 0.26]);
  grab("tryCocks", group, [bh - 0.06, 0.27, C + 0.07], [0.1, 0.12, 0.28]);

  // The steam gauge.
  label(dial(spec.pressure / psi), [gaugeAt[0] - 0.006, 0, gaugeAt[2]], [0, -1, 0], [0, 0, 1], 2 * G, 2 * G, 0.6);
  sh = inCab([gaugeAt[0] - 0.012, 0, gaugeAt[2]]);
  sh.face("soot", [gaugeAt[0] - 0.012, 0.0045, gaugeAt[2] - 0.025], [gaugeAt[0] - 0.012, -0.0045, gaugeAt[2] - 0.025], [gaugeAt[0] - 0.012, 0, gaugeAt[2] + G * 0.8]);
  sh.rod("soot", [gaugeAt[0] - 0.008, 0, gaugeAt[2]], [gaugeAt[0] - 0.016, 0, gaugeAt[2]], 0.009, 0.007, 10);
  const hand = add(sh, "needle");
  // Water in the glass. The mesh is one high at full scale.
  const glassFoot = glassZ[0] + 0.022, glassHigh = glassZ[1] - glassZ[0] - 0.044;
  sh = inCab([bh - 0.07, glassL, glassFoot]);
  sh.open = 5;
  sh.rod("water", [bh - 0.07, glassL, glassFoot], [bh - 0.07, glassL, glassFoot + glassHigh], 0.0085, 0.0085, 9);
  const water = add(sh, "water");
  // The book on the table.
  const bookAt = [(table[0] + table[1]) / 2 - 0.05, (tableL[0] + tableL[1]) / 2 - 0.02, top];
  const turn = -0.22, right = [sin(turn), -cos(turn), 0], up = [cos(turn), sin(turn), 0];
  sh = inCab(bookAt);
  const corner = (x, y, z) => [bookAt[0] + right[0] * x + up[0] * y, bookAt[1] + right[1] * x + up[1] * y, top + z];
  for (const [x, y, z, paint] of [[0.082, 0.113, 0.001, "leather"], [0.078, 0.109, 0.014, "cream"], [0.082, 0.113, 0.017, "leather"]]) {
    sh.face(paint, corner(-x, -y, z), corner(x, -y, z), corner(x, y, z), corner(-x, y, z));
    for (const [a, c] of [[[-x, -y], [x, -y]], [[x, -y], [x, y]], [[x, y], [-x, y]], [[-x, y], [-x, -y]]]) sh.face(paint, corner(...a, max(0, z - 0.012)), corner(...c, max(0, z - 0.012)), corner(...c, z), corner(...a, z));
  }
  const book = add(sh, "book");
  label(cover(spec.name, { bode: "#4b1d14", denny: "#1c2f45", seattle: "#1d3a28" }[spec.key]), [bookAt[0], bookAt[1], top + 0.0185], right, up, 0.16, 0.222, 0.7);
  grab("manual", book, [bookAt[0], bookAt[1], top + 0.03], [0.3, 0.26, 0.1]);

  // Names and builder's plates.
  const name = lettering(look.letters, 512, 64), makers = lettering(look.number, 256, 256, { ground: "#8d6424", ink: "#1b1510", size: 0.42 });
  for (const side of [-1, 1]) {
    label(name, [(cabBack + 0.68 + cabFront - 0.1) / 2, side * (W + 0.026), F + 0.5], [-side, 0, 0], [0, 0, 1], cabFront - cabBack - 0.86, (cabFront - cabBack - 0.86) / 8 * 1.6);
    label(makers, [front + (look.smoke - front) * 0.42, side * (R + 0.02), C], [-side, 0, 0], [0, 0, 1], 0.2, 0.2);
    if (look.side || look.bunker) {
      const [s0, s1] = look.side ?? look.bunker;
      label(lettering("S. & W. W. R. R.", 512, 80), [(s0 + s1) / 2, side * (look.side ? W - 0.079 : W - 0.036), F + 0.36 + (look.bunker ? 0.16 : 0)], [-side, 0, 0], [0, 0, 1], (s1 - s0) * 0.82, (s1 - s0) * 0.128);
    }
  }

  // Bell, swinging in its yoke.
  const bellZ = C + R + 0.42;
  sh = shop([look.bell, 0, bellZ]);
  sh.rod("iron", [look.bell, -0.17, bellZ], [look.bell, 0.17, bellZ], 0.016, 0.016, 7);
  sh.turned("brass", [look.bell, 0, bellZ - 0.02], [look.bell, 0, bellZ - 0.26], [[0, 0.02], [0.08, 0.06], [0.25, 0.085], [0.7, 0.105], [0.92, 0.14], [1, 0.15], [1, 0.13], [0.7, 0.09], [0.2, 0.06]], 20);
  sh.rod("iron", [look.bell, 0, bellZ - 0.06], [look.bell, 0, bellZ - 0.25], 0.008, 0.008, 5).ball("iron", [look.bell, 0, bellZ - 0.25], 0.024, 6);
  const bell = add(sh, "bell");

  // Things that give light.
  const flame = glowMaterial([1.0, 0.62, 0.22]), fireLight = glowMaterial([1.6, 0.42, 0.06]), lens = glowMaterial([1.5, 1.05, 0.5]);
  const lit = plate(fireLight, [bh - 0.014, 0, doorZ], [0, -1, 0], [0, 0, 1], doorW * 2.06, doorH * 2.06);
  lit.geometry = oval(bh - 0.014, doorW * 1.02, doorZ, doorH * 1.02);
  group.add(lit);
  const headlight = new T.Mesh(oval(lampAt[0] + 0.206, 0.15, lampAt[1], 0.15), lens);
  group.add(headlight);
  const wick = shop();
  wick.turned("white", [lamp[0], lamp[1], lamp[2] - 0.045], [lamp[0], lamp[1], lamp[2] + 0.02], [[0, 0.004], [0.3, 0.012], [0.7, 0.008], [1, 0.001]], 8);
  const burning = wick.mesh(flame);
  burning.geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array((burning.geometry.attributes.position.count) * 2).fill(0.5), 2));
  group.add(burning);

  // Points where sound and steam leave, in the frame of the engine.
  const v3 = (s, l, z) => new T.Vector3(s, z, -l);
  const places = {
    stack: v3(stackAt, 0, stackTop), cab: v3(bh - 0.1, 0, doorZ), gear: v3(cyl - 0.8, 0, r), dome: v3(whistle[0], whistle[1], whistle[2] + 0.25),
    valve: v3(valve[0], valve[1], valve[2] + 0.2), headlamp: v3(lampAt[0] + 0.22, 0, lampAt[1]),
    cocks: [-1, 1].flatMap((side) => [cylBack + 0.07, cyl + stroke / 2 + 0.03].map((s) => v3(s, side * outL, z0 - bore - 0.07))),
  };
  const lampPoint = v3(lamp[0] - 0.05, lamp[1], lamp[2] + 0.03), firePoint = v3(bh - 0.16, 0, doorZ + 0.05);
  const pose = { gears: 0, bell: 0, cord: 0 };

  return {
    spec, look, group, grabs, moving, places, uniforms, material: metal, hot,
    cab: { floor: F, back: cabBack, front: bh, half: W, eye: [bh - 1.02, -0.28], step: cabBack + 0.3 },
    pivots: look.truck ? [look.axles[look.main], (look.truck[0] + look.truck[1]) / 2] : [look.axles[0] - 0.05, look.axles.at(-1) + 0.05],
    drive: look.truck ? drive : null, trail,
    // Show the state of the machine.
    show(loco, time, dt) {
      const { ctl, theta } = loco;
      wheelsets.forEach((w) => (w.rotation.z = -theta));
      follow.forEach((w) => (w.rotation.z = -loco.s / 0.33));
      const base = look.truck ? pin0 : 0;
      for (const p of sides) {
        const a = -theta + (p.side > 0 ? 0 : -PI / 2), u = arm * cos(a), v = arm * sin(a);
        p.couple.position.set(pin0 - base + u, r + v, 0);
        p.rod.position.set(pin0 - base + u, r + v, 0);
        const ahead = sqrt(long * long - v * v);
        p.rod.rotation.z = atan2(-v, ahead);
        p.head.position.x = pin0 - base + u + ahead;
        // The valve runs a quarter turn ahead of its piston, less as the lever comes up.
        const rock = arm * 0.42 * cos(a - PI / 2), travel = 0.055 * loco.ctl.reverse;
        p.stem.position.x = cyl - 0.2 - base + (rock / arm / 0.42) * travel + 0.012 * cos(a);
        if (p.link) {
          const swing = rock / 0.2;
          p.link.rotation.z = -swing;
          const [ls, lz] = p.linkAt, foot = [ls - 0.2 * sin(swing), lz - 0.2 * cos(swing)];
          const crank = [pin0 + arm * 0.42 * cos(a - PI / 2), r + arm * 0.42 * sin(a - PI / 2)];
          p.ecc.position.set(foot[0] - base, foot[1], 0);
          p.ecc.rotation.z = atan2(foot[1] - crank[1], foot[0] - crank[0]);
          p.slide.position.set(ls - base + swing * 0.13 * loco.ctl.reverse, lz, 0);
          p.slide.rotation.z = -0.1 * loco.ctl.reverse;
        }
      }
      const ease = 1 - Math.exp(-dt * 14), to = (node, key, value) => { node[key] += (value - node[key]) * ease; };
      to(moving.throttle.rotation, "y", -0.72 * ctl.throttle);
      to(moving.reverse.rotation, "z", -reach * ctl.reverse);
      if (lever) to(moving.brake.rotation, "z", 0.42 * (ctl.brake - 0.2));
      else to(moving.brake.rotation, "y", -ctl.brake * 9);
      to(moving.cocks.rotation, "z", ctl.cocks ? -0.35 : 0.3);
      to(moving.sand.rotation, "z", ctl.sand ? 0.35 : -0.1);
      to(moving.damper.position, "y", F + 0.12 * ctl.damper);
      to(moving.blower.rotation, "x", ctl.blower * 8);
      ctl.feeds.forEach((f, i) => to(moving["feed" + i].rotation, "x", f * 6));
      to(moving.door.rotation, "y", ctl.door ? -1.9 : 0);
      to(moving.whistleCord.position, "y", F + 1.99 - 0.05 * ctl.whistle);
      to(moving.bellCord.position, "y", F + 1.99 - (ctl.bell ? 0.02 + 0.02 * sin(time * 5.2) : 0));
      pose.bell += ((ctl.bell ? 1 : 0) - pose.bell) * min(1, dt * 2.4);
      bell.rotation.z = pose.bell * 0.85 * sin(time * 5.2);
      hand.rotation.x = needle(loco.pressure);
      const shake = loco.moving ? 0.012 * sin(time * 9) + 0.01 * sin(time * 13.7) : 0;
      water.scale.y = min(1, max(0.001, loco.level + shake));
      // Light. The fire shows when its door is open, and under the pan.
      const glow = loco.fire.glow, wide = min(1, abs(moving.door.rotation.y) / 1.2);
      const pulse = 1 + 0.5 * (loco.beat ?? 0) * max(0, sin(theta * 4));
      fireLight.uniforms.power.value = max(0.02, glow * 1.25 * pulse);
      fireLight.uniforms.time.value = lens.uniforms.time.value = flame.uniforms.time.value = time;
      lens.uniforms.power.value = ctl.lamp ? 1.5 : 0.02;
      flame.uniforms.power.value = 2.4;
      uniforms.flicker.value = 0.94 + 0.05 * sin(time * 11.3) + 0.04 * sin(time * 17.9 + 1);
      uniforms.lampPower.value = 0.12;
      uniforms.firePower.value = glow * pulse * (0.012 + 0.2 * wide) * (0.9 + 0.12 * sin(time * 8.1) + 0.1 * sin(time * 21));
      group.updateMatrixWorld(true);
      uniforms.lamp.value.copy(lampPoint).applyMatrix4(group.matrixWorld);
      uniforms.fire.value.copy(firePoint).applyMatrix4(group.matrixWorld);
    },
  };
}
function lottery(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}
function oval(s, wide, z, high) {
  const pos = [], uv = [], n = 28;
  for (let i = 0; i < n; i++)
    for (const q of [null, i, i + 1]) {
      const a = (q * 2 * PI) / n, x = q === null ? 0 : cos(a), y = q === null ? 0 : sin(a);
      pos.push(s, z + high * y, wide * x);
      uv.push(0.5 + x / 2, 0.5 + y / 2);
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  geometry.computeBoundingSphere();
  return geometry;
}

// Cars. One drawing serves the whole train.
export function carShape(kind, load) {
  const b = shop();
  if (kind === "coal") {
    // As bay.py builds those that stand still: a four-wheel car with board sides.
    const long = 3.7;
    b.box("black", [-0.2, long + 0.2], [-0.25, 0.25], [0.6, 0.74]);
    const walls = [[[0.02, long - 0.02], [-0.9, -0.84]], [[0.02, long - 0.02], [0.84, 0.9]], [[0, 0.06], [-0.9, 0.9]], [[long - 0.06, long], [-0.9, 0.9]]];
    for (const [s, l] of walls)
      for (let j = 0; j < 4; j++) {
        b.open = 8 - (j % 2);
        b.box("board", s, l, [0.76 + j * 0.262, 0.76 + j * 0.262 + 0.252]);
      }
    b.open = 4;
    b.box("board", [0.05, long - 0.05], [-0.85, 0.85], [0.7, 0.78]);
    b.open = 8;
    for (const s of [0.45, 1.85, 3.25]) for (const l of [-0.92, 0.92]) b.box("black", [s - 0.045, s + 0.045], [l - 0.025, l + 0.025], [0.68, 1.82]);
    for (const l of [-0.91, 0.91]) b.box("iron", [0, long], [l - 0.012, l + 0.012], [1.76, 1.82]);
    if (load) {
      const random = lottery(41);
      b.box("coal", [0.08, long - 0.08], [-0.82, 0.82], [0.8, 1.66]);
      for (let i = 0; i < 150; i++) {
        const u = random() * 2 - 1, v = random() * 2 - 1;
        b.ball("coal", [long / 2 + u * (long / 2 - 0.16), v * 0.74, 1.64 + 0.32 * (1 - u ** 4) * (1 - v * v) + random() * 0.05], 0.07 + random() * 0.08, 4);
      }
    }
    b.open = 5;
    for (const s of [long / 2 - 0.85, long / 2 + 0.85]) {
      for (const side of [-1, 1]) b.wheel("iron", "iron", [s, side * 0.5, 0.33], 0.33, side, { arms: 0 }).box("black", [s - 0.13, s + 0.13], [side * 0.6 - 0.05, side * 0.6 + 0.05], [0.24, 0.6]);
      b.rod("iron", [s, -0.5, 0.33], [s, 0.5, 0.33], 0.045, 0.045, 7);
    }
    b.open = 8;
    b.rod("iron", [long - 0.12, 0.72, 0.7], [long - 0.12, 0.72, 2.12], 0.014, 0.014, 6).ring("iron", [long - 0.12, 0.72, 2.12], [0, 0, 1], 0.16, 0.012, 18, 5);
    for (const s of [-0.27, long + 0.2]) b.box("iron", [s, s + 0.075], [-0.09, 0.09], [0.57, 0.74]);
    return { shape: b, pivots: [long / 2 + 0.85, long / 2 - 0.85] };
  }
  const long = 10.4, a = 0.75, e = long - 0.75;
  b.box("black", [0, long], [-0.75, 0.75], [0.62, 0.8]);
  b.box("floor", [0, long], [-1.0, 1.0], [0.8, 0.86]);
  // Matched boards below the windows, a letter board over them.
  const wins = [];
  for (let s = a + 0.42; s < e - 0.75; s += 0.86) wins.push([s, s + 0.52, 1.72, 2.36]);
  for (const side of [-1, 1]) {
    b.wall("wine", "oak", "l", side * 1.03, side, [a, e], [0.84, 2.86], wins);
    for (const [s0, s1, z0, z1] of wins) {
      const l = side * 0.985;
      b.box("lit", [s0, s1], [l - 0.004, l + 0.004], [z0, z1]);
      b.box("oak", [(s0 + s1) / 2 - 0.012, (s0 + s1) / 2 + 0.012], [side * 1.02 - 0.01, side * 1.02 + 0.01], [z0, z1]);
      b.box("oak", [s0 - 0.03, s1 + 0.03], [side * 1.06 - 0.012, side * 1.06 + 0.012], [z0 - 0.045, z0]);
    }
    for (const z of [1.6, 2.5]) b.box("gold", [a, e], [side * 1.052 - 0.003, side * 1.052 + 0.003], [z, z + 0.018]);
  }
  for (const [s, way] of [[a, -1], [e, 1]]) b.wall("wine", "oak", "s", s, way, [-1.03, 1.03], [0.84, 2.86], [[0.42, 0.8, 1.72, 2.36], [-0.8, -0.42, 1.72, 2.36]]).box("lit", [s - way * 0.05 - 0.004, s - way * 0.05 + 0.004], [-0.8, 0.8], [1.72, 2.36]).box("walnut", [s + way * 0.02, s + way * 0.035], [-0.3, 0.3], [0.88, 2.5]);
  // Roof with a clerestory, and open platforms with a brake wheel at each.
  const roof = (l0, l1, z0, z1, s0, s1) => {
    for (const side of [-1, 1]) b.face("black", [s0, side * l0, z0], [s1, side * l0, z0], [s1, side * l1, z1], [s0, side * l1, z1]);
    for (const s of [s0, s1]) b.face("wine", [s, -l0, z0], [s, l0, z0], [s, l1, z1], [s, -l1, z1]);
  };
  roof(1.17, 0.5, 2.84, 3.06, -0.02, long + 0.02);
  b.open = 7;
  for (const side of [-1, 1]) {
    b.box("wine", [0.5, long - 0.5], [side * 0.5 - 0.02, side * 0.5 + 0.02], [3.04, 3.3]);
    for (let s = 1; s < long - 1; s += 0.86) b.box("lit", [s, s + 0.5], [side * 0.523 - 0.003, side * 0.523 + 0.003], [3.1, 3.24]);
  }
  b.open = 8;
  roof(0.62, 0, 3.29, 3.42, 0.4, long - 0.4);
  for (const s of [0.05, long - 0.05]) {
    for (const l of [-0.9, 0.9]) b.rod("iron", [s, l, 0.86], [s, l, 2.88], 0.017, 0.017, 6);
    for (const [l0, l1] of [[-0.9, -0.28], [0.28, 0.9]]) {
      b.rod("iron", [s, l0, 1.7], [s, l1, 1.7], 0.015, 0.015, 6);
      for (let l = l0; l <= l1 + 0.01; l += 0.155) b.rod("iron", [s, l, 0.86], [s, l, 1.7], 0.008, 0.008, 5, 0);
    }
    b.rod("iron", [s, 0.62, 0.86], [s, 0.62, 1.95], 0.013, 0.013, 6).ring("iron", [s, 0.62, 1.95], [0, 0, 1], 0.17, 0.012, 18, 5);
    b.box("iron", s < 1 ? [-0.34, 0] : [long, long + 0.34], [-0.09, 0.09], [0.6, 0.76]);
    for (const side of [-1, 1]) for (const z of [0.36, 0.62]) b.box("oak", [s < 1 ? 0.08 : long - 0.6, s < 1 ? 0.6 : long - 0.08], [side * 0.98 - 0.12, side * 0.98 + 0.12], [z - 0.025, z]);
  }
  b.open = 5;
  for (const centre of [long / 2 - 3.2, long / 2 + 3.2]) {
    for (const s of [centre - 0.55, centre + 0.55]) {
      for (const side of [-1, 1]) b.wheel("iron", "iron", [s, side * 0.5, 0.33], 0.33, side, { arms: 0 });
      b.rod("iron", [s, -0.5, 0.33], [s, 0.5, 0.33], 0.045, 0.045, 7);
    }
    for (const side of [-1, 1]) b.box("oak", [centre - 0.85, centre + 0.85], [side * 0.63 - 0.05, side * 0.63 + 0.05], [0.28, 0.45]);
    b.box("oak", [centre - 0.18, centre + 0.18], [-0.65, 0.65], [0.36, 0.64]);
  }
  for (const side of [-1, 1]) b.rod("iron", [2.4, side * 0.8, 0.62], [long / 2, side * 0.8, 0.4], 0.013, 0.013, 5).rod("iron", [long / 2, side * 0.8, 0.4], [long - 2.4, side * 0.8, 0.62], 0.013, 0.013, 5);
  return { shape: b, pivots: [long / 2 + 3.2, long / 2 - 3.2] };
}

// Cars get a dusk of their own, without the lamp of a cab.
export function carMaterial() {
  const nowhere = () => ({ value: new T.Vector3(0, -900, 0) });
  return engineMaterial({ lamp: nowhere(), fire: nowhere(), lampPower: { value: 0 }, firePower: { value: 0 }, flicker: { value: 1 } });
}

// Set a vehicle on the line by the two points that it turns on, as distances
// from its rear. rear is where that end stands, in metres of track.
const p = [0, 0, 0], q = [0, 0, 0];
export function setOnLine(group, line, rear, [ahead, behind]) {
  line.at(rear + ahead, p);
  line.at(rear + behind, q);
  const long = hypot(p[0] - q[0], p[1] - q[1]), yaw = atan2(p[1] - q[1], p[0] - q[0]);
  const rise = (p[2] - q[2]) / long;
  group.rotation.set(0, yaw, Math.atan(rise), "YZX");
  group.position.set(q[0] - cos(yaw) * behind, q[2] - rise * behind, -(q[1] - sin(yaw) * behind));
  return yaw;
}
// A truck keeps to the curve while the engine above it cuts across.
export function setTruck(node, line, at, yaw) {
  node.rotation.y = Math.atan2(sin(line.heading(at, 1) - yaw), cos(line.heading(at, 1) - yaw));
}
