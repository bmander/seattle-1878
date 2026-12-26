// What comes first: what lies at one's feet, then what is in the view, the nearest before the
// rest, and at last what is behind one's back.
import * as T from "three";

const FEET = 90; // metres within which all comes at once, for one may turn around or walk there
const BEHIND = 2000; // metres by which what is out of view is taken to be farther off
const LATER = 1e9; // for what does not stand at the date
const LOW = -80, HIGH = 160; // the later town lies between these heights

export function glance() {
  const frustum = new T.Frustum(), look = new T.Matrix4(), box = new T.Box3();
  let ready = false;
  const from = (camera) => {
    if (!(ready = !!camera?.projectionMatrix)) return;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(look.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    // The landscape is drawn with a camera that sees farther than that of the town.
    frustum.planes[4].constant = Infinity;
  };
  // room: [west, south, east, north] in metres of the map.
  const shows = ([west, south, east, north]) => {
    box.min.set(west, LOW, -north), box.max.set(east, HIGH, -south);
    return !ready || frustum.intersectsBox(box);
  };
  return {
    from,
    sees(room, camera) {
      if (camera) from(camera);
      return shows(room);
    },
    // For the crew: the lowest comes first. far is in metres, and weight what one of them counts.
    rank: (far, room, due = true, weight = 1) => (due ? 0 : LATER) + far * weight + (far < FEET || shows(room) ? 0 : BEHIND),
  };
}
