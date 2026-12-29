// Domestic joinery and fittings. The local frame of a piece faces the
// person using it. Coordinates relative to the foot of a piece are in metres.
import { piece, raised, toned } from "../hotel/hotelWood.js";
import { cushion, drawers, set, vase } from "./furnish.js";

const both = [-1, 1];
function spindle(b, put, u, v, h, top, r, paint = "walnut") {
  const shape = [
    [0, 0.75],
    [0.06, 1],
    [0.1, 0.6],
    [0.22, 0.42],
    [0.65, 0.76],
    [0.69, 0.96],
    [0.73, 0.65],
    [0.82, 1],
    [0.87, 0.8],
    [1, 0.8],
  ];
  b.turned(
    paint,
    put(u, v, h),
    put(u, v, top),
    shape.map(([t, w]) => [t, r * w]),
    8,
    3,
  );
}

// Turned posts, panelled ends and an exposed folded sheet. The blocks of
// the pieced counterpane follow the rounded shoulders of the mattress.
export function bed(b, put, width, colour) {
  const w = width / 2,
    n = width > 1 ? 2 : 1;
  for (const s of both) {
    piece(b, "walnut", put, [s * w - 0.024, s * w + 0.024], [0, 1.96], [0.245, 0.415]);
    for (const [v, h] of [
      [0, 1.33],
      [1.96, 0.81],
    ]) {
      spindle(b, put, s * w, v, 0, h, 0.052);
      b.ball("mahogany", put(s * w, v, h + 0.031), 0.058, 8);
      b.ring("gilt", put(s * w, v, h - 0.032), [0, 0, 1], 0.043, 0.007, 10, 4);
    }
  }
  for (const [v, h] of [
    [0, 1.19],
    [1.96, 0.71],
  ]) {
    const face = (x, d, z) => put(x, v + d, z);
    piece(b, "walnut", face, [-w, w], [-0.027, 0.027], [0.23, h]);
    for (let i = 0; i < n; i++)
      raised(b, face, [-w + (i * width) / n + 0.065, -w + ((i + 1) * width) / n - 0.065], [0.34, h - 0.06], { paint: "mahogany", y: 0.028 });
    piece(b, "mahogany", face, [-w, w], [-0.04, 0.04], [h, h + 0.046]);
  }
  cushion(b, "linen", put, [-w, w], [0.05, 1.91], [0.37, 0.58]);
  for (let i = 0; i < n; i++)
    cushion(b, "cream", put, [-w + 0.04 + (i * width) / n, -w - 0.04 + ((i + 1) * width) / n], [0.06, 0.49], [0.56, 0.76], { square: 0.66 });
  cushion(b, colour, put, [-w - 0.032, w + 0.032], [0.58, 1.91], [0.44, 0.626]);
  cushion(b, "linen", put, [-w - 0.029, w + 0.029], [0.51, 0.72], [0.568, 0.644]);
  for (let i = 0; i < n * 4; i++)
    for (let j = 0; j < 6; j++) {
      const x = -w + 0.095 + ((i + 0.5) * (width - 0.19)) / (n * 4),
        y = 0.85 + 0.172 * j;
      toned(b, (i + j) % 2 ? 0.73 : 1.15, () =>
        b.face((i + j) % 2 ? "cream" : "wine", put(x - 0.074, y, 0.628), put(x, y + 0.079, 0.628), put(x + 0.074, y, 0.628), put(x, y - 0.079, 0.628)),
      );
    }
}
function seat(b, x, y, turn) {
  const p = set([x, y, 0.01], turn);
  for (const a of [-0.18, 0.18]) for (const c of [-0.17, 0.17]) spindle(b, p, a, c, 0, c < 0 ? 0.93 : 0.44, 0.029);
  piece(b, "oak", p, [-0.21, 0.21], [-0.2, 0.2], [0.4, 0.445]);
  cushion(b, "moss", p, [-0.206, 0.206], [-0.195, 0.195], [0.438, 0.495], { n: 10, m: 5 });
  piece(b, "walnut", p, [-0.21, 0.21], [-0.205, -0.156], [0.845, 0.957]);
  for (let i = -2; i <= 2; i++) spindle(b, p, i * 0.056, -0.17, 0.46, 0.86, 0.014, "oak");
}
function pot(b, paint, x, y, z, r, h, shape) {
  b.turned(
    paint,
    [x, y, z],
    [x, y, z + h],
    shape.map(([a, c]) => [a, c * r]),
    20,
    3,
  );
}
const bowl = [
  [0, 0.45],
  [0.15, 0.56],
  [0.86, 0.96],
  [1, 1],
  [1, 0.92],
  [0.3, 0.51],
  [0.22, 0.37],
];
const dish = [
  [0, 0.62],
  [0.35, 0.68],
  [0.96, 1],
  [1, 0.94],
  [0.3, 0.64],
];
export function supper(b, g) {
  const x = -1.28,
    y = 8.28;
  const p = set([x, y, 0]);
  for (const s of both) {
    for (const d of both) spindle(b, p, 0.389 * s, 0.644 * d, 0, 0.75, 0.057);
    seat(b, x + s * 0.71, y - 0.38, s > 0 ? 1 : 3);
    seat(b, x + s * 0.71, y + 0.38, s > 0 ? 1 : 3);
    seat(b, x, y + s * 1.02, s > 0 ? 2 : 0);
  }
  piece(b, "mahogany", p, [-0.485, 0.485], [-0.774, 0.774], [0.635, 0.747]);
  piece(b, "walnut", p, [-0.52, 0.52], [-0.81, 0.81], [0.735, 0.774]);
  piece(b, "linen", p, [-0.207, 0.207], [-0.82, 0.82], [0.775, 0.78]);
  for (const s of both) {
    piece(b, "linen", p, [-0.207, 0.207], [s * 0.82 - 0.004, s * 0.82 + 0.004], [0.508, 0.78]);
    for (const a of [-0.365, 0.365]) {
      const u = x + 0.342 * s,
        v = y + a;
      pot(b, "porcelain", u, v, 0.776, 0.115, 0.033, dish);
      b.ring("gilt", [u, v, 0.809], [0, 0, 1], 0.102, 0.0025, 20, 4);
      for (const d of both) {
        b.rod("steel", [u + s * 0.104, v + 0.15 * d, 0.783], [u - s * 0.08, v + 0.15 * d, 0.783], 0.009, 0.005, 6);
        b.box("steel", [u - s * 0.059 - 0.038, u - s * 0.059 + 0.038], [v + 0.15 * d - 0.01, v + 0.15 * d + 0.01], [0.78, 0.785]);
      }
      const c = [x + 0.174 * s, v + 0.109, 0.785];
      pot(g, "white", ...c, 0.033, 0.14, [
        [0, 1],
        [0.08, 0.22],
        [0.45, 0.2],
        [0.67, 1],
        [1, 0.94],
        [0.97, 0.89],
      ]);
    }
    pot(b, "porcelain", x, y + s * 0.64, 0.781, 0.113, 0.03, dish);
    for (const d of both) {
      const a = x + s * 0.125,
        c = y + d * 0.23;
      pot(b, "brass", a, c, 0.781, 0.047, 0.145, [
        [0, 1],
        [0.13, 0.74],
        [0.31, 0.26],
        [0.8, 0.32],
        [0.87, 0.72],
        [1, 0.61],
      ]);
      b.rod("cream", [a, c, 0.924], [a, c, 1.08], 0.015, 0.015, 8);
      b.rod("black", [a, c, 1.08], [a, c, 1.088], 0.002, 0.002, 4);
    }
  }
  vase(b, p, [0, 0], 0.781, 0.27, "slate", 1.7);
  const buffet = set([-2.96, 8.235, 0], 3);
  drawers(b, buffet, 2.09, 0.43, 0.93, { rows: 3 });
  for (const a of [-0.86, 0.86]) spindle(b, buffet, a, -0.14, 0.93, 1.86, 0.04);
  for (const z of [1.32, 1.82]) {
    piece(b, "walnut", buffet, [-0.98, 0.98], [-0.197, 0.09], [z, z + 0.038]);
    for (let k = -2; k <= 2; k++) {
      const [u, v] = buffet(k * 0.308, -0.046, 0);
      pot(b, "porcelain", u, v, z + 0.04, 0.085, 0.082, bowl);
    }
  }
  for (let i = 0; i < 6; i++) pot(b, "porcelain", -2.91, 7.69, 0.934 + i * 0.019, 0.139, 0.032, dish);
  vase(b, buffet, [0.53, 0], 0.936, 0.32, "copper");
}

// A return bend with two separate handles, supply pipes and a brass bib.
function taps(b, x, y, z) {
  for (const s of both) {
    const u = x + s * 0.103;
    b.rod("copper", [u, y, z - 0.68], [u, y, z + 0.077], 0.013, 0.013, 8);
    b.rod("brass", [u - 0.055, y, z + 0.084], [u + 0.055, y, z + 0.084], 0.008, 0.008, 8);
    for (const d of both) b.ball("porcelain", [u + 0.055 * d, y, z + 0.084], 0.014, 6);
  }
  b.rod("brass", [x - 0.117, y, z + 0.026], [x + 0.117, y, z + 0.026], 0.021, 0.021, 10);
  b.pipe(
    "brass",
    [
      [x, y, z + 0.02],
      [x, y, z + 0.24],
      [x, y - 0.189, z + 0.24],
      [x, y - 0.189, z + 0.13],
    ],
    0.017,
    { bend: 0.072, n: 10 },
  );
}
export function washroom(b) {
  // A rolled rim and a continuous inner surface down to the drain.
  const x = -2.87,
    y = 4.825;
  const profile = [
    [0.24, 0.68, 0.19],
    [0.28, 0.72, 0.22],
    [0.34, 0.825, 0.65],
    [0.365, 0.84, 0.68],
    [0.36, 0.835, 0.71],
    [0.32, 0.806, 0.72],
    [0.305, 0.785, 0.67],
    [0.234, 0.638, 0.29],
    [0.211, 0.605, 0.27],
    [0, 0, 0.27],
  ];
  b.surface(
    "porcelain",
    profile.map(([w, d, h]) =>
      Array.from({ length: 37 }, (_, i) => {
        const a = (i * Math.PI) / 18;
        return [x + w * Math.cos(a), y + d * Math.sin(a), 4 + h + 0.083 * Math.sin(a)];
      }),
    ),
  );
  for (const s of both)
    for (const t of both) {
      const u = x + 0.21 * s,
        v = y + 0.52 * t;
      b.ball("brass", [u, v, 4.067], 0.062, 7);
      b.rod("brass", [u, v, 4.07], [u - 0.042 * s, v - 0.035 * t, 4.28], 0.035, 0.067, 9);
    }
  taps(b, x, 5.703, 4.81);
  b.rod("brass", [x, 4.4, 4.21], [x, 4.4, 4.22], 0.032, 0.032, 12);
  const stand = set([-1.81, 5.646, 4], 2);
  drawers(b, stand, 0.91, 0.51, 0.78, { rows: 2 });
  piece(b, "marble", stand, [-0.49, 0.49], [-0.27, 0.28], [0.78, 0.83]);
  pot(b, "porcelain", -1.81, 5.604, 4.83, 0.22, 0.134, bowl);
  taps(b, -1.81, 5.857, 4.97);
  // A folded towel on a rail, clear of the door swing.
  b.rod("brass", [-1.19, 4.02, 5.28], [-1.19, 4.76, 5.28], 0.015, 0.015, 8);
  for (const v of [4.02, 4.76]) b.rod("brass", [-1.19, v, 5.28], [-1.067, v, 5.28], 0.022, 0.022, 8);
  for (const u of [-1.211, -1.171]) {
    b.box("linen", [u, u + 0.011], [4.14, 4.6], [4.69, 5.297]);
    for (const h of [4.75, 4.79]) b.box("moss", [u - 0.003, u + 0.012], [4.14, 4.6], [h, h + 0.012]);
  }
}

export function range(b, g) {
  const p = set([-2.77, 11.755, 0], 3);
  piece(b, "slate", p, [-0.88, 0.88], [-0.415, 0.51], [0.003, 0.052]);
  for (const x of [-0.6, 0.6]) for (const y of [-0.29, 0.29]) spindle(b, p, x, y, 0.052, 0.24, 0.052, "iron");
  piece(b, "iron", p, [-0.69, 0.69], [-0.35, 0.35], [0.18, 0.818]);
  piece(b, "steel", p, [-0.74, 0.74], [-0.39, 0.39], [0.818, 0.857]);
  for (const x of [-0.45, 0, 0.45])
    for (const y of [-0.18, 0.18]) {
      const c = p(x, y, 0.86);
      b.rod("iron", c, p(x, y, 0.87), 0.151, 0.151, 20);
      b.ring("worn", p(x, y, 0.871), [0, 0, 1], 0.093, 0.004, 20, 5);
    }
  for (const a of [-0.34, 0.34]) {
    const face = (x, d, z) => p(a + x, d + 0.35, z);
    raised(b, face, [-0.31, 0.31], [0.24, 0.747], { paint: "black", y: 0, high: 0.045 });
    for (const s of both) piece(b, "brass", face, [s * 0.222 - 0.023, s * 0.222 + 0.023], [0.04, 0.099], [0.58, 0.624]);
    b.rod("worn", face(-0.234, 0.098, 0.605), face(0.234, 0.098, 0.605), 0.013, 0.013, 8);
    for (let i = -2; i < 3; i++) piece(b, "soot", face, [i * 0.067 - 0.017, i * 0.067 + 0.017], [0.046, 0.05], [0.325, 0.41]);
  }
  b.pipe("iron", [p(0, -0.32, 0.85), p(0, -0.32, 2.07), p(0, -0.135, 2.251), p(0, -0.135, 2.58)], 0.089, { bend: 0.091, n: 14 });
  for (const z of [1.13, 1.81]) b.rod("worn", p(0, -0.32, z), p(0, -0.32, z + 0.032), 0.098, 0.098, 14);
  const [u, v] = p(0.45, 0.18, 0);
  pot(b, "copper", u, v, 0.875, 0.136, 0.19, [
    [0, 0.89],
    [0.09, 1],
    [0.69, 0.94],
    [0.96, 0.59],
    [1, 0.68],
  ]);
  b.ball("black", [u, v, 1.09], 0.032, 8);
  b.pipe(
    "iron",
    [
      [u, v - 0.112, 1],
      [u, v - 0.113, 1.22],
      [u, v + 0.113, 1.22],
      [u, v + 0.112, 1],
    ],
    0.012,
    { bend: 0.09, n: 7 },
  );
  b.rod("copper", [u + 0.093, v, 0.93], [u + 0.236, v, 1.104], 0.06, 0.024, 12);
  const work = set([-1.57, 12.985, 0]);
  for (const s of both) for (const d of both) spindle(b, work, s * 0.53, d * 0.255, 0, 0.8, 0.046, "ash");
  piece(b, "ash", work, [-0.6, 0.6], [-0.335, 0.335], [0.78, 0.84]);
  pot(b, "cream", -1.72, 12.94, 0.84, 0.147, 0.115, bowl);
  for (const d of both) b.ball("cream", [-1.72 + 0.049 * d, 12.94, 0.951], 0.046, 7);
  b.rod("oak", [-1.32, 12.785, 0.886], [-1.32, 13.159, 0.886], 0.046, 0.046, 10);
  b.rod("walnut", [-1.32, 12.704, 0.886], [-1.32, 13.249, 0.886], 0.018, 0.018, 8);
  drawers(b, set([-2.14, 14.409, 0], 2), 2.05, 0.656, 0.8);
  b.box("marble", [-3.18, -1.1], [14.056, 14.75], [0.8, 0.85]);
  b.box("slate", [-2.96, -2.15], [14.146, 14.595], [0.85, 0.859]);
  taps(b, -2.55, 14.654, 0.86);
  for (let i = 0; i < 9; i++) b.box("ash", [-2.04 + i * 0.104, -1.987 + i * 0.104], [14.123, 14.627], [0.85, 0.87]);
  for (const z of [1.25, 1.74]) {
    b.box("oak", [-3.2, -2.79], [12.84, 13.86], [z, z + 0.036]);
    for (let i = 0; i < 4; i++) {
      const y = 12.975 + i * 0.239;
      pot(g, "white", -2.995, y, z + 0.036, 0.082, 0.212, [
        [0, 0.9],
        [0.14, 1],
        [0.76, 1],
        [0.85, 0.67],
        [1, 0.67],
      ]);
      pot(b, "brass", -2.995, y, z + 0.249, 0.062, 0.028, [
        [0, 1],
        [1, 1],
      ]);
    }
  }
}
