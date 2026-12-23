// Saw mills, and the grain elevator of West Seattle.
//
// stetson-mill-1888: Stetson & Post, from the map of 1888. The long low house with its rows of
// small windows and the lean-to at the end follows the picture of their mill of 1882 (UW, Curtis
// 1175), which Prosch says burnt in 1885. stetson-mill: the mill after the great fire, plan of 1893, bowed roof, arch
// over the log way and the stack on a brick foot after Koch.
// western-mill: from La Roche's picture over Westlake (Dorpat): iron-clad power house with
// three stacks behind it and the tank on its braced tower, the long clerestory of the mill beyond.
// lake-shore-mill, kerry-mill, kerry-power, stimson-mill, fremont-mill, union-bay-mill: plans of
// 1893 (Union Bay has none), masses after Koch.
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
  const { w, d } = plan.q, f = mill(kit, { bays: 13, first: 3.9, foot: "boards" });
  const { path: [a, b, c, e], eave, top } = hall(kit, { size: [w, d - 4], at: [0, 2], high: 6.9, rise: 4.6, along: "u", facade: f, end: { ...f, bays: 4, attic: 2 }, over: 0.6 });
  leanTo(kit, [-w / 2, -d / 2 + 4], [w / 2 - 15, -d / 2 + 4], { out: 4, high: 5.6, low: 3.7, facade: { ...f, bays: 9 } });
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
  // The planing mill towards the street.
  const plane = hall(kit, { at: [0, (y0 + cut) / 2], size: [22, 41], high: 6.8, rise: 5, facade: { ...board, bays: 6, attic: 2 }, side: { ...board, bays: 9 }, skip: ["back"], over: 0.5 });
  slider(kit, plane.path[0], plane.path[1], 6.2, { wide: 4, high: 3.6 });
  gap(kit, plane.path[0], plane.path[1], 15.5, { wide: 4, high: 3.6 });
  kit.sign("WESTERN MILL CO.", [-6.5, y0], [6.5, y0], 7.35, 1.05, { board: "white", ink: "black" });
  // The saw mill, higher, with a long row of glass along its ridge.
  const m = hall(kit, { at: [2.7, (cut + d / 2) / 2], size: [17.4, d / 2 - cut], high: 8.4, rise: 4.2, facade: { ...board, first: 4.6, bays: 4, attic: 1 }, side: { ...iron(), storeys: 2, first: 4.6, window: "mill", bays: 16 }, skin: "roof/weathered", over: 0.5 });
  const top = [0.3, cut + 3, 5.1, d / 2 - 3], ring = corners(top), glass = kit.facade({ on: "boards", paint: "white", trim: "weathered", storeys: 1, first: 1.5, window: "pair", foot: "boards", lit: 0.5 });
  kit.walls(ring, 1.75, (i) => ({ ...glass, bays: i % 2 ? 26 : 2 }), { from: m.top - 1.1 });
  kit.gable(top, m.top + 0.65, 0.8, { along: "v", over: 0.4, skin: "tarroof/tar", trim: "weathered" });
  leanTo(kit, [-6, cut + 27], [-6, cut], { out: 13, high: 7.6, low: 4.2, facade: { ...board, bays: 5 } });
  logway(kit, [2.7, d / 2], [0, 1], { long: 30, wide: 3.4, top: 4.4, end: -3.2 });
  gap(kit, m.path[2], m.path[3], 8.7, { from: 4.5, wide: 5, high: 3.2 });
  // Boiler house with three stacks. The picture shows the first one thicker and taller.
  const boil = hall(kit, { at: [-23.1, 35.1], size: [10, 23], high: 5, rise: 2.8, facade: iron({ bays: 2 }), side: iron({ bays: 6 }), skin: "tarroof/tin" });
  lantern(kit, { from: 28, to: 42, u: -23.1, z: boil.top - 0.5, wide: 1.8, high: 0.9, rise: 0.4, skin: "tarroof/tin" });
  [[43, 27, 1.35], [35, 24.5, 1.1], [27, 23, 1]].forEach(([v, h, t]) => pipe(kit, [-19.6, v], 5.3, h, { wide: t, guys: 8, low: 4.4 }));
  // The power house on the street: corrugated iron, ridge along the street, sliding doors.
  const p = hall(kit, { at: [-45.7, 39.5], size: [15, 18.4], high: 5.3, rise: 3.6, facade: iron(), side: iron(), skin: "tarroof/tin", over: 0.35 });
  const [a, , , c] = p.path, west = kit.onWall(c, a);
  slider(kit, c, a, 7.2, { wide: 2.7, high: 3.3, skin: "weathered", brace: "none" });
  gap(kit, c, a, 10.4, { wide: 2.6, high: 3.2 });
  kit.fine(() => {
    const win = kit.facade({ on: "corrugated", paint: "tin", trim: "white", storeys: 1, first: 2.6, window: "cottage", bays: 1, foot: "boards", lit: 0.5 });
    for (const x of [1.4, 4.3, 13, 15.8]) kit.wall(west(x, 0, 0.04).slice(0, 2), west(x + 1.2, 0, 0.04).slice(0, 2), 2.3, win, { from: 0.9, foot: 0.9 });
  });
  // The tank on its tower over a small gabled house.
  hall(kit, { at: [-45, 7.3], size: [9.5, 9], high: 2.7, rise: 2.6, facade: { ...board, storeys: 1, bays: 1, paint: "white" } });
  tower(kit, [-45, 7.3], { foot: 3.6, low: 3.7, top: 13.5, up: 2.5 });
  // The derrick of white timbers and the wood beside it.
  kit.fine(() => {
    const [x, y] = [-50.5, 53], t = "timber/white";
    kit.post([x, y], 0, 14.6, 0.34, t);
    kit.beam([x + 1.2, y - 7.5, 0], [x + 0.1, y - 0.1, 14.2], 0.3, 0.3, t, { ends: false });
    for (const h of [4.8, 9.4]) kit.beam([x, y + 0.2, h], [x + 1, y - 6.8 * (1 - h / 15), h], 0.22, 0.22, t);
    kit.beam([x, y, 4.8], [x + 1.2, y - 7, 0.5], 0.18, 0.22, t, { ends: false });
    for (let i = 0; i < 40; i++) kit.beam([x + 2 + 3 * kit.rand(), y + 2 + 6 * kit.rand(), 0.2 + 2 * kit.rand()], [x + 3 + 3 * kit.rand(), y + 3 + 5 * kit.rand(), 0.2 + 2.2 * kit.rand()], 0.2, 0.2, "timber/plank");
  });
  for (const [u, v, h] of [[-46, 22, 1.4], [-46, 27, 1], [-31, 12, 2.6], [-31, 5, 3.4], [-31, -3, 3]]) lumber(kit, [u, v], { high: h, long: 6.5, along: "v" });
});

// The water tower of the Western Mill: posts that lean in, crossed braces and a round tank.
function tower(kit, at, { foot, low, top, up }) {
  const w = (z) => foot + ((up - foot) * (z - low)) / (top - low), sides = [[-1, -1], [1, -1], [1, 1], [-1, 1]], skin = "timber/brown";
  const p = (s, z) => [at[0] + s[0] * w(z), at[1] + s[1] * w(z), z];
  for (const s of sides) kit.beam(p(s, low), p(s, top), 0.3, 0.3, skin, { ends: false });
  const step = (top - low) / 4;
  kit.fine(() => {
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      const [s, e] = [sides[i], sides[(i + 1) % 4]], [z0, z1] = [low + k * step, low + (k + 1) * step], m = [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2];
      for (const [q, r] of [[s, m], [m, s], [m, e], [e, m]]) kit.beam(p(q, z0), p(r, z1), 0.09, 0.2, skin, { ends: false });
      kit.beam(p(s, z1), p(e, z1), 0.2, 0.26, skin, { ends: false });
      kit.beam(p(m, z0), p(m, z1), 0.2, 0.2, skin, { ends: false });
    }
  });
  const r = up * 1.02;
  kit.box([at[0] - up * 1.25, at[1] - up * 1.25, top], [at[0] + up * 1.25, at[1] + up * 1.25, top + 0.25], "deck/brown", { under: true });
  kit.cylinder(at, top + 0.25, top + 4.6, r, r * 0.95, { sides: 16, skin: "boards/barn" });
  kit.spire(at, r, top + 4.6, 0.9, { sides: 16, over: 0.25, bell: 0, skin: "roof/barn", finial: 0, trim: "weathered" });
  kit.fine(() => {
    for (let i = 0; i < 5; i++) kit.lathe(at, [[r - 0.1, top + 0.6 + i * 0.85], [r + 0.03, top + 0.6 + i * 0.85], [r + 0.03, top + 0.7 + i * 0.85], [r - 0.1, top + 0.7 + i * 0.85]], { sides: 16, skin: "plain/iron" });
    const h = 1.1, z = top + 5.4, q = [[at[0] - h, at[1] - h], [at[0] + h, at[1] - h], [at[0] + h, at[1] + h], [at[0] - h, at[1] + h]];
    kit.box([at[0] - h, at[1] - h, z - 0.12], [at[0] + h, at[1] + h, z], "deck/brown", { under: true });
    q.forEach((s, i) => kit.screen([...s, z], [...q[(i + 1) % 4], z], 0.9, "rail", "brown"));
    kit.post(at, z, z + 5.6, 0.12, "plain/brown");
    for (const o of [-0.25, 0.25]) kit.beam([at[0] - r - 0.12, at[1] + o, top], [at[0] - r * 0.95 - 0.1, at[1] + o, z], 0.06, 0.06, "plain/brown");
    for (let s = top + 0.3; s < z; s += 0.35) kit.beam([at[0] - r - 0.1, at[1] - 0.25, s], [at[0] - r - 0.1, at[1] + 0.25, s], 0.05, 0.05, "plain/brown", { ends: false });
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

register("stimson-mill", (kit, record, plan) => {
  // A very long house of two floors, white, with sheds across its yard side and the log way at the bay.
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { on: "clapboard", paint: "white", trim: "white", foot: "boards", first: 4 }), n = Math.round(d / 4.2);
  const m = hall(kit, { size: [w, d], high: 7.4, rise: w * 0.3, facade: { ...f, bays: Math.round(w / 3.4), attic: 2 }, side: { ...f, bays: n }, trim: "white", over: 0.6 });
  lantern(kit, { from: -d * 0.36, to: d * 0.3, u: 0, z: m.top - 0.9, wide: 2.2, paint: "white" });
  for (const [k, l, o] of [[-0.34, 0.16, 7], [-0.1, 0.17, 8.5], [0.17, 0.2, 6]]) hall(kit, { at: [-w / 2 - o / 2, d * k], size: [o, d * l], high: 5.2, rise: 2.6, along: "u", facade: { ...f, storeys: 1, bays: 3 }, trim: "white" });
  leanTo(kit, [w / 2, -d * 0.38], [w / 2, d * 0.3], { out: 4.4, high: 6, low: 3.8, facade: { ...f, bays: Math.round(n * 0.7) }, trim: "white" });
  slider(kit, m.path[0], m.path[1], w * 0.36, { wide: 3.4, high: 3.5, skin: "white", trim: "weathered" });
  gap(kit, m.path[2], m.path[3], w / 2, { from: 4, wide: 4.6, high: 3 });
  logway(kit, [0, d / 2], [0, 1], { long: 30, wide: 3.2, top: 4, end: -3.4 });
  const x = -w / 2 - 12;
  hall(kit, { at: [x, d * 0.1], size: [5.5, 10], high: 4, rise: 1.8, facade: { ...f, storeys: 1, bays: 2, on: "corrugated", paint: "tin" }, skin: "tarroof/tin" });
  for (const v of [d * 0.1 - 2.4, d * 0.1 + 2.4]) pipe(kit, [x, v], 5, 21, { wide: 1.15, guys: 6, low: 3.8 });
  barrels(kit, -d * 0.47, -d * 0.38, m.top, { every: 5 });
  onRoof(kit, "STIMSON MILL CO.", [w / 2 - 0.5, -d * 0.28, 7.75], [w / 2 - 0.5, d * 0.18, 7.75], [0, -d * 0.28, m.top], 1.7, { ink: "white" });
});

register("fremont-mill", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, f = mill(kit, { on: "clapboard", paint: "white", trim: "weathered", foot: "boards", first: 4 });
  const m = hall(kit, { size: [w, d], high: 7, rise: 3.6, along: "u", facade: { ...f, bays: 11 }, end: { ...f, bays: 3, attic: 1 }, over: 0.6 });
  // Koch gives the inner end a cross gable and hangs an open shed on posts at the other side.
  hall(kit, { at: [-w * 0.2, -d / 2 - 1.5], size: [11, 4], high: 7, rise: 3, facade: { ...f, bays: 3, attic: 1 }, skip: ["back"] });
  leanTo(kit, [w * 0.04, -d / 2], [w * 0.44, -d / 2], { out: 3.2, high: 5.8, low: 3.9, facade: { ...f, bays: 5 } });
  hall(kit, { at: [w * 0.12, -d / 2 - 7], size: [12.4, 6], high: 3.9, rise: 1.8, along: "u", facade: { ...f, storeys: 1, bays: 3, on: "corrugated", paint: "tin" }, skin: "tarroof/tin" });
  pipe(kit, [w * 0.06, -d / 2 - 7], 5, 22, { wide: 1.25, guys: 6, low: 3.8 });
  pipe(kit, [w * 0.18, -d / 2 - 7], 5, 19, { wide: 1.05, guys: 6, low: 3.8 });
  slider(kit, m.path[2], m.path[3], w * 0.3, { wide: 3.6, high: 3.5, skin: "white", trim: "weathered" });
  gap(kit, m.path[2], m.path[3], w * 0.6, { wide: 3.6, high: 3.4 });
  logway(kit, [w / 2, 0], [1, 0], { long: 24, top: 4, end: -3 });
  gap(kit, m.path[1], m.path[2], d / 2, { from: 4, wide: 4, high: 2.8 });
  kit.sign("FREMONT MILL CO.", kit.onWall(m.path[2], m.path[3])(w * 0.36, 0, 0).slice(0, 2), kit.onWall(m.path[2], m.path[3])(w * 0.62, 0, 0).slice(0, 2), 3.85, 0.7, { board: "white", ink: "black" });
  barrels(kit, -w / 2 + 5, w / 2 - 5, m.top, { along: "u", every: 8 });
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
  const m = hall(kit, { at: [0, v], size: [w, 11.2], high: 7, rise: 4.2, along: "u", facade: { ...f, bays: 12 }, end: { ...f, bays: 3, attic: 2 }, over: 0.6 });
  const wing = hall(kit, { at: [-w / 2 + 7, -d / 2 + 4], size: [14, 8.2], high: 6.6, rise: 3.6, facade: { ...f, bays: 4, attic: 1 }, side: { ...f, bays: 2 }, skip: ["back"] });
  leanTo(kit, [-w / 2 + 15.5, v - 5.6], [-w / 2 + 31, v - 5.6], { out: 7, high: 5.4, low: 3.2, facade: { ...f, bays: 4 } });
  pipe(kit, [-1, -3], 4, 19, { wide: 1.2, guys: 6, low: 3.8 });
  slider(kit, wing.path[0], wing.path[1], 7, { wide: 4, high: 3.5 });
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
  const m = hall(kit, { size: [w, d], high: 7.8, rise: 4, along: "u", facade: { ...f, bays: 8 }, end: { ...f, bays: 4, attic: 2 }, skin: "tarroof/tin", over: 0.45 });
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
