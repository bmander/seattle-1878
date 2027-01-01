import * as T from "three";
import { cover, dial, lettering, needle } from "../machinery/drawings.js";
import { cabLines, glass, fittings, tankFace, trim } from "./engineBody.js";
import { coalAt, controls, inside, scoopHere } from "./engineCab.js";
import { gearLines, gearTrim, trailTrim } from "./engineGear.js";
import { outside } from "./engineOutside.js";
import { bellSwing, psi } from "./engines.js";
import { whole } from "../spare.js";
import { engineMaterial, glowMaterial, plate, shop } from "../machinery/workshop.js";
// The three engines, bolt by bolt. The A. A. Denny follows a photograph of about
// 1880, as far as one can read it: see docs/engines.md. The Bode follows the
// photograph of her right side when she was new, and the Seattle common practice of the 1870s. Outside: engineOutside.js and engineBody.js. Wheels and rods: engineGear.js. Cab: engineCab.js.
const { sin, cos, min, max, abs } = Math;
const both = [-1, 1];

export const buildEngine = (spec) => whole(assembled(spec));
// The same in steps. engineOutside.js draws the same engine for those who are far off.
export function* assembled(spec) {
  const made = yield* outside(spec), { e, uniforms, metal, group, moving, add, wheels, under, trail, turn, bell } = made;
  const { look, F, W, C, bh, cabBack, cabFront, k } = e, hot = engineMaterial({ ...uniforms, lift: { value: 1 } });
  const label = (texture, at, right, up, wide, high, open = 1) => {
    const mesh = plate(engineMaterial(uniforms, texture, open), at, right, up, wide, high);
    group.add(mesh);
    return mesh;
  };

  yield;
  // --- The controls. ---
  const large = new Set(group.children), hands = controls(e, add, group, metal), c = cabLines(e), [gs, , gz] = c.gauge;
  label(dial(spec.pressure / psi), [gs - 0.006, 0, gz], [0, -1, 0], [0, 0, 1], 2 * c.G, 2 * c.G, 0.6);
  label(cover(spec.name, spec.cloth), hands.book.at, hands.book.right, hands.book.up, 0.16, 0.222, 0.7);

  yield;
  // --- Names and builder's plates. ---
<<<<<<< HEAD
  const gilt = { shade: "#1a0f08" }, plateAt = look.maker ?? look.boiler[2] + (look.smoke - look.boiler[2]) * 0.42;
  const makers = lettering(look.number, 256, 256, { ground: "#8d6424", ink: "#1b1510", size: 0.44, round: true });
  const { spans } = e;
  for (const side of both) {
    const sign = (words, [a, z], l, at, high, k = 0.86, caps = false) => {
      const wide = (z - a) * k, w = 512, h = Math.round((w * high) / wide);
      large.add(label(lettering(words, w, h, { ...gilt, size: 0.8, caps }), [(a + z) / 2, side * l, at], [-side, 0, 0], [0, 0, 1], wide, high));
    };
    if (look.letters) sign(look.letters, [spans.at(-1)[0] + 0.06, spans.at(-1)[1] - 0.06], W + 0.005, F + (e.road ? 0.45 : 0.5), e.road ? 0.26 : 0.2, 0.86, look.caps);
    // Her number on the sand dome.
    if (look.dome_number) label(lettering(look.dome_number, 128, 160, { ...gilt, size: 0.9 }), [look.sand[0], side * (look.sand[1] + 0.014), C + e.R + 0.36], [-side, 0, 0], [0, 0, 1], 0.2, 0.27);
    if (look.tank_letters) sign(look.tank_letters, look.bunker, W - 0.034, F + 0.42, 0.3);
=======
  const gilt = { shade: "#1a0f08" }, plateAt = look.boiler[2] + (look.smoke - look.boiler[2]) * 0.42;
  const makers = look.number && lettering(look.number, 256, 256, { ground: "#8d6424", ink: "#1b1510", size: 0.44, round: true });
  const { spans } = e;
  for (const side of both) {
    // lean is how far the sheet under the words leans back.
    const sign = (words, [a, z], l, at, high, k = 0.86, how = {}, w = 512, lean = 0) => {
      const wide = (z - a) * k, h = Math.round((w * high) / wide);
      large.add(label(lettering(words, w, h, { ...gilt, size: 0.8, ...how }), [(a + z) / 2, side * l, at], [-side, 0, 0], [0, -side * sin(lean), cos(lean)], wide, high));
    };
    const { saddle } = look;
    if (saddle) {
      // As in the photograph: the company low on the tank, her name in the upper of the two panels.
      const [g0, g1] = saddle.line, z = 1.325, lean = Math.asin((z - saddle.z) / saddle.r);
      sign(look.tank_letters, [g0 + 0.09, g1 - 0.08], saddle.r * cos(lean) + 0.009, z, 0.19, 1.1, { plain: true, ink: "#e2cf9a" }, 1024, lean);
      sign(look.letters, [cabBack + 0.14, cabFront - 0.16], W + 0.005, F + 0.77, 0.19, 1);
    } else if (look.letters) sign(look.letters, [spans.at(-1)[0] + 0.06, spans.at(-1)[1] - 0.06], W + 0.005, F + (e.road ? 0.45 : 0.5), e.road ? 0.26 : 0.2);
    if (look.tank_letters && !saddle) sign(look.tank_letters, look.bunker, W - 0.034, F + 0.42, 0.3);
>>>>>>> origin/main
    if (look.numeral && spans[0][1] - spans[0][0] > 0.25) sign(look.numeral, spans[0], W + 0.005, F + 0.5, 0.2, 0.6);
    if (look.side) sign("S. & W. W. R. R.", look.side, tankFace(e) + 0.004, F + 0.36, 0.2, 0.7);
    if (makers) label(makers, [plateAt, side * (e.R + 0.029), C], [-side, 0, 0], [0, 0, 1], 0.225, 0.225);
  }
  if (look.plate) large.add(label(lettering(look.plate, 128, 128, { ground: "#120f0d", ink: "#d8a742", size: 0.8, round: true }), [look.smoke + 0.114, 0, C], [0, 1, 0], [0, 0, 1], e.R * 0.52, e.R * 0.52));
  if (look.numeral) label(lettering(look.numeral, 128, 128, { ...gilt, size: 0.8 }), [look.smoke + 0.092, 0, C], [0, 1, 0], [0, 0, 1], e.R * 0.5, e.R * 0.5);

  // --- Things that give light. ---
  const { doorZ, lamp } = c;
  const flame = glowMaterial([1.0, 0.62, 0.22], 2.4), wick = shop();
  wick.turned("white", [lamp[0], lamp[1], lamp[2] - 0.045], [lamp[0], lamp[1], lamp[2] + 0.02], [[0, 0.004], [0.3, 0.012], [0.7, 0.008], [1, 0.001]], 8);
  const burning = wick.mesh(flame);
  burning.geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(burning.geometry.attributes.position.count * 2).fill(0.5), 2));
  group.add(burning);

  // --- Points where sound and steam leave, in the frame of the engine. ---
  const v3 = (s, l, z) => new T.Vector3(s, z, -l), g = gearLines(wheels), { whistle, valve } = fittings(e);
  const places = {
    stack: v3(look.stack[1], 0, look.stack[2]), cab: v3(bh - 0.1, 0, doorZ), gear: v3(g.cyl * k - 0.8, 0, e.r), dome: v3(whistle[0], whistle[1], whistle[2] + 0.25),
<<<<<<< HEAD
    valve: v3(valve[0], valve[1], valve[2] + 0.2), headlamp: v3(lampAt + 0.05, 0, e.lamp.mid),
    cocks: both.flatMap((side) => [g.back + 0.05, g.front - 0.05].map((s) => v3(s * k, side * 0.75 * k, e.r + (look.lift ?? 0) - (g.bore + 0.07) * k))),
=======
    valve: v3(valve[0], valve[1], valve[2] + 0.2), headlamp: e.lamp && v3(e.lamp.s + e.lamp.long / 2 + 0.05, 0, e.lamp.mid),
    cocks: both.flatMap((side) => [g.back + 0.05, g.front - 0.05].map((s) => v3(s * k, side * 0.75 * k, e.r - (g.bore + 0.07) * k))),
>>>>>>> origin/main
  };
  // What nobody sees from the next street. Most of it is made when somebody first
  // comes near, one part in each frame.
  const coal = coalAt(e), small = group.children.filter((mesh) => mesh.visible && !large.has(mesh));
  const lazy = [
    [() => inside(e), "inside"], ...(coal ? [[() => scoopHere(e), "scoop"]] : []), [() => trim(e), "trim"], [() => gearTrim(wheels), "springs", under],
    ...(trail ? [[() => trailTrim(wheels), "brakes", trail]] : []), [() => glass(e), "glass"],
  ];
  let near = null, swing = 0, scoop = null; // swing is how far the bell has come into its swing
  const detail = (on) => {
    if (near !== on) for (const mesh of small) mesh.visible = on;
    near = on;
    if (!on || !lazy.length) return false;
    const [make, name, parent = group] = lazy.shift(), mesh = add(make(), name, parent);
    if (name === "glass") {
      mesh.material = engineMaterial(uniforms, null, 1, true);
      mesh.renderOrder = 1;
    }
    if (name === "scoop") scoop = mesh;
    group.updateMatrixWorld(true);
    small.push(mesh);
    return true;
  };
  detail(false);

  const { throttle, reverse, brake, cocks, sand, damper, blower, door, whistleCord, bellCord, needle: hand, water } = moving;
  return {
    group, moving, places, hot, detail, grabs: hands.grabs,
    // One can lean out from the door to the last window.
    cab: { floor: F, back: look.woodbox ? look.woodbox[1] - 0.18 : cabBack, front: bh, half: W, eye: look.eye ?? [bh - 1.02, -0.28], step: (e.way[0] + e.way[1]) / 2, lean: [(look.door ?? look.windows[0])[0], look.windows.at(-1)[1]] },
    pivots: made.pivots, trucks: made.trucks, follow: made.follow,
    // Where the coal is, if there is any, and the hole behind the fire door, in the town. The scoop is not in its
    // place while somebody has it in the hand.
    metal,
    coal: coal && (() => group.localToWorld(v3(...coal))),
    hearth: () => group.localToWorld(v3(bh + 0.02, 0, doorZ)),
    lend(away) { if (scoop) scoop.visible = near && !away; },
    // Show the state of the machine.
    show(loco, time, dt) {
      const { ctl, theta } = loco;
      turn(loco);
      const ease = 1 - Math.exp(-dt * 14), to = (node, key, value) => { node[key] += (value - node[key]) * ease; };
      to(throttle.rotation, "y", -0.72 * ctl.throttle);
      to(reverse.rotation, "z", -hands.reach * ctl.reverse);
      if (spec.lever) to(brake.rotation, "z", 0.42 * (ctl.brake - 0.2));
      else to(brake.rotation, "y", -ctl.brake * 9);
      to(cocks.rotation, "z", ctl.cocks ? -0.35 : 0.3);
      to(sand.rotation, "z", ctl.sand ? 0.35 : -0.1);
      to(damper.position, "y", F + 0.12 * ctl.damper);
      to(blower.rotation, "x", ctl.blower * 8);
      ctl.feeds.forEach((f, i) => to(moving["feed" + i].rotation, "x", f * 6));
      to(door.rotation, "y", ctl.door ? -1.9 : 0);
      to(whistleCord.position, "y", F + 1.99 - e.low - 0.05 * ctl.whistle);
      to(bellCord.position, "y", F + 1.99 - e.low - (ctl.bell ? 0.02 + 0.02 * sin(time * bellSwing) : 0));
      swing += ((ctl.bell ? 1 : 0) - swing) * min(1, dt * 2.4);
      bell.rotation.z = swing * 0.85 * sin(time * bellSwing);
      hand.rotation.x = needle(loco.pressure);
      const shake = loco.moving ? 0.012 * sin(time * 9) + 0.01 * sin(time * 13.7) : 0;
      water.scale.y = min(1, max(0.001, loco.level + shake));
      made.light(loco, time, min(1, abs(door.rotation.y) / 1.2));
      flame.uniforms.time.value = time;
    },
  };
}
