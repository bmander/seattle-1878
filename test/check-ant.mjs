// Tests of the Ant, the first engine of the lake railway: when she is in the town, and whether she can do the work there.
import assert from "node:assert/strict";
import * as T from "three";
import { engines } from "../src/engines/engines.js";
import { Locomotive } from "../src/engines/locomotive.js";
import { Line } from "../src/engines/rails.js";
import { trains } from "../src/engines/trains.js";
import { Yard } from "../src/engines/yard.js";
import { Engineman } from "../src/lakeline/engineman.js";
import { lives } from "../src/lives.js";
import { decimal, OPENED, when } from "../src/time.js";
import { check, finish, notes } from "./kit/check.mjs";
import "./kit/page.mjs";
import { json } from "./kit/files.mjs";

const { place } = json("public/coast/index.gz"), spec = engines.find((e) => e.key === "ant");

await check("she is there from the opening until October 1874", () => {
  const scene = new T.Scene(), town = trains(scene, place, () => null), ant = town.find("ant"), [x, y] = ant.loco.line.at(ant.loco.s - 2);
  const others = town.list.filter((t) => t !== ant), cars = scene.getObjectByName("Trains").children.filter((m) => m.name === "Car");
  const at = (date) => { when.set(decimal(date)); town.show(town.here(), true); return [town.here(), ant.model.group.visible && scene.getObjectByName("Trains").visible, town.fills(x, y), Number.isFinite(town.nearest(x, y).far)]; };
  for (const date of ["1872-03-21", "1874-10-01", "1876-05-01", "1885-05-01"]) assert.deepEqual(at(date), [false, false, false, false], date);
  for (const date of ["1872-03-22", "1873-07-04", "1874-09-30"]) {
    assert.deepEqual(at(date), [true, true, true, true], date);
    assert(others.every((t) => t.gone && !t.model.group.visible && t.far === Infinity), date + ": nobody else has come yet");
    assert.equal(cars.filter((c) => c.visible).length, spec.cars.count, date + ": and none of their cars");
    assert.equal(town.nearest(x, y).train, ant);
  }
  // She stands still and asks for no new picture until somebody comes aboard.
  for (let i = 0; i < 60; i++) town.step(0.05, i); // the landing comes to rest
  for (let i = 60; i < 260; i++) assert(!town.step(0.05, i), "nothing moves by itself");
  assert.deepEqual(at("1878-01-10").slice(0, 3), [true, false, false], "the Bode has the line by then");
  assert(others.every((t) => !t.gone && t.model.group.visible));
  when.set(decimal(spec.day));
  assert(!ant.gone && OPENED[0] < OPENED[1], "a link to her leads to a day when she is there");
  // One set of switches and tables shows at a time.
  const yards = scene.children.filter((m) => m.name === "Yards");
  for (const date of ["1873-07-04", "1876-05-01", "1877-10-18"]) { at(date); assert(yards.filter((m) => m.visible).length <= (lives.alive(lives.number("rails:pike")) ? 1 : 0), date); }
  assert.deepEqual(at("1873-07-04"), [true, true, true, true]);
});

await check("she takes the coal over the hill and brings the cars back", () => {
  const loco = new Locomotive(spec, new Line(place.railways.lake)), yard = new Yard(place.railways, place.yards, spec), seen = [];
  Object.assign(yard.crew, { landing: true, hoist: true });
  yard.reset(loco);
  assert.equal(yard.under().length, spec.cars.count, "every car stands at a chute");
  const man = new Engineman(yard, loco);
  let t = 0, back = null;
  for (; t < 3600 && !back && !loco.wrecked; t += 1 / 30) {
    man.step(1 / 30);
    yard.step(1 / 30);
    loco.step(1 / 30);
    for (const [type] of [...loco.take(), ...yard.take()]) if (!seen.includes(type)) seen.push(type);
    if (yard.delivered && loco.behind.length && loco.behind.every((c) => c.load === 1) && loco.v === 0) back = t;
  }
  assert(!loco.wrecked && yard.delivered > 0 && back, `after ${t.toFixed(0)} s: ${loco.wrecked} ${yard.delivered} ${yard.order()}`);
  notes.push(`a round with ${spec.cars.count} cars takes her ${(back / 60).toFixed(0)} minutes`);
});

finish("The Ant");
