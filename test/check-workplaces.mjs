// The places that are fetched when somebody comes near: once, again after a failure, and in time.
import assert from "node:assert/strict";
import * as T from "three";
import miller from "../data/orders/miller.json" with { type: "json" };
import { NEAR, doors } from "../src/later/doors.js";
import { SAT } from "../src/studio/studioPlan.js";
import { evening, when } from "../src/time.js";
import { SITE } from "../src/phonograph/towerPlan.js";
import { workplaces } from "../src/workplaces.js";
import { MILLED } from "../src/years.js";
import { check, finish } from "./kit/check.mjs";

const place = (more) => ({ step: () => false, ...more });
await check("a place comes once it is needed, and once only", async () => {
  let near = false, loads = 0, idle = 0, opened = 0;
  workplaces.opened = () => opened++;
  workplaces.expect({ name: "mill", needed: () => near, meanwhile: () => idle++, load: async () => (loads++, 7), make: (code) => ({ sawmill: place({ code }), house: place() }) });
  workplaces.step(0.1, 0);
  assert.deepEqual([loads, idle, workplaces.get("sawmill")], [0, 1, undefined]);
  near = true;
  workplaces.step(0.1, 0), workplaces.step(0.1, 0);
  await workplaces.due();
  assert.deepEqual([loads, idle, opened, workplaces.get("sawmill").code], [1, 3, 1, 7]);
  assert(workplaces.get("house"));
  workplaces.step(0.1, 0);
  await workplaces.due();
  assert.deepEqual([loads, idle], [1, 3]);
});
await check("a link brings its place from anywhere", async () => {
  let loads = 0;
  workplaces.expect({ name: "hotel", needed: () => false, has: (id) => id === "lobby", load: async () => loads++, make: () => ({ hotel: place({ has: (id) => id === "lobby" }) }) });
  await workplaces.due(null), await workplaces.due("board");
  assert.equal(loads, 0);
  await workplaces.due("lobby");
  assert.equal(workplaces.having("lobby").length, 1);
});
await check("what did not come is fetched again later", async () => {
  const { setTimeout: wait } = globalThis, { warn } = console, later = [];
  let loads = 0;
  globalThis.setTimeout = (work) => later.push(work);
  console.warn = () => {};
  try {
    workplaces.expect({ name: "exchange", needed: () => true, load: async () => { if (!loads++) throw Error("offline"); }, make: () => ({ exchange: place() }) });
    await workplaces.due();
    workplaces.step(0.1, 0), await workplaces.due();
    assert.deepEqual([loads, workplaces.get("exchange"), later.length], [1, undefined, 1]);
    later[0]();
    await workplaces.due();
    assert.equal(loads, 2);
    assert(workplaces.get("exchange"));
  } finally { globalThis.setTimeout = wait, console.warn = warn; }
});
await check("the houses that one can go into", () => {
  const scene = new T.Scene(), pose = { x: -352, y: -600, z: 5 }, all = doors({ viewer: { scene }, pose }), [power, light, sawyers, exchange, telegraph, hotel, phonograph, studio, courthouse, centralschool] = all, express = all.at(-1);
  const sheets = [scene.getObjectByName("Dark doors"), scene.getObjectByName("Dark door of the hotel"), scene.getObjectByName("Dark lights of the tower")], shut = scene.getObjectByName("Dark door of the court house");
  const at = (year, x, y) => (when.set(year), Object.assign(pose, { x, y }), all.forEach((p) => p.meanwhile?.()), all.filter((p) => p.needed()).map((p) => p.name));
  assert.deepEqual(at(1893.33, -352, -600), [], "The opening needs none of them");
  assert.deepEqual(at(1885, -352, -600), ["exchange", "telegraph"]);
  assert.deepEqual(sheets.map((s) => s.visible), [false, false, true]);
  assert.deepEqual(at(1892, 95, 300), ["powerhouse", "hotel"]);
  assert.deepEqual(sheets.map((s) => s.visible), [true, true, true]);
  assert(at(1892, ...SITE.at).includes("phonograph") && !at(1880, ...SITE.at).includes("phonograph") && at(1903.4, ...SITE.at).includes("phonograph"), "The row stands from 1881 to the end of the walk");
  assert.deepEqual(at(1878.33, 95, 300), []);
  assert.deepEqual([at(1890.95, -470, -500).includes("express"), at(1889, -470, -500).includes("express")], [true, false], "The train of the Northern Pacific");
  assert(express.has("express") && !power.has("express"));
  assert.deepEqual([at(SAT, -555, -809), at(1864.2, -555, -809), at(1878.33, -555, -809)], [["studio"], [], []], "The gallery of Sammis");
  assert.deepEqual([[1892, true], [1891.2, true], [1890.5, false]].map(([year, there]) => [at(year, 319.6, -839.7).includes("courthouse"), shut.visible === there]), [[true, true], [false, true], [false, true]], "The court house is shut until the county moves in");
  const doorway = scene.getObjectByName("Dark doors of the Central School");
  assert.deepEqual([[1890.4, true], [1889.5, true], [1889, false]].map(([year, there]) => [at(year, 221.5, -278.7).includes("centralschool"), doorway.visible === there]), [[true, true], [false, true], [false, true]], "The Central School is shut until the autumn of 1889");
  assert(["centralschool", "schoolclock", "schooltower"].every((id) => centralschool.has(id)) && !centralschool.has("clockroom") && !courthouse.has("schoolclock"));
  assert(["courthouse", "gallery", "clockroom", "cupola"].every((id) => courthouse.has(id)) && !courthouse.has("lobby") && !hotel.has("cupola"));
  assert(power.has("boilers") && !exchange.has("boilers") && !power.has("lobby") && telegraph.has("telegraph") && !telegraph.has("exchange") && hotel.has("lobby") && !hotel.has("toString") && studio.has("portrait") && !studio.has("lobby") && phonograph.has("phonograph") && phonograph.has("victrola") && !phonograph.has("lobby"));
  assert.deepEqual([1886, 1886.8, 1888.1].map((year) => at(year, -490, -850).includes("lightworks")), [false, true, false], "The first electric station");
  assert(["lightcold", "lightboard", "lookout"].every((id) => light.has(id)) && !light.has("lobby") && !power.has("lookout") && !exchange.has("lightcold"));
  assert.deepEqual([[1853, false], [1854.5, true], [1868.6, false]].map(([year, there]) => [at(year, -350, -560).includes("firstmill"), scene.getObjectByName("Dark doors of the first mill").visible === there]), [[false, true], [true, true], [false, true]], "Yesler’s first mill");
  assert(["firstcold", "firstengine", "firstsaw"].every((id) => sawyers.has(id)) && !sawyers.has("lightcold") && !light.has("firstcold"));
  assert(NEAR > 260 + 100, "The front of the exchange is made at 260 m");
});
await check("the years of the mill", () => {
  assert(evening(MILLED[0]) && !evening(MILLED[0] - 0.01) && !evening(MILLED[1]));
  assert(miller.site.until <= MILLED[1], "The house stands until then");
});
finish("The places to work at");
