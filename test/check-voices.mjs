// What a machine leaves behind when it stops. Numbers that die away and never reach zero make
// a processor many times slower, till the audio thread is late, crackles and falls silent. So
// no voice may keep one. This looks at the numbers and not at the clock.
import assert from "node:assert/strict";
import * as engine from "../src/engines/engineVoice.js";
import * as exchange from "../src/exchange/exchangeVoice.js";
import * as house from "../src/house/houseVoice.js";
import * as mill from "../src/mill/millVoice.js";
import * as driver from "../src/piledriver/driverVoice.js";
import * as power from "../src/power/powerVoice.js";
import * as cable from "../src/streetcars/cableVoice.js";
import * as electric from "../src/streetcars/electricVoice.js";
import * as horse from "../src/streetcars/horseVoice.js";

const began = performance.now(), failures = [];
let count = 0;
// All of it dies away in seconds, whatever the rate, so a low one will do.
const rate = 8000, BLOCK = 128, TINY = 1e-150;
const voices = {
  engine: [engine.EngineVoice, engine.quiet, 4], cable: [cable.CableVoice, cable.quiet, 4], electric: [electric.ElectricVoice, electric.quiet, 4], horse: [horse.HorseVoice, horse.quiet, 4],
  house: [house.HouseVoice, house.quiet, 4], exchange: [exchange.ExchangeVoice, exchange.quiet, 5],
  driver: [driver.DriverVoice, driver.quiet, driver.outputs.length],
  mill: [mill.MillVoice, mill.still, mill.outputs.length], power: [power.PowerVoice, power.still, power.outputs.length],
};
// Every number that is not zero and yet next to nothing, by its path.
function faint(thing, path = "", found = [], seen = new Set()) {
  if (typeof thing === "number") { if (thing !== 0 && Math.abs(thing) < TINY) found.push(`${path} = ${thing}`); }
  else if (thing && typeof thing === "object" && !seen.has(thing)) {
    seen.add(thing);
    for (const [key, x] of thing instanceof Map ? thing : Object.entries(thing)) faint(x, `${path}.${key}`, found, seen);
  }
  return found;
}
// Runs a machine for two seconds with all that it has, and then for a while with what is left.
function after(name, left, seconds = 45) {
  const [Voice, quiet, n] = voices[name], v = new Voice(rate, {}), out = Array.from({ length: n }, () => new Float32Array(BLOCK));
  const all = Object.fromEntries(Object.keys(quiet()).map((key) => [key, 1])), rest = { ...quiet(), ...left };
  for (let i = 0; i * BLOCK < rate * (seconds + 2); i++) {
    v.set(i * BLOCK < 2 * rate ? all : rest);
    v.render(...out);
  }
  return faint(v);
}
function check(name, left) {
  count++;
  try {
    const found = after(name, left);
    assert(!found.length, `${found.length} numbers next to nothing, such as ${found.slice(0, 4).join(", ")}`);
  } catch (e) { failures.push([`${name} with ${JSON.stringify(left)}`, e]); }
}
for (const name in voices) {
  check(name, {});
  // Then one thing goes on alone, as a chest full of steam or a saw that cuts nothing.
  for (const key in voices[name][1]()) check(name, { [key]: 1 });
}

for (const [name, e] of failures) console.error(`FAILED: ${name}\n${e.message}\n`);
console.log(`${count - failures.length} of ${count} checks of the voices at rest passed in ${((performance.now() - began) / 1000).toFixed(1)} s.`);
process.exitCode = failures.length ? 1 : 0;
