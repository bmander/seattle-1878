import { interior, standing } from "../machinery/interior.js";
import { light } from "../machinery/lamplit.js";
import { angle, FLOOR, outside } from "./studioPlan.js";
import { muslinMaterial, studio } from "./studioPaint.js";
import { buildScenery } from "./scenery.js";
import { buildRoom } from "./studioRoom.js";
import { buildThings } from "./studioThings.js";
// The gallery of E. M. Sammis, put together part by part when somebody comes near.
export const builders = [["room", buildRoom], ["scenery", buildScenery], ["things", buildThings]];

export function studioModel(scene) {
  const uniforms = studio.uniforms(), group = standing(scene, "Sammis's gallery", outside(0, 0), FLOOR, angle);
  const material = (own, map = null) => studio.material(own, false, map);
  const { kit, model } = interior(group, { builders, uniforms, material, castShade: studio.castShade, show: (eye, time) => light(uniforms, group.matrixWorld, time) });
  Object.assign(kit, { paper: (map) => material(uniforms, map), muslin: muslinMaterial() });
  return model;
}
