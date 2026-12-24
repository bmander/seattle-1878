import { lamps, lanterns, roomOf } from "./powerPlan.js";
import { shadows } from "../machinery/shade.js";
// The shadows of the power house, on a grid along s, l and z. See machinery/shade.js.
export const { shadeVolume, shadeGlsl, castShade } = shadows({
  from: [0, -9.2, -1.2], cell: [0.2, 0.2, 0.18], count: [390, 92, 68], reach: 64, room: roomOf,
  lamps: [...lamps, ...lanterns.map((l) => [...l, 0.35])],
});
