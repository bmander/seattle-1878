import * as T from "three";
import { shop } from "./workshop.js";
// What the machines of the mill have in common: pulleys and their belts, bearings,
// valves, hand wheels, pipes with flanges, and the boxes by which a hand finds a control.
// Points are (s, l, z) as in millPlan.js, shapes as in workshop.js.
const { PI, cos, sin, min, max, abs, hypot, atan2, sqrt } = Math;
export const both = [-1, 1];
export const order = (a, b) => (a < b ? [a, b] : [b, a]);
export const about = (x, half) => [x - half, x + half];
export const three = ([s, l, z]) => new T.Vector3(s, z, -l);
// How dark it is under the roof. The lamps do the rest.
export const bench = (at, open = 5) => { const sh = shop(at); sh.open = open; return sh; };
const add3 = (a, u, x, v = u, y = 0, w = u, z = 0) => [0, 1, 2].map((i) => a[i] + u[i] * x + v[i] * y + w[i] * z);
// Two directions across an axis.
export const across = ([x, y, z]) => (abs(z) > 0.9 ? [[1, 0, 0], [0, 1, 0]] : abs(y) > 0.9 ? [[1, 0, 0], [0, 0, 1]] : [[-y, x, 0], [0, 0, 1]]);

// Puts meshes into a frame of the mill and makes the grabs for its controls. The frame
// may be turned: what is in it keeps its own s, l and z.
export function fitter(kit, frame = kit.group) {
  const grabs = [], fine = [], jobs = [];
  const put = (sh, name, parent = frame, material = kit.metal) => {
    const mesh = sh.mesh(material, name);
    mesh.userData.at = sh.at;
    if (parent !== frame) mesh.position.sub(parent.position);
    parent.add(mesh);
    return mesh;
  };
  return {
    frame, grabs, fine, jobs, put,
    grab(name, node, at, size) {
      const mesh = new T.Mesh(new T.BoxGeometry(size[0], size[2], size[1]), kit.metal);
      mesh.position.copy(three(at));
      if (node?.userData.at) mesh.position.sub(three(node.userData.at));
      mesh.visible = false;
      mesh.name = name;
      (node ?? frame).add(mesh);
      grabs.push(mesh);
      return mesh;
    },
    // What is only made when somebody comes near.
    later(name, make, parent = frame) { jobs.push(() => fine.push(put(make(), name, parent))); },
    // A point of this frame in the axes of the mill group.
    place(at) { return three(at).applyMatrix4(new T.Matrix4().compose(frame === kit.group ? new T.Vector3() : frame.position, frame === kit.group ? new T.Quaternion() : frame.quaternion, new T.Vector3(1, 1, 1))); },
  };
}

// Oval arms from a hub to a rim, straight or with a sweep. wide and thick at both ends.
// whole tells how much is left of each.
export function arms(sh, paint, at, axis, [r0, r1], n, [w0, w1], [t0, t1], sweep = 0, m = 10, whole = () => 1) {
  const [u, v] = across(axis), steps = sweep ? 5 : 3;
  for (let i = 0; i < n; i++) {
    const part = whole(i);
    if (!part) continue;
    const a = ((i + 0.5) * 2 * PI) / n, row = (k) => {
      const q = (k / steps) * part, r = r0 + (r1 - r0) * q, b = a + sweep * sin(q * PI) * (0.6 + 0.4 * q), foot = max(0, 1 - q * 5) * 0.35 + max(0, q * 5 - 4) * 0.3;
      const w = (w0 + (w1 - w0) * q) * (1 + foot), t = (t0 + (t1 - t0) * q) * (1 + foot * 0.5);
      const o = add3([0, 0, 0], u, cos(b), v, sin(b)), side = add3([0, 0, 0], u, -sin(b), v, cos(b));
      return Array.from({ length: m + 1 }, (_, j) => { const c = (j % m) * 2 * PI / m; return add3(add3(at, o, r), side, w * cos(c), axis, t * sin(c)); });
    };
    const rows = Array.from({ length: steps + 1 }, (_, k) => row(k));
    sh.surface(paint, rows);
    // Where cast iron breaks it is grey and bright.
    if (part < 1) sh.face("steel", ...rows.at(-1).slice(0, -1).map((p, j) => add3(p, [cos(a) * u[0] + sin(a) * v[0], cos(a) * u[1] + sin(a) * v[1], cos(a) * u[2] + sin(a) * v[2]], 0.03 * sin(j * 2.6))));
  }
  return sh;
}
// A pulley of iron, a little higher in the middle so that the belt stays on it.
export function pulley(sh, paint, at, axis, r, wide, { n = 6, hub = max(0.05, r * 0.16), sweep = 0.22, shaft = 0.04, round = 0 } = {}) {
  const a = add3(at, axis, -wide / 2), b = add3(at, axis, wide / 2), t = max(0.008, r * 0.03), along = sh.along;
  const m = round || min(44, Math.round(16 + r * 34));
  sh.turned("worn", a, b, [[0, r - t], [0, r - 0.004], [0.5, r], [1, r - 0.004], [1, r - t]], m);
  sh.turned(paint, a, b, [[0, r - t], [0.08, r - t * 1.3], [0.44, r - t * 1.6], [0.5, r - t * 3], [0.56, r - t * 1.6], [0.92, r - t * 1.3], [1, r - t]], m);
  arms(sh, paint, at, axis, [hub * 0.7, r - t * 1.8], n, [max(0.012, r * 0.06), max(0.01, r * 0.042)], [max(0.009, r * 0.035), max(0.007, r * 0.026)], sweep, 8);
  const h = min(wide * 0.5, hub * 1.1);
  sh.turned(paint, add3(at, axis, -h), add3(at, axis, h), [[0, shaft], [0, hub * 0.86], [0.12, hub], [0.88, hub], [1, hub * 0.86], [1, shaft]], 18);
  sh.along = along;
  return sh;
}
// A hand wheel on a spindle. axis looks toward the hand.
export function handWheel(sh, paint, at, axis, r, n = 5) {
  const [u, v] = across(axis);
  sh.ring(paint, at, axis, r, r * 0.13, 32, 8);
  for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n; sh.pipe(paint, [add3(at, axis, -r * 0.1), add3(at, u, r * 0.5 * cos(a + 0.18), v, r * 0.5 * sin(a + 0.18), axis, -r * 0.12), add3(at, u, r * 0.97 * cos(a), v, r * 0.97 * sin(a))], r * 0.075, { bend: r * 0.3, n: 7 }); }
  sh.turned(paint, add3(at, axis, -r * 0.3), add3(at, axis, r * 0.16), [[0, r * 0.14], [0.3, r * 0.22], [0.8, r * 0.22], [1, r * 0.14]], 14, 1);
  return sh.turned("worn", add3(at, axis, r * 0.16), add3(at, axis, r * 0.34), [[0, r * 0.15], [0.8, r * 0.15], [1, r * 0.11]], 6, 3);
}
// A globe valve in a pipe along way, its bonnet and spindle along axis up to reach.
export function globe(sh, at, way, axis, r, reach) {
  sh.turned("brass", add3(at, way, -r * 2.6), add3(at, way, r * 2.6), [[0, r * 1.75], [0.09, r * 1.75], [0.1, r * 1.1], [0.24, r * 1.2], [0.4, r * 1.65], [0.6, r * 1.65], [0.76, r * 1.2], [0.9, r * 1.1], [0.91, r * 1.75], [1, r * 1.75]], 22, 1);
  sh.turned("brass", at, add3(at, axis, r * 3.3), [[0, r * 1.1], [0.42, r * 1.1], [0.43, r * 1.5], [0.55, r * 1.5], [0.56, r * 0.9], [0.8, r * 0.62], [0.81, r * 0.85], [1, r * 0.75]], 18, 3);
  sh.circle("worn", add3(at, axis, r * 1.82), axis, r * 1.28, 6, r * 0.2);
  for (const k of both) sh.circle("worn", add3(at, way, k * r * 2.36), way.map((x) => -k * x), r * 1.48, 6, r * 0.2);
  return sh.rod("steel", add3(at, axis, r * 3.2), add3(at, axis, reach), r * 0.24, r * 0.24, 10);
}
// Two flanges with their bolts, where pipes meet.
export function flange(sh, paint, at, axis, r, wide = 0.032) {
  sh.turned(paint, add3(at, axis, -wide / 2), add3(at, axis, wide / 2), [[0, r * 1.05], [0.02, r * 1.8], [0.47, r * 1.8], [0.5, r * 1.74], [0.53, r * 1.8], [0.98, r * 1.8], [1, r * 1.05]], 20);
  for (const k of both) sh.circle("worn", add3(at, axis, k * wide / 2), axis.map((x) => k * x), r * 1.45, 6, r * 0.2 + 0.002);
  return sh;
}
export function oilCup(sh, [s, l, z], r = 0.022, paint = "brass") {
  return sh.turned(paint, [s, l, z], [s, l, z + r * 3.6], [[0, r * 0.4], [0.2, r * 0.4], [0.26, r * 0.9], [0.4, r], [0.8, r], [0.84, r * 1.12], [0.9, r * 1.12], [0.95, r * 0.5], [1, r * 0.3]], 14, 3);
}
// A pedestal with its brasses and cap, for a shaft along l. foot is the level it stands on.
export function pedestal(sh, paint, [s, l, z], r, wide, foot, cups = true) {
  const w = r * 2.7, y = about(l, wide / 2), cap = z + r * 1.9;
  sh.block(paint, about(s, w * 1.25), about(l, wide * 0.62), [foot, foot + r * 0.55], r * 0.12);
  sh.cut(paint, "l", y, [[s - w * 1.05, foot + r * 0.4], [s + w * 1.05, foot + r * 0.4], [s + w * 0.92, foot + (z - foot) * 0.5], [s + w * 0.86, z], [s - w * 0.86, z], [s - w * 0.92, foot + (z - foot) * 0.5]], { bevel: r * 0.09 });
  const top = Array.from({ length: 9 }, (_, i) => { const a = (i * PI) / 8; return [s + w * 0.6 * cos(a), z + r * 0.75 + r * 1.15 * sin(a)]; });
  sh.cut(paint, "l", about(l, wide * 0.47), [[s - w * 0.86, z + r * 0.06], [s + w * 0.86, z + r * 0.06], [s + w * 0.86, z + r * 0.75], ...top, [s - w * 0.86, z + r * 0.75]], { bevel: r * 0.09 });
  sh.turned("brass", [s, l - wide * 0.56, z], [s, l + wide * 0.56, z], [[0, r], [0, r * 1.45], [1, r * 1.45], [1, r]], 24);
  for (const k of both) {
    for (const q of [-1, 1]) sh.studs("worn", [[s + k * w * 0.73, l + q * wide * 0.27, z + r * 0.75]], [0, 0, 1], r * 0.24, 0.9).rod("steel", [s + k * w * 0.73, l + q * wide * 0.27, z + r * 0.9], [s + k * w * 0.73, l + q * wide * 0.27, z + r * 1.15], r * 0.12, r * 0.12, 7);
    sh.studs("worn", both.map((q) => [s + k * w * 1.12, l + q * wide * 0.3, foot + r * 0.55]), [0, 0, 1], r * 0.26, 0.9);
  }
  if (cups) oilCup(sh, [s, l, cap - r * 0.05], r * 0.32 + 0.006);
  return sh;
}
// Staves of wood around a cylinder that lies along s, held by bands.
export function staves(sh, paint, [s0, s1], [l, z], r0, r1, n, [from, to] = [0, 2 * PI], random = (i) => abs(sin(i * 91.7))) {
  const step = (to - from) / n, was = sh.shade;
  for (let i = 0; i < n; i++) {
    const a = from + i * step + 0.004, b = from + (i + 1) * step - 0.004, p = (r, w) => [l + r * cos(w), z + r * sin(w)];
    sh.shade = was * (0.82 + 0.36 * random(i));
    sh.cut(paint, "s", [s0, s1], [p(r0, a), p(r1, a), p(r1, b), p(r0, b)]);
  }
  sh.shade = was;
  return sh;
}
export function band(sh, paint, s, [l, z], r, wide = 0.035, thick = 0.004) {
  return sh.turned(paint, [s - wide / 2, l, z], [s + wide / 2, l, z], [[0, r], [0.04, r + thick], [0.96, r + thick], [1, r]], 44);
}
// A timber with its edges worn round.
export const timber = (sh, s, l, z, paint = "board") => sh.block(paint, s, l, z, 0.012);
// A lever that stands up from its pivot, with a turned end.
export function stander(sh, [s, l, z], high, axis = "l", { paint = "iron", thick = 0.008, wide = 0.024, knob = "ball" } = {}) {
  const x = axis === "l" ? s : l, y = axis === "l" ? l : s, neck = high * (knob === "ball" ? 0.97 : 0.84);
  sh.cut(paint, axis, about(y, thick), [[x - wide, z], [x + wide, z], [x + wide * 0.5, z + neck], [x - wide * 0.5, z + neck]], { bevel: 0.003 });
  sh.turned("worn", axis === "l" ? [s, l - thick * 2, z] : [s - thick * 2, l, z], axis === "l" ? [s, l + thick * 2, z] : [s + thick * 2, l, z], [[0, wide * 0.6], [1, wide * 0.6]], 8, 1);
  if (knob === "ball") return sh.ball("brass", [s, l, z + high], 0.028, 10);
  return sh.turned("ash", [s, l, z + neck - 0.03], [s, l, z + high], [[0, 0.016], [0.12, 0.019], [0.5, 0.024], [0.86, 0.021], [0.94, 0.025], [1, 0.014]], 14, 1);
}

// An open belt around pulleys a and b, [x, z, r], in a plane across s (x is l) or across
// l (x is s), its middle at `at`. turn is +1 where the pulleys go round from x toward z.
// sag is how far the slack side hangs. The joints travel with the belt, so that one sees
// it run: a laced one, and patches where it was mended.
export function belt(f, name, { plane, at, wide, a, b, turn, sag = 0.05, thick = 0.007, joints = 3, parent, shade = 1.1 }) {
  const dx = b[0] - a[0], dz = b[1] - a[1], d = hypot(dx, dz), u = [dx / d, dz / d], n = [-u[1], u[0]], k = (a[2] - b[2]) / d, c = sqrt(1 - k * k);
  const lean = (side) => [u[0] * k + side * n[0] * c, u[1] * k + side * n[1] * c], line = [];
  const add = (p, m) => line.push([p[0], p[1], m[0], m[1]]);
  const strand = (p, q, side, drop) => {
    const m = lean(side), from = [p[0] + m[0] * (p[2] + thick / 2), p[1] + m[1] * (p[2] + thick / 2)], to = [q[0] + m[0] * (q[2] + thick / 2), q[1] + m[1] * (q[2] + thick / 2)];
    for (let i = 1; i < 14; i++) { const t = i / 14; add([from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t - 4 * drop * t * (1 - t)], m); }
  };
  const arc = (p, from, to) => {
    let w = atan2(to[1], to[0]) - atan2(from[1], from[0]);
    while (w <= 0) w += 2 * PI;
    const start = atan2(from[1], from[0]), steps = max(6, Math.round(w * 7));
    for (let i = 0; i <= steps; i++) { const q = start + (w * i) / steps, m = [cos(q), sin(q)]; add([p[0] + m[0] * (p[2] + thick / 2), p[1] + m[1] * (p[2] + thick / 2)], m); }
  };
  // Round a from left to right, and back over b. The side that runs to the driver a is tight.
  const slack = turn > 0 ? -1 : 1, hang = (side) => (side === slack ? sag : sag * 0.12);
  strand(a, b, -1, hang(-1));
  arc(b, lean(-1), lean(1));
  strand(b, a, 1, hang(1));
  arc(a, lean(1), lean(-1));
  if (turn < 0) line.reverse();
  const put = plane === "s" ? (x, y, z) => [x, at + y, z] : (x, y, z) => [at + y, x, z], count = line.length, run = new Float32Array(count + 1);
  const sh = bench(put(a[0], 0, a[1])), h = thick / 2, w = wide / 2;
  sh.along = plane;
  sh.shade = shade;
  line.forEach((p, i) => {
    const q = line[(i + 1) % count];
    run[i + 1] = run[i] + hypot(q[0] - p[0], q[1] - p[1]);
    const at3 = (o, side, off) => put(o[0] + o[2] * off, side * w, o[1] + o[3] * off), dir = (o, way) => { const v = put(o[2] * way, 0, o[3] * way), z = put(0, 0, 0); return [v[0] - z[0], v[1] - z[1], v[2] - z[2]]; };
    for (const way of both) sh.quad("leather", at3(p, -1, way * h), at3(q, -1, way * h), at3(q, 1, way * h), at3(p, 1, way * h), dir(p, way), dir(q, way), dir(q, way), dir(p, way));
    const edge = plane === "s" ? [0, 1, 0] : [1, 0, 0];
    for (const side of both) { const e = edge.map((x) => x * side); sh.quad("leather", at3(p, side, -h), at3(q, side, -h), at3(q, side, h), at3(p, side, h), e, e, e, e); }
  });
  const node = new T.Group(), mesh = f.put(sh, name, parent);
  mesh.parent.add(node);
  node.add(mesh);
  // The joints: a piece with holes and thongs, and plain ones a little darker.
  const marks = Array.from({ length: joints }, (_, i) => {
    const m = bench([0, 0, 0]), long = min(0.075, min(a[2], b[2]) * 0.42) * (i ? 1.5 : 1), t = h + 0.002, box = (paint, x, y, z) => (plane === "s" ? m.box(paint, x, y, z) : m.box(paint, y, x, z));
    m.along = plane;
    m.shade = i ? 0.8 + 0.25 * (i % 2) : 0.75;
    box("leather", [-long, long], [-w * 1.002, w * 1.002], [-t, t]);
    if (!i) {
      m.shade = 1.1;
      const holes = max(3, Math.round(wide / 0.035));
      for (let j = 0; j < holes; j++) for (const side of both) box("rope", [-long * 0.6, long * 0.6], [-w + ((j + 0.35) * wide) / holes, -w + ((j + 0.65) * wide) / holes], order(side * t, side * (t + 0.0025)));
      box("soot", [-0.003, 0.003], [-w, w], [-t - 0.003, t + 0.003]);
    }
    const mark = f.put(m, name + "Joint" + i, parent);
    node.add(mark);
    return mark;
  });
  const long = run[count], turned = plane === "s" ? "z" : "x";
  return {
    node, mesh, long,
    // way is how far the belt has run, shift how far it lies off its place.
    show(way, shift = 0) {
      if (plane === "s") node.position.z = -shift; else node.position.x = shift;
      for (let j = 0; j < joints; j++) {
        let x = (way + (j * j * 0.37 + j * 0.21) * long) % long;
        if (x < 0) x += long;
        let lo = 0, hi = count;
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (run[mid] <= x) lo = mid; else hi = mid; }
        const p = line[lo], q = line[(lo + 1) % count], t = (x - run[lo]) / (run[lo + 1] - run[lo] || 1), px = p[0] + (q[0] - p[0]) * t, pz = p[1] + (q[1] - p[1]) * t, mark = marks[j];
        if (plane === "s") mark.position.set(px, pz, -at); else mark.position.set(at, pz, -px);
        mark.rotation[turned] = atan2(q[1] - p[1], q[0] - p[0]);
      }
    },
  };
}

// Part of a rim: a profile of [across, radius] swept about l from one angle to another,
// in the plane of s and z, with the grey of fresh breaks at both ends. put places a point.
export function sector(sh, paint, profile, [from, to], n, put, face = "worn") {
  const spot = ([y, r], w) => put(r * cos(w), y, r * sin(w)), step = (to - from) / n;
  profile.forEach((p, i) => {
    const q = profile[(i + 1) % profile.length];
    sh.surface(i === 0 ? face : paint, [p, q].map((e) => Array.from({ length: n + 1 }, (_, j) => spot(e, from + step * j))));
  });
  for (const [w, k] of [[from, 1], [to, -1]]) {
    // The outer corners against the inner ones, never quite even.
    const [a, b, ...low] = profile, deep = low.reverse(), at = (y) => [a[0] + (b[0] - a[0]) * y, a[1]];
    for (let i = 0; i < deep.length - 1; i++) { const [y0, y1] = [i, i + 1].map((x) => (deep[x][0] - a[0]) / (b[0] - a[0])), bit = k * 0.012 * sin(i * 2.7); sh.face("steel", spot(at(y0), w), spot(at(y1), w), spot(deep[i + 1], w + bit), spot(deep[i], w - bit)); }
  }
  return sh;
}
// A belt that lies where it fell: a ribbon along [x, z, y], y across.
export function ribbon(sh, plane, at, wide, points, thick = 0.01, shade = 1) {
  const put = plane === "s" ? ([x, z, y = 0], side) => [x, at + y + side * wide / 2, z] : ([x, z, y = 0], side) => [at + y + side * wide / 2, x, z], line = [];
  // Rounded through its points.
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    for (let k = 0; k < 6; k++) { const t = k / 6; line.push([0, 1, 2].map((j) => { const [p, q, r, s] = [a, b, c, d].map((e) => e[j] ?? 0); return 0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t ** 3); })); }
  }
  line.push([0, 1, 2].map((j) => points.at(-1)[j] ?? 0));
  const was = [sh.shade, sh.along];
  sh.shade = shade;
  sh.along = plane;
  for (const up of [0, thick]) sh.surface("leather", line.map((p) => both.map((side) => put([p[0], p[1] + up, p[2]], side))));
  for (const side of both) sh.surface("leather", line.map((p) => [0, thick].map((up) => put([p[0], p[1] + up, p[2]], side))));
  [sh.shade, sh.along] = was;
  return sh;
}
