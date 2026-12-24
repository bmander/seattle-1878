import { sites } from "./fitGeometry.js";
import { pickedSite } from "./fitWalk.js";
import { photos } from "./controls.js";
import { sightingsOf } from "./sightings.js";
import { lives } from "../lives.js";

// A scan can observe several controls on one structure. Keep the actual
// marks, including their original image coordinates, keyed by persistent ID.
const observations = new Map();
for (const [i, photo] of photos.entries()) {
  for (const mark of photo.marks) {
    if (!observations.has(mark.id)) observations.set(mark.id, []);
    observations.get(mark.id).push({ i, photo, mark });
  }
}

export function evidence(site) {
  const fit = sites[site.id];
  const points = site.controls.map((c) => ({ ...c, views: observations.get(c.id) || [] }));
  // The two local Plummer cameras have named points in the photo viewer.
  // Exclude the fence controls and keep the local origin explicit.
  if (site.id === "S432") {
    for (const [id, views] of observations) {
      const { name } = views[0].mark;
      if (id.startsWith("plummer-") && Object.hasOwn(fit.points, name))
        points.push({ id, feature: name, views, local: true });
    }
  }
  const measured = new Set(points.flatMap((p) => p.views.map((v) => v.i)));
  const references = [];
  for (const [i, photo] of photos.entries()) {
    if (measured.has(i) || !(site.views.includes(photo.letter) || fit?.picks?.[photo.letter])) continue;
    // Compare the unmeasured half with its neighbour's ridge in the same frame.
    const guide = site.id === "S010" ? photo.marks.find(m => m.i === 246)?.id : ["S451","S452"].includes(site.id) ? "uppermain" : site.id === "S453" ? "coveyard" : site.id === "S450" ? "gasworks" : site.id === "S449" ? "millhill" : site.id === "S441" ? "madison" : site.id === "S437" ? "stack" : ["S434", "S435"].includes(site.id) ? "roofs" : null;
    references.push({ i, photo, guide: site.detailS || (site.detailF && photo.letter === "F") || ["S004","S461","S462"].includes(site.id) ? site.id : guide });
  }
  return { points, references };
}

// The other photographs of any year in which the building should show, going by the
// cameras and the model alone.
export function seenIn(site, { points, references } = evidence(site)) {
  const known = new Set([...points.flatMap((p) => p.views), ...references].map((v) => v.i));
  return sightingsOf(site.id).filter((v) => !known.has(v.i));
}

// How far a place on the map lies outside one part of a footprint, and how far
// the building reaches past its walls on that side.
export function partGap(site, [x, y, w, d, angle, shear = 0], px, py) {
  const dx = px - x, dy = py - y;
  const c = Math.cos(angle), s = Math.sin(angle);
  const u = dx*c + dy*s, v = dy*c - dx*s - u*shear;
  const distance = Math.hypot(Math.max(0, Math.abs(u)-w/2), Math.max(0, Math.abs(v)-d/2));
  // Allow for eaves, shop signs and the projecting university portico.
  // Both arms of S485’s veranda belong to the main house.
  const porch = site.id==="S485" && x===site.parts[0][0] &&
    u>=-w/2-1.38 && u<=w/2+.14 && v>=-d/2-1.56 && v<=d/2+.14;
  const southPorch = site.ridgePicks && x===site.parts[0][0] &&
    u>=-w/2-1.9 && u<=w/2+.14 && v>=-d/2-.14 && v<=d/2+(site.id==="S497"?1.67:.14);
  const overhang = southPorch ? 2.54 : porch ? 2.1 : (site.id === "S009" || site.id === "S010") && u < -w/2 ? 1.71 : site.id === "S141" ? (v < -d/2 ? 3.8 : 2.45) : site.id === "S143" && v < -d/2 ? 1.55 : site.id === "S149" && v < -d/2 ? 4.35 : site.id === "S370" && u < 0 && Math.abs(v) < 7 ? 3.7 : site.id === "S441" ? 1.45 : 1.15;
  return { distance, overhang };
}

export function buildingAt(hit, city, early) {
  if (!hit?.face) return null;
  const mill = city.place.millPhases;
  const active = (s) => mill.early.includes(s) || ((!early || !mill.laterIds.includes(s.id)) && lives.alive(lives.number(s.id)));
  const id = pickedSite(hit);
  if (id) return city.inventory.find((s) => s.id === id && active(s)) || null;

  // The campus, signs and most streamed streets share meshes. Test only
  // the frontmost building surface, never a footprint beyond the hit.
  const { object, face, point } = hit;
  const kind = object.geometry.attributes.ink?.getX(face.a) % 64;
  if (!object.userData.sign && !(kind <= 24 || kind === 28 || kind === 29 ||
      kind === 47 || kind === 48 || kind === 49 || kind === 50 || kind === 51 ||
      kind === 54 || kind === 55 || kind === 62 || kind === 63)) return null;
  if (object.name === "land") return null;
  // The bake knows whose wall this is. Only what belongs to no house goes by its place.
  const owner = object.geometry.attributes.owner?.getX(face.a) ?? object.userData.owner;
  const whose = owner && lives.id(owner);
  const sites = early ? city.inventory.concat(mill.early) : city.inventory;
  const own = whose && sites.find((s) => s.id === whose);
  if (own) return own;

  let best = null, gap = Infinity;
  for (const site of sites) {
    if (!site.parts || !active(site)) continue;
    for (const part of site.parts) {
      const { distance, overhang } = partGap(site, part, point.x, -point.z);
      if (distance <= overhang && distance < gap) {
        gap = distance;
        best = site;
      }
    }
  }
  return best;
}
