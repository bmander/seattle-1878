// The two docks of the Columbia & Puget Sound Railroad as photographs BW and CQ show them in
// 1888. cps-ocean-dock is LW0009 and cps-city-dock is LW0010. The two rails at the end are the
// fences and small things of the wharves before them.
//
// Measured: length, breadth, eaves and ridges of all roofs, from the joint solution of both
// cameras in seattle/fits/fit_ocean_dock.py, to about half a metre. The open belfry, the
// letters on the roofs, the stovepipes, the doors on the south walls, the board fence of the
// stock corral and the dark shed beside it are read in BW and laid on those planes.
// Guessed: the colour of the walls, the sides that neither picture shows, the doors there.
//
// u runs south along the wharf, v towards the town. Both stand on the planks.
import { register } from "./index.js";
import { corners } from "../build.js";
import { cargo, gap, onDeck, onRoof, slider } from "./works-parts.js";

const PAINT = "barn";
const wallOf = (kit) => kit.facade({ on: "boards", paint: PAINT, trim: PAINT, bays: 0, foot: "boards", corners: false, lit: 0 });
// A plain door on an iron rail that is longer than the door.
const door = (kit, a, b, x, wide, high, railTo) => {
  slider(kit, a, b, x, { wide, high, trim: PAINT, brace: "" });
  kit.fine(() => { const p = kit.onWall(a, b); kit.bar(p, x - wide / 2 - (railTo ?? 0.4), x + wide / 2 + (railTo ?? 0.4), high + 0.05, high + 0.2, 0.17, "plain/weathered"); });
};

register("cps-ocean-dock", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 4.7, rise = 7.5, f = wallOf(kit), [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]);
  kit.wall(a, b, high, f);
  kit.wall(b, c, high, f, { gable: rise });
  kit.wall(c, e, high, f);
  kit.wall(e, a, high, f, { gable: rise });
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "u", over: 0.3, ends: [0.86, 0.86], skin: "roof/shingle", trim: PAINT, deep: 0.3 });
  // The open belfry astride the ridge, a little inside the south gable.
  const at = [w / 2 - 2.05, 0], foot = high + rise - 0.75, top = high + rise + 2.75, h = 1.2;
  kit.walls(corners([at[0] - h, -h, at[0] + h, h]), 1.15, "boards/" + PAINT, { from: foot });
  kit.box([at[0] - h - 0.1, -h - 0.1, foot + 1.15], [at[0] + h + 0.1, h + 0.1, foot + 1.27], "plain/" + PAINT, { under: true });
  for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (i || j) kit.post([at[0] + i * (h - 0.1), j * (h - 0.1)], foot + 1.2, top, i && j ? 0.2 : 0.14, "plain/" + PAINT);
  kit.box([at[0] - h, -h, top - 0.3], [at[0] + h, h, top], "plain/" + PAINT, { under: true });
  kit.spire(at, h * 1.414, top, 0.95, { sides: 4, over: 0.62, bell: 0.3, skin: "roof/shingle", trim: PAINT, finial: 1.5 });
  // Letters on both slopes. Their lower edge runs at two thirds of the slope.
  const on = (side) => (u, t) => [u, side * (d / 2) * (1 - t), high + rise * t + 0.12];
  const words = "C.&P.S.R.R.CO'S OCEAN DOCK", E = on(1), W = on(-1);
  onRoof(kit, words, E(25.9, 0.68), E(-25.2, 0.68), E(25.9, 0.9), 2.25);
  onRoof(kit, words, W(-25.9, 0.68), W(25.2, 0.68), W(-25.9, 0.9), 2.25);
  // The stovepipe goes up on the east slope and bends along it at its foot.
  kit.fine(() => {
    const p = E(21.2, 0.3);
    kit.cylinder([p[0], p[1]], p[2] - 0.2, p[2] + 2.9, 0.13, 0.13, { sides: 8, skin: "plain/iron" });
    kit.cylinder([p[0], p[1]], p[2] + 2.85, p[2] + 3.1, 0.2, 0.2, { sides: 8, skin: "plain/iron" });
    kit.beam([p[0], p[1], p[2] + 0.12], [p[0] - 3.6, p[1], p[2] + 0.12], 0.22, 0.22, "plain/iron");
  });
  // West side, towards the ships. The doors hang where CQ has them, two of them half open.
  const x = (u) => u + w / 2;
  door(kit, a, b, x(-22.2), 4.0, 3.0, 0.4);
  door(kit, a, b, x(-12.6), 5.8, 3.2, 2.3);
  gap(kit, a, b, x(-3.6), { wide: 1.65, high: 3.0, trim: PAINT });
  door(kit, a, b, x(-1.4), 2.7, 3.1, 0.4);
  door(kit, a, b, x(9.6), 5.0, 3.2, 0.3);
  door(kit, a, b, x(19.3), 4.6, 3.5, 2.6);
  gap(kit, a, b, x(22.9), { wide: 2.1, high: 3.4, trim: PAINT });
  for (const x of [0.2, 0.5, 0.8]) door(kit, c, e, w * x, 3.4, 3.2, 0.5);
  door(kit, e, a, d / 2, 3.6, 3.4, 0.5);
});

register("cps-city-dock", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 4.35, rise = 4.1, f = wallOf(kit), L = -w / 2, R = w / 2, F = -d / 2, B = d / 2;
  const low = 4.15, up = 2.9, ells = [[L, L + 12.9, 39.7], [R - 12.8, R, 38.2]];
  kit.wall([L, F], [R, F], high, f);
  // The south gable ends in the wall of the ell without a corner.
  kit.wall([R, F], [R, B], high, f, { gable: rise });
  kit.wall([R - 12.8, B], [L + 12.9, B], high, f);
  kit.wall([L, B], [L, F], high, f, { gable: rise });
  kit.gable([L, F, R, B], high, rise, { along: "u", over: 0.3, ends: [0.7, 0.7], skin: "roof/shingle", trim: PAINT, deep: 0.25 });
  for (const [u0, u1, end] of ells) {
    kit.solid(u0, B, u1, end);
    kit.wall([u1, B], [u1, end], low, f);
    kit.wall([u1, end], [u0, end], low, f, { gable: up });
    kit.wall([u0, end], [u0, B], low, f);
    // The roof of the ell runs into that of the dock and meets it in two valleys.
    const m = (u0 + u1) / 2, o = 0.35, g = end + 0.65, z = low - (o * up) / (m - u0), v = (h) => B * (1 - (h - high) / rise) - 0.05;
    kit.plane([[u1 + o, v(z), z], [u1 + o, g, z], [m, g, low + up], [m, v(low + up), low + up]], "roof/shingle");
    kit.plane([[u0 - o, g, z], [u0 - o, v(z), z], [m, v(low + up), low + up], [m, g, low + up]], "roof/shingle");
    kit.fine(() => {
      for (const s of [u0 - o, u1 + o]) {
        const k = Math.sign(s - m);
        kit.box([s - 0.03, B + 0.4, z - 0.2], [s + 0.03, g, z + 0.02], "plain/" + PAINT, { under: true });
        kit.beam([s, g, z - 0.08], [m, g, low + up - 0.08], 0.06, 0.26, "plain/" + PAINT);
        kit.quad([s, B + 0.4, z - 0.18], [s, g, z - 0.18], [s - k * o, g, z - 0.18], [s - k * o, B + 0.4, z - 0.18], "deck/" + PAINT);
      }
      for (const k of [-0.13, 0.13]) kit.beam([m + k, v(low + up), low + up - 0.02], [m + k, g, low + up - 0.02], 0.24, 0.05, "plain/weathered");
    });
  }
  // Doors with their rails, as far as BW shows them.
  const s = [[R, B], [R, 38.2]], n = [[L + 12.9, B], [L + 12.9, 39.7]], wide = 3.1;
  door(kit, ...s, 16.3 - B, wide, 2.65, 1.9);
  door(kit, ...s, 25.2 - B, wide, 2.65, 1.9);
  door(kit, ...n, 27.3 - B, wide, 2.7, 1.5);
  kit.fine(() => {
    // A small window of two lights under the eave of the north ell.
    const p = kit.onWall(...n), x = 17.7 - B;
    kit.bar(p, x - 0.55, x + 0.55, 2.9, 3.7, 0.05, "plain/white");
    for (const k of [-0.24, 0.24]) kit.bar(p, x + k - 0.19, x + k + 0.19, 3.0, 3.6, 0.06, "plain/black");
    // A bent stovepipe near the corner of the south ell.
    const q = [R - 1.2, 36.9, low + 0.55];
    kit.cylinder([q[0], q[1]], q[2] - 0.2, q[2] + 0.95, 0.12, 0.12, { sides: 8, skin: "plain/canvas" });
    kit.beam([q[0], q[1], q[2] + 0.95], [q[0], q[1] - 0.45, q[2] + 0.95], 0.24, 0.24, "plain/canvas");
  });
  // Wide openings in the ends of the ells, dark inside, and doors to the ships.
  kit.fine(() => {
    const p = kit.onWall([L + 12.9, 39.7], [L, 39.7]);
    kit.bar(p, 4.6, 10.4, 0.05, 3.1, 0.03, "plain/black");
    kit.bar(p, 4.3, 10.7, 3.1, 3.28, 0.09, "plain/" + PAINT);
  });
  door(kit, [R, 38.2], [R - 12.8, 38.2], 6.4, 3.2, 3.0, 0.5);
  for (const x of [0.12, 0.31, 0.5, 0.69, 0.88]) door(kit, [L, F], [R, F], w * x, 3.4, 3.4, 0.5);
  // Letters on the town side: the name of the road under the ridge, that of the dock below it.
  const on = (side) => (u, t) => [u, side * B * (1 - t), high + rise * t + 0.12], E = on(1), W = on(-1);
  onRoof(kit, "C.&P.S.R.R.CO'S", E(14.6, 0.6), E(-20.9, 0.6), E(14.6, 0.9), 1.85);
  onRoof(kit, "CITY DOCK", E(9.6, 0.16), E(-16.2, 0.16), E(9.6, 0.4), 1.95);
  onRoof(kit, "C.&P.S.R.R.CO'S", W(-20.9, 0.6), W(14.6, 0.6), W(-20.9, 0.9), 1.85);
  onRoof(kit, "CITY DOCK", W(-16.2, 0.16), W(9.6, 0.16), W(-16.2, 0.4), 1.95);
  corral(kit);
});

// The yard between the ells: a high board fence held up by braces, a dark shed at its end and
// some timber on the planks.
function corral(kit) {
  const a = [-1.2, 21.6], b = [-6.5, 36.1], high = 2.15, pale = "plain/canvas", l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const p = kit.onWall(a, b);
  for (const z of [0.12, 0.56, 1.0, 1.44, 1.86]) kit.beam(p(0, z + 0.19, 0), p(l, z + 0.19, 0), 0.05, z > 1.8 ? 0.28 : 0.38, "boards/canvas");
  kit.fine(() => {
    for (let x = 0.1; x < l; x += 1.8) {
      kit.beam(p(x, 0, 0.1), p(x, high, 0.1), 0.12, 0.12, pale);
      kit.beam(p(x, high - 0.35, 0.12), p(x, 0.03, 1.15), 0.09, 0.12, pale);
    }
    kit.beam(p(0, high + 0.02, 0.05), p(l, high + 0.02, 0.05), 0.17, 0.05, pale);
  });
  kit.walls(corners([-14.4, 36.4, -5.4, 39.5]), 2.1, "boards/" + PAINT);
  kit.gable([-14.4, 36.4, -5.4, 39.5], 2.1, 0.5, { along: "u", over: 0.2, skin: "tarroof/tar", trim: PAINT, deep: 0.1 });
  // Bolts of wood and a few planks beside the cars, a loose block in the open yard.
  kit.fine(() => {
    for (let i = 0; i < 7; i++) kit.box([9.0 + kit.rand() * 0.5, 32.8 + i * 0.62, 0], [10.2 + kit.rand() * 0.6, 33.32 + i * 0.62, 0.35 + kit.rand() * 0.45], "boards/plank");
    kit.box([10.8, 36.6, 0], [14.2, 36.85, 0.12], "plain/canvas");
    kit.box([14.2, 53.6, 0], [14.8, 56.6, 0.35], "timber/weathered");
  });
}

// VR0001 and VR0002 have the world's own axes: turn 0, u is x and v is y, less the place of the record.
const board = (kit, p, q, z, thick, tall, skin) => kit.beam([...p, z], [...q, z], thick, tall, skin);
// Posts every so often along a line, with rails at the given heights.
function fence(kit, line, { every = 2.4, high = 1.05, rails = [0.95, 0.5], thick = 0.13, wide = 0.05, tall = 0.15, skin = "timber/canvas", z = 0, braces = 0 } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / every)), e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    for (const h of rails) board(kit, p, q, z + h, wide, tall, skin);
    kit.fine(() => {
      for (let k = i === 1 ? 0 : 1; k <= n; k++) {
        const c = [p[0] + (e[0] * l * k) / n, p[1] + (e[1] * l * k) / n];
        kit.box([c[0] - thick / 2, c[1] - thick / 2, z - 0.3], [c[0] + thick / 2, c[1] + thick / 2, z + high], skin);
        // A brace stands on the planks inside the rail.
        if (braces) kit.beam([c[0], c[1], z + high - 0.12], [c[0] + e[1] * braces + e[0] * 0.35, c[1] - e[0] * braces + e[1] * 0.35, z + 0.03], 0.08, 0.15, skin);
      }
    });
  }
}

register("cps-king-wharf-rail", (kit, record) => {
  // VR0001. The rail along the north-east edge of the wharf at King Street, and what lies on
  // its planks in BW: a leaning pile, blocks, the stub of a track with its bumper, old timber.
  onDeck(kit, 0);
  const at = ([x, y]) => [x - record.at[0], y - record.at[1]], old = "timber/canvas";
  const W = at([-672.9, -762.8]), C = at([-664.6, -773.3]), E = at([-618.3, -825.3]), S = at([-597.5, -849.0]);
  fence(kit, [W, C], { every: 2.4, rails: [1.0, 0.5] });
  fence(kit, [C, E, S], { every: 4.0, rails: [1.0, 0.52], braces: 1.0 });
  for (const [p, q] of [[W, C], [C, E], [E, S]]) board(kit, p, q, 0.13, 0.28, 0.26, "timber/weathered");
  kit.fine(() => {
    const P = at([-665.0, -773.6]);
    kit.cylinder([P[0], P[1]], -1.5, 0.3, 0.2, 0.19, { sides: 8, skin: "timber/pile" });
    kit.beam([P[0], P[1], 0.1], [P[0] - 0.75, P[1] - 0.2, 3.1], 0.36, 0.36, old);
    // Two sticks of square timber beside the rail, one across them.
    board(kit, at([-663.2, -776.6]), at([-657.3, -782.9]), 0.18, 0.3, 0.3, old);
    board(kit, at([-662.6, -778.6]), at([-660.6, -780.8]), 0.2, 0.4, 0.4, "timber/weathered");
    // The track that once curved off the wharf ends in a stub with a heap of planks.
    const l1 = [[-672.2, -776.4], [-670.3, -779.4], [-667.9, -783.4]], l2 = [[-671.4, -775.9], [-669.6, -778.3], [-666.9, -782.9]];
    for (const l of [l1, l2]) for (let i = 1; i < l.length; i++) board(kit, at(l[i - 1]), at(l[i]), 0.07, 0.07, 0.13, "plain/iron");
    for (let i = 0; i < 6; i++) board(kit, at([-673.4 + i * 0.12, -776.8 + i * 0.2]), at([-670.2 + i * 0.2, -775.0 + i * 0.2]), 0.14 + 0.09 * (i % 3), 0.24, 0.09, old);
    // Broken timber where the way to the City Dock begins.
    for (let i = 0; i < 9; i++) { const a = kit.rand() * 0.9 - 0.2, c = [-677.6 + kit.rand() * 1.6, -760.6 + i * 0.6]; board(kit, at(c), at([c[0] + 2.6 * Math.cos(a), c[1] + 2.6 * Math.sin(a)]), 0.1 + kit.rand() * 0.3, 0.26, 0.12, old); }
  });
});

register("cps-city-dock-rail", (kit, record) => {
  // VR0002. The fences round the open water in the yard of the City Dock, the white box of the
  // watchman, the poles of the telephone or telegraph, read in BW on the edges of the decks.
  onDeck(kit, 0);
  const at = ([x, y]) => [x - record.at[0], y - record.at[1]], pale = "timber/canvas";
  // South and east side of the small slip: posts and three rails.
  fence(kit, [[-625.5, -684.9], [-608, -699.6], [-588.2, -716.2], [-581.4, -688.9]].map(at), { every: 2.6, high: 1.15, rails: [1.08, 0.7, 0.32], skin: pale });
  // The tongue of planks north of it, with a rail on its south side.
  fence(kit, [[-628.4, -658.9], [-608, -671.4], [-581.4, -688.5]].map(at), { every: 4.6, high: 1.2, rails: [1.1, 0.6], tall: 0.2, skin: pale });
  // The edge of the Ocean Dock's wharf across the large slip.
  fence(kit, [[-650, -610.2], [-605.1, -638.9]].map(at), { every: 3.2, high: 1.1, rails: [1.02, 0.55], skin: pale, z: 0.45 });
  const b = at([-600.6, -667.2]);
  kit.at({ at: b, z: 0, turn: 57 }, () => {
    kit.walls(corners([-0.8, -0.8, 0.8, 0.8]), 2.05, "boards/white");
    kit.gable([-0.8, -0.8, 0.8, 0.8], 2.05, 0.35, { along: "u", over: 0.12, skin: "tarroof/tar", trim: "white", deep: 0.06 });
    kit.fine(() => { for (const [p, q] of [[[-0.8, -0.8], [0.8, -0.8]], [[0.8, -0.8], [0.8, 0.8]], [[-0.8, 0.8], [-0.8, -0.8]]]) { const w = kit.onWall(p, q); for (const x of [0.36, 0.8, 1.24]) kit.bar(w, x - 0.17, x + 0.17, 0.95, 1.8, 0.02, "plain/black"); } });
  });
  for (const [p, high] of [[[-598.6, -668.0], 5.6], [[-578.2, -688.0], 7.2], [[-602.0, -661.5], 4.4]]) {
    const c = at(p);
    kit.cylinder(c, -0.3, high, high < 5 ? 0.24 : 0.12, high < 5 ? 0.22 : 0.08, { sides: 7, skin: "timber/pile" });
    if (high > 5) kit.fine(() => kit.box([c[0] - 0.55, c[1] - 0.05, high - 0.5], [c[0] + 0.55, c[1] + 0.05, high - 0.38], "timber/pile", { under: true }));
  }
  // The switch lamp at the head of the curve.
  kit.fine(() => {
    const c = at([-593.3, -775.0]);
    kit.box([c[0] - 0.22, c[1] - 0.22, 0.5], [c[0] + 0.22, c[1] + 0.22, 1.75], "plain/iron");
    kit.cylinder(c, 1.7, 3.1, 0.035, 0.035, { sides: 6, skin: "plain/iron" });
    kit.lathe(c, [[0, 3.0], [0.2, 3.1], [0.24, 3.28], [0.18, 3.46], [0, 3.5]], { sides: 12, skin: "plain/white" });
  });
});

// Fender piles of the west edge of the Ocean Dock, metres along the dock, from CQ.
const EDGE = [[-36.4, -21.74], [-18.4, -21.88], [-9.1, -20.9], [3.65, -20.41], [14.6, -20.46], [22.7, -19.65], [31.4, -19.74], [35.9, -18.7]];
const PILES = [-36.4, -34.5, -32.7, -30.6, -29.2, -27.8, -26.5, -25.2, -23.5, -22.2, -20.9, -18.8, -17.7, -14.4, -13.2, -12.3, -11.4, -10.2, -9.1, -8.4, -7.2, -5.7, -4.5, -3.3, -2.4, -1.2, 0.8, 2.1, 4.1, 4.8, 6.2, 8, 9.3, 11.7, 12.7, 15.5, 16.1, 17, 19.6, 22.1, 22.7, 23.5, 25.8, 26.7, 30, 30.7, 32.3, 32.8, 33.4, 35.5];
const edge = (u) => { const i = Math.max(1, EDGE.findIndex((p) => p[0] >= u)), [p, q] = [EDGE[i - 1], EDGE[i]]; return p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0]); };

register("cps-ocean-dock-edge", (kit) => {
  // VR0007. The outer edge of the dock: piles close together at the north end and in pairs to
  // the south, their heads bleached, with a double cap between the pairs. On the planks lie a
  // heap under white canvas, two crates and sawn timber.
  onDeck(kit, 0);
  kit.fine(() => {
    for (const u of PILES) {
      const tall = 0.12 + (kit.chance(0.22) ? 0.75 : 0.25 * kit.rand()), lean = 0.18 * (kit.rand() - 0.5), v = edge(u) - 0.28, r = 0.17 + 0.04 * kit.rand();
      kit.beam([u + lean, v - 0.05, -4.65], [u, v, tall], 2 * r, 2 * r, "timber/canvas");
    }
    for (let i = 1; i < EDGE.length; i++) {
      const [p, q] = [EDGE[i - 1], EDGE[i]];
      kit.beam([...p, 0.14], [...q, 0.14], 0.32, 0.28, "timber/weathered");
      for (const z of [-0.45, -0.95]) kit.beam([p[0], p[1] + 0.05, z], [q[0], q[1] + 0.05, z], 0.2, 0.26, "timber/weathered");
    }
    // The heap under canvas, a low ridge.
    kit.walls([[3.7, -20], [6, -19.9], [6.1, -18.3], [3.6, -18.4]], 1.1, "plain/white");
    kit.hip([3.55, -20.1, 6.15, -18.2], 1.1, 0.55, { over: 0.05, skin: "plain/white", trim: "white" });
    for (const [u, l] of [[-0.6, 1.5], [2.6, 1.9]]) kit.box([u, -17.2, 0], [u + l, -16.1, 1.05], "boards/canvas");
    kit.box([3.6, -16.2, 0], [4.5, -15.5, 0.8], "boards/canvas");
    // Sawn timber at the north end and beside the edge.
    for (let i = 0; i < 9; i++) kit.beam([-21 + 0.4 * kit.rand(), -19.6 + (i % 5) * 0.42, 0.18 + (i > 4 ? 0.34 : 0)], [-12.5 + kit.rand(), -18.4 + (i % 5) * 0.42, 0.18 + (i > 4 ? 0.34 : 0)], 0.36, 0.32, "timber/canvas");
    for (let i = 0; i < 8; i++) kit.beam([-34 + 0.5 * kit.rand(), -19 + (i % 4) * 0.5, 0.2 + (i > 3 ? 0.4 : 0)], [-27 + kit.rand(), -19 + (i % 4) * 0.5, 0.2 + (i > 3 ? 0.4 : 0)], 0.42, 0.38, "timber/canvas");
    for (let i = 0; i < 6; i++) kit.beam([20 + 0.4 * kit.rand(), -17.8 + i * 0.36, 0.16], [28 + kit.rand(), -17.7 + i * 0.36, 0.16], 0.3, 0.28, "timber/canvas");
  });
});
