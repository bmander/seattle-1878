import * as T from "three";
import { FLOOR } from "./millPlan.js";
import { buildHouse } from "./millHouse.js";
import { millMaterial, millUniforms } from "./millPaint.js";
import { buildPower } from "./millPower.js";
import { buildSaws } from "./millSaws.js";
import { buildTimber } from "./timber.js";
import { plate } from "./workshop.js";
// Yesler's mill from the inside, put together from its parts: the lining of the house,
// the boiler and engines, the saws and what they stand on, and everything of wood that
// goes through. It is built part by part when somebody first comes near.
const builders = [["house", buildHouse], ["power", buildPower], ["saws", buildSaws], ["timber", buildTimber]];

export function millModel(scene, { origin: [x, y], angle }) {
  const uniforms = millUniforms(), metal = millMaterial(uniforms), hot = millMaterial({ ...uniforms, lift: { value: 1 } });
  const group = new T.Group(), parts = {}, places = {}, grabs = [];
  group.name = "Mill";
  group.position.set(x, FLOOR, -y);
  group.rotation.y = angle;
  group.userData.mill = true;
  group.updateMatrixWorld(true);
  scene.add(group);
  const kit = {
    metal, hot, uniforms, group, lights: [],
    // A mesh keeps the measures of the mill, whatever pivot it hangs from.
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
      const mesh = plate(millMaterial(uniforms, texture), at, right, up, wide, high);
      group.add(mesh);
      return mesh;
    },
  };
  let built = 0;
  return {
    group, places, grabs, hot, parts,
    get ready() { return built === builders.length; },
    // One part at a time, so that no frame waits for the whole mill.
    grow() {
      if (built === builders.length) return false;
      const [name, build] = builders[built++], part = (parts[name] = build(kit));
      Object.assign(places, part.places);
      grabs.push(...(part.grabs ?? []));
      group.updateMatrixWorld(true);
      return true;
    },
    detail(near) {
      for (const part of Object.values(parts)) if (part.detail?.(near)) return true;
      return false;
    },
    show(mill, time, dt) {
      for (const part of Object.values(parts)) part.show?.(mill, time, dt);
      group.updateMatrixWorld(true);
    },
  };
}
