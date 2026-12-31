// The squares of the later ground for build.mjs, made ahead as files for ready.js, and what
// known.js keeps of the way there.
import { gunzipSync } from "node:zlib";
import { nameOf } from "../../files.js";
import { town1878 } from "../../first/town1878.mjs";
import { LOWER } from "../../mill.js";
import { surface, unpackFirst } from "../../first/surface.js";
import { whole } from "../../spare.js";
import { floors, standing } from "../layout.js";
import { base } from "./base.js";
import { measure, pack as packKnown } from "./known.js";
import { build, squares } from "./mesh.js";
import { unpack } from "./pack.js";
import { plan } from "./plan.js";
import { pack } from "./ready.js";

// Corners from which a square is worth a file. Less is made on the page in the same time.
const MANY = 2000;

// The squares and the plan that they are made from, as the walk has them unless one asks for the
// high grade of Mill Street.
export function surveyed(ground) {
  const { records, yards } = unpack(new Uint8Array(gunzipSync(ground))), { city, town } = town1878(LOWER), drawn = plan(records, base(town, city));
  return { city, town, yards, plan: drawn, squares: [...squares(drawn, { yards }).values()] };
}
export function file(square, plan) {
  const frames = [], made = build(square, plan, (...frame) => frames.push(frame));
  return made.faces.count < MANY ? null : pack(square, made, frames);
}
// Gives [name of the square, its bytes].
export function* files(ground) {
  const { plan, squares } = surveyed(ground);
  for (const square of squares) {
    const bytes = file(square, plan);
    if (bytes) yield [nameOf(square), bytes];
  }
}
// The file later/known.gz, unzipped. first is that of the first ground, buildings are all records.
export function known(ground, first, buildings) {
  const { city, town, yards, plan } = surveyed(ground), old = surface(unpackFirst(new Uint8Array(gunzipSync(first))));
  return packKnown(whole(measure({ plan, yards, things: city.things, buildings, height: floors(town, standing(plan, old.height)) })));
}
