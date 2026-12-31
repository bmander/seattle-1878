// What a ton brings over the lake railway and what it costs, in cents of the year 1877. Where each number
// comes from, and which of them are guesses, stands in docs/lake-line.md. The visitor owns the line. The
// mine pays for every ton that falls into the bunker what the line is worth to it, everything else goes out of
// that, and the rest is the owner's.
const { max, min, round } = Math;

export const HOURS = 10; // that a crew worked in a day
export const DAYS = 300; // of a year on which the line runs
export const CORD = 1300; // kg of dry fir in a cord
// What the line is worth to the mine, a long ton. Nobody else will carry the coal, and so it can ask for all that
// the coal leaves when it is dug, and when the rest of its road is paid for. That road is handled eleven times,
// three of them here. What the others cost is set by what a hired crew costs here for each of the three.
export const worth = {
  price: 400, // at the bunker in Seattle
  mining: 110,
  handlings: 11, here: 3, each: 17.5,
  get others() { return (this.handlings - this.here) * this.each; },
  get road() { return this.price - this.mining; }, // what the whole road from the mine may cost
  get line() { return this.road - this.others; },
  sea: 200, bay: 650, good: 450, // to San Francisco, the price there, and the coal laid down there by a good road
  get rail() { return this.good - this.sea - this.mining; }, // the whole way from the mine to Seattle by such a road
};
export const rates = {
  ton: worth.line, // for bringing a ton from the landing to the bunker
  coal: 400, // for a ton that is lost on the way
  cord: 300, // of wood for the engine
  // A day. Those of always are there whatever happens: two brakemen, two hands at the bunker and a trackman.
  always: 2 * 225 + 2 * 200 + 175,
  day: { engineer: 375, fireman: 225, landing: 800, hoist: 250 }, // the landing gang is four men
  upkeep: 933, // oil, and the repair of engine, cars, track and wharf
  rope: 400, cars: 900, head: 1200, plug: 1500, track: 600, block: 800, // what goes wrong
};
// What the owner has put into it, and the years that each part lasts.
export const plant = [
  { name: "The engine", cost: 450000, years: 16 },
  { name: "Forty cars", cost: 400000, years: 10 },
  { name: "The track", cost: 750000, years: 10 },
  { name: "The wharf and the bunkers", cost: 3000000, years: 5 },
];
export const wearing = plant.reduce((sum, { cost, years }) => sum + cost / (years * DAYS), 0); // a day
export const hired = (crew) => Object.entries(rates.day).reduce((sum, [who, pay]) => sum + (crew[who] ? pay : 0), 0);
export const wage = (crew) => rates.always + hired(crew);
export const daily = (crew) => wage(crew) + wearing + rates.upkeep;
export const kinds = { wages: "Wages", wear: "Wear of the line", upkeep: "Oil and upkeep", wood: "Cordwood", coal: "Coal lost", repairs: "Repairs" };
const none = () => Object.fromEntries(Object.keys(kinds).map((k) => [k, 0])), sum = (q) => Object.values(q).reduce((a, b) => a + b, 0);

export class Account {
  constructor(kept) {
    this.open = none(); // since the last coal was paid for
    this.spent = none(); // for all that has been
    Object.assign(this, { trains: 0, tons: 0, brought: 0, earned: 0, owed: 0, seconds: 0 });
    this.last = null;
    const number = (x) => (Number.isFinite(x) ? max(0, x) : 0);
    if (!kept) return;
    for (const k in this.open) { this.open[k] = number(kept.open?.[k]); this.spent[k] = number(kept.spent?.[k]); }
    for (const k of ["trains", "tons", "brought", "earned", "owed", "seconds"]) this[k] = number(kept[k]);
  }
  get kept() { const { open, spent, trains, tons, brought, earned, owed, seconds } = this; return { open, spent, trains, tons, brought, earned, owed, seconds }; }
  // So many seconds at work, with those who are hired. A minute here is a minute there.
  pass(seconds, crew) {
    const days = seconds / (HOURS * 3600);
    this.seconds += seconds;
    this.open.wages += wage(crew) * days;
    this.open.wear += wearing * days;
    this.open.upkeep += rates.upkeep * days;
  }
  wood(kg) { this.open.wood += (rates.cord * kg) / CORD; }
  lose(tons) { this.open.coal += rates.coal * tons; }
  repair(what) { this.open.repairs += rates[what] ?? 0; }
  get running() { return sum(this.open); }
  // Coal has fallen into the bunker. Gives what it brought, all the costs, and what is left in whole cents.
  // What the money does not cover is owed, and goes off the next.
  deliver(tons) {
    const { open, owed } = this, costs = Object.fromEntries(Object.entries(open).map(([k, v]) => [k, round(v)]));
    const price = round(rates.ton * tons), left = price - sum(costs), pay = max(0, left - owed);
    for (const k in open) this.spent[k] += costs[k];
    this.owed = max(0, owed - left);
    this.open = none();
    this.trains++;
    this.tons += tons;
    this.brought += price;
    this.earned += pay;
    return (this.last = { tons, price, costs, left, owed, pay, cleared: min(owed, max(0, left)) });
  }
}
