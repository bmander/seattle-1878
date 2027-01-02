import * as T from "three";
import { buildEntry, buildFloors, buildStairs } from "./courtHalls.js";
import { above, halls, paneMaterial } from "./courtPaint.js";
import { angle, FLOOR, outside } from "./courtPlan.js";
import { buildDome, buildLantern, buildShaft, buildStairHouse } from "./courtTower.js";
import { rooms } from "../machinery/rooms.js";
import { mixed, plate } from "../machinery/workshop.js";
// The halls and the tower of the King County Court House, put together part by part when
// somebody comes near.
export const builders = [
  ["entry", buildEntry, halls], ["floors", buildFloors, halls], ["stairs", buildStairs, halls],
  ["shaft", buildShaft, above], ["house", buildStairHouse, above], ["dome", buildDome, above], ["lantern", buildLantern, above],
];

// Lettering of a picture that has all names in rows, on one plate for each.
function lettering(material, list, share, [wide, high]) {
  const pos = [], normal = [], uv = [];
  for (const { at, right, row } of list) for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const p = mixed(at, right, (i - 0.5) * wide, [0, 0, 1], (j - 0.5) * high);
    pos.push(p[0], p[2], -p[1]), normal.push(right[1], 0, right[0]), uv.push(i, 1 - (row + 1 - j) * share);
  }
  const geometry = new T.BufferGeometry(), set = (name, list, n) => geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(list), n));
  set("position", pos, 3), set("normal", normal, 3), set("uv", uv, 2);
  geometry.computeBoundingSphere();
  return new T.Mesh(geometry, material);
}

export function courtModel(scene) {
  const pane = paneMaterial(), dial = paneMaterial(true);
  return rooms(scene, {
    name: "King County Court House", at: outside(0, 0), floor: FLOOR, angle, builders,
    more: ({ hang }) => ({
      pane: (...at) => hang(plate(pane, ...at)), dial: (...at) => hang(plate(dial, ...at)),
      names: (paper, list, share) => hang(lettering(paper, list, share, [0.9, 0.0563 * 2])),
    }),
  });
}
