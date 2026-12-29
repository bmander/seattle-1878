import { clamp } from "../maths.js";
import { psi } from "../mill/millEngine.js";
import { foot } from "../mill/millPlan.js";
import { DRUM, HoistingEngine, UP, UprightBoiler } from "./driverEngine.js";
import { BED, boom, deck, each, hammer, inHull, mooring, pile, resistance, scow, stakes, stations } from "./driverPlan.js";
// The pile driver at work: the scow at the end of its lines, the piles alongside, the hammer in
// the leads and the ground that a pile goes into. No drawing, no sound, no money and no date.
// What happens is told through take(). The crew does whatever nobody has taken from it.
const { abs, hypot, max, min, sign } = Math;
const G = 9.81, WEIGHT = hammer.mass * G;
const LOOSE = 0.78; // the hammer drags its line and the drum behind it, and falls that much slower
const SPRING = 0.004; // metres that a pile gives under a blow and takes back
export const ROOM = 4; // piles that hang beside the scow
const HAULS = ["ahead", "astern", "port", "starboard"];
// What a pile has to show: the rule of Major Sanders, printed in 1851, and what a contract would add.
// A safe load is the weight of the hammer times its fall, over eight times the last set.
export const rule = { tons: 20, fall: 9 * foot, deep: 10 * foot };
export const bears = (fall, set) => (hammer.pounds * fall) / (8 * max(set, 0.0005)) / 2000;
const NEAR = 0.45; // metres to which the leads have to stand over the stake
const REACH = 1.15; // metres from the stake at which the hands still bring her over it
const JAM = 1.8; // seconds that the line bears it when the hammer hangs against the block and the engine pulls on
const FALL = 3.2; // metres that the engineer gives the hammer

const HOLDS = ["whistle", "wheel", "friction", "pitch", ...HAULS]; // what works for as long as a hand is on it
const DAMP = 0.05; // the water in the cylinders that does no harm

export class Driver {
  // By itself she lies at her work with steam up. cold is how a visitor finds her in the morning:
  // out at her mooring, with no fire and nobody aboard.
  constructor({ done = 0, slung = 0, cold = false } = {}) {
    this.boiler = new UprightBoiler();
    this.engine = new HoistingEngine();
    this.ctl = { damper: 1, door: 0, feed: 0, wheel: 0, whistle: 0, main: 1, cocks: 0, throttle: 0.3, friction: 0, dogs: 1, pitch: 0, ahead: 0, astern: 0, port: 0, starboard: 0, fast: 1 };
    this.crew = Object.fromEntries(stations.map(({ id }) => [id, true]));
    this.water = -55.6; // the sea, and where the bed is, are set from without
    this.bed = () => BED;
    this.done = done; // piles that stand, and the next one is stakes[done]
    this.slung = slung;
    this.banded = false; // whether the next one alongside has its ring
    this.pile = null; // the one in the leads
    this.hammer = { z: hammer.dogs, v: 0, held: true, top: hammer.dogs, jam: 0 };
    this.load = 0; // seconds until the pile that is being taken on hangs alongside
    this.wrecked = null;
    this.rush = false; // whether the hours fly while steam comes up
    this.thrown = this.time = 0; // shovelfuls of coal, and seconds
    this.news = [];
    this.wait = 0;
    this.berth();
    if (!cold) return;
    this.boiler.cool();
    this.engine.cool();
    Object.assign(this.ctl, { damper: 0, main: 0, throttle: 0 });
    for (const id in this.crew) this.crew[id] = false;
    this.lie(...mooring);
  }
  lie(x, y) {
    Object.assign(this, { x, y, vx: 0, vy: 0, anchor: [x, y] });
    this.ctl.fast = 1;
  }
  // At its lines before the next stake, or, once all of them are driven, beside the boom.
  berth() {
    const q = stakes[this.done];
    this.lie(...(q ? [q.x - scow.leads, q.y] : boom.berth));
  }
  // What a page keeps for a visitor who is soon back: the steam, and where she lies.
  get kept() {
    const { x, y, boiler: { t, mass, fire, raising }, engine: { wet, cups }, ctl: { damper, main, cocks }, crew } = this;
    return { x, y, t, mass, fire: { ...fire }, raising, wet, cups: [...cups], damper, main, cocks, crew: { ...crew } };
  }
  recall({ x, y, t, mass, fire = {}, raising, wet, cups = [], damper, main, cocks, crew }) {
    if (cups.length !== 3 || ![x, y, t, mass, wet, ...cups, ...Object.values(fire).map(Number)].every(Number.isFinite) || this.within(x, y, 1)) return;
    this.lie(x, y);
    Object.assign(this.boiler, { t, mass, fire: { ...this.boiler.fire, ...fire }, raising: !!raising });
    Object.assign(this.engine, { wet, cups: [...cups] });
    Object.assign(this.ctl, { damper: +!!damper, main: +!!main, cocks: +!!cocks });
    for (const id in this.crew) this.crew[id] = !!crew?.[id];
  }
  tell(what, detail) { this.news.push([what, detail]); }
  take() { return this.news.splice(0); }
  get stake() { return stakes[this.done] ?? null; }
  get over() { return this.done >= stakes.length; }
  // How far the leads stand from the stake, east and north.
  get miss() { const q = this.stake; return q ? [q.x - this.x - scow.leads, q.y - this.y] : [0, 0]; }
  get onStake() { return !!this.stake && hypot(...this.miss) < NEAR; }
  get atBoom() { return abs(this.x - boom.berth[0]) < 5 && abs(this.y - boom.berth[1]) < 1.3; }
  get deck() { return this.water + scow.high; }
  get hung() { return this.hammer.held; }
  // The head of the pile in the leads over the deck.
  get head() { const { pile: q } = this; return q?.stands ? this.ground + pile.long - q.d - this.deck : null; }
  // Where the hammer comes to rest, on the ring if there is one, and whether it is high enough to put that on.
  get seat() { const { pile: q } = this; return q?.stands ? this.head + (q.ring ? 0.04 : 0) : 0.2; }
  get clear() { return this.hammer.z >= this.head + 0.35; }
  get ground() { const q = this.pile ?? {}; return this.bed(q.x ?? this.x + scow.leads, q.y ?? this.y); }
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
        this.anchor = [this.x + 0.5 * this.vx, this.y + 0.5 * this.vy];
        // Close to the stake the hands haul her in by the last yard, and nearly over it.
        const [e, n] = this.miss;
        if (this.slung && !q && hypot(e, n) < REACH) this.anchor = [this.x + 0.8 * e, this.y + 0.8 * n];
        this.tell("fast");
        return true;
      }
      if (q && !q.passed && !q.split) return "pileIn";
      if (!this.hung) return "hammerLow";
      ctl.fast = 0;
      this.pile = null;
      this.tell("loose");
      return true;
    }
    if (id === "take") {
      if (!this.atBoom) return "noBoom";
      if (hypot(this.vx, this.vy) > 0.15) return "underWay";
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
  bars(id) { return this.wrecked ? "wrecked" : id === "pitch" ? this.barred : HAULS.includes(id) && this.ctl.fast ? "madeFast" : null; }
  get hauling() { return HAULS.some((id) => this.ctl[id]); }
  // The share of its pace at which the engine can haul on the winch heads.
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
      this.tell("passed", q);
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
        const { i, x, y } = this.stake;
        // It stands where the leads are, and not where the stake is.
        this.pile = { i, x: this.x + scow.leads, y: this.y, aim: [x, y], up: 0, d: 0, stands: false, ring: this.banded, blows: 0, hurt: 0, good: 0, set: null, fall: 0, passed: false, split: false };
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
  // Four lines go out from the corners of the scow, and two winch heads haul on them.
  haul(dt) {
    const { ctl } = this;
    if (ctl.fast) {
      const [a, b] = this.anchor;
      this.vx += (2.2 * (a - this.x) - 2.6 * this.vx) * dt;
      this.vy += (2.2 * (b - this.y) - 2.6 * this.vy) * dt;
      return this.move(dt);
    }
    const steam = this.pulls, force = 0.035 + 0.12 * steam;
    const e = ctl.ahead - ctl.astern, n = ctl.port - ctl.starboard, way = max(1, hypot(e, n));
    // The tide sets a little along the shore, and turns.
    const set = 0.022 * Math.sin(this.time / 70);
    this.vx += ((force * e) / way - 0.19 * this.vx) * dt;
    this.vy += ((force * n) / way - 0.19 * (this.vy - set)) * dt;
    this.move(dt);
    return e || n ? 2600 * steam : 0;
  }
  // The scow goes on unless something stands there. With the pile just driven still between the leads it
  // can only go where it comes away from that, which is astern.
  move(dt) {
    for (const [axis, v] of [["x", "vx"], ["y", "vy"]]) {
      const to = this[axis] + this[v] * dt, at = this.within(...(axis === "x" ? [to, this.y] : [this.x, to]));
      if (!at || at < this.within(this.x, this.y)) { this[axis] = to; continue; }
      if (abs(this[v]) > 0.12) this.tell("bump", abs(this[v]));
      this[v] *= -0.2;
      this.anchor = [this.x, this.y];
    }
    return 0;
  }
  // How far the scow at (x, y) would reach into what stands there, in metres, all of it together.
  within(x, y, spare = +!!this.pile?.passed) {
    let deep = max(0, x + scow.long / 2 + 0.4 - deck.x[0]) + max(0, y + scow.wide / 2 - 3) + max(0, boom.berth[1] - 0.2 - y) + max(0, -456 - x);
    // One that has passed and stands in the leads is not in the way.
    for (let i = this.done - 1 - spare; i >= 0; i--) deep += inHull(stakes[i].x, stakes[i].y, x, y, pile.butt);
    return deep;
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
  // Why nobody can let the hours go by just now, or null. They may while steam comes up.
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
    if (crew.lines) this.warp();
  }
  // Where she goes next: to the boom for so many piles, to the next stake, or nowhere. to is where her
  // middle has to come to by way of what lies between, and berth where that ends. room is how far to
  // the side of its row she may be when she goes in.
  course(most = ROOM, room = 0.2) {
    const { pile: q } = this, wants = !this.over && (this.atBoom ? this.slung < min(most, stakes.length - this.done) : !this.slung);
    if (this.over && !q) return null;
    const at = wants || this.over ? "boom" : "stake", berth = at === "boom" ? boom.berth : [this.stake.x - scow.leads, this.stake.y];
    let to = berth;
    // Into the row from its open end.
    if (at === "stake" && abs(this.y - berth[1]) >= room) to = [min(berth[0], stakes[max(0, this.done - 1)].x - scow.leads) - 1.2, berth[1]];
    // Not across the piles of this row, but round them.
    if (at === "stake" && this.done % each && this.x > to[0] + 0.6 && abs(this.y - berth[1]) >= room) to = [to[0], this.y];
    // Back out of the leads before going to the side.
    const last = stakes[this.done - 1];
    if (last && this.x >= last.x - scow.leads - 0.8 && abs(this.y - last.y) <= 0.7 && hypot(berth[0] - this.x, berth[1] - this.y) > 0.3) to = [last.x - scow.leads - 1.4, this.y];
    return { at, to, berth, wants, off: hypot(berth[0] - this.x, berth[1] - this.y) };
  }
  // How to pull so as to come to rest there: ahead and to port, each from -1 to 1.
  helm([x, y]) {
    const steer = (left, v) => { const want = sign(left) * min(0.55, Math.sqrt(0.16 * abs(left))); return abs(left) < 0.08 && abs(v) < 0.06 ? 0 : clamp((want - v) * 9, -1, 1); };
    return [steer(x - this.x, this.vx), steer(y - this.y, this.vy)];
  }
  // What the foreman does with the lines and the piles.
  warp() {
    const { ctl, pile: q } = this, stop = () => { for (const id of HAULS) ctl[id] = 0; };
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
        else if (hypot(this.vx, this.vy) < 0.1 && way.wants) this.act("take");
        return;
      }
    } else if (way.off < 0.16 && hypot(this.vx, this.vy) < 0.12) {
      stop();
      if (!ctl.fast) return void this.act("fast");
      // One who has been left to it with a pile in the leads that is done lets go of that first.
      if (!q) { ctl.pitch = +(this.engine.turns > 0.4 && !this.barred); return; }
    }
    if (ctl.fast) { if (this.act("fast") !== true) stop(); return; }
    const [e, n] = this.helm(way.to);
    Object.assign(ctl, { ahead: max(0, e), astern: max(0, -e), port: max(0, n), starboard: max(0, -n) });
  }
  // All that a visitor held or took goes back to the crew.
  secure() {
    for (const { id } of stations) this.crew[id] = true;
    this.ctl.damper = 1;
    this.stow();
  }
  // Nothing is left in anybody's hands, and nothing hangs loose.
  stow() {
    for (const id of HOLDS) this.ctl[id] = 0;
    if (this.wrecked) this.mend();
    // Nobody leaves a ton of iron hanging on a lever.
    const { hammer: h, pile: q } = this;
    if (!h.held) Object.assign(h, { v: 0, jam: 0 }, q?.settled ? { z: this.seat } : { z: hammer.dogs, held: true });
    h.top = h.z;
    this.ctl.dogs = +h.held;
  }
}
