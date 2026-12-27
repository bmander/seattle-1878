// The sky of a visit with a link, which has no photo: that of its date and hour, without the
// weather, which nobody knows before its file has come.
import { FIRST } from "../years.js";
import { YEAR, sunAt } from "../sun.js";

// table: { dusk, after, before } from skies.mjs, which build.mjs puts into the page. Gives the
// colours at the top and at the bottom of the screen.
export function skyAt({ year, hour }, { dusk, after, before }) {
  // Without an hour it is evening, with the sun as far down as in that of the walk.
  const alt = hour === null ? dusk : sunAt((year - FIRST) * YEAR, hour).alt, rows = hour === null || hour >= 12 ? after : before;
  const i = Math.max(1, rows.findIndex(([at]) => at >= alt)), [a, ...from] = rows[i - 1], [b, ...to] = rows[i], t = Math.min(1, Math.max(0, (alt - a) / (b - a)));
  return from.map((color, k) => color.map((v, n) => Math.round(v + (to[k][n] - v) * t)));
}
