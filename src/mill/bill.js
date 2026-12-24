import miller from "../../data/orders/miller.json" with { type: "json" };
// A bill of lumber: all that a building needs, in many sizes, sawn as one order. The mill
// saws a few pieces of every size while one watches or works, and the crew then sees to the
// rest of that lot. seattle/orders.py works out the bill from the frame of the house.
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
  }
  get open() { return this.lines.filter((q) => q.have < q.want); }
  get done() { return this.lines.length - this.open.length; }
  get next() { return this.lines.find((q) => q.have < q.want) ?? null; }
  get pieces() { return this.lines.reduce((n, q) => n + q.lot, 0); }
  get feet() { return this.lines.reduce((n, q) => n + q.lot * feet(q), 0); }
}
