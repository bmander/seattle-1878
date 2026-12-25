// The squares of the later ground for build.mjs, made ahead as files for ready.js.
import { gunzipSync } from "node:zlib";
import { nameOf } from "../../files.js";
import { town1878 } from "../../first/town1878.mjs";
import { LOWER } from "../../mill.js";
import { base } from "./base.js";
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
  return { plan: drawn, squares: [...squares(drawn, { yards }).values()] };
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
