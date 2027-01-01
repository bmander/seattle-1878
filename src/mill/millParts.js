import * as T from "three";
import { shop } from "../machinery/workshop.js";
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

const onto = { s: (k, x, y) => [k, x, y], l: (k, x, y) => [x, k, y], z: (k, x, y) => [x, y, k] };
// An outline with its corners rounded. Every point is [x, y] and the direction straight
// out from there, so that it can be made wider or narrower without a kink.
export function rounded(points, r, n = 3) {
  const area = points.reduce((a, p, i) => { const q = points[(i + 1) % points.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), ring = area > 0 ? points : [...points].reverse(), m = ring.length;
  return ring.flatMap((p, i) => {
    const a = ring[(i + m - 1) % m], b = ring[(i + 1) % m], e = [p[0] - a[0], p[1] - a[1]], g = [b[0] - p[0], b[1] - p[1]], le = hypot(...e), lg = hypot(...g);
    const w = atan2(-e[0], e[1]), turn = atan2(e[0] * g[1] - e[1] * g[0], e[0] * g[0] + e[1] * g[1]), way = turn < 0 ? -1 : 1, half = Math.tan(abs(turn) / 2);
    if (abs(turn) < 0.4) return [[p[0], p[1], cos(w + turn / 2), sin(w + turn / 2)]];
    const t = min(r * half, 0.45 * min(le, lg)), rr = (t / half) * way, c = [p[0] - (e[0] / le) * t - cos(w) * rr, p[1] - (e[1] / le) * t - sin(w) * rr];
    return Array.from({ length: n + 1 }, (_, j) => { const q = w + (turn * j) / n; return [c[0] + rr * cos(q), c[1] + rr * sin(q), cos(q), sin(q)]; });
  });
}
export const wider = (ring, by) => ring.map(([x, y, u, v]) => [x + u * by, y + v * by]);
// The side of a casting: a profile of [out, height] drawn round such an outline, from
// `at` on along an axis (way is +1 or -1), with the fillets that a founder gives it, and a lid.
export function skirt(sh, paint, axis, at, way, ring, profile, lid = true) {
  const put = onto[axis], spot = ([o, h], [x, y, u, v]) => put(at + way * h, x + u * o, y + v * o), dir = ([a, b], [, , u, v]) => put(way * b, u * a, v * a);
  const lean = profile.slice(1).map((q, i) => { const d = [q[1] - profile[i][1], profile[i][0] - q[0]], n = hypot(...d) || 1; return [d[0] / n, d[1] / n]; });
  const soft = (a, b) => { if (!b || a[0] * b[0] + a[1] * b[1] < 0.72) return a; const n = hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / n, (a[1] + b[1]) / n]; };
  lean.forEach((n, i) => {
    const n0 = soft(n, lean[i - 1]), n1 = soft(n, lean[i + 1]), p = profile[i], q = profile[i + 1];
    ring.forEach((a, j) => { const b = ring[(j + 1) % ring.length]; sh.quad(paint, spot(p, a), spot(p, b), spot(q, b), spot(q, a), dir(n0, a), dir(n0, b), dir(n1, b), dir(n1, a)); });
  });
  if (lid) {
    const top = profile.at(-1), flat = wider(ring, top[0]), up = put(way, 0, 0);
    for (const f of T.ShapeUtils.triangulateShape(flat.map((q) => new T.Vector2(...q)), [])) sh.tri(paint, ...f.map((i) => put(at + way * top[1], ...flat[i])), up);
  }
  return sh;
}
// Studs with washer and hexagon nut. r is that of the nut. end: how far the stud looks out, in r.
export function nuts(sh, points, out, r = 0.012, { paint = "worn", end = 0.55, washer = true, high = 0.95 } = {}) {
  const [d, u, v] = sh.frame([0, 0, 0], out), flat = washer ? r * 0.22 : 0, was = sh.shade;
  points.forEach((p, k) => {
    const at = (j, q, h) => { const w = ((j + k * 0.37) * PI) / 3; return add3(p, d, h, u, q * cos(w), v, q * sin(w)); };
    // No two are of the same grey.
    sh.shade = was * (0.66 + 0.09 * ((k * 7) % 4));
    if (washer) sh.turned("worn", p, add3(p, d, flat), [[0, r * 1.35], [1, r * 1.3]], 7, 3);
    for (let j = 0; j < 6; j++) sh.face(paint, at(j, r, flat), at(j + 1, r, flat), at(j + 1, r * 0.94, flat + r * high), at(j, r * 0.94, flat + r * high));
    sh.face(paint, ...[0, 1, 2, 3, 4, 5].map((j) => at(j, r * 0.94, flat + r * high)));
    if (end) sh.turned("steel", add3(p, d, flat + r * high), add3(p, d, flat + r * (high + end)), [[0, r * 0.52], [1, r * 0.42]], 5, 3);
  });
  sh.shade = was;
  return sh;
}
// The points of a circle of bolts.
export const roundOf = (sh, at, axis, r, n, turn = 0) => { const [, u, v] = sh.frame([0, 0, 0], axis); return Array.from({ length: n }, (_, i) => { const w = turn + (i * 2 * PI) / n; return add3(at, u, r * cos(w), v, r * sin(w)); }); };

// Two halves of a flanged coupling, keyed to the ends of the shafts and bolted face to face.
export function coupling(sh, [s, l, z], axis, r) {
  const p = (x) => [s + axis[0] * x, l + axis[1] * x, z], w = r * 1.9 + 0.03, hub = r * 1.7 + 0.012, rim = r * 2.9 + 0.02;
  sh.turned("cast", p(-w), p(w), [[0, r], [0, hub * 0.96], [0.26, hub], [0.345, hub * 1.14], [0.35, rim], [0.485, rim], [0.49, rim * 0.95], [0.51, rim * 0.95], [0.515, rim], [0.65, rim], [0.655, hub * 1.14], [0.74, hub], [1, hub * 0.96], [1, r]], 22);
  for (const k of both) nuts(sh, roundOf(sh, p(k * w * 0.295), axis, (hub + rim) / 2 + 0.004, 4), axis.map((x) => x * k), (rim - hub) * 0.27, { washer: false, end: k > 0 ? 0.8 : 0 });
  sh.rod("worn", p(-w - 0.012).map((x, i) => (i === 2 ? x + r * 1.04 : x)), p(w + 0.012).map((x, i) => (i === 2 ? x + r * 1.04 : x)), r * 0.2, r * 0.2, 4);
}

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
    // A round shape that is never drawn itself, only the line of the guide about it.
    ghost(at, axis, r, long) {
      const mesh = new T.Mesh(new T.CylinderGeometry(r, r, long, 28), kit.metal);
      mesh.position.copy(three(at));
      mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), three(axis));
      mesh.visible = false;
      mesh.name = "moves";
      frame.add(mesh);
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
  const [u, v] = across(axis), long = r1 - r0, marks = sweep ? [0, 0.09, 0.3, 0.8, 1] : [0, 0.045, 0.12, 0.5, 0.88, 0.965, 1], steps = marks.length - 1;
  for (let i = 0; i < n; i++) {
    const part = whole(i);
    if (!part) continue;
    const a = ((i + 0.5) * 2 * PI) / n, row = (k) => {
      const q = marks[k] * part, r = r0 + long * q, b = a + sweep * sin(q * PI) * (0.6 + 0.4 * q);
      // It grows into hub and rim with a wide fillet.
      const foot = 0.75 * Math.exp((-q * long) / (w0 * 0.75)) + 0.9 * Math.exp((-(1 - q) * long) / (w1 * 0.7));
      const w = (w0 + (w1 - w0) * q) * (1 + foot), t = (t0 + (t1 - t0) * q) * (1 + foot * 0.45);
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
  if (paint === "iron") paint = "cast";
  const a = add3(at, axis, -wide / 2), b = add3(at, axis, wide / 2), t = max(0.008, r * 0.03), along = sh.along;
  const m = round || min(36, Math.round(14 + r * 34));
  sh.turned("worn", a, b, [[0, r - t], [0, r - 0.004], [0.5, r], [1, r - 0.004], [1, r - t]], m);
  sh.turned(paint, a, b, [[0, r - t], [0.08, r - t * 1.3], [0.44, r - t * 1.6], [0.5, r - t * 3], [0.56, r - t * 1.6], [0.92, r - t * 1.3], [1, r - t]], m);
  arms(sh, paint, at, axis, [hub * 0.7, r - t * 1.8], n, [max(0.012, r * 0.06), max(0.01, r * 0.042)], [max(0.009, r * 0.035), max(0.007, r * 0.026)], sweep, 8);
  const h = min(wide * 0.5, hub * 1.1);
  sh.turned(paint, add3(at, axis, -h), add3(at, axis, h), [[0, shaft], [0, hub * 0.9], [0.2, hub * 0.94], [0.36, hub * 1.08], [0.64, hub * 1.08], [0.8, hub * 0.94], [1, hub * 0.9], [1, shaft]], 14);
  // A set screw in the hub, and the key.
  const [x, y] = across(axis);
  sh.studs("worn", [add3(at, axis, h * 0.75, x, hub * 0.9)], x, max(0.006, hub * 0.13), 1.6);
  sh.rod("worn", add3(at, axis, -h * 1.12, y, shaft * 1.05), add3(at, axis, h * 1.12, y, shaft * 1.05), shaft * 0.16, shaft * 0.16, 4);
  sh.along = along;
  return sh;
}
// A hand wheel on a spindle. axis looks toward the hand.
export function handWheel(sh, paint, at, axis, r, n = 5) {
  const [u, v] = across(axis);
  sh.ring(paint, at, axis, r, r * 0.13, 40, 9);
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
  if (paint === "iron") paint = "cast";
  // The necks of the flanges, the flanges, and the joint of sheet lead between them.
  sh.turned(paint, add3(at, axis, -wide * 1.3), add3(at, axis, wide * 1.3), [[0, r * 1.02], [0.03, r * 1.2], [0.3, r * 1.36], [0.31, r * 1.84], [0.475, r * 1.84], [0.485, r * 1.7], [0.515, r * 1.7], [0.525, r * 1.84], [0.69, r * 1.84], [0.7, r * 1.36], [0.97, r * 1.2], [1, r * 1.02]], 18);
  for (const k of both) sh.circle("worn", add3(at, axis, k * wide / 2), axis.map((x) => k * x), r * 1.58, 6, r * 0.16 + 0.002, 1.1);
  return sh;
}
export function oilCup(sh, [s, l, z], r = 0.022, paint = "brass") {
  return sh.turned(paint, [s, l, z], [s, l, z + r * 3.6], [[0, r * 0.4], [0.2, r * 0.4], [0.3, r * 0.95], [0.8, r], [0.82, r * 1.12], [0.9, r * 1.12], [0.95, r * 0.5], [1, r * 0.3]], 10, 3);
}
// A pedestal with its brasses and cap, for a shaft along l. foot is the level it stands on.
// The big ones (fine) have side brasses with wedges, and an oil box on the cap.
export function pedestal(sh, paint, [s, l, z], r, wide, foot, cups = true, fine = false) {
  if (paint === "iron") paint = "cast";
  const w = r * 2.7, high = z - foot, e = r * 0.5, sole = rounded(rect2(s, w * 1.25, l, wide * 0.55), r * 0.35, fine ? 3 : 2), n = fine ? 4 : 3;
  skirt(sh, paint, "z", foot, 1, sole, [[0, 0], [0, e * 0.8], [-0.05 * r, e], [-0.3 * r, e * 1.1]]);
  // The stool draws in toward the shaft, as a founder would have it.
  const side = Array.from({ length: n + 1 }, (_, i) => { const q = i / n; return [w * (0.8 + 0.34 * (1 - q) ** 2.2), foot + e + (high - e - r * 0.2) * q]; });
  const stool = [...side.map(([x, y]) => [s + x, y]), [s + w * 0.8, z + r * 0.28], [s + w * 0.56, z + r * 0.28], [s + w * 0.56, z - r * 0.2], [s + r * 1.05, z - r * 1.1], [s - r * 1.05, z - r * 1.1], [s - w * 0.56, z - r * 0.2], [s - w * 0.56, z + r * 0.28], [s - w * 0.8, z + r * 0.28], ...side.reverse().map(([x, y]) => [s - x, y])];
  sh.cut(paint, "l", about(l, wide * 0.4), stool, { bevel: r * 0.09 });
  if (fine) {
    // A panel is sunk into the stool, with a rib up the middle.
    const p0 = foot + e + r * 0.45, p1 = z - r * 1.6;
    if (p1 - p0 > r * 0.5) for (const k of both) sh.moulding(paint, "l", l + k * wide * 0.4, k, [[s - w * 0.8, p0], [s + w * 0.8, p0], [s + w * 0.6, p1], [s - w * 0.6, p1]], r * 0.2, r * 0.14);
    for (const x of both) sh.cut(paint, "s", order(s + x * w * 0.7, s + x * w * 1.12), [[l - r * 0.16, foot + e], [l + r * 0.16, foot + e], [l + r * 0.13, z - r * 1.3], [l - r * 0.13, z - r * 1.3]], { bevel: r * 0.05 });
  }
  const cap = z + r * 1.95, line = z + r * 0.4;
  const top = Array.from({ length: 9 }, (_, i) => { const a = (i * PI) / 8; return [s + w * 0.5 * cos(a), z + r * 0.95 + r * 1.0 * sin(a)]; });
  sh.cut(paint, "l", about(l, wide * 0.38), [[s - w * 0.86, line], [s + w * 0.86, line], [s + w * 0.86, z + r * 0.88], [s + w * 0.6, z + r * 0.95], ...top.slice(1, -1), [s - w * 0.6, z + r * 0.95], [s - w * 0.86, z + r * 0.88]], { bevel: r * 0.09 });
  // Slips of wood between cap and stool, taken out as the brass wears.
  for (const k of both) sh.box("oak", about(s + k * w * 0.7, w * 0.1), about(l, wide * 0.36), [z + r * 0.27, line + 0.001]);
  sh.turned("bronze", [s, l - wide * 0.5, z], [s, l + wide * 0.5, z], fine ? [[0, r], [0, r * 1.5], [0.07, r * 1.52], [0.075, r * 1.32], [0.925, r * 1.32], [0.93, r * 1.52], [1, r * 1.5], [1, r]] : [[0, r], [0, r * 1.5], [1, r * 1.5], [1, r]], fine ? 24 : 14);
  const bolts = both.flatMap((k) => both.map((q) => [s + k * w * 0.72, l + q * wide * 0.22, z + r * 0.88]));
  nuts(sh, bolts, [0, 0, 1], r * 0.23, { end: fine ? 1.6 : 0, washer: fine });
  const holds = both.flatMap((k) => both.map((q) => [s + k * w * 1.13, l + q * wide * 0.36, foot + e]));
  if (fine) nuts(sh, holds, [0, 0, 1], r * 0.22, { washer: false, end: 0.8 }); else sh.studs("worn", holds, [0, 0, 1], r * 0.24, 0.9);
  if (fine) {
    // Lock nuts, and the screws that set the wedges behind the side brasses.
    for (const k of both) {
      nuts(sh, [[s + k * w * 0.8, l, z - r * 0.35]], [k, 0, 0], r * 0.2, { end: 2.2, washer: true });
      sh.block("bright", about(s + k * w * 0.5, r * 0.13), about(l, wide * 0.405), [z - r * 0.7, z + r * 0.36], 0.002);
    }
    // The oil box with its lid, a wick in it.
    sh.block(paint, about(s, r * 0.62), about(l, wide * 0.26), [cap - r * 0.18, cap + r * 0.42], r * 0.08).block("worn", about(s, r * 0.7), about(l, wide * 0.3), [cap + r * 0.42, cap + r * 0.52], r * 0.04);
    sh.turned("worn", [s, l, cap + r * 0.52], [s, l, cap + r * 0.78], [[0, r * 0.1], [0.4, r * 0.1], [0.6, r * 0.18], [1, r * 0.12]], 10, 3);
    for (const k of both) sh.turned("worn", [s - r * 0.7, l + k * wide * 0.12, cap + r * 0.46], [s - r * 0.7, l + k * wide * 0.2, cap + r * 0.46], [[0, r * 0.09], [1, r * 0.09]], 8, 1);
    // What drips from the brasses is caught in tin.
    for (const k of both) sh.surface("tin", [0, 1, 2, 3, 4].map((i) => { const a = (i * PI) / 4; return [0, 1].map((j) => [s + r * 1.55 * cos(a), l + k * (wide * 0.41 + j * wide * 0.17), z - r * 1.3 - r * 0.5 * sin(a)]); })).face("tin", ...[0, 1, 2, 3, 4].map((i) => { const a = (i * PI) / 4; return [s + r * 1.55 * cos(a), l + k * wide * 0.58, z - r * 1.3 - r * 0.5 * sin(a)]; }));
  } else if (cups) oilCup(sh, [s, l, cap - r * 0.05], r * 0.32 + 0.006);
  return sh;
}
const rect2 = (x, w, y, h) => [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h]];
// Staves of wood around a cylinder that lies along s, held by bands.
export function staves(sh, paint, [s0, s1], [l, z], r0, r1, n, [from, to] = [0, 2 * PI], random = (i) => abs(sin(i * 91.7))) {
  const step = (to - from) / n, was = sh.shade, along = sh.along;
  sh.along = "s";
  for (let i = 0; i < n; i++) {
    const a = from + i * step + 0.004, b = from + (i + 1) * step - 0.004, p = (r, w) => [l + r * cos(w), z + r * sin(w)];
    sh.shade = was * (0.82 + 0.36 * random(i));
    // The edges are planed round, so that every joint shows.
    const e = min(step * 0.16, 0.005 / r1), dip = min(0.004, r1 * 0.012);
    sh.cut(paint, "s", [s0, s1], [p(r0, a), p(r1 - dip, a), p(r1 - dip * 0.25, a + e), p(r1 + (r1 * step * step) / 9, (a + b) / 2), p(r1 - dip * 0.25, b - e), p(r1 - dip, b), p(r0, b)]);
  }
  sh.shade = was;
  sh.along = along;
  return sh;
}
export function band(sh, paint, s, [l, z], r, wide = 0.035, thick = 0.004) {
  return sh.turned(paint, [s - wide / 2, l, z], [s + wide / 2, l, z], [[0, r], [0.04, r + thick], [0.96, r + thick], [1, r]], 44);
}
// A timber with its edges worn round.
export function timber(sh, s, l, z, paint = "board") {
  const was = sh.along, long = [s, l, z].map(([a, b]) => abs(b - a));
  sh.along ??= "slz"[long.indexOf(max(...long))];
  sh.block(paint, s, l, z, 0.012);
  sh.along = was;
  return sh;
}
// A lever that stands up from its pivot, with a turned end.
export function stander(sh, [s, l, z], high, axis = "l", { paint = "iron", thick = 0.008, wide = 0.024, knob = "ball" } = {}) {
  const x = axis === "l" ? s : l, y = axis === "l" ? l : s, neck = high * (knob === "ball" ? 0.97 : 0.84);
  sh.cut(paint, axis, about(y, thick), [[x - wide, z], [x + wide, z], [x + wide * 0.5, z + neck], [x - wide * 0.5, z + neck]], { bevel: 0.003 });
  sh.turned("worn", axis === "l" ? [s, l - thick * 2, z] : [s - thick * 2, l, z], axis === "l" ? [s, l + thick * 2, z] : [s + thick * 2, l, z], [[0, wide * 0.6], [1, wide * 0.6]], 8, 1);
  if (knob === "ball") return sh.ball("brass", [s, l, z + high], 0.028, 10);
  // A handle of ash, driven into a ferrule.
  const foot = z + neck - 0.03, f = wide * 0.5 + 0.004;
  sh.turned("worn", [s, l, foot - 0.02], [s, l, foot + 0.018], [[0, f * 0.8], [0.15, f], [0.9, f], [1, f * 0.92]], 14, 1);
  return sh.turned("ash", [s, l, foot], [s, l, z + high], [[0, 0.016], [0.12, 0.019], [0.5, 0.024], [0.86, 0.021], [0.94, 0.025], [1, 0.014]], 14, 1);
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
    // Outside it is dull, inside it is polished dark by the pulleys. The edges fray and dry.
    const strips = wide > 0.17 ? [-1, -0.86, 0.86, 1] : [-1, 1];
    for (const way of both) for (let j = 1; j < strips.length; j++) {
      const [x, y] = [strips[j - 1], strips[j]], rim = strips.length > 2 && j !== 2;
      sh.shade = shade * (way < 0 ? 0.62 : 1) * (rim ? 1.28 : 1) * (0.96 + 0.05 * sin(i * 1.7));
      sh.quad("belt", at3(p, x, way * h), at3(q, x, way * h), at3(q, y, way * h), at3(p, y, way * h), dir(p, way), dir(q, way), dir(q, way), dir(p, way));
    }
    sh.shade = shade * 1.35;
    const edge = plane === "s" ? [0, 1, 0] : [1, 0, 0];
    for (const side of both) { const e = edge.map((x) => x * side); sh.quad("belt", at3(p, side, -h), at3(q, side, -h), at3(q, side, h), at3(p, side, h), e, e, e, e); }
  });
  const node = new T.Group(), mesh = f.put(sh, name, parent);
  mesh.parent.add(node);
  node.add(mesh);
  // The joints: the ends butted and laced with thongs of rawhide, and laps, cemented and sewn.
  const o = turn > 0 ? -1 : 1; // the outside, as the joint lies when it travels
  const marks = Array.from({ length: joints }, (_, i) => {
    const m = bench([0, 0, 0]), long = min(i ? 0.075 : 0.055, min(a[2], b[2]) * 0.4), t = h + 0.0016, spot = (x, y, z) => (plane === "s" ? [x, y, z] : [y, x, z]);
    const box = (paint, x, y, z) => (plane === "s" ? m.box(paint, x, y, z) : m.box(paint, y, x, z)), slip = (x, y, x2, y2, side, thin, z = side * t) => {
      const d = hypot(x2 - x, y2 - y), nx = (-(y2 - y) / d) * thin, ny = ((x2 - x) / d) * thin, up = z + side * 0.0022;
      m.face("rope", spot(x + nx, y + ny, up), spot(x2 + nx, y2 + ny, up), spot(x2 - nx, y2 - ny, up), spot(x - nx, y - ny, up));
      for (const k of both) m.face("rope", spot(x + nx * k, y + ny * k, up), spot(x2 + nx * k, y2 + ny * k, up), spot(x2 + nx * k * 1.2, y2 + ny * k * 1.2, side * h), spot(x + nx * k * 1.2, y + ny * k * 1.2, side * h));
    };
    m.along = plane;
    m.shade = shade * (i ? 0.8 + 0.12 * (i % 3) : 0.85);
    if (i) {
      // A lap: thin at both ends, with a row of stitches along each of them.
      for (const side of both) m.face("belt", ...[[-long, -w], [long, -w], [long, w], [-long, w]].map(([x, y]) => spot(x, y, side * t)));
      for (const x of both) for (const side of both) m.face("belt", ...[[long, -w, t], [long + 0.012, -w, h], [long + 0.012, w, h], [long, w, t]].map(([q, y, z]) => spot(x * q, y, side * z)));
      for (const y of both) m.face("belt", spot(-long, y * w * 1.002, -t), spot(long, y * w * 1.002, -t), spot(long, y * w * 1.002, t), spot(-long, y * w * 1.002, t));
      m.shade = 0.95;
      const n = max(4, Math.round(wide / 0.018));
      for (const x of both) for (let j = 0; j < n; j++) { const y = -w + ((j + 0.25) * wide) / n; m.face("rope", spot(x * long * 0.8 - 0.0013, y, o * (t + 0.0006)), spot(x * long * 0.8 + 0.0013, y, o * (t + 0.0006)), spot(x * long * 0.8 + 0.0013, y + (wide / n) * 0.55, o * (t + 0.0006)), spot(x * long * 0.8 - 0.0013, y + (wide / n) * 0.55, o * (t + 0.0006))); }
    } else {
      // The butt, with straight thongs inside and crossed ones outside.
      box("soot", [-0.0022, 0.0022], [-w * 1.001, w * 1.001], [-h - 0.0008, h + 0.0008]);
      m.shade = 1.1;
      const n = max(3, Math.round(wide / 0.034)), step = wide / n, x = long * 0.62;
      for (let j = 0; j < n; j++) {
        const y = -w + (j + 0.5) * step;
        slip(-x, y, x, y, -o, 0.0036, -o * h);
        slip(-x, y, x, j < n - 1 ? y + step * 0.96 : y, o, 0.0036, o * h);
        if (j) slip(-x, y, x, y - step * 0.96, o, 0.0036, o * (h + 0.0012));
        for (const e of both) m.face("soot", ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => spot(e * x + p * 0.0052, y + q * 0.0052, o * (h + 0.0005))));
      }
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
  for (const up of [0, thick]) sh.surface("belt", line.map((p) => both.map((side) => put([p[0], p[1] + up, p[2]], side))));
  for (const side of both) sh.surface("belt", line.map((p) => [0, thick].map((up) => put([p[0], p[1] + up, p[2]], side))));
  [sh.shade, sh.along] = was;
  return sh;
}
