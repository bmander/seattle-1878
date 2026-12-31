import * as T from "three";
import { sawdust } from "./chips.js";
import { sea } from "../tide.js";
import { drawing, shop } from "../machinery/workshop.js";
import { thicknesses } from "./millControls.js";
import { buildFinish } from "./millFinish.js";
import { EYE, HAUL, IDLER, LEAD, PIVOT, STEPS, axle, bolts, carriageBones, carriageTrim, collars, dog, drumShape, huskBones, idlerRodShape, idlerShape, knees as kneeShape, leverShape, levers, post, ratchet as ratchetShape, sawFast, sawStill, sawTeeth, sawTrim, screw, setShaft as shaftShape, sheaveShape, stand, standTrim, trackBones } from "./millHead.js";
import { HEAD, HOOKS, LINK, chainRun, gear, headShaft as headShape, hook, horns as hornShape, loop, onLoop, slipBones, slipLine, slipTrim, spacing, stop, stopRod } from "./millSlip.js";
export { slipLine } from "./millSlip.js";
import { abs, atan2, both, clamp, cog, cos, floor, grip, hypot, inHall, max, min, mix, order, PI, pulley, round, sin, smooth, TAU } from "./millTools.js";
import { SEA, aside, carriage, edger, foot, inch, pile, planer, rolls, saw, sense, slip, swing } from "./millPlan.js";
// The line that turns logs into lumber: slip, deck, carriage, head saw, rolls, edger,
// swing saw and planer. What is known of the mill is that it had such things. Their
// build here is common practice of the 1870s, as far as we can tell, and an estimate.

const B = carriage.bed, L = saw.l, R = saw.lower.r, BLADE = L; // in the middle of the kerf that sawing.js takes
const WHEEL = 0.13; // of the carriage
const [track0, track1] = carriage.track;
const ROPE = -0.4, DRUM = 0.1, drumAt = 18.9;
const CANT = [18.36, 1.56]; // where the cant hook stands

// ---------------------------------------------------------------------------
// What stands still and shows from afar.
function mainBones() {
  const b = inHall();
  trackBones(b);
  huskBones(b);
  // --- Bearers under the ends of the lumber pile, and stakes about the slabs. ---
  for (const s of [-2.9, -2.0, 2.0, 2.9]) { b.shade = 0.8 + 0.3 * abs(sin(s * 5)); b.block("board", [pile.s + s - 0.06, pile.s + s + 0.06], [pile.l[0] - 0.1, pile.l[1] + 0.1], [0, 4 * inch - 0.003], 0.01); }
  // Two bearers behind the edger, for what it leaves of wide boards.
  for (const s of [aside.s - 0.7, aside.s - 2.3]) { b.shade = 0.9; b.block("board", [s - 0.045, s + 0.045], [aside.l - 0.05, aside.l + 0.62], [0, aside.z - 0.003], 0.008); }
  const y = rolls.slabs;
  // To the south only. North of them the trap lies open, through which they go under the boiler.
  for (const s of [y.s - 2.6, y.s, y.s + 2.6]) b.block("board", [s - 0.045, s + 0.045], [y.l - 0.805, y.l - 0.715], [0, 1.25], 0.008);
  b.shade = 1;
  return b;
}

// ---------------------------------------------------------------------------
export function* buildSaws(kit) {
  const { metal, hot } = kit, group = new T.Group(), grabs = [], moving = {};
  group.name = "saws";
  kit.group.add(group);
  const label = (...a) => { const mesh = kit.label(...a); group.add(mesh); return mesh; };
  const put = (sh, name, parent = group) => { const mesh = sh.mesh(metal, name); parent.add(mesh); return (moving[name] = mesh); };
  const node = (s = 0, l = 0, z = 0, parent = group) => { const n = new T.Group(); n.position.set(s, z, -l); parent.add(n); return n; };
  // A box that a hand can take. at and size are s, l, z in the mill.
  const grab = (name, mesh, at, size) => {
    const box = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), metal);
    box.position.set(at[0], at[2], -at[1]).sub(mesh === group ? new T.Vector3() : mesh.position);
    box.visible = false;
    box.name = name;
    mesh.add(box);
    grabs.push(box);
  };
  const v3 = (s, l, z) => new T.Vector3(s, z, -l);
  const places = {
    saw: v3(saw.s - 0.5, L, B + 0.1), upper: v3(saw.upper.s, L, saw.upper.z), carriage: v3(carriage.home, 0, B), slip: v3(slip.s, HEAD.l, HEAD.z), feet: v3(slip.s, 15, -1.6),
    edger: v3(edger.s, 1.6, 0.9), swing: v3(swing.s, 1.4, 1), planer: v3(planer.s, 1.6, 0.9), rolls: v3(26.5, 1.5, 0.7),
  };

  yield;
  // --- Slip. ---
  put(slipBones(), "slip");
  put(mainBones(), "frames");
  // The boom: long sticks, chained end to end, that keep the logs together.
  let sh = shop();
  const { s: [w0, w1], l: [d0, d1] } = slip.pond, fence = [[-1, 15.6], [w0 - 1.6, 17.5], [w0 - 1.6, d1 + 1.2], [w1 + 1.6, d1 + 1.2], [w1 + 1.6, 15.9]];
  for (let i = 1; i < fence.length; i++) {
    const [[a, c], [e, g]] = [fence[i - 1], fence[i]], far = hypot(e - a, g - c), n = max(1, round(far / 8.5));
    for (let j = 0; j < n; j++) {
      const at = (k) => [mix(a, e, k), mix(c, g, k), 0], gap = 0.22 / far;
      sh.shade = 0.8 + 0.35 * abs(sin(i * 5 + j * 3));
      sh.rod("bark", at(j / n + gap), at((j + 1) / n - gap), 0.21, 0.18, 9);
      const joint = at(j / n + gap * 2);
      sh.ring("iron", joint, [e - a, g - c, 0], 0.21, 0.016, 12, 4);
      sh.pipe("iron", [joint, [...at(j / n).slice(0, 2), 0.13], at(max(0, j / n - gap * 2))], 0.016, { bend: 0.1, n: 5 });
    }
  }
  sh.shade = 1;
  const boom = put(sh, "boom");
  // Head shaft: a sprocket for each chain, a cog wheel, and its pinion. The pinion's
  // shaft goes in under the floor.
  const cogAt = slip.skids[2] + 0.85, pin = { l: HEAD.l - 0.19, z: HEAD.z - 0.42 };
  const headShaft = put(headShape(cogAt), "headShaft");
  sh = shop([cogAt, pin.l, pin.z]);
  gear(sh, [cogAt, pin.l, pin.z], 0.1, 0.11, 11, 0, 0.076);
  sh.rod("worn", [cogAt - 0.6, pin.l, pin.z], [cogAt + 0.3, pin.l, pin.z], 0.03);
  pulley(sh, "s", 0.24, 0.14, { at: [cogAt - 0.4, pin.l, pin.z] });
  const pinion = put(sh, "pinion");
  const runs = [[0, 1], [1, 2], [loop.points.length - 5, loop.points.length - 4], [loop.points.length - 4, loop.points.length - 3]].map(([i, j]) => { const { mesh, d } = chainRun(i, j); return { mesh: put(mesh, "chain" + i), d }; });
  const hooks = Array.from({ length: HOOKS }, (_, i) => { const m = i ? moving.hook0.clone(false) : put(hook(), "hook0"); if (i) group.add(m); return m; });
  const horns = put(hornShape(), "stop"), hung = put(stopRod(), "stopRod");

  yield;
  // --- Carriage. Its parts are drawn about its middle. ---
  const car = node(carriage.home);
  car.name = "carriage";

  const bed = put(carriageBones(), "carriage", car);
  const wheels = [put(axle(), "wheels", car)];
  for (const s of [-3.25, -1.45, 1.45, 3.25]) { const w = wheels.length < 5 && s > -3.25 ? wheels[0].clone(false) : wheels[0]; if (w !== wheels[0]) { car.add(w); wheels.push(w); } w.position.x = s; }
  const knees = put(kneeShape(), "knees", car), screws = carriage.blocks.map((s, i) => { const m = i ? moving.screw.clone(false) : put(screw(), "screw", car); if (i) car.add(m); m.position.x = s; return m; });
  const dogs = carriage.blocks.map((s, i) => { const m = i ? moving.dog0.clone(false) : put(dog(), "dog0", car); if (i) car.add(m); return m; });
  const setShaft = put(shaftShape(), "setShaft", car), ratchet = put(ratchetShape(), "ratchet", car);
  const carTrim = put(carriageTrim(), "carriageTrim", car);
  // Rope, one metre long as drawn, and the drum that winds it.
  const cord = (z) => { const r = inHall([0, HAUL, z]); r.rod("rope", [0, HAUL, z], [1, HAUL, z], 0.013, 0.013, 7, 0); return r; };
  const ropes = [put(cord(0.3), "rope0"), put(cord(0.3), "rope1")];
  sh = inHall();
  // Below, from the sheaves to the top of the drum.
  for (const [s, l] of [[track0 + 0.42, ROPE - 0.1], [track1 - 0.42, ROPE + 0.1]]) sh.pipe("rope", [[s, HAUL, 0.1], [drumAt, l, 0.264]], 0.013, { n: 6 });
  put(sh, "ropes");
  const drum = put(drumShape(), "drum"), sheaves = [track0 + 0.42, track1 - 0.42].map((s, i) => put(sheaveShape(s), "sheave" + i));

  yield;
  // --- The head saws. ---
  // One drawn with its teeth, and one that is as the eye sees it when it runs.
  const blade = (r, n, collar, name, z) => {
    const spin = node(0, 0, 0), still = put(sawStill(r, n, collar), name, spin), fast = put(sawFast(r, collar), name + "Fast", spin);
    const veil = new T.Mesh(new T.RingGeometry(r * 0.958, r, 64, 1), haze);
    veil.name = name + "Veil";
    spin.add(veil);
    fast.visible = veil.visible = false;
    spin.position.y = z;
    return { spin, still, fast, veil, slow: 0 };
  };
  const haze = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: "void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "void main(){gl_FragColor=vec4(.42,.37,.32,.42);}" });
  const lower = blade(R, 36, 0.082, "lowerSaw", saw.lower.z), upper = blade(saw.upper.r, 28, 0.062, "upperSaw", saw.upper.z);
  lower.spin.position.set(saw.s, saw.lower.z, -BLADE);
  upper.spin.position.set(saw.upper.s, saw.upper.z, -BLADE);
  // Mandrel with its pulleys: the wide one takes the belt from below the floor.
  // After the teeth have met iron: a stretch of them torn out, the plate bent, and the
  // pieces about. Made when it first happens.
  const TORN = 0.95, REST = 1.68; // half the width of the damage, and where it comes to rest: up, and toward the log
  const ruin = () => {
    const outline = sawTeeth(R, 36), fine = 5 / STEPS, n = outline.length, t = inHall(), deep = [0, 0.35, 0.5, 0.62, 0.74, 0.84, 0.92, 1];
    const point = (i, k) => {
      const [x, y] = outline[((i % n) + n) % n], a = atan2(y, x), off = abs(a) / TORN, hurt = max(0, 1 - off * off);
      const rim = off < 0.86 ? R * (0.925 - 0.035 * abs(sin(i * fine * 2.3)) - (abs(i * fine) < 6 ? 0.16 * (1 - abs(i * fine) / 6) : 0)) : hypot(x, y);
      const q = rim * deep[k], far = max(0, q / R - 0.35) / 0.65;
      return [q * cos(a), 0.14 * hurt ** 1.5 * far ** 2 * (1 + 0.35 * sin(i * fine * 0.55)) * (off < 1 ? 1 : 0), q * sin(a)];
    };
    const rise = (p, q, s) => { const u = p.map((x, i) => q[i] - x), v = p.map((x, i) => s[i] - x), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], d = hypot(...m) || 1; return m.map((x) => x / d); };
    for (let i = -n / 2; i < n / 2; i++) for (let k = 0; k < deep.length - 1; k++) for (const x of both) {
      const c = [point(i, k), point(i + 1, k), point(i + 1, k + 1), point(i, k + 1)];
      let up = rise(c[k ? 0 : 3], c[2], c[k ? 3 : 1]);
      if (up[1] * x < 0) up = up.map((v) => -v);
      for (const p of c) p[1] += x * 0.003;
      t.shade = k > 5 && abs(i * fine) < 26 ? 0.62 : 1;
      t.quad("blade", ...c, up, up, up, up);
      if (k === deep.length - 2 && x > 0) { const e = c.slice(2).map(([a, b, d]) => [a, b - 0.006, d]); t.quad("worn", c[2], c[3], e[1], e[0], c[2].map((v, j) => (j === 1 ? 0 : v / R)), c[2].map((v, j) => (j === 1 ? 0 : v / R)), c[2].map((v, j) => (j === 1 ? 0 : v / R)), c[2].map((v, j) => (j === 1 ? 0 : v / R))); }
    }
    t.shade = 1;
    collars(t, 0.082);
    const broken = put(t, "brokenSaw", lower.spin);
    // Teeth, and splinters of the log, where they came down.
    const litter = (sh2, s, l, z, i) => {
      const w = i * 2.4, tooth = i % 3 !== 1, long = tooth ? 0.052 : 0.07 + 0.05 * abs(sin(i)), wide = tooth ? 0.034 : 0.016;
      const at2 = (x, y) => [s + x * cos(w) - y * sin(w), l + x * sin(w) + y * cos(w)];
      sh2.cut(tooth ? "steel" : "split", "z", [z + 0.001, z + (tooth ? 0.009 : 0.012)], [at2(-long / 2, -wide / 2), at2(long / 2, -wide / 6), at2(long / 2, wide / 6), at2(-long / 2, wide / 2)], { bevel: 0.001 });
    };
    const about = inHall();
    [[19.62, 1.77], [19.18, 1.98], [18.7, 1.98], [19.42, 1.71]].forEach(([s, l], i) => litter(about, s, l, stand.top, i));
    [[20.12, 1.42], [20.35, 1.55], [20.62, 1.4], [20.28, 1.62], [20.9, 1.5]].forEach(([s, l], i) => litter(about, s, l, 0.65, i + 3));
    [[19.35, 1.35], [19.7, 1.5], [19.05, 1.45], [18.75, 1.3], [19.5, 1.2], [18.4, 1.25], [19.9, 2.5], [20.4, 2.9], [18.9, -1.9], [20.2, -2.2], [19.6, -2.6]].forEach(([s, l], i) => litter(about, s, l, 0.008, i));
    const aboard = inHall();
    [[0.4, -1.5], [1.3, -1.7], [2.2, -1.42], [2.7, -1.62], [3.3, -1.5], [1.8, -1.36]].forEach(([s, l], i) => litter(aboard, s, l, 0.585, i));
    [[1.6, 0.31], [2.5, 0.34], [3.2, 0.29], [0.7, 0.33]].forEach(([s, l], i) => litter(aboard, s, l, 0.545, i + 1));
    return [broken, put(about, "tornTeeth"), put(aboard, "tornTeethAboard", car)];
  };
  let ruins = null;
  const zl = saw.lower.z, up = saw.upper, beltL = 1.76, small = 0.13;
  sh = inHall([saw.s, 0, zl]);
  sh.rod("worn", [saw.s, L + 0.03, zl], [saw.s, 2.92, zl], 0.037);
  pulley(sh, "l", saw.mandrel.pulley.r, 0.34, { at: [saw.s, saw.mandrel.pulley.l, zl], arms: 6, hub: 0.07 });
  pulley(sh, "l", small, 0.13, { at: [saw.s, beltL, zl], arms: 4 });
  const mandrel = put(sh, "mandrel");
  sh = inHall([up.s, 0, up.z]);
  sh.rod("worn", [up.s, L + 0.03, up.z], [up.s, 2.02, up.z], 0.028);
  pulley(sh, "l", small, 0.13, { at: [up.s, beltL, up.z], arms: 4 });
  const arbor = put(sh, "arbor");
  // The belt between them, and the idler that tightens it.
  const lean = atan2(up.z - zl, up.s - saw.s), belt = (r, bow) => {
    const ring = [], n = 8;
    for (let i = 0; i <= n; i++) { const w = lean - PI / 2 + (i * PI) / n; ring.push([up.s + r * cos(w), up.z + r * sin(w)]); }
    for (let i = 1; i < 8; i++) { const k = i / 8, q = r + bow * sin(k * PI); ring.push([mix(up.s, saw.s, k) - q * sin(lean), mix(up.z, zl, k) + q * cos(lean)]); }
    for (let i = 0; i <= n; i++) { const w = lean + PI / 2 + (i * PI) / n; ring.push([saw.s + r * cos(w), zl + r * sin(w)]); }
    for (let i = 1; i < 8; i++) { const k = i / 8, q = r + bow * 0.5 * sin(k * PI); ring.push([mix(saw.s, up.s, k) + q * sin(lean), mix(zl, up.z, k) - q * cos(lean)]); }
    return ring;
  };
  const straps = [["slack", 0.035], ["tight", -0.018]].map(([name, bow]) => { const t = inHall(); t.cut("belt", "l", [beltL - 0.05, beltL + 0.05], belt(small + 0.007, bow), { holes: [belt(small + 0.001, bow)] }); return put(t, name); });
  const idler = put(idlerShape(beltL), "idler"), idlerRod = put(idlerRodShape(), "idlerRod");

  yield;
  // --- The sawyer's levers. Forward is east. ---
  const top = stand.top;
  const lever = (name, s, l, long, axis, { grippy = 0.02, paint = "ash", wide = 0.022, back = false } = {}) => {
    const e = PIVOT + long, t = leverShape(inHall([s, l, PIVOT]), [s, l], long, axis, { grippy, paint, wide, back });
    const mesh = put(t, name);
    grab(name, mesh, [s, l, e - 0.14], axis === "l" ? [0.1, 0.13, 0.36] : [0.13, 0.17, 0.4]);
    return mesh;
  };
  const hands = {
    load: lever("load", 18.3, 1.93, 0.82, "s"), dogs: lever("dogs", 18.56, 1.8, 0.82, "s", { back: true }), back: lever("back", 18.78, 1.8, 0.82, "s"),
    set: lever("set", 19.3, 1.8, 0.86, "s", { back: true }), carriage: lever("carriage", 19.56, 1.97, 1.0, "l", { grippy: 0.026, paint: "walnut", wide: 0.03, back: true }), upper: lever("upper", 19.93, 1.8, 0.82, "s", { back: true }),
  };
  // Slots and quadrants of the stand.
  sh = inHall();
  const notch = (q, n = 16) => Array.from({ length: n + 1 }, (_, i) => { const w = -0.23 + (0.46 * i) / n; return [19.56 + q * sin(w), 0.3 + q * cos(w)]; });
  sh.cut("brass", "l", [1.985, 1.997], [...notch(0.52), ...notch(0.56).reverse()], { bevel: 0.002 });
  for (let i = 0; i <= 12; i++) { const w = -0.2 + (0.4 * i) / 12, q = i === 6 ? 0.045 : 0.026; sh.face("soot", [19.56 + 0.56 * sin(w - 0.006), 1.9975, 0.3 + 0.56 * cos(w - 0.006)], [19.56 + 0.56 * sin(w + 0.006), 1.9975, 0.3 + 0.56 * cos(w + 0.006)], [19.56 + (0.56 - q) * sin(w + 0.006), 1.9975, 0.3 + (0.56 - q) * cos(w + 0.006)], [19.56 + (0.56 - q) * sin(w - 0.006), 1.9975, 0.3 + (0.56 - q) * cos(w - 0.006)]); }
  for (const x of both) sh.block("iron", [19.56 + x * 0.115 - 0.012, 19.56 + x * 0.115 + 0.012], [1.98, 2.0], [top - 0.01, top + 0.05], 0.003);
  sh.box("soot", [19.43, 19.69], [1.955, 1.983], [top, top + 0.002]);
  // The rack for the cant hook.
  sh.block("board", [CANT[0] - 0.09, CANT[0] + 0.09], [CANT[1] - 0.08, stand.l[0] + 0.02], [0, 0.05], 0.008).pipe("iron", [[CANT[0] - 0.05, stand.l[0], 0.66], [CANT[0] - 0.05, CANT[1] - 0.045, 0.66], [CANT[0] + 0.05, CANT[1] - 0.045, 0.66]], 0.008, { bend: 0.03 });
  put(sh, "stand");
  // A dial with a hand, as its own small frame: x to the right, y up, z out of the face.
  const clock = (id, at, right, up3, size, steps, word) => {
    const face = drawing(256, 256, (c) => {
      c.translate(128, 128);
      c.fillStyle = "#e9dfc4"; c.beginPath(); c.arc(0, 0, 127, 0, TAU); c.fill();
      c.strokeStyle = c.fillStyle = "#231c16"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 118, 0, TAU); c.stroke();
      c.textAlign = "center"; c.textBaseline = "middle";
      steps.forEach((v, i) => {
        const a = turnFor(steps, i) - PI / 2, whole = floor(v), text = whole === v ? `${v}` : whole ? `${whole}½` : "½";
        c.beginPath(); c.moveTo(cos(a) * 117, sin(a) * 117); c.lineTo(cos(a) * 102, sin(a) * 102); c.stroke();
        c.font = `bold ${steps.length > 10 ? 25 : 29}px Georgia, serif`; c.fillText(text, cos(a) * 83, sin(a) * 83);
      });
      c.font = "bold 17px Georgia, serif"; c.fillText(word, 0, 44);
    });
    const plate = label(face, at, right, up3, 2 * size, 2 * size), n = [right[1] * up3[2] - right[2] * up3[1], right[2] * up3[0] - right[0] * up3[2], right[0] * up3[1] - right[1] * up3[0]];
    const to3 = ([s, l, z]) => new T.Vector3(s, z, -l), rim = inHall(), back = (k) => at.map((x, i) => x + n[i] * k);
    rim.turned("brass", back(-0.035), back(0.012), [[0, 0], [0, size * 0.9], [0.4, size + 0.008], [0.9, size + 0.014], [1, size + 0.008], [1, size - 0.004], [0.75, size - 0.004]], 36);
    const case_ = put(rim, id + "Case"), frame = new T.Group();
    frame.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(to3(right), to3(up3), to3(n)));
    frame.position.copy(to3(back(0.006)));
    group.add(frame);
    const h = inHall();
    h.cut("soot", "l", [-0.003, 0], [[-0.006, -size * 0.2], [0.006, -size * 0.2], [0.004, size * 0.62], [0, size * 0.72], [-0.004, size * 0.62]]).turned("brass", [0, 0.001, 0], [0, -0.012, 0], [[0, 0.013], [0.7, 0.011], [1, 0.006]], 12, 3);
    const hand = put(h, id + "Hand", frame);
    grab(id, case_, at, [2 * size + 0.05, 0.16, 2 * size + 0.06]);
    return { hand, plate, case_ };
  };
  const setDial = clock("thick", [19.04, 1.83, 0.95], [-1, 0, 0], [0, -0.55, 0.835], 0.125, thicknesses, "INCHES");
  sh = inHall();
  sh.pipe("iron", [[19.04, 1.8, top], [19.04, 1.8, 0.88], [19.04, 1.81, 0.94]], 0.016).turned("iron", [19.04, 1.8, top], [19.04, 1.8, top + 0.03], [[0, 0.05], [0.6, 0.045], [1, 0.02]], 16, 1);
  const dialFoot = put(sh, "dialFoot");
  // The cant hook: a stout pole, an iron point, and a hook that swings on a pin.
  sh = inHall();
  sh.turned("ash", [0, 0, 0.1], [0, 0, 1.42], [[0, 0.027], [0.3, 0.03], [0.75, 0.023], [1, 0.02]], 14, 1);
  sh.turned("iron", [0, 0, 0.16], [0, 0, -0.04], [[0, 0.0285], [0.55, 0.028], [0.75, 0.012], [1, 0.003]], 12, 1).turned("iron", [0, 0, 0.36], [0, 0, 0.42], [[0, 0.0315], [1, 0.0315]], 14, 1);
  sh.pipe("iron", [[0.036, 0, 0.39], [0.05, 0.16, 0.34], [0.04, 0.25, 0.16], [0.03, 0.17, 0.02], [0.02, 0.1, 0.03]], 0.011, { bend: 0.1 }).rod("bright", [0.02, 0, 0.39], [0.056, 0, 0.39], 0.0085, 0.0085, 8);
  const cant = put(sh, "cant");
  grab("turn", cant, [0, 0, 1.18], [0.11, 0.11, 0.44]);
  const canted = { s: CANT[0], l: CANT[1], z: 0.09, lean: 0 };

  yield;
  // --- Hands on the wharf. ---
  const [hs, hl, hz] = slip.lever;
  sh = leverShape(shop([hs, hl, hz + 0.16]), [hs, hl], 1.02, "s", { grippy: 0.023, paint: "ash", wide: 0.028, back: true, z: hz + 0.16, q: 0.48 });
  const haul = put(sh, "haul");
  grab("haul", haul, [hs, hl, hz + 0.88], [0.17, 0.2, 0.72]);
  // The trip line lifts the hooks of both chains behind the log at the foot.
  const trip = [17.52, 12.75];
  sh = shop([...trip, hz + 0.06]);
  sh.cut("worn", "l", [trip[1] - 0.007, trip[1] + 0.007], [[trip[0] - 0.026, hz + 0.05], [trip[0] + 0.026, hz + 0.05], [trip[0] + 0.014, hz + 1.0], [trip[0] - 0.014, hz + 1.0]], { bevel: 0.0025 }).turned("cast", [trip[0], trip[1] - 0.022, hz + 0.06], [trip[0], trip[1] + 0.022, hz + 0.06], [[0, 0.012], [0, 0.032], [1, 0.032], [1, 0.012]], 16);
  sh.turned("bronze", [...trip, hz + 0.955], [...trip, hz + 0.99], [[0, 0.016], [0.4, 0.021], [1, 0.0195]], 12, 1);
  grip(sh, [...trip, hz + 0.985], [...trip, hz + 1.18], 0.022);
  sh.pipe("iron", [[trip[0], trip[1], hz + 0.62], [trip[0] - 0.07, trip[1], hz + 0.6], [trip[0] - 0.09, trip[1], hz + 0.68], [trip[0] - 0.05, trip[1], hz + 0.7]], 0.009, { bend: 0.03 });
  const tripper = put(sh, "tripper");
  grab("hook", tripper, [...trip, hz + 0.92], [0.2, 0.18, 0.56]);
  sh = shop();
  sh.shade = 0.75;
  sh.block("grey", [trip[0] - 0.24, trip[0] + 0.24], [trip[1] - 0.13, trip[1] + 0.13], [hz, hz + 0.055], 0.012);
  sh.shade = 1;
  for (const x of both) { sh.cut("cast", "l", order(trip[1] + x * 0.026, trip[1] + x * 0.038), [[trip[0] - 0.09, hz + 0.055], [trip[0] + 0.09, hz + 0.055], [trip[0] + 0.03, hz + 0.092], [trip[0], hz + 0.104], [trip[0] - 0.03, hz + 0.092]], { bevel: 0.003 }).block("cast", [trip[0] - 0.09, trip[0] + 0.09], order(trip[1] + x * 0.03, trip[1] + x * 0.09), [hz + 0.055, hz + 0.066], 0.003); bolts(sh, both.map((y) => [trip[0] + y * 0.068, trip[1] + x * 0.066, hz + 0.066]), [0, 0, 1], 0.009, true); }
  sh.rod("bright", [trip[0], trip[1] - 0.05, hz + 0.06], [trip[0], trip[1] + 0.05, hz + 0.06], 0.012, 0.012, 9);
  for (const s of slip.chains) sh.pipe("iron", [[trip[0] - 0.02, trip[1], hz + 0.11], [16.95, 14.1, hz + 0.32], [s, 14.75, slipLine(14.75) - 0.14]], 0.006, { bend: 0.3, n: 5 });
  const tripFoot = put(sh, "tripFoot");
  // The pike pole: fir, five metres, with a point and a hook of iron.
  sh = shop([17.95, 14.0, hz]);
  const long = 4.6;
  sh.turned("ash", [17.95, 14, hz + 0.02], [17.95, 14, hz + long], [[0, 0.021], [0.5, 0.02], [1, 0.014]], 10, 1);
  sh.turned("iron", [17.95, 14, hz + long - 0.12], [17.95, 14, hz + long + 0.14], [[0, 0.019], [0.45, 0.018], [0.6, 0.008], [1, 0.001]], 10).pipe("iron", [[17.95, 14, hz + long], [17.99, 14.01, hz + long + 0.07], [18.05, 14.02, hz + long + 0.03]], 0.007, { bend: 0.04 });
  const pike = put(sh, "pike");
  grab("pick", pike, [17.95, 14, hz + 1.25], [0.24, 0.24, 1.3]);

  yield;
  // --- Rolls, edger, swing saw and planer are in millFinish.js. ---
  const finish = yield* buildFinish({ kit, group, moving, label, put, node, grab, clock, turnFor });

  yield;
  // --- What the saws throw. ---
  const dust = sawdust(kit);
  group.add(dust.mesh);
  const { heaps, grow } = dust;

  yield;
  // --- Far and near. ---
  const always = new Set([moving.slip, moving.frames, boom, bed, knees, lower.spin, upper.spin, car, horns, ...finish.always, moving.stand, drum, dust.mesh]);
  const fine = [...group.children.filter((m) => !always.has(m)), ...wheels, ...dogs, ...screws, setShaft, ratchet, carTrim];
  const lazy = [[slipTrim, "slipTrim"], [sawTrim, "sawTrim"], [standTrim, "standTrim"], ...finish.lazy];
  let near = null;
  const detail = (on) => {
    if (near !== on) for (const mesh of fine) mesh.visible = on;
    near = on;
    if (!on || !lazy.length) return false;
    const [make, name] = lazy.shift(), mesh = put(make(), name);
    mesh.updateMatrixWorld(true);
    fine.push(mesh);
    return true;
  };

  yield;
  // --- Motion. ---
  let phase = 0, wanted = 0, hookedId = null;
  const now = { thick: 0, lastKnee: null, ratch: 0, cant: 0, pike: 0, tight: 0, down: 0 };
  const flick = { set: 0, load: 0, hook: 0, pick: 0, edge: 0, run: 0 };
  function show(mill, time, dt) {
    const { ctl, carriage: c, saws, line } = mill, ease = 1 - Math.exp(-dt * 13), soft = 1 - Math.exp(-dt * 5);
    boom.position.y = SEA + sea.drop + 0.03 + 0.025 * sin(time * 0.7);
    // Chains. When a log is hooked, the hooks come up behind it.
    const run = mill.slip.chain, on = mill.slip.hooked;
    if (on) {
      if (hookedId !== on.id) {
        hookedId = on.id;
        // How far the nearest hook is from the back of the log.
        const r = reach(on), back = r * 0.95, at = alongLoop(on.at[1] + back * 0.96);
        const off = (((at - run - phase) % spacing) + spacing) % spacing;
        wanted = phase + (off > spacing / 2 ? off - spacing : off);
        flick.hook = 1;
      }
    } else hookedId = null;
    phase += (wanted - phase) * soft;
    const go = run + phase, step = ((go % (2 * LINK)) + 2 * LINK) % (2 * LINK);
    for (const { mesh, d } of runs) mesh.position.set(0, d[1] * step, -d[0] * step);
    for (let i = 0; i < HOOKS; i++) {
      const p = onLoop(go + i * spacing), h = hooks[i];
      h.position.set(0, p.z, -p.l);
      h.rotation.x = p.lean - PI; // drawn on its way toward -l
    }
    headShaft.rotation.x = -go / HEAD.r;
    pinion.rotation.x = (go / HEAD.r) * 3.6;
    // Log stop: it leans on the first log.
    const first = waiting(mill.timbers);
    const r = first ? reach(first) : 0.3, dl = slip.deck[0] + r - stop.l, dz = slipLine(slip.deck[0] + r) + r - stop.z, far = hypot(dl, dz);
    const lay = clamp(atan2(dz, dl) + Math.asin(min(0.98, (r + 0.035) / far)) - PI / 2, -0.8, 0.1);
    // It cannot come up again through the log that has just gone over it, so it waits below.
    if ((mill.loader ?? 0) > 0.5) now.down = 1;
    const over = c.log && abs((c.log.at?.[0] ?? c.s) - slip.s) < c.log.long / 2 + 2.1;
    if (now.down === 1 && !over && !c.coming) now.down = 0.999;
    if (now.down < 1) now.down = max(0, now.down - dt * 3);
    const fall = (horns.rotation.x = mix(lay, 1.6, smooth(max(now.down, mill.loader ?? 0)))), pinL = stop.l + 0.15 * sin(fall), pinZ = stop.z - 0.15 * cos(fall);
    hung.position.set(stop.crank, pinZ, -pinL);
    hung.rotation.x = -atan2(pinL - stop.l, pinZ);

    // Carriage.
    const s = c.s;
    car.position.x = places.carriage.x = s;
    for (const wheel of wheels) wheel.rotation.z = -s / WHEEL;
    knees.position.z = -c.knee;
    setShaft.rotation.x = -c.knee / 0.062;
    for (const m of screws) m.rotation.z = (-c.knee / LEAD) * TAU;
    const moved = now.lastKnee === null ? 0 : c.knee - now.lastKnee;
    now.lastKnee = c.knee;
    now.ratch += (clamp(abs(moved) / max(dt, 0.004) * 3, 0, 1) * sin(time * 14) - now.ratch) * ease;
    ratchet.rotation.x = 0.35 + 0.3 * now.ratch;
    const log = c.log, bite = c.dogs;
    for (let i = 0; i < 3; i++) {
      const x = carriage.blocks[i], there = log && abs(x + 0.13 - ((log.at?.[0] ?? s) - s)) < log.long / 2 - 0.03;
      const ahead = 0.036, h = there ? topAt(log, c.knee + ahead) : 1.45, d = dogs[i];
      const goal = there ? mix(min(h + 0.24, post - 0.12), h + 0.02, bite) : 1.4; // else it waits below the arbor of the upper saw
      d.position.set(x + 0.13, d.position.y + (goal - d.position.y) * (there ? 0.6 * ease + 0.4 : soft), -(c.knee + ahead - 0.118));
    }
    const west = track0 + 0.42, east = track1 - 0.42;
    ropes[0].position.x = west; ropes[0].scale.x = max(0.01, s - EYE - 0.07 - west);
    ropes[1].position.x = s + EYE + 0.07; ropes[1].scale.x = max(0.01, east - s - EYE - 0.07);
    drum.rotation.z = s / DRUM;
    for (const h of sheaves) h.rotation.z = -s / 0.088;

    // Saws.
    const torn = mill.wrecked?.where === "saw";
    if (torn) ruins ??= ruin();
    if (ruins) for (const m of ruins) m.visible = torn;
    // It slows evenly, and stops with the damage where one can see it.
    turnBlade(lower, torn ? sense.saw * -REST + sense.saw * saws.omega ** 2 / 28 : saws.theta, saws.turns, torn ? clamp(saws.turns / 4, 0, 1) : saws.wobble, time);
    if (torn) lower.still.visible = false, (ruins[0].visible = saws.turns <= 2.2);
    turnBlade(upper, saws.upper.theta, saws.upper.turns, saws.wobble * 0.4, time + 2);
    mandrel.rotation.z = -sense.saw * saws.theta;
    arbor.rotation.z = -sense.saw * saws.upper.theta;
    now.tight += ((ctl.upper ? 1 : 0) - now.tight) * soft;
    straps[0].visible = near !== false && now.tight < 0.5;
    straps[1].visible = near !== false && now.tight >= 0.5;
    const slack = (idler.rotation.z = 0.2 * (now.tight - 1)), { at: [is, iz], pin: [px, pz], eye } = IDLER, rs = is + px * cos(slack) - pz * sin(slack), rz = iz + px * sin(slack) + pz * cos(slack);
    idlerRod.position.set(rs, rz, -eye[1]);
    idlerRod.rotation.z = atan2(rz - eye[2], rs - eye[0]);

    // Levers. They go over quickly and come back slowly.
    for (const key in flick) flick[key] = max(0, flick[key] - dt * 2.2);
    if (moved > 1e-5 && !ctl.back) flick.set = 1;
    if ((mill.loader ?? 0) > 0.02) flick.load = 1;
    const to = (mesh, axis, value) => { mesh.rotation[axis] += (value - mesh.rotation[axis]) * ease; };
    to(hands.carriage, "z", -0.2 * ctl.carriage);
    to(hands.set, "x", 0.12 - 0.34 * flick.set);
    to(hands.load, "x", 0.12 - 0.34 * flick.load);
    to(hands.back, "x", ctl.back ? 0.32 : -0.12);
    to(hands.dogs, "x", ctl.dogs ? -0.24 : 0.2);
    to(hands.upper, "x", ctl.upper ? -0.31 : -0.13);
    now.thick += (turnFor(thicknesses, max(0, thicknesses.indexOf(ctl.thick))) - now.thick) * soft;
    setDial.hand.rotation.z = -now.thick;
    to(haul, "x", ctl.haul ? -0.33 : 0.33);
    to(tripper, "z", 0.12 + 0.5 * flick.hook);
    now.pike += ((picking(mill.timbers) ? 1 : 0) - now.pike) * soft;
    pike.rotation.x = 0.0 + 0.62 * smooth(now.pike) - 0.06;
    pike.rotation.z = 0.05 + 0.16 * smooth(now.pike) + 0.05 * now.pike * sin(time * 1.4);
    // The cant hook goes to the log while it is turned.
    const thrown = c.balk && log && abs(log.to - log.from) < 0.76; // by the saw, and not by a hand
    now.cant += ((c.turning > 0.001 && !thrown ? 1 : 0) - now.cant) * soft;
    const k = smooth(now.cant);
    if (log && k > 0.001) {
      const x = clamp(17.8, (log.at?.[0] ?? s) - log.long * 0.4, (log.at?.[0] ?? s) + log.long * 0.4), r2 = reach(log);
      canted.s = x; canted.l = log.at[1] + r2 * 0.55; canted.z = log.at[2] + r2 * 0.92; canted.lean = -0.25 - 1.0 * sin(PI * clamp(c.turning, 0, 1));
    }
    cant.position.set(mix(CANT[0], canted.s, k), mix(0.09, canted.z, k) + 0.4 * sin(PI * k), -mix(CANT[1], canted.l, k));
    cant.rotation.set(canted.lean * k, -1.45 * (1 - k), 0); // at rest its hook lies along the stand, clear of the rails
    finish.show(mill, dt, flick);

    // Dust. The teeth throw it down through the slot, and some goes over the top.
    if (near !== false) {
      const cut = saws.cutting;
      if (cut > 0.02) {
        const depth = saws.depth || 0.4;
        dust.throw(480 * cut * dt, saw.s - 0.62, L, B - 0.03, [0.25, 0, -2.6], 0.55);
        dust.throw(190 * cut * dt, saw.s - 0.35, L + 0.01, B + min(depth, 0.9) + 0.02, [-1.6, 0.25, 0.9], 0.6);
        grow(heaps[0], cut * dt * 0.012);
      }
      finish.dust(mill, dt, dust, heaps, grow);
      dust.show(dt);
    }
  }
  const alongLoop = (l) => { // the run of the chain at which it passes l on its way up
    let i = 1;
    while (i < 3 && l < loop.points[i][0]) i++;
    return mix(loop.at[i - 1], loop.at[i], (l - loop.points[i - 1][0]) / (loop.points[i][0] - loop.points[i - 1][0]));
  };
  const turnBlade = (b, theta, turns, wobble, time) => {
    const fast = turns > 2.2;
    b.still.visible = !fast;
    b.fast.visible = b.veil.visible = fast;
    if (fast) b.slow = (b.slow + 0.013) % TAU;
    b.spin.rotation.set(0.0, 0, -sense.saw * (fast ? b.slow * 5 : theta));
    // A hot plate loses its tension and wanders.
    b.spin.rotation.order = "YXZ";
    b.spin.rotation.y = wobble * 0.016 * sin(time * 21);
    b.spin.rotation.x = wobble * 0.016 * sin(time * 17 + 1);
  };
  return { show, detail, grabs, places, moving, hot };
}
// A step of a dial as an angle, clockwise from the top. The scale is open below.
const turnFor = (steps, i) => (-0.4 + (0.8 * i) / (steps.length - 1)) * TAU;

// How far the wood reaches from its axis, how high it lies, and how high its top is
// above the floor on the line l.
const reach = (t) => { let r = 0; for (const [x, y] of t.poly) r = max(r, hypot(x, y)); return r; };
export function topAt(t, l) {
  const c = cos(t.turn), s = sin(t.turn), p = t.poly, x = l - t.at[1];
  let top = -1e9, edge = 0, best = 1e9;
  for (let i = 0; i < p.length; i++) {
    const [a, b] = p[i], [d, e] = p[(i + 1) % p.length], x0 = a * c - b * s, z0 = a * s + b * c, x1 = d * c - e * s, z1 = d * s + e * c;
    if (abs(x0 - x) < best) { best = abs(x0 - x); edge = z0; }
    if ((x0 - x) * (x1 - x) <= 0 && abs(x1 - x0) > 1e-9) top = max(top, z0 + ((z1 - z0) * (x - x0)) / (x1 - x0));
  }
  return t.at[2] + (top > -1e8 ? top : edge);
}
const waiting = (timbers) => { let best = null; for (const t of timbers) if (t.where === "deck" && (!best || t.at[1] < best.at[1])) best = t; return best; };
const picking = (timbers) => { for (const t of timbers) if (t.where === "pond" && t.at[1] < slip.pond.l[0] - 0.02 && t.at[1] > slip.path[0][0] + 0.12) return true; return false; };

