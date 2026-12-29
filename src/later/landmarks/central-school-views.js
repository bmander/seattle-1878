// Houses about Second Street and Pike in the picture that looks from Pike Street to the
// university, taken about 1883 (photograph BZ).
//
// Measured in BZ, whose camera is checked in seattle/fits/fit_central_school.py: the walls,
// eaves, ridges, chimneys, porches, windows and doors of the sides that look west and north.
// CI and CO show some of the same walls from the north. The plans are those of the Sanborn maps
// of 1884 and 1888. Guessed: the south and east sides, the colours, and the rooms behind.
// See docs/research/central-school-views.md.
//
// Everything here is written in the metres of the scene, x along Madison and y up toward Pike,
// and in elevations, as in below-the-school.js.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { door, opening, sides } from "./church-parts.js";

const SHINGLE = "roof/shingle";

// A window in a north wall at y: its middle, sill and head.
const north = ({ kit, X, Y, Z, trim }, y, x, sill, head, w = 0.85, more) =>
  opening(kit, [X(x + 3), Y(y)], [X(x - 3), Y(y)], { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more });

// A board under the eave between two others, all along the walls, as BZ has it on Second.
const frieze = ({ kit, trim, Z }, box, low, high, split) => kit.fine(() => {
  for (const [a, b] of sides(...box)) {
    const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = "plain/" + trim, m = split ? 2 : 1;
    kit.bar(p, 0, l, Z(high) - 0.08, Z(high), 0.09, t, { ends: false });
    kit.bar(p, 0, l, Z(low), Z(low) + 0.09, 0.07, t, { ends: false });
    for (const x of [0.12, ...(split ? [l / 2] : []), l - 0.12]) kit.bar(p, x - 0.12, x + 0.12, Z(low), Z(high), 0.06, t);
    for (let i = 0; i < m; i++) kit.bar(p, 0.24 + (i * l) / m, ((i + 1) * l) / m - 0.24, Z(low) + 0.09, Z(high) - 0.08, 0.025, t, { ends: false });
  }
});

// A porch along a west wall at x, from y0 to y1 and out to x0. Its roof falls to three sides from
// a short ridge at the wall between r0 and r1. The posts carry a beam and sawn brackets. `arch`
// is how far down and out a bracket reaches.
function westPorch({ kit, X, Y, Z, P, trim, deck, posts }, { x, x0, y0, y1, r0, r1, eave, ridge, floor, at, arch, rail = [], over = 0.28 }) {
  const t = "plain/" + trim, [o, s, n] = [x0 - over, y0 - over, y1 + over], q = (a, b, z) => [X(a), Y(b), Z(z)], tip = eave + 0.16;
  kit.plane([q(o, n, tip), q(o, s, tip), q(x, r0, ridge), q(x, r1, ridge)], SHINGLE);
  kit.plane([q(o, s, tip), q(x, s, tip), q(x, r0, ridge)], SHINGLE);
  kit.plane([q(x, n, tip), q(o, n, tip), q(x, r1, ridge)], SHINGLE);
  kit.plane([q(o, s, tip - 0.02), q(o, n, tip - 0.02), q(x, n, tip - 0.02), q(x, s, tip - 0.02)], "deck/white");
  for (const [a, b] of [[[o, n], [o, s]], [[o, s], [x, s]], [[x, n], [o, n]]]) kit.bar(kit.onWall(P(...a), P(...b)), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), Z(tip) - 0.13, Z(tip) + 0.02, 0.03, t);
  deck(x0, y0, x, y1, floor);
  const f = x0 + 0.09;
  posts(at.map((y) => [f, y]), floor, eave - 0.05, 0.14);
  posts([[x - 0.06, y0 + 0.1], [x - 0.06, y1 - 0.1]], floor, eave - 0.05, 0.12);
  kit.fine(() => {
    const z = Z(eave) - 0.02;
    kit.beam([X(f), Y(y0), z], [X(f), Y(y1), z], 0.12, 0.2, t);
    for (const y of [y0 + 0.09, y1 - 0.09]) kit.beam([X(f), Y(y), z], [X(x), Y(y), z], 0.12, 0.2, t);
    // The brackets: a quarter of an arch in steps, thick at the post.
    const bow = (px, py, dx, dy, reach) => {
      const m = 5, w = (i) => [1 - Math.cos((i * Math.PI) / 2 / m), 1 - Math.sin((i * Math.PI) / 2 / m)];
      const curve = Array.from({ length: m + 1 }, (_, i) => [w(i)[0] * reach, z - 0.1 - w(i)[1] * arch[0]]);
      const path = [[0, z - 0.1 - arch[0]], ...curve.slice(1), [0, z - 0.1]].map(([u, h]) => [X(px) + dx * u, Y(py) + dy * u, h]);
      for (const face of [path, [...path].reverse()]) kit.plane(face, t);
    };
    at.forEach((y, i) => {
      if (i) bow(f, y, 0, Math.sign(at[i - 1] - y), Math.min(arch[1], Math.abs(at[i - 1] - y) / 2));
      if (i < at.length - 1) bow(f, y, 0, Math.sign(at[i + 1] - y), Math.min(arch[1], Math.abs(at[i + 1] - y) / 2));
    });
    for (const y of [y0 + 0.09, y1 - 0.09]) { bow(f, y, 1, 0, arch[1]); bow(x - 0.06, y, -1, 0, arch[1]); }
    for (const [a, b] of rail) kit.rail([X(f), Y(a)], [X(f), Y(b)], Z(floor), { high: 0.75, skin: trim, pattern: "rail" });
  });
}

// 1422 Second, the southern one of two houses alike on the east side below Pike. Two storeys
// under a hipped roof with a tall chimney, two windows above, and a porch along the whole front.
register("cs-second-1422", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, stack } = t, [w, e, s, n] = [-194.9, -186.1, 268.4, 275.35];
  kit.body([part(w, s, e, n, -14.4, -13.15, { roof: "hip", storeys: 2, over: 0.42 })], { dress: (q) => (q.side === "left" || q.side === "back" ? plain : guess(2, q.long, 3)) });
  frieze(t, [X(w), Y(s), X(e), Y(n)], -15.2, -14.66, true);
  for (const y of [273.45, 270.4]) west(w, y, -16.85, -15.4, 0.86, { hood: 0.14 });
  for (const y of [273.55, 271.55]) west(w, y, -20, -18.35, 0.86, { bars: [1, 2] });
  door(kit, P(w, 270), P(w, 268.4), { x: 0.75, y: Z(-20.35), w: 0.88, h: 2.1, light: 0.35, trim, paint: "brown", ring: 0.13 });
  north(t, n, -193.25, -17, -15.4, 0.75);
  north(t, n, -190.2, -17, -15.4, 0.75);
  north(t, n, -193.2, -20, -18.3, 0.75);
  north(t, n, -190.4, -20, -18.3, 0.75);
  westPorch(t, { x: w, x0: -196.9, y0: 269, y1: 275.3, r0: 269.9, r1: 273.7, eave: -18.02, ridge: -17.25, floor: -20.4, at: [275.2, 273.3, 271.3, 269.1], arch: [0.7, 0.85] });
  // The low kitchen of the maps.
  kit.block({ at: P(-184.9, 271.9), size: [2.4, 5.6], high: Z(-17.6), rise: 0.8, roof: "lean", up: "left", trim, storeys: 1, facades: { front: guess(1, 2.4), back: guess(1, 2.4), right: guess(1, 5.6), left: null } });
  stack(-190.1, 271.35, -13.7, -11.75, { wide: 0.62, deep: 0.62 });
  kit.fine(() => kit.box([X(-190.1) - 0.46, Y(271.35) - 0.46, Z(-11.75)], [X(-190.1) + 0.46, Y(271.35) + 0.46, Z(-11.3)], "brick/darkbrick", { under: true }));
}));

// 1410 Second. Two storeys under a hipped roof, three windows above to the street, a porch, and
// a long low wing behind with a hipped roof of its own.
register("cs-second-1410", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, stack } = t, [w, e, s, n] = [-198.46, -192.1, 220.4, 229.4];
  const main = part(w, s, e, n, -14.92, -13.9, { roof: "hip", storeys: 2, over: 0.55 }), wing = part(-192.1, 221.6, -183.7, 229.38, -18.55, -17.5, { roof: "hip", storeys: 1, over: 0.4 });
  kit.body([main, wing], { dress: (q) => (q.side === "left" || q.side === "back" ? plain : guess(q.mass === main ? 2 : 1, q.long, 3)) });
  // One pale line under the eave.
  kit.fine(() => { for (const [a, b] of sides(X(w), Y(s), X(e), Y(n))) kit.bar(kit.onWall(a, b), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), Z(-15.72), Z(-15.42), 0.05, "plain/" + trim, { ends: false }); });
  for (const y of [227.85, 224.5, 222.1]) west(w, y, -17.65, -15.95, 0.84, { bars: [1, 2] });
  north(t, n, -193.85, -17.85, -15.98, 0.84, { bars: [3, 4] });
  north(t, n, -193.85, -20.87, -19, 0.84, { bars: [3, 4] });
  north(t, 229.38, -185.8, -20.8, -19.45, 0.78, { bars: [2, 2] });
  for (const x of [-189.93, -190.87]) north(t, 229.38, x, -20.8, -19.45, 0.78, { bars: [2, 2], ring: 0.09 });
  west(w, 228.1, -20.7, -19.2, 1.3, { bars: [2, 2] });
  door(kit, P(w, 226), P(w, 223), { x: 1.62, y: Z(-21.4), w: 0.85, h: 2, light: 0.3, trim, paint: "brown", ring: 0.12 });
  west(w, 222.38, -20.7, -19.2, 0.75, { bars: [2, 2] });
  westPorch(t, { x: w, x0: -200.4, y0: 221.3, y1: 229.7, r0: 222.1, r1: 227.5, eave: -18.68, ridge: -18, floor: -21.45, at: [229.5, 227.1, 224.3, 221.4], arch: [0.35, 0.4], rail: [[224.3, 221.4]] });
  stack(-195.25, 226.2, -14.6, -12.75, { wide: 0.6, deep: 0.6 });
  stack(-187.8, 225.5, -18.2, -16.85, { wide: 0.42, deep: 0.42 });
}));

// The meat market at Union Street, dark boards under one roof that climbs to the furniture store
// beside it, with a board front and an awning on posts over the walk. The kettle stood in the
// lean-to behind it.
register("cs-union-meat", house((t) => {
  const { kit, X, Y, Z, P, trim, west, lean, posts } = t, rough = kit.facade({ on: "clapboard", paint: "weathered", trim, bays: 0, corners: true, foot: "boards" });
  const [w, e, s, n] = [-135.5, -129.4, 195.05, 203.35];
  kit.block({ at: P((w + e) / 2, (s + n) / 2), size: [e - w, n - s], high: Z(-16.4), rise: 1.35, roof: "lean", up: "right", trim, over: 0.25, storeys: 1, facade: rough });
  kit.block({ at: P(-130.9, 207.4), size: [3, 8.1], high: Z(-17), rise: 0.8, roof: "lean", up: "right", trim, over: 0.2, storeys: 1, facades: { front: null, left: rough, back: rough, right: null } });
  west(w, 202.35, -18.5, -17.1, 0.75, { bars: [2, 2] });
  // The front to Union and its awning.
  kit.box([X(w) - 0.05, Y(s) - 0.12, Z(-16.5)], [X(e), Y(s), Z(-14.95)], "boards/weathered", { under: true });
  opening(kit, P(w, s), P(e, s), { x: 1.5, y: 0.7, w: 1.7, h: 1.7, trim, bars: [2, 2] });
  opening(kit, P(w, s), P(e, s), { x: 4.7, y: 0.7, w: 1.7, h: 1.7, trim, bars: [2, 2] });
  door(kit, P(w, s), P(e, s), { x: 3.1, y: 0, w: 1, h: 2.05, light: 0.4, trim, paint: "brown", ring: 0.12 });
  lean(w, 191.2, e, s, -15.95, -15.2, "back", { over: 0.1, skin: "boards/weathered" });
  posts([[w + 0.1, 191.3], [(w + e) / 2, 191.3], [e - 0.1, 191.3]], -20.2, -15.95, 0.13);
}));

// A shed of upright boards under one roof that falls to the west, pale at its south end.
register("cs-long-shed", house((t) => {
  const { kit, Y, Z, P, trim } = t, rough = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" }), pale = kit.facade({ on: "boards", paint: "white", trim, bays: 0, foot: "boards" });
  kit.block({ at: P(-157.4, 207), size: [3.4, 10.2], high: Z(-20.1), rise: 1.15, roof: "lean", up: "right", trim: "weathered", over: 0.15, skin: "boards/weathered", storeys: 1, facades: { front: pale, right: rough, back: rough, left: rough } });
  // The south end stands closed and pale, and the rest is open to the yard.
  kit.box([P(-159.16, 0)[0], Y(201.9), Z(-21.7)], [P(-159.1, 0)[0], Y(204.7), Z(-20.12)], "boards/white");
}));

// A white hut in the yard behind 1410 Second: a taller part with a door, and a low one beside it.
register("cs-yard-hut", house((t) => {
  const { kit, Z, P, trim } = t, white = kit.facade({ on: "boards", paint: "white", trim, bays: 0, foot: "boards" });
  kit.block({ at: P(-167.1, 229.5), size: [1.8, 2], high: Z(-19.62), rise: 0.12, roof: "lean", up: "right", trim, over: 0.06, storeys: 1, facade: white });
  kit.block({ at: P(-166.8, 227.2), size: [2.4, 2.6], high: Z(-20.12), rise: 0.6, roof: "lean", up: "right", trim, over: 0.12, storeys: 1, facade: white });
  door(kit, P(-168, 230.5), P(-168, 228.5), { x: 0.85, y: 0, w: 0.58, h: 1.5, light: 0, trim, paint: "brown", ring: 0.06 });
}));

// 1317 Third, on the west side. A steep gable with its ridge to the street, two small windows
// in the gable that looks to the bay, and a porch toward Third.
register("cs-third-1317", house((t) => {
  const { kit, Z, P, trim, plain, guess, part, west, lean, deck, posts } = t, [w, s, e, n] = [-134, 112.3, -126.4, 117.8];
  kit.body([part(w, s, e, n, -13.45, -10.55, { ridge: "across", storeys: 1, over: 0.4 })], { dress: (q) => (q.side === "left" ? plain : q.side === "back" ? plain : guess(1, q.long, 3)) });
  for (const y of [115.75, 113.85]) west(w, y, -14.35, -12.85, 0.7);
  for (const y of [116.5, 113]) west(w, y, -16.7, -15.3, 0.75);
  north(t, n, -128.4, -16.5, -14.8, 0.8);
  lean(e, s, e + 1.8, n, -14.5, -13.8, "left");
  posts([[e + 1.7, s + 0.1], [e + 1.7, (s + n) / 2], [e + 1.7, n - 0.1]], -16.6, -14.5, 0.12);
  deck(e, s, e + 1.8, n, -16.6);
  door(kit, P(e, s), P(e, n), { x: 2.75, y: Z(-16.6), w: 0.88, h: 2.05, light: 0.3, trim, paint: "brown", ring: 0.12 });
}));

// 1314 Third, on the bank above the street. A villa of two storeys under a low hipped roof with a
// wide eave, a small gable over the middle of each side, two pale chimneys and a flat porch.
register("cs-third-1314", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, stack, deck, posts } = t, [w, s, e, n] = [-96.8, 108.7, -89, 115.75], S = [X(w), Y(s), X(e), Y(n)], tt = "plain/" + trim;
  kit.body([part(w, s, e, n, -10.05, -8.65, { roof: "hip", storeys: 2, over: 0.6 })], { dress: (q) => (q.side === "left" || q.side === "back" ? plain : guess(2, q.long, 3)) });
  kit.block({ at: P(-86.3, 113.63), size: [5.4, 5.4], high: Z(-12.9), rise: 1.1, roof: "gable", ridge: "across", trim, over: 0.3, storeys: 1, facades: { front: guess(1, 5.4), back: guess(1, 5.4), right: plain, left: null } });
  // The wall rises into each small gable.
  const peak = (a, b, at) => {
    const p = kit.onWall(P(...a), P(...b)), z = Z(-10.35), h = 1.5, r = 1.75, o = 0.62;
    kit.plane([p(at - r, z, 0.03), p(at + r, z, 0.03), p(at, z + h, 0.03)], plain);
    for (const q of [-1, 1]) {
      const foot = p(at + q * (r + 0.4), z - 0.33 + 0.05, o), top = p(at, z + h + 0.06, o), back = p(at, z + h + 0.06, -2.3), low = p(at + q * (r + 0.4), z - 0.28, -0.2);
      kit.plane(q > 0 ? [foot, low, back, top] : [low, foot, top, back], SHINGLE);
      kit.fine(() => kit.beam(p(at + q * (r + 0.42), z - 0.36, o), p(at, z + h - 0.04, o), 0.06, 0.2, tt));
    }
  };
  peak([w, n], [w, s], 4.3);
  peak([e, n], [w, n], 3.7);
  kit.fine(() => { for (const [a, b] of sides(...S)) kit.bar(kit.onWall(a, b), 0, Math.hypot(b[0] - a[0], b[1] - a[1]), Z(-10.55), Z(-10.28), 0.07, tt, { ends: false }); });
  for (const y of [113.8, 112, 110.2]) west(w, y, -12.35, -10.7, 0.62, { bars: [2, 2], head: "segment" });
  for (const y of [114.4, 112.2]) west(w, y, -15.7, -13.8, 0.7, { head: "segment" });
  door(kit, P(w, 111.5), P(w, 108.7), { x: 1.4, y: Z(-16), w: 0.95, h: 2.1, light: 0.35, trim, paint: "brown", ring: 0.13 });
  for (const x of [-91.1, -93]) north(t, n, x, -12.4, -10.6, 0.7);
  north(t, n, -92.6, -15.5, -13.65, 0.8);
  // The porch before the front, flat above.
  const roof = (x0, y0, x1, y1, z) => { kit.box([X(x0) - 0.25, Y(y0) - 0.25, Z(z) - 0.38], [X(x1) + 0.05, Y(y1) + 0.25, Z(z)], tt, { under: true }); };
  roof(-98.9, 108.8, w, 114.3, -12.45);
  deck(-98.9, 108.8, w, 114.3, -16);
  posts([[-98.8, 108.9], [-98.8, 111.5], [-98.8, 114.2], [-97, 114.2], [-97, 108.9]], -16, -12.8, 0.16);
  // The one at the north side, toward the back.
  roof(-91.5, 115.75, -88.9, 117.4, -13.15);
  posts([[-91.4, 117.3], [-89, 117.3]], -16, -13.5, 0.13);
  deck(-91.5, 115.75, -88.9, 117.4, -16);
  stack(-93.9, 112.2, -9.2, -7.45, { wide: 0.5, deep: 0.5, skin: "brick/white" });
  stack(-89.8, 113.2, -9.8, -8.2, { wide: 0.5, deep: 0.5, skin: "brick/white" });
}));

// The white house on the corner of Third and Union, one and a half storeys under a steep gable
// that looks to the bay, with a wing toward Union.
register("cs-third-union", house((t) => {
  const { kit, Z, P, trim, plain, guess, part, west } = t, [w, s, e, n] = [-98.8, 160.4, -89.5, 166.15];
  kit.body([part(w, s, e, n, -12.6, -8.35, { ridge: "across", storeys: 1.5, over: 0.42 }), part(-94.2, 164.5, -89.5, 171.3, -12.6, -9, { ridge: "in", storeys: 1.5, over: 0.35 })], { dress: (q) => (q.side === "left" ? plain : guess(1.5, q.long, 3)) });
  for (const y of [164.67, 162.6]) west(w, y, -13, -11.35, 0.86, { bars: [2, 2] });
  for (const y of [164.7, 162]) west(w, y, -16, -14.3, 0.85);
  kit.block({ at: P(-86.9, 168.4), size: [5.2, 5.8], high: Z(-13.2), rise: 1.2, roof: "gable", ridge: "across", trim, over: 0.3, storeys: 1, facades: { front: guess(1, 8), back: guess(1, 8), right: plain, left: null } });
  door(kit, P(-94.2, 171.3), P(-94.2, 166.2), { x: 3.4, y: Z(-16.3), w: 0.88, h: 2.05, light: 0.3, trim, paint: "brown", ring: 0.12 });
}));

// The hut at the end of the garden of 614 Madison: pale upright boards of uneven height with a
// black opening, under loose boards that lie across it.
register("cs-garden-hut", house((t) => {
  const { kit, X, Y, Z } = t, [w, s, e, n] = [253.45, -213, 256.15, -211.2], boards = "boards/weathered";
  kit.box([X(w), Y(s), Z(17.7)], [X(255.02), Y(s) + 0.05, Z(19.02)], boards);
  kit.box([X(255.48), Y(s), Z(17.7)], [X(e), Y(s) + 0.05, Z(18.98)], boards);
  kit.box([X(255.02), Y(s) + 0.35, Z(17.7)], [X(255.48), Y(s) + 0.4, Z(19)], "plain/black");
  for (const x of [w, e - 0.05]) kit.box([X(x), Y(s), Z(17.6)], [X(x) + 0.05, Y(n), Z(19)], boards);
  kit.box([X(w), Y(n) - 0.05, Z(17.6)], [X(e), Y(n), Z(19.15)], boards);
  for (let k = 0; k < 11; k++) {
    const x = w + 0.1 + k * 0.255, skew = 0.3 * (kit.rand() - 0.5);
    kit.beam([X(x), Y(s) - 0.15 - 0.3 * kit.rand(), Z(19.05)], [X(x + skew), Y(n) + 0.1 + 0.4 * kit.rand(), Z(19.2)], 0.22, 0.035, "plain/weathered");
  }
}));

// The long house at Seventh and Seneca, with its side to the south. A tall stove pipe stands
// before the ridge and two small windows lie close under the eave.
register("cs-seventh-1116", house((t) => {
  const { kit, part, plain, guess, south, trim, X, Y, Z } = t;
  kit.body([
    part(250.55, -83, 262.65, -77, 13.55, 16.9, { ridge: "across", storeys: 1, over: 0.35 }),
    part(262.65, -84.4, 263.85, -80.6, 13.5, 14.85, { storeys: 1, roof: "lean", up: "left", over: 0.25 }),
  ], { dress: (s) => (s.side === "front" ? plain : guess(1, s.long, 3)) });
  for (const x of [255, 257.8]) south(-83, x, 12.55, 13.15, 0.7, { bars: [2, 1] });
  south(-83, 260.2, 11.4, 12.9, 0.8);
  kit.post([X(256.35), Y(-81.6)], Z(14.8), Z(17.95), 0.2, "plain/black");
}));

// Two sheds on the alley west of Seventh, in BY. Both have roofs of old boards, pale in the sun.
const shed = (t) => t.kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
register("cs-alley-shed", house((t) => {
  const { kit, Z, P } = t;
  kit.block({ at: P(223.6, -87.9), size: [4.4, 5.2], high: Z(14), rise: 1.5, roof: "lean", up: "back", trim: "weathered", over: 0.2, skin: "boards/weathered", storeys: 1, facade: shed(t) });
}));

// Behind the garden of 614 Spring. A white board runs under the eave and another along the top of the boards below it.
register("cs-spring-shed", house((t) => {
  const { kit, X, Y, Z, P } = t, [w, s, e, n] = [239.3, -103, 243.8, -100.6], rough = shed(t);
  kit.block({ at: P((w + e) / 2, (s + n) / 2), size: [e - w, n - s], high: Z(15.95), rise: 0.95, roof: "lean", up: "back", trim: "white", over: 0.2, skin: "boards/weathered", storeys: 1, facades: { front: null, right: rough, back: rough, left: rough } });
  kit.wall(P(w, s), P(e, s), Z(15.25), rough, { from: 0, foot: 0, relief: false });
  kit.box([X(w), Y(s) - 0.05, Z(15.15)], [X(e), Y(s), Z(15.38)], "plain/white");
}));

// Open to the south under the roof. Its east half is on the map of 1888 and stands behind bushes in BY.
register("cs-alley-open-shed", house((t) => {
  const { kit, Z, P } = t, rough = shed(t);
  kit.block({ at: P(231.7, -18.7), size: [3.6, 4], high: Z(8.65), rise: 1.7, roof: "gable", ridge: "across", trim: "weathered", over: 0.25, skin: "boards/weathered", storeys: 1, facades: { front: null, right: rough, back: rough, left: rough } });
  kit.block({ at: P(235.5, -18.4), size: [4, 3], high: Z(8.2), rise: 0.7, roof: "lean", up: "back", trim: "weathered", over: 0.15, skin: "boards/weathered", storeys: 1, facade: rough });
}));
