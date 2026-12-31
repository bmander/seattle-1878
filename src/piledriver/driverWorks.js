import { clamp } from "../maths.js";
import { psi } from "../mill/millEngine.js";
import { foot } from "../mill/millPlan.js";
import { things, tug } from "./driverControls.js";
import { DRUM, HoistingEngine, UP, UprightBoiler } from "./driverEngine.js";
import { abroad, LINES, Mooring, SLIPS, snubbing, touches, trimming, working } from "./mooring.js";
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
const CHECKS = 1.4, AHEAD = 4; // seconds of her way until she stops, and metres of it for which the lines are set
const BACK = 1.4; // metres astern of a stake, where the leads are clear of its pile
const JAM = 1.8; // seconds that the line bears it when the hammer hangs against the block and the engine pulls on
const FALL = 3.2; // metres that the engineer gives the hammer

const HANDS = 2; // men who are always aboard. They take turns in and out at the bitts, and haul for a foreman
const MINE = 3; // how many men a visitor counts for on a line. One alone would take a quarter of an hour to the stake
const HOLDS = things.filter((q) => q.kind === "hold" || q.kind === "haul").map((q) => q.id); // what works for as long as a hand is on it
const DAMP = 0.05; // the water in the cylinders that does no harm

export class Driver {
  // By itself she lies at her work with steam up. cold is how a visitor finds her in the morning:
  // out at her mooring, with no fire and nobody aboard.
  constructor({ done = 0, slung = 0, cold = false } = {}) {
    this.boiler = new UprightBoiler();
    this.engine = new HoistingEngine();
    this.ctl = { damper: 1, door: 0, feed: 0, wheel: 0, whistle: 0, main: 1, cocks: 0, throttle: 0.3, friction: 0, dogs: 1, pitch: 0, fast: 1 };
    // A line has its turns on the bitts, 1, or runs, 0. With turns on all four of them she is fast. gang is what
    // the men of a foreman do with it meanwhile: 1 to haul, -1 to let it run, and 0 for neither.
    this.gang = {};
    for (const id of LINES) { this.ctl[id] = 1; this.ctl[tug(id)] = this.gang[id] = 0; }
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
    this.snubs = false;
    this.ctl.fast = 1;
    this.belay();
  }
  // Turns on all the bitts.
  belay() {
    this.halt();
    for (const id of LINES) this.ctl[id] = 1;
    if (!this.ctl.fast) this.fasten();
  }
  // Nobody hauls any more.
  halt() { for (const id of LINES) this.gang[id] = this.ctl[tug(id)] = 0; }
  // All four hold her now, and she settles in them.
  fasten() {
    this.halt();
    this.ctl.fast = 1;
    this.snubs = true;
    this.hold = { x: this.x + 0.5 * this.vx, y: this.y + 0.5 * this.vy, a: 0.3 * this.a };
    const [bx, by] = boom.berth;
    if (this.atBoom) Object.assign(this.hold, { x: clamp(this.hold.x, bx - 5, bx + 5), y: 0.5 * (this.hold.y + by) });
    // Close to the stake she comes in by the last two yards as the lines draw tight, and nearly over it.
    const [e, n] = this.miss;
    if (this.slung && !this.pile && hypot(e, n) < REACH) {
      const { a } = this.hold, [x, y] = abroad({ x: 0, y: 0, a }, [scow.leads, 0]), [u, v] = this.leads;
      this.hold = { x: u + 0.9 * e - x, y: v + 0.9 * n - y, a };
    }
    this.tell("fast");
    return true;
  }
  // Out of the lines that hold her, or why not.
  loosen() {
    const { pile: q } = this;
    if (q && !q.passed && !q.split) return "pileIn";
    if (!this.hung) return "hammerLow";
    this.ctl.fast = 0;
    this.pile = null;
    this.tell("loose");
    return true;
  }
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
    // The foreman has all four done at a word. Whoever is alone puts the turns on one line, or takes them off.
    if (id === "fast") {
      if (ctl.fast) return this.loosen();
      this.belay();
      return true;
    }
    if (LINES.includes(id)) {
      if (ctl.fast) { const no = this.loosen(); if (no !== true) return no; }
      ctl[id] = ctl[id] ? 0 : 1;
      if (LINES.every((q) => ctl[q])) this.fasten();
      else this.tell(ctl[id] ? "turns" : "slack", id);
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
  bars(id) { return this.wrecked ? "wrecked" : id === "pitch" ? this.barred : this.ctl.fast && LINES.some((q) => id === tug(q)) ? "madeFast" : null; }
  // How many haul on a line. The two hands share those that the foreman names, and he lends a hand
  // himself. Whoever has hold of a line comes on top.
  men(id) { const { ctl, crew, gang } = this; return (gang[id] > 0 ? (HANDS + crew.lines) / LINES.filter((q) => gang[q] > 0).length : 0) + MINE * ctl[tug(id)]; }
  // What becomes of a line: 1 while it is hauled, -1 while it runs, and 0 while it holds.
  goes(id) { const { ctl, gang } = this; return ctl[tug(id)] ? 1 : gang[id] || (ctl[id] ? 0 : -1); }
  get hauling() { return !this.ctl.fast && LINES.some((id) => this.men(id)); }
  // Whether she is made fast so that the hands bring the leads over the stake, and whether she lies still there.
  get bound() { const { hold: h, stake: q } = this, [x, y] = abroad(h, [scow.leads, 0]); return !!this.ctl.fast && !!q && hypot(q.x - x, q.y - y) < 0.8 * NEAR; }
  get rests() { const { hold: h } = this; return !!this.ctl.fast && this.moor.pace < 0.06 && hypot(h.x - this.x, h.y - this.y) < 0.1; }
  // The share of its pace at which the engine turns the winch.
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
    const load = this.swing(dt) + this.pitching(dt);
    this.haul(dt);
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
        // And there she stays, or she would lean on it.
        Object.assign(this.hold, { x: this.x, y: this.y, a: this.a });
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
  // The four lines, and what they do to her. No steam has any part in it.
  haul(dt) {
    const { ctl, moor, hold } = this, long = {};
    // Made fast, she takes in and pays out until she lies where she has to, with all four taut.
    // Before that they snub her: a line that pulls hard slips round the bitts, and that takes the way off her.
    if (ctl.fast && this.snubs && moor.pace < 0.1) { this.snubs = false; if (!this.bound) Object.assign(hold, { x: this.x, y: this.y }); }
    // Each of the hands goes where a line has to come in.
    let short = 0;
    if (ctl.fast) for (const id of LINES) { const q = moor.lines[id]; if (!this.snubs) long[id] = moor.want(id, hold); if (this.snubs ? q.slack > 0 : q.out - long[id] > 0.02) short++; }
    const each = (HANDS + this.crew.lines) / max(1, short);
    const work = (id, q, dt) => {
      if (ctl.fast && this.snubs) return snubbing(q, each, dt);
      if (ctl.fast) return trimming(q, long[id], each, dt);
      if (q.pull > SLIPS && !q.slips) this.tell("slips", id);
      q.slips = q.pull > (q.slips ? 0.7 : 1) * SLIPS;
      return working(ctl[tug(id)] || this.goes(id), q, this.men(id), dt);
    };
    // The tide sets a little along the shore, and turns.
    const met = moor.step(dt, work, 0.06 * Math.sin(this.time / 70), this.stood);
    if (met) this.tell("bump", met);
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
      const busy = this.driving || !h.held || this.load > 0 || ctl.pitch, damp = engine.wet > DAMP;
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
    if (crew.lines) this.warp();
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
  // What to do with every line on the way that course() gives, or fast, when it is time to stop her. late is
  // how many seconds go by until it is done, while she goes on. A line that is in the way of where she has
  // to go is let run, and one that gets shorter on that way is hauled in. She turns by it as well, to head east.
  orders(way, late) {
    const boomed = way.at === "boom", { moor, x, y, vx, vy } = this, [a, b] = boomed ? [way.to[0], way.to[1] + 0.5] : way.to, [e, n] = this.miss, v = hypot(vx, vy);
    const near = boomed ? 1 : REACH - 0.15, then = (t) => hypot(...(boomed ? [(a - x - t * vx) / 4, (b - y - t * vy) / 1.2] : [e - t * vx, n - t * vy]));
    const last = way.to[0] === way.berth[0] && way.to[1] === way.berth[1], T = late + CHECKS, left = [a - x - T * vx, b - y - T * vy], far = hypot(...left), k = min(1, AHEAD / (far || 1));
    const to = { x: x + k * left[0], y: y + k * left[1], a: 0 }, most = min(far, AHEAD), over = last && far < 0.5 && v > 0.1, should = {}, more = {};
    for (const id of LINES) {
      more[id] = moor.leads(id, to) - moor.lines[id].long;
      const now = this.goes(id);
      should[id] = over ? min(0, now) : more[id] < -(now > 0 ? 0.03 : 0.1) * most ? 1 : more[id] > (now < 0 ? -0.06 : 0.02) * most ? -1 : now < 0 ? -1 : 0;
    }
    // One that hardly shortens waits for the other, or she turns.
    const best = min(...Object.values(more));
    for (const id of LINES) if (should[id] > 0 && more[id] > best * (this.goes(id) > 0 ? 0.2 : 0.35)) should[id] = 0;
    return { should, more, over, last, wrong: left[0] * vx + left[1] * vy < 0, fast: (!boomed || this.atBoom) && v < 0.6 && then(0.3 * late) < near && then(late) < near };
  }
  // What the foreman does with the lines and the piles.
  warp() {
    const { ctl, pile: q } = this, stop = () => this.halt();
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
      if (ctl.fast ? this.atBoom : this.orders(way, 0.5).fast) {
        stop();
        if (!ctl.fast) this.act("fast");
        else if (this.moor.pace < 0.1 && way.wants) this.act("take");
        return;
      }
    } else if (ctl.fast ? this.bound : this.orders(way, 0.5).fast) {
      stop();
      if (!ctl.fast) return void this.act("fast");
      // One who has been left to it with a pile in the leads that is done lets go of that first.
      if (!q) { ctl.pitch = +(this.engine.turns > 0.4 && this.rests && !this.barred); return; }
    }
    if (ctl.fast) { if (this.act("fast") !== true) stop(); return; }
    Object.assign(this.gang, this.orders(way, 0.5).should);
    for (const id of LINES) ctl[id] = +(this.gang[id] >= 0);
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
