// The map, for each year. How many particular things a square of ground has: the parts of the models
// in it, what the records say of its stock houses, and the trees, fences, wharves and ships that
// somebody placed by a source. And how precisely what stands and lies in it is known. That is the
// mean over the square, by the ground that each thing covers. The mean is that of the powers of
// ten, so that one house a kilometre off does not stand for its street.
import { boxOf, stands } from "../footprints.js";
import { inside } from "../outskirts.js";
import { covered } from "../survey/oldMaps.js";
import { span } from "../time.js";
import { areaOf, inYear, rules } from "./buildings.mjs";
import { NONE, byteOf, manyByte, partNames } from "./scale.js";

const { ceil, floor, hypot, log10, max, min } = Math;
export const CELL = 100; // metres
export const GRID = { x: -11000, y: -9000, wide: 260, high: 205 };
export const YEARS = [1851.6, 1853, 1856.1, 1860, 1865, 1870, 1875, 1878.4, 1881, 1884.6, 1886.5, 1888.3, 1889.5, 1891, 1893.5, 1897, 1900, 1903.4];
const kind = Object.fromEntries(partNames.map((name, i) => [name, i]));
const EDITIONS = ["1884", "1888", "1893"];

// How far apart the heights of the ground are at a place, in metres. Nothing smaller is there.
function spacing(city, relief, alki, beacon) {
  const gap = (axis) => { const steps = axis.slice(1).map((v, i) => v - axis[i]); return (v) => { const i = axis.findIndex((a) => a > v); return i < 1 ? Infinity : steps[i - 1]; }; };
  const [x, y, u, v] = [gap(relief.x), gap(relief.y), gap(alki.x), gap(alki.y)], within = (a, p) => p > a[0] && p < a.at(-1);
  return (px, py) => {
    if (within(city.xs, px) && within(city.ys, py)) return 4;
    if (px > beacon[0] && px < beacon[1] && py > beacon[2] && py < beacon[3]) return 4;
    return min(within(alki.x, px) && within(alki.y, py) ? max(u(px), v(py)) : Infinity, max(x(px), y(py)), 420);
  };
}

export function chart({ city, houses, grounds, land, relief, alki, beacon, sheets, near, measured, parts }) {
  const { x, y, wide, high } = GRID, n = wide * high, cellOf = (px, py) => { const i = floor((px - x) / CELL), j = floor((py - y) / CELL); return i < 0 || j < 0 || i >= wide || j >= high ? -1 : j * wide + i; };
  const middles = Array.from({ length: n }, (_, k) => [x + ((k % wide) + 0.5) * CELL, y + (floor(k / wide) + 0.5) * CELL]);
  const dry = Float32Array.from(middles, ([a, b]) => { let sum = 0; for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) sum += land(a + (i * CELL) / 3, b + (j * CELL) / 3) ? 1 : 0; return sum / 9; });
  const apart = spacing(city, relief, alki, beacon), open = Float32Array.from(middles, ([a, b]) => hypot(apart(a, b), rules.cover[0]));
  // Which squares a thing lies in, as [square, square metres].
  const spreadOver = (box, area) => {
    const [l, b, r, t] = box, across = max(1, ceil((r - l) / 25)), down = max(1, ceil((t - b) / 25)), found = new Map();
    for (let i = 0; i < across; i++) for (let j = 0; j < down; j++) {
      const k = cellOf(l + ((i + 0.5) * (r - l)) / across, b + ((j + 0.5) * (t - b)) / down);
      if (k >= 0) found.set(k, (found.get(k) ?? 0) + area / across / down);
    }
    return [...found];
  };
  const built = houses.map((h) => ({ ...h, over: spreadOver(h.row.box, h.area) }));

  // Streets, wharves and yards, with a life and an error.
  const surveyed = (at) => EDITIONS.some((year) => covered(sheets, year, at)), things = [];
  const along = (line, width, metres, part, from, to) => {
    const over = new Map();
    for (let i = 1; i < line.length; i++) {
      const [a, b] = line[i - 1], [c, d] = line[i], long = hypot(c - a, d - b), steps = max(1, ceil(long / 20));
      for (let s = 0; s < steps; s++) {
        const at = [a + ((c - a) * (s + 0.5)) / steps, b + ((d - b) * (s + 0.5)) / steps], k = cellOf(...at);
        if (k < 0) continue;
        const has = over.get(k) ?? [0, 0], area = (long / steps) * width;
        over.set(k, [has[0] + area, has[1] + area * log10(metres(at))]);
      }
    }
    for (const [k, [area, sum]] of over) things.push({ k, area, metres: 10 ** (sum / area), part, from, to });
  };
  const way = (at) => (surveyed(at) ? measured.map.place : min(rules.street[0], near(at, "koch")));
  for (const [a, b, half] of city.roads) along([a, b], 2 * half, () => measured.map.place, "street", 1853.39, 1884.6);
  const yard = (box, area, record) => { const [from, to] = span(record); for (const [k, m2] of spreadOver(box, area)) things.push({ k, area: m2, metres: rules.yard[0], part: "ground", from, to }); };
  const photographed = (r) => JSON.stringify([r.sources, r.why]).includes("photograph");
  for (const r of grounds) {
    const [from, to] = span(r), ring = r.outline && Array.from({ length: r.outline.length / 2 }, (_, i) => [r.outline[2 * i], r.outline[2 * i + 1]]);
    if (["street", "rail"].includes(r.kind) && r.line?.length > 1) along(r.line, r.width ?? 4, way, "street", from, to);
    else if (r.kind === "deck" && ring) for (const [k, area] of spreadOver(boxOf(ring), areaOf(ring))) things.push({ k, area, metres: way(ring[0]), part: "street", from, to });
    else if (!photographed(r)) continue;
    else if (["yard", "bare"].includes(r.kind) && ring) yard(boxOf(ring), areaOf(ring), r);
    else if (["fence", "board fence", "wall"].includes(r.kind) && r.line?.length > 1) along(r.line, 2, () => rules.yard[0], "ground", from, to);
    // The room of a tree.
    else if (r.kind === "plants") for (const [a, b] of r.at) yard([a, b, a, b], 25, r);
  }

  // What else there is to see that somebody put there for itself, as [square, how many, from, to].
  const extras = parts.things.map(([a, b, many, from, to]) => [cellOf(a, b), many, from ?? -Infinity, to ?? Infinity]).filter(([k]) => k >= 0);
  const once = (record, cells, many = 1) => { const [from, to] = span(record); for (const k of new Set(cells)) if (k >= 0) extras.push([k, many, from, to]); };
  for (const r of grounds) {
    const line = r.line ?? r.at ?? (r.outline ? [[r.outline[0], r.outline[1]]] : []);
    if (r.kind === "plants") for (const [a, b] of r.at) once(r, [cellOf(a, b)]);
    // Every point of a line or a yard that has a height of its own was measured.
    else if (r.spots) once(r, [cellOf(r.spots[0][0], r.spots[0][1])], r.spots.length);
    else once(r, line.map(([a, b]) => cellOf(a, b)));
  }

  const planes = YEARS.flatMap((year) => {
    const weight = new Float64Array(n), sum = new Float64Array(n), share = partNames.map(() => new Float64Array(n)), count = new Uint8Array(n), many = new Float64Array(n), detail = new Uint8Array(n).fill(NONE), own = new Uint8Array(n);
    const put = (k, area, metres, part) => {
      const far = log10(metres);
      weight[k] += area;
      sum[k] += area * far;
      // What is off by a hand's breadth is not what one would work on.
      share[kind[part]][k] += area * max(0, far + 1);
    };
    for (const h of built) {
      const found = inYear(h, year, measured.turnover);
      if (!found) continue;
      const { there, share: part, metres, late } = found;
      for (const [k, area] of h.over) put(k, area * part, metres, late ? "date" : h.weakest);
      const k = cellOf(...h.row.at);
      if (!there) continue;
      for (const [k, area] of h.over) many[k] += (h.detail * area) / h.area;
      if (k >= 0 && count[k] < 255) count[k]++, (own[k] += h.own ? 1 : 0);
    }
    for (const [k, more, from, to] of extras) if (from <= year && year < to) many[k] += more;
    for (const t of things) if (stands(t, year)) put(t.k, t.area, t.metres, t.part);
    const error = new Uint8Array(n).fill(NONE), weakest = new Uint8Array(n);
    for (let k = 0; k < n; k++) {
      // What nothing covers is open ground.
      const rest = dry[k] * CELL ** 2 - weight[k];
      if (dry[k] && rest > 0) put(k, rest, open[k], "ground");
      // A wharf or a ship may lie where there is no land.
      if (weight[k] || many[k]) detail[k] = manyByte(many[k]);
      if (!weight[k]) continue;
      error[k] = byteOf(10 ** (sum[k] / weight[k]));
      weakest[k] = share.reduce((best, s, i) => (s[k] > share[best][k] ? i : best), 0);
    }
    return [error, weakest, count, detail, own];
  });
  return planes;
}
// The part of town of a place, by the districts of the records.
export const districts = (rings) => ([x, y]) => Object.entries(rings).find(([, { ring }]) => inside(x, y, ring))?.[0] ?? null;
