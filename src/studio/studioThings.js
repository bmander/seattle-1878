import * as T from "three";
import { shop } from "../machinery/workshop.js";
import { chance } from "../power/powerWalls.js";
import { lamps, lens, look, things } from "./studioPlan.js";
// What stands about beside the scenery. The plant on its trellis, the iron stand that held a head
// still, and the folding chair are in other portraits. The camera stands where the one
// of the portrait stood, but its make, the table and the bottles are guesses.
const { PI, cos, sin } = Math, TAU = 2 * PI;

function buildCamera(kit) {
  const b = shop(), node = new T.Group();
  node.name = "Camera";
  // Along the line of sight, to its right, and up from the lens.
  const t = look.turn, p = look.pitch, d = [-sin(t) * cos(p), cos(t) * cos(p), sin(p)], r = [cos(t), sin(t), 0], u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
  const put = (a, c, z) => lens.map((v, i) => v + r[i] * a + d[i] * c + u[i] * z);
  // A block along the camera: a to the right, c forward, z up.
  const block = (paint, a, c, z) => {
    const q = (i, j, k) => put(a[i], c[j], z[k]), was = b.along;
    b.along = d;
    b.face(paint, q(0, 0, 0), q(1, 0, 0), q(1, 0, 1), q(0, 0, 1)).face(paint, q(1, 1, 0), q(0, 1, 0), q(0, 1, 1), q(1, 1, 1)).face(paint, q(1, 0, 0), q(1, 1, 0), q(1, 1, 1), q(1, 0, 1))
      .face(paint, q(0, 1, 0), q(0, 0, 0), q(0, 0, 1), q(0, 1, 1)).face(paint, q(0, 0, 1), q(1, 0, 1), q(1, 1, 1), q(0, 1, 1)).face(paint, q(0, 1, 0), q(1, 1, 0), q(1, 0, 0), q(0, 0, 0));
    b.along = was;
  };
  b.shade = 0.75;
  // A box that slides in another, on a bed, with a lens of Petzval's kind.
  block("mahogany", [-0.12, 0.12], [-0.3, -0.14], [-0.12, 0.13]);
  b.shade = 0.62;
  block("mahogany", [-0.105, 0.105], [-0.44, -0.29], [-0.108, 0.115]);
  block("mahogany", [-0.13, 0.13], [-0.52, -0.12], [-0.145, -0.12]);
  block("mahogany", [-0.12, 0.12], [-0.475, -0.44], [-0.115, 0.13]);
  b.shade = 0.7;
  b.turned("brass", put(0, -0.14, 0), put(0, 0, 0), [[0, 0.064], [0.06, 0.064], [0.07, 0.05], [0.6, 0.05], [0.62, 0.055], [0.74, 0.055], [0.76, 0.05], [0.86, 0.05], [0.88, 0.06], [1, 0.063], [1, 0.054], [0.8, 0.047]], 30);
  b.turned("black", put(0, -0.035, 0), put(0, -0.03, 0), [[0, 0.047], [1, 0.001]], 24);
  const knob = put(0.05, -0.07, 0), side = put(0.075, -0.07, 0);
  b.rod("brass", knob, side, 0.004, 0.004, 6).rod("brass", put(0.073, -0.07, 0), put(0.079, -0.07, 0), 0.012, 0.012, 14);
  // The dark cloth, thrown back over the box.
  const cloth = Array.from({ length: 25 }, (_, i) => Array.from({ length: 33 }, (_, j) => {
    const w = (j / 32) * 2 - 1, a = Math.abs(w), way = Math.sign(w), k = i / 24, c = -0.17 - k * 0.36, down = Math.max(0, a - 0.4) / 0.6;
    const fold = sin(k * 21 + way) * 0.6 + sin(k * 9 + 2 * way) * 0.4, long = 0.27 + 0.05 * sin(k * 5 + way) + 0.06 * k;
    return put(way * (Math.min(a / 0.4, 1) * 0.13 + (0.034 + 0.018 * fold) * down ** 0.6), c, 0.136 + 0.004 * sin(k * 12) * (1 - down) - long * down);
  }));
  b.shade = 0.9;
  b.surface("soot", cloth);
  // Three legs of ash.
  const top = put(0, -0.3, -0.15), foot = (w, q) => [top[0] + q * cos(w), top[1] + q * sin(w), 0];
  b.shade = 1;
  b.turned("oak", [top[0], top[1], top[2] - 0.05], top, [[0, 0.09], [1, 0.1]], 20, 1);
  for (const w of [PI / 2, PI / 2 + TAU / 3, PI / 2 - TAU / 3].map((v) => v + t)) {
    const f = foot(w, 0.46), n = [-sin(w), cos(w)];
    for (const k of [-1, 1]) b.rod("ash", [top[0] + 0.07 * cos(w) + k * 0.05 * n[0], top[1] + 0.07 * sin(w) + k * 0.05 * n[1], top[2] - 0.03], [f[0] * 0.96 + top[0] * 0.04, f[1] * 0.96 + top[1] * 0.04, 0.05], 0.011, 0.013, 6);
    b.rod("iron", [f[0] * 0.95 + top[0] * 0.05, f[1] * 0.95 + top[1] * 0.05, 0.06], f, 0.012, 0.003, 7);
  }
  node.add(b.mesh(kit.metal, "Camera on its stand"));
  kit.group.add(node);
  return node;
}
// The plant of Maynard's portrait in its tub of staves, tied to a trellis of white laths.
function buildPlant(b, [x, y]) {
  b.shade = 0.8;
  b.turned("walnut", [x, y, 0], [x, y, 0.3], [[0, 0.135], [1, 0.175], [1, 0.155], [0.86, 0.15], [0.86, 0.001]], 24, 2);
  for (const [z, r] of [[0.06, 0.145], [0.235, 0.17]]) b.turned("iron", [x, y, z], [x, y, z + 0.018], [[0, r], [1, r + 0.002]], 24);
  b.shade = 1.1;
  const at = (a, z) => [x + a, y + 0.02 * sin(a * 9), z];
  for (const a of [-0.16, 0, 0.16]) b.rod("white", at(a * 0.55, 0.25), at(a, 1.12), 0.006, 0.005, 5);
  for (const z of [0.62, 0.84, 1.05]) b.rod("white", at(-0.2, z), at(0.2, z), 0.005, 0.005, 5);
  // Stems that wind up, with pointed leaves in pairs that hang.
  b.shade = 0.9;
  for (let k = 0; k < 5; k++) {
    const line = Array.from({ length: 9 }, (_, i) => { const t = i / 8, w = k * 1.3 + t * 5; return [x + (0.03 + 0.12 * t) * cos(w) + (k - 2) * 0.035 * t, y + (0.03 + 0.08 * t) * sin(w), 0.26 + t * (0.62 + 0.07 * k)]; });
    b.pipe("bark", line, 0.005, { n: 5, bend: 0.03 });
    line.forEach((p, i) => { if (i) for (let j = 0; j < 7; j++) {
      const w = TAU * chance(i * 7 + j, k), long = 0.05 + 0.05 * chance(j, i + k), wide = long * 0.24, q = [p[0] + 0.02 * cos(w), p[1] + 0.02 * sin(w), p[2] + 0.05 * (chance(k, i * j) - 0.5)], o = [cos(w), sin(w)], n = [-o[1], o[0]];
      const mid = [q[0] + o[0] * long * 0.5, q[1] + o[1] * long * 0.5, q[2] + 0.012], tip = [q[0] + o[0] * long, q[1] + o[1] * long, q[2] - long * 0.55];
      for (const s of [-1, 1]) b.face("fern", q, [mid[0] + n[0] * wide * s, mid[1] + n[1] * wide * s, mid[2] - 0.01], tip, mid);
    } });
  }
}
export function buildThings(kit) {
  const b = shop(), camera = buildCamera(kit);
  buildPlant(b, things.tub);
  // The posing stand: a heavy foot, a rod that draws out, and the fork for the head.
  const [sx, sy] = things.stand;
  b.shade = 1;
  b.turned("cast", [sx, sy, 0], [sx, sy, 0.06], [[0, 0.15], [0.35, 0.15], [0.6, 0.12], [1, 0.035]], 26, 1);
  b.rod("cast", [sx, sy, 0.05], [sx, sy, 1.0], 0.015, 0.015, 10).rod("bright", [sx, sy, 1.0], [sx, sy, 1.46], 0.009, 0.009, 8).turned("cast", [sx, sy, 0.97], [sx, sy, 1.03], [[0, 0.02], [0.5, 0.027], [1, 0.02]], 12, 1);
  b.rod("cast", [sx, sy, 1.44], [sx, sy - 0.16, 1.44], 0.007, 0.007, 7);
  b.pipe("cast", [[sx - 0.065, sy - 0.24, 1.44], [sx - 0.05, sy - 0.17, 1.44], [sx + 0.05, sy - 0.17, 1.44], [sx + 0.065, sy - 0.24, 1.44]], 0.006, { n: 6, bend: 0.05 });
  // The folding chair, two pairs of bent legs that cross, as in the portrait of Clarence Bagley.
  const [fx, fy] = things.folding;
  b.shade = 0.8;
  for (const y of [-0.19, 0.19]) for (const s of [-1, 1]) b.pipe("walnut", [[fx + s * 0.24, fy + y, 0.01], [fx + s * 0.17, fy + y, 0.12], [fx, fy + y, 0.26], [fx - s * 0.2, fy + y, 0.4], [fx - s * 0.23, fy + y, s > 0 ? 0.78 : 0.46]], 0.014, { n: 8, bend: 0.09 });
  for (const s of [-1, 1]) b.rod("walnut", [fx + s * 0.225, fy - 0.2, 0.05], [fx + s * 0.225, fy + 0.2, 0.05], 0.011, 0.011, 7);
  b.block("walnut", [fx - 0.24, fx + 0.24], [fy - 0.21, fy + 0.21], [0.45, 0.475], 0.008);
  b.block("walnut", [fx - 0.245, fx - 0.215], [fy - 0.21, fy + 0.21], [0.7, 0.79], 0.01);

  // A table with what a wet plate needs: a bath, bottles, a rack of glass, a printing frame.
  const [tx, ty] = things.table, w = 0.5, e = 0.27, top = 0.76;
  b.shade = 0.85;
  b.block("fir", [tx - w, tx + 0.4], [ty - e, ty + e], [top - 0.03, top], 0.006);
  b.box("fir", [tx - w + 0.05, tx + 0.35], [ty - e + 0.04, ty - e + 0.06], [top - 0.13, top - 0.03]);
  for (const x of [tx - w + 0.06, tx + 0.34]) for (const y of [ty - e + 0.06, ty + e - 0.06]) b.box("fir", [x - 0.025, x + 0.025], [y - 0.025, y + 0.025], [0, top - 0.03]);
  b.shade = 1;
  const bottle = (x, y, r, h, paint) => b.turned(paint, [x, y, top], [x, y, top + h], [[0, r * 0.94], [0.03, r], [0.6, r], [0.7, r * 0.72], [0.75, r * 0.34], [0.93, r * 0.32], [0.94, r * 0.45], [1, r * 0.45]], 18, 1);
  bottle(tx - 0.4, ty + 0.16, 0.04, 0.2, "olive"); bottle(tx - 0.3, ty + 0.18, 0.034, 0.17, "rubber"); bottle(tx - 0.21, ty + 0.15, 0.03, 0.15, "leather"); bottle(tx - 0.34, ty + 0.06, 0.026, 0.13, "leather");
  b.block("rubber", [tx - 0.1, tx + 0.0], [ty + 0.08, ty + 0.2], [top, top + 0.27], 0.01);
  b.block("rubber", [tx - 0.42, tx - 0.17], [ty - 0.21, ty - 0.02], [top, top + 0.035], 0.012);
  b.block("walnut", [tx - 0.08, tx + 0.13], [ty - 0.2, ty - 0.03], [top, top + 0.03], 0.006);
  for (let i = 0; i < 6; i++) b.box("tin", [tx + 0.2 + i * 0.022, tx + 0.203 + i * 0.022], [ty - 0.18, ty - 0.05], [top + 0.012, top + 0.17]);
  b.box("fir", [tx + 0.18, tx + 0.34], [ty - 0.17, ty - 0.15], [top, top + 0.03]).box("fir", [tx + 0.18, tx + 0.34], [ty - 0.08, ty - 0.06], [top, top + 0.03]);
  // Two lamps for the evening, one on the table, one on a bracket in the hall.
  for (const [x, y, z] of lamps) {
    b.turned("brass", [x, y, z - 0.44], [x, y, z - 0.09], [[0, 0.07], [0.06, 0.07], [0.12, 0.022], [0.45, 0.018], [0.55, 0.05], [0.72, 0.066], [0.9, 0.05], [0.94, 0.022], [1, 0.024]], 20, 1);
    b.turned("porcelain", [x, y, z - 0.09], [x, y, z + 0.13], [[0, 0.024], [0.2, 0.034], [0.35, 0.03], [0.55, 0.02], [1, 0.018]], 14);
  }
  const [hx, hy, hz] = lamps[1];
  b.shade = 0.8;
  b.block("fir", [hx - 0.2, hx + 0.1], [hy - 0.1, hy + 0.1], [hz - 0.465, hz - 0.44], 0.006);
  b.shade = 1;
  kit.add(b, "Things");
  // Whoever looks from its place looks through the camera, not at it.
  const from = new T.Vector3(...[lens[0], lens[2], -lens[1]]), eye = new T.Vector3();
  return { show: (where) => { kit.group.worldToLocal(eye.copy(where)); camera.visible = eye.distanceTo(from) > 0.5; } };
}
