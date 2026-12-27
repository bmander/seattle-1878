// The old maps and views of the town, and where each of them shows a place. The numbers come from
// seattle/maps/placed.py, which ties the views of Glover and Koch to the ground.
import { fromScene } from "../coords.js";
import { stands } from "../footprints.js";
import { MAPPED } from "../time.js";
import { credits, editions } from "./sanborn.js";

const loc = "https://www.loc.gov/", scan = "https://tile.loc.gov/image-services/iiif/service:gmd:gmd428:g4284:g4284s:";
// `at` is the date that each of them shows. A `view` was drawn as if from the air. Its size is that of the scan.
export const oldMaps = [
  { id: "glover", at: 1878.42, name: "Glover’s view", date: "1878", source: loc + "item/75696660/", scan: scan + "pm009730", view: [9536, 5936] },
  { id: "1884", at: 1884.6, name: "Sanborn map", date: "August 1884", source: loc + "item/sanborn09315_001/" },
  { id: "1888", at: 1888.27, name: "Sanborn map", date: "April 1888", source: loc + "item/sanborn09315_002/" },
  { id: "koch", at: 1890.95, name: "Koch’s view", date: "December 1890", source: loc + "resource/g4284s.pm009750/", scan: scan + "pm009750", view: [15389, 10416] },
  { id: "1893", at: MAPPED, name: "Sanborn map", date: "1893", source: credits.url },
  { id: "1908", at: 1908, name: "Baist’s atlas", date: "1908", source: credits.url },
];
// These have their overview in the walk itself, the others only in the archive.
export const bundled = (id) => editions.includes(+id);

// How far in metres from the nearest street corner that ties a view to the ground one may trust it.
const REACH = 350;
const kernels = {
  glover: (d) => Math.exp(-d / 220 ** 2),
  koch: (d) => (d * Math.log(d + 1e-12)) / 2,
};
function through(m, [x, y]) {
  const w = m[6] * x + m[7] * y + m[8];
  return [(m[0] * x + m[1] * y + m[2]) / w, (m[3] * x + m[4] * y + m[5]) / w];
}
// The pixel of a place on the ground: a plane camera and what bends it to meet the corners.
export function pixel(ties, id, at) {
  const { plane, at: corners, weights } = ties[id], flat = through(plane, at), kernel = kernels[id];
  // Glover's is bent on the ground, and Koch's on the paper, by the thousand pixels.
  const paper = (p) => through(plane, p).map((v) => v / 1000), from = id === "koch" ? paper(at) : at;
  ties[id].from ??= id === "koch" ? corners.map(paper) : corners;
  const bend = [0, 0], add = (k, w) => { bend[0] += k * w[0]; bend[1] += k * w[1]; };
  ties[id].from.forEach(([x, y], i) => add(kernel((x - from[0]) ** 2 + (y - from[1]) ** 2), weights[i]));
  if (id === "koch") [1, ...from].forEach((k, i) => add(k, weights[corners.length + i]));
  return [flat[0] + bend[0], flat[1] + bend[1]];
}
// Whether a sheet of an edition covers a place. See placed.py for the rows.
export function covered(sheets, id, [x, y]) {
  const { lat, lng } = fromScene({ x, y: 0, z: -y }), { west, north, rows } = sheets[id];
  const across = ((lng + 180) / 360) * sheets.squares - west, down = ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * sheets.squares - north;
  // An odd number of edges to the left is paper.
  return ((rows[Math.floor(down)] ?? []).findLastIndex((edge) => edge <= across) + 1) % 2 === 1;
}

// Every map that shows the ground of a building, a row of footprints.js, by date. `when` is "own", or
// "before" it was built, or "after" it was gone. A view also has the `spot` of its foot in pixels, how
// many pixels it is `wide` there, and `known` if somebody has found the building itself on it.
export function mapsOf(row, data) {
  const list = [];
  for (const map of oldMaps) {
    const when = stands(row, map.at) ? "own" : map.at < row.from ? "before" : "after", found = { map, when };
    if (map.view) {
      const known = when === "own" && data[map.id].known[row.id], spot = known || pixel(data, map.id, row.at);
      if (!known && !data[map.id].at.some(([x, y]) => Math.hypot(x - row.at[0], y - row.at[1]) < REACH)) continue;
      if (spot[0] < 0 || spot[1] < 0 || spot[0] > map.view[0] || spot[1] > map.view[1]) continue;
      const [l, b, r, t] = row.box, foot = [[l, b], [r, b], [r, t], [l, t]].map((p) => pixel(data, map.id, p)), span = (k) => Math.max(...foot.map((p) => p[k])) - Math.min(...foot.map((p) => p[k]));
      Object.assign(found, { spot, known: !!known, wide: Math.max(span(0), span(1)) });
    } else if (!covered(data.sheets, map.id, row.at)) continue;
    list.push(found);
  }
  return list;
}

// What to cut from the scan of a view: [x, y, width, height], and where in it the building is, from 0 to 1.
export function cut({ map, spot, wide }, aspect, wider) {
  const [across, down] = map.view, width = Math.round(Math.min(across, Math.max(520, Math.min(1500, wide * 5)) * (wider ? 2.6 : 1))), high = Math.round(width / aspect);
  const radius = Math.max(wide * 0.55, 24), at = [spot[0], spot[1] - radius * 0.4];
  const x = Math.round(Math.max(0, Math.min(across - width, at[0] - width / 2))), y = Math.round(Math.max(0, Math.min(down - high, at[1] - high / 2)));
  return { box: [x, y, width, high], ring: [(at[0] - x) / width, (at[1] - y) / high, radius / width] };
}
