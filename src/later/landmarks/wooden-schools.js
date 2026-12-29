// Five public schools of wood from the building years 1890 and 1891.
//
//   t-t-minor-school   Seventeenth and Union, architects Saunders and Houghton, 1890
//   mercer-school      Fourth Avenue North and Valley, 1890
//   columbia-school    Rainier Valley side of Capitol Hill, half timbered, 1891
//   rainier-school     Twenty-third and King, with arcades and a round tower, 1891
//   olympic-school     Norman and Twenty-sixth, the small one
//
// Measured: the plans, the porches, the stairs and the towers, off the Sanborn map of
// 1893. The look follows the picture "Public schools of Seattle" by La Roche of about
// 1891, for Mercer also two by Warner (144 and 326) and for Minor one of 1898 in the
// Museum of History and Industry. Each picture shows two sides. The others are guesses,
// and so are all colours.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { corners, onto, raised, roundSteps, volume } from "./public-parts.js";

const every = 3.9;
const wood = (kit, more) => kit.facade({ on: "clapboard", paint: "tan", trim: "cream", storeys: 2, first: 4.3, window: "schoolpair", corners: true, belts: true, foot: "brick", lit: 0.1, ...more });

// A cross of a hipped house and a gabled one through it.
register("t-t-minor-school", (raw) => raised(raw, 1.3, [0, -18], [[-13.7, -9.8], [14.6, -9.8], [14.6, 9.6], [-13.7, 9.6]], (kit) => {
  const eave = 8.7, trim = "white", wall = { ...wood(kit, { paint: "buff", trim, window: "triple" }), every: 4.6 }, none = { ...wall, every: 0, bays: 0 }, line = "plain/" + trim;
  const main = [-13, -9.8, 14, 9.6], cross = [-7, -14.7, 7.7, 14.7], c = 0.35, w = 14.7;
  volume(kit, main, 0, eave, wall, { roof: "hip", rise: 5, over: 0.8, trim, ridge: undefined });
  volume(kit, [-13.7, -5.5, 14.6, 5.7], 0, eave, { left: { ...wall, every: 0, bays: 2 }, right: { ...wall, every: 0, bays: 2 }, front: null, back: null, all: none }, { roof: "gable", ridge: "across", rise: 3.3, over: 0.7, trim });
  volume(kit, cross, 0, eave, { all: none, front: { ...wall, every: 0, bays: 3, window: "schoolpair", ground: "door", door: 1 }, back: { ...wall, every: 0, bays: 3, window: "schoolpair", ground: "door", door: 1 } }, { roof: "gable", rise: 4.6, over: 0.9, trim, deep: 0.35 });
  for (const [a, b] of [[[cross[0], cross[1]], [cross[2], cross[1]]], [[cross[2], cross[3]], [cross[0], cross[3]]]]) {
    // A cornice under the gable, a fan window in it, flat pilasters, a window with a round head over the porch.
    const p = onto(kit, a, b, eave);
    kit.fine(() => {
      kit.bar(p, -0.8, w + 0.8, -0.15, 0.25, 0.6, line);
      kit.plane(Array.from({ length: 13 }, (_, i) => p(w / 2 + 1.5 * Math.cos((i * Math.PI) / 12), 1 + 1.2 * Math.sin((i * Math.PI) / 12), 0.04)), "plain/black");
      for (let i = 0; i <= 6; i++) kit.beam(p(w / 2, 1, 0.07), p(w / 2 + 1.5 * Math.cos((i * Math.PI) / 6), 1 + 1.2 * Math.sin((i * Math.PI) / 6), 0.07), 0.06, 0.05, line, { ends: false });
      kit.arch(a, b, { at: w / 2, foot: eave + 1, wide: 3, high: 1.3, thick: 0.25, out: 0.1, skin: line, head: 0.8 });
      const q = kit.onWall(a, b);
      for (const x of [0.3, w / 3 - 0.1, (2 * w) / 3 + 0.1, w - 0.3]) kit.bar(q, x - 0.25, x + 0.25, 0, eave - 0.2, 0.12, line);
      kit.arch(a, b, { at: w / 2, foot: 5, wide: 2.6, high: 3.2, thick: 0.3, out: 0.14, skin: line, sides: 12 });
    });
  }
  for (const r of [main, [-13.7, -5.5, 14.6, 5.7]]) kit.fine(() => kit.band(corners(r), eave - 0.7, eave - 0.1, 0.1, line));
  // The open lantern under its dome, two broad chimneys beside it.
  const ring = (r, n = 8) => Array.from({ length: n }, (_, i) => [c + r * Math.cos(((i + 0.5) * 2 * Math.PI) / n), r * Math.sin(((i + 0.5) * 2 * Math.PI) / n)]), z = eave + 4.6;
  kit.walls(ring(1.7), 1.2, { ...none, storeys: 1, belts: false, foot: "wall" }, { from: z, foot: -1.4 });
  kit.flat(ring(1.75), z + 1.2, "tinroof/tin");
  for (const [u, v] of ring(1.45)) kit.post([u, v], z + 1.2, z + 3.7, 0.2, trim);
  kit.fine(() => ring(1.45).forEach((a, i) => {
    const b = ring(1.45)[(i + 1) % 8];
    kit.rail(a, b, z + 1.2, { skin: trim, pattern: "spindles", high: 0.7 });
    kit.arch(a, b, { at: 0.555, foot: z + 1.2, wide: 0.95, high: 2.45, thick: 0.2, out: 0.02, skin: line, sides: 8 });
  }));
  kit.band(ring(1.55), z + 3.6, z + 3.95, 0.25, line);
  kit.dome([c, 0], 1.75, z + 3.9, 1.5, { sides: 16, skin: "tinroof/tin" });
  kit.finial([c, 0], z + 5.3, 1.3);
  for (const u of [-3.6, 5.2]) kit.chimney([u, 0], eave + 3, eave + 7, { wide: 1.8, deep: 0.9, skin: "brick/brick" });
  // Porches: the round flight of steps in front, square ones behind.
  for (const [v, s] of [[-14.7, -1], [14.7, 1]]) {
    const out = v + s * 2.4, r = [-3.2, Math.min(v, out), 4.6, Math.max(v, out)];
    kit.solid(...r);
    kit.walls(corners(r), 0.02, none);
    kit.flat(corners(r), 0.03, "deck/plank");
    kit.box([r[0], r[1], 3.4], [r[2], r[3], 3.9], line, { under: true });
    for (const u of [r[0] + 0.3, r[0] + 1.9, r[2] - 1.9, r[2] - 0.3]) kit.cylinder([u, out - s * 0.3], 0, 3.4, 0.17, 0.14, { sides: 10, skin: line });
    kit.fine(() => {
      kit.cornice(corners(r), 3.7, { high: 0.35, out: 0.3, skin: trim, style: "dentil", every: 0.35 });
      kit.rail([s < 0 ? r[0] : r[2], out - s * 0.15], [s < 0 ? r[2] : r[0], out - s * 0.15], 4.05, { skin: trim, pattern: "spindles" });
    });
    if (s < 0) roundSteps(kit, [0.7, out], 2.9, 0.02);
    else kit.steps([0.7, out], [0, 1], { wide: 4.8, skin: "plank" });
  }
}));

register("mercer-school", (raw) => raised(raw, 1.4, [1.6, -18], [[-13.5, -9.3], [16.3, -9.3], [14.7, 28.5], [-10.5, 28.5]], (kit) => {
  const eave = 8.6, trim = "brown", over = 0.6, wall = { ...wood(kit, { on: "shingles", paint: "barn", trim, window: "triple" }), every: 4.6 }, none = { ...wall, every: 0, bays: 0 }, line = "plain/" + trim;
  const high = { ...wall, every: 3.2, window: "slit" };
  // The class rooms under one hip, a second block of them behind, a corridor between.
  volume(kit, [-13, -9.3, 15.5, 11], 0, eave, { front: { ...wall, every: 0, bays: 6 }, back: high, left: high, right: high }, { roof: "hip", rise: 6.6, over, trim });
  volume(kit, [-13.5, -4.5, 16.3, 6.5], 0, eave, { all: none, left: { ...wall, every: 0, bays: 2 }, right: { ...wall, every: 0, bays: 2 } }, { roof: "hip", rise: 4.6, over, trim });
  volume(kit, [-5, 10.9, 9, 15.6], 0, eave, { ...wall, every: 0, bays: 1 }, { roof: "gable", rise: 4.4, over, ends: [2, 2], trim });
  volume(kit, [-10.5, 15.5, 14.7, 28.5], 0, eave, { front: high, left: { ...wall, every: 0, bays: 2 }, right: { ...wall, every: 0, bays: 2 }, back: wall }, { roof: "hip", rise: 5.6, over, trim });
  for (const [u, v] of [[-5, 1.5], [9.6, 1.5], [2, 22]]) kit.chimney([u, v], eave + 3, eave + 9.6, { wide: 2, deep: 0.9, skin: "brick/brick" });
  // The front: a broad gable that hangs over, bands of small windows, the belfry beside it.
  const f = [-5.4, -14, 5, -9.3], rise = 6.2, w = f[2] - f[0], a = [f[0], f[1]], b = [f[2], f[1]];
  volume(kit, f, 0, eave - 0.6, { all: none, front: { ...wall, every: 0, bays: 3, window: "schoolpair", ground: "blank", door: 1 } });
  volume(kit, [f[0], f[1] - 0.4, f[2], f[1]], eave - 0.6, eave - 0.2, { front: none, left: none, right: none, back: null });
  kit.wall([f[0] - 0.3, f[1] - 0.4], [f[2] + 0.3, f[1] - 0.4], 0.02, { ...none, on: "scales", attic: 0 }, { from: eave - 0.4, foot: 0, gable: rise });
  kit.gable([f[0] - 0.3, f[1] - 0.4, f[2] + 0.3, f[3] + 5], eave - 0.4, rise, { along: "v", over: 0.4, ends: [0.45, 0], trim });
  kit.fine(() => {
    const p = kit.onWall([f[0] - 0.3, f[1] - 0.4], [f[2] + 0.3, f[1] - 0.4], eave - 0.4), h = w / 2 + 0.3;
    kit.bar(p, 0, 2 * h, -0.2, 0.15, 0.16, line);
    for (const x of [-1.6, -0.55, 0.55, 1.6]) {
      kit.bar(p, h + x - 0.44, h + x + 0.44, 1.1, 2.6, 0.05, line);
      kit.bar(p, h + x - 0.34, h + x + 0.34, 1.2, 2.5, 0.07, "plain/black");
    }
    kit.bar(p, h - 1.8, h + 1.8, 3.4, 3.6, 0.14, line);
  });
  const at = [6.9, -11.9], t = 3.7, up = eave + 4.9;
  volume(kit, [at[0] - t / 2, at[1] - t / 2, at[0] + t / 2, at[1] + t / 2], 0, up, { all: { ...wall, every: 0, storeys: 3, first: 4.3, bays: 1, window: "slit", top: "pair", ground: "same" } });
  kit.belfry({ at, wide: t, from: up, high: 2.8, skin: trim, roof: "spire", rise: 4.6, posts: 3, finial: 1 });
  // The porch: walls of shingles with two round arches, the rounded steps before it.
  const r = [-3.8, -16.6, 5.4, -14], hi = 3.5, [g, e] = [[r[0], r[1]], [r[2], r[1]]], q = onto(kit, g, e), l = r[2] - r[0];
  kit.solid(...r);
  kit.walls(corners(r), 0.02, none);
  kit.flat(corners(r), 0.03, "deck/plank");
  for (const x of [0, 4.2, 8.4]) kit.box([r[0] + x, r[1], 0], [r[0] + x + 0.8, r[1] + 0.6, hi], "shingles/barn");
  for (const x of [2.5, 6.7]) for (let k = 0; k < 8; k++) {
    const x0 = -1.7 + (k * 3.4) / 8, x1 = x0 + 3.4 / 8, y = (s) => 1.7 + Math.sqrt(Math.max(0, 1.7 ** 2 - s * s)) * 0.8;
    kit.plane([q(x + x0, y(x0)), q(x + x1, y(x1)), q(x + x1, hi), q(x + x0, hi)], "shingles/barn");
  }
  kit.lean([r[0], r[1], r[2], r[3]], hi, hi + 1.5, { up: "back", over: 0.4, trim });
  kit.fine(() => {
    for (const x of [2.5, 6.7]) kit.arch(g, e, { at: x, foot: 0, wide: 3.4, high: 3.1, thick: 0.2, out: 0.06, skin: line, sides: 10, head: 0.8 });
    kit.bar(kit.onWall([f[0], f[1]], [f[2], f[1]]), 5.4, 7.6, 0, 2.7, 0.04, "plain/brown");
  });
  roundSteps(kit, [1.2, r[1]], 3.6, 0.02);
  kit.steps([2, 28.5], [0, 1], { wide: 2.4, skin: "plank" });
}));

// Columbia School, measured in photograph JK (seattle/fits/fit_capitol_hill.py): the south and the
// east side with their windows, belts, eaves and ridges. The other two sides repeat them and are guesses.
register("columbia-school", (raw) => raised(raw, 1, [0, -19], [[-13.8, -10], [13.4, -10], [13.4, 9.7], [-13.8, 9.7]], (kit) => {
  const belt = 4.45, trim = "white", line = "plain/white", j = 0.42, low = { ...wood(kit, { paint: "cream", trim, storeys: 1, first: 0, belts: false }), bays: 0 };
  const upper = { ...wood(kit, { on: "shingles", paint: "weathered", trim, storeys: 1, first: 0, belts: false, corners: false }), bays: 0 };
  const main = [-13.76, -10, 13.41, 9.71], bay = [-7.07, -14.5, 6.67, -10], back = [-5.3, 9.7, 4.6, 13.6], out = (r) => [r[0] - j, r[1] - j, r[2] + j, r[3] + j];
  // `n` windows beside each other in one frame, from x0 to x1 along the wall.
  const row = (a, b, x0, x1, y0, y1, n) => {
    const w = (x1 - x0) / n, p = kit.onWall(a, b);
    for (let i = 0; i < n; i++) opening(kit, a, b, { x: x0 + (i + 0.5) * w, y: y0, w: w - 0.2, h: y1 - y0, trim, ring: 0.1, bars: [1, 2] });
    kit.fine(() => kit.bar(p, x0 - 0.15, x1 + 0.15, y0 - 0.16, y0 - 0.02, 0.12, line));
  };
  // Posts, the belt with its braces at the corners, and the board under the eaves.
  const frame = (a, b, top, posts) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    kit.fine(() => {
      for (const [y, h] of [[belt - 0.02, 0.24], [belt + 0.92, 0.12], [top - 0.3, 0.3]]) kit.bar(p, 0, l, y, y + h, 0.06, line);
      for (const x of [0.1, ...posts, l - 0.1]) kit.bar(p, x - 0.08, x + 0.08, belt, top, 0.05, line, { top: false, under: false });
      const n = Math.max(1, Math.round(l / 1.1));
      for (let i = 1; i < n; i++) kit.bar(p, (i * l) / n - 0.05, (i * l) / n + 0.05, belt + 0.2, belt + 0.95, 0.045, line, { top: false, under: false });
      if (l > 5) for (const [x0, x1] of [[0.1, 1.15], [l - 0.1, l - 1.15]]) kit.beam(p(x0, belt + 1.9, 0.03), p(x1, belt + 0.2, 0.03), 0.05, 0.14, line, { ends: false });
    });
  };
  // A gable set out on small corbels, with posts and a row of low lights.
  const peak = (a, b, z, rise, [y0, y1], half) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    kit.wall(a, b, 0.02, upper, { from: z, foot: 0, gable: rise });
    row(a, b, l / 2 - half, l / 2 + half, y0, y1, 3);
    kit.fine(() => {
      kit.bar(p, 0, l, z - 0.12, z + 0.16, 0.24, line);
      for (let i = 0.35; i < l - 0.2; i += 0.62) kit.bar(p, i, i + 0.16, z - 0.36, z - 0.12, 0.2, line);
      for (let i = 1; i < 12; i++) {
        const x = (l * i) / 12, top = rise * (1 - Math.abs((2 * x) / l - 1)) + z - 0.35;
        for (const [q0, q1] of [[z + 0.16, y0 - 0.16], [y1 + 0.12, top]]) if (q1 > q0 + 0.15) kit.bar(p, x - 0.06, x + 0.06, q0, Math.min(q1, top), 0.05, line, { top: false, under: false });
      }
      kit.bar(p, l / 2 - half - 0.15, l / 2 + half + 0.15, y1, y1 + 0.14, 0.07, line);
      kit.finial([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], z + rise, 0.8, trim);
    });
  };
  const eave = 9.06, rise = 4.36, mid = -0.15, o = out(main), [A, B, C, D] = corners(o), [a, b, c, d] = corners(main);
  // The main block: two long roofs side by side, each with a gable to the east and to the west.
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) kit.wall(p, q, belt, low);
  for (const [p, q] of [[A, B], [B, C], [C, D], [D, A]]) kit.wall(p, q, eave - belt, upper, { from: belt, foot: 0 });
  for (const [f, g] of [[o[1], mid], [mid, o[3]]]) {
    kit.gable([o[0], f, o[2], g], eave, rise, { along: "u", over: 0.84, ends: [0.84, 0.84], skin: "roof/shingle", trim, deep: 0.26 });
    peak([o[2], f], [o[2], g], eave, rise, [10.15, 11.35], 1.65);
    peak([o[0], g], [o[0], f], eave, rise, [10.15, 11.35], 1.65);
  }
  for (const [p, q, P, Q] of [[b, c, B, C], [d, a, D, A]]) {
    const spots = [[1.4, 4.5], [5.9, 9], [11.6, 14.8], [16.1, 19]];
    for (const [x0, x1] of spots) { row(p, q, x0, x1, 0.9, 3.35, 4); row(P, Q, x0 + j, x1 + j, 5.55, 8.1, 4); }
    frame(P, Q, eave, [0.95, 5.2, 9.9, 10.9, 15.6]);
  }
  row(a, b, 21.8, 25.8, 0.88, 3.6, 4);
  row(A, B, 21.95 + j, 25.95 + j, 5.4, 8.05, 4);
  row(A, B, 2.2, 3.6, 6.2, 8.05, 1);
  opening(kit, a, b, { x: 5.8, y: 2, w: 1, h: 0.95, trim, ring: 0.12, bars: [1, 1] });
  frame(A, B, eave, [21.5 + j, 26.9]);
  for (const [x0, x1] of [[1.4, 5.4], [21.8, 25.8]]) { row(c, d, x0, x1, 0.88, 3.6, 4); row(C, D, x0 + j, x1 + j, 5.4, 8.05, 4); }
  frame(C, D, eave, [1, 6.2, 21.4]);
  // The wings: to the front under two gables, behind under one.
  const wing = (r, s, z, gables, steep, lights) => {
    const q = out(r), y = s < 0 ? q[1] : q[3], way = (x0, x1) => (s < 0 ? [[x0, y], [x1, y]] : [[x1, y], [x0, y]]);
    q[s < 0 ? 3 : 1] = r[s < 0 ? 3 : 1];
    const lo = corners(r), hi = corners(q), front = s < 0 ? 0 : 2;
    for (const i of [front, 1, 3]) {
      kit.wall(lo[i], lo[(i + 1) % 4], belt, low);
      kit.wall(hi[i], hi[(i + 1) % 4], z - belt, upper, { from: belt, foot: 0 });
      if (i !== front) { frame(hi[i], hi[(i + 1) % 4], z, [2.2]); row(hi[i], hi[(i + 1) % 4], 2.5, 3.9, 5.5, 7.4, 2); opening(kit, lo[i], lo[(i + 1) % 4], { x: i === 1 ? 3.6 : r[3] - r[1] - 3.6, y: 0.75, w: 0.55, h: 1.5, trim, ring: 0.12, bars: [1, 1] }); }
    }
    for (const [x0, x1] of gables) {
      const h = ((x1 - x0) / 2) * steep, deep = s < 0 ? [q[1], q[3] + 6] : [q[1] - 6, q[3]];
      kit.gable([x0, deep[0], x1, deep[1]], z, h, { along: "v", over: 0.8, ends: s < 0 ? [0.84, 0] : [0, 0.84], skin: "roof/shingle", trim, deep: 0.26 });
      peak(...way(x0, x1), z, h, [8.6, 9.35], 1.55);
    }
    frame(hi[front], hi[(front + 1) % 4], z, lights.flatMap(([x0, x1]) => [x0 - 0.2, x1 + 0.2]));
    for (const [x0, x1] of lights) row(hi[front], hi[(front + 1) % 4], x0, x1, 5.5, 7.4, 2);
    return lo;
  };
  const [e, f] = wing(bay, -1, 8.25, [[-7.49, -0.25], [-0.25, 7.09]], 0.88, [[1.35, 3.35], [6.35, 8.35], [11.1, 13.2]]);
  for (const y of [0.72, 2.98]) opening(kit, e, f, { x: 12.8, y, w: 0.85, h: 0.95, trim, ring: 0.12, bars: [1, 1] });
  const [, , g, h] = wing(back, 1, 8.25, [[-5.72, 5.02]], 0.72, [[2, 4], [6.6, 8.6]]);
  kit.fine(() => kit.bar(kit.onWall(g, h), 3.7, 6.2, 0, 2.6, 0.05, "plain/barn"));
  kit.chimney([1.1, -4.8], eave + 3.6, eave + 6.1, { wide: 0.5, deep: 0.5, skin: "plain/iron" });
  // The gabled porch between posts, with a fan of boards in its gable, and the broad steps round it.
  const p = [-4.45, -17.3, 3.15, -14.5], hi = 2.85, m = (p[0] + p[2]) / 2, top = 2.35;
  kit.solid(...p);
  kit.walls(corners(p), 0.02, low);
  kit.flat(corners(p), 0.03, "deck/plank");
  kit.gable(p, hi + 0.35, top, { along: "v", over: 0.6, ends: [0.5, 0], trim, deep: 0.24 });
  kit.plane([[p[0], p[1], hi + 0.35], [p[2], p[1], hi + 0.35], [m, p[1], hi + 0.35 + top]], "shingles/weathered");
  kit.beam([p[0], p[1] + 0.1, hi + 0.2], [p[2], p[1] + 0.1, hi + 0.2], 0.24, 0.34, line);
  for (const u of [p[0] + 0.15, p[2] - 0.15]) kit.beam([u, p[1], hi + 0.2], [u, p[3], hi + 0.2], 0.2, 0.34, line);
  for (const u of [p[0] + 0.15, p[0] + 0.75, p[0] + 1.9, p[2] - 1.9, p[2] - 0.75, p[2] - 0.15]) kit.post([u, p[1] + 0.15], 0, hi, 0.2, trim);
  kit.fine(() => {
    for (let i = 1; i < 10; i++) {
      const t = (i * Math.PI) / 10, c = Math.cos(t), s = Math.sin(t), r = Math.min(top / (s + Math.abs(c) * (top / 3.8)) - 0.35, 2);
      kit.beam([m + 0.5 * c, p[1] - 0.05, hi + 0.45 + 0.3 * s], [m + r * c, p[1] - 0.05, hi + 0.45 + r * s], 0.12, 0.07, line, { ends: false });
    }
    for (const v of [p[1] + 0.9, p[1] + 1.8]) for (const u of [p[0] + 0.15, p[2] - 0.15]) kit.post([u, v], 0, hi, 0.16, trim);
    kit.bar(kit.onWall(e, f), 5.6, 7.6, 0, 2.6, 0.04, "plain/barn");
    kit.finial([m, p[1]], hi + 0.35 + top, 0.7, trim);
  });
  kit.steps([m, p[1]], [0, -1], { wide: 7.6, skin: "plank" });
  kit.steps([0, back[3]], [0, 1], { wide: 4.4, skin: "plank" });
}));

register("rainier-school", (raw) => raised(raw, 1.5, [0, -24], [[-15.5, -7], [14, -7], [12, -20], [-14, -20], [14, 13], [-15.5, 13], [6, 20], [-8, 20]], (kit) => {
  const first = 4.4, eave = 8.8, trim = "cream", over = 0.7, line = "plain/cream", body = { on: "shingles", paint: "tan", trim };
  const wall = { ...wood(kit, { ...body, window: "triple" }), every: 5 }, arches = { ...wood(kit, { ...body, storeys: 2, window: "arch", top: "pair" }), every: 4.4 }, none = { ...wall, every: 0, bays: 0 };
  volume(kit, [-15.5, -7, 14, 13], 0, eave, { all: arches, back: { ...arches, top: "round" } }, { roof: "hip", rise: 6.4, over, trim });
  volume(kit, [-8.3, -10.9, 6.3, -6.9], 0, eave, { left: { ...wall, every: 0, bays: 1, window: "sash" }, right: { ...wall, every: 0, bays: 1, window: "sash" }, all: none, front: null, back: null }, { roof: "gable", rise: 4.8, over, ends: [3, 3], trim });
  // The block to the street under two gables.
  const f = [-14, -20, 12, -10.8];
  volume(kit, f, 0, eave, { all: { ...arches, every: 0, bays: 2 }, front: { ...arches, every: 0, bays: 5 } }, { roof: "gable", ridge: "across", rise: 4.8, over, trim });
  for (const [x0, x1] of [[-14, -6.4], [4.4, 12]]) {
    const w = x1 - x0;
    volume(kit, [x0, f[1] - 0.5, x1, f[1]], first, eave, { front: { ...wall, storeys: 1, first: 0, every: 0, bays: 1, window: "roundtriple" }, left: { ...none, storeys: 1 }, right: { ...none, storeys: 1 }, back: null });
    kit.wall([x0, f[1] - 0.5], [x1, f[1] - 0.5], 0.02, { ...none, on: "scales", attic: 2 }, { from: eave, foot: 0, gable: 4 });
    kit.gable([x0, f[1] - 0.5, x1, f[1] + 5], eave, 4, { along: "v", over: 0.5, ends: [0.6, 0], trim });
    kit.fine(() => kit.band(corners([x0, f[1] - 0.5, x1, f[1]]), first - 0.25, first + 0.1, 0.15, line));
  }
  // The entrance: a round arch at the head of the stair.
  const e = [-5, -22.2, 3, -20], hi = 4;
  kit.solid(...e);
  volume(kit, e, 0, 0.02, none);
  kit.flat(corners(e), 0.03, "deck/plank");
  for (const u of [e[0], e[2] - 0.9]) kit.box([u, e[1], 0], [u + 0.9, e[1] + 0.7, hi], "shingles/tan");
  kit.box([e[0], e[1], hi - 0.6], [e[2], e[3], hi + 0.2], "shingles/tan", { under: true });
  kit.fine(() => {
    kit.arch([e[0], e[1]], [e[2], e[1]], { at: 4, foot: 0, wide: 6, high: hi - 0.2, thick: 0.35, out: 0.08, skin: line, sides: 14, head: 0.6 });
    kit.rail([e[0], e[1] + 0.1], [e[2], e[1] + 0.1], hi + 0.2, { skin: trim, pattern: "spindles" });
    kit.bar(kit.onWall([e[0], -20], [e[2], -20]), 2.8, 5.2, 0, 2.9, 0.05, "plain/brown");
  });
  kit.steps([-1, e[1]], [0, -1], { wide: 5.6, skin: "plank", rails: trim });
  // At the back the arcade, a balcony over it and the round tower with its dome.
  const m = [-8.3, 13, 6.3, 18], p = [-8.3, 18, 6.3, 21], top = first - 0.1;
  volume(kit, m, 0, eave, { all: { ...wall, every: 0, bays: 1, window: "sash" }, back: { ...wall, every: 0, bays: 4, window: "round" }, front: null }, { roof: "gable", rise: 4.6, over, ends: [5, 0.7], trim });
  kit.solid(...p);
  kit.walls(corners(p), 0.02, none);
  kit.flat(corners(p), 0.03, "deck/plank");
  kit.box([p[0], p[1], top], [p[2], p[3], top + 0.3], line, { under: true });
  const sides = [[[p[2], p[3]], [p[0], p[3]], 4], [[p[0], p[3]], [p[0], p[1]], 1], [[p[2], p[1]], [p[2], p[3]], 1]];
  for (const [a, b, n] of sides) {
    const q = onto(kit, a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), cell = l / n, r = cell / 2 - 0.25, face = "shingles/tan";
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * cell, y = (s) => 1.7 + Math.sqrt(Math.max(0, r * r - s * s));
      for (let k = 0; k < 10; k++) {
        const x0 = -r + (k * 2 * r) / 10, x1 = x0 + (2 * r) / 10;
        kit.plane([q(c + x0, y(x0)), q(c + x1, y(x1)), q(c + x1, top), q(c + x0, top)], face);
      }
      for (const [x0, x1] of [[c - cell / 2, c - r], [c + r, c + cell / 2]]) kit.quad(q(x0, 0), q(x1, 0), q(x1, top), q(x0, top), face);
      kit.fine(() => {
        kit.arch(a, b, { at: c, foot: 0, wide: 2 * r, high: 1.7 + r, thick: 0.25, out: 0.07, skin: line, sides: 14 });
        if (i !== 0 && i !== n - 1 || n === 1) kit.rail(q(c - r, 0, -0.1).slice(0, 2), q(c + r, 0, -0.1).slice(0, 2), 0, { skin: trim, pattern: "spindles" });
      });
    }
    kit.fine(() => kit.rail(q(0, 0, -0.1).slice(0, 2), q(l, 0, -0.1).slice(0, 2), top + 0.3, { skin: trim, pattern: "spindles" }));
  }
  const at = [4, 17.3], ring = (r) => Array.from({ length: 8 }, (_, i) => [at[0] + r * Math.cos(((i + 0.5) * Math.PI) / 4), at[1] + r * Math.sin(((i + 0.5) * Math.PI) / 4)]);
  kit.turret({ at, wide: 4.2, sides: 8, from: first, high: 9.4, facade: { ...none, storeys: 2, first: 4.4, bays: 1, window: "sash", top: "tall" }, roof: "none", foot: 0 });
  const z = first + 9.4;
  kit.band(ring(2.15), z - 0.2, z + 0.25, 0.3, line);
  kit.flat(ring(2.3), z + 0.25, "tinroof/tin");
  for (const [u, v] of ring(1.95)) kit.post([u, v], z + 0.2, z + 2.8, 0.26, trim);
  kit.fine(() => ring(1.95).forEach((a, i) => {
    kit.rail(a, ring(1.95)[(i + 1) % 8], z + 0.25, { skin: trim, pattern: "spindles", high: 0.8 });
    kit.arch(a, ring(1.95)[(i + 1) % 8], { at: 0.746, foot: z, wide: 1.2, high: 2.7, thick: 0.25, out: 0.02, skin: line, sides: 8 });
  }));
  kit.band(ring(2.05), z + 2.7, z + 3.2, 0.3, line);
  kit.lathe(at, [[2.35, z + 3.2], [2.5, z + 3.9], [2.3, z + 4.8], [1.6, z + 5.7], [0.7, z + 6.2], [0.05, z + 6.35]], { sides: 16, skin: "roof/shingle" });
  kit.fine(() => kit.cylinder(at, z + 6.2, z + 9.5, 0.06, 0.03, { sides: 6, skin: "white" }));
  for (const u of [-6.3, 5]) kit.steps([u, p[3]], [0, 1], { wide: 3, skin: "plank", rails: trim });
  for (const u of [-13.6, -8]) kit.chimney([u, 4], eave + (u < -10 ? 0.5 : 4), eave + (u < -10 ? 5.5 : 8.6), { wide: 2, deep: 1.2, skin: "brick/brick" });
}));

register("olympic-school", (raw) => raised(raw, 0.9, [0, -14], [[-7.5, -7.5], [7.8, -7.5], [7.8, 6.7], [-7.5, 6.7]], (kit) => {
  const first = 3.9, eave = 7.9, trim = "white", wall = { ...wood(kit, { paint: "cream", trim, first, window: "sash", belts: true }), every: 2.2 }, none = { ...wall, every: 0, bays: 0 };
  const main = [-7.5, -7.5, 7.8, 6.7], f = [-6.5, -11.3, 7, -7.4];
  volume(kit, main, 0, eave, { all: wall, right: { ...wall, every: 1.6 }, front: { ...wall, every: 0, bays: 4 } }, { roof: "hip", rise: 4.6, over: 0.6, trim });
  // The front part: its roof sweeps down over the stair at the right.
  const low = 4.4, l = f[2] - f[0], peak = eave + 3.2, cut = 5.6;
  const line = [[l, low], [cut, peak], [0, eave]];
  kit.wall([f[0], f[1]], [f[2], f[1]], eave, { ...none, corners: false, belts: false }, { top: line });
  kit.wall([f[0], f[1] - 0.02], [f[0] + 4.6, f[1] - 0.02], eave, { ...none, bays: 1, window: "triple", ground: "same" });
  kit.wall([f[2], f[1]], [f[2], f[3]], low, { ...none, storeys: 1, bays: 1, window: "barn" });
  kit.wall([f[0], f[3]], [f[0], f[1]], eave, { ...wall, every: 0, bays: 1 });
  const y0 = f[1] - 0.5, y1 = -2, x = f[0] + cut;
  kit.plane([[f[2] + 0.4, y0, low - 0.2], [f[2] + 0.4, f[3], low - 0.2], [x, y1, peak], [x, y0, peak]], "roof/shingle");
  kit.plane([[f[0] - 0.5, y0, eave - 0.25], [x, y0, peak], [x, y1, peak], [f[0] - 0.5, f[3], eave - 0.25]], "roof/shingle");
  kit.wall([f[2], f[3] + 0.02], [f[2] - 5.6, f[3] + 0.02], 0.1, none, { from: low, foot: 0 });
  kit.fine(() => {
    kit.beam([f[2] + 0.4, y0, low - 0.35], [x, y0, peak - 0.12], 0.12, 0.3, "plain/white");
    kit.beam([f[0] - 0.5, y0, eave - 0.4], [x, y0, peak - 0.12], 0.12, 0.3, "plain/white");
    const p = kit.onWall([f[0], f[1]], [f[2], f[1]]), c = cut + 1.9, y = 6.6, disc = (r, o, s) => kit.plane(Array.from({ length: 12 }, (_, i) => p(c + r * Math.cos((i * Math.PI) / 6), y + r * Math.sin((i * Math.PI) / 6), o)), s);
    disc(0.75, 0.05, "plain/white");
    disc(0.56, 0.07, "plain/black");
    kit.bar(p, 5.7, 7.4, 0, 2.5, 0.05, "plain/brown");
  });
  const r = [-2, -13.2, 1.8, -11.3], hi = 2.9;
  kit.solid(...r);
  kit.walls(corners(r), 0.02, none);
  kit.flat(corners(r), 0.03, "deck/plank");
  kit.gable(r, hi, 1.7, { along: "v", over: 0.45, ends: [0.4, 0], trim });
  kit.plane([[r[0], r[1], hi], [r[2], r[1], hi], [-0.1, r[1], hi + 1.7]], "scales/cream");
  for (const u of [r[0] + 0.12, r[2] - 0.12]) kit.post([u, r[1] + 0.12], 0, hi, 0.2, trim);
  kit.steps([-0.1, r[1]], [0, -1], { wide: 3.6, skin: "plank" });
  kit.chimney([5.6, -4.2], eave + 0.5, eave + 6.8, { wide: 1.5, deep: 1, skin: "brick/brick" });
  kit.chimney([-4.6, 2.6], eave + 1.4, eave + 5.6, { wide: 0.8, deep: 0.8, skin: "brick/brick" });
}));
