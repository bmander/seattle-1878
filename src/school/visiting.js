import { touring } from "../machinery/touring.js";
import { angle, FLOOR, outside, SITE } from "./schoolPlan.js";
import { schoolFloors, distance, within } from "./schoolFloors.js";
import { schoolModel } from "./schoolModel.js";
import { cover, exists, spots, stands } from "./darkDoor.js";
// Going into the brick Central School and up its clock tower.
const OPEN = 1890.4;

// dark: the sheets, if they are there already.
export function visiting({ dark, ...driver }) {
  const { extend } = schoolFloors(driver.pose, stands);
  return touring(driver, { record: SITE.record, stands, exists, open: OPEN, spots, outside, floor: FLOOR, angle, extend, distance, within, make: schoolModel, dark: dark ?? cover(driver.viewer.scene) });
}
