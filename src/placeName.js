import corners from "../public/survey/corners.json" with { type: "json" };
import { gridBearing } from "./coords.js";

// The part of town around a position on the ground, in scene metres.
export function region({ x, y }, terrain) {
  const [u, v] = terrain.local(x, y);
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

const winds = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"];

// The compass point nearest to a bearing in degrees.
export const wind = (bearing) => winds[((Math.round(bearing / 45) % 8) + 8) % 8];

// The street corner nearest to a position. Out on the wharves and in the
// country beyond the streets, the way one stands from the last corner.
export function nearestCorner({ x, y }) {
  let best, reach = Infinity;
  for (const corner of corners) {
    const d = Math.hypot(x - corner.at[0], y - corner.at[1]);
    if (d < reach) [best, reach] = [corner, d];
  }
  if (reach < 150) return { way: "Near", name: best.name };
  const away = Math.atan2(y - best.at[1], x - best.at[0]);
  return { way: `${wind(gridBearing - (away * 180) / Math.PI)} of`, name: best.name };
}
