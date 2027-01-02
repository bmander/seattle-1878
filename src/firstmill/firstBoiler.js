import * as T from "three";
import { about, bench, both, fitter, flange, globe, nuts, three } from "../mill/millParts.js";
import { glowMaterial } from "../machinery/workshop.js";
import { chance } from "../maths.js";
import { boiler, engine, roofAt, slabs, stack } from "./firstPlan.js";
import { STOCK } from "./firstWorks.js";
// The boiler in its bricks: a shell with two flues. The fire lies under its end toward the town, the smoke goes
// back along the belly, comes forward through the flues, and leaves by an iron stack over the front.
// There is no gauge with a needle, and no glass: three cocks tell the water, and the lever of the
// safety valve the steam.
const { PI, abs, sin, cos, min, max } = Math;
const [S0, S1] = boiler.s, [L0, L1] = boiler.l, LM = boiler.at, F = S0, D = boiler.door;
const front = (x, y, z) => [F - y, LM - x, z]; // as one reads it: x to the right

export function buildBoiler(kit) {
  const f = fitter(kit), b = bench([0, 0, 0], 5), { r, z } = boiler;
  // --- Bricks, course by course on the three sides that one sees. ---
  b.box("mortar", [S0 + 0.02, S1 - 0.02], [L0 + 0.02, L1 - 0.02], [0, boiler.top - 0.02]);
  const rows = 19, high = boiler.top / rows, BL = 0.215;
  for (let j = 0; j < rows; j++) {
    const h = [j * high + 0.005, (j + 1) * high - 0.004], off = (j % 2) * BL / 2, tone = (i) => { b.shade = 0.6 + 0.46 * abs(sin(i * 17.3 + j * 5.9)) * (j < 3 ? 0.7 : 1); };
    for (let i = -1; i < (S1 - S0) / BL + 1; i++) {
      const s = [max(S0, S0 + i * BL + off + 0.005), min(S1, S0 + (i + 1) * BL + off - 0.005)];
      if (s[1] - s[0] > 0.03) { tone(i); b.box("brick", s, [L1 - 0.1, L1], h); }
    }
    for (let i = -1; i < (L1 - L0) / BL + 1; i++) {
      const l = [max(L0, L0 + i * BL + off + 0.005), min(L1, L0 + (i + 1) * BL + off - 0.005)];
      if (l[1] - l[0] > 0.03) { tone(i + 40); b.box("brick", [S0, S0 + 0.1], l, h); b.box("brick", [S1 - 0.1, S1], l, h); }
    }
  }
  b.shade = 0.8; b.box("ashes", [S0 + 0.02, S1 - 0.02], [L0 + 0.02, L1 - 0.02], [boiler.top - 0.02, boiler.top + 0.012]);
  // --- The shell: short plates of iron that lap over each other, with their rivets. ---
  const plates = 6, long = S1 - S0 - 0.3, prof = [[0, r * 0.3], [0.001, r]];
  for (let i = 1; i < plates; i++) { const q = i / plates, k = i % 2; prof.push([q - 0.0005, r + (k ? 0 : 0.009)], [q, r + (k ? 0.009 : 0)]); }
  b.shade = 1; b.turned("rust", [S0 + 0.1, LM, z], [S1 - 0.2, LM, z], [...prof, [0.999, r], [1, r * 0.3]], 36, 0);
  for (let i = 1; i < plates; i++) for (let j = 0; j < 17; j++) { const a = 0.2 + (j / 16) * (PI - 0.4); b.studs("rust", [[S0 + 0.1 + (long * i) / plates + (i % 2 ? 0.035 : -0.035), LM + (r + 0.009) * cos(a), z + (r + 0.009) * sin(a)]], [0, cos(a), sin(a)], 0.012, 0.5); }
  const [ds, dz] = boiler.drum;
  b.turned("rust", [ds, LM, z + r * 0.85], [ds, LM, dz], [[0, 0.22], [0.08, 0.185], [0.1, 0.18], [0.84, 0.18], [0.93, 0.15], [1, 0.03]], 24, 3);
  b.circle("rust", [ds, LM, z + r * 0.85 + 0.05], [0, 0, 1], 0.2, 14, 0.011, 0.5);
  // --- The front: a plate of cast iron with the fire door and the ash pit. ---
  b.cut("cast", "s", [F - 0.03, F], [[L0 + 0.03, 0], [L1 - 0.03, 0], [L1 - 0.03, 1.3], [L0 + 0.03, 1.3]], { bevel: 0.006 });
  b.moulding("cast", "s", F - 0.03, -1, [[LM - D.wide / 2 - 0.05, D.z - D.high / 2 - 0.05], [LM + D.wide / 2 + 0.05, D.z - D.high / 2 - 0.05], [LM + D.wide / 2 + 0.05, D.z + D.high / 2 + 0.05], [LM - D.wide / 2 - 0.05, D.z + D.high / 2 + 0.05]], 0.05, 0.022);
  b.box("char", [F - 0.0305, F - 0.03], about(LM, D.wide / 2), about(D.z, D.high / 2)); b.box("char", [F - 0.0315, F - 0.03], about(LM, 0.3), [0.07, 0.36]);
  for (let i = -3; i <= 3; i++) b.rod("rust", front(i * 0.085, 0.03, 0.07), front(i * 0.085, 0.03, 0.36), 0.009, 0.009, 5);
  nuts(b, [-0.56, 0.56].flatMap((x) => [0.2, 0.7, 1.2].map((v) => front(x, 0.03, v))), [-1, 0, 0], 0.02);
  // The box of sheet iron before the flues, that gathers their smoke, and the stack on it.
  const box = [[LM - 0.5, 1.28], [LM + 0.5, 1.28], [LM + 0.5, 1.62], [LM + 0.24, 1.98], [LM - 0.24, 1.98], [LM - 0.5, 1.62]];
  b.shade = 0.9; b.cut("rust", "s", [F - 0.16, F + 0.14], box, { bevel: 0.006 });
  b.cut("rust", "s", [F - 0.175, F - 0.16], box.map(([l, v]) => [LM + (l - LM) * 0.8, 1.6 + (v - 1.6) * 0.72]), { bevel: 0.004 });
  for (const k of both) nuts(b, [[F - 0.176, LM + k * 0.3, 1.5]], [-1, 0, 0], 0.016);
  const [ss, sl] = stack.at, R = stack.r, joints = 5, tall = roofAt(sl) + 0.3 - 1.95, sides = [[0, R + 0.06], [0.03, R]];
  for (let i = 1; i < joints; i++) { const q = i / joints; sides.push([q - 0.001, R], [q, R + 0.008], [q + 0.03, R + 0.008], [q + 0.031, R]); }
  b.turned("rust", [ss, sl, 1.95], [ss, sl, 1.95 + tall], [...sides, [1, R]], 24);
  // Where it goes through the boards they keep away from it, with a plate of tin between.
  b.turned("tin", [ss, sl, roofAt(sl) - 0.06], [ss, sl, roofAt(sl) + 0.01], [[0, R], [0, R + 0.16], [1, R + 0.16]], 20);
  // --- Steam from the drum over to the engine. ---
  const [es, el, ez] = engine.throttle, up = 2.78;
  b.turned("cast", [ds, LM, dz - 0.03], [ds, LM, dz + 0.06], [[0, 0.08], [0.6, 0.08], [0.65, 0.045], [1, 0.045]], 18);
  b.pipe("rust", [[ds, LM, dz], [ds, LM, up], [ds, el, up], [es, el, up], [es, el, ez + 0.1]], 0.036, { bend: 0.1, n: 12 });
  for (const p of [[ds, -2.3, up], [ds, -1.4, up]]) flange(b, "cast", p, [0, 1, 0], 0.034);
  // Hangers from the tie beam.
  b.rod("iron", [ds, -2.0, up], [ds, -2.0, 3.45], 0.005, 0.005, 5); b.rod("iron", [-1.9, el, up], [-1.9, el, 4.6], 0.005, 0.005, 5);
  // --- The safety valve with its lever, and the three cocks on a pipe of their own. ---
  const vs = S0 + 0.62, vz = z + r;
  b.turned("cast", [vs, LM, vz - 0.02], [vs, LM, vz + 0.2], [[0, 0.07], [0.25, 0.045], [0.7, 0.055], [1, 0.04]], 16, 3).block("cast", about(vs + 0.1, 0.014), about(LM, 0.016), [vz + 0.05, vz + 0.3], 0.004);
  const gx = -0.52, cocks = [1.28, 1.42, 1.56];
  b.pipe("cast", [front(gx, -0.16, 1.14), front(gx, 0.09, 1.14), front(gx, 0.09, 1.7), front(gx, -0.16, 1.7)], 0.017, { bend: 0.05, n: 8 });
  for (const v of cocks) b.turned("brass", front(gx, 0.09, v), front(gx, 0.17, v), [[0, 0.014], [0.3, 0.014], [0.35, 0.02], [0.75, 0.02], [0.8, 0.01], [1, 0.01]], 10, 1).pipe("brass", [front(gx, 0.165, v), front(gx, 0.2, v), front(gx, 0.2, v - 0.05)], 0.0065, { bend: 0.02, n: 6 });
  f.put(b, "boiler");

  // --- What moves. ---
  const part = (name, at, draw, grabAt, size) => { const c = bench(at, 5); draw(c); const mesh = f.put(c, "moves"); f.grab(name, mesh, grabAt ?? at, size); return mesh; };
  // One leaf, hung at the left.
  const hinge = front(-D.wide / 2 - 0.01, 0.045, D.z), leaf = part("door", hinge, (c) => {
    c.block("cast", [F - 0.064, F - 0.034], about(LM, D.wide / 2), about(D.z, D.high / 2 - 0.004), 0.008);
    for (const v of [-0.1, 0.1]) c.block("cast", [F - 0.08, F - 0.06], [LM - 0.12, LM + D.wide / 2], about(D.z + v, 0.016), 0.003);
    for (let i = 0; i < 5; i++) c.turned("char", front(-0.12 + 0.06 * i, 0.064, D.z), front(-0.12 + 0.06 * i, 0.0655, D.z), [[0, 0.015], [1, 0.015]], 10, 3);
    c.pipe("worn", [front(0.2, 0.06, D.z - 0.05), front(0.2, 0.11, D.z - 0.05), front(0.2, 0.11, D.z + 0.05), front(0.2, 0.06, D.z + 0.05)], 0.009, { bend: 0.02, n: 7 });
  }, front(0, 0.06, D.z), [0.1, D.wide, D.high]);
  f.grab("door", null, front(0, 0.03, D.z), [0.1, D.wide, D.high]).userData.skin = leaf;
  const flames = glowMaterial([1, 0.36, 0.07], 0.3), fire = new T.Mesh(new T.PlaneGeometry(D.wide - 0.02, D.high - 0.02), flames);
  fire.position.copy(three(front(0, 0.031, D.z))); fire.rotation.y = -PI / 2; fire.name = "fire"; kit.group.add(fire);
  const damper = part("damper", [ss - R - 0.02, sl, 2.14], (c) => { c.rod("worn", [ss - R - 0.06, sl, 2.14], [ss + R + 0.03, sl, 2.14], 0.009, 0.009, 7).rod("worn", [ss - R - 0.05, sl, 2.14], [ss - R - 0.05, sl, 1.84], 0.009, 0.008, 7).ball("worn", [ss - R - 0.05, sl, 1.83], 0.02, 8); }, [ss - R - 0.05, sl, 1.98], [0.14, 0.3, 0.42]);
  const lever = part("valve", [vs + 0.1, LM, vz + 0.27], (c) => { c.rod("worn", [vs + 0.13, LM, vz + 0.27], [vs - 0.62, LM, vz + 0.27], 0.012, 0.009, 7).rod("worn", [vs, LM, vz + 0.16], [vs, LM, vz + 0.27], 0.01, 0.01, 6).turned("cast", [vs - 0.5, LM - 0.05, vz + 0.2], [vs - 0.5, LM + 0.05, vz + 0.2], [[0, 0.075], [0.1, 0.085], [0.9, 0.085], [1, 0.075]], 18, 1).ring("worn", [vs - 0.5, LM, vz + 0.285], [0, 1, 0], 0.014, 0.004, 10, 5); }, [vs - 0.25, LM, vz + 0.25], [0.8, 0.16, 0.26]);
  f.grab("trials", null, front(gx, 0.14, 1.42), [0.18, 0.14, 0.42]).userData.shape = f.ghost(front(gx, 0.12, 1.42), [0, 0, 1], 0.05, 0.4);

  // --- The slabs: billets of four feet with bark on one side. The pile shrinks from the top. ---
  const heap = bench([0, 0, 0], 5), [p0, p1] = slabs.s, across = 12, PER = 2, count = STOCK * PER;
  let each = 0;
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / across), s = p0 + 0.05 + ((i % across) + 0.5 * (row % 2)) * ((p1 - p0 - 0.1) / (across - 0.5)), h = 0.03 + row * 0.094, w = 0.042 + 0.012 * chance(i, 1), lean = 0.02 * (chance(i, 2) - 0.5), a = slabs.l[0] + 0.05 + 0.08 * chance(i, 3), c = slabs.l[1] - 0.05 - 0.08 * chance(i, 4);
    const up = [[-w, 0], [w, 0], [w * 0.72, 0.045], [0, 0.066 + 0.014 * chance(i, 5)], [-w * 0.72, 0.045]], at = (l, k) => [s + up[k][0] + lean * (l - a), l, h + up[k][1]];
    heap.along = "l"; heap.shade = 0.8 + 0.35 * chance(i, 6);
    for (let k = 0; k < 5; k++) { const n = (k + 1) % 5; heap.face(k ? "bark" : "split", at(a, n), at(a, k), at(c, k), at(c, n)); }
    heap.face("split", ...[0, 1, 2, 3, 4].map((k) => at(a, k))); heap.face("split", ...[4, 3, 2, 1, 0].map((k) => at(c, k)));
    each ||= heap.count;
  }
  heap.along = null;
  const wood = f.put(heap, "moves");
  f.grab("slab", null, [(p0 + p1) / 2, (slabs.l[0] + slabs.l[1]) / 2, 0.55], [p1 - p0, slabs.l[1] - slabs.l[0], 1.1]).userData.skin = wood;
  return {
    grabs: f.grabs,
    hearth: () => kit.group.localToWorld(three(front(0, -0.25, D.z + 0.02))),
    places: { boiler: three(front(0, 0.3, 1.2)), door: three(front(0, 0.1, D.z)), safety: new T.Vector3(vs, vz + 0.3, -LM), stack: new T.Vector3(ss, stack.high, -sl) },
    show(works, time) {
      const { boiler: b, ctl } = works;
      leaf.rotation.y = 1.9 * b.door;
      flames.uniforms.power.value = 0.1 + 3.4 * b.fire * (0.35 + 0.65 * b.door); flames.uniforms.time.value = time;
      fire.visible = b.fire > 0.02;
      damper.rotation.x = 1.2 * (1 - b.damper);
      lever.rotation.z = b.popped ? -0.045 - 0.01 * sin(time * 31) : 0;
      wood.geometry.setDrawRange(0, max(0, Math.round(works.stock)) * PER * each);
      void ctl;
    },
  };
}
