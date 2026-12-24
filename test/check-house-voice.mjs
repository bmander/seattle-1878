// Listens to the lumber wagon and the carpenters: what is loud and what is still, how earth
// differs from planks, and that every piece of the house has its sound.
import assert from "node:assert/strict";
import * as T from "three";
import miller from "../data/orders/miller.json" with { type: "json" };
import { Carpenters, clatter, houseSounds, strikesFor } from "../src/house/houseSound.js";
import { blows, HouseVoice, outputs, quiet } from "../src/house/houseVoice.js";
import { teamModel } from "../src/house/teamModel.js";
import { Bill } from "../src/mill/bill.js";

const began = performance.now(), failures = [];
let count = 0;
async function check(name, body) {
  count++;
  try { await body(); } catch (e) { failures.push([name, e]); }
}
const rate = 48000, { max, abs, sqrt, PI, cos, sin, log10 } = Math;
function hear(seconds, state, strikes = []) {
  const v = new HouseVoice(rate), block = 128, n = Math.ceil((rate * seconds) / block) * block, out = outputs.map(() => new Float32Array(n)), part = out.map(() => new Float32Array(block));
  v.set({ ...quiet(), ...state });
  for (const blow of strikes) v.strike(...blow);
  for (let i = 0; i < n; i += block) { v.render(...part); part.forEach((x, k) => out[k].set(x, i)); }
  return Object.fromEntries(outputs.map((name, k) => [name, out[k]]));
}
const rms = (x, a = 0, b = x.length / rate) => { let e = 0; const i = Math.floor(a * rate), j = Math.floor(b * rate); for (let k = i; k < j; k++) e += x[k] ** 2; return sqrt(e / (j - i)); };
const peak = (x) => x.reduce((a, b) => max(a, abs(b)), 0), db = (x) => 20 * log10(x + 1e-12);
// How much of a sound lies about a pitch.
const about = (x, f) => { let sum = 0; for (const g of [0.9, 1, 1.1]) { let re = 0, im = 0; for (let k = 0; k < x.length; k++) { const w = (2 * PI * f * g * k) / rate; re += x[k] * cos(w); im += x[k] * sin(w); } sum += re * re + im * im; } return sum; };
const home = { hoof: "horses", jingle: "horses", snort: "horses", nail: "work", tack: "work", knock: "work", saw: "work", brick: "work", trowel: "work", board: "lumber", crash: "lumber" };

await check("nothing moves, nothing sounds", () => {
  for (const x of Object.values(hear(1, { planks: 1, load: 1, brake: 1 }))) assert.equal(peak(x), 0);
});
await check("every blow has its place, its strength and its end", () => {
  assert.deepEqual(Object.keys(home).sort(), [...blows].sort());
  for (const name of blows) for (const planks of [0, 1]) {
    const out = hear(2.4, { planks }, [[name, 1, 0.2, 1]]), x = out[home[name]];
    assert(Object.values(out).every((q) => q.every(Number.isFinite) && peak(q) <= 1 && peak(q.subarray(0, 0.19 * rate)) === 0), name);
    assert(peak(x) > 0.1 && rms(x, 0.2, 0.4) > 0.006, `${name}: ${db(peak(x))} dB`);
    assert(rms(x, 2.1, 2.4) < 0.004 || name === "crash" || name === "snort", `${name} goes on: ${db(rms(x, 2.1, 2.4))} dB`);
    for (const other of outputs) if (other !== home[name] && !(name === "crash" && other === "wagon")) assert.equal(peak(out[other]), 0, `${name} at the ${other}`);
  }
});
await check("the deck of the wharf is hollow, and earth is dull", () => {
  const [earth, deck] = [0, 1].map((planks) => hear(0.5, { planks }, [["hoof", 1, 0.05]]).horses);
  assert(about(deck, 520) / about(deck, 80) > 5 * (about(earth, 520) / about(earth, 80)));
  const [soft, hard] = [0, 1].map((planks) => rms(hear(3, { speed: 1.5, planks }).wagon));
  assert(hard > soft * 1.15, `${db(soft)} and ${db(hard)} dB`);
});
await check("wheels, brake and breath follow the wagon and the team", () => {
  const at = (state, name = "wagon") => rms(hear(3, state)[name], 0.5);
  assert(at({ speed: 0.6 }) < at({ speed: 1.5 }) * 0.8 && at({ speed: 1.5 }) < at({ speed: 2.7 }));
  assert(at({ speed: 1.5, brake: 1 }) > at({ speed: 1.5 }) * 1.2, "the shoes groan");
  assert(at({ breath: 0.3 }, "horses") < at({ breath: 1 }, "horses") * 0.6);
  for (const state of [{ speed: 2.7, planks: 1, load: 1, brake: 1, breath: 1 }]) for (const x of Object.values(hear(3, state))) assert(peak(x) < 0.99);
});
await check("every piece of the house is heard, and never too many at once", () => {
  const { job } = new Bill(miller);
  for (const { name } of job.items) for (const [blow, level, wait] of strikesFor(name)) assert(blows.includes(blow) && level > 0 && level <= 1 && wait >= 0, name);
  assert(new Set(job.items.map(({ name }) => strikesFor(name))).size >= 7, "wood, bricks and shingles differ");
  const crew = new Carpenters(), all = [];
  for (let i = 0; i < 400; i++) for (const [name, , wait] of crew.put(job.items[i * 6].name, i * 0.02)) all.push([i * 0.02 + wait, name]);
  assert(all.some(([, name]) => name === "saw"));
  for (let t = 0; t < 8; t++) { const n = all.filter(([at]) => at >= t && at < t + 1).length; assert(n > 0 && n <= 16, `${n} blows in one second`); }
  assert(clatter(6).every(([name, level, wait]) => name === "board" && level > 0 && level <= 1 && wait >= 0));
});
await check("a hoof falls for every stride of the horses", () => {
  const model = teamModel(new T.Scene()), way = { at: 10, point: (d) => [d, 0], heading: () => 0 };
  let falls = 0;
  for (let i = 0; i < 600; i++) { way.at += 0.05; model.put(way, () => 0, { gone: 0.05, v: 1.5, pull: 1000, dt: 0.033 }); if (i > 60) falls += model.falls.length; else model.falls; }
  // Eight hooves, each once in 1.55 m.
  const due = (8 * 539 * 0.05) / 1.55;
  assert(abs(falls - due) < 6, `${falls} for ${due}`);
  for (let i = 0; i < 30; i++) model.put(way, () => 0, { dt: 0.1 });
  assert.equal(model.falls.length, 0);
});
await check("it is quiet without a browser, and speaks to one that listens", async () => {
  houseSounds().update(0.1);
  const told = [], param = () => ({ value: 0, setTargetAtTime() {}, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} });
  const part = () => { const q = { gain: param(), frequency: param(), Q: param(), positionX: param(), positionY: param(), positionZ: param(), connect: (to) => to, disconnect() {} }; return q; };
  globalThis.AudioWorkletNode = class { constructor(ctx, name) { told.push(name); this.port = { postMessage: (m) => told.push(m) }; } connect(to) { return to; } disconnect() {} };
  const ctx = { currentTime: 0, sampleRate: rate, audioWorklet: { addModule: async (url) => told.push(url) }, createGain: part, createPanner: part, createBiquadFilter: part };
  const camera = { position: new T.Vector3(), quaternion: new T.Quaternion() }, sounds = houseSounds(() => ({ ctx, mix: part(), camera }));
  const step = async (n) => { for (let i = 0; i < n; i++) { ctx.currentTime += 0.05; sounds.update(0.05); await null; } };
  await step(5);
  assert.deepEqual(told, [], "nothing is fetched before there is something to hear");
  sounds.put("work", 5, 1, 0);
  sounds.piece("sill");
  await step(5);
  sounds.piece("sill");
  await step(5);
  assert(told[0] === "house-voice.js" && told[1] === "house-voice" && told.some((q) => q.strike instanceof Array && q.strike.some(([name]) => name === "nail")), JSON.stringify(told));
  await step(200);
  assert(!told.includes("end"));
  await new Promise((done) => setTimeout(done, 1300));
  assert(told.at(-1).end, "and it is let go");
});

for (const [name, e] of failures) console.error(`\n✗ ${name}\n${e.message}\n${(e.stack ?? "").split("\n").filter((l) => /\.m?js:/.test(l)).slice(0, 4).join("\n")}`);
console.log(`\n${count - failures.length} of ${count} checks of the voice of the house passed in ${((performance.now() - began) / 1000).toFixed(1)} s`);
process.exit(failures.length ? 1 : 0);
