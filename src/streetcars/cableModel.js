import * as T from "three";
import { drawing, engineMaterial, glowMaterial, plate, shop } from "../machinery/workshop.js";
import { lettering } from "../machinery/drawings.js";
import { AISLE, axles, gripAt, pair } from "../later/fleet/streetcars.js";
// A cable car, or a grip car with its trailer, that one can board. The outside is the
// drawing of the fleet, without what moves. Added here are the gripman's place, the wheels
// and the brake of the conductor. Each car is a group of its own, its middle at s = 0.
// The levers follow photographs of Seattle gripmen of 1939 and 1940 (MOHAI imlsmohai 3775
// and 513). That those of 1890 looked the same is an estimate.
const { PI, cos, sin, min, exp } = Math;
const both = [-1, 1];
// How far each lever leans forward when it is off, and back when it is home.
const swing = { grip: [-0.42, 0.44], wheel: [-0.34, 0.24], track: [-0.34, 0.24], slot: [-0.3, 0.3] };

export function buildCable(spec) {
  const [head, ...rest] = spec.cars, F = head.floor, W = head.wide / 2, h = head.long / 2, gs = gripAt(head), top = F + head.wall;
  const uniforms = {
    lamp: { value: new T.Vector3(0, -900, 0) }, fire: { value: new T.Vector3(0, -900, 0) },
    lampPower: { value: 0.16 }, firePower: { value: 0 }, flicker: { value: 1 },
  };
  const metal = engineMaterial(uniforms), hot = engineMaterial({ ...uniforms, lift: { value: 1 } });
  const group = new T.Group(), bodies = [], moving = {}, grabs = [], made = [], fine = [], wheels = [], painted = new Map();
  group.name = spec.name;
  const keep = (thing) => (made.push(thing), thing);
  const add = (sh, name, parent) => {
    const mesh = sh.mesh(metal, name);
    keep(mesh.geometry);
    parent.add(mesh);
    return mesh;
  };
  const paint = (text, wide, high, ink) => {
    const key = [text, wide, high, ink].join();
    if (!painted.has(key)) painted.set(key, engineMaterial(uniforms, lettering(text, min(1024, Math.round((96 * wide) / high)), 96, { ink })));
    return painted.get(key);
  };
  const label = (material, at, right, up, wide, high, parent) => {
    const mesh = plate(material, at, right, up, wide, high);
    keep(mesh.geometry);
    parent.add(mesh);
    return mesh;
  };

  // --- The cars from outside, near and far, and their wheels. ---
  const bare = { wheels: false, levers: false, brake: false, lamp: false };
  const outside = spec.cars.map((o, i) => {
    const body = new T.Group(), signs = [];
    body.name = `${spec.name} ${i + 1}`;
    body.rotation.order = "YZX";
    group.add(body);
    bodies.push(body);
    const forms = [true, false].map((near) => {
      const b = shop();
      o.draw(b, { ...o, ...(near ? bare : { levers: i ? undefined : true }) }, near, near ? (sign) => signs.push(sign) : undefined);
      return add(b, near ? "body" : "far", body);
    });
    for (const { text, at, side = 1, face, wide, high, ink } of signs)
      label(paint(text, wide, high, ink), at, face ? [0, face, 0] : [-side, 0, 0], [0, 0, 1], wide, high, body);
    for (const [s, r] of axles(o)) {
      const b = shop([s, 0, r]);
      pair(b, s, r, true);
      const mesh = add(b, "axle", body);
      wheels.push([mesh, r]);
      fine.push(mesh);
    }
    return forms;
  });
  const cab = bodies[0], last = bodies.at(-1);

  // --- The gripman's place. ---
  const grab = (name, node, at, size) => {
    const mesh = new T.Mesh(keep(new T.BoxGeometry(size[0], size[2], size[1])), blind);
    const from = node === cab ? [0, 0, 0] : [node.position.x, -node.position.z, node.position.y];
    mesh.position.set(at[0] - from[0], at[2] - from[2], from[1] - at[1]);
    mesh.name = name;
    node.add(mesh);
    grabs.push(mesh);
  };
  const blind = keep(new T.MeshBasicMaterial({ visible: false }));
  const put = (name, sh, parent = cab) => {
    const mesh = add(sh, name, parent);
    fine.push(mesh);
    return (moving[name] = mesh);
  };
  const foot = F + 0.1;
  // A cast stand with two toothed quadrants, that the levers pass through.
  let sh = shop();
  sh.open = 6;
  sh.block("cast", [gs - 0.34, gs + 0.34], [-0.075, 0.075], [F, F + 0.05]);
  const arc = (r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [gs - r * sin(a), foot + r * cos(a)]; });
  const quadrant = (l, r, [a0, a1], wide) => {
    const from = a0 - 0.1, to = a1 + 0.1;
    sh.cut("cast", "l", [l - 0.008, l + 0.008], [...arc(r, from, to), ...arc(r - wide, to, from)], { bevel: 0.002 });
    for (let i = 0, n = Math.round((to - from) * r / 0.022); i < n; i++) {
      const a = from + ((to - from) * (i + 0.5)) / n, p = (q, w) => [gs - q * sin(a + w), foot + q * cos(a + w)], w = 0.006 / r;
      sh.cut("worn", "l", [l - 0.007, l + 0.007], [p(r - 0.002, -w), p(r + 0.01, -w * 0.5), p(r + 0.01, w * 0.5), p(r - 0.002, w)]);
    }
    for (const a of [from + 0.03, to - 0.03]) sh.rod("cast", [gs - Math.sign(a) * 0.3, l, F + 0.03], [gs - (r - wide / 2) * sin(a), l, foot + (r - wide / 2) * cos(a)], 0.014, 0.012, 7);
  };
  for (const l of both) quadrant(l * 0.045, 0.62, swing.grip, 0.045);
  quadrant(0.2, 0.42, swing.wheel, 0.035);
  quadrant(-0.2, 0.42, swing.track, 0.035);
  if (spec.cable?.slot_brake) quadrant(-0.31, 0.42, swing.slot, 0.035);
  // Shafts on the floor, and what goes down through it.
  sh.rod("steel", [gs, -0.36, foot], [gs, 0.27, foot], 0.017, 0.017, 10);
  for (const l of [-0.33, -0.12, 0.12, 0.25]) sh.block("cast", [gs - 0.04, gs + 0.04], [l - 0.02, l + 0.02], [F, foot + 0.03], 0.006);
  sh.box("soot", [gs - 0.2, gs + 0.2], [-0.03, 0.03], [F + 0.05, F + 0.053]);
  put("stand", sh);
  // Levers with their latches, sized after the hand that pulls them.
  const lever = (name, l, long, thick) => {
    const b = shop([gs, l, foot]), up = (z) => [gs, l, foot + z];
    b.cut("steel", "l", [l - thick / 2, l + thick / 2], [[gs - 0.032, foot - 0.03], [gs + 0.032, foot - 0.03], [gs + 0.02, foot + long * 0.8], [gs - 0.02, foot + long * 0.8]], { bevel: 0.003 });
    b.turned("steel", up(long * 0.78), up(long), [[0, 0.016], [0.1, 0.02], [0.5, 0.021], [0.9, 0.019], [0.97, 0.015], [1, 0]], 14);
    b.pipe("worn", [[gs - 0.03, l, foot + long * 0.76], [gs - 0.055, l, foot + long * 0.84], [gs - 0.046, l, foot + long * 0.97]], 0.007, { bend: 0.03, n: 6 });
    b.rod("worn", [gs - 0.03, l, foot + long * 0.78], [gs - 0.03, l, foot + (name === "grip" ? 0.64 : 0.44)], 0.005, 0.005, 6);
    b.block("worn", [gs - 0.045, gs - 0.012], [l - 0.014, l + 0.014], [foot + (name === "grip" ? 0.61 : 0.41), foot + (name === "grip" ? 0.66 : 0.46)], 0.004);
    b.turned("cast", [gs, l - 0.03, foot], [gs, l + 0.03, foot], [[0, 0], [0, 0.045], [1, 0.045], [1, 0]], 16);
    grab(name, put(name, b), [gs, l, foot + long * 0.72], [0.17, 0.14, long * 0.62]);
  };
  lever("grip", 0, 1.22, 0.022);
  lever("wheel", 0.2, 0.95, 0.018);
  lever("track", -0.2, 0.95, 0.018);
  if (spec.cable?.slot_brake) lever("slot", -0.31, 0.95, 0.02);
  // The foot gong: a plunger in the floor, the gong under it.
  const fs = gs - 0.42, fl = 0.16;
  sh = shop([fs, fl, F]);
  sh.rod("worn", [fs, fl, F - 0.04], [fs, fl, F + 0.05], 0.012, 0.012, 10).turned("brass", [fs, fl, F + 0.05], [fs, fl, F + 0.065], [[0, 0], [0, 0.034], [0.6, 0.036], [1, 0.024], [1, 0]], 18);
  grab("gong", put("pedal", sh), [fs, fl, F + 0.05], [0.16, 0.14, 0.12]);
  sh = shop();
  sh.turned("cast", [fs, fl, F - 0.002], [fs, fl, F + 0.008], [[0, 0.05], [1, 0.046], [1, 0.014]], 18);
  sh.turned("brass", [fs, fl, F - 0.09], [fs, fl, F - 0.17], [[0, 0], [0.1, 0.06], [0.4, 0.1], [1, 0.125], [1, 0.115]], 22);
  put("bell", sh);
  // The cord to the conductor's bell runs under the roof. Its handle hangs by the gripman.
  const cz = top + 0.02, cl = 0.27, cs = gs - 0.12;
  sh = shop([cs, cl, cz]);
  sh.rod("rope", [cs, cl, cz], [cs, cl, cz - 0.3], 0.004, 0.004, 5).turned("walnut", [cs, cl, cz - 0.3], [cs, cl, cz - 0.42], [[0, 0.006], [0.15, 0.013], [0.5, 0.016], [0.85, 0.02], [1, 0]], 12);
  grab("rear", put("cord", sh), [cs, cl, cz - 0.34], [0.12, 0.12, 0.3]);
  sh = shop();
  sh.rod("rope", [-h + 0.3, cl, cz], [h - 0.3, cl, cz], 0.004, 0.004, 4);
  // An oil lamp under the deck of the roof.
  const ls = gs - 0.05, lz = top + 0.02;
  sh.rod("brass", [ls, 0, lz], [ls, 0, lz + 0.18], 0.008, 0.008, 6).ring("brass", [ls, 0, lz - 0.02], [0, 0, 1], 0.075, 0.006, 20, 5);
  sh.turned("brass", [ls, 0, lz - 0.17], [ls, 0, lz - 0.08], [[0, 0], [0, 0.03], [0.3, 0.05], [0.7, 0.045], [1, 0.018]], 16);
  sh.turned("tin", [ls, 0, lz + 0.05], [ls, 0, lz + 0.09], [[0, 0.09], [1, 0.02]], 16);
  for (const l of both) sh.pipe("brass", [[ls, l * 0.075, lz - 0.02], [ls, l * 0.07, lz - 0.14], [ls, l * 0.04, lz - 0.15]], 0.004, { n: 4, bend: 0.03 });
  // A shelf on the back of the left bench, for the book.
  const bs = gs + 0.36, bl = AISLE - 0.1, bz = F + 0.8;
  sh.block("walnut", [bs - 0.14, bs + 0.14], [bl - 0.09, bl + 0.09], [bz - 0.02, bz], 0.004);
  for (const s of both) sh.pipe("iron", [[bs + s * 0.11, AISLE - 0.01, bz - 0.16], [bs + s * 0.11, bl - 0.05, bz - 0.02]], 0.006, { n: 4 });
  put("fittings", sh);
  sh = shop();
  const wide = 0.16, tall = 0.2;
  for (const [a, b, m, color] of [[0, 0.003, 0, "leather"], [0.003, 0.0145, 0.005, "cream"], [0.0145, 0.0175, 0, "leather"]]) sh.box(color, [bs - tall / 2 + m, bs + tall / 2 - m], [bl - wide / 2 + m, bl + wide / 2 - (m ? 0.001 : 0)], [bz + a, bz + b]);
  grab("manual", put("book", sh), [bs, bl, bz + 0.03], [0.26, 0.24, 0.1]);
  fine.push(label(keep(engineMaterial(uniforms, cover(spec), 0.8)), [bs, bl, bz + 0.0182], [0, -1, 0], [1, 0, 0], wide, tall, cab));

  // --- The brake of the conductor, on the last platform. ---
  const tail = spec.cars.at(-1), ts = -tail.long / 2 + (tail.open ? 0.24 : 0.3), tl = 0.4, tf = tail.floor;
  sh = shop([ts, tl, tf]);
  sh.rod("iron", [ts, tl, tf - 0.05], [ts, tl, tf + 1.1], 0.015, 0.015, 8).turned("brass", [ts, tl, tf + 1.09], [ts, tl, tf + 1.13], [[0, 0], [0, 0.03], [1, 0.03], [1, 0]], 14);
  sh.pipe("iron", [[ts, tl, tf + 1.12], [ts + 0.12, tl, tf + 1.12], [ts + 0.26, tl, tf + 1.18]], 0.012, { bend: 0.06, n: 7 }).rod("walnut", [ts + 0.25, tl, tf + 1.18], [ts + 0.25, tl, tf + 1.29], 0.015, 0.018, 10);
  put("staff", sh, last);

  // --- Lights. ---
  const flame = keep(glowMaterial([1, 0.62, 0.22], 2.2)), lens = keep(glowMaterial([1.5, 1.05, 0.5]));
  const front = head.open ? [h - 0.04, 0, F + 0.52] : [h - 0.03, 0, F + 0.62], round = head.open ? 0.13 : 0.085;
  if (!head.open) {
    // A lantern hung in the wire of the dash.
    sh = shop();
    sh.turned("tin", [h - 0.25, 0, F + 0.62], [h - 0.05, 0, F + 0.62], [[0, 0], [0, 0.09], [0.7, 0.1], [1, 0.11], [1, 0.09]], 20);
    sh.turned("tin", [h - 0.16, 0, F + 0.7], [h - 0.16, 0, F + 0.8], [[0, 0.04], [0.6, 0.035], [0.7, 0.055], [1, 0.02]], 12).pipe("iron", [[h - 0.16, -0.06, F + 0.72], [h - 0.16, -0.05, F + 0.88], [h - 0.16, 0.05, F + 0.88], [h - 0.16, 0.06, F + 0.72]], 0.005, { n: 4 });
    put("lantern", sh);
  }
  const shine = (mesh) => { keep(mesh.geometry); cab.add(mesh); return mesh; };
  shine(roundel(front, round, lens));
  const wick = shop();
  wick.turned("white", [ls, 0, lz - 0.085], [ls, 0, lz - 0.02], [[0, 0.004], [0.3, 0.013], [0.7, 0.008], [1, 0.001]], 8);
  const burning = wick.mesh(flame);
  burning.geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(burning.geometry.attributes.position.count * 2).fill(0.5), 2));
  fine.push(shine(burning));

  const v3 = (s, l, z) => new T.Vector3(s, z, -l);
  // All but rear are in the frame of the front car, rear in that of the last.
  const places = {
    headlamp: v3(front[0] + 0.03, 0, front[2]), grip: v3(gs, 0, 0.05), gear: v3(0, 0, 0.3), gong: v3(fs, fl, F - 0.1), cord: v3(cs, cl, cz - 0.3), rear: v3(ts, 0, tf + 0.3),
    dies: v3(gs, 0, 0.02), shoes: both.map((l) => v3(axles(head).length > 2 ? head.base / 2 : 0, l * 0.53, 0.08)),
  };
  const lampPoint = v3(ls, 0, lz - 0.05);
  let near = null, strokes = 0, dip = 0, tug = 0, pulled = null;
  const detail = (on) => {
    if (near === on) return false;
    near = on;
    for (const [a, b] of outside) [a.visible, b.visible] = [on, !on];
    for (const mesh of fine) mesh.visible = on;
    return true;
  };
  detail(false);
  return {
    group, bodies, moving, grabs, hot, places, detail,
    cab: { floor: F, back: head.open ? h - head.open - 0.1 : -h, front: h + 0.25, half: AISLE + 0.24, eye: [gs - 0.62, 0], step: head.open ? h - 0.55 : -h + 0.5, lean: [h - 0.95, h - 0.2] },
    // Show the state of the machine.
    show(car, time, dt) {
      const { ctl } = car, ease = 1 - exp(-dt * 14);
      const to = (node, key, value) => { node[key] += (value - node[key]) * ease; };
      const lean = ([a, b], v) => a + (b - a) * v;
      for (const name of ["grip", "wheel", "track"]) to(moving[name].rotation, "z", lean(swing[name], ctl[name]));
      if (moving.slot) to(moving.slot.rotation, "z", lean(swing.slot, car.wedged ? 1 : 0));
      if (car.strokes !== strokes) { strokes = car.strokes; dip = 1; }
      dip *= exp(-dt * 12);
      moving.pedal.position.y = F - 0.03 * dip;
      if (pulled !== ctl.rear) { if (pulled !== null) tug = 1; pulled = ctl.rear; }
      tug *= exp(-dt * 7);
      moving.cord.position.y = cz - 0.07 * tug;
      moving.staff.rotation.y = -car.rear * 7;
      for (const [mesh, r] of wheels) mesh.rotation.z = (-(car.way * car.s) / r) % (2 * PI);
      flame.uniforms.time.value = lens.uniforms.time.value = time;
      lens.uniforms.power.value = ctl.lamp ? 1.4 : 0.02;
      uniforms.flicker.value = 0.95 + 0.04 * sin(time * 11.3) + 0.03 * sin(time * 17.9 + 1);
      group.updateMatrixWorld(true);
      uniforms.lamp.value.copy(lampPoint).applyMatrix4(cab.matrixWorld);
    },
    dispose() {
      group.removeFromParent();
      for (const thing of made) { thing.uniforms?.drawn?.value?.dispose(); thing.dispose(); }
      for (const m of painted.values()) { m.uniforms.drawn.value?.dispose(); m.dispose(); }
      metal.dispose();
      hot.dispose();
    },
  };
}
function roundel([s, l, z], r, material, n = 24) {
  const pos = [], uv = [];
  for (let i = 0; i < n; i++) for (const q of [null, i, i + 1]) {
    const a = (q * 2 * PI) / n, x = q === null ? 0 : cos(a), y = q === null ? 0 : sin(a);
    pos.push(s, z + r * y, r * x - l);
    uv.push(0.5 + x / 2, 0.5 + y / 2);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  geometry.computeBoundingSphere();
  return new T.Mesh(geometry, material);
}
// The book of rules, in cloth over boards.
const cover = (spec) => drawing(192, 240, (c) => {
  c.fillStyle = "#4a1c18";
  c.fillRect(0, 0, 192, 240);
  c.strokeStyle = c.fillStyle = "#e3c37b";
  c.lineWidth = 3;
  c.strokeRect(10, 10, 172, 220);
  c.textAlign = "center";
  const line = (text, y, size, font = "bold") => { c.font = `${font} ${size}px Georgia, serif`; c.fillText(text, 96, y, 150); };
  line("RULES", 62, 32);
  line("for", 88, 15, "italic");
  line("GRIPMEN", 118, 24);
  line("———", 140, 16);
  line((spec.company ?? spec.line?.company ?? "").toUpperCase(), 170, 13);
  line("KEEP THIS BOOK ON THE CAR", 205, 11);
});
