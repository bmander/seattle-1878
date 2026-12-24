import { lamps, room } from "./exchangePlan.js";
import { shadows } from "../machinery/shade.js";
// The shadows of the exchange, on a grid along s, l and z. See machinery/shade.js.
export const { shadeVolume, shadeGlsl, castShade } = shadows({
  from: [room.s[0] - 0.2, room.l[0] - 0.2, -0.15], cell: [0.1, 0.1, 0.1], count: [76, 65, 38], reach: 74, lamps,
});
