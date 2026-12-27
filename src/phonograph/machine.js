// How the two machines work, without any screen or sound. The tinfoil phonograph has a crank and
// nothing else: it speaks as fast as one turns, and its drum creeps along on a thread past a
// mouthpiece that stands still. The Home Phonograph has a spring, a governor and a brake, and its
// cylinder stays where it is while a screw draws the reproducer along it. When the spring is
// nearly down the governor has nothing left to hold back, and the music sinks with the speed.
const { abs, exp, max, min, sin, sqrt } = Math;
export const HAND = 60; // turns in a minute that a steady hand gives the foil
export const SPEED = 160; // the same of a cylinder that does not say otherwise
const FULL = 640; // seconds that a full spring turns the cylinder with a needle on it
const FREE = 0.55; // without a needle it lasts longer
const LOW = 0.07; // what is left in the spring when it begins to sag
const TURNS = 26; // of the crank, for the whole spring
export const CRANK = 1.6; // turns of the crank in a second
const BACK = 1.1; // how many lengths of a cylinder the reproducer is pushed back in a second

export class Machine {
  constructor(kind = "wax") {
    Object.assign(this, { kind, record: null, long: 130, spring: 0.55, rpm: 0, brake: true, down: false, at: 0, along: 0, lift: 1, turned: 0, wound: 0, waiting: false, news: [], age: 0 });
  }
  // Another machine stands there, with nothing on it.
  become(kind) {
    if (kind === this.kind) return false;
    Object.assign(this, new Machine(kind));
    return true;
  }
  get byHand() { return this.kind === "foil"; }
  get speed() { return this.byHand ? HAND : this.record?.rpm ?? SPEED; }
  get running() { return this.rpm > 1; }
  // Whether the point is in the groove of something that turns.
  get sounding() { return !!this.record && this.down && this.lift < 0.05 && this.rate > 0.03; }
  get rate() { return this.rpm / this.speed; }
  tell(what) { this.news.push(what); }
  take() { const { news } = this; this.news = []; return news; }
  // Another record. The needle goes up and all stops for it.
  put(record, long = record?.long ?? 130) {
    this.up();
    Object.assign(this, { record, long, at: 0, brake: true, rpm: 0 });
    this.tell("put");
  }
  // The length is known for certain once its sound is there.
  measure(long) { if (long > 1) this.long = long; }
  start() { if (this.brake) { this.brake = false; this.tell("start"); } }
  stop() { if (!this.brake) { this.brake = true; this.tell("stop"); } }
  lower() {
    if (!this.record || this.down) return false;
    if (this.at >= this.long - 0.5) this.at = 0;
    this.down = true;
    return true;
  }
  up() { if (this.down) { this.down = false; this.tell("up"); } }
  // All at once, as somebody does who only wants to hear it.
  play(record, long) {
    if (record !== this.record || record === null) this.put(record, long);
    else if (long) this.long = long;
    if (!this.byHand && this.spring < 0.4) { this.spring = 1; this.tell("wound"); }
    this.at = 0;
    this.start();
    this.lower();
  }
  step(dt, crank = 0) {
    const { byHand, speed } = this;
    this.age += dt;
    // The crank of the spring.
    if (crank && !byHand && this.spring < 1) {
      this.spring = min(1, this.spring + (dt * CRANK) / TURNS);
      this.wound += dt * CRANK;
      if (this.spring >= 1) this.tell("full");
    }
    // No hand is as even as a governor, which holds the speed as long as the spring pulls.
    const even = byHand ? 1 + 0.022 * sin(this.age * 6.3) + 0.014 * sin(this.age * 1.7) : this.spring <= 0 ? 0 : min(1, sqrt(this.spring / LOW));
    const goal = this.brake ? 0 : speed * even, was = this.rpm;
    this.rpm += (goal - this.rpm) * (1 - exp(-dt / (this.brake ? 0.22 : byHand ? 0.3 : 0.55)));
    if (abs(this.rpm) < 0.3 && !goal) this.rpm = 0;
    if (was > 0 && !this.rpm && !this.brake) { this.brake = true; this.tell("down"); }
    const { rate } = this;
    if (!byHand) {
      if (!this.brake) this.spring = max(0, this.spring - (dt * rate * (this.down ? 1 : FREE)) / FULL);
      if (this.spring < 0.003) this.spring = 0;
    }
    this.turned = (this.turned + (dt * this.rpm) / 60) % 1;
    // along: how far the reproducer has come over the cylinder, or the drum past the mouthpiece.
    const place = this.down ? min(1, this.at / this.long) : 0, go = () => { this.along += max(-dt * BACK, min(dt * BACK, place - this.along)); };
    if (this.down) {
      go();
      if (abs(place - this.along) < 0.01 && this.lift > 0) {
        this.lift = max(0, this.lift - dt * 2.2);
        if (!this.lift) this.tell("touch");
      }
    } else {
      this.lift = min(1, this.lift + dt * 3);
      if (this.lift === 1) go();
    }
    // waiting: the sound is still on its way, and the groove stands still for it.
    if (this.sounding && !this.waiting) {
      this.at += dt * rate;
      if (this.at >= this.long) {
        // The end: the needle is lifted off, and all stops.
        this.at = this.long;
        this.up();
        this.stop();
        this.tell("end");
      }
    }
    return this.rpm > 0 || crank > 0 || (this.down ? this.lift > 0 : this.lift < 1 || abs(this.along) > 1e-4);
  }
}
