// Every photograph that faces a building: those of its lifetime first, and of these the
// ones that show it before the ones in which something is likely to hide it.
import { evidence } from "./buildings.js";
import { sightingsOf } from "./sightings.js";
import { alive, span } from "../time.js";

// When it stood. A record of the later town carries its dates itself. The register also marks
// some buildings of the first town with `later: true`, and these have their dates in `life`.
export const lifeOf = (site) => site.later?.why || site.later?.built ? site.later : site.life;

// What the photographs of a building were known to show before anyone asked for its outline:
// by the marks and references that people entered, and by the drawing of the build.
export function listed(site) {
  const { points, references } = evidence(site), rows = new Map();
  for (const { i, on, share } of sightingsOf(site.id)) rows.set(i, { on, share });
  for (const { i } of points.flatMap((p) => p.views)) rows.set(i, { ...rows.get(i), entered: true });
  for (const { i, guide } of references) rows.set(i, { ...rows.get(i), entered: true, guide });
  return rows;
}

// How a building stands to the day of a photograph: "before" it, "after" it, or "" while it stood.
export function when(site, photo) {
  const life = lifeOf(site), day = photo.when?.best;
  if (!life || !Number.isFinite(day) || alive(life, day)) return "";
  return day < span(life)[0] ? "before" : "after";
}

// How far a building is from the camera, if one knows where it stood.
export function distanceTo(site, { cam }) {
  const at = site.later?.at ?? site.parts?.[0];
  return at && Math.hypot(at[0] - cam[0], at[1] - cam[1]);
}

// The part of the picture that an outline takes up.
function size({ box }) {
  const [l, t, r, b] = box.map((v) => Math.max(0, Math.min(1, v)));
  return (r - l) * (b - t);
}

// `trace` gives the outline of a building on a photograph, or null outside the picture.
export function sightedBy(site, photos, trace) {
  const groups = { clear: [], hidden: [], before: [], after: [] }, known = listed(site), order = [...known.keys()];
  for (const [i, photo] of photos.entries()) {
    const row = known.get(i), outline = trace(site, photo);
    if (!row && !outline) continue;
    const distance = distanceTo(site, photo);
    // The dates come first: a photograph from before or after its years is of other years,
    // even if somebody has listed it for the building.
    const group = when(site, photo) || (row ? "clear" : "hidden");
    groups[group].push({ i, photo, outline, distance, ...row, size: outline ? size(outline) : 0 });
  }
  const rank = ({ i, share }) => (share === undefined ? Infinity : order.indexOf(i));
  groups.clear.sort((a, b) => !!a.on - !!b.on || (rank(a) === rank(b) ? b.size - a.size : rank(a) - rank(b)));
  for (const name of ["hidden", "before", "after"]) groups[name].sort((a, b) => b.size - a.size);
  return groups;
}
