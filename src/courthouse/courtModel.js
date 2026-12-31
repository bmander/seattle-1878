import * as T from "three";
import { buildEntry, buildFloors, buildStairs } from "./courtHalls.js";
import { above, halls, paneMaterial } from "./courtPaint.js";
import { angle, FLOOR, outside } from "./courtPlan.js";
import { buildDome, buildLantern, buildShaft, buildStairHouse } from "./courtTower.js";
import { shading, standing } from "../machinery/interior.js";
import { light } from "../machinery/lamplit.js";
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
  const group = standing(scene, "King County Court House", outside(0, 0), FLOOR, angle), parts = {}, pane = paneMaterial(), dial = paneMaterial(true);
  // Either has its own light and shadows.
  const kits = [halls, above].map((paint) => {
    const uniforms = paint.uniforms(), metal = paint.material(uniforms), own = new T.Group();
    group.add(own);
    const hang = (mesh) => (own.add(mesh), mesh), shade = shading(uniforms, () => paint.castShade(own, uniforms.shades.value, new Set()));
    return {
      paint, uniforms, group: own, shade, hang, glass: paint.material(uniforms, true), paper: (map) => paint.material(uniforms, false, map),
      add: (shop, name) => hang(shop.mesh(metal, name)),
      pane: (...at) => hang(plate(pane, ...at)), dial: (...at) => hang(plate(dial, ...at)),
      names: (paper, list, share) => hang(lettering(paper, list, share, [0.9, 0.0563 * 2])),
    };
  });
  // One step at a time, so that no frame waits for the whole house.
  let ready = false;
  const work = (function* () {
    for (const [i, [name, build, paint]] of builders.entries()) {
      if (i) yield;
      const made = build(kits.find((kit) => kit.paint === paint));
      parts[name] = made?.next ? yield* made : made;
      group.updateMatrixWorld(true);
    }
    ready = true;
  })();
  return {
    group, parts,
    get ready() { return ready; },
    get shaded() { return kits.every((kit) => kit.uniforms.shaded.value === 1); },
    grow() {
      if (ready) return false;
      work.next();
      return true;
    },
    shade: (ms, dt) => ready && (kits.find((kit) => kit.uniforms.shaded.value < 1)?.shade(ms, dt) ?? false),
    show(time) {
      for (const { uniforms } of kits) light(uniforms, group.matrixWorld, time);
    },
  };
}
