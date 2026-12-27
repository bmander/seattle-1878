// The one way to be in the town: on foot. The controls of a place show within reach of it and go
// when one walks away, and what carries one is boarded and left as a stair is climbed.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { stations as mill } from "../src/mill/millPlan.js";
import { stations as power } from "../src/power/powerPlan.js";
import { stations as exchange } from "../src/exchange/exchangePlan.js";
import { AWAY, NEAR, atLevers, clearPanel, keyboard, offers, reach, showPanel } from "../src/machinery/post.js";
import { when } from "../src/time.js";
import { workplaces } from "../src/workplaces.js";
import "./kit/page.mjs";
import { check, finish } from "./kit/check.mjs";

const { hypot } = Math;
// --- The page, as far as the panels ask for it.
const nodes = {}, listeners = {}, node = () => {
  const names = new Set(), q = {
    hidden: true, textContent: "", title: "", children: [], append(...a) { q.children.push(...a); }, replaceChildren(...a) { q.children = a; }, setAttribute() {}, removeAttribute() {}, toggleAttribute() {}, blur() {}, closest: () => null,
    classList: { toggle(name, on = !names.has(name)) { names[on ? "add" : "delete"](name); }, add: (name) => names.add(name), remove: (name) => names.delete(name), contains: (name) => names.has(name) },
    style: { setProperty() {} }, dataset: {}, getContext: painter,
  };
  Object.defineProperty(q, "firstChild", { get: () => q.children[0] });
  return q;
};
const { createElement } = document, painter = () => createElement().getContext(), main = node();
globalThis.HTMLElement = class {};
Object.assign(document, { querySelector: (q) => (q === "main" ? main : null), getElementById: (id) => (nodes[id] ??= node()), createElement: node, body: node() });
const canvas = { style: {}, addEventListener(type, f) { (listeners[type] ??= []).push(f); } };
const press = (key, more) => ({ key, target: {}, preventDefault() {}, ...more });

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
  const city = JSON.parse(gunzipSync(readFileSync("public/coast/index.gz"))), { working } = await import("../src/mill/working.js"), { origin: [ox, oy], angle } = city.waterfront;
  const c = Math.cos(angle), s = Math.sin(angle), pose = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, none = { valid: () => false, height: () => NaN };
  const sound = new Proxy(() => sound, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : sound), apply: () => sound });
  let zooms = 0;
  const hands = working({ viewer: { scene: new T.Scene(), software: true, terrain: {}, camera: new T.PerspectiveCamera(), prepare() {} }, city, terrain: () => none, pose, canvas, reducedMotion: { matches: false }, sound,
    api: { invalidate() {}, changed() {}, still() {}, fly() {}, forget() {}, spot() {}, zoom() { zooms++; }, rotate() {} } });
  let now = 0;
  const walk = (a, b, z, yaw = 0) => { Object.assign(pose, { x: ox + a * c - b * s, y: oy + a * s + b * c, z, yaw: angle + yaw }); for (let i = 0; i < 30; i++) hands.step(1 / 30, (now += 500)); };
  const [saw, edger] = ["saw", "edger"].map((id) => mill.find((q) => q.id === id)), { FLOOR } = await import("../src/mill/millPlan.js");
  const to = ({ at: [a, b, z], look }) => walk(a, b, z + FLOOR, look[0]), shows = () => (nodes.cab.hidden ? null : hands.aboard?.id);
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
finish("The places");
