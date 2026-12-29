import { clamp } from "../maths.js";
import { psi } from "../mill/millEngine.js";
import { foot } from "../mill/millPlan.js";
import { things } from "./driverControls.js";
import { DRUM, HoistingEngine, UP, UprightBoiler } from "./driverEngine.js";
import { abroad, LINES, Mooring, reeling, SLIPS, snubbing, touches } from "./mooring.js";
import { BED, boom, hammer, mooring, pile, resistance, scow, stakes, stations } from "./driverPlan.js";
// The pile driver at work: the scow on its four lines, which mooring.js reckons, the piles alongside,
// the hammer in the leads and the ground that a pile goes into. No drawing, no sound, no money and no date.
// What happens is told through take(). The crew does whatever nobody has taken from it.
const { abs, hypot, max, min } = Math;
const G = 9.81, WEIGHT = hammer.mass * G;
const LOOSE = 0.78; // the hammer drags its line and the drum behind it, and falls that much slower
const SPRING = 0.004; // metres that a pile gives under a blow and takes back
export const ROOM = 4; // piles that hang beside the scow
// What a pile has to show: the rule of Major Sanders, printed in 1851, and what a contract would add.
// A safe load is the weight of the hammer times its fall, over eight times the last set.
export const rule = { tons: 20, fall: 9 * foot, deep: 10 * foot };
export const bears = (fall, set) => (hammer.pounds * fall) / (8 * max(set, 0.0005)) / 2000;
const NEAR = 0.45; // metres to which the leads have to stand over the stake
export const REACH = 1.8; // metres from the stake at which the hands still bring her over it
const BACK = 1.4; // metres astern of a stake, where the leads are clear of its pile
const JAM = 1.8; // seconds that the line bears it when the hammer hangs against the block and the engine pulls on
const FALL = 3.2; // metres that the engineer gives the hammer

const HOLDS = things.filter((q) => q.kind === "hold").map((q) => q.id); // what works for as long as a hand is on it
const DAMP = 0.05; // the water in the cylinders that does no harm

export class Driver {
  // By itself she lies at her work with steam up. cold is how a visitor finds her in the morning:
  // out at her mooring, with no fire and nobody aboard.
  constructor({ done = 0, slung = 0, cold = false } = {}) {
    this.boiler = new UprightBoiler();
    this.engine = new HoistingEngine();
    this.ctl = { damper: 1, door: 0, feed: 0, wheel: 0, whistle: 0, main: 1, cocks: 0, throttle: 0.3, friction: 0, dogs: 1, pitch: 0, pq: 0, pb: 0, sb: 0, sq: 0, fast: 1 };
    this.crew = Object.fromEntries(stations.map(({ id }) => [id, true]));
    this.water = -55.6; // the sea, and where the bed is, are set from without
    this.bed = () => BED;
    this.done = done; // piles that stand, and the next one is stakes[done]
    this.stood = stakes.slice(0, done).map(({ x, y }) => [x, y]); // where they do, which is not always on the stake
    this.slung = slung;
    this.banded = false; // whether the next one alongside has its ring
    this.pile = null; // the one in the leads
    this.hammer = { z: hammer.dogs, v: 0, held: true, top: hammer.dogs, jam: 0 };
    this.load = 0; // seconds until the pile that is being taken on hangs alongside
    this.wrecked = null;
    this.thrown = this.time = 0; // shovelfuls of coal, and seconds
    this.news = [];
    this.wait = 0;
    this.moor = new Mooring(done, { x: mooring[0], y: mooring[1] });
    this.berth();
    if (!cold) return;
    this.boiler.cool();
    this.engine.cool();
    Object.assign(this.ctl, { damper: 0, main: 0, throttle: 0 });
    for (const id in this.crew) this.crew[id] = false;
    this.lie(...mooring);
  }
  // Made fast at a place, with a heading.
  lie(x, y, a = 0) {
    this.moor.lie(this.done, { x, y, a });
    this.hold = { x, y, a };
    this.trim = [0, 0, 0];
    this.lead = null;
    this.snubs = false;
    this.belay();
    this.ctl.fast = 1;
  }
  // Every reel on its pawl.
  belay() { for (const id of LINES) this.ctl[id] = 0; }
  // At its lines before the next stake, or, once all of them are driven, beside the boom.
  berth() {
    const q = stakes[this.done];
    this.lie(...(q ? [q.x - scow.leads, q.y] : boom.berth));
  }
  // What a page keeps for a visitor who is soon back: the steam, and where she lies.
  get kept() {
    const { x, y, a, boiler: { t, mass, fire, raising }, engine: { wet, cups }, ctl: { damper, main, cocks }, crew } = this;
    return { x, y, a, t, mass, fire: { ...fire }, raising, wet, cups: [...cups], damper, main, cocks, crew: { ...crew } };
  }
  recall({ x, y, a = 0, t, mass, fire = {}, raising, wet, cups = [], damper, main, cocks, crew }) {
    if (cups.length !== 3 || ![x, y, a, t, mass, wet, ...cups, ...Object.values(fire).map(Number)].every(Number.isFinite) || touches({ x, y, a }, this.stood).some((q) => q.deep > 0.3)) return;
    this.lie(x, y, a);
    Object.assign(this.boiler, { t, mass, fire: { ...this.boiler.fire, ...fire }, raising: !!raising });
    Object.assign(this.engine, { wet, cups: [...cups] });
    Object.assign(this.ctl, { damper: +!!damper, main: +!!main, cocks: +!!cocks });
    for (const id in this.crew) this.crew[id] = !!crew?.[id];
  }
  tell(what, detail) { this.news.push([what, detail]); }
  take() { return this.news.splice(0); }
  get stake() { return stakes[this.done] ?? null; }
  get over() { return this.done >= stakes.length; }
  // Where the leads are, and how far from the stake, east and north.
  get leads() { return abroad(this, [scow.leads, 0]); }
  get miss() { const q = this.stake, [x, y] = this.leads; return q ? [q.x - x, q.y - y] : [0, 0]; }
  get onStake() { return !!this.stake && hypot(...this.miss) < NEAR; }
  get atBoom() { return abs(this.x - boom.berth[0]) < 6 && abs(this.y - boom.berth[1]) < 1.8 && abs(this.a) < 0.3; }
  get deck() { return this.water + scow.high; }
  get hung() { return this.hammer.held; }
  // The head of the pile in the leads over the deck.
  get head() { const { pile: q } = this; return q?.stands ? this.ground + pile.long - q.d - this.deck : null; }
  // Where the hammer comes to rest, on the ring if there is one, and whether it is high enough to put that on.
  get seat() { const { pile: q } = this; return q?.stands ? this.head + (q.ring ? 0.04 : 0) : 0.2; }
  get clear() { return this.hammer.z >= this.head + 0.35; }
  get ground() { const { pile: q, leads: [x, y] } = this; return this.bed(q?.x ?? x, q?.y ?? y); }
  // Whether the engine can be started, and whether it has been.
  get steam() { return this.boiler.pressure > 25 * psi; }
  get runs() { return !!this.ctl.main && this.engine.wet <= DAMP && !this.ctl.cocks; }
  // Whether a pile stands under the hammer that still has to go down.
  get driving() { return !!this.pile?.settled && !this.pile.passed && !this.pile.split; }

  // --- What is done once. The answer is true, or why not. ---
  act(id) {
    if (this.wrecked) return "wrecked";
    const { ctl, pile: q } = this;
    if (id === "wood" || id === "match") {
      const no = id === "wood" ? this.boiler.lay() : this.boiler.light();
      if (no) return no;
      this.tell(id);
      return true;
    }
    if (id === "oil" || id.startsWith("cup")) {
      const { cups } = this.engine, which = id === "oil" ? [0, 1, 2] : [+id[3]];
      if (which.every((i) => cups[i] > 0.9)) return "oiled";
      for (const i of which) cups[i] = 1;
      this.tell("oil");
      return true;
    }
    if (id === "coal") {
      const no = this.boiler.stoke();
      if (no) return no;
      this.thrown++;
      this.tell("coal", this.boiler.raising);
      return true;
    }
    if (id === "fast") {
      if (!ctl.fast) {
        ctl.fast = 1;
        this.belay();
        this.snubs = true;
        this.hold = { x: this.x + 0.5 * this.vx, y: this.y + 0.5 * this.vy, a: 0.3 * this.a };
        const [bx, by] = boom.berth;
        if (this.atBoom) Object.assign(this.hold, { x: clamp(this.hold.x, bx - 5, bx + 5), y: 0.5 * (this.hold.y + by) });
        // Close to the stake the hands haul her in by the last two yards, and nearly over it.
        const [e, n] = this.miss;
        if (this.slung && !q && hypot(e, n) < REACH) {
          const { a } = this.hold, [x, y] = abroad({ x: 0, y: 0, a }, [scow.leads, 0]), [u, v] = this.leads;
          this.hold = { x: u + 0.8 * e - x, y: v + 0.8 * n - y, a };
        }
        this.trim = [...this.lead?.trim ?? [0, 0, 0]];
        this.tell("fast");
        return true;
      }
      if (q && !q.passed && !q.split) return "pileIn";
      if (!this.hung) return "hammerLow";
      ctl.fast = 0;
      this.lead = null;
      this.pile = null;
      this.tell("loose");
      return true;
    }
    if (id === "take") {
      if (!this.atBoom) return "noBoom";
      if (this.moor.pace > 0.15) return "underWay";
      if (this.load > 0) return "coming";
      if (this.slung >= ROOM) return "slungFull";
      if (this.slung + this.done >= stakes.length) return "enough";
      if (this.pulls < 0.35) return "noSteam";
      this.load = 5;
      this.tell("hook");
      return true;
    }
    if (id === "band") {
      if (!this.slung) return "noneSlung";
      if (this.banded) return "ringOn";
      this.banded = true;
      this.tell("ring");
      return true;
    }
    if (id === "ring") {
      if (!q?.stands) return "noPile";
      if (q.ring) return "ringOn";
      if (q.passed || q.split) return "doneWith";
      if (!this.clear) return "noRoom";
      q.ring = true;
      this.tell("ring");
      return true;
    }
    if (id === "dogs") {
      if (!ctl.dogs) { ctl.dogs = 1; this.tell("dogs"); return true; }
      if (!q?.settled) return "nothingUnder";
      ctl.dogs = 0;
      this.hammer.held = false;
      this.tell("dogs");
      return true;
    }
    return "unknown";
  }
  // Why the pile line does not pull, or null.
  get barred() {
    const { pile: q } = this;
    if (q?.passed || q?.split) return "castOff";
    if (q?.stands) return "stands";
    if (q) return null;
    if (this.over) return "over";
    if (!this.slung) return "noneSlung";
    if (!this.ctl.fast) return "notFast";
    if (!this.onStake) return "offStake";
    if (!this.hung) return "hammerLow";
    return null;
  }
  // Why nothing comes of holding this lever, or null.
  bars(id) { return this.wrecked ? "wrecked" : id === "pitch" ? this.barred : LINES.includes(id) && this.ctl.fast ? "madeFast" : null; }
  get hauling() { return LINES.some((id) => this.ctl[id]); }
  // Whether she is made fast so that the hands bring the leads over the stake, and whether she lies still there.
  get bound() { const { hold: h, stake: q } = this, [x, y] = abroad(h, [scow.leads, 0]); return !!this.ctl.fast && !!q && hypot(q.x - x, q.y - y) < 0.8 * NEAR; }
  get rests() { const { hold: h } = this; return !!this.ctl.fast && this.moor.pace < 0.06 && hypot(h.x - this.x, h.y - this.y) < 0.1; }
  // The share of its pace at which the engine turns the winch and the reels.
  get pulls() { return this.wrecked ? 0 : clamp(this.engine.turns / 2.2); }
  mend() {
    if (this.wrecked === "plug") this.boiler.reset(60 * psi);
    if (this.wrecked === "head") { Object.assign(this.engine, { wet: 0, knock: 0, turns: 0 }); this.ctl.throttle = 0; }
    this.wrecked = null;
    Object.assign(this.hammer, { z: hammer.dogs, v: 0, held: true, jam: 0 });
    Object.assign(this.ctl, { dogs: 1, friction: 0, pitch: 0 });
  }
  wreck(what) {
    this.wrecked = what;
    this.belay();
    for (const id of HOLDS) this.ctl[id] = 0;
    this.tell("wreck", what);
  }

  // --- One step of time. ---
  step(dt) {
    const n = max(1, Math.ceil(dt / 0.02));
    for (let i = 0; i < n; i++) this.tick(dt / n);
  }
  tick(dt) {
    const { ctl, boiler, engine } = this;
    this.time += dt;
    if (!this.wrecked) this.work(dt);
    const load = this.swing(dt) + this.pitching(dt) + this.haul(dt);
    const { wet } = engine, { raising } = boiler;
    if (engine.tick(dt, this.wrecked || !ctl.main ? 0 : boiler.pressure, ctl.throttle, load, ctl.cocks) && !this.wrecked) this.wreck("head");
    if (wet > DAMP && engine.wet <= DAMP) this.tell("dry");
    if (boiler.tick(dt, ctl, engine.steam, clamp(engine.steam / 0.09)) && this.wrecked !== "plug") this.wreck("plug");
    if (raising && !boiler.raising) this.tell("up");
  }
  // The hammer in the leads. Returns how hard it pulls at the drum.
  swing(dt) {
    const { hammer: h, ctl, pile: q, seat } = this;
    // Up in the dogs a pin through the leads holds it, whatever the line does.
    if (h.held && !ctl.friction) return 0;
    let pull = 0;
    if (ctl.friction) {
      const slip = DRUM * this.engine.turns - h.v;
      pull = clamp(slip * 9, 0, 2.3) * WEIGHT;
      if (h.held) h.held = false;
    }
    h.v += ((pull - WEIGHT) / hammer.mass) * (ctl.friction ? 1 : LOOSE) * dt;
    h.z += h.v * dt;
    // The dogs let it rise past them and catch it as it comes back.
    if (ctl.dogs && h.v <= 0 && h.z <= hammer.dogs && h.z - h.v * dt >= hammer.dogs - 1e-9) {
      if (!h.held) this.tell("caught");
      Object.assign(h, { z: hammer.dogs, v: 0, held: true, top: hammer.dogs });
      return pull;
    }
    if (h.z >= hammer.top) {
      h.z = hammer.top;
      h.v = min(0, h.v);
      if (ctl.friction && (h.jam += dt) > JAM) { h.jam = 0; this.wreck("line"); }
    } else h.jam = max(0, h.jam - dt);
    h.top = max(h.top, h.z);
    if (h.z <= seat) {
      const v = -h.v;
      h.z = seat;
      h.v = 0;
      // It springs back a little from every blow. That second touch is none of its own.
      if (q?.stands && v > 0.6 && h.top - seat > 0.2) {
        this.blow(v, h.top - seat);
        h.z = this.seat;
        h.v = min(0.9, 0.12 * v);
      } else if (v > 1 && !q?.stands) this.tell("sill", v);
      h.top = h.z;
    }
    return pull;
  }
  // A blow with v metres a second, from so many metres up.
  blow(v, fall) {
    const q = this.pile;
    // One that has passed or split is settled. Another blow makes a noise and counts for nothing.
    if (q.passed || q.split) return this.tell("blow", { v, ring: q.ring, soft: 0 });
    const energy = 0.5 * hammer.mass * v * v, holds = resistance(q.d, q.i) * 1000;
    // Newton’s rule for two bodies: the heavier the pile, the less of the blow goes on down.
    const share = ((hammer.mass + 0.2 * pile.mass) / (hammer.mass + pile.mass)) * (1 - 0.35 * min(1, q.hurt));
    // It goes down until the ground has used that up, harder with every step in soft mud.
    let left = energy * share - SPRING * holds, set = 0;
    for (; left > 0 && set < 1.2; set += 0.004) left -= resistance(q.d + set, q.i) * 4;
    if (left < 0) set += (0.004 * left) / (resistance(q.d + set, q.i) * 4);
    set = max(0, set);
    q.d += set;
    q.blows++;
    q.set = set;
    q.fall = fall;
    // The harder the ground, the more of the blow stays in the head.
    q.hurt += 0.021 * (energy / 20000) ** 2.2 * min(1.6, holds / 400000) * (q.ring ? 1 : 4.5);
    const tons = bears(fall, set), good = tons >= rule.tons && fall >= rule.fall && q.d >= rule.deep;
    q.good = good ? q.good + 1 : 0;
    this.tell("blow", { v, set, fall, tons, ring: q.ring, soft: clamp(set / 0.12) });
    if (q.hurt >= 1) {
      q.split = true;
      this.tell("split", q);
    } else if (q.good >= 2) {
      q.passed = true;
      this.done++;
      this.stood.push([q.x, q.y]);
      this.tell("passed", q);
      if (this.stake && this.moor.lead(this.done)) this.tell("led");
    }
  }
  // The pile line: up from the water, upright under the hammer, and down to the ground.
  pitching(dt) {
    const { ctl, pile: q } = this;
    // Whoever hauls away from the boom loses what is on the hook.
    if (this.load > 0 && !this.atBoom) { this.load = 0; this.tell("slipped"); }
    if (this.load > 0 && (this.load -= dt * max(0.25, this.pulls)) <= 0) {
      this.load = 0;
      this.slung++;
      this.tell("slung", this.slung);
    }
    let pull = this.load > 0 ? 3500 : 0;
    if (ctl.pitch && !this.barred) {
      if (!q) {
        const { i, x, y } = this.stake, [e, n] = this.leads;
        // It stands where the leads are, and not where the stake is.
        this.pile = { i, x: e, y: n, aim: [x, y], up: 0, d: 0, stands: false, ring: this.banded, blows: 0, hurt: 0, good: 0, set: null, fall: 0, passed: false, split: false };
        this.slung--;
        this.banded = false;
        this.tell("pitch");
      } else if (q.up < 1) {
        q.up = min(1, q.up + (dt * this.engine.turns * DRUM) / 13);
        pull = 6200;
      }
    }
    const p = this.pile;
    if (p && p.up >= 1 && !p.stands) { p.stands = true; p.d = min(0, this.ground - this.water); this.tell("stands"); }
    // By its own weight it goes into the mud, and the hammer that rests on it helps.
    if (p?.stands) {
      const rests = this.hammer.z <= this.head + 0.05 ? 1 : 0, push = pile.mass * G * 0.8 + rests * WEIGHT;
      if (p.d < 0 || resistance(p.d, p.i) * 1000 < push) p.d += dt * (p.d < 0 ? 1.1 : 0.3);
      else p.settled = true;
    }
    return pull;
  }
  // The four lines, and what they do to her. Returns how hard the reels pull at the engine.
  haul(dt) {
    const { ctl, moor, pulls, hold, trim } = this;
    let load = 0;
    // Made fast, the hands take in and pay out until she lies where she has to, with all four taut.
    // Before that they snub her: a line that pulls hard slips round the bitts, and that takes the way off her.
    if (ctl.fast && this.snubs && moor.pace < 0.1) { this.snubs = false; if (!this.bound) Object.assign(hold, { x: this.x, y: this.y }); }
    if (ctl.fast && !this.snubs) ["x", "y", "a"].forEach((k, i) => { trim[i] = clamp(trim[i] + (hold[k] - this[k]) * dt * 0.3, ...(i < 2 ? [-3, 3] : [-0.3, 0.3])); });
    const reel = (id, q, dt) => {
      if (ctl.fast && this.snubs) return snubbing(q, dt);
      if (ctl.fast) return clamp(this.length(id, hold, trim) - q.out, q.pull > 15000 ? 0 : -0.3 * dt, 0.3 * dt);
      if (ctl[id] > 0) load += ctl[id] * pulls * (500 + 0.5 * q.pull);
      if (q.pull > SLIPS && !q.slips) this.tell("slips", id);
      q.slips = q.pull > (q.slips ? 0.7 : 1) * SLIPS;
      return reeling(ctl[id], q, pulls, dt);
    };
    // The tide sets a little along the shore, and turns.
    const met = moor.step(dt, reel, 0.06 * Math.sin(this.time / 70), this.stood);
    if (met) this.tell("bump", met);
    return min(load, 11000);
  }

  // --- The crew. ---
  // What a fireman does.
  stokes() {
    const { ctl, boiler } = this, { pressure: p, lifts, fire } = boiler;
    ctl.door = 0;
    ctl.wheel = +(p < 60 && boiler.water < (ctl.wheel ? 0.6 : 0.4));
    if (!fire.lit && boiler.water > 0.35) { ctl.damper = 1; this.act("wood"); this.act("match"); }
    if (fire.lit && fire.fuel < 0.55 && p < lifts * 0.97) this.act("coal");
    if (boiler.water < 0.42) ctl.feed = 1;
    if (boiler.water > 0.78) ctl.feed = 0;
    if (p > lifts * 0.985) ctl.damper = 0;
    if (p < lifts * 0.93) ctl.damper = 1;
  }
  // Why it is of no use to let the hours go by just now, or null. It is while steam comes up.
  get stays() {
    const { boiler, crew } = this, { fire } = boiler;
    if (this.wrecked) return "wrecked";
    if (boiler.pressure >= UP) return "hasSteam";
    return crew.fire ? null : !fire.lit ? "noFire" : boiler.water < 0.25 ? "lowGlass" : fire.fuel < 0.15 ? "thinFire" : null;
  }
  // So many seconds more for the boiler alone, until it has its steam. The hands mind the fire
  // meanwhile. Tells how many of them went by.
  pass(seconds) {
    const { boiler, ctl, crew } = this;
    let t = 0;
    for (; t < seconds && !this.wrecked && boiler.pressure < UP && (boiler.fire.lit || crew.fire); t += 0.5) {
      const { raising } = boiler;
      this.stokes();
      if (boiler.tick(0.5, { ...ctl, whistle: 0 }, 0, 0)) this.wreck("plug");
      if (raising && !boiler.raising) this.tell("up");
    }
    if (!crew.fire) ctl.wheel = ctl.feed = 0;
    return t;
  }
  work(dt) {
    const { ctl, crew, engine, hammer: h, pile: q } = this;
    if (crew.fire) this.stokes();
    this.wait = max(0, this.wait - dt);
    if (crew.engine) {
      const busy = this.driving || !h.held || this.load > 0 || ctl.pitch || this.hauling, damp = engine.wet > DAMP;
      if (engine.oil < 0.25) this.act("oil");
      if (this.steam) ctl.main = 1;
      ctl.cocks = +damp;
      ctl.throttle += ((damp ? 0.25 : busy ? 0.85 : 0.18) - ctl.throttle) * min(1, dt * 3);
      const finished = q && (q.passed || q.split);
      if (damp) ctl.friction = 0;
      else if (finished && !h.held) {
        if (!ctl.dogs) this.act("dogs");
        ctl.friction = +(h.z < hammer.dogs + (ctl.friction ? 0.12 : -0.3));
      } else if (this.driving && (q.ring || !crew.lines && q.blows)) {
        if (ctl.dogs) { this.act("dogs"); this.wait = 1.2; }
        const seat = this.head, high = min(seat + FALL, hammer.top - 0.45);
        if (ctl.friction) { if (h.z >= high) { ctl.friction = 0; this.wait = 0.55; } }
        else if (!this.wait && h.z <= seat + 0.12 && abs(h.v) < 0.3 && engine.turns > 0.9) ctl.friction = 1;
      } else if (!h.held && !this.driving) ctl.friction = 0;
    }
    if (crew.lines) this.warp(dt);
  }
  // Where she goes next: to the boom for so many piles, to the next stake, or nowhere. to is where her
  // middle has to come to by way of what lies between, and berth where that ends. room is how far to
  // the side of the stake she may be when she goes ahead to it. At the end of each way she heads east.
  course(most = ROOM, room = 0.5) {
    const { pile: q, x, y, leads: [u, v] } = this, wants = !this.over && (this.atBoom ? this.slung < min(most, stakes.length - this.done) : !this.slung);
    if (this.over && !q) return null;
    const at = wants || this.over ? "boom" : "stake", next = this.stake, last = stakes[this.done - 1];
    // Astern of the bent that is being driven there is nothing in the way.
    const clear = (next ?? last).x - scow.leads - BACK;
    const berth = at === "boom" ? [clamp(clear, boom.berth[0] - 4, boom.berth[0]), boom.berth[1]] : [next.x - scow.leads, next.y], off = hypot(berth[0] - x, berth[1] - y);
    let to = berth;
    if (last && u > last.x - BACK + 0.4 && abs(v - last.y) <= 0.8 && off > 0.3) to = [last.x - scow.leads - BACK, y]; // out of the leads first
    else if (at === "stake" && abs(y - berth[1]) >= room) to = x > clear + 0.6 ? [clear, y] : [clear, berth[1]];
    else if (at === "boom" && berth[0] > clear && y - berth[1] > 2) to = [clear, berth[1] + 1];
    return { at, to, berth, wants, off };
  }
  // How much of a line has to be out for her to come to a place and rest there. trim is how much farther
  // than that place it takes to get her there. No line runs out for that, and so she does not go past it.
  length(id, { x, y, a }, [e, n, turn]) { return min(this.moor.want(id, { x, y, a }), this.moor.want(id, { x: x + e, y: y + n, a: a + turn })); }
  // The levers, so as to bring her there and to rest, heading east. The foreman has a place in his eye that
  // goes ahead of her, and has every line as long as it would be from there.
  steer([x, y], dt) {
    const { moor, ctl } = this, at = (this.lead ??= { x: this.x, y: this.y, a: 0, trim: [0, 0, 0] }), e = x - at.x, n = y - at.y, left = hypot(e, n), { trim } = at;
    if (left > 0.01 && hypot(at.x - this.x, at.y - this.y) < 1.5) { const k = min(1, (min(0.55, 0.45 * left + 0.04) * dt) / left); at.x += e * k; at.y += n * k; }
    // What is still wanting at the end he takes in by feel.
    const near = left < 0.3 ? 0.25 * dt : 0;
    trim[0] = clamp(trim[0] + (x - this.x) * near, -3, 3);
    trim[1] = clamp(trim[1] + (y - this.y) * near, -1, 1);
    for (const id of LINES) { const more = moor.lines[id].out - this.length(id, at, trim); ctl[id] = more > 0.03 ? min(1, 3 * more) : more < -0.03 ? -1 : 0; }
  }
  // What the foreman does with the lines and the piles.
  warp(dt) {
    const { ctl, pile: q } = this, stop = () => this.belay();
    ctl.pitch = 0;
    if (q && !q.passed && !q.split) {
      stop();
      if (!q.stands) ctl.pitch = +(this.engine.turns > 0.4);
      else if (!q.ring && this.clear) this.act("ring");
      return;
    }
    // He leaves the lines alone while somebody else has the hammer down.
    if (!this.hung || this.load > 0) return stop();
    const way = this.course();
    if (!way) { stop(); if (!ctl.fast) this.act("fast"); return; }
    if (way.at === "boom") {
      if (way.off < 0.8 && this.atBoom) {
        stop();
        if (!ctl.fast) this.act("fast");
        else if (this.moor.pace < 0.1 && way.wants) this.act("take");
        return;
      }
    } else if (ctl.fast ? this.bound : way.off < 0.35 && this.moor.pace < 0.2) {
      stop();
      if (!ctl.fast) return void this.act("fast");
      // One who has been left to it with a pile in the leads that is done lets go of that first.
      if (!q) { ctl.pitch = +(this.engine.turns > 0.4 && this.rests && !this.barred); return; }
    }
    if (ctl.fast) { if (this.act("fast") !== true) stop(); return; }
    this.steer(way.to, dt);
  }
  // All that a visitor held or took goes back to the crew.
  // Nothing is left in anybody's hands, and nothing hangs loose.
  stow() {
    this.belay();
    for (const id of HOLDS) this.ctl[id] = 0;
    if (this.wrecked) this.mend();
    // Nobody leaves a ton of iron hanging on a lever.
    const { hammer: h, pile: q } = this;
    if (!h.held) Object.assign(h, { v: 0, jam: 0 }, q?.settled ? { z: this.seat } : { z: hammer.dogs, held: true });
    h.top = h.z;
    this.ctl.dogs = +h.held;
  }
}
// Where she lies and how she moves is told of the scow, and kept with her lines.
for (const k of ["x", "y", "a", "vx", "vy"]) Object.defineProperty(Driver.prototype, k, { get() { return this.moor[k]; }, set(v) { this.moor[k] = v; } });
