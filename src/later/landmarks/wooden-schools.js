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
import { corners, gableTimbers, onto, raised, roundSteps, timbers, volume } from "./public-parts.js";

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

register("columbia-school", (raw) => raised(raw, 1, [0, -19], [[-14, -10], [13.3, -10], [13.3, 9.7], [-14, 9.7]], (kit) => {
  const first = 4.2, eave = 8.4, trim = "brown", line = "plain/brown", low = { ...wood(kit, { paint: "cream", trim, storeys: 1, first: 0, window: "triple", belts: false }), every: 5 };
  const upper = { ...wood(kit, { on: "plain", paint: "cream", trim, storeys: 1, first: 0, window: "triple", belts: false, corners: false }), every: 5 }, none = { ...low, every: 0, bays: 0 };
  const main = [-14, -10, 13.3, 9.7], front = [-7.3, -14.7, 6.8, -10], back = [-5.3, 9.7, 4.6, 13.6], path = corners(main);
  const out = (r) => [r[0] - 0.35, r[1] - 0.35, r[2] + 0.35, r[3] + 0.35];
  // The lower floor of clapboards, the upper one timbered and hanging over a little.
  volume(kit, main, 0, first, low);
  volume(kit, out(main), first, eave, upper, { roof: "none" });
  kit.gable(out(main), eave, 5.4, { along: "u", over: 0.8, skin: "roof/shingle", trim });
  for (const u of [main[0] - 0.35, main[2] + 0.35]) {
    const a = u < 0 ? [u, main[3] + 0.35] : [u, main[1] - 0.35], b = u < 0 ? [u, main[1] - 0.35] : [u, main[3] + 0.35];
    kit.wall(a, b, 0.02, { ...upper, every: 0, bays: 0 }, { from: eave, foot: 0, gable: 5.4 });
    gableTimbers(kit, a, b, eave, 5.4, { every: 1.1 });
    // A smaller gable set out from the end wall.
    const f = u < 0 ? [u - 1.1, -6, u, 0.4] : [u, -6, u + 1.1, 0.4], c = u < 0 ? [f[0], f[3]] : [f[2], f[1]], d = u < 0 ? [f[0], f[1]] : [f[2], f[3]];
    volume(kit, f, first, eave, { [u < 0 ? "left" : "right"]: { ...upper, every: 0, bays: 1 }, all: { ...upper, every: 0, bays: 0 } });
    kit.wall(c, d, 0.02, { ...upper, every: 0, bays: 0 }, { from: eave, foot: 0, gable: 3.3 });
    kit.gable([Math.min(f[0], u < 0 ? f[0] : u - 5), f[1], Math.max(f[2], u < 0 ? u + 5 : f[2]), f[3]], eave, 3.3, { along: "u", over: 0.45, ends: u < 0 ? [0.5, 0] : [0, 0.5], trim });
    gableTimbers(kit, c, d, eave, 3.3, { every: 0.9 });
  }
  const o = corners(out(main));
  o.forEach((a, i) => {
    const b = o[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    timbers(kit, a, b, 0, l, first, first + 0.95, { every: 0.95, brace: false });
    timbers(kit, a, b, 0, l, first + 0.95, eave, { every: l / Math.round(l / 5), brace: false });
  });
  // The wing to the front with two gables beside each other, the wing at the back.
  for (const [r, s, gables] of [[front, -1, [[-7.65, -0.4], [-0.1, 7.15]]], [back, 1, [[-5.65, 4.95]]]]) {
    volume(kit, r, 0, first, { all: { ...low, every: 0, bays: 1, window: "sash" }, front: { ...low, every: 0, bays: 0 }, back: { ...low, every: 0, bays: 3, window: "sash", ground: "door", door: 1 } });
    const q = [r[0] - 0.35, s < 0 ? r[1] - 0.35 : r[1], r[2] + 0.35, s < 0 ? r[3] : r[3] + 0.35], [y, z] = s < 0 ? [q[1], q[3] + 5] : [q[3], q[1] - 5];
    volume(kit, q, first, eave, { all: { ...upper, every: 0, bays: 1, window: "sash" }, [s < 0 ? "front" : "back"]: { ...upper, every: 0, bays: s < 0 ? 4 : 2, window: "pair" }, [s < 0 ? "back" : "front"]: null });
    for (const [x0, x1] of gables) {
      const a = s < 0 ? [x0, y] : [x1, y], b = s < 0 ? [x1, y] : [x0, y];
      kit.wall(a, b, 0.02, { ...upper, every: 0, bays: 0 }, { from: eave, foot: 0, gable: (x1 - x0) * 0.46 });
      kit.gable([x0, Math.min(y, z), x1, Math.max(y, z)], eave, (x1 - x0) * 0.46, { along: "v", over: 0.45, ends: s < 0 ? [0.55, 0] : [0, 0.55], trim });
      gableTimbers(kit, a, b, eave, (x1 - x0) * 0.46, { every: 0.9 });
      timbers(kit, a, b, 0, x1 - x0, first, first + 0.95, { every: 0.95, brace: false });
      timbers(kit, a, b, 0, x1 - x0, first + 0.95, eave, { every: (x1 - x0) / 2, brace: false });
      kit.fine(() => kit.finial([(x0 + x1) / 2, y], eave + (x1 - x0) * 0.46, 1.1, trim));
    }
  }
  for (const u of [-14.35, 13.65]) kit.fine(() => kit.finial([u, -0.15], eave + 5.4, 1.1, trim));
  kit.chimney([-2, 1.5], eave + 4, eave + 7.4, { wide: 1.4, deep: 0.8, skin: "brick/brick" });
  // The gabled porch, screened with posts, and the broad steps round it.
  const p = [-3.6, -17.5, 3.2, -14.7], hi = 3.1, mid = -0.2;
  kit.solid(...p);
  kit.walls(corners(p), 0.02, none);
  kit.flat(corners(p), 0.03, "deck/plank");
  kit.gable(p, hi, 1.9, { along: "v", over: 0.6, ends: [0.5, 0], trim });
  kit.plane([[p[0], p[1], hi], [p[2], p[1], hi], [mid, p[1], hi + 1.9]], "plain/cream");
  gableTimbers(kit, [p[0], p[1]], [p[2], p[1]], hi, 1.9, { every: 0.8 });
  for (const u of [p[0] + 0.15, p[0] + 1.9, p[2] - 1.9, p[2] - 0.15]) kit.post([u, p[1] + 0.15], 0, hi, 0.24, trim);
  kit.fine(() => {
    for (const [x0, x1] of [[p[0], p[0] + 1.9], [p[2] - 1.9, p[2]]]) kit.screen([x0, p[1] + 0.15, 0], [x1, p[1] + 0.15, 0], 1.1, "braces", trim);
    kit.bar(kit.onWall([front[0], front[1]], [front[2], front[1]]), 6.1, 8.1, 0, 2.6, 0.04, "plain/barn");
  });
  kit.steps([mid, p[1]], [0, -1], { wide: 7.6, skin: "plank" });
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
