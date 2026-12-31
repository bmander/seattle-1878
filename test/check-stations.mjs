// The one way to be in the town: on foot. The controls of a place show within reach of it and go
// when one walks away, and what carries one is boarded and left as a stair is climbed.
import assert from "node:assert/strict";
import * as T from "three";
import { stations as mill } from "../src/mill/millPlan.js";
import { stations as power } from "../src/power/powerPlan.js";
import { stations as exchange } from "../src/exchange/exchangePlan.js";
import { AWAY, NEAR, atLevers, clearPanel, keyboard, offers, reach, showPanel } from "../src/machinery/post.js";
import { until } from "../src/spare.js";
import { decimal, fullday, when } from "../src/time.js";
import { workplaces } from "../src/workplaces.js";
import "./kit/page.mjs";
import { check, finish } from "./kit/check.mjs";
import { json } from "./kit/files.mjs";

const { hypot } = Math;
// --- The page, as far as the panels ask for it.
const nodes = {}, listeners = {}, node = () => {
  const names = new Set(), q = {
    hidden: true, textContent: "", title: "", children: [], append(...a) { for (const child of a) if (typeof child === "object") child.parentNode = q; q.children.push(...a); }, replaceChildren(...a) { q.children = a; }, setAttribute() {}, removeAttribute() {}, toggleAttribute() {}, addEventListener() {}, remove() {}, blur() {}, closest: () => null,
    classList: { toggle(name, on = !names.has(name)) { names[on ? "add" : "delete"](name); }, add: (name) => names.add(name), remove: (name) => names.delete(name), contains: (name) => names.has(name) },
    style: { setProperty() {} }, dataset: {}, getContext: painter,
  };
  Object.defineProperty(q, "firstChild", { get: () => q.children[0] });
  return q;
};
const { createElement } = document, painter = () => createElement().getContext(), main = node();
Object.assign(globalThis, { HTMLElement: class {}, innerWidth: 1280, innerHeight: 720 });
Object.assign(document, { querySelector: (q) => (q === "main" ? main : null), getElementById: (id) => (nodes[id] ??= node()), createElement: node, createElementNS: node, body: node() });
const canvas = { style: {}, addEventListener(type, f) { (listeners[type] ??= []).push(f); } };
const press = (key, more) => ({ key, target: {}, preventDefault() {}, ...more });

let shaders = true; // whether the card has made what was sent to it
// What the places ask of the walk.
const viewing = (more) => ({ scene: new T.Scene(), software: true, terrain: {}, camera: new T.PerspectiveCamera(), prepare() {}, ready: () => shaders, ...more });
const api = { invalidate() {}, changed() {}, still() {}, fly() {}, forget() {}, spot() {}, zoom() {}, rotate() {}, stand() {} };
const sound = new Proxy(() => sound, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : sound), apply: () => sound });
const city = json("public/coast/index.gz");
await check("a place shows within reach, and goes farther off than it came", () => {
  const place = { at: [0, 0, 0], look: [0, 0] }, other = { at: [3, 0, 0], look: [0, 0] }, both = [place, other];
  assert.equal(reach([place], [NEAR - 0.1, 0, 0], 0), place);
  assert.equal(reach([place], [NEAR + 0.1, 0, 0], 0), null);
  assert.equal(reach([place], [NEAR + 0.1, 0, 0], 0, place), place, "a step to the side does not lose it");
  assert.equal(reach([place], [NEAR + AWAY + 0.1, 0, 0], 0, place), null);
  assert.equal(reach([place], [0, 0, 1], 0, place), null, "nor does it come through the floor");
  // Between two of them the one at hand stays until the other is clearly nearer.
  assert.equal(reach(both, [1.6, 0, 0], 0, place), place);
  assert.equal(reach(both, [1.6, 0, 0], 0), other);
  assert.equal(reach(both, [2, 0, 0], 0, place), other);
});
await check("every place of a house is the one at hand where one works at it", () => {
  for (const stations of [mill, power, exchange]) for (const q of stations) for (const [s, l, z] of q.spots ?? [q.at]) {
    assert.equal(reach(stations, [s, l, z], q.look[0]), q, q.id);
    for (const other of stations) if (other !== q && hypot(other.at[0] - s, other.at[1] - l) > 4) assert.equal(reach(stations, [s, l, z], q.look[0], other), q, `${q.id} after ${other.id}`);
  }
});
await check("in a cab one can walk away from the levers", () => {
  assert(atLevers([0, 0], [1.2, 0], false) && !atLevers([0, 0], [1.4, 0], false) && atLevers([0, 0], [1.4, 0], true) && !atLevers([0, 0], [1.8, 0], true));
});
await check("what no lever claims goes on to the walk", () => {
  const held = new Set(), done = [], slide = { id: "throttle", kind: "slide", keys: ["↑", "↓"] };
  const keys = keyboard({ pose: {}, held, find: (k) => (["arrowup", "arrowdown"].includes(k) ? slide : null), work: (id) => done.push(id), stir() {} });
  for (const k of ["w", "a", "s", "d", "arrowleft", "arrowright", "e", "escape", "f"]) assert.equal(keys(press(k), true), false, k);
  assert(!held.size);
  assert.equal(keys(press("ArrowUp"), true), true);
  assert(held.has("arrowup"));
  // But no key takes one to the other end of the town by mistake.
  for (const k of ["1", "9", "r"]) assert.equal(keys(press(k), true), true, k);
});
await check("the panel is his who shows it", () => {
  const one = {}, two = {};
  showPanel(one, node());
  showPanel(two, node());
  clearPanel(one);
  assert(!nodes.cab.hidden, "the place that one has left does not take the next one's panel");
  clearPanel(two);
  assert(nodes.cab.hidden);
});
await check("up on something the button is for the way down", () => {
  const car = offers(() => 0), house = offers(() => 0), text = () => (nodes.aboard.hidden ? "" : nodes.aboard.children[0].textContent);
  car.ride(true);
  car.make("Step down", () => {}, true);
  house.make("Work the switchboard", () => {}, true);
  assert.equal(text(), "Step down");
  assert(main.classList.contains("aboard"));
  car.ride(false);
  assert.equal(text(), "");
  assert(!main.classList.contains("aboard"));
  house.make("Work the switchboard", () => {});
  assert.equal(text(), "Work the switchboard");
  house.make("", null);
});
await check("a car is a vehicle, and a machine is not", () => {
  const car = { step: () => false, aboard: null, leave() { car.aboard = null; } }, house = { step: () => false, aboard: {}, left: 0, leave() { house.left++; } };
  workplaces.open("tramway", car), workplaces.open("exchange", house);
  assert(workplaces.busy && !workplaces.riding && !workplaces.vehicle);
  car.aboard = {};
  assert.equal(workplaces.vehicle, car);
  workplaces.leave();
  assert(!car.aboard && !house.left, "a jump to elsewhere takes one off the car, and the house sees by itself");
  house.aboard = null;
});
await check("through the mill on foot", async () => {
  when.set(1878.5);
  const { working } = await import("../src/mill/working.js"), { origin: [ox, oy], angle } = city.waterfront;
  const c = Math.cos(angle), s = Math.sin(angle), pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, none = { valid: () => false, height: () => NaN };
  let zooms = 0;
  const hands = working({ viewer: viewing(), city, terrain: () => none, pose, canvas, reducedMotion: { matches: false }, sound,
    api: { ...api, zoom() { zooms++; } } });
  let now = 0;
  const walk = (a, b, z, yaw = 0) => { Object.assign(pose, { x: ox + a * c - b * s, y: oy + a * s + b * c, z, yaw: angle + yaw }); for (let i = 0; i < 30; i++) hands.step(1 / 30, (now += 500)); };
  const [saw, edger] = ["saw", "edger"].map((id) => mill.find((q) => q.id === id)), { FLOOR } = await import("../src/mill/millPlan.js");
  const to = ({ at: [a, b, z], look }) => walk(a, b, z + FLOOR, look[0]), shows = () => (nodes.cab.hidden ? null : hands.aboard?.id);
  // The machines are drawn for those who come near, and are at work whether they are drawn or not.
  const { mill: works } = hands;
  walk(-600, 0, FLOOR);
  assert(!hands.model && works.main.turns > 0, "nobody draws them for one so far off");
  walk(-250, 0, FLOOR);
  await until(() => hands.model, 20000);
  assert(!hands.model.group.visible, "but they are made before one can see them");
  shaders = false;
  const wheel = works.main.theta;
  for (let i = 0; i < 500 && !hands.model.ready; i++) walk(26, 3, FLOOR);
  walk(26, 3, FLOOR);
  assert(hands.model.ready && !hands.model.group.visible, "no picture waits for their shaders");
  assert.notEqual(works.main.theta, wheel, "but they are at work already");
  shaders = true;
  await until(() => (walk(26, 3, FLOOR), hands.model.group.visible), 5000);
  assert(hands.model.group.visible && hands.mill === works);
  walk(26, 3, FLOOR);
  assert.equal(shows(), null, "between two places there is nothing to work at");
  to(saw);
  assert.equal(shows(), "saw");
  assert(hands.mill.crew.saw, "who only looks leaves it to the sawyer");
  assert.deepEqual([pose.x, pose.y], [ox + saw.at[0] * c - saw.at[1] * s, oy + saw.at[0] * s + saw.at[1] * c], "and nobody is put anywhere");
  hands.key(press("ArrowUp"), true);
  hands.step(1 / 30, (now += 500));
  assert(!hands.mill.crew.saw && hands.mill.ctl.carriage > 0);
  assert.equal(hands.key(press("w"), true), false, "one can walk off at any time");
  walk(26, 3, FLOOR);
  assert.equal(shows(), null);
  assert(!hands.mill.crew.saw, "it is still theirs");
  to(edger);
  assert.equal(shows(), "edger");
  walk(-60, 0, FLOOR);
  assert.equal(shows(), null);
  assert(hands.mill.crew.saw, "out of the mill, and the crew has it again");
  assert.equal(zooms, 0);
});
await check("a link to a place of the mill waits for the machines", async () => {
  when.set(1878.5);
  const { working } = await import("../src/mill/working.js");
  const pose = { x: 5000, y: 5000, z: 0, yaw: 0, pitch: 0 };
  const hands = working({ viewer: viewing(), city, terrain: () => ({ valid: () => false, height: () => NaN }), pose, canvas, reducedMotion: { matches: false }, sound, api });
  await hands.show("saw");
  assert(hands.model.ready && hands.aboard?.id === "saw" && hypot(pose.x - city.waterfront.origin[0], pose.y - city.waterfront.origin[1]) < 80);
  hands.leave();
});
await check("a link to an engine waits for her cab", async () => {
  when.set(1878.5);
  const { driving } = await import("../src/engines/driving.js");
  const pose = { x: 5000, y: 5000, z: 0, yaw: 0, pitch: 0, zoom: 1 }, terrain = { vehicles: (x) => x === 1 }, ground = { valid: () => true, height: () => 5 };
  const viewer = viewing({ terrain, headlight() {} });
  const cabs = driving({ viewer, city, terrain: () => ground, pose, canvas, reducedMotion: { matches: true }, sound: () => null, api });
  cabs.step(0.05, 1000);
  assert(cabs.town.list.every((t) => !t.model.cab && !t.coming), "nobody is near any of them");
  assert(terrain.vehicles(1, 0), "what else stands in one's way still does");
  const { loco } = cabs.town.find("denny"), s = loco.s, wait = cabs.show("denny");
  assert(!cabs.aboard);
  await wait;
  assert.equal(cabs.aboard, cabs.town.find("denny"));
  assert(cabs.aboard.model.cab && cabs.aboard.loco === loco && loco.s === s && hypot(pose.x - 5000, pose.y - 5000) > 1000);
  cabs.step(0.05, 2000);
  cabs.leave(true);
  // Whoever is somewhere else by then is not called back. The Bode has left her line by 1878.5, and a link to her
  // goes back to a day before that.
  const other = cabs.show("bode");
  assert.equal(fullday(when.at), "Thu 18 Oct 1877");
  cabs.leave(true);
  await other;
  assert(!cabs.aboard && cabs.town.find("bode").model.cab);
  // Nor is one who has walked on from where she was offered.
  const third = cabs.town.list.find((t) => !t.model.cab), { x, y } = pose, late = cabs.board(third, [x, y]);
  pose.x += 30;
  await late;
  assert(!cabs.aboard && third.model.cab && pose.x === x + 30);
});
await check("the lake railway closes over one's work", async () => {
  when.set(decimal("1878-01-29"));
  const { driving } = await import("../src/engines/driving.js"), { lineWorking } = await import("../src/lakeline/lineWork.js");
  const pose = { x: 5000, y: 5000, z: 0, yaw: 0, pitch: 0, zoom: 1 }, ground = { valid: () => true, height: () => 5 };
  const how = { viewer: viewing({ headlight() {} }), city, terrain: () => ground, pose, canvas, reducedMotion: { matches: true }, sound: () => null, api };
  const cabs = driving(how), { set } = Object.getOwnPropertyDescriptor(cabs, "partner");
  let ends = null; // what the job says to somebody on foot
  Object.defineProperty(cabs, "partner", { set(p) { ends = p; set(p); } });
  const line = lineWorking(how, cabs), bode = cabs.town.find("bode");
  let now = 0;
  const go = (n = 1) => { for (let i = 0; i < n; i++) { cabs.step(0.05, (now += 500)); line.step(0.05, now); } }, said = () => nodes.crewWord?.textContent ?? Object.values(nodes).map((q) => q.textContent).join(" ");
  go();
  await cabs.show("bode");
  go(3);
  assert.equal(fullday(when.at), "Tue 29 Jan 1878", "she is still there, and nobody is taken to another day");
  assert(cabs.aboard === bode && line.on);
  Object.assign(line.account, { trains: 1, tons: 3.9 });
  const { trains, earned } = line.account;
  when.pass(86400);
  assert.equal(fullday(when.at), "Wed 30 Jan 1878");
  go(3);
  assert(!cabs.aboard && !line.on, "one is put down, and the work is over");
  assert.match(said(), /The line is closed.*29 January 1878.*3\.9 tons/s);
  assert.deepEqual([line.account.trains, line.account.earned], [trains, earned], "what was earned stays");
  go(400);
  assert.doesNotMatch(said(), /The line is closed/);
  // At either end one can ask, and no more than that. Elsewhere, and before she came, there is nothing to ask.
  const [x, y] = bode.yard.tracks[0].at(1850);
  assert.equal(ends.offer(), null);
  Object.assign(pose, { x: x + 3, y });
  assert.match(ends.offer().act(), /closed/);
  assert(!line.on && !line.aboard);
  when.set(1875);
  assert.equal(ends.offer(), null);
  await cabs.board(bode);
  assert(!cabs.aboard);
  // A link to the job leads back to the autumn before.
  line.show("lakeline");
  go();
  assert(line.on && fullday(when.at) === "Thu 18 Oct 1877" && !bode.gone);
  line.end();
});
finish("The places");
