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
import { measure, pack as packKnown, unpack as unpackKnown } from "./known.js";
import { build, squares } from "./mesh.js";
import { unpack } from "./pack.js";
import { plan } from "./plan.js";
import { pack } from "./ready.js";

// Corners from which a square is worth a file. Less is made on the page in the same time.
const MANY = 2000;

// The plan as the walk has it unless one asks for the high grade of Mill Street. Measuring the old
// ground takes long, so give what known() has of it.
function planned(ground, measured) {
  const { records, yards } = unpack(new Uint8Array(gunzipSync(ground))), { city, town } = town1878(LOWER);
  return { city, town, yards, plan: plan(records, base(town, city), measured) };
}
// The same with the squares that are made from it.
export function surveyed(ground) {
  const all = planned(ground);
  return { ...all, squares: [...squares(all.plan, all).values()] };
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
  const { city, yards, plan, height } = grounds(ground, first);
  return packKnown(whole(measure({ plan, yards, things: city.things, buildings, height })));
}
// The plan with the height of the ground under each house, as floors() in layout.js gives it. measures is the
// file later/known.gz, where it is there already.
export function grounds(ground, first, measures) {
  const all = planned(ground, measures && unpackKnown(new Uint8Array(gunzipSync(measures))).measured), old = surface(unpackFirst(new Uint8Array(gunzipSync(first))));
  return { ...all, height: floors(all.town, standing(all.plan, old.height)) };
}
