import { Matrix4, Quaternion, Vector3 } from "three";
import { dial } from "../engines/engineSound.js";
import { clamp } from "../maths.js";
import { gainAt, heard } from "../mill/millSound.js";
import { powerControls } from "./powerControls.js";
import { UP, boiler, boilers, board, chimneys, doors, dynamo, dynamos, engine, house, pumps, roomOf, shaft, tracks } from "./powerPlan.js";
import { outputs, still, strokes } from "./powerVoice.js";
// Places the voice of the power house around the listener, as mill/millSound.js does for
// the mill: one worklet, and each output at its own group of machines. Here the rooms
// matter more. The engine room is low and boarded, the boiler house high and hard, and
// between them stands a wall of brick, so every sound is damped by what lies on its way.
const { abs, exp, hypot, max, min, sin, sqrt, PI } = Math;

const FULL = 45, GONE = 110; // metres from the walls: all of the voice, and nothing
const PATIENCE = 4; // seconds before a distant voice is let go
const RATE = 1 / 60;
const FULLSTEAM = 690; // kPa, a hundred pounds

// In the order of the outputs of the voice. at is where a sound comes from if no model says
// so, db its loudness in dBA two metres away, own the loudness of the bare output at that
// work, both as in evening.js. room is the hall that answers it. Estimates.
const spot = (s, l, z) => new Vector3(s, z, -l);
const cylinder = (way) => spot(56.2, way * (engine.axis - 0.4), 1.1);
export const outlets = [
  { name: "exhaust", at: spot(61.2, 1.9, 13), db: 74, own: -24.8, room: null },
  { name: "vent", at: spot(67.6, 0.3, 13), db: 94, own: -21.4, room: null },
  { name: "north", at: cylinder(1), db: 71, own: -29.4, room: "low" },
  { name: "south", at: cylinder(-1), db: 71, own: -29.4, room: "low" },
  { name: "shaft", at: spot(shaft.s, 0, shaft.z), db: 72, own: -22.6, room: "low" },
  { name: "dynamosN", at: spot(dynamos[0].s, 4.2, dynamo.z), db: 74, own: -27.5, room: "low" },
  { name: "dynamosS", at: spot(dynamos[0].s, -4.2, dynamo.z), db: 74, own: -27.5, room: "low" },
  { name: "board", at: spot(board.s, 0, 1.5), db: 50, own: -34, room: "low" },
  { name: "boilers", at: spot(boiler.front, 0, 1), db: 67, own: -25.2, room: "hard" },
  { name: "stoker", at: spot(boiler.front + 0.4, 0.3, 0.9), db: 72, own: -30, room: "hard" },
  { name: "pumps", at: spot(...pumps.feed[0].at, 0.6), db: 66, own: -35.1, room: "low" },
  { name: "firepump", at: spot(...pumps.fire.at, 0.7), db: 73, own: -20.2, room: "low" },
  { name: "barn", at: spot(1, 2.4, UP + 2), db: 80, own: -17.5, room: "large" },
  { name: "cars", at: spot(8, 5.2, UP + 0.6), db: 74, own: -19.9, room: "large" },
];
// Six machines and more sound at once in one low room, so each is held back a little.
const EASE = 0.75;
export const levelAt = (outlet, d) => EASE * gainAt(outlet, d);
// At work one attends to some sounds, and the rest steps back a little.
const heed = {
  boilers: { stoker: 1.3, boilers: 1.3, vent: 1, rest: 0.75 }, pumps: { pumps: 1.9, firepump: 1.1, rest: 0.6 },
  north: { north: 1.5, exhaust: 1.2, shaft: 0.8, rest: 0.6 }, south: { south: 1.5, exhaust: 1.2, shaft: 0.8, rest: 0.6 },
  shaft: { shaft: 1.2, rest: 0.7 }, dynamos: { dynamosN: 1.2, dynamosS: 1.2, rest: 0.6 },
  board: { board: 2.4, north: 0.7, south: 0.7, rest: 0.6 }, barn: { barn: 1.1, cars: 1.1, rest: 0.8 },
};

// --- What walls and floors take away, in decibels and as the top of what still gets
// through, in Hz, between the rooms of roomOf(). Estimates for brick, plank and glass.
const links = (open) => [
  [1, 2, 13, 1200], [1, 3, 5, 3500], [1, 7, 6, 3000], [1, 4, 13, 900], [1, 8, 12, 1000], [1, 6, 13, 900], [3, 4, 12, 1000], [4, 8, 5, 4000],
  [4, 5, 9, 1800], [8, 6, 9, 1800], [8, 7, 8, 2200], [2, 0, 9, 2200], [1, 0, 16, 900], [3, 0, 17, 800], [8, 0, 12, 1300], [5, 0, 12, 1400], [6, 0, 14, 1000], [7, 0, 14, 1000],
  open ? [4, 0, 3, 7000] : [4, 0, 12, 1300],
];
const ROOMS = 9, TOP = 20000;
function paths(open) {
  const loss = Float64Array.from({ length: ROOMS * ROOMS }, (_, i) => (i % (ROOMS + 1) ? 99 : 0)), top = new Float64Array(ROOMS * ROOMS).fill(TOP);
  for (const [a, b, db, hz] of links(open)) for (const i of [a * ROOMS + b, b * ROOMS + a]) { loss[i] = db; top[i] = hz; }
  for (let k = 0; k < ROOMS; k++) for (let a = 0; a < ROOMS; a++) for (let b = 0; b < ROOMS; b++) {
    const i = a * ROOMS + k, j = k * ROOMS + b, to = a * ROOMS + b;
    if (loss[i] + loss[j] < loss[to]) { loss[to] = loss[i] + loss[j]; top[to] = 1 / sqrt(1 / top[i] ** 2 + 1 / top[j] ** 2); }
  }
  return { loss, top };
}
const closed = paths(false), opened = paths(true);
// From room a to room b, with the doors of the car house so far open.
export function between(a, b, open = 0, into = { loss: 0, top: TOP }) {
  const i = a * ROOMS + b, k = clamp(open);
  into.loss = closed.loss[i] + (opened.loss[i] - closed.loss[i]) * k;
  into.top = closed.top[i] * (opened.top[i] / closed.top[i]) ** k;
  return into;
}

// --- What a hand does at a control, heard: [stroke, level], for both ways of a switch if
// they differ. Watch strikes the levers, the host the rest.
export const controlStrikes = {
  feed: ["valve", 0.4], door: ["door", 0.9], coal: ["shovel", 0.9], rake: ["slice", 0.9], damper: ["damper", 0.7], steam: ["valve", 0.9], blow: ["valve", 0.8], tryCocks: ["cock", 0.8], gauge: ["latch", 0.2], glass: ["latch", 0.2],
  pump1: ["valve", 0.4], pump2: ["valve", 0.4], source: ["valve", 0.8], heater: ["clank", 0.6], fire: ["valve", 0.9], hose: ["valve", 0.6],
  throttle: ["valve", 0.4], hook: [["unhook", 0.8], ["hook", 0.9]], cocks: ["cock", 0.9], governor: ["belt", 0.6], oil: ["oil", 0.7], card: ["card", 0.7],
  clutch: ["clutch", 0.45], coupling: ["clank", 0.5], dress: ["dress", 0.8], oilShaft: ["oil", 0.7],
  brushes: ["rocker", 0.5], sand: ["sand", 0.8], flash: ["flash", 0.8], oilDynamo: ["oil", 0.7],
  field: ["dial", 0.7], equalizer: ["knife", 0.7], main: ["knife", 1], feeder1: ["knife", 0.9], feeder2: ["knife", 0.9], light: ["switch", 0.8],
  interval: ["chalk", 0.7], doorA: ["bolt", 0.8], doorB: ["bolt", 0.8], gong: ["gong", 0.9], telephone: ["answer", 0.9],
};
export function strokeOf(control, on = 1) {
  const known = controlStrikes[control] ?? controlStrikes[control.replace(/[NS]$/, "")];
  return known && Array.isArray(known[0]) ? known[on ? 1 : 0] : known ?? null;
}
const sideOf = (n) => (n > 3 ? "dynamosS" : "dynamosN");
const reach = { boilers: "stoker", pumps: "pumps", north: "north", south: "south", shaft: "shaft", dynamos: "dynamosN", board: "board", barn: "barn" };
// Every value under ctl that a hand sets, with the place where it is heard. bar, wrist and
// gong are followed by the voice itself, and the dials that only choose make no sound.
const levers = Object.entries(powerControls).flatMap(([station, list]) => list.filter((c) => ["slide", "switch", "hold", "dial"].includes(c.kind) && strokeOf(c.id) && c.id !== "gong").flatMap((c) =>
  (c.of ? list.find((q) => q.id === c.of).steps : [0]).map((n) => ({ id: c.id, key: n ? c.id + n : c.id, n, slide: c.kind === "slide", place: c.id === "doorA" || c.id === "doorB" ? "cars" : c.id === "fire" ? "firepump" : station === "dynamos" ? sideOf(n) : reach[station] }))));
const followed = new Set(["gong", ...levers.map(({ id }) => id)]);

const sure = (x, or = 0) => (Number.isFinite(+x) ? +x : or);

// Looks at the house from frame to frame, and hears what the state alone tells: a lever
// that moved, a breaker that flew, a valve that lifted, a car that rolls.
export class Watch {
  constructor() {
    this.was = null;
    this.car = { v: 0, s: 8, track: 0, pull: 0 };
    this.doors = [0, 0];
    this.gone = this.gong = 0;
    this.stood = 9; // seconds since a car last moved
  }
  // Blows as [name, level, wait, place, n].
  look(power) {
    const { ctl, boilers: kettles, engines, dynamos: machines, board: marble, shaft: line, barn, wrecked } = power, out = [], first = !this.was, was = (this.was ??= { ctl: {}, popped: [], tripped: [], arc: [], cards: {}, primed: [], full: {}, cars: new Map(), clock: power.clock, doors: [barn.north, barn.south] });
    const dt = sure(power.clock) - was.clock;
    // The works were made anew.
    if (dt < 0) { this.was = null; this.car.v = 0; this.doors.fill(0); return this.look(power); }
    if (!first && dt === 0) return out;
    was.clock = sure(power.clock);
    // What flies open by itself moves its lever too, but it is no hand that one hears.
    const flew = new Set();
    [0, 1].forEach((k) => { if (sure(marble.feeders[k]?.arc) > 0.5 && !was.arc[k]) flew.add("feeder" + (k + 1)); });
    for (const d of machines) if (d.tripped && !was.tripped[d.n - 1]) flew.add("main" + d.n);
    for (const { id, key, n, slide, place } of levers) {
      // A slide tells every sixth of its way, and not a hand that only trims it.
      let v = sure(ctl[key]);
      if (slide && !first && abs(v - was.ctl[key]) < 1 / 6) v = was.ctl[key];
      if (!first && v !== was.ctl[key] && !flew.has(key)) out.push([...strokeOf(id, v), 0, place, n]);
      was.ctl[key] = v;
    }
    // When the house is set right after a wreck many levers move at once. Two hands do not make that noise.
    if (out.length > 4) out.length = 3;
    const edge = (list, k, now, blow) => { if (!first && now && !list[k]) out.push(blow); list[k] = now; };
    [0, 1].forEach((k) => edge(was.arc, k, sure(marble.feeders[k]?.arc) > 0.5, ["breaker", 1, 0, "board", k + 1]));
    for (const b of kettles) {
      const k = b.n - 1;
      if (!first && !b.popped && was.popped[k]) out.push(["seat", 0.7, 0, "vent", b.n]);
      edge(was.popped, k, !!b.popped, ["lift", 0.8, 0, "vent", b.n]);
    }
    for (const d of machines) edge(was.tripped, d.n - 1, !!d.tripped, ["breaker", 0.8, 0, "board", d.n]);
    for (const p of power.pumps) edge(was.primed, p.n - 1, !!p.primed, ["gulp", 0.8, 0, p.n === 3 ? "firepump" : "pumps", p.n]);
    for (const side in engines) edge(was.cards, side, !!engines[side].card, ["card", 0.7, 0, side]);
    // Who goes round with the can or the stick of dressing leaves only this trace.
    const fuller = (key, v, blow) => { if (!first && v > was.full[key] + 0.03) out.push(blow); was.full[key] = v; };
    for (const side in engines) fuller(side, sure(engines[side].oil), ["oil", 0.7, 0, side]);
    for (const d of machines) fuller(d.n, sure(d.oil), ["oil", 0.7, 0, sideOf(d.n), d.n]);
    fuller("shaft", sure(line.oil), ["oil", 0.7, 0, "shaft"]);
    fuller("grip", sure(line.grip), ["dress", 0.8, 0, "shaft"]);
    const what = wrecked?.what ?? null;
    if (what !== was.what) { this.gone = 0; if (!first && what) out.push(...wreckage(wrecked)); }
    was.what = what;
    this.gone += dt;
    // The arm of the gong swings as long as somebody pulls the cord.
    this.gong = sure(ctl.gong) > 0.5 ? this.gong - dt : 0;
    if (sure(ctl.gong) > 0.5 && this.gong <= 0) { this.gong += 0.42; out.push(["gong", 0.8, 0, "barn"]); }
    if (dt <= 0 || first) { for (const c of barn.cars) was.cars.set(c.no, c.s); was.doors = [sure(barn.north), sure(barn.south)]; return out; }
    // The fastest car in the house is the one to be heard.
    const { car } = this, turn = 1 - exp(-dt * 6);
    let best = null, fast = 0;
    for (const c of barn.cars) {
      const v = was.cars.has(c.no) ? abs(sure(c.s) - was.cars.get(c.no)) / dt : 0;
      if (v > fast && v < 9) { fast = v; best = c; }
      was.cars.set(c.no, sure(c.s));
    }
    if (best && this.stood > 1.5) out.push(["start", 0.6, 0, "cars"]);
    this.stood = best ? 0 : this.stood + dt;
    car.pull += ((fast > car.v + 0.02 ? 1 : fast > 0.05 ? 0.4 : 0) - car.pull) * turn;
    car.v += (fast - car.v) * turn;
    if (car.v < 0.01) car.v = 0;
    if (best) { car.s = best.s; car.track = best.track ? 1 : 0; }
    [barn.north, barn.south].forEach((x, k) => {
      const v = abs(sure(x) - was.doors[k]) / dt, end = v > 0 && (sure(x) <= 0.002 || sure(x) >= 0.998);
      this.doors[k] += (min(v, 1.5) - this.doors[k]) * turn;
      if (this.doors[k] < 0.004) this.doors[k] = 0;
      if (end) out.push(["shut", 0.6, 0, "cars"]);
      was.doors[k] = sure(x);
    });
    return out;
  }
}

// How much of the sound of several machines of a kind comes from each, for an ear at x, y, z
// in the axes of the model: shares whose squares add up to one.
export function shares(list, ear, into = []) {
  let sum = 0;
  list.forEach((p, k) => { into[k] = 1 / max(1, p.distanceToSquared(ear)); sum += into[k]; });
  for (let k = 0; k < list.length; k++) into[k] = sqrt(into[k] / sum);
  into.length = list.length;
  return into;
}
const even = (n) => Array(n).fill(1 / sqrt(n));

// What the house does now, in the words of the voice. near tells which boilers and
// dynamos the listener is close to, watch what moves about.
export function listen(power, state = still(), held = false, near = {}, watch = null) {
  const { ctl, engines, shaft: line, dynamos: machines, boilers: kettles, wrecked } = power, { fires = even(5), north = even(3), south = even(3) } = near;
  const broke = (what, where) => (wrecked?.what === what && (where === undefined || wrecked.where === where) ? 1 : 0);
  for (const [side, way] of [["N", "north"], ["S", "south"]]) {
    const e = engines[way], put = (key, v) => { state[key + side] = sure(v); };
    put("theta", e.theta); put("turns", e.turns); put("beat", clamp(1.8 * sure(e.beat))); put("chest", clamp(sure(e.chest) / FULLSTEAM)); put("cut", clamp(sure(e.cut, 0.3)));
    put("trips", e.hook > 0.9 && e.cut > 0.01 && !broke("head", way) ? 1 : 0); put("cocks", ctl["cocks" + side] ? 1 : 0); put("knock", e.knocking ? clamp(0.45 + sure(e.water)) : 0); put("dry", clamp(sure(e.hot)));
    put("head", broke("head", way)); put("wrist", e.hook ? 0 : e.wrist); put("bar", clamp(sure(e.bar)));
  }
  const some = (x) => clamp(sure(x)), { feeders } = power.board, { flash } = power;
  // The belt of a dynamo cries like the wide one, only not so loud.
  const cry = (way) => machines.reduce((most, d) => (d.n > 3 === (way === "south") ? max(most, 0.7 * some(d.squeal)) : most), some(line.belts?.[way]));
  Object.assign(state, {
    heater: ctl.heater ? 1 : 0, line: sure(line.north.turns), line2: sure(line.south.turns), slip: cry("north"), slip2: cry("south"), dry: some(line.hot),
    clutch: 0, buzz: some(abs(sure(power.board.volts)) / 500) * (0.35 + 0.65 * some(sure(power.board.amps) / 744)), arc: max(some(feeders[0]?.arc), some(feeders[1]?.arc), flash && flash.at?.[0] > board.s - 1 ? 0.6 * some(flash.power) : 0),
    glow: 0, door: 0, draft: 0, simmer: 0, crown: 0, safety: 0, blow: 0,
    hose: some(power.hose) * some(sure(power.pumps[2].rate) * 1.5), ringing: power.barn.ringing ? 1 : 0,
    car: watch?.car.v ?? 0, pull: watch?.car.pull ?? 0, doors: watch ? max(...watch.doors) : 0,
  });
  kettles.forEach((b, k) => {
    const share = fires[k], fire = some(b.fire), p = sure(b.pressure) / FULLSTEAM;
    state.glow += share ** 2 * fire;
    state.door += share ** 2 * some(b.door);
    state.draft += share ** 2 * (ctl["damper" + b.n] ? 1 : 0.2);
    state.simmer += share ** 2 * clamp(p);
    // The valve roars as it lifts and sinks to a hiss before it shuts. It always feathers a little.
    state.safety = max(state.safety, b.popped ? 0.24 + 0.2 * clamp((p - 0.96) / 0.08) : 0.012 * clamp((p - 0.5) / 0.5));
    state.blow = max(state.blow, some(b.blowing) * sqrt(clamp(p)));
    if (broke("crown", b.n)) state.crown = sqrt(clamp(p));
  });
  for (const d of machines) {
    const { n } = d, share = n > 3 ? south[n - 4] : north[n - 1];
    state["spin" + n] = sure(d.turns); state["load" + n] = clamp(abs(sure(d.amps)) / dynamo.amps, 0, 1.6); state["volts" + n] = clamp(abs(sure(d.volts)) / dynamo.volts, 0, 1.3);
    state["spark" + n] = some(d.spark); state["motoring" + n] = d.motoring ? 1 : 0; state["rub" + n] = some(d.hot); state["burn" + n] = broke("armature", n) * exp(-(watch?.gone ?? 0) / 9); state["share" + n] = share;
    if (!(d.squeal > 0.3)) state.clutch = max(state.clutch, some(d.slipping));
  }
  for (const p of power.pumps) { state["pump" + p.n] = max(0, sure(p.rate)); state["phase" + p.n] = sure(p.phase); state["gasp" + p.n] = p.primed === false ? 1 : 0; }
  // While the walk is paused the house stands, and only the fires go on.
  if (held) for (const key in state) if (/^(turns|beat|knock|bar|line|slip|clutch|arc|spin|spark|motoring|burn|pump|hose|ringing|car|pull|doors|crown|head|safety|blow)/.test(key)) state[key] = 0;
  return state;
}

const wreckage = ({ what, where }) => ({
  wheel: [["wheel", 1, 0, where ?? "north"]], head: [["head", 1, 0, where ?? "north"]], crown: [["crown", 1, 0, "boilers", where]], armature: [["armature", 1, 0, sideOf(where)]], shaft: [["seize", 1, 0, "shaft"]],
})[what] ?? [["clank", 1, 0]];
// The blows that belong to an event of powerWorks.js, as [name, level, wait, place, n]. Much
// of it Watch sees as well, and then it counts once. What goes on for a while, such as a
// belt that squeals or an engine that runs away, the voice takes from the state.
export function strikesFor(type, detail) {
  const n = typeof detail === "number" ? sure(detail) : 0, side = detail === "south" ? "south" : "north";
  switch (type) {
    case "stoke": return [["shovel", 0.9, 0, "stoker", n]];
    case "rake": return [["slice", 0.9, 0, "stoker", n]];
    case "pop": return [["lift", 0.8, 0, "vent", n]];
    case "hammer": return [["hammer", 1, 0, "boilers", n]];
    case "cutIn": return [["rush", 0.6, 0, "boilers", n]];
    case "primed": return [["gulp", 0.8, 0, n === 3 ? "firepump" : "pumps", n]];
    case "unprimed": return [["gulp", 0.4, 0, n === 3 ? "firepump" : "pumps", n]];
    case "knock": return [["water", 0.9, 0, side]];
    case "card": return [["card", 0.7, 0, side]];
    case "bang": return [["hook", 0.9, 0, side]];
    case "coupled": return [n ? ["coupling", 1, 0, "shaft"] : ["clank", 0.6, 0, "shaft"]];
    case "clash": return [["clash", 1, 0, "shaft"]];
    case "sand": return [["sand", 0.8, 0, sideOf(n), n]];
    case "flashField": return [["flash", 0.8, 0, sideOf(n), n]];
    case "flashover": return [["ring", 1, 0, sideOf(n), n]];
    case "surge": return [["surge", 1, 0, "board", n], ["ring", 0.25, 0.01, sideOf(n), n]];
    case "trip": case "breaker": return [["breaker", type === "trip" ? 0.8 : 1, 0, "board", n]];
    case "telephone": return [["answer", 0.9, 0, "barn"]];
    case "carOut": case "carIn": return [["bell", 0.7, 0, "cars"]];
    case "wreck": return wreckage(detail ?? {});
    default: return [];
  }
}

// The three halls, by their first answers and how long they ring. The low rooms are boarded
// and full of iron, the boiler house is bare brick, the car house large and of wood.
const halls = {
  low: { long: 0.42, dies: 14, soft: 0.42, first: [[6, 1], [9, -0.8], [13, 0.8], [21, 0.6]], level: 0.34 },
  hard: { long: 1.3, dies: 5.2, soft: 0.6, first: [[16, 0.9], [27, -0.8], [41, 0.8], [58, 0.6]], level: 0.5 },
  large: { long: 0.95, dies: 6.8, soft: 0.38, first: [[18, 0.8], [31, 0.7], [46, -0.6], [72, 0.5]], level: 0.42 },
};
function room(ctx, { long, dies, soft: k, first, level }, seed) {
  const node = ctx.createConvolver(), ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * long), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c), from = first[0][0] / 1000;
    let soft = 0, sum = 0;
    seed += 77;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      if (t < from) continue;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      soft += k * (seed / 2147483648 - 1 - soft);
      data[i] = soft * exp(-dies * t) * min(1, (long - t) * 20);
    }
    for (const [ms, v] of first) data[Math.round(((ms + c * v * 3) * ctx.sampleRate) / 1000)] += v;
    for (const x of data) sum += x * x;
    for (let i = 0; i < data.length; i++) data[i] *= level / sqrt(sum);
  }
  node.normalize = false;
  node.buffer = ir;
  return node;
}

const at = new Vector3(), ear = new Vector3(), here = new Vector3(), inverse = new Quaternion(), into = new Matrix4(), wall = { loss: 0, top: TOP };
const roomAt = (p) => roomOf(p.x, -p.z, p.y);
const fallback = {
  fires: boilers.map(({ l }) => spot(boiler.front, l, boiler.door.z)), machines: dynamos.map(({ s, body }) => spot(s, body, dynamo.z)),
  safety: boilers.map(({ l }) => spot(boiler.dome.s, l, house.eave + 4)), blowoff: spot(63.6, -9.4, 0.4), gates: doors.cars.map(({ l }) => spot(0.3, l, UP + 1.5)),
};
const known = (places, name, or) => (places?.[name]?.isVector3 ? places[name] : or);

class Voice {
  constructor({ ctx, mix }) {
    this.ctx = ctx;
    this.node = new AudioWorkletNode(ctx, "power-voice", { numberOfInputs: 0, numberOfOutputs: outputs.length, outputChannelCount: outputs.map(() => 1) });
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(mix);
    this.fade = dial(this.out.gain);
    this.halls = Object.fromEntries(Object.entries(halls).map(([name, hall], k) => {
      const wet = ctx.createGain(), answer = room(ctx, hall, 401 + 1000 * k);
      wet.connect(answer).connect(this.out);
      return [name, { wet, answer }];
    }));
    this.chains = outlets.map((outlet) => {
      const air = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createPanner();
      air.type = "lowpass";
      air.Q.value = -3;
      pan.panningModel = "HRTF";
      pan.rolloffFactor = 0;
      air.connect(gain).connect(pan);
      if (outlet.room) gain.connect(this.halls[outlet.room].wet);
      return { outlet, head: air, tail: pan, on: false, lean: 1, loss: null, top: TOP, where: new Vector3().copy(outlet.at), air: dial(air.frequency), gain: dial(gain.gain), x: dial(pan.positionX), y: dial(pan.positionY), z: dial(pan.positionZ) };
    });
    this.where = Object.fromEntries(this.chains.map((c) => [c.outlet.name, c.where]));
    this.state = still();
    this.watch = new Watch();
    this.near = { fires: even(5), north: even(3), south: even(3) };
    this.lately = new Map();
    this.wait = this.away = this.share = 0;
    this.boiler = 3;
    this.called = -9;
  }
  // Where each output stands now, in the axes of the model.
  whereabouts(power, places) {
    const { near, where, watch } = this;
    const fires = fallback.fires.map((p, k) => known(places, "door" + (k + 1), p)), machines = fallback.machines.map((p, k) => known(places, "dynamo" + (k + 1), p));
    // Several of a kind sound from where the nearest of them are.
    const among = (to, list, parts) => { to.set(0, 0, 0); list.forEach((p, k) => to.addScaledVector(p, parts[k] ** 2)); };
    among(where.boilers, fires, shares(fires, ear, near.fires));
    among(where.dynamosN, machines.slice(0, 3), shares(machines.slice(0, 3), ear, near.north));
    among(where.dynamosS, machines.slice(3), shares(machines.slice(3), ear, near.south));
    where.stoker.copy(fires[this.boiler - 1] ?? fires[2]);
    where.exhaust.copy(known(places, "exhaust", outlets[0].at));
    const popped = power.boilers.find((b) => b.popped), n = popped?.n ?? 3;
    if (!popped && power.boilers.some((b) => b.blowing > 0.05)) where.vent.copy(known(places, "blowoff", fallback.blowoff));
    else where.vent.copy(known(places, "safety" + n, fallback.safety[n - 1]));
    for (const [name, side, k] of [["north", "N", 2], ["south", "S", 3]]) where[name].copy(known(places, "cylinder" + side, outlets[k].at));
    // The shaft is a long thing. One hears the part that is near.
    where.shaft.set(shaft.s, shaft.z, clamp(0.8 * ear.z, -shaft.l[1], shaft.l[1]));
    where.board.copy(known(places, "board", outlets[7].at));
    const second = power.pumps[1].rate > power.pumps[0].rate;
    where.pumps.copy(known(places, second ? "pump2" : "pump1", outlets[10].at));
    where.firepump.copy(known(places, power.hose > 0.05 ? "hose" : "pump3", outlets[11].at));
    where.barn.copy(known(places, power.barn.ringing || this.ctx.currentTime - this.called < 2 ? "telephone" : "gong", outlets[12].at));
    const { car, doors: gates } = watch, gate = gates[1] > gates[0] ? 1 : 0;
    if (car.v < 0.05 && gates[gate] > 0) where.cars.copy(known(places, gate ? "doorB" : "doorA", fallback.gates[gate]));
    else if (car.v > 0) where.cars.set(car.s, UP + 0.6, -tracks.l[car.track]);
  }
  place(power, places, matrixWorld, camera, dt, station) {
    const { ctx } = this, now = ctx.currentTime, lean = heed[station] ?? {}, turn = 1 - exp(-dt * 3), step = 1 - exp(-dt * 7), inside = roomAt(ear), open = max(sure(power.barn.north), sure(power.barn.south));
    this.whereabouts(power, places);
    for (const chain of this.chains) {
      const { outlet, air, gain, x, y, z } = chain;
      between(roomAt(here.copy(chain.where)), inside, open, wall);
      // Through a doorway one does not come at once, though the rooms have a sharp border.
      chain.loss = chain.loss === null ? wall.loss : chain.loss + (wall.loss - chain.loss) * step;
      chain.top *= (wall.top / chain.top) ** step;
      at.copy(chain.where).applyMatrix4(matrixWorld).sub(camera.position);
      const far = at.length(), hum = 3490 / sqrt(max(0.001, far / 1000));
      chain.lean += ((lean[outlet.name] ?? lean.rest ?? 1) - chain.lean) * turn;
      air(min(ctx.sampleRate * 0.45, hum, chain.top), now, 0.05);
      gain(levelAt(outlet, far) * 10 ** (-chain.loss / 20) * chain.lean, now, 0.04);
      // What cannot be heard from here is taken out of the works.
      const loud = heard(outlet.db, far) - chain.loss > (chain.on ? 24 : 27);
      if (loud !== chain.on) {
        chain.on = loud;
        if (loud) { this.node.connect(chain.head, outputs.indexOf(outlet.name)); chain.tail.connect(this.out); }
        else { this.node.disconnect(chain.head, outputs.indexOf(outlet.name)); chain.tail.disconnect(); }
      }
      // A sound right at the ear has no direction. Draw it gently to the front.
      const close = clamp(1 - far / 0.8), ease = 0.03 + 0.12 * close;
      at.applyQuaternion(inverse);
      at.z -= 0.8 * close;
      at.normalize();
      x(at.x, now, ease);
      y(at.y, now, ease);
      z(at.z, now, ease);
    }
    this.fade(sin((this.share * PI) / 2), now, 0.06);
  }
  tell(power, dt, held) {
    this.wait -= dt;
    if (this.wait > 1e-3) return;
    this.wait = max(0, this.wait) + RATE;
    const { sent } = this, state = listen(power, this.state, held, this.near, this.watch);
    if (sent) {
      let same = true;
      for (const key in state) if (abs(state[key] - sent[key]) > 0.003) { same = false; break; }
      if (same) return;
    }
    this.sent = Object.assign(sent ?? {}, state);
    this.node.port.postMessage({ set: state });
  }
  // The lever, the event and the host may all tell of the same blow. It falls once.
  strike(name, level = 1, wait = 0, place, n = 0) {
    const now = this.ctx.currentTime, key = `${name} ${place ?? ""} ${n || ""}`;
    // A card takes a turn of the engine, from the hand at the cock to the last of the pencil.
    if (name !== "gong" && now - (this.lately.get(key) ?? -9) < (name === "card" ? 3 : 0.3)) return;
    this.lately.set(key, now);
    if (place === "stoker" && n) this.boiler = n;
    if (name === "answer") this.called = now;
    this.node.port.postMessage({ strike: [[name, level, wait, place]] });
  }
  end() {
    const { ctx, out, node, chains } = this;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => {
      node.port.postMessage({ end: true });
      node.disconnect();
      for (const { tail } of chains) tail.disconnect();
      for (const { wet, answer } of Object.values(this.halls)) { wet.disconnect(); answer.disconnect(); }
      out.disconnect();
    }, 1200);
  }
}

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function powerSounds(getField) {
  const modules = new WeakMap();
  let voice = null, heardAt = 0, idle = 0, clock, works = null;
  // The worklet is fetched when one comes within hearing of the house.
  function ready(ctx) {
    if (!modules.has(ctx)) {
      modules.set(ctx, false);
      const fail = (error) => console.warn("Power house sounds unavailable", error);
      if (!ctx.audioWorklet || typeof AudioWorkletNode === "undefined") fail("No AudioWorklet");
      else ctx.audioWorklet.addModule("power-voice.js").then(() => modules.set(ctx, true), fail);
    }
    return modules.get(ctx);
  }
  function release() {
    voice?.end();
    voice = null;
  }
  function start(field) {
    try {
      voice = new Voice(field);
      voice.node.onprocessorerror = () => {
        console.warn("The voice of the power house failed");
        modules.set(field.ctx, false);
        release();
      };
    } catch (error) {
      console.warn("Power house sounds unavailable", error);
      modules.set(field.ctx, false);
      voice = null;
    }
  }
  return {
    // places are Vector3 in the axes of the model, matrixWorld is its place in the town. at
    // is the station where the visitor works, far Infinity when they are out of the town.
    update(power, places, matrixWorld, _, time, where) {
      const field = getField();
      if (!field) return;
      const { ctx, camera } = field, { at: station = null, far: away } = typeof where === "string" ? { at: where } : where ?? {};
      // The page may stand still. The ear goes by the clock of the sound.
      const dt = clamp(ctx.currentTime - heardAt, 0, 0.25);
      heardAt = ctx.currentTime;
      works = power;
      if (!power) return release();
      ear.copy(camera.position).applyMatrix4(into.copy(matrixWorld).invert());
      const off = (x, a, b) => max(a - x, 0, x - b), far = away === Infinity ? away : hypot(off(ear.x, 0, house.long), off(ear.y, 0, house.eave + house.rise), off(-ear.z, -house.half, house.half));
      // The clock of the works stands still while the walk is paused or nobody is about.
      idle = power.clock === clock ? idle + dt : 0;
      clock = power.clock;
      const held = idle > 0.25, near = station || far < GONE * (voice ? 1.12 : 1.05);
      if (!voice && near && ready(ctx)) start(field);
      if (!voice) return;
      const aim = station || !held ? (station ? 1 : clamp((GONE - far) / (GONE - FULL))) : 0;
      voice.away = near ? 0 : voice.away + dt;
      if (voice.away > PATIENCE) return release();
      voice.share += (aim - voice.share) * (1 - exp(-dt * 6));
      if (abs(aim - voice.share) < 0.002) voice.share = aim;
      inverse.copy(camera.quaternion).invert();
      for (const blow of voice.watch.look(power)) voice.strike(...blow);
      voice.place(power, places, matrixWorld, camera, dt, station);
      voice.tell(power, dt, held);
    },
    // A single blow by its name (strokes in powerVoice.js) or by the id of a control, at a
    // station or an output if not at its own place. A lever that update() sees moving under ctl
    // is struck there, whoever moves it, so its id does nothing here. The same blow told
    // twice falls once.
    strike(name, level = 1, wait = 0, place) {
      if (!voice || !works || followed.has(name)) return;
      if (!strokes.includes(name)) {
        const stroke = strokeOf(name);
        if (!stroke) return;
        level *= stroke[1];
        name = stroke[0];
      }
      const { ctl } = works, n = place === "boilers" ? ctl.boiler : place === "dynamos" ? ctl.dynamo : 0;
      voice.strike(name, level, wait, place === "dynamos" ? sideOf(n) : reach[place] ?? place, n);
    },
    // An event from Power.take().
    hear(type, detail) {
      if (voice) for (const blow of strikesFor(type, detail)) voice.strike(...blow);
    },
  };
}
