import { UP, cross, doors, doorways, inner, offices, stores } from "./powerPlan.js";
import { about, abs, boarding, both, casing, chance, inside, lights, max, order, piece, roofAt, round, without } from "./powerWalls.js";
// The rooms on the car floor, as the map divides them: three offices along Pine Street,
// a store and the room over the stairs at the fire wall, and between the cars and the shop a
// partition that is mostly windows, so that the shop can see what comes in. What they are
// made of is ours: matched boards, the cheapest wall of the time that looks finished.
const [S0] = inner.s, [L0, L1] = inner.l, FIRE = cross.fire[0];
export const HIGH = UP + offices.high; // the ceilings of the rooms
const T = 0.045, DOOR = 2.12;
// A partition along s at a certain l, and one across the house at a certain s.
export const alongS = (l) => (x, y, z) => [x, l + y, z];
export const acrossS = (s) => (x, y, z) => [s + y, x, z];

function partition(b, put, x, z, cuts, { paint = "matched", tone = 0.8, wide = 0.105, base = 0.15, cap = true } = {}) {
  for (const way of both) boarding(b, put, x, z, { y: way * T, way, cuts, paint, tone, wide });
  b.shade = tone * 0.8;
  for (const way of both) for (const [p, q] of without([x[0], x[1], z[0], z[0] + base], cuts)) piece(b, paint, put, [p, q], order(way * T, way * (T + 0.018)), [z[0], z[0] + base]);
  if (cap) for (const way of both) piece(b, paint, put, x, order(way * T, way * (T + 0.035)), [z[1] - 0.09, z[1]]);
}
// A window in a partition: bars, and panes for the glazier.
function glazed(b, put, [x0, x1], [z0, z1], n, m, panes, { paint = "matched", tone = 0.7, rim = 0.04 } = {}) {
  b.shade = tone;
  const y = [-0.018, 0.018], box = (x, z) => piece(b, paint, put, x, y, z);
  box([x0, x0 + rim], [z0, z1]); box([x1 - rim, x1], [z0, z1]); box([x0 + rim, x1 - rim], [z0, z0 + rim]); box([x0 + rim, x1 - rim], [z1 - rim, z1]);
  const [p, q, e, g] = [x0 + rim, x1 - rim, z0 + rim, z1 - rim];
  for (let i = 1; i < n; i++) box(about(p + ((q - p) * i) / n, 0.01), [e, g]);
  for (let j = 1; j < m; j++) box([p, q], about(e + ((g - e) * j) / m, 0.01));
  lights((x, z) => put(x, 0, z), [p, q], [e, g], n, m).forEach((pane, i) => {
    if (chance(i + x0 * 3, z0 + m) > 0.03) return panes.push(pane);
    b.shade = 0.8; b.along = "z"; b.face("board", ...pane); b.along = null;
  });
}
// A flat ceiling that slopes up to an outer wall, because the windows stand higher than it.
const SPLAY = 0.6;
function ceiling(b, [s0, s1], [l0, l1], side, west = false) {
  const inner2 = side < 0 ? l0 + SPLAY : l1 - SPLAY, wall = side < 0 ? l0 : l1, from = west ? s0 + SPLAY : s0, up = 7.45;
  const face = (paint, put, x, z, tone, wide = 0.12) => boarding(b, put, x, z, { paint, tone, wide, rough: 0.2, backed: true, way: -1, y: 0 });
  face("cream", (x, y, z) => [x, z, HIGH + y], [from, s1], order(inner2, side < 0 ? l1 : l0), 0.55);
  face("cream", (x, y, z) => [x, wall + (inner2 - wall) * (1 - z), HIGH + (up - HIGH) * z + y], [s0, s1], [0, 1], 0.5);
  if (west) {
    const high = 7.15, room = [inner2, JOG.l];
    face("cream", (x, y, z) => [s0 + SPLAY * (1 - z), x, HIGH + (high - HIGH) * z + y], room, [0, 1], 0.5);
    b.shade = 0.5; b.along = "s"; b.face("cream", [s0, inner2, HIGH], [s0 + SPLAY, inner2, HIGH], [s0, inner2, high]);
  }
  // Boards on top of it, where dust lies and old things are put away.
  b.along = "s"; b.shade = 0.7;
  for (const [p, q, c, d] of without([s0, s1, ...order(inner2, side < 0 ? l1 : l0)], [])) b.face("grey", [p, c, HIGH + 0.1], [q, c, HIGH + 0.1], [q, d, HIGH + 0.1], [p, d, HIGH + 0.1]);
  b.along = null;
}
// The window in the front stands just where the partition of the offices meets it, so the
// partition steps aside for it. At the wall between the first two rooms a narrow board does it.
export const JOG = { s: 1.0, l: -4.97 };
export const officeDoors = doorways.up.map(([a, b]) => [a, b]);
export const counter = { s: [14.75, 15.8], z: [UP + 1.08, UP + 1.95] };
export const shopWall = acrossS(cross.windows);

export function rooms(panes) {
  const b = inside(5), l = offices.l[1], front = alongS(l), foot = UP;
  // --- The offices. Doors with a light over them, two windows to see the cars, and one where the
  // conductors pay in.
  const looks = [[1.45, 2.95], [7.0, 8.25]].map((s) => [...s, UP + 1.05, UP + 2.35]), way = [...counter.s, ...counter.z];
  const ways = officeDoors.map(([p, q]) => [p, q, foot, foot + 2.62]);
  partition(b, front, [JOG.s, offices.s[1] + T], [foot, HIGH], [...ways, ...looks, way]);
  for (const [p, q, a, c] of ways) {
    casing(b, front, [p, q, a, c], [-T, T]);
    b.shade = 0.7; piece(b, "matched", front, [p, q], [-T, T], [foot + DOOR, foot + DOOR + 0.05]);
    glazed(b, front, [p + 0.018, q - 0.018], [foot + DOOR + 0.05, c - 0.018], 3, 1, panes);
    b.shade = 0.6; piece(b, "oak", front, [p, q], [-T - 0.02, T + 0.02], [foot - 0.002, foot + 0.016]);
  }
  for (const h of looks) { casing(b, front, h, [-T, T], { sill: true }); glazed(b, front, [h[0] + 0.018, h[1] - 0.018], [h[2] + 0.018, h[3] - 0.018], 3, 3, panes); }
  // The counter: a shelf on both sides, a grille of brass, and a gap to put the money through.
  casing(b, front, way, [-T, T], { wide: 0.08 });
  b.shade = 0.9; piece(b, "oak", front, [way[0] - 0.1, way[1] + 0.1], [-0.3, 0.26], [way[2] - 0.035, way[2]]);
  for (const x of [way[0] + 0.1, way[1] - 0.1]) for (const y of both) { b.along = [0, y, 1]; b.cut("oak", "s", about(x, 0.015), [[l + y * T, way[2] - 0.035], [l + y * 0.22, way[2] - 0.035], [l + y * T, way[2] - 0.26]]); b.along = null; }
  { const n = 15; for (let i = 0; i <= n; i++) { const x = way[0] + ((way[1] - way[0]) * i) / n, mid = abs(x - (way[0] + way[1]) / 2) < 0.17; b.rod("brass", front(x, 0, way[2] + (mid ? 0.16 : 0)), front(x, 0, way[3]), 0.005, 0.005, 6, 0); }
    for (const z of [0.16, 0.52]) b.rod("brass", front(way[0], 0, way[2] + z), front(way[1], 0, way[2] + z), 0.006, 0.006, 6, 0); }
  // The walls between, and the end.
  const deep = [L0, l - T];
  for (const s of offices.rooms) partition(b, acrossS(s), deep, [foot, HIGH], []);
  partition(b, acrossS(offices.s[1]), deep, [foot, HIGH], []);
  // The step round the window of the front.
  partition(b, acrossS(JOG.s), [l - T, JOG.l + T], [foot, HIGH], []);
  partition(b, alongS(JOG.l), [S0, JOG.s + T], [foot, HIGH], []);
  // The board that fills the depth of the window behind the first wall.
  b.shade = 0.7; piece(b, "matched", (x, y, z) => [offices.rooms[0] + 0.1 * x + y, L0 - 0.21 * x, z], [0, 1], [-0.02, 0.02], [UP + 1.0, UP + 3.6]);
  boarding(b, acrossS(offices.rooms[0]), [L0, L0 + SPLAY], [HIGH, (x) => HIGH + (0.85 * (L0 + SPLAY - x)) / SPLAY], { y: 0, tone: 0.6 });
  // Boards on the brick to the sills of the windows, with a rail.
  const wains = (put, x, cuts = []) => { boarding(b, put, x, [foot, foot + 0.94], { y: 0.024, way: 1, cuts, tone: 0.75 }); for (const [p, q] of without([x[0], x[1], 0, 1], cuts.map((c) => [c[0], c[1], 0, 1]))) { b.shade = 0.7; piece(b, "matched", put, [p, q], [0, 0.045], [foot + 0.92, foot + 0.96]); piece(b, "matched", put, [p, q], [0, 0.04], [foot, foot + 0.15]); } };
  for (const [p, q] of [[S0, offices.rooms[0] - T], [offices.rooms[0] + T, offices.rooms[1] - T], [offices.rooms[1] + T, offices.s[1] - T]]) wains((x, y, z) => [x, L0 + y, z], [p, q]);
  const street = [doors.office.l - doors.office.wide / 2, doors.office.l + doors.office.wide / 2];
  wains((x, y, z) => [S0 + y, x, z], [L0, JOG.l - T], [[street[0] - 0.1, street[1] + 0.1, foot, foot + 3]]);
  b.shade = 0.75; for (const x of [[street[0] - 0.1, street[0]], [street[1], street[1] + 0.1]]) piece(b, "matched", (x, y, z) => [S0 + y, x, z], x, [0, 0.03], [foot, foot + doors.office.high]);
  piece(b, "matched", (x, y, z) => [S0 + y, x, z], [street[0] - 0.12, street[1] + 0.12], [0, 0.036], [foot + doors.office.high, foot + doors.office.high + 0.13]);
  ceiling(b, [S0, offices.s[1]], [L0, l], -1, true);
  b.shade = 0.55; b.along = "l"; for (const [x, y] of [[S0, JOG.s]]) b.face("cream", [x, l, HIGH], [y, l, HIGH], [y, JOG.l, HIGH], [x, JOG.l, HIGH]).face("grey", [x, l, HIGH + 0.1], [y, l, HIGH + 0.1], [y, JOG.l, HIGH + 0.1], [x, JOG.l, HIGH + 0.1]);
  b.along = null;
  // A cornice toward the cars.
  b.shade = 0.7; piece(b, "matched", front, [JOG.s, offices.s[1] + 0.1], [T, T + 0.09], [HIGH - 0.02, HIGH + 0.12]); piece(b, "matched", acrossS(offices.s[1]), [L0, l + T], [T, T + 0.09], [HIGH - 0.02, HIGH + 0.12]);

  // --- The store, and the room where the stairs come up: planks as they left the saw.
  const rough = { paint: "board", tone: 1.25, wide: 0.24 }, { corner, landing } = stores;
  const door = [57.2, 58.4, foot, foot + 2.2], open = [landing.l[0] + 0.06, 0.9, foot, foot + 2.3], see = [3.2, 4.55, UP + 1.1, UP + 2.2];
  partition(b, acrossS(corner.s[0]), [L0, corner.l[1] + T], [foot, HIGH], [], rough);
  partition(b, alongS(corner.l[1]), [corner.s[0], FIRE], [foot, HIGH], [door], rough);
  casing(b, alongS(corner.l[1]), door, [-T, T], { paint: "board", tone: 0.9 });
  partition(b, alongS(landing.l[0]), [landing.s[0], FIRE], [foot, HIGH], [], rough);
  partition(b, acrossS(landing.s[0]), [landing.l[0] - T, L1], [foot, HIGH], [open, see], rough);
  casing(b, acrossS(landing.s[0]), open, [-T, T], { paint: "board", tone: 0.9 }); casing(b, acrossS(landing.s[0]), see, [-T, T], { paint: "board", tone: 0.9, sill: true });
  glazed(b, acrossS(landing.s[0]), [see[0] + 0.018, see[1] - 0.018], [see[2] + 0.018, see[3] - 0.018], 4, 3, panes, { paint: "board" });
  ceiling(b, [corner.s[0], FIRE], [L0, corner.l[1]], -1); ceiling(b, [landing.s[0], FIRE], [landing.l[0], L1], 1);
  for (const [put, x, y] of [[alongS(corner.l[1]), [corner.s[0], FIRE], [T, T + 0.06]], [alongS(landing.l[0]), [landing.s[0], FIRE], [-T - 0.06, -T]], [acrossS(landing.s[0]), [landing.l[0], L1], [-T - 0.06, -T]], [acrossS(corner.s[0]), [L0, corner.l[1]], [-T - 0.06, -T]]]) { b.shade = 0.8; piece(b, "board", put, x, y, [HIGH - 0.02, HIGH + 0.11]); }

  // --- The partition with the windows: posts, boards below, sashes above, boards to the roof.
  const put = shopWall, car = doors.shop.l, walk = doors.walk.l, head = foot + doors.shop.high, rail = foot + 1.12, H = 0.075, z1 = foot + doors.walk.high;
  const stops = [L0 + H, -6.05, -3.3, walk[0] - H, walk[1] + H, 2.0, car[0] - H, car[1] + H, L1 - H];
  b.along = "z";
  for (const [i, x] of stops.entries()) { b.shade = 0.75 + 0.2 * chance(i, 3); b.block("floor", about(cross.windows, H), about(x, H), [foot, head + 0.14], 0.012); }
  b.along = null;
  b.shade = 0.8; b.block("floor", about(cross.windows, H + 0.01), [L0, L1], [head, head + 0.17], 0.012);
  for (let i = 1; i < stops.length; i++) {
    const x = [stops[i - 1] + H, stops[i] - H], isCar = abs(x[0] - car[0]) < 0.01, isWalk = abs(x[0] - walk[0]) < 0.01;
    if (isCar) continue;
    if (!isWalk) { for (const w of both) boarding(b, put, x, [foot, rail], { y: w * 0.05, way: w, tone: 0.72 }); b.shade = 0.65; for (const w of both) piece(b, "matched", put, x, order(w * 0.05, w * 0.068), [foot, foot + 0.16]); }
    const low = isWalk ? z1 : rail, wide = x[1] - x[0], n = max(2, round(wide / 0.32));
    b.shade = 0.7; piece(b, "floor", put, x, [-H - 0.02, H + 0.02], [low, low + 0.06]);
    if (wide > 2) { const m = (x[0] + x[1]) / 2; piece(b, "matched", put, about(m, 0.03), [-0.03, 0.03], [low + 0.06, head]); for (const q of [[x[0], m - 0.03], [m + 0.03, x[1]]]) glazed(b, put, q, [low + 0.06, head], round(n / 2), 5, panes, { paint: "cream", tone: 0.55 }); } else glazed(b, put, x, [low + 0.06, head], n, isWalk ? 3 : 5, panes, { paint: "cream", tone: 0.55 });
  }
  for (const w of both) for (const x of [[L0, 0], [0, L1]]) boarding(b, put, x, [head + 0.17, (l) => roofAt(l) + 0.01], { y: w * 0.05, way: w, tone: 0.72, wide: 0.13 });
  return b;
}
