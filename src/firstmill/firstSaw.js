import * as T from "three";
import { about, bench, both, fitter, nuts, order, pedestal, pulley, three } from "../mill/millParts.js";
import { chain } from "../machinery/things.js";
import { chance, clamp } from "../maths.js";
import { LOG, carriage, deck, engine, inner, pile, saw, slip, table } from "./firstPlan.js";
import { PILE } from "./firstWorks.js";
// The saw on its frame, the carriage with the log, the skids, the upper end of the slip, and what has been
// sawn. What lies before the mill is in later/landmarks/yesler-first-mill.js. Known is the saw of 48 inches, that the log was set by hand with screws, one at each end, and that
// slabs and boards were carried off by hand. The rest is common practice of that time, and our guess.
const { PI, abs, cos, sin, max, min, round, acos } = Math;
const L = saw.l, B = carriage.bed, R = saw.r, WHEEL = 0.11, TILL = carriage.half;
const NECK = -0.47; // the near end of the shaft of the saw

// A piece of a log one metre long, from y0 to y1 as the saw counts, from its near side. Its
// middle is the heart of the log, and it lies along s.
function billet(r, y0, y1, seed) {
  const b = bench([0, 0, 0], 6), ring = [], N = 26, x0 = y0 - r, x1 = y1 - r, a1 = acos(clamp(x1 / r, -1, 1)), a0 = acos(clamp(x0 / r, -1, 1));
  // From the far flat over the top to the near one, and back below. A part of the ring that lies on the log is bark.
  const arc = (from, to, way) => { const n = max(2, round((N * abs(to - from)) / PI)); for (let i = 0; i <= n; i++) { const a = from + ((to - from) * i) / n; ring.push([r * cos(a), way * r * sin(a), a * way]); } };
  arc(a1, a0, 1);
  arc(a0, a1, -1);
  const n = ring.length, rough = (i) => 1 + 0.012 * sin(ring[i][2] * 9 + seed * 20) + 0.01 * sin(ring[i][2] * 17);
  b.along = "s";
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p = ring[i], q = ring[j], flat = abs(p[0] - q[0]) < 1e-6, k = flat ? 1 : rough(i), m = flat ? 1 : rough(j);
    if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6) continue;
    b.shade = flat ? 1.1 : 0.75 + 0.45 * chance(i, seed * 7);
    const P = [p[0] * k, p[1] * k], Q = [q[0] * m, q[1] * m], na = flat ? [0, p[0] > (x0 + x1) / 2 ? 1 : -1, 0] : [0, cos(p[2]), sin(p[2])], nb = flat ? na : [0, cos(q[2]), sin(q[2])];
    b.quad(flat ? "split" : "bark", [0, P[0], P[1]], [0, Q[0], Q[1]], [1, Q[0], Q[1]], [1, P[0], P[1]], na, nb, nb, na);
  }
  // The ends, in rings as the tree grew.
  b.along = "z"; b.shade = 0.95;
  const end = ring.map(([x, z], i) => [x * rough(i) * 0.985, z * rough(i) * 0.985]), mid = [(max(x0, -r) + min(x1, r)) / 2, 0];
  for (const s of [0, 1]) for (let i = 0; i < n; i++) { const p = end[i], q = end[(i + 1) % n], w = [s ? 1 : -1, 0, 0]; for (let k = 0; k < 3; k++) { b.shade = 0.85 + 0.14 * (k % 2); const at = (e, t) => [s, mid[0] + (e[0] - mid[0]) * t, mid[1] + (e[1] - mid[1]) * t], t0 = k / 3, t1 = (k + 1) / 3; b.quad("split", at(p, t0), at(q, t0), at(q, t1), at(p, t1), w, w, w, w); } }
  return b;
}

export function buildSaw(kit) {
  const f = fitter(kit), b = bench([0, 0, 0], 5);
  // --- The frame of the saw, which millmen call the husk: heavy timber, bolted through. ---
  const H0 = saw.s - 0.48, H1 = saw.s + 0.62, top = saw.z - 0.11;
  for (const l of [-0.42, 0.28]) {
    b.shade = 0.75; b.block("fir", [H0, H1], about(l, 0.08), [top - 0.2, top], 0.01); b.block("fir", [H0, H1], about(l, 0.08), [0.002, 0.18], 0.01);
    for (const s of [H0 + 0.1, H1 - 0.1]) { b.shade = 0.66; b.block("fir", about(s, 0.09), about(l, 0.07), [0.18, top - 0.2], 0.008); }
  }
  for (const s of [H0 + 0.08, H1 - 0.08]) { b.shade = 0.7; b.block("fir", about(s, 0.07), [-0.5, 0.36], [0.2, 0.34], 0.008); }
  b.shade = 1;
  for (const l of [-0.42, 0.28]) pedestal(b, "cast", [saw.s, l, saw.z], 0.036, 0.15, top, true, true);
  // Behind the saw stands an iron that keeps the board off it, and before it two pins that steady it.
  b.cut("worn", "l", about(L, 0.0035), [[saw.s - 0.68, 0.3], [saw.s - 0.62, 0.3], [saw.s - 0.63, B + 0.34], [saw.s - 0.655, B + 0.36], [saw.s - 0.7, B + 0.3]], { bevel: 0.001 });
  b.block("fir", about(saw.s - 0.65, 0.06), [0.3, L + 0.1], [0.22, 0.31], 0.006);
  for (const k of both) b.rod("ash", [saw.s + 0.5, L + k * 0.045, B - 0.07], [saw.s + 0.5, L + k * 0.008, B - 0.07], 0.012, 0.012, 7); b.block("iron", about(saw.s + 0.5, 0.02), [0.34, L - 0.03], about(B - 0.07, 0.014), 0.003);
  // --- The track: two stringers with a strap of iron on each. ---
  for (const l of carriage.track) {
    b.shade = 0.8; b.block("fir", carriage.run, about(l, 0.07), [0.12, carriage.rail - 0.012], 0.008);
    b.shade = 1; b.block("worn", carriage.run, about(l, 0.022), [carriage.rail - 0.012, carriage.rail], 0.002);
  }
  for (let s = carriage.run[0] + 0.2; s < carriage.run[1]; s += 1.12) { b.shade = 0.7; b.block("fir", about(s, 0.07), [carriage.track[0] - 0.24, carriage.track[1] + 0.2], [0.002, 0.12], 0.008); }
  for (const s of carriage.run) b.block("fir", about(s, 0.07), [carriage.track[0] - 0.1, carriage.track[1] + 0.1], [0.12, 0.52], 0.01);
  // --- The rolls behind the saw, on which a board comes away. ---
  const [t0, t1] = table.s, [k0, k1] = table.l;
  for (const l of [k0, k1]) { b.shade = 0.8; b.block("fir", [t0, t1], about(l, 0.03), [table.z - 0.13, table.z - 0.02], 0.006); for (const s of [t0 + 0.1, (t0 + t1) / 2, t1 - 0.25]) b.block("fir", about(s, 0.045), about(l, 0.03), [0.002, table.z - 0.13], 0.005); }
  for (let i = 0; i < 6; i++) { const s = t0 + 0.25 + i * 0.72; b.shade = 0.9; b.rod("ash", [s, k0 + 0.03, table.z - 0.045], [s, k1 - 0.03, table.z - 0.045], 0.045, 0.045, 12).rod("iron", [s, k0 - 0.03, table.z - 0.045], [s, k1 + 0.03, table.z - 0.045], 0.011, 0.011, 7); }
  // --- The skids, and two logs that wait on them. ---
  const [d0, d1] = deck.s, [e0, e1] = deck.l;
  for (const s of [d0 + 0.45, d1 - 0.45]) {
    b.shade = 0.72; b.cut("bark", "s", about(s, 0.09), [[1.98, deck.z - 0.2], [e1, deck.z - 0.16], [e1, deck.z + 0.02], [1.98, deck.z - 0.07]], { bevel: 0.012, edge: "fir" });
    for (const l of [e0 + 0.06, e1 - 0.15]) b.rod("bark", [s, l, 0], [s, l, deck.z - 0.17], 0.09, 0.085, 9);
    b.shade = 0.8; b.block("fir", about(s, 0.05), [e0 - 0.14, e0 - 0.05], [deck.z - 0.02, deck.z + 0.09], 0.01); // a block before the first
  }
  b.block("fir", [d0 + 0.45, d1 - 0.45], about(e1 - 0.15, 0.05), [0.3, 0.42], 0.008);
  // --- The slip: two long poles down into the bay, and the windlass over them. ---
  const over = (s) => 0.55 + ((slip.low - 0.55) * (s - slip.s[0] - 1.6)) / (slip.s[1] - slip.s[0] - 1.6), way = (s) => (s < slip.s[0] + 1.6 ? 0.55 : over(s));
  for (const k of both) {
    const l = slip.l + k * 0.3; b.shade = 0.7;
    b.rod("bark", [slip.s[0], l, 0.46], [slip.s[0] + 1.65, l, 0.46], 0.09, 0.09, 9).rod("bark", [slip.s[0] + 1.6, l, 0.46], [inner.s[1], l, way(inner.s[1]) - 0.09], 0.1, 0.1, 9);
    for (const s of [slip.s[0] + 0.2, slip.s[0] + 1.5]) b.rod("bark", [s, l, 0], [s, l, 0.4], 0.08, 0.08, 8);
    b.block("fir", about(inner.s[1] - 0.5, 0.1), about(slip.l + k * 0.72, 0.09), [0, 2.05], 0.01);
  }
  const ws = inner.s[1] - 0.5;
  b.shade = 0.85; b.rod("fir", [ws, slip.l - 0.8, 1.85], [ws, slip.l + 0.8, 1.85], 0.1, 0.1, 12); b.turned("rope", [ws, slip.l - 0.22, 1.85], [ws, slip.l + 0.22, 1.85], [[0, 0.1], [0.05, 0.125], [0.95, 0.125], [1, 0.1]], 16);
  for (const a of [0.3, 0.3 + PI / 2]) b.rod("ash", [ws - 0.62 * cos(a), slip.l - 0.5, 1.85 - 0.62 * sin(a)], [ws + 0.62 * cos(a), slip.l - 0.5, 1.85 + 0.62 * sin(a)], 0.022, 0.022, 7);
  b.shade = 1; chain(b, [[ws + 0.1, slip.l, 1.8], [ws + 1.4, slip.l, way(ws + 1.4) + 0.5]], 0.03, "rust");
  // Long bars with hooks, which turn a log, lean by the skids.
  for (const k of [0, 1]) { b.shade = 0.9; b.rod("ash", [d0 - 0.25 - 0.1 * k, 3.72, 0], [d0 - 0.2 - 0.1 * k, 3.86, 1.5], 0.025, 0.018, 8).pipe("iron", [[d0 - 0.24 - 0.1 * k, 3.74, 0.34], [d0 - 0.12 - 0.1 * k, 3.66, 0.28], [d0 - 0.1 - 0.1 * k, 3.66, 0.14]], 0.008, { bend: 0.06, n: 6 }); }
  f.put(b, "saw");

  // --- Logs that lie still. ---
  const lie = (r, seed, at) => { const mesh = billet(r, 0, 2 * r, seed).mesh(kit.metal, "logs"); mesh.scale.x = LOG; mesh.position.copy(three(at)); kit.group.add(mesh); return mesh; };
  const wait = [lie(0.25, 0.21, [d0 + 0.03, e0 + 0.24, deck.z + 0.25]), lie(0.235, 0.63, [d0 + 0.05, e0 + 0.76, deck.z + 0.25])];
  f.grab("log", null, [(d0 + d1) / 2, e0 + 0.45, deck.z + 0.25], [LOG, 1.05, 0.5]).userData.skin = wait[0];

  // --- The blade, with its shaft and pulley. Solid teeth, filed by hand: the bits that one can change came later. ---
  const m = bench([saw.s, 0, saw.z], 5), turn = (2 * PI) / saw.teeth, deep = 0.036, teeth = [];
  for (let i = 0; i < saw.teeth; i++) for (const [k, d] of [[0, 0], [0.16, 0.34], [0.42, 1], [0.64, 1.02], [0.86, 0.72]]) { const a = (i + k) * turn; teeth.push([saw.s + (R - d * deep) * cos(a), saw.z + (R - d * deep) * sin(a)]); }
  const plate = (sh, paint) => sh.cut(paint, "l", about(L, 0.003), teeth, { edge: "bright" });
  m.rod("bright", [saw.s, NECK, saw.z], [saw.s, L + 0.04, saw.z], 0.034, 0.034, 18);
  pulley(m, "cast", [saw.s, engine.wheel.l, saw.z], [0, 1, 0], saw.pulley, 0.23, { n: 5, shaft: 0.035, hub: 0.06, sweep: 0.1 });
  for (const k of both) m.turned("cast", [saw.s, L + k * 0.004, saw.z], [saw.s, L + k * 0.022, saw.z], [[0, 0.075], [0.6, 0.075], [1, 0.05]], 24, 3);
  nuts(m, [[saw.s, L + 0.022, saw.z]], [0, 1, 0], 0.034);
  const spin = f.put(m, "moves"), still = bench([saw.s, 0, saw.z], 6); plate(still, "blade");
  // A mark of pitch, by which one sees it turn.
  still.shade = 0.5; for (const k of both) still.face("rust", ...[[0.2, -0.05], [0.5, -0.02], [0.52, 0.05], [0.22, 0.04]].map(([x, z]) => [saw.s + x, L + k * 0.0034, saw.z + z]).sort(() => 0));
  const blade = f.put(still, "moves"), quick = bench([saw.s, 0, saw.z], 6);
  quick.turned("blade", [saw.s, L - 0.003, saw.z], [saw.s, L + 0.003, saw.z], [[0, 0.06], [0, R - deep], [1, R - deep], [1, 0.06]], 72);
  const blur = f.put(quick, "moves");
  const haze = new T.Mesh(new T.RingGeometry(R - deep, R, 72, 1), new T.MeshBasicMaterial({ color: 0x6b665c, transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide }));
  haze.position.copy(three([saw.s, L, saw.z])); haze.name = "moves"; kit.group.add(haze);
  f.grab("blade", null, [saw.s, L, saw.z + 0.2], [1.1, 0.12, 0.8]).userData.shape = blade;

  // --- The lever, and the rod from it to the rope of the carriage. ---
  const LS = H1 + 0.14, lv = bench([LS, 0.27, 0.2], 5);
  lv.rod("worn", [LS, 0.27, 0.16], [LS, 0.27, 0.86], 0.017, 0.014, 9).turned("ash", [LS, 0.27, 0.84], [LS, 0.27, 1.2], [[0, 0.016], [0.1, 0.022], [0.5, 0.026], [0.9, 0.022], [1, 0.014]], 12, 1);
  const lever = f.put(lv, "moves");
  f.grab("lever", lever, [LS, 0.27, 0.98], [0.2, 0.2, 0.55]);
  const foot = bench([0, 0, 0], 5); foot.block("fir", [H1, LS + 0.12], about(0.27, 0.09), [0.002, 0.2], 0.01).rod("worn", [LS, 0.16, 0.2], [LS, 0.38, 0.2], 0.016, 0.016, 8); f.put(foot, "saw");

  // --- The carriage. It is drawn about its middle. ---
  const car = new T.Group(), c = bench([0, 0, 0], 5), mine = { ...kit, group: car }, g = fitter(mine, car);
  car.name = "moves"; kit.group.add(car);
  const [n0, n1] = carriage.track, bed = B - 0.13;
  for (const l of [n0 - 0.1, n1 + 0.1]) { c.shade = 0.82; c.block("fir", [-TILL, TILL], about(l, 0.06), [bed - 0.17, bed - 0.03], 0.01); }
  for (const s of [-TILL + 0.08, 0, TILL - 0.08]) { c.shade = 0.75; c.block("fir", about(s, 0.07), [n0 - 0.04, n1 + 0.04], [bed - 0.15, bed - 0.04], 0.008); }
  c.shade = 1;
  for (const s of [-1.6, -0.55, 0.55, 1.6]) { c.rod("worn", [s, n0 - 0.18, carriage.rail + WHEEL], [s, n1 + 0.18, carriage.rail + WHEEL], 0.016, 0.016, 8); for (const l of carriage.track) c.turned("cast", [s, l - 0.03, carriage.rail + WHEEL], [s, l + 0.03, carriage.rail + WHEEL], [[0, 0.018], [0, WHEEL + 0.012], [0.25, WHEEL + 0.012], [0.3, WHEEL], [1, WHEEL], [1, 0.018]], 18); }
  // Two head blocks of oak with a strap of iron, on which the log lies, and in each a screw.
  for (const s of carriage.blocks) {
    c.shade = 0.9; c.block("oak", about(s, 0.1), [L + 0.07, 1.86], [bed - 0.04, B - 0.012], 0.008); c.shade = 1;
    for (const k of both) c.block("worn", order(s + k * 0.05, s + k * 0.1), [L + 0.07, 1.86], [B - 0.012, B], 0.002);
    c.block("cast", about(s, 0.055), about(1.8, 0.035), [B - 0.01, B + 0.15], 0.006);
  }
  g.put(c, "moves");
  const KN = [0, 0, 0], k = bench(KN, 5); // the knees, about the back of the log
  for (const s of carriage.blocks) { k.cut("cast", "s", about(s, 0.045), [[0, B], [0.3, B], [0.3, B + 0.05], [0.09, B + 0.3], [0.06, B + 0.52], [0, B + 0.52]], { bevel: 0.006 }); k.turned("cast", [s, 0.2, B + 0.08], [s, 0.3, B + 0.08], [[0, 0.03], [0.5, 0.042], [1, 0.042]], 14, 1); }
  const knees = g.put(k, "moves");
  const screws = carriage.blocks.map((s, i) => {
    const q = bench([s, 0, B + 0.08], 5); q.rod("bright", [s, 0, B + 0.08], [s, 0.92, B + 0.08], 0.017, 0.017, 9);
    for (let j = 0; j < 26; j++) q.turned("bright", [s, 0.05 + j * 0.032, B + 0.08], [s, 0.072 + j * 0.032, B + 0.08], [[0, 0.017], [0.5, 0.0225], [1, 0.017]], 9);
    // A bar through its end, for the hand.
    q.rod("worn", [s - 0.2, 0.94, B + 0.08], [s + 0.2, 0.94, B + 0.08], 0.011, 0.011, 7).turned("cast", [s, 0.9, B + 0.08], [s, 0.98, B + 0.08], [[0, 0.026], [1, 0.026]], 10, 1); for (const e of both) q.ball("worn", [s + e * 0.2, 0.94, B + 0.08], 0.018, 8);
    const mesh = g.put(q, "moves"); if (!i) g.grab("screws", mesh, [s, 0.9, B + 0.08], [0.5, 0.26, 0.3]);
    return mesh;
  });
  const dogs = carriage.blocks.map((s, i) => {
    const q = bench([s + 0.07, 0, B + 0.5], 5); q.pipe("iron", [[s + 0.07, 0.03, B + 0.5], [s + 0.07, -0.13, B + 0.56], [s + 0.07, -0.16, B + 0.44]], 0.011, { bend: 0.03, n: 7 }).ring("iron", [s + 0.07, 0.03, B + 0.5], [1, 0, 0], 0.022, 0.008, 12, 5).rod("iron", [s + 0.07, 0.04, B + 0.5], [s + 0.07, 0.2, B + 0.53], 0.01, 0.009, 7);
    const mesh = g.put(q, "moves"); g.grab("dogs", mesh, [s + 0.07, -0.02, B + 0.52], [0.16, 0.44, 0.2]); void i;
    return mesh;
  });

  // --- The log on it, in up to three pieces: what the saw has not reached, and what lies on both sides of it. ---
  const wooden = new T.Group(), parts = [0, 1, 2].map(() => { const mesh = new T.Mesh(new T.BufferGeometry(), kit.metal); mesh.name = "moves"; mesh.visible = false; wooden.add(mesh); return mesh; });
  wooden.name = "moves"; car.add(wooden);
  let drawn = "";
  const shape = (mesh, r, y0, y1, seed) => { const ready = y1 - y0 > 0.004; mesh.visible = ready; if (!ready) return; mesh.geometry.dispose(); mesh.geometry = billet(r, y0, y1, seed).mesh(kit.metal, "").geometry; };
  // What goes back over the rolls.
  const off = new T.Mesh(new T.BufferGeometry(), kit.metal); off.name = "moves"; off.visible = false; kit.group.add(off);
  let flow = null;
  // --- The pile of lumber. It grows by a board at a time. ---
  const heap = bench([0, 0, 0], 5), [p0, p1] = pile.s, [q0, q1] = pile.l, lanes = 4, row = (q1 - q0) / lanes, thick = 0.052;
  let each = 0;
  heap.along = "s";
  for (let i = 0; i <= PILE; i++) {
    const j = Math.floor(i / lanes), l = q0 + ((i % lanes) + 0.5) * row, w = row * (0.4 + 0.08 * chance(i, 1)), z = 0.1 + j * (thick + 0.022), s = 0.06 * (chance(i, 2) - 0.5);
    heap.shade = 0.9 + 0.3 * chance(i, 3); heap.box("split", [p0 + s, p0 + s + LOG], about(l, w), [z, z + thick]);
    // A stick under it lets the air through.
    for (const x of [0.3, 0.5, 0.7]) { const at = p0 + (p1 - p0) * x; heap.shade = 0.7; heap.box("split", about(at, 0.02), about(l, row / 2), [z - 0.022, z]); }
    each ||= heap.count;
  }
  heap.along = null;
  const lumber = f.put(heap, "moves");

  // --- Sawdust in the air. ---
  const GRAINS = 150, grains = new Float32Array(GRAINS * 3), dust = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(grains, 3)), new T.PointsMaterial({ color: 0xb58d5c, size: 0.014, transparent: true, opacity: 0.85 }));
  dust.name = "moves"; dust.visible = false; dust.frustumCulled = false; kit.group.add(dust);

  return {
    grabs: [...f.grabs, ...g.grabs],
    places: { saw: three([saw.s, L, saw.z + 0.3]), carriage: three([saw.s + 1.5, 1.3, 0.5]), deck: three([(d0 + d1) / 2, e0, deck.z]) },
    car,
    show(works, time) {
      const { log, ctl } = works, fast = works.saw > 16;
      // It comes down on the log, and so it turns the other way about than angles are counted.
      spin.rotation.z = blade.rotation.z = -works.angle;
      blade.visible = !fast; blur.visible = haze.visible = fast;
      lever.rotation.z = 0.5 * ctl.lever;
      car.position.x = works.at;
      const back = log ? L + 2 * log.r - log.set : L + 0.52, free = log && (works.passed || !(log.set > log.cut)) ? 0.012 : 0;
      knees.position.z = -(back + free); for (const [i, q] of screws.entries()) { q.position.z = -(back + free + 0.26); q.rotation.z = (back * 2 * PI) / 0.0334 + i; }
      for (const q of dogs) { q.position.z = -(back + free); q.rotation.x = ctl.dogs ? 0 : 0.9; }
      wooden.visible = !!log;
      for (const [i, q] of wait.entries()) q.visible = !(i === 1 && works.stock < 0);
      if (log) {
        const cutting = log.set > log.cut && log.done > 0, key = `${log.seed}|${log.cut}|${log.set}|${cutting}`;
        if (key !== drawn) {
          drawn = key;
          shape(parts[0], log.r, log.cut, 2 * log.r, log.seed);
          if (cutting) { shape(parts[1], log.r, log.set, 2 * log.r, log.seed); shape(parts[2], log.r, log.cut, log.set - saw.kerf, log.seed); }
          for (const p of parts) p.userData.there = p.visible;
          if (!cutting) parts[1].userData.there = parts[2].userData.there = false;
        }
        wooden.position.set(-LOG / 2, B + log.r, -(L + log.r - log.set + free));
        const done = cutting ? log.done : 0, [whole, kept, loose] = parts;
        whole.visible = whole.userData.there && done < LOG - 0.002; whole.position.x = done; whole.scale.x = max(0.001, LOG - done);
        for (const p of [kept, loose]) { p.visible = p.userData.there && done > 0.002; p.scale.x = max(0.001, done); p.position.x = 0; }
        if (done >= LOG) loose.visible = false; // it is on the rolls
        loose.position.z = 0.006 + 0.012 * (done / LOG); loose.rotation.y = -0.004 * done;
      }
      // A piece that has come free runs back over the rolls, and two men carry it off.
      if (works.flow !== flow) {
        flow = works.flow;
        off.visible = !!flow && !!log;
        if (off.visible) { const y = flow.slab ? 0 : log.set - saw.kerf - flow.thick; off.geometry.dispose(); off.geometry = billet(log.r, y, log.set - saw.kerf, log.seed).mesh(kit.metal, "").geometry; off.scale.x = LOG; off.userData.y = (y + log.set - saw.kerf) / 2 - log.r; off.userData.r = log.r; off.userData.s = works.at - LOG / 2; }
      }
      if (off.visible && flow) {
        // It falls over on its flat side, and then it goes.
        const t = flow.t, over = clamp(t / 0.5) ** 2, go = clamp((t - 0.45) / 2.2), l0 = L - flow.thick / 2, l1 = (table.l[0] + table.l[1]) / 2, z0 = B + off.userData.r, z1 = table.z + flow.thick / 2, y = off.userData.y, a = (over * PI) / 2;
        const l = l0 + (l1 - l0) * over, z = z0 + (z1 - z0) * over;
        off.rotation.x = -a; // its heart lies off its middle
        off.position.set(off.userData.s - go * go * 2.4, z + y * sin(a), -(l - y * cos(a)));
        off.visible = t < 2.9;
      }
      lumber.geometry.setDrawRange(0, min(works.pile, PILE) * each);
      const wet = clamp(works.biting / 9000);
      dust.visible = wet > 0.05;
      if (dust.visible) {
        for (let i = 0; i < GRAINS; i++) {
          const q = (time * (1.6 + chance(i, 1)) + chance(i, 2)) % 1, live = i < GRAINS * wet, v = 2.6 + 2.2 * chance(i, 3), a = -0.9 - 0.9 * chance(i, 4), t = q * 0.5;
          grains[3 * i] = saw.s + 0.25 + (v * cos(a) * t) * (chance(i, 6) < 0.7 ? -0.6 : 1); grains[3 * i + 1] = live ? max(0.02, B - 0.02 + v * sin(a) * t - 4.9 * t * t) : -3; grains[3 * i + 2] = -(L + (chance(i, 5) - 0.5) * (0.05 + 0.5 * t));
        }
        dust.geometry.attributes.position.needsUpdate = true;
      }
    },
  };
}

