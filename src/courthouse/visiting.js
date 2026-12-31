import { when } from "../time.js";
import { angle, FLOOR, outside, SITE } from "./courtPlan.js";
import { courtFloors, distance, within } from "./courtFloors.js";
import { courtModel } from "./courtModel.js";
import { cover, exists, spots, stands as open } from "./darkDoor.js";
// Going into the King County Court House and up its tower. It is drawn from within only while
// somebody is near. From far off dark sheets stand in its openings. The way of hotel/visiting.js.
const { PI } = Math, BUILD = 45, SEEN = 40, CLOSE = 3; // metres: built, drawn, looked at anew
const OPEN = 1892.42; // the date of ?station=, if the slider has none with the court house
const stands = (year = when.now) => open(year);

// dark: the sheets, if they are there already.
export function visiting({ viewer, pose, reducedMotion, api, dark = cover(viewer.scene) }) {
  const floors = courtFloors(pose, stands);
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
      const its = exists(when.now), far = distance(pose.x, pose.y, pose.z), here = its && !pose.photo;
      // From the street the halls must not show before the walls around them.
      const walled = within(pose.x, pose.y, pose.z) || !!viewer.later?.drawn(SITE.record), was = model?.group.visible;
      if (model) model.group.visible = here && far < SEEN && model.ready && walled;
      dark.visible = its && walled && !model?.group.visible;
      near = here && far < CLOSE;
      if (!here || far > BUILD) return false;
      if (model && model.group.visible !== was) return true;
      model ??= courtModel(viewer.scene);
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
