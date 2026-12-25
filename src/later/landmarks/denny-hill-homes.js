// Five houses on the south slope of Denny Hill, along Second between Pike and Pine.
//
// Measured: the walls, the eaves and the ridges, from the lines of sight of photographs
// Z, AA, BV, CI, CK, CO and CP together. Two to five of them see each house, and most
// corners agree within 3 pixels. The wings behind follow the Sanborn map of 1888. The
// sides that no photograph shows, the colours and the windows on them are guesses.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { archedCornice, brackets, door, hooded, opening, sides } from "./church-parts.js";

const roof = "roof/shingle", tin = "tinroof/tin";
const box = (l, f, r, b, high, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, skin: roof, ...more });
const boards = (kit, trim, more) => kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true, foot: "boards", ...more });
// A ladder on a roof, from p up to q, [u, v, z]. side is the way across it.
const ladder = (kit, p, q, side, skin = "plain/weathered") => kit.fine(() => {
  const to = (a, s) => [a[0] + side[0] * s, a[1] + side[1] * s, a[2]], n = 8;
  for (const s of [-0.22, 0.22]) kit.beam(to(p, s), to(q, s), 0.06, 0.08, skin);
  for (let i = 0; i < n; i++) {
    const m = p.map((x, k) => x + ((q[k] - x) * (i + 0.5)) / n);
    kit.beam(to(m, -0.22), to(m, 0.22), 0.05, 0.05, skin, { ends: false });
  }
});
// Light boards on the hips of a roof over rect, up to the share deck that is cut off.
const hips = (kit, [l, f, r, b], z, rise, over, deck, trim) => kit.fine(() => {
  const half = Math.min(r - l, b - f) / 2, k = 1 - deck, up = rise * k, low = z - (over * rise) / half;
  for (const [u, v, s, t] of [[l, f, 1, 1], [r, f, -1, 1], [r, b, -1, -1], [l, b, 1, -1]])
    kit.beam([u - s * over, v - t * over, low + 0.03], [u + s * half * k, v + t * half * k, z + up + 0.03], 0.13, 0.05, "plain/" + trim, { ends: false });
});

// The hip house above Pine, on the left of CK. It faces west to Second, u runs south. The
// ladder, the arched windows of the north side and the tall chimney are in CK, CO and Z.
register("denny-hip-house", (kit, record) => {
  const trim = record.trim ?? "white", t = "plain/" + trim, M = [-3.85, -4.22, 3.85, 4.22], high = 7.29, rise = 2.04, deck = 0.235;
  const wall = boards(kit, trim, { storeys: 2, first: 3.8 });
  kit.body([
    box(...M, high, { storeys: 2, roof: "hip", rise, deck, over: 0.68, trim }),
    box(-3.85, 4.22, 3.6, 9.7, 3, { roof: "hip", rise: 1.1, over: 0.35, trim }),
  ], { dress: () => wall });
  const [F, R, B, L] = sides(...M);
  // Upstairs the windows have round hoods, those to the street are narrow.
  const arched = (a, b, x, y, w, h) => {
    opening(kit, a, b, { x, y, w, h, head: "segment", ring: 0.2, trim, bars: [2, 2], out: 0.09 });
    kit.fine(() => kit.bar(kit.onWall(a, b), x - 0.09, x + 0.09, y + h + 0.02, y + h + 0.32, 0.14, t));
  };
  for (const x of [2.3, 4.35]) arched(...L, x, 3.85, 0.9, 1.65);
  for (const x of [2.5, 5.9]) { arched(...R, x, 4.35, 0.95, 1.75); arched(...R, x, 0.7, 0.95, 2); }
  for (const x of [2.2, 5.5]) arched(...F, x, 4.35, 0.75, 1.75);
  for (const x of [3.6, 6]) arched(...F, x, 0.6, 0.85, 2.1);
  arched(...B, 3.8, 4.35, 0.95, 1.75);
  door(kit, ...F, { x: 1.4, w: 1.1, h: 2.2, light: 0.45, trim, paint: "brown" });
  // The wide board below the eave.
  kit.fine(() => { for (const [a, b] of [F, R, B, L]) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b); kit.bar(p, 0, l, high - 0.85, high - 0.36, 0.05, t); kit.bar(p, 0, l, high - 0.93, high - 0.85, 0.1, t); } });
  ladder(kit, [-4.1, -0.7, 7.22], [-1.1, -0.7, 8.8], [0, 1]);
  kit.chimney([0.7, -0.24], high + 1, 10.5, { wide: 0.5, deep: 0.5, skin: "brick/brick" });
  kit.fine(() => { for (const [z, w] of [[10.1, 0.04], [10.35, 0.09], [10.6, 0.05]]) kit.box([0.45 - w, -0.49 - w, z], [0.95 + w, 0.01 + w, z + 0.25], "brick/brick", { under: true }); });
  kit.veranda([-3.85, -5.8, 3.85, -4.22], { eave: 2.55, rise: 0.75, trim, skin: roof, steps: "front", gap: -2.4, posts: 4, foot: "boards" });
  // The pole in the yard to the south, as tall as the picture has it.
  kit.cylinder([10.3, -6.15], -3.4, 12, 0.09, 0.05, { sides: 6, skin: "plain/weathered" });
});

// The low hip house at Pine, on the right of CK. It faces south, u runs east. Z shows the
// north and east sides, the wing with its porch and the gable of the front block.
register("denny-low-hip-house", (kit, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "white", t = "plain/" + trim, M = [-5.2, -4.15, 5.2, 4.15], high = 8.25, rise = 1.23;
  const wall = boards(kit, trim, { storeys: 2, first: 4.2, paint });
  kit.body([
    box(...M, high, { storeys: 2, roof: "hip", rise, over: 0.58, trim }),
    box(-3, -8.6, 3.85, -4.15, 7, { storeys: 2, first: 3.9, roof: "gable", ridge: "across", rise: 2.45, over: 0.2, trim }),
    box(5.2, 1.15, 10.5, 4.25, 3.7, { roof: "none", trim }),
  ], { dress: () => wall });
  hips(kit, M, high, rise, 0.58, 0, trim);
  const [, R, B, L] = sides(...M), F = [[-3, -8.6], [3.85, -8.6]], G = [[3.85, -8.6], [3.85, -4.15]];
  const o = { trim, w: 0.75, bars: [1, 2] };
  for (const x of [2.95, 6.05]) hooded(kit, ...R, x, 1, 4, 2.3, o);
  hooded(kit, ...R, 2.95, 1, 0.8, 2.3, o);
  hooded(kit, ...B, 4.2, 1, 4.75, 2.05, o); hooded(kit, ...B, 7.7, 1, 4.75, 2.05, { ...o, w: 0.9 }); hooded(kit, ...B, 7.3, 1, 0.8, 2, o);
  for (const x of [2.4, 5.9]) for (const y of [0.8, 4.75]) hooded(kit, ...L, x, 1, y, 2.1, o);
  for (const x of [1.4, 3.7, 6]) hooded(kit, ...F, x, 1, 4.4, 1.9, o);
  hooded(kit, ...F, 3.7, 1, 0.7, 2.1, o); hooded(kit, ...F, 6, 1, 0.7, 2.1, o); hooded(kit, ...G, 2.4, 1, 4.6, 1.5, o);
  door(kit, ...F, { x: 1.4, w: 1.1, h: 2.3, light: 0.4, trim, paint: "brown" });
  brackets(kit, [R, B, L], high, { trim, every: 2.7, out: 0.5, drop: 0.2, tall: 0.6 });
  // A board from the ground to the eave divides the north side.
  kit.fine(() => kit.bar(kit.onWall(...B), 5.5, 5.75, -0.6, high - 0.5, 0.06, t));
  // The skylight on the north slope.
  kit.fine(() => { const z = (v) => high + (rise * (4.15 - v)) / 4.15; kit.beam([0.2, 1.7, z(1.7) + 0.06], [0.2, 2.9, z(2.9) + 0.06], 0.8, 0.12, "tinroof/tin"); });
  // Wing and porch under one roof: a hip at the east end, and west of the wing a lean to
  // the wall of the house.
  const e = 3.7, [w, s, r, n] = [-1.5, 0.85, 10.85, 6.3], m = (s + n) / 2, h = 1.3, y = (v) => e + (h * (n - v)) / (n - m), k = y(4.15);
  kit.plane([[r, s, e], [r, n, e], [r - (n - m), m, e + h]], roof);
  kit.plane([[r, n, e], [5.2, n, e], [5.2, m, e + h], [r - (n - m), m, e + h]], roof);
  kit.plane([[5.2, s, e], [r, s, e], [r - (n - m), m, e + h], [5.2, m, e + h]], roof);
  kit.plane([[5.2, n, e], [w, n, e], [w + n - 4.15, 4.15, k], [5.2, 4.15, k]], roof);
  kit.plane([[w, n, e], [w, 4.15, e], [w + n - 4.15, 4.15, k]], roof);
  kit.plane([[w, 4.15, e - 0.02], [w, n, e - 0.02], [r, n, e - 0.02], [r, s, e - 0.02], [5.2, s, e - 0.02], [5.2, 4.15, e - 0.02]], t);
  kit.fine(() => {
    kit.beam([r, s, e + 0.03], [r - (n - m), m, e + h + 0.03], 0.12, 0.05, t, { ends: false });
    kit.beam([r, n, e + 0.03], [r - (n - m), m, e + h + 0.03], 0.12, 0.05, t, { ends: false });
    kit.eaves([[5.2, s], [r, s], [r, n], [w, n], [w, 4.15]], e, { trim, deep: 0.18, over: 0, closed: false });
  });
  // The porch, open to the north and the west, its east end boarded for the depth of the wing.
  const P = [-1.2, 4.2, 10.5, 6.05];
  kit.solid(...P);
  kit.quad([P[0], P[1], -0.05], [P[2], P[1], -0.05], [P[2], P[3], -0.05], [P[0], P[3], -0.05], "deck/plank");
  const skirt = kit.facade({ on: "boards", paint: trim, trim, bays: 0, foot: "boards" }), post = [10.4, 6.85, 3.3, -0.2];
  for (const [a, b] of [[[P[2], P[1]], [P[2], P[3]]], [[P[2], P[3]], [P[0], P[3]]], [[P[0], P[3]], [P[0], P[1]]]]) {
    kit.wall(a, b, 0.02, skirt, { from: -0.05, foot: Math.min(-0.1, kit.ground(...a), kit.ground(...b)) - 0.2 });
    kit.bar(kit.onWall(a, b), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), 3.3, 3.7, 0.02, t);
  }
  kit.fine(() => {
    for (const u of post) {
      kit.post([u, 5.95], -0.05, 3.32, 0.15, t);
      for (const s of [-1, 1]) kit.beam([u + s * 0.08, 5.95, 2.55], [u + s * 0.7, 5.95, 3.3], 0.08, 0.1, t, { ends: false });
    }
    kit.rail([10.4, 4.3], [10.4, 5.95], -0.05, { high: 0.85, skin: trim });
    kit.rail([10.4, 5.95], [8.9, 5.95], -0.05, { high: 0.85, skin: trim });
  });
  const N = [[10.5, 4.25], [5.2, 4.25]], E = [[10.5, 1.15], [10.5, 4.25]];
  opening(kit, ...E, { x: 2, y: 1.05, w: 0.6, h: 1.25, trim, bars: [2, 2] });
  door(kit, ...N, { x: 3.95, w: 0.95, h: 2.35, light: 0.4, trim, paint: "brown" });
  // The veranda round the front and the west side of the front block.
  kit.veranda([-4.6, -10.2, 3.85, -8.6], { eave: 2.8, rise: 0.6, trim, steps: "front", gap: -1.6, foot: "boards" });
  kit.veranda([-4.6, -8.6, -3, -4.2], { open: { left: true }, eave: 2.8, rise: 0.6, trim, steps: "left", foot: "boards" });
  kit.chimney([2, 1.05], high + 0.7, 11.55, { wide: 0.6, deep: 0.6, skin: "brick/darkbrick" });
  kit.fine(() => { for (const [z, g] of [[11.15, 0.1], [11.35, 0.22]]) kit.box([1.7 - g, 0.75 - g, z], [2.3 + g, 1.35 + g, z + 0.2], "brick/darkbrick", { under: true }); });
  // CK has a sloping wall of boards at the corner of the wing. What it belonged to is not
  // known, and that it runs straight east is a guess.
  const c = [[10.55, 1.15], [14.1, 1.15]], top = [-0.85, 0.35];
  for (const s of [0, 1]) { const [a, b] = s ? [1, 0] : [0, 1], v = 1.15 + (s ? 0.06 : -0.06); kit.plane([[c[a][0], v, -2], [c[b][0], v, -2], [c[b][0], v, top[b]], [c[a][0], v, top[a]]], "boards/" + trim); }
  kit.beam([...c[0], top[0]], [...c[1], top[1]], 0.2, 0.08, t);
});

// The Savery residence on the corner of Pike. The front looks south, u runs east. AA shows
// the front and the east side from near, CO and CP the back.
register("savery-residence", (kit, record) => {
  const trim = record.trim ?? "brown", t = "plain/" + trim, M = [-3.79, -4.73, 3.79, 4.73], high = 6.97, rise = 1.57, deck = 0.29;
  const wall = boards(kit, trim, { storeys: 2, first: 3.6, foot: "brick" });
  kit.body([
    box(...M, high, { storeys: 2, roof: "hip", rise, deck, over: 0.54, trim }),
    box(-2.4, 4.73, 3.6, 8.2, 3, { roof: "gable", ridge: "in", rise: 2.5, over: 0.3, trim }),
    box(-2.4, 8.2, 2.7, 11.9, 2.7, { roof: "gable", ridge: "in", rise: 1.9, over: 0.3, trim }),
  ], { dress: () => wall });
  hips(kit, M, high, rise, 0.54, deck, "white");
  const [F, R, B, L] = sides(...M), o = { trim, w: 1, bars: [2, 2] };
  // The front: a round window under a curved gable between two of two sashes.
  for (const x of [1.3, 6.25]) hooded(kit, ...F, x, 1, 4.05, 1.85, o);
  for (const x of [3.85, 6.25]) hooded(kit, ...F, x, 1, 0.5, 2.2, { ...o, w: 0.95 });
  door(kit, ...F, { x: 1.35, w: 1.25, h: 2.3, light: 0.5, trim, paint: "brown" });
  opening(kit, ...F, { x: 3.79, y: 4, w: 1.15, h: 2.05, head: "round", ring: 0.2, trim, bars: [2, 2] });
  archedCornice(kit, ...F, high - 0.15, { rise: 0.95, wide: 0.25, out: 0.55, thick: 0.18, trim, skin: "clapboard/white" });
  kit.fine(() => {
    const p = kit.onWall(...F), ring = (s, z, n = 10) => Array.from({ length: n }, (_, i) => p(3.79 + s * Math.cos((i * 2 * Math.PI) / n), high + 0.1 + s * Math.sin((i * 2 * Math.PI) / n), z));
    // The face of the gable stands before the eave, which stops on both sides of it.
    const h = 0.95, foot = high - 0.65, face = Array.from({ length: 9 }, (_, i) => p(3.79 + h * Math.cos((i * Math.PI) / 8), high - 0.15 + h * Math.sin((i * Math.PI) / 8), 0.58));
    kit.plane([p(3.79 - h, foot, 0.58), p(3.79 + h, foot, 0.58), ...face], "clapboard/white");
    for (const s of [-1, 1]) kit.bar(p, 3.79 + s * h - 0.06, 3.79 + s * h + 0.06, foot, high - 0.15, 0.62, t);
    kit.bar(p, 3.79 - h, 3.79 + h, foot - 0.1, foot, 0.62, t);
    kit.plane(ring(0.28, 0.61), t); kit.plane(ring(0.14, 0.63), "plain/white");
  });
  for (const [a, b] of [R, L]) for (const x of a[0] > 0 ? [2, 5.4] : [2.6, 6.8]) { hooded(kit, a, b, x, 1, 4.05, 1.85, o); if (a[0] < 0 || x < 3) hooded(kit, a, b, x, 1, 0.6, 2.1, o); }
  // The frieze with its panels and brackets, open in the middle of the front.
  const p = [[[-3.79, -4.73], [-1, -4.73]], [[1, -4.73], [3.79, -4.73]], R, B, L];
  brackets(kit, p, high, { trim, every: 1.75, out: 0.42, drop: 0.2, tall: 0.55 });
  // The railed deck and the chimney beside it.
  const D = [-1.1, -2.04, 1.1, 2.04], z = high + rise * (1 - deck);
  kit.fine(() => { for (const [a, b] of sides(...D)) { kit.rail(a, b, z, { high: 0.75, skin: "white" }); kit.post(a, z, z + 0.9, 0.12, "plain/white"); } });
  kit.chimney([-1.58, -2.59], high + 0.6, 8.85, { wide: 0.65, deep: 0.65, skin: "brick/brick" });
  kit.fine(() => kit.box([-2.05, -3.06, 8.75], [-1.11, -2.12, 8.98], "brick/brick", { under: true }));
  // The veranda with arches between its posts, and the balcony on top.
  const V = [-4, -6.35, 3.6, -4.73];
  kit.veranda(V, { eave: 3.35, rise: 0.12, trim, skin: tin, posts: 4, steps: "front", gap: -2.45, foot: "brick", style: "bare", rails: false });
  kit.fine(() => {
    const a = [V[0] + 0.1, V[1] + 0.1], b = [V[2] - 0.1, V[1] + 0.1], l = b[0] - a[0];
    for (let i = 0; i < 3; i++) kit.arch(a, b, { at: ((i + 0.5) * l) / 3, foot: 0, wide: l / 3 - 0.35, high: 2.95, thick: 0.12, out: -0.03, skin: t, sides: 8, head: 0.5 });
    const c = [[V[0], -4.75], [V[0], V[1]], [V[2], V[1]], [V[2], -4.75]];
    for (let i = 1; i < 4; i++) kit.rail(c[i - 1], c[i], 3.5, { high: 0.85, skin: trim });
    for (const q of [c[1], [-1.45, V[1]], [1.05, V[1]], c[2]]) kit.post(q, 3.45, 4.45, 0.14, t);
  });
  // The bay on the east side with its own cornice, and the side porch behind it.
  kit.bay([3.79, 2.5], "right", { wide: 2.6, out: 1, high: 3.15, facade: kit.facade({ on: "plain", paint: trim, trim, bays: 1, window: "sash", foot: "brick" }), roof: "hip", rise: 0.25, skin: tin });
  kit.veranda([3.6, 4.85, 4.9, 8.2], { open: { right: true, back: true }, eave: 2.75, rise: 0.35, trim, steps: "right", foot: "boards" });
});

// The steep gable between them, the seventh house of the survey. It faces east to
// Second, u runs north. CK, CI and CO show the north side, CO and CP the gable.
register("denny-gable-house", (kit, record) => {
  const trim = record.trim ?? "grey", t = "plain/" + trim, M = [-3.4, -4.1, 3.4, 4.1], high = 4.58, rise = 3.44;
  const wall = boards(kit, trim, { storeys: 1, paint: "white" });
  kit.body([
    box(...M, high, { roof: "none" }),
    box(-2.4, 4.1, 2.35, 7.6, 1.95, { roof: "gable", ridge: "in", rise: 1.1, over: 0.2, trim }),
    box(-2.4, 7.6, 2.35, 10.9, 1.3, { roof: "lean", up: "front", rise: 0.75, over: 0.2, trim }),
  ], { dress: (s) => (s.mass.roof === "none" && (s.side === "front" || s.side === "back") ? null : wall) });
  const [F, R, B] = sides(...M);
  kit.wall(...F, high, wall, { gable: rise });
  kit.wall(...B, high, wall, { gable: rise });
  kit.gable(M, high, rise, { along: "v", over: 0.4, ends: [0.74, 0.74], skin: roof, trim });
  // Two tall windows side by side near the west end of the north wall, dark in CK and CI.
  for (const x of [4.95, 6.35]) hooded(kit, ...R, x, 1, 0.75, 2.05, { trim, w: 0.95, bars: [1, 2], lit: 0 });
  for (const x of [2.95, 3.85]) opening(kit, ...F, { x, y: 4.1, w: 0.6, h: 1.9, trim, bars: [1, 2] });
  for (const x of [3.4, 5.2]) opening(kit, ...F, { x, y: 0.6, w: 0.85, h: 1.8, trim, bars: [1, 2] });
  door(kit, ...F, { x: 1.4, w: 1, h: 2.1, light: 0.35, trim, paint: "brown" });
  opening(kit, ...B, { x: 3.4, y: 4.4, w: 0.8, h: 1.4, trim, bars: [2, 2] });
  opening(kit, [2.35, 4.1], [2.35, 7.6], { x: 2, y: 0.65, w: 0.75, h: 1, trim, bars: [2, 1] });
  // CI looks past this corner and has no porch on the front.
  kit.steps([-2, -4.1], [0, -1], { wide: 1.3, top: 0, skin: "deck/plank" });
  // An iron pipe with a wide cap, on the south slope. CI has it dark against the bay.
  kit.cylinder([-2, 0.23], high + 1.2, 8.85, 0.1, 0.1, { sides: 6, skin: "plain/iron" });
  kit.cylinder([-2, 0.23], 8.85, 9.15, 0.27, 0.24, { sides: 6, skin: "plain/iron" });
  // The tall flue of the kitchen.
  kit.box([1.2, 5, 2], [1.55, 5.35, 6.3], "plain/weathered");
});

// The hip house at the bend of Second below, with the bay of two floors on the street. It
// faces west, u runs south. CO shows its north side from near, CP and CK the bay.
register("denny-bay-house", (kit, record) => {
  const trim = record.trim ?? "tan", t = "plain/" + trim, M = [-4.65, -4.7, 5.45, 4.7], high = 7.74, rise = 1.96;
  const wall = boards(kit, trim, { storeys: 2, first: 3.9 });
  kit.body([
    box(...M, high, { storeys: 2, roof: "hip", rise, over: 0.65, trim: "white" }),
    box(-4.65, 4.7, 3, 8.9, 3.75, { roof: "hip", rise: 1.1, over: 0.35, trim: "white" }),
  ], { dress: () => wall });
  const [F, R, B, L] = sides(...M), o = { trim, bars: [2, 2] };
  hooded(kit, ...L, 2.25, 1, 4.75, 2, o); hooded(kit, ...L, 2.25, 2, 0.6, 2.15, { ...o, gap: 0.08 });
  hooded(kit, [-4.65, 8.9], [-4.65, 4.7], 3.2, 1, 0.6, 2.15, o);
  for (const x of [2.4, 7]) for (const [a, b] of [R, B]) hooded(kit, a, b, x, 1, 4.75, 2, o);
  for (const x of [2.4, 7]) hooded(kit, ...R, x, 1, 0.6, 2.15, o);
  hooded(kit, ...F, 7.6, 1, 4.75, 2, o);
  door(kit, ...F, { x: 7.6, w: 1.1, h: 2.3, light: 0.45, trim, paint: "brown" });
  // Single brackets far apart, under a wide eave.
  brackets(kit, [F, R, B, L], high, { trim, every: 2, out: 0.6, drop: 0.3, pairs: false, tall: 0.55 });
  // The bay has a flat front, a window on each side of it and panels between the floors.
  const Y = [-3.2, -6, 0.4, -4.7], light = "plain/white", face = boards(kit, "white", { foot: "boards" });
  const [front, right, , left] = sides(...Y);
  for (const [a, b] of [front, right, left]) {
    kit.wall(a, b, 7.2, face);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const x of l > 2 ? [0.95, 2.65] : [0.65]) for (const y of [0.75, 4.65]) opening(kit, a, b, { x, y, w: l > 2 ? 0.95 : 0.6, h: 2, trim: "white", bars: [1, 2] });
    kit.fine(() => { const p = kit.onWall(a, b); kit.bar(p, -0.1, l + 0.1, 3.35, 3.5, 0.22, light); kit.bar(p, 0, l, 4.2, 4.35, 0.08, light); });
  }
  kit.plane([[Y[0] - 0.25, Y[1] - 0.25, 7.2], [Y[2] + 0.25, Y[1] - 0.25, 7.2], [Y[2] + 0.25, Y[3], 7.3], [Y[0] - 0.25, Y[3], 7.3]], tin);
  kit.eaves([[Y[0] - 0.25, Y[3]], [Y[0] - 0.25, Y[1] - 0.25], [Y[2] + 0.25, Y[1] - 0.25], [Y[2] + 0.25, Y[3]]], 7.2, { trim: "white", deep: 0.2, over: 0, closed: false });
  kit.solid(...Y);
  // The veranda from the bay to the south-west corner, which CI has from near.
  kit.veranda([0.45, -5.95, 5.45, -4.7], { open: { front: true, right: true }, eave: 2.85, rise: 0.4, trim: "white", posts: 3, steps: "front", gap: 1.6, foot: "boards" });
  for (const [u, v, z] of [[-2.4, 0, 10.2], [-1.2, 4.3, 9.4], [0.6, 4.4, 9.6]]) kit.chimney([u, v], high, z, { wide: 0.5, deep: 0.5, skin: "brick/brick" });
});
