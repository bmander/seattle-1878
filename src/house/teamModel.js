import * as T from "three";
import { carMaterial } from "../engines/carModel.js";
import { wheel } from "../later/fleet/wagons.js";
import { shop } from "../machinery/workshop.js";
import { pair } from "../machinery/horses.js";
import { chance } from "../maths.js";
import { foot, inch } from "../mill/millPlan.js";
// The lumber wagon and its two horses. The wagon has its own frame: s forward from the rear
// axle, l to the left, z up from the ground. machinery/horses.js has the horses.
const { atan2, cos, max, sin } = Math;
export const BASE = 3.6; // from axle to axle
export const TEAM = 3; // from the front axle to the middle of the horses
const HALF = 0.55; // from the pole to the middle of a horse
const BED = 0.98, WIDE = 1.16; // the load: its foot, and its width between the stakes
const NOSE = BASE + 0.3; // where the front ends of the lumber lie
const SEAT = [BASE + 0.62, 0, 1.52];
const EYE = [BASE + 0.62, 0, 2.3];
const both = [-1, 1];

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
  const team = pair(metal, group), horses = team.list;
  let load = null, loaded = "", rolled = 0;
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
      team.ease({ v, pull, dt });
      const face = way.heading(at + TEAM);
      for (const horse of horses) {
        const x = h[0] - horse.side * HALF * sin(face), y = h[1] + horse.side * HALF * cos(face), a = z([x + 0.6 * cos(face), y + 0.6 * sin(face)]), b = z([x - 0.7 * cos(face), y - 0.7 * sin(face)]);
        horse.all.position.set(x, b + ((a - b) * 0.7) / 1.3, -y);
        horse.all.rotation.set(0, face, atan2(a - b, 1.3));
        team.pace(horse, gone);
      }
      group.updateMatrixWorld(true);
      return yaw;
    },
    get falls() { return team.falls; },
    // Where the eye of the driver is.
    eye: () => eye.set(EYE[0], EYE[2], -EYE[1]).applyMatrix4(wagon.matrixWorld),
  };
}
