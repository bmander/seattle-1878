// The old maps and views of the town, and where each of them shows a place. The numbers come from
// seattle/maps/placed.py, which ties the views of Glover and Koch to the ground.
import { mercator } from "../coords.js";
import { boxOf, stands } from "../footprints.js";
import { clamp } from "../maths.js";
import { inside } from "../outskirts.js";
import { MAPPED } from "../time.js";
import { credits, harris } from "./sanborn.js";

const loc = "https://www.loc.gov/", scan = "https://tile.loc.gov/image-services/iiif/service:gmd:gmd428:g4284:g4284s:";
// `at` is the date that each of them shows. A `view` was drawn as if from the air. Its size is that of the scan.
// A plan can ask to be shown at least so many metres `across`.
export const oldMaps = [
  { id: "harris", at: 1875.5, name: "Harris’s map", date: "1875", source: harris.url, note: "Streets and lots, drawn anew. It shows no houses.", across: 260 },
  { id: "glover", at: 1878.42, name: "Glover’s view", date: "1878", source: loc + "item/75696660/", scan: scan + "pm009730", view: [9536, 5936] },
  { id: "1884", at: 1884.6, name: "Sanborn map", date: "August 1884", source: loc + "item/sanborn09315_001/" },
  { id: "1888", at: 1888.27, name: "Sanborn map", date: "April 1888", source: loc + "item/sanborn09315_002/" },
  { id: "koch", at: 1890.95, name: "Koch’s view", date: "December 1890", source: loc + "resource/g4284s.pm009750/", scan: scan + "pm009750", view: [15389, 10416] },
  { id: "1893", at: MAPPED, name: "Sanborn map", date: "1893", source: credits.url },
  { id: "1908", at: 1908, name: "Baist’s atlas", date: "1908", source: credits.url },
];

// How far in metres from the nearest street corner that ties a view to the ground one may trust it.
const REACH = 350;
// How a corner bends the paper around it, by the square of the distance. Glover's view is bent on the
// ground, in metres, and Koch's on the paper, in thousands of pixels. See glover.py and koch.py.
const bends = {
  glover: { kernel: (d) => Math.exp(-d / 220 ** 2), where: (at) => at },
  koch: { kernel: (d) => (d * Math.log(d + 1e-12)) / 2, where: (at, flat) => flat.map((v) => v / 1000) },
};
// The pixel of a place on the ground: a plane camera and what bends it to meet the corners.
export function pixel(data, id, at) {
  const { plane: m, bent, weights } = data[id], { kernel, where } = bends[id], [x, y] = at;
  const deep = m[6] * x + m[7] * y + m[8], flat = [(m[0] * x + m[1] * y + m[2]) / deep, (m[3] * x + m[4] * y + m[5]) / deep];
  const [u, v] = where(at, flat), shares = [...bent.map(([a, b]) => kernel((a - u) ** 2 + (b - v) ** 2)), 1, u, v];
  return flat.map((p, k) => shares.reduce((sum, share, i) => sum + share * weights[i][k], p));
}
// Whether a sheet of an edition covers a place. See placed.py for the rows. The one sheet of Harris has its edge.
export function covered(sheets, id, at) {
  const { west, north, rows, ring } = sheets[id];
  if (ring) return inside(...at, ring);
  const [x, y] = mercator(at, sheets.squares);
  // An odd number of edges to the left is paper.
  return (rows[Math.floor(y - north)] ?? []).filter((edge) => edge <= x - west).length % 2 === 1;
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
      const [l, b, r, t] = row.box, [left, top, right, foot] = boxOf([[l, b], [r, b], [r, t], [l, t]].map((p) => pixel(data, map.id, p)));
      Object.assign(found, { spot, known: !!known, wide: Math.max(right - left, foot - top) });
    } else if (!covered(data.sheets, map.id, row.at)) continue;
    list.push(found);
  }
  return list;
}

// What to cut from the scan of a view: [x, y, width, height], and where in it the building is, from 0 to 1.
export function cut({ map, spot, wide }, aspect, wider) {
  const [across, down] = map.view, radius = Math.max(wide * 0.55, 24);
  const width = Math.round(clamp(wide * 5, 520, 1500) * (wider ? 2.6 : 1)), high = Math.round(width / aspect);
  // The spot is the foot of the building, so the middle lies a little above it.
  const middle = [spot[0], spot[1] - radius * 0.4];
  const x = Math.round(clamp(middle[0] - width / 2, 0, across - width)), y = Math.round(clamp(middle[1] - high / 2, 0, down - high));
  return { box: [x, y, width, high], ring: [(middle[0] - x) / width, (middle[1] - y) / high, radius / width] };
}
