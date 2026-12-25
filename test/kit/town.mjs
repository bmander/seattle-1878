// The town of 1878 as the walk has it, for the checks that share it: the index of the bake, the
// ground one walks on, and the meshes of the campus and of the whole town.
import * as t from "three";
import assert from "node:assert/strict";
import { GABLES, LOWER } from "../../src/mill.js";
import { town1878 } from "../../src/first/town1878.mjs";
import { meshes } from "./files.mjs";
import { sounding } from "./sounding.mjs";

export const LAVA = GABLES | LOWER, sides = new t.MeshBasicMaterial({ side: t.DoubleSide });
export const { city: map, town: world } = town1878();
export const [campus, meta] = meshes("public/grounds.bin", sides);
export const [baseScene] = meshes("public/coast/base.bin", sides);

// From metres along Mill Street and across it, with its corner at Commercial as the origin.
const O = map.place.origin,
  C = Math.cos(map.place.angle),
  S = Math.sin(map.place.angle);
export function uv(u, v) {
  return [O[0] + u * C - v * S, O[1] + u * S + v * C];
}
// The north plank line of Columbia Street.
export function northWalk(x) {
  const y=-403.87-(x+219.11)*(x< -219.11 ? .01963 : .00560);
  return [x,y,world.height(x,y)];
}
export const ray = new t.Raycaster();
let below;
export function onSurface(x, y) {
  below ??= sounding(baseScene.children);
  const near = below(x, y, world.height(x, y) + 3)
    .some((hit) => Math.abs(hit.point.y - world.height(x, y)) < 0.025);
  assert(near, "No geometry underfoot at " + x + "," + y);
}
