// The electric light: who has it, from when, and what brings it there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { houseDay } from "../src/later/days.js";
import { STREET, lampsOn, shine, steady } from "../src/later/customers.js";
import { facade } from "../src/later/facade.js";
import { P } from "../src/later/ground/mesh.js";
import { materials } from "../src/later/ground/shader.js";
import { lifeOf } from "../src/later/plan.js";
import { PAINTS, SURFACES } from "../src/later/styles.js";
import { engineMaterial } from "../src/machinery/workshop.js";
import { fragment } from "../src/shaders.js";
import { MOST as LIT, hang, kindleLamps, streetLight, unhang } from "../src/streetLight.js";
import { CURRENT, MOST, PAINT, SERVICE, SURFACE, packService, serviceIn, serviceOf } from "../src/later/wiring.js";

// The number of a day fits beside every surface and paint, and leaves both as they are.
assert(SURFACES.length <= SURFACE && Object.keys(PAINTS).length <= PAINT, "No room is left beside the surfaces and the paints");
for (let n = 0; n <= MOST; n++)
  for (const [on, tone] of [[0, 0], [SURFACE - 1, PAINT - 1], [9, 33]]) {
    const look = (on | (tone << 8) | (0xff << 16) | (0xff << 24) | packService(n)) >>> 0;
    // As the shader does it, from the first two bytes.
    const surf = look & 255, second = (look >> 8) & 255;
    assert.equal(Math.floor(surf / SURFACE) + 8 * Math.floor(second / PAINT), n);
    assert.deepEqual([surf % SURFACE, second % PAINT, look >>> 16, serviceIn(look)], [on, tone, 0xffff, n]);
  }
assert.deepEqual(CURRENT, [...CURRENT].sort((a, b) => a - b), "The days are not in order");
assert.equal(serviceOf(undefined), 0);
assert(SERVICE[0] > 65535, "A house without wires has the electric light");
CURRENT.forEach((day, i) => assert.equal(SERVICE[serviceOf(day)], Math.fround(houseDay(day)), `day ${i}`));
assert.throws(() => serviceOf(1886.31));

const { records } = gather("data/later/records/", modelNames()), wired = records.filter((r) => r.wired);
const station = wired.find((r) => r.model === "electric-station-1886"), [built, gone] = lifeOf(station);
assert(built <= CURRENT[0] && gone > CURRENT.at(-1), "The station does not stand when its lamps burn");
assert.equal(station.wired, CURRENT[0], "The station has light on the first evening");
const middle = (r) => r.at ?? r.outline.reduce(([x, y], v, i, a) => (i % 2 ? [x, y + (2 * v) / a.length] : [x + (2 * v) / a.length, y]), [0, 0]);
for (const r of wired) {
  const [from, to] = lifeOf(r), [x, y] = middle(r), far = Math.hypot(x - station.at[0], y - station.at[1]);
  assert(from <= r.wired && to > r.wired, `${r.id} does not stand when it gets the light`);
  assert(r.wired >= CURRENT[0], `${r.id} has light before the station`);
  assert(far < 1600, `${r.id} lies ${far.toFixed(0)} m from the station, too far for its current`);
}
for (const day of CURRENT) assert(wired.some((r) => r.wired === day), `Nobody gets the light at ${day}`);

// The wires are there before those who use them.
const streets = JSON.parse(readFileSync("data/later/ground/streets.json", "utf8")).filter((r) => r.current);
assert(streets.length, "No street has the wires of the station");
for (const { id, current } of streets) {
  assert(Object.keys(current).every((k) => ["poles", "lamps", "every", "to"].includes(k)), id + " has something unknown in its current");
  assert(current.poles <= current.lamps && current.lamps >= CURRENT[0] && current.every >= 1, id + " has lamps without poles or current");
}
// Whatever goes with the station is declared in every shader that asks for it.
for (const [name, look] of Object.entries({ ...materials({}), facade: facade() })) for (const text of [look.vertexShader, look.fragmentShader]) for (const own of ["bulbs", "live", "service"])
  assert(!new RegExp(`\\b${own}\\b`).test(text.replace(/\/\/.*/g, "")) || new RegExp(`uniform \\w+ ${own}\\b`).test(text), `The shader of ${name} does not know ${own}`);
// What stands or passes below a street lamp shows its light, and knows the lamps.
for (const [name, text, uniforms] of [...Object.entries({ ...materials({}), facade: facade(), cars: engineMaterial({}) }).map(([name, look]) => [name, look.fragmentShader, look.uniforms]), ["the town", fragment]]) {
  assert(/streetLight\(/.test(text.replace(/vec3 streetLight\(vec3 at,vec3 n\)/, "")), `No street lamp lights ${name}`);
  if (uniforms) for (const own of Object.keys(streetLight)) assert.equal(uniforms[own], streetLight[own], `${name} has a ${own} of its own`);
}
// The lamps hang up with their square and go with it, light only in their years, and follow the switch.
{
  const eye = { x: 0, y: 0, z: 0 }, lit = () => streetLight.streetLit.value, posts = (rows) => ({ count: rows.length, lists: [rows.flatMap(([x]) => [x, 5, 4.9]), rows.flatMap(([x]) => [x, 5, 5.1]), [], rows.flatMap(([, paint]) => [paint, 7, 0, 0]), rows.flatMap(() => [1886.67, 1889.43])] });
  const bulbs = (from, n) => posts(Array.from({ length: n }, (_, i) => [from + i, P.bulb])), here = {}, there = {};
  hang(here, posts([[3, P.pole], [4, P.bulb], [6, P.lamp]]), P.bulb);
  for (const [year, n] of [[1886.6, 0], [1886.7, 1], [1889.5, 0]]) { kindleLamps(year, eye); assert.equal(lit(), n, `${n} lamp in ${year}`); }
  kindleLamps(1887, eye);
  assert.deepEqual(streetLight.streetLamps.value[0].toArray(), [4, 5, -5]);
  // Of more than the shaders have room for, those next to the eye.
  hang(there, bulbs(10, LIT + 4), P.bulb);
  kindleLamps(1887, eye);
  assert.equal(lit(), LIT);
  assert.deepEqual(streetLight.streetLamps.value.map(({ x }) => x), [4, ...Array.from({ length: LIT - 1 }, (_, i) => 10 + i)]);
  unhang(there), unhang(here), kindleLamps(1887, eye);
  assert.equal(lit(), 0);
  assert.equal(streetLight.bulbs, STREET);
  assert(lampsOn("streets", 1887) > 0);
  shine((id) => (id === "streets" ? [0, 1, 1] : [1, 1, 0]));
  assert.equal(streetLight.bulbs.value, 0, "The street lamps shine without current");
  steady();
  assert.equal(streetLight.bulbs.value, 1);
}
console.log(`${wired.length} houses with electric light of 1886, ${streets.length} streets with its wires`);
