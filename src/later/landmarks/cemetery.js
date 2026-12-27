// The Seattle Cemetery: its fence, the family lots inside pickets, and the graves with their
// mounds, head and foot boards, tablets of marble and a few monuments of granite.
//
// The lots are those of the plat bound into the city's register of 1884, and each has as many
// graves as the register counts there. The looks are a guess, for no picture has been found, and
// so are the years. docs/research/seattle-cemetery.md says which is which. The graves lie with
// the head to the west, as was the custom. The markers bear no names.
// The record's u axis runs east and its v axis north, from the middle of the ground.
import { register } from "./index.js";
import { span } from "../../time.js";

export const SIDE = 142.23, DRIVE = 61.7; // 7.07 chains, and the radius of the round drive
const LOT = 6.94, WAY = 2.2, FIRST = 20, GREEN = 3; // a lot, half a drive, graves at the start, years
// The middles of the fourteen columns from the west and the rows from the north.
const COLUMNS = [-65.9, -54.5, -46, -34.4, -25.8, -14.2, -5.8, 6.4, 15.2, 27, 35.2, 46.5, 55, 66.4];
const ROWS = [65.9, 54.4, 46.2, 34.6, 26.2, 14.6, 6.4, -6.5, -15, -26.6, -34.8, -46.5, -54.8, -65.8];
// Bodies moved from each lot in 1884, grown and children, as the register lists them.
const MOVED = {
  10: [1], 15: [8], 16: [1], 19: [1], 36: [1], 37: [2], 38: [2, 1], 41: [0, 3], 45: [1], 47: [3, 1], 48: [2],
  60: [1], 65: [1], 66: [9, 4], 67: [8], 68: [2], 69: [1], 70: [1], 73: [4, 1], 75: [4], 76: [1, 2], 93: [0, 2],
  96: [3], 97: [1], 99: [2], 100: [1], 102: [2], 103: [4, 1], 104: [1], 105: [0, 1], 120: [2, 1], 121: [2],
  122: [1, 2], 124: [8], 125: [1], 126: [0, 1], 128: [2, 1], 130: [4, 1], 131: [1, 1], 132: [0, 2], 133: [2],
  149: [1, 2], 150: [8, 4], 151: [3], 153: [3], 154: [5, 1], 155: [0, 1], 156: [1, 1], 157: [1], 158: [5],
  160: [2], 178: [2], 179: [2], 180: [5, 1], 181: [6], 182: [3], 184: [1, 1], 187: [1],
};
// The potter's field had 33 more. That it was on lots of King County is a guess.
const POTTERS = { 161: [8, 1], 176: [8], 188: [8], 189: [8] };
// The register speaks of a fence in 73. The others are guesses, all of them lots of a family or a lodge.
const FENCED = [48, 67, 73, 75, 76, 96, 102, 130, 151, 181, 182];
const LATE = 60; // alone in the woods of the east

export const lots = { ...MOVED, ...POTTERS };
// The middle of a lot. The numbers go to and fro, from the north-east corner.
export function lotAt(n) {
  const row = Math.floor((n - 1) / 14), k = (n - 1) % 14;
  return [COLUMNS[row % 2 ? k : 13 - k], ROWS[row]];
}
// Metres from the middle of the nearest drive.
export const fromDrive = (u, v) => Math.min(Math.abs(Math.hypot(u, v) - DRIVE), Math.abs(u), Math.abs(v));
// The year of a grave. The town had 1,100 people in 1870 and 3,500 in 1880.
export const yearOf = (i, all, [from, to]) => (i < FIRST ? from : from + (to - 0.7 - from) * ((i - FIRST + 1) / (all - FIRST)) ** (1 / 1.8));

// Every grave as { u, v, lot, child, year }. It lies from u to u + 2.4.
export function layout({ rand, life }) {
  const graves = [];
  for (const [name, [grown, small = 0]] of Object.entries(lots)) {
    const lot = +name, [mid, up] = lotAt(lot), all = grown + small, begun = rand();
    const beds = [-3.2, 0.7].flatMap((u) => [0, -1, 1, -2, 2, -3, 3].map((k) => ({ u: mid + u, v: up + k * 0.99 })));
    const free = (b) => Math.min(...[0, 1.2, 2.4].map((x) => Math.min(fromDrive(b.u + x, b.v - 0.4), fromDrive(b.u + x, b.v + 0.4))));
    // A lot that a drive cuts has room on one side only.
    const good = beds.filter((b) => free(b) > WAY + 0.3), rest = beds.filter((b) => !good.includes(b)).sort((a, b) => free(b) - free(a));
    // A family comes back to its own, so the graves of a lot are of different years.
    for (const [i, bed] of [...good, ...rest].slice(0, all).entries())
      graves.push({ ...bed, lot, child: i >= grown, wait: lot === LATE ? 9 : begun + 0.6 * rand() });
  }
  graves.sort((a, b) => a.wait - b.wait);
  return graves.map(({ wait, ...g }, i) => ({ ...g, year: yearOf(i, graves.length, life) }));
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

// A fence that follows the ground from one corner to the next.
function fence(kit, p, q, step, high, paint) {
  const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / step)), at = (t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let j = 0; j < n; j++) {
    const g = at(j / n), h = at((j + 1) / n);
    kit.screen([...g, kit.ground(...g) + 0.03], [...h, kit.ground(...h) + 0.03], high, "pickets", paint);
    kit.fine(() => kit.post(g, kit.ground(...g) - 0.3, kit.ground(...g) + high + 0.07, 0.1, "plain/" + paint));
  }
}

register("cemetery", (kit, record) => {
  const graves = layout({ rand: () => kit.rand(), life: span(record) });
  for (const { u, v, year, child, lot } of graves) {
    // Chance is taken before anything is drawn, the same for both runs.
    const poor = lot in POTTERS, luck = kit.rand(), lean = kit.between(-0.07, 0.07), tip = kit.between(-0.05, 0.05), white = kit.chance(0.4);
    const granite = !poor && !child && luck < 0.04, stone = !poor && luck < 0.24, bare = luck > (poor ? 0.6 : 0.86);
    const long = child ? 1.15 : 1.95, wide = child ? 0.5 : 0.74, rise = kit.between(0.1, 0.26), tall = (stone ? 0.95 : 0.78) * (child ? 0.7 : 1) * kit.between(0.88, 1.12);
    const half = (stone ? 0.27 : 0.18) * (child ? 0.8 : 1), thick = stone ? 0.07 : 0.035, skin = stone ? "plain/white" : white ? "boards/canvas" : "boards/weathered";
    kit.during(year, 3000, () => {
      const z = kit.ground(u, v);
      if (granite) {
        // A shaft on a stepped foot.
        kit.box([u - 0.38, v - 0.38, z - 0.3], [u + 0.38, v + 0.38, z + 0.22], "plain/granite");
        kit.box([u - 0.26, v - 0.26, z + 0.22], [u + 0.26, v + 0.26, z + 0.62], "plain/granite");
        kit.lathe([u, v], [[0.27, z + 0.62], [0.17, z + 1.9], [0, z + 2.12]], { sides: 4, skin: "plain/granite" });
      } else if (!bare) {
        // Upright, a little out of true. The top is round on marble and pointed on wood.
        const at = (y, up, x) => [u + x + lean * up, v + y + tip * up, z + up], low = -0.25, eave = tall - half * (stone ? 0.8 : 0.45);
        const top = stone ? [[half, eave], [half * 0.7, tall - half * 0.24], [0, tall], [-half * 0.7, tall - half * 0.24], [-half, eave]] : [[half, eave], [0, tall], [-half, eave]];
        const edge = [[-half, low], [half, low], ...top];
        for (const side of [1, -1]) {
          const face = edge.map(([y, up]) => at(y, up, (side * thick) / 2));
          kit.plane(side > 0 ? face : face.reverse(), skin);
        }
        kit.fine(() => edge.forEach(([y, up], i) => {
          const [y2, up2] = edge[(i + 1) % edge.length];
          if (i) kit.quad(at(y, up, thick / 2), at(y, up, -thick / 2), at(y2, up2, -thick / 2), at(y2, up2, thick / 2), skin);
        }));
      }
      kit.fine(() => {
        const foot = u + 0.3 + long, low = kit.ground(foot, v);
        if (!bare && !granite) kit.box([foot, v - half * 0.4, low - 0.2], [foot + thick, v + half * 0.4, low + 0.22], skin);
      });
    });
    // Bare earth at first. After some years it has sunk and the grass has grown over it.
    kit.during(year, year + GREEN, () => mound(kit, u + 0.15, v, long, wide, rise, "plain/plank"));
    kit.during(year + GREEN, 3000, () => mound(kit, u + 0.15, v, long, wide, rise * 0.6, "plain/turf"));
  }
  // The fences stood from the first, so that they can close their lots to the walker.
  for (const [i, lot] of FENCED.entries()) {
    const [u, v] = lotAt(lot), r = LOT / 2, ring = [[u - r, v - r], [u + r, v - r], [u + r, v + r], [u - r, v + r]];
    kit.solid(u - r, v - r, u + r, v + r);
    ring.forEach((p, k) => fence(kit, p, ring[(k + 1) % 4], 3.5, 0.95, i % 3 ? "white" : "weathered"));
  }
  // Around it all, open at the drive on the west.
  const e = SIDE / 2, gate = 2.9, runs = [[[-e, -gate], [-e, -e]], [[-e, -e], [e, -e]], [[e, -e], [e, e]], [[e, e], [-e, e]], [[-e, e], [-e, gate]]];
  for (const [p, q] of runs) {
    fence(kit, p, q, 3, 1.2, "weathered");
    kit.solid(Math.min(p[0], q[0]) - 0.08, Math.min(p[1], q[1]) - 0.08, Math.max(p[0], q[0]) + 0.08, Math.max(p[1], q[1]) + 0.08);
  }
  for (const v of [-gate, gate]) kit.post([-e, v], kit.ground(-e, v) - 0.4, kit.ground(-e, v) + 1.7, 0.2, "plain/weathered");
});
