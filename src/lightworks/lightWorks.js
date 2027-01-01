import { clamp } from "../maths.js";
import { when } from "../time.js";
import { Boiler, SHOVEL, boiling, psi } from "../power/powerBoilerSim.js";
import { feeders, things } from "./lightControls.js";
import { FAST, Mains, RATED, VOLTS, wires } from "./lightElectric.js";
import { QuickEngine, SPEED } from "./lightEngineSim.js";
import { engine, dynamo } from "./lightPlan.js";
import { crews } from "./lightCrew.js";
// The first station as it works: fire, water, steam, one engine, two dynamos and the wires. No
// drawing and no sound, as in power/powerWorks.js. What hands do is in ctl. What happens is told by
// take(), as [what, detail].
const { max, min, PI } = Math;
const TICK = 1 / 120, SLOW = 4; // seconds, and ticks for what goes slowly
export const SIZE = 0.62; // of the boiler in the power house, that has a hundred horsepower
const JET = 0.34, WANTS = 25 * psi, WARM = 62; // kg a second that the injector lifts, the steam that it wants, and how warm it hands over the water
const RATIO = engine.r / dynamo.r;

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const WOOD = 0.16, HASTE = 0.95; // of a bed of coal that an armful is worth, and degrees a second by which a cold boiler warms sooner than it would
const fresh = () => Object.fromEntries(things.filter((q) => ["slide", "switch", "hold", "put", "wire"].includes(q.kind) && !q.roof && !q.id.startsWith("cup")).map((q) => [q.id, 0]));
const running = { damper: 1, steam: 1, feed: 0.4, throttle: 1, brushes1: 0.35, brushes2: 0.35, field1: 0.69, field2: 0.69, main1: 1, main2: 1, stores: 1, hotels: 1, streets: 1, shed: 1 };

export class LightWorks {
  constructor(seed = 18860322) {
    this.random = seeded(seed);
    this.news = [];
    const say = (type, detail) => this.news.push([type, detail]);
    this.say = say;
    this.boiler = new Boiler(1);
    this.engine = new QuickEngine();
    this.mains = new Mains(this.random, say);
    this.reset();
  }
  get machines() { return this.mains.machines; }
  get wires() { return this.mains.wires; }
  get volts() { return this.mains.volts; }
  get alone() { return !Object.values(this.crew).some(Boolean); }
  // At work on a common evening.
  reset(cold = false) {
    this.ctl = { ...fresh(), ...(cold ? {} : running) };
    this.crew = { fire: true, engine: true, board: true };
    this.boiler.reset(92 * psi, cold);
    this.lit = !cold;
    this.wood = 0; // that lies on the grate and has not burnt away
    this.raising = cold; // until there is steam enough for the engine
    this.open = !cold;
    this.engine.reset(!cold);
    this.mains.reset(!cold);
    // Nobody has been here since last evening: no fire, water in the glass, and hardly any oil in the cups.
    // She stopped with her crank on its dead centre, so somebody has to turn the wheel.
    if (cold) { Object.assign(this.boiler, { t: 16, pressure: 0, fire: 0, coal: 0, clinker: 0, stack: 0 }); this.engine.oil = 0.15; this.engine.theta = 0.08; }
    this.pipe = cold ? 0 : 88 * psi;
    this.wet = 0;
    this.jet = 0; // how well the injector runs
    this.wrecked = null;
    this.flash = null;
    this.clock = this.left = this.count = 0;
    this.thrown = 0;
    this.off = {}; // the wires that a visitor on the roof has had thrown off: the tender leaves them so
    this.hands = Object.fromEntries(Object.keys(crews).map((k) => [k, { wait: 0.5, work: null }]));
  }
  // No fire, nothing turns, and nobody has light.
  cold() { this.reset(true); }
  take() { return this.news.splice(0); }

  step(dt) {
    this.left = min(0.25, this.left + dt);
    while (this.left >= TICK) { this.left -= TICK; this.tick(TICK); }
  }
  spark = (what, n, power) => { if (!this.flash || this.flash.power < power) this.flash = { what, n, power }; };
  tick(dt) {
    const { ctl, engine: e, mains, boiler } = this, omega = e.omega * RATIO, year = when.now;
    this.clock += dt;
    let pull = 0;
    mains.tick(dt, ctl, year, omega, this.spark);
    for (const m of mains.machines) pull += (m.torque + m.drag(omega)) * RATIO;
    // A belt slips before it pulls harder than this.
    const broke = e.tick(dt, ctl, this.pipe, this.wet, clamp(pull, -500, 3200));
    if (broke) this.wreck(broke);
    if (this.flash && (this.flash.power -= dt * 3.2) <= 0) this.flash = null;
    if (++this.count % SLOW) return;
    const slow = dt * SLOW;
    this.steam(slow, boiler, e);
    for (const m of mains.machines) {
      if (m.tick(slow, omega, ctl["brushes" + m.n]) || m.ball > 7) { m.burnt = true; ctl["main" + m.n] = 0; this.wreck("armature", m.n); }
      if (m.hot > 0.5 && !m.warned) { m.warned = true; this.say("hot", m.n); } else if (m.hot < 0.2) m.warned = false;
    }
    mains.settle(slow);
    this.minds(slow);
  }
  // Fire, water and the pipe to the engine.
  steam(dt, b, e) {
    const { ctl } = this, { coal } = b, valve = b.valve = clamp(b.valve + dt * (ctl.steam ? 0.3 : -0.6)), popped = b.popped;
    if (ctl.steam && !this.open && b.pressure > 8) this.say("steamOn");
    this.open = !!ctl.steam;
    // The pipe holds little. Its pressure follows that of the boiler, less what the flow costs.
    const there = valve > 0.02 ? max(0, b.pressure - (e.steam / (0.05 * valve ** 2 + 1e-4)) * 1.2) : 0;
    this.pipe += (there - this.pipe) * min(1, dt * (valve > 0.02 ? 1.4 * valve + 0.2 : 0.25 + (e.steam > 0.02 ? 1.5 : 0)));
    const able = ctl.feed > 0.12 && b.pressure > WANTS ? 1 : 0, ran = this.jet > 0.5;
    this.jet += (able - this.jet) * min(1, dt * (able ? 1.6 : 5));
    if (ran !== this.jet > 0.5) this.say(ran ? "jetOff" : "jetOn");
    const feed = this.jet > 0.5 ? JET * ctl.feed : 0;
    const out = e.steam * (valve > 0.02 ? 1 : 0) + 0.004 * valve;
    this.wet = max(0, this.wet - dt * 0.12);
    if (b.water > 1.02 && out > 0.03) this.wet = min(1.2, this.wet + dt * (b.water - 1) * 1.6);
    // The same boiler as in the power house, only smaller: so it is told of flows that are larger by as much.
    // While nobody draws steam the pressure climbs twice as fast as it would, so that nobody waits long.
    if (b.tick(e.steam < 0.01 && b.pressure < 80 * psi ? 2 * dt : dt, { door: +ctl.door, damper: ctl.damper, blow: ctl.blow }, feed / SIZE, WARM, out / SIZE)) { b.failed = true; this.wreck("crown"); }
    if (b.popped && !popped) this.say("pop");
    // Coal does not burn before somebody has lit the wood under it.
    if (!this.lit) Object.assign(b, { fire: 0, coal, burning: 0 });
    this.wood = max(0, this.wood - (this.lit ? dt / 70 : 0));
    // A boiler of this size wants an hour or two from cold water to steam. Nobody waits that long here.
    if (this.raising && b.pressure < 62 * psi) b.t += HASTE * min(1, b.burning / 0.05) * dt; else this.raising = false;
  }
  minds(dt) {
    for (const [k, make] of Object.entries(crews)) {
      const h = this.hands[k];
      if (this.wrecked || (h.wait -= dt) > 0) continue;
      h.work ??= make(this);
      const { value, done } = h.work.next();
      h.wait = value ?? 0.5;
      if (done) h.work = null;
    }
  }
  wreck(what, n = 0) {
    if (this.wrecked) return;
    this.wrecked = { what, n };
    if (what === "head" || what === "bearing" || what === "wheel") this.engine.fail(what);
    if (what === "crown") this.boiler.failed = true;
    this.say("wreck", what);
  }
  // Mended, and as cold or as warm as it is.
  mend() {
    const { crew } = this;
    this.reset(false);
    this.crew = crew;
  }
  // What is done once. Tells true, or why not.
  act(id, n = 0) {
    const { boiler, engine: e, mains } = this;
    if (id === "wood") { if (this.wood > 0.6 || this.lit && boiler.fire > 0.05) return "burning"; this.wood = 1; boiler.coal += WOOD; return true; }
    if (id === "match") {
      if (this.lit && boiler.fire > 0.05) return "burning";
      if (!this.wood) return "noWood";
      this.lit = true; boiler.fire = 0.3; this.say("lit");
      return true;
    }
    if (id === "coal") { const answer = boiler.stoke(); if (answer === true) { this.thrown += SHOVEL * SIZE; this.say("stoke"); } return answer; }
    if (id === "rake") { const answer = boiler.slice(); if (answer === true) this.say("slice"); return answer; }
    if (id === "cups") { if (e.oil > 0.92) return "oiled"; e.oil = 1; return true; }
    const m = mains.machines[n - 1];
    if (id === "cup") { if (m.oil > 0.92) return "oiled"; m.oil = 1; return true; }
    if (id === "sand") {
      if (e.turns * RATIO < 0.8) return "stands";
      if (m.black < 0.06) return "clean";
      m.black = max(0.02, m.black - 0.3);
      return true;
    }
    if (id === "renew") {
      if (mains.renewing > 0) return "away";
      if (wires.every((w) => mains.wires[w].dead < 0.01)) return "whole";
      mains.renewing = 14;
      return true;
    }
    return null;
  }
  // The feeders all at once, as somebody calls it down from the roof.
  get all() { return feeders.some(({ id }) => this.ctl[id]) ? 1 : 0; }
  set all(v) { for (const { id } of feeders) this.ctl[id] = v; }
  // Whether everybody has the light they pay for.
  get well() { return !this.wrecked && this.volts > 0.96 * VOLTS && this.volts < 1.04 * VOLTS && feeders.every(({ id }) => this.ctl[id]); }
}
export { FAST, RATED, RATIO, SPEED, VOLTS, boiling, psi, PI };
