import * as T from "three";
import { FLOOR } from "./powerPlan.js";
import { buildBoilers } from "./powerBoilers.js";
import { buildDynamos } from "./powerDynamos.js";
import { buildEngines } from "./powerEngines.js";
import { buildHouse } from "./powerHouse.js";
import { buildShops } from "./powerShops.js";
import { lightFires, lightLamps, powerMaterial, powerUniforms } from "./powerPaint.js";
import { castShade } from "./powerShade.js";
import { plate } from "../machinery/workshop.js";
// The power house from the inside, put together from its parts: the lining of the house, the
// engines and the shaft, the boilers with their pumps, the dynamos and the switchboard, and
// the shops with the cars. It is built part by part when somebody first comes near. The way
// of mill/millModel.js.
export const builders = [["house", buildHouse], ["engines", buildEngines], ["boilers", buildBoilers], ["dynamos", buildDynamos], ["shops", buildShops]];

export function powerModel(scene, { origin: [x, y], angle }, parted = builders) {
  const uniforms = powerUniforms(), metal = powerMaterial(uniforms), hot = powerMaterial({ ...uniforms, lift: { value: 1 } }), clear = powerMaterial(uniforms, null, 1, true);
  const group = new T.Group(), parts = {}, places = {}, grabs = [];
  group.name = "Power house";
  group.position.set(x, FLOOR, -y);
  group.rotation.y = angle;
  group.userData.power = true;
  group.updateMatrixWorld(true);
  scene.add(group);
  const kit = {
    metal, hot, uniforms, group,
    glass: clear, // for panes: a plate() with it only adds what it mirrors
    // A mesh keeps the measures of the house, whatever pivot it hangs from.
    add(shop, name, parent = group) {
      const mesh = shop.mesh(metal, name);
      for (let node = parent; node !== group; node = node.parent) mesh.position.sub(node.position);
      parent.add(mesh);
      return mesh;
    },
    pivot(s, l, z, parent = group) {
      const node = new T.Group();
      node.position.set(s, z, -l);
      for (let up = parent; up !== group; up = up.parent) node.position.sub(up.position);
      parent.add(node);
      return node;
    },
    label(texture, at, right, up, wide, high) {
      const mesh = plate(powerMaterial(uniforms, texture), at, right, up, wide, high);
      group.add(mesh);
      return mesh;
    },
  };
  // What moves about casts no shadow of the lasting kind.
  const moves = new Set(["moves"]);
  let built = 0, shading = null;
  return {
    group, places, grabs, hot, parts, uniforms,
    get ready() { return built === parted.length; },
    // One part at a time, so that no frame waits for the whole house.
    grow() {
      if (built === parted.length) return false;
      const [name, build] = parted[built++], part = (parts[name] = build(kit));
      Object.assign(places, part.places);
      grabs.push(...(part.grabs ?? []));
      group.updateMatrixWorld(true);
      return true;
    },
    // The shadows are worked out bit by bit, then they fall into place.
    shade(ms, dt) {
      if (shading === true) {
        if (uniforms.shaded.value === 1) return false;
        uniforms.shaded.value = Math.min(1, uniforms.shaded.value + dt * 1.2);
        return true;
      }
      if (built < parted.length) return false;
      shading ??= castShade(group, uniforms.shades.value, moves);
      const until = performance.now() + ms;
      do if (shading.next().done) shading = true; while (shading !== true && performance.now() < until);
      return false;
    },
    detail(near) {
      for (const part of Object.values(parts)) if (part.detail?.(near)) return true;
      return false;
    },
    // eye is the place of the camera in the scene.
    show(power, time, dt, eye) {
      for (const part of Object.values(parts)) part.show?.(power, time, dt);
      const { flash } = power;
      lightLamps(uniforms, group.matrixWorld, eye, power.lamps, time);
      lightFires(uniforms, group.matrixWorld, power.boilers.map((b) => b.shine), 0.7 + 0.2 * Math.sin(time * 2.1), flash?.power > 0.01 ? [...flash.at, flash.power] : null);
      group.updateMatrixWorld(true);
    },
  };
}
