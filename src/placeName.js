import corners from "../public/survey/corners.json" with { type: "json" };
import { gridBearing } from "./coords.js";

const winds = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"];
// The compass point nearest to a bearing in degrees.
export const wind = (bearing) => winds[((Math.round(bearing / 45) % 8) + 8) % 8];

// Koch's view and the maps of 1884 to 1893 reach far beyond the town of 1878.
export const GROWN = 1884.6;
export const suburbs = [["Ballard", 507, 7400], ["Fremont", 1650, 4450], ["Latona", 3450, 3950], ["Brooklyn", 4200, 3750], ["Ravenna Park", 5609, 4150], ["Yesler", 5613, 2961],
  ["Woodland Park", 2216, 6712], ["Interbay", -300, 5500], ["West Seattle", -4500, 300], ["South Seattle", -1720, -4120], ["Madison Park", 5200, 280],
  ["Leschi", 2500, -2700], ["Kirkland", 12300, 1400], ["Houghton", 11200, -255]];
// The first plats, with the first names of streets, are of 23 May 1853. Before them there is the
// village on the point, and the forest and the marsh about it.
export const PLATTED = 1853.39;
// Across the bay to the west: the point where the party of 1851 landed, and the head north-east of
// it, on which the town of West Seattle was laid out from 1888.
export function across(x, y, year) {
  if (x > -3500 || y < -2700) return null;
  if (x < -5384 && y > -800) return "Alki Point";
  return year < 1888.3 ? (y > -1200 ? "Duwamish Head" : "Woods south of Alki") : "West Seattle";
}
function unplatted(x, y, [u, v]) {
  if (u > -90 && u < 60 && v > -330 && v < 40) return "Dzidzilalich";
  if (u >= 60 && u < 330 && v > -330 && v < -5) return "Salt marsh";
  return x < -265 ? "Elliott Bay" : "Forest";
}
function beyond(x, y) {
  // Latona and Brooklyn reach farther south than Fremont, down to Portage Bay.
  if (y > 4000 || (y > 3600 && x > 2200) || (y > 3100 && x > 3650) || y < -3300 || x < -2500 || x > 4300 || (x > 2300 && y < -1900)) {
    let best, reach = Infinity;
    for (const [name, a, b] of suburbs) if (Math.hypot(x - a, y - b) < reach) [best, reach] = [name, Math.hypot(x - a, y - b)];
    return best;
  }
  if (y > 1560 && x < 60) return "Queen Anne Hill";
  if (y > 1060 && x >= 60 && x < 1100) return "Lake Union";
  if (x > 155 && x < 1100 && y > 200) return "East of Denny Hill";
  if (x >= 1100) return y > -250 ? (x < 2050 ? "Capitol Hill" : "Madison Street") : y > -1900 ? "Central District" : "Beacon Hill";
  if (y < -1000 && x < -200) return "Tide flats";
  if (y < -1000 && y > -1500 && x > 0) return "Jackson Street";
  return null;
}

// The part of town around a position on the ground, in scene metres.
export function region({ x, y }, terrain, year = 1878) {
  const west = across(x, y, year);
  if (west) return west;
  const later = year >= GROWN && beyond(x, y);
  if (later) return later;
  if (year < GROWN && x < -1700 && y < -2300) return x < -3500 && y > -3300 ? "Pigeon Point" : "Mouth of the Duwamish";
  const [u, v] = terrain.local(x, y);
  if (year < PLATTED) return unplatted(x, y, [u, v]);
  if (terrain.onPier(x, y)) return x < -479 ? "Yesler’s Wharf" : "Yesler’s Mill";
  if (terrain.coalWharf(x, y) !== null || terrain.planks(u, v) !== null) return "Waterfront";
  if (y < -1168 || (y < -944 && x >= 78)) return "Beacon Hill";
  if (x > 155 && y > 200) return "Woods toward Lake Union";
  // Up the coast from Lenora, whose line runs from the bay to the north-east.
  if (y > 757 + (x + 374) * 0.295) return "Belltown";
  if (y > 352) return "Denny Hill";
  if (y > 199) return "Pike valley";
  if (y > -124) return x < -265 ? "Waterfront" : x > 155 && y < -40 ? "First Hill" : "University Hill";
  if (terrain.inGulch(x, y)) return "The Gulch";
  if (v > -12) return northOfMill(x, y, u);
  return southOfMill(x, y, u, v, terrain);
}

function northOfMill(x, y, u) {
  if (y > -560) return x < -265 ? "Waterfront" : "First Hill";
  return u < 150 ? "Pioneer Place" : "First Hill";
}

// In metres east (u) and north (v) of Mill & Commercial.
function southOfMill(x, y, u, v, terrain) {
  if (u > 303 && v > -188) return "First Hill";
  if (u > 303 || (u > 235 && v < -188) || terrain.nearCreek(x, y, 25)) return "Gas Cove";
  if (v < -262 || (u > 42 && v < -215)) return "South peninsula";
  return u > 42 ? "Lava Beds" : "Commercial Street";
}

const TURNED = new Map(corners.map(({ name }) => [name.split(" & ").reverse().join(" & "), name]));

// The street corner nearest to a position. Out on the wharves and in the
// country beyond the streets, the way one stands from the last corner. From 1884 on
// the crossings are those of the later streets, once they are there.
export function nearestCorner({ x, y }, year = 1878, later = null) {
  let best, reach = Infinity;
  for (const corner of year >= GROWN && later ? later : corners) {
    if (corner.start > year || corner.end <= year) continue;
    const d = Math.hypot(x - corner.at[0], y - corner.at[1]);
    if (d < reach) [best, reach] = [corner, d];
  }
  // The later streets may name a corner the other way round. One and the same keeps its name.
  if (later) best = { ...best, name: TURNED.get(best.name) ?? best.name };
  const the = year < PLATTED ? " the later" : "";
  if (reach < 150) return { way: "Near" + the, name: best.name };
  const from = ([a, b]) => wind(gridBearing - (Math.atan2(y - b, x - a) * 180) / Math.PI);
  // Across a lake or the bay the last corner says nothing.
  const pioneer = [-335, -590], far = Math.hypot(x - pioneer[0], y - pioneer[1]);
  if ((later && year >= GROWN && reach > 1000) || across(x, y, year)) return { way: `${Math.round(far / 1000)} km ${from(pioneer).toLowerCase()} of${the}`, name: "Pioneer Place" };
  return { way: `${from(best.at)} of${the}`, name: best.name };
}
