// The electric light in the houses. A record says with "wired" from which day its lamps burn on
// the current of a station. The days are kept here in a list, and a corner of a house has only the
// number of its day, in five bits that its surface and its paint leave free. So a house takes no
// more room for it, and the shader looks up in SERVICE whether the current is on, see facade.js.
//
// The first station, of 22 March 1886, and those who took its light. docs/electric-light.md has the
// sources, and says which of these days are guesses.
import { houseDay } from "./days.js";

export const CURRENT = [1886.22, 1886.3, 1886.45, 1886.6, 1886.75];
export const MOST = 31; // days that fit into the five bits
if (CURRENT.length > MOST) throw Error("More days of the electric light than a corner can name");

// The number of a day, 0 for a house without the electric light.
export function serviceOf(wired) {
  if (wired == null) return 0;
  const i = CURRENT.indexOf(wired);
  if (i < 0) throw Error(`No electric light began at ${wired}. Known: ${CURRENT.join(", ")}`);
  return i + 1;
}
// The number as part of the word for the look of a corner. The first byte has the surface in its
// lower five bits, the second the paint in its lower six.
export const SURFACE = 32, PAINT = 64;
export const packService = (n) => ((n & 7) << 5) | ((n >> 3) << 14);
export const serviceIn = (look) => ((look >> 5) & 7) | (((look >> 14) & 3) << 3);
// The day on which each number begins, on the clock of the houses. Nothing has the number 0.
export const SERVICE = Float32Array.from({ length: MOST + 1 }, (_, i) => (i && i <= CURRENT.length ? houseDay(CURRENT[i - 1]) : 1e9));
