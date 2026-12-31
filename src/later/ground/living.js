// Of a square of the later ground only what stands at the date goes to the graphics
// card. In 1878 that is nothing at all. The shaders ask the same dates again, so the
// picture does not depend on this.
import * as T from "three";
import { latest } from "../../burning.js";
import { clearing } from "../../clearing.js";
import { passing } from "../../passing.js";
import { dated, faces, rows, sift } from "../../sift.js";
import { dayOf } from "./compact.js";
import { room } from "./room.js";

// The room that a mesh takes up. The crew has measured it already where it has made the mesh.
function roomOf({ geometry: { attributes }, userData }) {
  const { root, from, to, size, spot, position } = attributes, list = (a) => a?.array;
  const [a, b, c, d, e, f] = userData.box ?? room({ root: list(root), from: list(from), to: list(to), size: list(size), spot: list(spot ?? position) });
  return new T.Box3(new T.Vector3(a, b, c), new T.Vector3(d, e, f));
}

// Streets and walks have sides, which are seen from nearby only.
function streets(square, foot) {
  const count = faces(square.faces.geometry, square.tops);
  return (year, also) => count(dayOf(year), square.far < foot, dayOf(also)) > 0;
}
// Timbers, posts and leaves. They keep the number that they began with.
function things({ geometry }) {
  const lists = Object.values(geometry.attributes).filter((a) => a.isInstancedBufferAttribute), all = geometry.instanceCount, { life } = geometry.attributes;
  const whole = lists.map((a) => a.array), days = life.array;
  let last = null;
  // One list in the order of a year. It is there only on its way to the card.
  const sorted = (n, order) => rows(whole[n], lists[n].itemSize, order);
  const sorting = (dates) => sift(all, days, (i) => i, ...dates);
  lists.forEach((a, n) => passing(a, () => (last === null ? whole[n] : sorted(n, sorting(last).order))));
  const count = dated(days, (...dates) => {
    const now = sorting((last = dates));
    lists.forEach((a, n) => ((a.array = sorted(n, now.order)), (a.needsUpdate = true)));
    now.order = null;
    return now;
  }, { alive: all });
  return (year, also) => (geometry.instanceCount = count(year, also).alive) > 0;
}
// Wires have few points. They are drawn when any of them hangs.
function wires({ geometry }) {
  const { array } = geometry.attributes.life;
  return (year, also) => {
    for (let i = 0; i < array.length; i += 2) if ((year >= array[i] && year < array[i + 1]) || (also >= array[i] && also < array[i + 1])) return true;
    return false;
  };
}

// The model of a post begins with the three triangles of its upper end, that of a timber with
// the four of both ends. Farther off than this many metres they are drawn without them: a pile
// or a beam is about a pixel wide there.
export const ENDS = 260, END = { "Later posts": 9, "Later timber": 12 };

// The sides of streets are drawn up to `foot` metres away. awaits([west, south, east, north]) tells
// whether a square there is still to come. Wires wait for it, as their next pole may stand in it.
export function living(square, foot, awaits = () => false) {
  const parts = square.group.children.map((mesh) => ({
    mesh, box: roomOf(mesh),
    stands: mesh === square.faces ? streets(square, foot) : mesh.geometry.isInstancedBufferGeometry ? things(mesh) : wires(mesh),
  }));
  let hung = false;
  const hangs = ({ min, max }) => (hung ||= !awaits([min.x, -max.z, max.x, -min.z]));
  square.group.userData.cull = (view) => {
    const year = Math.fround(clearing.today.value), also = Math.fround(latest());
    for (const { mesh, box, stands } of parts) {
      mesh.visible = square.far < mesh.userData.reach && view.intersectsBox(box) && stands(year, also) && (mesh.name !== "Later wires" || hangs(box));
      if (mesh.name in END) mesh.geometry.setDrawRange(square.far < ENDS ? 0 : END[mesh.name], Infinity);
    }
  };
}
