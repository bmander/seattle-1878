import * as T from "three";
import { beltPit, clutches, dynamo, dynamos, engine, shaft } from "./powerPlan.js";
import { about, belt, bench, both, coupling, nuts, order, pedestal, pulley, ribbon, three } from "../mill/millParts.js";
import { bar } from "../machinery/workshop.js";
import { lettering } from "../machinery/drawings.js";
// The line shaft in its pit, in two halves. Each half has a pulley that an engine drives and
// three that sit loose on it, one for each dynamo, with a friction clutch beside each: four
// jaws faced with maple, which toggles press outward into a ring on the pulley when a sleeve
// slides toward them. In the middle a jaw coupling joins the halves. The levers stand by the
// stile. All of it is ours, after the practice of the time.
const { PI, cos, sin, min, max, abs, asin, sqrt } = Math, TAU = 2 * PI, L = [0, 1, 0];
const { s: SS, z: SZ, r: SR, from, to } = shaft, FLOOR = shaft.pit.z, A = (l, z = SZ, s = SS) => [s, l, z];
const sides = [["north", 1], ["south", -1]];
// Of a clutch, measured from the middle of its pulley toward the middle of the house: the
// plane of the jaws, the pins of the toggles, and how far the sleeve travels.
const CLUTCH = { jaws: 0.215, pin: 0.255, shut: 0.27, travel: 0.07, inner: 0.075, toggle: 0.16, ring: 0.3 };
const RODS = { s: 45.32, z: [0.3, 0.36, 0.42], join: 0.26, foot: 0.06 }, JOIN = 0.05, HOT = 1.02; // the bearing beside the coupling is the one that runs dry
const HALF = JOIN / 2, JAW = 0.76; // the face where the jaws of the coupling meet
const lever = dynamos.map((d, i) => ({ ...d, at: clutches.l[i], rod: RODS.z[d.way > 0 ? i : 5 - i], sleeve: d.pulley - d.way * (CLUTCH.shut + 0.02) }));

// A belt that whips where it slips. Every point between the pulleys is moved by a wave.
function whip(b, a, c) {
  const at = b.mesh.geometry.attributes.position, still = at.array.slice(), wave = (s, time, size) => { const u = (s - c) / (a - c); if (u <= 0 || u >= 1) return 0; const w = 4 * u * (1 - u); return size * w * w * (0.62 * sin(9.4 * u - time * 23) + 0.38 * sin(17 * u + time * 31)); };
  const marks = b.node.children.filter((m) => m !== b.mesh);
  let moved = false;
  return (time, size) => {
    if (size > 0.001) for (const m of marks) m.position.y += wave(m.position.x, time, size);
    if (size <= 0.001 && !moved) return;
    moved = size > 0.001;
    for (let i = 0; i < still.length; i += 3) at.array[i + 1] = still[i + 1] + (moved ? wave(still[i] + a, time, size) : 0);
    at.needsUpdate = true;
  };
}

export function lineShaft(f, kit) {
  const { frame, put, grab, later } = f, turning = {};
  const node = (at, parent = frame) => { const n = new T.Group(); n.position.copy(three(at)); if (parent !== frame) n.position.sub(parent.position); parent.add(n); return n; };
  const into = (parent, sh, name, at) => { const m = sh.mesh(kit.metal, "shaft:" + name); m.position.copy(three(at)).sub(parent.userData.from ?? parent.position); m.userData.at = at; parent.add(m); return m; };

  // --- What turns. ---
  for (const [side, w] of sides) {
    const hub = (turning[side] = node(A(0))), c = bench(A(0));
    const ends = w > 0 ? [JAW + 0.02, shaft.l[1] + 0.03] : [-0.62, -shaft.l[1] - 0.03];
    c.turned("bright", A(ends[0]), A(ends[1]), [[0, SR - 0.004], [0.002, SR], [0.998, SR], [1, SR - 0.005]], 22, 1);
    // Collars against the bearings, and a flanged coupling where two lengths meet.
    for (const [l, k] of [[4.75, 1], [4.75, -1], [6.75, 1]]) { const m = w * (l + k * 0.17); c.turned("cast", A(m - 0.024), A(m + 0.024), [[0, SR], [0, 0.088], [0.12, 0.092], [0.88, 0.092], [1, 0.088], [1, SR]], 20).studs("worn", [A(m, SZ + 0.09)], [0, 0, 1], 0.011, 1.4); }
    coupling(c, A(w * 3.05), L, SR);
    // The spiders of the clutches: a hub and four forks, between which the jaws slide.
    for (const d of lever) if (d.way === w) {
      const m = d.pulley - w * CLUTCH.jaws;
      c.turned("cast", A(m - 0.05), A(m + 0.05), [[0, SR], [0, 0.092], [0.1, 0.1], [0.9, 0.1], [1, 0.092], [1, SR]], 22);
      for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, u = [cos(a), sin(a)], v = [-sin(a), cos(a)]; for (const k of both) { const p = (r) => [SS + u[0] * r + v[0] * k * 0.052, SZ + u[1] * r + v[1] * k * 0.052]; c.cut("cast", "l", about(m, 0.026), bar(p(0.07), p(0.236), 0.017, 0.013, 5), { bevel: 0.003 }); } }
      for (const k of both) c.block("worn", about(SS, 0.012), about(m + k * 0.075, 0.03), [SZ + SR - 0.004, SZ + SR + 0.011], 0.002);
    }
    into(hub, c, side, A(0));
  }
  // The pulley of the engine. It drives the shaft by pawls, so that the shaft may run ahead.
  const driven = {};
  for (const [side, w] of sides) {
    const l = w * from.l, hub = (driven[side] = node(A(l))), c = bench(A(l));
    pulley(c, "castGreen", A(l), L, from.r, from.wide, { shaft: SR, n: 8, hub: 0.11, sweep: 0 });
    c.turned("cast", A(l - w * 0.2), A(l - w * 0.245), [[0, 0.1], [0, 0.17], [0.1, 0.176], [0.9, 0.176], [1, 0.17], [1, 0.1]], 30);
    into(hub, c, side + "Driven", A(l));
  }
  later("shaft:pawls", () => {
    const c = bench(A(0));
    for (const [, w] of sides) {
      const l = w * (from.l - 0.265);
      c.turned("cast", A(l - 0.018), A(l + 0.018), [[0, SR], [0, 0.085], [1, 0.085], [1, SR]], 20);
      for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3, p = (r, x) => [SS + r * cos(a + x), SZ + r * sin(a + x)]; c.cut("bright", "l", about(l, 0.013), [p(0.07, -0.3), p(0.07, 0.3), p(0.158, 0.52), p(0.168, 0.38)], { bevel: 0.002 }); }
    }
    return c;
  }, turning.north);

  // Six loose pulleys, each with the ring of its clutch.
  const loose = lever.map((d) => {
    const hub = node(A(d.pulley)), c = bench(A(d.pulley)), p = (x) => A(d.pulley - d.way * x), R = CLUTCH.ring;
    pulley(c, "castGreen", A(d.pulley), L, to.r, to.wide, { shaft: SR + 0.012, n: 6, hub: 0.1, sweep: 0 });
    c.turned("bronze", p(-0.13), p(0.135), [[0, SR + 0.001], [0, SR + 0.014], [1, SR + 0.014], [1, SR + 0.001]], 20);
    c.turned("cast", p(0.03), p(0.255), [[0, R * 0.8], [0.3, R + 0.004], [0.55, R + 0.024], [0.8, R + 0.024], [0.82, R + 0.034], [1, R + 0.034], [1, R], [0.5, R], [0.3, R - 0.02], [0.1, R * 0.72]], 40);
    into(hub, c, "pulley" + d.n, A(d.pulley));
    return hub;
  });
  // The sleeve of each clutch turns with the shaft and slides on it.
  const sleeves = lever.map((d) => {
    const hub = node(A(d.sleeve)), c = bench(A(d.sleeve)), w = d.way, p = (x) => A(d.sleeve + w * x);
    c.turned("bright", p(-0.075), p(0.04), [[0, SR + 0.001], [0, 0.076], [0.08, 0.08], [0.24, 0.08], [0.25, 0.066], [0.56, 0.066], [0.57, 0.08], [0.94, 0.08], [1, 0.072], [1, SR + 0.001]], 24);
    for (let i = 0; i < 4; i++) { const a = (i * PI) / 2, u = [cos(a), sin(a)], v = [-sin(a), cos(a)]; for (const k of both) c.cut("bright", "l", order(d.sleeve + w * 0.002, d.sleeve + w * 0.038), bar([SS + u[0] * 0.068 + v[0] * k * 0.016, SZ + u[1] * 0.068 + v[1] * k * 0.016], [SS + u[0] * 0.083 + v[0] * k * 0.016, SZ + u[1] * 0.083 + v[1] * k * 0.016], 0.007, 0.007, 4)); }
    into(hub, c, "sleeve" + d.n, A(d.sleeve));
    return hub;
  });
  // Jaws and toggles, four to a clutch: one shape each, set where the sleeve puts them.
  // They are drawn about their pin, outward along s, the plane of the pulley toward +l.
  const jawShape = bench([0, 0, 0]), linkShape = bench([0, 0, 0]);
  {
    const out = CLUTCH.ring - (CLUTCH.inner + sqrt(CLUTCH.toggle ** 2 - (CLUTCH.shut - CLUTCH.pin) ** 2)), face = (r, n = 4) => Array.from({ length: n + 1 }, (_, i) => { const a = -0.42 + (0.84 * i) / n; return [r * cos(a) - CLUTCH.ring + out, r * sin(a)]; }), deep = [0.012, 0.075];
    jawShape.cut("cast", "l", deep, [...face(CLUTCH.ring - 0.02), [0.012, 0.032], [-0.012, 0.03], [-0.012, -0.03], [0.012, -0.032]], { bevel: 0.003 });
    jawShape.cut("ash", "l", [deep[0] + 0.002, deep[1] - 0.002], [...face(CLUTCH.ring - 0.0005), ...face(CLUTCH.ring - 0.02).reverse()]);
    for (const k of both) jawShape.cut("bright", "z", about(k * 0.017, 0.006), [[-0.01, -0.012], [0.01, -0.012], [0.012, 0.014], [-0.012, 0.014]], { bevel: 0.001 });
    jawShape.rod("steel", [0, 0, -0.026], [0, 0, 0.026], 0.006, 0.006, 8);
    linkShape.cut("bright", "z", about(0, 0.0085), bar([0, 0], [CLUTCH.toggle, 0], 0.013, 0.013, 6), { bevel: 0.002 }).rod("steel", [0, 0, -0.024], [0, 0, 0.024], 0.006, 0.006, 8);
  }
  const many = (sh, name) => { const g = sh.mesh(kit.metal).geometry, m = new T.InstancedMesh(g, kit.metal, 24); m.name = "shaft:" + name; m.frustumCulled = false; frame.add(m); return m; };
  const jaws = many(jawShape, "jaws"), links = many(linkShape, "toggles"), one = new T.Matrix4(), turn = new T.Matrix4(), tilt = new T.Matrix4(), flip = new T.Matrix4();
  // What does not turn: the strap in the groove of the sleeve, its arm, and the rod to the lever.
  const forks = lever.map((d) => {
    const w = d.way, l = d.sleeve - w * 0.0265, hub = node(A(l)), c = bench(A(l)), { s } = RODS, z = d.rod;
    c.turned("bronze", A(l - 0.0165), A(l + 0.0165), [[0, 0.067], [0, 0.092], [0.1, 0.095], [0.9, 0.095], [1, 0.092], [1, 0.067]], 24);
    for (const k of both) { c.block("bronze", about(SS, 0.032), about(l, 0.014), order(SZ + k * 0.088, SZ + k * 0.122), 0.003).block("soot", about(SS, 0.001), about(l, 0.0145), order(SZ + k * 0.066, SZ + k * 0.1225), 0); nuts(c, [[SS + 0.032, l, SZ + k * 0.108]], [1, 0, 0], 0.0095, { washer: false }); }
    c.block("bronze", [SS + 0.088, SS + 0.13], about(l, 0.015), about(SZ, 0.02), 0.003);
    c.cut("castGreen", "l", about(l, 0.011), [[SS + 0.11, SZ - 0.02], [SS + 0.11, SZ + 0.02], [SS + 0.32, SZ - 0.02], [s + 0.012, z + 0.05], [s + 0.024, z], [s - 0.024, z], [s - 0.03, z + 0.035], [SS + 0.29, SZ - 0.075]], { bevel: 0.003 });
    c.turned("castGreen", [s, l - 0.04, z], [s, l + 0.04, z], [[0, 0.019], [0.1, 0.023], [0.9, 0.023], [1, 0.019]], 14, 1).studs("worn", [[s, l, z + 0.021]], [0, 0, 1], 0.008, 1.3);
    c.rod("bright", [s, d.at - w * 0.03, z], [s, l + w * 0.07, z], 0.0125, 0.0125, 10);
    // The pin that the lever moves, between two collars.
    const pin = d.at + (w * CLUTCH.travel) / 2;
    for (const k of both) c.turned("worn", [s, pin + k * 0.0125, z], [s, pin + k * 0.03, z], [[0, 0.021], [1, 0.021]], 12, 1);
    return { hub, mesh: into(hub, c, "fork" + d.n, A(l)) };
  });
  // --- The middle: a thin shaft under the stile, fast to the south half. ---
  const quill = node(A(0)), slide = node(A(JAW));
  {
    const c = bench(A(0)), q = 0.042;
    c.rod("bright", A(-0.7), A(JAW - 0.004), q, q, 18);
    coupling(c, A(-0.74), L, SR);
    c.block("worn", about(SS, 0.009), [0.5, JAW - 0.006], [SZ + q - 0.004, SZ + q + 0.01], 0.002);
    into(quill, c, "quill", A(0));
    // Four square jaws on each half, that reach between each other. Each is a little narrow.
    const teeth = (b, l0, l1, off, ink) => { for (let i = 0; i < 4; i++) { const a = off + (i * PI) / 2, ring = []; for (let k = 0; k <= 5; k++) { const w = a + 0.02 + ((PI / 4 - 0.04) * k) / 5; ring.push([SS + 0.128 * cos(w), SZ + 0.128 * sin(w)]); } for (let k = 5; k >= 0; k--) { const w = a + 0.03 + ((PI / 4 - 0.06) * k) / 5; ring.push([SS + 0.066 * cos(w), SZ + 0.066 * sin(w)]); } b.cut(ink, "l", order(l0, l1), ring, { bevel: 0.002 }); } };
    const b = bench(A(JAW)), g = JAW - 0.055;
    b.turned("cast", A(JAW - 0.17), A(JAW), [[0, q + 0.001], [0, 0.078], [0.12, 0.084], [0.13, 0.07], [0.33, 0.07], [0.34, 0.084], [0.5, 0.09], [0.66, 0.126], [0.7, 0.13], [1, 0.13], [1, q + 0.001]], 30);
    teeth(b, JAW - 0.002, JAW + 0.042, 0, "bright");
    into(slide, b, "slidingJaw", A(JAW));
    const n = bench(A(0)), f0 = JAW + 0.044;
    n.turned("cast", A(f0), A(JAW + 0.16), [[0, SR], [0, 0.13], [0.42, 0.13], [0.5, 0.124], [0.62, 0.092], [1, 0.086], [1, SR]], 30);
    teeth(n, f0 + 0.002, f0 - 0.042, PI / 4, "bright");
    into(turning.north, n, "fixedJaw", A(0));
  }
  const joinFork = node(A(JAW - 0.13));
  {
    const l = JAW - 0.13, c = bench(A(l)), s = RODS.s, z = RODS.join;
    c.turned("bronze", A(l - 0.015), A(l + 0.015), [[0, 0.071], [0, 0.098], [1, 0.098], [1, 0.071]], 22);
    for (const k of both) nuts(c.block("bronze", about(SS, 0.03), about(l, 0.013), order(SZ + k * 0.092, SZ + k * 0.122), 0.003), [[SS + 0.03, l, SZ + k * 0.11]], [1, 0, 0], 0.009, { washer: false });
    c.cut("castGreen", "l", about(l, 0.011), [[SS + 0.09, SZ - 0.02], [SS + 0.09, SZ + 0.02], [SS + 0.32, SZ - 0.02], [s + 0.012, z + 0.05], [s + 0.024, z], [s - 0.024, z], [s - 0.03, z + 0.035], [SS + 0.29, SZ - 0.08]], { bevel: 0.003 });
    c.rod("bright", [s, l - 0.025, z], [s, clutches.join[1] + 0.03, z], 0.0125, 0.0125, 10);
    into(joinFork, c, "joinFork", A(l));
  }

  // --- The levers in their stand. Each is fast on a shaft that runs under the boards to the pit. ---
  const stick = (at, z, long, ink, wide = 0.021) => {
    const pivot = [clutches.s, at, RODS.foot], hub = node(pivot), c = bench(pivot), p = (h, x = 0) => [clutches.s, at + x, RODS.foot + h];
    c.rod("bright", [RODS.s - 0.03, at, RODS.foot], [clutches.s + 0.05, at, RODS.foot], 0.0175, 0.0175, 12);
    c.turned("castGreen", [RODS.s - 0.022, at, RODS.foot], [RODS.s + 0.022, at, RODS.foot], [[0, 0.028], [0.1, 0.032], [0.9, 0.032], [1, 0.028]], 14, 1);
    // A slot at the end of the short arm takes the pin on the rod.
    c.cut("castGreen", "s", about(RODS.s, 0.0095), bar([at, RODS.foot], [at, z + 0.006], 0.026, 0.021, 7), { bevel: 0.002 });
    c.turned("castGreen", [clutches.s - 0.024, at, RODS.foot], [clutches.s + 0.024, at, RODS.foot], [[0, 0.032], [0.1, 0.036], [0.9, 0.036], [1, 0.032]], 14, 1);
    const arm = into(hub, c, "leverShaft", pivot), h = bench(pivot);
    h.cut("steel", "s", about(clutches.s, 0.0075), [[at - wide, RODS.foot], [at + wide, RODS.foot], [at + wide * 0.55, RODS.foot + long - 0.2], [at - wide * 0.55, RODS.foot + long - 0.2]], { bevel: 0.002 });
    h.turned("worn", p(long - 0.235), p(long - 0.185), [[0, 0.013], [0.15, 0.0185], [0.9, 0.0185], [1, 0.017]], 14, 1).turned(ink, p(long - 0.19), p(long), [[0, 0.014], [0.12, 0.017], [0.5, 0.0215], [0.86, 0.018], [0.94, 0.0225], [1, 0.012]], 14, 1);
    // The latch that drops into the quadrant, and its trigger beside the grip.
    h.rod("bright", [clutches.s + 0.014, at, RODS.foot + 0.6], [clutches.s + 0.014, at, RODS.foot + long - 0.24], 0.0042, 0.0042, 6).cut("bright", "s", about(clutches.s + 0.014, 0.005), [[at - 0.006, RODS.foot + 0.585], [at + 0.006, RODS.foot + 0.585], [at + 0.006, RODS.foot + 0.66], [at - 0.006, RODS.foot + 0.66]]);
    h.pipe("bright", [[clutches.s + 0.014, at, RODS.foot + long - 0.25], [clutches.s + 0.04, at, RODS.foot + long - 0.2], [clutches.s + 0.036, at, RODS.foot + long - 0.07]], 0.0042, { bend: 0.02, n: 6 });
    return { hub, arm, hand: into(hub, h, "lever", pivot), high: z - RODS.foot };
  };
  const hands = lever.map((d) => { const x = stick(d.at, d.rod, 0.98, "ash"); grab("clutch" + d.n, x.hand, [clutches.s, d.at, 0.8], [0.14, 0.24, 0.52]); return x; });
  const joiner = stick(clutches.join[1], RODS.join, 1.1, "castRed", 0.025);
  grab("coupling", joiner.hand, [clutches.s, clutches.join[1], 0.92], [0.14, 0.24, 0.54]);

  // --- Belts. ---
  const main = Object.fromEntries(sides.map(([side, w]) => {
    const b = belt(f, "belt" + side, { plane: "s", at: w * from.l, wide: 0.6, a: [engine.crank, engine.z, engine.wheel.r], b: [SS, SZ, from.r], turn: 1, sag: 0.15, thick: 0.01, joints: 6 });
    return [side, { ...b, whip: whip(b, engine.crank, SS) }];
  }));
  const small = lever.map((d) => {
    const b = belt(f, "belt" + d.n, { plane: "s", at: d.pulley, wide: 0.29, a: [SS, SZ, to.r], b: [d.s, dynamo.z, dynamo.r], turn: 1, sag: 0.06, thick: 0.007, joints: 4 });
    return { ...b, whip: whip(b, SS, d.s) };
  });

  // --- What stands. ---
  const wide = (l) => (l === 8.45 ? 0.125 : l === 1.02 ? 0.16 : 0.24), foot = 0.4;
  {
    const c = bench([0, 0, 0], 4);
    for (const [, w] of sides) for (const l of shaft.bearings) {
      const half = l > 8 ? [8.385, 8.66] : l < 1.1 ? [0.93, 1.1] : [l - 0.16, l + 0.16], span = order(w * half[0], w * half[1]);
      c.shade = 0.8;
      c.box("brick", about(SS, 0.27), span, [FLOOR - 0.02, foot - 0.12]);
      c.shade = 1;
      c.block("stone", about(SS, 0.3), [span[0] - 0.004, span[1] + 0.004], [foot - 0.12, foot], 0.01);
    }
    put(c, "shaft:piers");
  }
  for (const [side, w] of sides) later("shaft:bearings" + side, () => {
    const c = bench([0, 0, 0]);
    for (const l of shaft.bearings) {
      pedestal(c, "castGreen", A(w * l), SR, wide(l), foot, true, l < 8 && l > 2);
      // Mortar in the joints of the pier.
      const half = l > 8 ? [8.385, 8.66] : l < 1.1 ? [0.93, 1.1] : [l - 0.16, l + 0.16], span = order(w * half[0], w * half[1]);
      c.shade = 0.8;
      for (let i = 0; i < 6; i++) { const z = FLOOR + 0.066 + i * 0.066; if (z > foot - 0.13) break; for (const k of both) { c.box("mortar", order(SS + k * 0.27, SS + k * 0.2712), span, about(z, 0.0045)); c.box("mortar", about(SS, 0.27), order(span[k > 0 ? 1 : 0], span[k > 0 ? 1 : 0] + k * 0.0012), about(z, 0.0045)); for (let x = -0.24 + (i % 2) * 0.1; x < 0.27; x += 0.21) c.box("mortar", about(SS + x, 0.0045), order(span[k > 0 ? 1 : 0], span[k > 0 ? 1 : 0] + k * 0.0012), [z - 0.066, z]); } }
      c.shade = 1;
    }
    // Brackets on the piers hold the long rods of the clutches.
    const mine = lever.filter((d) => d.way === w);
    for (const l of shaft.bearings.slice(0, 4)) {
      const rods = mine.filter((d) => min(abs(d.at), abs(d.sleeve)) < l + 0.05 && max(abs(d.at), abs(d.sleeve)) > l - 0.02);
      if (!rods.length) continue;
      c.cut("castGreen", "l", about(w * l, 0.012), [[SS + 0.29, 0.29], [SS + 0.29, 0.39], [RODS.s - 0.05, RODS.z[2] + 0.03], [RODS.s, RODS.z[2] + 0.045], [RODS.s + 0.035, RODS.z[2]], [RODS.s + 0.035, RODS.z[0] - 0.02], [RODS.s, RODS.z[0] - 0.045], [RODS.s - 0.05, RODS.z[0] - 0.03]], { bevel: 0.004 });
      for (const d of rods) c.turned("bronze", [RODS.s, w * l - 0.035, d.rod], [RODS.s, w * l + 0.035, d.rod], [[0, 0.013], [0, 0.022], [1, 0.022], [1, 0.013]], 14);
    }
    return c;
  });
  later("shaft:stand", () => {
    const c = bench([0, 0, 0], 6), s = clutches.s;
    for (const [, w] of sides) {
      const l = w > 0 ? [0.66, 1.93] : [0.99, 1.93], span = order(w * l[0], w * l[1]), list = lever.filter((d) => d.way === w);
      // Two cast ends, a planed bar with slots, and over each slot a quadrant with its notches.
      for (const m of l) {
        c.cut("castGreen", "l", about(w * m, 0.013), [[s - 0.13, 0.02], [s + 0.13, 0.02], [s + 0.12, 0.05], [s + 0.045, 0.14], [s + 0.034, 0.57], [s - 0.034, 0.57], [s - 0.045, 0.14], [s - 0.12, 0.05]], { bevel: 0.004 });
        c.block("castGreen", about(s, 0.14), about(w * m, 0.04), [0, 0.022], 0.005);
        nuts(c, both.map((k) => [s + k * 0.112, w * m + 0.024, 0.022]), [0, 0, 1], 0.01, { washer: false });
      }
      for (const k of both) c.block("castGreen", about(s + k * 0.029, 0.008), span, [0.5, 0.565], 0.003);
      const stands = [...list.map((d) => [d.at, asin(CLUTCH.travel / 2 / (d.rod - RODS.foot))]), ...(w > 0 ? [[clutches.join[1], asin(HALF / (RODS.join - RODS.foot))]] : [])];
      for (const [m, a] of stands) {
        const r = 0.62, ring = [], reach = a + 0.045, p = (q, x) => [m + q * sin(x), RODS.foot + q * cos(x)], n = 12;
        for (let i = 0; i <= n; i++) { const x = -reach + (2 * reach * i) / n; ring.push(p(r, x)); }
        for (let i = n; i >= 0; i--) { const x = -reach + (2 * reach * i) / n; ring.push(p(r - 0.06, x)); }
        c.cut("bright", "s", about(s + 0.029, 0.0045), ring, { bevel: 0.0015 });
        for (const x of [-a, 0, a]) c.box("soot", about(s + 0.034, 0.0006), about(m + r * sin(x), 0.0045), [RODS.foot + r * cos(x) - 0.018, RODS.foot + r * cos(x) - 0.002]);
        for (const x of both) c.block("castGreen", about(s, 0.022), about(m + x * 0.135, 0.008), [0.5, 0.56], 0.002);
      }
      // Bearings of the lever shafts, and the boards over them.
      for (const [m] of stands) for (const x of [s - 0.09, RODS.s + 0.09]) c.block("cast", about(x, 0.02), about(m, 0.034), [0, RODS.foot + 0.034], 0.004);
      const cover = order(w * l[0], w * l[1]);
      for (let i = 0; i < 5; i++) { const a = RODS.s + 0.13 + i * 0.156; c.shade = 0.8 + 0.12 * ((i * 3) % 4); c.along = "l"; c.block("oak", [a, a + 0.152], cover, [0.1, 0.122], 0.004); c.along = null; }
      c.shade = 1;
      for (const m of cover) c.box("oak", [RODS.s + 0.13, RODS.s + 0.91], order(m, m - Math.sign(m - (cover[0] + cover[1]) / 2) * 0.022), [0, 0.1]);
      c.box("oak", [RODS.s + 0.885, RODS.s + 0.908], cover, [0, 0.1]).box("oak", [RODS.s + 0.13, RODS.s + 0.152], cover, [0, 0.1]);
    }
    // The shelf for the can and the dressing. Under it a coil of spare belt, tied with a thong.
    c.turned("cast", [s, -0.82, 0], [s, -0.82, 0.7], [[0, 0.1], [0.03, 0.1], [0.04, 0.03], [0.1, 0.022], [0.9, 0.022], [0.96, 0.05], [1, 0.07]], 16, 3);
    c.along = "l";
    c.block("oak", about(s, 0.11), [-0.985, -0.655], [0.7, 0.722], 0.004);
    c.along = null;
    for (const k of both) c.box("oak", about(s + k * 0.105, 0.005), [-0.985, -0.655], [0.722, 0.742]);
    const coil = [], turns = 5.5, n = 66;
    for (let i = 0; i <= n; i++) { const a = (i / n) * turns * TAU, r = 0.072 + 0.0115 * (a / TAU) * 1.25; coil.push([s + r * cos(a), -0.82 + r * sin(a)]); }
    for (const [d, z0] of [[0, 0.03]]) for (const e of [0, 0.007]) c.surface("belt", coil.map(([x, y]) => { const u = [x - s, y + 0.82], q = sqrt(u[0] ** 2 + u[1] ** 2), k = 1 + (e + d) / q; return [z0, z0 + 0.1].map((z) => [s + u[0] * k, -0.82 + u[1] * k, z]); }));
    c.shade = 1.2;
    c.surface("belt", coil.map(([x, y]) => { const u = [x - s, y + 0.82], q = sqrt(u[0] ** 2 + u[1] ** 2), k = 1 + 0.007 / q; return [[x, y, 0.1305], [s + u[0] * k, -0.82 + u[1] * k, 0.1305]]; }));
    c.shade = 1;
    c.box("rope", [s + 0.05, s + 0.162], about(-0.82, 0.006), [0.13, 0.134]).box("rope", [s + 0.158, s + 0.162], about(-0.82, 0.006), [0.03, 0.134]);
    // A tin cup, in which the stick of dressing stands.
    c.turned("tin", [s, -0.73, 0.722], [s, -0.73, 0.79], [[0, 0], [0, 0.03], [1, 0.032], [1, 0.029], [0.1, 0.027], [0.1, 0]], 16);
    return c;
  });
  // Numbers over the levers.
  for (const [, w] of sides) {
    const list = lever.filter((d) => d.way === w);
    for (const d of list) f.jobs.push(() => f.fine.push(kit.label(lettering(String(d.n), 64, 64, { ground: "#221c12", ink: "#e2bb62", size: 0.9 }), [clutches.s + 0.0385, d.at, 0.533], L, [0, 0, 1], 0.05, 0.05)));
    if (w > 0) f.jobs.push(() => f.fine.push(kit.label(lettering("COUPLING", 128, 40, { ground: "#221c12", ink: "#e2bb62", size: 0.6 }), [clutches.s + 0.0385, clutches.join[1], 0.533], L, [0, 0, 1], 0.12, 0.04)));
  }
  // Rails beside the belts of the engines, along the trench, and beside the two belts next to the stile.
  later("shaft:rails", () => {
    const c = bench([0, 0, 0]), run = (points, ink, high = 0.95) => points.forEach(([s, l], i) => {
      c.turned("cast", [s, l, 0], [s, l, 0.07], [[0, 0.05], [0.18, 0.05], [0.25, 0.042], [0.6, 0.022], [1, 0.019]], 9);
      c.rod(ink, [s, l, 0.05], [s, l, high], 0.0145, 0.0145, 7);
      for (const z of [high * 0.53, high]) c.ball("cast", [s, l, z], 0.025, 5);
      const next = points[i + 1];
      if (next) for (const z of [high * 0.53, high]) c.rod(ink, [s, l, z], [...next, z], 0.0125, 0.0125, 7, 0);
    });
    for (const [, w] of sides) {
      for (const l of [beltPit.l[0] - 0.045, beltPit.l[1] + 0.045]) run([45.62, 46.85, 48.1, 49.35, 50.5].map((s) => [s, w * l]), "iron");
      run([41.15, 42.3, 43.45].map((s) => [s, w * (1.72 - 0.21)]), "iron", 0.9);
      // An oak curb on the edge of the trench keeps a foot from slipping in.
      for (const l of beltPit.l) c.block("oak", [beltPit.s[0], beltPit.s[1] - 0.02], order(w * (l + (l < 5.5 ? 0 : 0.07)), w * (l - (l < 5.5 ? 0.07 : 0))), [0, 0.06], 0.008);
    }
    return c;
  });
  // --- The can and the stick of dressing. When they are used they go round by themselves. ---
  const canAt = [clutches.s, -0.9, 0.724], can = node(canAt), c = bench(canAt, 6), q = (x, y, z) => [canAt[0] + x, canAt[1] + y, canAt[2] + z];
  c.turned("tin", canAt, q(0, 0, 0.15), [[0, 0.045], [0.04, 0.05], [0.4, 0.048], [0.62, 0.024], [0.74, 0.012], [0.76, 0.017], [0.86, 0.017], [0.88, 0.01], [1, 0.008]], 20, 1);
  c.pipe("tin", [q(-0.015, 0, 0.07), q(-0.07, 0, 0.15), q(-0.2, 0, 0.225)], 0.0048, { bend: 0.05, n: 7 }).pipe("tin", [q(0.038, 0, 0.03), q(0.09, 0, 0.045), q(0.082, 0, 0.12), q(0.014, 0, 0.13)], 0.005, { bend: 0.03, n: 7 });
  const canMesh = into(can, c, "can", canAt);
  grab("oilShaft", canMesh, q(-0.04, 0, 0.1), [0.26, 0.13, 0.24]);
  const dressAt = [clutches.s, -0.73, 0.735], dress = node(dressAt), e = bench(dressAt, 6);
  e.turned("ash", [dressAt[0], dressAt[1], dressAt[2]], [dressAt[0] + 0.012, dressAt[1], dressAt[2] + 0.21], [[0, 0.02], [0.96, 0.02], [1, 0.016]], 14, 1).turned("walnut", [dressAt[0] + 0.0115, dressAt[1], dressAt[2] + 0.19], [dressAt[0] + 0.016, dressAt[1], dressAt[2] + 0.27], [[0, 0.0215], [0.9, 0.0205], [1, 0.012]], 14, 1);
  e.turned("white", [dressAt[0] + 0.004, dressAt[1], dressAt[2] + 0.08], [dressAt[0] + 0.009, dressAt[1], dressAt[2] + 0.16], [[0, 0.0207], [1, 0.0207]], 14);
  const dressMesh = into(dress, e, "dressing", dressAt);
  grab("dress", dressMesh, [dressAt[0] + 0.005, dressAt[1] + 0.02, dressAt[2] + 0.13], [0.13, 0.13, 0.32]);
  const walk = (list, k, home, out) => { const x = k * (list.length - 1), i = min(list.length - 2, Math.floor(x)), t = x - i, s = t * t * (3 - 2 * t), a = list[i], b = list[i + 1]; out.set(home[0] + a[0] + (b[0] - a[0]) * s, home[2] + a[2] + (b[2] - a[2]) * s, -home[1] - a[1] - (b[1] - a[1]) * s); };
  const canRound = [[0, 0, 0], [-0.3, 0.3, 0.35], [-1.5, -0.1, 0.42], [-1.55, 1.9, 0.42], [-1.55, 3.3, 0.42], [-1.4, -1.5, 0.45], [-0.3, -0.1, 0.4], [0, 0, 0]], dressRound = [[0, 0, 0], [-0.3, -0.3, 0.5], [-1.55, -0.99, 0.85], [-1.75, -0.99, 0.86], [-1.5, -0.99, 0.84], [-1.7, -0.99, 0.86], [-0.3, -0.2, 0.5], [0, 0, 0]];

  // --- After a wreck. Made when it happens. ---
  const ruins = {};
  const heap = (sh, l, s0, s1, seed) => { for (const [off, high] of [[0, 0], [0.05, 0.02]]) ribbon(sh, "s", l + off, 0.29, Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [s0 + (s1 - s0) * t, 0.012 + high + 0.13 * abs(sin(i * 2.1 + seed + off * 40)) ** 2, 0.06 * sin(i * 1.3 + seed)]; }), 0.007); };
  // The belt of an engine: one end still over its pulley, the other in the trench and on the floor.
  const slack = (sh, w) => {
    const l = w * from.l, r = from.r + 0.012, over = [0.15, 0.7, 1.3, 1.9, 2.5, 3.0].map((a) => [SS + r * cos(a), SZ + r * sin(a)]);
    ribbon(sh, "s", l, 0.6, [[48.6, -0.72, 0.02], [47.6, -0.7], [46.6, -0.6], [46.0, 0.03], [45.65, 0.03], [45.3, 0.28], ...over, [SS - r - 0.01, 0.35], [SS - r - 0.03, FLOOR + 0.12], [SS - 0.3, FLOOR + 0.03], [SS + 0.2, FLOOR + 0.02]], 0.01);
    ribbon(sh, "s", l + 0.04 * w, 0.6, [[50.4, -0.72, -0.03], [49.6, -0.4, 0.02], [49.1, -0.25, 0.04], [48.6, -0.5, 0.02], [48.1, -0.71], [47.3, -0.69, -0.02]], 0.01);
  };
  const wreck = (what) => {
    const sh = bench([0, 0, 0]);
    if (what === "shaft") {
      for (const [, w] of sides) slack(sh, w);
      for (const d of lever) heap(sh, d.pulley, 41.15, 43.4, d.n);
      // The bearing that ran dry: scorched, its cap lifted, with the metal run out of it.
      const o = A(HOT), k = SR;
      pedestal(sh, "char", o, k * 1.03, wide(HOT) * 1.03, foot - 0.001, false, false);
      for (const x of both) for (let i = 0; i < 5; i++) { const a = -0.5 * PI + (i - 2) * 0.42; sh.turned("bright", [SS + k * 1.4 * cos(a), HOT + x * (wide(HOT) / 2 + 0.01), SZ + k * 1.4 * sin(a)], [SS + k * 1.5 * cos(a), HOT + x * (wide(HOT) / 2 + 0.016), SZ - 0.16 - 0.09 * abs(sin(i * 5))], [[0, 0.009], [0.7, 0.005], [0.9, 0.008], [1, 0.003]], 7, 1); }
      sh.turned("char", A(HOT - 0.17), A(HOT + 0.17), [[0, SR + 0.0012], [1, SR + 0.0012]], 22);
      const spill = Array.from({ length: 14 }, (_, i) => { const a = (i * TAU) / 14, r = 1 + 0.3 * sin(a * 3); return [SS + 0.24 + 0.05 * r * cos(a), HOT + 0.065 * r * sin(a), foot + 0.002]; });
      sh.face("bright", ...spill);
    } else slack(sh, what === "north" ? 1 : -1);
    const mesh = put(sh, "shaft:ruin" + what);
    f.fine.push(mesh);
    return mesh;
  };

  let oil = null, oiling = 1, grip = null, dressing = 1, joined = 0;
  const m4 = new T.Matrix4();
  return {
    places: { shaftN: A(HOT), shaftS: A(-HOT), coupling: A(JAW), belts: [(SS + engine.crank) / 2, 0, 1.2] },
    show(power, time, dt, ease) {
      const { shaft: h, ctl, dynamos: d, wrecked } = power, thrown = wrecked?.what === "shaft", burst = wrecked?.what === "wheel" ? wrecked.where : null;
      for (const key of ["shaft", "north", "south"]) { const on = key === "shaft" ? thrown : burst === key; if (on) ruins[key] ??= wreck(key); if (ruins[key]) ruins[key].visible = on; }
      for (const [side] of sides) {
        const x = h[side], b = main[side], slip = h.belts[side], pulleyTurn = x.pulley ?? x.theta;
        turning[side].rotation.z = x.theta;
        driven[side].rotation.z = pulleyTurn;
        b.node.visible = !thrown && burst !== side;
        if (!b.node.visible) continue;
        b.show(pulleyTurn * from.r);
        b.whip(time, min(1, slip * 3) * 0.13);
      }
      quill.rotation.z = h.south.theta;
      joined = h.joined > 0.5 ? 1 : 0;
      slide.rotation.z = joined ? h.north.theta : h.south.theta;
      const move = (h.coupling - 1) * JOIN;
      slide.position.z = -(JAW + move);
      joinFork.position.z = -(JAW - 0.13 + move);
      joiner.hub.rotation.x = -asin((HALF + move) / joiner.high);
      let k = 0;
      for (let i = 0; i < 6; i++) {
        const v = lever[i], w = v.way, y = d[i], hub = turning[v.side].rotation.z, on = max(0, min(1, y.clutch ?? ctl["clutch" + v.n])), off = (1 - on) * CLUTCH.travel;
        loose[i].rotation.z = y.pulley;
        sleeves[i].rotation.z = hub;
        sleeves[i].position.z = -(v.sleeve - w * off);
        forks[i].hub.position.z = -(v.sleeve - w * (0.0265 + off));
        hands[i].hub.rotation.x = -w * asin((CLUTCH.travel / 2 - off) / hands[i].high);
        // The toggles stand up as the sleeve comes in, and press the jaws into the ring.
        const run = CLUTCH.shut + off - CLUTCH.pin, r = CLUTCH.inner + sqrt(CLUTCH.toggle ** 2 - run * run), lean = asin(run / CLUTCH.toggle);
        flip.makeScale(1, 1, w); // the drawing has the pulley toward +l
        for (let j = 0; j < 4; j++, k++) {
          turn.makeRotationZ(hub + (j * PI) / 2);
          m4.makeTranslation(SS, SZ, -(v.pulley - w * CLUTCH.pin)).multiply(turn);
          one.makeTranslation(r, 0, 0);
          jaws.setMatrixAt(k, one.premultiply(m4).multiply(flip));
          m4.makeTranslation(SS, SZ, -(v.pulley - w * (CLUTCH.shut + off))).multiply(turn);
          one.makeTranslation(CLUTCH.inner, 0, 0);
          links.setMatrixAt(k, one.premultiply(m4).multiply(flip).multiply(tilt.makeRotationY(lean)));
        }
        const b = small[i];
        b.node.visible = !thrown;
        if (thrown) continue;
        b.show(y.pulley * to.r);
        b.whip(time + i, min(1, y.slipping * 2.5) * 0.075);
      }
      jaws.instanceMatrix.needsUpdate = links.instanceMatrix.needsUpdate = true;
      const o = h.oil ?? 1, g = h.grip ?? 1;
      if (oil !== null && o > oil + 0.015 && oiling >= 1) oiling = 0;
      if (grip !== null && g > grip + 0.02 && dressing >= 1 && !thrown) dressing = 0;
      oil = o; grip = g;
      if (oiling < 1) oiling = min(1, oiling + dt / 4);
      if (dressing < 1) dressing = min(1, dressing + dt / 3);
      walk(canRound, oiling, canAt, can.position);
      can.rotation.z = 0.5 * sqrt(sin(PI * oiling) + 1e-9);
      walk(dressRound, dressing, dressAt, dress.position);
      dress.rotation.z = 1.9 * sqrt(sin(PI * dressing) + 1e-9);
    },
  };
}
