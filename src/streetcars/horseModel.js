import * as T from "three";
import { ABREAST, HITCH, LEAD, axles as wheelbase, hitch } from "../later/fleet/streetcars.js";
import { wheel } from "../later/fleet/rolling.js";
import { lettering } from "../machinery/drawings.js";
import { pair } from "../machinery/horses.js";
import { drawing, engineMaterial, glowMaterial, plate, shop } from "../machinery/workshop.js";
import { clamp } from "../maths.js";
import { ROUND } from "./horse.js";
// The horse car as one boards it. Its outside is the drawing of the fleet,
// src/later/fleet/streetcars.js, without what moves. Here are the wheels, what the driver has
// at hand, and the horses, which go on the road and not on the car. EB shows a driver on the
// front platform with the lines in the hands. The brake crank and the gong are common practice.
const { PI, atan, cos, exp, max, min, sin } = Math;
const both = [-1, 1];

const cover = () => drawing(192, 264, (c) => {
  c.fillStyle = "#4a2018";
  c.fillRect(0, 0, 192, 264);
  c.strokeStyle = c.fillStyle = "#e3c37b";
  c.lineWidth = 3;
  c.strokeRect(10, 10, 172, 244);
  c.textAlign = "center";
  for (const [text, y, size] of [["RULES", 62, 32], ["for the driving of", 92, 15], ["HORSE", 124, 27], ["CARS", 153, 27], ["———", 178, 16], ["DRIVERS", 206, 14], ["AND CONDUCTORS", 224, 14]]) {
    c.font = `bold ${size}px Georgia, serif`;
    c.fillText(text, 96, y, 150);
  }
});

// Where the things on the front platform are. F is its floor, back the wall or bench behind it.
export function stands(o) {
  const h = o.long / 2, w = o.wide / 2, F = o.body ? o.floor - 0.06 : o.floor, back = o.body ? o.body / 2 : h - (o.ends ?? 0.9);
  return {
    h, w, F, back, rail: F + 0.95, // the top of the dash
    brake: [h - 0.18, w * 0.35, F + 1.15], gong: [h - 0.42, -0.1, F],
    up: [h - 0.06, -0.14, F + 0.96], whoa: [h - 0.06, 0.06, F + 0.96],
    lamp: [h + 0.13, 0, F + 0.8],
    book: o.body ? [back + 0.05, -0.6, F + 1.12] : [back + 0.07, -(w - 0.1), F + 1.12],
  };
}
// The way on which the horses are led from the rear end to the front, round the left side of
// the car: [s, l] by the share k of it that is done.
export function round(k, h) {
  const A = h + HITCH, way = [[-A, 0], [-A - 1.3, 0.7], [-A - 0.9, 2.2], [-A + 1.2, 2.9], [0, 2.8], [A - 1.6, 2.8], [A + 0.6, 2.3], [A + 0.2, 0.7], [A, 0]];
  const u = clamp(k) * (way.length - 1), i = min(way.length - 2, Math.floor(u)), t = u - i, p = (j) => way[clamp(j, 0, way.length - 1)];
  return [0, 1].map((c) => { const [a, b, d, e] = [p(i - 1)[c], p(i)[c], p(i + 1)[c], p(i + 2)[c]]; return b + 0.5 * t * (d - a + t * (2 * a - 5 * b + 4 * d - e + t * (3 * (b - d) + e - a))); });
}

export function buildHorse(spec) {
  const o = spec.cars[0], at = stands(o), { h, w, F, back, rail } = at, bare = { ...o, wheels: false, brake: false, lamp: false, team: null };
  const uniforms = { lamp: { value: new T.Vector3() }, fire: { value: new T.Vector3() }, lampPower: { value: 0 }, firePower: { value: 0 }, flicker: { value: 1 } };
  const metal = engineMaterial(uniforms), hot = engineMaterial({ ...uniforms, lift: { value: 1 } });
  const group = new T.Group(), body = new T.Group(), moving = {}, grabs = [], made = [metal, hot];
  group.name = spec.name ?? "Horse car";
  body.rotation.order = "YZX";
  group.add(body);
  const add = (sh, name, parent = body) => {
    const mesh = sh.mesh(metal, name);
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
  const v3 = (s, l, y) => new T.Vector3(s, y, -l);

  // --- The car. ---
  const signs = new T.Group(), painted = new Map();
  body.add(signs);
  const letter = ({ text, at: p, side = 1, face, wide, high, ink }) => {
    const key = [text, wide, high, ink].join();
    if (!painted.has(key)) painted.set(key, keep(engineMaterial(uniforms, lettering(text, min(1024, Math.round((64 * wide) / high)), 64, { ink }), 1)));
    signs.add(plate(painted.get(key), p, face ? [0, face, 0] : [-side, 0, 0], [0, 0, 1], wide, high));
  };
  let sh = shop();
  o.draw(sh, bare, false, () => {});
  const far = add(sh, "far");
  sh = shop();
  hitch(sh, o);
  add(sh, "bar");
  const axles = wheelbase(o).map(([s, r], i) => {
    const b = shop([s, 0, r]);
    for (const side of both) wheel(b, s, side * o.gauge, r, side, true, { arms: 8, wide: 0.08 });
    return add(b, i ? "front axle" : "rear axle");
  });

  // --- The lamp on the dash. ---
  const [ls, ll, lz] = at.lamp;
  sh = shop();
  sh.block("black", [ls - 0.1, ls + 0.09], [ll - 0.13, ll + 0.13], [lz - 0.14, lz + 0.13], 0.01).turned("black", [ls, ll, lz + 0.12], [ls, ll, lz + 0.22], [[0, 0.07], [0.5, 0.06], [0.6, 0.085], [1, 0.03]], 10);
  add(sh, "lamp box");
  const lens = keep(glowMaterial([1.5, 1.0, 0.45])), glass = new T.Mesh(new T.CircleGeometry(0.09, 20).rotateY(PI / 2), lens);
  glass.position.set(ls + 0.094, lz, -ll);
  body.add(glass);

  // --- What the driver has at hand. ---
  const outside = new Set(body.children), [bs, bl, bz] = at.brake;
  sh = shop(at.brake);
  sh.turned("brass", [bs, bl, bz - 0.03], [bs, bl, bz + 0.045], [[0, 0.03], [0.6, 0.032], [0.75, 0.024], [1, 0.012]], 14, 1);
  sh.pipe("brass", [[bs, bl, bz + 0.01], [bs - 0.12, bl, bz + 0.035], [bs - 0.24, bl, bz + 0.03]], 0.017, { bend: 0.05, n: 8 });
  sh.turned("walnut", [bs - 0.24, bl, bz + 0.035], [bs - 0.24, bl, bz + 0.17], [[0, 0.013], [0.2, 0.02], [0.6, 0.023], [0.9, 0.02], [1, 0.008]], 12, 1);
  const brake = add(sh, "brake");
  grab("brake", brake, [bs - 0.14, bl, bz + 0.05], [0.34, 0.12, 0.2]);
  sh = shop(at.gong);
  sh.turned("worn", at.gong, [at.gong[0], at.gong[1], F + 0.07], [[0, 0.013], [0.7, 0.013], [0.72, 0.03], [1, 0.028]], 12, 1);
  const pin = add(sh, "gong");
  grab("gong", pin, [at.gong[0], at.gong[1], F + 0.06], [0.14, 0.14, 0.12]);
  // Two ends of the lines, that hang over the dash where a hand takes them.
  const ends = ["up", "whoa"].map((name) => {
    const [s, l, z] = at[name], b = shop(at[name]);
    for (const e of both) b.pipe("leather", [[s + 0.03, l + e * 0.022, z], [s - 0.1, l + e * 0.02, z + 0.03], [s - 0.19, l + e * 0.025, z - 0.08], [s - 0.2, l + e * 0.03, z - 0.34 - 0.05 * e]], 0.009, { n: 4, bend: 0.06 });
    b.pipe("leather", [[s - 0.1, l - 0.035, z + 0.028], [s - 0.1, l, z + 0.045], [s - 0.1, l + 0.035, z + 0.028]], 0.012, { n: 4 });
    const node = add(b, name);
    grab(name, node, [s - 0.12, l, z - 0.1], [0.24, 0.15, 0.36]);
    return node;
  });
  // The rule book on its hook.
  const [us, ul, uz] = at.book;
  sh = shop(at.book);
  sh.block("leather", [us - 0.012, us + 0.012], [ul - 0.085, ul + 0.085], [uz - 0.115, uz + 0.115], 0.003).ring("rope", [us, ul, uz + 0.13], [1, 0, 0], 0.02, 0.003, 10, 3);
  const book = add(sh, "manual");
  book.add(plate(keep(engineMaterial(uniforms, cover(), 0.7)), [0.0135, 0, 0], [0, 1, 0], [0, 0, 1], 0.16, 0.22));
  grab("manual", book, at.book, [0.08, 0.2, 0.27]);

  // --- The horses, and the straps between them and the car. ---
  const team = pair(metal, group, { coats: o.team, tackle: false });
  // The traces lie along the horse as far as its flank. From there on they swing.
  for (const { all } of team.list) {
    const b = shop();
    for (const e of both) b.pipe("leather", [[0.56, e * 0.29, 1.12], [0.05, e * 0.345, 1.05], [-1.0, e * 0.32, 0.9]], 0.014, { n: 4 });
    all.add(b.mesh(metal, "team"));
  }
  const tackle = new T.Group();
  group.add(tackle);
  const strap = (thick, n) => {
    const b = shop();
    b.turned("leather", [0, 0, 0], [1, 0, 0], [[0, thick], [1, thick]], 5);
    const first = b.mesh(metal, "tackle");
    return Array.from({ length: n }, (_, i) => { const m = i ? new T.Mesh(first.geometry, metal) : first; tackle.add(m); return m; });
  };
  const traces = team.list.flatMap((q) => both.map((e) => ({ q, e, from: v3(-1, e * 0.32, 0.9), to: v3(h + 0.3, q.side * ABREAST + e * 0.28, 0.53), parts: strap(0.014, 3) })));
  const reins = team.list.flatMap((q) => both.map((e) => ({ q, e, from: v3(0.56, e * 0.12, 1.75), to: v3(at.up[0] + 0.03, at[e < 0 ? "up" : "whoa"][1] + q.side * 0.022, rail + 0.01), parts: strap(0.007, 5) })));
  const a = new T.Vector3(), c = new T.Vector3(), p = new T.Vector3(), last = new T.Vector3(), ahead = new T.Vector3(1, 0, 0);
  // A strap hangs through by so many metres in the middle.
  function hang({ q, from, to, parts }, sag) {
    q.all.localToWorld(a.copy(from));
    body.localToWorld(c.copy(to));
    last.copy(a);
    parts.forEach((m, i) => {
      const k = (i + 1) / parts.length;
      p.lerpVectors(a, c, k);
      p.y -= sag * 4 * k * (1 - k);
      m.position.copy(last);
      last.copy(p);
      p.sub(m.position);
      m.scale.x = p.length();
      m.quaternion.setFromUnitVectors(ahead, p.normalize());
    });
  }

  // Most of the car is made when somebody first comes near.
  const small = body.children.filter((m) => !outside.has(m));
  let near = null;
  const lazy = [
    () => { const b = shop(); o.draw(b, bare, true, letter); return add(b, "near"); },
    () => add(platform(at), "platform"),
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

  let trodden = null, loose = 0, shake = 0, pace = 0, held = 0, led = 0;
  const spot = [0, 0, 0];
  function drive(car, time, dt) {
    const { route, swing = 0, way = 1, slack = 0 } = car, step = trodden === null ? 0 : car.trodden - trodden;
    trodden = car.trodden;
    let gone = Math.abs(step) < 2 ? step : 0;
    loose = car.wrecked === "heels" ? min(9, loose + dt * 3) : 0;
    if (loose && loose < 9) gone += dt * 3;
    const going = swing > 0 ? 1.4 : loose && loose < 9 ? 3 : car.gait;
    team.ease({ v: going, pull: car.pull, dt });
    if (swing > 0 || !route) {
      // Led round the car, side by side. At the end they step in before it.
      const k = route ? clamp(1 - swing / ROUND) : 1, [s, l] = round(k, h), [s1, l1] = round(k + 0.01, h), tilt = body.rotation.z;
      let turn = k < 0.99 ? Math.atan2(l1 - l, s1 - s) : 0;
      if (turn < -PI / 2) turn += 2 * PI;
      turn = k < 0.06 ? PI : turn;
      const settle = clamp((k - 0.8) / 0.12);
      turn = settle ? turn * (1 - settle) : turn;
      led += clamp(turn - led, -dt * 2.6, dt * 2.6) || 0;
      if (k < 0.02) led = PI;
      for (const q of team.list) {
        q.all.position.copy(body.localToWorld(p.set(s - q.side * ABREAST * sin(led), 0, -(l + q.side * ABREAST * cos(led)))));
        q.all.rotation.set(0, body.rotation.y + led, tilt * cos(led));
      }
      gone = dt * 1.6;
    } else {
      led = 0;
      const s = car.s - way * (LEAD - HITCH + slack - loose), yaw = route.heading(s, 1) + (way < 0 ? PI : 0), [x, y, z] = route.rail(s, way, spot), pitch = atan(route.grade(s, 1.2) * way);
      for (const q of team.list) {
        const l = q.side * ABREAST;
        q.all.position.set(x - sin(yaw) * l, z, -(y + cos(yaw) * l));
        q.all.rotation.set(0, yaw, pitch);
      }
    }
    team.list.forEach((q, i) => {
      team.pace(q, gone);
      // At a stand they look about.
      if (!car.moving && !swing) q.neck.rotation.z += 0.05 * sin(time * 0.6 + i * 2.1) * max(0, sin(time * 0.23 + i));
      q.all.updateMatrixWorld(true);
    });
    // The lines run a wave when they are shaken, and are drawn in for a whoa.
    if (car.pace > pace) shake = 1;
    if (car.pace < pace) held = 1;
    pace = car.pace;
    shake *= exp(-dt * 3);
    held *= exp(-dt * 1.4);
    tackle.visible = !(swing > 0) && loose < 0.2;
    if (!tackle.visible) return;
    const drop = clamp(slack * 1.1, 0, 0.42) + (car.trace > 200 ? 0 : 0.05);
    for (const t of traces) hang(t, drop);
    for (const t of reins) hang(t, 0.12 * (1 - held) + 0.2 * slack + 0.14 * shake * sin(time * 17 + t.e));
    ends.forEach((node, i) => { node.position.x = at.up[0] - 0.09 * (i ? held : 0); node.position.y = at.up[2] + (i ? 0 : 0.07 * shake * sin(time * 17)); });
  }

  return {
    group, bodies: [body], hot, grabs, moving, detail,
    cab: { floor: F, back: back + 0.2, front: h - 0.16, half: w - 0.2, eye: [back + 0.32, 0.02], step: back + 0.35, lean: [back + 0.1, h - 0.25], pitch: -0.26 },
    places: {
      team: v3(h + HITCH, 0, 0.8), gear: v3(0, 0, 0.36), cab: v3(h - 0.2, 0.1, F + 1.05), gong: v3(at.gong[0], at.gong[1], F - 0.12),
      headlamp: v3(ls + 0.15, 0, lz),
    },
    get falls() { return team.falls; },
    show(car, time, dt) {
      const { ctl } = car, ease = 1 - exp(-dt * 14), to = (node, k, v) => { node[k] += (v - node[k]) * ease; };
      for (const x of axles) x.rotation.z = -car.theta;
      to(brake.rotation, "y", -0.6 - ctl.brake * 9.4);
      to(pin.position, "y", F - 0.035 * ctl.gong);
      drive(car, time, dt);
      lens.uniforms.time.value = time;
      lens.uniforms.power.value = ctl.headlamp ? 1.5 : 0.03;
      uniforms.lampPower.value = 0;
      uniforms.firePower.value = 0;
    },
    dispose() {
      group.removeFromParent();
      group.traverse((m) => m.geometry?.dispose());
      for (const m of made) { m.uniforms?.drawn?.value?.dispose?.(); m.dispose(); }
    },
  };
}

// What stands fast on both platforms.
function platform({ h, w, F, back, rail, brake: [bs, bl, bz], gong }) {
  const b = shop();
  b.open = 5;
  for (const way of both) {
    const S = (s) => way * s, L = (l) => way * l;
    // The staff of the brake, held to the dash, with its ratchet and the dog for the foot.
    b.rod("iron", [S(bs), L(bl), F - 0.2], [S(bs), L(bl), bz - 0.03], 0.017, 0.017, 10);
    b.turned("iron", [S(bs), L(bl), bz - 0.14], [S(bs), L(bl), bz - 0.08], [[0, 0.03], [1, 0.03]], 12, 1);
    const teeth = Array.from({ length: 32 }, (_, i) => { const a = (i * PI) / 16, k = i % 2 ? 0.056 : 0.07; return [S(bs) + k * cos(a), L(bl) + k * sin(a)]; });
    b.cut("worn", "z", [F + 0.02, F + 0.045], teeth, { bevel: 0.002 });
    b.cut("iron", "z", [F + 0.018, F + 0.048], [[S(bs - 0.16), L(bl) - 0.09], [S(bs - 0.13), L(bl) - 0.09], [S(bs - 0.055), L(bl) - 0.03], [S(bs - 0.07), L(bl) - 0.015]]);
    // A rail along the top of the dash, over which the lines hang.
    b.pipe("ash", Array.from({ length: 7 }, (_, i) => { const x = i / 3 - 1; return [S(h - 0.2 + 0.18 * (1 - x ** 4)), x * (w - 0.12), rail]; }), 0.02, { n: 6 });
    b.turned("bronze", [S(gong[0]), L(gong[1]), F - 0.1], [S(gong[0]), L(gong[1]), F - 0.2], [[0, 0], [0.05, 0.03], [0.3, 0.1], [0.75, 0.135], [1, 0.14], [0.95, 0.13], [0.3, 0.09]], 18);
    // Slats underfoot.
    const span = [S(back + 0.06), S(h - 0.26)].sort((x, y) => x - y);
    for (let l = -w + 0.2; l < w - 0.2; l += 0.13) b.box("weather", span, [l, l + 0.05], [F, F + 0.012]);
  }
  return b;
}
