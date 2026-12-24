// Two horses before a lumber wagon: what they can pull, how long they keep it up, and what
// the hill does. No picture here. Metres, kilograms, newtons and watts.
const { abs, cos, hypot, max, min, sign, sin, atan } = Math;
const G = 9.81;
export const HORSES = 2 * 590, WAGON = 590, DRIVER = 75;
export const WET = 1.45; // kilograms of a board foot of fir from the saw
const ROLL = 0.055; // of the weight, on a street of wet earth
const LONG = 2 * 740, MOST = 2 * 2700; // watts that the two can give all day, and for a short while
const BREATH = 250e3; // joules beyond that, until they are blown
const REST = 9e3; // watts at which it comes back. In truth it takes some minutes
const PULL = 0.6; // of their weight, as the greatest pull, fresh
const HOLD = 0.15; // the same when they hold back in the breeching, beside their own weight
const SHOE = 0.32; // of the weight of the wagon, for the brake on the rear wheels
export const paces = [0, 1.5, 2.7]; // to stand, to walk and to trot
export const CORNERS = 2.6; // metres a second squared, sideways, at which a load goes over

export class Team {
  constructor() { this.reset(); }
  reset() {
    Object.assign(this, { v: 0, pace: 0, brake: true, shoe: 1, wind: 1, feet: 0, pull: 0, blown: false, stuck: 0, backing: false, wrecked: null, steps: 0 });
    this.news = [];
    return this;
  }
  get load() { return this.feet * WET; }
  get weight() { return WAGON + DRIVER + this.load; }
  take() { return this.news.splice(0); }
  // What a hill asks of them at a steady walk, and what they have, both in newtons.
  asks(slope) { const w = atan(slope); return G * (this.weight * (sin(w) + ROLL * cos(w)) + HORSES * sin(w)); }
  get has() { return HORSES * G * PULL * (this.blown ? 0.55 : 0.8 + 0.2 * this.wind); }
  can(slope) { return this.asks(slope) < HORSES * G * PULL * 0.97; }

  // slope of the ground under the wagon and under the team, up as they go. bend is one by
  // the radius of the curve. Gives the metres they went.
  step(dt, { slope = 0, ahead = slope, bend = 0 } = {}) {
    if (this.wrecked) return 0;
    const w = atan(slope), h = atan(ahead), all = this.weight + HORSES;
    this.shoe += (+this.brake - this.shoe) * min(1, dt * 5);
    const down = G * (this.weight * sin(w) + HORSES * sin(h)); // the hill, backward
    const drag = G * this.weight * cos(w) * (ROLL + SHOE * this.shoe), slow = abs(this.v) < 0.03;
    // They answer the word at a walk, and stop by themselves when they are blown.
    if (this.blown && this.wind > 0.35) this.blown = false;
    const pace = this.blown ? 0 : this.pace, want = this.backing ? -0.6 : paces[pace];
    // The pull that brings them to that pace. Standing they lean only as far as they must.
    let pull = down + (want || !slow ? sign(want || this.v) * drag : 0) + (all * (want - this.v)) / 0.7;
    if (!want && slow) pull = abs(down) <= drag ? 0 : down - sign(down) * drag;
    pull = max(-HORSES * G * (HOLD + max(0, -sin(h))), min(pull, this.has, this.v > 0.2 ? MOST / this.v : Infinity));
    // What is left moves the wagon, if it is more than what holds it.
    const free = pull - down, was = this.v;
    if (slow && abs(free) <= drag * 1.02) this.v = 0;
    else {
      const s = slow ? sign(free) : sign(this.v), v = this.v + ((free - s * drag) / all) * dt;
      this.v = !slow && v * was < 0 ? 0 : v;
    }
    this.pull = pull;
    const power = max(0, pull) * (max(0, this.v) + (this.v < 0.1 ? 0.25 : 0));
    // To stand and hold a wagon on a hill tires as well.
    const gain = LONG - power;
    this.wind = max(0, min(1, this.wind + ((gain > 0 && this.v < 0.1 && pull < 400 ? REST : gain) / BREATH) * dt));
    if (this.wind === 0 && !this.blown) { this.blown = true; this.news.push("blown"); }
    // Pulling with all they have, and the wagon does not stir.
    this.stuck = want > 0 && this.v < 0.05 && pull > 0.96 * this.has ? this.stuck + dt : 0;
    if (this.stuck > 1.6) { this.pace = 0; this.stuck = 0; this.news.push("stuck"); }
    if (this.v < -0.1 && !this.backing && was >= -0.1) this.news.push("back");
    if (this.v < -2.4) this.wreck("ran");
    if (this.v > 5) this.wreck("away");
    if (this.v * this.v * abs(bend) > CORNERS * (this.feet ? 1 : 1.6)) this.wreck("over");
    this.steps += this.v * dt;
    return this.v * dt;
  }
  wreck(what) {
    this.wrecked = what;
    this.v = this.pace = 0;
    this.news.push("wreck");
  }
}

// The crew's teamster, who knows the streets: rests the team where it can stand, sets the
// brake on every hill, and does not trot with a load.
export function teamster(team, { slope, steep, stop }) {
  team.backing = false;
  if (stop) { team.pace = 0; team.brake = true; return; }
  if (team.resting) {
    if (team.wind < 0.92) { team.pace = 0; team.brake = true; return; }
    team.resting = false;
  }
  if (team.wind < (team.load ? 0.22 : 0.1)) { team.resting = true; return; }
  team.pace = team.feet || steep || slope < -0.05 ? 1 : 2;
  team.brake = team.v > 1.7 && slope < -0.02 && team.pace === 1;
}
