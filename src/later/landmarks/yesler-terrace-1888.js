// The houses on the hillside below Seventh Street, between Jefferson and James, and three on
// James Street, as photographs CE (about 1885) and CM (winter of 1887 to 1888) show them from
// a place on Jefferson near Seventh.
//
// Measured in both pictures: walls, eaves, ridges, chimneys, and the windows of the sides that
// look south and east. The plan is that of the Sanborn map of 1888. What CM has and CE does
// not have stands from the year between them. Guessed: the north and west sides, and the
// paint, since the pictures give only light and dark. docs/research/yesler-terrace-1888.md
//
// Everything here is written in the metres of the scene, x along James and y up toward Pike,
// and in elevations. A record gives the middle of its house and the floor.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { brackets, door, opening, sides } from "./church-parts.js";

const SHINGLE = "roof/shingle", ADDED = 1886.5, END = 1915;

// A window in an east wall at x: its middle, sill and head.
const east = ({ kit, X, Y, Z, trim }, x, y, sill, head, w = 0.85, more) =>
  opening(kit, [X(x), Y(y - 3)], [X(x), Y(y + 3)], { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more });
// Upright boards from the ground up to z, along a line of the plan.
const boarding = ({ kit, X, Y, Z }, line, foot, top, paint = "weathered") => {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]].map(([x, y]) => [X(x), Y(y)]);
    kit.plane([[...a, Z(foot)], [...b, Z(foot)], [...b, Z(top)], [...a, Z(top)]], "boards/" + paint);
  }
};
// Four corner boards and a board under the eave, darker than the wall.
const edges = ({ kit, X, Y, Z }, [x0, y0, x1, y1], low, high, skin = "plain/grey", wide = 0.16) => kit.fine(() => {
  for (const [a, b] of sides(X(x0), Y(y0), X(x1), Y(y1))) {
    const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const x of [0, l - wide]) kit.bar(p, x, x + wide, Z(low), Z(high) - 0.02, 0.045, skin);
  }
});

// 622 Jefferson, the white house in front. Its south wall has two windows at the east end and
// nothing else. The roof runs down behind over a lower part. The porch is on the west side.
register("jefferson-622", house((t) => {
  const { kit, X, Y, Z, P, trim, guess, dress, part, south, lean, deck, posts } = t;
  const W = [230.98, -684.97, 239.5, -679.75], floor = 13.54, eave = 18.44;
  kit.body([
    part(...W, eave, 20.52, { roof: "gable", ridge: "across", over: 0.42 }),
    part(234.09, -679.75, 239.5, -676.36, 16.54, eave, { roof: "lean", over: 0.3 }),
  ], { dress: dress(["front", "right"], 1, 3) });
  edges(t, W, floor, eave);
  // Four panes over four, in wide dark casings.
  for (const x of [236.38, 238.12]) south(W[1], x, 14.33, 16.05, 0.78, { ring: 0.19, trim: "grey", sash: "white", bars: [2, 4], hood: 0 });
  east(t, W[2], -682.2, 17.35, 17.95, 0.55, { bars: [1, 2] });
  east(t, W[2], -678.4, 14.2, 15.6, 0.7, { trim: "grey", sash: "white" });
  // The porch: one roof that leans on the wall, two posts, a cut board under the eave.
  lean(229.55, -685.0, W[0], -680.6, 16.72, 17.66, "right", { over: 0.16 });
  posts([[229.68, -684.9], [229.68, -682.95], [229.68, -680.75]], floor, 16.7, 0.14);
  deck(229.55, -685.0, W[0], -680.6, floor - 0.03);
  kit.fine(() => {
    const a = [X(229.68), Y(-684.93)], b = [X(W[0]), Y(-684.93)], c = [X(229.6), Y(-680.65)], d = [X(229.6), Y(-684.93)];
    for (const [p, q] of [[a, b], [c, d]]) {
      kit.beam([...p, Z(16.62)], [...q, Z(16.62)], 0.07, 0.26, "plain/" + trim);
      kit.screen([...p, Z(16.2)], [...q, Z(16.2)], 0.3, "fringe", trim);
    }
  });
  kit.steps(P(230.25, -685.0), [0, -1], { wide: 1.45, top: Z(floor - 0.03), skin: "plank", sides: "weathered", tread: 0.3 });
  door(kit, P(W[0], -681.2), P(W[0], -684.4), { x: 1.4, w: 0.9, h: 2.05, light: 0.3, trim, paint: "brown" });
  // In CM a heap of grubbed roots with two bare trunks on it lies in the open street in front,
  // and a white stone by the gate. The stump before the camera was cleared after CE.
  kit.during(ADDED, 1889.5, () => kit.fine(() => {
    const log = (x, y, z, run, turn, tip, r, skin) => {
      const a = (turn * Math.PI) / 180, [dx, dy] = [(Math.cos(a) * run) / 2, (Math.sin(a) * run) / 2], g = kit.ground(X(x), Y(y));
      kit.beam([X(x) - dx, Y(y) - dy, g + z], [X(x) + dx, Y(y) + dy, g + z + tip], 2 * r, 2 * r, "plain/" + skin);
    };
    for (let i = 0; i < 34; i++) {
      const [k, q, h] = [(i * 0.618) % 1, (i * 0.755) % 1, (i * 0.377) % 1];
      log(235.4 + k * 4.4, -716.3 + q * 2.6, 0.05 + 0.5 * h * (1 - Math.abs(2 * k - 1)), 0.7 + 1.5 * q, i * 67, 0.5 * (h - 0.4), 0.04 + 0.06 * h, i % 3 ? "brown" : "weathered");
    }
    log(238.0, -715.2, 0.35, 2.6, 28, 0.55, 0.11, "weathered");
    log(236.6, -715.9, 0.4, 1.7, 40, 0.3, 0.08, "grey");
    const [x, y] = P(226, -697.7), g = kit.ground(x, y);
    kit.box([x - 0.32, y - 0.2, g - 0.1], [x + 0.32, y + 0.2, g + 0.28], "plain/white");
  }));
}));

// The shed behind 622 Jefferson, a wall of tall boards with a pale door.
register("jefferson-622-shed", house((t) => {
  const { kit, X, Y, Z, guess } = t, S = [237, -675.2, 242.9, -671.1], top = 16.25, wall = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  kit.block({ at: [X((S[0] + S[2]) / 2), Y((S[1] + S[3]) / 2)], size: [S[2] - S[0], S[3] - S[1]], high: Z(top) - 0.25, rise: 0.25, roof: "lean", ridge: "across", up: "back", over: 0.12, trim: "weathered", facade: wall });
  const p = kit.onWall([X(S[0]), Y(S[1])], [X(S[2]), Y(S[1])]);
  kit.plane([p(2.98, Z(13.15), 0.05), p(3.76, Z(13.15), 0.05), p(3.76, Z(15.25), 0.05), p(2.98, Z(15.25), 0.05)], "boards/grey");
  kit.fine(() => { for (const z of [13.6, 15]) kit.bar(p, 2.86, 3.2, Z(z), Z(z) + 0.06, 0.08, "iron"); });
}));

// 507½ Seventh, behind the porch. In CE a white wall of upright boards with one window. In CM
// a lower roof has been put on in front of it, and the new wall is unpainted.
register("seventh-507-half", house((t) => {
  const { kit, X, Y, Z, P, dress, part, south } = t, W = [222.83, -666.24, 229.89, -661.18];
  const white = kit.facade({ on: "boards", paint: "white", trim: "white", bays: 0, corners: true, foot: "boards" });
  const usual = dress([], 1);
  kit.body([part(...W, 13.07, 16.32, { roof: "gable", ridge: "across", over: 0.4 })], { dress: (s) => (s.side === "front" ? white : usual(s)) });
  kit.during(1850, ADDED, () => south(W[1], 224.5, 11.95, 12.72, 0.76, { bars: [2, 1], trim: "white" }));
  kit.during(ADDED, END, () => {
    kit.plane([[X(222.35), Y(-665.0), Z(14.62)], [X(222.35), Y(-667.75), Z(13.24)], [X(230.2), Y(-667.75), Z(13.24)], [X(230.2), Y(-665.0), Z(14.62)]], SHINGLE);
    boarding(t, [[222.83, -665.4], [222.83, -667.4], [229.89, -667.4], [229.89, -665.4]], 9.4, 13.25);
    kit.fine(() => { kit.beam([X(222.35), Y(-667.75), Z(13.2)], [X(230.2), Y(-667.75), Z(13.2)], 0.05, 0.16, "plain/white"); kit.beam([X(222.35), Y(-665), Z(14.58)], [X(222.35), Y(-667.75), Z(13.2)], 0.05, 0.16, "plain/white"); });
    south(-667.4, 224.86, 11.9, 12.66, 0.72, { bars: [2, 1], trim: "weathered" });
    kit.solid(X(222.83), Y(-667.4), X(229.89), Y(-666.2));
  });
}));

// The small gable on the alley, with a long lean-to that reaches out before it.
register("alley-cottage", house((t) => {
  const { kit, X, Y, Z, P, dress, part, south, stack } = t, W = [209.69, -662.82, 212.8, -654.9], L = [212.8, -665.83, 216.02, -653.89];
  kit.body([
    part(...W, 9.5, 11.51, { roof: "gable", ridge: "in", over: 0.3 }),
    part(...L, 9.21, 10.45, { roof: "lean", up: "left", over: 0.25 }),
  ], { dress: dress(["front"], 1) });
  south(W[1], 211.62, 7.45, 9.2, 0.72, { bars: [2, 3] });
  kit.fine(() => kit.box([X(212.02), Y(W[1]) - 0.12, Z(7.45)], [X(212.38), Y(W[1]) - 0.02, Z(9.2)], "plain/white"));
  // Rows of small square panes in the east wall, over the fence.
  for (const y of [-657.2, -655.6]) east(t, L[2], y, 7.9, 8.75, 1.2, { bars: [4, 2], ring: 0.08 });
  stack(211.24, -656.1, 11, 12.45, { wide: 0.5, deep: 0.5 });
  stack(215.0, -664.8, 9.2, 10.65, { wide: 0.62, deep: 0.55, skin: "brick/pinkbrick" });
  kit.during(1850, ADDED, () => kit.cylinder([X(215.0), Y(-664.8)], Z(10.6), Z(11.8), 0.09, 0.09, { sides: 7, skin: "iron" }));
  // A rough roof of boards before the lean-to, in CM only.
  kit.during(ADDED, END, () => {
    kit.plane([[X(212.3), Y(-667.0), Z(9.45)], [X(215.9), Y(-667.0), Z(8.7)], [X(215.9), Y(-665.83), Z(8.95)], [X(212.3), Y(-665.83), Z(9.7)]], "boards/weathered");
    kit.fine(() => { for (const [x, z] of [[212.4, 9.4], [215.8, 8.7]]) kit.post(P(x, -666.9), kit.ground(...P(x, -666.9)) - 0.2, Z(z), 0.1, "weathered"); });
  });
}));

// 516 Sixth. The gable looks south, and the roof runs lower to the east.
register("sixth-516", house((t) => {
  const { kit, X, Y, Z, dress, part, south, stack, lean, deck, posts } = t, W = [181.08, -650.32, 186.1, -643.13];
  kit.body([
    part(...W, 3.32, 5.18, { roof: "gable", ridge: "in", over: 0.4 }),
    part(186.1, -650.32, 188.9, -643.13, 2.35, 3.32, { roof: "lean", up: "left", over: 0.3 }),
  ], { dress: dress(["front"], 1) });
  south(W[1], 184.15, 1.55, 2.95, 0.95, { trim: "grey", sash: "grey" });
  south(W[1], 187.4, 1.3, 2.2, 0.8, { trim: "grey" });
  stack(184.0, -644.8, 4, 6.2, { wide: 0.5, deep: 0.5 });
  // The porch of the map, on the north side.
  lean(181.3, -643.13, 187, -641.3, 3.0, 3.4, "front");
  deck(181.3, -643.13, 187, -641.3, 0.95);
  posts([[181.4, -641.4], [184.1, -641.4], [186.9, -641.4]], 0.95, 3.0);
}));

// 600 Jefferson, at the lower left of CM. Dark casings, a gable to the east.
register("jefferson-600", house((t) => {
  const { kit, X, Y, Z, dress, part, south, stack, lean, posts } = t, W = [186.49, -684.26, 197.14, -678.88], look = { trim: "brown", sash: "white", ring: 0.15 };
  kit.body([part(...W, 8.02, 10.6, { roof: "gable", ridge: "across", over: 0.6 })], { dress: dress(["front", "right"], 1.5, 3) });
  edges(t, W, 3.7, 8.02, "plain/brown", 0.13);
  south(W[1], 192.12, 4.1, 6.1, 0.85, look);
  south(W[1], 194.68, 4.1, 6.1, 0.58, { ...look, bars: [1, 2] });
  south(W[1], 189.2, 4.1, 6.1, 0.85, look);
  south(W[1], 192.4, 6.95, 7.68, 0.72, { ...look, bars: [2, 1] });
  east(t, W[2], -683.15, 4.4, 6.35, 0.9, look);
  east(t, W[2], -680.05, 4.45, 6.4, 0.9, look);
  east(t, W[2], -681.55, 7.08, 9.1, 0.88, look);
  stack(193.9, -681.7, 10.2, 12.3, { wide: 0.5, deep: 0.5 });
  // A roof on one post at the back corner.
  lean(195.2, -678.88, 197.7, -676.9, 6.3, 6.6, "front", { over: 0.1, trim: "weathered" });
  posts([[195.3, -677], [197.6, -677]], 2.6, 6.3, 0.1);
}));

// 511 Seventh, the tall white house at the right edge, on a basement of upright boards.
register("seventh-511", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, south, lean, deck, posts } = t, W = [238.76, -659.2, 248.73, -653.84], floor = 15.8;
  kit.body([part(...W, 20.49, 22.98, { roof: "gable", ridge: "across", over: 0.45 })], { dress: dress(["front"], 1.5, 3.2) });
  edges(t, W, floor, 20.49);
  for (const x of [241.95, 244.3]) south(W[1], x, 19.4, 20.2, 0.62, { bars: [2, 1], trim: "grey", sash: "slate", ring: 0.13 });
  south(W[1], 244.12, 16.68, 18.45, 0.8, { trim: "grey", sash: "slate", ring: 0.16 });
  // The porch in the corner by the street, which only CE has whole.
  lean(245.05, -661.0, 248.6, W[1], 18.45, 18.95, "back", { over: 0.12, trim: "weathered" });
  posts([[245.15, -660.9], [246.9, -660.9], [248.5, -660.9]], floor, 18.4, 0.12);
  deck(245.05, -661.0, 248.6, W[1], floor);
  door(kit, P(243.7, W[1]), P(249, W[1]), { x: 3.2, w: 0.9, h: 2.05, light: 0.3, trim, paint: "brown" });
  kit.fine(() => { for (const z of [16.95]) kit.beam([X(245.1), Y(-660.95), Z(z)], [X(248.55), Y(-660.95), Z(z)], 0.05, 0.16, "plain/weathered"); });
  // The basement has a doorway at its west end, and open boards beside it.
  const p = kit.onWall(P(W[0], W[1]), P(W[2], W[1]));
  kit.plane([p(0.38, Z(13.2), 0.04), p(1.32, Z(13.2), 0.04), p(1.32, Z(15.45), 0.04), p(0.38, Z(15.45), 0.04)], "plain/black");
  kit.fine(() => { for (const s of [0.28, 1.32]) kit.bar(p, s, s + 0.1, Z(13.2), Z(15.5), 0.07, "plain/weathered"); });
}));

// The boarding house, 603 James. Two hipped roofs meet over it. Brackets stand in pairs under
// the eave, and the porch on the street and on Sixth carries a railing of three boards.
register("james-603", house((t) => {
  const { kit, X, Y, Z, P, trim, guess, dress, part, south, stack } = t, A = [183.12, -632.29, 192.72, -616.65], B = [192.72, -626.3, 198.89, -616.65], floor = -0.35, eave = 7.12;
  // The west part first, then the east part that runs into it with a ridge of the same height.
  kit.body([
    part(...A, eave, 9.42, { roof: "none", storeys: 2 }),
    part(...B, eave, 9.42, { roof: "none", storeys: 2 }),
  ], { dress: dress(["front", "right"], 2, 3.6) });
  const o = 0.6, low = Z(eave - 0.18), top = Z(9.42), [w, s, m, n, e, f] = [X(A[0]) - o, Y(A[1]) - o, X(A[2]) + o, Y(A[3]) + o, X(B[2]) + o, Y(B[1]) - o];
  const r = X((A[0] + A[2]) / 2), g = Y(-626.9), h = (f + n) / 2, q = X(194.1);
  const S = (...p) => kit.plane(p, SHINGLE);
  S([w, s, low], [m, s, low], [r, g, top]);
  S([m, s, low], [m, f, low], [r, h, top], [r, g, top]);
  S([m, f, low], [e, f, low], [q, h, top], [r, h, top]);
  S([e, f, low], [e, n, low], [q, h, top]);
  S([e, n, low], [w, n, low], [r, h, top], [q, h, top]);
  S([w, n, low], [w, s, low], [r, g, top], [r, h, top]);
  // The boards under the wide eave.
  kit.plane([[w, s, low], [w, n, low], [m, n, low], [m, s, low]], "plain/" + trim);
  kit.plane([[m, f, low], [m, n, low], [e, n, low], [e, f, low]], "plain/" + trim);
  kit.eaves([[w, s], [m, s], [m, f], [e, f], [e, n], [w, n]], low, { trim, over: 0, deep: 0.16 });
  kit.fine(() => {
    for (const [a, b] of [[[m, s], [r, g]], [[w, s], [r, g]], [[e, f], [q, h]], [[e, n], [q, h]]]) kit.beam([...a, low + 0.05], [...b, top + 0.05], 0.12, 0.05, "plain/grey", { ends: false });
  });
  brackets(kit, [[P(A[0], A[1]), P(A[2], A[1])], [P(A[2], A[1]), P(A[2], B[1])], [P(B[0], B[1]), P(B[2], B[1])], [P(B[2], B[1]), P(B[2], B[3])]], Z(eave) - 0.1, { trim, every: 3.1, out: 0.5, drop: 0.08, tall: 0.42 });
  const look = { bars: [2, 4], ring: 0.15, trim: "grey", sash: "white" };
  for (const x of [184.85, 187.88, 191.05]) south(A[1], x, 4.42, 6.12, 0.92, look);
  for (const x of [188.1, 189.52]) south(A[1], x, 1.2, 2.7, 0.8, look);
  for (const x of [194.4, 197.4]) south(B[1], x, 4.5, 6.15, 0.92, look);
  south(B[1], 196, 0.7, 2.6, 0.92, look);
  for (const y of [-629.1, -627.2]) east(t, A[2], y, 4.35, 5.85, 0.85, look);
  for (const y of [-621.4, -618.3]) east(t, B[2], y, 4.3, 6.05, 0.85, look);
  stack(185.4, -629.5, 7.4, 9.8, { wide: 0.75, deep: 0.6 });
  stack(196.4, -621.5, 8.4, 10.35, { wide: 0.6, deep: 0.6 });
  // CM has a pale board on the ridge, on two short posts. What it says cannot be read.
  kit.during(ADDED, END, () => kit.fine(() => {
    kit.box([X(187.86), Y(-626.6), Z(9.55)], [X(187.94), Y(-623.6), Z(10.05)], "plain/white");
    for (const y of [-626.3, -623.9]) kit.post(P(187.9, y), Z(9.3), Z(9.8), 0.08, "weathered");
  }));
  // Porch along the street and along Sixth, its roof a gallery.
  const walk = 3.25;
  for (const [x0, y0, x1, y1] of [[181.0, -632.6, 183.12, -614.8], [183.12, -616.65, 198.89, -614.8]]) {
    kit.flat([P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], Z(walk), "tinroof/tin");
    kit.plane([[X(x0), Y(y0), Z(walk) - 0.16], [X(x0), Y(y1), Z(walk) - 0.16], [X(x1), Y(y1), Z(walk) - 0.16], [X(x1), Y(y0), Z(walk) - 0.16]], "plain/" + trim);
    t.deck(x0, y0, x1, y1, floor - 0.05);
  }
  const line = [[183.1, -632.5], [181.1, -632.5], [181.1, -614.9], [198.8, -614.9], [198.8, -616.6]];
  for (let i = 1; i < line.length; i++) kit.beam([...P(...line[i - 1]), Z(walk) - 0.1], [...P(...line[i]), Z(walk) - 0.1], 0.1, 0.26, "plain/" + trim);
  posts603(t, line, floor, walk);
  kit.steps(P(186.5, -614.8), [0, 1], { wide: 1.8, top: Z(floor - 0.05), rails: trim });
}));
function posts603({ kit, P, Z, trim }, line, floor, walk) {
  kit.fine(() => {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 2.6));
      for (let k = i === 1 ? 0 : 1; k <= n; k++) kit.post(P(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n), Z(floor - 0.05), Z(walk) + 1.1, 0.13, trim);
      for (const h of [0.35, 0.68, 1.02]) kit.beam([...P(...a), Z(walk) + h], [...P(...b), Z(walk) + h], 0.04, 0.15, "plain/" + trim);
    }
  });
}

// 512 James. In CE a plain building with wide arched openings in its front and in its east end.
// In CM a white cottage with a steep gable in the middle of the front and cut boards along
// every gable. The long part behind, with porches, is in both.
register("james-512", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, south, lean, posts, deck, stack } = t, W = [108.51, -590.01, 118.73, -584.64], floor = -8.35, look = { trim: "white", sash: "white", bars: [2, 2], ring: 0.12 };
  const back = part(110.7, -584.64, 116.1, -573.6, -4.95, -2.35, { roof: "gable", ridge: "in", over: 0.3 });
  const front = (verge) => part(...W, -5.1, -2.05, { roof: "gable", ridge: "across", over: 0.35, ...verge });
  const arch = { head: "segment", trim: "white", sash: "grey", bars: [3, 3], hood: 0 };
  kit.during(1850, ADDED, () => {
    kit.body([front({}), back], { dress: dress(["front", "right"], 1.5, 2.6) });
    for (const x of [110.6, 113.5, 116.3]) south(W[1], x, -8, -6.3, 2.2, arch);
    for (const y of [-588.75, -586.3]) east(t, W[2], y, -8.1, -6.1, 1.6, arch);
    east(t, W[2], -587.5, -4.85, -3.55, 0.7, look);
  });
  kit.during(ADDED, END, () => {
    kit.body([front({ verge: "fringe" }), back, part(111.85, -590.05, 115.3, -588.4, -5.1, -1.85, { roof: "gable", ridge: "in", over: 0.28, verge: "fringe" })], { dress: dress(["front", "right"], 1.5, 2.6) });
    kit.fine(() => { for (const [x, y] of [[113.57, -590.3], [118.95, -587.3]]) { kit.post(P(x, y), Z(-2.4), Z(-1.05), 0.08, trim); kit.box([X(x) - 0.08, Y(y) - 0.08, Z(-1.3)], [X(x) + 0.08, Y(y) + 0.08, Z(-1.15)], "plain/" + trim); } });
    south(W[1] - 0.05, 113.57, -5.05, -3.3, 0.75, { ...look, head: "pointed" });
    south(W[1], 110.1, -8, -6.4, 0.85, look);
    for (const x of [115.95, 117.45]) south(W[1], x, -8, -6.4, 0.8, look);
    east(t, W[2], -586.95, -5.15, -3.15, 0.85, { ...look, head: "pointed" });
    east(t, W[2], -588.4, -8, -6.2, 0.85, look);
    // The bay under the steep gable, with a flat hood on brackets.
    kit.bay(P(113.57, W[1]), "front", { wide: 2.7, out: 1.05, high: Z(-6.05), rise: 0.35, facade: kit.facade({ on: "clapboard", paint: "white", trim, storeys: 1, bays: 1, window: "cottage", foot: "boards" }) });
    brackets(kit, [[P(112.1, -591.1), P(115.05, -591.1)]], Z(-5.9), { trim, every: 1.4, out: 0.3, tall: 0.35, pairs: false });
  });
  for (const [x0, x1, up] of [[116.1, 118.1, "left"], [109.1, 110.7, "right"]]) {
    lean(x0, -584.64, x1, -574, -5.95, -5.1, up);
    deck(x0, -584.64, x1, -574, floor);
    const x = up === "left" ? x1 - 0.1 : x0 + 0.1;
    posts([-584.4, -581.8, -579.2, -576.6, -574.1].map((y) => [x, y]), floor, -5.95);
  }
  stack(113.4, -582.5, -2.6, -0.9, { wide: 0.5, deep: 0.5 });
}));

// 514 and 516 James, twins being built in CM. Dark walls, the gable cut back over a pair of
// windows, a porch, and a lower part behind. The lumber lay about them until the spring.
const twin = (W, floor, eave, rise, clip, back) => house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, south, lean, posts, deck } = t, m = (W[0] + W[2]) / 2, look = { bars: [1, 2], ring: 0.12, trim, sash: trim };
  // The walls were dark in CM. In CZ, three years later, they are lighter.
  const paint = (paint) => kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "boards" });
  for (const [from, to, coat] of [[1850, 1888.3, "brown"], [1888.3, END, "tan"]]) kit.during(from, to, () => {
    const usual = dress([], 2, 3.1), bare = paint(coat);
    kit.body([
      part(...W, eave, eave + rise, { roof: "gable", ridge: "in", clip, over: 0.4, storeys: 2 }),
      part(W[0], W[3], W[2], back, eave - 2.75, eave - 1.45, { roof: "lean", up: "front", over: 0.3 }),
    ], { dress: (s) => (["front", "right"].includes(s.side) || coat === "brown" ? bare : usual(s)) });
  });
  for (const s of [-0.56, 0.56]) south(W[1], m + s, eave - 1.62, eave - 0.05, 0.82, look);
  south(W[1], m - 1.5, floor + 0.7, floor + 2.3, 0.85, look);
  door(kit, P(W[0], W[1]), P(W[2], W[1]), { x: 4.3, w: 0.95, h: 2.05, light: 0.35, trim, paint: "brown" });
  east(t, W[2], W[3] - 1.95, eave - 1.85, eave - 0.3, 0.75, look);
  east(t, W[2], W[3] - 1.8, floor + 0.75, floor + 2.55, 0.75, look);
  for (const y of [1.25, 3.1]) east(t, W[2], W[3] + y, floor + 0.8, floor + 2.5, 0.72, look);
  const f = W[1] - 1.6;
  lean(W[0] + 0.1, f, W[2] - 0.1, W[1], floor + 2.95, floor + 3.6, "back", { over: 0.25 });
  deck(W[0] + 0.1, f, W[2] - 0.1, W[1], floor - 0.05);
  posts([0.2, 2, 4, W[2] - W[0] - 0.2].map((x) => [W[0] + x, f + 0.1]), floor, floor + 2.95);
  kit.during(1888.3, END, () => { kit.rail(P(W[0] + 0.2, f + 0.1), P(W[0] + 3.7, f + 0.1), Z(floor), { skin: trim }); });
  kit.during(1850, 1888.3, () => kit.fine(() => {
    // Boards and scantlings on the ground and against the porch.
    for (let i = 0; i < 26; i++) {
      const k = (i * 0.618) % 1, q = (i * 0.37) % 1, x = X(W[0] - 1.2 + k * 8.4), y = Y(f - 0.4 - q * 1.6), a = (i * 2.4) % 3.1, l = 1 + 1.7 * ((i * 0.23) % 1), z = kit.ground(x, y) + 0.05 + (i % 4) * 0.07;
      kit.beam([x - (Math.cos(a) * l) / 2, y - (Math.sin(a) * l) / 4, z], [x + (Math.cos(a) * l) / 2, y + (Math.sin(a) * l) / 4, z + 0.05], 0.16, 0.05, "plain/buff");
    }
    kit.beam([X(W[0] + 0.7), Y(f - 0.9), kit.ground(X(W[0] + 0.7), Y(f - 0.9))], [X(W[0] + 1.25), Y(f), Z(floor + 4)], 0.2, 0.06, "plain/buff");
    for (const x of [0.4, 2.3, 4.6]) kit.beam([...P(W[0] + x, f + 0.05), Z(floor + 0.9)], [...P(W[0] + x + 1.3, f + 0.05), Z(floor + 1.5)], 0.12, 0.04, "plain/buff");
  }));
});
register("james-514", twin([124.81, -591.41, 131.06, -584.15], -6.5, -0.62, 3.1, 1.0, -580.1));
register("james-516", twin([136.4, -591.51, 142.15, -584.13], -5.5, 0.45, 3.35, 1.1, -579.75));
