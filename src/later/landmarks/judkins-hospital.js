// Providence Hospital, the new house of the Sisters of Charity on Fifth, as photograph U of
// autumn 1884 shows it over the roofs of the university.
//
// Measured in U: the north wing with its gallery of two floors on posts, the mansard with its
// dormers, the low hip over it, the two chimneys on that side, the tower with its four sided
// roof, the round window in it and the cross. The plan is that of the map of 1888, which has
// the same wing, tower and gallery and fits U better than that of 1884. Guessed: the east and
// the south side, the door and the stair in the foot of the tower, and all colours but the
// light walls and the dark roofs. hospitals.js has the house as it was enlarged in 1887.
//
// Record frame: the front looks west to Fifth, u runs south and v east.
import { register } from "./index.js";
import { corners, dormers, volume } from "./public-parts.js";
import { door, opening } from "./church-parts.js";

const first = 3.65, eave = 8.2, top = 11.2, ridge = 13.1, white = "plain/white", roof = "roof/shingle";
const N = [-27.6, -19, -18.4, 11.4], S = [-18.4, -17, -1.2, -2.7], T = [-13, -18.8, -9.2, -15.1], G = [-29.7, -19, -27.6, 11.4];

register("judkins-hospital", (kit) => {
  const wall = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 2, first, window: "sash", corners: true, foot: "wall", lit: 0.35 });
  const none = { ...wall, bays: 0 };
  const light = { ...none, on: "plain", storeys: 1, first: 0, corners: false };
  const attic = { wide: 1.05, high: 1.95, rise: 0.12, deep: 1, over: 0.12, out: 0.12, z: eave + 0.55, facade: light, skin: roof };
  // Two floors, a third in the mansard, and a low hip over that.
  const range = (r, bays) => {
    volume(kit, r, 0, eave, Object.fromEntries(Object.entries(bays).map(([side, n]) => [side, n === null ? null : { ...wall, bays: n, porch: side === "left" && r === N }])));
    kit.mansard(r, eave, top - eave, { inset: 0.6, over: 0.3, skin: roof, top: roof, trim: "white", rise: ridge - top });
    kit.band(corners(r), eave - 0.7, eave, 0.14, white);
    kit.band(corners([r[0] + 0.6, r[1] + 0.6, r[2] - 0.6, r[3] - 0.6]), top - 0.16, top + 0.06, 0.12, white);
    kit.cornice(corners(r), eave - 0.4, { high: 0.42, out: 0.3, skin: "white", style: "bracket", every: 1.2 });
  };
  range(N, { left: 8, front: 3, right: 3, back: 3 });
  range(S, { front: 5, back: 5, right: 4, left: null });
  // The dormers: narrow, with a flat hood, the glass almost as wide as the frame.
  const row = (side, list) => {
    dormers(kit, list, side, attic);
    for (const [u, v] of list) kit.at({ at: [u, v], z: attic.z, turn: { front: 0, right: 90, back: 180, left: 270 }[side] }, () => opening(kit, [-0.52, 0], [0.52, 0], { x: 0.52, y: 0.15, w: 0.62, h: 1.6, ring: 0.1, trim: "white", bars: [1, 2] }));
  };
  const n = N[0] + 0.02, w = N[1] + 0.02;
  row("left", [9.33, 5.6, 1.97, -1.74, -5.28, -8.7, -9.75, -13.33, -16.92].map((v) => [n, v]));
  row("front", [[-25.9, w], [-23, w], [-20.1, w], [-15.6, S[1] + 0.02], [-6.9, S[1] + 0.02], [-3.6, S[1] + 0.02]]);
  row("right", [-14, -10, -6].map((v) => [S[2] - 0.02, v]));
  row("back", [[-25.2, N[3] - 0.02], [-20.8, N[3] - 0.02], [-14, S[3] - 0.02], [-9.6, S[3] - 0.02], [-5, S[3] - 0.02]]);

  // The gallery along the north side. Its roof is almost flat, under the cornice of the house.
  const [g0, a, g1, b] = G, low = (v) => kit.ground(g0, v) - 0.2, posts = 8, at = (i) => a + 0.12 + ((b - a - 0.24) * i) / posts;
  kit.solid(g0, a, g1, b);
  for (const z of [0, first]) kit.box([g0, a, z - 0.28], [g1, b, z], white, { under: true });
  kit.box([g0 - 0.15, a - 0.1, 7.3], [g1, b + 0.1, 7.5], white, { under: true });
  kit.flat(corners([g0 - 0.15, a - 0.1, g1, b + 0.1]), 7.52, "tinroof/tin");
  for (let i = 0; i <= posts; i++) kit.post([g0 + 0.1, at(i)], low(at(i)), 7.3, 0.2, "white");
  for (const z of [0, first]) {
    kit.beam([g0 + 0.1, a, z + 1.05], [g0 + 0.1, b, z + 1.05], 0.09, 0.09, white);
    kit.rail([g0 + 0.1, a], [g0 + 0.1, b], z, { high: 1.05, pattern: "spindles" });
    for (const v of [a + 0.1, b - 0.1]) kit.rail([g0, v], [g1, v], z, { high: 1.05, pattern: "spindles" });
  }
  kit.fine(() => {
    for (let i = 0; i <= posts; i++) for (const s of [-1, 1]) for (const z of [first - 0.28, 7.3]) {
      const v = at(i) + s * 0.55;
      if (v > a && v < b) kit.beam([g0 + 0.1, at(i), z - 0.6], [g0 + 0.1, v, z - 0.04], 0.07, 0.09, white, { ends: false });
    }
  });

  // The tower. It stands two metres before the wall of the south wing.
  const [l, f, r, d] = T, c = [(l + r) / 2, (f + d) / 2], h = (r - l) / 2, high = 13.5, crown = 16.8;
  volume(kit, T, 0, eave, { front: { ...wall, bays: 2, ground: "blank", door: 1 }, left: { ...wall, bays: 0 }, right: { ...wall, bays: 0 } });
  volume(kit, T, eave, high, { ...none, storeys: 1, first: 0 });
  kit.band(corners(T), eave - 0.25, eave + 0.1, 0.3, white);
  kit.cornice(corners(T), high - 0.35, { high: 0.4, out: 0.35, skin: "white", style: "bracket", every: 0.8 });
  for (const x of [1.15, 2.65]) opening(kit, [l, f], [r, f], { x, y: eave + 0.9, w: 0.7, h: 2, ring: 0.13, trim: "white", bars: [1, 2], hood: 0.1 });
  const sq = (k) => corners([c[0] - k, c[1] - k, c[0] + k, c[1] + k]), rows = [[h + 0.35, high], [h - 0.12, high + 0.5], [1.0, crown]];
  for (let k = 1; k < rows.length; k++) for (let i = 0; i < 4; i++) {
    const p = sq(rows[k - 1][0]), q = sq(rows[k][0]), j = (i + 1) % 4;
    kit.quad([...p[i], rows[k - 1][1]], [...p[j], rows[k - 1][1]], [...q[j], rows[k][1]], [...q[i], rows[k][1]], roof);
    // White boards run up the four hips.
    kit.beam([...p[i], rows[k - 1][1]], [...q[i], rows[k][1]], 0.16, 0.16, white, { ends: false });
  }
  kit.box([c[0] - 1.3, c[1] - 1.3, crown], [c[0] + 1.3, c[1] + 1.3, crown + 0.55], white, { under: true });
  kit.beam([...c, crown + 0.5], [...c, 21], 0.2, 0.2, white);
  kit.beam([c[0] - 0.75, c[1], 19.8], [c[0] + 0.75, c[1], 19.8], 0.2, 0.2, white);
  // A round window in a white ring on each side of its roof.
  const y = 15.3, k = h - 0.12 + ((1 - h + 0.12) * (y - high - 0.5)) / (crown - high - 0.5), ring = sq(k);
  ring.forEach((p, i) => {
    const q = kit.onWall(p, ring[(i + 1) % 4]), disc = (s, o, skin, m = 12) => kit.plane(Array.from({ length: m }, (_, e) => q(k + s * Math.cos((e * 2 * Math.PI) / m), y + s * Math.sin((e * 2 * Math.PI) / m), o)), skin);
    disc(0.62, 0.3, white);
    disc(0.36, 0.33, "plain/slate");
  });

  // The door in the foot of the tower.
  door(kit, [l, f], [r, f], { x: h, w: 1.3, h: 2.3, light: 0.5, trim: "white", paint: "brown" });
  kit.steps([c[0], f], [0, -1], { wide: 2, top: 0, skin: "plank", rails: "white" });

  // Two chimneys on the north slope, one more where a wall would carry it, and two vents.
  for (const [u, v] of [[-25.5, -8.25], [-25.5, -10.8], [-6.5, -9.8]]) kit.chimney([u, v], top, 14.65, { wide: 0.6, deep: 0.6 });
  for (const v of [-4.1, 2]) { kit.post([-23, v], ridge - 0.2, ridge + 1, 0.45, "white"); kit.box([-23.4, v - 0.4, ridge + 1], [-22.6, v + 0.4, ridge + 1.15], white, { under: true }); }
});
