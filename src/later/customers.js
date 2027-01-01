// The light of the first station as it is just now. Who hangs on which of its wires, with how many
// lamps, and how bright they burn. The houses and the street lamps read LIVE and STREET in their
// shaders. As long as nobody works the station, all is as it should be. Who does, see
// lightworks/running.js, sets it.
//
// The company had contracts for 250 lamps, and could feed 600. How many each house took, and that
// there were three wires, are our guesses.
import { STREET } from "../streetLight.js";
import { CURRENT, MOST } from "./wiring.js";

// For each day of CURRENT the wire on which the houses of that day hang, and their lamps.
const days = [["shed", 11], ["stores", 80], ["stores", 95], ["hotels", 120], ["stores", 70]];
if (days.length !== CURRENT.length) throw Error("A day of the electric light has no wire");
export const LAMPS = { streets: 16, streetsFrom: 1886.67 };
export const circuitOf = (service) => days[service - 1]?.[0] ?? null;
export const lampsOn = (id, year) => (id === "streets" ? (year >= LAMPS.streetsFrom ? LAMPS.streets : 0) : days.reduce((n, [wire, lamps], i) => n + (wire === id && year >= CURRENT[i] ? lamps : 0), 0));

// Three numbers for each day: how bright the lamps are against what they should be, what share of them
// is whole, and what share of the people has lit a flame, since there is no current.
export const LIVE = new Float32Array(3 * (MOST + 1));
export { STREET };
export function steady() {
  for (let i = 0; i <= MOST; i++) LIVE.set([1, 1, 0], 3 * i);
  STREET.value = 1;
}
steady();
// light(id) tells the three numbers of a wire. Tells whether any of them has changed enough to be seen.
export function shine(light) {
  let changed = false;
  const put = (i, v) => { if (Math.abs(LIVE[i] - v) > 0.004) changed = true; LIVE[i] = v; };
  days.forEach(([id], i) => light(id).forEach((v, k) => put(3 * (i + 1) + k, v)));
  const [bright, whole] = light("streets"), now = bright * whole;
  if (Math.abs(now - STREET.value) > 0.004) changed = true;
  STREET.value = now;
  return changed;
}
