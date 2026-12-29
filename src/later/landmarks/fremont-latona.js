// The opera house of Fremont and the store with the lodge hall, both of wood, as photograph
// DH of about 1891 has them from the hill south of the outlet.
//
// The plans are off the map of 1893. Walls, roofs, the four windows of the hall and the dark
// openings are measured in DH, where a pixel is about 25 cm. Guessed: the sides that look away
// from DH, the doors, the colours and how the shop window is divided.
import { register } from "./index.js";
import { corners, volume } from "./public-parts.js";

// The front looks south on Dravus Street: u runs east, v north.
register("fremont-opera-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, EAVE = plan.q.wall ?? 3.9, RISE = plan.q.rise ?? 3.5, FRONT = EAVE + 2.9, PORCH = 3.4;
  const wood = { on: "boards", paint: "grey", trim: "weathered", foot: "boards", lit: 0.1 };
  const blind = kit.facade({ ...wood, bays: 0 }), side = kit.facade({ ...wood, bays: 5, window: "sash" });
  const [a, b, c, d] = corners([-W, -D, W, D]);
  kit.wall(a, b, FRONT, blind);
  kit.wall(b, c, EAVE, side);
  kit.wall(c, d, EAVE, blind, { gable: RISE });
  kit.wall(d, a, EAVE, side);
  // The roof slopes back behind the square front and ends in a gable at the north.
  const o = 0.35, k = RISE / W, low = EAVE - o * k, ridge = [0, -D + W * 0.8, EAVE + RISE], end = [0, D + o, EAVE + RISE];
  kit.plane([[W + o, -D, low], [W + o, D + o, low], end, ridge], "roof/shingle");
  kit.plane([[-W - o, D + o, low], [-W - o, -D, low], ridge, end], "roof/shingle");
  kit.plane([[-W - o, -D, low], [W + o, -D, low], ridge], "roof/shingle");
  // The back of the front, over the roof.
  kit.quad([W, -D + 0.12, EAVE - 0.3], [-W, -D + 0.12, EAVE - 0.3], [-W, -D + 0.12, FRONT], [W, -D + 0.12, FRONT], "boards/weathered");
  kit.quad([-W, -D, FRONT], [W, -D, FRONT], [W, -D + 0.12, FRONT], [-W, -D + 0.12, FRONT], "plain/weathered");
  // The open porch across the front, with the doors in its shade.
  const f = -D, out = 2.4;
  kit.lean([-W, f - out, W, f], PORCH - 0.3, PORCH, { up: "back", over: 0.2, trim: "weathered" });
  kit.box([-W, f - out, -0.5], [W, f, 0], "deck/plank");
  kit.solid(-W, f - out, W, f);
  const p = kit.onWall(a, b);
  kit.bar(p, W - 0.95, W + 0.95, 0, 2.5, 0.04, "plain/brown");
  for (let i = 0; i <= 5; i++) kit.post([-W + 0.15 + ((2 * W - 0.3) * i) / 5, f - out + 0.12], 0, PORCH - 0.3, 0.16, "plain/weathered");
  kit.fine(() => {
    for (const x of [2.6, 2 * W - 2.6]) kit.bar(p, x - 0.5, x + 0.5, 0.9, 2.4, 0.04, "plain/black");
    kit.bar(p, 0, 2 * W, FRONT - 0.22, FRONT + 0.05, 0.12, "plain/weathered");
  });
  kit.steps([0, f - out], [0, -1], { wide: 3, skin: "plank" });
});

// The front looks east on Lake Avenue: u runs north, v west. The lodge met over the store.
register("fremont-lodge-hall", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, EAVE = plan.q.wall ?? 8.8, FIRST = 4.6, f = -D;
  const wood = { on: "clapboard", paint: "white", trim: "white", corners: true, foot: "boards", bays: 0, lit: 0.2 };
  const blind = kit.facade(wood);
  volume(kit, [-W, f, W, D], 0, EAVE, { front: kit.facade({ ...wood, paint: "grey" }), left: blind, right: blind, back: blind }, { roof: "gable", ridge: "in", rise: plan.q.rise ?? 3.3, over: 0.4 });
  // Four tall windows of the hall in the south wall, toward the back.
  const s = kit.onWall([-W, D], [-W, f]);
  for (const x of [2.6, 5.4, 8.1, 10.7]) {
    kit.bar(s, x - 0.45, x + 0.45, FIRST + 0.8, FIRST + 3, 0.03, "plain/black");
    kit.fine(() => {
      for (const y of [FIRST + 0.7, FIRST + 1.9, FIRST + 3]) kit.bar(s, x - 0.55, x + 0.55, y, y + 0.09, 0.07, "plain/white");
      for (const e of [-0.52, 0.42]) kit.bar(s, x + e, x + e + 0.1, FIRST + 0.7, FIRST + 3.09, 0.07, "plain/white");
    });
  }
  // The dark shop under a light board, and the roof over the walk.
  const p = kit.onWall([-W, f], [W, f]), w = 2 * W;
  kit.bar(p, 0.3, w - 0.3, 0.1, 3.3, 0.03, "plain/black");
  kit.bar(p, 0, w, 3.4, 4.1, 0.1, "plain/white");
  for (const x of [w * 0.3, w * 0.7]) kit.bar(p, x - 0.4, x + 0.4, FIRST + 0.8, FIRST + 2.8, 0.04, "plain/black");
  kit.lean([-W, f - 1.9, W, f], 2.95, 3.4, { up: "back", over: 0.05 });
  kit.box([-W, f - 1.9, -0.5], [W, f, 0], "deck/plank");
  kit.solid(-W, f - 1.9, W, f);
  kit.fine(() => {
    for (const x of [0.3, w * 0.38, w * 0.62, w - 0.42]) kit.bar(p, x, x + 0.12, 0, 3.3, 0.08, "plain/white");
    kit.bar(p, 0.3, w - 0.3, 0.1, 0.7, 0.06, "plain/brown");
    for (const u of [-W + 0.12, 0, W - 0.12]) kit.post([u, f - 1.78], 0, 2.95, 0.13, "plain/white");
  });
  // The stairs to the hall go up outside at the back, as the map draws them.
  kit.box([-1, D, FIRST - 0.15], [1, D + 1.3, FIRST], "deck/plank", { under: true });
  kit.fine(() => {
    for (const x of [-0.9, 0.9]) kit.post([x, D + 1.2], -0.6, FIRST + 0.95, 0.12, "plain/weathered");
    const n = 22, run = 5.4;
    for (let i = 0; i < n; i++) { const u = 1 + (run * i) / n; if (u < W + 3) kit.box([u, D + 0.2, FIRST - 0.2 - (FIRST * i) / n], [u + run / n + 0.04, D + 1.2, FIRST - 0.14 - (FIRST * i) / n], "deck/plank", { under: true }); }
  });
});

// Three houses on the bank above the shore road, nearest of all to the camera of DH. No map has
// them and the bank they stood on is gone. One pixel is 7 to 13 cm there. Guessed: every wall but
// the south and the east one, and what the lower edge of the picture cuts off.
const house = { on: "clapboard", paint: "white", trim: "white", corners: true, foot: "boards", bays: 0, lit: 0.3 };
// A window with its sash, x and y from the left and the lower end of a wall, down from `top`.
const pane = (kit, p, x0, x1, top, tall, { blind = 0 } = {}) => {
  const low = top - tall, mid = top - tall / 2;
  kit.bar(p, x0, x1, low, top, 0.03, "plain/black");
  if (blind) kit.bar(p, x0 + 0.05, x1 - 0.05, top - tall * blind, top - 0.04, 0.04, "plain/white");
  kit.fine(() => {
    for (const [a, b, c, d] of [[x0 - 0.12, x1 + 0.12, low - 0.12, low], [x0 - 0.12, x1 + 0.12, top, top + 0.14], [x0 - 0.12, x0, low, top], [x1, x1 + 0.12, low, top], [x0, x1, mid - 0.03, mid + 0.03]]) kit.bar(p, a, b, c, d, 0.07, "plain/white");
  });
};

// The house in the corner of the picture: a long roof, a higher and shorter one behind it, and
// two tall chimneys. The front looks south, u runs east.
register("fremont-bank-long-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, EAVE = plan.q.wall ?? 5.7, RISE = plan.q.rise ?? 4.2, side = kit.facade({ ...house, bays: 2, storeys: 2, window: "sash" }), blind = kit.facade(house);
  volume(kit, [-W, -D, W, D], 0, EAVE, { front: blind, right: blind, left: side, back: blind }, { roof: "gable", ridge: "across", rise: RISE, over: 0.4, trim: "slate" });
  // The part behind: its ridge is 80 cm higher, its east end stands 6 m back from that of the front.
  const [l, r, deep, up] = [W - 14.5, W - 6, 7, EAVE + 1];
  volume(kit, [l, D, r, D + deep], 0, up, { right: side, left: side, back: side, front: null }, { roof: "gable", ridge: "across", rise: RISE - 0.2, over: 0.3, trim: "slate" });
  kit.wall([l, D], [r, D], up - EAVE + 0.6, blind, { from: EAVE - 0.6, foot: 0 });
  kit.solid(l, D, r, D + deep);
  const p = kit.onWall([-W, -D], [W, -D]);
  pane(kit, p, 0.9, 2.05, EAVE - 0.65, 2.1, { blind: 0.5 });
  pane(kit, p, 5.1, 6.25, EAVE - 0.65, 2.1);
  // Both chimneys are whitewashed and stand on the front ridge.
  kit.chimney([-2.5, 0], EAVE + RISE - 0.6, EAVE + RISE + 1.8, { wide: 0.6, deep: 0.6, skin: "brick/cream" });
  kit.chimney([2.2, 0], EAVE + RISE - 0.6, EAVE + RISE + 3.6, { wide: 0.55, deep: 0.55, skin: "brick/cream" });
});

// The white house up the bank with an open porch cut out of its west end. The ground there is
// a floor higher than at the east wall, which shows two rows of windows.
register("fremont-bank-porch-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, EAVE = plan.q.wall ?? 5.7, RISE = plan.q.rise ?? 2.3, FLOOR = EAVE - 3.1, m = -W + 3.9, in_ = -D + 1.7, blind = kit.facade(house);
  kit.wall([m, -D], [W, -D], EAVE, blind);
  kit.wall([W, -D], [W, D], EAVE, blind, { gable: RISE });
  kit.wall([W, D], [-W, D], EAVE, kit.facade({ ...house, bays: 4, storeys: 2, window: "sash" }));
  kit.wall([-W, D], [-W, in_], EAVE, blind);
  kit.wall([-W, in_], [m, in_], EAVE, blind);
  kit.wall([m, in_], [m, -D], EAVE, blind);
  kit.wall([-W, D], [-W, -D], 0.02, blind, { from: EAVE, foot: 0, gable: RISE });
  kit.gable([-W, -D, W, D], EAVE, RISE, { along: "u", over: 0.35, trim: "slate" });
  kit.plane([[-W, in_, EAVE - 0.02], [m, in_, EAVE - 0.02], [m, -D, EAVE - 0.02], [-W, -D, EAVE - 0.02]], "plain/white");
  // The porch: its floor on boards, a door, a window, one post at the corner and a rail.
  kit.box([-W, -D, min0(kit, -W, -D) - 0.3], [m, in_, FLOOR], "boards/weathered");
  const q = kit.onWall([-W, in_], [m, in_]);
  kit.bar(q, 0.75, 1.5, FLOOR, FLOOR + 2.2, 0.04, "plain/black");
  pane(kit, q, 2.2, 2.9, FLOOR + 2.1, 1.3);
  for (const u of [-W + 0.1, m - 0.1]) kit.post([u, -D + 0.1], FLOOR, EAVE, 0.15, "plain/white");
  kit.fine(() => kit.rail([-W + 0.1, -D + 0.1], [m - 0.1, -D + 0.1], FLOOR, { high: 0.85 }));
  const e = kit.onWall([W, -D], [W, D]), k = plan.q.d / 4.4;
  for (const top of [EAVE - 0.55, EAVE - 3.35]) for (const [a, b] of [[0.4, 1], [1.8, 2.5], [2.65, 3.35]]) pane(kit, e, a * k, b * k, top, 1.75);
});
const min0 = (kit, u, v) => Math.min(0, kit.ground(u, v));

// The cottage below it: a pale hipped roof with one chimney, a small window under the eave and
// a door in the east side.
register("fremont-bank-cottage", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, EAVE = plan.q.wall ?? 4.4, RISE = plan.q.rise ?? 1.9, blind = kit.facade(house);
  volume(kit, [-W, -D, W, D], 0, EAVE, { front: blind, right: kit.facade({ ...house, paint: "grey" }), back: blind, left: kit.facade({ ...house, bays: 2, storeys: 1, window: "cottage" }) }, { roof: "hip", rise: RISE, over: 0.35 });
  pane(kit, kit.onWall([-W, -D], [W, -D]), W - 0.25, W + 0.3, EAVE - 0.25, 1.1);
  const e = kit.onWall([W, -D], [W, D]);
  kit.bar(e, D - 0.7, D + 0.2, 0.1, 2.2, 0.04, "plain/black");
  kit.fine(() => { for (const x of [D - 0.82, D + 0.2]) kit.bar(e, x, x + 0.12, 0, 2.32, 0.07, "plain/white"); });
  kit.chimney([0, -0.4], EAVE + RISE - 0.5, EAVE + RISE + 0.75, { wide: 0.5, deep: 0.5, skin: "brick/brick" });
  kit.steps([W, -0.25], [1, 0], { wide: 1.1, skin: "plank" });
});

// The works at the north end of the trestle, two gables side by side as photograph DJ of 1893
// has them. The front looks south-east at the camera: u runs north-east. Guessed: the back, the
// east wall and what stands before the lower part of the front, which brush and a shed hide.
register("fremont-trestle-works", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, EAVE = plan.q.wall ?? 7, RISE = plan.q.rise ?? 5;
  const wood = { on: "boards", paint: "weathered", trim: "weathered", foot: "posts", bays: 0, lit: 0.1 }, blind = kit.facade(wood);
  const roof = { roof: "gable", ridge: "in", rise: RISE, over: 0.4, skin: "boards/weathered", trim: "weathered" };
  volume(kit, [-W, -D, W, D], 0, EAVE, blind, roof);
  // The west part stands 6 m back and is a little lower.
  const l = -W - 9.5, f = -D + 6;
  volume(kit, [l, f, -W, D + 4], 0, EAVE - 0.5, { front: blind, left: kit.facade({ ...wood, bays: 3, window: "barn", storeys: 2 }), back: blind, right: null }, { ...roof, over: 0.3 });
  kit.solid(l, f, -W, D + 4);
  // Tall white panels, doors or boards, in the west wall of the front part, and a dark opening below.
  const s = kit.onWall([-W, f], [-W, -D]);
  for (const [a, b, y0, y1] of [[0.4, 1.7, 3.4, 6.2], [3.2, 4.4, 3.4, 6.2], [0.4, 1.7, 0.2, 2.6], [3.2, 4.4, 0.2, 2.6]]) kit.bar(s, a, b, y0, y1, 0.04, "boards/white");
  kit.bar(s, 1.9, 3, 0.2, 2.4, 0.03, "plain/black");
  const p = kit.onWall([-W, -D], [W, -D]);
  kit.bar(p, W - 0.1, W + 1, 0, 2.3, 0.03, "plain/black");
  kit.fine(() => kit.bar(p, 0, 2 * W, EAVE - 0.1, EAVE + 0.1, 0.05, "plain/weathered"));
});

// Slabs and edgings from the saws, thrown on a heap beside the lumber wharf, as photograph DK of
// 1892 has it. Its outline against the mill is measured. Its back and which slab lies where are made up.
register("fremont-slab-heap", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, N = 12, M = 6;
  // Its height along the heap, from the west to the east.
  const crest = [0.6, 3.4, 5.3, 5.6, 5.3, 5, 4.9, 4.6, 4.1, 3.3, 2.3, 1.2, 0.3];
  let seed = 11;
  const chance = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const at = (i, j) => { const k = (2 * j) / M - 1; return [-W + (2 * W * i) / N, D * k, -1 + (crest[i] + 1) * (1 - k * k) ** 0.8 * (j % M ? 0.94 + 0.12 * chance() : 1)]; };
  const net = Array.from({ length: N + 1 }, (_, i) => Array.from({ length: M + 1 }, (_, j) => at(i, j)));
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) kit.quad(net[i][j], net[i + 1][j], net[i + 1][j + 1], net[i][j + 1], "boards/weathered");
  for (let k = 0; k < 90; k++) {
    const i = Math.floor(chance() * (N - 1)), j = 1 + Math.floor(chance() * (M - 1)), [x, y, z] = net[i][j], a = (chance() - 0.5) * 2.4, l = 1.5 + 2 * chance(), t = (chance() - 0.5) * 1.2;
    kit.beam([x - l * Math.cos(a), y - l * Math.sin(a), z + 0.12 - t * 0.5], [x + l * Math.cos(a), y + l * Math.sin(a), z + 0.12 + t * 0.5], 0.28, 0.1, chance() < 0.4 ? "plain/tan" : "boards/weathered");
  }
  kit.solid(-W + 3, -D + 2, W - 6, D - 2);
});

// What stands out of the west side of the Westlake trestle in photograph DJ of 1893: the caps of
// its bents, some 3 m beyond the planks, a pile under each, and the leaning poles that hold up the
// telegraph poles. The frame is the scene's own, moved to the record. The ends of seven caps and
// the first leaning pole are measured. Guessed: the feet of the other two, which brush hides, and
// how deep the piles go.
register("fremont-trestle-caps", (kit, record) => {
  const [X, Y] = record.at, Z = record.floor, CAP = -50.75 - Z;
  const at = ([x, y]) => [x - X, y - Y];
  // The outer end of each cap, and where it goes under the planks.
  const CAPS = [
    [[1482.2, 3961.3], [1485, 3963]], [[1484.2, 3956.7], [1487.3, 3958.3]], [[1486.8, 3952.1], [1489.8, 3953.7]], [[1489.2, 3947.9], [1492.2, 3949.7]],
    [[1491.4, 3943.6], [1494, 3945.6]], [[1493.6, 3938.7], [1496.2, 3940.6]], [[1495.5, 3934.4], [1498.5, 3936]],
  ].map((c) => c.map(at));
  for (const [[a, b], [c, d]] of CAPS) {
    const l = Math.hypot(c - a, d - b), u = [(c - a) / l, (d - b) / l], end = l + 1.2;
    kit.beam([a, b, CAP], [a + u[0] * end, b + u[1] * end, CAP], 0.34, 0.38, "timber/pile");
    kit.cylinder([a + u[0] * 1.1, b + u[1] * 1.1], -4, CAP - 0.19, 0.2, 0.18, { sides: 7, skin: "timber/pile" });
  }
  // A pale stump of a pile that carries nothing.
  kit.cylinder(at([1492.9, 3940.7]), -4, 2.2, 0.24, 0.2, { sides: 7, skin: "log/weathered" });
  // Foot and top of each leaning pole.
  for (const [p, q, low, high] of [
    [[1487.7, 3952.1], [1489.7, 3955.1], -50.55, -44], [[1461.9, 4003.2], [1464.5, 4006.5], -50.7, -43.9], [[1422.2, 4062.4], [1425, 4066], -50.6, -42.6],
  ]) kit.beam([...at(p), low - Z], [...at(q), high - Z], 0.2, 0.2, "log/weathered");
});
