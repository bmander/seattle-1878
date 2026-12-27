// The mill and the house that its lumber goes to, with the wagon between them. main.js fetches
// them for the years in which they are there.
import { building } from "../house/building.js";
import { working } from "./working.js";

export function order(driver) {
  const sawmill = working(driver), house = building(driver, sawmill);
  sawmill.site = house;
  return { sawmill, house, wagon: house.wagon };
}
