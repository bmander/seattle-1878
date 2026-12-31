import * as T from "three";
import { about, bench, both, fitter, flange, globe, handWheel, nuts, three } from "../mill/millParts.js";
import { glowMaterial } from "../machinery/workshop.js";
import { psi } from "../power/powerBoilerSim.js";
import { barrel, boiler, coal, engine, roofAt, stack } from "./lightPlan.js";
import { dial } from "./lightDials.js";
// The boiler in its bricks: a shell with tubes, the fire under it at the end toward the door, the
// smoke back through the tubes and up an iron stack. The gauges and the injector are on its front.
const { PI, abs, sin, min, max } = Math;
const [S0, S1] = boiler.s, [L0, L1] = boiler.l, LM = boiler.at, F = S0;
const front = (x, y, z) => [F - y, LM - x, z]; // as one reads it: x to the right

export function buildBoiler(kit) {
  const f = fitter(kit), b = bench([0, 0, 0], 5);
  // --- Bricks, course by course on the three sides that one sees. ---
  b.box("mortar", [S0 + 0.02, S1 - 0.02], [L0 + 0.02, L1 - 0.02], [0, boiler.top - 0.02]);
  const rows = 22, high = boiler.top / rows, BL = 0.215;
  for (let j = 0; j < rows; j++) {
    const z = [j * high + 0.005, (j + 1) * high - 0.004], off = (j % 2) * BL / 2, tone = (i) => { b.shade = 0.62 + 0.42 * abs(sin(i * 17.3 + j * 5.9)) * (j < 3 ? 0.7 : 1); };
    for (let i = -1; i < (S1 - S0) / BL + 1; i++) {
      const s = [max(S0, S0 + i * BL + off + 0.004), min(S1, S0 + (i + 1) * BL + off - 0.004)];
      if (s[1] - s[0] < 0.03) continue;
      tone(i); b.box("brick", s, [L1 - 0.1, L1], z);
    }
    for (let i = -1; i < (L1 - L0) / BL + 1; i++) {
      const l = [max(L0, L0 + i * BL + off + 0.004), min(L1, L0 + (i + 1) * BL + off - 0.004)];
      if (l[1] - l[0] < 0.03) continue;
      tone(i + 40); b.box("brick", [S0, S0 + 0.1], l, z); b.box("brick", [S1 - 0.1, S1], l, z);
    }
  }
  b.shade = 0.8; b.box("ashes", [S0 + 0.02, S1 - 0.02], [L0 + 0.02, L1 - 0.02], [boiler.top - 0.02, boiler.top + 0.012]);
  // Iron straps hold the bricks together, with rods across.
  for (const s of [2.9, 4.3, 5.7]) { b.shade = 1; b.block("rust", about(s, 0.05), [L1, L1 + 0.035], [0, boiler.top + 0.14], 0.004); b.rod("rust", [s, L0, boiler.top + 0.1], [s, L1 + 0.05, boiler.top + 0.1], 0.013, 0.013, 7); nuts(b, [[s, L1 + 0.036, boiler.top + 0.1]], [0, 1, 0], 0.026); }
  // --- The shell shows its back over the bricks, with rows of rivets and the dome. ---
  const { r, z } = boiler;
  b.turned("rust", [S0 + 0.15, LM, z], [S1 - 0.25, LM, z], [[0, r * 0.9], [0.002, r], [0.35, r], [0.352, r + 0.012], [0.68, r + 0.012], [0.682, r], [1, r]], 40, 1);
  for (const s of [3.56, 4.98]) for (let i = 0; i < 26; i++) { const a = (i / 25) * PI; b.studs("rust", [[s, LM + (r + 0.012) * Math.cos(a), z + (r + 0.012) * sin(a)]], [0, Math.cos(a), sin(a)], 0.013, 0.5); }
  const [ds, dz] = boiler.drum;
  b.turned("rust", [ds, LM, z + r * 0.85], [ds, LM, dz], [[0, 0.29], [0.1, 0.24], [0.12, 0.235], [0.82, 0.235], [0.92, 0.19], [1, 0.03]], 28, 3);
  // --- The front: a plate of cast iron, the doors to the tubes, and the ash pit. ---
  b.shade = 1;
  b.cut("cast", "s", [F - 0.03, F], [[L0 + 0.02, 0], [L1 - 0.02, 0], [L1 - 0.02, 1.72], [LM + 0.68, 1.95], [LM + 0.42, 2.2], [LM - 0.42, 2.2], [LM - 0.68, 1.95], [L0 + 0.02, 1.72]], { bevel: 0.006 });
  const D = boiler.door;
  for (const k of both) {
    // The two leaves before the tubes, on their long hinges.
    const at = (u, v) => front(u, 0.03, v), leaf = [[0.012, 1.24], [0.56, 1.24], [0.56, 1.78], [0.38, 1.96], [0.2, 2.05], [0.012, 2.08]].map(([u, v]) => [LM - k * u, v]);
    b.cut("cast", "s", [F - 0.055, F - 0.03], leaf, { bevel: 0.005 });
    for (const v of [1.36, 1.74]) b.block("cast", [F - 0.07, F - 0.05], [LM - k * 0.6, LM - k * 0.12].sort((p, q) => p - q), about(v, 0.017), 0.004).rod("worn", front(k * 0.6, 0.05, v - 0.05), front(k * 0.6, 0.05, v + 0.05), 0.014, 0.014, 8);
    nuts(b, [at(k * 0.07, 1.5)], [-1, 0, 0], 0.02);
  }
  b.moulding("cast", "s", F - 0.03, -1, [[LM - D.wide / 2 - 0.05, D.z - D.high / 2 - 0.05], [LM + D.wide / 2 + 0.05, D.z - D.high / 2 - 0.05], [LM + D.wide / 2 + 0.05, D.z + D.high / 2 + 0.05], [LM - D.wide / 2 - 0.05, D.z + D.high / 2 + 0.05]], 0.05, 0.022);
  b.box("char", [F - 0.0305, F - 0.03], about(LM, D.wide / 2), about(D.z, D.high / 2));
  b.box("char", [F - 0.0315, F - 0.03], about(LM, 0.36), [0.07, 0.36]);
  for (let i = -3; i <= 3; i++) b.rod("rust", front(i * 0.1, 0.03, 0.07), front(i * 0.1, 0.03, 0.36), 0.009, 0.009, 5);
  nuts(b, [-0.82, 0.82].flatMap((x) => [0.25, 0.9, 1.55].map((v) => front(x, 0.03, v))), [-1, 0, 0], 0.02);
  // --- The stack at the back, with its damper. ---
  const [ss, sl] = stack;
  b.shade = 0.9;
  b.box("rust", [S1 - 0.55, S1 - 0.02], [LM - 0.3, LM + 0.62], [boiler.top, 2.25]);
  b.turned("rust", [ss, sl, 2.2], [ss, sl, 7.2], [[0, 0.27], [0.25, 0.26], [0.252, 0.268], [0.26, 0.26], [0.62, 0.26], [0.63, 0.268], [0.64, 0.26], [1, 0.26]], 26);
  b.turned("tin", [ss, sl, roofAt(sl) - 0.05], [ss, sl, roofAt(sl) + 0.02], [[0, 0.27], [0, 0.42], [1, 0.42]], 20);
  // --- Pipes: steam from the dome over to the engine, the water of the injector, and the blow-off. ---
  const [es, el, ez] = engine.throttle, up = 3.05;
  b.shade = 0.9;
  b.turned("cast", [ds, LM, dz - 0.03], [ds, LM, dz + 0.08], [[0, 0.09], [0.6, 0.09], [0.65, 0.055], [1, 0.055]], 18);
  b.pipe("duck", [[ds, LM, dz + 0.28], [ds, LM, up], [ds, el, up], [es, el, up], [es, el, ez + 0.16]], 0.062, { bend: 0.16, n: 14 });
  for (const p of [[ds, LM + 0.8, up], [ds, -0.4, up]]) flange(b, "cast", p, [0, 1, 0], 0.05);
  globe(b, [ds, LM, dz + 0.17], [0, 0, 1], [0, 1, 0], 0.05, 0.34);
  // The injector hangs at the corner: water up from the barrel, steam from the shell, both on into the boiler.
  const js = F - 0.12, jl = L1 + 0.02, jz = 1.05;
  b.shade = 1;
  b.turned("brass", [js, jl, jz - 0.13], [js, jl, jz + 0.13], [[0, 0.02], [0.05, 0.034], [0.3, 0.034], [0.34, 0.024], [0.6, 0.03], [0.68, 0.04], [0.9, 0.036], [1, 0.02]], 20, 1);
  b.pipe("cast", [[js, jl, jz + 0.12], [js, jl, 2.1], [F + 0.5, LM + 0.35, 2.1]], 0.014, { bend: 0.07, n: 8 });
  b.pipe("cast", [[js, jl + 0.02, jz], [js, barrel.at[1], jz], [barrel.at[0] - 0.12, barrel.at[1], jz], [barrel.at[0] - 0.12, barrel.at[1], 0.4]], 0.016, { bend: 0.06, n: 8 });
  b.pipe("cast", [[js, jl, jz - 0.12], [js, jl, 0.5], [F + 0.2, jl + 0.03, 0.5], [F + 1.1, jl + 0.03, 0.5], [F + 1.1, L1 - 0.05, 0.9]], 0.016, { bend: 0.06, n: 8 });
  globe(b, [js, jl, 1.4], [0, 0, 1], [-1, 0, 0], 0.017, 0.12);
  b.pipe("cast", [front(-0.74, -0.1, 0.16), front(-0.74, 0.14, 0.16), front(-0.74, 0.14, 0.04)], 0.022, { bend: 0.05, n: 8 });
  // The water column: a pipe with the glass before it and three cocks.
  const gx = 0.74;
  b.turned("cast", front(gx, 0.1, 1.28), front(gx, 0.1, 1.98), [[0, 0.03], [0.02, 0.042], [0.98, 0.042], [1, 0.03]], 14, 1);
  b.pipe("cast", [front(gx, 0.1, 1.98), front(gx, 0.1, 2.08), front(gx - 0.3, 0.02, 2.08)], 0.014, { bend: 0.05, n: 7 });
  for (const v of [1.44, 1.82]) b.rod("brass", front(gx, 0.13, v), front(gx, 0.2, v), 0.012, 0.012, 8).turned("brass", front(gx, 0.2, v - 0.03), front(gx, 0.2, v + 0.03), [[0, 0.016], [1, 0.016]], 10, 1);
  for (const v of [1.46, 1.62, 1.78]) b.rod("brass", front(gx + 0.04, 0.1, v), front(gx + 0.12, 0.13, v), 0.009, 0.007, 7).rod("brass", front(gx + 0.1, 0.105, v), front(gx + 0.1, 0.15, v), 0.005, 0.005, 5);
  // The safety valve on the shell, with its weight on a long lever.
  const vs = 3.1;
  b.turned("cast", [vs, LM, z + r - 0.02], [vs, LM, z + r + 0.24], [[0, 0.075], [0.25, 0.05], [0.7, 0.06], [1, 0.045]], 16, 3).rod("worn", [vs - 0.06, LM, z + r + 0.27], [vs - 0.75, LM, z + r + 0.29], 0.011, 0.009, 7).turned("cast", [vs - 0.6, LM - 0.05, z + r + 0.24], [vs - 0.6, LM + 0.05, z + r + 0.24], [[0, 0.085], [1, 0.085]], 18, 1);
  kit.shop ??= bench;
  const steamDial = dial(kit, b, front, [0, 0.0 + 0.03, 2.34], 0.13, { full: 150, step: 25, fine: 5, words: ["STEAM", "LBS."], red: 103 });
  b.rod("cast", front(0, 0.03, 2.18), front(0, 0.03, 2.24), 0.014, 0.014, 7);
  f.put(b, "boiler");

  // --- What moves. ---
  const leafs = both.map((k) => {
    const hinge = front(k * (D.wide / 2 + 0.01), 0.045, D.z), c = bench(hinge, 5), y = (u) => LM - u, x = [k * (D.wide / 2), k * 0.004].sort((p, q) => p - q);
    c.block("cast", [F - 0.062, F - 0.034], [y(x[1]), y(x[0])], about(D.z, D.high / 2 - 0.004), 0.007);
    for (const v of [-0.11, 0.11]) c.block("cast", [F - 0.076, F - 0.058], [y(k * D.wide / 2), y(k * 0.07)].sort((p, q) => p - q), about(D.z + v, 0.014), 0.003);
    for (let i = 0; i < 3; i++) c.turned("char", front(k * (0.12 + 0.06 * i), 0.062, D.z), front(k * (0.12 + 0.06 * i), 0.0635, D.z), [[0, 0.017], [1, 0.017]], 10, 3);
    c.pipe("worn", [front(k * 0.045, 0.06, D.z - 0.05), front(k * 0.045, 0.1, D.z - 0.05), front(k * 0.045, 0.1, D.z + 0.05), front(k * 0.045, 0.06, D.z + 0.05)], 0.009, { bend: 0.02, n: 7 });
    const mesh = f.put(c, "moves"); f.grab("door", mesh, front(k * D.wide / 4, 0.06, D.z), [0.12, D.wide / 2, D.high]);
    return { mesh, k };
  });
  // The hole and its leaves are one thing to the hand, wherever the leaves are.
  f.grab("door", null, front(0, 0.03, D.z), [0.1, D.wide, D.high]).userData.skin = leafs[0].mesh;
  const flames = glowMaterial([1, 0.32, 0.06], 0.3), fire = new T.Mesh(new T.PlaneGeometry(D.wide - 0.02, D.high - 0.02), flames);
  fire.position.copy(three(front(0, 0.031, D.z))); fire.rotation.y = -PI / 2; fire.name = "fire"; kit.group.add(fire);
  const part = (name, at, draw, grabAt, size) => { const c = bench(at, 5); draw(c); const mesh = f.put(c, "moves"); f.grab(name, mesh, grabAt ?? at, size); return mesh; };
  const steam = part("steam", [ds, LM + 0.34, dz + 0.17], (c) => handWheel(c, "castRed", [ds, LM + 0.34, dz + 0.17], [0, 1, 0], 0.11), null, [0.26, 0.12, 0.26]);
  const jet = part("feed", [js - 0.13, jl, 1.4], (c) => handWheel(c, "brass", [js - 0.13, jl, 1.4], [-1, 0, 0], 0.045), [js - 0.03, jl, 1.2], [0.26, 0.16, 0.6]);
  const blow = part("blow", front(-0.74, 0.17, 0.3), (c) => c.rod("rust", front(-0.74, 0.14, 0.17), front(-0.74, 0.17, 0.62), 0.012, 0.011, 8).ball("worn", front(-0.74, 0.17, 0.63), 0.02, 8), front(-0.74, 0.17, 0.4), [0.14, 0.14, 0.5]);
  // The rod of the damper hangs down at the front by a chain over the shell.
  const pull = part("damper", front(-0.62, 0.12, 1.62), (c) => c.rod("rust", front(-0.62, 0.1, 1.35), front(-0.62, 0.1, 2.5), 0.005, 0.005, 5).ring("worn", front(-0.62, 0.1, 1.32), [1, 0, 0], 0.035, 0.007, 16, 6), front(-0.62, 0.1, 1.4), [0.1, 0.14, 0.3]);
  const rake = part("rake", front(1.02, 0.25, 0.9), (c) => { c.shade = 0.8; c.rod("rust", [F - 0.35, L0 + 0.1, 0.02], [F - 0.14, L0 + 0.06, 2.0], 0.012, 0.012, 7).ring("rust", [F - 0.135, L0 + 0.06, 2.05], [1, 0, 0], 0.05, 0.01, 14, 6).block("rust", [F - 0.4, F - 0.34], [L0 + 0.02, L0 + 0.18], [0.0, 0.05], 0.004); }, [F - 0.24, L0 + 0.09, 1.0], [0.24, 0.16, 1.9]);
  f.grab("coal", null, [(coal.s[0] + coal.s[1]) / 2, (coal.l[0] + coal.l[1]) / 2, 0.36], [coal.s[1] - coal.s[0], coal.l[1] - coal.l[0], 0.5]);
  f.grab("gauge", null, front(0, 0.05, 2.34), [0.1, 0.28, 0.28]).userData.shape = f.ghost(front(0, 0.04, 2.34), [1, 0, 0], 0.14, 0.05);
  f.grab("glass", null, front(gx, 0.18, 1.63), [0.16, 0.12, 0.44]);
  const w0 = 1.47, w1 = 1.79, tube = bench([0, 0, 0], 6);
  tube.turned("jacket", front(gx, 0.2, w0), front(gx, 0.2, w1), [[0, 0.0105], [1, 0.0105]], 12);
  const pipe = tube.mesh(kit.glass, "tube"); pipe.renderOrder = 1; kit.group.add(pipe);
  const c = bench(front(gx, 0.2, w0), 6); c.turned("water", front(gx, 0.2, w0), front(gx, 0.2, w0 + 1), [[0, 0.0085], [1, 0.0085]], 10, 3);
  const water = f.put(c, "moves");
  return {
    grabs: f.grabs, rake,
    // The heap, and the middle of the fire, for the shovel.
    coal: () => kit.group.localToWorld(new T.Vector3(0.15, 0.42, -(coal.l[1] - 0.25))),
    hearth: () => kit.group.localToWorld(three(front(0, -0.25, D.z + 0.02))),
    places: { boiler: three(front(0, 0.3, 1.2)), door: three(front(0, 0.1, D.z)), safety: new T.Vector3(vs, z + r + 0.3, -LM), injector: three([js, jl, jz]), stack: new T.Vector3(ss, 12.6, -sl) },
    show(works, time) {
      const { boiler: b, ctl } = works;
      for (const { mesh, k } of leafs) mesh.rotation.y = -k * 1.9 * b.door;
      flames.uniforms.power.value = 0.15 + 3.4 * b.fire * (0.4 + 0.6 * b.door); flames.uniforms.time.value = time;
      fire.visible = b.fire > 0.02;
      steam.rotation.z = 0; steam.rotation.set(0, 0, (b.valve ?? 0) * 5);
      jet.rotation.x = ctl.feed * 5; blow.rotation.z = 0.7 * b.blowing; pull.position.y = pull.userData.at[2] - (ctl.damper ? 0.12 : 0);
      steamDial.turn(b.pressure / psi / 150);
      water.scale.y = max(0.004, min(1, b.water) * (w1 - w0));
    },
  };
}
