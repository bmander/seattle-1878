import { when } from "../time.js";
import { MILLED } from "../years.js";
// Where Yesler's mill and the house on Fourth Street are, and when. This is all that the walk needs
// to know before somebody comes near either of them. See order.js for what comes then.

// Metres from the walls of the hall within which its machines are drawn, and from which they are made.
// Beyond that one sees the hall itself, which mill.py bakes, and nothing of what is within.
export const DRAWN = 170, MADE = 300;
const NEAR = 380; // the same from which their code is fetched
const LOT = 480; // and from the lot of the house. One that the crew builds alone shows from 350 m, see house/building.js
const LONG = 62, HALF = 7; // the hall, from its west end and from its ridge
const { cos, hypot, max, abs, sin } = Math;

// Metres from the walls of the hall.
export function toMill({ origin: [ox, oy], angle }, x, y) {
  const dx = x - ox, dy = y - oy, s = cos(angle) * dx + sin(angle) * dy, l = cos(angle) * dy - sin(angle) * dx;
  return hypot(max(0, -s, s - LONG), max(0, abs(l) - HALF));
}
// What data/orders/miller.json and millPlan.js tell of the lot and of the places at the machines, whose
// links have to be known before those come.
export const order = { id: "miller", at: [-30.5, -279.7] };
export const places = ["fire", "engine", "logs", "saw", "finish", "edger", "trim"];

// What a visitor has stacked for the house, from one visit to the next.
const STORE = "sea1878.orders.v1";
export const stored = {
  get(id) {
    try { return JSON.parse(localStorage.getItem(STORE))?.[id]; } catch { /* It begins anew. */ }
  },
  set(id, kept) {
    try { localStorage.setItem(STORE, JSON.stringify({ [id]: kept })); } catch { /* It holds until the page closes. */ }
  },
};

const milled = (year) => year >= MILLED[0] && year < MILLED[1];
// How the walk expects the mill, the house and the wagon, see workplaces.js.
export function millworks(driver) {
  const { city: { waterfront }, pose } = driver;
  // The house of a visitor's own lumber shows from everywhere, and so does its wagon.
  const own = stored.get(order.id)?.stacked?.length > 0;
  const near = () => own || toMill(waterfront, pose.x, pose.y) < NEAR || hypot(pose.x - order.at[0], pose.y - order.at[1]) < LOT;
  return {
    name: "mill", has: (id) => milled(when.goal) && places.includes(id),
    needed: () => (milled(when.now) || milled(when.goal)) && near(),
    load: () => import("./order.js"), make: (code) => code.order(driver),
  };
}
