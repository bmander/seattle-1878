// A house of several floors with stairs between them, and where one can stand in it. The King County
// Court House and the Central School are walked by it. All is in the frame of the house, in metres.
//
// A flight goes up from the middle of its first riser at `from` along the direction `way`. half is
// half its width, and its last riser leads onto the floor above. Floors are [height, outline, holes],
// and walls [x, y, x, y, from, to] are lines that stop one from both sides.
const { abs, floor, hypot, max, min } = Math;
const M = 0.2; // how near one comes to a wall
const HEAD = 2.02; // what one needs to stand under

export const flight = (from, way, half, z, top, n, tread) => ({ from, way, half, z, top, n, rise: (top - z) / n, tread, run: (n - 1) * tread });
export const alongFlight = ({ from, way }, x, y) => { const a = x - from[0], b = y - from[1]; return [a * way[0] + b * way[1], b * way[0] - a * way[1]]; };
// A point of a flight from the way along it, across it to the left, and up from its foot.
export const onFlight = ({ from, way, z }, s, c, h) => [from[0] + way[0] * s - way[1] * c, from[1] + way[1] * s + way[0] * c, z + h];
// How high the step is at a place of a flight, or null beside it. A centimetre before and behind it
// counts as the floor there, so that no gap is left between the two.
export const treadAt = (f, x, y) => { const [s, c] = alongFlight(f, x, y); return s > -0.01 && s < f.run + 0.01 && abs(c) <= f.half ? f.z + (s < 0 ? 0 : s > f.run ? f.n : floor(s / f.tread + 1e-6) + 1) * f.rise : null; };
export const encloses = (path, x, y) => { let odd = false; for (let i = 0, j = path.length - 1; i < path.length; j = i++) { const [a, b] = path[i], [c, d] = path[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd; } return odd; };
// The walls beside a flight, bit by bit, since what stands beside it goes up with it. side is 1 to the
// left of the way up and -1 to the right.
export const beside = (f, side, high = 1) => Array.from({ length: f.n - 1 }, (_, k) => {
  const z = f.z + (k + 1) * f.rise, [a, b] = [k, k + 1].map((i) => onFlight(f, i * f.tread, side * f.half, 0).slice(0, 2));
  return [...a, ...b, z - 0.35, z + high];
});

const ends = (list) => [min(...list), max(...list)];
export function storeys({ floors, flights, walls }) {
  const steps = Object.values(flights), known = new Map();
  // Only a few of the floors, flights and walls are near a place.
  function about(x, y) {
    const a = floor(x), b = floor(y), key = a * 1000 + b;
    let here = known.get(key);
    if (!here) {
      const meets = (list, m) => { const [x0, x1] = ends(list.map((p) => p[0])), [y0, y1] = ends(list.map((p) => p[1])); return x0 < a + 1 + m && x1 > a - m && y0 < b + 1 + m && y1 > b - m; };
      here = {
        lines: walls.filter(([p, q, r, s]) => meets([[p, q], [r, s]], 0.3)), levels: floors.filter(([, path]) => meets(path, 0.01)),
        flights: steps.filter((f) => meets([[0, 1], [0, -1], [f.run, 1], [f.run, -1]].map(([s, c]) => onFlight(f, s, c * f.half, 0)), 0.02)),
      };
      known.set(key, here);
    }
    return here;
  }
  return {
    // The floor of the house next to a height. Nothing counts that has another too close above it.
    height(x, y, z) {
      const all = [], here = about(x, y);
      for (const [h, path, holes = []] of here.levels) if (encloses(path, x, y) && !holes.some((hole) => encloses(hole, x, y))) all.push(h);
      for (const f of here.flights) { const h = treadAt(f, x, y); if (h !== null) all.push(h); }
      let best = null;
      for (const h of all) if (!all.some((k) => k > h + 1e-6 && k < h + HEAD) && (best === null || abs(h - z) < abs(best - z))) best = h;
      return best;
    },
    free: (x, y, z) => !about(x, y).lines.some(([a, b, c, d, from, to]) => {
      if (z + 0.3 >= to || z + 1.7 <= from) return false;
      const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v)));
      return hypot(x - a - t * u, y - b - t * v) < M;
    }),
  };
}
