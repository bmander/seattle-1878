import { nearestGrab } from "../machinery/grasp.js";
import { interior, standing } from "../machinery/interior.js";
import { bench } from "../mill/millParts.js";
import { buildBoard } from "./lightBoard.js";
import { buildBoiler } from "./lightBoiler.js";
import { buildDynamos } from "./lightDynamos.js";
import { buildEngine } from "./lightEngine.js";
import { buildFittings } from "./lightFittings.js";
import { buildHouse } from "./lightHouse.js";
import { castShade, lightLamps, lightMaterial, lightUniforms } from "./lightPaint.js";
import { board, boiler, dynamo, dynamos, along, engine, FLOOR } from "./lightPlan.js";
// The first station from the inside, put together from its parts. It is built part by part when
// somebody first comes near.
export const builders = [["house", buildHouse], ["boiler", buildBoiler], ["engine", buildEngine], ["dynamos", buildDynamos], ["board", buildBoard], ["fittings", buildFittings]];

export function lightModel(scene, { origin, angle }) {
  const uniforms = lightUniforms(), group = standing(scene, "Electric light station", origin, FLOOR, angle);
  const { kit, model } = interior(group, {
    builders, uniforms, material: lightMaterial, castShade, moves: ["moves", "halo", "bulbs", "tell", "panes"],
    show(works, time) {
      const { boiler, flash } = works, arc = flash && model.parts.board.arcs[flash.n];
      lightLamps(uniforms, group.matrixWorld, time, works.mains.light("shed")[0], boiler.fire * (0.12 + 0.88 * boiler.door), arc && { at: arc.at, power: flash.power });
    },
  });
  kit.shop = bench;
  // Behind these a hand finds nothing.
  kit.solids = [
    [[boiler.s[0] + 0.02, boiler.s[1]], boiler.l, [0, boiler.top]], [[board.s - board.half, board.s + board.half], [-3.45, board.face - 0.02], board.z], [engine.cylinder, [engine.l - 0.15, engine.l + 0.2], [0.6, 1.1]],
    ...dynamos.map(({ s, l, way }) => { const m = l + way * along.body; return [[s - 0.33, s + 0.33], [m - 0.2, m + 0.2], [0.85, dynamo.high]]; }),
  ];
  kit.glass = lightMaterial(uniforms, null, 1, true);
  return Object.assign(model, {
    // The nearest point of a thing from an eye in the town, and what the guide draws its line round.
    nearest: (name, eye, share) => nearestGrab(model.grabs, name, eye, share),
    shapes: (name) => [...new Set(model.grabs.filter((g) => g.name === name).map((g) => g.userData.shape))],
    get blocks() { return model.parts.fittings?.blocks ?? []; },
  });
}
