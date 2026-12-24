import { fitter, three } from "../mill/millParts.js";
import { tracks, UP } from "./powerPlan.js";
import { buildCars } from "./powerCars.js";
import { buildBarn } from "./powerBarn.js";
import { buildSmithy } from "./powerSmithy.js";
import { buildRepair } from "./powerRepair.js";
import { buildOffices } from "./powerOffices.js";
import { FORGE } from "./powerPaint.js";

// All that stands in the car house, the repair shop, the smithy and the offices. The cars and
// what moves are here from the start, the furniture comes piece by piece when one is near.
// What one cannot walk through of it is in powerFurniture.js.
export function buildShops(kit) {
  const { pit } = tracks, at = (s, l, h) => three([s, l, h]);
  const places = { forge: at(...FORGE), pit: at((pit.s[0] + pit.s[1]) / 2, tracks.l[pit.track], UP), gong: at(2.17, 2.63, UP + 1.985), telephone: at(2.25, 2.665, UP + 1.5), car: at(8, tracks.l[0], UP + 1) };
  const f = fitter(kit), starter = buildBarn(f, kit), cars = buildCars(kit, places), smithy = buildSmithy(f, kit);
  buildOffices(f, kit);
  buildRepair(f);
  return {
    places, grabs: f.grabs,
    show(power, time, dt) {
      cars.show(power, time, dt);
      starter(power, dt);
      smithy(power.clock);
    },
    // One thing for each call: a room is some of them.
    detail(near) {
      if (!near || !f.jobs.length) return false;
      f.jobs.shift()();
      return true;
    },
  };
}
