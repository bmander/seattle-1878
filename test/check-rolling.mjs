// Tests of the engines and cars of the later years as things that run: the road engines, how
// they agree with the fleet that draws them from afar, how they pull, and what every car weighs.
import assert from "node:assert/strict";
import * as t from "three";
import { cabControls } from "../src/engines/cabControls.js";
import { engines, psi } from "../src/engines/engines.js";
import { Locomotive } from "../src/engines/locomotive.js";
import { Line } from "../src/engines/rails.js";
import { shop } from "../src/machinery/workshop.js";
import { model } from "../src/later/fleet/models.js";
import { rolling } from "../src/later/fleet/rolling.js";
import { specs } from "../src/rails/engineSpecs.js";
import { stock, stocked } from "../src/rails/rollingStock.js";
import { check, finish, log, near } from "./kit/check.mjs";
import { json } from "./kit/files.mjs";
import "./kit/page.mjs";

const { abs, ceil, floor, max, min, cos, sin, PI } = Math;
const { buildEngine } = await import("../src/engines/engineModel.js");
const all = Object.values(specs);
const straight = new Line(Array.from({ length: 501 }, (_, i) => [i * 10, 0, 0]));
// Five cars of the common kind of her gauge, and her tender, as five cars of one weight.
function onRoad(spec) {
  const car = stock(spec.gauge === "narrow" ? "coal-narrow" : "box-np"), tender = spec.tender ? stock(spec.tender.model) : null, count = 5;
  const mass = car.laden + (tender ? tender.mass / count : 0);
  return { ...spec, front: 400, limits: [5, 4950], ends: ["one end", "the other end"], cars: { kind: "coal", length: car.long, gap: car.gap, trucks: [0], axles: [-0.85, 0.85], count, mass: mass - car.tare, tare: car.tare, load: true } };
}
const make = (spec) => new Locomotive(onRoad(spec), straight);

// The corners of a drawing in its own frame: metres forward, to the left, up.
function corners(group) {
  const list = [], p = new t.Vector3();
  group.updateMatrixWorld(true);
  group.traverse((m) => {
    if (!m.geometry || !m.visible) return;
    const at = m.geometry.attributes.position;
    for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(m.matrixWorld); list.push([p.x, -p.z, p.y]); }
  });
  return list;
}
function coarse(name, fine = false) {
  const { spec } = model(name), b = shop();
  spec.draw(b, spec, fine, () => {});
  return corners(b.mesh(null)).map(([s, l, z]) => [s + spec.long / 2, l, z]);
}
// How high it stands and how far it reaches to a side, in steps of a quarter metre along it.
const STEP = 0.25;
function outline(points, long) {
  const high = new Array(ceil(long / STEP)).fill(0);
  for (let i = 0; i < points.length; i += 3) {
    const tri = points.slice(i, i + 3), a = min(...tri.map((p) => p[0])), c = max(...tri.map((p) => p[0])), z = max(...tri.map((p) => p[2]));
    // A long roof counts all along it. What slopes is cut in short pieces by both drawings.
    for (let k = max(0, floor(a / STEP)); k <= min(high.length - 1, floor(c / STEP)); k++) high[k] = max(high[k], z);
  }
  return high;
}

await check("specs are whole", () => {
  assert.deepEqual(Object.keys(specs).sort(), ["american", "baldwin", "consolidation", "forney", "gilman", "mogul"]);
  const keys = ["key", "name", "maker", "works", "type", "bore", "stroke", "drivers", "mass", "adhesive", "braked", "length", "pressure", "grate", "boiler", "tank", "fuelLoad", "fuel", "feeds", "brake", "tip", "whistle", "bell", "cloth", "look", "gauge", "model"];
  for (const spec of all) {
    for (const k of keys) assert(spec[k] !== undefined, `${spec.key} has no ${k}`);
    for (const k of ["line", "front", "limits", "cars"]) assert(!(k in spec), `${spec.key} has ${k}, which the network gives`);
    assert(!engines.some((e) => e.key === spec.key || e.name === spec.name), spec.key + " has a name of her own");
    assert.deepEqual(spec.feeds.map((f) => f.key), ["I", "J"]);
    assert(spec.adhesive <= spec.mass && spec.braked <= spec.mass, spec.key);
    // An engine of the eighties pulls with a quarter or a fifth of the weight on her drivers.
    const pull = (0.85 * spec.pressure * 1000 * spec.bore ** 2 * spec.stroke) / (2 * spec.drivers), factor = (spec.adhesive * 9.81) / pull;
    log(`${spec.key}: ${(pull / 4448).toFixed(1)} thousand pounds of pull, weight on drivers ${factor.toFixed(2)} times that`);
    assert(factor > 3.4 && factor < 5.6, `${spec.key} has ${factor.toFixed(2)} times her pull on the drivers`);
    if (spec.tender) {
      const o = rolling[spec.tender.model], load = spec.tank + spec.fuelLoad;
      assert.deepEqual([spec.tender.length, spec.tender.gap], [o.long, o.gap]);
      near(spec.tender.mass - spec.tender.tare, load, 0.12 * load, spec.key + " has her water and coal in the tender");
    }
  }
});

await check("engines agree with the fleet", () => {
  for (const spec of all) {
    const o = rolling[spec.model], { look } = spec, L = o.long, wrong = [];
    assert(o, spec.key + " is in the fleet");
    assert.equal(spec.length, L);
    assert.equal(spec.gauge, o.gauge);
    const same = (what, a, b, far) => { if (abs(a - b) > far) wrong.push(`${what} ${a} and not ${b}`); };
    same("axles", look.axles.length, o.drivers.length, 0);
    o.drivers.forEach((x, i) => same("driver " + i, look.axles[i], L - x, 0.02));
    same("wheels", spec.drivers, o.r, 0.04);
    assert.equal((look.guides ?? []).length, o.lead.length, spec.key + " guiding wheels");
    o.lead.forEach((x, i) => same("guide " + i, look.guides[i], L - x, 0.02));
    if (o.tank) same("truck", (look.truck[0] + look.truck[1]) / 2, L - o.trail, 0.02);
    same("small wheels", look.small, o.small, 0.01);
    same("boiler axis", look.boiler[0], o.axis, 0.02);
    same("boiler", look.boiler[1], o.boiler, 0.02);
    same("cab front", look.cab[1], L - o.cabStart, 0.05);
    same("cab back", look.cab[0], L - o.cabEnd, 0.05);
    same("eaves", look.floor + (look.tall ?? 2.02), o.eave, 0.05);
    same("half", look.half, o.wide / 2, 0.02);
    same("stack", look.stack[1], L - o.stackAt, 0.05);
    same("top", look.stack[2], o.top, 0.02);
    same("dome", look.dome[0], L - o.steam, 0.05);
    same("sand", look.sand[0], L - o.sand, 0.05);
    same("bell", look.bell, L - o.bell, 0.08);
    same("lamp", look.lamp[0], L - o.lamp, 0.05);
    // What shows of the one from afar, against the form of the other that has a bell.
    const built = buildEngine(spec), a = outline(corners(built.group), L), b = outline(coarse(spec.model, true), L);
    // A step to either side is granted, for what ends beside the edge of one.
    const off = a.map((z, i) => min(...[i - 1, i, i + 1].filter((k) => k in b).map((k) => abs(z - b[k])))), apart = off.filter((d) => d > 0.2).length;
    log(`${spec.key}: ${apart} of ${off.length} steps of the outline are more than 0.2 m apart: ${off.map((d, i) => (d > 0.2 ? `${(i * STEP).toFixed(2)}: ${a[i].toFixed(2)}/${b[i].toFixed(2)}` : "")).filter(Boolean).join(" ")}`);
    if (apart > off.length * 0.12) wrong.push(`outline apart at ${apart} of ${off.length} steps`);
    assert(!wrong.length, `${spec.key}: ${wrong.join("; ")}`);
  }
});

await check("engines are drawn whole", () => {
  for (const spec of all) {
    const built = buildEngine(spec), count = () => { let n = 0; built.group.traverse((m) => { if (m.geometry && m.visible) n += m.geometry.attributes.position.count / 3; }); return n; };
    const far = count();
    while (built.detail(true)) { /* every part that one sees near by */ }
    const close = count(), points = corners(built.group);
    log(`${spec.key}: ${far} triangles from afar, ${close} near by`);
    assert(far > 15000 && far < 60000 && close > 50000 && close < 130000, `${spec.key} has ${far} and ${close} triangles`);
    assert(points.every((p) => p.every(Number.isFinite)), spec.key + " has a hole in her numbers");
    const reach = (i) => [min, max].map((f) => points.reduce((x, p) => f(x, p[i]), f === min ? Infinity : -Infinity));
    const [s, l, z] = [0, 1, 2].map(reach);
    // Coal, draw bar and scoop reach into the tender. Nothing else leaves her length.
    assert(s[0] > (spec.tender ? -1.35 : -0.25) && s[1] < spec.length + 0.12 && s[1] > spec.length - 0.15, `${spec.key} runs from ${s}`);
    assert(max(-l[0], l[1]) < 1.62 && abs(l[0] + l[1]) < 0.15 && z[0] > -0.05 && z[1] < 4.6, `${spec.key} reaches ${l} and ${z}`);
    assert(built.places.cocks.length === 4 && [...Object.values(built.places).flat()].every((p) => p.toArray().every(Number.isFinite)), spec.key + " has all places");
    assert(built.pivots.length === 2 && built.pivots[0] > built.pivots[1], spec.key + " pivots");
  }
});

await check("cab and controls", () => {
  for (const spec of all) {
    const road = onRoad(spec), built = buildEngine(spec), controls = cabControls(road), names = built.grabs.map((m) => m.name), { cab } = built;
    assert.deepEqual(controls.filter((c) => !c.apart).map((c) => c.id).sort(), [...new Set(names)].sort(), spec.key + " has a handle for each control");
    built.group.updateMatrixWorld(true);
    for (const m of built.grabs) {
      const box = new t.Box3().setFromObject(m), at = box.getCenter(new t.Vector3());
      // The coal of a tender lies behind the cab, and the fireman turns round for it.
      const back = m.name === "fuel" && spec.tender ? -0.6 : cab.back - 0.3;
      assert(!box.isEmpty() && at.x > back && at.x < cab.front + 1.4 && abs(at.z) < cab.half + 0.1 && at.y > cab.floor && at.y < cab.floor + 2.3, `${spec.key}: ${m.name} is at ${at.toArray()}`);
    }
    assert(cab.eye[0] > cab.back && cab.eye[0] < cab.front && cab.step < cab.front && cab.lean[0] < cab.lean[1], spec.key + " has room to stand");
    // Everything follows its control, and comes back.
    const L = make(spec), pose = () => { for (let i = 0; i < 90; i++) built.show(L, 1, 1 / 30); }, shape = (n) => [...n.position.toArray(), n.rotation.x, n.rotation.y, n.rotation.z];
    const set = { throttle: 1, reverse: 1, brake: 1, blower: 1, damper: 1, cocks: true, sand: true, door: true, whistle: 1 };
    Object.assign(L.ctl, { throttle: 0, reverse: 0, brake: 0, blower: 0, damper: 0, feeds: [0, 0], cocks: false, sand: false, door: false, whistle: 0, bell: false });
    pose();
    for (const [name, on] of Object.entries(set)) {
      const node = built.grabs.find((m) => m.name === name).parent, was = shape(node), rest = L.ctl[name];
      L.ctl[name] = on;
      pose();
      assert(shape(node).some((v, i) => abs(v - was[i]) > 0.03), `${spec.key}: ${name} moves`);
      L.ctl[name] = rest;
      pose();
      assert(shape(node).every((v, i) => abs(v - was[i]) < 0.005), `${spec.key}: ${name} comes back`);
    }
  }
});

// The rods stay in one piece and the wheels under them round, whatever the crank.
await check("wheels and rods", () => {
  for (const spec of all) {
    const built = buildEngine(spec), L = make(spec), { moving } = built;
    for (let i = 0; i < 24; i++) {
      L.theta = (i * 2 * PI) / 24;
      built.show(L, i / 30, 1 / 30);
      for (const side of [-1, 1]) {
        const rod = moving["main" + side], head = moving["crosshead" + side];
        assert([rod.position, head.position].every((p) => p.toArray().every(Number.isFinite)) && Number.isFinite(rod.rotation.z), spec.key);
        assert(abs(rod.rotation.z) < 0.35, `${spec.key}: the main rod leans ${rod.rotation.z}`);
      }
    }
  }
});

// On a curve the trucks turn to the rail, and the wheels before her keep to its middle.
await check("trucks follow a curve", () => {
  const radius = 60, bend = new Line(Array.from({ length: 161 }, (_, i) => [radius * sin(i / 48), radius * (1 - cos(i / 48)), 0]));
  for (const spec of all) {
    const built = buildEngine(spec), rear = 60, [front, back] = built.pivots, p = bend.at(rear + front).slice(), q = bend.at(rear + back).slice();
    const yaw = Math.atan2(p[1] - q[1], p[0] - q[0]);
    built.group.position.set(p[0] - front * cos(yaw), 0, -(p[1] - front * sin(yaw)));
    built.group.rotation.set(0, yaw, 0);
    built.follow(bend, rear);
    built.group.updateMatrixWorld(true);
    assert.equal(built.trucks.length, 1, spec.key);
    for (const [node, s] of built.trucks) {
      const at = node.getWorldPosition(new t.Vector3()), [x, y] = bend.at(rear + s);
      assert(Math.hypot(at.x - x, -at.z - y) < 0.06, `${spec.key}: a truck lies ${Math.hypot(at.x - x, -at.z - y).toFixed(2)} m beside the rail`);
      near(node.rotation.y + yaw, bend.heading(rear + s), 0.02, spec.key + " truck");
      assert(abs(node.rotation.y) < 0.12 && abs(node.position.z) < 0.35, `${spec.key} turns her truck ${node.rotation.y}`);
    }
  }
});

const step = (L, seconds, hand) => { for (let i = 0; i < seconds * 30; i++) { hand?.(L.ctl, i / 30, L); L.step(1 / 30); L.take(); } };
await check("engines start and run", () => {
  for (const spec of all) {
    const L = make(spec), from = L.s;
    let slips = 0, least = Infinity;
    L.ctl.brake = 0;
    L.brakes = L.brakesTo = 0;
    step(L, 100, (c, now) => {
      c.reverse = L.v < 4 ? 1 : 0.6;
      c.cocks = now < 12;
      c.sand = L.slipping;
      c.throttle = L.slipping ? 0.15 : min(c.throttle + 0.006, 0.7);
      slips += L.slipping ? 1 : 0;
      least = min(least, L.pressure);
    });
    log(`${spec.key}: ${(L.trainMass / 1000).toFixed(0)} t behind her, ${L.v.toFixed(1)} m/s after 100 s and ${(L.s - from).toFixed(0)} m, slipped ${(slips / 30).toFixed(1)} s, least ${(least / psi).toFixed(0)} pounds`);
    assert.equal(L.wrecked, null, spec.key);
    assert(L.v > 5 && L.v < 26, `${spec.key} runs ${L.v} m/s`);
    assert(slips / 30 < 25, `${spec.key} slips for ${slips / 30} s`);
    // And she stops again.
    step(L, 90, (c) => { c.throttle = 0; c.brake = 1; });
    assert(abs(L.v) < 0.05, `${spec.key} still runs ${L.v} m/s`);
  }
});

await check("the fireman keeps ten minutes of steam", () => {
  for (const spec of all) for (const working of [false, true]) {
    const L = make(spec), p = [9e9, 0], w = [9, -9];
    L.ctl.brake = 0;
    L.brakes = L.brakesTo = 0;
    step(L, 600, (c, now) => {
      // At work she runs at six metres a second, as on the crowded water front.
      if (working) { c.reverse = L.v < 3 ? 1 : 0.6; c.cocks = now < 12; c.sand = L.slipping; c.throttle = L.slipping || L.v > 6.2 ? 0.05 : min(c.throttle + 0.006, 0.45); }
      if (now < 30) return;
      p[0] = min(p[0], L.pressure); p[1] = max(p[1], L.pressure);
      w[0] = min(w[0], L.water); w[1] = max(w[1], L.water);
    });
    const what = `${spec.key} ${working ? "at work" : "standing"}: ${p.map((x) => (x / psi).toFixed(0))} of ${(spec.pressure / psi).toFixed(0)} pounds, water ${w.map((x) => x.toFixed(2))}, tank ${(L.tank / spec.tank).toFixed(2)}, ${L.travelled.toFixed(0)} m`;
    log(what);
    assert(L.fireman && L.wrecked === null, what);
    assert(!working || L.travelled > 2400, what);
    assert(p[0] > 0.72 * spec.pressure && p[1] < 1.07 * spec.pressure, what);
    assert(w[0] > 0.2 && w[1] < 0.88, what);
  }
});

await check("every car has its figures", () => {
  const used = new Set(json("data/later/fleet.json").fleet.flatMap((r) => r.cars ?? []));
  assert(used.size > 20, "trains of the fleet are found");
  for (const name of used) assert(stock(name), `${name} has no figures`);
  for (const name of Object.keys(rolling)) assert(stocked.includes(name), name);
  for (const name of stocked) {
    const c = stock(name), { spec } = model(name);
    assert.deepEqual([c.name, c.long, c.base, c.gap, c.gauge], [name, spec.long, spec.base, spec.gap ?? 0.7, spec.gauge], name);
    assert(c.tare > 3000 && c.tare <= c.mass && c.mass <= c.laden, name);
    assert.equal(c.loadable, !c.engine && !c.tender && c.laden > c.tare, name);
    const heavy = c.laden / c.long; // of a metre of track
    assert(heavy < (c.engine || c.tender ? 5000 : 3000), `${name} weighs ${heavy} kg a metre`);
  }
  assert.deepEqual(stocked.filter((n) => stock(n).engine).sort(), Object.keys(specs).sort());
  assert.deepEqual(stocked.filter((n) => stock(n).tender).sort(), ["tender-baldwin", "tender-gilman", "tender-narrow", "tender-np", "tender-slse"]);
  assert(stock("coal-narrow").mass === stock("coal-narrow").laden && stock("gondola-slse").mass === stock("gondola-slse").tare);
  assert.equal(stock("steamer"), null);
  assert.equal(stock("constructor"), null);
});

finish("Rolling stock");
