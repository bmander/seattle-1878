import { nearestGrab } from "../machinery/grasp.js";
import { interior, standing } from "../machinery/interior.js";
import { bench } from "../mill/millParts.js";
import { buildBoiler } from "./firstBoiler.js";
import { buildEngine } from "./firstEngine.js";
import { buildFittings } from "./firstFittings.js";
import { buildHouse } from "./firstHouse.js";
import { castShade, firstLamps, firstMaterial, firstUniforms } from "./firstPaint.js";
import { FLOOR, boiler, engine, pile } from "./firstPlan.js";
import { buildSaw } from "./firstSaw.js";
// The first mill from the inside, put together from its parts. It is built part by part when
// somebody first comes near.
export const builders = [["house", buildHouse], ["boiler", buildBoiler], ["engine", buildEngine], ["saw", buildSaw], ["fittings", buildFittings]];

export function firstModel(scene, { origin, angle }) {
  const uniforms = firstUniforms(), group = standing(scene, "Yesler’s first mill", origin, FLOOR, angle);
  const { kit, model } = interior(group, {
    builders, uniforms, material: firstMaterial, castShade, moves: ["moves", "tell"],
    show({ boiler: b }, time) { firstLamps(uniforms, group.matrixWorld, time, b.fire * (0.12 + 0.88 * b.door)); },
  });
  kit.shop = bench;
  // Behind these a hand finds nothing.
  kit.solids = [
    [[boiler.s[0] + 0.02, boiler.s[1]], boiler.l, [0, boiler.top]], [engine.cylinder, [engine.l - 0.12, engine.l + 0.12], [0.7, 0.98]], [pile.s, pile.l, [0, 0.6]],
  ];
  return Object.assign(model, {
    // The nearest point of a thing from an eye in the town, and what the guide draws its line round.
    nearest: (name, eye, share) => nearestGrab(model.grabs, name, eye, share),
    shapes: (name) => [...new Set(model.grabs.filter((g) => g.name === name).map((g) => g.userData.shape))],
    get blocks() { return model.parts.fittings?.blocks ?? []; },
  });
}
