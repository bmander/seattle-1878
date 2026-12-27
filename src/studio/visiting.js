import { dayOf, HOUR, when } from "../time.js";
import { cover, spots, stands as open } from "./darkDoor.js";
import { distance, studioFloors, within } from "./studioFloors.js";
import { studioModel } from "./studioModel.js";
import { angle, FLOOR, outside, SAT, sitting } from "./studioPlan.js";
import { viewZoom } from "../viewHash.js";
// Going into the gallery of E. M. Sammis. It is drawn from within only while somebody is near. From
// far off a dark sheet stands in the open door. The way of hotel/visiting.js.
const { max, PI } = Math, BUILD = 45, SEEN = 40, CLOSE = 6; // metres: built, drawn, looked at anew
const LIGHT = 11; // the hour of a link that names none, for plates were made by day
// How near the plate of the portrait brings it: the whole of it, as high or as wide as the window.
function plate(aspect) {
  const [wide, high] = sitting.size, half = 0.5 / sitting.lens;
  return viewZoom(aspect, (Math.atan(max((half * wide) / high, half * aspect)) * 360) / PI);
}
const stands = (year = when.now) => open(year);

// dark: the sheet in the door, if it is there already.
export function visiting({ viewer, pose, reducedMotion, api, dark = cover(viewer.scene) }) {
  const floors = studioFloors(pose, stands);
  let model = null, clock = 0, tick = 0, near = false, low = null;
  return {
    stands, extend: floors.extend,
    get model() { return model; },
    get ready() { return !!model && model.uniforms.shaded.value === 1; },
    get lively() { return near && !viewer.software; },
    get within() { return stands() && within(pose.x, pose.y, pose.z); },
    has: (id) => Object.hasOwn(spots, id),
    show(id) {
      const [[a, b, z], turn, pitch] = spots[id], [px, py] = outside(a, b);
      const late = Math.abs(when.hour - HOUR) < 0.6; // the evening in which every walk begins
      if (!stands()) when.set(SAT);
      if (late) when.to(dayOf(when.goal) + LIGHT / 24);
      Object.assign(pose, { x: px, y: py, z: FLOOR + z, yaw: angle + PI / 2 + turn, pitch });
      // A new date sets one on one's feet. Whoever looks through the camera stoops until the first step.
      low = z ? { x: px, y: py, z: FLOOR + z } : null;
      api.zoom?.(id === "portrait" ? plate(viewer.camera.aspect) : 1);
      api.spot(px, py);
      api.changed();
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      if (low && low.x === pose.x && low.y === pose.y) pose.z = low.z;
      else low = null;
      const its = stands(), far = distance(pose.x, pose.y, pose.z), here = its && !pose.photo;
      if (model) model.group.visible = here && far < SEEN && model.ready;
      dark.visible = its && !model?.group.visible;
      near = here && far < CLOSE;
      if (!here || far > BUILD) return false;
      model ??= studioModel(viewer.scene);
      const show = () => model.show({ x: pose.x, y: pose.z + 1.67, z: -pose.y }, clock);
      if (model.grow()) {
        if (model.ready) show();
        return true;
      }
      if (far > SEEN) return false;
      let moved = model.shade(viewer.software ? 40 : 5, dt);
      if (near && !reducedMotion.matches) clock += dt;
      if (near) show();
      if (near && now >= tick) {
        tick = now + (viewer.software ? 500 : 50);
        moved ||= !viewer.software && !reducedMotion.matches;
      }
      return moved;
    },
  };
}
