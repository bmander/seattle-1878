import { FLOOR } from "./millPlan.js";
import { buildHouse } from "./millHouse.js";
import { millMaterial, millUniforms } from "./millPaint.js";
import { buildPower } from "./millPower.js";
import { castShade } from "./millShade.js";
import { buildSaws } from "./millSaws.js";
import { buildTimber } from "./timber.js";
import { buildYard } from "./millYard.js";
import { buildPile } from "./wharfPile.js";
import { interior, standing } from "../machinery/interior.js";
// Yesler's mill from the inside, put together from its parts: the lining of the house,
// the boiler and engines, the saws and what they stand on, and everything of wood that
// goes through. It is built part by part when somebody first comes near.
const builders = [["house", buildHouse], ["power", buildPower], ["saws", buildSaws], ["timber", buildTimber], ["yard", buildYard], ["pile", buildPile]];

export function millModel(scene, { origin, angle }) {
  const uniforms = millUniforms(), group = standing(scene, "Mill", origin, FLOOR, angle);
  return interior(group, {
    builders, uniforms, material: millMaterial, castShade, moves: ["carriage", "timber", "chips", "dust", "pile"],
    show(mill) {
      const { s, log } = mill.carriage;
      uniforms.carried.value.set(s, log ? log.at[0] : 0, log ? log.long / 2 : -9);
    },
  }).model;
}
