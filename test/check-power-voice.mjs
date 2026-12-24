// Tests of the voice of the power house (src/power/powerVoice.js), of how it is placed
// (powerSound.js) and of its steam and smoke (powerSteam.js). No audio device.
import assert from "node:assert/strict";
import { Matrix4, PerspectiveCamera, Vector3 } from "three";
import { heard } from "../src/mill/millSound.js";
import { UP, boiler, boilers, dynamos, engine, house, ratios, stations } from "../src/power/powerPlan.js";
import { manifold, powerControls } from "../src/power/powerControls.js";
import { BARS, PowerVoice, belts, outputs, still, strokes } from "../src/power/powerVoice.js";
import { Watch, between, controlStrikes, levelAt, listen, outlets, powerSounds, shares, strikesFor, strokeOf } from "../src/power/powerSound.js";
import { powerSteam, under } from "../src/power/powerSteam.js";

const { PI, abs, acos, cos, floor, hypot, log10, max, min, sin, sqrt } = Math;
const began = performance.now(), failures = [];
let count = 0;
async function check(name, body) {
  count++;
  try { await body(); } catch (e) { failures.push([name, e]); }
}
const rate = 48000, block = 128;
// Each output by its name, for so many seconds of a state that may change with time.
function sound(seconds, state) {
  const v = new PowerVoice(rate), n = Math.ceil((rate * seconds) / block) * block, out = outputs.map(() => new Float32Array(n)), part = out.map(() => new Float32Array(block)), run = {};
  for (let i = 0; i < n; i += block) {
    if (i % (block * 6) === 0) {
      const now = state(i / rate, v) ?? {}, dt = (block * 6) / rate;
      for (const [angle, speed, k] of [["thetaN", "turnsN", 2 * PI], ["thetaS", "turnsS", 2 * PI], ["phase1", "pump1", 1], ["phase2", "pump2", 1], ["phase3", "pump3", 1]]) run[angle] = (run[angle] ?? 0) + (now[speed] || 0) * k * dt;
      v.set({ ...still(), ...run, ...now });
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
// The share of a sound over a frequency.
const over = (x, hz, a, b) => {
  const k = 1 - Math.exp((-2 * PI * hz) / rate);
  let low = 0, all = 0, high = 0;
  for (let i = at(a); i < at(b); i++) { low += k * (x[i] - low); all += x[i] ** 2; high += (x[i] - low) ** 2; }
  return high / all;
};
const turns = engine.rpm / 60, spin = turns * ratios.line * ratios.dynamo;
const work = { heater: 1, line: turns * ratios.line, line2: turns * ratios.line, buzz: 0.8, glow: 0.8, draft: 1, simmer: 0.95, pump1: 0.6 };
for (const side of ["N", "S"]) Object.assign(work, { ["turns" + side]: turns, ["beat" + side]: 0.6, ["chest" + side]: 0.9, ["cut" + side]: 0.28, ["trips" + side]: 1 });
for (const { n } of dynamos) Object.assign(work, { ["spin" + n]: spin, ["load" + n]: 0.56, ["volts" + n]: 1, ["share" + n]: 0.577 });
const running = sound(5, () => work), busy = ["exhaust", "north", "south", "shaft", "dynamosN", "dynamosS", "board", "boilers", "pumps"];

await check("silence", () => {
  const cold = sound(0.5, () => ({}));
  for (const name of outputs) assert.equal(peak(cold[name]), 0, name + " of a cold house");
  const stopped = sound(4, (t) => (t < 1 ? work : { glow: 0.5, simmer: 0.9 }));
  for (const name of outputs) if (name !== "boilers") assert(db(peak(stopped[name], 3.5)) < -80, `${name} goes on at ${db(peak(stopped[name], 3.5))} dB`);
  assert(db(rms(stopped.boilers, 3.5)) < -25, "the fires go on, quietly");
  for (const name of outputs) assert.equal(peak(running[name]) > 0.01, busy.includes(name), name + " at work");
});

await check("finite and bounded", () => {
  const all = Object.fromEntries(Object.keys(still()).map((k) => [k, 1]));
  const loud = sound(1.8, (t, v) => {
    if (!v.told) strokes.forEach((name, i) => v.strike(name, 1, (i % 24) * 0.05));
    v.told = true;
    return { ...all, turnsN: 3 * t, turnsS: 2 * t, line: 6 * t, line2: 5 * t, spin1: 20 * t, spin4: 30 * t, pump1: 2 * t, pump3: 2 * t, wristN: sin(9 * t), car: 3 * t };
  });
  for (const name of outputs) {
    assert(loud[name].every(Number.isFinite), name);
    assert(peak(loud[name]) <= 1 && rms(loud[name]) > 0.004 && rms(loud[name]) < 0.65, `${name} at ${db(rms(loud[name]))} dB, up to ${peak(loud[name])}`);
  }
  for (const name of outputs) assert(running[name].every(Number.isFinite) && peak(running[name]) < 0.9, `${name} reaches ${peak(running[name])} at work`);
  // Numbers that are none do not get in.
  const odd = sound(0.8, (t) => (t < 0.3 ? work : Object.fromEntries(Object.keys(still()).map((k, i) => [k, [NaN, undefined, Infinity, "x", null][i % 5]]))));
  for (const name of outputs) assert(odd[name].every(Number.isFinite), name + " after NaN");
  assert(rms(odd.north, 0.5) > 0.01, "the engine runs on");
});

// Peaks of the short loudness of a sound over a share of its largest.
function beats(x, from, seconds, high = 0.45, low = 0.2, width = 0.02) {
  const env = Array.from({ length: floor(seconds / width) }, (_, i) => rms(x, from + i * width, from + (i + 1) * width)), top = max(...env), times = [];
  let armed = true;
  env.forEach((e, i) => {
    if (armed && e > high * top) { times.push(from + i * width); armed = false; }
    if (e < low * top) armed = true;
  });
  return times;
}
await check("the engines", () => {
  // A cylinder that works at both ends breathes twice in a turn.
  for (const t of [turns, 0.5]) {
    const x = sound(6.6, () => ({ turnsN: t, beatN: 0.6 })).exhaust, env = Array.from({ length: 600 }, (_, i) => rms(x, 0.5 + i / 100, 0.51 + i / 100)), mean = env.reduce((a, b) => a + b) / 600;
    let best = [0, 0];
    for (let f = 0.6; f < 9; f += 0.02) { let re = 0, im = 0; env.forEach((e, i) => { re += (e - mean) * cos((2 * PI * f * i) / 100); im += (e - mean) * sin((2 * PI * f * i) / 100); }); if (hypot(re, im) > best[0]) best = [hypot(re, im), f]; }
    near(best[1], 2 * t, 0.06, `breaths in a second at ${t} turns`);
    assert(best[0] / 600 > 0.15 * mean, "they are told apart: " + best[0] / 600 / mean);
  }
  assert(over(running.exhaust, 1000, 1, 3) < 0.12, "soft, not a bark: " + over(running.exhaust, 1000, 1, 3));
  // The trip and the pot come where the cut-off says, twice in a turn.
  const slow = 0.6;
  for (const cut of [0.15, 0.4]) {
    const late = [], v = new PowerVoice(rate), part = outputs.map(() => new Float32Array(block)), hit = v.hit.bind(v);
    let theta = 0;
    v.hit = (kind, level, where, wait) => { if (kind === "trip") late.push(v.engines[0].half === undefined ? 0 : v.turning.N.angles[block - 1]); return hit(kind, level, where, wait); };
    for (let i = 0; i < rate * 5; i += block) { theta += (2 * PI * slow * block) / rate; v.set({ ...still(), thetaN: theta, turnsN: slow, chestN: 0.8, cutN: cut, tripsN: 1 }); v.render(...part); }
    near(late.length, 2 * slow * 5, 1, "trips at a cut-off of " + cut);
    for (const x of late) near((x % PI + PI) % PI, acos(1 - 2 * cut), 0.06, "angle of the trip");
  }
  const clicks = (state) => { let k = 0; const v = new PowerVoice(rate), part = outputs.map(() => new Float32Array(block)), hit = v.hit.bind(v); v.hit = (kind, ...rest) => { if (kind === "trip") k++; hit(kind, ...rest); }; for (let i = 0, th = 0; i < rate * 2; i += block) { th += (2 * PI * turns * block) / rate; v.set({ ...still(), turnsN: turns, thetaN: th, chestN: 0.8, ...state }); v.render(...part); } return k; };
  assert.equal(clicks({ tripsN: 0, cutN: 0.3 }), 0, "with the hook off nothing trips");
  assert.equal(clicks({ tripsN: 1, cutN: 0.95 }), 0, "and a valve that is not tripped closes in silence");
  // By hand the plate rattles, and stands silent when the hand rests.
  const hand = sound(2, (t) => ({ wristN: t < 1 ? sin(8 * t) : sin(8) })).north;
  assert(rms(hand, 0, 1) > 0.003 && db(peak(hand, 1.5)) < -70, "the starting bar");
  // Running away she howls higher and higher.
  const howl = (t) => strongest(sound(1.6, () => ({ ...work, turnsN: t, chestN: 0.2, beatN: 0 })).north, 300, 900, 0.8, 1.5);
  assert(howl(3.6) > 1.15 * howl(2.9), "run away");
});

await check("belts and shaft", () => {
  near(belts.engine.long / (engine.wheel.r * 2 * PI * turns), 1.42, 0.03, "seconds for a round of the wide belt");
  const v = new PowerVoice(rate), part = outputs.map(() => new Float32Array(block)), slaps = [], laces = [], hit = v.hit.bind(v);
  v.hit = (kind, level, where, wait) => { if (kind === "slap" && where === "shaft") slaps.push(v.time); if (kind === "lace" && where === "dynamosN") laces.push(v.time); hit(kind, level, where, wait); };
  for (let i = 0; i < rate * 9; i += block) { v.set({ ...still(), line: work.line, spin1: spin, volts1: 1, share1: 1 }); v.render(...part); }
  const mean = (x) => (x.at(-1) - x[0]) / (x.length - 1);
  near(mean(slaps), belts.engine.long / (engine.wheel.r * 2 * PI * turns), 0.02, "a round of the wide belt");
  near(mean(laces), belts.dynamo.long / (0.19 * 2 * PI * spin), 0.01, "a round of the belt of a dynamo");
  const x = sound(3, (t) => ({ ...work, slip: t > 1 && t < 2 ? 0.8 : 0 })).shaft;
  assert(db(rms(x, 1.3, 2)) > db(rms(x, 0.3, 1)) + 3, "a belt that slips cries");
  assert(tone(x, strongest(x, 600, 800, 1.3, 1.9), 1.3, 1.9) > 4 * tone(x, 700, 0.3, 0.9), "with a note");
});

await check("dynamos", () => {
  for (const t of [spin, 9]) near(strongest(sound(1.4, () => ({ spin1: t, volts1: 1, load1: 0.7, share1: 1 })).dynamosN, 300, 1100, 0.6, 1.3, 1.002) / (BARS * t), 1, 0.01, `the note at ${t} turns a second`);
  const x = (more) => sound(1.4, () => ({ spin4: spin, volts4: 1, load4: 0.1, share4: 1, ...more })).dynamosS, idle = x({});
  assert(rms(x({ load4: 1 }), 0.5) > 1.4 * rms(idle, 0.5), "she hums with the load");
  assert(over(x({ spark4: 1 }), 3000, 0.5, 1.3) > 2 * over(idle, 3000, 0.5, 1.3), "sparks crackle");
  assert(rms(x({ motoring4: 1 }), 0.5) > 1.5 * rms(idle, 0.5), "and she groans as a motor");
  assert.equal(peak(sound(0.5, () => ({ spin1: spin, volts1: 1 })).dynamosN), 0, "one that is far off costs nothing");
});

await check("pumps and telephone", () => {
  const four = (rateOf, key, name, more = {}) => beats(sound(4.4, () => ({ [key]: rateOf, ...more }))[name], 0.2, 4, 0.4, 0.33, 0.015).length;
  near(four(0.6, "pump1", "pumps"), 0.6 * 4 * 4, 2, "clacks of the feed pump");
  near(four(0.4, "pump3", "firepump"), 0.4 * 4 * 4, 2, "clacks of the fire pump");
  const ring = sound(5, () => ({ ringing: 1 })).barn;
  assert(rms(ring, 0.2, 1.4) > 0.03 && db(rms(ring, 2.9, 3.3)) < -40 && rms(ring, 3.6, 4.6) > 0.03, "it rings, waits and rings again");
});

await check("every part is heard", () => {
  const parts = {
    vent: { safety: 0.4 }, north: { headN: 1 }, south: { cocksS: 1 }, shaft: { clutch: 1 }, board: { arc: 1 }, boilers: { door: 1 }, firepump: { hose: 1, pump3: 1 }, barn: { ringing: 1 }, cars: { car: 2, pull: 1 }, exhaust: { beatN: 1, beatS: 1 }, dynamosN: { spark1: 1, spark2: 1 }, dynamosS: { burn5: 1, motoring5: 1 }, pumps: { pump2: 1 },
  };
  for (const [name, more] of Object.entries(parts)) {
    const x = sound(1.8, () => ({ ...work, ...more }))[name], louder = db(rms(x, 0.8)) - db(rms(running[name], 0.8, 1.8));
    assert(louder > 0.7 && db(rms(x, 0.8)) > -40, `${name} at ${db(rms(x, 0.8))} dB, ${louder} more than else`);
  }
  // Knocking, blow-off, doors, crown and a hot bearing.
  for (const [name, more] of [["north", { knockN: 1 }], ["vent", { blow: 1 }], ["cars", { doors: 0.6 }], ["boilers", { crown: 1 }], ["south", { dryS: 1 }], ["shaft", { dry: 1 }]])
    assert(rms(sound(1.8, () => ({ ...work, ...more }))[name], 0.8) > 1.03 * rms(running[name], 0.8, 1.8), name + " with " + Object.keys(more));
  // Every stroke is heard at the place that belongs to it, and dies away.
  for (const name of strokes) {
    const wreck = ["wheel", "head", "crown", "armature", "seize"].includes(name), x = sound(["gong", "bell"].includes(name) ? 11 : wreck ? 7 : 4, (t, v) => { if (!v.told) v.strike(name, 1, 0.1); v.told = true; }), loud = outputs.filter((k) => peak(x[k]) > 0.012);
    assert(loud.length === 1, `${name} is heard at ${loud}`);
    const here = x[loud[0]], o = outlets.find((q) => q.name === loud[0]);
    assert(peak(here, 0, 0.09) === 0, name + " waits its turn");
    assert(peak(here) < 0.99, `${name} reaches ${peak(here)}`);
    assert(db(peak(here, here.length / rate - 0.4)) < -60, `${name} dies away`);
    const mine = wreck || ["breaker", "lift", "hammer"].includes(name) ? 3 : 1.2;
    assert(peak(here) * levelAt(o, 2.5) < mine, `${name} at ${peak(here) * levelAt(o, 2.5)} two steps away`);
  }
});

// Nothing begins with a jump that is larger than what the sound itself does later on.
await check("no clicks", () => {
  const step = (x, a, b) => { let far = 0; for (let i = at(a) + 1; i < at(b); i++) far = max(far, abs(x[i] - x[i - 1])); return far; };
  for (const [name, on, rest = {}] of [["vent", { safety: 0.4 }], ["vent", { blow: 1 }], ["north", { cocksN: 1, chestN: 0.8, turnsN: 1 }, { turnsN: 1 }], ["shaft", { slip: 1 }, { line: 4, line2: 4 }], ["shaft", { clutch: 1 }, { line: 4, line2: 4 }],
    ["boilers", { door: 1 }, { glow: 0.7 }], ["exhaust", { turnsN: 0.5, beatN: 1 }], ["dynamosN", { load1: 1 }, { spin1: spin, volts1: 1, share1: 1 }], ["board", { buzz: 1 }], ["firepump", { hose: 1 }], ["cars", { car: 2, pull: 1 }], ["cars", { doors: 1 }]]) {
    const x = sound(2.6, (t) => ({ simmer: 0.95, ...rest, ...(t > 0.3 && t < 1.6 ? on : {}) }))[name], usual = step(x, 0.8, 1.55);
    assert(step(x, 0.25, 0.5) < 1.35 * usual, `${name} starts with ${step(x, 0.25, 0.5)}, usual ${usual}`);
    assert(step(x, 1.55, 2.5) < 1.35 * usual, `${name} ends with ${step(x, 1.55, 2.5)}, usual ${usual}`);
  }
});

await check("cost", () => {
  const all = { ...Object.fromEntries(Object.keys(still()).map((k) => [k, 1])), ...work, pump2: 1, pump3: 1 };
  const share = (state) => { sound(0.6, () => state); const a = process.cpuUsage().user; sound(3, () => state); return (process.cpuUsage().user - a) / 3e6; };
  const least = (state) => min(share(state), share(state)), most = least(all), usual = least(work), rest = least({});
  if (process.argv.includes("-v")) console.log(`cost: all at once ${(100 * most).toFixed(1)}%, at work ${(100 * usual).toFixed(1)}%, cold ${(100 * rest).toFixed(1)}% of a core`);
  assert(most < 0.3, `${(100 * most).toFixed(0)}% of a core`);
  assert(usual < 0.2, `${(100 * usual).toFixed(0)}% of a core at work`);
  assert(rest < 0.03, `${(100 * rest).toFixed(0)}% of a core at rest`);
});

// ------------------------------------------------- How it is placed

// Loudness by the A curve, of a window now and then.
function loudness(x) {
  const N = 4096;
  let sum = 0, windows = 0;
  for (let from = rate; from + N <= x.length; from += N * 4, windows++) {
    const re = Float64Array.from({ length: N }, (_, i) => x[from + i] * (1 - cos((2 * PI * i) / N)) * 0.8165), im = new Float64Array(N);
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) [re[i], re[j]] = [re[j], re[i]]; }
    for (let L = 2; L <= N; L <<= 1) for (let k = 0; k < L / 2; k++) {
      const c = cos((2 * PI * k) / L), s = -sin((2 * PI * k) / L);
      for (let i = k; i < N; i += L) { const j = i + L / 2, a = re[j] * c - im[j] * s, b = re[j] * s + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - b; re[i] += a; im[i] += b; }
    }
    for (let k = 1; k < N / 2; k++) { const q = ((k * rate) / N) ** 2, A = (1.2589 * 148693636 * q * q) / ((q + 424.36) * sqrt((q + 11599.29) * (q + 544496.41)) * (q + 148693636)); sum += (2 * (re[k] ** 2 + im[k] ** 2) * A * A) / N / N; }
  }
  return 10 * log10(sum / windows + 1e-12);
}
await check("levels", () => {
  assert.deepEqual(outlets.map((o) => o.name), outputs);
  const by = Object.fromEntries(outlets.map((o) => [o.name, o]));
  for (const name of busy) near(loudness(running[name]), by[name].own, 2, "loudness of the bare output " + name);
  near(loudness(sound(3, () => ({ safety: 0.4 })).vent), by.vent.own, 2, "of a safety valve");
  near(loudness(sound(3, () => ({ hose: 1, pump3: 1 })).firepump), by.firepump.own, 2, "of the hose");
  near(loudness(sound(3, () => ({ car: 2, pull: 1 })).cars), by.cars.own, 2, "of a car");
  for (const o of outlets) {
    let last = Infinity;
    for (const d of [0.1, 1, 2, 5, 12, 30, 60, 90]) {
      const g = levelAt(o, d);
      assert(g > 0 && g <= last && heard(o.db, d) < 61.6, `${o.name} at ${d} m`);
      last = g;
    }
  }
  // All that one hears at once in the middle of the engine room, by power, leaves room below full scale.
  const far = { exhaust: 16, boilers: 20, board: 5 }, behind = { exhaust: between(0, 1, 0, {}).loss, boilers: between(2, 1, 0, {}).loss };
  const sum = sqrt(busy.reduce((p, name) => p + (levelAt(by[name], far[name] ?? 7) * 10 ** (-(behind[name] ?? 0) / 20) * rms(running[name])) ** 2, 0));
  assert(db(sum) < -18 && db(sum) > -45, `the house at work at ${db(sum)} dB`);
});

await check("walls", () => {
  for (let a = 0; a <= 8; a++) for (let b = 0; b <= 8; b++) for (const open of [0, 1]) {
    const w = between(a, b, open), { loss, top } = w, back = between(b, a, open, {});
    assert(a === b ? loss === 0 : loss >= 3 && loss < 45, `from ${a} to ${b}: ${loss} dB`);
    near(back.loss, loss, 1e-9, "the same both ways");
    assert(top > 300 && top <= 20000);
  }
  assert(between(4, 0, 1, {}).loss < between(4, 0, 0, {}).loss - 6, "open doors let the car house be heard");
  assert(between(1, 2, 0, {}).loss > 10, "brick stands between fires and engines");
  assert(between(1, 7, 0, {}).loss < between(1, 4, 0, {}).loss, "the stairs let more through than the floor");
  const list = dynamos.map(({ s, body }) => new Vector3(s, 0.7, -body)), part = shares(list, new Vector3(39, 1.6, -list[1].z * -1));
  near(part.reduce((p, q) => p + q * q, 0), 1, 1e-9, "shares");
  assert(part[1] > 0.6 && part[5] < 0.2, "one hears the machine that one stands by: " + part);
});

// ------------------------------------------------- The works

let Power = null;
try { ({ Power } = await import("../src/power/powerWorks.js")); } catch (e) { if (e.code !== "ERR_MODULE_NOT_FOUND") throw e; }
// The bare shape of the works, in even running, as the contract has it.
function stub() {
  const ctl = {}, line = turns * ratios.line, on = { damper: 1, steam: 1, clutch: 1, main: 1, equalizer: 1, feed: 0.4, field: 0.6 };
  for (const list of Object.values(powerControls)) for (const c of list) if (!["press", "read"].includes(c.kind)) for (const n of c.of ? list.find((q) => q.id === c.of).steps : [""]) ctl[c.id + n] = on[c.id] ?? (c.kind === "dial" ? c.steps[0] : 0);
  Object.assign(ctl, { throttleN: 1, throttleS: 1, hookN: 1, hookS: 1, governorN: 1, governorS: 1, heater: 1, feeder1: 1, feeder2: 1, light: 1 });
  const p = {
    ctl, clock: 0, lamps: 1, flash: null, wrecked: null, hose: 0, engines: {}, shaft: { north: { theta: 0, turns: line }, south: { theta: 0, turns: line }, joined: 0, coupling: 0, hot: 0, belts: { north: 0, south: 0 } },
    boilers: boilers.map(({ n }) => ({ n, pressure: 690, water: 0.55, fire: 0.8, coal: 0.6, clinker: 0.1, door: 0, shine: 0, popped: false, blowing: 0, shovel: 0, rake: 0, stack: 0.7 })),
    main: { pressure: 680 }, pumps: [1, 2, 3].map((n) => ({ n, phase: 0, rate: n === 1 ? 0.6 : 0, primed: true })),
    dynamos: dynamos.map(({ n }) => ({ n, turns: spin, clutch: 1, slipping: 0, volts: 500, amps: 70, spark: 0, hot: 0, motoring: false, tripped: false })),
    board: { volts: 500, amps: 420, feeders: [{ open: false, arc: 0 }, { open: false, arc: 0 }] }, barn: { north: 0, south: 0, cars: [{ no: 3, track: 0, s: 8 }, { no: 5, track: 1, s: 26 }], ringing: false, gong: 0 },
    step(dt) { p.clock += dt; for (const e of Object.values(p.engines)) e.theta += e.turns * 2 * PI * dt; p.pumps[0].phase += 0.6 * dt; },
    take: () => [],
  };
  for (const side of ["north", "south"]) p.engines[side] = { side, oil: 0.5, theta: 0, turns, chest: 640, beat: 0.6, cut: 0.28, wrist: 0, hook: 1, hot: 0, water: 0, knocking: false, bar: 0, card: null };
  return p;
}
const words = Object.keys(still()).sort();
const plain = (state) => { assert.deepEqual(Object.keys(state).sort(), words); for (const [k, v] of Object.entries(state)) assert(Number.isFinite(v), `${k} is ${v}`); };

await check("words for the voice", () => {
  const p = stub(), w = new Watch(), s = listen(p, still(), false, {}, w);
  plain(s);
  near(s.spin1, spin, 1e-9, "armature"); near(s.line, turns * ratios.line, 1e-9, "shaft"); assert(s.tripsN === 1 && s.glow > 0.7);
  // Rubbish in the state stays out of the voice.
  const odd = stub();
  odd.engines.north.turns = NaN; odd.boilers[2].pressure = undefined; odd.dynamos[3].amps = "x"; odd.shaft.belts = undefined; odd.board.feeders[1] = null;
  plain(listen(odd, still()));
  const paused = listen(p, still(), true);
  assert(paused.turnsN === 0 && paused.spin3 === 0 && paused.pump1 === 0 && paused.glow > 0.5, "a paused house stands");
  // What breaks is heard where it broke.
  p.wrecked = { what: "head", where: "south" };
  assert(listen(p, still()).headS === 1 && listen(p, still()).headN === 0);
  p.wrecked = { what: "crown", where: 4 };
  assert(listen(p, still()).crown > 0.9);
  p.wrecked = { what: "armature", where: 5 };
  assert(listen(p, still(), false, {}, w).burn5 > 0.9);
});

await check("what the state alone tells", () => {
  const p = stub(), w = new Watch(), step = (change) => { change?.(p); p.step(0.1); const out = w.look(p); for (const [name, level, wait, place] of out) assert(strokes.includes(name) && level > 0 && level <= 1 && wait >= 0 && (!place || outputs.includes(place)), JSON.stringify([name, level, wait, place])); return out.map(([name, , , place, n]) => [name, place, n].filter((x) => x).join(" ")); };
  assert.deepEqual(step(), [], "nothing at first");
  assert.deepEqual(step(), [], "nor in even work");
  for (const [change, blow] of [
    [(q) => (q.ctl.door3 = 1), "door stoker 3"], [(q) => (q.ctl.main5 = 0), "knife board 5"], [(q) => (q.ctl.hookS = 0), "unhook south"], [(q) => (q.ctl.cocksN = 1), "cock north"], [(q) => (q.ctl.brushes5 = 0.5), "rocker dynamosS 5"],
    [(q) => (q.boilers[1].popped = true), "lift vent 2"], [(q) => (q.boilers[1].popped = false), "seat vent 2"], [(q) => (q.engines.north.card = { points: [], at: 1 }), "card north"], [(q) => (q.pumps[0].primed = false), ""], [(q) => (q.pumps[0].primed = true), "gulp pumps 1"],
    [(q) => { q.ctl.feeder1 = 0; q.board.feeders[0] = { open: true, arc: 1 }; }, "breaker board 1"], [(q) => (q.ctl.gong = 1), "gong barn"], [(q) => (q.wrecked = { what: "wheel", where: "south" }), "wheel south"],
  ]) assert.deepEqual(step(change), blow ? [blow] : []);
  p.ctl.gong = 0;
  // A car that rolls out, and a door.
  let heard0 = [];
  for (let k = 0; k < 20; k++) heard0 = heard0.concat(step((q) => { q.barn.cars[0].s -= 0.15; q.barn.north = min(1, q.barn.north + 0.1); }));
  near(w.car.v, 1.5, 0.05, "speed of the car");
  assert(w.car.track === 0 && heard0.includes("start cars") && heard0.includes("shut cars"), "" + heard0);
  for (let k = 0; k < 20; k++) step();
  assert(w.car.v === 0 && w.doors[0] === 0, "it stands again");
  assert.deepEqual(w.look(p), [], "a clock that stands tells nothing");
});

await check("controls and events", () => {
  for (const list of Object.values(powerControls)) for (const c of list) {
    if (["read", "dial"].includes(c.kind) || ["wristN", "wristS", "barN", "barS", "send", "recall"].includes(c.id)) continue;
    for (const on of [0, 1]) { const s = strokeOf(c.id, on); assert(s && strokes.includes(s[0]) && s[1] > 0 && s[1] <= 1, c.id); }
  }
  assert(Object.keys(controlStrikes).every((id) => powerControls && (manifold[id] || Object.values(powerControls).flat().some((c) => c.id === id || c.id === id + "N"))), "no stroke without a control");
  for (const type of ["stoke", "rake", "pop", "hammer", "cutIn", "primed", "unprimed", "knock", "card", "bang", "coupled", "clash", "sand", "flashField", "flashover", "surge", "trip", "breaker", "telephone", "carOut", "carIn", "wreck"])
    for (const detail of [undefined, null, 0, 1, 5, "north", "south", "dead1", { what: "wheel", where: "north" }, { what: "crown", where: 2 }, { what: "armature", where: 6 }, { what: "shaft", where: null }]) {
      const list = strikesFor(type, detail);
      assert(list.length, type);
      for (const [name, level, wait, place] of list) assert(strokes.includes(name) && level > 0 && level <= 1 && wait >= 0 && (!place || outputs.includes(place)), `${type} ${JSON.stringify(detail)}: ${name} at ${place}`);
    }
});

// A sound device of paper, that only counts.
function device() {
  const node = () => ({ gain: param(), frequency: param(), Q: param(), positionX: param(), positionY: param(), positionZ: param(), connect(to) { return to; }, disconnect() {} });
  const param = () => ({ value: 0, setTargetAtTime(v) { assert(Number.isFinite(v), "a dial is set to " + v); this.value = v; }, cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime(v) { assert(Number.isFinite(v)); this.value = v; } });
  const told = { set: 0, strikes: [], on: new Set() };
  globalThis.AudioWorkletNode = class { constructor() { this.port = { postMessage: (m) => { if (m.set) told.set++; if (m.strike) told.strikes.push(...m.strike); } }; } connect(_, k) { told.on.add(outputs[k]); } disconnect(_, k) { told.on.delete(outputs[k]); } };
  const ctx = { currentTime: 0, sampleRate: 8000, audioWorklet: { addModule: async (url) => { told.url = url; } }, createGain: node, createBiquadFilter: node, createPanner: node, createConvolver: node, createBuffer: (c, n) => { const data = Array.from({ length: c }, () => new Float32Array(n)); return { getChannelData: (k) => data[k] }; } };
  return { ctx, told };
}
await check("around the listener", async () => {
  const { ctx, told } = device(), camera = new PerspectiveCamera(), voices = powerSounds(() => ({ ctx, mix: ctx.createGain(), camera })), p = stub(), world = new Matrix4();
  const stand = (s, l, z) => camera.position.set(s, z + 1.62, -l), run = (seconds, where = {}) => { for (let t = 0; t < seconds; t += 0.05) { ctx.currentTime += 0.05; p.step(0.05); voices.update(p, {}, world, 0.05, p.clock, { far: 0, at: null, ...where }); } };
  for (const st of stations) {
    stand(...st.at);
    run(0.1);
    await null; await null;
    run(3, { at: st.id });
    assert.equal(told.url, "power-voice.js");
    assert(told.set > 0, "it is told of the state");
    const own = { boilers: "boilers", pumps: "pumps", north: "north", south: "south", shaft: "shaft", dynamos: "dynamosN", board: "board", barn: "shaft" }[st.id];
    assert(told.on.has(own), `${own} at ${st.id}: ${[...told.on]}`);
  }
  // The same blow told by the lever, the event or the host falls once.
  told.strikes.length = 0;
  p.ctl.boiler = 2; p.ctl.door2 = 1;
  run(0.05); voices.strike("door", 0.8, 0, "boilers");
  assert.equal(told.strikes.filter(([name]) => name === "door").length, 1, JSON.stringify(told.strikes));
  voices.strike("main", 0.8, 0, "board"); voices.strike("doorA", 0.8, 0, "barn"); voices.strike("throttleN", 0.4, 0, "north");
  assert.equal(told.strikes.length, 1, "levers are left to the state");
  voices.strike("oilN", 0.8, 0, "north");
  p.engines.north.oil = 1;
  run(0.05);
  assert.equal(told.strikes.filter(([name]) => name === "oil").length, 1, "one round with the can");
  p.boilers[3].popped = true;
  run(0.05); voices.hear("pop", 4);
  assert.equal(told.strikes.filter(([name]) => name === "lift").length, 1, "a valve lifts once");
  voices.strike("rake", 1, 0, "boilers");
  assert.equal(told.strikes.at(-1)[0], "slice", "a control may be named by its id");
  voices.strike("nothing", 1, 0, "boilers");
  stand(-400, 0, 0);
  run(6);
  told.strikes.length = 0;
  voices.strike("door", 1, 0, "boilers");
  assert.equal(told.strikes.length, 0, "far away the voice is let go");
  voices.update(null, {}, world, 0.05, 0, {});
});

// ------------------------------------------------- Steam and smoke

await check("steam and smoke", () => {
  const spot = (s, l, z) => new Vector3(s, z, -l), places = {
    exhaust: spot(61.2, 1.9, 13), stack1: spot(76, 7.4, 29.5), stack2: spot(70.9, 5.43, 27), blowoff: spot(63.6, -9.4, 0.4), breaker1: spot(55, -1.4, 2), breaker2: spot(55, -2, 2), coupling: spot(44.5, 0, 0.78),
    cocksN: [spot(56, 7.2, 0.3), spot(57.2, 7.2, 0.3)], cocksS: [spot(56, -7.2, 0.3), spot(57.2, -7.2, 0.3)], wheelN: spot(52.4, 5.55, 0.86), wheelS: spot(52.4, -5.55, 0.86), cylinderN: spot(56.6, 7.2, 0.86), cylinderS: spot(56.6, -7.2, 0.86),
  };
  boilers.forEach(({ n, l }) => { places["door" + n] = spot(boiler.front, l, 0.95); places["safety" + n] = spot(67, l, n < 3 ? 13 : 4.2); });
  dynamos.forEach(({ n, s, body }) => { places["dynamo" + n] = spot(s, body, 0.72); });
  [1, 2, 3].forEach((n) => { places["pump" + n] = spot(59.7, -2 * n, 0.6); });
  const world = new Matrix4().makeTranslation(90, -26, -450);
  // How many puffs come off, and how high those go that start under a ceiling.
  function smoke(change, seconds = 6) {
    const p = stub(), breathe = powerSteam(), due = (m, key, r, dt) => { m[key] += r * dt; const n = floor(m[key]); m[key] -= n; return min(n, 24); };
    const seen = { all: 0, smoke: 0, low: 0, roof: 0 };
    let dark = 0;
    const puff = (x, y, z, u, v, w, r, wide, life, opacity, lift, slow, ground, early) => {
      for (const q of [x, y, z, u, v, w, r, wide, life, opacity, lift, slow, ground, early]) assert(Number.isFinite(q), "a puff of " + q);
      assert(life > 0 && life < 9 && opacity > 0 && opacity <= 1 && slow > 0);
      seen.all++;
      if (dark > 0.6) seen.smoke++;
      const from = y + 26, high = from + max(0, v - lift) / slow + lift * life * 1.2, east = x - 90;
      if (from > 9) return void seen.roof++;
      seen.low++;
      if (abs(-(z + 450)) < 9) assert(high < (east > 62.6 ? house.eave + 1.2 : UP), `a puff from ${from} climbs to ${high}`);
    };
    change?.(p, 0);
    for (let t = 0; t < seconds; t += 1 / 30) { p.step(1 / 30); change?.(p, t); breathe(p, { places, group: { matrixWorld: world } }, { puff, mixed: (k) => { dark = k; }, due }, 1 / 30); }
    return seen;
  }
  const usual = smoke(), cold = smoke((p) => { for (const e of Object.values(p.engines)) e.beat = e.turns = 0; for (const b of p.boilers) b.fire = b.stack = 0; p.pumps[0].rate = 0; });
  assert(usual.roof > 80 && usual.roof < 800, `${usual.roof} puffs over the roof in six seconds`);
  assert.equal(cold.all, 0, "a cold house gives off nothing");
  assert(smoke((p) => (p.ctl.heater = 0)).all >= usual.all, "the heater keeps steam back");
  assert(smoke((p, t) => (p.boilers[2].shovel = t < 0.1 ? 1 : 0)).smoke > usual.smoke, "fresh coal smokes");
  for (const [what, change] of Object.entries({
    cocks: (p) => (p.ctl.cocksN = p.ctl.cocksS = 1), "a valve under the roof": (p) => (p.boilers[4].popped = true), "a valve over it": (p) => (p.boilers[0].popped = true), "blow-off": (p) => (p.boilers[0].blowing = 1), breaker: (p, t) => (p.board.feeders[0].arc = max(0, 1 - t)),
    wheel: (p) => (p.wrecked = { what: "wheel", where: "north" }), head: (p) => (p.wrecked = { what: "head", where: "south" }), crown: (p) => (p.wrecked = { what: "crown", where: 3 }), armature: (p) => (p.wrecked = { what: "armature", where: 2 }), shaft: (p) => (p.wrecked = { what: "shaft", where: null }),
  })) assert(smoke(change).all > usual.all + 8, what);
  // Nothing missing stops it.
  powerSteam()(stub(), { places: {}, group: { matrixWorld: world } }, { puff() { assert.fail("a puff from nowhere"); }, mixed() {}, due: () => 1 }, 0.1);
  const [v, lift] = under(1, 6, 2, 1, 3, 0.8);
  assert(v < 1 && lift < 0.3 && under(20, 2, 2, 0.5, 2, 1)[0] === 2, "a low ceiling holds it down");
});

await check("the true works", () => {
  if (!Power) return console.log("The works or a part of them are not there yet: the stand-in was used alone");
  const p = new Power(), w = new Watch(), known = new Set(), deaf = new Set();
  for (let t = 0; t < 40; t += 1 / 20) {
    p.step(1 / 20);
    for (const [type, detail] of p.take()) {
      const list = strikesFor(type, detail);
      (list.length ? known : deaf).add(type);
      for (const [name, level] of list) assert(strokes.includes(name) && level > 0, type);
    }
    for (const [name] of w.look(p)) assert(strokes.includes(name), name);
    plain(listen(p, still(), false, {}, w));
  }
  const s = listen(p, still(), false, {}, w);
  near(s.turnsN, turns, 0.2, "the crew keeps the north engine at her speed");
  // Whatever breaks, the voice and the steam can follow it, and the mending, and a cold house.
  const breathe = powerSteam(), tools = { mixed() {}, due: () => 1, puff: (...numbers) => assert(numbers.slice(0, 13).every(Number.isFinite), "a puff of " + numbers) }, spots = Object.fromEntries(["exhaust", "stack1", "stack2", "blowoff", "breaker1", "breaker2", "coupling", "wheelN", "wheelS", "cylinderN", "cylinderS", ...[1, 2, 3, 4, 5, 6].flatMap((n) => ["door" + n, "safety" + n, "dynamo" + n, "pump" + n])].map((name) => [name, new Vector3(50, 1, 0)]));
  for (const [what, where] of [["wheel", "north"], ["head", "south"], ["crown", 3], ["armature", 5], ["shaft", null], [null]]) {
    const told = [];
    if (what) p.fail(what, where); else p.cold();
    for (let t = 0; t < 3; t += 0.1) { p.step(0.1); told.push(...w.look(p).map(([name]) => name)); plain(listen(p, still(), false, {}, w)); breathe(p, { places: spots, group: { matrixWorld: new Matrix4() } }, tools, 0.1); }
    if (what) assert(told.includes(what === "shaft" ? "seize" : what), what + ": " + told);
    assert(strikesFor("wreck", { what: what ?? "wheel", where }).every(([name]) => strokes.includes(name)));
    p.mend();
  }
  if (process.argv.includes("-v")) console.log("events heard:", [...known].join(" "), "| without a sound:", [...deaf].join(" "));
});

for (const [name, e] of failures) console.error(`FAILED ${name}: ${e.name === "AssertionError" ? e.message : e.stack}`);
console.log(`Verified ${count - failures.length} of ${count} groups of tests of the voice of the power house in ${((performance.now() - began) / 1000).toFixed(1)} s`);
if (failures.length) process.exitCode = 1;
