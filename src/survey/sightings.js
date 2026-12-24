// The photographs that show a building, as the build found them with sightings.mjs.
import { views } from "./controls.js";

let found = { photos: [], sites: {} };
export function loadSightings(data) {
  found = data;
}
// The best first. `share` is how much of it nothing hides, and `on` says that the camera
// stood on the building itself.
export function sightingsOf(id) {
  return (found.sites[id] ?? []).flatMap(([k, share, ...box]) => {
    const i = views.findIndex((q) => q.letter === found.photos[k]);
    return i < 0 ? [] : [{ i, photo: views[i], on: !share, share: share / 100, box: box.map((v) => v / 1000) }];
  });
}
