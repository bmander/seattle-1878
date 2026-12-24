import miller from "../../data/orders/miller.json" with { type: "json" };
import { Job } from "../house/job.js";
// A bill of lumber: all that a building needs, in many sizes, sawn as one order. The mill
// saws a few pieces of every size while one watches or works, and the crew then sees to the
// rest of that lot and stacks it on the wharf. seattle/orders.py works out the bill from the
// frame of the house.
export const bills = { miller };

// So many of a lot are sawn here, and have to be before it counts as done.
export const sample = (lot) => (lot <= 50 ? 1 : lot <= 150 ? 2 : 3);
const feet = ({ thick, wide, long }) => (thick * wide * long) / 12;

export class Bill {
  constructor(data) {
    this.data = data;
    this.id = data.id;
    // Each line is an order like those of the yard: want and have are the pieces sawn here.
    this.lines = data.lines.map(({ want: lot, thick, wide, long, dressed, for: uses }, at) => ({
      text: uses[0], uses, at, thick, wide, long, dressed, vessel: data.name, lot, want: sample(lot), have: 0,
    }));
    this.stacked = []; // the lots on the wharf, by their lines, in the order in which they came
    this.asked = false; // whether the sash works have their part of the order
    this.job = new Job(this); // the house that is built of it
  }
  get open() { return this.lines.filter((q) => q.have < q.want); }
  get done() { return this.lines.length - this.open.length; }
  get next() { return this.lines.find((q) => q.have < q.want) ?? null; }
  get pieces() { return this.lines.reduce((n, q) => n + q.lot, 0); }
  get feet() { return this.lines.reduce((n, q) => n + q.lot * feet(q), 0); }
  // What was stacked on the wharf, counted.
  get tallied() { return this.stacked.reduce((n, i) => n + this.lines[i].lot, 0); }
  // One more piece from the saws. Tells whether the lot is done with it.
  add(line) {
    if (++line.have < line.want) return false;
    this.stack(line);
    return true;
  }
  stack(line) {
    line.have = line.want;
    if (!this.stacked.includes(line.at)) this.stacked.push(line.at);
  }

  // As if nobody had ever taken it.
  clear() {
    for (const q of this.lines) q.have = 0;
    this.stacked = [];
    this.asked = false;
    this.job.restore(null);
  }

  // What a browser keeps between two visits. Lots that were begun are begun again.
  get kept() { return { stacked: [...this.stacked], asked: this.asked, job: this.job.kept }; }
  restore(kept) {
    if (!Array.isArray(kept?.stacked)) return;
    for (const i of kept.stacked) if (this.lines[i]) this.stack(this.lines[i]);
    this.asked = kept.asked === true;
    this.job.restore(kept.job);
  }
}
