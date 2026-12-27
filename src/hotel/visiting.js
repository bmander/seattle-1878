import { when } from "../time.js";
import { cover, spots, stands as open } from "./darkDoor.js";
import { distance, hotelFloors, within } from "./hotelFloors.js";
import { hotelModel } from "./hotelModel.js";
import { angle, FLOOR, outside } from "./hotelPlan.js";
// Going into the Hotel Denny. It is drawn from within only while somebody is near. From far
// off a dark sheet stands in the open door. The way of power/tending.js, without the work.
const { PI } = Math, BUILD = 45, SEEN = 40, CLOSE = 6; // metres from the porch and the walls: built, drawn, the fire flickers
const OPEN = 1892; // the date of ?station=, if the slider has none with the hotel
const stands = (year = when.now) => open(year);

// dark: the sheet in the door, if it is there already.
export function visiting({ viewer, pose, reducedMotion, api, dark = cover(viewer.scene) }) {
  const floors = hotelFloors(pose, stands);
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
