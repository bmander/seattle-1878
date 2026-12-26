// What there is of the way up the tower of the Stetson and Post Block from far off. The rest is
// in listening.js, which only comes when somebody walks up to the house, see later/doors.js.
import * as T from "three";
import { angle, FLOOR, front, gate, oculus, outside, tower } from "./towerPlan.js";
export { stands } from "./towerFloors.js";

// The name of the place before the machine for ?station=.
export const station = "victrola";

// The dark behind the open door and the four round lights, while nothing is drawn within.
export function covers(scene) {
  const group = new T.Group(), dark = new T.MeshBasicMaterial({ color: 0x0d0a07, side: T.DoubleSide }), [x, y] = outside(0, 0);
  const add = (geometry, u, v, z, turned) => {
    const mesh = new T.Mesh(geometry, dark);
    mesh.position.set(u, z, -v);
    if (turned) mesh.rotation.y = Math.PI / 2;
    group.add(mesh);
  };
  const [a, b] = gate.x, pane = new T.CircleGeometry(oculus.r + 0.03, 16);
  add(new T.PlaneGeometry(b - a + 0.1, gate.head + 0.1), (a + b) / 2, front + 0.06, gate.head / 2);
  for (const s of [-1, 1]) { add(pane, tower.mid[0], tower.mid[1] + s * 1.06, oculus.z); add(pane, tower.mid[0] + s * 1.11, tower.mid[1], oculus.z, true); }
  group.name = "Dark lights of the tower";
  group.position.set(x, FLOOR, -y);
  group.rotation.y = angle;
  group.visible = false;
  scene.add(group);
  return group;
}
