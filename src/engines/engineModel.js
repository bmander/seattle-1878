import * as T from "three";
import { cover, dial, lettering, needle } from "../machinery/drawings.js";
import { body, glass, fittings, measures, tankFace, trim } from "./engineBody.js";
import { cabLines, controls, inside } from "./engineCab.js";
import { gear, gearLines, gearTrim, trailTrim } from "./engineGear.js";
import { bellSwing, psi } from "./engines.js";
import { wrap } from "../maths.js";
import { whole } from "../spare.js";
import { engineMaterial, glowMaterial, plate, shop } from "../machinery/workshop.js";
// The three engines, bolt by bolt. The A. A. Denny follows a photograph of about
// 1880, as far as one can read it: see docs/engines.md. The Baldwins follow common practice
// of the 1870s. Outside: engineBody.js. Wheels and rods: engineGear.js. Cab: engineCab.js.
const { PI, sin, min, max, abs } = Math;
const both = [-1, 1];

export const buildEngine = (spec) => whole(assembled(spec));
// The same in steps.
export function* assembled(spec) {
  const e = measures(spec), { look, F, W, C, bh, cabBack, cabFront } = e;
  const uniforms = {
    lamp: { value: new T.Vector3() }, fire: { value: new T.Vector3() },
    lampPower: { value: 0.12 }, firePower: { value: 0 }, flicker: { value: 1 },
  };
  const metal = engineMaterial(uniforms), hot = engineMaterial({ ...uniforms, lift: { value: 1 } });
  const group = new T.Group(), moving = {};
  group.name = spec.name;
  group.rotation.order = "YZX";
  const add = (sh, name, parent = group) => {
    const mesh = sh.mesh(metal, name);
    // Parts of a truck keep their place when the truck turns under the engine.
    if (parent !== group) mesh.position.sub(parent.position);
    parent.add(mesh);
    return (moving[name] = mesh);
  };
  const pivot = (s, parent = group) => {
    const node = new T.Group();
    node.position.set(s, 0, 0);
    parent.add(node);
    return node;
  };
  const label = (texture, at, right, up, wide, high, open = 1) => {
    const mesh = plate(engineMaterial(uniforms, texture, open), at, right, up, wide, high);
    group.add(mesh);
    return mesh;
  };

  // --- What shows from afar, and what must move. ---
  add(body(e), "body");
  yield;
  const middle = look.truck ? (look.truck[0] + look.truck[1]) / 2 : 0;
  const drive = e.bogie ? pivot(look.axles[1]) : group, bogie = e.bogie ? pivot(middle) : null;
  // The running gear is drawn for the narrow gauge. On a wider one all of it is as many times larger.
  const { k } = e, wheels = k === 1 ? e : measures(shrunk(spec, k)), under = k === 1 ? drive : pivot(0);
  under.scale.setScalar(k);
  // On a stiff engine the truck behind and the wheels before turn under the frame.
  const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
  const trail = bogie ?? (look.truck ? pivot(middle / k, under) : null), guide = look.guides ? pivot(mean(look.guides) / k, under) : null;
  const turn = gear(wheels, add, under, trail, guide);
  yield;
  // The bell swings in its yoke.
  const { s: bs, z: bz, size } = e.bell, big = (x) => x * size;
  const sh = shop([bs, 0, bz]);
  sh.rod("iron", [bs, -big(0.2), bz], [bs, big(0.2), bz], big(0.016)).block("iron", [bs - big(0.03), bs + big(0.03)], [-big(0.05), big(0.05)], [bz - big(0.04), bz + big(0.03)], 0.008);
  sh.turned("brass", [bs, 0, bz - big(0.02)], [bs, 0, bz - big(0.27)], [[0, 0], [0, 0.022], [0.06, 0.05], [0.14, 0.074], [0.3, 0.086], [0.55, 0.097], [0.75, 0.115], [0.9, 0.142], [0.97, 0.156], [1, 0.156], [1, 0.14], [0.8, 0.108], [0.4, 0.082], [0.1, 0.05]].map(([k, r]) => [k, big(r)]), 32);
  sh.rod("iron", [bs, 0, bz - big(0.08)], [bs, 0, bz - big(0.26)], big(0.008)).ball("iron", [bs, 0, bz - big(0.26)], big(0.024), 8);
  // A wheel at its side for the cord.
  sh.ring("iron", [bs, big(0.245), bz], [0, 1, 0], big(0.085), big(0.009), 24, 6);
  for (let i = 0; i < 4; i++) sh.rod("iron", [bs, big(0.245), bz], [bs + big(0.085) * Math.cos(i * PI / 2), big(0.245), bz + big(0.085) * sin(i * PI / 2)], big(0.007));
  sh.rod("iron", [bs, big(0.19), bz], [bs, big(0.25), bz], big(0.014));
  const bell = add(sh, "bell");

  yield;
  // --- The controls. ---
  const outside = new Set(group.children), hands = controls(e, add, group, metal), c = cabLines(e), [gs, , gz] = c.gauge;
  label(dial(spec.pressure / psi), [gs - 0.006, 0, gz], [0, -1, 0], [0, 0, 1], 2 * c.G, 2 * c.G, 0.6);
  label(cover(spec.name, spec.cloth), hands.book.at, hands.book.right, hands.book.up, 0.16, 0.222, 0.7);

  yield;
  // --- Names and builder's plates. ---
  const gilt = { shade: "#1a0f08" }, plateAt = look.boiler[2] + (look.smoke - look.boiler[2]) * 0.42;
  const makers = lettering(look.number, 256, 256, { ground: "#8d6424", ink: "#1b1510", size: 0.44, round: true });
  const { spans } = e;
  for (const side of both) {
    const sign = (words, [a, z], l, at, high, k = 0.86) => {
      const wide = (z - a) * k, w = 512, h = Math.round((w * high) / wide);
      outside.add(label(lettering(words, w, h, { ...gilt, size: 0.8 }), [(a + z) / 2, side * l, at], [-side, 0, 0], [0, 0, 1], wide, high));
    };
    if (look.letters) sign(look.letters, [spans.at(-1)[0] + 0.06, spans.at(-1)[1] - 0.06], W + 0.005, F + (e.road ? 0.45 : 0.5), e.road ? 0.26 : 0.2);
    if (look.tank_letters) sign(look.tank_letters, look.bunker, W - 0.034, F + 0.42, 0.3);
    if (look.numeral && spans[0][1] - spans[0][0] > 0.25) sign(look.numeral, spans[0], W + 0.005, F + 0.5, 0.2, 0.6);
    if (look.side) sign("S. & W. W. R. R.", look.side, tankFace(e) + 0.004, F + 0.36, 0.2, 0.7);
    if (look.saddle) sign(look.numeral, [cabFront + 0.35, look.boiler[2] - 0.4], tankFace(e) + 0.004, C - 0.035, 0.15, 0.3);
    label(makers, [plateAt, side * (e.R + 0.029), C], [-side, 0, 0], [0, 0, 1], 0.225, 0.225);
  }
  if (look.numeral) label(lettering(look.numeral, 128, 128, { ...gilt, size: 0.8 }), [look.smoke + 0.092, 0, C], [0, 1, 0], [0, 0, 1], e.R * 0.5, e.R * 0.5);

  // --- Things that give light. ---
  const { doorZ, doorW, doorH, lamp } = c, lampAt = e.lamp.s + e.lamp.long / 2;
  const flame = glowMaterial([1.0, 0.62, 0.22], 2.4), fireLight = glowMaterial([1.6, 0.42, 0.06]), lens = glowMaterial([1.5, 1.05, 0.5]);
  const firelit = new T.Mesh(oval(bh - 0.014, doorW * 1.02, doorZ, doorH * 1.02), fireLight);
  const headlight = new T.Mesh(oval(lampAt + 0.036, e.lamp.r, e.lamp.mid, e.lamp.r), lens);
  const wick = shop();
  wick.turned("white", [lamp[0], lamp[1], lamp[2] - 0.045], [lamp[0], lamp[1], lamp[2] + 0.02], [[0, 0.004], [0.3, 0.012], [0.7, 0.008], [1, 0.001]], 8);
  const burning = wick.mesh(flame);
  burning.geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(burning.geometry.attributes.position.count * 2).fill(0.5), 2));
  group.add(firelit, headlight, burning);
  for (const mesh of [headlight, firelit]) outside.add(mesh);

  // --- Points where sound and steam leave, in the frame of the engine. ---
  const v3 = (s, l, z) => new T.Vector3(s, z, -l), g = gearLines(wheels), { whistle, valve } = fittings(e);
  const places = {
    stack: v3(look.stack[1], 0, look.stack[2]), cab: v3(bh - 0.1, 0, doorZ), gear: v3(g.cyl * k - 0.8, 0, e.r), dome: v3(whistle[0], whistle[1], whistle[2] + 0.25),
    valve: v3(valve[0], valve[1], valve[2] + 0.2), headlamp: v3(lampAt + 0.05, 0, e.lamp.mid),
    cocks: both.flatMap((side) => [g.back + 0.05, g.front - 0.05].map((s) => v3(s * k, side * 0.75 * k, e.r - (g.bore + 0.07) * k))),
  };
  const lampPoint = v3(lamp[0] - 0.05, lamp[1], lamp[2] + 0.03), firePoint = v3(bh - 0.16, 0, doorZ + 0.05);
  // What nobody sees from the next street. Most of it is made when somebody first
  // comes near, one part in each frame.
  const small = group.children.filter((mesh) => mesh.visible && !outside.has(mesh));
  const lazy = [
    [() => inside(e), "inside"], [() => trim(e), "trim"], [() => gearTrim(wheels), "springs", under],
    ...(trail ? [[() => trailTrim(wheels), "brakes", trail]] : []), [() => glass(e), "glass"],
  ];
  let near = null, swing = 0; // swing is how far the bell has come into its swing
  const detail = (on) => {
    if (near !== on) for (const mesh of small) mesh.visible = on;
    near = on;
    if (!on || !lazy.length) return false;
    const [make, name, parent = group] = lazy.shift(), mesh = add(make(), name, parent);
    if (name === "glass") {
      mesh.material = engineMaterial(uniforms, null, 1, true);
      mesh.renderOrder = 1;
    }
    group.updateMatrixWorld(true);
    small.push(mesh);
    return true;
  };
  detail(false);

  const { throttle, reverse, brake, cocks, sand, damper, blower, door, whistleCord, bellCord, needle: hand, water } = moving;
  return {
    group, moving, places, hot, detail, grabs: hands.grabs,
    // One can lean out from the door to the last window.
    cab: { floor: F, back: cabBack, front: bh, half: W, eye: [bh - 1.02, -0.28], step: (e.way[0] + e.way[1]) / 2, lean: [(look.door ?? look.windows[0])[0], look.windows.at(-1)[1]] },
    pivots: e.bogie ? [look.axles[1], middle] : e.road && trail ? [mean(look.axles), middle] : look.guides?.length > 1 ? [mean(look.guides), mean(look.axles)] : [look.axles[0] - 0.05, look.axles.at(-1) + 0.05],
    drive: e.bogie ? drive : null, trail,
    // All that turns under her, each with how far from her rear it stands. follow() sets them on a line
    // when she herself stands there, see setOnLine() in trains.js. A pair of guiding wheels also swings aside.
    trucks: [[e.bogie ? drive : null, look.axles[1]], [trail, middle], [guide, look.guides && mean(look.guides)]].filter(([node]) => node),
    follow(line, rear) {
      const { position: { x, z }, rotation: { y: yaw } } = group;
      for (const [node, s] of this.trucks) {
        const [a, b] = line.at(rear + s);
        node.rotation.y = wrap(line.heading(rear + s, 1) - yaw);
        if (node === guide) node.position.z = ((a - x) * sin(yaw) - (b + z) * Math.cos(yaw)) / k;
      }
    },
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
      // Light. The fire shows when its door is open, and under the pan.
      const glow = loco.fire.glow, wide = min(1, abs(door.rotation.y) / 1.2);
      const pulse = 1 + 0.5 * loco.beat * max(0, sin(theta * 4));
      fireLight.uniforms.power.value = max(0.02, glow * 1.25 * pulse);
      fireLight.uniforms.time.value = lens.uniforms.time.value = flame.uniforms.time.value = time;
      lens.uniforms.power.value = ctl.lamp ? 1.5 : 0.02;
      uniforms.flicker.value = 0.94 + 0.05 * sin(time * 11.3) + 0.04 * sin(time * 17.9 + 1);
      uniforms.firePower.value = glow * pulse * (0.012 + 0.2 * wide) * (0.9 + 0.12 * sin(time * 8.1) + 0.1 * sin(time * 21));
      group.updateMatrixWorld(true);
      uniforms.lamp.value.copy(lampPoint).applyMatrix4(group.matrixWorld);
      uniforms.fire.value.copy(firePoint).applyMatrix4(group.matrixWorld);
    },
  };
}
// The same engine with every length a k-th of it. The rest of her look are names and counts.
function shrunk(spec, k) {
  const small = (x) => (Array.isArray(x) ? x.map(small) : typeof x === "number" ? x / k : x), counts = ["main", "open", "arms", "bell_size", "gauge"];
  return {
    ...spec, bore: spec.bore / k, stroke: spec.stroke / k, drivers: spec.drivers / k, length: spec.length / k,
    look: Object.fromEntries(Object.entries(spec.look).map(([name, x]) => [name, counts.includes(name) ? x : small(x)])),
  };
}
function oval(s, wide, z, high) {
  const pos = [], uv = [], n = 28;
  for (let i = 0; i < n; i++)
    for (const q of [null, i, i + 1]) {
      const a = (q * 2 * PI) / n, x = q === null ? 0 : Math.cos(a), y = q === null ? 0 : sin(a);
      pos.push(s, z + high * y, wide * x);
      uv.push(0.5 + x / 2, 0.5 + y / 2);
    }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  geometry.computeBoundingSphere();
  return geometry;
}
