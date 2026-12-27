// What there is of the power house of the electric cars from far off. The rest is in
// tending.js, which only comes when somebody walks up to it, see later/doors.js.
import * as T from "three";
import { doors, FLOOR, house, SITE, START, UP } from "./powerPlan.js";

const GONE = 1896; // the house burned, says Paul Dorpat
export const stands = (year) => year >= START && year < GONE;

// What one sees through the open doors from far off, while nothing is drawn within.
export function covers(scene) {
  const group = new T.Group(), dark = new T.MeshBasicMaterial({ color: 0x120c06, side: T.DoubleSide }), out = [];
  const add = (s, l, z, wide, high, along) => {
    const mesh = new T.Mesh(new T.PlaneGeometry(wide, high), dark);
    mesh.position.set(s, z + high / 2, -l);
    if (along) mesh.rotation.y = Math.PI / 2;
    group.add(mesh);
    out.push(mesh);
  };
  for (const { l, wide, high } of [...doors.cars, doors.office]) add(0.35, l, UP, wide + 0.4, high + 0.2, true);
  const [a, b] = doors.drive.s, [c, d] = doors.stoke.l;
  add((a + b) / 2, house.half - 0.35, UP, b - a + 0.4, doors.drive.high + 0.2, false);
  add(house.long - 0.35, (c + d) / 2, 0, d - c + 0.4, doors.stoke.high + 0.2, true);
  group.name = "Dark doors";
  group.position.set(SITE.origin[0], FLOOR, -SITE.origin[1]);
  group.rotation.y = SITE.angle;
  scene.add(group);
  return group;
}
