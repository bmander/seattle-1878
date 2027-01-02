import { clamp } from "../maths.js";
import { StationaryEngine, psi } from "../mill/millEngine.js";
import { ARMFUL, LIFTS, SlabBoiler, WORKS } from "./firstBoilerSim.js";
import { things } from "./firstControls.js";
import { crews } from "./firstCrew.js";
import { LOG, RATIO, carriage, engine, foot, inch, saw } from "./firstPlan.js";
// The first mill as it works: fire, water, steam, one engine, one saw, and the log on its carriage. No drawing
// and no sound, as in lightworks/lightWorks.js. What hands do is in ctl. What happens is told by take(),
// as [what, detail].
const { abs, max, min, sign, sqrt, PI } = Math;
const TICK = 1 / 120, SLOW = 4; // seconds, and ticks for what goes slowly
const PUMP = 0.15; // kg a second at full speed with the cock wide open
const WHILE = 1, LONGEST = 3 * 3600; // seconds of a step while time is passed over, and of all of it
// The saw: a plate of 5/16 inch, its shaft and its pulley.
const SPIN = 15, BELT = 620, SLIPS = 340; // kg m2, Nm for each radian a second of slip, and what the belt pulls at the most
const CHIPS = 30e6, RUB = 900; // joules to tear a cubic metre of green fir to sawdust, and watts that the saw takes by itself
export const FEED = 0.08, GIG = 0.8; // metres a second of the carriage at full speed, into the saw and home again
const NEARS = 2.5; // how much faster the log comes before it is at the saw, so that nobody waits long
const REACH = 0.42; // how far before its middle the saw meets a log
export const SCREW = 1 * inch + saw.kerf, LEAST = 0.045; // what one round of the screws gives, and what is too thin to saw
export const STOCK = 70, PILE = 48, SLABS = 3; // armfuls of slabs that lie there at the most, boards on the pile, and armfuls from one slab
export const SPEED = (2 * PI * engine.rpm) / 60;
// See mill/millEngine.js. The belt is no part of it, for the saw turns by itself when that slips.
export const spec = { bore: engine.bore, stroke: engine.stroke, rpm: engine.rpm, cutoff: 0.66, friction: 75, inertia: 330, port: 8, choke: 6, oil: 1100 };

function seeded(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const fresh = () => Object.fromEntries(things.filter((q) => ["slide", "switch", "hold", "put"].includes(q.kind) && q.id !== "cups").map((q) => [q.id, 0]));
// How high the log is where the saw goes through it, at y from its near side.
export const chord = (r, y) => 2 * sqrt(max(0, r * r - (r - y) ** 2));

export class FirstWorks {
  constructor(seed = 18530328) {
    this.random = seeded(seed);
    this.news = [];
    this.say = (type, detail) => this.news.push([type, detail]);
    this.boiler = new SlabBoiler();
    this.engine = new StationaryEngine(spec);
    this.reset();
  }
  get alone() { return !Object.values(this.crew).some(Boolean); }
  // At work on a common day.
  reset(cold = false) {
    this.ctl = { ...fresh(), ...(cold ? {} : { damper: 1, pump: 0.5, throttle: 1, dogs: 1 }) };
    this.crew = { fire: true, engine: true, saw: true, set: true };
    this.boiler.reset(WORKS, cold);
    if (!cold) this.boiler.damper = 1;
    this.lit = !cold;
    this.wood = 0; // split wood on the grate that has not burnt away
    this.since = 0; // seconds since the fire was lit
    this.engine.reset(!cold);
    // She stopped with her crank on its dead centre, and there is hardly any oil in the cups.
    if (cold) { this.engine.oil = 0.15; this.engine.theta = 0.08; }
    this.saw = cold ? 0 : SPEED * RATIO; // radians a second
    this.angle = 0;
    this.slip = 0; // of the belt, as a share
    this.at = carriage.home; // the middle of the carriage
    this.pace = 0;
    this.log = cold ? null : this.next();
    if (this.log) this.log.set = SCREW;
    this.biting = 0; // watts that go into the wood
    this.loose = 0;
    this.stock = 46; // armfuls of slabs
    this.pile = cold ? 9 : 17; // boards on it
    this.feet = 0; // board feet since somebody came
    this.flow = null; // what comes from the saw: { t, slab, thick, wide }
    this.wrecked = null;
    this.clock = this.left = this.count = 0;
    this.thrown = 0;
    this.hands = Object.fromEntries(Object.keys(crews).map((k) => [k, { wait: 0.5, work: null }]));
  }
  cold() { this.reset(true); }
  take() { return this.news.splice(0); }
  // A log: its radius, how much of it is gone from the near side, where the next cut goes, and how far that has come.
  next() { return { r: 0.225 + 0.045 * this.random(), cut: 0, set: 0, done: 0, seed: this.random() }; }
  get home() { return this.at > carriage.home - 0.12; }
  // The end of the log that meets the saw first.
  get lead() { return this.at - LOG / 2; }
  get meets() { const { log } = this; return !!log && log.set > log.cut && this.lead < saw.s + REACH && log.done < LOG; }
  get inCut() { return !!this.log && this.lead < saw.s + REACH + 0.1 && this.lead + LOG > saw.s - REACH; }
  get passed() { const { log } = this; return !!log && log.set > log.cut && log.done >= LOG; }
  get thick() { return this.log ? this.log.set - this.log.cut : 0; }
  get turns() { return this.saw / (2 * PI); }

  step(dt) {
    this.left = min(0.25, this.left + dt);
    while (this.left >= TICK) { this.left -= TICK; this.tick(TICK); }
  }
  tick(dt) {
    const { ctl, engine: e, boiler } = this, cocks = !!ctl.cocks;
    this.clock += dt;
    e.admit(dt, boiler.pressure * 0.97, ctl.throttle, cocks, true);
    // --- The fly wheel pulls the saw by its belt, and that slips before it breaks. ---
    const want = e.omega * RATIO - this.saw, pull = clamp(want * BELT, -SLIPS, SLIPS);
    this.slip += (clamp(abs(want) / 30) - this.slip) * min(1, dt * 5);
    let push = e.torque();
    // Two hands on the rim turn it, as long as no steam does.
    if (ctl.bar && abs(e.omega) < 1 && !e.wrecked) push += 520;
    const other = e.drag + 0.4 * abs(e.omega), net = push - pull * RATIO, was = e.omega;
    let omega = was + (net * dt) / spec.inertia;
    const stop = (other * dt) / spec.inertia;
    omega = abs(omega) <= stop ? 0 : omega - sign(omega) * stop;
    const broke = e.run(dt, max(-2, omega), push, cocks);
    if (broke) this.wreck(broke); else if (e.hot > 0.98 && !e.wrecked) this.wreck("bearing");
    // --- The saw, and what it takes from the log. ---
    const load = this.carry(dt) + (RUB * min(1, this.saw / (SPEED * RATIO))) / max(4, this.saw);
    this.saw = max(0, this.saw + ((pull - load) * dt) / SPIN);
    this.angle = (this.angle + this.saw * dt) % (2 * PI);
    if (++this.count % SLOW) return;
    const slow = dt * SLOW;
    this.steam(slow, boiler, e);
    if (this.flow && (this.flow.t += slow) > 3.2) this.flow = null;
    this.minds(slow);
  }
  // The carriage goes as the saw turns, for the same shaft draws it. Returns what the log holds against the saw, in Nm.
  carry(dt) {
    const { ctl, log } = this, r = this.saw / (SPEED * RATIO), to = ctl.lever > 0 ? ctl.lever * FEED * (this.lead > saw.s + REACH + 0.06 ? NEARS : 1) * r : ctl.lever * GIG * r;
    this.pace += (to - this.pace) * min(1, dt * 7);
    const was = this.at;
    this.at = clamp(this.at - this.pace * dt, carriage.end, carriage.home);
    // The stops at both ends of the track throw the lever out.
    if (this.at === carriage.home && ctl.lever < 0 || this.at === carriage.end && ctl.lever > 0) { ctl.lever = 0; this.pace = 0; this.say("stop"); }
    const gone = was - this.at;
    this.biting = 0;
    if (!log || !(gone > 0) || !this.meets) return 0;
    if (!ctl.dogs) { if ((this.loose += dt) > 0.9) this.wreck("blade"); return 0; }
    this.loose = 0;
    const done = clamp(saw.s + REACH - this.lead, log.done, LOG), high = chord(log.r, log.set), watts = (CHIPS * saw.kerf * high * max(0, done - log.done)) / dt;
    if (!log.done && done > 0) this.say("bite");
    log.done = done;
    this.biting = watts;
    if (this.saw < 0.35 * SPEED * RATIO && !this.stuck) { this.stuck = true; this.say("stuck"); } else if (this.saw > 0.7 * SPEED * RATIO) this.stuck = false;
    if (done >= LOG) this.parted();
    return watts / max(8, this.saw);
  }
  // A slab or a board comes free, and goes back on the rolls.
  parted() {
    const { log } = this, slab = !log.cut, thick = log.set - log.cut - saw.kerf, wide = slab ? chord(log.r, log.set) : min(chord(log.r, log.cut), chord(log.r, log.set));
    this.flow = { t: 0, slab, thick, wide };
    if (slab) this.stock = min(STOCK, this.stock + SLABS);
    else { this.pile++; this.feet += (LOG / foot) * (wide / foot) * (thick / inch); }
    this.say(slab ? "slab" : "board", { thick: thick / inch, wide: wide / inch });
    // A scow takes it to the ships.
    if (this.pile > PILE) { this.pile = 8; this.say("shipped"); }
  }
  // Fire, water and steam.
  steam(dt, b, e) {
    const { ctl } = this, popped = b.popped, feed = PUMP * ctl.pump * min(1.2, abs(e.ratio)) * (b.water < 1.25 ? 1 : 0);
    this.feeding = feed;
    if (b.tick(dt, ctl, e.steam, feed)) { b.failed = true; this.wreck("crown"); }
    if (b.popped && !popped) this.say("pop");
    this.wood = max(0, this.wood - (this.lit ? dt / 300 : 0));
    if (this.lit) this.since += dt;
    if (this.lit && b.fire < 0.02) { this.lit = false; b.glow = 0; this.say("out"); }
  }
  // Time that nobody has watched: the clock was moved on, or one has read the book. While the engine stands the fire
  // burns on meanwhile, and the fireman keeps it. Nothing else of the mill goes on without somebody looking.
  pass(seconds) {
    const { boiler: b, engine: e, ctl } = this;
    for (let left = min(LONGEST, seconds); left > 0 && this.lit && !this.wrecked && !e.omega && ctl.throttle < 0.03; left -= WHILE) {
      const p = b.pressure / psi;
      ctl.door = 0;
      ctl.damper = p > 78 ? 0 : p < 74 ? 1 : ctl.damper;
      if (b.fuel < 0.65 && p < 78) while (b.fuel < 0.9 && this.stock >= 1 && b.stoke() === true) { this.stock--; this.thrown += ARMFUL; }
      this.steam(min(WHILE, left), b, e);
    }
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
  wreck(what) {
    if (this.wrecked) return;
    this.wrecked = { what };
    if (what === "blade") { this.ctl.lever = 0; this.pace = 0; }
    this.engine.fail(what);
    this.say("wreck", what);
  }
  // Mended, and at work again.
  mend() {
    const { crew, feet } = this;
    this.reset(false);
    Object.assign(this, { crew, feet });
  }
  // What is done once. Tells true, or why not.
  act(id) {
    const { boiler, engine: e, ctl, log } = this;
    if (id === "wood") { if (this.wood > 0.6 || this.lit) return "burning"; this.wood = 1; boiler.lay(); return true; }
    if (id === "match") {
      if (this.lit) return "burning";
      if (!(boiler.fuel > 0.15)) return "noWood";
      if (!this.wood) return "green";
      this.lit = true; this.since = 0; boiler.light(); this.say("lit");
      return true;
    }
    if (id === "slab") {
      if (this.stock < 1) return "noSlabs";
      const answer = boiler.stoke();
      if (answer === true) { this.stock--; this.thrown += ARMFUL; this.say("stoke"); }
      return answer;
    }
    if (id === "cups") { if (e.oil > 0.92) return "oiled"; e.oil = 1; return true; }
    if (id === "log") {
      if (log) return "loaded";
      if (!this.home) return "away";
      if (ctl.dogs) return "dogged";
      this.log = this.next();
      this.say("rolled");
      return true;
    }
    if (id === "screws") {
      if (!log) return "noLog";
      if (this.inCut) return "inCut";
      if (!ctl.dogs) return "loose";
      // What has been cut off is gone, and the next board begins where the saw went.
      if (this.passed) { log.cut = log.set; log.done = 0; }
      if (2 * log.r - log.set < SCREW + LEAST) {
        if (log.set > log.cut) return "enough";
        // Only the last slab is left on the dogs.
        this.log = null; ctl.dogs = 0; this.stock = min(STOCK, this.stock + SLABS);
        this.say("sawn", this.feet);
        return true;
      }
      if (log.set - log.cut > 4.2 * SCREW) return "enough";
      log.set += SCREW;
      return true;
    }
    return null;
  }
  // Whether the mill does what it is there for.
  get well() { return !this.wrecked && this.engine.ratio > 0.85 && this.boiler.pressure > 45 * psi; }
}
export { LIFTS, RATIO, WORKS, psi };
