// Saw mills, and the grain elevator of West Seattle.
//
// stetson-mill-1888: Stetson & Post, from the map of 1888. The long low house with its rows of
// small windows and the lean-to at the end follows the picture of their mill of 1882 (UW, Curtis
// 1175), which Prosch says burnt in 1885. The eaves and the ridge are measured in photograph CO.
// stetson-mill: the mill after the great fire, plan of 1893, bowed roof, arch over the log way
// and the stack on a brick foot after Koch.
// western-mill: photograph JG, La Roche's picture over Westlake: iron-clad power house, three stacks behind it,
// the tank on its tower and the long clerestory of the mill. Their places are those of the sheet of 1893.
// lake-shore-mill, kerry-mill, kerry-power, union-bay-mill: plans of 1893 (Union Bay has none),
// masses after Koch. fremont.js has the mill of Fremont and works-stimson.js those of Stimson.
// yesler-mill-1884, mechanics-mill: the mill on Yesler's wharf on the maps of 1884 and 1888. Only
// the plans, the floors and the iron of the second are known.
// grain-elevator: Seattle Terminal Railway & Elevator Co., from Warner 27 and Koch.
import { register } from "./index.js";
import { corners } from "../build.js";
import { barrels, bowed, gap, hall, lantern, logway, lumber, onDeck, onRoof, painted, pathOf, pipe, slider, tank } from "./works-parts.js";

const mill = (kit, more = {}) => kit.facade({ on: "boards", paint: "weathered", trim: "weathered", storeys: 2, first: 4, window: "mill", foot: "posts", bays: 0, lit: 0.35, ...more });

// A lean-to along the wall a→b.
function leanTo(kit, a, b, { out = 4, high = 5, low = 3, facade, skin = "roof/shingle", trim = "weathered" }) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), at = (x, o) => p(x, 0, o).slice(0, 2);
  const f = { ...facade, storeys: 1, first: low };
  kit.wall(at(0, out), at(l, out), low, f);
  for (const [s, e, t] of [[at(0, 0), at(0, out), [[0, high], [out, low]]], [at(l, out), at(l, 0), [[0, low], [out, high]]]]) kit.wall(s, e, low, { ...f, bays: 1 }, { top: t.reverse() });
  kit.plane([p(-0.3, low - 0.05, out + 0.35), p(l + 0.3, low - 0.05, out + 0.35), p(l + 0.3, high + 0.08, 0), p(-0.3, high + 0.08, 0)], skin);
  kit.fine(() => {
    kit.quad(p(-0.3, low - 0.22, out + 0.35), p(l + 0.3, low - 0.22, out + 0.35), p(l + 0.3, low - 0.05, out + 0.35), p(-0.3, low - 0.05, out + 0.35), "plain/" + trim);
    kit.plane([p(-0.3, high - 0.06, 0), p(l + 0.3, high - 0.06, 0), p(l + 0.3, low - 0.2, out + 0.35), p(-0.3, low - 0.2, out + 0.35)], "deck/" + trim);
  });
}

register("stetson-mill-1888", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { bays: 13, first: 2.8, foot: "boards" });
  const { path: [a, b, c, e], eave, top } = hall(kit, { size: [w, d - 4], at: [0, 2], high: 5.4, rise: 2.6, along: "u", facade: f, end: { ...f, bays: 4, attic: 2 }, over: 0.6 });
  leanTo(kit, [-w / 2, -d / 2 + 4], [w / 2 - 15, -d / 2 + 4], { out: 4, high: 4.6, low: 3.2, facade: { ...f, bays: 9 } });
  slider(kit, b, c, 8, { wide: 4, high: 3.5 });
  gap(kit, e, a, 8, { wide: 4.5, high: 3.4 });
  // Boilers in a house of their own, a stack of sixty feet and the tank beside it.
  const u = w / 2 - 9.5, v = -d / 2 - 0.5, boil = hall(kit, { at: [u, v], size: [8.5, 9], high: 4.2, rise: 2.2, facade: { ...f, storeys: 1, bays: 2 } });
  kit.fine(() => gap(kit, boil.path[0], boil.path[1], 4.2, { wide: 2.6, high: 2.8 }));
  pipe(kit, [u - 5.8, v - 1], 1.6, 19, { base: -0.1, low: eave - 1.5, wide: 1.25 });
  tank(kit, [w / 2 - 1.6, v], { base: 4.6, wide: 3.8 });
  barrels(kit, -w / 2 + 6, w / 2 - 6, top, { along: "u", at: 2, every: 9 });
  // A platform at the west end, where the boards come out.
  kit.box([-w / 2 - 11, -d / 2 + 3, 2.4], [-w / 2, d / 2 - 1, 2.6], "deck/weathered", { under: true });
  kit.fine(() => { for (const x of [-10.6, -5.5, -0.6]) for (const y of [-d / 2 + 3.4, 1.5, d / 2 - 1.4]) kit.post([-w / 2 + x, y], 0, 2.4, 0.28, "timber/pile"); });
  for (const [x, y, z] of [[-12, -4, 3.2], [-4.5, -4.5, 2.6], [4, -4, 3.6]]) lumber(kit, [x, -d / 2 + y], { high: z, long: 5.5 });
});

register("stetson-mill", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { paint: "white", trim: "brown", bays: 12, foot: "boards", first: 4 }), deep = d - 11;
  // The saw mill under a broad hipped roof, the planer room beside it under a bowed one.
  const main = [-w / 2, -d / 2, w / 2 - 6, -d / 2 + deep], [a, b, c, e] = corners(main);
  kit.walls([a, b, c, e], 6.6, (i) => ({ ...f, bays: i % 2 ? 5 : 12 }));
  kit.hip(main, 6.6, 5.4, { over: 0.6, skin: "roof/shingle", trim: "brown" });
  kit.at({ at: [0, d / 2 - 5.5], turn: 90 }, () => {
    bowed(kit, { size: [11, w], high: 5.6, rise: 3.1, facade: { ...f, bays: 3, storeys: 1, first: 5 }, side: { ...f, bays: 14, storeys: 1, first: 5 }, skin: "roof/shingle", trim: "brown" });
    gap(kit, [-5.5, -w / 2], [5.5, -w / 2], 5.5, { wide: 5, high: 3.8, trim: "brown" });
  });
  // The high arch where the logs come up, at the west end.
  kit.at({ at: [-w / 2 - 3, -d / 2 + deep * 0.62], turn: 270 }, () => {
    bowed(kit, { size: [7.5, 8], high: 6.2, rise: 2.6, facade: { ...f, bays: 0, ground: "same" }, skin: "roof/shingle", trim: "white" });
    gap(kit, [-3.75, -4], [3.75, -4], 3.75, { wide: 5.6, high: 6, trim: "white" });
  });
  logway(kit, [-w / 2 - 7, -d / 2 + deep * 0.62], [-1, 0], { long: 28, wide: 3.4, top: 1.6, end: -3.4 });
  // Blacksmith at the left of the yard side, boilers with a stack on a foot of brick, moulding shed.
  const smith = hall(kit, { at: [-w / 2 + 5, -d / 2 - 2.5], size: [7, 6], high: 3.6, rise: 2, facade: { ...f, storeys: 1, bays: 2 }, trim: "brown" });
  gap(kit, smith.path[0], smith.path[1], 3.5, { wide: 2.4, high: 2.7, trim: "brown" });
  hall(kit, { at: [-w / 2 + 15.5, -d / 2 - 3.5], size: [9, 7.5], high: 4.4, rise: 2.4, facade: { ...f, storeys: 1, bays: 2 }, trim: "brown" });
  pipe(kit, [-w / 2 + 22.5, -d / 2 - 4], 4.2, 27, { base: -0.1, wide: 1.5, guys: 9, low: 0.1 });
  tank(kit, [-w / 2 + 26.6, -d / 2 - 3], { base: 9.5, wide: 3.6 });
  hall(kit, { at: [w / 2 - 14, -d / 2 - 3.5], size: [13, 7], high: 3.8, rise: 2, along: "u", facade: { ...f, storeys: 1, bays: 4 }, trim: "brown" });
  for (const x of [w * 0.42, w * 0.6]) slider(kit, a, b, x, { wide: 3.6, high: 3.5, skin: "brown", trim: "white" });
  painted(kit, "STETSON & POST MILL CO.", kit.onWall(a, b)(w * 0.36, 0, 0.07).slice(0, 2), kit.onWall(a, b)(w * 0.7, 0, 0.07).slice(0, 2), 4.35, 0.62, { ink: "black" });
  barrels(kit, -w / 2 + 13, w / 2 - 19, 11.95, { along: "u", at: -d / 2 + deep / 2, every: 6 });
  for (const [x, y, z] of [[-3, -9, 3.6], [5, -10, 4.2], [-3, -14.5, 4], [6, -15, 3], [w / 2 - 8, -13, 3.8]]) lumber(kit, [x, -d / 2 + y], { high: z, long: 6 });
});

register("western-mill", (kit, record, plan) => {
  const { d } = plan.q, z = kit.oz - 0.1;
  kit.terrain = () => z;
  const iron = (more) => kit.facade({ on: "corrugated", paint: "tin", trim: "weathered", storeys: 1, first: 4.2, window: "cottage", foot: "boards", bays: 0, lit: 0.3, ...more });
  const board = mill(kit, { bays: 10, foot: "boards" }), y0 = -d / 2, cut = y0 + 41;
  // The planing mill at the south end, after the sheet.
  const plane = hall(kit, { at: [0, (y0 + cut) / 2], size: [22, 41], high: 6.8, rise: 5, facade: { ...board, bays: 6, attic: 2 }, side: { ...board, bays: 9 }, skip: ["back"], over: 0.5 });
  slider(kit, plane.path[0], plane.path[1], 6.2, { wide: 4, high: 3.6 });
  gap(kit, plane.path[0], plane.path[1], 15.5, { wide: 4, high: 3.6 });
  kit.sign("WESTERN MILL CO.", [-6.5, y0], [6.5, y0], 7.35, 1.05, { board: "white", ink: "black" });
  // What follows was measured in photograph JG and stands by the sheet of 1893. The saw mill has a low broad roof
  // and a long row of glass along its ridge.
  const mid = -6.9, m = hall(kit, { at: [mid, (cut + 61) / 2], size: [22.8, 61 - cut], high: 7.8, rise: 2.85, facade: { ...board, first: 4.4, bays: 5, attic: 1 }, side: { ...iron(), storeys: 2, first: 4.4, window: "mill", bays: 16 }, skin: "tarroof/tar" });
  const top = [-9, cut + 4, mid - (-9 - mid), 54.6], ring = corners(top), glass = kit.facade({ on: "boards", paint: "white", trim: "weathered", storeys: 1, first: 1.5, window: "pair", foot: "boards", lit: 0.5 });
  kit.walls(ring, 1.75, (i) => ({ ...glass, bays: i % 2 ? 34 : 2 }), { from: 9.95 });
  kit.gable(top, 11.7, 0.7, { along: "v", over: 0.4, skin: "tarroof/tar", trim: "weathered" });
  logway(kit, [-8.8, 61], [0, 1], { long: 30, wide: 3.4, top: 4.4, end: -3.2 });
  gap(kit, m.path[2], m.path[3], 13.3, { from: 4.5, wide: 5, high: 3.2 });
  // The smithy, a gable to the north and a row of small panes to the street.
  const smith = hall(kit, { at: [-21.6, -2.2], size: [6.8, 14.6], high: 4.75, rise: 2.2, facade: { ...board, storeys: 1, bays: 0 }, side: { ...board, storeys: 1, bays: 0 }, skin: "roof/shingle" });
  kit.fine(() => {
    const w = kit.onWall(smith.path[3], smith.path[0]);
    kit.quad(w(0.4, 1.35, 0.03), w(7.6, 1.35, 0.03), w(7.6, 2.9, 0.03), w(0.4, 2.9, 0.03), "plain/black");
    for (let k = 0; k <= 18; k++) kit.bar(w, 0.4 + k * 0.4 - 0.03, 0.4 + k * 0.4 + 0.03, 1.35, 2.9, k % 3 ? 0.05 : 0.09, "plain/white");
    for (let k = 0; k <= 4; k++) kit.bar(w, 0.35, 7.65, 1.33 + k * 0.39, 1.38 + k * 0.39, 0.06, "plain/white");
  });
  // Boiler house with three stacks. The sheet prints a hundred feet, and the picture gives that to the first.
  const boil = hall(kit, { at: [-29.3, 32.6], size: [11.2, 28.6], high: 5, rise: 2.8, facade: iron({ bays: 2 }), side: iron({ bays: 7 }), skin: "tarroof/tin" });
  lantern(kit, { from: 22, to: 43, u: -29.3, z: boil.top - 0.5, wide: 1.8, high: 0.9, rise: 0.4, skin: "tarroof/tin" });
  [[40.4, 30.3, 1.5], [31.3, 28.7, 1.4], [19.3, 27.7, 1.2]].forEach(([v, h, t]) => pipe(kit, [-27.5, v], 5.3, h, { wide: t, guys: 8, low: 4.4 }));
  // The power house on the street: corrugated iron, ridge along the street, a rail with one door open and one shut.
  const p = hall(kit, { at: [-52.45, 36.35], size: [15.3, 18.3], high: 4.7, rise: 3.6, facade: iron(), side: iron(), skin: "tarroof/tin", over: 0.2 });
  const [a, , , c] = p.path, west = kit.onWall(c, a);
  slider(kit, c, a, 7.95, { wide: 2.85, high: 2.75, skin: "weathered", brace: "none" });
  gap(kit, c, a, 10.8, { wide: 2.8, high: 2.75 });
  kit.fine(() => {
    kit.bar(west, 6.1, 12.8, 2.8, 2.95, 0.2, "plain/white");
    for (const x of [1.15, 4.15, 13.15, 16.15]) {
      kit.quad(west(x, 1.12, 0.04), west(x + 0.95, 1.12, 0.04), west(x + 0.95, 2.75, 0.04), west(x, 2.75, 0.04), "plain/black");
      kit.bar(west, x - 0.12, x + 1.07, 1.02, 1.12, 0.14, "plain/white");
      for (const k of [0, 1, 2, 3]) kit.bar(west, x + k * 0.317 - 0.025, x + k * 0.317 + 0.025, 1.12, 2.75, 0.07, "plain/white");
      for (const k of [1, 2, 3, 4]) kit.bar(west, x, x + 0.95, 1.12 + k * 0.4075 - 0.03, 1.12 + k * 0.4075 + 0.02, 0.07, "plain/white");
    }
  });
  // The tank on its tower of eight posts, which stand on the roof of a small house.
  const q = hall(kit, { at: [-48.4, 4.8], size: [8.6, 8.9], high: 3.2, rise: 3.2, along: "v", facade: { ...board, storeys: 1, bays: 0 }, side: { ...board, storeys: 1, bays: 0, paint: "white" }, over: 0.45 });
  kit.fine(() => {
    const w = kit.onWall(q.path[3], q.path[0]);
    kit.quad(w(0.5, 0.9, 0.03), w(2.3, 0.9, 0.03), w(2.3, 2, 0.03), w(0.5, 2, 0.03), "plain/black");
    for (const x of [0.45, 1.35, 2.25]) kit.bar(w, x, x + 0.1, 0.85, 2.05, 0.08, "plain/white");
    for (const y of [0.85, 1.4, 1.98]) kit.bar(w, 0.45, 2.35, y, y + 0.07, 0.08, "plain/white");
  });
  tower(kit, [-48.8, 4.6]);
  // The derrick of white timbers and the slabs beside it.
  kit.fine(() => {
    const [x, y] = [-67.4, 50], t = "timber/white", foot = [-58.6, 45.7], head = [x + 0.6, y - 0.3, 12.1];
    kit.post([x, y], 0, 12.5, 0.32, t);
    kit.beam([foot[0], foot[1], 0], head, 0.3, 0.3, t, { ends: false });
    for (const h of [3.7, 6.4, 9.9]) { const k = 1 - h / 12.1; kit.beam([x, y, h], [x + 0.6 + (foot[0] - x - 0.6) * k, y - 0.3 + (foot[1] - y + 0.3) * k, h], 0.22, 0.24, t); }
    kit.beam([x, y, 5.6], [-60, 47.5, 0.2], 0.2, 0.24, t, { ends: false });
    // The heap of slabs, higher toward its middle, and the timbers that lie about the yard.
    for (let i = 0; i < 260; i++) {
      const a = kit.rand() * 2 - 1, b = kit.rand() * 2 - 1, u = -65 + 4.6 * a, v = 51 + 4.2 * b, z = 0.1 + 2.7 * (1 - Math.max(a * a, b * b)) * (0.35 + 0.65 * kit.rand()), w = kit.rand() * 6.3;
      kit.beam([u, v, z], [u + 1.5 * Math.cos(w), v + 1.5 * Math.sin(w), z + 0.25 * (kit.rand() - 0.5)], 0.18, 0.07, i % 3 ? "timber/plank" : "timber/weathered");
    }
    for (const [u, v, l, n, h] of [[-73, 21.6, 8.4, 6, 2], [-63.5, 13, 7, 7, 2], [-48, 14, 6.5, 6, 2], [-63.4, 35.7, 4.5, 3, 2], [-71, 38.5, 5, 4, 1]])
      for (let r = 0; r < h; r++) for (let c = 0; c < n; c++) { const x = u + (c - n / 2) * 0.42 + r * 0.1, d = 0.8 * (kit.rand() - 0.5); kit.beam([x, v - l / 2 + d, 0.17 + r * 0.3], [x + 0.15 * (kit.rand() - 0.5), v + l / 2 + d, 0.17 + r * 0.3], 0.3, 0.27, "timber/plank"); }
  });
  for (const [u, v, h, n] of [[-70.6, 46.6, 1.72, 7], [-56, -2, 1, 6], [-31, 5, 2.4, 6.5], [-31, -3, 2, 6.5]]) lumber(kit, [u, v], { high: h, long: n, along: "v" });
});

// The water tower of the Western Mill, measured in JG: eight posts that lean in, braces in crosses, a round tank.
function tower(kit, at) {
  const low = 3.6, top = 16.2, skin = "timber/brown", r = 2.6;
  const p = (i, z) => { const a = ((i + 0.5) * Math.PI) / 4, w = 4.45 - ((z - low) * 1.6) / (top - low); return [at[0] + w * Math.cos(a), at[1] + w * Math.sin(a), z]; };
  for (let i = 0; i < 8; i++) kit.beam(p(i, low), p(i, top), 0.32, 0.32, skin, { ends: false });
  kit.fine(() => {
    const rows = [low, 6.65, 9.8, 12.9, top];
    for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) {
      kit.beam(p(i, rows[k]), p(i + 1, rows[k + 1]), 0.09, 0.2, skin, { ends: false });
      kit.beam(p(i + 1, rows[k]), p(i, rows[k + 1]), 0.09, 0.2, skin, { ends: false });
      kit.beam(p(i, rows[k + 1]), p(i + 1, rows[k + 1]), 0.18, 0.26, skin, { ends: false });
    }
    // Two poles put through it below the floor.
    kit.beam([at[0] - 4.6, at[1] - 1, 15], [at[0] + 3.6, at[1] - 1, 14.6], 0.16, 0.16, skin);
    kit.beam([at[0] - 1, at[1] - 4.6, 14.6], [at[0] - 1, at[1] + 4, 14.4], 0.16, 0.16, skin);
  });
  kit.lathe(at, [[3.7, top], [3.7, top + 0.15], [r, top + 0.45]], { sides: 8, turn: Math.PI / 8, skin: "plain/brown" });
  kit.cylinder(at, top + 0.3, 21.2, r, r * 0.95, { sides: 20, skin: "boards/barn" });
  kit.spire(at, r, 21.2, 0.9, { sides: 16, over: 0.35, bell: 0, skin: "roof/barn", finial: 0, trim: "weathered" });
  kit.fine(() => {
    for (let i = 0; i < 5; i++) kit.lathe(at, [[r - 0.1, 17 + i * 0.85], [r + 0.03, 17 + i * 0.85], [r + 0.03, 17.1 + i * 0.85], [r - 0.1, 17.1 + i * 0.85]], { sides: 20, skin: "plain/iron" });
    const h = 1.4, z = 22, q = [[at[0] - h, at[1] - h], [at[0] + h, at[1] - h], [at[0] + h, at[1] + h], [at[0] - h, at[1] + h]];
    kit.box([at[0] - h, at[1] - h, z - 0.12], [at[0] + h, at[1] + h, z], "deck/brown", { under: true });
    q.forEach((s, i) => kit.screen([...s, z], [...q[(i + 1) % 4], z], 0.9, "rail", "brown"));
    kit.post(at, z, 27.8, 0.12, "plain/brown");
    const [x, y] = [at[0] - r - 0.12, at[1] + 1];
    for (const o of [-0.25, 0.25]) kit.beam([x, y + o, top], [x + 0.4, y + o, z], 0.07, 0.07, "plain/white");
    for (let s = top + 0.3; s < z; s += 0.35) kit.beam([x + 0.02, y - 0.25, s], [x + 0.02, y + 0.25, s], 0.05, 0.05, "plain/white", { ends: false });
  });
}

register("lake-shore-mill", (kit, record, plan) => {
  const { w, d } = plan.q, f = mill(kit, { paint: "white", trim: "weathered", foot: "boards", first: 4 }), cut = 0.5;
  const m = hall(kit, { at: [3.8, 0], size: [13.6, d], high: 7.2, rise: 4.4, facade: { ...f, bays: 4, attic: 2 }, side: { ...f, bays: 13 }, over: 0.6 });
  leanTo(kit, [-3, cut], [-3, -d / 2], { out: w / 2 - 3, high: 6.4, low: 4.2, facade: { ...f, bays: 7 } });
  hall(kit, { at: [-7, 8], size: [8, 15], high: 4.3, rise: 2.4, facade: { ...f, storeys: 1, bays: 2 }, side: { ...f, storeys: 1, bays: 4 } });
  pipe(kit, [-5.4, 9.5], 5.6, 22, { wide: 1.2, guys: 7, low: 5 });
  tank(kit, [-12.8, 3], { base: 6, wide: 2.8, high: 2.6 });
  slider(kit, m.path[0], m.path[1], 4.4, { wide: 3.4, high: 3.4, skin: "weathered", trim: "white" });
  gap(kit, m.path[0], m.path[1], 9.6, { wide: 3.2, high: 3.2 });
  logway(kit, [3.8, d / 2], [0, 1], { long: 24, top: 4, end: -3 });
  gap(kit, m.path[2], m.path[3], 6.8, { from: 4, wide: 4, high: 2.9 });
  // Slides for boards from the upper floor to the yard.
  kit.fine(() => { for (const x of [-7, -4.8]) kit.beam([x, -d / 2 - 0.2, 4], [x, -d / 2 - 6, 0.6], 0.9, 0.12, "deck/weathered"); });
  kit.sign("LAKE SHORE LUMBER CO.", [-1.6, -d / 2], [9.2, -d / 2], 7.7, 0.85, { board: "white", ink: "black" });
  barrels(kit, -d / 2 + 5, d / 2 - 5, m.top, { at: 3.8, every: 8 });
  for (const [u, v, h] of [[-15, -14, 3.4], [-15, -20.5, 3], [-19, -14, 3.8]]) lumber(kit, [u, v], { high: h, along: "v" });
});

register("kerry-mill", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { storeys: 1, first: 5, foot: "boards", bays: 0 });
  // One long room under a bowed roof, open at the end to the bay.
  bowed(kit, { size: [w, d], high: 5.2, rise: 3.6, facade: f, side: { ...f, bays: 12 }, skin: "roof/shingle" });
  const [a, b, c, e] = pathOf(0, 0, w, d);
  gap(kit, a, b, w / 2, { wide: w - 2.4, high: 5 });
  // Sheds on both sides, as on the map.
  leanTo(kit, b, [w / 2, d / 2 - 20], { out: 4.2, high: 4.8, low: 3, facade: { ...f, bays: 8 } });
  leanTo(kit, [-w / 2, -d / 2 + 24], [-w / 2, -d / 2 + 4], { out: 3.8, high: 4.8, low: 3, facade: { ...f, bays: 4 } });
  hall(kit, { at: [w / 2 + 5, d / 2 - 8], size: [10, 9], high: 4.2, rise: 2.6, along: "u", facade: { ...f, bays: 3 } });
  hall(kit, { at: [-w / 2 - 3.5, d / 2 - 9], size: [7, 7], high: 3.8, rise: 2.2, along: "u", facade: { ...f, bays: 2 } });
  logway(kit, [0, -d / 2], [0, -1], { long: 24, wide: 3, top: 1, end: -3.4 });
  slider(kit, c, e, w / 2, { wide: 4, high: 3.8 });
  barrels(kit, -d / 2 + 7, d / 2 - 7, 8.75, { every: 9 });
  for (const [u, v, h] of [[11.5, -4, 3.8], [11.5, 3, 3.2], [16, -4, 4.2], [16, 4, 3.4]]) lumber(kit, [u, v], { high: h, along: "v" });
});

register("kerry-power", (kit, record, plan) => {
  // Boilers and engine below, wood shop above, under a round roof. Koch colours it brown.
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { paint: "brown", trim: "buff", foot: "boards", first: 4.2, bays: 4, window: "slit" });
  const arc = bowed(kit, { size: [w, d], high: 7.8, rise: 3.6, facade: f, side: { ...f, bays: 7 }, skin: "roof/brown", trim: "buff" }), [a, b, c, e] = pathOf(0, 0, w, d);
  slider(kit, a, b, w * 0.5, { wide: 3.6, high: 3.6, skin: "barn", trim: "buff" });
  slider(kit, e, a, d * 0.3, { wide: 3, high: 3.3, skin: "barn", trim: "buff" });
  gap(kit, b, c, d * 0.55, { wide: 3.2, high: 3.3, trim: "buff" });
  pipe(kit, [w * 0.2, d * 0.18], arc(w * 0.2) - 0.2, 24, { wide: 1.5, guys: 7, low: 8.4 });
  hall(kit, { at: [0, d / 2 + 2], size: [6, 4], high: 3, rise: 1.4, facade: { ...f, storeys: 1, bays: 1, first: 3 }, trim: "buff" });
  kit.sign("SEATTLE DRY DOCK & SHIP BUILDING CO.", [-w / 2 + 1, -d / 2], [w / 2 - 1, -d / 2], 4.05, 0.62, { board: "white", ink: "black" });
});

register("union-bay-mill", (kit, record, plan) => {
  // Open at the west end under the gable, the engine in a low house beside it with the stack.
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { foot: "boards", first: 4 });
  const m = hall(kit, { size: [w, d], high: 6.6, rise: 5, along: "u", facade: { ...f, bays: 8 }, end: { ...f, bays: 0, attic: 2 }, over: 0.7 });
  gap(kit, m.path[3], m.path[0], d / 2, { wide: d - 4, high: 4.6 });
  hall(kit, { at: [w * 0.22, -d / 2 - 3], size: [12, 6], high: 3.4, rise: 1.8, along: "u", facade: { ...f, storeys: 1, bays: 3 } });
  pipe(kit, [w * 0.24, -d / 2 - 2.6], 4.6, 21, { wide: 1.3, guys: 6, low: 3.4 });
  logway(kit, [w / 2, 1], [1, 0], { long: 24, top: 3.8, end: -3 });
  gap(kit, m.path[1], m.path[2], d / 2 + 1, { from: 3.8, wide: 4.2, high: 2.7 });
  barrels(kit, -w / 2 + 5, w / 2 - 5, m.top, { along: "u", every: 7 });
  // Two rails for the lumber cars run out over the deck.
  kit.fine(() => { for (const x of [-4, -2.5]) kit.beam([x, -d / 2, 0.16], [x, -d / 2 - 28, 0.16], 0.09, 0.12, "plain/iron"); });
  for (const [u, v, h] of [[-13, -14, 4], [-13, -19, 3.4], [-20, -14, 3.6], [-20, -19, 4.4], [6, -18, 3]]) lumber(kit, [u, v], { high: h });
});

register("grain-elevator", (kit, record, plan) => {
  // Three white halls side by side. The one at the water is the highest and carries the tower.
  onDeck(kit);
  const { w, d } = plan.q, one = d / 3, f = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 2, first: 4.4, window: "tall", foot: "boards", bays: 27, lit: 0.15 });
  const end = { ...f, bays: 3, attic: 0 }, v = (i) => -d / 2 + one * (i + 0.5);
  hall(kit, { at: [0, v(0)], size: [w, one], high: 8.6, rise: 4.2, along: "u", facade: f, end, skip: ["back"], trim: "white", over: 0.5, ends: [0.4, 0.4] });
  hall(kit, { at: [0, v(1)], size: [w, one], high: 8.6, rise: 4.2, along: "u", facade: f, end, skip: ["front", "back"], trim: "white", over: 0.35, ends: [0.4, 0.4] });
  const big = hall(kit, { at: [0, v(2)], size: [w, one], high: 11, rise: 5.2, along: "u", facade: { ...f, storeys: 2, first: 5 }, end: { ...end, attic: 1 }, trim: "white", over: 0.5, ends: [0.4, 0.4] });
  // The tower of the elevator, a gable across the hall.
  const tw = 11, u = w / 2 - 15, base = big.eave + 1.5, high = 13.5, t = kit.facade({ ...f, storeys: 4, first: 5.4, bays: 2, window: "sash" });
  hall(kit, { at: [u, v(2)], size: [tw, one - 3], from: base, high, rise: 3.4, along: "u", facade: { ...t, bays: 3 }, end: { ...t, attic: 1 }, trim: "white", over: 0.45, foot: 0 });
  // The company's letters across the two lower gables and the high one, as Warner shows them.
  const on = (a, b, z, text, high) => painted(kit, text, [w / 2 + 0.07, a], [w / 2 + 0.07, b], z, high, { ink: "black" });
  on(v(0) - one * 0.42, v(1) - one * 0.05, 4.15, "S. T. RY.", 1.35);
  on(v(1) + one * 0.05, v(1) + one * 0.4, 4.15, "& E.", 1.35);
  on(v(2) - one * 0.3, v(2) + one * 0.3, 4.75, "CO.", 1.45);
  // Koch writes the whole name on the roof towards the land.
  onRoof(kit, "SEATTLE TERMINAL RAILWAY & ELEVATOR CO.", [-w * 0.46, -d / 2 + 1.6, 9.6], [w * 0.46, -d / 2 + 1.6, 9.6], [-w * 0.46, v(0), 12.8], 2.6, { ink: "black" });
  // Doors for cars along the track, and the gallery to the ships on the water side.
  const [a, b] = [[-w / 2, -d / 2], [w / 2, -d / 2]];
  for (let i = 0; i < 6; i++) slider(kit, a, b, w * (0.09 + i * 0.165), { wide: 3, high: 3.5, skin: "brown", trim: "white" });
  const g = d / 2 + 7;
  hall(kit, { at: [w / 2 - 14, g], size: [14, 14], from: 4.4, high: 4.2, rise: 1.6, facade: { ...f, storeys: 1, first: 4.2, bays: 0 }, trim: "white", foot: 0 });
  kit.fine(() => { for (const x of [-20.5, -14, -7.5]) for (const y of [2, 7, 12.6]) kit.post([w / 2 + x, d / 2 + y], 0, 4.4, 0.3, "timber/pile"); });
  for (const x of [w * 0.28, w * 0.52, w * 0.78]) slider(kit, [w / 2, d / 2], [-w / 2, d / 2], x, { wide: 3, high: 3.4, skin: "brown", trim: "white" });
});

register("elevator-engine", (kit, record, plan) => {
  // After Koch: a red house with a chimney of brick below and iron above, and a tank on the platform.
  onDeck(kit);
  const { w, d } = plan.q, f = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "round", first: 5.6, foot: "brick", bays: 3, ground: "same", lit: 0.6 });
  const m = hall(kit, { size: [w, d], high: 5.6, rise: 4, along: "u", facade: f, end: { ...f, bays: 2 }, trim: "sandstone" });
  gap(kit, m.path[1], m.path[2], d / 2, { wide: 3, high: 3.6, trim: "sandstone" });
  const x = -w * 0.18, y = -d / 2 - 1.6;
  kit.box([x - 1.9, y - 1.6, 0], [x + 1.9, y + 1.6, 3], "brick/brick");
  kit.box([x - 1.45, y - 1.3, 3], [x + 1.45, y + 1.3, 11], "brick/brick");
  pipe(kit, [x, y], 11, 27, { wide: 1.7, guys: 0 });
  kit.box([w / 2 + 2, -1.4, 0], [w / 2 + 4.8, 1.4, 3.4], "boards/white");
  kit.fine(() => kit.pyramid([w / 2 + 3.4, 0], 2.8, 3.4, 0.7));
});

register("yesler-mill-1884", (kit, record, plan) => {
  // A long house of two floors at the edge of the wharf, with a wing and the boilers to the yard.
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { foot: "boards", first: 3.9 }), v = d / 2 - 5.6;
  const m = hall(kit, { at: [0, v], size: [w, 11.2], high: 8.3, rise: 3.6, along: "u", facade: { ...f, bays: 12 }, end: { ...f, bays: 3, attic: 2 }, over: 0.6 });
  const low = { ...f, storeys: 1, first: 3.9 }, wing = hall(kit, { at: [-w / 2 + 7, -d / 2 + 4], size: [14, 8.2], high: 3.9, rise: 2.1, facade: { ...low, bays: 4 }, side: { ...low, bays: 2 }, skip: ["back"] });
  // CA of 1882 has the stack before the south wall, slender and little higher than the ridge, and no roof
  // before the west half of that wall above 6 m.
  pipe(kit, [7.7, -2], 3.6, 13.6, { wide: 0.75, guys: 4, low: 3.8 });
  slider(kit, wing.path[0], wing.path[1], 7, { wide: 4, high: 3.2 });
  gap(kit, m.path[0], m.path[1], w - 8, { wide: 4, high: 3.4 });
  gap(kit, m.path[1], m.path[2], 5.6, { from: 3.9, wide: 4, high: 2.8 });
  logway(kit, [w / 2, v], [1, 0], { long: 22, top: 3.9, end: -3.2 });
  barrels(kit, -w / 2 + 5, w / 2 - 5, m.top, { along: "u", at: v, every: 8 });
  painted(kit, "YESLER & CO.", [-w / 2 + 2, -d / 2 - 0.17], [-w / 2 + 12, -d / 2 - 0.17], 3.75, 0.7, { ink: "black" });
  for (const [u, y, h] of [[w / 2 - 14, -4, 3], [w / 2 - 6, -4.6, 2.4]]) lumber(kit, [u, y], { high: h });
});

register("mechanics-mill", (kit, record, plan) => {
  // Iron on studding, sashes and doors made on two floors, an inclined way to the upper one.
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { on: "corrugated", paint: "tin", trim: "weathered", window: "cottage", foot: "boards", first: 4.2 });
  const m = hall(kit, { size: [w, d], high: 8.4, rise: 4.6, along: "u", facade: { ...f, bays: 8 }, end: { ...f, bays: 4, attic: 2 }, skin: "tarroof/tin", over: 0.45 });
  // The gable over the head of the incline, which CQ shows above the roof of the Ocean Dock.
  const g = w * 0.12, y0 = -d / 2 - 0.12, y1 = -d / 2 + 6.2;
  kit.plane([[g - 7, y0, 8.3], [g + 7, y0, 8.3], [g, y0, 11.3]], "corrugated/tin");
  for (const s of [-1, 1]) kit.plane([[g + s * 7.4, y0 - 0.4, 8.2], [g, y0 - 0.4, 11.45], [g, y1, 11.45], [g + s * 7.4, y0 + 0.4, 8.2]], "tarroof/tin");
  const back = hall(kit, { at: [-w / 2 + 4, d / 2 + 4], size: [12, 8], high: 3.8, rise: 1.8, along: "u", facade: { ...f, storeys: 1, first: 3.8, bays: 3 }, skip: ["front"], skin: "tarroof/tin" });
  pipe(kit, [-w / 2 + 1, d / 2 + 4], back.top - 0.3, 20, { wide: 1.1, guys: 5, low: 3.8 });
  slider(kit, m.path[0], m.path[1], 6, { wide: 3, high: 3.4, skin: "weathered" });
  gap(kit, m.path[0], m.path[1], w * 0.6, { from: 4.2, wide: 2.6, high: 2.7 });
  kit.sign("MECHANICS MILL", [-w / 2 + 2, -d / 2], [2, -d / 2], 3.85, 0.75, { board: "white", ink: "black" });
  // The incline that the map draws from the wharf to the second floor.
  const x = -w / 2 + w * 0.6, y = -d / 2;
  kit.quad([x + 1.2, y, 4.2], [x - 1.2, y, 4.2], [x - 1.2, y - 12, 0.05], [x + 1.2, y - 12, 0.05], "deck/weathered", { both: true });
  kit.fine(() => {
    for (const o of [-1.2, 1.2]) {
      kit.beam([x + o, y, 4.05], [x + o, y - 12, 0], 0.16, 0.3, "timber/weathered");
      kit.beam([x + o, y, 5.2], [x + o, y - 12, 1.05], 0.09, 0.09, "timber/weathered");
      for (const s of [0.3, 3, 6, 9]) kit.post([x + o, y - s], 0, 5.2 - (s * 4.15) / 12, 0.14, "timber/weathered");
    }
  });
});
