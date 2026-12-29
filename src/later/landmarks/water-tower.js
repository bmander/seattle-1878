// The houses across Ninth from the water works, down to Seventh Street and to Madison, as
// photograph CL shows them from the gallery of the tower in the winter of 1887 to 1888.
//
// Measured in CL: walls, eaves, ridges, chimneys, and the windows of the sides that look
// south and east. The plan is that of the Sanborn map of 1888 where it has a sheet. Five
// houses on Ninth and Columbia are on no sheet, so their places come from the picture and
// from the height of the ground. Guessed: the north and west sides, and the paint, since the
// picture gives only light and dark. docs/research/water-tower.md
//
// Everything here is written in the metres of the scene, x along Madison and y up toward
// Pike, and in elevations. A record gives the middle of its house and the floor.
import { register } from "./index.js";
import { house } from "./below-the-school.js";
import { brackets, door, opening, sides } from "./church-parts.js";

const NEW = 1888.35, END = 1915;

// A window in an east wall at x: its middle, sill and head.
const east = ({ kit, X, Y, Z, trim }, x, y, sill, head, w = 0.85, more) =>
  opening(kit, [X(x), Y(y - 3)], [X(x), Y(y + 3)], { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more });
// Upright boards from one height to another, along a line of the plan.
const boarding = ({ kit, X, Y, Z }, line, foot, top, paint = "weathered") => {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]].map(([x, y]) => [X(x), Y(y)]);
    kit.plane([[...a, Z(foot)], [...b, Z(foot)], [...b, Z(top)], [...a, Z(top)]], "boards/" + paint);
  }
};
// The foot of a wall below the siding: bare boards all round, a little proud.
const skirt = (t, [x0, y0, x1, y1], foot, top, paint = "weathered") => {
  const o = 0.03;
  boarding(t, [[x0 - o, y0 - o], [x1 + o, y0 - o], [x1 + o, y1 + o], [x0 - o, y1 + o], [x0 - o, y0 - o]], foot, top, paint);
  t.kit.fine(() => {
    for (const [a, b] of sides(t.X(x0 - o), t.Y(y0 - o), t.X(x1 + o), t.Y(y1 + o))) {
      const p = t.kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      t.kit.bar(p, 0, l, t.Z(top) - 0.1, t.Z(top) + 0.08, 0.05, "plain/" + t.trim, { ends: false });
    }
  });
};
// A plain board door in a south or an east wall.
const plank = ({ kit, X, Y, Z }, side, at, mid, foot, head, w, paint = "brown") => {
  const p = side === "south" ? kit.onWall([X(mid - 3), Y(at)], [X(mid + 3), Y(at)]) : kit.onWall([X(at), Y(mid - 3)], [X(at), Y(mid + 3)]);
  kit.plane([p(3 - w / 2, Z(foot), 0.04), p(3 + w / 2, Z(foot), 0.04), p(3 + w / 2, Z(head), 0.04), p(3 - w / 2, Z(head), 0.04)], "boards/" + paint);
  kit.fine(() => {
    for (const s of [-1, 1]) kit.bar(p, 3 + s * (w / 2 + 0.05) - 0.06, 3 + s * (w / 2 + 0.05) + 0.06, Z(foot), Z(head) + 0.1, 0.06, "plain/white");
    kit.bar(p, 3 - w / 2 - 0.1, 3 + w / 2 + 0.1, Z(head), Z(head) + 0.12, 0.06, "plain/white");
  });
};
// Corner boards and a board under the eave, in a tone of their own.
const edges = ({ kit, X, Y, Z }, [x0, y0, x1, y1], low, high, skin = "plain/white", wide = 0.14) => kit.fine(() => {
  for (const [a, b] of sides(X(x0), Y(y0), X(x1), Y(y1))) {
    const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (const x of [0, l - wide]) kit.bar(p, x, x + wide, Z(low), Z(high) - 0.02, 0.045, skin);
    kit.bar(p, 0, l, Z(high) - 0.3, Z(high) - 0.02, 0.04, skin, { ends: false });
  }
});
// Boards that lie about a building site. The numbers follow from the place.
const lumber = ({ kit, X, Y }, x0, y0, x1, y1, n, long = 2.4) => kit.fine(() => {
  for (let i = 0; i < n; i++) {
    const [k, q, h] = [(i * 0.618) % 1, (i * 0.755) % 1, (i * 0.377) % 1];
    const x = X(x0 + (x1 - x0) * k), y = Y(y0 + (y1 - y0) * q), a = 1.15 + (h - 0.5) * 1.3, l = (long * (0.5 + h)) / 2, z = kit.ground(x, y) + 0.05 + 0.05 * (i % 4);
    kit.beam([x - Math.cos(a) * l, y - Math.sin(a) * l, z], [x + Math.cos(a) * l, y + Math.sin(a) * l, z + 0.12 * h], 0.2, 0.05, i % 3 ? "plain/buff" : "plain/weathered");
  }
});

// The white house at Ninth and Columbia, straight below the gallery. Pairs of brackets under
// the eave, a bay and a small porch to the south, and a kitchen behind. The picture ends at
// the height of its ground floor windows.
register("tower-ninth-columbia", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, south, posts, deck } = t, W = [442.9, -407.1, 450.6, -396.9], K = [445.6, -396.9, 450.6, -391.9], eave = 41.42, floor = 35.15;
  kit.body([
    part(...W, eave, 43.45, { roof: "hip", storeys: 2, over: 0.45 }),
    part(...K, 37.98, 39.4, { roof: "hip", over: 0.4 }),
  ], { dress: dress(["front", "right"], 2, 3.1) });
  edges(t, W, floor, eave, "plain/white", 0.18);
  brackets(kit, [[P(W[0], W[1]), P(W[2], W[1])]], Z(eave), { trim, every: 2.4, out: 0.36, drop: 0.02, tall: 0.24 });
  const look = { ring: 0.17, bars: [1, 2] };
  for (const x of [445.25, 446.12]) south(W[1], x, 39.23, 40.75, 0.66, { ...look, ring: 0.12 });
  south(W[1], 449.3, 39.22, 40.78, 0.72, look);
  // Two windows over one on the long side, and a pipe that comes out of the wall below them.
  for (const y of [-402.15, -399.85]) east(t, W[2], y, 39.05, 40.93, 0.78, look);
  east(t, W[2], -399.87, 35.74, 37.8, 0.86, { ...look, hood: 0.1 });
  for (const y of [-395.65, -393.6]) east(t, K[2], y, 35.68, 37.6, 0.72, look);
  kit.fine(() => {
    const p = kit.onWall(P(W[2], W[1]), P(W[2], W[3]));
    kit.beam(p(4.15, Z(38.45), 0.08), p(4.15, Z(34.8), 0.08), 0.14, 0.12, "plain/brown");
  });
  // The bay: two lights in front and one on each cheek, under a hood of shingles.
  const f = W[1] - 1.0, bay = [[443.35, W[1]], [443.95, f], [446.75, f], [447.35, W[1]]];
  for (let i = 1; i < 4; i++) kit.wall(P(...bay[i - 1]), P(...bay[i]), Z(38.0), t.plain, { relief: false });
  const rim = [[442.95, W[1]], [443.7, f - 0.38], [447.0, f - 0.38], [447.75, W[1]]], top = [[444.1, W[1]], [444.45, W[1] - 0.1], [446.25, W[1] - 0.1], [446.6, W[1]]];
  for (let i = 1; i < 4; i++) kit.plane([[...P(...rim[i - 1]), Z(38.02)], [...P(...rim[i]), Z(38.02)], [...P(...top[i]), Z(38.95)], [...P(...top[i - 1]), Z(38.95)]], "roof/shingle");
  kit.fine(() => {
    for (let i = 1; i < 4; i++) kit.beam([...P(...rim[i - 1]), Z(37.97)], [...P(...rim[i]), Z(37.97)], 0.1, 0.2, "plain/white");
    for (const [x, y] of bay.slice(1, 3)) kit.post(P(x, y), Z(floor), Z(38), 0.14, trim);
  });
  for (const x of [444.7, 446.0]) opening(kit, P(443.95, f), P(446.75, f), { x: x - 443.95, y: Z(35.8), w: 0.72, h: 1.95, trim, bars: [1, 2], ring: 0.12, lit: 0.3 });
  opening(kit, P(446.75, f), P(447.35, W[1]), { x: 0.58, y: Z(35.8), w: 0.62, h: 1.95, trim, bars: [1, 2], ring: 0.1, lit: 0.3 });
  opening(kit, P(443.35, W[1]), P(443.95, f), { x: 0.58, y: Z(35.8), w: 0.62, h: 1.95, trim, bars: [1, 2], ring: 0.1, lit: 0.3 });
  kit.solid(X(443.35), Y(f), X(447.35), Y(W[1]));
  // The porch over the door, with a small hipped roof on two turned posts.
  const q = [448.35, W[1] - 1.35, 450.75, W[1]];
  kit.plane([[X(q[0] - 0.2), Y(q[1] - 0.2), Z(38.0)], [X(q[2] + 0.2), Y(q[1] - 0.2), Z(38.0)], [X(q[2] - 0.35), Y(q[3]), Z(38.85)], [X(q[0] + 0.35), Y(q[3]), Z(38.85)]], "roof/shingle");
  kit.plane([[X(q[2] + 0.2), Y(q[1] - 0.2), Z(38.0)], [X(q[2] + 0.2), Y(q[3]), Z(38.0)], [X(q[2] - 0.35), Y(q[3]), Z(38.85)]], "roof/shingle");
  kit.plane([[X(q[0] - 0.2), Y(q[3]), Z(38.0)], [X(q[0] - 0.2), Y(q[1] - 0.2), Z(38.0)], [X(q[0] + 0.35), Y(q[3]), Z(38.85)]], "roof/shingle");
  kit.fine(() => {
    kit.beam([X(q[0] - 0.2), Y(q[1] - 0.15), Z(37.93)], [X(q[2] + 0.2), Y(q[1] - 0.15), Z(37.93)], 0.1, 0.2, "plain/white");
    for (const x of [q[0], q[2]]) kit.beam([X(x), Y(q[1]), Z(37.9)], [X(x), Y(q[3]), Z(37.9)], 0.1, 0.18, "plain/white");
    kit.screen?.([X(q[0]), Y(q[1]), Z(37.55)], [X(q[2]), Y(q[1]), Z(37.55)], 0.3, "fringe", trim);
  });
  posts([[q[0] + 0.05, q[1] + 0.08], [q[2] - 0.05, q[1] + 0.08]], floor, 37.9, 0.12);
  deck(q[0], q[1], q[2], q[3], floor - 0.03);
  kit.steps(P(449.55, q[1]), [0, -1], { wide: 1.5, top: Z(floor - 0.03), skin: "plank", sides: "weathered" });
  door(kit, P(W[0], W[1]), P(W[2], W[1]), { x: 6.65, w: 0.95, h: 2.1, light: 0.4, trim, paint: "brown" });
}));

// The carriage house on Ninth: four slopes that meet over the middle, two wide doors and a
// window with its shutter closed.
register("tower-carriage-house", house((t) => {
  const { kit, X, Y, Z, P, dress, part } = t, W = [453.4, -387.5, 458.55, -382.4], foot = 34.7, eave = 37.28;
  kit.body([part(...W, eave, 38.72, { roof: "pyramid", over: 0.42 })], { dress: dress(["front", "right", "left", "back"], 1) });
  edges(t, W, foot, eave, "plain/white", 0.12);
  const p = kit.onWall(P(W[2], W[1]), P(W[2], W[3]));
  kit.plane([p(0.42, Z(foot + 0.05), 0.05), p(2.78, Z(foot + 0.05), 0.05), p(2.78, Z(37.06), 0.05), p(0.42, Z(37.06), 0.05)], "boards/grey");
  kit.fine(() => {
    for (const x of [0.32, 1.56, 2.78]) kit.bar(p, x, x + (x === 1.56 ? 0.04 : 0.1), Z(foot), Z(37.1), 0.07, x === 1.56 ? "plain/brown" : "plain/white");
    kit.bar(p, 0.32, 2.88, Z(37.04), Z(37.16), 0.08, "plain/white");
    for (const x of [0.5, 2.2]) for (const z of [35.2, 36.6]) kit.bar(p, x, x + 0.5, Z(z), Z(z) + 0.07, 0.075, "iron");
    kit.bar(p, 3.3, 4.02, Z(35.72), Z(36.72), 0.05, "boards/grey");
    for (const [a, b, c, d] of [[3.18, 4.14, 36.72, 36.84], [3.18, 4.14, 35.58, 35.72], [3.18, 3.3, 35.7, 36.74], [4.02, 4.14, 35.7, 36.74]]) kit.bar(p, a, b, Z(c), Z(d), 0.07, "plain/brown");
  });
}));

// The cottage on Columbia. A door between two pairs of windows, and a boxed landing with a
// low wall of boards before it. Its long side has a pair of windows close together.
register("tower-columbia-cottage", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, south, deck } = t, W = [392.5, -407.3, 400.55, -397.7], floor = 28.0, eave = 31.0;
  kit.body([part(...W, eave, 32.9, { roof: "hip", over: 0.42 })], { dress: dress(["front", "right"], 1, 2.9) });
  edges(t, W, floor, eave);
  const look = { ring: 0.12, bars: [2, 2] };
  for (const x of [393.65, 394.6]) south(W[1], x, 28.6, 29.95, 0.74, look);
  for (const x of [398.35, 399.3]) south(W[1], x, 28.62, 29.98, 0.74, look);
  door(kit, P(W[0], W[1]), P(W[2], W[1]), { x: 4.1, w: 0.75, h: 2.0, light: 0.12, trim, paint: "brown" });
  for (const y of [-402.5, -401.0]) east(t, W[2], y, 28.72, 30.05, 0.8, look);
  // A narrow board against the wall by the corner.
  kit.fine(() => { const p = kit.onWall(P(W[2], W[1]), P(W[2], W[3])); kit.bar(p, 0.62, 0.8, Z(28), Z(30.55), 0.1, "plain/white"); });
  const L = [392.8, -409.8, 398.6, W[1]];
  deck(...L, floor - 0.05);
  boarding(t, [[L[0], L[3]], [L[0], L[1]], [396.9, L[1]]], 26.2, floor + 0.55, "white");
  kit.fine(() => { for (const [a, b] of [[[L[0], L[3]], [L[0], L[1]]], [[L[0], L[1]], [396.9, L[1]]]]) kit.beam([...P(...a), Z(floor + 0.57)], [...P(...b), Z(floor + 0.57)], 0.16, 0.05, "plain/white"); });
  kit.steps(P(L[2], -408.5), [1, 0], { wide: 1.6, top: Z(floor - 0.05), skin: "plank", sides: "weathered" });
}));

// The small white shed among the stumps, with a stovepipe at its east end.
register("tower-stump-shed", house((t) => {
  const { kit, X, Y, Z, dress, part } = t, W = [424.25, -368.4, 428.45, -365.2];
  const wall = kit.facade({ on: "boards", paint: "white", trim: "white", bays: 0, corners: true, foot: "boards" });
  kit.body([part(...W, 31.12, 32.3, { roof: "gable", ridge: "across", over: 0.3 })], { dress: () => wall });
  t.stack(428.0, -366.8, 31.6, 33.25, { wide: 0.42, deep: 0.42 });
  plank(t, "south", W[1], 425.6, 29.35, 31.0, 0.8, "weathered");
}));

// The low white house at the right edge of CL, a storey and a half with a chimney in the
// middle of its ridge. A lower part with a wide roof stands before its east half.
register("tower-white-lodge", house((t) => {
  const { kit, X, Y, Z, dress, part, south, stack } = t, W = [407.4, -292.4, 416.3, -287.9];
  kit.body([
    part(...W, 25.2, 27.05, { roof: "gable", ridge: "across", over: 0.35, storeys: 1.5 }),
    part(413.6, -298.2, 417.6, -287.0, 22.75, 24.05, { roof: "lean", up: "left", over: 0.35 }),
  ], { dress: dress(["front", "right"], 1, 2.8) });
  // The gable end has a tall boarded opening under the ridge.
  plank(t, "east", W[2], -290.6, 24.25, 26.1, 0.8, "grey");
  south(-298.2, 415.6, 21.1, 22.3, 0.7, { bars: [2, 2] });
  stack(411.75, -290.15, 26.6, 28.65, { wide: 0.6, deep: 0.6 });
}));

// 810 Seventh, tall and narrow on the falling bank, with a basement of boards. A wing with
// its own hipped roof stands behind, and an outside stair runs down past it.
register("tower-seventh-810", house((t) => {
  const { kit, X, Y, Z, P, dress, part, south, stack } = t, W = [282.7, -380.8, 292, -374.4], V = [292, -377.7, 296.3, -373.7], foot = 9.2, look = { bars: [1, 2], ring: 0.1, trim: "white" };
  kit.body([
    part(...W, 18.72, 20.75, { roof: "hip", storeys: 2, over: 0.42 }),
    part(...V, 15.5, 17.15, { roof: "hip", storeys: 1, over: 0.42 }),
  ], { dress: dress(["front", "right"], 2, 3) });
  skirt(t, W, foot, 12.35, "weathered");
  skirt(t, V, 9.6, 12.35, "weathered");
  // Upper windows with small hoods, and a pair of narrow ones on each floor below.
  for (const x of [286.75, 288.55]) south(W[1], x, 16.95, 18.25, 0.62, { ...look, hood: 0.14 });
  for (const x of [288.2]) south(W[1], x, 13.45, 14.8, 0.62, look);
  for (const x of [285.9, 288.2]) south(W[1] - 0.04, x, 10.3, 11.7, 0.55, look);
  for (const y of [-380.0, -379.4]) east(t, W[2], y, 16.4, 18.5, 0.46, look);
  east(t, V[2], -374.5, 13.3, 15.0, 0.6, look);
  south(V[1], 295.0, 13.0, 14.6, 0.7, look);
  plank(t, "east", W[2] + 0.04, -380.0, 9.3, 11.7, 1.1, "black");
  plank(t, "east", V[2] + 0.04, -375.1, 9.6, 11.8, 0.95, "black");
  // The landing at the back door, and its stair to the yard.
  kit.fine(() => {
    const a = [292.35, -379.0], b = [296.9, -379.0], z0 = 12.75, z1 = 9.4;
    kit.box([X(292), Y(-379.6), Z(z0) - 0.1], [X(293.1), Y(-377.7), Z(z0)], "deck/plank");
    for (const o of [-0.5, 0.5]) kit.beam([X(293.0), Y(a[1] + o), Z(z0)], [X(b[0]), Y(b[1] + o), Z(z1)], 0.08, 0.3, "plain/buff");
    for (let i = 1; i < 16; i++) { const k = i / 16, x = 293.0 + (b[0] - 293.0) * k, z = z0 + (z1 - z0) * k; kit.box([X(x) - 0.13, Y(-379.48), Z(z) - 0.03], [X(x) + 0.13, Y(-378.52), Z(z) + 0.02], "plain/buff"); }
    for (const x of [292.1, 293.05]) kit.post(P(x, -379.55), Z(9.3), Z(z0 + 1.0), 0.09, "weathered");
    kit.beam([X(292.1), Y(-379.55), Z(z0 + 0.95)], [X(293.05), Y(-379.55), Z(z0 + 0.95)], 0.08, 0.1, "plain/white");
  });
  stack(287.9, -377.5, 20.3, 22.45, { wide: 0.32, deep: 0.32 });
}));

// The tenement on Marion, which the map of 1893 calls old and vacant. White siding above, and
// below it a floor of bare upright boards that gets higher to the south.
register("tower-marion-tenement", house((t) => {
  const { kit, X, Y, Z, dress, part, south } = t, W = [299.6, -346.1, 318.2, -337.5], look = { ring: 0.1, bars: [2, 2] };
  kit.body([part(...W, 18.6, 21.05, { roof: "hip", over: 0.45 })], { dress: dress(["front", "right"], 1, 3) });
  edges(t, W, 14.75, 18.6);
  skirt(t, W, 11.0, 14.75, "weathered");
  // A window, a door over nothing, and three more windows. Small ones and a door below.
  south(W[1], 306.0, 16.55, 18.0, 0.62, look);
  plank(t, "south", W[1], 309.35, 15.0, 17.5, 0.72, "brown");
  south(W[1], 311.7, 15.75, 17.45, 0.6, look);
  south(W[1], 315.0, 15.75, 17.35, 0.6, look);
  south(W[1], 317.45, 15.9, 17.3, 0.5, look);
  south(W[1] - 0.04, 312.8, 12.6, 14.1, 0.62, { ...look, trim: "weathered" });
  plank(t, "south", W[1] - 0.04, 316.35, 12.3, 14.2, 0.9, "black");
  for (const y of [-343.6, -340.4]) east(t, W[2], y, 15.75, 17.3, 0.8, look);
}));

// 750 Marion, the white cottage beside it.
register("tower-marion-750", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, south, lean, posts, deck } = t, W = [325.2, -347.2, 332.1, -339.3], look = { ring: 0.12, bars: [2, 2] };
  kit.body([part(...W, 16.42, 18.35, { roof: "hip", over: 0.45 })], { dress: dress(["front", "right"], 1, 2.8) });
  edges(t, W, 12.6, 16.42);
  south(W[1], 327.8, 13.3, 14.75, 0.8, look);
  plank(t, "south", W[1], 330.6, 12.65, 14.7, 0.8, "grey");
  east(t, W[2], -344.5, 13.9, 15.5, 0.75, look);
  // The porch of the map, on the street.
  lean(325.4, -339.3, 332, -337.8, 15.3, 15.8, "front");
  deck(325.4, -339.3, 332, -337.8, 12.6);
  posts([[325.5, -337.9], [328.7, -337.9], [331.9, -337.9]], 12.6, 15.3);
}));

// 710 Marion, the narrow white gable on the alley.
register("tower-marion-710", house((t) => {
  const { kit, X, Y, Z, dress, part, south } = t, W = [314.2, -315.1, 319.1, -308.6], look = { ring: 0.1, bars: [1, 2] };
  kit.body([part(...W, 19.4, 22.05, { roof: "gable", ridge: "in", over: 0.38, storeys: 1.5 })], { dress: dress(["front", "right"], 1.5, 2.8) });
  edges(t, W, 16.05, 19.4);
  south(W[1], 315.95, 19.45, 20.75, 0.58, look);
  south(W[1], 315.7, 17.1, 18.3, 0.58, look);
  plank(t, "south", W[1], 317.85, 16.1, 17.95, 0.72, "brown");
  // The part behind it that the map of 1893 adds.
  kit.during(NEW, END, () => kit.body([part(314.2, -308.6, 319.1, -305.6, 18.2, 19.4, { roof: "gable", ridge: "in", over: 0.3 })], { dress: dress([], 1) }));
}));

// The house north of the Marion lots on Seventh. Steep roof along the slope, a lower wing at
// the east end, and an open foot of posts and boards on the downhill side.
register("tower-seventh-marion", house((t) => {
  const { kit, X, Y, Z, dress, part, south, lean, posts, deck } = t, W = [294.1, -294.6, 302, -286.9], V = [302, -294.6, 306.7, -289.3], look = { ring: 0.1, bars: [1, 2] };
  kit.body([
    part(...W, 22.5, 26.1, { roof: "gable", ridge: "across", over: 0.42, storeys: 1.5 }),
    part(...V, 22.1, 24.0, { roof: "gable", ridge: "across", over: 0.35 }),
  ], { dress: dress(["front", "right"], 1.5, 3) });
  edges(t, W, 19.3, 22.5);
  edges(t, V, 19.3, 22.1);
  for (const x of [296.6, 300.8]) south(W[1], x, 20.45, 21.68, 0.6, look);
  south(V[1], 304.85, 20.7, 22.0, 0.55, look);
  east(t, V[2], -291.0, 20.15, 21.75, 0.8, look);
  // The foot: boards round the back, a dark doorway at the east end of the front.
  skirt(t, [W[0], W[1], V[2], V[3]], 16.6, 19.3, "weathered");
  plank(t, "south", W[1] - 0.04, 305.7, 17.1, 19.1, 0.8, "black");
  lean(292.6, -294.6, W[0], -286.9, 21.6, 22.2, "right");
  deck(292.6, -294.6, W[0], -286.9, 19.3);
  posts([[292.7, -294.5], [292.7, -290.8], [292.7, -287]], 19.3, 21.6);
}));

// The dark house at Eighth and Marion. The corner of its south side is an open porch under the
// main roof, with a post in the middle. A stovepipe stands on the ridge.
register("tower-eighth-marion", house((t) => {
  const { kit, X, Y, Z, P, dress, part, south, posts, deck, stack } = t, W = [345.3, -311.4, 353, -303.5], floor = 15.75, eave = 18.12;
  const boards = kit.facade({ on: "clapboard", paint: t.paint, trim: "grey", bays: 0, corners: true, foot: "boards" });
  // The body stands back behind the porch, and the roof covers both.
  kit.body([part(W[0], -309.4, W[2], W[3], eave, 20.35, { roof: "none" })], { dress: () => boards });
  kit.body([part(W[0], W[1], 348.35, -309.4, eave, eave + 0.05, { roof: "none" })], { dress: () => boards });
  const m = (W[1] + W[3]) / 2, o = 0.4, top = Z(20.35), low = Z(eave) - 0.1, [w, e] = [X(W[0]) - o, X(W[2]) + o];
  kit.plane([[w, Y(W[1]) - o, low], [e, Y(W[1]) - o, low], [e, Y(m), top], [w, Y(m), top]], "roof/shingle");
  kit.plane([[e, Y(W[3]) + o, low], [w, Y(W[3]) + o, low], [w, Y(m), top], [e, Y(m), top]], "roof/shingle");
  for (const x of [W[0], W[2]]) kit.plane((x === W[2] ? (l) => l : (l) => l.reverse())([[X(x), Y(W[1]), Z(eave)], [X(x), Y(W[3]), Z(eave)], [X(x), Y(m), top - 0.06]]), "clapboard/" + t.paint);
  kit.fine(() => {
    for (const x of [w, e]) for (const y of [Y(W[1]) - o, Y(W[3]) + o]) kit.beam([x, y, low - 0.05], [x, Y(m), top - 0.05], 0.06, 0.16, "plain/grey", { ends: false });
    kit.beam([X(348.35), Y(W[1]) + 0.06, Z(eave) - 0.12], [X(W[2]), Y(W[1]) + 0.06, Z(eave) - 0.12], 0.1, 0.18, "plain/white");
  });
  kit.plane([[X(348.35), Y(W[1]) - 0.02, Z(floor)], [X(W[0]), Y(W[1]) - 0.02, Z(floor)], [X(W[0]), Y(W[1]) - 0.02, Z(eave)], [X(348.35), Y(W[1]) - 0.02, Z(eave)]].reverse(), "clapboard/white");
  deck(348.35, W[1], W[2], -309.4, floor - 0.04);
  posts([[350.65, W[1] + 0.1], [352.9, W[1] + 0.1]], floor, eave - 0.1, 0.15);
  boarding(t, [[351.6, W[1] + 0.05], [352.95, W[1] + 0.05]], floor, 17.9, "white");
  door(kit, P(348.35, -309.4), P(W[2], -309.4), { x: 1.1, w: 0.85, h: 1.95, light: 0.1, trim: "white", paint: "brown" });
  south(-309.4, 351.3, 16.6, 17.8, 0.7, { bars: [2, 2] });
  east(t, W[2], -308.15, 17.1, 18.55, 0.75, { bars: [2, 2], trim: "grey" });
  stack(347.6, -307.45, 19.9, 21.05, { wide: 0.3, deep: 0.3 });
}));

// 911 Eighth, which is being built in CL: siding on, openings without sashes, and poles with
// three rows of boards round it. A deck runs along the east side with a ladder up to it.
register("tower-eighth-911", house((t) => {
  const { kit, X, Y, Z, P, dress, part, south, lean, deck, posts } = t, W = [349, -278, 358.9, -271], V = [344.6, -278, 349, -272], floor = 19.85, eave = 26.25;
  const blocks = () => [part(...W, eave, 28.05, { roof: "hip", storeys: 2, over: 0.42 }), part(...V, 23.0, 23.6, { roof: "lean", up: "right", over: 0.2 })];
  const holes = [[351.55, 23.15, 25.1, 0.75], [351.7, 20.85, 22.5, 0.8], [356.1, 20.6, 22.7, 0.85], [347.3, 20.6, 22.3, 0.55], [349.25, 20.75, 22.3, 0.5]];
  kit.during(1850, NEW, () => {
    const bare = kit.facade({ on: "clapboard", paint: "buff", trim: "buff", bays: 0, corners: true, foot: "boards" });
    kit.body(blocks(), { dress: () => bare });
    for (const [x, sill, head, w] of holes) { south(W[1], x, sill, head, w, { trim: "buff", sash: "buff", ring: 0.1, bars: [1, 1], lit: 0 }); }
    for (const y of [-276.9, -273.6]) for (const z of [23.0, 20.6]) east(t, W[2], y, z, z + 1.9, 0.85, { trim: "buff", sash: "buff", bars: [1, 1], lit: 0 });
    // The poles and the rows of boards are seen from far off, the rest from near.
    {
      const s = W[1] - 1.15, r = W[2] + 1.4, wood = "plain/buff", old = "plain/weathered";
      const g = (x, y) => kit.ground(X(x), Y(y)) - 0.2;
      const row = [345.2, 347.6, 350.1, 352.5, 354.9, 357.4, 359.7], col = [-277.9, -275.6, -273.3, -271];
      for (const x of row) { kit.post(P(x, s), g(x, s), Z(x < 349 ? 24.2 : 26.0), 0.11, "weathered"); }
      for (const y of col) kit.post(P(r, y), g(r, y), Z(25.6), 0.11, "weathered");
      for (const z of [20.0, 22.05, 24.05, 25.35]) {
        const x0 = z > 24.1 ? 349 : 344.8;
        kit.beam([X(x0), Y(s) + 0.08, Z(z)], [X(r), Y(s) + 0.08, Z(z)], 0.05, 0.16, z === 20 ? wood : old);
        if (z < 25) for (const x of row) if (x > x0) kit.beam([X(x), Y(s) - 0.1, Z(z) - 0.1], [X(x), Y(W[1]), Z(z) - 0.1], 0.05, 0.14, old);
        if (z < 25) kit.beam([X(r) - 0.08, Y(-278.2), Z(z)], [X(r) - 0.08, Y(-270.6), Z(z)], 0.05, 0.16, wood);
        if (z < 25 && z > 21) { // Loose planks to stand on.
          for (const o of [0.25, 0.55]) kit.beam([X(x0 + o), Y(s + 0.1 + o), Z(z) + 0.02], [X(r - 1.2 - o), Y(s + 0.1 + o), Z(z) + 0.02], 0.26, 0.05, o > 0.3 ? wood : old);
          for (const o of [0.35, 0.75]) kit.beam([X(r - o), Y(-278.2), Z(z) + 0.02], [X(r - o), Y(-270.8 - o), Z(z) + 0.02], 0.26, 0.05, wood);
        }
      }
      // Two long braces on the front.
      kit.beam([X(350.2), Y(s) - 0.06, Z(19.9)], [X(354.8), Y(s) - 0.06, Z(24.0)], 0.12, 0.04, old);
      kit.beam([X(359.5), Y(s) - 0.06, Z(18.6)], [X(356.6), Y(s) - 0.06, Z(20.4)], 0.12, 0.04, wood);
      // The ladder to the deck, and a plank that leans beside it.
      const a = [r + 0.05, -272.9, 20.3], b = [r + 1.6, -271.6, g(r + 1.6, -271.6) + 0.2 + floor];
      for (const o of [-0.24, 0.24]) kit.beam([X(a[0]), Y(a[1] + o), Z(a[2])], [X(b[0]), Y(b[1] + o), Z(b[2])], 0.07, 0.09, wood);
      for (let i = 1; i < 11; i++) { const k = i / 11, q = (j) => a[j] + (b[j] - a[j]) * k; kit.beam([X(q(0)), Y(q(1)) - 0.26, Z(q(2))], [X(q(0)), Y(q(1)) + 0.26, Z(q(2))], 0.05, 0.05, wood); }
      kit.beam([X(r + 0.05), Y(-274.6), Z(20.3)], [X(r + 1.2), Y(-273.8), g(r + 1.2, -273.8) + 0.2], 0.2, 0.05, wood);
    }
    deck(W[2], -278, W[2] + 1.4, -270.9, 20.25);
    lumber(t, 361.5, -279, 366.5, -256, 70, 3);
  });
  kit.during(NEW, END, () => {
    kit.body(blocks(), { dress: dress(["front"], 2, 3.2) });
    for (const [x, sill, head, w] of holes) south(W[1], x, sill, head, w, { bars: [1, 2] });
    lean(W[2], -277.6, W[2] + 1.5, -271, 22.7, 23.3, "left");
    deck(W[2], -277.6, W[2] + 1.5, -271, floor - 0.05);
    posts([[W[2] + 1.4, -277.5], [W[2] + 1.4, -274.3], [W[2] + 1.4, -271.1]], floor, 22.7);
  });
}));

// 717 Madison. Two storeys under a hip, with two chimneys. One long roof runs down from its
// back wall over the kitchen to the wash house.
register("tower-madison-717", house((t) => {
  const { kit, X, Y, Z, dress, part, south, stack, lean, deck, posts } = t, W = [328.8, -256.7, 339.2, -248.4], K = [329.8, -266, 334.5, -256.7], look = { bars: [1, 2], ring: 0.12 };
  kit.body([
    part(...W, 27.4, 29.45, { roof: "hip", storeys: 2, over: 0.45 }),
    part(...K, 22.95, 26.7, { roof: "lean", up: "back", over: 0.35 }),
  ], { dress: dress(["front", "right"], 2, 3.3) });
  edges(t, W, 20.3, 27.4);
  south(W[1], 337.2, 24.25, 25.95, 0.85, look);
  east(t, W[2], -254.7, 24.8, 26.55, 0.85, look);
  east(t, W[2], -251.0, 24.8, 26.55, 0.85, look);
  south(K[1], 332.6, 21.0, 22.2, 0.7, { bars: [2, 2] });
  stack(328.6, -251, 26.6, 29.1, { wide: 0.62, deep: 0.62 });
  stack(331.8, -249.6, 28.0, 30.2, { wide: 0.5, deep: 0.5 });
  // The porch of the map, on Madison.
  lean(331, -248.4, 337.4, -246.7, 23.4, 24, "front");
  deck(331, -248.4, 337.4, -246.7, 20.2);
  posts([[331.1, -246.8], [334.2, -246.8], [337.3, -246.8]], 20.2, 23.4);
}));

// 721 and 723 Madison, two alike. Behind each a low wing with a gable is still in the frame,
// with a stovepipe through it. 723 has poles along its east side.
const pair = (W, low, stacks, poles) => house((t) => {
  const { kit, X, Y, Z, P, dress, part, south, stack, lean, deck, posts } = t, m = (W[0] + W[2]) / 2, f = -261.3, eave = W[4] ?? 26.45;
  const main = part(W[0], W[1], W[2], W[3], eave, eave + 2.0, { roof: "hip", storeys: 2, over: 0.5 }), rear = part(W[0] + 0.1, f, W[2] - 0.1, W[1], 23.3, 25.35, { roof: "gable", ridge: "in", over: 0.35 });
  kit.during(1850, NEW, () => {
    const dark = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0, corners: true, foot: "boards" }), usual = dress(["front", "right"], 2, 3.2);
    kit.body([main, rear], { dress: (s) => (s.mass === rear ? dark : usual(s)) });
    kit.fine(() => {
      // Pale boards nailed across the gable, and more against the wall.
      for (const [x0, x1, z] of [[m - 1.6, m + 2.8, 23.45], [m + 0.6, m + 3.2, 22.6], [m - 2.6, m - 0.4, 21.3]]) kit.beam([X(x0), Y(f) - 0.08, Z(z)], [X(x1), Y(f) - 0.08, Z(z)], 0.05, 0.2, "plain/buff");
      for (const x of [m - 2.2, m - 0.5, m + 1.4]) kit.beam([X(x), Y(f) - 1.1, kit.ground(X(x), Y(f) - 1.1)], [X(x) + 0.7, Y(f) - 0.08, Z(22.8)], 0.18, 0.05, "plain/weathered");
      if (poles) {
        const r = W[2] + 1.2, col = [-260.8, -258.4, -256, -253.6, -251.2, -248.8];
        for (const y of col) for (const x of [r]) kit.post(P(x, y), kit.ground(X(x), Y(y)) - 0.2, Z(26.6), 0.11, "weathered");
        for (const z of [21.2, 23.2, 25.0]) {
          kit.beam([X(r) - 0.08, Y(-261), Z(z)], [X(r) - 0.08, Y(-248.6), Z(z)], 0.05, 0.16, "plain/weathered");
          for (const y of col) if (y > W[1]) kit.beam([X(r), Y(y), Z(z) - 0.1], [X(W[2]), Y(y), Z(z) - 0.1], 0.05, 0.14, "plain/weathered");
          for (const o of [0.3, 0.62]) kit.beam([X(r - o), Y(-254.8), Z(z) + 0.02], [X(r - o), Y(-248.7), Z(z) + 0.02], 0.26, 0.05, "plain/buff");
        }
      }
    });
    lumber(t, W[0] + 1, -268.5, W[2] + 2.5, -262.5, 34, 2.8);
  });
  kit.during(NEW, END, () => kit.body([main, rear], { dress: dress([], 2, 3.2) }));
  for (const [x, foot, head] of low) south(W[1], x, foot, head, 0.62, { bars: [1, 2] });
  east(t, W[2], W[1] + 2.2, 23.9, 25.6, 0.8);
  for (const [x, y, z0, z1] of stacks) stack(x, y, z0, z1, { wide: 0.45, deep: 0.45 });
  stack(m - 0.3, -259.4, 24.4, 26.35, { wide: 0.4, deep: 0.4 });
  lean(W[0] + 0.5, W[3], W[2] - 0.5, W[3] + 1.4, 23.2, 23.8, "front");
  deck(W[0] + 0.5, W[3], W[2] - 0.5, W[3] + 1.4, 20.4);
  posts([[W[0] + 0.6, W[3] + 1.3], [m, W[3] + 1.3], [W[2] - 0.6, W[3] + 1.3]], 20.4, 23.2);
});
register("tower-madison-721", pair([344.5, -254.8, 352, -248, 26.4], [[349.3, 24.9, 26.1]], [[347.8, -250.6, 27.6, 29.6]], false));
register("tower-madison-723", pair([353.1, -254.9, 360.6, -248, 26.5], [[355.9, 24.9, 25.9]], [[355.2, -250.6, 27.8, 29.6]], true));

// 722 Madison. A white front with three windows over a porch of four posts, whose openings
// have rounded corners. A chimney on the west slope and a lower part behind.
register("tower-madison-722", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, south, stack, deck } = t, W = [351.8, -216.8, 359.95, -205.9], K = [354.5, -205.9, 359.95, -200.9], look = { bars: [1, 2], ring: 0.13 }, floor = 21.15;
  kit.body([
    part(...W, 27.98, 29.85, { roof: "hip", storeys: 2, over: 0.5 }),
    part(...K, 25.2, 26.4, { roof: "gable", ridge: "in", over: 0.35 }),
  ], { dress: dress(["front", "right"], 2, 3.3) });
  edges(t, W, floor, 27.98);
  brackets(kit, [[P(W[0], W[1]), P(W[2], W[1])]], Z(27.98), { trim, every: 1.35, out: 0.4, drop: 0.02, tall: 0.22, pairs: false });
  for (const x of [353.65, 356.1, 358.4]) south(W[1], x, 25.85, 27.35, 0.82, look);
  for (const [z0, z1] of [[25.6, 27.65], [21.9, 24.1]]) east(t, W[2], -208.0, z0, z1, 0.8, look);
  east(t, K[2], -204.2, 21.9, 24.35, 0.8, look);
  const f = W[1] - 1.65, posts = [352.2, 354.6, 357.0, 359.55];
  kit.lean([X(W[0] + 0.1), Y(f), X(W[2] - 0.1), Y(W[1])], Z(24.75), Z(25.35), { up: "back", over: 0.25, trim, skin: "roof/shingle" });
  deck(W[0] + 0.1, f, W[2] - 0.1, W[1], floor - 0.05);
  kit.fine(() => {
    kit.beam([X(W[0] + 0.1), Y(f) + 0.1, Z(24.6)], [X(W[2] - 0.1), Y(f) + 0.1, Z(24.6)], 0.12, 0.26, "plain/" + trim);
    posts.forEach((x, i) => {
      kit.post(P(x, f + 0.1), Z(floor), Z(24.5), 0.15, trim);
      // The braces that round the corners of each opening.
      for (const s of [-1, 1]) if (posts[i + s] !== undefined) for (const [a, b, c, d] of [[0.02, 23.95, 0.18, 24.25], [0.18, 24.25, 0.5, 24.46]])
        kit.beam([X(x + s * a), Y(f) + 0.1, Z(b)], [X(x + s * c), Y(f) + 0.1, Z(d)], 0.1, 0.12, "plain/" + trim, { ends: false });
    });
    for (let i = 1; i < 4; i++) if (i !== 3) kit.rail(P(posts[i - 1], f + 0.1), P(posts[i], f + 0.1), Z(floor), { skin: trim });
  });
  for (const x of [353.4, 356.2]) south(W[1], x, 21.9, 23.95, 0.85, look);
  door(kit, P(W[0], W[1]), P(W[2], W[1]), { x: 6.7, w: 0.95, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.steps(P(358.3, f), [0, -1], { wide: 1.8, top: Z(floor - 0.05), skin: "plank", sides: "weathered" });
  stack(356.7, -211.5, 29.2, 31.6, { wide: 0.75, deep: 0.65 });
}));

// The house by the alley off Seventh, with a chimney at the front of its hipped roof.
register("tower-seventh-stable", house((t) => {
  const { kit, dress, part, stack, south } = t, W = [289.6, -278.4, 295.9, -270.2];
  kit.body([part(...W, 23.4, 24.85, { roof: "hip", over: 0.4 })], { dress: dress(["front", "right"], 1, 3) });
  edges(t, W, 18.6, 23.4);
  east(t, W[2], -274.65, 21.0, 22.75, 0.85, { bars: [2, 2] });
  stack(290.6, -274, 24.1, 25.75, { wide: 0.6, deep: 0.6 });
}));

// 703 Madison. White, with a hipped roof, and a kitchen of one storey at the southeast corner.
register("tower-madison-703", house((t) => {
  const { kit, X, Y, Z, dress, part, south, stack, lean, deck, posts } = t, W = [287.1, -255.7, 293.4, -246.6], K = [289.3, -258.7, 292.4, -255.7], look = { bars: [1, 2], ring: 0.12 };
  kit.body([
    part(...W, 26.6, 28.4, { roof: "hip", storeys: 2, over: 0.45 }),
    part(...K, 23.25, 24.75, { roof: "hip", over: 0.35 }),
  ], { dress: dress(["front", "right"], 2, 3.2) });
  edges(t, W, 19.7, 26.6);
  for (const y of [-254.15, -251.9]) east(t, W[2], y, 24.1, 26.0, 0.82, look);
  east(t, W[2], -253.85, 20.9, 22.9, 0.82, look);
  south(K[1], 291.5, 21.0, 22.5, 0.5, look);
  east(t, K[2], -257.0, 20.9, 23.0, 0.7, look);
  stack(285 + 3.4, -251, 26.9, 28.75, { wide: 0.5, deep: 0.5 });
  lean(287.3, -246.6, 293.2, -245.2, 22.6, 23.2, "front");
  deck(287.3, -246.6, 293.2, -245.2, 19.7);
  posts([[287.4, -245.3], [290.2, -245.3], [293.1, -245.3]], 19.7, 22.6);
}));

// The long shed on the alley behind Seventh. A white gable with a door to the south, and pale
// boards along the side.
register("tower-alley-shed", house((t) => {
  const { kit, dress, part } = t, W = [312.4, -286, 318, -278];
  const white = kit.facade({ on: "boards", paint: "white", trim: "white", bays: 0, corners: true, foot: "boards" }), pale = kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" });
  kit.body([part(...W, 19.85, 21.05, { roof: "gable", ridge: "in", over: 0.3 })], { dress: (s) => (s.side === "front" ? white : pale) });
  plank(t, "south", W[1], 315.6, 17.95, 19.95, 0.95, "white");
}));

// What DP shows of the block of the works, from the crossing of Ninth and Cherry.

// A square bay of two storeys on a wall. path is its three outer sides, seen from outside from
// left to right. Hoods of shingles flare out over both storeys.
const storeyBay = (t, path, { floor, low, high, belt, top, inward }) => {
  const { kit, X, Y, Z, P, plain, trim } = t, white = "plain/" + trim;
  const inset = (k) => path.map(([x, y]) => [x + inward[0] * k, y + inward[1] * k]);
  const spread = (o) => {
    // The two ends stay on the wall, and all four points move out by o.
    const [a, b, c, d] = path, u = [(c[0] - b[0]) / Math.hypot(c[0] - b[0], c[1] - b[1]), (c[1] - b[1]) / Math.hypot(c[0] - b[0], c[1] - b[1])];
    return [[a[0] - u[0] * o, a[1] - u[1] * o], [b[0] - (u[0] + inward[0]) * o, b[1] - (u[1] + inward[1]) * o], [c[0] + (u[0] - inward[0]) * o, c[1] + (u[1] - inward[1]) * o], [d[0] + u[0] * o, d[1] + u[1] * o]];
  };
  for (let i = 1; i < 4; i++) {
    kit.wall(P(...path[i - 1]), P(...path[i]), Z(low + 0.3), plain, { relief: false });
    kit.wall(P(...path[i - 1]), P(...path[i]), high + 0.3 - belt, plain, { relief: false, from: Z(belt) });
  }
  const hood = (rings) => {
    for (let r = 1; r < rings.length; r++) for (let i = 1; i < 4; i++) {
      const [a, za] = rings[r - 1], [b, zb] = rings[r];
      kit.plane([[...P(...a[i - 1]), Z(za)], [...P(...a[i]), Z(za)], [...P(...b[i]), Z(zb)], [...P(...b[i - 1]), Z(zb)]], "roof/shingle");
    }
    const [a, za] = rings[0];
    kit.fine(() => {
      for (let i = 1; i < 4; i++) {
        kit.beam([...P(...a[i - 1]), Z(za) - 0.03], [...P(...a[i]), Z(za) - 0.03], 0.09, 0.13, white);
        kit.plane([[...P(...path[i - 1]), Z(za) - 0.14], [...P(...path[i]), Z(za) - 0.14], [...P(...a[i]), Z(za) - 0.08], [...P(...a[i - 1]), Z(za) - 0.08]], white);
        // Brackets under the edge.
        const p = kit.onWall(P(...path[i - 1]), P(...path[i])), l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]), n = l > 1.6 ? 4 : 2;
        for (let k = 0; k < n; k++) { const u = 0.08 + ((l - 0.16) * k) / (n - 1); kit.bar(p, u - 0.05, u + 0.05, Z(za) - 0.42, Z(za) - 0.12, 0.26, white); }
      }
    });
  };
  hood([[spread(0.5), low], [spread(0.12), low + 0.36], [inset(0.8), belt + 0.02]]);
  if (top) hood(top(spread, inset));
  kit.fine(() => {
    for (const [x, y] of path.slice(1, 3)) { kit.post(P(x, y), Z(floor), Z(low), 0.16, trim); kit.post(P(x, y), Z(belt), Z(high), 0.16, trim); }
    for (let i = 1; i < 4; i++) {
      const p = kit.onWall(P(...path[i - 1]), P(...path[i])), l = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
      kit.bar(p, 0, l, Z(floor + 0.5), Z(floor + 0.62), 0.07, white);
      // The panel under the lower lights.
      kit.bar(p, 0.1, l - 0.1, Z(floor + 0.06), Z(floor + 0.14), 0.05, white);
    }
  });
  const xs = path.map((p) => p[0]), ys = path.map((p) => p[1]);
  kit.solid(X(Math.min(...xs)), Y(Math.min(...ys)), X(Math.max(...xs)), Y(Math.max(...ys)));
};

// 704 Ninth. A gable with a truss and a spike to the street, a bay of two storeys under it and
// another on Cherry with a pointed cap, and a porch with a vine in the corner to the north.
register("tower-ninth-704", house((t) => {
  const { kit, X, Y, Z, P, trim, dress, part, south, west, lean, posts, deck, stack } = t, white = "plain/" + trim, floor = 39.95;
  const M = [480.4, -502.2, 491.4, -498.1], N = [483.4, -498.1, 490.3, -491.9], eave = 46.95, ridge = 49.12;
  kit.body([
    part(...M, eave, ridge, { roof: "gable", ridge: "across", storeys: 2, over: 0.68 }),
    part(N[0], -500.15, N[2], N[3], 46.75, 49.05, { roof: "gable", ridge: "in", storeys: 2, over: 0.5 }),
    part(490.3, -498.1, 496.1, -493.8, 44.9, 46.6, { roof: "hip", storeys: 2, over: 0.4 }),
  ], { dress: dress(["front", "left"], 2, 3.4) });
  const sash = { bars: [1, 2], ring: 0.13, lit: 0.25 };
  // The south wall: two windows over two.
  for (const [x, sill, head, w] of [[482.86, 44.28, 46.12, 0.72], [485.5, 44.25, 46.15, 0.72], [482.8, 40.65, 42.78, 0.66], [485.3, 40.62, 42.75, 0.7]]) south(M[1], x, sill, head, w, { ...sash, hood: 0.08 });
  // The bay under the gable, whose hood runs up into the gable below an arch.
  storeyBay(t, [[480.4, -498.7], [479.45, -498.7], [479.45, -501.6], [480.4, -501.6]], {
    floor, low: 43.22, high: 46.35, belt: 44.0, inward: [1, 0],
    top: (spread) => [[spread(0.42), 46.36], [spread(0.1), 46.72], [[[480.3, -499.0], [480.02, -499.5], [480.02, -500.8], [480.3, -501.3]], 47.45], [[[480.36, -499.75], [480.34, -499.9], [480.34, -500.4], [480.36, -500.55]], 47.98]],
  });
  for (const [y, w] of [[-499.32, 0.68], [-500.18, 0.7], [-501.05, 0.72]]) west(479.45, y, 40.6, 42.72, w, { ...sash, sill: false });
  for (const [y, w] of [[-499.45, 0.62], [-500.25, 0.62], [-501.08, 0.64]]) west(479.45, y, 44.02, 45.86, w, { ...sash, sill: false });
  for (const [sill, h] of [[40.6, 2.12], [44.02, 1.84]]) opening(kit, P(479.45, -501.6), P(480.4, -501.6), { x: 0.5, y: Z(sill), w: 0.5, h, trim, ...sash, sill: false });
  // The bay on Cherry and its cap.
  storeyBay(t, [[487, -502.2], [487, -503.1], [490.2, -503.1], [490.2, -502.2]], {
    floor, low: 43.28, high: 46.4, belt: 43.98, inward: [0, 1],
    top: (spread) => [[spread(0.62), 46.42], [spread(0.2), 46.78], [spread(-0.12), 47.05]],
  });
  // Over the cap the four sides run to a point with a spike.
  const cap = [[486.9, -503.0], [490.3, -503.0], [490.3, -500.8], [486.9, -500.8]], tip = [488.55, -501.8, 48.3];
  for (let i = 0; i < 4; i++) kit.plane([[...P(...cap[i]), Z(46.98)], [...P(...cap[(i + 1) % 4]), Z(46.98)], [...P(tip[0], tip[1]), Z(tip[2])]], "roof/shingle");
  for (const x of [487.68, 488.56, 489.46]) { south(-503.1, x, 44.02, 45.88, 0.64, { ...sash, sill: false }); south(-503.1, x, 40.52, 42.78, 0.68, { ...sash, sill: false }); }
  for (const [sill, h] of [[40.52, 2.26], [44.02, 1.86]]) opening(kit, P(487, -502.2), P(487, -503.1), { x: 0.45, y: Z(sill), w: 0.46, h, trim, ...sash, sill: false });
  const spike = (x, y, z, high) => kit.fine(() => {
    kit.post(P(x, y), Z(z) - 0.2, Z(z + high * 0.55), 0.1, "black");
    kit.box([X(x) - 0.09, Y(y) - 0.09, Z(z + high * 0.3)], [X(x) + 0.09, Y(y) + 0.09, Z(z + high * 0.4)], "plain/black");
    kit.post(P(x, y), Z(z + high * 0.55), Z(z + high), 0.045, "black");
  });
  spike(tip[0], tip[1], tip[2], 0.95);
  spike(479.75, -500.15, 49.15, 1.05);
  // The boards of the gable, with an arch between them that shades the hood of the bay.
  kit.fine(() => {
    const at = (y, z, o = 0.66) => [X(480.4 - o), Y(y), Z(z)], peak = [-500.15, 49.05];
    for (const [y, z] of [[-502.95, 46.24], [-497.38, 46.24]]) {
      kit.beam(at(y, z), at(...peak), 0.09, 0.34, white);
      kit.beam(at(y, z - 0.02, 0.05), at(y, z - 0.02, 0.7), 0.1, 0.16, white);
    }
    const n = 8, arch = Array.from({ length: n + 1 }, (_, i) => { const a = (Math.PI * i) / n; return [-500.15 - 1.62 * Math.cos(a), 46.95 + 1.12 * Math.sin(a)]; });
    for (let i = 0; i < n; i++) {
      // Boards from the arch up to the slope.
      const up = ([y]) => peak[1] - 0.12 - Math.abs(y - peak[0]) * 1.01, [a, b] = [arch[i], arch[i + 1]];
      kit.beam(at(...a, 0.6), at(...b, 0.6), 0.08, 0.12, white);
      if (up(a) > a[1] || up(b) > b[1]) kit.plane([at(b[0], b[1], 0.58), at(a[0], a[1], 0.58), at(a[0], Math.max(a[1], up(a)), 0.58), at(b[0], Math.max(b[1], up(b)), 0.58)], white);
    }
    kit.beam(at(-500.15, 48.0, 0.63), at(-500.15, 49.1, 0.63), 0.12, 0.12, white);
  });
  // The narrow window of the north wing, over the porch.
  west(N[0], -493.95, 45.05, 46.15, 0.52, { ...sash, sill: false });
  lean(481.6, -498.0, 483.4, -492.3, 43.22, 44.05, "right", { over: 0.4 });
  deck(481.6, -498.0, 483.4, -492.3, floor);
  posts([[481.7, -492.42], [481.7, -494.95], [481.7, -497.9]], floor, 43.05, 0.17);
  kit.fine(() => {
    kit.beam([X(481.62), Y(-492.2), Z(43.0)], [X(481.62), Y(-498.05), Z(43.0)], 0.14, 0.24, white);
    kit.beam([X(481.62), Y(-492.36), Z(43.0)], [X(483.4), Y(-492.36), Z(43.0)], 0.14, 0.24, white);
    kit.screen([X(481.68), Y(-492.45), Z(42.5)], [X(481.68), Y(-497.9), Z(42.5)], 0.38, "fringe", trim);
  });
  kit.rail(P(481.7, -492.42), P(481.7, -494.95), Z(floor), { high: 0.8, skin: trim });
  kit.rail(P(483.4, -492.42), P(481.7, -492.42), Z(floor), { high: 0.8, skin: trim });
  kit.steps(P(481.55, -496.2), [-1, 0], { wide: 1.6, top: Z(floor) - 0.02, skin: "plank", sides: "white" });
  door(kit, P(N[0], N[3]), P(N[0], N[1]), { x: 4.75, y: 0, w: 0.95, h: 2.15, light: 0.35, trim, paint: "brown" });
  west(N[0], -494.2, 40.6, 42.5, 0.75, sash);
  stack(483.05, -500.15, 48.6, 49.95, { wide: 0.85, deep: 0.7 });
}));

// The barn of 704 on Cherry, with a white gable like a pediment over a door of two leaves.
register("tower-cherry-barn", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part } = t, W = [496.2, -504.8, 500.1, -496.5], white = "plain/" + trim, floor = 39.55;
  kit.body([part(...W, 42.85, 44.2, { roof: "gable", ridge: "in", over: 0.34 })], { dress: (s) => (s.side === "front" || s.side === "left" ? plain : guess(1, s.long, 3)) });
  const p = kit.onWall(P(W[0], W[1]), P(W[2], W[1]));
  door(kit, P(W[0], W[1]), P(W[2], W[1]), { x: 2.95, y: Z(floor + 0.08), w: 1.5, h: 2.05, light: 0.28, trim, paint: "white" });
  kit.fine(() => {
    kit.bar(p, -0.3, 4.2, Z(42.62), Z(42.78), 0.32, white);
    kit.bar(p, 0, 0.26, Z(floor), Z(42.62), 0.06, "plain/grey");
    // Two tall lights in the leaves.
    for (const x of [2.58, 3.32]) kit.plane([p(x - 0.24, Z(floor + 0.75), 0.06), p(x + 0.24, Z(floor + 0.75), 0.06), p(x + 0.24, Z(41.62), 0.06), p(x - 0.24, Z(41.62), 0.06)], "plain/grey");
  });
}));

// 912 Cherry, whose long roof with two chimneys shows over the barn, and its porch at the end.
register("tower-cherry-912", house((t) => {
  const { kit, X, Y, Z, trim, plain, guess, part, south, lean, posts, deck, stack } = t, W = [502.6, -503, 507.6, -493.9], floor = 39.9;
  kit.body([part(...W, 43.95, 46.0, { roof: "gable", ridge: "in", over: 0.5 })], { dress: (s) => (s.side === "front" ? plain : guess(1, s.long, 3)) });
  lean(502.6, -504.5, 507.6, -503, 43.12, 43.65, "back", { over: 0.35 });
  deck(502.6, -504.5, 507.6, -503, floor);
  posts([[502.75, -504.4], [505.1, -504.4], [507.45, -504.4]], floor, 43.0, 0.13);
  kit.fine(() => { for (const [x, s] of [[502.75, 1], [505.1, -1], [505.1, 1], [507.45, -1]]) kit.beam([X(x), Y(-504.4), Z(42.45)], [X(x + s * 0.5), Y(-504.4), Z(43.0)], 0.06, 0.1, "plain/" + trim); });
  south(W[1], 503.7, 40.7, 42.4, 0.8, { bars: [1, 2] });
  south(W[1], 506.5, 40.7, 42.4, 0.8, { bars: [1, 2] });
  south(W[1], 505.1, 44.1, 45.1, 0.6, { bars: [1, 2] });
  stack(505.1, -496.85, 45.3, 46.75, { wide: 0.5, deep: 0.62 });
  stack(504.6, -498.2, 44.6, 46.65, { wide: 0.6, deep: 0.75 });
}));

// 714 Ninth. A low gable to the street whose roof runs on over the porch, a long side with two
// windows far back, and a kitchen under a leaning roof.
register("tower-ninth-714", house((t) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, south, west, posts, deck, lean, stack } = t, W = [479.95, -467.8, 488, -461.8], floor = 39.45;
  kit.body([part(...W, 42.15, 44.0, { roof: "gable", ridge: "across", over: 0.45 })], { dress: (s) => (s.side === "front" || s.side === "left" ? plain : guess(1, s.long, 3)) });
  // The kitchen, lower and lower toward the east.
  for (const [a, b] of [[P(488, -467.8), P(490.4, -467.8)], [P(490.4, -467.8), P(490.4, -461.8)], [P(490.4, -461.8), P(488, -461.8)]]) kit.wall(a, b, Z(41.25), plain, { relief: false });
  kit.plane([[...P(488, -467.8), Z(41.2)], [...P(490.4, -467.8), Z(41.2)], [...P(490.4, -467.8), Z(41.25)], [...P(488, -467.8), Z(42.0)]], "plain/white");
  lean(488, -467.8, 490.4, -461.8, 41.22, 42.0, "left", { over: 0.25 });
  kit.solid(X(488), Y(-467.8), X(490.4), Y(-461.8));
  for (const x of [485.45, 486.88]) south(W[1], x, 40.05, 41.55, 0.72, { bars: [1, 2] });
  for (const y of [-464.6, -466.2]) west(W[0], y, 40.15, 41.62, 0.68, { bars: [1, 2] });
  door(kit, P(W[0], W[3]), P(W[0], W[1]), { x: 1.2, w: 0.9, h: 2.0, light: 0, trim, paint: "brown" });
  lean(478.3, -467.8, 479.95, -461.8, 41.45, 41.98, "right", { over: 0.25 });
  deck(478.3, -467.8, 479.95, -461.8, floor);
  posts([[478.4, -467.7], [478.4, -464.8], [478.4, -461.9]], floor, 41.4, 0.12);
  kit.steps(P(478.3, -466.2), [-1, 0], { wide: 1.2, top: Z(floor) - 0.02, skin: "plank", sides: "white" });
  stack(481.65, -464.8, 43.7, 44.85, { wide: 0.6, deep: 0.6 });
}));
