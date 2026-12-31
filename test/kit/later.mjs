// The town of the years after 1878 without a screen: its ground, its streets and its houses.
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { town1878 } from "../../src/first/town1878.mjs";
import { base } from "../../src/later/ground/base.js";
import { pack } from "../../src/later/ground/bake.js";
import { unpack } from "../../src/later/ground/pack.js";
import { plan as draw } from "../../src/later/ground/plan.js";
import { walk } from "../../src/later/ground/walk.js";
import { gather, modelNames } from "../../src/later/bundle.mjs";

// The records of the ground and the plan of all years, over the town of 1878.
export function laterGround() {
  const { city, town } = town1878(), { records } = unpack(new Uint8Array(gunzipSync(pack("."))));
  const ground = base(town, city);
  return { city, town, ground, plan: draw(records, ground) };
}
// The walk through the streets of the date when.now, with the houses that near() picks from the
// records. Whoever calls this has a page, see page.mjs.
export async function laterTown(when, near) {
  const { city, town, ground, plan } = laterGround(), { records } = gather("data/later/records/", modelNames());
  const streets = walk(town, plan, ground, () => when.now), { createLater } = await import("../../src/later/index.js");
  const viewer = { scene: new T.Scene(), far: new T.Scene(), material: { uniforms: { visibility: { value: 0 }, seaPass: { value: 0 } } } };
  const later = await createLater({ viewer, city, terrain: town, when: { on: () => () => {}, get now() { return when.now; }, get clock() { return when.clock ?? when.now; } }, records: records.filter(near), under: (x, y, year) => plan.top(x, y, year)?.z });
  await later.ready;
  return { records, streets, later, plan };
}
