// Tests of the voice of Yesler's mill (src/mill/millVoice.js) and of how it changes places
// with the recorded evening (src/mill/millSound.js, src/evening.js). No audio device.
import assert from "node:assert/strict";
import { mill as sources, millBed, received } from "../src/evening.js";
import { MillVoice, outputs, still, strokes } from "../src/mill/millVoice.js";
import { bedState, gainAt, heard, listen, outlets, strikesFor } from "../src/mill/millSound.js";

const { PI, abs, cos, floor, hypot, log10, max, sin, sqrt } = Math;
const began = performance.now(), failures = [];
let count = 0;
async function check(name, body) {
  count++;
  try { await body(); } catch (e) { failures.push([name, e]); }
}
const rate = 48000;
// Each output by its name, for so many seconds of a state that may change with time.
function sound(seconds, state) {
  const v = new MillVoice(rate), block = 128, n = Math.ceil((rate * seconds) / block) * block;
  const out = outputs.map(() => new Float32Array(n)), part = out.map(() => new Float32Array(block));
  let theta = 0, theta2 = 0, carriage = 12;
  for (let i = 0; i < n; i += block) {
    if (i % (block * 6) === 0) {
      const now = state(i / rate, v) ?? {}, dt = (block * 6) / rate;
      theta += (now.turns ?? 0) * 2 * PI * dt;
      theta2 += (now.turns2 ?? 0) * 2 * PI * dt;
      carriage += (now.carriageSpeed ?? 0) * dt;
      v.set({ ...still(), theta, theta2, carriage, ...now });
    }
    v.render(...part);
    part.forEach((x, k) => out[k].set(x, i));
  }
  return Object.fromEntries(outputs.map((name, k) => [name, out[k]]));
}
const at = (t) => floor(t * rate);
const rms = (x, a = 0, b = x.length / rate) => { let e = 0; for (let k = at(a); k < at(b); k++) e += x[k] ** 2; return sqrt(e / (at(b) - at(a))); };
const peak = (x, a = 0, b = x.length / rate) => { let p = 0; for (let k = at(a); k < at(b); k++) p = max(p, abs(x[k])); return p; };
const db = (x) => 20 * log10(x + 1e-12);
const near = (a, b, e, what) => assert(abs(a - b) <= e, `${what}: ${a}, not ${b}`);
// How strong one tone is.
const tone = (x, f, a, b) => {
  let re = 0, im = 0;
  for (let k = at(a), n = at(b), w = (2 * PI * f) / rate; k < n; k++) { const h = 1 - cos((2 * PI * (k - at(a))) / (n - at(a))); re += x[k] * cos(w * k) * h; im += x[k] * sin(w * k) * h; }
  return hypot(re, im) / (at(b) - at(a));
};
const strongest = (x, from, to, a, b, step = 1.004) => {
  let best = [0, 0];
  for (let f = from; f < to; f *= step) { const v = tone(x, f, a, b); if (v > best[0]) best = [v, f]; }
  return best[1];
};
const work = { turns: 55 / 60, beat: 0.6, chest: 0.5, cutoff: 0.66, governor: 1, turns2: 1.4375, beat2: 0.5, chest2: 0.4, line: 3.08, shaft: 2.75, saw: 7, planer: 27.7, swing: 14.2, pressure: 0.9, glow: 0.7, draft: 1 };
const running = sound(6, () => work);

await check("silence", () => {
  const cold = sound(0.6, () => ({}));
  for (const name of outputs) assert.equal(peak(cold[name]), 0, name + " of a cold mill");
  // A mill that has run and stops falls silent, all but the fire.
  const stopped = sound(4.5, (t) => (t < 1 ? work : { pressure: 0.9, glow: 0.5 }));
  for (const name of outputs) if (name !== "boiler" && name !== "whistle") assert(db(peak(stopped[name], 3.8)) < -80, `${name} goes on at ${db(peak(stopped[name], 3.8))} dB`);
  assert(peak(stopped.whistle, 3.8) < 0.02 && db(rms(stopped.boiler, 3.8)) < -35, "the boiler simmers");
});

await check("finite and bounded", () => {
  const all = Object.fromEntries(Object.keys(still()).map((k) => [k, 1]));
  const loud = sound(1.6, (t, v) => {
    if (!v.told) strokes.forEach((name, i) => v.strike(name, 1, (i % 24) * 0.05));
    v.told = true;
    return { ...all, theta: 12 * t, theta2: 20 * t, pumpTheta: 7 * t, turns: 2.4 * t, turns2: 3 * t, line: 5 * t, saw: 9 * t, upper: 14 * t, planer: 40 * t, swing: 25 * t, carriage: 12 + t };
  });
  for (const name of outputs) {
    assert(loud[name].every(Number.isFinite), name);
    assert(peak(loud[name]) <= 1 && rms(loud[name]) > 0.01 && rms(loud[name]) < 0.65, `${name} at ${db(rms(loud[name]))} dB, up to ${peak(loud[name])}`);
  }
  for (const name of outputs) assert(running[name].every(Number.isFinite) && peak(running[name]) < 0.98, `${name} reaches ${peak(running[name])} at work`);
});

// One cylinder, both ends: two beats a turn, of unequal weight.
await check("two beats to a turn", () => {
  for (const [name, turns, x] of [["exhaust", 55 / 60, running.exhaust], ["exhaust2", 1.4375, running.exhaust2], ["exhaust", 0.4, sound(5.6, () => ({ ...work, turns: 0.4 })).exhaust]]) {
    const seconds = 5, env = Array.from({ length: seconds * 50 }, (_, i) => rms(x, 0.5 + i / 50, 0.52 + i / 50)), top = max(...env);
    let beats = 0, armed = true;
    for (const e of env) {
      if (armed && e > 0.45 * top) { beats++; armed = false; }
      if (e < 0.2 * top) armed = true;
    }
    near(beats, 2 * turns * seconds, 1, `beats of ${name} at ${turns} turns a second`);
  }
  // Heavier when the saw loads the engine.
  const light = sound(3, () => ({ ...work, beat: 0.25 })).exhaust;
  assert(db(rms(running.exhaust, 1, 3)) > db(rms(light, 1)) + 4, "a loaded engine is louder");
});

await check("the saw", () => {
  const teeth = 42;
  for (const turns of [7, 5, 3]) {
    const x = sound(1.6, () => ({ saw: turns })).saw;
    near(strongest(x, 90, 380, 0.8, 1.5) / (teeth * turns), 1, 0.02, `the note at ${turns} turns a second`);
  }
  const cut = sound(4, (t) => ({ saw: t > 1.2 && t < 3 ? 6.57 : 7, cut: t > 1 && t < 3 ? 0.8 : 0, rate: 0.35 })).saw;
  const idle = db(rms(cut, 0.3, 1)), hard = db(rms(cut, 1.6, 3)), after = db(rms(cut, 3.7, 4));
  assert(hard > idle + 10 && hard < -8, `the cut at ${hard} dB over an idle saw at ${idle}`);
  near(after, idle, 2, "back to its idle ring");
  // Harder pressed, it screams: more of it lies high.
  const bright = (r) => { const x = sound(1.6, () => ({ saw: 7, cut: 0.8, rate: r })).saw; let a = 0, b = 0; for (let k = at(0.8) + 1; k < x.length; k++) { a += (x[k] - x[k - 1]) ** 2; b += x[k] ** 2; } return sqrt(a / b); };
  assert(bright(1) > 1.12 * bright(0.1), `${bright(1)} against ${bright(0.1)}`);
  // It sinks and groans as it stalls, and then nothing cuts.
  const stall = sound(3.5, (t) => ({ saw: max(0, 7 - 4 * max(0, t - 1)), cut: t > 0.3 ? 1 : 0, rate: 0.8 })).saw;
  assert(db(rms(stall, 2, 2.4)) > -32 && db(peak(stall, 3.4)) < -70, `${db(rms(stall, 2, 2.4))} and then ${db(peak(stall, 3.4))}`);
});

await check("every part is heard", () => {
  const parts = {
    engine: { cocks: 1 }, engine2: { knock2: 1 }, boiler: { door: 1 }, whistle: { whistle: 1 }, saw: { cut: 1, upper: 9, cutUpper: 1 }, carriage: { carriageSpeed: 0.8 },
    slip: { slip: 0.25, hauling: 1 }, edger: { edging: 1 }, swing: { swinging: 1 }, planer: { planing: 1 },
  };
  for (const [name, more] of Object.entries(parts)) {
    const x = sound(2.2, () => ({ ...work, ...more }))[name];
    assert(db(rms(x, 1, 2)) > db(rms(running[name], 1, 2)) + 2 && db(rms(x, 1, 2)) > -40, `${name} at ${db(rms(x, 1, 2))} dB, and else ${db(rms(running[name], 1, 2))}`);
  }
  // The whistle is a chord, and deep.
  const whistle = sound(2.4, () => ({ pressure: 0.95, whistle: 1 })).whistle;
  for (const f of [174.6, 220, 261.6]) assert(tone(whistle, strongest(whistle, f * 0.98, f * 1.02, 1.4, 2.2, 1.002), 1.4, 2.2) > 5 * tone(whistle, f * 1.1, 1.4, 2.2), "speaks at " + f);
  // Every stroke is heard at the place that belongs to it, and dies away.
  for (const name of strokes) {
    const x = sound(1.3, (t, v) => { if (!v.told) v.strike(name, 1, 0.1); v.told = true; }), loud = outputs.filter((k) => peak(x[k]) > 0.02);
    assert(loud.length === 1, `${name} is heard at ${loud}`);
    assert(peak(x[loud[0]], 0, 0.09) === 0, name + " waits its turn");
    assert(peak(x[loud[0]]) < 0.99, `${name} reaches ${peak(x[loud[0]])}`);
  }
});

// Nothing begins with a jump that is larger than what the sound itself does later on.
await check("no clicks", () => {
  const step = (x, a, b) => { let far = 0; for (let i = at(a) + 1; i < at(b); i++) far = max(far, abs(x[i] - x[i - 1])); return far; };
  for (const [name, on, rest = {}] of [["whistle", { whistle: 1 }], ["whistle", { safety: 0.4 }], ["engine", { cocks: 1, chest: 0.8, turns: 0.9 }, { turns: 0.9 }], ["saw", { cut: 1, rate: 0.6 }, { saw: 7 }], ["edger", { edging: 1 }, { line: 3.08 }],
    ["planer", { planing: 1 }, { planer: 27.7 }], ["swing", { swinging: 1 }, { swing: 14.2 }], ["boiler", { door: 1 }, { glow: 0.7 }], ["exhaust", { turns: 0.5, beat: 1 }], ["engine2", { line: 3 }]]) {
    const x = sound(3, (t) => ({ pressure: 0.95, ...rest, ...(t > 0.3 && t < 1.8 ? on : {}) }))[name], usual = step(x, 0.9, 1.7);
    assert(step(x, 0.25, 0.5) < 1.3 * usual, `${name} starts with ${step(x, 0.25, 0.5)}, usual ${usual}`);
    assert(step(x, 1.75, 2.9) < 1.3 * usual, `${name} ends with ${step(x, 1.75, 2.9)}, usual ${usual}`);
  }
});

await check("cost", () => {
  const busy = { ...work, upper: 9.6, cut: 1, cutUpper: 1, rate: 0.6, carriageSpeed: 0.4, slip: 0.25, hauling: 1, edging: 1, swinging: 1, planing: 1, whistle: 1, safety: 0.4, cocks: 1, cocks2: 1, door: 1 };
  const share = (state) => { sound(1, () => state); const a = process.cpuUsage().user; sound(4, () => state); return (process.cpuUsage().user - a) / 4e6; };
  const most = share(busy), usual = share(work), least = share({});
  if (process.argv.includes("-v")) console.log(`cost: all at once ${(100 * most).toFixed(1)}%, at work ${(100 * usual).toFixed(1)}%, cold ${(100 * least).toFixed(1)}% of a core`);
  assert(most < 0.25, `${(100 * most).toFixed(0)}% of a core`);
  assert(least < 0.03, `${(100 * least).toFixed(0)}% of a core at rest`);
});

// ------------------------------------------------- The voice and the bed

await check("hand-over", () => {
  // Nobody at work: the bed as it always was.
  assert.deepEqual(millBed(), { share: { main: 1, small: 1, saw: 1 }, speed: { main: 1, small: 1 } });
  assert.deepEqual(millBed(0, { main: 0.96, small: 1.03, sawing: true }), millBed());
  const usual = { main: 1, small: 1, sawing: true };
  assert.deepEqual(millBed(1, usual).share, { main: 0, small: 0, saw: 0 });
  let last = 1;
  for (let k = 0; k <= 1; k += 0.05) {
    const { share } = millBed(k, usual);
    near(share.saw ** 2 + sin((k * PI) / 2) ** 2, 1, 1e-9, "power of both together");
    assert(share.saw <= last);
    last = share.saw;
  }
  assert.deepEqual(millBed(0, { main: 0, small: 0, sawing: false }).share, { main: 0, small: 0, saw: 0 });
  const slow = millBed(0, { main: 0.5, small: 1, sawing: false });
  assert(slow.speed.main === 0.5 && slow.share.main > 0.2 && slow.share.main < 0.8 && slow.share.small === 1);
  assert.deepEqual(sources.map((s) => s.yesler), ["main", "small", "saw"]);
});

await check("levels", () => {
  assert.deepEqual(outlets.map((o) => o.name), outputs);
  // Where they change places both are about as loud, and close by nothing hurts.
  const by = Object.fromEntries(outlets.map((o) => [o.name, o]));
  for (const [voice, bed] of [["exhaust", 0], ["saw", 2]]) near(heard(by[voice].db, 72), received(sources[bed], 72), 2.5, voice + " and bed at 72 m");
  for (const o of outlets) {
    let last = Infinity;
    for (const d of [0.1, 1, 2, 5, 12, 30, 60, 90]) {
      const g = gainAt(o, d);
      assert(g > 0 && g <= last && heard(o.db, d) < 61.6, `${o.name} at ${d} m`);
      last = g;
    }
  }
  // All that the sawyer hears at once, by power, leaves room below full scale.
  const sum = sqrt(outlets.reduce((p, o) => p + (gainAt(o, { saw: 2.5, carriage: 3, exhaust: 20, engine: 20 }[o.name] ?? 15) * rms(running[o.name])) ** 2, 0));
  assert(db(sum) < -20 && db(sum) > -50, `the running mill at ${db(sum)} dB`);
});

await check("words for the voice", async () => {
  const known = Object.keys(still()).sort();
  let Mill;
  try { ({ Mill } = await import("../src/mill/millWorks.js")); } catch (e) { if (e.code !== "ERR_MODULE_NOT_FOUND") throw e; }
  if (Mill) {
    const m = new Mill(), heardOf = new Set();
    for (let t = 0; t < 90; t += 1 / 20) {
      m.step(1 / 20);
      for (const [type, detail] of m.take()) for (const [name] of strikesFor(type, detail)) { heardOf.add(type); assert(strokes.includes(name), name); }
      const s = listen(m);
      assert.deepEqual(Object.keys(s).sort(), known);
      for (const [k, v] of Object.entries(s)) assert(Number.isFinite(v), `${k} is ${v}`);
    }
    const b = bedState(m);
    near(b.main, 1, 0.15, "the main engine of the crew");
    near(b.small, 1, 0.15, "the finishing engine of the crew");
    assert(heardOf.has("land") && heardOf.has("bite"), "the crew is heard: " + [...heardOf]);
    assert.equal(listen(m, still(), true).turns, 0, "a paused mill stands");
  }
  for (const type of ["stoke", "shut", "noFuel", "slip", "belt", "knock", "hook", "arrive", "load", "land", "turn", "set", "dogs", "bite", "through", "stall", "loose", "bump", "slab", "edge", "edged", "pull", "trimmed", "plane", "piled", "order", "signal", "crewStart"])
    for (const detail of [undefined, 0, 1, { kind: "slab" }, "fire"])
      for (const [name, level, wait, place] of strikesFor(type, detail)) assert(strokes.includes(name) && level > 0 && level <= 1 && wait >= 0 && (!place || outputs.includes(place)), type);
  for (const [where, what] of [["boiler", "plug"], ["main", "head"], ["small", "wheel"], ["saw", "teeth"]]) assert(strikesFor("wreck", { where, what }).length, what);
});

for (const [name, e] of failures) console.error(`FAILED ${name}: ${e.name === "AssertionError" ? e.message : e.stack}`);
console.log(`Verified ${count - failures.length} of ${count} groups of tests of the voice of the mill in ${((performance.now() - began) / 1000).toFixed(1)} s`);
if (failures.length) process.exitCode = 1;
