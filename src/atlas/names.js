// The names on the map that belong to no building: the waters, the hills and the places round the
// town. Each shows between two scales, in pixels to a metre.
import { toScene } from "../coords.js";
import { PLATTED, suburbs } from "../placeName.js";

const at = (lat, lng) => { const p = toScene({ lat, lng, alt: 0 }); return [p.x, -p.z]; };
const any = -Infinity, end = Infinity;
export const waters = [
  ["Elliott Bay", [-790, -120], 0.2, end], ["Elliott Bay", at(47.604, -122.373), 0.035, 0.2], ["Puget Sound", at(47.62, -122.468), 0, 0.12],
  ["Lake Union", at(47.6395, -122.3335), 0.06, 1], ["Lake Washington", at(47.612, -122.2525), 0, 0.5], ["Green Lake", at(47.6785, -122.339), 0.09, 1],
  ["Salmon Bay", at(47.659, -122.374), 0.09, 1], ["Duwamish River", at(47.539, -122.3275), 0.09, 1],
].map(([name, at, least, most]) => ({ name, at, least, most }));

const homes = new Map(suburbs.map(([name, x, y]) => [name, [x, y]]));
// Land that has always been there. `from` is the year of the name where the walk begins before it.
const lands = [
  ["Seattle", [-250, -450], 0, 0.1, PLATTED], ["Alki Point", [-7060, 230], 0.028, 0.9], ["Duwamish Head", [-4230, 560], 0.09, 0.9],
  ["Queen Anne Hill", at(47.6375, -122.3575), 0.07, 0.6], ["Magnolia Bluff", at(47.646, -122.4), 0.05, 0.6], ["West Point", at(47.6625, -122.428), 0.07, 0.9],
  ["Capitol Hill", at(47.6275, -122.3165), 0.12, 0.6, 1901], ["First Hill", at(47.608, -122.3235), 0.12, 0.6], ["Beacon Hill", at(47.574, -122.31), 0.06, 0.6],
  ["Mercer Island", at(47.565, -122.227), 0, 0.3], ["Bainbridge Island", at(47.645, -122.54), 0, 0.2], ["Vashon Island", at(47.45, -122.465), 0, 0.2],
];
// `town` marks what has its name from its houses, and shows once some of them stand.
export const places = [
  ...lands.map(([name, at, least, most, from = any]) => ({ name, at, least, most, from, to: end })),
  ...[...homes].filter(([name]) => name !== "Woodland Park").map(([name, at]) => ({ name, at, least: 0.045, most: 0.6, from: any, to: end, town: true })),
];

// What the search box finds out there, with a place on which to stand.
export const country = [
  { name: "Alki Point", at: at(47.577059, -122.418144) },
  ...["West Seattle", "Ballard", "Fremont", "Latona", "Brooklyn", "Ravenna Park", "Yesler", "Madison Park", "Leschi", "South Seattle"].map((name) => ({ name, at: homes.get(name) })),
];
