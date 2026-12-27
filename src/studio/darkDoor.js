// What there is of the gallery of Sammis from far off. The rest is in visiting.js, which only
// comes when somebody walks up to it, see later/doors.js.
import * as T from "three";
import { angle, face, FLOOR, gate, lens, look, outside } from "./studioPlan.js";
export { stands } from "./studioPlan.js";

const EYE = 1.67; // of the walk, over the feet
// Where ?station= can put one down, as x, y and height of the feet, then the turn to the left of
// north and the pitch: in the door of the studio, and at the lens of the camera that took the chief.
export const spots = { studio: [[7.4, 2.95, 0], 3.37, -0.14], portrait: [[lens[0], lens[1], lens[2] - EYE], look.turn, look.pitch] };

// The dark sheet in the open door, while nothing is drawn within.
export function cover(scene) {
  const dark = new T.Mesh(new T.PlaneGeometry(2 * gate.half + 0.1, gate.high + 0.1), new T.MeshBasicMaterial({ color: 0x0d0a07, side: T.DoubleSide }));
  const [x, y] = outside(gate.x, face - 0.08);
  dark.name = "Dark door of the gallery";
  dark.position.set(x, FLOOR + gate.high / 2, -y);
  dark.rotation.y = angle;
  dark.visible = false;
  scene.add(dark);
  return dark;
}
