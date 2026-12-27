// The tide beside the weather: how high the water stands, and whether it comes or goes. The title has
// the high and low waters of the day, as a tide table gives them.
import { FOOT, feet, pace, table, tideAt } from "./tide.js";

const SLACK = 0.06; // metres an hour below which the water stands
const minus = (n) => n.toFixed(1).replace(/^-(0\.0)$/, "$1").replace("-", "−");
// The time of day as the clocks of the town had it.
export function clock(at) {
  const minutes = Math.round((at - Math.floor(at)) * 1440) % 1440, h = Math.floor(minutes / 60);
  return `${h % 12 || 12}:${String(minutes % 60).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
}
export function told(at) {
  const high = feet(tideAt(at)), run = pace(at), way = Math.abs(run) < SLACK ? "slack" : run > 0 ? "rising" : "falling";
  return { high, way, rows: table(at).map((row) => ({ ...row, feet: feet(row.z), clock: clock(row.at) })) };
}
export function tideGauge() {
  const box = document.getElementById("tide"), text = box.querySelector("b");
  let last = null;
  return (at) => {
    const minute = Math.floor(at * 1440 + 1e-6);
    if (minute === last) return;
    last = minute;
    const { high, way, rows } = told(at), metres = (high * FOOT).toFixed(1).replace("-", "−");
    text.textContent = `${minus(high)} ft`;
    box.className = way;
    const word = way === "slack" ? "slack water" : way;
    box.title = [`Tide ${minus(high)} ft (${metres} m) over the mean lower low water, ${word}.`,
      ...rows.map((row) => `${row.high ? "High" : "Low"} ${row.clock}, ${minus(row.feet)} ft`),
      "Worked out from the sun and the moon. The wind of the day is not in it."].join("\n");
    box.setAttribute("aria-label", `Tide: ${minus(high)} feet, ${word}`);
  };
}
