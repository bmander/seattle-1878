// How the machine works, without any screen or sound: the spring, the governor, the brake, the
// tone arm and the needle in its groove. A full spring plays about three sides. When it is nearly
// down the governor has nothing left to hold back, and the music sinks with the speed.
const { abs, acos, atan2, exp, hypot, max, min, sqrt } = Math;
export const SPEED = 78; // turns in a minute
const FULL = 640; // seconds that a full spring turns the platter with a needle on it
const FREE = 0.55; // without a needle it lasts longer
const LOW = 0.07; // what is left in the spring when it begins to sag
const TURNS = 26; // of the crank, for the whole spring
export const CRANK = 1.6; // turns of the crank in a second

// The geometry of the arm, in metres from the middle of the platter: x to the front of the
// machine and y to the right of who stands before it.
export const pivot = [-0.2, 0.205], ARM = 0.276, REST = 0;
export const grooves = { 10: [0.12, 0.049], 12: [0.145, 0.055] }; // where a side begins and ends
// The turn of the arm from its rest at which the needle stands so far from the middle.
export function armAt(radius) {
  const d = hypot(...pivot), to = atan2(-pivot[1], -pivot[0]);
  return to + acos(max(-1, min(1, (ARM * ARM + d * d - radius * radius) / (2 * ARM * d))));
}

export class Machine {
  constructor() {
    Object.assign(this, { record: null, long: 200, spring: 0.55, rpm: 0, brake: true, down: false, at: 0, arm: REST, lift: 1, turned: 0, crank: 0, wound: 0, doors: true, waiting: false, news: [] });
  }
  get running() { return this.rpm > 1; }
  // Whether the needle is in the groove of a turning record.
  get sounding() { return !!this.record && this.down && this.lift < 0.05 && this.rpm > 2; }
  get rate() { return this.rpm / SPEED; }
  tell(what) { this.news.push(what); }
  take() { const { news } = this; this.news = []; return news; }
  // Another record. The needle goes up and the platter stops for it.
  put(record, long = record?.long ?? 200) {
    this.up();
    Object.assign(this, { record, long, at: 0, brake: true, rpm: 0 });
    this.tell("put");
  }
  // The length of the side is known for certain once its sound is there.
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
    if (this.spring < 0.4) { this.spring = 1; this.tell("wound"); }
    this.at = 0;
    this.start();
    this.lower();
  }
  step(dt, crank = 0) {
    // The crank.
    if (crank && this.spring < 1) {
      this.spring = min(1, this.spring + (dt * CRANK) / TURNS);
      this.wound += dt * CRANK;
      if (this.spring >= 1) this.tell("full");
    }
    // The platter. The governor holds it at its speed as long as the spring pulls.
    const pull = this.spring <= 0 ? 0 : min(1, sqrt(this.spring / LOW)), goal = this.brake ? 0 : SPEED * pull, was = this.rpm;
    this.rpm += (goal - this.rpm) * (1 - exp(-dt / (this.brake ? 0.28 : 0.55)));
    if (abs(this.rpm) < 0.3 && !goal) this.rpm = 0;
    if (was > 0 && !this.rpm && !this.brake) { this.brake = true; this.tell("down"); }
    const rate = this.rpm / SPEED;
    if (!this.brake) this.spring = max(0, this.spring - (dt * rate * (this.down ? 1 : FREE)) / FULL);
    if (this.spring < 0.003) this.spring = 0;
    this.turned = (this.turned + (dt * this.rpm) / 60) % 1;
    // The arm goes over the record before the needle comes down, and away after it is up.
    const [r0, r1] = grooves[this.record?.inches ?? 10], place = armAt(r0 + (r1 - r0) * min(1, this.at / this.long));
    if (this.down) {
      this.arm += max(-dt * 0.9, min(dt * 0.9, place - this.arm));
      if (abs(place - this.arm) < 0.004 && this.lift > 0) {
        this.lift = max(0, this.lift - dt * 2.2);
        if (!this.lift) this.tell("touch");
      }
    } else {
      this.lift = min(1, this.lift + dt * 3);
      if (this.lift === 1) this.arm += max(-dt * 0.9, min(dt * 0.9, REST - this.arm));
    }
    // waiting: the sound of this side is still on its way, and the groove stands still for it.
    if (this.sounding && !this.waiting) {
      this.at += dt * rate;
      if (this.at >= this.long) {
        // The end of the side: the brake falls in and the needle is lifted off.
        this.at = this.long;
        this.up();
        this.stop();
        this.tell("end");
      }
    }
    return this.rpm > 0 || crank > 0 || (this.down ? this.lift > 0 : this.lift < 1 || abs(this.arm - REST) > 1e-4);
  }
}
