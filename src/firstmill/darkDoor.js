// What there is of the first mill from far off: dark sheets in its door, along its open side and toward the bay, while
// nothing is drawn within. The rest is in running.js, which only comes when somebody walks up, see
// later/doors.js.
import * as T from "three";
import { door, FLOOR, house, open, SITE, stands } from "./firstPlan.js";
export { stands };
export function cover(scene) {
  const group = new T.Group(), dark = new T.MeshBasicMaterial({ color: 0x1a130b, side: T.DoubleSide });
  const sheet = (wide, high, s, l, z, across) => { const mesh = new T.Mesh(new T.PlaneGeometry(wide, high), dark); mesh.position.set(s, z, -l); if (across) mesh.rotation.y = Math.PI / 2; group.add(mesh); };
  sheet(2 * door.half + 0.3, door.high + 0.2, -house.long + 0.3, 0, door.high / 2, true);
  sheet(2 * house.long - 0.6, open.head - open.sill + 0.3, 0, house.half - 0.3, (open.head + open.sill) / 2);
  sheet(open.bay[1] - open.bay[0] + 0.3, open.high + 0.2, house.long - 0.3, (open.bay[0] + open.bay[1]) / 2, open.high / 2, true);
  group.name = "Dark doors of the first mill";
  group.position.set(SITE.origin[0], FLOOR, -SITE.origin[1]);
  group.rotation.y = SITE.angle;
  scene.add(group);
  return group;
}
