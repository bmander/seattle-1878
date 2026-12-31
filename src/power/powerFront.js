import * as T from "three";
import { boilers, boiler as B } from "./powerPlan.js";
import { dial, lettering } from "../machinery/drawings.js";
import { about, bench, both, order, three } from "../mill/millParts.js";
import { arched, bar, disc, rect } from "../machinery/workshop.js";
// The iron front of a boiler, with its doors and all that a fireman reads and turns there:
// steam gauge, water column, feed valve, blow-off cock. The five are alike, cast from one
// pattern, so each shape is made once and set up five times. Points are [s, l from the
// middle of the boiler, z]. The form of the castings is ours, after fronts of about 1890.
const { PI, cos, sin, min, max, abs, hypot } = Math;
export const F = B.front, F0 = F - 0.05; // the face of the plate, and its back
export const HALF = 1.3, TOP = 2.96;
export const HINGE = 0.485; // the hinges of all doors lie so far from the middle
export const TUBES = { w: 0.72, z: [1.48, 2.71] };
export const GLASS = { s: F + 0.15, l: -B.glass.l, z: B.glass.z }, GAUGE = { s: F + 0.13, l: 0.98, z: 2.1, r: 0.15 };
export const FEED = { s: F + 0.2, l: 0.98, z: 1.36, drop: 1.22, main: 2.93 }, BLOW = { s: F + 0.15, l: -0.95, z: 0.56 };
export const dice = (i, k = 0) => abs(sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;

// What make draws around the origin, set down at a point and turned: yaw about the
// vertical, pitch lifts its east end, roll turns it about its own length.
export function placed(sh, at, { yaw = 0, pitch = 0, roll = 0 }, make) {
  const from = sh.count, m = new T.Matrix4().compose(three(at), new T.Quaternion().setFromEuler(new T.Euler(roll, yaw, pitch, "YZX")), new T.Vector3(1, 1, 1)), v = new T.Vector3(), home = three(sh.at);
  make(sh);
  for (let i = from; i < sh.count; i++) {
    v.fromArray(sh.pos, i * 3).add(home).applyMatrix4(m).sub(home).toArray(sh.pos, i * 3);
    v.fromArray(sh.normal, i * 4).transformDirection(m).multiplyScalar(32767);
    sh.normal.set([v.x, v.y, v.z], i * 4);
  }
  return sh;
}
// A ring of points moved in by d all round. It has to run against the clock.
export const shrink = (ring, d) => ring.map((p, i) => {
  const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], d0 = hypot(p[0] - a[0], p[1] - a[1]) || 1, d1 = hypot(b[0] - p[0], b[1] - p[1]) || 1;
  const n0 = [(p[1] - a[1]) / d0, (a[0] - p[0]) / d0], n1 = [(b[1] - p[1]) / d1, (p[0] - b[0]) / d1], k = d / max(0.4, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
  return [p[0] - (n0[0] + n1[0]) * k, p[1] - (n0[1] + n1[1]) * k];
});
const within = (ring, d) => (typeof ring === "function" ? ring(d) : d ? shrink(ring, d) : ring);
// A raised moulding along a ring on a face that looks along s, without a back.
export function bead(sh, paint, s, ring, wide, high, soft = 0.3) {
  const rows = [[0, 0], [wide * soft, high], [wide * (1 - soft), high], [wide, 0]].map(([d, h]) => [within(ring, d), s + h]), n = rows[0][0].length;
  for (let k = 1; k < 4; k++) rows[0][0].forEach((_, i) => { const j = (i + 1) % n, [a, x] = rows[k - 1], [b, y] = rows[k]; sh.face(paint, [x, ...a[i]], [x, ...a[j]], [y, ...b[j]], [y, ...b[i]]); });
  return sh;
}
// And a field that stands out from it with sloping edges.
export function boss(sh, paint, s, ring, high, slope = 0.012) {
  const low = within(ring, 0), top = within(ring, slope), mid = top.reduce((m, p) => [m[0] + p[0] / top.length, m[1] + p[1] / top.length], [0, 0]);
  low.forEach((_, i) => { const j = (i + 1) % low.length; sh.face(paint, [s, ...low[i]], [s, ...low[j]], [s + high, ...top[j]], [s + high, ...top[i]]).face(paint, [s + high, ...top[i]], [s + high, ...top[j]], [s + high, ...mid]); });
  return sh;
}
// A light hand wheel, as on valves of an inch or two. axis looks toward the hand.
export function smallWheel(sh, paint, at, axis, r, n = 4) {
  const [, u, v] = sh.frame([0, 0, 0], axis), p = (x, w, q) => at.map((a, i) => a + axis[i] * x + (u[i] * cos(w) + v[i] * sin(w)) * q);
  sh.ring(paint, at, axis, r, r * 0.12, 26, 7);
  for (let i = 0; i < n; i++) sh.rod(paint, p(-r * 0.1, (i * 2 * PI) / n, r * 0.12), p(0, (i * 2 * PI) / n, r * 0.95), r * 0.11, r * 0.075, 6, 0);
  return sh.turned(paint, p(-r * 0.28, 0, 0), p(r * 0.14, 0, 0), [[0, r * 0.14], [0.25, r * 0.23], [0.8, r * 0.23], [1, r * 0.15]], 10, 1).turned("worn", p(r * 0.14, 0, 0), p(r * 0.3, 0, 0), [[0, r * 0.14], [1, r * 0.11]], 6, 3);
}

// One shape set up for each boiler. each() gives five meshes, for what a hand takes hold of or
// what moves. all() gives one that draws itself so many times, for what stands still.
export function fives(f, kit) {
  const { group, metal } = kit, one = new T.Matrix4();
  return {
    each(sh, name, { shift = null, parent = group } = {}) {
      const at = sh.at, first = sh.mesh(metal, name);
      return boilers.map(({ n, l }, i) => {
        const mesh = i ? new T.Mesh(first.geometry, metal) : first, s = shift?.[i] ?? 0;
        mesh.name = name + n;
        mesh.position.set(at[0], at[2], -at[1] - l - s);
        mesh.userData.at = [at[0], at[1] + l + s, at[2]];
        parent.add(mesh);
        return mesh;
      });
    },
    all(sh, name, material = metal, places = null) {
      const first = sh.mesh(material, name), at = sh.at, spots = places ?? boilers.map(({ l }) => one.clone().makeTranslation(at[0], at[2], -at[1] - l)), mesh = new T.InstancedMesh(first.geometry, material, spots.length);
      spots.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.name = name;
      mesh.computeBoundingSphere();
      group.add(mesh);
      return mesh;
    },
    grabs(id, meshes, at, size, shift = null) { meshes.forEach((mesh, i) => f.grab(id + (i + 1), mesh, [at[0], at[1] + boilers[i].l + (shift?.[i] ?? 0), at[2]], size)); },
  };
}
// Rivets seen from a few steps off: four sides, shaded as if they were round.
export function rivets(sh, paint, points, out, r) {
  const [d, u, v] = sh.frame([0, 0, 0], out), to = (a, x, y, z) => a.map((q, i) => q + u[i] * x + v[i] * y + d[i] * z), o = [0, 0, 0], way = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => to(o, 0.75 * x, 0.75 * y, 0.66));
  for (const p of points) { const top = to(p, 0, 0, r * 0.75), foot = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, y]) => to(p, r * x, r * y, 0)); for (let i = 0; i < 4; i++) sh.tri(paint, foot[i], foot[(i + 1) % 4], top, way[i], way[(i + 1) % 4], d); }
  return sh;
}
// A small globe valve in a pipe along way, its spindle along axis up to reach.
export function globeAt(c, at, way, axis, r, reach) {
  const p = (u, x) => at.map((a, i) => a + u[i] * x);
  c.turned("bronze", p(way, -r * 2.4), p(way, r * 2.4), [[0, r * 1.6], [0.15, r * 1.6], [0.2, r * 1.15], [0.36, r * 1.7], [0.64, r * 1.7], [0.8, r * 1.15], [0.85, r * 1.6], [1, r * 1.6]], 12, 1).turned("bronze", at, p(axis, r * 3.2), [[0, r * 1.1], [0.45, r * 1.1], [0.46, r * 1.45], [0.6, r * 1.45], [0.62, r * 0.85], [1, r * 0.6]], 10, 3);
  return c.rod("steel", p(axis, r * 3), p(axis, reach), r * 0.26, r * 0.26, 7);
}
// Where a leaf hangs: side -1 south, +1 north (its mirror image), open so far in radians.
const turn = new T.Quaternion(), upright = new T.Vector3(0, 1, 0), spot = new T.Vector3(), flip = new T.Vector3();
export const hung = (m, s, l, z, side, open) => m.compose(spot.set(s, z, -l), turn.setFromAxisAngle(upright, side < 0 ? -open : open), flip.set(1, 1, side < 0 ? 1 : -1));

export function fronts(kit, f, { each, all, grabs }) {
  const [g0, g1] = [0.74, 1.16], E = [1, 0, 0], mouth = rect(-0.46, 0.46, g0, g1), pit = rect(-0.46, 0.46, 0.17, 0.53), round = (d) => arched(-TUBES.w + d, TUBES.w - d, TUBES.z[0] + d, TUBES.z[1] - d, TUBES.w - d - 0.01, 20);
  // --- The plate, and what makes a front of it from afar. ---
  let b = bench([0, 0, 0], 4);
  b.cut("cast", "s", [F0, F], rect(-HALF, HALF, 0, TOP), { holes: [mouth, pit, round(0)], bevel: 0.006 });
  b.block("cast", [F - 0.002, F + 0.06], [-HALF, HALF], [2.86, 2.94], 0.014).block("cast", [F - 0.002, F + 0.035], [-HALF, HALF], [2.815, 2.862], 0.01);
  b.block("cast", [F - 0.002, F + 0.03], [-HALF, HALF], [0, 0.1], 0.01);
  b.cut("cast", "s", [F - 0.001, F + 0.03], rect(-0.575, 0.575, g0 - 0.085, g1 + 0.065, 0.03), { holes: [mouth], bevel: 0.008 });
  // The dead plate runs out through the mouth and ends in a shelf.
  b.block("cast", [F, F + 0.13], [-0.52, 0.52], [0.625, 0.65], 0.007);
  // Behind the upper doors: the smoke box, with the ends of the tubes.
  b.shade = 0.8;
  b.box("soot", [71.72, 71.73], [-0.8, 0.8], [1.3, 2.8]);
  for (const w of both) b.box("soot", [71.72, F0], order(w * 0.78, w * 0.8), [1.3, 2.8]);
  b.box("soot", [71.72, F0], [-0.8, 0.8], [1.3, 1.33]);
  b.shade = 1;
  all(b, "fronts");

  // --- The front in detail. ---
  f.jobs.push(() => {
    const c = bench([0, 0, 0], 4), strip = (l, z, d = 0.02, e = 0.006, paint = "cast") => c.block(paint, [F - 0.001, F + d], l, z, e);
    const panel = (ring) => { bead(c, "cast", F, ring, 0.024, 0.016); boss(c, "cast", F, (d) => within(ring, 0.044 + d), 0.011); };
    bead(c, "cast", F, round(-0.055), 0.05, 0.028, 0.2);
    bead(c, "cast", F, rect(-0.52, 0.52, 0.115, 0.585), 0.04, 0.016);
    for (const w of both) {
      panel(rect(...order(w * 0.64, w * 1.04), 0.17, 0.6)); panel(rect(...order(w * 0.64, w * 1.04), 0.68, 1.2)); panel(rect(...order(w * 0.82, w * 1.04), 1.5, 2.74));
      // A pilaster at the outer edge, with plinth, reeds and capital.
      const l = w * 1.18;
      strip(about(l, 0.085), [0.1, 2.82], 0.022);
      for (const d of [-0.045, -0.015, 0.015, 0.045]) c.rod("cast", [F + 0.018, l + d, 0.38], [F + 0.018, l + d, 2.6], 0.0125, 0.0125, 6, 0);
      for (const [z0, z1, d, x] of [[0.1, 0.3, 0.045, 0.1], [0.3, 0.33, 0.036, 0.094], [2.64, 2.665, 0.034, 0.092], [2.7, 2.735, 0.042, 0.096], [2.735, 2.82, 0.052, 0.104]]) strip(about(l, x), [z0, z1], d, 0.008);
      // Long bolts hold the plate to the brickwork.
      for (const z of [0.44, 1.33, 2.0, 2.52]) c.studs("worn", [[F, w * 1.283, z]], E, 0.015, 0.9);
      c.studs("worn", [0.7, 0.95, 1.2].map((z) => [F + 0.03, w * 0.552, z]), E, 0.013, 0.8);
      // Scrolls under the shelf.
      c.cut("cast", "l", about(w * 0.42, 0.011), [[F, 0.626], [F, 0.545], [F + 0.02, 0.542], [F + 0.03, 0.57], [F + 0.075, 0.595], [F + 0.115, 0.61], [F + 0.12, 0.626]], { bevel: 0.003 });
    }
    // The frieze between the doors, where the letters stand.
    strip([-0.64, 0.64], [1.255, 1.27], 0.024, 0.006); strip([-0.64, 0.64], [1.415, 1.43], 0.03, 0.007);
    c.cut("brass", "s", [F, F + 0.012], disc(0, 1.342, 0.066, 28), { bevel: 0.004 });
    // Dentils below the cornice.
    for (let x = -1.05; x < 1.06; x += 0.07) c.box("cast", [F, F + 0.018], about(x, 0.018), [2.775, 2.812]);
    // Lugs and pins of the hinges.
    for (const w of both) {
      const pin = [F + 0.05, w * HINGE];
      for (const [z0, z1] of [[g0 - 0.02, g1 + 0.02], [0.16, 0.54], [1.55, 2.25]]) {
        const lean = z0 > 1.4 ? w * TUBES.w + w * 0.03 : pin[1], s = z0 > 1.4 || z0 < 0.2 ? F + 0.03 : pin[0];
        for (const z of [z0 + 0.075, z1 - 0.075]) for (const k of both) c.block("cast", [F, s + 0.014], about(lean, 0.014), about(z + k * 0.042, 0.01), 0.004);
        for (const z of z0 > 1.4 ? [z0 + 0.075, z1 - 0.075] : [(z0 + z1) / 2]) c.rod("worn", [s, lean, z0 > 1.4 ? z - 0.07 : z0], [s, lean, z0 > 1.4 ? z + 0.07 : z1], 0.008, 0.008, 7);
      }
    }
    f.fine.push(all(c, "frontWork"));
  });
  // Cast letters in the frieze, and the number on a plate of brass between them.
  const plates = [["STEAM", -0.36], ["BOILER", 0.36]].map(([word, l]) => [lettering(word, 320, 80, { ink: "#8d8478", shade: "#120f0d", size: 0.86 }), l, 0.5, 0.125]);
  for (const [texture, l, w, h] of plates) {
    const first = kit.label(texture, [F + 0.004, boilers[0].l + l, 1.342], [0, 1, 0], [0, 0, 1], w, h);
    for (const { l: to } of boilers.slice(1)) { const twin = first.clone(); twin.position.z = boilers[0].l - to; kit.group.add(twin); }
  }
  for (const { n, l } of boilers) kit.label(lettering(String(n), 96, 96, { ink: "#1d1510", ground: "#b98d3c", size: 0.72, round: true }), [F + 0.0125, l, 1.342], [0, 1, 0], [0, 0, 1], 0.122, 0.122);

  // --- Doors. Each leaf is drawn from its hinge at 0 toward +l, and its twin is the mirror
  // image. The fire doors open together, as they are linked. ---
  const leafAt = (z) => bench([0, 0, z], 4);
  b = leafAt(0);
  const slab = rect(0.008, HINGE - 0.002, g0 - 0.02, g1 + 0.02, 0.02), mid = [0.27, (g0 + g1) / 2];
  b.shade = 1.15;
  b.cut("cast", "s", [-0.012, 0.01], slab, { bevel: 0.005 }); bead(b, "cast", 0.01, shrink(slab, 0.008), 0.022, 0.01);
  // Slides for the air over the fire: a disc with slots that turns on another.
  b.turned("cast", [0.009, ...mid], [0.02, ...mid], [[0, 0.098], [0.5, 0.098], [1, 0.09], [1, 0]], 24).turned("soot", [0.02, ...mid], [0.021, ...mid], [[0, 0.08], [1, 0.08], [1, 0]], 18);
  b.cut("cast", "s", [0.022, 0.029], disc(...mid, 0.082, 20), { holes: Array.from({ length: 5 }, (_, i) => [[0.032, -0.24], [0.07, -0.24], [0.074, 0], [0.07, 0.24], [0.032, 0.24]].map(([r, w]) => [mid[0] + r * cos((i * 2 * PI) / 5 + w), mid[1] + r * sin((i * 2 * PI) / 5 + w)])) });
  b.turned("worn", [0.028, ...mid], [0.042, ...mid], [[0, 0.018], [0.6, 0.016], [1, 0.009], [1, 0]], 10).rod("worn", [0.028, mid[0] + 0.05, mid[1] + 0.05], [0.055, mid[0] + 0.05, mid[1] + 0.05], 0.007, 0.009, 7, 3);
  b.shade = 1;
  for (const z of [g0 + 0.055, g1 - 0.055]) {
    b.cut("iron", "s", [0.008, 0.024], [[0, z - 0.02], [0.13, z - 0.013], [0.155, z - 0.02], [0.185, z], [0.155, z + 0.02], [0.13, z + 0.013], [0, z + 0.02]], { bevel: 0.003 }).turned("iron", [0, 0, z - 0.03], [0, 0, z + 0.03], [[0, 0.009], [0, 0.019], [1, 0.019], [1, 0.009]], 10).studs("worn", [0.05, 0.11].map((l) => [0.024, l, z]), E, 0.01, 0.8);
  }
  // The latch, and a coil of wire for a handle that stays cool.
  b.cut("worn", "s", [0.014, 0.026], bar([0.36, mid[1] - 0.03], [HINGE + 0.012, mid[1] - 0.012], 0.012, 0.009, 5), { bevel: 0.002 }).studs("worn", [[0.026, 0.37, mid[1] - 0.03]], E, 0.012, 0.9);
  b.pipe("worn", [[0.008, 0.425, mid[1] + 0.13], [0.075, 0.425, mid[1] + 0.13], [0.075, 0.425, mid[1] - 0.09], [0.008, 0.425, mid[1] - 0.09]], 0.0065, { bend: 0.022, n: 6 });
  b.pipe("steel", Array.from({ length: 5 * 8 + 1 }, (_, i) => { const a = (i * 2 * PI) / 5; return [0.075 + 0.012 * cos(a), 0.425 + 0.012 * sin(a), mid[1] + 0.085 - (0.13 * i) / 40]; }), 0.0036, { bend: 0, n: 4 });
  // Behind it a plate full of holes takes the heat, a hand's breadth off.
  b.shade = 0.4;
  b.cut("rust", "s", [-0.075, -0.066], rect(0.045, HINGE - 0.025, g0 + 0.025, g1 - 0.025, 0.02), { holes: Array.from({ length: 12 }, (_, i) => disc(0.1 + (i % 4) * 0.105, g0 + 0.1 + Math.floor(i / 4) * 0.11, 0.013, 6)) });
  for (const l of [0.09, HINGE - 0.07]) for (const z of [g0 + 0.055, g1 - 0.055]) b.rod("rust", [-0.075, l, z], [-0.01, l, z], 0.01, 0.01, 6, 2);
  b.shade = 1;
  const leaf = b.mesh(kit.metal, "fireDoor").geometry, m = new T.Matrix4(), pin = F + 0.05;
  const doors = boilers.map(({ n, l }) => {
    const mesh = new T.InstancedMesh(leaf, kit.metal, 2);
    mesh.name = "fireDoor" + n;
    mesh.position.set(0, 0, -l);
    mesh.userData.at = [0, l, 0];
    mesh.boundingSphere = new T.Sphere(new T.Vector3(F + 0.2, 0.95, 0), 1.2);
    kit.group.add(mesh);
    return mesh;
  });
  grabs("door", doors, [F + 0.07, 0, (g0 + g1) / 2], [0.14, 1.06, 0.48]);
  // Its two leaves are the same thing to the hand, wherever they hang.
  const wings = doors.map((mesh, i) => both.map((side) => {
    const wing = f.grab("door" + (i + 1), mesh, [0, boilers[i].l + HINGE / 2, (g0 + g1) / 2], [0.12, HINGE, g1 - g0 + 0.04]), rest = wing.position.clone();
    wing.matrixAutoUpdate = false;
    return (m) => { wing.matrix.copy(m).multiply(shift.makeTranslation(rest.x, rest.y, rest.z)); wing.matrixWorldNeedsUpdate = true; };
  }));

  // Doors of the ash pit, with slots for the air. One leaf stands ajar.
  b = leafAt(0);
  const low = rect(0.008, HINGE - 0.003, 0.15, 0.55, 0.015);
  b.shade = 1.1;
  b.cut("cast", "s", [-0.008, 0.008], low, { holes: Array.from({ length: 6 }, (_, i) => rect(0.085 + i * 0.058, 0.113 + i * 0.058, 0.2, 0.33)), bevel: 0.003 }); bead(b, "cast", 0.008, rect(0.06, 0.44, 0.37, 0.52), 0.014, 0.007); bead(b, "cast", 0.008, shrink(low, 0.006), 0.016, 0.007);
  b.shade = 1;
  for (const z of [0.235, 0.465]) b.block("iron", [0.006, 0.016], [0, 0.1], about(z, 0.013), 0.003).rod("iron", [0, 0, z - 0.028], [0, 0, z + 0.028], 0.014, 0.014, 8);
  b.turned("worn", [0.008, 0.43, 0.35], [0.05, 0.43, 0.35], [[0, 0.012], [0.15, 0.007], [0.55, 0.007], [0.7, 0.014], [0.9, 0.013], [1, 0.005], [1, 0]], 9);
  const ajar = boilers.flatMap(({ n, l }) => both.map((side) => hung(new T.Matrix4(), F + 0.03, l + side * HINGE, 0, side, side > 0 ? 0.35 + 0.35 * dice(n) : n % 2 ? 0 : 0.12)));
  all(b, "ashDoors", kit.metal, ajar);

  // The doors before the tubes, two leaves in a round arch, with strap hinges and buckles.
  b = leafAt(0);
  const wide = TUBES.w + 0.035, up = TUBES.z[1] - TUBES.w - 0.01, wing = (d) => { const q = wide - d, x = 0.004 + d; return [[x, TUBES.z[0] - 0.03 + d], [q, TUBES.z[0] - 0.03 + d], ...Array.from({ length: 10 }, (_, i) => { const a = (Math.acos(x / q) * i) / 9; return [q * cos(a), up + q * sin(a)]; })].map(([y, z]) => [wide - y, z]).reverse(); };
  b.shade = 1.2;
  b.cut("cast", "s", [-0.016, 0.004], wing(0), { bevel: 0.004 }); bead(b, "cast", 0.004, (d) => wing(0.008 + d), 0.026, 0.01); bead(b, "cast", 0.004, (d) => wing(0.09 + d), 0.014, 0.008); boss(b, "cast", 0.004, (d) => wing(0.12 + d), 0.007);
  b.shade = 1;
  for (const z of [1.625, 2.175]) {
    b.cut("iron", "s", [0.008, 0.021], [[-0.005, z - 0.024], [0.45, z - 0.012], [0.47, z - 0.026], [0.52, z], [0.47, z + 0.026], [0.45, z + 0.012], [-0.005, z + 0.024]], { bevel: 0.004 }).studs("worn", [0.08, 0.2, 0.32, 0.43].map((l) => [0.02, l, z]), E, 0.011, 0.75).rod("iron", [0, -0.005, z - 0.028], [0, -0.005, z + 0.028], 0.017, 0.017, 9);
  }
  // A buckle over the joint, and a ring to pull by.
  for (const z of [1.53, 1.9, 2.42]) b.cut("worn", "s", [0.016, 0.028], bar([wide - 0.075, z], [wide + 0.035, z + 0.012], 0.014, 0.01, 5), { bevel: 0.003 }).turned("worn", [0.01, wide - 0.07, z], [0.045, wide - 0.07, z], [[0, 0.012], [0.5, 0.012], [1, 0.007], [1, 0]], 7);
  b.turned("worn", [0.01, wide - 0.13, 1.8], [0.022, wide - 0.13, 1.8], [[0, 0.02], [1, 0.012], [1, 0]], 9).ring("worn", [0.028, wide - 0.13, 1.772], E, 0.028, 0.0045, 14, 5);
  const lids = boilers.flatMap(({ l }) => both.map((side) => hung(new T.Matrix4(), F + 0.03, l + side * wide, 0, side, 0))), tubeDoors = all(b, "tubeDoors", kit.metal, lids);

  // --- Pipes and mounts that stand still. ---
  const { s: gs, l: gl, z: gz } = GLASS, col = gl - 0.105, cs = gs - 0.03;
  f.jobs.push(() => {
    const c = bench([0, 0, 0], 5);
    // Water column between its flanges.
    c.turned("cast", [cs, col, gz - 0.28], [cs, col, gz + 0.28], [[0, 0.02], [0.02, 0.03], [0.07, 0.03], [0.07, 0.056], [0.13, 0.056], [0.13, 0.042], [0.87, 0.042], [0.87, 0.056], [0.93, 0.056], [0.93, 0.03], [0.98, 0.03], [1, 0.02]], 18, 1);
    for (const [z, k] of [[gz - 0.207, 1], [gz + 0.207, -1]]) c.circle("worn", [cs, col, z], [0, 0, k], 0.0475, 6, 0.0065);
    for (const z of [gz - 0.11, gz + 0.11]) c.cut("cast", "z", about(z, 0.011), [[F - 0.002, col - 0.035], [cs, col - 0.024], [cs, col + 0.024], [F - 0.002, col + 0.035]], { bevel: 0.003 });
    // To the water below and the steam above.
    c.pipe("copper", [[F - 0.02, col, gz - 0.4], [cs, col, gz - 0.4], [cs, col, gz - 0.27]], 0.017, { bend: 0.05, n: 10 }).pipe("copper", [[F - 0.02, col, gz + 0.64], [cs, col, gz + 0.64], [cs, col, gz + 0.27]], 0.017, { bend: 0.06, n: 10 });
    for (const z of [gz - 0.4, gz + 0.64]) c.turned("brass", [F, col, z], [F + 0.02, col, z], [[0, 0.034], [0.7, 0.034], [0.8, 0.026], [1, 0.026], [1, 0]], 6);
    globeAt(c, [cs, col, gz + 0.43], [0, 0, 1], E, 0.014, 0.085); smallWheel(c, "cast", [cs + 0.085, col, gz + 0.43], E, 0.036);
    c.box("cream", [gs - 0.053, gs - 0.05], about(gl, 0.021), about(gz, 0.158));
    // A tin pan catches what drips, and a pipe leads it down.
    c.shade = 1.3;
    c.box("iron", [F + 0.06, gs + 0.05], [col - 0.17, gl + 0.05], [gz - 0.352, gz - 0.348]).cut("iron", "z", [gz - 0.35, gz - 0.31], rect(F + 0.06, gs + 0.05, col - 0.17, gl + 0.05), { holes: [rect(F + 0.064, gs + 0.046, col - 0.166, gl + 0.046)] });
    c.shade = 1;
    c.pipe("iron", [[gs - 0.03, gl + 0.02, gz - 0.35], [gs - 0.03, gl + 0.02, gz - 0.44], [F + 0.03, gl + 0.12, gz - 0.52], [F + 0.03, gl + 0.12, 0.01]], 0.011, { bend: 0.05, n: 7 });
    // The gauge stands on three studs. Its siphon takes a turn, so that water stands in it.
    const { s: ps, l: pl, z: pz } = GAUGE;
    c.cut("cast", "s", [F, F + 0.014], disc(pl, pz, 0.13, 22), { bevel: 0.004 });
    for (let i = 0; i < 3; i++) { const a = PI / 2 + (i * 2 * PI) / 3; c.rod("cast", [F, pl + 0.1 * cos(a), pz + 0.1 * sin(a)], [ps - 0.05, pl + 0.1 * cos(a), pz + 0.1 * sin(a)], 0.011, 0.011, 7, 0); }
    const y = [ps - 0.05, pl, pz - 0.27], coil = Array.from({ length: 13 }, (_, i) => { const a = PI / 2 + (i * 2 * PI) / 12; return [y[0] + 0.02 - 0.003 * i, y[1] + 0.036 * cos(a), y[2] + 0.036 * sin(a)]; });
    c.pipe("copper", [[y[0] + 0.02, pl, pz - 0.15], ...coil, [y[0] - 0.02, pl, y[2] - 0.05], [y[0] - 0.02, pl, y[2] - 0.1], [F - 0.01, pl, y[2] - 0.1]], 0.0075, { bend: 0.016, n: 6 }).turned("brass", [F, pl, y[2] - 0.1], [F + 0.016, pl, y[2] - 0.1], [[0, 0.02], [1, 0.02], [1, 0]], 6);
    // The feed comes down from its main, through a check valve and the feed valve.
    const { s: fs, l: fl, z: fz, drop, main } = FEED;
    c.pipe("iron", [[fs, drop, main], [fs, drop, fz], [fs, 0.8, fz], [F - 0.02, 0.8, fz]], 0.024, { bend: 0.06, n: 12 });
    c.turned("cast", [F, 0.8, fz], [F + 0.02, 0.8, fz], [[0, 0.055], [0.7, 0.055], [1, 0.045], [1, 0]], 16).turned("cast", [fs, drop, main - 0.07], [fs, drop, main + 0.045], [[0, 0.036], [0.3, 0.04], [0.32, 0.05], [1, 0.05], [1, 0]], 12);
    c.turned("bronze", [fs, drop, 1.72], [fs, drop, 1.96], [[0, 0.028], [0.02, 0.042], [0.14, 0.042], [0.16, 0.032], [0.3, 0.04], [0.45, 0.056], [0.66, 0.056], [0.8, 0.04], [0.84, 0.032], [0.86, 0.042], [0.98, 0.042], [1, 0.028]], 16).turned("bronze", [fs, drop, 1.85], [fs + 0.095, drop, 1.85], [[0, 0.036], [0.55, 0.036], [0.57, 0.045], [0.82, 0.045], [0.84, 0.024], [1, 0.022], [1, 0]], 8);
    c.block("iron", [F, fs + 0.02], about(drop, 0.035), about(2.3, 0.008), 0.003).ring("iron", [fs, drop, 2.3], [0, 0, 1], 0.03, 0.007, 14, 5);
    globeAt(c, [fs, fl, fz], [0, 1, 0], E, 0.026, 0.13);
    // The blow-off comes from the back of the drum under the floor, up through its cock and down again.
    const { s: bs, l: bl, z: bz } = BLOW;
    c.pipe("iron", [[bs, bl - 0.13, 0], [bs, bl - 0.13, bz], [bs, bl + 0.13, bz], [bs, bl + 0.13, 0]], 0.03, { bend: 0.07, n: 12 });
    for (const k of both) c.turned("cast", [bs, bl + k * 0.13, 0.012], [bs, bl + k * 0.13, 0.034], [[0, 0.075], [0.7, 0.075], [1, 0.05], [1, 0]], 14).turned("cast", [bs, bl + k * 0.07, bz], [bs, bl + k * 0.045, bz], [[0, 0.04], [0, 0.056], [1, 0.056]], 14);
    c.turned("bronze", [bs, bl - 0.05, bz], [bs, bl + 0.05, bz], [[0, 0.04], [0.5, 0.052], [1, 0.04]], 16, 1).turned("bronze", [bs - 0.06, bl, bz], [bs + 0.07, bl, bz], [[0, 0.03], [0.1, 0.04], [0.75, 0.05], [0.78, 0.058], [0.95, 0.058], [1, 0.03], [1, 0]], 14, 2);
    c.circle("worn", [bs + 0.065, bl, bz], E, 0.045, 4, 0.007);
    f.fine.push(all(c, "frontPipes"));
  });
  // --- What the fireman takes hold of. ---
  // Gauge, with its needle.
  const { s: ps, l: pl, z: pz, r: G } = GAUGE;
  b = bench([ps, pl, pz], 5);
  b.turned("brass", [ps - 0.06, pl, pz], [ps + 0.018, pl, pz], [[0, 0], [0, G * 0.9], [0.2, G + 0.008], [0.8, G + 0.01], [0.88, G + 0.024], [1, G + 0.018], [1, G - 0.002], [0.84, G - 0.004]], 36).turned("brass", [ps - 0.03, pl, pz - G - 0.03], [ps - 0.03, pl, pz - G + 0.01], [[0, 0.011], [0.4, 0.013], [0.45, 0.02], [1, 0.02]], 8, 1);
  grabs("gauge", each(b, "gaugeCase"), [ps, pl, pz], [0.12, 0.36, 0.36]);
  const face = kit.label(dial(B.psi), [ps + 0.006, pl + boilers[0].l, pz], [0, 1, 0], [0, 0, 1], 2 * G, 2 * G);
  for (const { l } of boilers.slice(1)) { const twin = face.clone(); twin.position.z = boilers[0].l - l; kit.group.add(twin); }
  b = bench([0, 0, 0], 6);
  b.cut("soot", "s", [0, 0.002], [[-0.007, -0.05], [0.007, -0.05], [0.0035, G * 0.5], [0.011, G * 0.57], [0, G * 0.8], [-0.011, G * 0.57], [-0.0035, G * 0.5]]).turned("soot", [-0.005, 0, 0], [0.006, 0, 0], [[0, 0.012], [1, 0.009]], 10, 3);
  const hands = all(b, "gaugeHands");
  hands.boundingSphere = new T.Sphere(new T.Vector3(ps, pz, 0), 9);
  // Water glass with its cocks and guards.
  b = bench([gs, gl, gz], 5);
  for (const w of both) {
    const z = gz + w * 0.19;
    b.turned("brass", [cs, col + 0.03, z], [cs, gl + 0.016, z], [[0, 0.026], [0.2, 0.026], [0.26, 0.014], [0.6, 0.014], [0.66, 0.022], [1, 0.02]], 10, 3).turned("brass", [cs, gl, z - 0.036], [cs, gl, z + 0.036], [[0, 0.014], [0.3, 0.021], [0.7, 0.021], [1, 0.014]], 6, 1);
    b.turned("brass", [cs, gl - 0.034, z], [gs + 0.004, gl - 0.034, z], [[0, 0.012], [0.7, 0.012], [0.75, 0.008], [1, 0.008], [1, 0]], 8).block("walnut", [gs + 0.002, gs + 0.012], about(gl - 0.034, 0.007), about(z, 0.026), 0.003);
    if (w > 0) for (const [s, x] of [[0.004, -0.02], [0.004, 0.02]]) b.rod("brass", [gs + s, gl + x, gz - 0.19], [gs + s, gl + x, gz + 0.19], 0.0032, 0.0032, 5);
    b.cut("brass", "z", about(z - w * 0.03, 0.0025), disc(gs - 0.02, gl, 0.032, 14), { holes: [disc(cs, gl, 0.0185, 8)] });
  }
  grabs("glass", each(b, "glassMounts"), [gs, gl, gz], [0.12, 0.13, 0.44]);
  b = bench([gs, col, gz], 5);
  for (const j of [0, 1, 2]) {
    const z = gz - 0.13 + 0.13 * j, l = col - 0.045;
    b.turned("brass", [cs, l, z], [cs, l - 0.09, z], [[0, 0.018], [0.15, 0.018], [0.22, 0.011], [0.6, 0.011], [0.66, 0.018], [0.95, 0.018], [1, 0.01]], 9, 3).pipe("brass", [[cs, l - 0.07, z], [gs + 0.005, l - 0.075, z], [gs + 0.02, l - 0.075, z - 0.035]], 0.0075, { bend: 0.02, n: 6 });
    b.rod("bright", [cs, l - 0.085, z], [cs, l - 0.102, z], 0.006, 0.006, 6).turned("walnut", [cs, l - 0.1, z], [cs, l - 0.135, z], [[0, 0.008], [0.12, 0.016], [0.35, 0.02], [0.7, 0.0195], [0.9, 0.014], [1, 0.006], [1, 0]], 10);
  }
  grabs("tryCocks", each(b, "gaugeCocks"), [gs, col - 0.115, gz], [0.12, 0.15, 0.42]);
  b = bench([0, 0, 0], 6);
  b.rod("water", [0, 0, 0], [0, 0, 0.31], 0.0095, 0.0095, 10);
  const waters = all(b, "water");
  waters.boundingSphere = new T.Sphere(new T.Vector3(gs, gz, 0), 9);
  f.jobs.push(() => { const c = bench([0, 0, 0]); c.rod("white", [cs, gl, gz - 0.17], [cs, gl, gz + 0.17], 0.0135, 0.0135, 12, 0); const tube = all(c, "glassTubes", kit.glass); tube.renderOrder = 1; f.fine.push(tube); });
  // Wheel of the feed valve, lever of the blow-off cock.
  const wheelAt = [FEED.s + 0.135, FEED.l, FEED.z];
  b = bench(wheelAt, 6);
  smallWheel(b, "castRed", wheelAt, E, 0.078);
  const feed = each(b, "feedWheel");
  grabs("feed", feed, wheelAt, [0.14, 0.24, 0.22]);
  const plug = [BLOW.s + 0.08, BLOW.l, BLOW.z];
  b = bench(plug, 6);
  b.cut("worn", "s", about(plug[0], 0.007), bar([plug[1], plug[2]], [plug[1], plug[2] + 0.24], 0.022, 0.011, 6), { bevel: 0.002 }).turned("worn", [plug[0] - 0.012, plug[1], plug[2]], [plug[0] + 0.02, plug[1], plug[2]], [[0, 0.016], [1, 0.014], [1, 0]], 4).turned("ash", [plug[0], plug[1], plug[2] + 0.22], [plug[0], plug[1], plug[2] + 0.37], [[0, 0.011], [0.12, 0.016], [0.5, 0.019], [0.85, 0.016], [1, 0.007]], 10, 1);
  const blow = each(b, "blowLever");
  grabs("blow", blow, [plug[0], plug[1], plug[2] + 0.17], [0.14, 0.2, 0.46]);

  const last = boilers.map(() => ({ door: -9, press: -9, water: -9, broke: null }));
  return {
    // Everything of boiler i, from the state of the simulation. shown is the pressure as radians.
    show(i, { door, feed: opened, blowing, turn: hand, level, broke }, ease) {
      const was = last[i], l = boilers[i].l;
      if (abs(was.door - door) > 1e-4 || was.broke !== broke) {
        for (const side of both) {
          hung(m, pin, side * HINGE, 0, side, broke ? (side < 0 ? 2.3 : 1.25) : door * 1.95);
          // One hinge gave way, and the leaf hangs askew.
          if (broke && side > 0) m.multiply(lame);
          doors[i].setMatrixAt(side < 0 ? 0 : 1, m);
          wings[i][side < 0 ? 0 : 1](m);
        }
        doors[i].instanceMatrix.needsUpdate = true;
        was.door = door;
      }
      if (was.broke !== broke) {
        both.forEach((side, k) => { hung(m, F + 0.03, l + side * wide, 0, side, broke ? (side < 0 ? 1.9 : 0) : 0); if (broke && side > 0) m.copy(fallen).premultiply(shift.makeTranslation(0, 0, -l)); tubeDoors.setMatrixAt(i * 2 + k, m); });
        tubeDoors.instanceMatrix.needsUpdate = true;
        was.broke = broke;
      }
      if (abs(was.press - hand) > 1e-4) { m.makeRotationX(-hand).setPosition(ps + 0.012, pz, -(pl + l)); hands.setMatrixAt(i, m); hands.instanceMatrix.needsUpdate = true; was.press = hand; }
      if (abs(was.water - level) > 1e-4) { m.makeScale(1, max(0.002, level), 1).setPosition(cs, gz - 0.155, -(gl + l)); waters.setMatrixAt(i, m); waters.instanceMatrix.needsUpdate = true; was.water = level; }
      feed[i].rotation.x += (opened * 12 - feed[i].rotation.x) * ease;
      blow[i].rotation.x += (blowing * 1.5 - blow[i].rotation.x) * ease;
    },
  };
}
const shift = new T.Matrix4(), lame = new T.Matrix4().makeRotationX(0.1);
// The leaf that was torn off lies on the plates, its face down.
const fallen = new T.Matrix4().compose(new T.Vector3(F + 2.45, 0.05, -0.75), new T.Quaternion().setFromEuler(new T.Euler(0, 0.5, PI / 2 + 0.03, "YZX")), new T.Vector3(1, 1, 1));

// --- Bricks. Joints of old brickwork are not straight any more.
const sunk = (a, up) => (0.01 * sin(a * 1.3 + 0.7) + 0.005 * sin(a * 3.3)) * sin(PI * min(1, max(0, up)));
const bloom = (a, up) => sin(a * 1.7 + 1.1) * sin(a * 0.9 + up * 5) + 0.6 * sin(a * 5.1 + up * 13) + 0.9 - up * 4.2;
const smoky = (a, up) => up * 3.2 - 3.0 + 0.35 * sin(a * 2.7) + 0.25 * sin(a * 7.1 + up * 11);
// A wall across an axis ("s" or "l") at x, that looks way. Stretchers with a row of headers
// now and then. Only the edges of each brick are drawn that one sees from the
// floor, and plain walls are for where nobody comes close.
export function bricks(sh, axis, x, way, [a0, a1], [z0, z1], keep = () => true, sooty = 0, plain = false) {
  const long = 0.212, high = 0.066, gap = 0.012, tall = z1 - z0, rows = max(1, Math.floor(tall / (high + gap) + 0.3)), n = axis === "s" ? [way, 0, 0] : [0, way, 0], e = 0.005, was = sh.shade;
  const p = (a, z, out) => (axis === "s" ? [x + way * out, a, z] : [a, x + way * out, z]);
  sh.shade = 0.6;
  sh.face("mortar", p(a0, z0, 0), p(a1, z0, 0), p(a1, z1, 0), p(a0, z1, 0));
  for (let j = 0; j < rows; j++) {
    const header = j % 6 === 5, w = header ? long / 2 - 0.004 : long, z = z0 + 0.006 + (j * tall) / rows, top = min(z1, z + min(high, tall / rows - gap)), up = (j + 0.5) / rows;
    for (let a = a0 - (j % 2 ? w / 2 : 0); a < a1 - 0.02; a += w + gap) {
      const from = max(a0 + 0.004, a), to = min(a1 - 0.004, a + w), mid = (from + to) / 2;
      if (to - from < 0.03 || !keep(mid, z + high / 2)) continue;
      // Most are red, some were burnt dark, a few are pale and soft.
      const q = dice(a, z), d = sunk(mid, up), d0 = z + d, d1 = top + d, out = 0.004 + 0.006 * ((q * 7.3) % 1), shade = q > 0.94 ? 1.35 : q < 0.1 ? 0.45 : 0.7 + 0.5 * q;
      const paint = bloom(mid, up) > 0.95 ? "mortar" : smoky(mid, up) + sooty > 0.1 ? "soot" : "brick";
      sh.shade = paint === "mortar" ? 0.72 : paint === "soot" ? 1.7 : shade;
      const A = p(from + e, d0 + e, out), C = p(to - e, d0 + e, out), D = p(to - e, d1 - e, out), G = p(from + e, d1 - e, out);
      sh.tri(paint, A, C, D, n);
      sh.tri(paint, A, D, G, n);
      if (plain) continue;
      sh.shade *= 0.85;
      if (z < 1.7) sh.face(paint, G, D, p(to, d1, -0.001), p(from, d1, -0.001));
      sh.face(paint, C, D, p(to, d1, -0.001), p(to, d0, -0.001));
    }
  }
  sh.shade = was;
  return sh;
}
