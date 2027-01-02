import { touring } from "../machinery/touring.js";
import { angle, FLOOR, outside, SITE } from "./courtPlan.js";
import { courtFloors, distance, within } from "./courtFloors.js";
import { courtModel } from "./courtModel.js";
import { cover, exists, spots, stands } from "./darkDoor.js";
// Going into the King County Court House and up its tower.
const OPEN = 1892.42;

// dark: the sheets, if they are there already.
export function visiting({ dark, ...driver }) {
  const { extend } = courtFloors(driver.pose, stands);
  return touring(driver, { record: SITE.record, stands, exists, open: OPEN, spots, outside, floor: FLOOR, angle, extend, distance, within, make: courtModel, dark: dark ?? cover(driver.viewer.scene) });
}
