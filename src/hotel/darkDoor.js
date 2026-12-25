// What there is of the Hotel Denny's halls from far off. The rest is in visiting.js, which only
// comes when somebody walks up to it, see later/doors.js.
import * as T from "three";
import { mid, north } from "./hallPlan.js";
import { angle, door, entry, FLOOR, GONE, levels, outside, START } from "./hotelPlan.js";

export const stands = (year) => year >= START && year < GONE;

// Where ?station= can put one down, as x, y and height, then the turn to the left of north and the pitch.
export const spots = { lobby: [[2.5, -4.6, 0], 0, 0.05], balcony: [[2.5, 6, levels[1]], 2.75, -0.32], dining: [[mid + 4.4, north - 2.6, 0], 2.83, 0.1] };

// The dark sheet in the open door, while nothing is drawn within.
export function cover(scene) {
  const dark = new T.Mesh(new T.PlaneGeometry(entry.lights[1][1] - entry.lights[0][0] + 0.4, entry.over[1] + 0.3), new T.MeshBasicMaterial({ color: 0x0d0a07, side: T.DoubleSide }));
  const [x, y] = outside((entry.lights[0][0] + entry.lights[1][1]) / 2, door + 0.1);
  dark.name = "Dark door of the hotel";
  dark.position.set(x, FLOOR + entry.over[1] / 2, -y);
  dark.rotation.y = angle;
  dark.visible = false;
  scene.add(dark);
  return dark;
}
