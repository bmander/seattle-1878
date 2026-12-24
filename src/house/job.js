import { day, decimal } from "../time.js";
// Building the house of a bill: the wagons that take the lumber from the wharf to the lot,
// and the carpenters who put it up, one stick after the other. No picture and no clock here,
// only what is done, what comes next, and what it has to wait for. seattle/orders.py says
// which stick goes up after which, and from which piece it is cut.
const { min, max, floor } = Math;
export const LOAD = 640; // board feet, wet, that two horses can take up the hill
const LOADS = 2, PER_DAY = 24; // loads in a day, and working days for the house
export const DAY = 1 / 365;
export const EPS = DAY * 0.3; // dates are rounded, and one so close to a day means that day
export const feet = ({ thick, wide, long }) => (thick * wide * long) / 12;
// Working days from a date on, without the Sundays. 2 June 1878 was one.
const SUNDAY = decimal("1878-06-02");
const sunday = (year) => { const k = Math.round((year - SUNDAY) / DAY); return ((k % 7) + 7) % 7 === 0; };
function* workdays(from) {
  for (let i = 0; ; i++) if (!sunday(from + i * DAY)) yield from + i * DAY;
}
const nth = (from, n) => { const days = workdays(from); while (n--) days.next(); return days.next().value; };
// How many of a rising list lie at or below x.
const upTo = (list, x) => { let a = 0, b = list.length; while (a < b) { const m = (a + b) >> 1; if (list[m] <= x) a = m + 1; else b = m; } return a; };
// What one does with it, and what it is called.
const deeds = {
  sill: "Lay the next sill", girder: "Lay the girder", joist: "Set the next joist", "corner post": "Raise the corner post", stud: "Nail up the next stud", plate: "Nail on the plate",
  header: "Nail in the header", ribbon: "Nail on the ribbon", "ceiling joist": "Set the next ceiling joist", rafter: "Raise the next rafter", "ell rafter": "Raise the next rafter", "ridge board": "Set the ridge board",
  "wall board": "Nail on the next wall board", "roof board": "Nail on the next roof board", "floor board": "Lay the next floor board", siding: "Nail on the next siding", "eave board": "Nail on the eave board",
  "corner board": "Nail on the corner board", casing: "Nail on the casing", bricks: "Lay the next bricks", shingles: "Nail on a course of shingles", window: "Set the next window", door: "Hang the next door", steps: "Put up the steps",
};

// Why the work stands still, for the carpenters and for the paper.
export function reason({ bill, waits, missing, driven }) {
  if (waits === "wagons") return "The lumber is still on the wharf. Somebody has to send the wagons.";
  if (waits === "works") return `The windows and doors are missing. The list for ${bill.data.works.name} has not gone out.`;
  if (waits !== "lumber") return "";
  const [q] = missing;
  return q ? `The mill has not sawn the ${q.thick} × ${q.wide} of ${q.long} feet yet.` : driven ? "The wagon is yours, and nobody else brings the next load." : "The next wagon is on its way.";
}

export class Job {
  constructor(bill) {
    const { data, lines } = bill, { order, sticks, pieces, extras, site } = data;
    this.bill = bill;
    this.sent = false; // whether the wagons have been sent for
    this.hauled = 0; // loads at the lot
    this.up = 0; // items of the order of work that are done
    this.carried = 0; // loads on the wagon of a visitor. They come after those at the lot
    this.driven = false; // whether a visitor has the wagon
    this.total = order.length;
    this.stages = data.stages;
    this.dates = { ordered: decimal(data.ordered), sawn: decimal(data.sawn), haul: decimal(site.haul), frame: decimal(site.frame), until: site.until, ready: decimal(data.works.ready) };

    // When each piece is first cut into. A spare board goes with the last one of its line.
    const rank = new Map(order.map((i, k) => [i, k]));
    const first = pieces.map(([line, ...cuts]) => ({ line, first: min(...cuts.map((i) => rank.get(i))) }));
    data.lines.forEach(({ spare }, line) => {
      const last = max(...first.filter((q) => q.line === line).map((q) => q.first));
      for (let i = 0; i < spare; i++) first.push({ line, first: last });
    });
    this.pieces = first.map((q, i) => ({ ...q, i })).sort((a, b) => a.first - b.first || a.line - b.line);
    this.begun = this.pieces.map((q) => q.first);
    // A wagon takes what is wanted next.
    this.loads = [];
    let load = null;
    this.pieces.forEach(({ line }, i) => {
      const more = feet(lines[line]);
      if (!load || load.feet + more > LOAD) this.loads.push((load = { feet: 0, to: 0, lines: new Set() }));
      load.feet += more;
      load.to = i + 1;
      load.lines.add(line);
    });
    this.loadDays = this.loads.map((_, i) => nth(this.dates.haul, floor(i / LOADS)));
    const days = Array.from({ length: PER_DAY }, (_, i) => nth(this.dates.frame, i));
    this.days = order.map((_, k) => days[floor((k * PER_DAY) / order.length)]);
    // The same with the hour, for a house that rises while the days go by. A day that has
    // come shows all of its work, and nothing of the next.
    const ends = new Map();
    this.days.forEach((at, k) => { if (ends.has(at)) ends.get(at)[1] = k; else ends.set(at, [k, k]); });
    this.hours = this.days.map((at, k) => { const [from, to] = ends.get(at); return at + EPS * (1.8 * ((k - from + 1) / (to - from + 1)) - 1); });
    // The load that has to be there for an item of the order. An item may be cut from a piece
    // that is in use already.
    const came = new Map(this.pieces.map(({ i }, at) => [i, this.loads.findIndex((q) => q.to > at)]));
    const by = new Map(pieces.flatMap(([, ...cuts], i) => cuts.map((stick) => [stick, came.get(i)])));
    this.needs = order.map((i) => by.get(i) ?? -1);
    this.items = order.map((i) => (i < sticks.length ? { stick: sticks[i], name: data.parts[sticks[i][0]].name } : { extra: extras[i - sticks.length], name: extras[i - sticks.length][0] }));
  }

  // --- What has to be waited for. ---
  get done() { return this.up === this.total; }
  // The next load can go when all that belongs on it lies on the wharf.
  get loading() { return this.sent && this.ready(0); }
  // The same for the load after so many others.
  ready(n) { const load = this.loads[this.hauled + n]; return !!load && [...load.lines].every((i) => this.bill.stacked.includes(i)); }
  get waits() {
    if (this.done) return "done";
    if (!this.sent) return "wagons";
    if (this.needs[this.up] >= this.hauled) return "lumber";
    return ["window", "door"].includes(this.items[this.up].name) && !this.bill.asked ? "works" : null;
  }
  // What the next load waits for, as lines of the bill that are not sawn.
  get missing() { return this.sent && this.hauled < this.loads.length ? [...this.loads[this.hauled].lines].filter((i) => !this.bill.stacked.includes(i)).map((i) => this.bill.lines[i]) : []; }
  get deed() { return this.done ? "" : deeds[this.items[this.up].name]; }
  stageAt(k = this.up) { return this.stages.find((q) => k < q.to) ?? this.stages.at(-1); }

  // --- One step on. The date on which it happens, or null if it cannot. ---
  get nextLoad() { return this.loading ? this.loadDays[this.hauled] : null; }
  get nextItem() { return this.waits ? null : this.days[this.up]; }
  // The day on which the last thing happened.
  get latest() { return max(this.sent ? this.dates.haul : this.dates.sawn, this.loadDays[this.hauled - 1] ?? 0, this.days[this.up - 1] ?? 0); }
  get finished() { return day(this.days.at(-1)); }
  // What a load is made of, in words.
  cargo(i) {
    const n = this.count(this.until(i), this.until(i + 1));
    const kinds = new Map();
    this.bill.lines.forEach(({ thick, wide }, line) => { if (n[line]) kinds.set(`${thick} × ${wide}`, (kinds.get(`${thick} × ${wide}`) ?? 0) + n[line]); });
    return [...kinds].map(([size, some]) => `${some} of ${size}`).join(", ");
  }
  haul() { if (!this.loading) return false; this.hauled++; return true; }
  build() { if (this.waits) return false; this.up++; return true; }

  // --- What is to be seen on a date. ---
  // As long as nobody has brought lumber for it, the house goes up without the visitor.
  get own() { return this.bill.stacked.length > 0; }
  shown(year) {
    if (year < this.dates.ordered - 4 * DAY || year >= this.dates.until) return { hauled: 0, up: 0, taken: 0 };
    const loads = upTo(this.loadDays, year + EPS);
    if (!this.own) return { hauled: loads, taken: loads, up: upTo(this.hours, year + EPS) };
    const hauled = min(this.hauled, loads);
    // taken counts what has left the wharf, with what is under way.
    return { hauled, taken: hauled + (hauled === this.hauled ? this.carried : 0), up: min(this.up, upTo(this.done ? this.hours : this.days, year + EPS)) };
  }
  // Pieces at the lot that nobody has cut yet, by the lines of the bill.
  stock({ hauled, up }) {
    return this.count(upTo(this.begun, up - 1), this.until(hauled));
  }
  // Pieces that have left the wharf.
  gone(hauled) { return this.count(0, this.until(hauled)); }
  // How many pieces the first loads have, that many of them.
  until(loads) { return loads ? this.loads[loads - 1].to : 0; }
  count(from, to) {
    const n = this.bill.lines.map(() => 0);
    for (let i = from; i < to; i++) n[this.pieces[i].line]++;
    return n;
  }

  get kept() { return { sent: this.sent, hauled: this.hauled, up: this.up }; }
  restore(kept) {
    const whole = (n, most) => (Number.isInteger(n) ? max(0, min(n, most)) : 0);
    this.sent = kept?.sent === true;
    // Nothing that could not have happened.
    const { hauled, up } = this.sent ? { hauled: whole(kept.hauled, this.loads.length), up: whole(kept.up, this.total) } : { hauled: 0, up: 0 };
    this.hauled = this.up = this.carried = 0;
    while (this.hauled < hauled && this.haul());
    while (this.up < up && this.build());
  }
}
