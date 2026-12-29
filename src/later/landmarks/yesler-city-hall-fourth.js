// What stands behind the City Hall in photograph ET of about 1902: the First Baptist Church and the houses with bays on Fourth
// between James and Cherry, the Hotel Mansfield on James and the Pioneer Hotel toward Fifth.
//
// Plans, floors and the height of the hotel are from the Sanborn map of 1905, sheet 143, laid over that of 1893 by the corners of
// the blocks. The west and south sides, their windows, gables and heights are read in ET. The sides to the north and east are
// guesses, and so are the colours. docs/research/yesler-city-hall.md has the measures.
import { register } from "./index.js";
import { cross, door, opening, sides } from "./church-parts.js";

const sash = (kit, a, b, x, y, w, h, more) => opening(kit, a, b, { x, y, w, h, trim: "white", ring: 0.1, bars: [1, 2], ...more });
const course = (kit, a, b, y0, y1, out, skin) => { const p = kit.onWall(a, b); kit.bar(p, 0, Math.hypot(b[0] - a[0], b[1] - a[1]), y0, y1, out, skin); };

// 417 James. The front faces north, so ET sees the wall at the right of u with nine windows on a floor, and the back with one
// row of windows above each other. The part on the street is wider by a step on both sides.
register("ych-hotel-mansfield", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, s = 1.3, step = -D + 7.1, sill = [-1.95, 1.45, 4.7, 7.85];
  const plain = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", bays: 0, foot: "brick" });
  const front = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", storeys: 3, bays: 5, window: "sash", top: "sash", ground: "shop", door: 2, belts: true, foot: "brick" });
  const path = [[-W, -D], [W, -D], [W, step], [W - s, step], [W - s, D], [-W + s, D], [-W + s, step], [-W, step]];
  path.forEach((a, i) => kit.wall(a, path[(i + 1) % path.length], H + 0.6, i ? plain : front));
  kit.flat(path, H, "tarroof/tar");
  for (const [a, b] of [[path[3], path[4]], [path[5], path[6]]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let i = 0; i < 9; i++) for (const y of sill) if (y > 0 || i > 2) opening(kit, a, b, { x: 1.25 + (i * (l - 2.6)) / 8, y, w: 0.95, h: 2, head: "segment", ring: 0, trim: "sandstone", sash: "white", bars: [1, 2] });
  }
  for (const y of sill.slice(1)) opening(kit, path[4], path[5], { x: 5.8, y, w: 1, h: 2, head: "segment", ring: 0, trim: "sandstone", sash: "white", bars: [1, 2] });
  kit.fine(() => {
    path.forEach((a, i) => course(kit, a, path[(i + 1) % path.length], H + 0.45, H + 0.7, 0.12, "plain/sandstone"));
    kit.box([-1.2, 1, H], [0.6, 4.6, H + 0.9], "glass/slate");
  });
  kit.cornice([[-W, -D], [W, -D]], H + 0.7, { high: 0.7, out: 0.55, skin: "plain/sandstone", style: "bracket" });
  kit.chimney([0.4, -2.4], H, H + 1.7, { wide: 0.7, deep: 0.7 });
});

// 509 Fifth. The tall part to the west has its gable toward ET, boarded white, with four windows on the floor below the eave to the
// south and four ventilators along the ridge. The low part to the east reaches Fifth.
register("ych-pioneer-hotel", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, rise = record.rise, m = -W + 13.6, low = H - 2.3;
  const wall = (bays, more) => kit.facade({ on: "clapboard", paint: "white", trim: "white", bays, storeys: 4, window: "sash", corners: true, foot: "boards", ...more });
  const [F, R, B, L] = sides(-W, -D, m, D);
  kit.wall(...F, H, wall(0)); kit.wall(...L, H, wall(0), { gable: rise }); kit.wall(...R, H, wall(0), { gable: rise }); kit.wall(...B, H, wall(4));
  for (let i = 0; i < 4; i++) for (const y of [H - 3, H - 5.9, H - 8.8]) sash(kit, ...F, 2.3 + i * 3.05, y, 0.85, 1.9);
  opening(kit, ...L, { x: D, y: H - 2.9, w: 1.1, h: 2.5, trim: "white", ring: 0.12, bars: [2, 3] });
  for (const y of [H - 5.9, H - 8.8]) for (const x of [2.3, 2 * D - 2.3]) sash(kit, ...L, x, y, 0.85, 1.9);
  kit.gable([-W, -D, m, D], H, rise, { along: "u", over: 0.35, skin: "roof/shingle", trim: "white" });
  for (let i = 0; i < 4; i++) kit.cylinder([-W + 3.6 + i * 2.9, 0.15], H + rise - 0.35, H + rise + 0.85, 0.24, 0.24, { sides: 8, skin: "plain/iron" });
  const e = [[m, -D], [W, -D], [W, D + 2.6], [m, D + 2.6]];
  e.forEach((a, i) => kit.wall(a, e[(i + 1) % 4], low, wall(i === 1 ? 5 : i === 3 ? 0 : 4, { storeys: 3, ground: i === 1 ? "door" : "same", door: 2 })));
  kit.flat(e, low, "tarroof/tar");
  kit.cornice(e, low, { high: 0.35, out: 0.35, skin: "plain/white", style: "plain", closed: true });
});

// The First Baptist Church after it was built larger. The front faces Fourth, u runs south. A gable with three lancets under a cross
// stands before the great roof, whose west gable shows above it in white boards. A narrow tower closes the south corner.
register("ych-first-baptist", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, rise = record.rise, f = -D + 7, r = -D + 24, low = H + 1, g = 5.4, at = 1.1;
  const wall = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, corners: true, foot: "stone" });
  const tall = (a, b, xs, y, w, h) => { for (const x of xs) opening(kit, a, b, { x, y, w, h, head: "pointed", trim: "white", ring: 0.16, bars: [2, 5] }); };
  // The great roof over the hall.
  kit.wall([-W, f], [W, f], H, wall, { gable: rise }); kit.wall([W, r], [-W, r], H, wall, { gable: rise });
  kit.wall([W, f], [W, r], H, wall); kit.wall([-W, r], [-W, f], H, wall);
  kit.gable([-W, f, W, r], H, rise, { along: "v", over: 0.45, ends: [0.5, 0.4], skin: "roof/shingle", trim: "white" });
  tall([W, f], [W, r], [2.6, 5.7, 8.8, 11.9, 15], 4.6, 1.3, 3.8); tall([-W, r], [-W, f], [2, 5.1, 8.2, 11.3, 14.4], 4.6, 1.3, 3.8);
  // The front with its own roof, which runs into the west gable.
  const l = at - g, e = at + g, a = [-W, -D], b = [W, -D];
  kit.wall(a, b, low, wall); kit.wall([W, -D], [W, f], low, wall); kit.wall([-W, f], [-W, -D], low, wall);
  kit.wall([l, -D], [e, -D], 0, wall, { from: low, gable: 6.4 });
  kit.gable([l, -D, e, f + 0.4], low, 6.4, { along: "v", over: 0.3, ends: [0.35, 0], skin: "roof/shingle", trim: "white" });
  kit.flat([[-W, -D], [l, -D], [l, f], [-W, f]], low, "tinroof/tin"); kit.flat([[e, -D], [W, -D], [W, f], [e, f]], low, "tinroof/tin");
  for (const [dx, h] of [[-1.35, 3.9], [0, 5.3], [1.35, 3.9]]) opening(kit, a, b, { x: W + at + dx, y: 8.3, w: 0.95, h, head: "pointed", trim: "white", ring: 0.14, bars: [1, 5] });
  cross(kit, [at, -D - 0.1], low + 6.4, 2.2, "white", "u");
  // The corner tower ends with a flat top a little above the eave.
  kit.box([W - 1.9, -D - 0.45, -3], [W + 0.35, -D + 2.1, low + 0.6], "clapboard/white");
  for (const y of [3.4, 6.7, 9.2]) sash(kit, [W - 1.9, -D - 0.45], [W + 0.35, -D - 0.45], 1.12, y, 0.6, 1.5);
  kit.fine(() => {
    course(kit, a, b, 5.5, 5.95, 0.35, "roof/shingle");
    for (const [x, y] of [[W - 6.2, 4.7], [W + 4.9, 4.7]]) kit.box([x - W - 0.6, -D - 0.3, 0.2], [x - W + 0.6, -D, y], "plain/white");
  });
  for (const x of [2.2, 5.4, W + 3.6, W + 6]) sash(kit, a, b, x, 2.1, 1, 2.6, { bars: [2, 3] });
  door(kit, a, b, { x: W + 0.6, y: 0.4, w: 2.4, h: 2.7, head: "pointed", paint: "brown" });
  kit.steps([0.6, -D], [0, -1], { wide: 3.4, top: 0.4, skin: "plank" });
  // The rooms behind it, of two floors.
  const c = [[-W, r], [W + 0.1, r], [W + 0.1, D], [-W, D]];
  c.forEach((p, i) => i && kit.wall(p, c[(i + 1) % 4], H - 1.5, kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 4, storeys: 2, corners: true, foot: "stone" })));
  kit.hip([-W, r, W + 0.1, D], H - 1.5, 2.2, { over: 0.35, skin: "roof/shingle", trim: "white" });
});

// The four houses of Fourth between the church and James: two floors, with bays at the corners under steep white gables. u runs south.
// bays: middle and width of each. porch: middle, width and floors.
function bayHouse(kit, record, plan, { bays, porches, bow, deep = 0 }) {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, rise = record.rise, paint = record.paint ?? "tan", back = D - deep;
  const wall = (n) => kit.facade({ on: "clapboard", paint, trim: "white", bays: n, storeys: 2, window: "sash", corners: true, foot: "stone" });
  const [F, R, , L] = sides(-W, -D, W, back);
  kit.wall(...F, H, wall(0)); kit.wall(...R, H, wall(4)); kit.wall([W, back], [-W, back], H, wall(deep ? 0 : 4)); kit.wall(...L, H, wall(4));
  kit.hip([-W, -D, W, back], H, rise, { over: 0.4, skin: "roof/shingle", trim: "white" });
  if (deep) {
    const w = W - 1.7, q = [[w, back], [w, D], [-w, D], [-w, back]];
    for (let i = 0; i < 3; i++) kit.wall(q[i], q[i + 1], H - 0.3, wall(i === 1 ? 4 : 2));
    kit.gable([-w, back - 3, w, D], H - 0.3, rise - 0.4, { along: "v", over: 0.3, skin: "roof/shingle", trim: "white" });
  }
  for (const [x, w] of bays) {
    const l = x - w / 2, r = x + w / 2, c = 0.75, o = -D - 0.8, i = -D + 1.2, path = [[l, -D], [l + c, o], [r - c, o], [r, -D]];
    for (let k = 0; k < 3; k++) kit.wall(path[k], path[k + 1], H, wall(0));
    // The gable stands square over the splayed bay.
    kit.plane([[l, o, H], [l, -D, H], [r, -D, H], [r, o, H]].reverse(), "plain/white");
    kit.wall([l, o], [r, o], 0.1, kit.facade({ on: "scales", paint: "white", trim: "white", bays: 0 }), { from: H, gable: 2.1 });
    kit.gable([l, o, r, i + 1.6], H + 0.05, 2.1, { along: "v", over: 0.22, ends: [0.25, 0], skin: "roof/shingle", trim: "white" });
    for (const y of [0.95, 4.35]) {
      sash(kit, path[1], path[2], (w - 2 * c) / 2, y, Math.min(1.1, w - 2 * c - 0.3), 1.95);
      for (const k of [0, 2]) sash(kit, path[k], path[k + 1], 0.54, y, 0.6, 1.95);
    }
    kit.fine(() => { for (let k = 0; k < 3; k++) course(kit, path[k], path[k + 1], 3.25, 3.85, 0.05, "plain/white"); });
  }
  if (bow) {
    const [v, w] = bow, o = W + 0.8, q = [[W, v - w / 2], [o, v - w / 2 + 0.9], [o, v + w / 2 - 0.9], [W, v + w / 2]];
    for (let k = 0; k < 3; k++) kit.wall(q[k], q[k + 1], H, wall(0));
    kit.plane([[W, v - w / 2, H], [o, v - w / 2, H], [o, v + w / 2, H], [W, v + w / 2, H]].reverse(), "plain/white");
    kit.wall([o, v - w / 2], [o, v + w / 2], 0.1, kit.facade({ on: "scales", paint, trim: "white", bays: 0 }), { from: H, gable: 1.9 });
    kit.gable([W - 3, v - w / 2, o, v + w / 2], H + 0.05, 1.9, { along: "u", over: 0.22, ends: [0, 0.25], skin: "roof/shingle", trim: "white" });
    for (const y of [0.95, 4.35]) { sash(kit, q[1], q[2], (w - 1.8) / 2, y, 1.2, 1.95); for (const k of [0, 2]) sash(kit, q[k], q[k + 1], 0.6, y, 0.6, 1.95); }
  }
  for (const [x, w, floors] of porches) {
    const l = x - w / 2, r = x + w / 2, o = -D - 0.75;
    for (let k = 0; k < floors; k++) {
      const z = k * 3.35;
      kit.box([l, o, z - 0.18], [r, -D, z], "plain/white");
      for (const u of [l + 0.1, r - 0.1]) kit.post([u, o + 0.1], z, z + 3.17, 0.14, "plain/white");
      if (k) kit.rail([l, o + 0.08], [r, o + 0.08], z, { high: 0.8, pattern: "spindles", skin: "plain/white" });
      door(kit, ...F, { x: x + W, y: z, w: 0.95, h: 2.15, paint: "brown", light: 0.4 });
    }
    kit.lean([l - 0.1, o - 0.15, r + 0.1, -D], floors * 3.35 - 0.15, floors * 3.35 + 0.25, { high: "back", skin: "roof/shingle", trim: "white" });
    kit.steps([x, o], [0, -1], { wide: 1.4, top: -0.05, skin: "plank" });
  }
  kit.chimney([W * 0.35, 0], H + 1, H + rise + 1.1, { wide: 0.6, deep: 0.6 });
}
register("ych-fourth-608", (kit, record, plan) => bayHouse(kit, record, plan, { bays: [[-plan.q.w / 2 + 1.75, 3.1], [plan.q.w / 2 - 1.75, 3.1]], porches: [[-1.3, 2.4, 2], [1.3, 2.4, 2]], deep: 7.4 }));
register("ych-fourth-606", (kit, record, plan) => bayHouse(kit, record, plan, { bays: [[-plan.q.w / 2 + 2.1, 3.4]], porches: [[plan.q.w / 2 - 1.9, 2.8, 2]] }));
register("ych-fourth-602", (kit, record, plan) => bayHouse(kit, record, plan, { bays: [[plan.q.w / 2 - 2.1, 3.4]], porches: [[-plan.q.w / 2 + 1.9, 2.8, 2]], bow: [0.6, 4.4] }));
