import { clamp } from "../maths.js";
// A cable car and its trailer as a working machine: the rope that always runs, the
// grip, the brakes and the hill. No drawing and no sound here, so the tests can work
// one from end to end. SI units. v and s count along the route, whichever way the car
// looks. The rope of its track always runs the way that it looks.
//
// The Seattle lines had single-jaw side grips, worked by a lever on a quadrant. Weights,
// forces and the brakes are estimates after common practice of about 1890, and so is the
// speed of the rope where the record of the line calls it guessed. docs/research/street-railways.md has what the sources say.
const { abs, exp, max, min, sign, sqrt } = Math;
const g = 9.81;
const STEP = 1 / 120;
export const MPH = 2.23694, YARD = 0.9144;

// Marks on the quadrant of the grip lever. Under OPEN the jaws let the rope fall. Up to
// BITE it lies in them and runs free. From there on they press.
export const OPEN = 0.08, BITE = 0.3;
const FREE = 0.2;
const HOLD = 0.5; // hold of new dies with the lever home, as a share of the weight of the train
const RUB = 0.85; // of that, while the rope slips through
const RAIL = 0.17; // wheel on a street rail
const WOOD = 0.4, PRESS = 0.92; // blocks of pine on iron, and how much of the car they can carry
const COAST = 14, DIVE = 12, REACH = 30; // metres without a rope at a let-go point and before the end, and of rope in reach behind them
const SCORCH = 330, MELT = 400; // degrees over the air: the dies cut the rope, and they are gone
const THROW = 3.4, JOLT = 2.3; // m/s2 at which people fall as she starts. Braking they are ready for, and bear BRACED times as much
const BRACED = 1.8;

export const wrecks = {
  thrown: ["Everybody is on the floor", "The car jerked so hard that it threw the passengers off their seats, and one off the step. Bring the lever back a little at a time, and let the rope slip while she gathers way."],
  burnt: ["The grip is burnt out", "The rope slipped through a slack grip until the dies ran red and lost their edge. Take a full hold as soon as she is up to the speed of the rope, or let go altogether."],
  letgo: ["The grip is torn out", "She still held the rope where it leaves the slot, and the grip ran against the iron. At a let-go point the lever has to be right forward, and she coasts over."],
  strand: ["Caught in the rope", "A broken strand had wound itself round the grip, and the rope dragged the car on until something stopped it. Only the power house can stop a rope. Have the conductor signal as soon as the lever does not let go."],
  away: ["Run away", "With no hold on the rope she got away down the hill faster than the brakes could bear. Go down with a full hold. The rope is the best brake that she has. If you lose it, all brakes at once, before she gathers speed."],
  curve: ["Off in the curve", "She came round the corner much too fast and left the rails. So it went on Front Street on 12 May 1889, when a grip came off the rope on the hill, and people were thrown from the car in the curve. One was killed."],
  hit: ["A collision", "She ran into what stood ahead on the track. Let go of the rope a long way out, and have the brakes on before you need them."],
};

// Whoever drags a lever with the hand draws it back toward the eye.
export const controls = (spec) => [
  { id: "grip", name: "Grip lever", keys: ["↑", "↓"], kind: "slide", drag: [0, 1], range: [0, 1], rate: 0.45, does: "Right forward the jaws are open and the rope falls out. A little back they hold it loosely. Farther back they squeeze it, and the rope takes the car along." },
  { id: "wheel", name: "Wheel brake", keys: ["B", "V"], kind: "slide", drag: [0, 1], range: [0, 1], rate: 0.9, does: "Presses iron shoes on the wheels of this car. B puts it on, V takes it off." },
  { id: "track", name: "Track brake", keys: ["→", "←"], kind: "slide", drag: [0, 1], range: [0, 1], rate: 0.9, does: "Presses blocks of pine on the rails, for the steep hills. The blocks smoke and lose their hold if you drag them for long." },
  ...(spec.cable?.slot_brake ? [{ id: "slot", name: "Slot brake", keys: ["K"], kind: "press", does: "Drives an iron wedge into the slot. It stops her at once, and stays there. For the last need only." }] : []),
  { id: "gong", name: "Gong", keys: ["Space"], kind: "press", does: "One stroke. Two before you start, and at every crossing." },
  { id: "rear", name: "Conductor’s brake", keys: ["1"], kind: "switch", does: "One pull on the bell cord and the conductor winds on the brake behind. Two, and it comes off." },
  { id: "lamp", name: "Headlamp", keys: ["X"], kind: "switch", apart: true, does: "Oil lamp on the dash." },
  { id: "hook", name: "Lift the rope", keys: ["T"], kind: "press", apart: true, does: "The conductor lifts the rope into the open jaws with a hook. Only at a stand." },
  { id: "push", name: "Push her", keys: ["P"], kind: "press", apart: true, does: "The crew and some passengers put their shoulders to her, where she stands without a rope. On a climb a team of horses helps them." },
  { id: "halt", name: "Stop the rope", keys: ["2"], kind: "switch", apart: true, does: "The conductor signals the power house. It takes a quarter of a minute, and stops every car on this rope." },
  ...(spec.line?.loop ? [] : [{ id: "turn", name: "Turn round", keys: ["R"], kind: "press", apart: true, does: turns(spec) === "table" ? "At the end of the line. The crew walks the car round on the turntable." : "At the end of the line. You go to the levers of the other end." }]),
  { id: "manual", name: "Rule book", keys: ["U"], kind: "press", head: true, does: "Lies on the bench beside you." },
  { id: "leave", name: "Step down", keys: ["E"], kind: "press", apart: true, head: true, does: "Only at a stand." },
];
export const turns = (spec) => (/table/i.test(spec.cable?.turn ?? "table") ? "table" : "ends");

export function words(car, control, value) {
  if (control.id === "grip") return value < OPEN ? "open" : value < BITE ? (car.caught ? "loose" : "empty") : !car.caught ? "empty" : `${Math.round(((value - BITE) / (1 - BITE)) * 100)}%`;
  return value < 0.01 ? "off" : Math.round(value * 100) + "%";
}

const fresh = () => ({ grip: 0, wheel: 1, track: 1, rear: true, halt: false, lamp: true });

export class CableCar {
  constructor(spec, route) {
    this.spec = spec;
    this.route = route;
    const own = spec.cable ?? {};
    this.strokes = 0; // of the gong, for the foot that one sees
    this.cars = spec.cars.map((c, i) => ({ long: c.long, gap: i ? spec.cars[i - 1].gap ?? 0.7 : 0, mass: c.mass ?? weigh(c) }));
    let back = 0;
    for (const c of this.cars) {
      back += c.gap;
      c.back = back + c.long / 2; // from the front coupler to its middle
      back += c.long;
    }
    this.length = back;
    this.mass = this.cars.reduce((sum, c) => sum + c.mass, 0);
    // The grip hangs in the middle of a grip car, and under the open end of the others.
    const [head] = spec.cars;
    this.gripBack = head.long / 2 - (head.open ? head.long / 2 - head.open * 0.55 : 0);
    // Stretches of the route without a rope to hold.
    this.gaps = (own.let_go ?? []).map(([x, y, long = COAST]) => {
      const { s, off } = route.nearest(x, y);
      return off < 40 && { from: s - long / 2, to: s + long / 2 };
    }).filter(Boolean).sort((a, b) => a.from - b.from);
    // One rope after another as one goes out, each with its own speed and the metres where it ends.
    this.ropes = (own.speeds ?? [[null, own.speed ?? 4]]).map(([at, speed]) => ({ to: at ? route.nearest(...at).s : Infinity, speed }));
    this.bounds = route.loop ? [-Infinity, Infinity] : [0, route.length];
    this.place(route.loop ? 0 : this.length + 1, 1);
  }
  place(s, way = 1) {
    this.ctl = fresh();
    Object.assign(this, {
      s, way, v: 0, turning: 1, caught: false, locked: false, bite: 0, heat: 0, wear: 0.1, fray: 0, strand: false,
      wood: 0, rear: 1, chocks: true, hooking: 0, pushing: 0, freeing: 0, wedged: false, wrecked: null,
      slide: 0, jerk: 0, jolted: 0, lean: 0, still: true, travelled: 0, clock: 0, left: 0, events: [], hand: null,
    });
    return this;
  }
  say(type, detail) { if (this.events.length < 200) this.events.push([type, detail]); }
  take() { const { events } = this; this.events = []; return events; }

  get gripAt() { return this.s - this.way * this.gripBack; }
  // The rope under the grip: how fast it runs when it runs, and how fast it runs now.
  get speed() {
    const { route, gripAt } = this, s = route.loop ? route.wrap(gripAt) : gripAt;
    return this.ropes.find((r) => s <= r.to)?.speed ?? this.ropes.at(-1).speed;
  }
  get rope() { return this.speed * this.turning; }
  get slip() { return this.rope * this.way - this.v; }
  get slipping() { return this.caught && !this.locked && this.bite > BITE + 0.02 && abs(this.slip) > 0.05; }
  get moving() { return abs(this.v) > 0.01; }
  get busy() { return !this.still || this.ctl.halt || this.turning < 1 || !this.wrecked && (this.hooking > 0 || this.pushing > 0 || this.freeing > 0 || this.caught && this.bite > BITE); }
  // Middle of each car, the front one first.
  places() { return this.cars.map((c) => this.s - this.way * c.back); }
  // Rise per metre the way that she looks.
  get climb() { return this.route.grade(this.s - this.way * this.length / 2, max(4, this.length / 2)) * this.way; }

  // Metres from the grip to the next place without a rope the way that she looks, and how
  // long that is. Under 0 the grip is in it. The end of the line is such a place too.
  nextGap() {
    const { route, way, gripAt } = this;
    let best = { far: Infinity, long: 0, end: false };
    for (const { from, to } of this.gaps) {
      let far = way > 0 ? from - gripAt : gripAt - to;
      const long = to - from;
      if (route.loop) far -= Math.floor((far + long) / route.length) * route.length;
      if (far > -long && far < best.far) best = { far, long, end: false };
    }
    if (!route.loop) {
      const far = (way > 0 ? route.length - gripAt : gripAt) - DIVE;
      if (far < best.far) best = { far, long: Infinity, end: true };
    }
    return best;
  }
  // Whether the rope runs high enough here for the jaws to take it.
  inReach() {
    const { route, way, gripAt } = this;
    if (this.nextGap().far <= 0) return false;
    if (!route.loop && (way > 0 ? gripAt : route.length - gripAt) < REACH + this.length) return true;
    return this.gaps.some(({ from, to }) => {
      let past = way > 0 ? gripAt - to : from - gripAt;
      if (route.loop) past -= Math.floor(past / route.length) * route.length;
      return past >= 0 && past < REACH;
    });
  }

  // What a hand does once. Answers with a line of the crew, or "".
  work(id) {
    const { ctl } = this, stands = abs(this.v) < 0.3;
    if (id === "gong") return this.strokes++, this.say("gong"), "";
    if (id === "turn") return this.reverse() ?? (turns(this.spec) === "table" ? "The crew walks her round on the table and shoves her off to the rope." : "You take the levers of the other end.");
    if (id === "slot") {
      if (!this.wedged) this.say("slot");
      this.wedged = true;
      return "The wedge is in the slot. It has to be cut out.";
    }
    if (id === "hook") {
      if (this.caught) return "The rope is in the jaws.";
      if (!stands) return "Only at a stand.";
      if (this.nextGap().far <= 0) return "There is no rope to lift here. She has to be pushed. (P)";
      if (ctl.grip >= OPEN) return "Open the jaws first. Lever right forward. (↓)";
      this.hooking ||= 4;
      return "The conductor fishes for the rope with the hook.";
    }
    if (id === "push") {
      if (abs(this.v) > 1) return "She is moving well enough.";
      this.pushing = 12;
      return this.climb > 0.05 ? "They hitch a team of horses to her. Take the brakes off." : "All hands to her. Take the brakes off.";
    }
    return "";
  }

  // Leave her alone: lever forward, all brakes on, and blocks under the wheels once she stands.
  secure() {
    Object.assign(this.ctl, { grip: 0, wheel: 1, track: 1, rear: true, halt: false });
    this.pushing = this.hooking = 0;
    this.chocks = true;
  }
  // What the crew does at the end of the line. Tells why, if it cannot.
  reverse() {
    if (this.route.loop) return "The line runs round. There is no need to turn.";
    if (this.wrecked) return "Not in this state.";
    if (abs(this.v) > 0.05) return "Bring her to a stand first.";
    const left = this.way > 0 ? this.route.length - this.s : this.s;
    if (left > 25) return "Only at the end of the line.";
    if (this.caught && this.ctl.grip >= OPEN) return "Let go of the rope first. (↓)";
    this.s -= this.way * this.length;
    this.way = -this.way;
    this.caught = this.locked = false;
    this.hand = null;
    this.ctl = { ...fresh(), lamp: this.ctl.lamp };
    this.chocks = true;
    this.say("turn");
    return undefined;
  }

  step(dt) {
    this.left += min(dt, 0.25);
    while (this.left >= STEP) {
      this.left -= STEP;
      this.tick(STEP);
    }
  }
  tick(dt) {
    this.clock += dt;
    this.house(dt);
    this.jaws(dt);
    this.run(dt);
  }

  // The power house stops the rope when it gets the signal, and starts it again.
  house(dt) {
    const { ctl } = this;
    if (ctl.halt !== this.asked) this.waiting = ctl.halt ? 9 : 5;
    this.asked = ctl.halt;
    this.waiting = max(0, (this.waiting ?? 0) - dt);
    if (!this.waiting) this.turning = clamp(this.turning + (ctl.halt ? -0.15 : 0.1) * dt);
    if (this.strand && !this.turning) {
      this.freeing += dt;
      if (this.freeing > 8) {
        this.strand = false;
        this.freeing = this.fray = 0;
        this.say("say", "The strand is cut away and the grip is clear. The rope can start again. (2)");
      }
    }
  }

  jaws(dt) {
    const { ctl } = this;
    // The lever moves faster than the jaws. Its rods and springs give.
    const to = this.strand ? max(ctl.grip, 0.75) : ctl.grip;
    this.bite += (to - this.bite) * (1 - exp(-dt * 9));
    const gap = this.nextGap();
    if (this.caught && this.bite < OPEN) {
      this.caught = this.locked = false;
      this.say("drop");
    }
    if (this.caught && gap.far <= 0) {
      if (this.strand) this.fail("strand");
      else if (this.bite > BITE || !gap.end) this.fail("letgo");
      this.caught = this.locked = false;
    }
    if (this.hooking > 0) {
      this.hooking = abs(this.v) > 0.3 || ctl.grip >= OPEN ? 0 : max(0, this.hooking - dt);
      if (!this.hooking && abs(this.v) <= 0.3 && ctl.grip < OPEN) {
        this.lifted = true;
        this.say("say", "The rope is up. Bring the lever back a little, and keep it. (↑)");
      }
    }
    if (abs(this.v) > 0.4) this.lifted = false;
    // The jaws close under a rope that is high enough.
    if (this.bite < OPEN) this.open = true;
    else if (!this.caught && this.open && !this.wrecked) {
      this.open = false;
      if (gap.far > 0 && (this.lifted || this.inReach())) {
        this.caught = true;
        this.lifted = false;
        this.say("take");
      } else if (ctl.grip > OPEN) this.say("miss");
    }
  }
  // The most that the grip can pull before the rope slips, in newtons.
  hold(bite = this.bite) {
    if (!this.caught || bite <= BITE) return 0;
    return HOLD * this.mass * g * ((bite - BITE) / (1 - BITE)) ** 1.7 * (1 - 0.35 * this.wear);
  }
  // Where the lever has to stand for a hold.
  lever(force) {
    return clamp(BITE + (1 - BITE) * (max(0, force) / (HOLD * this.mass * g * (1 - 0.35 * this.wear))) ** (1 / 1.7), BITE, 1);
  }

  hill() {
    let pull = 0;
    for (const { back, mass, long } of this.cars) {
      const rise = this.route.grade(this.s - this.way * back, max(3, long * 0.35));
      pull -= (mass * g * rise) / sqrt(1 + rise * rise);
    }
    return pull;
  }
  // What each brake holds, in newtons. A block that carries the car takes weight off its wheels.
  brakes() {
    const { ctl, cars: [head, ...rest] } = this, W = head.mass * g, char = 1 - 0.55 * clamp((this.wood - 0.5) / 0.7);
    const press = PRESS * ctl.track, behind = rest.reduce((sum, c) => sum + c.mass * g, 0);
    const wheel = min(RAIL, 0.2 * ctl.wheel) * (1 - press) * W, track = WOOD * char * press * W;
    // The conductor has the trailer, or helps with the wheels of the only car.
    const rear = behind ? RAIL * 0.95 * this.rear * behind : max(0, min(RAIL, 0.2 * ctl.wheel + 0.12 * this.rear) * (1 - press) * W - wheel);
    return { wheel, track, rear, sum: wheel + track + rear };
  }

  run(dt) {
    const { ctl, mass: M } = this, { v } = this;
    this.rear += clamp((ctl.rear || this.wrecked ? 1 : 0) - this.rear, -dt / 1.2, dt / 1.8);
    if (this.chocks && !this.hand && (ctl.track < 0.99 || ctl.wheel < 0.99 || !ctl.rear)) this.chocks = false;
    const bend = abs(this.route.curve(this.s - this.way * this.length / 2));
    const brakes = this.brakes();
    let resist = brakes.sum + M * g * (0.008 + 0.005 * exp(-abs(v) * 1.6) + 0.4 * bend) + 6 * v * v;
    if (this.wedged) resist += M * g * 0.7;
    if (this.wrecked) resist += M * g * 0.55;
    if (this.chocks && abs(v) < 0.02) resist = Infinity;
    let force = this.hill();
    if (this.pushing > 0) {
      // They leave her only where the rope is in reach again.
      if (abs(v) < 0.05 || this.nextGap().far > 0) this.pushing -= dt;
      // Men are enough on the level. On a climb a team of horses helps them.
      force += this.way * max(0.055 * M * g, -this.hill() * this.way + 0.04 * M * g) * clamp((1.3 - v * this.way) * 2);
    }
    const line = this.rope * this.way, hold = this.wrecked ? 0 : this.hold();
    let pull = 0;
    this.still = false;
    if (this.locked) {
      pull = sign(line) * min(resist, 1e9) - force;
      if (abs(pull) > hold || !hold) this.locked = false;
      else this.v = line;
    }
    if (!this.locked) {
      // At the very speed of the rope the grip pulls against whatever draws the car away from it.
      pull = hold * RUB * sign(line - v || sign(v) * resist - force);
      const all = force + pull;
      if (abs(v) < 0.004 && abs(all) <= resist) {
        this.v = 0;
        this.still = true;
      } else {
        const way = abs(v) < 0.004 ? sign(all) : sign(v);
        let next = v + ((all - way * resist) / M) * dt;
        if (v && sign(next) !== sign(v) && abs(all) <= resist) next = 0;
        // Where the car has come up to the rope, or down to it, the two run on as one.
        if (hold && line !== v && (line - v) * (line - next) <= 0) {
          next = line;
          if (abs(sign(line) * resist - force) <= hold) this.locked = true;
        }
        this.v = next;
      }
    }
    this.pull = pull;
    this.s += this.v * dt;
    this.travelled += abs(this.v) * dt;

    // Whatever slips gets hot. Some of it stays in the dies, the rope carries off the rest.
    const rub = hold && !this.locked ? hold * RUB * abs(line - this.v) : 0;
    this.slide = rub;
    this.heat = max(0, this.heat + dt * ((0.6 * rub) / 2600 - this.heat * (0.012 + 0.02 * (this.caught ? this.turning : 0))));
    this.wear = min(1, this.wear + (dt * rub * (1 + (this.heat / 200) ** 3)) / 2.4e8);
    if (rub && this.heat > SCORCH && !this.wrecked) {
      this.fray += dt / 16;
      if (this.fray > 1 && !this.strand) {
        this.strand = true;
        this.say("strand");
        this.say("say", "A strand has caught in the grip! She will not let go. Signal the power house. (2)");
      }
    }
    if ((this.heat > MELT || this.wear >= 1) && !this.wrecked) this.fail("burnt");
    this.wood = max(0, this.wood + dt * ((brakes.track * abs(this.v)) / 2.2e6 - this.wood * 0.008));

    // What the passengers feel.
    this.jerk += ((this.v - v) / dt - this.jerk) * (1 - exp(-dt * 9));
    if (!this.wrecked) {
      const most = this.jerk * this.v < 0 ? BRACED : 1;
      if (abs(this.jerk) > THROW * most) this.fail("thrown");
      else if (abs(this.jerk) > JOLT * most && this.clock - this.jolted > 2) {
        this.jolted = this.clock;
        this.say("jolt", clamp(abs(this.jerk) / THROW));
      }
    }
    this.lean += (bend * this.v ** 2 - this.lean) * dt * 4;
    if (!this.wrecked && this.lean > 4.6) this.fail("curve");
    if (!this.wrecked && abs(this.v) > max(12, this.speed * 2.6)) this.fail("away");
    this.reachEnds();
  }

  reachEnds() {
    const [low, high] = this.bounds, tail = this.s - this.way * this.length, top = max(this.s, tail), foot = min(this.s, tail);
    const over = top > high ? top - high : foot < low ? foot - low : 0;
    if (!over || this.v && sign(this.v) !== sign(over)) return;
    const hit = abs(this.v);
    this.s -= over;
    if (hit > 0.05) this.say("bump", clamp(hit / 2.5));
    this.v = 0;
    this.locked = false;
    if (hit > 2.2 && !this.wrecked) this.fail(this.strand ? "strand" : "hit");
  }
  fail(why) {
    this.wrecked = why;
    this.locked = false;
    this.jerk = 0;
    this.say("wreck", why);
  }

  // The gripman of a car that nobody rides. Works the same levers. stop is the clear road
  // before the front coupler, in metres.
  crew(dt, { stop = Infinity } = {}) {
    if (this.wrecked) return this.secure();
    const { ctl, way, bounds: [low, high] } = this, M = this.mass, h = (this.hand ??= { calm: 0 });
    const v = this.v * way, gap = this.nextGap(), pull = this.hill() * way; // the hill, forward
    let room = min(stop, way > 0 ? high - this.s : this.s - low) - 0.6;
    // She does not stand where there is no rope, unless it is the end of the line.
    const over = gap.far + gap.long + 1;
    if (!gap.end && room > gap.far - 3 && room < over && gap.far > 2) room = gap.far - 3;
    this.chocks = room < 0.7 && this.still;
    const drag = M * g * 0.01, need = (v * v) / (2 * max(0.05, room));
    // What all the brakes together can do on this hill, and from where they have to begin.
    const front = this.cars[0].mass * g, most = (WOOD * PRESS + RAIL * (1 - PRESS)) * front + RAIL * 0.95 * (M * g - front) - pull + drag;
    // Up a hill she stops by herself. Whoever has begun goes through with it.
    const begin = max(clamp((0.6 * most) / M, 0.15, 0.75), (0.95 * (drag - pull)) / M) * (h.stopping ? 0.5 : 1);
    h.stopping = room < 0.7 || room < 90 && need > begin;
    const ease = (id, to, rate = 1.4) => { ctl[id] += clamp(to - ctl[id], -rate * dt, rate * dt); };
    // Brakes for a force: the wheels first, then the blocks, and the conductor with them.
    const brake = (force) => {
      const { cars: [head] } = this, W = head.mass * g, own = RAIL * W * 0.9, rest = this.mass * g - W;
      const track = clamp((force - own * 0.7 - rest * 0.1) / ((WOOD - RAIL) * PRESS * W));
      ctl.rear = force > own || room < 1.5 && (force > 0 || v < 0.3);
      ease("wheel", force <= 0 ? 0 : clamp(force / own), 3);
      ease("track", force <= 0 ? 0 : track, 3);
    };
    if (h.stopping) {
      // Bring her to a stand there. The rope stays loose in the jaws, unless it ends here.
      ctl.grip = this.caught && !(gap.end && gap.far < 3) ? min(ctl.grip, FREE) : 0;
      if (room < 0.7 && v < 0.1) { ctl.rear = true; ease("wheel", 1, 2); ease("track", 1, 2); }
      else brake(M * min(3, need * 1.06) + pull - drag);
      return;
    }
    if (gap.far < max(1.2, v * 0.6) + 0.6) {
      // No rope here. Lever forward and over it on her way.
      ctl.grip = 0;
      const fast = this.speed * 1.05;
      if (v < 0.9) { this.pushing = max(this.pushing, 1); brake(0); }
      else brake(v > fast ? pull + M * (v - fast) : 0);
      return;
    }
    if (!this.caught) {
      ease("wheel", 1, 3);
      ease("track", v < 0.1 || pull > 0.05 * M * g ? 1 : 0, 3);
      if (this.lifted || this.inReach() && this.open) ctl.grip = FREE;
      else {
        ctl.grip = 0;
        if (abs(v) < 0.2 && this.open && !this.hooking) this.hooking = 4;
        else if (!this.hooking) ctl.track = min(1, ctl.track + dt);
      }
      return;
    }
    // The rope is in the jaws. Let it slip as she gathers way, then hold it hard.
    if (this.locked) {
      brake(0);
      ease("grip", max(0.72, this.lever(abs(pull) + 0.16 * M * g)), 0.6);
      return;
    }
    const slack = this.rope - v, want = sign(slack) * M * 0.8 - pull + drag, turn = want * sign(slack);
    if (turn > 0) {
      ease("grip", this.lever(turn / RUB), 0.8);
      brake(this.hold() * RUB + pull < drag && v < 0.3 ? -pull + drag : 0);
    } else {
      // The hill alone starts her. If she still stands, the brakes come off farther.
      h.calm = v < 0.3 ? h.calm + dt * 0.25 : max(0, h.calm - dt * 0.25);
      ease("grip", FREE, 1);
      brake((pull - drag - M * 0.7) * max(0, 1 - h.calm));
    }
  }

  gauges() {
    const gap = this.nextGap(), slope = this.climb, { heat } = this;
    return [
      ["speed", "Speed, by eye", abs(this.v) < 0.05 ? "standing" : `${abs(this.v * MPH).toFixed(1)} mph${this.v * this.way < 0 ? " back" : ""}`],
      ["rope", "Rope", this.strand ? "caught!" : this.rope < 0.05 ? "stopped" : !this.caught ? "in the slot" : this.locked ? "held" : this.bite > BITE + 0.02 ? "slipping" : "loose"],
      ["dies", "Grip dies", heat < 60 ? (this.wear > 0.75 ? "worn" : "cool") : heat < 180 ? "warm" : heat < SCORCH ? "hot" : "smoking"],
      ["rear", "Brake behind", abs(this.rear - (this.ctl.rear ? 1 : 0)) > 0.05 ? (this.ctl.rear ? "winding on" : "letting off") : this.rear > 0.5 ? "on" : "off"],
      ["grade", "Grade", abs(slope) < 0.008 ? "level" : `1 in ${Math.round(1 / abs(slope))} ${slope > 0 ? "up" : "down"}`],
      ["gap", "Next let-go", gap.far <= 0 ? "here" : gap.far > 900 ? "far off" : `${Math.round(gap.far / YARD / 5) * 5} yds`],
    ];
  }
  advice() {
    if (this.wrecked) return "";
    const { ctl, way } = this, v = this.v * way, gap = this.nextGap(), slope = this.climb, [low, high] = this.bounds;
    const room = way > 0 ? high - this.s : this.s - low, left = way > 0 ? this.route.length - this.s : this.s, end = !this.route.loop && left < 25;
    const far = (m) => `${max(5, Math.round(m / YARD / 5) * 5)} yards`;
    if (this.strand) return ctl.halt ? (this.rope > 0.1 ? "The power house has the signal. Hold on, and all brakes." : "The rope stands. They are cutting the strand away.") : "A strand holds the grip. Have the rope stopped. (2)";
    if (this.wedged) return "The wedge holds her in the slot. This trip is over.";
    if (this.rope < 0.1) return "The rope stands. Signal to have it started. (2)";
    if (this.caught && v > this.speed * 1.1) return "She runs ahead of the rope. Take hold, and it holds her back. (↑)";
    if (v < -0.2) return this.caught ? "She is rolling back! Take hold, or all brakes. (↑ or B, →)" : "She is rolling back! All brakes. (B, →, 1)";
    if (v > this.speed * 1.25) return "She is running away! All brakes at once. (B, →, 1)";
    if (this.caught && gap.far < v * 6 + 4 && v > 0.5) return gap.end ? `End of the rope, ${far(gap.far)}. Lever right forward, and brake. (↓, B)` : `Let go, ${far(gap.far)}. Lever right forward, and let her coast. (↓)`;
    if (room < 6 + v * v && v > 0.6) return `${end ? "The end of the line" : "A car on the track"}, ${far(room)}. ${ctl.grip > BITE ? "Let go. (↓) " : ""}Brakes. (B)`;
    if (this.slipping && this.heat > 180) return "The dies are getting hot. Take a full hold, or none.";
    if (v < 0.05) {
      if (end) return this.caught ? "Let go of the rope. (↓)" : turns(this.spec) === "table" ? "This is the end of the line. Have her turned on the table. (R)" : "This is the end of the line. Go to the other end of the car. (R)";
      if (room < 1.5) return "There is a car on the track ahead.";
      if (gap.far <= 0) return this.pushing > 0 ? "Take the brakes off, and they push her. (V, ←, 1)" : "There is no rope here. Have her pushed. (P)";
      if (!this.caught) return this.hooking ? "Wait for the rope." : this.lifted || this.inReach() ? (ctl.grip >= OPEN ? "The jaws have closed on nothing. Lever right forward first. (↓)" : "The rope is in reach. Bring the lever back a little. (↑)") : ctl.grip >= OPEN ? "Lever right forward, to open the jaws. (↓)" : "The rope lies low here. Have it lifted. (T)";
      if (ctl.rear) return "Two strokes for the conductor to let the brake off. (1)";
      if (slope > 0.03) return ctl.grip < 0.5 ? "Strike the gong. Then take hold, and ease the brakes as the rope begins to pull. (Space, ↑)" : ctl.track + ctl.wheel > 0.05 ? "Now ease the brakes. (V, ←)" : "";
      if (ctl.track + ctl.wheel > 0.05) return "Strike the gong, and ease the brakes. (Space, V, ←)";
      return "Now bring the lever back, a little at a time. (↑)";
    }
    if (!this.caught) {
      if (gap.far <= 0) return gap.end ? "Bring her up to the end with the brakes. (B)" : "Let her coast over.";
      return this.inReach() ? (ctl.grip >= OPEN ? "Missed it. Lever right forward, and back again. (↓, ↑)" : "Now take the rope. Lever back a little. (↑)") : "No rope in reach. Stop her, and have it lifted. (B, T)";
    }
    if (this.locked && ctl.track + ctl.wheel > 0.05) return "The brakes still drag. (V, ←)";
    if (this.locked && ctl.rear) return "The conductor’s brake is still on. (1)";
    if (this.locked && this.hold() < abs(this.pull) * 1.35 + 0.05 * this.mass * g) return "She has the speed of the rope. Take a full hold. (↑)";
    return "";
  }
}
// Kilograms with a fair load of people. Estimates.
function weigh(c) {
  if (c.open) return 6900;
  return c.grip ? 3300 : 3700;
}
