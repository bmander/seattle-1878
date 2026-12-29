// All models of the fleet by name.
import { afloat, beached } from "./canoes.js";
import { wharfCars } from "./king-street-cars.js";
import { dockCars } from "./ocean-dock-cars.js";
import { dockScow } from "./ocean-dock-scow.js";
import { rolling, under } from "./rolling.js";
import { vessels } from "./ships.js";
import { slip } from "./slip.js";
import { streetcars } from "./streetcars.js";
import { wagons } from "./wagons.js";
import { wharfBoatsDD } from "./waterfront-cabins-boats.js";

const parts = {
  ...rolling, ...wharfCars(under), ...dockCars(under), ...streetcars, ...wagons, ...beached, ...slip, ...wharfBoatsDD,
  ...Object.fromEntries(Object.entries({ ...vessels, ...afloat, ...dockScow }).map(([k, v]) => [k, { floats: true, ...v }])),
};
// The spec of a model, with what one record wants otherwise. Records that want
// nothing special share one drawing.
export function model(name, more) {
  let spec = parts[name];
  if (!spec) return { key: name, spec: null };
  if (spec.like) spec = { ...parts[spec.like], ...spec };
  const own = more && Object.keys(more).length;
  return own ? { key: name + JSON.stringify(more), spec: { ...spec, ...more } } : { key: name, spec };
}
export const models = Object.keys(parts);
