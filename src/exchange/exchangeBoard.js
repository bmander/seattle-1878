import * as T from "three";
import { across, board, dropAt, generator, hook, jackAt, LINES, night, PAIRS, pairAt, spareAt, transmitter } from "./exchangePlan.js";
import { arched, bar, disc, drawing, rect, shop } from "../machinery/workshop.js";
// The switchboard itself, after the figure of the "Standard" board in J. Poole's Practical
// Telephone Handbook: a walnut case, the drops of a hundred lines in rows of ten, five rows of
// twenty jacks, a row for other tables, ten ring-off drops, and a shelf with the plugs, ten cam
// levers and the ringing keys. The sizes of the small parts are ours.
const { PI, sin, max, min, abs, exp } = Math;
const { back, face, edge, shelf, half, top, cornice, rows } = board, L = board.l;
const out = [1, 0, 0], RIGHT = [0, 1, 0], UP = [0, 0, 1];
const both = [-1, 1];
export const FALLEN = 1.62; // radians that a shutter swings out

// The front of one drop at x, z: a japanned plate with its screws, the hinge, and the hook that
// the magnet lifts.
function drop(b, x, z) {
  const l = across(x);
  b.block("black", [face, face + 0.003], [l - 0.0295, l + 0.0295], [z - 0.0205, z + 0.0205], 0.0012);
  b.studs("brass", both.map((k) => [face + 0.003, l + k * 0.0245, z + 0.0125]), out, 0.0026, 0.5);
  b.rod("brass", [face + 0.0052, l - 0.0165, z - 0.0052], [face + 0.0052, l + 0.0165, z - 0.0052], 0.0016, 0.0016, 6);
  for (const k of both) b.block("brass", [face + 0.003, face + 0.0068], [l + k * 0.0165 - 0.0014, l + k * 0.0165 + 0.0014], [z - 0.0078, z - 0.003], 0.0005);
  // The armature lies behind the board. Only its hook comes through.
  b.block("steel", [face + 0.002, face + 0.0098], [l - 0.0022, l + 0.0022], [z + 0.0166, z + 0.0184], 0.0005);
  b.block("steel", [face + 0.0088, face + 0.0102], [l - 0.0022, l + 0.0022], [z + 0.0145, z + 0.0184], 0.0005);
}
const shutter = () => {
  const b = shop();
  b.cut("brass", "s", [0, 0.0017], arched(-0.0148, 0.0148, 0.0004, 0.0212, 0.004, 6), { bevel: 0.0005 });
  b.rod("brass", [0.0008, -0.0135, 0], [0.0008, 0.0135, 0], 0.0021, 0.0021, 6);
  b.turned("brass", [0.0016, 0, 0.0135], [0.0048, 0, 0.0135], [[0, 0.0016], [0.5, 0.0016], [0.6, 0.0028], [1, 0.0022]], 8, 3); // the finger piece
  return b;
};
// Numbers for the drops: under each shutter in white, and behind it in black on enamel.
const numbers = (wide, high, cells) => drawing(2048, Math.round((2048 * high) / wide), (c, W, H) => {
  const k = W / wide;
  c.textAlign = "center";
  c.textBaseline = "middle";
  for (const { x, z, text, size, plaque, ink = "#efe8d6" } of cells) {
    const X = W / 2 + x * k, Y = H / 2 - z * k;
    if (plaque) { c.fillStyle = "#f2ecdc"; c.fillRect(X - (plaque[0] * k) / 2, Y - (plaque[1] * k) / 2, plaque[0] * k, plaque[1] * k); }
    c.fillStyle = plaque ? "#a3160c" : ink;
    c.font = `${plaque ? "bold " : ""}${size * k}px Georgia, "Times New Roman", serif`;
    c.fillText(text, X, Y + size * k * 0.06);
  }
});
const faces = (n, x, z) => [{ x, z: z + 0.0055, text: n, size: 0.0165, plaque: [0.0285, 0.0195] }, { x, z: z - 0.0138, text: n, size: 0.0115 }];

export function buildBoard(kit) {
  const { places } = kit;
  // --- The case. ---
  const b = shop(), inner = half - 0.035;
  for (const k of both) {
    const l = [L + k * half, L + k * inner];
    // A cheek: deep below for the shelf, narrow above, with a curve between.
    b.cut("walnut", "l", l, [[back, 0.02], [edge - 0.04, 0.02], [edge - 0.04, 0.1], [edge - 0.09, 0.16], [edge - 0.09, 0.56], [edge - 0.02, shelf - 0.04], [edge - 0.02, shelf], [face + 0.13, shelf], [face + 0.07, shelf + 0.05], [face + 0.035, shelf + 0.13], [face + 0.035, top], [back, top]], { bevel: 0.004 });
    b.moulding("walnut", "l", L + k * half, k, rect(back + 0.05, face - 0.03, 0.86, top - 0.06), 0.02, 0.009);
    b.moulding("walnut", "l", L + k * half, k, rect(back + 0.05, edge - 0.14, 0.16, 0.66), 0.024, 0.01);
    b.block("walnut", [back - 0.01, edge - 0.025], order(L + k * (half + 0.012), L + k * (inner - 0.01)), [0, 0.09], 0.006);
    // Turned half columns beside the drops.
    b.turned("walnut", [face + 0.012, L + k * 0.443, shelf + 0.13], [face + 0.012, L + k * 0.443, top - 0.01], [[0, 0.013], [0.03, 0.013], [0.035, 0.017], [0.05, 0.017], [0.06, 0.009], [0.12, 0.013], [0.5, 0.011], [0.88, 0.013], [0.94, 0.009], [0.95, 0.017], [0.965, 0.017], [0.97, 0.013], [1, 0.013]], 14);
  }
  b.block("walnut", [face - 0.022, face - 0.001], [L - inner, L + inner], [shelf, top], 0.002); // the panel that carries everything
  b.block("walnut", [back, back + 0.018], [L - inner, L + inner], [0.1, 0.62], 0.002);
  b.block("walnut", [-0.345, -0.325], [L - inner, L + inner], [0.1, shelf - 0.02], 0.002); // behind the weights
  b.block("walnut", [back, face], [L - half, L + half], [top - 0.02, top], 0.002);
  // The shelf with a rounded edge, and the rail under it.
  b.cut("walnut", "l", [L - half - 0.012, L + half + 0.012], [[face - 0.01, shelf - 0.028], [edge - 0.012, shelf - 0.028], [edge - 0.003, shelf - 0.022], [edge, shelf - 0.014], [edge - 0.003, shelf - 0.006], [edge - 0.012, shelf], [face - 0.01, shelf]], { bevel: 0.002 });
  b.block("walnut", [edge - 0.06, edge - 0.04], [L - inner, L + inner], [shelf - 0.1, shelf - 0.028], 0.004);
  // The cornice: a frieze, three steps of moulding and a low crest.
  b.block("walnut", [face - 0.02, face + 0.012], [L - half - 0.004, L + half + 0.004], [top, cornice - 0.06], 0.003);
  for (const [grow, z0, z1] of [[0.016, 0.06, 0.044], [0.03, 0.044, 0.024], [0.046, 0.024, 0]]) b.block("walnut", [back - 0.01, face + grow], [L - half - grow, L + half + grow], [cornice - z0, cornice - z1], 0.006);
  b.cut("walnut", "s", [face - 0.01, face + 0.02], [[L - 0.2, cornice], [L + 0.2, cornice], ...Array.from({ length: 13 }, (_, i) => { const x = 0.2 - (0.4 * i) / 12; return [L + x, cornice + 0.018 + 0.055 * (1 - (x / 0.2) ** 2) ** 2]; })], { bevel: 0.004 });
  b.turned("walnut", [face + 0.02, L, cornice + 0.036], [face + 0.028, L, cornice + 0.036], [[0, 0.019], [0.6, 0.019], [1, 0.012]], 18, 3);
  // Strips between the drops and the jacks, and their frames.
  for (const z of [1.5895, 1.117, 0.9, 0.843]) b.block("walnut", [face, face + 0.008], [L - 0.342, L + 0.342], [z - 0.0055, z + 0.0055], 0.0025);
  for (const k of both) b.block("walnut", [face, face + 0.008], order(L + k * 0.333, L + k * 0.342), [shelf, 1.595], 0.0025);
  kit.add(b, "The case");

  // --- The drops, and the jacks in their strips of hard rubber. ---
  const d = shop();
  for (let n = 1; n <= LINES; n++) drop(d, ...dropAt(n));
  for (let i = 1; i <= PAIRS; i++) drop(d, pairAt(i), board.off);
  const j = shop(), heads = [0, 1, 2, 3, 4].map((r) => board.jack.top - r * board.jack.z);
  for (const z of [...heads, board.spare]) {
    j.block("rubber", [face - 0.001, face + 0.006], [L - 0.329, L + 0.329], [z - 0.0172, z + 0.0172], 0.0012);
    j.studs("brass", both.map((k) => [face + 0.006, L + k * 0.3245, z - 0.012]), out, 0.0024, 0.5);
    for (let i = 0; i < 20; i++) {
      const p = (s) => [face + s, across(spareAt(i)), z + 0.004];
      j.turned("brass", p(0.0058), p(0.0092), [[0, 0.0072], [0.4, 0.0072], [1, 0.0062], [1, 0.0042]], 14);
      j.turned("soot", p(0.0092), p(-0.012), [[0, 0.0042], [1, 0.0042]], 10, 3);
    }
  }
  kit.add(d, "The drops");
  kit.add(j, "The jacks");
  const at = (z, s = 0.0033) => [face + s, L, z];
  const list = Array.from({ length: LINES }, (_, i) => i + 1), mid = board.drop.top - 4.5 * board.drop.z, low = board.jack.top - 2.5 * board.jack.z;
  kit.label(numbers(0.64, 0.45, list.flatMap((n) => { const [x, z] = dropAt(n); return faces(n, x, z - mid); })), at(mid), RIGHT, UP, 0.64, 0.45);
  kit.label(numbers(0.64, 0.045, Array.from({ length: PAIRS }, (_, i) => faces(i + 1, pairAt(i + 1), 0)).flat()), at(board.off), RIGHT, UP, 0.64, 0.045);
  kit.label(numbers(0.64, 0.216, [
    ...list.map((n) => { const [x, z] = jackAt(n); return { x, z: z - low - 0.0108, text: n, size: 0.0108 }; }),
    ...Array.from({ length: 20 }, (_, i) => ({ x: spareAt(i), z: board.spare - low - 0.0108, text: i + 1, size: 0.0088, ink: "#c9a45c" })),
  ]), at(low, 0.0063), RIGHT, UP, 0.64, 0.216);
  kit.label(drawing(1024, 96, (c, W, H) => {
    c.fillStyle = "#c79a4a"; c.textAlign = "center"; c.textBaseline = "middle";
    c.font = '54px Georgia, "Times New Roman", serif';
    c.fillText("SUNSET  TELEPHONE  COMPANY", W / 2, H / 2);
  }), [face + 0.0125, L, (top + cornice - 0.06) / 2], RIGHT, UP, 0.56, 0.0525);

  const shutters = kit.many(shutter(), "moves", LINES + PAIRS, () => {}), m = new T.Matrix4(), swing = new Float32Array(LINES + PAIRS).fill(-1), speed = new Float32Array(LINES + PAIRS);
  shutters.frustumCulled = false;
  const hinge = (i) => { const [x, z] = i < LINES ? dropAt(i + 1) : [pairAt(i - LINES + 1), board.off]; return [face + 0.0058, across(x), z - 0.0052]; };
  // A shutter falls like a trap door and bounces once. A finger lifts it.
  function swingAll(exchange, dt) {
    let moved = false;
    for (let i = 0; i < swing.length; i++) {
      const down = i < LINES ? exchange.lines[i + 1].drop : exchange.pairs[i - LINES + 1].off;
      let w = swing[i];
      if (w < 0) w = down ? FALLEN : 0;
      else if (down && (w < FALLEN || speed[i])) {
        speed[i] += (6 + 70 * sin(max(0.12, w))) * dt;
        w += speed[i] * dt;
        if (w > FALLEN) { w = FALLEN; speed[i] = speed[i] > 2.2 ? -0.28 * speed[i] : 0; }
      } else if (!down && w > 0) { w = max(0, w - 11 * dt); speed[i] = 0; }
      if (w === swing[i]) continue;
      swing[i] = w;
      const [s, l, z] = hinge(i);
      m.makeRotationZ(-w).setPosition(s, z, -l);
      shutters.setMatrixAt(i, m);
      moved = true;
    }
    if (moved) shutters.instanceMatrix.needsUpdate = true;
  }

  // --- The cam levers and the keys on the shelf. ---
  const f = shop();
  for (let i = 1; i <= PAIRS; i++) {
    const l = across(pairAt(i));
    f.block("rubber", [rows.cam - 0.03, rows.cam + 0.03], [l - 0.0125, l + 0.0125], [shelf, shelf + 0.006], 0.0015);
    for (const k of both) f.cut("brass", "l", [l + k * 0.0078, l + k * 0.0098], rect(rows.cam - 0.016, rows.cam + 0.016, shelf + 0.006, shelf + 0.012), { bevel: 0.0004 }).cut("brass", "l", [l + k * 0.0078, l + k * 0.0098], disc(rows.cam, shelf + 0.016, 0.0085, 14), { bevel: 0.0004 });
    f.rod("steel", [rows.cam, l - 0.0115, shelf + 0.017], [rows.cam, l + 0.0115, shelf + 0.017], 0.0022, 0.0022, 8);
    // Two springs that the cam presses apart.
    for (const k of both) f.block("brass", [rows.cam + k * 0.011 - 0.0008, rows.cam + k * 0.011 + 0.0008], [l - 0.005, l + 0.005], [shelf + 0.006, shelf + 0.02], 0.0003);
    f.studs("brass", both.map((k) => [rows.cam + k * 0.024, l, shelf + 0.006]), UP, 0.003, 0.5);
    for (const k of both) {
      const q = l + k * 0.0145;
      f.block("rubber", [rows.key - 0.042, rows.key + 0.04], [q - 0.0095, q + 0.0095], [shelf, shelf + 0.004], 0.0012);
      f.block("brass", [rows.key - 0.042, rows.key - 0.026], [q - 0.006, q + 0.006], [shelf + 0.004, shelf + 0.0095], 0.001);
      f.studs("steel", [[rows.key - 0.034, q, shelf + 0.0125]], UP, 0.0033, 0.6);
      f.turned("brass", [rows.key + 0.026, q, shelf + 0.004], [rows.key + 0.026, q, shelf + 0.0075], [[0, 0.004], [1, 0.0032]], 8, 3); // the contact
    }
    for (const s of [rows.a, rows.b]) f.turned("brass", [s, l, shelf], [s, l, shelf + 0.0025], [[0, 0.0125], [0.6, 0.0125], [1, 0.0105], [1, 0.0075]], 16).rod("soot", [s, l, shelf + 0.0006], [s, l, shelf + 0.001], 0.0077, 0.0077, 12, 3);
  }
  kit.add(f, "The shelf");
  kit.label(numbers(0.64, 0.02, Array.from({ length: PAIRS }, (_, i) => ({ x: pairAt(i + 1), z: 0, text: i + 1, size: 0.014, ink: "#d9b877" }))), [rows.cam + 0.047, L, shelf + 0.0008], RIGHT, [-1, 0, 0], 0.64, 0.02);
  const lever = shop();
  lever.cut("rubber", "l", [-0.0068, 0.0068], [...disc(0, 0, 0.0088, 16)].map(([x, z]) => [x * (z > 0 ? 1 : 1.35), z]), { bevel: 0.0008 });
  lever.block("brass", [-0.0026, 0.0026], [-0.0035, 0.0035], [0.006, 0.04], 0.0008);
  lever.turned("rubber", [0, 0, 0.036], [0, 0, 0.062], [[0, 0.004], [0.12, 0.0068], [0.5, 0.0088], [0.85, 0.007], [1, 0.0015]], 14, 1);
  const levers = kit.many(lever, "moves", PAIRS, () => {}), tilt = new Float32Array(PAIRS + 1).fill(-1);
  const strap = shop();
  strap.block("brass", [0, 0.062], [-0.0048, 0.0048], [0, 0.0012], 0.0003);
  strap.turned("rubber", [0.062, 0, 0.0008], [0.062, 0, 0.0085], [[0, 0.0082], [0.55, 0.0086], [0.85, 0.0074], [1, 0.0055]], 18, 1);
  const straps = kit.many(strap, "moves", 2 * PAIRS, () => {}), press = new Float32Array(2 * PAIRS).fill(-1);
  levers.frustumCulled = straps.frustumCulled = false;

  // --- The generator, with a glass in its box to see the armature turn. ---
  const g = shop(), [g0, g1] = generator.x.map(across), [s0, s1] = generator.s, G = shelf + generator.high, [cs, cz] = generator.crank;
  g.block("walnut", [s0, s1], [g0, g1], [shelf, shelf + 0.014], 0.003).block("walnut", [s0 - 0.004, s1 + 0.004], [g0 - 0.004, g1 + 0.004], [G - 0.012, G], 0.004);
  for (const [s, l] of [[s0, g0], [s0, g1], [s1, g0], [s1, g1]]) g.block("walnut", order(s, s + (s === s0 ? 0.013 : -0.013)), order(l, l + (l === g0 ? 0.013 : -0.013)), [shelf + 0.01, G - 0.01], 0.002);
  g.block("walnut", [s0 + 0.01, s1 - 0.01], [g1 - 0.008, g1], [shelf + 0.01, G - 0.01], 0.002);
  // Three magnets, bent like horseshoes, over an armature between iron poles.
  for (const s of [-0.265, -0.236, -0.207]) g.cut("claret", "s", [s, s + 0.019], [...arched(g0 + 0.015, g1 - 0.015, shelf + 0.018, G - 0.018, 0.024, 10)], { holes: [arched(g0 + 0.027, g1 - 0.027, shelf + 0.019, G - 0.032, 0.014, 10)], bevel: 0.0015 });
  for (const k of both) g.block("cast", [-0.272, -0.182], order((g0 + g1) / 2 + k * 0.013, (g0 + g1) / 2 + k * 0.019), [shelf + 0.016, shelf + 0.05], 0.002);
  g.rod("brass", [cs, g1 - 0.02, cz], [cs, g1 + 0.004, cz], 0.009, 0.009, 14);
  kit.add(g, "The generator");
  const armature = kit.pivot(-0.227, (g0 + g1) / 2, shelf + 0.034), a = shop([-0.227, (g0 + g1) / 2, shelf + 0.034]);
  armature.name = "moves";
  a.block("cast", [-0.27, -0.184], [(g0 + g1) / 2 - 0.011, (g0 + g1) / 2 + 0.011], [shelf + 0.029, shelf + 0.039], 0.003).rod("copper", [-0.262, (g0 + g1) / 2, shelf + 0.034], [-0.192, (g0 + g1) / 2, shelf + 0.034], 0.0095, 0.0095, 12).rod("steel", [-0.285, (g0 + g1) / 2, shelf + 0.034], [-0.165, (g0 + g1) / 2, shelf + 0.034], 0.003, 0.003, 8);
  const spool = kit.add(a, "moves", armature);
  const crank = kit.pivot(cs, g1 + 0.012, cz), c = shop([cs, g1 + 0.012, cz]), end = cz + generator.arm;
  crank.name = "moves";
  c.cut("brass", "l", [g1 + 0.008, g1 + 0.014], bar([cs, cz], [cs, end], 0.0095, 0.007), { bevel: 0.0012 });
  c.turned("brass", [cs, g1 + 0.004, cz], [cs, g1 + 0.02, cz], [[0, 0.007], [0.7, 0.007], [1, 0.0045]], 12, 3);
  c.turned("walnut", [cs, g1 + 0.014, end], [cs, g1 + 0.056, end], [[0, 0.006], [0.1, 0.0085], [0.45, 0.0105], [0.8, 0.0092], [1, 0.004]], 16, 3);
  kit.add(c, "moves", crank);
  kit.grab("crank", [cs, g1 + 0.03, cz], [0.15, 0.07, 0.16]);

  // --- The hand telephone on its hook. In use it is at the ear, so the hook is empty. ---
  const h = shop(), hx = across(hook.x);
  h.block("brass", [face, face + 0.004], [hx - 0.016, hx + 0.016], [hook.z - 0.06, hook.z + 0.03], 0.001).studs("steel", [[face + 0.004, hx, hook.z - 0.05], [face + 0.004, hx, hook.z + 0.02]], out, 0.003);
  for (const k of both) h.pipe("brass", [[face + 0.004, hx, hook.z], [face + 0.028, hx + k * 0.004, hook.z], [face + 0.034, hx + k * 0.019, hook.z + 0.002], [face + 0.06, hx + k * 0.019, hook.z + 0.004], [face + 0.066, hx + k * 0.021, hook.z + 0.014]], 0.0024, { bend: 0.012, n: 8 });
  kit.add(h, "The hook");
  const phone = kit.pivot(face + 0.047, hx, hook.z), r = shop([face + 0.047, hx, hook.z]), tube = (z) => [face + 0.047, hx, hook.z + z];
  phone.name = "moves";
  r.turned("rubber", tube(-0.125), tube(0.042), [[0, 0.011], [0.02, 0.0145], [0.08, 0.0155], [0.6, 0.0142], [0.7, 0.0165], [0.8, 0.0235], [0.86, 0.0295], [0.88, 0.0325], [0.95, 0.033], [0.955, 0.0315], [0.985, 0.031], [1, 0.0285], [1, 0.021], [0.985, 0.007]], 30, 2);
  r.rod("brass", tube(-0.129), tube(-0.123), 0.0035, 0.0035, 8);
  kit.add(r, "moves", phone);
  kit.grab("receiver", [face + 0.047, hx, hook.z - 0.04], [0.07, 0.07, 0.18]);
  // Its cord hangs down to two posts on the stile.
  const w = shop();
  w.pipe("green", [[face + 0.047, hx, hook.z - 0.128], [face + 0.05, hx + 0.005, hook.z - 0.24], [face + 0.036, hx + 0.012, hook.z - 0.34], [face + 0.02, hx + 0.004, hook.z - 0.29], [face + 0.012, hx, hook.z - 0.24]], 0.0026, { bend: 0.09, n: 7 });
  for (const k of both) w.turned("brass", [face, hx + k * 0.007, hook.z - 0.238], [face + 0.016, hx + k * 0.007, hook.z - 0.238], [[0, 0.006], [0.2, 0.006], [0.25, 0.0035], [0.5, 0.0035], [0.55, 0.0062], [0.95, 0.0062], [1, 0.005]], 12, 3);

  // --- The transmitter on its two copper ropes, over pulleys, with a weight behind. ---
  const tl = across(transmitter.x), ts = transmitter.s, tz = transmitter.z, high = cornice + 0.15;
  w.block("walnut", [ts - 0.026, ts + 0.012], [tl - 0.055, tl + 0.055], [tz - 0.075, tz + 0.075], 0.006); // the box of the Blake transmitter
  w.block("walnut", [ts + 0.012, ts + 0.02], [tl - 0.05, tl + 0.05], [tz - 0.07, tz + 0.07], 0.003);
  w.turned("rubber", [ts + 0.02, tl, tz + 0.012], [ts + 0.034, tl, tz + 0.012], [[0, 0.031], [0.5, 0.031], [1, 0.027], [0.85, 0.021], [0.35, 0.008], [0.3, 0]], 28);
  w.studs("brass", both.flatMap((k) => [[ts + 0.02, tl + k * 0.043, tz - 0.06], [ts + 0.02, tl + k * 0.043, tz + 0.06]]), out, 0.003);
  w.turned("brass", [ts + 0.02, tl + 0.036, tz - 0.022], [ts + 0.026, tl + 0.036, tz - 0.022], [[0, 0.006], [1, 0.005]], 12, 3); // the lock
  w.turned("cast", [-0.52, tl, cornice], [-0.52, tl, high + 0.012], [[0, 0.03], [0.08, 0.03], [0.12, 0.014], [0.2, 0.009], [0.9, 0.009], [0.92, 0.014], [1, 0.012]], 16, 3);
  w.pipe("cast", [[-0.55, tl, high], [-0.3, tl, high], [ts + 0.004, tl, high]], 0.007, { n: 10 });
  for (const k of both) {
    const q = tl + k * 0.03;
    for (const s of [ts - 0.003, -0.55]) {
      w.turned("rubber", [s, q - 0.005, high - 0.016], [s, q + 0.005, high - 0.016], [[0, 0.016], [0.2, 0.016], [0.5, 0.0115], [0.8, 0.016], [1, 0.016]], 18, 1);
      w.rod("steel", [s, tl - 0.04, high - 0.016], [s, tl + 0.04, high - 0.016], 0.0025, 0.0025, 6);
      w.block("cast", [s - 0.006, s + 0.006], [q - 0.009, q - 0.0065], [high - 0.022, high + 0.006], 0.001);
    }
    w.pipe("copper", [[ts - 0.003, q, tz + 0.072], [ts - 0.003, q, high - 0.006], [-0.55, q, high - 0.002], [-0.566, q, high - 0.016], [-0.566, q, cornice + 0.055]], 0.0016, { bend: 0.014, n: 6 });
    w.turned("drab", [-0.566, q, cornice + 0.012], [-0.566, q, cornice + 0.058], [[0, 0.0135], [0.85, 0.0135], [1, 0.005]], 14, 1);
  }
  places.transmitter = [ts, tl, tz];
  kit.grab("transmitter", [ts, tl, tz], [0.09, 0.13, 0.17]);

  // The switch of the night bell, on the right stile.
  const nx = across(night.x);
  w.turned("rubber", [face, nx, night.z], [face + 0.008, nx, night.z], [[0, 0.03], [0.7, 0.03], [1, 0.027]], 26, 3);
  for (const k of [-1, 0, 1]) w.studs("brass", [[face + 0.008, nx + k * 0.0165, night.z + 0.02 - 0.006 * abs(k)]], out, 0.0045, 0.5);
  kit.add(w, "Cords and ropes of the board");
  const turn = kit.pivot(face + 0.012, nx, night.z - 0.008), t = shop([face + 0.012, nx, night.z - 0.008]);
  turn.name = "moves";
  t.cut("brass", "s", [face + 0.009, face + 0.012], bar([nx, night.z - 0.008], [nx, night.z + 0.022], 0.007, 0.0045), { bevel: 0.0006 });
  t.turned("rubber", [face + 0.011, nx, night.z + 0.008], [face + 0.027, nx, night.z + 0.008], [[0, 0.004], [0.4, 0.004], [0.5, 0.0085], [0.9, 0.0085], [1, 0.006]], 14, 3);
  kit.add(t, "moves", turn);
  kit.grab("night", [face + 0.012, nx, night.z], [0.05, 0.07, 0.07]);
  kit.label(drawing(256, 128, (q, W, H) => {
    q.fillStyle = "#d8d0bb"; q.fillRect(0, 0, W, H); q.strokeStyle = "#3a2a1a"; q.lineWidth = 4; q.strokeRect(8, 8, W - 16, H - 16);
    q.fillStyle = "#2a2018"; q.textAlign = "center"; q.font = "30px Georgia, serif"; q.fillText("NIGHT BELL", W / 2, 54); q.font = "26px Georgia, serif"; q.fillText("off          on", W / 2, 96);
  }), [face + 0.0012, nx, night.z + 0.056], RIGHT, UP, 0.066, 0.033);

  // --- Where hands take hold. ---
  for (let n = 1; n <= LINES; n++) {
    const [x, z] = dropAt(n), [u, v] = jackAt(n);
    kit.grab(`drop${n}`, [face + 0.01, across(x), z], [0.03, 0.06, 0.042]);
    kit.grab(`jack${n}`, [face + 0.01, across(u), v], [0.03, 0.031, 0.035]);
  }
  for (let i = 1; i <= PAIRS; i++) {
    const l = across(pairAt(i));
    kit.grab(`off${i}`, [face + 0.01, l, board.off], [0.03, 0.06, 0.042]);
    kit.grab(`cam${i}`, [rows.cam + 0.012, l, shelf + 0.034], [0.075, 0.03, 0.07]);
    kit.grab(`key${i}a`, [rows.key + 0.01, l - 0.0145, shelf + 0.012], [0.075, 0.028, 0.026]);
    kit.grab(`key${i}b`, [rows.key + 0.01, l + 0.0145, shelf + 0.012], [0.075, 0.028, 0.026]);
  }

  // A ring of light about what the hand points at, since the small parts are many and alike.
  const ringed = new T.Mesh(new T.RingGeometry(0.0125, 0.0148, 28), new T.MeshBasicMaterial({ color: 0xffc56e, side: T.DoubleSide }));
  ringed.rotation.y = PI / 2;
  ringed.name = "moves";
  ringed.visible = false;
  kit.group.add(ringed);

  let spin = 0, rate = 0;
  return {
    // state has point, the name of what the hand points at, and lift, whether the telephone is up.
    show(exchange, time, dt, state = {}) {
      swingAll(exchange, dt);
      let moved = false, pressed = false;
      for (let i = 1; i <= PAIRS; i++) {
        const goal = exchange.pairs[i].cam, now = tilt[i] < 0 ? goal : tilt[i] + (goal - tilt[i]) * (1 - exp(-dt * 28));
        if (abs(now - tilt[i]) < 1e-4) continue;
        tilt[i] = now;
        m.makeRotationZ(0.12 - 1.35 * now).setPosition(rows.cam, shelf + 0.017, -across(pairAt(i)));
        levers.setMatrixAt(i - 1, m);
        moved = true;
      }
      if (moved) levers.instanceMatrix.needsUpdate = true;
      const { pair, ringA, ringB } = exchange.ctl;
      for (let k = 0; k < 2 * PAIRS; k++) {
        const i = (k >> 1) + 1, b = k & 1, goal = i === pair && (b ? ringB : ringA) ? 1 : 0, now = press[k] < 0 ? goal : press[k] + (goal - press[k]) * (1 - exp(-dt * 40));
        if (abs(now - press[k]) < 1e-4) continue;
        press[k] = now;
        m.makeRotationZ(0.11 - 0.105 * now).setPosition(rows.key - 0.036, shelf + 0.0095, -(across(pairAt(i)) + (b ? 0.0145 : -0.0145)));
        straps.setMatrixAt(k, m);
        pressed = true;
      }
      if (pressed) straps.instanceMatrix.needsUpdate = true;
      rate += ((ringA || ringB || state.crank ? 15 : 0) - rate) * (1 - exp(-dt * 9));
      spin += rate * dt;
      crank.rotation.z = -spin;
      armature.rotation.x = spin * 5;
      phone.visible = !state.lift;
      const on = exchange.ctl.night ? -0.6 : 0.6;
      turn.rotation.x += (on - turn.rotation.x) * (1 - exp(-dt * 20));
      const at = /^(jack|drop|off)(\d+)$/.exec(state.point ?? "");
      ringed.visible = !!at;
      if (at) {
        const n = +at[2], [x, z] = at[1] === "jack" ? jackAt(n) : at[1] === "drop" ? dropAt(n) : [pairAt(n), board.off], big = at[1] === "jack" ? 1 : 2.05;
        ringed.position.set(face + 0.0125, z + (at[1] === "jack" ? 0.004 : 0), -across(x));
        ringed.scale.setScalar(big);
      }
    },
  };
}
const order = (a, b) => (a < b ? [a, b] : [b, a]);
