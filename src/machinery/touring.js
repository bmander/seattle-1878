import { when } from "../time.js";
// Going about in a house that is drawn from within only while somebody is near, as the King County
// Court House and the Central School are. From far off dark sheets stand in its openings.
const BUILD = 45, SEEN = 40, CLOSE = 3; // metres: built, drawn, looked at anew

// The driver gives viewer, pose, reducedMotion and api. Of the house there is
//   record                  whose walls must stand before the rooms show
//   stands(year), exists(year)   open to the walker, and there at all
//   open                    the date of ?station=, if the slider has none with the house open
//   spots, outside, floor, angle    see darkDoor.js and the plan
//   extend, distance, within     how one walks in it
//   make(scene)             the model, see rooms.js
//   dark                    the sheets
export function touring({ viewer, pose, reducedMotion, api }, { record, stands: open, exists, open: date, spots, outside, floor, angle, extend, distance, within, make, dark }) {
  const stands = (year = when.now) => open(year);
  let model = null, clock = 0, tick = 0, near = false;
  return {
    stands, extend,
    get model() { return model; },
    get ready() { return !!model?.shaded; },
    get lively() { return near && !viewer.software; },
    get within() { return stands() && within(pose.x, pose.y, pose.z); },
    has: (id) => Object.hasOwn(spots, id),
    show(id) {
      const [[a, b, z], turn, pitch] = spots[id], [px, py] = outside(a, b);
      if (!stands()) when.set(date);
      Object.assign(pose, { x: px, y: py, z: floor + z, yaw: angle + Math.PI / 2 + turn, pitch });
      api.spot(px, py);
      api.changed();
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      const its = exists(when.now), far = distance(pose.x, pose.y, pose.z), here = its && !pose.photo;
      // From the street the halls must not show before the walls around them.
      const walled = within(pose.x, pose.y, pose.z) || !!viewer.later?.drawn(record), was = model?.group.visible;
      if (model) model.group.visible = here && far < SEEN && model.ready && walled;
      dark.visible = its && walled && !model?.group.visible;
      near = here && far < CLOSE;
      if (!here || far > BUILD) return false;
      if (model && model.group.visible !== was) return true;
      model ??= make(viewer.scene);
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
