// What there is of the court house's rooms from far off. The rest is in visiting.js, which only
// comes when somebody walks up to it, see later/doors.js.
import * as T from "three";
import { angle, drum, eight, FLOOR, front, gate, levels, outside, stairHouse, START, tower } from "./courtPlan.js";

const STOOD = 1890.9; // the walls stood before the county moved in, see the record
export const stands = (year) => year >= START;
export const exists = (year) => year >= STOOD;

// Where ?station= can put one down, as x, y and height, then the turn to the left of north and
// the pitch, which count from the way in: before the main stair, on the open gallery with the
// bay before one, behind the clocks, and in the lantern.
const [x, y] = tower;
export const spots = {
  courthouse: [[0.25, -15.8, levels.door], 0, 0.2],
  gallery: [[x, y - 4.2, levels.gallery], Math.PI, -0.12],
  clockroom: [[x + 2.4, y - 2.2, levels.clock], 0.75, 0.12],
  cupola: [[x, y - 0.8, levels.lookout], Math.PI, -0.18],
};

// Dark sheets in the front door, the round windows and the stair house, while nothing is drawn
// within.
export function cover(scene) {
  const dark = new T.Group(), black = new T.MeshBasicMaterial({ color: 0x0d0a07, side: T.DoubleSide });
  const add = (geometry, x, y, z, turn = 0) => { const m = new T.Mesh(geometry, black); m.position.set(x, z, -y); m.rotation.y = turn; dark.add(m); };
  const { eye } = drum, ring = eight(drum.out - 0.12), disc = new T.CircleGeometry(eye.r + 0.05, 16);
  add(new T.PlaneGeometry(gate.x[1] - gate.x[0] + 0.1, gate.head + 0.1), (gate.x[0] + gate.x[1]) / 2, front.back, gate.head / 2);
  ring.forEach((a, i) => { const b = ring[(i + 1) % 8], [p, q] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; add(disc, p, q, eye.z, Math.atan2(q - y, p - x) + Math.PI / 2); });
  const high = 30 - levels.gallery, r = (stairHouse.in - 0.05) / Math.cos(Math.PI / 8);
  add(new T.CylinderGeometry(r, r, high, 8, 1, false, Math.PI / 8), x, y, levels.gallery + high / 2);
  const at = outside(0, 0);
  dark.name = "Dark door of the court house";
  dark.position.set(at[0], FLOOR, -at[1]);
  dark.rotation.y = angle;
  dark.visible = false;
  scene.add(dark);
  return dark;
}
