import { chance, smooth } from "../maths.js";
import { foot, inch } from "../mill/millPlan.js";
// The floating pile driver, where it works, and what it has to do there: the piles for the
// lumber wharf at the foot of Seneca Street. Metres. The scow has its own frame: s forward
// from the middle, l to the left, z up from the deck. The town has x east and y north.
// What of this is known and what is ours stands in docs/pile-driver.md.
const { abs, max, min } = Math;

// --- The scow. ---
export const scow = {
  long: 14, wide: 6.2, deep: 1.4, high: 0.62, // high is the deck over the water
  leads: 7.42, // the middle of the leads, and of a pile in them, before the bow
  tall: 17.6, // the top of the leads over the deck
};
export const hammer = { pounds: 2000, mass: 2000 / 2.20462, long: 0.95, dogs: 15.7, top: 16.5 }; // kg. Its lower face when it hangs in the dogs, and when it meets the head block
export const pile = { long: 50 * foot, butt: 7 * inch, tip: 4.5 * inch, mass: 860 }; // radii, and kg of green fir
export const LEVEL = -51.6; // the deck of the wharf that comes to stand here, D84-star
export const CAP = LEVEL - 0.36; // the top of a pile that is cut off for its cap

// --- The job. ---
// Eight bents of six piles. A bent stands across the wharf and is driven from the north, and the next
// one stands farther out, so that all that has been driven is ahead of the scow and clear of its lines.
const BENTS = 8;
export const each = 6, SPAN = 4.04, APART = 3.2; // piles in a bent, and metres between them and between bents
export const stakes = Array.from({ length: BENTS * each }, (_, i) => {
  const bent = Math.floor(i / each);
  return { i, bent, x: -410.4 - APART * bent, y: -8.4 - SPAN * (i % each) };
});
// Where the piles lie in their boom, and where the scow has to lie to take one on.
export const boom = { x: [-441, -423.5], y: [-49.5, -40.4], berth: [-431, -36.4] };
// Where the scow lies when the work begins: out in the bay, clear of the stakes and of the boom.
export const mooring = [-445.5, -23];
// What stands already: the deck of 1878, which the new wharf goes on from.
export const deck = { x: [-407, -362], y: [-28, -0.5], z: -52.7, edge: [-406, -14] };

// --- The ground, as the piles find it. ---
// Mud and sand down to a hard pan, deeper in one place than in the other. Depths are metres
// under the bed, forces in kN.
export const BED = -60.3; // where nobody has sounded it
export const pan = (i) => 3.7 + 1.3 * chance(i, 31);
export function resistance(d, i) {
  const skin = 12 * max(0, d) ** 1.7;
  return 3 + skin + 24 * min(1, d) + 470 * smooth(pan(i) - 0.9, pan(i) + 0.2, d) + 260 * max(0, d - pan(i) - 0.2);
}

// The three trades aboard, by what they have. Somebody of the crew has each, or the visitor. Where one stands for it
// is a matter of the things that belong to it, see driverControls.js.
export const stations = [
  { id: "fire", name: "the boiler", crew: "fireman" },
  { id: "engine", name: "the engine", crew: "engineer" },
  { id: "lines", name: "the lines and the piles", crew: "foreman" },
];
export const EYE = 1.62;

// How deep a round thing at (x, y) is in the scow whose middle is at (a, b), from the nearest side of it, or 0.
export const inHull = (x, y, a, b, room = 0) => max(0, room + min(x - a + scow.long / 2, a + scow.long / 2 + 0.35 - x, scow.wide / 2 - abs(y - b)));
