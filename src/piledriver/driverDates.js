import { WALK, YEAR } from "../time.js";
// Where the pile driver lies, and when. This is all that the walk needs to know before somebody
// comes near. The rest of its plan is in driverPlan.js.
export const SITE = [-420, -18], SEEN = 700; // metres from which one sees it

// A Monday. The work begins after the photographs of June 1878, which show open water here, and by the
// time that the record gives to the wharf it is long done.
export const DAY = 1 / YEAR;
export const START = 1878.6304, END = 1882.5;
export const DAILY = 12; // piles that a crew drives in ten hours, see docs/pile-driver.md
export const driven = (i) => START + (Math.floor(i / DAILY) + (0.35 + (0.5 * (i % DAILY)) / DAILY)) * DAY;
export const afloat = (year) => year >= WALK - 0.12 && year < END;
