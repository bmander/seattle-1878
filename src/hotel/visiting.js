import * as T from "three";
import { when } from "../time.js";
import { mid, north } from "./hallPlan.js";
import { distance, hotelFloors, within } from "./hotelFloors.js";
import { hotelModel } from "./hotelModel.js";
import { angle, door, entry, FLOOR, GONE, levels, outside, START } from "./hotelPlan.js";
// Going into the Hotel Denny. It is drawn from within only while somebody is near. From far
// off a dark sheet stands in the open door. The way of power/tending.js, without the work.
const { PI } = Math, BUILD = 45, SEEN = 40, CLOSE = 6; // metres from the porch and the walls: built, drawn, the fire flickers
const OPEN = 1892; // the date of ?station=, if the slider has none with the hotel
export const stands = (year = when.now) => year >= START && year < GONE;

// Where ?station= can put one down, as x, y and height, then the turn to the left of north and the pitch.
const spots = { lobby: [[2.5, -4.6, 0], 0, 0.05], balcony: [[2.5, 6, levels[1]], 2.75, -0.32], dining: [[mid + 4.4, north - 2.6, 0], 2.83, 0.1] };

export function visiting({ viewer, pose, reducedMotion, ...api }) {
  const floors = hotelFloors(pose, stands);
  const dark = new T.Mesh(new T.PlaneGeometry(entry.lights[1][1] - entry.lights[0][0] + 0.4, entry.over[1] + 0.3), new T.MeshBasicMaterial({ color: 0x0d0a07, side: T.DoubleSide }));
  const [x, y] = outside((entry.lights[0][0] + entry.lights[1][1]) / 2, door + 0.1);
  dark.name = "Dark door of the hotel";
  dark.position.set(x, FLOOR + entry.over[1] / 2, -y);
  dark.rotation.y = angle;
  dark.visible = false;
  viewer.scene.add(dark);
  let model = null, clock = 0, tick = 0, near = false;
  return {
    stands, extend: floors.extend,
    get model() { return model; },
    get ready() { return !!model?.shaded; },
    get lively() { return near && !viewer.software; },
    get within() { return stands() && within(pose.x, pose.y, pose.z); },
    has: (id) => Object.hasOwn(spots, id),
    show(id) {
      const [[a, b, z], turn, pitch] = spots[id], [px, py] = outside(a, b);
      if (!stands()) when.set(OPEN);
      Object.assign(pose, { x: px, y: py, z: FLOOR + z, yaw: angle + PI / 2 + turn, pitch });
      api.spot(px, py);
      api.changed();
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      const its = stands(), far = distance(pose.x, pose.y, pose.z), here = its && !pose.photo;
      if (model) model.group.visible = here && far < SEEN && model.ready;
      dark.visible = its && !model?.group.visible;
      near = here && far < CLOSE;
      if (!here || far > BUILD) return false;
      model ??= hotelModel(viewer.scene);
      if (model.grow()) {
        if (model.ready) model.show(clock);
        return true;
      }
      if (far > SEEN) return false;
      let moved = model.shade(viewer.software ? 40 : 5, dt);
      if (near && !reducedMotion.matches) clock += dt;
      if (near && now >= tick) {
        tick = now + (viewer.software ? 500 : 50);
        model.show(clock);
        moved ||= !viewer.software && !reducedMotion.matches;
      }
      return moved;
    },
  };
}
