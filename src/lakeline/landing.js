// The landing on Lake Union as a machine: a scow of coal, the derrick that lifts it out by the tub, the
// bin that it goes into, and the six chutes over the track. No drawing here, so the tests can work it.
// Coal is in long tons, as it was sold on this coast. All of it is supposed: see docs/lake-line.md.
const { max, min } = Math;
export const TON = 1016; // kg
export const TUB = 0.5, BIN = 40, SCOW = 60; // tons
export const FILL = 4.5; // seconds for one car under an open chute
const HOIST = 5, SWING = 2.4, LOWER = 2.6, HOOK = 1.4; // seconds
export const REACH = 1.3; // metres by which the middle of a car may miss a chute
const APART = 4.25, GATES = 6, NEXT = 25; // metres, and the seconds until another scow lies there

export class Landing {
  // stage is where cars are filled, along the line, and carTons what goes into one of them.
  constructor(stage, carTons) {
    this.carTons = carTons;
    const middle = (stage[0] + stage[1]) / 2;
    this.gates = Array.from({ length: GATES }, (_, i) => middle - (i - (GATES - 1) / 2) * APART); // the first is the nearest to the town
    this.bin = 24;
    this.scow = SCOW;
    this.clear();
  }
  // As it is in the morning. What lies in the bin and in the scow stays there.
  clear() {
    this.ctl = { crank: 0, chutes: Array(GATES).fill(0) };
    this.tub = { high: 0, over: 0, to: 0, load: 0 }; // high from the scow to the block, over from the scow to the bin
    this.wait = 0;
    this.away = 0; // seconds since the scow was empty
    this.lost = 0; // tons that went beside a car
  }
  get kept() { return { bin: this.bin, scow: this.scow }; }
  recall(was) {
    const tons = (x, most, to) => (Number.isFinite(x) ? min(most, max(0, x)) : to);
    this.bin = tons(was?.bin, BIN, this.bin);
    this.scow = tons(was?.scow, SCOW, this.scow);
  }
  gate(u) { return this.gates.findIndex((g) => Math.abs(g - u) < REACH); }
  // Coal out of the bin, at most so much, in tons.
  draw(tons) {
    const got = min(tons, this.bin);
    this.bin -= got;
    return got;
  }

  // --- The derrick. ---
  // Why the boom does not swing or the tub does not tip, or true.
  swing() {
    const { tub } = this;
    if (tub.high < 1) return "tubLow";
    tub.to = 1 - tub.to;
    return true;
  }
  tip() {
    const { tub } = this;
    if (tub.over < 1) return "notOver";
    if (!tub.load) return "tubEmpty";
    if (this.bin + TUB > BIN) return "binFull";
    tub.load = 0;
    this.bin += TUB;
    return true;
  }
  // What the gang does next with it, or nothing while the bin is full.
  gang() {
    const { tub, ctl } = this;
    ctl.crank = 0;
    if (tub.over !== tub.to) return null;
    if (tub.load) {
      if (tub.high < 1) ctl.crank = this.bin + TUB <= BIN ? 1 : 0;
      else if (!tub.over) this.swing();
      else return this.tip() === true ? "tip" : null;
    } else if (tub.over) this.swing();
    else if (tub.high) ctl.crank = 1;
    return null;
  }
  // Tells whether something moves. say hears of what happens.
  step(dt, hired, say) {
    const { tub, ctl } = this, was = tub.high + tub.over + tub.load;
    if (hired && this.gang()) say("tip", "gang");
    if (tub.over !== tub.to) tub.over = tub.to ? min(1, tub.over + dt / SWING) : max(0, tub.over - dt / SWING);
    else if (ctl.crank && !tub.over) {
      // A full tub is wound up, and an empty one runs down by its weight.
      if (tub.load) tub.high = min(1, tub.high + dt / HOIST);
      else tub.high = max(0, tub.high - dt / LOWER);
    }
    // Down in the scow two men unhook the empty tub and hook on a full one.
    if (!tub.high && !tub.load && !tub.over) {
      if (this.scow < TUB) {
        if ((this.away += dt) > NEXT) { this.scow = SCOW; this.away = 0; say("scow"); }
      } else if ((this.wait += dt) > HOOK) { this.wait = 0; this.scow -= TUB; tub.load = 1; say("tubFull"); }
    }
    return tub.high + tub.over + tub.load !== was;
  }
}
