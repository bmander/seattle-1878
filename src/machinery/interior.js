import * as T from "three";
import { advance } from "../spare.js";
import { plate } from "./workshop.js";
// What the houses that one can walk into have in common: they stand in the town by their own
// measures, they are built part by part when somebody first comes near, and then their
// shadows are worked out.

// The group of a house, with its floor at the height floor over the sea.
export function standing(scene, name, [x, y], floor, angle) {
  const group = new T.Group();
  group.name = name;
  group.position.set(x, floor, -y);
  group.rotation.y = angle;
  group.updateMatrixWorld(true);
  scene.add(group);
  return group;
}
// The shadows are worked out bit by bit, then they fall into place. cast() begins the work.
export function shading({ shaded }, cast) {
  let work = null, done = false;
  return (ms, dt) => {
    if (done) {
      if (shaded.value === 1) return false;
      shaded.value = Math.min(1, shaded.value + dt * 1.2);
      return true;
    }
    work ??= cast();
    done = advance(work, performance.now() + ms).done;
    return false;
  };
}
// A house in its group: the kit, with which its parts are built, and the model.
//   builders            [name, build(kit)] of every part, in their order. One that takes long is a
//                       generator, and is made in as many steps
//   material            makes one from the uniforms and a texture
//   castShade, moves    works out the shadows, without the parts that move about
//   show                what the house does in a picture after its parts
export function interior(group, { builders, uniforms, material, castShade, moves = ["moves"], show }) {
  const metal = material(uniforms), hot = material({ ...uniforms, lift: { value: 1 } }), parts = {}, places = {}, grabs = [];
  const kit = {
    metal, hot, uniforms, group, parts, places,
    // A thing keeps the measures of the house, whatever pivot it hangs from.
    hang(node, parent = group) {
      for (let up = parent; up !== group; up = up.parent) node.position.sub(up.position);
      parent.add(node);
      return node;
    },
    add: (shop, name, parent) => kit.hang(shop.mesh(metal, name), parent),
    pivot(s, l, z, parent) {
      const node = new T.Group();
      node.position.set(s, z, -l);
      return kit.hang(node, parent);
    },
    label: (texture, at, right, up, wide, high) => kit.hang(plate(material(uniforms, texture), at, right, up, wide, high)),
  };
  const shade = shading(uniforms, () => castShade(group, uniforms.shades.value, new Set(moves)));
  let built = 0, work = null;
  const model = {
    group, places, grabs, hot, parts, uniforms,
    get ready() { return built === builders.length; },
    // One step at a time, so that no frame waits for the whole house, or as many as there is time
    // for until some moment.
    grow(until = -Infinity) {
      if (model.ready) return false;
      const [name, build] = builders[built];
      work ??= build(kit) ?? {};
      if (work.next) {
        const step = advance(work, until);
        if (!step.done) return true;
        work = step.value ?? {};
      }
      const part = (parts[name] = work);
      work = null;
      built++;
      Object.assign(places, part.places);
      grabs.push(...(part.grabs ?? []));
      group.updateMatrixWorld(true);
      if (performance.now() < until) model.grow(until);
      return true;
    },
    shade: (ms, dt) => model.ready && shade(ms, dt),
    detail(near) {
      for (const part of Object.values(parts)) if (part.detail?.(near)) return true;
      return false;
    },
    show(...now) {
      for (const part of Object.values(parts)) part.show?.(...now);
      show(...now);
      group.updateMatrixWorld(true);
    },
  };
  return { kit, model };
}
