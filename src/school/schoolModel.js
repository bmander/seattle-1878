import { rooms } from "../machinery/rooms.js";
import { plate } from "../machinery/workshop.js";
import { above, halls, paneMaterial } from "./schoolPaint.js";
import { angle, FLOOR, outside } from "./schoolPlan.js";
import { buildStorey, buildStairs } from "./schoolHalls.js";
import { buildClimb, buildClockRoom, buildSpire } from "./schoolTower.js";
// The halls and the clock tower of the brick Central School, put together part by part when somebody
// comes near.
export const builders = [
  ["first", buildStorey(0), halls], ["second", buildStorey(1), halls], ["third", buildStorey(2), halls], ["stairs", buildStairs, halls], ["climb", buildClimb, halls],
  ["clock", buildClockRoom, above], ["spire", buildSpire, above],
];
export function schoolModel(scene) {
  const pane = paneMaterial();
  return rooms(scene, { name: "Central School", at: outside(0, 0), floor: FLOOR, angle, builders, more: ({ hang }) => ({ pane: (...at) => hang(plate(pane, ...at)) }) });
}
