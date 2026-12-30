// The houses between Seneca and Madison, Fourth and Sixth, that lie at the foot of the
// University in the view from its cupola of about 1887 (photograph IN).
//
// Measured in IN, whose camera is solved with these houses in seattle/fits/fit_union_and_cupola.py:
// the walls, eaves, ridges, chimneys and porches, and the windows and doors of the sides that
// look north and west. The plans are those of the Sanborn map of 1888. U, of 1884, shows the
// backs of three of the roofs. Guessed: the south and east sides, whatever trees or other houses
// hide, and the colours, for which the picture has only light and dark.
// See docs/research/central-school-views.md.
//
// Everything here is written in the metres of the scene, x along Madison and y up toward Pike,
// and in elevations, as in below-the-school.js.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening, sides } from "./church-parts.js";

const SHINGLE = "roof/shingle", BOARDS = "boards/weathered";

// A window in a north wall at y: its middle, sill, head and width.
const north = ({ kit, X, Y, Z, trim }, y, x, sill, head, w = 0.85, more) =>
  opening(kit, [X(x + 3), Y(y)], [X(x - 3), Y(y)], { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more });

// A roof plane through points of the scene, and a board along its edge.
const plane = ({ kit, X, Y, Z }, list, skin = SHINGLE) => kit.plane(list.map(([x, y, z]) => [X(x), Y(y), Z(z)]), skin);
const edge = ({ kit, X, Y, Z, trim }, list, deep = 0.2, skin = "plain/" + trim) => kit.fine(() => {
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]].map(([x, y, z]) => [X(x), Y(y), Z(z) - deep / 2 + 0.02]);
    kit.beam(a, b, 0.08, deep, skin);
  }
});

// A board under the eave, all round.
const frieze = ({ kit, X, Y, Z }, [x0, y0, x1, y1], low, high, skin) => kit.fine(() => {
  for (const [a, b] of sides(X(x0), Y(y0), X(x1), Y(y1))) kit.bar(kit.onWall(a, b), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), Z(low), Z(high), 0.05, skin, { ends: false });
});

// Sawn brackets that make a flat arch between posts. list holds the posts, [x, y], in a row.
const arches = ({ kit, X, Y, Z, trim }, list, z, [drop, reach]) => kit.fine(() => {
  const t = "plain/" + trim, m = 5, w = (i) => [1 - Math.cos((i * Math.PI) / 2 / m), 1 - Math.sin((i * Math.PI) / 2 / m)];
  const bow = (p, dx, dy, r) => {
    const curve = Array.from({ length: m }, (_, i) => [w(i + 1)[0] * r, z - w(i + 1)[1] * drop]);
    const path = [[0, z - drop], ...curve, [0, z]].map(([u, h]) => [X(p[0]) + dx * u, Y(p[1]) + dy * u, Z(h)]);
    for (const face of [path, [...path].reverse()]) kit.plane(face, t);
  };
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], r = Math.min(reach, l / 2);
    bow(a, d[0], d[1], r);
    bow(b, -d[0], -d[1], r);
    kit.beam([X(a[0]), Y(a[1]), Z(z) + 0.06], [X(b[0]), Y(b[1]), Z(z) + 0.06], 0.1, 0.14, t, { ends: false });
  }
});

// 417 Seneca, on the corner of the alley. One and a half storeys with a steep gable to the
// street, a porch along the front, a smaller gable over the bay on the alley, and two low
// parts behind.
register("seneca-417", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, bare, guess, part, west, lean, deck, posts, stack } = t;
  const [w, e, s, n] = [36.28, 44.21, -63.84, -54.43], eave = 7.43, ridge = 11.58, mid = (w + e) / 2, o = 0.4, k = (ridge - eave) / (mid - w), low = eave - o * k;
  kit.body([part(w, s, e, n, eave, ridge, { ridge: "in", storeys: 2, over: o, roof: "none" })], { dress: (q) => (q.side === "right" ? guess(2, q.long, 3.2) : q.side === "left" ? plain : bare) });
  kit.wall(P(e, n), P(w, n), 0.02, bare, { from: Z(eave), foot: 0, gable: ridge - eave, relief: false });
  kit.wall(P(w, s), P(e, s), 0.02, bare, { from: Z(eave), foot: 0, gable: ridge - eave, relief: false });
  // The roof. Its west eave stops at the smaller gable.
  const [g0, g1, peak] = [-59, -54.92, 9.5];
  plane(t, [[e + o, s - o, low], [e + o, n + o, low], [mid, n + o, ridge], [mid, s - o, ridge]]);
  plane(t, [[w, n + o, eave], [w, s - o, eave], [mid, s - o, ridge], [mid, n + o, ridge]]);
  for (const [a, b] of [[n + o, g1], [g0, s - o]]) plane(t, [[w - o, a, low], [w - o, b, low], [w, b, eave], [w, a, eave]]);
  edge(t, [[w - o, g0, low], [w - o, s - o, low]]);
  edge(t, [[e + o, s - o, low], [e + o, n + o, low]]);
  for (const y of [n + o, s - o]) edge(t, [[w - o, y, low], [mid, y, ridge], [e + o, y, low]], 0.24);
  kit.wall(P(w, g1), P(w, g0), 0.02, plain, { from: Z(eave), foot: 0, gable: peak - eave, relief: false });
  kit.gable([X(w), Y(g0), X(mid - (ridge - peak) / k + 0.2), Y(g1)], Z(eave), peak - eave, { along: "u", over: 0.36, ends: [0.42, 0], trim, skin: SHINGLE });
  // Two windows above the porch with boards for hoods, two below, and the door behind the fir.
  const dark = { sash: "slate", hood: 0.16, ring: 0.12 };
  north(t, n, 41.88, 6.72, 8.25, 0.82, dark);
  north(t, n, 38.55, 6.72, 8.25, 0.82, dark);
  north(t, n, 40.2, 3.45, 5.2, 0.95, dark);
  north(t, n, 37.35, 3.45, 5.2, 0.95, dark);
  door(kit, P(e, n), P(w, n), { x: 1.35, w: 0.9, h: 2.05, light: 0.3, trim, paint: "brown" });
  // The porch. Its roof has a short hip at each end.
  const [px0, px1, py, tip, top, floor] = [w - 0.2, e + 0.2, -52.45, 6.08, 6.6, 3.02];
  plane(t, [[px1, py, tip], [px0, py, tip], [38.05, n, top], [42.4, n, top]]);
  plane(t, [[px0, py, tip], [px0, n, tip], [38.05, n, top]]);
  plane(t, [[px1, n, tip], [px1, py, tip], [42.4, n, top]]);
  plane(t, [[px0, n, tip - 0.04], [px0, py, tip - 0.04], [px1, py, tip - 0.04], [px1, n, tip - 0.04]], "deck/white");
  edge(t, [[px0, n, tip], [px0, py, tip], [px1, py, tip], [px1, n, tip]], 0.22);
  deck(w, n, e, py - 0.2, floor);
  const row = [36.38, 38.75, 41.2, 44.1].map((x) => [x, py - 0.32]);
  posts([...row, [36.38, n + 0.07], [44.1, n + 0.07]], floor, tip - 0.1, 0.13);
  arches(t, row, tip - 0.28, [0.62, 0.7]);
  arches(t, [row[0], [36.38, n + 0.07]], tip - 0.28, [0.62, 0.7]);
  // The bay on the alley, square, with a cornice and a low cresting.
  const [bx, b0, b1] = [35.28, -57.92, -55.55];
  kit.walls([P(w, b1), P(bx, b1), P(bx, b0), P(w, b0)], Z(5.62), plain, { open: true });
  kit.solid(X(bx), Y(b0), X(w), Y(b1));
  kit.box([X(bx - 0.12), Y(b0 - 0.12), Z(5.62)], [X(w), Y(b1 + 0.12), Z(5.95)], "plain/" + trim, { under: true });
  kit.box([X(bx - 0.26), Y(b0 - 0.26), Z(5.95)], [X(w), Y(b1 + 0.26), Z(6.14)], "plain/" + trim, { under: true });
  kit.fine(() => {
    const c = [P(w, b1 + 0.16), P(bx - 0.16, b1 + 0.16), P(bx - 0.16, b0 - 0.16), P(w, b0 - 0.16)];
    for (let i = 1; i < 4; i++) kit.screen([...c[i - 1], Z(6.14)], [...c[i], Z(6.14)], 0.26, "cresting", "white");
    // Panels below the windows.
    const p = kit.onWall(P(bx, b1), P(bx, b0));
    kit.bar(p, 0, b1 - b0, Z(3.28), Z(3.38), 0.07, "plain/" + trim, { ends: false });
    for (const x of [0.12, 1.25]) for (const [x0, x1, y0, y1] of [[x, x + 1, 2.62, 2.68], [x, x + 1, 3.14, 3.2], [x, x + 0.06, 2.62, 3.2], [x + 0.94, x + 1, 2.62, 3.2]]) kit.bar(p, x0, x1, Z(y0), Z(y1), 0.03, "plain/" + trim);
  });
  const glass = { bars: [1, 2], ring: 0.11 };
  west(bx, -56.26, 3.4, 5.32, 0.76, glass);
  west(bx, -57.3, 3.4, 5.32, 0.76, glass);
  opening(kit, P(w, b1), P(bx, b1), { x: 0.5, y: Z(3.4), w: 0.66, h: 1.92, trim, ...glass, lit: 0.2 });
  west(w, -56.96, 6.62, 8.22, 0.56, { head: "round", bars: [1, 2], ring: 0.12 });
  west(w, -61.55, 3.32, 5.3, 0.84, { bars: [2, 2] });
  // The two low parts behind.
  kit.block({ at: P(40.6, -65.45), size: [5.5, 3.3], high: Z(5.62), rise: 1.9, roof: "gable", ridge: "in", trim, over: 0.3, ends: [0, 0], storeys: 1, facades: { left: plain, right: guess(1, 3.3), front: null, back: null } });
  kit.block({ at: P(41.6, -68.28), size: [7.5, 2.36], high: Z(4.81), rise: 0.66, roof: "lean", up: "back", trim, over: 0.14, storeys: 1, facades: { left: plain, right: plain, front: guess(1, 7.5), back: plain } });
  door(kit, P(37.85, -67.1), P(37.85, -69.46), { x: 1.17, y: Z(1.95), w: 0.7, h: 1.85, light: 0, trim, paint: "brown" });
  stack(mid, -59.25, 10.2, 12.95, { wide: 0.66, deep: 0.66 });
}));

// The stable of 417 Seneca, on the west side of the alley. A steep dark roof, a white gable
// toward the University, and bare boards to the street.
register("seneca-417-stable", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, part, west } = t, [w, e, s, n] = [22.02, 28.1, -69.5, -62.91];
  const raw = kit.facade({ on: "boards", paint: "pile", trim, bays: 0, corners: false, foot: "boards" });
  kit.body([part(w, s, e, n, 5.58, 9.96, { ridge: "across", storeys: 2, over: 0.42 })], { dress: (q) => (q.side === "left" ? plain : raw) });
  west(w, -66.17, 6.24, 6.94, 0.55, { bars: [1, 1], ring: 0.07 });
  // The hatch by the corner.
  kit.fine(() => { const p = kit.onWall(P(w, n), P(w, s)); for (const [x0, x1, z0, z1] of [[0.45, 1.5, 3.2, 3.27], [0.45, 1.5, 4.7, 4.77], [0.45, 0.52, 3.2, 4.77], [1.43, 1.5, 3.2, 4.77]]) kit.bar(p, x0, x1, Z(z0), Z(z1), 0.03, "plain/weathered"); });
  // The low shed beside it, with a lattice toward the street.
  kit.block({ at: P(20.6, -68.3), size: [2.8, 2.4], high: Z(4.65), rise: 0.95, roof: "lean", up: "front", trim: "weathered", over: 0.12, storeys: 1, facade: raw });
  kit.fine(() => {
    const p = kit.onWall(P(22, -67.08), P(19.2, -67.08));
    kit.bar(p, 0.75, 2.72, Z(2.85), Z(4.42), 0.02, "plain/black");
    kit.screen([X(21.2), Y(-67.03), Z(2.85)], [X(19.3), Y(-67.03), Z(2.85)], 1.55, "lattice", "white");
  });
}));

// 422 Spring, on the corner of Fifth. Two storeys with a gable at each end, a broad low front
// with a flat roof toward Seneca, a square bay, and a porch with a balcony on the west.
register("spring-422", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, bare, edges, guess, part, west, stack, deck, posts } = t, [w, e, s, n] = [59.57, 65.49, -118.66, -109.42];
  const main = part(w, s, e, n, 8.54, 11.67, { ridge: "in", storeys: 2, over: 0.53 });
  kit.body([main], { dress: (q) => (q.side === "right" ? guess(2, q.long, 2.9) : q.side === "left" ? plain : bare) });
  edges(w, e, s, 8.54);
  const sash = { sash: "white", ring: 0.12, bars: [2, 2] };
  north(t, n, 63.8, 7.98, 9.55, 0.85, sash);
  north(t, n, 61.5, 7.98, 9.55, 0.85, sash);
  for (const x of [61.2, 63.9]) t.south(s, x, 7.2, 8.7, 0.85);
  // The low front.
  const low = [57.95, -109.42, 67.6, -102.95], [l, f, r, b] = low;
  kit.walls([P(l, f), P(r, f), P(r, b), P(l, b)], Z(7.45), plain);
  kit.solid(X(l), Y(f), X(r), Y(b));
  kit.flat([P(l, f), P(r, f), P(r, b), P(l, b)], Z(7.8), "tinroof/tin");
  const ring = [P(l, f), P(r, f), P(r, b), P(l, b)];
  kit.band(ring, Z(7.05), Z(7.45), 0.06, "plain/" + trim);
  kit.band(ring, Z(7.45), Z(7.84), 0.28, "plain/" + trim);
  for (const x of [58.45, 60.55, 63.2, 65.8]) north(t, b, x, 4.35, 5.98, 0.95, sash);
  west(l, -104.85, 3.75, 5.98, 0.95, { ...sash, bars: [1, 2] });
  // The bay: tall narrow windows between posts, under the roof of the low front.
  const [x0, y0, y1] = [56.3, -110.3, -106.2];
  kit.walls([P(l, y1), P(x0, y1), P(x0, y0), P(l, y0)], Z(6.8), plain, { open: true });
  kit.box([X(x0 - 0.14), Y(y0 - 0.14), Z(6.8)], [X(l), Y(y1 + 0.14), Z(7.02)], "plain/" + trim, { under: true });
  kit.solid(X(x0), Y(y0), X(l), Y(y1));
  for (const y of [-106.85, -107.75, -108.65, -109.55]) west(x0, y, 3.9, 6.55, 0.62, { bars: [1, 2], ring: 0.1 });
  opening(kit, P(l, y1), P(x0, y1), { x: 0.82, y: Z(3.9), w: 1.05, h: 2.65, trim, bars: [2, 2], lit: 0.2, ring: 0.12 });
  // The porch beside the house, and the balcony on it.
  const pw = 58, floor = 4.75, high = 6.85;
  deck(pw, s, w, y0, floor);
  kit.box([X(pw - 0.12), Y(s - 0.12), Z(high - 0.25)], [X(w), Y(-109.42), Z(high)], "plain/" + trim, { under: true });
  posts([-118.5, -116.6, -114.6, -112.6, -110.6].map((y) => [pw + 0.1, y]), floor, high - 0.2, 0.14);
  kit.fine(() => {
    for (const [a, c] of [[[pw, -109.5], [pw, s]], [[pw, s], [w, s]]]) {
      kit.rail(P(...a), P(...c), Z(high), { high: 0.95, skin: trim, pattern: "spindles" });
      kit.beam([X(a[0]), Y(a[1]), Z(high) + 0.95], [X(c[0]), Y(c[1]), Z(high) + 0.95], 0.1, 0.09, "plain/" + trim);
    }
    for (const y of [-109.6, -112.5, -115.5, -118.55]) kit.post(P(pw, y), Z(high), Z(high) + 1.05, 0.16, trim);
  });
  door(kit, P(w, n), P(w, s), { x: 4.4, y: Z(floor), w: 0.9, h: 1.85, light: 0.35, trim, paint: "brown" });
  west(w, -111.4, 5.2, 6.5, 0.8);
  west(w, -117, 5.2, 6.5, 0.8);
  for (const y of [-111.2, -116.2]) west(w, y, 7.1, 8.3, 0.75);
  door(kit, P(w, n), P(w, s), { x: 4.4, y: Z(high), w: 0.8, h: 1.5, light: 0.5, trim, paint: "brown" });
  stack(62.53, -112.65, 11, 13.25, { wide: 0.8, deep: 0.6 });
}));

// 1108 Fifth. A cottage whose dark roof runs down over the porch on the north, with a white
// gable to the street over a second porch.
register("fifth-1108", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, west, deck, posts } = t, [w, e, s, n] = [91.95, 98.75, -102.5, -96.15];
  const mid = -99.3, ridge = 11.14, eave = 8, k = (ridge - eave) / (n - mid), fall = 7.55, out = [90.25, -94.45], back = guess(1, 6.8);
  const top = (d) => [[0, Z(eave)], [d / 2, Z(ridge)], [d, Z(eave)]];
  kit.wall(P(w, n), P(w, s), Z(eave), plain, { top: top(n - s).reverse() });
  kit.wall(P(e, s), P(e, n), Z(eave), back, { top: top(n - s).reverse() });
  kit.wall(P(e, n), P(w, n), Z(eave), plain);
  kit.wall(P(w, s), P(e, s), Z(eave), back);
  kit.solid(X(w), Y(s), X(e), Y(n));
  const [r0, r1] = [w - 0.3, e + 0.3], q = 8.74, at = mid + (ridge - q) / k;
  plane(t, [[r1, n, eave], [r0, n, eave], [r0, mid, ridge], [r1, mid, ridge]]);
  plane(t, [[r0, s - 0.35, eave - 0.35 * k], [r1, s - 0.35, eave - 0.35 * k], [r1, mid, ridge], [r0, mid, ridge]]);
  // The roofs of the two porches meet in a hip at the corner.
  plane(t, [[r1, out[1], fall], [out[0], out[1], fall], [w, n, eave], [r1, n, eave]]);
  plane(t, [[out[0], out[1], fall], [out[0], s - 0.3, fall], [w, s - 0.3, q], [w, at, q], [w, n, eave]], BOARDS);
  edge(t, [[r1, out[1], fall], [out[0], out[1], fall], [out[0], s - 0.3, fall], [w, s - 0.3, q]], 0.2);
  edge(t, [[w - 0.28, at, q], [r0, mid, ridge], [r0, mid - (at - mid), q]], 0.18);
  edge(t, [[r1, n, eave], [r1, mid, ridge], [r1, s - 0.35, eave - 0.35 * k]], 0.18);
  const floor = 6.5;
  deck(out[0] + 0.15, s, w, out[1] - 0.15, floor);
  deck(w, n, e, out[1] - 0.15, floor);
  posts([92.3, 94.4, 96.5, 98.65].map((x) => [x, out[1] - 0.22]), floor, fall - 0.1, 0.1);
  posts([out[1] - 0.22, -96, -97.55, -99.1, -100.7, -102.4].map((y) => [out[0] + 0.22, y]), floor, fall - 0.1, 0.1);
  west(w, mid, 9.05, 9.95, 0.75, { bars: [2, 2], ring: 0.09 });
  for (const y of [-97.4, -101.5]) west(w, y, 6.95, 8.1, 0.8);
  door(kit, P(w, n), P(w, s), { x: 3.15, y: Z(floor), w: 0.85, h: 1.65, light: 0.3, trim, paint: "brown" });
  north(t, n, 97.4, 6.75, 7.75, 0.8);
  north(t, n, 94, 6.75, 7.75, 0.8);
  kit.chimney(P(96.5, mid - 0.4), Z(10.6), Z(11.95), { wide: 0.5, deep: 0.5 });
}));

// 1102 Fifth. Two tall storeys under a low hipped roof with a deck and a railing on it, a
// square bay up both floors, and a balcony over the door.
register("fifth-1102", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, deck, posts } = t, [w, e, s, n] = [94.45, 104, -120.65, -113.8], eave = 13.35;
  const main = part(w, s, e, n, eave, 14.9, { roof: "none", storeys: 2, over: 0.57 }), bay = part(93.2, -119.55, w, -116.95, eave, 14, { roof: "none", storeys: 2 });
  const rear = part(e, -121.9, 107.7, -111.9, 9.75, 10.7, { roof: "hip", storeys: 1, over: 0.3 }), last = part(107.7, -116.5, 110.4, -112.6, 9.4, 9.9, { roof: "lean", up: "left", storeys: 1, over: 0.15 });
  const side = part(99.4, -122.4, 103.8, s, eave, 14, { roof: "none", storeys: 2 });
  kit.body([main, bay, side, rear, last], { dress: (q) => (q.mass === main || q.mass === bay ? (q.side === "back" || q.side === "left" ? plain : guess(2, q.long, 3.4)) : guess(q.mass === side ? 2 : 1, q.long, 3.4)) });
  // Bay and house share one eave. The deck has the railing.
  kit.hip([X(w), Y(s), X(e), Y(n)], Z(eave), 1.52, { over: 0.57, trim, skin: SHINGLE, deck: 0.6 });
  kit.hip([X(93.2), Y(-119.55), X(97.5), Y(-116.95)], Z(eave), 0.85, { over: 0.5, trim, skin: SHINGLE });
  kit.hip([X(99.4), Y(-122.4), X(103.8), Y(-117.5)], Z(eave), 1.1, { over: 0.5, trim, skin: SHINGLE });
  frieze(t, [w, s, e, n], 12.72, 13.2, "plain/slate");
  kit.fine(() => {
    const r = [[97.1, -118.3], [101.5, -118.3], [101.5, -116.1], [97.1, -116.1]];
    r.forEach((a, i) => {
      const b = r[(i + 1) % 4];
      for (const z of [15.2, 15.5]) kit.beam([X(a[0]), Y(a[1]), Z(z)], [X(b[0]), Y(b[1]), Z(z)], 0.06, 0.07, "plain/white");
      for (const u of [0, 0.5]) kit.post(P(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u), Z(14.6), Z(15.58), 0.09, "white");
    });
  });
  // The only windows of the north wall are at its east end, upstairs.
  const dark = { ring: 0.16, sash: "slate", bars: [1, 2] };
  north(t, n, 102.75, 10.42, 12.5, 0.88, dark);
  north(t, n, 101.8, 10.42, 12.5, 0.88, dark);
  north(t, n, 100.1, 10.42, 12.5, 0.88, dark);
  const tall = { bars: [1, 2], ring: 0.12 };
  for (const y of [-117.65, -118.85]) { west(93.2, y, 10.85, 12.75, 0.72, tall); west(93.2, y, 7.15, 9, 0.72, tall); }
  kit.fine(() => { const p = kit.onWall(P(93.2, -116.95), P(93.2, -119.55)); kit.bar(p, -0.12, 2.72, Z(9.72), Z(9.98), 0.22, "plain/" + trim); });
  // The way in, with the balcony over it.
  const z = 6.35;
  deck(93.1, -116.95, w, -113.8, z);
  kit.box([X(92.95), Y(-116.95), Z(9.75)], [X(w), Y(-113.6), Z(10)], "plain/" + trim, { under: true });
  posts([[93.2, -113.9], [93.2, -115.3], [93.2, -116.85]], z, 9.8, 0.16);
  kit.fine(() => {
    kit.rail(P(93.05, -113.7), P(93.05, -116.95), Z(10), { high: 0.75, skin: "white", pattern: "spindles" });
    kit.rail(P(93.05, -113.7), P(w, -113.7), Z(10), { high: 0.75, skin: "white", pattern: "spindles" });
  });
  door(kit, P(w, n), P(w, s), { x: 2.35, y: Z(z), w: 1.05, h: 2.5, light: 0.5, trim, paint: "brown" });
  door(kit, P(w, n), P(w, s), { x: 2.45, y: Z(10), w: 0.95, h: 2.3, light: 0.6, trim, paint: "brown" });
  west(w, -114.4, 6.7, 8.8, 0.55, tall);
  west(w, -114.45, 10.7, 12.5, 0.7, tall);
  kit.steps(P(93.1, -115.7), [-1, 0], { wide: 2, top: Z(z) - 0.03, skin: "plank", sides: trim });
}));

// The wood house on Fifth behind 422 Spring.
register("fifth-wood-house", house(({ kit, trim, part }) => {
  const raw = kit.facade({ on: "boards", paint: "weathered", trim, bays: 0, corners: false, foot: "boards" });
  kit.body([part(64.3, -94.5, 69.05, -88.8, 8.12, 10.64, { ridge: "in", storeys: 2, over: 0.38 })], { dress: () => raw });
}));

// The stable on the east side of the alley, with a lattice along its ridge.
register("alley-stable-534", house((t) => {
  const { kit, X, Y, Z, P, trim, part, west } = t, raw = kit.facade({ on: "boards", paint: "weathered", trim, bays: 0, corners: false, foot: "boards" }), [w, e, s, n] = [34.3, 39.6, -95.2, -88.6];
  kit.body([part(w, s, e, n, 5.9, 8.15, { ridge: "across", storeys: 1, over: 0.28 })], { dress: () => raw });
  kit.fine(() => { kit.screen([X(w - 0.25), Y(-91.9), Z(8.12)], [X(e + 0.25), Y(-91.9), Z(8.12)], 0.32, "lattice", "weathered"); });
  door(kit, P(w, n), P(w, s), { x: 3.3, w: 1.9, h: 2.1, light: 0, trim, paint: "weathered" });
  west(w, -91.9, 6.35, 7.05, 0.6, { bars: [1, 1], ring: 0.08 });
}));

// The house on the south west corner of Fifth and Spring. A white gable of two storeys to
// Spring, a lower part with a porch beside it, and a square end behind.
register("spring-fifth-sw", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, bare, guess, part, west, lean, deck, posts, stack } = t, [w, e, s, n] = [56.15, 62.05, -157.4, -146.82];
  const main = part(w, s, e, n, 7.76, 11.49, { ridge: "in", storeys: 2, over: 0.44 });
  const low = part(e, -152.4, 67.8, -148.5, 7.1, 9.25, { ridge: "across", storeys: 2, over: 0.3 }), one = part(e, -159.9, 67.8, -152.4, 5.4, 6.2, { roof: "lean", up: "left", storeys: 1, over: 0.25 });
  kit.body([main, low, one], { dress: (q) => (q.mass === main ? (q.side === "back" ? bare : q.side === "left" ? plain : guess(2, q.long, 3)) : q.mass === low && q.side === "back" ? plain : guess(1, q.long)) });
  // The square end stands as high as a parapet.
  kit.walls([P(w, s), P(w, -160), P(e, -160), P(e, s)], Z(8.2), plain, { open: true });
  kit.flat([P(w, -160), P(e, -160), P(e, s), P(w, s)], Z(8.05), "tinroof/tin");
  kit.solid(X(w), Y(-160), X(e), Y(s));
  const hood = { hood: 0.16, ring: 0.13, bars: [2, 2], sash: "slate" };
  north(t, n, 60.2, 7.5, 9.1, 1, hood);
  north(t, n, 58, 7.5, 9.1, 1, hood);
  north(t, n, 57.8, 4.45, 6.55, 1.55, { ...hood, bars: [3, 2] });
  door(kit, P(e, n), P(w, n), { x: 1.95, y: Z(3.85), w: 1.1, h: 2.45, light: 0.35, trim, paint: "brown" });
  kit.fine(() => { const p = kit.onWall(P(e, n), P(w, n)); kit.bar(p, 1, 2.9, Z(6.72), Z(6.95), 0.55, "plain/" + trim); });
  kit.steps(P(60.1, n), [0, 1], { wide: 1.6, top: Z(3.82), skin: "plank", sides: trim });
  for (const y of [-149.4, -153.9]) west(w, y, 4.45, 6.9, 0.72, { hood: 0.16, ring: 0.12, bars: [1, 2] });
  for (const y of [-158.2, -159.25]) west(w, y, 4.6, 6.95, 0.55, { hood: 0.14, ring: 0.1, bars: [1, 2] });
  // The porch in the corner, under the slope of the lower roof.
  lean(e, -148.5, 67.8, -146.7, 6.35, 7.1, "front");
  deck(e, -148.5, 67.8, -146.75, 3.9);
  posts([62.3, 64.2, 66, 67.7].map((x) => [x, -146.85]), 3.9, 6.35);
  north(t, -148.5, 66.4, 4.6, 6.1, 0.85);
  door(kit, P(67.8, -148.5), P(e, -148.5), { x: 3.6, y: Z(3.9), w: 0.85, h: 2.05, light: 0.3, trim, paint: "brown" });
  stack(58.4, -150.9, 10.4, 12.2, { wide: 1.1, deep: 0.6 });
  stack(57.5, -159.3, 8, 9.35, { wide: 0.6, deep: 0.5 });
}));

// 1005 Fifth. One storey with a gable to the yard, and a long roof that leans over the west rooms.
register("fifth-1005", house((t) => {
  const { kit, P, Z, plain, bare, guess, part, lean, deck, posts, stack } = t;
  kit.body([part(57, -176.9, 66.4, -171.7, 5.7, 7.78, { ridge: "across", storeys: 1, over: 0.3 })], { dress: (q) => (q.side === "left" ? bare : guess(1, q.long)) });
  kit.walls([P(59.1, -171.7), P(59.1, -169.2), P(52.4, -169.2), P(52.4, -175.7), P(57, -175.7)], Z(2.95), plain, { open: true });
  kit.wall(P(59.1, -169.2), P(52.4, -169.2), 0.02, plain, { from: Z(2.93), foot: 0, top: [[6.7, 0.02], [0, 2.35]] });
  kit.wall(P(59.1, -171.7), P(59.1, -169.2), Z(5.3), plain, { relief: false });
  lean(52.4, -175.7, 59.1, -169.2, 2.95, 5.3, "right", { over: 0.2 });
  deck(66.4, -176.9, 68.1, -171.7, 2.8);
  lean(66.4, -176.9, 68.1, -171.7, 5, 5.5, "left");
  posts([-176.8, -174.3, -171.8].map((y) => [68, y]), 2.8, 5);
  stack(61.5, -174.3, 7.2, 8.9);
}));

// 426 Madison. A square house of two storeys with a low hipped roof and two tall chimneys. The
// kitchen, the wood sheds and the stable run back from it to the north, and the porch looks west.
register("madison-426", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, lean, deck, posts, stack } = t, [w, e, s, n] = [56.1, 62.8, -206.9, -195.52];
  const main = part(w, s, e, n, 8.31, 9.72, { roof: "hip", storeys: 2, over: 0.56 });
  const kitchen = part(57.4, n, 63, -188.4, 4.75, 6.5, { ridge: "in", storeys: 1, over: 0.3 });
  kit.body([main], { dress: (q) => (q.side === "back" || q.side === "left" ? plain : guess(2, q.long, 3.1)) });
  kit.body([kitchen], { dress: (q) => (q.side === "front" ? null : q.side === "back" ? plain : guess(1, q.long)) });
  frieze(t, [w, s, e, n], 7.65, 8.2, "plain/" + trim);
  north(t, n, 58.25, 5.75, 7.25, 0.82, { sash: "slate", bars: [2, 2] });
  for (const y of [-199, -202.5]) west(w, y, 5.4, 6.95, 0.8, { bars: [2, 2] });
  // Room and porch on the west, one storey, with a flat roof over both.
  kit.walls([P(w, n), P(54.4, n), P(54.4, -200.6), P(w, -200.6)], Z(4.6), plain, { open: true });
  kit.solid(X(54.4), Y(-200.6), X(w), Y(n));
  kit.box([X(54.15), Y(-206.4), Z(4.6)], [X(w), Y(n + 0.2), Z(4.88)], "plain/" + trim, { under: true });
  for (const y of [-197, -199.1]) west(54.4, y, 1.7, 4.2, 0.85, { bars: [2, 3], ring: 0.16 });
  deck(54.3, -206.3, w, -200.6, 1.35);
  posts([-206.2, -204.4, -202.6, -200.8].map((y) => [54.4, y]), 1.35, 4.62, 0.16);
  door(kit, P(w, n), P(w, s), { x: 7, y: Z(1.35), w: 0.95, h: 2.3, light: 0.4, trim, paint: "brown" });
  kit.bay(P(58.2, s), "front", { wide: 2.6, out: 0.9, high: Z(4.6), facade: { ...guess(1, 2.6), corners: false } });
  lean(60.9, -208.5, e, s, 4.2, 4.7, "back");
  deck(60.9, -208.5, e, s, 1.35);
  posts([[61, -208.4], [62.7, -208.4]], 1.35, 4.2);
  // Behind: the lean-to beside the kitchen, the open wood shed, and the back of the stable.
  lean(55.9, n, 57.4, -188.4, 3.9, 4.75, "right", { over: 0.15 });
  posts([-188.5, -191.8, -195.1].map((y) => [56, y]), 0.9, 3.85, 0.12);
  const raw = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  kit.wall(P(62.6, -188.4), P(62.6, -181.5), Z(4.6), raw);
  lean(55.9, -188.4, 62.6, -181.5, 3.1, 4.7, "right", { over: 0.25, skin: "tinroof/tin" });
  posts([-181.6, -184.9, -188.2].map((y) => [56, y]), 0.8, 3.05, 0.13);
  // The two chimneys stand one behind the other, as tall as a man over the ridge.
  for (const y of [-197.6, -201.6]) stack(59.45, y, 8.6, 11.25, { wide: 0.75, deep: 0.75 });
}));

// The white house of the Sisters behind the laundry, two low floors under a hipped roof.
register("hospital-yard-house", house((t) => {
  const { kit, trim, plain, part, west, guess } = t, [w, e, s, n] = [150.3, 162.8, -183.1, -177.7];
  kit.body([part(w, s, e, n, 17.2, 19, { roof: "hip", storeys: 2, over: 0.4 })], { dress: (q) => (q.side === "back" || q.side === "left" ? plain : guess(2, q.long, 3)) });
  for (const x of [159.8, 155.9, 153.2]) { north(t, n, x, 15.05, 16.55, 0.75); north(t, n, x, 11.7, 13.4, 0.8); }
  for (const y of [-179.4, -181.6]) { west(w, y, 15.2, 16.45, 0.7); west(w, y, 11.6, 13.3, 0.8); }
  void kit; void trim;
}));

// The bird house of the Sisters, eight sides under a pointed roof. Their tank house has the same form and is taller.
register("hospital-bird-house", (kit, record) => {
  const f = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, corners: true, foot: "boards" });
  kit.turret({ at: [0, 0], wide: record.size[0], sides: 8, high: record.wall, facade: f, roof: "cone", rise: record.rise, bell: 0, over: 0.4, trim: "white", finial: 0.8 });
});
