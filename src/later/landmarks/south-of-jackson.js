// Buildings south of Jackson Street and next to it, off the photographs JS, JT, JU and JW.
// seattle/fits/fit_south_of_jackson.py has the cameras, docs/research/south-of-jackson.md the
// measurements. A comment names what is a guess.
import { register } from "./index.js";
import { corners, grow, round } from "../build.js";
import { mass } from "../mass.js";
import { cresting, door, opening, pinnacle, porch, sides } from "./church-parts.js";

// Academy of the Holy Names on Jackson between Seventh and Eighth, opened in 1884. The front
// looks west, so u runs south and v east. z = 0 is the foot of the wall at the north west corner.
// Plan: the sheet of 1893, with the tower where the sheet of 1888 draws it. Heights: JW and JU,
// tied by the fit. The north, west and east sides are in JW and JU. The south side is taken to
// be like the north side, and so is the wing on that side. The colours are guesses.
register("jackson-academy", (kit) => {
  const paint = "canvas", trim = "white", t = "plain/white", slate = "roof/granite", tin = "tinroof/tin";
  const low = 3.65, mid = 9, eave = 15.8, deck = 19.2;
  const N = -14.7, S = 14.7, W = -8.5, E = 10.9, PN = -6.4, PS = 6.2, P = -11, R = 19.9, side = 5.5, closet = 10.2;
  const path = [[N, W], [PN, W], [PN, P], [PS, P], [PS, W], [S, W], [S, E], [side, E], [side, R], [-side, R], [-side, E], [N, E]];
  const look = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 1, corners: true, foot: "boards" });
  const plain = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 1, foot: "boards" });

  // Walls. In the two corners of the wing the wall stands back behind three galleries.
  for (let i = 0; i < path.length; i++) {
    const a = path[i], b = path[(i + 1) % path.length];
    if (a[1] === E && b[1] === E) {
      const s = Math.sign(a[0]), from = s > 0 ? [S, E] : [-closet, E], to = s > 0 ? [closet, E] : [N, E];
      kit.wall(from, to, eave, look);
      kit.wall(s > 0 ? [closet, E] : [-closet, W + 17], s > 0 ? [closet, W + 17] : [-closet, E], eave, plain);
      kit.wall(s > 0 ? [closet, W + 17] : [-side, W + 17], s > 0 ? [side, W + 17] : [-closet, W + 17], eave, plain);
      const g = s > 0 ? [closet, side] : [-side, -closet];
      kit.wall([g[0], E], [g[1], E], eave - 13.6, plain, { from: 13.6 });
      for (const z of [low, mid]) {
        kit.box([Math.min(...g), W + 17, z - 0.25], [Math.max(...g), E, z], "deck/plank", { under: true });
        kit.wall([g[0], E], [g[1], E], 1.15, plain, { from: z - 0.15 });
      }
      kit.fine(() => { for (const z of [low, mid]) kit.bar(kit.onWall([g[0], E], [g[1], E]), 0, Math.abs(g[1] - g[0]), z + 0.92, z + 1.05, 0.08, t); });
    } else kit.wall(a, b, eave, look);
  }

  // Windows. The two high floors have pointed ones, the basement square ones.
  const row = (a, b, at, { w = 1.05, doors = [], low: basement = true, floors = [low + 0.8, mid + 0.95] } = {}) => {
    for (const x of at) {
      if (basement) opening(kit, a, b, { x, y: 0.75, w: Math.min(w, 1), h: 2.1, trim, bars: [2, 2], ring: 0.13, lit: 0.1 });
      floors.forEach((y, k) => {
        if (!k && doors.includes(x)) return;
        opening(kit, a, b, { x, y, w, h: 3.25, head: "pointed", trim, bars: [2, 2], ring: 0.2, sides: 3, lit: 0.12 });
      });
    }
  };
  const north = [[N, E], [N, W]], south = [[S, W], [S, E]], long = [1.2, 5.2, 9.2, 13.1, 17.1], back = 19.4;
  row(...north, long, { doors: [9.2] });
  row(...south, long.map((x) => back - x));
  row([N, W], [PN, W], [2, 3.2, 5.3, 6.5], { w: 0.88 });
  row([PS, W], [S, W], [2, 3.2, 5.3, 6.5].map((x) => 8.5 - x), { w: 0.88 });
  row([PN, W], [PN, P], [1.25]);
  row([PS, P], [PS, W], [1.25]);
  row([PN, P], [PS, P], [1.75, 10.85], { w: 0.95 });
  row([side, R], [-side, R], [2.8, 5.4, 7.8]);
  row([-side, R], [-side, E], [1.7, 4.5, 7.3]);
  row([side, E], [side, R], [1.7, 4.5, 7.3]);
  row([-closet, E], [N, E], [2.25]);
  row([S, E], [closet, E], [2.25]);
  row([-side, W + 17], [-closet, W + 17], [3.6]);
  row([closet, W + 17], [side, W + 17], [1.1]);

  // Two belts, blocks at the corners of the basement, and the cornice on its brackets.
  kit.fine(() => {
    for (const z of [low, mid]) kit.band(path, z - 0.14, z + 0.08, 0.1, t);
    for (const [u, v] of path) if (!(Math.abs(u) === side && v === E)) {
      const du = Math.sign(u) || 1, dv = v === W || v === P ? -1 : 1;
      for (let z = 0.2; z < low - 0.4; z += 0.55) kit.box([Math.min(u + du * 0.05, u - du * 0.5), Math.min(v + dv * 0.05, v - dv * 0.5), z], [Math.max(u + du * 0.05, u - du * 0.5), Math.max(v + dv * 0.05, v - dv * 0.5), z + 0.4], "plain/" + paint);
    }
  });
  kit.cornice(path, eave - 1, { high: 1, out: 0.75, skin: trim, every: 1.35 });

  // The French roof with a flat deck. The middle of the front rises one step above the rest.
  const slope = (from, to, z0, z1) => from.forEach((p, i) => {
    const j = (i + 1) % from.length;
    kit.quad([...p, z0], [...from[j], z0], [...to[j], z1], [...to[i], z1], slate);
  });
  const foot = grow(path, 0.2), waist = grow(path, -0.55), top = grow(path, -1);
  kit.band(foot, eave - 0.02, eave + 0.06, 0.01, t);
  slope(foot, waist, eave + 0.05, eave + 1.7);
  slope(waist, top, eave + 1.7, deck);
  kit.flat(top, deck, tin);
  const raise = corners([PN + 1, P + 1, PS - 1, -4.4]);
  kit.band(raise, deck - 0.6, deck + 0.9, 0.02, slate);
  kit.flat(raise, deck + 0.9, tin);
  kit.fine(() => {
    kit.band(top, deck - 0.05, deck + 0.22, 0.22, t);
    kit.band(raise, deck + 0.8, deck + 1.05, 0.25, t);
  });
  cresting(kit, top, deck + 0.2, 0.55, "iron", true);
  cresting(kit, raise, deck + 1.05, 0.55, "iron", true);

  // Dormers with a pointed light and a steep gable, one over each window.
  const dormer = (a, b, x) => {
    const p = kit.onWall(a, b, eave), h = 0.62, up = 1.5, rise = 0.95, deep = -1.15, q = (u, z, o) => p(x + u, z, o);
    kit.plane([q(-h, 0.05, 0.02), q(h, 0.05, 0.02), q(h, up, 0.02), q(0, up + rise, 0.02), q(-h, up, 0.02)], t);
    for (const s of [-1, 1]) {
      kit.quad(q(s * h, 0.05, 0.02), q(s * h, 0.05, deep), q(s * h, up, deep), q(s * h, up, 0.02), t);
      const e = 0.32, k = rise / h;
      kit.quad(q(s * (h + e), up - e * k, 0.28), q(s * (h + e), up - e * k, deep), q(0, up + rise + 0.08, deep), q(0, up + rise + 0.08, 0.28), slate);
      kit.fine(() => kit.beam(q(s * (h + e), up - e * k, 0.27), q(0, up + rise + 0.02, 0.27), 0.08, 0.2, t, { ends: false }));
    }
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [(b[1] - a[1]) / l * 0.02, -(b[0] - a[0]) / l * 0.02], move = ([u, v]) => [u + out[0], v + out[1]];
    opening(kit, move(a), move(b), { x, y: eave + 0.3, w: 0.72, h: 1.6, head: "pointed", trim, bars: [2, 2], ring: 0.1, sides: 3, lit: 0.12 });
  };
  for (const x of long) dormer(...north, x), dormer(...south, back - x);
  for (const x of [2.6, 5.9]) dormer([N, W], [PN, W], x), dormer([PS, W], [S, W], 8.5 - x);
  for (const x of [1.75, 10.85]) dormer([PN, P], [PS, P], x);
  dormer([PN, W], [PN, P], 1.25), dormer([PS, P], [PS, W], 1.25);
  for (const x of [2.7, 7.8]) dormer([side, R], [-side, R], x);
  for (const x of [1.7, 4.5, 7.3]) dormer([-side, R], [-side, E], x), dormer([side, E], [side, R], x);
  for (const x of [1.5, 6.4]) dormer([-side, E], [N, E], x), dormer([S, E], [side, E], 9.2 - x);
  kit.chimney([-0.8, R + 0.05], eave, deck + 0.9, { wide: 0.75, deep: 0.55, skin: "brick/brick" });
  kit.chimney([-8.4, E - 0.5], eave, deck + 2.6, { wide: 0.85, deep: 0.85, skin: "brick/brick" });
  kit.cylinder([3, 16.5], deck, deck + 3, 0.3, 0.22, { sides: 8, skin: "plain/terracotta" });

  // The tower: eight sides, a cornice, a floor with pointed windows under small gables, the
  // spire, a lantern with gables of its own and a second spire with a cross.
  const c = [0.1, -7.1], ring = (r, n = 8) => round(c, r, n);
  const drum = (r, z0, z1, skin) => kit.walls(ring(r), z1 - z0, skin, { from: z0 });
  const cone = (r0, r1, z0, z1) => slope(ring(r0), ring(r1), z0, z1);
  const smooth = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 1 });
  drum(2.8, deck + 0.8, 27.2, smooth);
  kit.band(ring(2.8), 23.5, 24.1, 0.35, t);
  kit.fine(() => kit.band(ring(2.8), 24.85, 25.05, 0.14, t));
  const gables = (r, z0, z1, w, sill, h) => {
    const path = ring(r);
    path.forEach((a, i) => {
      const b = path[(i + 1) % 8], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b, z0), rise = z1 - z0;
      kit.plane([p(0, 0, 0.05), p(l, 0, 0.05), p(l / 2, rise, 0.05)], "clapboard/" + paint);
      for (const s of [-0.1, l + 0.1]) kit.quad(p(s, -0.15, 0.25), p(l / 2, rise + 0.05, 0.25), p(l / 2, rise + 0.05, -r * 0.35), p(s, -0.15, -0.02), slate);
      kit.fine(() => { for (const s of [-0.08, l + 0.08]) kit.beam(p(s, -0.12, 0.22), p(l / 2, rise, 0.22), 0.07, 0.16 * w, t, { ends: false }); });
      opening(kit, a, b, { x: l / 2, y: sill, w, h, head: "pointed", trim, bars: i % 2 ? [1, 1] : [2, 2], ring: 0.12 * w, sides: 3, lit: 0 });
    });
  };
  gables(2.8, 27.1, 29.3, 1, 25.15, 2.6);
  cone(2.75, 1.62, 27.2, 34.8);
  kit.band(ring(1.62), 34.75, 34.95, 0.12, t);
  drum(1.45, 34.9, 36.3, smooth);
  gables(1.45, 36.25, 37.45, 0.5, 35.05, 1.35);
  cone(1.4, 0.24, 36.3, 41.9);
  kit.band(ring(0.24), 41.85, 42.05, 0.05, t);
  kit.beam([...c, 42], [...c, 45.2], 0.07, 0.07, "plain/iron");
  kit.fine(() => kit.beam([c[0] - 0.5, c[1], 44.5], [c[0] + 0.5, c[1], 44.5], 0.07, 0.07, "plain/iron"));

  // The gabled front below the tower, between two shafts with pinnacles.
  const L = -2.5, Q = 2.7, F = -12.7, m = (L + Q) / 2, ridge = 19.8;
  kit.wall([L, P], [L, F], 15.2, plain);
  kit.wall([Q, F], [Q, P], 15.2, plain);
  kit.wall([L, F], [Q, F], 15.2, plain, { gable: ridge - 15.2 });
  kit.gable([L, F, Q, -9.2], 15.2, ridge - 15.2, { along: "v", ends: [0.3, 0], over: 0.05, skin: slate, trim });
  for (const u of [L, Q]) pinnacle(kit, [u, F], 0, 18, 0.7, 2, { skin: "clapboard/" + paint, roof: slate, trim });
  row([L, P], [L, F], [0.8], { w: 0.9 });
  row([Q, F], [Q, P], [0.9], { w: 0.9 });
  row([L, F], [Q, F], [1.75, 3.45], { w: 0.9, low: false, floors: [mid + 0.95] });
  opening(kit, [L, F], [Q, F], { x: 2.6, y: 15.4, w: 0.8, h: 2.2, head: "pointed", trim, bars: [2, 2], ring: 0.18, sides: 3 });

  // A closed stair with a balustrade on both sides.
  const flight = (at, way, wide) => {
    const run = kit.steps(at, way, { wide, top: low, skin: "plank", sides: "clapboard/" + paint, solid: true, rails: trim }), h = wide / 2;
    kit.fine(() => { for (const s of [-h, h]) kit.screen([at[0] - way[1] * s, at[1] + way[0] * s, low], [at[0] + way[0] * run - way[1] * s, at[1] + way[1] * run + way[0] * s, low - run * 0.18 / 0.28], 0.9, "rail", trim); });
  };

  // The porch on Seventh. Its stair spreads at the foot in two bends, which are left out here.
  const l = m - 1.65, r = m + 1.65, f = F - 2.7, high = 7.9;
  kit.solid(l, f, r, F);
  kit.wall([l, F], [l, f], high, plain);
  kit.wall([r, f], [r, F], high, plain);
  kit.wall([l, f], [r, f], low, plain);
  kit.flat(corners([l, f, r, F]), low, "deck/plank");
  kit.gable([l, f, r, F], high, 2.4, { along: "v", ends: [0.35, 0], over: 0.3, skin: slate, trim });
  const face = kit.onWall([l, f], [r, f], low), arch = (s) => [1.65 + s * 1.05, 2.2];
  for (const s of [-1, 1]) kit.plane(s < 0 ? [face(0, 0, 0), face(0.6, 0, 0), face(...arch(-1), 0), face(1.65, 4.9, 0), face(1.65, 6.6, 0), face(0, 4.25, 0)] : [face(2.7, 0, 0), face(3.3, 0, 0), face(3.3, 4.25, 0), face(1.65, 6.6, 0), face(1.65, 4.9, 0), face(...arch(1), 0)], "clapboard/" + paint);
  kit.arch([l, f], [r, f], { at: 1.65, foot: low, wide: 2.1, high: 4.7, thick: 0.25, out: 0.12, skin: t, sides: 6, head: 3 });
  const doors = kit.onWall([L, F], [Q, F], low);
  kit.plane([doors(1.7, 0, 0.04), doors(3.5, 0, 0.04), doors(3.5, 3, 0.04), doors(1.7, 3, 0.04)], "plain/brown");
  flight([m, f], [0, -1], 2.6);
  kit.solid(m - 1.3, f - 3.4, m + 1.3, f);

  // The stair on Jackson Street, and the balcony over its door.
  const x = 9.2, v = E - x, n = kit.onWall(...north);
  kit.box([N - 1.5, v - 1.5, Math.min(0, kit.ground(N - 1.5, v)) - 0.2], [N, v + 1.5, low - 0.1], "clapboard/" + paint);
  kit.flat(corners([N - 1.5, v - 1.5, N, v + 1.5]), low, "deck/plank");
  flight([N - 1.5, v], [-1, 0], 3);
  kit.solid(N - 1.5, v - 1.5, N, v + 1.5);
  opening(kit, ...north, { x, y: low + 0.02, w: 1.15, h: 3.1, head: "pointed", trim, bars: [1, 1], ring: 0.2, sides: 3 });
  kit.plane([n(x - 0.5, low, 0.05), n(x + 0.5, low, 0.05), n(x + 0.5, low + 2.1, 0.05), n(x - 0.5, low + 2.1, 0.05)], "plain/brown");
  kit.box([N - 1.1, v - 1.45, low + 4.55], [N, v + 1.45, low + 4.75], t, { under: true });
  kit.fine(() => {
    for (const s of [-1.35, 1.35]) kit.beam([N, v + s, low + 3.2], [N - 0.95, v + s, low + 4.5], 0.12, 0.2, t);
    const [a, b, d, e] = [[N, v + 1.4], [N - 1.05, v + 1.4], [N - 1.05, v - 1.4], [N, v - 1.4]];
    for (const [p, q] of [[a, b], [b, d], [d, e]]) kit.rail(p, q, low + 4.75, { skin: trim, high: 0.95 });
    for (const [p, q] of [[[N, v + 1.4], [N - 1.45, v + 1.4]], [[N - 1.45, v - 1.4], [N, v - 1.4]]]) kit.rail(p, q, low, { skin: trim });
  });
});

// Dwelling at 409 South Ninth, below the academy. JU shows the front to the east: a steep gable
// with a carved peak, a bay of two storeys with a small roof at each, and a pilaster at each
// corner. The plan is the map of 1893. Guesses: the sides, the back, the stair and the colours.
register("south-ninth-gothic", (kit, record) => {
  const [w, d] = record.size, l = w / 2, f = -d / 2, high = record.wall, rise = record.rise, paint = "grey", trim = "white", t = "plain/" + trim, skin = "roof/shingle";
  const look = kit.facade({ on: "clapboard", paint, trim, bays: 0, storeys: 1, foot: "boards" }), part = (m) => mass({ over: 0.3, trim, ...m });
  kit.body([
    part({ size: [w, d], high, rise, ridge: "in", over: 0.45 }),
    part({ at: [2.5, 6.2], size: [4.5, 3], high: 4.4, rise: 2.2, ridge: "across" }),
    part({ at: [-3.8, 2.2], size: [2, 3], high: 3.6, rise: 1.2, ridge: "across" }),
    part({ at: [-3.4, 6.2], size: [3.7, 3.6], high: 2.5, rise: 1.6, roof: "lean", up: "right" }),
    part({ at: [0.9, 7.1], size: [4.7, 4.7], high: 2.6, rise: 1.2, roof: "lean", up: "front" }),
  ], { dress: () => look });
  const [front, right, back, left] = sides(-l, f, l, -f), c = l + 0.3, win = { w: 0.72, h: 1.75, trim, ring: 0.12, bars: [2, 2] };
  // The bay, lower storey and upper storey, each three sided.
  const bay = (half, out, z0, z1, roof) => {
    const m = c - l, path = [[m - half, f], [m - half + out * 0.7, f - out], [m + half - out * 0.7, f - out], [m + half, f]];
    for (let i = 0; i < 3; i++) kit.wall(path[i], path[i + 1], z1 - z0, look, z0 ? { from: z0, foot: 0 } : {});
    const o = path.map(([u, v], i) => [u + (i < 2 ? -0.2 : 0.2), v - (i % 3 ? 0.22 : 0)]), e = [[m - half * 0.5, f], [m + half * 0.5, f]];
    kit.plane([[...o[0], z1], [...o[1], z1], [...e[0], z1 + roof]], skin);
    kit.plane([[...o[1], z1], [...o[2], z1], [...e[1], z1 + roof], [...e[0], z1 + roof]], skin);
    kit.plane([[...o[2], z1], [...o[3], z1], [...e[1], z1 + roof]], skin);
    kit.fine(() => { for (let i = 0; i < 3; i++) kit.beam([...o[i], z1 - 0.1], [...o[i + 1], z1 - 0.1], 0.1, 0.22, t); });
    return path;
  };
  const low = bay(1.15, 0.8, 0, 3.3, 0.5), up = bay(0.95, 0.6, 3.75, 6.2, 0.75);
  for (const [path, y] of [[low, 0.9], [up, 0.5]]) {
    const long = Math.hypot(path[2][0] - path[1][0], path[2][1] - path[1][1]);
    const from = path === up ? 3.75 : 0;
    for (const x of [0.27, 0.73]) opening(kit, path[1], path[2], { ...win, x: long * x, y: from + y, w: 0.44, ring: 0.07, bars: [1, 2] });
  }
  kit.fine(() => {
    for (const [a, b, x] of [[...front, 0.17], [...front, w - 0.17]]) {
      const p = kit.onWall(a, b);
      kit.bar(p, x - 0.17, x + 0.17, 0, high - 0.35, 0.07, t);
      kit.bar(p, x - 0.3, x + 0.3, high - 0.45, high - 0.1, 0.24, t);
    }
    // The peak: a small arched board under a point.
    const v = f - 0.47, z = high + rise;
    kit.beam([-0.55, v, z - 0.42], [0.55, v, z - 0.42], 0.08, 0.13, t);
    for (const s of [-1, 1]) kit.beam([s * 0.36, v, z - 0.4], [0, v, z + 0.62], 0.09, 0.2, t);
    kit.post([0, v], z + 0.3, z + 1.3, 0.09, t);
  });
  kit.chimney([0.2, 0.4], high + rise - 0.5, high + rise + 1.3, { wide: 0.55, deep: 0.55 });
  // The porch along the north side, with the door behind it.
  const R = 4, b = 3.8, s = f + 0.4;
  porch(kit, [[l, s], [R + 0.05, s], [R + 0.05, b], [l, b]], [[l, s], [l, s], [l, b], [l, b]], { eave: 2.75, rise: 0.8, trim, every: 2.2, foot: "boards", ways: [[1, 0.5, 1.3]] });
  door(kit, ...right, { x: 1.6, y: 0, w: 1, h: 2.2, trim, light: 0.4 });
  for (const x of [3.8, 6.4]) opening(kit, ...right, { ...win, x, y: 0.7 });
  for (const x of [2.2, 7.6]) opening(kit, ...left, { ...win, x, y: 0.7 });
  opening(kit, ...back, { ...win, x: l, y: high - 0.4, h: 1.5 });
  opening(kit, [4.75, 7.7], [0.25, 7.7], { ...win, x: 1, y: 0.7 });
  opening(kit, [-5.25, 8], [-5.25, 4.4], { ...win, x: 1.8, y: 0.6, h: 1.4 });
});
