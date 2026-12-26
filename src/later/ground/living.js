// Of a square of the later ground only what stands at the date goes to the graphics
// card. In 1878 that is nothing at all. The shaders ask the same dates again, so the
// picture does not depend on this.
import * as T from "three";
import { clearing } from "../../clearing.js";
import { dated, faces, sift } from "../../sift.js";

const at = new T.Vector3();

// The room that a mesh takes up, from the corners or the ends of its pieces.
function room({ attributes }) {
  const box = new T.Box3();
  if (attributes.root) {
    const { array } = attributes.root;
    for (let i = 0; i < array.length; i += 4) {
      const [x, y, z, h] = array.subarray(i, i + 4);
      box.expandByPoint(at.set(x - h, z, -y - h));
      box.expandByPoint(at.set(x + h, z + h, h - y));
    }
    return box;
  }
  // All in the axes of the map. The position of a timber is that of its model.
  for (const { array } of attributes.from ? [attributes.from, attributes.to] : [attributes.spot ?? attributes.position])
    for (let i = 0; i < array.length; i += 3) box.expandByPoint(at.set(array[i], array[i + 2], -array[i + 1]));
  if (attributes.size) box.expandByScalar(attributes.size.array.reduce((a, b) => Math.max(a, b), 0.12));
  return box;
}

// Streets and walks have sides, which are seen from nearby only.
function streets(square, foot) {
  const count = faces(square.faces.geometry, square.tops);
  return (year) => count(year, square.far < foot) > 0;
}
// Timbers, posts and leaves. They keep the number that they began with.
function things({ geometry }) {
  const lists = Object.values(geometry.attributes).filter((a) => a.isInstancedBufferAttribute), all = geometry.instanceCount, { life } = geometry.attributes;
  let whole;
  const count = dated(life.array, (year) => {
    whole ??= lists.map((a) => a.array.slice());
    const now = sift(all, whole[lists.indexOf(life)], (i) => i, year);
    lists.forEach((a, n) => {
      const size = a.itemSize, from = whole[n];
      for (let i = 0; i < all; i++) for (let k = 0; k < size; k++) a.array[size * i + k] = from[size * now.order[i] + k];
      a.needsUpdate = true;
    });
    return now;
  }, { alive: all });
  return (year) => (geometry.instanceCount = count(year).alive) > 0;
}
// Wires have few points. They are drawn when any of them hangs.
function wires({ geometry }) {
  const { array } = geometry.attributes.life;
  return (year) => {
    for (let i = 0; i < array.length; i += 2) if (year >= array[i] && year < array[i + 1]) return true;
    return false;
  };
}

// The model of a post begins with the three triangles of its upper end, that of a timber with
// the four of both ends. Farther off than this many metres they are drawn without them: a pile
// or a beam is about a pixel wide there.
export const ENDS = 260, END = { "Later posts": 9, "Later timber": 12 };

// The sides of streets are drawn up to `foot` metres away.
export function living(square, foot) {
  const parts = square.group.children.map((mesh) => ({
    mesh, box: room(mesh.geometry),
    stands: mesh === square.faces ? streets(square, foot) : mesh.geometry.isInstancedBufferGeometry ? things(mesh) : wires(mesh),
  }));
  square.group.userData.cull = (view) => {
    const year = Math.fround(clearing.today.value);
    for (const { mesh, box, stands } of parts) {
      mesh.visible = square.far < mesh.userData.reach && view.intersectsBox(box) && stands(year);
      if (mesh.name in END) mesh.geometry.setDrawRange(square.far < ENDS ? 0 : END[mesh.name], Infinity);
    }
  };
}
