// What there is of the first station from far off: a dark sheet in its door while nothing is drawn
// within. The rest is in running.js, which only comes when somebody walks up, see later/doors.js.
import * as T from "three";
import { door, FLOOR, house, SITE, stands } from "./lightPlan.js";
export { stands };
export function cover(scene) {
  const mesh = new T.Mesh(new T.PlaneGeometry(2 * door.half + 0.3, door.high + 0.2), new T.MeshBasicMaterial({ color: 0x1a1008, side: T.DoubleSide })), group = new T.Group();
  mesh.position.set(-house.long + 0.3, door.high / 2, 0);
  mesh.rotation.y = Math.PI / 2;
  group.name = "Dark door of the first station";
  group.position.set(SITE.origin[0], FLOOR, -SITE.origin[1]);
  group.rotation.y = SITE.angle;
  group.add(mesh);
  scene.add(group);
  return group;
}
