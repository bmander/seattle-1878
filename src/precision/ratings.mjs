// A rating for every photograph, on the same meter: how closely the scene agrees with it by what
// is known. Each building in it counts by the part of the picture that it fills, with its own error
// and that of the camera at its distance. And what is still to be read from it.
import { stands } from "../footprints.js";
import { rules } from "./buildings.mjs";
import { spread } from "./network.mjs";
import { words } from "./scale.js";

const { hypot, log10, max, min } = Math;
const [place, size, height] = ["place", "size", "height"].map((k) => rules.photograph[k][0]);
// What a building is known to once it is fitted to a photograph and drawn after it.
export const FITTED = hypot(place, size, height, rules.front.partly[0]);

// `sightings` is the list that the build makes, `points` the network.
export function rate({ views, houses, points, sightings, cameras }) {
  const byId = new Map(houses.map((h) => [h.row.id, h])), seen = new Map(views.map((q) => [q.letter, []])), within = new Map();
  for (const [id, list] of Object.entries(sightings.sites)) for (const [k, share, ...box] of list) {
    const [l, t, r, b] = box.map((v) => max(0, min(1, v / 1000)));
    // With no share the camera is in or on the building, which then hides much or all of the rest.
    if (!share) within.set(sightings.photos[k], byId.get(id)?.row.name);
    if (share && byId.has(id)) seen.get(sightings.photos[k])?.push({ house: byId.get(id), fills: ((r - l) * (b - t) * share) / 100 });
  }
  return views.map((q) => {
    const marks = points.filter((p) => p.photos.includes(q.letter)), all = seen.get(q.letter);
    let weight = 0, sum = 0, left = 0;
    const toDo = [];
    for (const { house, fills } of all) {
      const far = hypot(house.row.at[0] - q.cam[0], house.row.at[1] - q.cam[1]), error = hypot(house.error, far * spread(q));
      weight += fills;
      sum += fills * log10(error);
      // What the photograph could still tell: not of what it shows as a speck.
      if (fills < 0.0005 || house.error < 1.5 * FITTED) continue;
      const gain = Math.sqrt(fills) * log10(house.error / hypot(FITTED, far * spread(q)));
      if (gain > 0) toDo.push([house.row.id, gain]), (left += gain);
    }
    // Where the list has nothing of the picture, the buildings that its marks lie on tell.
    const solved = marks.filter((p) => p.error !== null);
    if (!weight) for (const { row, error } of houses) {
      const [l, b, r, t] = row.box, on = marks.filter(({ at: [x, y] }) => x > l - 1 && x < r + 1 && y > b - 1 && y < t + 1).length;
      if (on && stands(row, cameras[q.letter].best)) (weight += on), (sum += on * log10(hypot(error, hypot(row.at[0] - q.cam[0], row.at[1] - q.cam[1]) * spread(q))));
    }
    return {
      letter: q.letter, title: q.title, error: weight ? 10 ** (sum / weight) : null,
      camera: q.rms ?? null, marks: marks.length, solved: solved.length,
      shows: all.length, blocked: all.length ? null : within.get(q.letter) ?? null, left, toDo: toDo.sort((a, b) => b[1] - a[1]).map(([id]) => id),
    };
  });
}

// "Right to about 1.4 m", with what that rests on.
export const about = ({ error, camera, marks, solved, shows, blocked, toDo }) => ({
  short: error === null ? "Not rated" : `Right to about ${words(error)}`,
  long: `The camera fits its ${marks} ${marks === 1 ? "mark" : "marks"} to ${camera === null ? "an unknown error" : camera.toFixed(1) + " pixels"} at 900 wide. ${marks === 1 && solved ? "It is a control point" : `${solved === marks ? "All" : solved || "None"} of them ${solved < 2 ? "is a control point" : "are control points"}`}.${toDo.length ? ` ${toDo.length} ${toDo.length === 1 ? "building" : "buildings"} in plain view could still be fitted to it.` : ""}${shows ? "" : error === null ? " No building of the model is known to be in it, so there is nothing to compare." : ` ${blocked ? `The camera is inside a building of the model, ${blocked}` : "No building of the model is in plain view"}, so the rating rests on the buildings that its marks lie on.`}`,
});
