import { FLOOR } from "./powerPlan.js";
import { buildBoilers } from "./powerBoilers.js";
import { buildDynamos } from "./powerDynamos.js";
import { buildEngines } from "./powerEngines.js";
import { buildHouse } from "./powerHouse.js";
import { buildShops } from "./powerShops.js";
import { lightFires, lightLamps, powerMaterial, powerUniforms } from "./powerPaint.js";
import { castShade } from "./powerShade.js";
import { interior, standing } from "../machinery/interior.js";
// The power house from the inside, put together from its parts: the lining of the house, the
// engines and the shaft, the boilers with their pumps, the dynamos and the switchboard, and
// the shops with the cars. It is built part by part when somebody first comes near.
export const builders = [["house", buildHouse], ["engines", buildEngines], ["boilers", buildBoilers], ["dynamos", buildDynamos], ["shops", buildShops]];

export function powerModel(scene, { origin, angle }, parted = builders) {
  const uniforms = powerUniforms(), group = standing(scene, "Power house", origin, FLOOR, angle);
  const { kit, model } = interior(group, {
    builders: parted, uniforms, material: powerMaterial, castShade,
    // eye is the place of the camera in the scene.
    show(power, time, dt, eye) {
      const { flash } = power;
      lightLamps(uniforms, group.matrixWorld, eye, power.lamps, time);
      lightFires(uniforms, group.matrixWorld, power.boilers.map((b) => b.shine), 0.7 + 0.2 * Math.sin(time * 2.1), flash?.power > 0.01 ? [...flash.at, flash.power] : null);
    },
  });
  kit.glass = powerMaterial(uniforms, null, 1, true); // for panes: a plate() with it only adds what it mirrors
  return model;
}
