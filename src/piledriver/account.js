// What a pile brings and what it costs, in cents of the year 1878. Where each number comes from,
// and which of them are guesses, stands in docs/pile-driver.md. The visitor has the job from the
// owner of the wharf at a price for every pile, pays for everything out of that, and keeps the rest.
const { max, round } = Math;

export const HOURS = 10; // that a crew worked in a day
// Nobody wants to stand on a scow for ten hours. The hammer falls about as often as it did, but all
// that lies between two piles goes quicker here, and so a minute aboard counts for eight.
export const PACE = 8;
export const TON = 907; // kg, two thousand pounds
// The fire is livelier here than one that has the whole day. So a shovelful counts for as many as make
// a day of the crew come to the half ton that John Trautwine gives for such a machine.
export const SHARE = 3.5;
export const rates = {
  price: 750, // for a pile in its place, driven and accepted
  pile: 400, // for a pile in the boom, fifty feet of fir at eight cents a foot
  coal: 600, // for a ton of it, in Seattle in 1876
  day: { fire: 225, engine: 300, lines: 350, hands: 400 }, // the fireman, the engineer, the foreman, and two men on the lines
  plant: 400000, // what the scow has cost with everything on it
  years: 10, days: 150, // it lasts so many years, and works on so many days of each
  upkeep: 233, // a day, for line, tallow, oil and caulking
  line: 900, plug: 1500, head: 1200, // a new hammer line, a new plug with a day of a boilermaker, and a new cylinder head
};
// What the machine loses in value on a day of work.
export const wearing = rates.plant / (rates.years * rates.days);
export const wage = (crew) => Object.entries(rates.day).reduce((sum, [who, pay]) => sum + (who === "hands" || crew[who] ? pay : 0), 0);
export const kinds = { pile: "The pile", wages: "Wages", coal: "Coal", wear: "Wear of the machine", upkeep: "Line, oil and tallow", repairs: "Repairs" };
const none = () => Object.fromEntries(Object.keys(kinds).map((k) => [k, 0]));

export class Account {
  constructor(kept) {
    this.open = none(); // since the last pile was accepted
    this.spent = none(); // for all that have been
    this.count = 0;
    this.earned = 0; // what went into the purse
    this.owed = 0; // what the last piles did not cover
    this.last = null;
    if (!kept) return;
    const number = (x, to = 0) => (Number.isFinite(x) ? x : to);
    for (const k in this.open) { this.open[k] = max(0, number(kept.open?.[k])); this.spent[k] = max(0, number(kept.spent?.[k])); }
    for (const k of ["count", "earned", "owed"]) this[k] = max(0, number(kept[k]));
  }
  get kept() { const { open, spent, count, earned, owed } = this; return { open, spent, count, earned, owed }; }
  // So many seconds aboard, with those of the crew who work.
  pass(seconds, crew) {
    const days = (seconds * PACE) / (HOURS * 3600);
    this.open.wages += wage(crew) * days;
    this.open.wear += wearing * days;
    this.open.upkeep += rates.upkeep * days;
  }
  // While steam comes up the fire has all the time that it takes, and a shovelful is no more than that.
  coal(kg, share = SHARE) { this.open.coal += (rates.coal * kg * share) / TON; }
  repair(what) { this.open.repairs += rates[what]; }
  // One that has split is lost, and has to be paid for all the same.
  lose() { this.open.pile += rates.pile; }
  get running() { return Object.values(this.open).reduce((a, b) => a + b, 0); }
  // A pile stands. Gives what it was worth, all the costs, and what is left in whole cents.
  accept() {
    this.open.pile += rates.pile;
    const { open, owed } = this, costs = Object.fromEntries(Object.entries(open).map(([k, v]) => [k, round(v)]));
    const left = rates.price - Object.values(costs).reduce((a, b) => a + b, 0), pay = max(0, left - owed);
    for (const k in open) this.spent[k] += costs[k];
    this.owed = max(0, owed - left);
    this.open = none();
    this.count++;
    this.earned += pay;
    return (this.last = { price: rates.price, costs, left, owed, pay });
  }
}
