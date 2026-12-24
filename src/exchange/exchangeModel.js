import * as T from "three";
import { FLOOR } from "./exchangePlan.js";
import { buildBoard } from "./exchangeBoard.js";
import { buildCords } from "./exchangeCords.js";
import { buildFurniture } from "./exchangeFurniture.js";
import { buildRoom } from "./exchangeRoom.js";
import { exchangeMaterial, exchangeUniforms, lightLamps } from "./exchangePaint.js";
import { castShade } from "./exchangeShade.js";
import { plate } from "../machinery/workshop.js";
import { advance } from "../spare.js";
// The exchange from the inside, put together from its parts: the room, the board, its cords,
// and the furniture. The way of power/powerModel.js.
export const builders = [["room", buildRoom], ["board", buildBoard], ["cords", buildCords], ["furniture", buildFurniture]];

export function exchangeModel(scene, { origin: [x, y], angle }) {
  const uniforms = exchangeUniforms(), metal = exchangeMaterial(uniforms), hot = exchangeMaterial({ ...uniforms, lift: { value: 1 } }), clear = exchangeMaterial(uniforms, null, 1, true);
  const group = new T.Group(), parts = {}, places = {}, grabs = [], none = new T.MeshBasicMaterial({ visible: false });
  group.name = "Telephone exchange";
  group.position.set(x, FLOOR, -y);
  group.rotation.y = angle;
  group.updateMatrixWorld(true);
  scene.add(group);
  const kit = {
    metal, hot, uniforms, group, places, parts,
    glass: clear,
    add(shop, name, parent = group) {
      const mesh = shop.mesh(metal, name);
      for (let node = parent; node !== group; node = node.parent) mesh.position.sub(node.position);
      parent.add(mesh);
      return mesh;
    },
    // The same thing many times. put(i, matrix) sets where each stands.
    many(shop, name, count, put) {
      const { geometry } = shop.mesh(metal), mesh = new T.InstancedMesh(geometry, metal, count), m = new T.Matrix4();
      mesh.name = name;
      for (let i = 0; i < count; i++) { put(i, m); mesh.setMatrixAt(i, m); }
      mesh.computeBoundingSphere();
      group.add(mesh);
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
      const mesh = plate(exchangeMaterial(uniforms, texture), at, right, up, wide, high);
      group.add(mesh);
      return mesh;
    },
    // Where a hand can take hold: a box about a place of the house, with its size along s, l and z.
    grab(name, [s, l, z], [ds, dl, dz], parent = group) {
      const mesh = new T.Mesh(new T.BoxGeometry(ds, dz, dl), none);
      mesh.name = name;
      mesh.position.set(s, z, -l);
      for (let node = parent; node !== group; node = node.parent) mesh.position.sub(node.position);
      parent.add(mesh);
      grabs.push(mesh);
      return mesh;
    },
  };
  const moves = new Set(["moves"]); // what moves about casts no shadow of the lasting kind
  let built = 0, shading = null;
  return {
    group, places, grabs, hot, parts, uniforms,
    get ready() { return built === builders.length; },
    grow() {
      if (built === builders.length) return false;
      const [name, build] = builders[built++];
      parts[name] = build(kit) ?? {};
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
      if (built < builders.length) return false;
      shading ??= castShade(group, uniforms.shades.value, moves);
      if (advance(shading, performance.now() + ms).done) shading = true;
      return false;
    },
    show(exchange, time, dt, state) {
      for (const part of Object.values(parts)) part.show?.(exchange, time, dt, state);
      lightLamps(uniforms, group.matrixWorld, time);
      group.updateMatrixWorld(true);
    },
  };
}
