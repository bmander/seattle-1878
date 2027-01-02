// What there is of the school's halls from far off. The rest is in visiting.js, which only comes
// when somebody walks up to it, see later/doors.js.
import * as T from "three";
import { angle, FLOOR, gate, gates, hatch, levels, mid, outside, START, STOOD, tower } from "./schoolPlan.js";

export const stands = (year) => year >= START;
export const exists = (year) => year >= STOOD;

// Where ?station= can put one down, as x, y and height, then the turn to the left of east and the
// pitch: in the room behind the porches with the hall before one, behind the clocks with the room
// across, and in the hatch of the tower with the bay before one.
const [x, y] = tower;
export const spots = {
  centralschool: [[-18.6, mid + 0.5, levels.first], -Math.PI / 2, 0],
  schoolclock: [[x - 2.6, y + 2.5, levels.clock], -2.2, 0.22],
  schooltower: [[x, y - 0.55, levels.lookout], Math.PI + 0.7, -0.16],
};

// Dark sheets in the four doors and under the hatch, while nothing is drawn within.
export function cover(scene) {
  const dark = new T.Group(), black = new T.MeshBasicMaterial({ color: 0x0d0a07, side: T.DoubleSide });
  const add = (wide, high, x, y, z, flat = false) => { const m = new T.Mesh(new T.PlaneGeometry(wide, high), black); m.position.set(x, z, -y); if (flat) m.rotation.x = -Math.PI / 2; dark.add(m); };
  for (const { m, side, in: v, x: [a, b] } of gates) add(b - a + 0.1, gate.light[1] + 0.1, m, v + side * 0.05, gate.light[1] / 2);
  add(0.7, 1.9, x, y, hatch.z - 0.1, true);
  const at = outside(0, 0);
  dark.name = "Dark doors of the Central School";
  dark.position.set(at[0], FLOOR, -at[1]);
  dark.rotation.y = angle;
  dark.visible = false;
  scene.add(dark);
  return dark;
}
