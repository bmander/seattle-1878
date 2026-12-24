import * as T from "three";
import { carMaterial } from "../engines/carModel.js";
import { wheel } from "../later/fleet/wagons.js";
import { shop } from "../machinery/workshop.js";
// The lumber wagon and its two horses. The wagon has its own frame: s forward from the rear
// axle, l to the left, z up from the ground. A horse has its own too, with the ground under
// the middle of its body. Every hoof stays where it stands while the body goes over it.
const { abs, acos, atan2, cos, hypot, max, min, PI, sin } = Math;
export const BASE = 3.6; // from axle to axle
export const TEAM = 3; // from the front axle to the middle of the horses
const inch = 0.0254, foot = 0.3048, HALF = 0.55; // from the pole to the middle of a horse
const BED = 0.98, WIDE = 1.16; // the load: its foot, and its width between the stakes
const NOSE = BASE + 0.3; // where the front ends of the lumber lie
const SEAT = [BASE + 0.62, 0, 1.52];
export const EYE = [BASE + 0.62, 0, 2.3];
const both = [-1, 1];
const chance = (a, b = 0) => { const x = sin(a * 91.3 + b * 47.77) * 43758.5453; return x - Math.floor(x); };
const clamp = (x, a = 0, b = 1) => max(a, min(b, x));

// --- A horse. ---
// Rings around a line of [s, z, half as wide, half as high], square to the way it goes.
function body(b, paint, line, side = 0) {
  const n = 14;
  b.surface(paint, line.map(([s, z, w, h], i) => {
    const [p, q] = [line[max(0, i - 1)], line[min(line.length - 1, i + 1)]], d = hypot(q[0] - p[0], q[1] - p[1]) || 1, u = (q[0] - p[0]) / d, v = (q[1] - p[1]) / d;
    return Array.from({ length: n + 1 }, (_, j) => { const a = (j * 2 * PI) / n, up = h * sin(a); return [s - v * up, side + w * cos(a), z + u * up]; });
  }));
}
const NECK = [0.58, 0, 1.38];
const legs = {
  fore: { at: [0.5, 0.165, 1.14], long: [0.6, 0.55], bend: 1 },
  hind: { at: [-0.68, 0.165, 1.16], long: [0.66, 0.6], bend: -1 },
};
function trunk(coat, inner) {
  const b = shop(), way = (z) => [[-1.06, z + 0.06, 0.03, 0.06], [-1.0, z + 0.06, 0.17, 0.22], [-0.86, z + 0.06, 0.27, 0.32], [-0.66, z + 0.05, 0.315, 0.36], [-0.4, z + 0.01, 0.31, 0.355], [-0.1, z - 0.03, 0.315, 0.355], [0.2, z - 0.03, 0.31, 0.37], [0.42, z, 0.28, 0.39], [0.6, z + 0.03, 0.235, 0.37], [0.76, z + 0.02, 0.17, 0.28], [0.86, z + 0.01, 0.07, 0.12], [0.88, z + 0.01, 0.01, 0.02]];
  b.open = 8;
  body(b, coat, way(1.2));
  // The tail.
  b.turned("mane", [-1.0, 0, 1.47], [-1.2, 0, 0.62], [[0, 0.03], [0.12, 0.05], [0.45, 0.075], [0.8, 0.06], [1, 0.015]], 8);
  // Collar and hames, the pad with its girth, the breeching, and the traces to the singletree.
  const hoop = (s, lean, z, w, h) => Array.from({ length: 14 }, (_, i) => { const a = (i * 2 * PI) / 14; return [s - lean * sin(a), w * cos(a), z + h * sin(a)]; });
  b.pipe("leather", hoop(0.62, 0.14, 1.3, 0.255, 0.4), 0.05, { n: 7, closed: true });
  b.pipe("brass", hoop(0.575, 0.14, 1.31, 0.29, 0.41), 0.011, { n: 4, closed: true });
  b.pipe("leather", hoop(0.05, 0, 1.17, 0.33, 0.385), 0.018, { n: 4, closed: true });
  b.pipe("leather", [[0.05, 0.325, 1.2], [-0.8, 0.31, 1.06], [-1.03, 0.16, 1.08], [-1.03, -0.16, 1.08], [-0.8, -0.31, 1.06], [0.05, -0.325, 1.2]], 0.018, { n: 4, bend: 0.15 });
  for (const e of both) {
    b.pipe("leather", [[-0.72, e * 0.32, 1.08], [-0.72, e * 0.2, 1.53], [-0.72, 0, 1.63]], 0.013, { n: 4 });
    b.pipe("leather", [[0.56, e * 0.29, 1.12], [0.05, e * 0.345, 1.05], [-1.0, e * 0.31, 0.88], [-2.12, e * 0.26, 0.66]], 0.014, { n: 4 });
    // The lines run through rings on the hames to the hands of the driver.
    b.pipe("leather", [[0.52, e * 0.12, 1.75], [0, e * 0.1, 1.72], [-2.2, inner * 0.42 + e * 0.05, 1.74]], 0.007, { n: 3 });
  }
  return b;
}
function head(coat, blaze) {
  const b = shop(NECK);
  b.open = 8;
  body(b, coat, [[0.44, 1.32, 0.15, 0.34], [0.66, 1.46, 0.125, 0.28], [0.86, 1.65, 0.1, 0.2], [1.02, 1.83, 0.085, 0.155], [1.12, 1.95, 0.08, 0.13], [1.16, 2.0, 0.04, 0.06]]);
  body(b, coat, [[1.05, 1.99, 0.03, 0.03], [1.1, 1.95, 0.085, 0.1], [1.2, 1.86, 0.1, 0.145], [1.3, 1.74, 0.088, 0.125], [1.39, 1.62, 0.062, 0.09], [1.47, 1.52, 0.058, 0.075], [1.52, 1.45, 0.052, 0.062], [1.55, 1.41, 0.02, 0.025]]);
  if (blaze) b.surface("cream", [[1.27, 1.93, 0.022], [1.37, 1.81, 0.025], [1.45, 1.69, 0.017], [1.525, 1.575, 0.012]].map(([s, z, w]) => [[s, w, z - 0.006], [s + 0.006, 0, z + 0.004], [s, -w, z - 0.006]]));
  for (const e of both) {
    b.turned(coat, [1.08, e * 0.055, 2.03], [1.1, e * 0.085, 2.2], [[0, 0.032], [0.35, 0.036], [1, 0.003]], 6);
    // The bridle with its blinders and the bit.
    b.pipe("leather", [[1.12, 0, 2.075], [1.13, e * 0.1, 1.95], [1.4, e * 0.07, 1.56]], 0.011, { n: 4 });
    b.cut("leather", "l", [e * 0.108, e * 0.118], [[1.17, 1.83], [1.29, 1.76], [1.33, 1.84], [1.22, 1.94]]);
    b.ball("steel", [1.405, e * 0.072, 1.55], 0.02, 6);
    b.pipe("leather", [[1.405, e * 0.075, 1.55], [0.98, e * 0.16, 1.68], [0.56, e * 0.12, 1.75]], 0.007, { n: 3 });
  }
  b.pipe("leather", [[1.36, 0.08, 1.62], [1.44, 0.04, 1.74], [1.44, -0.04, 1.74], [1.36, -0.08, 1.62]], 0.01, { n: 4 });
  // The mane falls to the right, and a lock between the ears.
  const crest = [[0.36, 1.66], [0.5, 1.72], [0.66, 1.8], [0.82, 1.91], [0.98, 2.03], [1.1, 2.1]];
  b.surface("mane", crest.map(([s, z], i) => [[s, 0.02, z - 0.02], [s - 0.01, -0.02, z + 0.03], [s + 0.02, -0.085, z - 0.06], [s + 0.05, -0.115 - 0.02 * chance(i), z - 0.2 - 0.06 * chance(i, 2)]]));
  b.turned("mane", [1.12, 0, 2.1], [1.27, 0, 1.92], [[0, 0.03], [0.6, 0.03], [1, 0.004]], 6);
  return b;
}
// Two parts of a leg, hanging from their joints.
function limbs(kind, coat) {
  const [a, c] = legs[kind].long, upper = shop(), lower = shop(), hind = kind === "hind";
  upper.turned(coat, [0, 0, 0.1], [0, 0, -a], hind ? [[0, 0.1], [0.12, 0.16], [0.4, 0.135], [0.75, 0.07], [0.94, 0.058], [1, 0.052]] : [[0, 0.08], [0.15, 0.115], [0.5, 0.085], [0.85, 0.055], [1, 0.056]], 9, 1);
  lower.turned("mane", [0, 0, 0.02], [0, 0, -c + 0.07], [[0, 0.054], [0.12, 0.046], [0.3, 0.036], [0.7, 0.035], [0.86, 0.05], [1, 0.046]], 8, 1);
  lower.turned("hoof", [0.01, 0, -c + 0.085], [0.025, 0, -c], [[0, 0.05], [1, 0.075]], 9, 1);
  return [upper, lower];
}

// --- The wagon, a bare running gear with bolsters and stakes. ---
function rear() {
  const b = shop();
  b.open = 6;
  b.box("iron", [-0.035, 0.035], [-0.72, 0.72], [0.625, 0.695]);
  b.block("walnut", [-0.07, 0.07], [-0.58, 0.58], [0.69, 0.83], 0.01);
  b.block("red", [-0.06, 0.06], [-0.68, 0.68], [0.84, BED], 0.01);
  // The reach joins the axles, and two braces keep them square.
  b.rod("red", [-0.35, 0, 0.72], [BASE, 0, 0.62], 0.045, 0.045, 6);
  for (const e of both) {
    b.rod("red", [0, e * 0.42, 0.72], [1.1, 0, 0.69], 0.03, 0.03, 5);
    b.block("ash", [-0.035, 0.035], [e * 0.6, e * 0.67], [BED, BED + 0.75], 0.006);
    // The shoes of the brake, their beam and the rod to the lever.
    b.block("oak", [0.71, 0.8], [e * 0.66, e * 0.78], [0.55, 0.85], 0.01);
  }
  b.block("ash", [0.8, 0.88], [-0.74, 0.74], [0.68, 0.76], 0.008);
  b.rod("iron", [0.88, -0.5, 0.72], [BASE + 0.5, -0.62, 0.95], 0.01, 0.01, 4);
  b.rod("iron", [BASE + 0.5, -0.64, 0.8], [BASE + 0.72, -0.66, 1.75], 0.016, 0.013, 5);
  // The front bolster keeps its place above the axle that turns. The seat stands on it.
  b.block("red", [BASE - 0.06, BASE + 0.06], [-0.68, 0.68], [0.84, BED], 0.01);
  for (const e of both) b.block("ash", [BASE - 0.035, BASE + 0.035], [e * 0.6, e * 0.67], [BED, BED + 0.75], 0.006);
  b.block("walnut", [BASE - 0.1, BASE + 1.05], [-0.3, -0.24], [0.84, 0.9], 0.006);
  b.block("walnut", [BASE - 0.1, BASE + 1.05], [0.24, 0.3], [0.84, 0.9], 0.006);
  b.box("board", [BASE + 0.78, BASE + 1.12], [-0.5, 0.5], [0.9, 0.93]);
  b.face("board", [BASE + 1.12, -0.5, 0.92], [BASE + 1.12, 0.5, 0.92], [BASE + 1.24, 0.5, 1.12], [BASE + 1.24, -0.5, 1.12]);
  for (const e of both) b.rod("iron", [BASE + 0.45, e * 0.27, 0.9], [SEAT[0] - 0.05, e * 0.4, SEAT[2] - 0.06], 0.014, 0.014, 5);
  b.block("ash", [SEAT[0] - 0.22, SEAT[0] + 0.2], [-0.5, 0.5], [SEAT[2] - 0.06, SEAT[2] - 0.02], 0.008);
  b.block("ash", [SEAT[0] - 0.24, SEAT[0] - 0.21], [-0.5, 0.5], [SEAT[2] + 0.02, SEAT[2] + 0.2], 0.006);
  return b;
}
// What turns with the front axle: the pole between the horses, the doubletree and two singletrees.
function front() {
  const b = shop([BASE, 0, 0]), at = (s) => BASE + s;
  b.open = 6;
  b.box("iron", [at(-0.035), at(0.035)], [-0.72, 0.72], [0.465, 0.535]);
  b.block("walnut", [at(-0.07), at(0.07)], [-0.58, 0.58], [0.53, 0.66], 0.01);
  b.block("red", [at(-0.06), at(0.06)], [-0.62, 0.62], [0.68, 0.82], 0.01);
  for (const e of both) b.rod("red", [at(-0.45), e * 0.36, 0.6], [at(0.85), e * 0.07, 0.6], 0.035, 0.035, 5);
  b.rod("ash", [at(0.1), 0, 0.6], [at(4), 0, 0.98], 0.045, 0.032, 6);
  b.block("ash", [at(0.72), at(0.79)], [-0.62, 0.62], [0.65, 0.7], 0.008);
  for (const e of both) b.rod("ash", [at(0.88), e * HALF - 0.36, 0.67], [at(0.88), e * HALF + 0.36, 0.67], 0.024, 0.024, 6);
  b.rod("ash", [at(3.95), -HALF, 0.94], [at(3.95), HALF, 0.94], 0.022, 0.022, 6);
  for (const e of both) b.rod("leather", [at(3.95), e * HALF, 0.94], [at(3.62), e * HALF, 1.0], 0.014, 0.014, 4);
  return b;
}
// The pieces of a load, the longest at the bottom, in rows between the stakes.
export function cargo(lines, count) {
  const pieces = lines.flatMap((q, line) => Array.from({ length: count[line] }, (_, i) => ({ ...q, seed: line * 100 + i })))
    .sort((a, b) => b.long - a.long || b.thick - a.thick || b.wide - a.wide);
  const boxes = [];
  let z = BED, l = -WIDE / 2, high = 0;
  for (const q of pieces) {
    const w = q.wide * inch, t = q.thick * inch;
    if (l + w > WIDE / 2 + 1e-6) { z += high; l = -WIDE / 2; high = 0; }
    boxes.push({ q, box: [NOSE - q.long * foot, NOSE, l, l + w, z, z + t] });
    l += w;
    high = max(high, t);
  }
  return boxes;
}
function lumber(lines, count) {
  const b = shop();
  b.open = 7;
  for (const { q, box: [s0, s1, l0, l1, z0, z1] } of cargo(lines, count)) {
    const off = 0.05 * (chance(q.seed, 5) - 0.7);
    b.shade = (q.dressed ? 1.12 : 0.88) + 0.34 * chance(q.seed, 1);
    b.box("fir", [s0 + off, s1 + off], [l0 + 0.002, l1 - 0.002], [z0, z1 - 0.0006]);
  }
  return b;
}

export function teamModel(scene) {
  const metal = carMaterial(), group = new T.Group();
  group.name = "Team";
  scene.add(group);
  const put = (b, to) => { const mesh = b.mesh(metal, "team"); to.add(mesh); return mesh; };
  const wagon = new T.Group(), axle = new T.Group();
  wagon.rotation.order = "YZX";
  group.add(wagon);
  put(rear(), wagon);
  axle.position.set(BASE, 0, 0);
  wagon.add(axle);
  put(front(), axle).position.set(0, 0, 0);
  const wheels = [[0, 0.66, wagon, 0], [BASE, 0.5, axle, BASE]].flatMap(([s, r, to, off]) => both.map((e) => {
    const b = shop([s, e * 0.72, r]);
    b.open = 7;
    wheel(b, s, e * 0.72, r, true);
    const mesh = put(b, to);
    mesh.position.x -= off;
    return { mesh, r };
  }));
  const horses = both.map((side, i) => {
    const coat = i ? "bay" : "brown", all = new T.Group(), trunkMesh = put(trunk(coat, -side), all), neck = put(head(coat, !!i), all), parts = [];
    all.rotation.order = "YZX";
    for (const kind of ["hind", "fore"]) {
      const shapes = limbs(kind, coat).map((b) => b.mesh(metal, "team"));
      for (const e of both) {
        const [upper, lower] = shapes.map((q) => { const m = e < 0 ? q : new T.Mesh(q.geometry, metal); m.name = "team"; all.add(m); return m; });
        parts.push({ kind, e, upper, lower, ...legs[kind] });
      }
    }
    group.add(all);
    return { all, side, neck, trunk: trunkMesh, parts, phase: i * 0.37 };
  });
  let load = null, loaded = "", going = 0, trot = 0, rolled = 0, low = 0;
  const falls = []; // hooves that have come down since somebody asked

  // One leg with its foot dx before the joint and up from the ground.
  function step({ at: [s, l, z], long: [a, c], bend, e, upper, lower }, dx, lift, bob) {
    const dy = lift - z - bob, d = hypot(dx, dy), k = max(1, d / ((a + c) * 0.996)), p = a * k, q = c * k;
    const top = atan2(dx, -dy) + bend * acos(clamp((p * p + d * d - q * q) / (2 * p * d), -1, 1));
    const ks = p * sin(top), kz = -p * cos(top);
    upper.position.set(s, z + bob, -e * l);
    upper.rotation.z = top;
    upper.scale.y = k;
    lower.position.set(s + ks, z + bob + kz, -e * l);
    lower.rotation.z = atan2(dx - ks, -(dy - kz));
    lower.scale.y = k;
  }
  function pace(horse, way) {
    const stride = 1.55 + 0.85 * trot, duty = 0.62 - 0.16 * trot, bob = 0.012 * going * sin(4 * PI * horse.phase) - 0.01 * low;
    horse.phase = (horse.phase + way / stride + 8) % 1;
    for (const part of horse.parts) {
      const left = part.e > 0, late = part.kind === "hind" ? (left ? 0 : 0.5) : left ? 0.25 + 0.25 * trot : 0.75 + 0.25 * trot;
      const p = (horse.phase + 1 - late) % 1, fell = way > 0 && going > 0.3 && p < part.was - 0.5, reach = (stride * duty) / 2, stands = p < duty, u = stands ? p / duty : (p - duty) / (1 - duty);
      const dx = stands ? reach * (1 - 2 * u) : reach * (2 * u * u * (3 - 2 * u) - 1), lift = stands ? 0 : (0.13 + 0.05 * trot) * sin(PI * u);
      part.was = p;
      if (fell) falls.push([part.kind === "fore" ? 0.9 : 0.7, horse.side]);
      // At rest every foot is under its joint, and one hind foot takes it easy.
      const rest = (part.kind === "hind" ? -0.04 : 0.02) + 0.05 * part.e * horse.side;
      step(part, dx * going + rest * (1 - going * 0.7) - 0.07 * low, lift * going, bob);
    }
    horse.trunk.position.y = bob;
    horse.neck.position.y = NECK[2] + bob;
    horse.neck.rotation.z = -0.12 * (1 - trot) - 0.3 * low + 0.045 * going * sin(4 * PI * horse.phase + 0.8);
  }
  const eye = new T.Vector3();
  return {
    group, wagon, horses,
    // What lies on the wagon, as so many of each line of a bill.
    carry(lines, count) {
      const key = count?.some((n) => n) ? count.join() : "";
      if (key === loaded) return false;
      loaded = key;
      if (load) { wagon.remove(load); load.geometry.dispose(); load = null; }
      if (key) load = put(lumber(lines, count), wagon);
      return true;
    },
    // Places all of it on its way. gone are the metres since the last time, pull and v as the team has them.
    put(way, height, { gone = 0, v = 0, pull = 0, dt = 0 } = {}) {
      const { at } = way, z = (p) => height(p[0], p[1]), f = way.point(at), r = way.point(at - BASE), h = way.point(at + TEAM);
      const yaw = atan2(f[1] - r[1], f[0] - r[0]), zr = z(r), zf = z(f), mid = [(f[0] + r[0]) / 2, (f[1] + r[1]) / 2], out = [-0.72 * sin(yaw), 0.72 * cos(yaw)];
      wagon.position.set(r[0], zr, -r[1]);
      wagon.rotation.set(atan2(z([mid[0] + out[0], mid[1] + out[1]]) - z([mid[0] - out[0], mid[1] - out[1]]), 1.44), yaw, atan2(zf - zr, BASE));
      const aim = atan2(h[1] - f[1], h[0] - f[0]);
      axle.rotation.y = atan2(sin(aim - yaw), cos(aim - yaw));
      rolled += gone;
      for (const { mesh, r } of wheels) mesh.rotation.z = -rolled / r;
      const ease = dt ? 1 - Math.exp(-dt * 5) : 1;
      going += (clamp(abs(v) / 0.4) - going) * ease;
      trot += (clamp((v - 1.7) / 0.7) - trot) * ease;
      low += (clamp((pull - 1200) / 5000) - low) * ease;
      const face = way.heading(at + TEAM);
      for (const horse of horses) {
        const x = h[0] - horse.side * HALF * sin(face), y = h[1] + horse.side * HALF * cos(face), a = z([x + 0.6 * cos(face), y + 0.6 * sin(face)]), b = z([x - 0.7 * cos(face), y - 0.7 * sin(face)]);
        horse.all.position.set(x, b + ((a - b) * 0.7) / 1.3, -y);
        horse.all.rotation.set(0, face, atan2(a - b, 1.3));
        pace(horse, gone);
      }
      group.updateMatrixWorld(true);
      return yaw;
    },
    get falls() { return falls.splice(0); },
    // Where the eye of the driver is.
    eye: () => eye.set(EYE[0], EYE[2], -EYE[1]).applyMatrix4(wagon.matrixWorld),
  };
}
