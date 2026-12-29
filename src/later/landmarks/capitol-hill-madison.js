// The shore of Madison Park, at the end of the cable line on Madison Street.
//
//   cap-hill-lake-stand   the bandstands on the water, built three times beside the plank walk
//   cap-hill-canoe        the house of the Seattle Canoe Club
//   cap-hill-boat-floats  the boat house on floats with its two galleries
//
// Measured: heights, roofs, windows and galleries of the sides toward the south, in photographs JO and JP,
// whose cameras are solved in seattle/fits/fit_capitol_hill.py. Plans follow the Sanborn map of 1893. The other
// sides repeat what is seen or are guesses, and so are the colours.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { corners } from "./public-parts.js";
import { flag, onDeck } from "./works-parts.js";

const roof = "roof/shingle", white = "plain/white";

// A square stage with a steep roof: a gable on every side, a lantern with louvres and a blunt spire on top.
register("cap-hill-lake-stand", (kit) => {
  onDeck(kit);
  const p = 3.74, R = 5.2, eave = 3.9, top = 8.15, neck = 11.25, spire = 16.15, g = 2.12, t = 0.95, turns = [0, 90, 180, 270];
  kit.flat(corners([-p, -p, p, p]), 0.06, "deck/plank");
  for (const turn of turns) kit.at({ at: [0, 0], turn }, () => {
    // Paired posts, brackets, and a boarded rail with round-headed holes.
    for (const u of [-p + 0.15, -p + 1, -1.35, 1.35, p - 1]) kit.post([u, -p + 0.15], 0, eave + 0.35, 0.2, "white");
    const wall = kit.onWall([-p, -p + 0.08], [p, -p + 0.08]), open = turn === 0, l = 2 * p;
    if (!open) {
      kit.wall([-p, -p + 0.1], [p, -p + 0.1], 1.12, kit.facade({ on: "plain", paint: "white", trim: "white", bays: 0, foot: "wall" }));
      kit.wall([p, -p + 0.1], [-p, -p + 0.1], 1.12, kit.facade({ on: "plain", paint: "white", trim: "white", bays: 0, foot: "wall" }));
      kit.fine(() => {
        kit.bar(wall, 0, l, 1.05, 1.17, 0.1, white);
        for (const a of [1.35, 3.75, 6.15]) for (const x of [a - 0.68, a, a + 0.68]) kit.plane(Array.from({ length: 12 }, (_, i) => wall(x + 0.2 * Math.cos((i * Math.PI) / 6), 0.6 + (Math.sin((i * Math.PI) / 6) > 0 ? 0.24 : 0.16) * Math.sin((i * Math.PI) / 6) * 1.2, 0.03)), "plain/black");
      });
    }
    kit.fine(() => {
      for (const [u, s] of [[-p + 0.15, 1], [-1.35, 1], [-1.35, -1], [1.35, 1], [1.35, -1], [p - 0.15, -1]]) kit.beam([u, -p + 0.15, eave - 0.7], [u + s * 0.75, -p + 0.15, eave + 0.1], 0.1, 0.12, white, { ends: false });
      for (const u of [-p + 0.15, -p + 1, 0, p - 1, p - 0.15]) kit.beam([u, -p + 0.15, eave - 0.6], [u, -R + 0.35, eave + 0.02], 0.1, 0.12, white, { ends: false });
    });
    // A steep pyramid, and on every side a gable whose level ridge runs into it.
    const q = (u, v, z) => [u, v, z], y = -R, k = 2.65, peak = y + 0.85, on = (f) => [y + (peak - y) * f - 0.08, eave + (top - eave) * f];
    kit.plane([q(-R, y, eave), q(R, y, eave), q(k, -k, top), q(-k, -k, top)], roof);
    kit.plane([q(-k, -k, top), q(k, -k, top), q(t, -t, neck), q(-t, -t, neck)], roof);
    kit.plane([q(-g, y, eave), q(0, peak, top), q(0, -k, top)], roof);
    kit.plane([q(g, y, eave), q(0, -k, top), q(0, peak, top)], roof);
    kit.plane([q(-g, y, eave), q(g, y, eave), q(0, peak, top)], "shingles/shingle");
    const [v0, z0] = on(0.3), [v1, z1] = on(0.94);
    kit.plane([q(-g * 0.66, v0, z0), q(g * 0.66, v0, z0), q(0, v1, z1)], "boards/canvas");
    for (const s of [-1, 1]) kit.beam([s * g, y - 0.05, eave], [0, peak - 0.05, top + 0.05], 0.2, 0.16, white);
    kit.finial([0, peak], top, 0.7, "weathered");
    // Three openings in each side of the lantern.
    kit.wall([-t, -t], [t, -t], 1, kit.facade({ on: "plain", paint: "white", trim: "white", bays: 0 }), { from: neck, foot: 0 });
    kit.fine(() => { for (const u of [-0.55, 0, 0.55]) kit.bar(kit.onWall([-t, -t], [t, -t]), t + u - 0.17, t + u + 0.17, neck + 0.2, neck + 0.8, 0.03, "plain/black"); });
    const a = 1.28, b = 0.3;
    kit.plane([q(-a, -a, neck + 0.95), q(a, -a, neck + 0.95), q(b, -b, spire), q(-b, -b, spire)], roof);
  });
  kit.plane([[-R, -R, eave], [-R, R, eave], [R, R, eave], [R, -R, eave]], "deck/weathered");
  kit.flat(corners([-0.3, -0.3, 0.3, 0.3]), spire, "plain/weathered");
  kit.finial([0, 0], spire, 0.9, "weathered");
});

// u runs toward the south and v toward the lake. Galleries on two floors look at the water.
register("cap-hill-canoe", (kit) => {
  const trim = "brown", belt = 5.35, eave = 6.77, ridge = 10.9, r = [-4.97, -9, 4.97, 9], [a, b, c, d] = corners(r), rise = ridge - eave;
  const low = kit.facade({ on: "clapboard", paint: "cream", trim, bays: 0, corners: false, foot: "posts" }), up = kit.facade({ on: "shingles", paint: "tan", trim, bays: 0, foot: "boards" });
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) { kit.wall(p, q, belt, low); kit.wall(p, q, eave - belt, up, { from: belt, foot: 0 }); }
  const out = 2, over = 0.55, deep = [r[0], r[1], r[2], r[3] + out];
  kit.gable(deep, eave, rise, { along: "v", over, ends: [0.5, 0.5], skin: roof, trim });
  kit.wall(a, b, 0.02, up, { from: eave, foot: 0, gable: rise });
  kit.wall(c, d, 0.02, up, { from: eave, foot: 0, gable: rise });
  // A gable in the middle of both slopes, as wide as a room, with boards that fan out over a pale ground.
  for (const [p, q, s] of [[b, c, 1], [d, a, -1]]) {
    const m = s > 0 ? 8.9 : 9.1, h = 2.65, e = eave - 0.3, x = kit.onWall(p, q), u = s * 4.97, v = -9 + 8.9;
    kit.wall([u + s * 0.25, v - s * h], [u + s * 0.25, v + s * h], 0.02, kit.facade({ on: "plain", paint: "canvas", trim, bays: 0 }), { from: e, foot: 0, gable: ridge - e - 0.1 });
    kit.gable(s > 0 ? [0, v - h, u + 0.25, v + h] : [u - 0.25, v - h, 0, v + h], e, ridge - e - 0.1, { along: "u", over: 0.35, ends: s > 0 ? [0, 0.45] : [0.45, 0], skin: roof, trim });
    kit.fine(() => {
      for (const k of [-1.5, -0.75, 0, 0.75, 1.5]) kit.beam(x(m + k * 0.3, e + 1.5, 0.3), x(m + k * 0.95, e + 3.6 - Math.abs(k) * 1.15, 0.3), 0.08, 0.14, "plain/" + trim, { ends: false });
      kit.bar(x, m - 1.7, m + 1.7, e + 1.35, e + 1.5, 0.33, "plain/" + trim);
    });
    const w = s > 0 ? [3.2, 15.6] : [2.4, 14.8];
    for (const g of w) { opening(kit, p, q, { x: g, y: 4.2, w: 1.15, h: 2.35, trim, ring: 0.14, bars: [2, 2] }); opening(kit, p, q, { x: g, y: 0.9, w: 1.1, h: 2.1, trim, ring: 0.14, bars: [2, 2] }); }
  }
  for (const g of [2.6, 7.4]) opening(kit, a, b, { x: g, y: 4.2, w: 1.1, h: 2.1, trim, ring: 0.14, bars: [2, 2] });
  opening(kit, a, b, { x: 5, y: 0, w: 1.2, h: 2.4, trim, ring: 0.14, bars: [1, 1], sill: false });
  // The galleries: posts, crossed braces above, arches below.
  const f = r[3] + out, mid = 3.6;
  for (const z of [0, mid]) kit.box([r[0], r[3], z - 0.2], [r[2], f, z], "deck/plank", { under: true });
  const n = 4;
  for (let i = 0; i <= n; i++) kit.post([r[0] + 0.12 + ((r[2] - r[0] - 0.24) * i) / n, f - 0.12], -1.5, eave, 0.2, trim);
  for (const u of [r[0] + 0.12, r[2] - 0.12]) kit.post([u, r[3] + 0.9], -1.5, eave, 0.18, trim);
  kit.wall([r[2], f], [r[0], f], 0.02, up, { from: eave, foot: 0, gable: rise });
  kit.fine(() => {
    for (const [p, q] of [[[r[2], r[3]], [r[2], f - 0.12]], [[r[2] - 0.1, f - 0.12], [r[0] + 0.1, f - 0.12]], [[r[0], f - 0.12], [r[0], r[3]]]]) {
      kit.screen([...p, mid], [...q, mid], 1, "braces", trim);
      kit.screen([...p, 0.02], [...q, 0.02], 1, "braces", trim);
      kit.beam([...p, mid + 1.02], [...q, mid + 1.02], 0.1, 0.08, "plain/" + trim);
      kit.screen([...p, mid - 0.75], [...q, mid - 0.75], 0.55, "fringe", trim);
    }
    for (const u of [-2.4, 0, 2.4]) for (const z of [0, mid]) kit.bar(kit.onWall(c, d), 4.97 - u - 0.55, 4.97 - u + 0.55, z, z + 2.3, 0.04, "plain/barn");
  });
  for (const v of [2.5, 10.6]) flag(kit, [0, v], ridge, 5, { skin: "canvas/slate" });
});

// u runs along the shore. The lower floor is open for the boats.
register("cap-hill-boat-floats", (kit) => {
  onDeck(kit);
  const up = 3.1, eave = 6.9, r = [-14.5, -8.2, 14.5, 8.2], i = [-12.7, -6.4, 12.7, 6.4], trim = "white", f = kit.facade({ on: "boards", paint: "weathered", trim, bays: 0, foot: "boards" });
  kit.box([r[0], r[1], up - 0.3], [r[2], r[3], up], "deck/plank", { under: true });
  kit.fine(() => kit.band(corners(r), up - 0.4, up + 0.02, 0.05, white));
  // The upper hall between the galleries, and dark racks for boats below.
  const path = corners(i), long = [i[2] - i[0], i[3] - i[1]];
  path.forEach((p, k) => {
    const q = path[(k + 1) % 4], l = long[k % 2], n = k % 2 ? 3 : 6;
    kit.wall(p, q, eave - up, f, { from: up, foot: 0 });
    for (let j = 0; j < n; j++) opening(kit, p, q, { x: ((j + 0.5) * l) / n, y: up + 0.05, w: 1.3, h: 2.25, trim, ring: 0.12, bars: [2, 2], sill: false });
  });
  for (const v of [-3.2, 3.2]) kit.wall([i[0], v], [i[2], v], 1.9, kit.facade({ on: "boards", paint: "weathered", trim, bays: 0 }));
  for (const v of [-3.2, 3.2]) kit.wall([i[2], v], [i[0], v], 1.9, kit.facade({ on: "boards", paint: "weathered", trim, bays: 0 }));
  const ring = corners([r[0] + 0.12, r[1] + 0.12, r[2] - 0.12, r[3] - 0.12]);
  ring.forEach((p, k) => {
    const q = ring[(k + 1) % 4], n = k % 2 ? 6 : 10;
    for (let j = 0; j < n; j++) kit.post([p[0] + ((q[0] - p[0]) * j) / n, p[1] + ((q[1] - p[1]) * j) / n], 0, eave, 0.16, trim);
    for (const z of [0, up]) kit.rail(p, q, z, { skin: trim, pattern: "rail", high: 0.95 });
  });
  // A low hipped roof cut off flat, a lookout on it with a tent roof, and the flag.
  const o = [r[0] - 0.4, r[1] - 0.4, r[2] + 0.4, r[3] + 0.4], n = [-5.5, -3, 5.5, 3], z = eave + 3.7, A = corners(o), B = corners(n);
  A.forEach((p, k) => { const j = (k + 1) % 4; kit.quad([...p, eave - 0.05], [...A[j], eave - 0.05], [...B[j], z], [...B[k], z], "roof/weathered"); });
  kit.plane([...A].reverse().map((p) => [...p, eave - 0.05]), "deck/white");
  kit.fine(() => kit.band(A, eave - 0.25, eave - 0.03, 0.02, white));
  const w = [-4, -2.2, 4, 2.2];
  kit.flat(B, z, "deck/plank");
  kit.walls(corners(w), 1, kit.facade({ on: "boards", paint: "tan", trim, bays: 0 }), { from: z, foot: 0 });
  kit.hip(w, z + 1, 2.6, { over: 0.75, skin: "roof/weathered", trim });
  flag(kit, [0, 0], z + 3.5, 6, { skin: "canvas/barn" });
});
