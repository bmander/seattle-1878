// The table of sky.js, out of the skies of the walk: for some heights of the sun, after noon and
// before it, the colour at the top of the screen and one from halfway up the
// sky. The horizon is paler, but below it the walk has dark ground.
import { palette } from "../daylight.js";
import { sunAt } from "../sun.js";
import { HOUR, WALK, dayOf } from "../time.js";
import { filmed } from "./film.js";

const HEIGHTS = [-18, -12, -9, -7, -5, -3, 0, 4, 8, 16, 25, 55, 90];
const row = (alt, after) => {
  const { top, high } = palette(Math.min(alt, 55), after);
  return [alt, ...[top.map((v, i) => (v + high[i]) / 2), high].map((c) => filmed(c.map((v) => 255 * v)).map(Math.round))];
};
export const skies = () => ({ dusk: +sunAt(dayOf(WALK), HOUR).alt.toFixed(2), after: HEIGHTS.map((alt) => row(alt, true)), before: HEIGHTS.map((alt) => row(alt, false)) });
