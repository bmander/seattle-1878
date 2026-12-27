// Alki Point: its ground from alki.gz, which seattle/tools/alki.py bakes, its open grass and its
// forest, and when that was cut. docs/research/alki.md has the sources and says what is a guess.
import { unpackRelief } from "../outland.js";
import { within } from "../outskirts.js";
import { bin, clamp, smooth } from "../maths.js";
import { reach } from "./shoals.js";
import place from "../../data/alki.json" with { type: "json" };

const SEA = -54.65, { sin, cos, floor, hypot, max, min, PI } = Math;
export const BOUNDS = place.bounds, SHORE = place.shore;
const [WEST, EAST, SOUTH, NORTH] = BOUNDS;
// What still stands when the walk ends.
export const NEVER = 3000;

export function point(data) {
  const { x: xs, y: ys, h } = unpackRelief(data), wide = xs.length;
  const inside = (x, y) => x >= WEST && x < EAST && y >= SOUTH && y < NORTH;
  // Between the same two triangles as the mesh has.
  function height(x, y) {
    const i = bin(xs, x), j = bin(ys, y), k = j * wide + i, a = (x - xs[i]) / (xs[i + 1] - xs[i]), b = (y - ys[j]) / (ys[j + 1] - ys[j]);
    return SEA + h[k] * (1 - max(a, b)) + h[k + wide + 1] * min(a, b) + h[k + 1] * max(0, a - b) + h[k + wide] * max(0, b - a);
  }
  return { xs, ys, h, inside, height };
}

const hash = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };
function noise(x, y) {
  const i = floor(x), j = floor(y), s = smooth(0, 1, x - i), t = smooth(0, 1, y - j);
  return (hash(i, j) * (1 - s) + hash(i + 1, j) * s) * (1 - t) + (hash(i, j + 1) * (1 - s) + hash(i + 1, j + 1) * s) * t;
}
const bog = within(place.marsh), MARSH = [...place.marsh, place.marsh[0]];
// How wet a place is, from 0 to 1 in the marsh behind the beach.
export const marsh = (x, y) => (x < -6260 || x > -5800 || y < 190 || y > 350 ? 0 : clamp(0.5 + (bog(x, y) ? 1 : -1) * reach(x, y, MARSH) / 24));
// The open ground along the beach by the survey of 1854, from 0 to 1. Each opening has its middle, its half sides and its turn.
export function meadow(x, y) {
  let most = 0;
  for (const [a, b, l, w, turn] of place.meadow) {
    const c = cos((turn * PI) / 180), s = sin((turn * PI) / 180), u = ((x - a) * c + (y - b) * s) / l, v = ((y - b) * c - (x - a) * s) / w;
    most = max(most, 1.35 - hypot(u, v) + 0.5 * (noise(x / 31, y / 27) - 0.5));
  }
  return smooth(0.25, 0.55, most);
}

// The first settlers built about here, and Maynard, Hanson and Olson farmed from here.
const TOWN = [-7200, 455], FARM = [-6890, 330];
const shore = SHORE.filter(([x, y]) => y > 300 || x < -7060), far = (x, y, [a, b]) => hypot(x - a, y - b);
// The year in which the trees of a place are cut. The settlers took the timber nearest the water
// first, then Terry's logs and Renton's mill what a team could reach. The farm opened the flat from
// its house outward. The bluff stood longest, and part of it to the end.
export function cut(x, y, z, share = 0.5) {
  const h = z - SEA, own = 3 * (noise(x / 60, y / 60) - 0.5);
  if (h > 13 && far(x, y, [-7205, 380]) > 90) return share < 0.42 ? 1886 + 11 * hash(floor(x / 90), floor(y / 90)) + own / 3 : NEVER;
  const water = reach(x, y, shore), town = far(x, y, TOWN), farm = far(x, y, FARM);
  let year = 1869 + min(1, farm / 750) * 19 + own;
  if (share > 0.86 && farm > 120) year = NEVER;
  if (farm < 170) year = min(year, 1857.4 + farm / 150);
  // The survey of 1854 still has trees on the knoll behind the houses.
  if (town < 420 && share > 0.25) year = min(year, 1855.5 + town / 120);
  if (water < 95 && x > -7010 && x < -6080) year = min(year, 1851.94 + 1.1 * share + water / 160);
  if (town < 130 && h < 4) year = min(year, 1851.8 + town / 200);
  return year;
}
// The same for the ground itself, which does not know each tree: when it turns to grass.
export const opened = (x, y, z) => (meadow(x, y) > 0.5 ? 1800 : cut(x, y, z, z - SEA > 13 ? 1 : 0.6));

// The forest of 1851 as [x, y, z, height, the year in which it falls]. Firs grew tall on the bluff
// and more thinly on the flat. What is lower than 5.7 m is alder, willow and wild cherry.
export function trees({ height, inside }) {
  let seed = 1851;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296, size = 11.5, list = [];
  for (let Y = SOUTH; Y < NORTH; Y += size) for (let X = WEST; X < EAST; X += size) {
    const x = floor((X + rand() * size) * 10) / 10, y = floor((Y + rand() * size) * 10) / 10, share = rand(), chance = rand(), kind = rand();
    if (!inside(x, y)) continue;
    const z = height(x, y), h = z - SEA;
    if (h < 2.35 || meadow(x, y) > 0.3 || marsh(x, y) > 0.3) continue;
    // Close together on the slopes, with room between the groves on the flat.
    const steep = h > 11, thick = steep ? 0.72 : 0.1 + 0.75 * smooth(0.38, 0.62, noise(x / 85 + 9, y / 70));
    if (chance > thick) continue;
    const low = kind < (steep ? 0.12 : 0.26), tall = low ? 3.4 + 2.2 * share : (steep ? 24 : 19) + 27 * share * (0.6 + 0.4 * kind);
    list.push([x, y, floor(z * 100 - 25) / 100, floor(tall * 10) / 10, floor(100 * cut(x, y, z, kind)) / 100]);
  }
  return list;
}
