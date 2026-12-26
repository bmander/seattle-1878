// The office of the Western Union at Second and Cherry, for whoever carries its telegrams. The
// room is that of the telephone exchange, see exchange/exchangePlan.js: Polk's directory of
// 1887 has both companies on that corner. Metres in the frame of the house, s east, l north.
import { outside } from "../exchange/exchangeFloors.js";
import { counter, END, FLOOR, house, START } from "../exchange/exchangePlan.js";

// The directory that gives the addresses is of 1887, and so is the bicycle. The room has a
// barber in the spring of 1888. OPENED is the date of ?station=telegraph.
export const FROM = 1887, UNTIL = END, OPENED = 1887.4;
export const stands = (year) => year >= FROM && year < UNTIL;
// Earlier the counter is there, but nobody has the list of addresses for it.
export const early = (year) => year >= START && year < FROM;

// What a messenger gets for one message, in cents. See docs/telegraph.md.
export const PAY = 2;

// Before the counter, on the side of the public, looking west over it.
export const COUNTER = { at: [counter.s[1] + 0.62, 4.2], look: [Math.PI, -0.42], reach: 1.2 };
export const LETTER = [counter.s[1] - 0.16, 4.72, counter.z]; // where the next telegram lies
export const floor = FLOOR;

// The bicycle leans at the east wall under the window, beside the door: the place of its rear
// wheel, and the way it faces.
export const RACK = { at: outside(house.s[1] + 0.52, 1.0), yaw: Math.PI / 2, tilt: 0.16 };
