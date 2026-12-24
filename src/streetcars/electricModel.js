import * as T from "three";
import { headlamp, headlampAt, lines, roofAt } from "../later/fleet/electricCar.js";
import { wheel } from "../later/fleet/rolling.js";
import { lettering } from "../machinery/drawings.js";
import { drawing, engineMaterial, glowMaterial, plate, rect, shop } from "../machinery/workshop.js";
import { POINTS } from "./electric.js";
// The electric car as one boards it. Its outside is the drawing of the fleet,
// src/later/fleet/electricCar.js, without what moves. Here are the wheels, the pole, the
// platform with its handles, and the inside. No photograph shows a platform from behind.
// On one of Second Street (UW boydBraas 96) the motorman has a hand on each of two
// cranks, as here. The shape of the stand and what is inside are common practice.
const { PI, abs, asin, cos, exp, max, min, sin } = Math;
const both = [-1, 1];
const order = (a, b) => (a < b ? [a, b] : [b, a]);
const SWEEP = 3.7; // radians of the rheostat handle from the first point to the last

const cover = () => drawing(192, 264, (c) => {
  c.fillStyle = "#2b3a33";
  c.fillRect(0, 0, 192, 264);
  c.strokeStyle = c.fillStyle = "#e3c37b";
  c.lineWidth = 3;
  c.strokeRect(10, 10, 172, 244);
  c.textAlign = "center";
  for (const [text, y, size] of [["RULES", 62, 32], ["for the running of", 92, 15], ["ELECTRIC", 124, 25], ["CARS", 152, 25], ["———", 178, 16], ["MOTORMEN", 206, 14], ["AND CONDUCTORS", 224, 14]]) {
    c.font = `bold ${size}px Georgia, serif`;
    c.fillText(text, 96, y, 150);
  }
});

// Where the things on the front platform are.
export function stands(o) {
  const q = lines(o), s = q.h - (o.vestibule ? 0.38 : 0.34), F = q.platform;
  return {
    F, s, handle: [s, 0.33, F + 1.05], reverse: [s, 0.6, F + 0.98], brake: [s, -0.42, F + 1.08],
    gong: [s - 0.2, 0.06, F], sand: [s + 0.05, -0.12, F + 0.45],
    breaker: [s - 0.12, 0.16, min(F + 2.08, roofAt(o, s - 0.12, 0.16) - 0.05)],
    lamps: [q.half + 0.045, 0.36, q.z + 1.42], book: [q.half + 0.05, -0.62, q.z + 0.5],
    cleat: [-q.h + 0.32, 0.28, F + 1.02],
  };
}

export function buildElectric(spec) {
  const o = spec.cars[0], q = lines(o), at = stands(o), { h, half, w, z, top, r } = q, { F } = at;
  const uniforms = { lamp: { value: new T.Vector3() }, fire: { value: new T.Vector3() }, lampPower: { value: 0 }, firePower: { value: 0 }, flicker: { value: 1 } };
  const metal = engineMaterial(uniforms), hot = engineMaterial({ ...uniforms, lift: { value: 1 } });
  const group = new T.Group(), body = new T.Group(), moving = {}, grabs = [], made = [metal, hot];
  group.name = spec.name ?? "Electric car";
  body.rotation.order = "YZX";
  group.add(body);
  const add = (sh, name, parent = body) => {
    const mesh = sh.mesh(metal, name);
    if (parent !== body) mesh.position.sub(parent.position);
    parent.add(mesh);
    return (moving[name] = mesh);
  };
  const grab = (name, node, [s, l, y], [ds, dl, dy]) => {
    const mesh = new T.Mesh(new T.BoxGeometry(ds, dy, dl), metal);
    mesh.position.set(s, y, -l).sub(node.position);
    mesh.visible = false;
    mesh.name = name;
    node.add(mesh);
    grabs.push(mesh);
  };
  const keep = (m) => { made.push(m); return m; };

  // --- The outside: a plain form for afar, and one with open windows for near by. ---
  const signs = new T.Group(), painted = new Map();
  body.add(signs);
  const letter = ({ text, at: p, side = 1, face, wide, high, ink }) => {
    const key = [text, wide, high, ink].join();
    if (!painted.has(key)) painted.set(key, keep(engineMaterial(uniforms, lettering(text, min(1024, Math.round((64 * wide) / high)), 64, { ink }), 1)));
    signs.add(plate(painted.get(key), p, face ? [0, face, 0] : [-side, 0, 0], [0, 0, 1], wide, high));
  };
  const plain = shop();
  o.draw(plain, { ...o, bare: true }, false, () => {});
  const far = add(plain, "far");

  // --- Wheels, that turn by the way they have run. ---
  const axles = both.map((k) => {
    const s = (k * o.base) / 2, sh = shop([s, 0, r]);
    for (const side of both) wheel(sh, s, side * q.gauge, r, side, true, { arms: 8, wide: 0.08 });
    return add(sh, k > 0 ? "front axle" : "rear axle");
  });

  // --- The pole on its base, that a person can pull down by the rope. ---
  const [bs, , bz] = q.base, long = q.pole, swivel = new T.Group();
  swivel.position.set(bs, bz, 0);
  swivel.rotation.order = "YZX";
  body.add(swivel);
  let sh = shop([bs, 0, bz]);
  sh.turned("cast", [bs, 0, bz - 0.24], [bs, 0, bz - 0.05], [[0, 0.14], [0.3, 0.14], [0.35, 0.075], [1, 0.06]], 14, 1);
  add(sh, "base");
  sh = shop([bs, 0, bz]);
  sh.turned("ash", [bs, 0, bz], [bs - long + 0.12, 0, bz], [[0, 0.03], [0.3, 0.031], [1, 0.017]], 8).block("iron", [bs - 0.24, bs + 0.18], [-0.045, 0.045], [bz - 0.05, bz + 0.05], 0.01);
  // Springs behind the pivot pull the pole up.
  for (const side of both) for (let i = 0; i < 9; i++) sh.ring("worn", [bs + 0.2 + i * 0.03, side * 0.055, bz + 0.03], [1, 0, 0], 0.026, 0.007, 8, 3);
  sh.rod("iron", [bs + 0.16, -0.09, bz + 0.03], [bs + 0.16, 0.09, bz + 0.03], 0.012).rod("iron", [bs + 0.48, -0.09, bz + 0.03], [bs + 0.48, 0.09, bz + 0.03], 0.012);
  // The harp with its grooved wheel.
  const tip = bs - long;
  for (const side of both) sh.box("brass", [tip - 0.05, tip + 0.14], order(side * 0.022, side * 0.032), [bz - 0.02, bz + 0.02]);
  sh.turned("bronze", [tip, -0.02, bz], [tip, 0.02, bz], [[0, 0], [0, 0.058], [0.2, 0.058], [0.5, 0.042], [0.8, 0.058], [1, 0.058], [1, 0]], 16);
  const pole = add(sh, "trolley pole", swivel);
  pole.position.set(0, 0, 0);
  sh = shop();
  sh.turned("rope", [0, 0, 0], [1, 0, 0], [[0, 0.007], [1, 0.007]], 5);
  const rope = add(sh, "line"), wire = new T.Object3D(), cleat = new T.Vector3(at.cleat[0], at.cleat[2], -at.cleat[1]);
  wire.position.set(tip - bs, 0, 0);
  pole.add(wire);
  const arc = keep(glowMaterial([1.4, 2.2, 5], 3)), star = new T.Mesh(new T.OctahedronGeometry(0.05), arc);
  star.position.set(tip - bs, 0.06, 0);
  star.visible = false;
  pole.add(star);

  // --- The headlamp, on the front that looks ahead. ---
  sh = shop();
  headlamp(sh, o, 1, true);
  add(sh, "lamp box");
  const [ls, , lz] = headlampAt(o), lens = keep(glowMaterial([1.5, 1.0, 0.45])), round = new T.Mesh(new T.CircleGeometry(0.088, 20).rotateY(PI / 2), lens);
  round.position.set(ls + 0.174, lz, 0);
  body.add(round);

  // --- What the motorman has in hand. ---
  const outside = new Set(body.children);
  const crank = (name, [s, l, y], reach, { paint = "brass", knob = 0.1, thick = 0.014 } = {}) => {
    const c = shop([s, l, y]);
    c.turned(paint, [s, l, y - 0.03], [s, l, y + 0.045], [[0, 0.03], [0.6, 0.032], [0.75, 0.024], [1, 0.012]], 14, 1);
    c.pipe(paint, [[s, l, y + 0.01], [s - reach * 0.5, l, y + 0.035], [s - reach, l, y + 0.03]], thick, { bend: 0.05, n: 8 });
    c.turned("walnut", [s - reach, l, y + 0.035], [s - reach, l, y + 0.045 + knob], [[0, 0.013], [0.2, 0.02], [0.6, 0.023], [0.9, 0.02], [1, 0.008]], 12, 1);
    const node = add(c, name);
    grab(name, node, [s - reach * 0.6, l, y + 0.05], [reach * 1.1 + 0.08, 0.12, 0.2]);
    return node;
  };
  const handle = crank("handle", at.handle, 0.21);
  const reverse = crank("reverse", at.reverse, 0.12, { knob: 0.05, thick: 0.011 });
  const brake = crank("brake", at.brake, 0.25, { knob: 0.13, thick: 0.017 });
  sh = shop(at.gong);
  sh.turned("worn", at.gong, [at.gong[0], at.gong[1], F + 0.07], [[0, 0.013], [0.7, 0.013], [0.72, 0.03], [1, 0.028]], 12, 1);
  const pin = add(sh, "gong");
  grab("gong", pin, [at.gong[0], at.gong[1], F + 0.06], [0.14, 0.14, 0.12]);
  sh = shop(at.sand);
  sh.rod("iron", at.sand, [at.sand[0], at.sand[1], F + 0.82], 0.011).ball("brass", [at.sand[0], at.sand[1], F + 0.84], 0.024, 8);
  const sand = add(sh, "sand");
  grab("sand", sand, [at.sand[0], at.sand[1], F + 0.72], [0.1, 0.1, 0.3]);
  const [ks, kl, kz] = at.breaker;
  sh = shop([ks, kl - 0.05, kz - 0.06]);
  sh.box("copper", [ks - 0.12, ks], [kl - 0.056, kl - 0.044], [kz - 0.075, kz - 0.045]).turned("walnut", [ks - 0.11, kl - 0.05, kz - 0.06], [ks - 0.23, kl - 0.05, kz - 0.06], [[0, 0.012], [0.3, 0.019], [0.9, 0.018], [1, 0.006]], 10, 1);
  const knife = add(sh, "breaker");
  grab("breaker", knife, [ks - 0.12, kl - 0.02, kz - 0.06], [0.28, 0.14, 0.12]);
  const [ss, sl, sz] = at.lamps;
  sh = shop([ss, sl, sz]);
  sh.turned("brass", [ss - 0.02, sl, sz], [ss + 0.02, sl, sz], [[0, 0.036], [0.6, 0.034], [1, 0.016]], 16, 1).block("walnut", [ss + 0.018, ss + 0.036], [sl - 0.008, sl + 0.008], [sz - 0.026, sz + 0.026], 0.004);
  const key = add(sh, "lamps");
  grab("lamps", key, at.lamps, [0.1, 0.1, 0.12]);
  // The rule book on its hook. Its cloth hangs with it.
  const [us, ul, uz] = at.book;
  sh = shop(at.book);
  sh.block("leather", [us - 0.012, us + 0.012], [ul - 0.085, ul + 0.085], [uz - 0.115, uz + 0.115], 0.003).ring("rope", [us, ul, uz + 0.13], [1, 0, 0], 0.02, 0.003, 10, 3);
  const book = add(sh, "manual"), front = plate(keep(engineMaterial(uniforms, cover(), 0.7)), [0.0135, 0, 0], [0, 1, 0], [0, 0, 1], 0.16, 0.22);
  book.add(front);
  grab("manual", book, at.book, [0.08, 0.2, 0.27]);
  // The rope, where a hand would take it on the rear platform.
  sh = shop(at.cleat);
  const [cs, cl, cz] = at.cleat;
  sh.block("iron", [cs - 0.05, cs + 0.05], [cl - 0.01, cl + 0.01], [cz - 0.1, cz - 0.08], 0.004);
  for (let i = 0; i < 5; i++) sh.ring("rope", [cs, cl, cz - 0.12 - i * 0.012], [0.1, 0, 1], 0.05, 0.007, 12, 4);
  sh.turned("rope", [cs, cl, cz + 0.02], [cs, cl, cz + 0.14], [[0, 0.007], [0.3, 0.015], [0.7, 0.015], [1, 0.007]], 7);
  const tail = add(sh, "pole");
  grab("pole", tail, [cs, cl, cz + 0.12], [0.16, 0.16, 0.5]);

  // --- Lamps: three along the ceiling and one under each hood, five in a row. ---
  const bulb = keep(glowMaterial([1.5, 0.86, 0.34], 1)), ceiling = roofAt(o, 0, 0) - (o.monitor ? -0.12 : 0.1);
  const hood = [q.half + 0.62, 0, roofAt(o, q.half + 0.62, 0) - 0.16], places = [[-half * 0.6, 0, ceiling], [0, 0, ceiling], [half * 0.6, 0, ceiling], hood, [-hood[0], 0, hood[2]]];
  const bulbs = new T.InstancedMesh(new T.SphereGeometry(0.034, 10, 8), bulb, 5);
  places.forEach(([s, l, y], i) => bulbs.setMatrixAt(i, new T.Matrix4().makeTranslation(s, y, -l)));
  body.add(bulbs);

  // Most of it is made when somebody first comes near, one part in each frame.
  const small = body.children.filter((m) => !outside.has(m));
  let near = null;
  const lazy = [
    () => { const b = shop(); o.draw(b, { ...o, bare: true, open: true }, true, letter); return add(b, "near"); },
    () => add(platforms(o, q, at), "platforms"),
    () => add(inside(o, q, places), "inside"),
    () => { const m = add(panes(o, q), "glass"); m.material = keep(engineMaterial(uniforms, null, 1, true)); m.renderOrder = 1; return m; },
  ];
  const see = () => {
    for (const m of small) m.visible = near;
    const open = near && small.some((m) => m.name === "near");
    far.visible = !open;
    signs.visible = !!open;
  };
  const detail = (on) => {
    if (near !== on) { near = on; see(); }
    if (!on || !lazy.length) return false;
    small.push(lazy.shift()());
    see();
    return true;
  };
  detail(false);

  // --- What the car does. ---
  const level = asin(min(0.95, (o.pole - 0.05 - bz) / long)), hook = 0.05, v3 = (s, l, y) => new T.Vector3(s, y, -l);
  const lampPoint = v3(0, 0, ceiling - 0.45), hoodPoint = v3(...hood), end = new T.Vector3(), spare = new T.Vector3(), ahead = new T.Vector3(1, 0, 0);
  let pitch = level, yaw = 0, wild = 0;
  function trolley(car, time, dt) {
    let to = level, turn = 0;
    const { route, swing = 0 } = car, reach = long * cos(level) - bs;
    if (route) {
      // The wire hangs over the middle of the track, also where the car stands across it.
      const { way } = car, s = car.s - (way * car.length) / 2, m = route.rail(s, way), a = route.heading(s, o.base / 2) + (way < 0 ? PI : 0), p = route.rail(s - way * reach, way);
      const x = p[0] - m[0], y = p[1] - m[1], off = -x * sin(a) + y * cos(a), dz = p[2] - m[2] + route.grade(s, o.base / 2) * way * reach;
      turn = -asin(max(-0.6, min(0.6, off / reach)));
      to = asin(max(0.1, min(0.97, (o.pole - 0.05 - bz + max(-1, min(1, dz))) / long)));
    }
    wild += ((car.pole === "wild" ? 1 : 0) - wild) * min(1, dt * 5);
    if (car.pole === "wild") to = min(1.15, level + 0.32) + 0.12 * sin(time * 7) * exp(-3 * wild) + 0.02 * sin(time * 1.9), turn = turn * 0.4 + 0.16 * sin(time * 1.3);
    if (car.pole === "hook") to = hook, turn = 0;
    if (car.pole === "hand") {
      const k = car.ctl.pole ? 1 - car.moment / 3 : 0;
      to = car.ctl.pole ? level - 0.16 * (1 - k) : hook;
      turn += car.ctl.pole ? 0.07 * sin(time * 3.1) * (1 - k) : 0;
    }
    if (swing > 0) {
      // Pulled down clear of the wire, walked half round, and let up again.
      const k = 1 - swing / 7, walk = max(0, min(1, (k - 0.15) / 0.65));
      to = level - 0.2 * min(1, k / 0.12, (1 - k) / 0.14);
      yaw = turn = PI * (1 - walk * walk * (3 - 2 * walk));
    }
    const ease = 1 - exp(-dt * 9);
    pitch += (to - pitch) * ease;
    yaw += (turn - yaw) * ease;
    swivel.rotation.set(0, yaw, -pitch);
    // The rope hangs from the harp to the rear platform. While the pole goes round, a man holds it.
    const x = bs - long * cos(pitch) * cos(yaw), l = -long * cos(pitch) * sin(yaw);
    end.set(x, bz + long * sin(pitch) - 0.05, -l);
    if (swing > 0) spare.set(x * 1.05, 1.5, -l * 1.3 - (abs(yaw) > 0.05 ? 0 : cl)); else spare.copy(cleat);
    rope.position.copy(spare);
    end.sub(spare);
    rope.scale.x = end.length();
    rope.quaternion.setFromUnitVectors(ahead, end.normalize());
  }
  const dash = headlampAt(o);
  return {
    group, bodies: [body], hot, grabs, moving, detail,
    cab: {
      floor: F, back: -h + 0.12, front: h + 0.12, half: w, eye: [at.s - 0.64, 0.02], step: half + 0.35, lean: [half + 0.05, h - 0.4], pitch: -0.44, // enough to see the handles
      // Between the platforms one walks in the aisle, on a floor that may lie higher.
      aisle: { back: -half - 0.05, front: half + 0.05, half: 0.3, floor: z },
    },
    places: {
      wire: v3(bs - long * cos(level), 0, o.pole), gear: v3(0, 0, r), cab: v3(at.s, 0.1, F + 1.05), gong: v3(at.gong[0], at.gong[1], F - 0.12),
      headlamp: v3(dash[0] + 0.2, 0, dash[2]), hood: v3(...hood),
    },
    show(car, time, dt) {
      const { ctl } = car, ease = 1 - exp(-dt * 14), to = (node, k, v) => { node[k] += (v - node[k]) * ease; };
      for (const a of axles) a.rotation.z = -car.theta;
      trolley(car, time, dt);
      to(handle.rotation, "y", -0.5 + (ctl.handle / POINTS) * SWEEP);
      to(reverse.rotation, "y", ctl.reverse * 0.75);
      to(brake.rotation, "y", -0.6 - ctl.brake * 9.4);
      to(pin.position, "y", F - 0.035 * ctl.gong);
      to(sand.rotation, "z", ctl.sand ? -0.42 : 0.1);
      to(knife.rotation, "z", ctl.breaker ? 0 : 0.95);
      to(key.rotation, "x", ctl.lamps ? PI / 2 : 0);
      to(tail.position, "y", cz + (car.pole === "wire" ? 0 : -0.06));
      const light = ctl.lamps ? car.light : 0;
      bulb.uniforms.power.value = max(0.03, light * 1.7);
      bulb.uniforms.time.value = arc.uniforms.time.value = lens.uniforms.time.value = time;
      lens.uniforms.power.value = ctl.headlamp ? 1.5 : 0.03;
      uniforms.lampPower.value = 0.95 * light + 0.6 * car.flash;
      uniforms.firePower.value = 0.28 * light;
      star.visible = car.flash > 0.03;
      star.scale.setScalar(0.4 + 2.2 * car.flash);
      star.rotation.set(time * 31, time * 47, 0);
      body.updateMatrixWorld(true);
      uniforms.lamp.value.copy(lampPoint).applyMatrix4(body.matrixWorld);
      uniforms.fire.value.copy(hoodPoint).applyMatrix4(body.matrixWorld);
    },
    dispose() {
      group.removeFromParent();
      group.traverse((m) => m.geometry?.dispose());
      for (const m of made) { m.uniforms?.drawn?.value?.dispose?.(); m.dispose(); }
    },
  };
}

// What stands fast on both platforms. The cranks are carried from one to the other.
function platforms(o, q, at) {
  const b = shop(), { F, s } = at, { half, w } = q;
  b.open = 5;
  for (const way of both) {
    const S = way * s, L = (l) => way * l;
    // The stand of the rheostat: a cast column, a round top with a stud for each point,
    // and below it the shaft with the drum, whose rope pulls the rheostat round.
    const [, hl, hz] = at.handle, [, rl, rz] = at.reverse, [, bl, bzz] = at.brake;
    b.turned("cast", [S, L(hl), F], [S, L(hl), hz - 0.03], [[0, 0.1], [0.03, 0.1], [0.06, 0.05], [0.86, 0.038], [0.92, 0.07], [0.96, 0.125], [1, 0.125], [1, 0]], 18);
    b.circle("brass", [S, L(hl), hz - 0.03], [0, 0, 1], 0.104, POINTS + 4, 0.008, 0.8);
    b.turned("cast", [S, L(rl), F], [S, L(rl), rz - 0.03], [[0, 0.07], [0.03, 0.07], [0.06, 0.03], [0.9, 0.026], [0.94, 0.07], [1, 0.07], [1, 0]], 14);
    b.block("cast", [S - 0.03, S + 0.03], order(L(hl), L(rl)), [F + 0.5, F + 0.55], 0.01);
    for (const l of [-0.045, 0.045]) b.rod("rope", [S + way * 0.05, L(hl) + l, F + 0.004], [S + way * 0.03, L(hl) + l, F + 0.32], 0.006, 0.006, 5);
    // The brake staff, held to the dash, with its ratchet and the dog that a foot kicks in.
    b.rod("iron", [S, L(bl), F - 0.2], [S, L(bl), bzz - 0.03], 0.017, 0.017, 10).turned("iron", [S, L(bl), bzz - 0.14], [S, L(bl), bzz - 0.08], [[0, 0.03], [1, 0.03]], 12, 1);
    b.block("iron", order(S, S + way * 0.24), [L(bl) - 0.012, L(bl) + 0.012], [bzz - 0.13, bzz - 0.1], 0.004);
    const teeth = Array.from({ length: 32 }, (_, i) => { const a = (i * PI) / 16, k = i % 2 ? 0.056 : 0.07; return [S + k * cos(a), L(bl) + k * sin(a)]; });
    b.cut("worn", "z", [F + 0.02, F + 0.045], teeth, { bevel: 0.002 });
    b.cut("iron", "z", [F + 0.018, F + 0.048], [[S - way * 0.16, L(bl) - 0.09], [S - way * 0.13, L(bl) - 0.09], [S - way * 0.055, L(bl) - 0.03], [S - way * 0.07, L(bl) - 0.015]]);
    // The gong hangs under the floor, below its pin.
    b.turned("bronze", [way * at.gong[0], L(at.gong[1]), F - 0.1], [way * at.gong[0], L(at.gong[1]), F - 0.2], [[0, 0], [0.05, 0.03], [0.3, 0.1], [0.75, 0.135], [1, 0.14], [0.95, 0.13], [0.3, 0.09]], 18);
    b.box("walnut", order(way * (at.sand[0] - 0.06), way * (at.sand[0] + 0.06)), [L(at.sand[1]) - 0.025, L(at.sand[1]) + 0.025], [F + 0.4, F + 0.46]);
    b.rod("iron", [way * at.sand[0], L(at.sand[1]), F], [way * at.sand[0], L(at.sand[1]), F + 0.41], 0.009, 0.009, 6);
    // The switch under the hood, on a board of slate, with the wire that comes to it.
    const [ks, kl, kz] = at.breaker, K = way * ks;
    b.block("black", [K - 0.13, K + 0.06], [L(kl) - 0.09, L(kl) + 0.09], [kz - 0.035, kz], 0.006);
    for (const x of [-0.09, 0]) b.block("copper", [K + way * x - 0.012, K + way * x + 0.012], order(L(kl - 0.07), L(kl - 0.03)), [kz - 0.075, kz - 0.03], 0.002);
    b.pipe("black", [[K, L(kl + 0.05), kz - 0.02], [K + way * 0.05, L(0.5), roofAt(o, ks, 0.5) - 0.05], [way * (half + 0.1), L(0.8), roofAt(o, half, 0.8) - 0.05], [way * (half + 0.04), L(w - 0.14), q.head], [way * (half + 0.04), L(w - 0.14), F]], 0.011, { n: 6 });
    // Slats underfoot, and the stem of the lamp.
    for (let l = -w + 0.28; l < w - 0.24; l += 0.13) b.box("weather", order(way * (half + 0.06), way * (q.h - 0.52)), [l, l + 0.05], [F, F + 0.012]);
    const [xs, , xz] = [q.half + 0.62, 0, roofAt(o, q.half + 0.62, 0)];
    b.turned("brass", [way * xs, 0, xz - 0.01], [way * xs, 0, xz - 0.13], [[0, 0.05], [0.12, 0.05], [0.2, 0.012], [0.7, 0.012], [0.75, 0.024], [1, 0.02]], 12);
    if (o.vestibule) {
      // A bench on the off side of each open end.
      const l = -way * (w - 0.1), a = way * (half + 0.12), c = way * (q.h - 0.75), y = q.z;
      const inn = (x) => l + way * x;
      b.box(o.panel, order(a, c), order(inn(0.4), inn(0.43)), [y, y + 0.4]);
      for (let i = 0; i < 5; i++) b.box("ash", order(a, c), order(inn(0.07 + i * 0.08), inn(0.135 + i * 0.08)), [y + 0.42, y + 0.445]);
      for (let i = 0; i < 4; i++) b.box("ash", order(a, c), order(inn(0.0 + i * 0.008), inn(0.022 + i * 0.008)), [y + 0.82 - i * 0.09, y + 0.89 - i * 0.09]);
      for (const x of [a, c]) b.box("walnut", [x - 0.02, x + 0.02], order(inn(0), inn(0.43)), [y, y + 0.44]);
    }
  }
  return b;
}

// The room: two long benches, slats on the floor, rails with straps, a ribbed ceiling.
function inside(o, q, places) {
  const b = shop(), { half, w, z, sill, head, top, m, ms, crown } = q, d = o.body / o.windows;
  b.open = 3;
  for (let i = 0; i < 11; i++) { const l = -0.52 + i * 0.1; b.shade = 0.85 + 0.3 * abs(sin(i * 57)); b.box("floor", [-half + 0.03, half - 0.03], [l, l + 0.06], [z, z + 0.018]); }
  b.shade = 1;
  b.box("floor", [-half, half], [-w + 0.2, w - 0.2], [z - 0.02, z]);
  for (const side of both) {
    const L = (x) => side * (w - x), span = [-half + 0.05, half - 0.05];
    b.box("ash", span, order(L(0.5), L(0.53)), [z, z + 0.4]);
    for (let i = 0; i < 6; i++) b.box("ash", span, order(L(0.14 + i * 0.07), L(0.2 + i * 0.07)), [z + 0.41 + 0.004 * i, z + 0.435 + 0.004 * i]);
    for (let i = 0; i < 5; i++) b.box("ash", span, order(L(0.1 + 0.012 * i), L(0.118 + 0.012 * i)), [z + 0.72 - i * 0.055, z + 0.765 - i * 0.055]);
    b.block("walnut", span, order(L(0.06), L(0.12)), [sill - 0.035, sill + 0.005], 0.008);
    b.box("walnut", span, order(L(0.055), L(0.075)), [head + 0.02, head + 0.08]);
    for (let i = 0; i < o.windows; i++) {
      // The sash, let down for the summer as in the photograph, and two bars across the hole.
      const a = -half + i * d + 0.05, c = a + d - 0.1;
      if (o.arch) b.box("walnut", [a, c], order(L(0.04), L(0.05)), [sill, sill + 0.055]);
      else { b.cut("walnut", "l", order(L(0.03), L(0.05)), rect(a, c, sill, head), { holes: [rect(a + 0.045, c - 0.045, sill + 0.06, head - 0.045)] }); }
      if (o.vestibule) for (const y of [0.16, 0.27]) b.rod("iron", [a, L(0.065), sill + y], [c, L(0.065), sill + y], 0.006, 0.006, 5);
    }
    // A rail over each bench, with straps to hang on to.
    const l = side * (w * 0.5 - 0.04), y = top - 0.06;
    b.rod("ash", [-half + 0.05, l, y], [half - 0.05, l, y], 0.018, 0.018, 8);
    const n = Math.round(o.body / 0.55);
    for (let i = 0; i < n; i++) {
      const s = -half + ((i + 0.5) * o.body) / n;
      for (const x of both) b.face("leather", [s - 0.016, l + x * 0.021, y + 0.01], [s + 0.016, l + x * 0.021, y + 0.01], [s + 0.016, l + x * 0.012, y - 0.26], [s - 0.016, l + x * 0.012, y - 0.26]);
      b.box("leather", [s - 0.045, s + 0.045], [l - 0.012, l + 0.012], [y - 0.29, y - 0.265]);
    }
  }
  // Ribs under the roof, and the well of the deck.
  const n = Math.round(o.body / 0.6);
  for (let i = 0; i <= n; i++) {
    const s = -half + 0.05 + ((o.body - 0.1) * i) / n, line = (from, to, lift) => Array.from({ length: 5 }, (_, j) => { const l = from + ((to - from) * j) / 4; return [l, roofAt(o, s, l) + lift]; });
    for (const side of both) b.cut("ash", "s", [s - 0.015, s + 0.015], [...line(side * (w - 0.04), side * m, -0.012), ...line(side * m, side * (w - 0.04), -0.045)]);
    if (o.monitor && abs(s) < ms) b.box("ash", [s - 0.015, s + 0.015], [-m, m], [crown - 0.01, crown + 0.015]);
  }
  if (o.monitor) for (const side of both) b.block("walnut", [-half + 0.03, half - 0.03], order(side * m, side * (m - 0.035)), [roofAt(o, 0, m) - 0.05, roofAt(o, 0, m)], 0.008);
  // Two irons across the deck carry the lamps.
  for (const [s, , y] of places.slice(0, 3)) {
    b.rod("brass", [s, -m, y + 0.09], [s, m, y + 0.09], 0.008, 0.008, 6);
    b.turned("brass", [s, 0, y + 0.1], [s, 0, y + 0.028], [[0, 0.03], [0.3, 0.03], [0.4, 0.016], [0.7, 0.024], [1, 0.02]], 10);
    b.turned("white", [s, 0, y + 0.07], [s, 0, y + 0.03], [[0, 0.02], [1, 0.11]], 14);
  }
  // Cord to the conductor's bell, along the ceiling and out over both platforms.
  b.pipe("rope", [[-half - 0.7, 0.1, top + 0.04], [-half, 0.1, top + 0.02], [0, 0.1, top], [half, 0.1, top + 0.02], [half + 0.7, 0.1, top + 0.04]], 0.005, { n: 4 });
  return b;
}
// The windows of the ends, and those of the sides where they are up.
function panes(o, q) {
  const { half, w, z, sill, head, h } = q, pos = [];
  const pane = (a, c, e, g) => { for (const p of [a, c, e, a, e, g]) pos.push(p[0], p[2], -p[1]); };
  for (const way of both) {
    for (const k of both) pane([way * half, k * 0.43, sill], [way * half, k * (w - 0.17), sill], [way * half, k * (w - 0.17), head - 0.06], [way * half, k * 0.43, head - 0.06]);
    if (!o.arch) for (let i = 0; i < o.windows; i++) { const d = o.body / o.windows, a = -half + i * d + 0.05, l = way * (w - 0.04); pane([a, l, sill], [a + d - 0.1, l, sill], [a + d - 0.1, l, head], [a, l, head]); }
    if (o.vestibule) {
      const plan = [[h - 0.32, -(w - 0.06)], [h - 0.06, -0.4], [h - 0.06, 0.4], [h - 0.32, w - 0.06]];
      for (let i = 1; i < 4; i++) { const [a, c] = [plan[i - 1], plan[i]]; pane([way * a[0], a[1], z + 0.98], [way * c[0], c[1], z + 0.98], [way * c[0], c[1], head], [way * a[0], a[1], head]); }
    }
  }
  return {
    mesh(material, name) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
      g.setAttribute("uv", new T.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
      g.computeVertexNormals();
      g.computeBoundingSphere();
      return Object.assign(new T.Mesh(g, material), { name });
    },
  };
}
