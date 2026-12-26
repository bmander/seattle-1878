import * as T from "three";
import { FLOOR } from "./exchangePlan.js";
import { buildBoard } from "./exchangeBoard.js";
import { buildCords } from "./exchangeCords.js";
import { buildFurniture } from "./exchangeFurniture.js";
import { buildRoom } from "./exchangeRoom.js";
import { exchangeMaterial, exchangeUniforms, lightLamps } from "./exchangePaint.js";
import { castShade } from "./exchangeShade.js";
import { interior, standing } from "../machinery/interior.js";
// The exchange from the inside, put together from its parts: the room, the board, its cords,
// and the furniture.
export const builders = [["room", buildRoom], ["board", buildBoard], ["cords", buildCords], ["furniture", buildFurniture]];

export function exchangeModel(scene, { origin, angle }) {
  const uniforms = exchangeUniforms(), group = standing(scene, "Telephone exchange", origin, FLOOR, angle), none = new T.MeshBasicMaterial({ visible: false });
  const { kit, model } = interior(group, {
    builders, uniforms, material: exchangeMaterial, castShade,
    show: (exchange, time) => lightLamps(uniforms, group.matrixWorld, time),
  });
  Object.assign(kit, {
    glass: exchangeMaterial(uniforms, null, 1, true),
    // The same thing many times. put(i, matrix) sets where each stands.
    many(shop, name, count, put) {
      const { geometry } = shop.mesh(kit.metal), mesh = new T.InstancedMesh(geometry, kit.metal, count), m = new T.Matrix4();
      mesh.name = name;
      for (let i = 0; i < count; i++) { put(i, m); mesh.setMatrixAt(i, m); }
      mesh.computeBoundingSphere();
      group.add(mesh);
      return mesh;
    },
    // Where a hand can take hold: a box about a place of the house, with its size along s, l and z.
    grab(name, [s, l, z], [ds, dl, dz], parent) {
      const mesh = new T.Mesh(new T.BoxGeometry(ds, dz, dl), none);
      mesh.name = name;
      mesh.position.set(s, z, -l);
      model.grabs.push(mesh);
      return kit.hang(mesh, parent);
    },
  });
  // Something small that another place puts into the room, in the light of its lamps.
  model.lay = (shop, name) => { const mesh = shop.mesh(kit.metal, name); group.add(mesh); return mesh; };
  return model;
}
