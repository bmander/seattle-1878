// A burying ground: mounds, head and foot boards, a few tablets of marble and some family lots
// inside pickets.
//
// All of it is a guess in the manner of the time, for no picture of the Seattle Cemetery has
// been found. What is known is the ground, the years and that 221 graves were moved in 1884.
// See docs/research/seattle-cemetery.md. The graves lie with the head to the west, as was the
// custom, so a record should have its u axis running east. The markers bear no names.
import { register } from "./index.js";
import { span } from "../../time.js";

const GRAVES = 221, FIRST = 20; // when it closed, and brought from older ground when it opened
const LOT = [6.2, 5.4], LANE = [5, 3.4]; // a family lot, and the lane: its middle and half its width
const FENCED = 8, GREEN = 3; // years

// The year of a grave. The town had 1,100 people in 1870 and 3,500 in 1880.
export const yearOf = (n, [from, to]) => (n < FIRST ? from : from + (to - 0.7 - from) * ((n - FIRST + 1) / (GRAVES - FIRST)) ** (1 / 1.8));

// Every grave as { u, v, year }, and the lots with a fence as [u0, v0, u1, v1].
export function layout({ rand, w, d, life }) {
  const lots = [];
  for (let u = -w / 2; u + LOT[0] <= w / 2; u += LOT[0]) for (let v = -d / 2; v + LOT[1] <= d / 2; v += LOT[1]) {
    const chance = rand();
    if (u < LANE[0] + LANE[1] && u + LOT[0] > LANE[0] - LANE[1]) continue;
    // Those near the lane and the road fill first.
    lots.push({ u, v, rank: Math.abs(u + LOT[0] / 2 - LANE[0]) / w + (v + d / 2) / d / 2 + 0.55 * chance });
  }
  lots.sort((a, b) => a.rank - b.rank);
  const graves = [], fenced = [];
  // Two to four in a lot. A family comes back to its own, so the later ones of a lot wait.
  const beds = lots.flatMap(({ u, v }, i) => {
    const n = 2 + Math.floor(rand() * 2.6);
    if (i % 3 === 1 && fenced.length < FENCED) fenced.push([u + 0.25, v + 0.25, u + LOT[0] - 0.25, v + LOT[1] - 0.25]);
    return Array.from({ length: n }, (_, k) => ({ u: u + 1.9 + 0.5 * rand(), v: v + 0.95 + 1.2 * k + 0.12 * rand(), wait: i + k * 22 * rand() }));
  });
  beds.sort((a, b) => a.wait - b.wait);
  for (const [n, { u, v }] of beds.slice(0, GRAVES).entries()) graves.push({ u, v, year: yearOf(n, life) });
  return { graves, fenced };
}

// Highest in the middle and running out at the ends. It follows the slope, its edge a little below the grass.
function mound(kit, from, v, long, wide, rise, skin) {
  kit.fine(() => {
    const row = [[0, 0], [0.16, 0.75], [0.5, 1], [0.84, 0.75], [1, 0]].map(([t, up]) => {
      const x = from + t * long, h = (wide / 2) * (0.55 + 0.45 * up), at = (y, z) => [x, v + y, kit.ground(x, v + y) + z];
      return [at(-h, -0.04), at(0, up * rise - 0.03), at(h, -0.04)];
    });
    for (let i = 1; i < row.length; i++) {
      const [a, top, c] = row[i - 1], [d, next, e] = row[i];
      kit.quad(a, d, next, top, skin);
      kit.quad(e, c, top, next, skin);
    }
  });
}

register("cemetery", (kit, record, { q: { w, d } }) => {
  const life = span(record), { graves, fenced } = layout({ rand: () => kit.rand(), w, d, life });
  for (const { u, v, year } of graves) {
    // Chance is taken before anything is drawn, the same for both runs.
    const child = kit.chance(0.3), stone = kit.chance(0.1), bare = !stone && kit.chance(0.22), lean = kit.between(-0.07, 0.07), tip = kit.between(-0.05, 0.05), white = kit.chance(0.4);
    const long = child ? 1.15 : 1.95, wide = child ? 0.5 : 0.74, rise = kit.between(0.1, 0.26), tall = (stone ? 0.95 : 0.78) * (child ? 0.7 : 1) * kit.between(0.88, 1.12);
    const half = (stone ? 0.27 : 0.18) * (child ? 0.8 : 1), thick = stone ? 0.07 : 0.035, skin = stone ? "plain/white" : white ? "boards/canvas" : "boards/weathered";
    kit.during(year, 3000, () => {
      const z = kit.ground(u, v);
      if (!bare) {
        // Upright, a little out of true. The top is round on marble and pointed on wood.
        const at = (y, up, x) => [u + x + lean * up, v + y + tip * up, z + up], low = -0.25, eave = tall - half * (stone ? 0.8 : 0.45);
        const top = stone ? [[half, eave], [half * 0.7, tall - half * 0.24], [0, tall], [-half * 0.7, tall - half * 0.24], [-half, eave]] : [[half, eave], [0, tall], [-half, eave]];
        const edge = [[-half, low], [half, low], ...top];
        for (const [x, side] of [[thick / 2, 1], [-thick / 2, -1]]) {
          const face = edge.map(([y, up]) => at(y, up, x));
          kit.plane(side > 0 ? face : face.reverse(), skin);
        }
        kit.fine(() => edge.forEach(([y, up], i) => {
          const [y2, up2] = edge[(i + 1) % edge.length];
          if (i) kit.quad(at(y, up, thick / 2), at(y, up, -thick / 2), at(y2, up2, -thick / 2), at(y2, up2, thick / 2), skin);
        }));
      }
      kit.fine(() => {
        const foot = u + 0.3 + long, low = kit.ground(foot, v);
        if (!bare) kit.box([foot, v - half * 0.4, low - 0.2], [foot + thick, v + half * 0.4, low + 0.22], skin);
      });
    });
    // Bare earth at first. After some years it has sunk and the grass has grown over it.
    kit.during(year, year + GREEN, () => mound(kit, u + 0.15, v, long, wide, rise, "plain/plank"));
    kit.during(year + GREEN, 3000, () => mound(kit, u + 0.15, v, long, wide, rise * 0.6, "plain/turf"));
  }
  // The fences stood from the first, so that they can close their lots to the walker.
  for (const [i, [a, b, c, e]] of fenced.entries()) {
    const paint = i % 3 ? "white" : "weathered", ring = [[a, b], [c, b], [c, e], [a, e]];
    kit.solid(a, b, c, e);
    ring.forEach((p, k) => {
      const q = ring[(k + 1) % 4], n = 2;
      for (let j = 0; j < n; j++) {
        const [g, h] = [j / n, (j + 1) / n].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
        kit.screen([...g, kit.ground(...g) + 0.03], [...h, kit.ground(...h) + 0.03], 0.95, "pickets", paint);
        kit.fine(() => kit.post(g, kit.ground(...g) - 0.3, kit.ground(...g) + 1.02, 0.1, "plain/" + paint));
      }
    });
  }
});
