// Homes at Pike and Terry on First Hill, and the buildings below them to Howell, as A. J. McDonald's photograph BF shows them.
//
// Measured in BF, whose camera is solved in seattle/fits/fit_pike_terry_1892.py: the walls, eaves,
// ridges, belts, windows, porches and chimneys of the sides toward the camera, the south and the
// west. Depths and the wings behind follow the Sanborn map of 1893. The north and east sides, the
// colours and the doors in the shade are guesses. In every frame u runs east and v north.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, opening, porch, sides } from "./church-parts.js";

const roof = "roof/shingle";
const box = (l, f, r, b, high, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, skin: roof, ...more });
const boards = (kit, trim, more) => kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards", ...more });

// A window with plain boards round it and a cap. x is its middle, y its sill.
const sash = (kit, a, b, x, y, w, h, trim, more) => {
  opening(kit, a, b, { x, y, w, h, trim, ring: 0.13, bars: [1, 2], ...more });
  kit.fine(() => kit.bar(kit.onWall(a, b), x - w / 2 - 0.22, x + w / 2 + 0.22, y + h + 0.13, y + h + 0.23, 0.17, "plain/" + trim));
};
// A sash with a border of small panes.
const bordered = (kit, a, b, x, y, w, h, trim) => {
  opening(kit, a, b, { x, y, w, h, trim, ring: 0.14, bars: [1, 2] });
  kit.fine(() => {
    const p = kit.onWall(a, b), t = "plain/" + trim, g = 0.17, bar = (x0, x1, y0, y1) => kit.bar(p, x0, x1, y0, y1, 0.05, t);
    const [l, r] = [x - w / 2, x + w / 2], n = Math.round(w / g), m = Math.round(h / g);
    for (const s of [l + g, r - g]) bar(s - 0.012, s + 0.012, y, y + h);
    for (const s of [y + g, y + h - g]) bar(l, r, s - 0.012, s + 0.012);
    for (let i = 1; i < n; i++) for (const s of [y, y + h - g]) bar(l + (i * w) / n - 0.012, l + (i * w) / n + 0.012, s, s + g);
    for (let i = 1; i < m; i++) for (const s of [l, r - g]) bar(s, s + g, y + (i * h) / m - 0.012, y + (i * h) / m + 0.012);
  });
};
// The boards over an arch between x0 and x1, whose sides end at `spring` and whose top is at `top`.
const spandrels = (kit, a, b, x0, x1, spring, top, high, skin) => {
  const p = kit.onWall(a, b), h = (x1 - x0) / 2, m = (x0 + x1) / 2, n = 6;
  for (const s of [-1, 1]) {
    const arc = Array.from({ length: n + 1 }, (_, i) => [m + s * h * Math.cos((i * Math.PI) / 2 / n), spring + (top - spring) * Math.sin((i * Math.PI) / 2 / n)]);
    const path = [[m + s * h, high], ...arc, [m, high]];
    for (const back of [false, true]) kit.plane((back === s > 0 ? path : [...path].reverse()).map(([x, y]) => p(x, y, back ? -0.12 : 0.02)), skin);
  }
};
// A board along a wall, all round.
const belt = (kit, walls, z, high, t, out = 0.07) => kit.fine(() => { for (const [a, b] of walls) kit.bar(kit.onWall(a, b), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), z, z + high, out, t); });
// A wall that goes on below the floor in the same boards, down to the ground.
const cellar = (kit, a, b, skin, top = -0.27) => {
  const low = Math.min(kit.ground(...a), kit.ground(...b), top - 0.2) - 0.3;
  kit.wall(a, b, top - low, skin, { from: low, foot: 0, relief: false });
};

// 1504 and 1506 Terry, one house of two halves. Each has a gable to the west, a porch in its outer
// corner under an arch and a steep stair. The floor lies 2 m above the street.
register("terry-double-house", (kit, record) => {
  const trim = record.trim ?? "buff", t = "plain/" + trim, H = 5.9, rise = 2, mid = 2.65, [l, r, s, m, n] = [-4.25, 4.25, -5.85, -0.15, 5.7];
  const upper = boards(kit, trim), lower = boards(kit, trim, { paint: "cream" }), planks = kit.facade({ on: "boards", paint: "cream", trim, bays: 0, foot: "boards" });
  const high = H - mid;
  kit.wall([l, s], [r, s], high, upper, { from: mid, foot: 0 });
  kit.wall([r, n], [l, n], high, upper, { from: mid, foot: 0 });
  for (const [f, b] of [[s, m], [m, n]]) {
    kit.wall([r, f], [r, b], high, upper, { from: mid, foot: 0, gable: rise });
    kit.wall([l, b], [l, f], high, upper, { from: mid, foot: 0, gable: rise });
    kit.gable([l, f, r, b], H, rise, { along: "u", over: 0.48, ends: [0.3, 0.3], skin: roof, trim });
  }
  // A short roof between the two ridges throws the rain out of the valley.
  for (const e of [-1, 1]) {
    const foot = [-0.5 + e * 2.7, m, H + 0.02], q = [[-0.5, -3, H + rise + 0.03], [-0.5, 2.8, H + rise + 0.03], foot];
    kit.plane(e > 0 ? [q[0], q[2], q[1]] : [q[0], q[1], q[2]], roof);
  }
  // Below, the outer corners toward the street are open.
  const c = 1.65, d = 1.55;
  kit.wall([l + c, s], [r, s], mid, lower, { foot: -0.27 });
  kit.wall([r, s], [r, n], mid, lower, { foot: -0.27 });
  kit.wall([r, n], [l + c, n], mid, lower, { foot: -0.27 });
  kit.wall([l, n - d], [l, s + d], mid, lower, { foot: -0.27 });
  kit.wall([l + c, s + d], [l + c, s], mid, lower, { foot: 0 });
  kit.wall([l, s + d], [l + c, s + d], mid, lower, { foot: 0 });
  kit.wall([l + c, n], [l + c, n - d], mid, lower, { foot: 0 });
  kit.wall([l + c, n - d], [l, n - d], mid, lower, { foot: 0 });
  for (const [f, b] of [[s, s + d], [n - d, n]]) {
    kit.plane([[l, f, 0], [l + c, f, 0], [l + c, b, 0], [l, b, 0]], "deck/plank");
    kit.plane([[l, b, mid], [l + c, b, mid], [l + c, f, mid], [l, f, mid]], "deck/white");
  }
  cellar(kit, [l, s], [l + c, s], planks); cellar(kit, [l + c, s], [r, s], lower);
  cellar(kit, [r, s], [r, n], lower); cellar(kit, [r, n], [l, n], lower); cellar(kit, [l, n], [l, s], planks);
  const [S, E, N, W] = sides(l, s, r, n);
  for (const [a, b, x0, x1] of [[...S, 0, c], [...N, r - l - c, r - l], [...W, n - s - d, n - s], [...W, 0, d]]) {
    const p = kit.onWall(a, b);
    spandrels(kit, a, b, x0 + 0.27, x1 - 0.27, 1.75, 2.42, mid, t);
    for (const x of [x0 + 0.13, x1 - 0.13]) kit.plane([p(x - 0.14, 0, 0.02), p(x + 0.14, 0, 0.02), p(x + 0.14, mid, 0.02), p(x - 0.14, mid, 0.02)], t);
    kit.fine(() => {
      for (const x of [x0 + 0.13, x1 - 0.13]) kit.bar(p, x - 0.13, x + 0.13, 0, mid, -0.12, t);
      if (a === S[0] || a === N[0]) kit.rail(p(x0 + 0.2, 0, -0.06).slice(0, 2), p(x1 - 0.2, 0, -0.06).slice(0, 2), 0.1, { high: 0.6, skin: trim, pattern: "rail" });
    });
  }
  belt(kit, [S, E, N, W], mid - 0.08, 0.16, t, 0.09);
  belt(kit, [S, E, N, W], -0.3, 0.2, t);
  sash(kit, ...S, 6.29, 0.62, 0.66, 1.9, trim); sash(kit, ...S, 6.29, 3.65, 0.66, 1.6, trim);
  sash(kit, ...S, 4.1, 3.12, 0.52, 0.86, trim, { bars: [3, 1] });
  opening(kit, ...S, { x: 6.29, y: -0.85, w: 0.6, h: 0.45, trim, ring: 0.08, bars: [2, 1] });
  for (const x of [2.85, 8.7]) for (const e of [-0.4, 0.4]) sash(kit, ...W, x, 3.8, 0.62, 1.95, trim, { hood: 0 }), x && sash(kit, ...W, x + (x < 5 ? 1.3 : -1.3) + e, 0.75, 0.6, 1.15, trim);
  for (const x of [1.6, 5.4, 9.9]) sash(kit, ...E, x, 3.6, 0.7, 1.7, trim);
  for (const x of [2.2, 5.9]) { sash(kit, ...N, x, 0.6, 0.7, 1.9, trim); sash(kit, ...N, x, 3.6, 0.7, 1.7, trim); }
  door(kit, [l, s + d], [l + c, s + d], { x: 0.85, w: 0.9, h: 2.05, light: 0.3, trim, paint: "brown" });
  door(kit, [l + c, n - d], [l, n - d], { x: 0.85, w: 0.9, h: 2.05, light: 0.3, trim, paint: "brown" });
  // The two stairs rise along the front, away from each other, each behind a wall of boards.
  for (const [v, w] of [[s + d - 0.2, 1], [n - d + 0.2, -1]]) {
    kit.steps([l - 0.42, v], [0, w], { wide: 0.78, top: 0, tread: 0.2, skin: "weathered", rails: "weathered" });
    kit.plane([[l - 0.82, v - w * 1.35, -0.06], [l - 0.03, v - w * 1.35, -0.06], [l - 0.03, v, -0.06], [l - 0.82, v, -0.06]].sort(() => 0), "deck/plank");
    kit.solid(l - 0.85, Math.min(v - w * 1.35, v + w * 2.6), l, Math.max(v - w * 1.35, v + w * 2.6));
    const g = Math.min(kit.ground(l - 0.84, v), -1) - 0.2;
    kit.wall(...(w > 0 ? [[l - 0.84, v], [l - 0.84, v - 1.35]] : [[l - 0.84, v + 1.35], [l - 0.84, v]]), 0.85 - g, kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0 }), { from: g, foot: 0, relief: false });
  }
  // A closet on posts behind each half.
  const shed = kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true });
  for (const [f, b] of [[-4.55, -1.6], [1.4, 4.35]]) {
    const q = r + 1.45;
    kit.wall([r, f], [q, f], 2.45, shed, { foot: 0, top: [[1.45, 2.45], [0, 3.35]] });
    kit.wall([q, f], [q, b], 2.45, shed, { foot: 0 });
    kit.wall([q, b], [r, b], 2.45, shed, { foot: 0, top: [[1.45, 3.35], [0, 2.45]] });
    kit.lean([r, f, q, b], 2.45, 3.35, { up: "left", over: 0.25, skin: roof, trim });
    kit.plane([[r, b, 0], [q, b, 0], [q, f, 0], [r, f, 0]], "deck/plank");
    for (const v of [f + 0.1, b - 0.1]) kit.post([q - 0.1, v], kit.ground(q, v) - 0.2, 0, 0.16, "weathered");
    kit.solid(r, f, q, b);
  }
  // Two brick chimneys with wide caps, one at each ridge.
  for (const [v, z] of [[-2.75, 9.2], [2.6, 9.35]]) {
    kit.chimney([0.75, v], H + 1, z, { wide: 0.5, deep: 0.5, skin: "brick/darkbrick" });
    kit.fine(() => kit.box([0.38, v - 0.37, z - 0.45], [1.12, v + 0.37, z - 0.1], "brick/darkbrick", { under: true }));
  }
});

// 1006 Pike. A steep hip, a square bay of two storeys under a gable, and a small porch with a gable
// of its own. The bay has large windows with a border of small panes.
register("pike-bay-house", (kit, record) => {
  const trim = record.trim ?? "tan", t = "plain/" + trim, M = [-3.9, -2.3, 3.9, 2.25], H = 6.9, rise = 2.37;
  const wall = boards(kit, trim, { storeys: 2, first: 3.4 });
  kit.body([
    box(...M, H, { storeys: 2, roof: "hip", rise, over: 0.52, trim }),
    box(-2.6, 2.25, 2.4, 9.6, 3.2, { roof: "gable", ridge: "in", rise: 1.7, over: 0.3, trim }),
    box(-3.8, 2.25, -2.6, 6, 3.3, { roof: "lean", up: "right", rise: 0.8, over: 0.2, trim }),
  ], { dress: () => wall });
  const [F, R, , L] = sides(...M);
  // The bay.
  const [a, b, f] = [-2.5, 0.02, -3.32], z = 6.3, up = 1.32, A = [a, f], B = [b, f];
  kit.wall(A, B, z, wall, { gable: up });
  kit.wall([a, -2.3], A, z, wall); kit.wall(B, [b, -2.3], z, wall);
  kit.gable([a, f, b, -1.5], z, up, { along: "v", over: 0.32, ends: [0.42, 0.1], skin: roof, trim });
  kit.solid(a, f, b, -2.3);
  const three = [[[a, -2.3], A], [A, B], [B, [b, -2.3]]];
  for (const y of [0.72, 2.98, 4.02]) belt(kit, three, y, 0.13, t, 0.1);
  belt(kit, [L, ...three, F, R], -0.1, 0.12, t, 0.08);
  bordered(kit, A, B, 1.24, 4.2, 1.12, 1.78, "brown"); bordered(kit, A, B, 1.24, 0.92, 1.05, 2, "brown");
  bordered(kit, ...F, 6.4, 4.25, 0.72, 1.92, trim);
  opening(kit, ...three[0], { x: 0.5, y: 0.95, w: 0.5, h: 1.95, trim, bars: [1, 2] }); opening(kit, ...three[0], { x: 0.5, y: 4.2, w: 0.5, h: 1.75, trim, bars: [1, 2] });
  sash(kit, ...L, 1.7, 4.2, 0.7, 1.75, trim); sash(kit, ...R, 1.4, 4.2, 0.7, 1.75, trim); sash(kit, ...R, 3.2, 1, 0.7, 1.8, trim);
  sash(kit, [-3.8, 6], [-3.8, 2.25], 1.1, 1, 0.5, 1.6, trim);
  sash(kit, [2.4, 2.25], [2.4, 9.6], 1.4, 0.95, 0.75, 1.6, trim); sash(kit, [2.4, 9.6], [-2.6, 9.6], 2.5, 0.95, 0.75, 1.6, trim);
  door(kit, ...F, { x: 6.3, y: 0.3, w: 0.95, h: 2.15, light: 0.4, trim, paint: "brown" });
  // The porch, with a row of spindles below its eave.
  const P = [1.4, -3.85, 3.28, -2.3], e = 3.32;
  kit.veranda(P, { deck: 0.3, eave: e - 0.3, rise: 0.78, trim, skin: roof, style: "queen", steps: "front", gap: 2.45, foot: "boards" });
  kit.plane([[1.82, -4.14, e + 0.05], [2.86, -4.14, e + 0.05], [2.34, -4.14, e + 0.88]], "clapboard/white");
  for (const s of [-1, 1]) kit.quad([2.34 + s * 0.62, -4.22, e - 0.02], [2.34 + s * 0.62, -3.3, e - 0.02], [2.34, -2.5, e + 0.95], [2.34, -4.22, e + 0.95], roof);
  kit.fine(() => {
    for (const s of [-1, 1]) kit.beam([2.34 + s * 0.62, -4.22, e - 0.02], [2.34, -4.22, e + 0.95], 0.06, 0.11, t, { ends: false });
    kit.screen([P[0], P[1] + 0.09, e - 0.62], [P[2], P[1] + 0.09, e - 0.62], 0.4, "spindles", trim);
  });
  // A side porch along the wing.
  kit.veranda([2.4, 5, 3.7, 9.6], { open: { right: true, front: true }, eave: 2.4, rise: 0.4, trim, steps: "front", foot: "boards" });
  kit.chimney([0.6, 1.1], H + 1, H + rise + 0.9, { wide: 0.5, deep: 0.5, skin: "brick/brick" });
});

// 1012 Pike, behind the fir. A long hip with a vent under a gablet, a corner bay with a steep gable, a
// lower gable to the east, an eyebrow in the roof, and a porch of two storeys with an arch upstairs.
register("pike-gables", (kit, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "brown", t = "plain/" + trim, H = 6.75, rise = 2.3;
  const M = [-4, -3.7, 2.4, 3.6], wall = boards(kit, trim, { storeys: 2, first: 2.85, paint });
  kit.body([
    box(...M, H, { storeys: 2, roof: "hip", rise, over: 0.42, trim }),
    box(2.4, -3.5, 3.5, 3.6, 6.15, { storeys: 2, first: 2.85, roof: "none", ridge: "across", rise: 2.2, trim }),
    box(-1, 3.6, 3.5, 11.3, 3, { roof: "gable", ridge: "in", rise: 1.7, over: 0.3, trim }),
  ], { dress: () => wall });
  kit.gable([0.4, -3.5, 3.5, 3.6], 6.15, 2.2, { along: "u", over: 0.4, ends: [0, 0.3], skin: roof, trim });
  const [F, , , L] = sides(...M), top = H + rise;
  // The vent: a dark triangle on the ridge.
  const v = -1.2, w = 1.05, g = top - 0.62;
  kit.plane([[-1.05 - w, v, g], [-1.05 + w, v, g], [-1.05, v, g + 1.2]], "boards/black");
  for (const s of [-1, 1]) {
    kit.quad([-1.05 + s * (w + 0.1), v - 0.2, g - 0.1], [-1.05 + s * (w + 0.1), 1.6, g - 0.1], [-1.05, 1.6, g + 1.22], [-1.05, v - 0.2, g + 1.22], roof);
    kit.fine(() => { kit.beam([-1.05 + s * (w + 0.1), v - 0.2, g - 0.1], [-1.05, v - 0.2, g + 1.22], 0.07, 0.14, t, { ends: false }); kit.beam([-1.05 + s * (w - 0.18), v - 0.03, g + 0.06], [-1.05, v - 0.03, g + 1.02], 0.05, 0.14, "plain/" + paint, { ends: false }); });
  }
  kit.fine(() => { kit.box([-1.05 - w, v - 0.06, g - 0.1], [-1.05 + w, v, g + 0.05], t); kit.finial([-1.05, v - 0.2], g + 1.2, 0.7, trim); });
  // The bay at the corner, square to neither street.
  kit.at({ at: [-3.75, -3.35], turn: -45 }, () => {
    const h = 1.15, z = 7.3, up = 1.95;
    kit.wall([-h, -1.1], [h, -1.1], z, wall, { gable: up }); kit.wall([-h, 0.6], [-h, -1.1], z, wall); kit.wall([h, -1.1], [h, 0.6], z, wall);
    kit.gable([-h, -1.1, h, 2.2], z, up, { along: "v", over: 0.25, ends: [0.3, 0], skin: roof, trim });
    kit.solid(-h, -1.1, h, 0.6);
    for (const y of [0.8, 3.75]) opening(kit, [-h, -1.1], [h, -1.1], { x: h, y, w: 1, h: 1.75, trim, bars: [2, 2] });
    belt(kit, [[[-h, 0.4], [-h, -1.1]], [[-h, -1.1], [h, -1.1]], [[h, -1.1], [h, 0.4]]], 2.8, 0.16, t, 0.09);
  });
  // The eyebrow.
  const y0 = -2.35, r0 = H + ((y0 + 3.7) * rise) / 3.2, n = 8, arc = Array.from({ length: n + 1 }, (_, i) => [-0.75 - 0.95 * Math.cos((i * Math.PI) / n), 0.36 * Math.sin((i * Math.PI) / n) ** 1.5]);
  kit.plane(arc.map(([u, z]) => [u, y0, r0 + 0.02 + z]).reverse().reverse(), "plain/black");
  for (let i = 1; i <= n; i++) { const [p, q] = [arc[i - 1], arc[i]]; kit.quad([p[0], y0 - 0.12, r0 + p[1]], [q[0], y0 - 0.12, r0 + q[1]], [q[0], y0 + 0.75, r0 + 0.55], [p[0], y0 + 0.75, r0 + 0.55], roof); }
  // The porch.
  const P = [-0.7, -5.1, 1.3, -3.7], up = 2.85, eave = 6.05, front = [[P[0], P[1]], [P[2], P[1]]], x = 0.3;
  kit.solid(...P);
  kit.plane([[P[0], P[1], 0], [P[2], P[1], 0], [P[2], P[3], 0], [P[0], P[3], 0]], "deck/plank");
  kit.plane([[P[0], P[3], up - 0.1], [P[2], P[3], up - 0.1], [P[2], P[1], up - 0.1], [P[0], P[1], up - 0.1]], "deck/white");
  const panel = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true });
  const ring = [[[P[0], P[3]], [P[0], P[1]]], front, [[P[2], P[1]], [P[2], P[3]]]];
  for (const [a, b] of ring) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    kit.wall(a, b, 1.08, panel, { from: up - 0.1, foot: 0 });
    spandrels(kit, a, b, 0.16, l - 0.16, 4.6, 5.35, eave, "clapboard/" + paint);
    for (const s of [0.08, l - 0.08]) kit.plane([p(s - 0.09, 0, 0.01), p(s + 0.09, 0, 0.01), p(s + 0.09, eave, 0.01), p(s - 0.09, eave, 0.01)], t);
    kit.fine(() => {
      for (const s of [0.08, l - 0.08]) kit.bar(p, s - 0.08, s + 0.08, 0, eave, -0.12, t);
      kit.bar(p, 0, l, up + 0.98, up + 1.1, 0.08, t); kit.bar(p, 0, l, up - 0.2, up - 0.05, 0.08, t); kit.bar(p, 0, l, eave - 0.3, eave - 0.16, 0.07, t);
      kit.screen(p(0.1, up - 0.6, 0), p(l - 0.1, up - 0.6, 0), 0.4, "spindles", trim);
    });
    kit.wall(a, b, 0.02, kit.facade({ on: "boards", paint: trim, trim, bays: 0, foot: "boards" }), { from: -0.03, foot: Math.min(-0.1, kit.ground(...a), kit.ground(...b)) - 0.2 });
  }
  // The gable of the porch, with shingles and a carved panel.
  kit.plane([[P[0], P[1] - 0.02, eave - 0.1], [P[2], P[1] - 0.02, eave - 0.1], [x, P[1] - 0.02, eave + 1.05]], "shingles/" + paint);
  kit.gable([P[0], P[1], P[2], -2.4], eave, 1.13, { along: "v", over: 0.36, ends: [0.4, 0], skin: roof, trim });
  kit.fine(() => kit.plane([[x - 0.42, P[1] - 0.07, eave + 0.38], [x + 0.42, P[1] - 0.07, eave + 0.38], [x, P[1] - 0.07, eave + 0.86]], t));
  kit.steps([x, P[1]], [0, -1], { wide: 1.3, top: 0, skin: "weathered" });
  door(kit, ...F, { x: 4.3, w: 0.95, h: 2.1, light: 0.35, trim, paint: "brown" }); door(kit, ...F, { x: 4.3, y: up, w: 0.85, h: 2.05, light: 0.2, trim, paint: "brown" });
  // The part to the east of the porch has bands of dark boards and a wide window low down.
  const G = [[2.4, -3.5], [3.5, -3.5]], Q = [[3.5, -3.5], [3.5, 3.6]];
  for (const y of [1.5, 2.75, 3.78]) belt(kit, [[[1.3, -3.7], [2.4, -3.7]], G, Q], y, 0.14, t, 0.08);
  opening(kit, ...G, { x: 0.55, y: 1.66, w: 0.66, h: 1, trim, ring: 0.09, bars: [1, 1] });
  opening(kit, ...F, { x: 5.85, y: 1.66, w: 0.7, h: 1, trim, ring: 0.09, bars: [1, 1] });
  sash(kit, ...F, 1.9, 0.7, 0.8, 1.7, trim); sash(kit, ...F, 1.9, 3.8, 0.8, 1.7, trim);
  for (const s of [1.5, 5.2]) sash(kit, ...L, s, 3.8, 0.75, 1.75, trim); sash(kit, ...L, 1.5, 0.7, 0.75, 1.8, trim);
  for (const s of [1.8, 5.2]) sash(kit, ...Q, s, 4, 0.75, 1.6, trim); sash(kit, ...Q, 3.6, 0.6, 0.75, 1.6, trim);
  sash(kit, [-1, 11.3], [-1, 3.6], 3, 0.8, 0.75, 1.6, trim);
  kit.chimney([-3, 1.05], H + 0.5, 9.45, { wide: 0.5, deep: 0.5, skin: "brick/darkbrick" });
  kit.fine(() => kit.box([-3.4, 0.65, 8.95], [-2.6, 1.45, 9.25], "brick/darkbrick", { under: true }));
});

// 1011 Pike from behind, the large house on the right. Pike lies on its far side, so the camera looks at
// the back. A cross wing with a gable to the west, a long front wing with a low roof, a porch round
// three sides of it, and a kitchen under a lean-to.
register("pike-porch-house", (kit, record) => {
  const trim = record.trim ?? "weathered", t = "plain/" + trim, M = [-4.45, -1.65, 4.2, 1.65], H = 6.3, rise = 1.09;
  const wall = boards(kit, trim, { storeys: 2, first: 3.3 });
  kit.body([
    box(...M, H, { storeys: 2, roof: "gable", ridge: "across", rise, over: 0.38, trim }),
    box(-3.35, 1.65, 3.25, 10.6, 6.06, { storeys: 2, first: 3.3, roof: "gable", ridge: "in", rise: 1.05, over: 0.45, trim }),
    box(-2.45, -4.35, 3.65, -1.65, 2.72, { roof: "lean", up: "back", rise: 0.85, over: 0.25, trim }),
  ], { dress: () => wall });
  const [S, E, , W] = sides(...M), G = [[-3.35, 10.6], [-3.35, 1.65]], K = [[3.25, 1.65], [3.25, 10.6]], N = [[3.25, 10.6], [-3.35, 10.6]];
  const o = { bars: [2, 2] }, lace = { bars: [2, 2], lit: 0.6 };
  sash(kit, ...S, 1.4, 3.62, 0.76, 1.74, trim, lace); sash(kit, ...S, 7.22, 3.75, 0.72, 1.68, trim, lace); sash(kit, ...S, 1.42, 0.25, 0.8, 1.72, trim, o);
  sash(kit, ...W, 1.5, 3.62, 0.74, 1.72, trim, o); sash(kit, ...W, 1.5, 0.25, 0.74, 1.72, trim, o);
  for (const [x, w] of [[2.2, 0.74], [5.72, 0.74]]) sash(kit, ...G, x, 3.55, w, 1.75, trim, o);
  opening(kit, ...G, { x: 2.35, y: 0.55, w: 0.95, h: 1.95, trim, bars: [2, 2] });
  door(kit, ...G, { x: 6, w: 1.1, h: 2.1, light: 0.4, trim, paint: "brown" });
  for (const x of [1.5, 5.1]) sash(kit, ...N, x, 3.55, 0.76, 1.75, trim, o);
  sash(kit, ...N, 1.6, 0.5, 0.95, 1.9, trim, o); door(kit, ...N, { x: 4.8, w: 1, h: 2.1, light: 0.4, trim, paint: "brown" });
  for (const x of [2.4, 6.6]) { sash(kit, ...K, x, 3.55, 0.74, 1.75, trim, o); sash(kit, ...K, x, 0.5, 0.74, 1.8, trim, o); }
  sash(kit, ...E, 1.65, 3.6, 0.74, 1.74, trim, o);
  sash(kit, [-2.45, -1.65], [-2.45, -4.35], 1.05, 0.85, 0.6, 1.3, trim, o);
  // The door of the kitchen stands open.
  const B = [[-2.45, -4.35], [3.65, -4.35]], p = kit.onWall(...B);
  kit.plane([p(2.56, 0.7, 0.03), p(3.64, 0.7, 0.03), p(3.64, 2.32, 0.03), p(2.56, 2.32, 0.03)], "plain/black");
  kit.fine(() => { for (const x of [2.5, 3.7]) kit.bar(p, x - 0.07, x + 0.07, 0.6, 2.4, 0.06, t); kit.bar(p, 2.43, 3.77, 2.32, 2.46, 0.07, t); });
  // The porch, with a small gable over the way in from the west.
  const outer = [[4.95, 1.65], [4.95, 11.9], [-5.05, 11.9], [-5.05, 1.65]], inner = [[3.25, 1.65], [3.25, 10.6], [-3.35, 10.6], [-3.35, 1.65]];
  porch(kit, outer, inner, { eave: 2.32, rise: 1.15, trim, skin: roof, every: 3.6, frieze: null, foot: "boards", ways: [[2, 0.52, 1.7]], over: 0.4 });
  const v = 7.1, z = 2.32, u = -5.46;
  kit.plane([[u, v + 0.75, z], [u, v - 0.75, z], [u, v, z + 0.68]], "clapboard/white");
  for (const s of [-1, 1]) kit.quad([u - 0.06, v + s * 0.85, z - 0.06], [-4.9, v + s * 0.85, z - 0.06], [-4.1, v, z + 0.72], [u - 0.06, v, z + 0.72], roof);
  kit.fine(() => { for (const s of [-1, 1]) kit.beam([u - 0.06, v + s * 0.85, z - 0.06], [u - 0.06, v, z + 0.72], 0.06, 0.11, t, { ends: false }); });
  kit.chimney([-2, 8.75], 6, 7.85, { wide: 0.6, deep: 0.6, skin: "brick/brick" });
  kit.fine(() => kit.box([-2.4, 8.35, 7.35], [-1.6, 9.15, 7.65], "brick/brick", { under: true }));
  kit.chimney([0.3, 0], 6.9, 8.28, { wide: 0.62, deep: 0.62, skin: "brick/brick" });
  kit.fine(() => kit.box([-0.14, -0.44, 7.85], [0.74, 0.44, 8.1], "brick/brick", { under: true }));
});

// 1526 Boren, the pale house on the slope at the right edge. A gable to the west with a window under the
// ridge, a porch with arches round the corner, and a shed at the back.
register("boren-slope-house", (kit, record) => {
  const trim = record.trim ?? "tan", t = "plain/" + trim, M = [-4.75, -3.35, 4.95, 3.35], H = 4.02, rise = 2.1;
  const wall = kit.facade({ on: "boards", paint: "white", trim, bays: 0, corners: true, foot: "boards" });
  kit.body([
    box(...M, H, { storeys: 1, roof: "gable", ridge: "across", rise, over: 0.4, trim }),
    box(4.95, -2.4, 8.3, 3.35, 2.75, { roof: "lean", up: "left", rise: 1, over: 0.2, trim }),
  ], { dress: () => wall });
  const [S, , N, W] = sides(...M);
  for (const x of [6.8, 7.8]) opening(kit, ...S, { x, y: 0.85, w: 0.82, h: 2.25, trim, ring: 0.13, bars: [1, 2], lit: 0.5 });
  kit.fine(() => kit.bar(kit.onWall(...S), 6.15, 8.45, 3.2, 3.4, 0.16, t));
  opening(kit, ...W, { x: 3.4, y: 3.45, w: 0.72, h: 1.7, trim, bars: [1, 2] });
  opening(kit, ...W, { x: 2.3, y: 0.7, w: 0.8, h: 1.9, trim, bars: [1, 2] }); door(kit, ...W, { x: 4.2, w: 0.95, h: 2.1, light: 0.35, trim, paint: "brown" });
  for (const x of [2, 7]) opening(kit, ...N, { x, y: 0.8, w: 0.8, h: 1.8, trim, bars: [1, 2] });
  const outer = [[-1.6, 3.35], [-1.6, 5], [-6.4, 5], [-6.4, -3.35], [-4.75, -3.35]], inner = [[-1.6, 3.35], [-1.6, 3.35], [-4.75, 3.35], [-4.75, -3.35], [-4.75, -3.35]];
  porch(kit, outer, inner, { eave: 2.9, rise: 0.5, trim: "cream", skin: roof, foot: "boards", every: 1.6, over: 0.25, frieze: null, brackets: false, arches: true, ways: [[2, 0.74, 1.35]] });
  // Boards close the south end of the porch up to the arch, and the rail beside the stair.
  kit.wall([-6.4, -3.4], [-4.75, -3.4], 0.95, kit.facade({ on: "boards", paint: "white", trim: "cream", bays: 0 }), { foot: 0 });
  kit.wall([-6.45, -1.95], [-6.45, -3.35], 0.95, kit.facade({ on: "boards", paint: "white", trim: "cream", bays: 0 }), { foot: 0 });
});

// A row of posts under a house that stands clear of the ground, along each wall in the list.
const stilts = (kit, walls, z, every, skin = "weathered") => {
  for (const [a, b] of walls) {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / every));
    for (let i = 0; i <= n; i++) {
      const p = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n], g = kit.ground(...p);
      if (g < z - 0.15) kit.post(p, g - 0.2, z, 0.2, skin);
    }
  }
};

// The hipped house on Boren below Pike. Two hips, the front one higher, and a bay on the upper floor
// toward the west. The ground falls to the north, so the lower floor shows on that side only.
register("boren-hip-house", (kit, record) => {
  const trim = record.trim ?? "weathered", t = "plain/" + trim, M = [-4.45, -3, 4.35, 3], R = [-3.05, -10.6, 4.2, -3], up = 2.8;
  const wall = boards(kit, trim, { storeys: 2, first: up });
  kit.body([
    box(...M, 5.81, { storeys: 2, roof: "hip", rise: 2.25, over: 0.5, trim }),
    box(...R, 5.05, { storeys: 2, roof: "hip", rise: 2.3, over: 0.45, trim }),
    box(-3.15, -14.1, 5.55, -10.6, 1.9, { roof: "lean", up: "back", rise: 0.7, over: 0.2, trim }),
  ], { dress: () => wall });
  const [S, , N, W] = sides(...M), w = [[R[0], R[3]], [R[0], R[1]]], s = [[R[0], R[1]], [R[2], R[1]]];
  sash(kit, ...w, 1.75, 3.35, 0.72, 1.3, trim); sash(kit, ...w, 5.15, 2.95, 0.85, 1.6, trim);
  opening(kit, ...s, { x: 1.82, y: 4.25, w: 0.7, h: 0.5, trim, ring: 0.1, bars: [2, 1] });
  for (const x of [1.8, 6.9]) { sash(kit, ...N, x, 3.4, 0.75, 1.6, trim); sash(kit, ...N, x, 0.6, 0.75, 1.6, trim); }
  door(kit, [M[2], M[1]], [M[2], M[3]], { x: 3, w: 0.95, h: 2.1, light: 0.35, trim, paint: "brown" });
  sash(kit, [M[2], M[1]], [M[2], M[3]], 1.2, 3.4, 0.75, 1.6, trim);
  // The bay hangs on the wall, under a roof of its own.
  const [f, b, o, z0, z1] = [-1.45, 1.5, -5.45, 2.4, 5.0], B = [[[M[0], b], [o, b - 0.6]], [[o, b - 0.6], [o, f + 0.6]], [[o, f + 0.6], [M[0], f]]];
  for (const [a, c] of B) kit.wall(a, c, z1 - z0, wall, { from: z0, foot: 0 });
  kit.plane([[M[0], f, z0], [o, f + 0.6, z0], [o, b - 0.6, z0], [M[0], b, z0]].reverse(), t);
  const e = 0.25, q = [[M[0], b + e], [o - e, b - 0.6 + e / 2], [o - e, f + 0.6 - e / 2], [M[0], f - e]], hi = [[M[0], b - 0.5, z1 + 0.65], [M[0], f + 0.5, z1 + 0.65]];
  kit.plane([[...q[0], z1], [...q[1], z1], hi[0]], roof); kit.plane([[...q[1], z1], [...q[2], z1], hi[1], hi[0]], roof); kit.plane([[...q[2], z1], [...q[3], z1], hi[1]], roof);
  for (const x of [0.45, 1.3]) sash(kit, ...B[1], x, 3.1, 0.62, 1.55, trim);
  for (const i of [0, 2]) opening(kit, ...B[i], { x: 0.58, y: 3.1, w: 0.5, h: 1.55, trim, bars: [1, 2] });
  // A low porch in the corner behind the bay.
  kit.veranda([-4.7, -7.1, R[0], -3], { open: { left: true, front: true }, eave: 1.9, rise: 0.4, trim, steps: "left", foot: "boards", rails: false });
  sash(kit, ...W, 5.1, 0.6, 0.7, 1.4, trim); sash(kit, ...S, 0.7, 3.3, 0.6, 1.3, trim, { hood: 0 });
});

// The tenements at 1012 and 1014 Pine: one row of rooms under a wide hip, a narrow porch along the front
// with a stair at its end, and nothing below but posts and shade.
register("pine-tenements", (kit, record) => {
  const trim = record.trim ?? "weathered", M = [-6.15, -4.05, 6.05, 4.05], H = 3.35, wall = boards(kit, trim), [S, E, N, W] = sides(...M);
  for (const e of [S, E, N, W]) kit.wall(...e, H, wall, { foot: -0.35 });
  kit.hip(M, H, 3, { over: 0.55, skin: roof, trim });
  kit.solid(...M);
  kit.plane([[M[0], M[3], -0.35], [M[2], M[3], -0.35], [M[2], M[1], -0.35], [M[0], M[1], -0.35]], "deck/plank");
  stilts(kit, [S, E, N, W, [[0, M[1]], [0, M[3]]]], -0.35, 2.4);
  // Boards close the east end and the back below the floor.
  cellar(kit, ...E, kit.facade({ on: "boards", paint: "white", trim, bays: 0 }), -0.3);
  cellar(kit, ...N, kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0 }), -0.3);
  for (const x of [2.1, 6, 10]) sash(kit, ...S, x, 0.75, 0.98, 1.85, trim);
  for (const x of [3.2, 7.4]) door(kit, ...S, { x, w: 0.95, h: 2.45, light: 0.35, trim, paint: "brown" });
  for (const x of [0.9, 4.8]) sash(kit, ...W, x, 0.75, 0.9, 1.75, trim);
  for (const x of [2, 4.6, 7.6, 10.2]) sash(kit, ...N, x, 0.75, 0.9, 1.7, trim);
  for (const x of [2, 6]) sash(kit, ...E, x, 0.75, 0.9, 1.7, trim);
  // The porch.
  const P = [-5.3, -5.6, 1.2, M[1]];
  kit.solid(...P);
  kit.quad([P[0], P[1], -0.06], [P[2], P[1], -0.06], [P[2], P[3], -0.06], [P[0], P[3], -0.06], "deck/plank");
  kit.wall([P[0], P[1]], [P[2], P[1]], 0.3, kit.facade({ on: "boards", paint: "cream", trim: "cream", bays: 0 }), { from: -0.36, foot: 0 });
  stilts(kit, [[[P[0], P[1]], [P[2], P[1]]]], -0.3, 2.2);
  kit.fine(() => { kit.rail([P[0], P[1]], [0, P[1]], 0, { high: 0.9, skin: "cream" }); kit.rail([P[0], P[3]], [P[0], P[1]], 0, { high: 0.9, skin: "cream" }); });
  kit.steps([1.2, -4.85], [1, 0], { wide: 1.2, top: -0.06, skin: "weathered", rails: "weathered" });
  // The rooms behind.
  kit.body([box(-7.4, 4.05, -3, 10.5, 2.7, { roof: "lean", up: "front", rise: 0.5, over: 0.2, trim })], { dress: () => wall });
});

// 1022 Pine at the corner of Boren. A white gable with a panel of boards in its peak, a finial, and a
// porch on each side.
register("pine-gable-house", (kit, record) => {
  const trim = record.trim ?? "buff", t = "plain/" + trim, M = [-2.55, -4.25, 2.5, 4.6], H = 4.9, rise = 2.85, wall = boards(kit, trim, { storeys: 2, first: 2.95 });
  kit.body([
    box(...M, H, { storeys: 2, roof: "gable", ridge: "in", rise, over: 0.45, trim }),
    box(-3.5, 4.6, 2, 8, 2.5, { roof: "lean", up: "front", rise: 0.7, over: 0.2, trim }),
  ], { dress: () => wall });
  const [S, E, N, W] = sides(...M);
  for (const x of [2.0, 3.05]) sash(kit, ...S, x, 4.85, 0.74, 0.88, trim, { hood: 0 });
  sash(kit, ...S, 1.38, 0.8, 0.95, 1.9, trim); opening(kit, ...S, { x: 2.1, y: 2.3, w: 0.28, h: 0.45, trim, ring: 0.06, bars: [1, 1] });
  door(kit, ...E, { x: 0.9, w: 0.9, h: 2.1, light: 0.35, trim, paint: "brown" }); door(kit, ...W, { x: 6, w: 0.9, h: 2.1, light: 0.35, trim, paint: "brown" });
  sash(kit, ...W, 7.3, 0.7, 0.65, 2.0, trim); sash(kit, ...W, 3, 0.7, 0.75, 1.8, trim);
  for (const x of [4, 7]) sash(kit, ...E, x, 0.7, 0.75, 1.8, trim); sash(kit, ...N, 1.6, 4.6, 0.7, 1.2, trim);
  // The panel in the peak stands out over the edge of the roof.
  const v = M[1] - 0.44, m = (M[0] + M[2]) / 2, y = H + rise - 0.95;
  kit.plane([[m - 0.85, v, y], [m + 0.85, v, y], [m, v, y + 0.98]], "boards/white");
  kit.fine(() => { kit.box([m - 0.9, v - 0.05, y - 0.16], [m + 0.9, v + 0.05, y], t); kit.finial([m, v], H + rise, 0.75, trim); });
  kit.veranda([M[2], M[1] - 0.2, M[2] + 1.35, -1.6], { open: { front: true, right: true }, eave: 2.75, rise: 0.45, trim, steps: "right", foot: "boards" });
  kit.veranda([M[0] - 1.65, M[1] + 0.9, M[0], M[3]], { open: { front: true, left: true }, eave: 2.3, rise: 0.5, trim, steps: "left", foot: "boards" });
});

// The stable on Olive that looks like a large white barn. A high nave with its gable to the south, and one
// roof that runs down round its south and west sides over low rooms. It stands clear of the ground.
register("olive-stable", (kit, record) => {
  const trim = record.trim ?? "weathered", white = boards(kit, trim, { foot: undefined }), [l, f, r, b] = [-8.45, -12.1, 8.45, 12.1], n = [-2.2, -5.6], e = 3.4, H = 7.0, rise = 4.0, mid = (n[0] + r) / 2;
  kit.wall([l, f], [r, f], e, white, { foot: -0.3 }); kit.wall([l, b], [l, f], e, white, { foot: -0.3 });
  kit.wall([r, f], [r, n[1]], e, white, { foot: -0.3, top: [[n[1] - f, H], [0, e]] });
  kit.wall([r, n[1]], [r, b], H, white, { foot: -0.3 });
  kit.wall([r, b], [n[0], b], H, white, { foot: -0.3, gable: rise });
  kit.wall([n[0], b], [l, b], e, white, { foot: -0.3, top: [[n[0] - l, e], [0, H]] });
  kit.plane([[n[0], n[1], H], [r, n[1], H], [mid, n[1], H + rise]], "clapboard/white");
  kit.gable([n[0], n[1], r, b], H, rise, { along: "v", over: 0.45, ends: [0.55, 0.4], skin: roof, trim });
  // The low roof, with its hip at the corner.
  const o = 0.5, d = ((H - e) / (n[1] - f)) * o, z = e - d;
  kit.plane([[l - o, f - o, z], [r + 0.3, f - o, z], [r + 0.3, n[1], H], [n[0], n[1], H]], roof);
  kit.plane([[l - o, b + 0.3, z], [l - o, f - o, z], [n[0], n[1], H], [n[0], b + 0.3, H]], roof);
  kit.fine(() => { kit.box([l - o, f - o - 0.04, z - 0.2], [r + 0.3, f - o + 0.04, z], "plain/" + trim); kit.box([l - o - 0.04, f - o, z - 0.2], [l - o + 0.04, b + 0.3, z], "plain/" + trim); });
  kit.solid(l, f, r, b);
  kit.plane([[l, b, -0.3], [r, b, -0.3], [r, f, -0.3], [l, f, -0.3]], "deck/plank");
  stilts(kit, [[[l, f], [r, f]], [[l, b], [l, f]], [[r, f], [r, b]], [[0, f], [0, b]]], -0.3, 1.6);
  sash(kit, [l, f], [r, f], 3.8, 1.55, 0.7, 1.5, trim);
  // The great door slides on the wall.
  const p = kit.onWall([l, f], [r, f]);
  kit.plane([p(8.6, 0.05, 0.07), p(12, 0.05, 0.07), p(12, 3.1, 0.07), p(8.6, 3.1, 0.07)], "boards/cream");
  kit.fine(() => { for (const x of [8.6, 10.3, 12]) kit.bar(p, x - 0.05, x + 0.05, 0.05, 3.1, 0.11, "plain/" + trim); });
  for (const x of [3, 9]) opening(kit, [r, n[1]], [r, b], { x, y: 1.4, w: 0.8, h: 1.1, trim, bars: [2, 2] });
});

// The store on Howell at Boren. A front higher than the roof behind it, five windows above, two awnings.
register("howell-stores", (kit, record) => {
  const trim = record.trim ?? "weathered", M = [-6.12, -6.85, 6.12, 6.85], H = 7, first = 4.0, [S, E, N, W] = sides(...M);
  const plain = boards(kit, trim, { storeys: 2, first });
  kit.wall(...S, first, kit.facade({ on: "clapboard", paint: "white", trim, storeys: 1, first, bays: 2, ground: "shop", corners: true, foot: "boards" }));
  kit.wall(...S, H + 0.45 - first, plain, { from: first, foot: 0 });
  for (const e of [E, N, W]) kit.wall(...e, H, plain);
  kit.lean(M, H - 0.35, H, { up: "front", over: 0.05, skin: "tarroof/tar", trim });
  kit.cornice([S[0], S[1]], H + 0.45, { high: 0.45, out: 0.4, skin: trim, style: "plain", closed: false });
  kit.solid(...M);
  for (const x of [0.9, 5.3, 7.4, 11]) sash(kit, ...S, x, 4.75, 0.75, 1.9, trim);
  for (const x of [1.6, 5.6, 8.6, 11.8]) sash(kit, ...W, x, 4.7, 0.7, 1.85, trim);
  for (const x of [2, 5.4, 9, 12]) { sash(kit, ...E, x, 4.7, 0.75, 1.8, trim); if (x > 5) sash(kit, ...E, x, 0.9, 0.8, 1.8, trim); }
  const p = kit.onWall(...S);
  for (const [a, b] of [[0.1, 6], [6.2, 12.1]]) kit.plane([p(a, 2.35, 1.9), p(b, 2.35, 1.9), p(b, 4.1, 0.05), p(a, 4.1, 0.05)], "boards/white");
  kit.veranda([M[0], M[3], M[2], M[3] + 1.6], { open: { back: true, left: true, right: true }, storeys: 2, eave: 2.6, rise: 0.4, trim, steps: "back", foot: "boards" });
});
