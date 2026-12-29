// cps-white-scow: a white scow with a boom at the corner of the Ocean Dock, from photograph CW of 1890.
// Its near end, the height of its side, the pole and the boom are measured there. A launch hides the far end.
import { both, spar } from "./kit.js";

function whiteScow(b, { long = 11, beam = 4 }, fine) {
  b.cut("board", "l", [-beam / 2 + 0.02, beam / 2 - 0.02], [[0.9, -0.4], [long - 0.3, -0.4], [long, 0.75], [0, 0.75]]);
  b.cut("white", "l", [-beam / 2, beam / 2], [[0, 0.7], [long, 0.7], [long, 1.8], [0, 1.8]]);
  for (const side of both) b.box("walnut", [0, long], [side * beam * 0.5 - 0.06, side * beam * 0.5 + 0.06], [1.72, 1.9]);
  spar(b, "white", [long - 0.8, 0.5, 1.8], [long - 0.8, 0.5, 8.6], 0.09, 0.06, fine ? 8 : 4);
  // The boom goes up from the deck beside the pole to the west end, with a rope from its head to the pole.
  spar(b, "white", [long - 2, 0, 1.9], [4.2, 0, 8.6], 0.13, 0.09, fine ? 8 : 4);
  if (fine) spar(b, "ash", [4.2, 0, 8.6], [long - 0.8, 0.5, 8.4], 0.02, 0.02, 3);
  b.box("ash", [1.4, 3.4], [-0.9, 0.9], [1.8, 2.7]);
}
export const dockScow = { "cps-white-scow": { draw: whiteScow, long: 11, beam: 4, look: "photograph CW" } };
