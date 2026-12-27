// The tiles of today know no depths off West Seattle, and the relief of shore.gz has land there
// that never was: a ridge before Duwamish Head and a bar beside the shore south of Alki. The shore of
// 1894 in data/alki.json says where the water begins. The bed falls from it as it does before the town.
import { within } from "../outskirts.js";
import place from "../../data/alki.json" with { type: "json" };

const { min, max, hypot } = Math, SHORE = place.shore, sea = within([...SHORE, ...place.deep]);
const ring = [...SHORE, ...place.deep], [west, east, south, north] = [min(...ring.map((p) => p[0])), max(...ring.map((p) => p[0])), min(...ring.map((p) => p[1])), max(...ring.map((p) => p[1]))];

export function reach(x, y, line) {
  let near = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], u = line[i][0] - a, v = line[i][1] - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
    near = min(near, hypot(x - a - t * u, y - b - t * v));
  }
  return near;
}
// Metres from the shore out to a place in the water, and 0 on the land.
export const off = (x, y) => (x > west && x < east && y > south && y < north && sea(x, y) ? reach(x, y, SHORE) : 0);
// Takes the shoals out of the heights of a relief. What it had before stays in land.was, for the
// trees of horizon.js are counted by it.
export function settle(land) {
  const { x, y, h } = land;
  land.was = h.slice();
  for (let j = 0, k = 0; j < y.length; j++) for (let i = 0; i < x.length; i++, k++) {
    const out = off(x[i], y[j]);
    if (out > 0) h[k] = min(h[k], max(-7, -0.055 * out));
  }
  return land;
}
