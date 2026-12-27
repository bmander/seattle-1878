// A messenger's round: a telegram from the counter, a name on the delivery sheet, and the pay
// for it. Where one stands in it is told by what one carries, so it survives a closed page.
import { chance } from "../maths.js";
import { oclock } from "../time.js";
import { addresses, byId, within } from "./addresses.js";
import { PAY, stands } from "./telegraphPlan.js";

export class Round {
  constructor(stock) { this.stock = stock; }
  get telegram() { return this.stock.find("telegram"); }
  get receipt() { return this.stock.find("receipt"); }
  // Whom the telegram is for, or null.
  get goal() { return this.telegram && byId(this.telegram.address); }
  // The list goes round from the level streets to the hill, and after that in a mixed order, so
  // that everybody has had one before anybody has another.
  next(year) {
    const there = addresses.filter((q) => within(q, year)), n = this.stock.count("taken"), turn = Math.floor(n / there.length);
    return there.map((q, i) => [turn ? chance(i + 1, turn) : i, q]).sort(([a], [b]) => a - b)[n % there.length]?.[1] ?? null;
  }
  ask(year) {
    if (!stands(year) || this.telegram || this.receipt) return null;
    const to = this.next(year), number = this.stock.count("taken") + 1;
    if (!to) return null;
    this.stock.trade({ did: "taken", put: { id: "telegram-" + number, kind: "telegram", address: to.id, number, title: to.to, lines: [`${to.of}. ${to.street}.`, `Western Union message No. ${number}, sealed. Take it to the door and have the sheet signed.`] } });
    return to;
  }
  // Back over the counter, undelivered and unpaid.
  back() { return !!this.telegram && this.stock.trade({ take: this.telegram.id }); }
  // Whether it can be handed over: here, at this date.
  due(x, y, year, reach) {
    const to = this.goal;
    return !!to && stands(year) && within(to, year) && Math.hypot(x - to.at[0], y - to.at[1]) < reach;
  }
  deliver(hour) {
    const to = this.goal, { id, number } = this.telegram ?? {};
    if (!to) return null;
    const time = oclock(hour);
    this.stock.trade({ take: id, put: { id: "receipt-" + number, kind: "receipt", number, title: "Delivery sheet, signed", lines: [`Message No. ${number}, ${to.to}, ${to.street}. Received at ${time}.`, `Worth ${PAY} cents at the counter of the Western Union, Second and Cherry.`] } });
    return { to, time };
  }
  collect() { return this.receipt && this.stock.trade({ take: this.receipt.id, pay: PAY, did: "delivered" }) ? PAY : 0; }
}
