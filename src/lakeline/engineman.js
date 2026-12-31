// The hired engineer. He goes by what the yard says comes next, see aim() in src/engines/yard.js, and
// moves the same levers as a visitor. He whistles for the car brakes, throws the switches, pulls the pin
// and turns the table, and waits where somebody else has to do something first. No drawing here.
const { abs, max, min, sqrt } = Math;
const THINKS = 1.4; // seconds before he does the next thing at a stand
const HILL = 0.03; // a grade on which he gives her all the steam and sand

// The speed that is safe with so many metres left, and through the curves ahead. The guide says no other.
export function pace(loco, { way, most, room }) {
  const { line, spec } = loco, v = loco.v * way;
  let safe = min(most, sqrt(max(0, 0.36 * (room - max(0, v) * 1.5))));
  if (room > 0.05) safe = max(safe, 0.35);
  for (let d = 0; d < 80; d += 8) safe = min(safe, sqrt((0.45 * spec.tip) / max(1e-4, abs(line.curve(loco.s + way * d - spec.length / 2))) + 0.3 * d));
  return safe;
}
export const climb = (loco, way) => loco.line.grade(loco.s, 12) * way;

// Loaded cars do not start again on the steep of the hill. Then she has to go back to where it is
// flatter and take a run at it. Whoever drives asks this what to do, instead of what the yard says.
export class Run {
  constructor() { this.clear(); this.tries = 0; }
  clear() { this.back = null; this.stuck = 0; }
  aim(loco, aim, dt) {
    const { ctl, spec } = loco, { way } = aim, flat = (s) => abs(loco.line.grade(s, 12)) < 0.03;
    if (aim.act !== "drive" || aim.most < 5 || !loco.behind.length) { this.clear(); this.tries = 0; return aim; }
    if (this.back !== null) {
      const room = (loco.s - this.back) * way;
      if (room > 0.5) return { ...aim, id: "run", way: -way, most: 4, room, text: "She cannot start on the hill with these cars. Back down to where it is flatter, and take a run at it." };
      this.clear();
    }
    const v = loco.v * way, off = ctl.brake < 0.02 && loco.brakes < 0.2, pulls = ctl.throttle > 0.95 && ctl.reverse * way > 0.9 && ctl.sand;
    if (climb(loco, way) < 0.015 || v > 0.3) this.stuck = 0;
    else if (off && v < 0.05) this.stuck += pulls ? dt : dt / 2;
    if (this.stuck > 6) {
      let s = loco.s, worst = 0;
      for (let d = 0; d < 100; d += 5) worst = max(worst, loco.line.grade(s + way * d, 12) * way);
      const far = (worst > 0.075 ? 180 : 40) + 70 * this.tries; // farther back each time
      const [low, high] = loco.bounds ?? spec.limits, end = way > 0 ? low + loco.s - loco.rear + 3 : high - 3;
      while ((s - end) * way > 0 && !(flat(s) && flat(s - way * 25) && (loco.s - s) * way > far)) s -= way * 5;
      if ((loco.s - s) * way > 15) { this.back = s; this.tries++; }
      this.stuck = 0;
    }
    return this.back === null ? aim : this.aim(loco, aim, 0);
  }
}

export class Engineman {
  constructor(yard, loco) {
    Object.assign(this, { yard, loco, wait: 0, run: new Run() });
  }
  rest() {
    Object.assign(this.loco.ctl, { throttle: 0, brake: 1, whistle: 0, sand: false, bell: false });
    this.loco.brakesTo = 1;
  }
  step(dt) {
    const { yard, loco } = this;
    if (loco.wrecked || loco.held) return;
    const aim = this.run.aim(loco, yard.aim(), dt);
    if (aim.act === "drive" && aim.room > 0.12 && loco.v * aim.way > -0.05) { this.drive(aim, dt); this.wait = THINKS; return; }
    this.rest();
    if (loco.v || (this.wait -= dt) > 0) return;
    this.wait = THINKS;
    if (aim.act === "pin") loco.setOut();
    else if (aim.act === "table") yard.turn();
    else if (aim.act === "throw") { loco.ctl.reverse = aim.way; yard.throw(aim.sw); }
  }
  drive(aim, dt) {
    const { loco } = this, { way } = aim, c = loco.ctl, v = loco.v * way, safe = pace(loco, aim), up = climb(loco, way) > HILL;
    loco.brakesTo = v > safe + 0.6 ? 1 : v < safe ? 0 : loco.brakesTo;
    Object.assign(c, {
      reverse: way * (v < 3 || up ? 1 : 0.7), brake: v > safe + 0.3 ? min(1, v - safe + 0.3) : 0, whistle: 0,
      cocks: v < 1 || loco.condensate > 0.2, sand: up || loco.slipping, bell: aim.most < 4 && v > 0.1,
      throttle: v > safe || (loco.crewed && loco.brakes > 0.6) ? 0 : min(c.throttle + 0.3 * dt, up ? 1 : 0.6),
    });
  }
}
