import * as T from "three";
import { shading, standing } from "./interior.js";
import { light } from "./lamplit.js";
// The halls of a house that one walks through, put together part by part when somebody comes near.
// builders are [name, build(kit), paint]. Each paint has its own light and shadows, and so its own
// kit. more(kit) gives what else the builders of this house ask of it.
export function rooms(scene, { name, at, floor, angle, builders, more = () => ({}) }) {
  const group = standing(scene, name, at, floor, angle), parts = {};
  const kits = [...new Set(builders.map(([, , paint]) => paint))].map((paint) => {
    const uniforms = paint.uniforms(), metal = paint.material(uniforms), own = new T.Group();
    group.add(own);
    const hang = (mesh) => (own.add(mesh), mesh), shade = shading(uniforms, () => paint.castShade(own, uniforms.shades.value, new Set()));
    const kit = { paint, uniforms, group: own, shade, hang, glass: paint.material(uniforms, true), paper: (map) => paint.material(uniforms, false, map), add: (shop, title) => hang(shop.mesh(metal, title)) };
    return Object.assign(kit, more(kit));
  });
  // One step at a time, so that no frame waits for the whole house.
  let ready = false;
  const work = (function* () {
    for (const [i, [title, build, paint]] of builders.entries()) {
      if (i) yield;
      const made = build(kits.find((kit) => kit.paint === paint));
      parts[title] = made?.next ? yield* made : made;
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
