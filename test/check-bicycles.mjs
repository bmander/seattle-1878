// The bicycle at Second and Cherry: one for every year, what each of them can do, what it leans
// against, and that nobody takes it to another day.
import assert from "node:assert/strict";
import * as T from "three";
import "./kit/page.mjs";
import { surface, unpackFirst } from "../src/first/surface.js";
import { town1878 } from "../src/first/town1878.mjs";
import { pockets } from "../src/inventory.js";
import { Bicycle, header } from "../src/telegraph/bicycle.js";
import { bicycleModel } from "../src/telegraph/bicycleModel.js";
import { bicycleAt, bicycles } from "../src/telegraph/bicycles.js";
import { Guide } from "../src/telegraph/guide.js";
import { FIR, inRuin, leaning, leansOn, rack, RUIN, ruinModel } from "../src/telegraph/leaning.js";
import { SEA, tide } from "../src/tide.js";
import { FIRE, FIRST, LAST, SUMMER, when } from "../src/time.js";
import { check, finish, log, near } from "./kit/check.mjs";
import { angle } from "../src/telegraph/barGrip.js";
import { cyclist, follower } from "./kit/cyclist.mjs";
import { read } from "./kit/files.mjs";
import { laterTown } from "./kit/later.mjs";
import { make, visit, nodes } from "./kit/messenger.mjs";

// Every quarter of a year, and both sides of each change.
const years = [];
for (let y = SUMMER; y <= LAST; y += 0.25) years.push(y);
for (const at of [...leaning.map((q) => q.until), ...bicycles.map((q) => q.from), FIRE]) if (at > FIRST && at < LAST) years.push(at - 0.003, at + 0.003);
years.sort((a, b) => a - b);

await check("a machine for every year", () => {
  assert.deepEqual([1851.6, 1866, 1869.5, 1880, 1888, 1889.6, 1893].map((y) => bicycleAt(y).id), ["draisine", "draisine", "velocipede", "ordinary", "safety", "safety", "pneumatic"]);
  for (const kind of bicycles) {
    const weight = kind.balance.mass - kind.boy.m;
    assert(weight > 12 && weight < 33, `${kind.id} weighs ${weight}`);
    assert(kind.tilt > 0 && kind.tilt < 0.4 && kind.leans > 0.05 && kind.leans < 0.2, `${kind.id}: the head and the lean at a wall`);
  }
});
await check("each of them can be ridden", () => {
  for (const kind of bicycles) for (const help of [0.35, 1]) for (let seed = 1; seed < 4; seed++) {
    const { b } = follower({ kind, help, seed, pace: 3.5, seconds: 16, bend: (t) => (t > 6 && t < 9) - (t > 12 && t < 14) });
    assert(!b.over && b.gone > seed * 137 + 30, `${kind.id} with help ${help} fell at ${b.time.toFixed(1)} s`);
  }
});
await check("only the high wheel throws one over the bar", () => {
  const stop = (kind, o) => {
    const b = Object.assign(new Bicycle(kind), { v: 5, foot: 0 }), hand = cyclist({ late: 0, lag: 0.02 });
    let yaw = 0;
    while (b.v && !b.over && b.time < 20) { b.ride(1 / 60, 0, 0, b.step(1 / 60, { ...o, bar: angle(hand(b, -yaw, 1 / 60)) })); yaw += b.rate / 60; }
    return b;
  };
  for (const kind of bicycles) {
    const high = kind.id === "ordinary", b = stop(kind, { brake: 1, push: -1 });
    log(`${kind.id}: over the bar from ${header(kind).toFixed(2)} of the weight`);
    assert.equal(b.pitched, high, kind.id);
    assert(!stop(kind, { brake: 1 }).over, `${kind.id}: the brake alone`);
    // Whoever leaves the riding to the guide does not go over either.
    const g = new Guide(new Bicycle(kind)), m = Object.assign(g.machine, { v: 5, foot: 0 }), hand = cyclist({ late: 0, lag: 0.02 });
    for (let t = 0, yaw = 0; t < 15; t += 1 / 60) { g.look(1 / 60, { hand: 0, help: 1, push: -1 }); m.ride(1 / 60, 0, 0, m.step(1 / 60, { ...g.feet(-1, 0, 1, 0), bar: angle(hand(m, -yaw, 1 / 60)) }), g.weight(-1, 1, 0, 0)); yaw += m.rate / 60; }
    assert(!m.pitched && m.v < 0.3, `${kind.id} by the guide: ${m.v}`);
  }
});

await check("each has its size, and touches what it leans against", () => {
  const scene = new T.Scene(), models = new Map(), size = (model) => new T.Box3().setFromObject(model.group, true);
  for (const kind of bicycles) {
    const model = bicycleModel(scene, kind), { base, wheels: [rear, front] } = kind;
    model.put({ x: 0, y: 0, yaw: 0, rear: 0, front: 0 });
    const { min, max } = size(model);
    let corners = 0;
    model.group.traverse((q) => { corners += q.geometry?.attributes.position.count ?? 0; });
    log(`${kind.id}: ${corners / 3} triangles, ${(max.x - min.x).toFixed(2)} by ${(max.z - min.z).toFixed(2)} by ${max.y.toFixed(2)} m`);
    assert(corners / 3 < 22000 && Math.abs(min.y) < 0.01, `${kind.id} stands on the ground`);
    near(max.x - min.x, base + rear.r + front.r, 0.12, `${kind.id}: its length`);
    models.set(kind, model);
  }
  for (const year of years) {
    const kind = bicycleAt(year), { at: [x, y], yaw, tilt } = rack(year, kind), wall = leansOn(year), model = models.get(kind);
    model.put({ x, y, yaw, rear: 0, front: 0, lean: tilt, turn: 0.12 });
    near(size(model).min.x, wall.x, 0.015, `${year}: the grip at the ${wall.id}`);
  }
  for (const model of models.values()) model.dispose();
  assert.equal(scene.children.length, 0);
});

const beside = ({ at, outline }) => { const p = at ?? outline; return p && Math.hypot(p[0] + 236, p[1] + 519) < 60; };
const { records, streets, later } = await laterTown(when, beside), first = unpackFirst(read("dist/first/land.gz")), world = surface(first).extend(later.extend(streets), { top: () => null, blocked: () => false });
await check("there is something to lean it against in every year", () => {
  const record = (id) => records.find((q) => q.id === id), [house, block] = ["LB0038", "LB0002"].map(record), ends = Object.fromEntries(leaning.map((q) => [q.id, q.until]));
  // The fir, and no other tree close to it. A tree of the bake is x, y, the ground, its height, and its last year.
  const [x, y] = FIR.at, trees = first.trees.filter(([a, b, , , end]) => Math.hypot(a - x, b - y) < 3.3 && end > SUMMER);
  assert(trees.length === 1 && Math.hypot(trees[0][0] - x, trees[0][1] - y) < 0.05, JSON.stringify(trees));
  near(trees[0][4], ends.fir, 0.01, "It falls when the fence comes");
  // Then the fence, the house, the wreck and the block, one after the other.
  near(house.start, ends.fence, 0.05, "The house");
  near(house.end ?? house.gone[1], FIRE, 0.01, "It burns");
  near(ends.house, FIRE, 0.01, "And the wreck is there");
  assert(Math.abs((block.start ?? block.built[0]) - ends.ruin) < 0.3, `The block is of ${block.start ?? block.built}`);
  const reach = ({ at, size, turn }) => (assert.equal(turn, 90), at[0] + size[1] / 2);
  near(reach(house), leaning.find((q) => q.id === "house").x, 0.35, "The wall of the house");
  near(reach(block), leaning.find((q) => q.id === "block").x, 0.35, "The wall of the block");
});
await check("it stands on the street, with room before it", () => {
  for (const year of years) {
    when.set(year);
    const kind = bicycleAt(year), { at: [x, y] } = rack(year, kind), front = y + kind.base;
    assert(world.valid(x, y) && world.valid(x, front), `${year}: something stands on the wheels`);
    near(world.height(x, y), world.height(x, front), 0.09, `${year}: both wheels on one level`);
    assert(world.valid(x + 1, y) && Math.abs(world.height(x + 1, y) - world.height(x, y)) < 0.25, `${year}: one comes to it, ${world.height(x + 1, y)} and ${world.height(x, y)}`);
    if (year > leaning[3].until) near(world.height(x, y), -42.99, 0.05, `${year}: on the new walk`);
  }
});
await check("the wreck of the fire", () => {
  const { mesh, put } = ruinModel(new T.Scene()), wall = leansOn(1889.7), count = mesh.geometry.attributes.position.count / 3;
  assert(put(wall, -43.8) && !put(wall, -43.8), "It is put there once");
  const { min, max } = new T.Box3().setFromObject(mesh, true);
  log(`${count} triangles, ${(max.y + 43.8).toFixed(2)} m high`);
  assert(count < 40000 && max.y + 43.8 > 1.1 && max.y + 43.8 < 2.2);
  assert(max.x < wall.x + 0.08 && min.x > wall.x - RUIN.l[1] - 0.3 && min.y < -44.6, "Behind its face, and down into the ground");
  // The bar has bricks behind it, and nobody walks through them.
  const kind = bicycleAt(1889.7), ray = new T.Raycaster(new T.Vector3(wall.x + 1, -43.8 + kind.rest[1] - 0.05, -wall.y), new T.Vector3(-1, 0, 0)), [hit] = ray.intersectObject(mesh);
  assert(hit && Math.abs(hit.point.x - wall.x) < 0.06, `The bar leans on ${hit?.point.x}`);
  assert(inRuin(1889.7, wall.x - 0.3, wall.y) && !inRuin(1889.7, wall.x + 0.5, wall.y) && !inRuin(1887, wall.x - 0.3, wall.y) && !inRuin(1892, wall.x - 0.3, wall.y));
});

await check("it is always at the corner, and no journey takes it along", async () => {
  const pose = { x: -228, y: -517, z: 0, yaw: 0, pitch: 0, photo: null };
  when.set(1853);
  const { place, viewer, run, offered, press, key } = await visit({ pose, world: { height: () => 0, valid: () => true, clear: () => true }, stock: pockets(() => null) });
  const there = () => [place.bike.x, place.bike.y], ruins = () => viewer.scene.children.filter((q) => q.name === "Ruin" && q.visible).length;
  const names = {};
  for (const year of [1851.7, 1868, 1872, 1883, 1887.4, 1889.7, 1890.5, 1892.5]) {
    assert.notEqual(when.set(year), false);
    run();
    const kind = bicycleAt(year);
    assert.deepEqual([place.kind.id, place.hold, ...there()], [kind.id, "none", ...rack(year, kind).at], String(year));
    assert(place.model.group.visible && place.model.kind === kind, `${year}: it is seen: ${place.model?.group.visible}, ${place.model?.kind.id}`);
    assert.equal(ruins(), +(leansOn(year).id === "ruin"), `${year}: the wreck`);
    assert.equal(viewer.scene.children.filter((q) => q.name === "Bicycle").length, 1, "One bicycle");
    Object.assign(pose, { x: there()[0] + 0.8, y: there()[1] + 0.4 });
    run();
    names[kind.id] = offered();
  }
  assert.deepEqual(names, { draisine: "Take the hobby horse", velocipede: "Take the velocipede", ordinary: "Take the high wheel", safety: "Take the bicycle", pneumatic: "Take the bicycle" });
  // Whoever leads it or sits on it stays on this day.
  when.set(1883);
  run();
  Object.assign(pose, { x: there()[0] + 0.8, y: there()[1] });
  run();
  press();
  const stays = (how) => {
    const { goal } = when;
    assert.equal(place.hold, how);
    for (const go of [() => when.set(1853), () => when.set(1889, { animate: true }), () => when.to(when.at - 1)]) assert.equal(go(), false);
    run();
    assert(when.goal === goal && place.hold === how && nodes.cabWord.textContent.includes("The high wheel cannot come along"), nodes.cabWord.textContent);
  };
  stays("led");
  Object.assign(pose, { x: -215, y: -500 });
  run();
  press();
  stays("riding");
  assert(when.to(Math.floor(when.at) + 0.4) !== false, "The hours are free");
  place.leave();
  run();
  // Over a photograph it waits where one left it, though the date is another there.
  const { goal } = when, before = there();
  pose.photo = {};
  assert.notEqual(when.set(1878), false);
  run();
  assert(!place.model.group.visible && place.hold === "none");
  pose.photo = null;
  assert.notEqual(when.set(goal), false);
  run();
  near(Math.hypot(there()[0] - before[0], there()[1] - before[1]), 0, 0.01, "It has not moved");
  assert(place.model.group.visible);
  // It stays there over the nights and the work that pass, and not over a journey, there and back.
  const left = there();
  when.pass(86400 * 1.5);
  when.set(when.goal + 0.02, { passes: true });
  run();
  assert.deepEqual(there(), left);
  const day = when.goal;
  when.set(1853), run(), when.set(day), run();
  assert.deepEqual(there(), rack(day, bicycleAt(day)).at);
  // Between the years there is none to take.
  when.set(1892.5, { animate: true });
  run();
  assert(!place.model?.group.visible && place.hold === "none");
  when.set(1892.5);
  run();
  assert(place.model.group.visible && place.kind.id === "pneumatic" && key("b") === false);
});

// The planked slope at the foot of Marion, Front Street, the gap in the log wall, the beach and the bay.
await check("down Marion, off the ramp and into the bay", async () => {
  when.set(1878.6973);
  tide.tideline.value = SEA;
  const { town } = town1878(), Y = -317.7, at = (x) => town.height(x, Y);
  for (let x = -298.8; x > -306; x -= 0.05) assert(Math.abs(at(x - 0.05) - at(x)) < 0.03 && town.valid(x, Y), `A step in the ramp at ${x.toFixed(2)}`);
  assert(at(-305) - at(-298) > 1.6);
  assert(town.bay(-345, Y) && !town.valid(-345, Y) && !town.bay(-334, Y) && !town.bay(-315, Y) && !town.bay(-200, Y));
  // The ground is the dearest part of a picture, so a ride may not ask for it at will.
  let asked = 0, most = 0;
  const counted = { ...town, height: (x, y) => (asked++, town.height(x, y)) };
  // Somebody astride there, who faces the bay and lets go of the button at a pace.
  const go = async (x, v, dt = 1 / 60) => {
    const [button] = (nodes.barGrip = Object.assign(make(), { children: [make(), make(), make()] })).children;
    const pose = { x, y: Y, z: at(x), yaw: Math.PI, pitch: 0, photo: null }, { place, run } = await visit({ pose, world: counted, stock: pockets(() => null) });
    place.help = 1;
    Object.assign(place.bike, { x, y: Y, yaw: Math.PI });
    place.mount();
    const e = { pointerId: 1, pointerType: "mouse", button: 0, clientX: 500, clientY: 450, preventDefault() {} };
    button.onpointerdown(e), button.onpointerup(e);
    Object.assign(place.machine, { v, foot: 0 });
    let high = 0, flown = 0, eye = -Infinity;
    for (let t = 0; t < 12 && !place.lies; t += dt) {
      const { bike, machine } = place, was = bike.x;
      asked = 0;
      run(dt / 2, dt);
      if (dt < 0.02) most = Math.max(most, asked);
      if (machine.flying && bike.x > -324) { flown += was - bike.x; high = Math.max(high, machine.rear.z - at(bike.x)); }
    }
    for (let t = 0; t < 1; t += 1 / 60) { run(1 / 120, 1 / 60); eye = Math.max(eye, pose.z + 1.67); }
    return { place, pose, run, high, flown, eye, x: place.bike.x, said: nodes.cabWord.textContent };
  };
  // At any pace he flies off the ramp and gets over Front Street. The bank below is steep, and whoever
  // falls there slides on down. However that ends, he gets up again, dry or wet.
  const ends = [];
  for (const v of [8, 10, 12, 14, 16]) {
    const { flown, high, said, place, run } = await go(-290, v), heard = new Set([said.split(".")[0]]);
    let least = place.bike.x;
    for (let t = 0; t < 12 && place.lies; t += 1 / 60) { run(1 / 120, 1 / 60); heard.add(nodes.cabWord.textContent.split(".")[0]); least = Math.min(least, place.bike.x); }
    log(`off the ramp at ${v} m/s: ${flown.toFixed(1)} m through the air and ${high.toFixed(2)} m high. ${[...heard].join(". ")}, at ${least.toFixed(1)}`);
    assert(flown > 1 && high > 0.05 && least < -315, "It flies");
    assert(!place.lies && town.valid(place.bike.x, place.bike.y) && Number.isFinite(place.pose?.z ?? place.bike.x), "Nothing happens to him");
    assert.equal(place.hold, place.bike.broken ? "none" : "riding", "Nobody rides on a wheel that has folded");
    ends.push(least);
    place.leave(true);
  }
  // A slow computer draws few pictures, and does not make him ride worse.
  for (const v of [7, 11, 14.5, 15]) { const { place, said, x } = await go(-290, v, 0.15); assert(x < -320, `${said} at ${x.toFixed(1)} from ${v} m/s`); place.leave(true); place.park(); }
  log(`at most ${most} heights for a picture`);
  assert(most < 30, `${most}`);
  assert(ends.filter((x) => x < -326).length >= 4 && ends.some((x) => x < -336), ends.map((x) => x.toFixed(0)).join());
  const swim = await go(-334.6, 3);
  assert(swim.said.startsWith("Into the bay") && town.bay(swim.x, swim.place.bike.y), `${swim.said} at ${swim.x}`);
  assert(swim.eye < SEA + 2 && swim.pose.z + 1.67 > SEA && swim.place.model.group.position.y < SEA - 0.3, "The bicycle sinks, and the head stays over the water");
  swim.run(5);
  assert(!swim.place.lies && swim.place.hold === "riding" && town.valid(swim.place.bike.x, swim.place.bike.y) && Math.cos(swim.place.bike.yaw) > 0.9, "Ashore, with the back to the water");
  swim.place.leave(true);
  // Whoever gets off in the water is ashore too, and no foot walks it in.
  const wades = await go(-334.6, 3);
  wades.place.leave();
  assert(wades.place.hold === "led" && town.valid(wades.pose.x, wades.pose.y) && town.valid(wades.place.bike.x, wades.place.bike.y));
  wades.place.park();
  // At low tide it rolls on over the bare ground, and falls in farther out, or stands on the mud.
  tide.tideline.value = SEA - 2;
  const far = await go(-334.6, 5);
  log(`into the bay at ${swim.x.toFixed(1)} by high tide, and at ${far.x.toFixed(1)} two metres lower: ${far.said}`);
  assert(far.said.startsWith("Into the bay") && far.x < swim.x - 5 && town.outland.bed(far.x, far.place.bike.y) < SEA - 2);
  far.place.leave();
  assert(far.place.hold === "led" && town.valid(far.pose.x, far.pose.y) && town.valid(far.place.bike.x, far.place.bike.y), "Nobody is left on the mud");
  far.place.park();
  tide.tideline.value = SEA;
});
finish("The bicycles");
