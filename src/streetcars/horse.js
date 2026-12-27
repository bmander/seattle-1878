import { clamp } from "../maths.js";
import { LEAD } from "../later/fleet/streetcars.js";
import { MPH } from "./electric.js";
// A horse car of 1884 to 1889 as a working machine: two horses, a car on rails and a hand
// brake. No drawing and no sound here, so that the tests can drive one from end to end.
// SI units.
//
// The horses pull the car by their traces and by nothing else, as CJ and EB show. They can
// neither push it nor hold it back. So the driver stops the car with the brake, and downhill
// the brake alone keeps it off their heels. All weights and pulls are estimates.
const { abs, exp, max, min, round, sign, sqrt } = Math;
const g = 9.81;
const STEP = 1 / 120;
export { LEAD, MPH };

const common = {
  tare: 1900, load: 1300, // kilograms: the car, and some twenty people
  horse: 540, horses: 2, // kilograms of one, and how many
  wheel: 0.36, // radius
};
export const build = (spec) => ({ ...common, ...spec.line?.horse, ...spec.horse });
export const PACES = [0, 1.6, 3.2]; // metres a second, to stand, to walk and to trot
const RUN = 5.2; // the fastest they go to keep ahead of a car that pushes them
const ROLL = 0.011, STIFF = 0.007; // of the weight, on rails in a dirt street, and more at a stand
const LONG = 1200, MOST = 5200; // watts that the two can give all day, and for a short while
export const BREATH = 260e3, REST = 6500; // joules beyond that until they are blown, and watts at which it comes back
const PULL = 0.6; // of their weight, as the greatest pull
const SHOES = 0.24, SLIDE = 0.19; // of the weight of the car: the brake wound hard on, and what dirty rails hold
const EASY = 0.25, HEELS = 0.9; // metres that the car may close up on them, and where the dash is at their heels
const TIP = 1.7; // sideways, m/s2, that throws a car off the rail
export const ROUND = 10; // seconds to lead the horses to the other end

const fresh = () => ({ brake: 1, gong: 0, headlamp: true });

export class HorseCar {
  constructor(spec, route) {
    this.spec = spec;
    this.route = route;
    const m = (this.machine = build(spec));
    this.length = spec.length;
    this.mass = m.tare + m.load;
    this.team = m.horse * m.horses;
    this.place(route.loop ? 0 : this.length, 1);
  }
  // s is where the noses of the horses are while the traces are tight.
  place(s, way = 1) {
    this.s = s;
    this.way = way;
    this.v = 0;
    this.gait = 0; // speed of the horses, ahead being positive
    this.slack = 0; // metres that the car has closed up on them
    this.pace = 0;
    this.pull = this.trace = 0; // newtons that their hooves give, and that come to the car
    this.wind = 1;
    this.blown = false;
    this.stuck = 0;
    this.swing = 0; // seconds left of leading them round
    this.bounds = this.route.loop ? [-Infinity, Infinity] : [0, this.route.length];
    this.ctl = fresh();
    this.lean = this.gonged = 0;
    this.sliding = false;
    this.wrecked = null;
    this.man = { resting: false };
    this.clock = this.travelled = this.theta = this.trodden = this.left = 0;
    this.events = [];
  }
  say(type, detail) { if (this.events.length < 200) this.events.push([type, detail]); }
  take() { return this.events.splice(0); }

  get onward() { return this.v * this.way; }
  get moving() { return abs(this.v) > 0.01 || abs(this.gait) > 0.01; }
  get busy() { return this.moving || this.pace > 0 || this.swing > 0 || this.ctl.gong > 0; }
  gradeAt(back) { return this.route.grade(this.s - this.way * back, 3) * this.way; }
  get grade() { return this.gradeAt((this.length + LEAD) / 2); }
  get bend() { return abs(this.route.curve(this.s - (this.way * (this.length + LEAD)) / 2)); }
  get rear() { return this.s - this.way * this.length; }
  // Free road before the horses and behind the car.
  get room() { return this.way > 0 ? this.bounds[1] - this.s : this.s - this.bounds[0]; }
  get roomBehind() { return this.way > 0 ? this.rear - this.bounds[0] : this.bounds[1] - this.rear; }
  // The greatest pull they have now.
  get has() { return this.team * g * PULL * (this.blown ? 0.5 : 0.8 + 0.2 * this.wind); }

  secure() {
    this.pace = 0;
    Object.assign(this.ctl, { brake: 1, gong: 0 });
  }
  // The car stays where it is. The horses are led round it to the other end.
  reverse() {
    if (this.wrecked) return "She will not go anywhere.";
    if (this.moving) return "Only at a stand.";
    if (this.swing > 0) return "They are still going round.";
    if (!this.route.loop && this.roomBehind < LEAD) return "There is no room for the horses behind the car.";
    this.s = this.rear - this.way * LEAD;
    this.way = -this.way;
    this.v = this.gait = this.slack = this.pull = this.trace = 0;
    this.secure();
    this.swing = ROUND;
    this.say("round");
  }
  // What a hand does once. Answers with a word of the conductor, or "".
  work(id) {
    if (id === "ends") return this.reverse() ?? "";
    if (this.wrecked) return "";
    if (id === "whoa") {
      this.pace = max(0, this.pace - 1);
      return "";
    }
    if (id === "up") {
      if (this.swing > 0) return "They are not hitched yet.";
      if (this.blown) return "They are blown. Let them stand and breathe.";
      if (this.pace < PACES.length - 1) this.say("lines", 0.6);
      this.pace = min(PACES.length - 1, this.pace + 1);
    }
    return "";
  }

  step(dt) {
    this.left += min(dt, 0.25);
    while (this.left >= STEP) {
      this.left -= STEP;
      this.clock += STEP;
      if (this.ctl.gong > 0.5) { if ((this.gonged -= STEP) <= 0) { this.say("gong"); this.gonged = 0.42; } }
      else this.gonged = 0;
      if (this.swing > 0 && (this.swing -= STEP) <= 0) { this.swing = 0; this.say("hitched"); }
      this.run(STEP);
    }
  }

  // Everything here is in the way the car looks: ahead is positive.
  run(dt) {
    const { ctl, mass: M, team: H, bend } = this, all = M + H, u = this.onward, still = abs(u) < 0.004;
    const hill = M * g * this.grade, climb = H * g * this.gradeAt(1.5);
    let shoes = SHOES * M * g * ctl.brake ** 1.2;
    const slid = this.sliding;
    this.sliding = abs(u) > 0.8 && shoes > SLIDE * M * g;
    if (this.sliding) shoes = 0.72 * SLIDE * M * g;
    if (this.sliding && !slid) this.say("slide");
    const resist = shoes + M * g * (ROLL + STIFF * exp(-abs(u) * 2) + 0.35 * min(0.1, bend) + (this.wrecked === "track" ? 0.5 : 0));
    const hitched = !this.swing && !this.wrecked;

    // Horses do not walk into what stands before them.
    if (this.blown && this.wind > 0.4) this.blown = false;
    const clear = this.route.loop && this.bounds[1] === Infinity ? Infinity : max(0, this.room + this.slack - 0.8);
    let want = hitched ? min(PACES[this.pace], sqrt(clear)) : 0;
    if (want < 0.15) want = 0;
    // The car, when nothing but the hill and its own drag is at work on it.
    const alone = () => {
      if (still && abs(hill) <= resist) return 0;
      const way = still ? -sign(hill) : sign(u), next = u - ((hill + way * resist) / M) * dt;
      return !still && next * u < 0 && abs(hill) <= resist ? 0 : next;
    };

    let next;
    if (hitched && this.slack <= 0) {
      // Tight traces: one speed for all. They lean in by degrees, and never push.
      const way = still ? sign(want) : sign(u), need = hill + (way || 1) * resist + (all * (want - u)) / 0.6;
      const most = max(0, min(this.has, u > 0.3 ? MOST / u : Infinity) - climb);
      const pull = clamp(want || u < -0.02 ? need : hill - resist, 0, min(most, this.trace + 6000 * dt));
      if (need < 0 && u > 0.02) {
        // The car would run up on them, so the traces go slack.
        this.slack = 1e-4;
        this.gait = u;
        this.trace = this.pull = 0;
        next = alone();
      } else {
        const free = pull - hill;
        this.trace = pull;
        this.pull = max(0, pull + climb);
        if (still && abs(free) <= resist) next = 0;
        else {
          next = u + ((free - (still ? sign(free) : way) * resist) / all) * dt;
          if (!still && next * u < 0) next = 0;
        }
        this.gait = next;
      }
    } else {
      next = alone();
      this.pull = this.trace = 0;
      if (hitched) {
        // They keep ahead of a car that comes after them, and close up to it with care.
        const chased = this.slack > EASY && u > 0.05 ? min(RUN, u + (this.slack - EASY) * 1.6) : 0;
        const to = min(max(min(want, max(0, next) + 0.3), chased), sqrt(2 * clear));
        this.gait += clamp((to - this.gait) / 0.25, -2.2, 1.8) * dt;
        if (!to && this.gait < 0.02) this.gait = 0;
        this.slack += (next - this.gait) * dt;
        if (this.slack <= 0) {
          this.slack = 0;
          if (this.gait - next > 0.2) this.say("jerk", min(1, this.gait - next));
          next = this.gait = (M * next + H * this.gait) / all;
        } else if (this.slack >= HEELS) {
          this.slack = HEELS;
          if (next - this.gait > 0.8 || next > RUN + 0.2) return this.fail("heels");
          this.gait = max(this.gait, next);
        }
      } else this.gait = 0;
    }

    this.v = next * this.way;
    this.s += this.v * dt;
    this.travelled += abs(this.v) * dt;
    this.trodden += this.gait * dt;
    this.theta += (this.sliding ? 0 : next / this.machine.wheel) * dt;
    this.breathe(dt);
    // Pulling with all they have, and the car does not stir.
    this.stuck = want > 0 && !this.slack && abs(next) < 0.02 && this.trace > 0.9 * min(this.has - climb, hill + resist) ? this.stuck + dt : 0;
    if (this.stuck > 2.5) {
      this.stuck = this.pace = 0;
      this.say("stuck");
      this.say("say", ctl.brake > 0.1 ? "She does not stir. Wind the brake off, and then ask them again. (V)" : "They cannot start her here. Let them breathe first.");
    }
    const side = bend * next * next;
    this.lean += (side - this.lean) * dt * 4;
    if (this.lean > TIP && !this.wrecked) this.fail("track");
    this.reachEnds();
  }
  breathe(dt) {
    const power = this.pull * max(0.12, this.gait), gain = power < 150 ? REST : LONG - power;
    this.wind = clamp(this.wind + (gain * dt) / BREATH);
    if (this.wind || this.blown) return;
    this.blown = true;
    this.pace = 0;
    this.say("blown");
  }
  // The end of the line, or whatever stands on it.
  reachEnds() {
    const [low, high] = this.bounds, top = max(this.s, this.rear), foot = min(this.s, this.rear);
    const over = top > high ? top - high : foot < low ? foot - low : 0;
    if (!over || sign(this.v) !== sign(over) && this.v) return;
    const hit = abs(this.v);
    this.s -= over;
    if (hit > 0.02) this.say("bump", min(1, hit / 2));
    this.v = this.gait = 0;
    if (hit > 2.4 && !this.wrecked) this.fail("block");
  }
  fail(why) {
    this.wrecked = why;
    this.pace = this.pull = this.trace = this.gait = 0;
    if (why === "heels") this.v = 0;
    this.say("wreck", why);
  }

  // Share of the brake that holds the car back by as much as the hill pulls.
  holding(grade = this.grade) { return min(0.8, (max(0, -grade - ROLL) / SHOES) ** (1 / 1.2)); }
  // The fastest that the road within reach lets them go.
  allowed(stop = Infinity) {
    const { route, way } = this, u = max(0, this.onward), end = min(stop, this.room - 0.8);
    let fast = min(this.grade < -0.04 ? 2.4 : PACES[2], sqrt(0.7 * max(0, end - 0.4)));
    for (let d = 0; d < u * u + 12; d += 2) {
      const k = abs(route.curve(this.s - way * ((this.length + LEAD) / 2 - d)));
      if (k > 0.004) fast = min(fast, sqrt(0.4 / k + 0.7 * max(0, d - 4)));
    }
    return fast;
  }
  // A driver who knows the horses, for cars that nobody rides.
  crew(dt, { stop = Infinity } = {}) {
    const { ctl, man } = this, u = this.onward, end = min(stop, this.room - 0.8);
    if (this.wrecked || this.swing > 0) return;
    if (this.wind < 0.25) man.resting = true;
    else if (this.wind > 0.9) man.resting = false;
    const hand = (to) => { ctl.brake += clamp(clamp(to) - ctl.brake, -dt * 1.4, dt * 1.1); };
    if (man.resting || this.blown || end < (abs(u) < 0.05 ? 3 : 0.4)) {
      this.pace = 0;
      hand(u > 0.05 ? 0.7 : 1);
      return;
    }
    const fast = this.allowed(stop), base = this.holding();
    this.pace = fast < 1.3 ? (u < 0.1 ? 1 : 0) : fast > 2.9 && this.grade < 0.03 && this.wind > 0.35 || this.pace === 2 && fast > 2.3 && this.grade < 0.045 ? 2 : 1;
    // On a hill they lean in before the brake comes off.
    if (u < 0.1) return hand(u < -0.05 ? 1 : this.grade > 0 && this.trace < this.mass * g * (this.grade + 0.03) ? ctl.brake : base * 0.5);
    const goal = min(fast, PACES[this.pace] || fast);
    hand(u > goal + 0.1 || this.slack > EASY ? base + (u - goal) * 0.5 + max(0, this.slack - EASY) * 0.6 : this.slack ? base * 0.9 : 0);
  }

  // What the conductor calls forward.
  advice() {
    const { ctl } = this, u = this.onward, v = abs(u);
    if (this.wrecked) return "";
    if (this.swing > 0) return "They lead the horses round to the other end.";
    if (this.blown) return v > 0.1 ? "The horses are blown. Brake, and let them stand. (B)" : ctl.brake < 0.6 && abs(this.grade) > 0.015 ? "The horses are blown. Wind the brake on, so that they need not hold her. (B)" : "The horses are blown. Let them stand and breathe.";
    if (this.slack > 0.55 && v > 0.3) return "The car is at their heels! Brake. (B)";
    if (u < -0.15) return "She is rolling back! Brake. (B)";
    if (v < 0.05) {
      if (this.room < 2) return { car: "A car stands ahead. Wait for it.", walker: "Somebody stands on the track. Ring the gong. (Space)" }[this.ahead] ?? "This is as far as she goes. Have the horses led round. (Q)";
      if (this.wind < 0.45) return "They are out of breath. Give them a moment.";
      if (this.pace) return ctl.brake > 0.05 ? "They lean into the collars. Wind the brake off. (hold V)" : "";
      if (this.grade < -0.02) return "Downhill she rolls by herself. Ring, tell them to get up, and let the brake off only a little. (Space, ↑, V)";
      return "Ring the gong, and tell them to get up. (Space, ↑)";
    }
    const room = this.room, need = 6 + (v * v) / 0.9;
    if (u > 0 && room < need && v > 0.6) return `${room < 3 ? "Stop her!" : `${{ car: "A car stands", walker: "Somebody stands on the track" }[this.ahead] ?? "The rails end"} in ${round(room / 0.9144 / 5) * 5} yards.`} ${this.pace ? "Draw them in, and brake. (↓, B)" : "Wind on the brake. (B)"}`;
    const { route, way } = this;
    for (let d = 0; d < need; d += 2) if (abs(route.curve(this.s - way * ((this.length + LEAD) / 2 - d))) * v * v > 0.7) return "A corner. Take it at a walk. (↓)";
    if (this.sliding) return "The wheels are locked and slide. Ease the brake. (V)";
    if (!this.pace && this.slack && ctl.brake < 0.15 && v > 0.8) return "The horses do not stop her. The brake does. (B)";
    if (this.pace && ctl.brake > 0.12 && !this.slack) return "They pull against the brake. (V)";
    if (this.wind < 0.3) return this.pace > 1 ? "They are blowing. Let them walk. (↓)" : "They are blowing. Stop soon, and let them rest.";
    if (this.pace === 1 && this.grade < 0.02 && this.grade > -0.03 && this.wind > 0.5 && v > 1.3 && room > 40) return "The road is easy. They can trot. (↑)";
    return "";
  }

  gauges() {
    const v = abs(this.v) * MPH;
    return [
      ["speed", "Speed, by eye", v < 0.1 ? "standing" : `${v.toFixed(1)} mph`],
      ["pace", "The horses", this.swing > 0 ? "led round" : this.wrecked ? "loose" : this.gait > 2.2 ? "trot" : this.gait > 0.05 ? "walk" : this.trace > 500 ? "lean in" : "stand"],
      ["wind", "Their wind", this.blown ? "blown" : this.wind < 0.3 ? "blowing hard" : this.wind < 0.65 ? "warm" : "fresh"],
      ["traces", "Traces", this.swing > 0 ? "off" : this.slack > 0.55 ? "at their heels" : this.slack > 0 ? "slack" : this.trace > 2000 ? "pull hard" : "tight"],
    ];
  }
}

// What the driver has at hand, and the key that works it.
export const controls = () => [
  { id: "up", name: "Get up", keys: ["↑"], kind: "press", does: "Shake the lines: from a stand to a walk, and from a walk to a trot." },
  { id: "whoa", name: "Whoa", keys: ["↓"], kind: "press", does: "Draw in the lines: from a trot to a walk, and from a walk to a stand. It stops the horses. The car needs the brake." },
  { id: "brake", name: "Brake crank", keys: ["B", "V"], kind: "slide", range: [0, 1], rate: 0.9, does: "Winds the brake chain onto a staff. B winds it on, V lets it off." },
  { id: "gong", name: "Gong", keys: ["Space"], kind: "hold", does: "A pin in the floor, for the heel. Ring at every crossing." },
  { id: "manual", name: "Rule book", keys: ["U"], kind: "press", head: true, does: "Hangs on the bulkhead behind you." },
  { id: "headlamp", name: "Headlamp", keys: ["X"], kind: "switch", apart: true, does: "Burns oil." },
  { id: "ends", name: "Lead them round", keys: ["Q"], kind: "press", apart: true, does: "Unhitch the horses, and lead them to the other end of the car. Only at a stand." },
  { id: "leave", name: "Step down", keys: ["E"], kind: "press", apart: true, head: true, does: "Only at a stand." },
];
export const words = (car, { id }, value) => {
  if (id === "brake") return value < 0.01 ? "off" : value > 0.99 ? "hard on" : `${round(value * 100)}%`;
  return value ? "on" : "off";
};
export const wrecks = {
  heels: ["On their heels", "The car ran up on the horses faster than they could get away. They kicked in the dash and broke loose. Only the brake holds a horse car back. Wind it on before you draw them in, and keep it on downhill."],
  track: ["Off the rails", "She took the corner too fast, and the flanges climbed the rail. Take the horses round a corner at a walk."],
  block: ["A hard stop", "She ran into what stood in her way. The horses can stop themselves, but not the car. Wind the brake on early."],
};
