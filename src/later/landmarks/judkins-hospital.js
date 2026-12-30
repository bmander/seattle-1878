// Providence Hospital, the new house of the Sisters of Charity on Fifth, as photograph U of
// autumn 1884 shows it over the roofs of the university.
//
// Measured in U: the north wing with its gallery of two floors on posts, the mansard with its
// dormers, the low hip over it, the two chimneys on that side, the tower with its four sided
// roof, the round window in it and the cross. The plan is that of the map of 1888, which has
// the same wing, tower and gallery and fits U better than that of 1884. Guessed: the east and
// the south side, the door and the stair in the foot of the tower, and all colours but the
// light walls and the dark roofs.
//
// providence-hospital-1887 is the same house with its south half, the second dome and the great
// tower. Photograph IN, from the cupola of the University, has its north and west sides. Measured
// in it: the gallery, the dormers, the windows of the wings and towers, the arch of the door and
// the outline of the spire. The plan is that of the map of 1888. Guessed: the south and east
// sides, the wall between the towers, and the stair, which is off the map alone. hospitals.js has
// the house with the longer wings of the map of 1893.
//
// Record frame: the front looks west to Fifth, u runs south and v east.
import { register } from "./index.js";
import { corners, dormers, volume } from "./public-parts.js";
import { door, opening } from "./church-parts.js";

const first = 3.65, eave = 8.2, top = 11.2, ridge = 13.1, white = "plain/white", roof = "roof/shingle";
const N = [-27.6, -19, -18.4, 11.4], S = [-18.4, -17, -1.2, -2.7], T = [-13, -18.8, -9.2, -15.1], G = [-29.7, -19, -27.6, 11.4];

// Points of a square of half width k about c.
const square = (c, k) => corners([c[0] - k, c[1] - k, c[0] + k, c[1] + k]);

function partsOf(kit) {
  const wall = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 2, first, window: "sash", corners: true, foot: "wall", lit: 0.35 });
  const none = { ...wall, bays: 0 };
  const light = { ...none, on: "plain", storeys: 1, first: 0, corners: false };
  const attic = { wide: 1.05, high: 1.95, rise: 0.12, deep: 1, over: 0.12, out: 0.12, z: eave + 0.55, facade: light, skin: roof };
  // Two floors, a third in the mansard, and a low hip over that. A side with a gallery is given as [bays].
  const range = (r, bays) => {
    volume(kit, r, 0, eave, Object.fromEntries(Object.entries(bays).map(([side, n]) => [side, n === null ? null : { ...wall, bays: Array.isArray(n) ? n[0] : n, porch: Array.isArray(n) }])));
    kit.mansard(r, eave, top - eave, { inset: 0.6, over: 0.3, skin: roof, top: roof, trim: "white", rise: ridge - top });
    kit.band(corners(r), eave - 0.7, eave, 0.14, white);
    kit.band(corners([r[0] + 0.6, r[1] + 0.6, r[2] - 0.6, r[3] - 0.6]), top - 0.16, top + 0.06, 0.12, white);
    kit.cornice(corners(r), eave - 0.4, { high: 0.42, out: 0.3, skin: "white", style: "bracket", every: 1.2 });
  };
  // The dormers: narrow, with a flat hood, the glass almost as wide as the frame.
  const row = (side, list) => {
    dormers(kit, list, side, attic);
    for (const [u, v] of list) kit.at({ at: [u, v], z: attic.z, turn: { front: 0, right: 90, back: 180, left: 270 }[side] }, () => opening(kit, [-0.52, 0], [0.52, 0], { x: 0.52, y: 0.15, w: 0.62, h: 1.6, ring: 0.1, trim: "white", bars: [1, 2] }));
  };
  // The gallery along the outer side of a wing: g is its outer edge, i the wall of the house. Its roof is
  // almost flat, under the cornice of the house.
  const gallery = (g, i, a, b) => {
    const s = Math.sign(i - g), rect = (k, m) => [Math.min(g - s * k, i), a - m, Math.max(g - s * k, i), b + m], box = (r, z0, z1) => kit.box([r[0], r[1], z0], [r[2], r[3], z1], white, { under: true });
    const low = (v) => kit.ground(g, v) - 0.2, posts = 8, at = (k) => a + 0.12 + ((b - a - 0.24) * k) / posts, p = g + s * 0.1;
    kit.solid(...rect(0, 0));
    for (const z of [0, first]) box(rect(0, 0), z - 0.28, z);
    box(rect(0.15, 0.1), 7.3, 7.5);
    kit.flat(corners(rect(0.15, 0.1)), 7.52, "tinroof/tin");
    for (let k = 0; k <= posts; k++) kit.post([p, at(k)], low(at(k)), 7.3, 0.2, "white");
    for (const z of [0, first]) {
      kit.beam([p, a, z + 1.05], [p, b, z + 1.05], 0.09, 0.09, white);
      kit.rail([p, a], [p, b], z, { high: 1.05, pattern: "spindles" });
      for (const v of [a + 0.1, b - 0.1]) kit.rail([g, v], [i, v], z, { high: 1.05, pattern: "spindles" });
    }
    kit.fine(() => {
      for (let k = 0; k <= posts; k++) for (const d of [-1, 1]) for (const z of [first - 0.28, 7.3]) {
        const v = at(k) + d * 0.55;
        if (v > a && v < b) kit.beam([p, at(k), z - 0.6], [p, v, z - 0.04], 0.07, 0.09, white, { ends: false });
      }
    });
  };
  // A four sided roof over the point c: [half width, height] from its eave up, with white boards up the hips.
  const helm = (c, rows, board = 0.16) => {
    for (let k = 1; k < rows.length; k++) for (let i = 0; i < 4; i++) {
      const p = square(c, rows[k - 1][0]), q = square(c, rows[k][0]), j = (i + 1) % 4;
      kit.quad([...p[i], rows[k - 1][1]], [...p[j], rows[k - 1][1]], [...q[j], rows[k][1]], [...q[i], rows[k][1]], roof);
      kit.beam([...p[i], rows[k - 1][1]], [...q[i], rows[k][1]], board, board, white, { ends: false });
    }
  };
  // A round window in a white ring on each side of such a roof, at the height y where its half width is k.
  const eyes = (c, k, y, r = 0.36) => {
    const ring = square(c, k);
    ring.forEach((p, i) => {
      const q = kit.onWall(p, ring[(i + 1) % 4]), disc = (s, o, skin, m = 12) => kit.plane(Array.from({ length: m }, (_, e) => q(k + s * Math.cos((e * 2 * Math.PI) / m), y + s * Math.sin((e * 2 * Math.PI) / m), o)), skin);
      disc(r * 1.72, 0.3, white);
      disc(r, 0.33, "plain/slate");
    });
  };
  const vents = (list) => { for (const [u, v] of list) { kit.post([u, v], ridge - 0.2, ridge + 1, 0.45, "white"); kit.box([u - 0.4, v - 0.4, ridge + 1], [u + 0.4, v + 0.4, ridge + 1.15], white, { under: true }); } };
  const stacks = (list) => { for (const at of list) kit.chimney(at, top, 14.65, { wide: 0.6, deep: 0.6 }); };
  return { wall, none, range, row, gallery, helm, eyes, vents, stacks };
}

register("judkins-hospital", (kit) => {
  const { wall, none, range, row, gallery, helm, eyes, vents, stacks } = partsOf(kit);
  range(N, { left: [8], front: 3, right: 3, back: 3 });
  range(S, { front: 5, back: 5, right: 4, left: null });
  const n = N[0] + 0.02, w = N[1] + 0.02;
  row("left", [9.33, 5.6, 1.97, -1.74, -5.28, -8.7, -9.75, -13.33, -16.92].map((v) => [n, v]));
  row("front", [[-25.9, w], [-23, w], [-20.1, w], [-15.6, S[1] + 0.02], [-6.9, S[1] + 0.02], [-3.6, S[1] + 0.02]]);
  row("right", [-14, -10, -6].map((v) => [S[2] - 0.02, v]));
  row("back", [[-25.2, N[3] - 0.02], [-20.8, N[3] - 0.02], [-14, S[3] - 0.02], [-9.6, S[3] - 0.02], [-5, S[3] - 0.02]]);
  gallery(G[0], G[2], G[1], G[3]);

  // The tower. It stands two metres before the wall of the south wing.
  const [l, f, r, d] = T, c = [(l + r) / 2, (f + d) / 2], h = (r - l) / 2, high = 13.5, crown = 16.8;
  volume(kit, T, 0, eave, { front: { ...wall, bays: 2, ground: "blank", door: 1 }, left: none, right: none });
  volume(kit, T, eave, high, { ...none, storeys: 1, first: 0 });
  kit.band(corners(T), eave - 0.25, eave + 0.1, 0.3, white);
  kit.cornice(corners(T), high - 0.35, { high: 0.4, out: 0.35, skin: "white", style: "bracket", every: 0.8 });
  for (const x of [1.15, 2.65]) opening(kit, [l, f], [r, f], { x, y: eave + 0.9, w: 0.7, h: 2, ring: 0.13, trim: "white", bars: [1, 2], hood: 0.1 });
  helm(c, [[h + 0.35, high], [h - 0.12, high + 0.5], [1.0, crown]]);
  kit.box([c[0] - 1.3, c[1] - 1.3, crown], [c[0] + 1.3, c[1] + 1.3, crown + 0.55], white, { under: true });
  kit.beam([...c, crown + 0.5], [...c, 21], 0.2, 0.2, white);
  kit.beam([c[0] - 0.75, c[1], 19.8], [c[0] + 0.75, c[1], 19.8], 0.2, 0.2, white);
  eyes(c, h - 0.12 + ((1 - h + 0.12) * (15.3 - high - 0.5)) / (crown - high - 0.5), 15.3);

  // The door in the foot of the tower.
  door(kit, [l, f], [r, f], { x: h, w: 1.3, h: 2.3, light: 0.5, trim: "white", paint: "brown" });
  kit.steps([c[0], f], [0, -1], { wide: 2, top: 0, skin: "plank", rails: "white" });

  // Two chimneys on the north slope, one more where a wall would carry it, and two vents.
  stacks([[-25.5, -8.25], [-25.5, -10.8], [-6.5, -9.8]]);
  vents([[-23, -4.1], [-23, 2]]);
});

register("providence-hospital-1887", (kit) => {
  const { wall, none, range, row, gallery, helm, eyes, vents, stacks } = partsOf(kit);
  const A = N, B = [23.9, -19.5, 33.1, 10.7], L = [-18.4, -17, 23.9, -0.2];
  range(A, { left: [8], front: 0, right: 3, back: 3 });
  range(B, { right: [8], front: 0, left: 3, back: 3 });
  range(L, { front: 14, back: 14, left: null, right: null });
  gallery(G[0], G[2], G[1], G[3]);
  gallery(35.1, 33.1, B[1], B[3]);

  // The end of a wing on Fifth: a window, a pair and a window on every floor, and dormers over them.
  for (const [l, f, r] of [A, B]) {
    const c = (r - l) / 2, win = { w: 0.72, ring: 0.13, trim: "white", bars: [1, 2] };
    for (const [y, h] of [[-2.5, 1.6], [0.8, 2.35], [first + 1, 2.4]]) for (const d of [-2.75, -0.47, 0.47, 2.75]) opening(kit, [l, f], [r, f], { ...win, x: c + d, y, h });
    row("front", [-2.75, -0.58, 0.58, 2.75].map((d) => [l + c + d, f + 0.02]));
    kit.band([[l, f], [r, f]], first - 0.35, first - 0.1, 0.09, white, { closed: false });
  }
  row("left", [9.33, 5.6, 1.97, -1.74, -5.28, -9.75, -13.33, -16.92].map((v) => [A[0] + 0.02, v]));
  row("right", [9, 5.4, 1.8, -1.8, -5.4, -9, -12.6, -16.2].map((v) => [B[2] - 0.02, v]));
  row("front", [-15.4, -5.9, -2.7, 6.9, 9.6, 17.8, 20.9].map((u) => [u, L[1] + 0.02]));
  row("back", [...[A, B].flatMap(([l, , r, b]) => [l + 2.4, r - 2.4].map((u) => [u, b - 0.02])), ...[-14.5, -9, -3.5, 2, 7.5, 13, 18.5].map((u) => [u, L[3] - 0.02])]);

  // The two domes: a pair of windows on every floor, the pair of the second under an arch.
  const pair = (l, r, f, y, h, more) => { for (const d of [-0.52, 0.52]) opening(kit, [l, f], [r, f], { x: (r - l) / 2 + d, y, w: 0.68, h, ring: 0.12, trim: "white", bars: [1, 2], ...more }); };
  const lines = (r, list) => { for (const [z0, z1, out] of list) kit.band(corners(r), z0, z1, out, white); };
  for (const [l, r] of [[-12.2, -8.4], [11.7, 15.5]]) {
    const f = -19, d = -15.2, c = [(l + r) / 2, (f + d) / 2], h = (r - l) / 2, high = 13.5, rect = [l, f, r, d];
    volume(kit, rect, 0, high, { front: none, left: none, right: none, back: null });
    volume(kit, rect, eave, high, { back: { ...none, storeys: 1, first: 0 } });
    pair(l, r, f, -2.5, 1.7);
    pair(l, r, f, 0.8, 2.35, { hood: 0.12 });
    pair(l, r, f, first + 0.8, 2.3);
    kit.fine(() => kit.arch([l, f], [r, f], { at: h, foot: first + 3.1, wide: 1.7, high: 0.85, thick: 0.2, out: 0.12, skin: white, sides: 10, head: 0 }));
    pair(l, r, f, eave + 0.4, 1.9, { hood: 0.14 });
    lines(rect, [[first - 0.35, first - 0.1, 0.09], [eave - 0.3, eave + 0.05, 0.22]]);
    kit.cornice(corners(rect), high - 0.35, { high: 0.4, out: 0.35, skin: "white", style: "bracket", every: 0.8 });
    helm(c, [[h + 0.35, high], [h - 0.12, high + 0.5], [1.0, 16.6]]);
    kit.box([c[0] - 1.15, c[1] - 1.15, 16.55], [c[0] + 1.15, c[1] + 1.15, 16.95], white, { under: true });
    eyes(c, h - 0.12 + ((1 - h + 0.12) * 1.1) / 2.6, 15.1);
  }

  // The great tower: three narrow windows on every floor, and three with round heads under the spire on each side.
  const rect = [-0.3, -19.8, 4.4, -15.1], [l, f, r, d] = rect, c = [(l + r) / 2, (f + d) / 2], h = (r - l) / 2, belfry = 13.1, high = 17.9;
  volume(kit, rect, 0, high, { front: none, left: none, right: none, back: null });
  volume(kit, rect, eave, high, { back: { ...none, storeys: 1, first: 0 } });
  const three = (a, b, y, high, more) => { for (const x of [-0.98, 0, 0.98]) opening(kit, a, b, { x: h + x, y, w: 0.6, h: high, ring: 0.12, trim: "white", bars: [1, 2], ...more }); };
  three([l, f], [r, f], first + 1, 2.4);
  three([l, f], [r, f], eave + 0.55, 2, { hood: 0.16 });
  corners(rect).forEach((a, i) => {
    const b = corners(rect)[(i + 1) % 4];
    three(a, b, belfry + 0.85, 2.35, { head: "round", w: 0.66 });
    kit.fine(() => kit.arch(a, b, { at: h, foot: belfry + 2.1, wide: 3, high: 1.62, thick: 0.18, out: 0.14, skin: white, sides: 14, head: 1 }));
  });
  kit.fine(() => {
    // The blank panel under the ledge of the belfry.
    const p = kit.onWall([l, f], [r, f]);
    for (const [x0, x1, y0, y1] of [[0.7, 4, 10.95, 11.05], [0.7, 4, 12.35, 12.45], [0.7, 0.8, 10.95, 12.45], [3.9, 4, 10.95, 12.45]]) kit.bar(p, x0, x1, y0, y1, 0.05, white);
  });
  lines(rect, [[first + 0.35, first + 0.55, 0.1], [eave - 0.3, eave + 0.05, 0.25], [belfry - 0.1, belfry + 0.3, 0.28]]);
  kit.cornice(corners(rect), high - 0.8, { high: 0.85, out: 0.62, skin: "white", style: "bracket", every: 0.8 });
  helm(c, [[h + 0.65, high], [2, 18.8], [1.9, 20.4], [1.68, 22.2], [1.38, 23.8], [0.95, 25.4], [0.5, 26.8]], 0.13);
  kit.box([c[0] - 0.78, c[1] - 0.78, 26.75], [c[0] + 0.78, c[1] + 0.78, 27.1], white, { under: true });
  kit.box([c[0] - 0.4, c[1] - 0.4, 27.1], [c[0] + 0.4, c[1] + 0.4, 27.4], white);
  eyes(c, 1.6, 22.4, 0.48);

  // The arched way in at the foot of the tower. The map of 1888 has a stair to the street that widens.
  const sill = -1.75, arch = kit.onWall([l, f], [r, f]);
  kit.bar(arch, h - 1.25, h + 1.25, sill, 2.55, 0.04, "plain/black");
  kit.plane(Array.from({ length: 13 }, (_, i) => arch(h + 1.25 * Math.cos((i * Math.PI) / 12), 2.55 + 1.25 * Math.sin((i * Math.PI) / 12), 0.04)), "plain/black");
  kit.fine(() => {
    kit.arch([l, f], [r, f], { at: h, foot: sill, wide: 2.5, high: 5.55, thick: 0.32, out: 0.16, skin: white, sides: 14, head: 0 });
    for (const s of [-1, 1]) kit.bar(arch, h + s * 1.41 - 0.16, h + s * 1.41 + 0.16, sill, 2.55, 0.16, white);
    kit.bar(arch, h - 1.25, h + 1.25, 2.4, 2.55, 0.1, white);
  });
  kit.steps([c[0], f], [0, -1], { wide: 3.4, top: sill, skin: "plank", rails: "white" });

  stacks([[-25.5, -8.4], [-25.5, -10.8], [-25.5, -16.8], [-6.5, -9.8], [8, -9.8], [18, -9.8], [31, -8.4], [31, 2]]);
  vents([[-23, -4.1], [-23, 2], [28.5, -4.1], [28.5, 2]]);
  // The two stair towers at the back, off the map.
  for (const u of [-4.4, 15.3]) volume(kit, [u, -0.2, u + 3.4, 1.6], 0, eave, { ...none, bays: 1 }, { roof: "flat" });
});
