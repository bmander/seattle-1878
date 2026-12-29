// Fremont and Edgewater in 1903, as the photographs IE and IF have them.
//
// IE looks north-east up Fremont Avenue from the south side of the low ground, IF east along Blewett
// Street to Albion Place. Cameras: seattle/fits/fit_fremont_1903.py. Heights and widths of what
// faces the camera are measured there and in fit_fremont_1903_houses.py. The houses on the hill
// show the camera the side that is the back of their record, so x runs from the left of the
// picture along the wall S. What no picture shows is plain: walls without windows.
// The Wheeler and Lough houses follow one photograph each, whose cameras are not solved. Their
// sizes are counted in clapboards and doors.
import { register } from "./index.js";
import { corners, volume } from "./public-parts.js";
import { door, opening, sides } from "./church-parts.js";

const SHINGLE = "roof/shingle";
const boards = (kit, paint, trim, more) => kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "boards", lit: 0, ...more });
// A wall moved a little outward, so that a pane does not lie in the boards.
const off = ([a, b], k = 0.04) => { const l = long([a, b]), n = [((b[1] - a[1]) / l) * k, (-(b[0] - a[0]) / l) * k]; return [a, b].map(([u, v]) => [u + n[0], v + n[1]]); };
const sash = (kit, wall, x, y, w, h, trim, more) => opening(kit, ...off(wall), { x, y, w, h, trim, ring: 0.12, bars: [1, 2], lit: 0, ...more });
// A dark hollow, as a porch in the shade or an open door.
const dark = (kit, [a, b], x0, x1, y0, y1, out = 0.03) => kit.bar(kit.onWall(a, b), x0, x1, y0, y1, out, "plain/black", { ends: false, top: false, under: false });
const board = (kit, [a, b], x0, x1, y0, y1, out, skin) => kit.bar(kit.onWall(a, b), x0, x1, y0, y1, out, skin);
const long = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// ---- in photograph IE: near the camera

// The refuse burner of the mill, 56 feet high on the sheet of 1893. A square shaft of brick that
// narrows upward, a box of boards on it, a gallery and a pointed cap. The ladder is on the left side.
register("fremont03-burner", (kit) => {
  const foot = 1.66, top = 1.17, high = 13.2, brick = "brick/pinkbrick";
  const ring = (r, z) => corners([-r, -r, r, r]).map((p) => [...p, z]);
  const at = (z) => foot + ((top - foot) * z) / high, low = Math.min(...corners([-2, -2, 2, 2]).map((p) => kit.ground(...p))) - 0.3;
  const skirt = (r0, z0, r1, z1, skin) => { const p = ring(r0, z0), q = ring(r1, z1); for (let i = 0; i < 4; i++) kit.plane([p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]], skin); };
  skirt(foot + 0.02, low, foot, 0, brick);
  skirt(foot, 0, top, high, brick);
  volume(kit, [-1.22, -1.22, 1.22, 1.22], high, 14.85, kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0 }));
  kit.pyramid([0, 0], 2.44, 14.85, 1.75, { over: 0.12, skin: "tinroof/iron" });
  kit.box([-1.75, -1.75, 13.86], [1.75, 1.75, 13.98], "deck/weathered", { under: true });
  // Three iron bands, and angles with bolts at the corners.
  for (const z of [6.3, 8.3, 9.9]) kit.band(ring(at(z), z).map((p) => p.slice(0, 2)), z - 0.17, z + 0.17, 0.12, "plain/iron");
  kit.fine(() => {
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      kit.beam([u * foot, v * foot, 0], [u * at(11.5), v * at(11.5), 11.5], 0.14, 0.14, "plain/iron");
      for (let z = 0.4; z < 6; z += 0.55) kit.box([u * at(z) - 0.1, v * at(z) - 0.1, z], [u * at(z) + 0.1, v * at(z) + 0.1, z + 0.08], "plain/iron");
    }
    // The ladder leans on the front near its left edge and goes through the gallery.
    const rail = (u, z) => [u - 0.35, -at(Math.min(z, high)) - 0.3, z];
    for (const s of [-0.24, 0.24]) kit.beam(rail(-0.75 + s, low + 0.3), rail(-0.35 + s, 14.4), 0.07, 0.07, "plain/weathered");
    for (let z = 0.2; z < 14.3; z += 0.42) { const u = -0.75 + (0.4 * z) / 14.4; kit.beam(rail(u - 0.26, z), rail(u + 0.26, z), 0.05, 0.05, "plain/weathered"); }
    for (const p of corners([-1.55, -1.55, 1.55, 1.55])) kit.beam([p[0] * 0.72, p[1] * 0.72, 13.1], [p[0], p[1], 13.86], 0.09, 0.09, "plain/brown");
  });
});

// The dark house on the west side of the avenue, before the planks that carry it over low ground. The south side is measured, with
// its three windows, and the roof with its chimney. A canopy on braces hangs over the walk in front.
register("fremont03-bridge-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "brown", wood = boards(kit, "brown", trim), rect = [-W, -D, W, D];
  volume(kit, rect, 0, H, wood, { roof: "gable", ridge: "in", rise: record.rise, over: 0.35, trim });
  const [, , , S] = sides(...rect), l = long(S), x = (m) => l - m;
  for (const m of [2.85, 5.0]) {
    sash(kit, S, x(m), 3.9, 0.6, 1.33, trim, { sash: "brown", bars: [2, 2], lit: 0 });
    // The boards over them rise to a low point.
    kit.fine(() => { const p = kit.onWall(...S); kit.plane([p(x(m) - 0.5, 5.36, 0.12), p(x(m) + 0.5, 5.36, 0.12), p(x(m), 5.55, 0.12)], "plain/brown"); board(kit, S, x(m) - 0.5, x(m) + 0.5, 5.3, 5.38, 0.14, "plain/brown"); });
  }
  sash(kit, S, x(3.45), 1.05, 0.66, 1.32, trim, { sash: "brown", bars: [2, 2], lit: 0 });
  kit.chimney([0, -D + 3.8], H + 1, H + record.rise + 0.3, { wide: 0.45, deep: 0.8 });
  const f = -D, z = 3.3;
  kit.plane([[-W - 0.1, f - 1.5, z], [W, f - 1.5, z], [W, f, z + 0.12], [-W - 0.1, f, z + 0.12]], "deck/brown");
  kit.plane([[-W - 0.1, f, z + 0.1], [W, f, z + 0.1], [W, f - 1.5, z - 0.02], [-W - 0.1, f - 1.5, z - 0.02]], "deck/brown");
  board(kit, [[-W - 0.1, f - 1.44], [W, f - 1.44]], 0, 2 * W + 0.1, z - 0.24, z + 0.06, 0.06, "plain/brown");
  kit.box([-W, f - 1.6, -0.18], [W, f, 0], "deck/plank", { under: true });
  kit.solid(-W, f - 1.6, W, f);
  kit.fine(() => { for (let u = -W + 0.1; u <= W; u += (2 * W - 0.2) / 3) { kit.beam([u, f - 1.4, z - 0.05], [u, f, z - 1.75], 0.13, 0.13, "plain/brown"); kit.post([u, f - 1.5], kit.ground(u, f - 1.5) - 0.2, -0.1, 0.16, "weathered"); } });
});

// The white store beyond the planks, on the sheet of 1893 a hall of the Odd Fellows
// upstairs. Its south side has one window on each floor. A striped awning hangs over the walk.
register("fremont03-white-store", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "white", rect = [-W, -D, W, D], f = -D;
  volume(kit, rect, 0, H, boards(kit, "white", trim), { roof: "gable", ridge: "in", rise: record.rise, over: 0.25, trim: "grey" });
  const [F, , , S] = sides(...rect), l = long(S), w = 2 * W;
  sash(kit, S, l - 1.4, 2.8, 0.55, 1.35, "brown", { bars: [2, 2] });
  sash(kit, S, l - 2.55, 0.1, 0.62, 1.4, "brown");
  dark(kit, F, 0.35, w - 0.35, 0, 2.05);
  for (const x of [0.2, w - 0.2]) board(kit, F, x - 0.18, x + 0.18, 0, 2.3, 0.08, "plain/white");
  kit.fine(() => { board(kit, F, w / 2 - 0.45, w / 2 + 0.45, 0, 2, 0.05, "plain/brown"); for (const x of [0.4, w / 2 + 0.6]) board(kit, F, x, x + w / 2 - 1, 0, 0.55, 0.07, "plain/white"); });
  // The awning, in stripes of 40 cm.
  const n = Math.round(w / 0.4), q = (i) => -W + (w * i) / n;
  for (let i = 0; i < n; i++) {
    const skin = i % 2 ? "canvas/canvas" : "canvas/white", c = [[q(i), f - 2.2, 1.55], [q(i + 1), f - 2.2, 1.55], [q(i + 1), f - 0.05, 2.75], [q(i), f - 0.05, 2.75]];
    kit.plane(c, skin); kit.plane([...c].reverse(), skin);
  }
  kit.fine(() => { for (const u of [-W, W]) { kit.beam([u, f - 2.2, 1.55], [u, f, 1.6], 0.04, 0.04, "plain/iron"); } kit.beam([-W, f - 2.2, 1.55], [W, f - 2.2, 1.55], 0.05, 0.05, "plain/iron"); });
});

// A shed of boards with one door, its eave to the avenue.
register("fremont03-shed", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2;
  volume(kit, [-W, -D, W, D], 0, record.wall, kit.facade({ on: "boards", paint: "grey", trim: "weathered", bays: 0, foot: "boards" }), { roof: "gable", ridge: "across", rise: record.rise, over: 0.2, trim: "weathered" });
  dark(kit, [[-W, -D], [W, -D]], 0.65, 1.2, 0.1, 1.9);
});

// The brick block at Fremont Avenue and Blewett Street. The long side to the south is measured: a heavy
// cornice, two small windows high up and a door with a hood. The front has the shop its corner had.
register("fremont03-block", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "brown", rect = [-W, -D, W, D], brick = { on: "brick", paint: "darkbrick", trim, lit: 0, foot: "stone" };
  volume(kit, rect, 0, H, { all: kit.facade({ ...brick, bays: 0 }), front: kit.facade({ ...brick, storeys: 2, first: 4.6, bays: 4, window: "brick", ground: "shop" }) }, { roof: "flat" });
  kit.cornice(corners(rect), H - 0.7, { high: 0.8, out: 0.6, skin: trim, style: "plain" });
  const [, R] = sides(...rect), wall = R.map(([u, v]) => [u + 0.08, v]);
  for (const x of [1.4, 4.1]) opening(kit, ...wall, { x, y: H - 3.6, w: 0.9, h: 1.7, trim, ring: 0.1, bars: [1, 2], lit: 0 });
  dark(kit, R, 6.7, 7.9, H - 4.4, H - 2.4, 0.09);
  kit.lean([W, -D + 6.2, W + 1.2, -D + 8.4], H - 2.4, H - 1.8, { up: "left", over: 0.1, trim });
});

// Slabs of bark and board as they fell. How each one lies is chance, the outline is measured.
register("fremont03-slabs", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, low = Math.min(...corners([-W, -D, W, D]).map((p) => kit.ground(...p))) - 0.2;
  const top = corners([-W * 0.62, -D * 0.35, W * 0.62, D * 0.35]).map((p) => [...p, H - 0.3]), base = corners([-W, -D, W, D]).map((p) => [...p, low]);
  for (let i = 0; i < 4; i++) kit.plane([base[i], base[(i + 1) % 4], top[(i + 1) % 4], top[i]], "timber/weathered");
  kit.plane(top, "timber/weathered");
  kit.fine(() => {
    const n = Math.round(W * 44);
    for (let i = 0; i < n; i++) {
      const u = (2 * kit.rand() - 1) * W, k = kit.rand(), v = -D + 0.75 * D * k * 1.1, z = Math.max(0.1, Math.min(H, H * k * 1.05) * (1 - 0.5 * Math.max(0, Math.abs(u) / W - 0.5))), a = kit.rand() * 6.28, b = (kit.rand() - 0.5) * 1.5, l = 0.5 + 0.7 * kit.rand();
      kit.beam([u - l * Math.cos(a), v - 0.35 * l * Math.sin(a), z - 0.5 * l * b], [u + l * Math.cos(a), v + 0.35 * l * Math.sin(a), z + 0.5 * l * b], 0.16, 0.05, "plain/" + ["weathered", "tan", "plank", "buff"][Math.floor(kit.rand() * 4)]);
    }
  });
});

// Fourteen layers of planks with sticks between, which sag to the right.
register("fremont03-planks", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, n = 14, h = H / n, drop = (u) => -0.45 * ((u + W) / (2 * W)) ** 2;
  const at = [-W, -W / 3, W / 3, W];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const s = 0.12 * ((i * 7) % 5) / 5;
    kit.beam([at[k] + (k ? 0 : s), 0, i * h + h * 0.4 + drop(at[k])], [at[k + 1] - (k === 2 ? s : 0), 0, i * h + h * 0.4 + drop(at[k + 1])], 2 * D - s, h * 0.62, "deck/weathered");
  }
  for (const u of at) kit.box([u - 0.1, -D, Math.min(kit.ground(u, -D), kit.ground(u, D)) - 0.1], [u + 0.1, D, drop(u) + 0.02], "plain/weathered");
});

// ---- in photograph IE: on the hill

// Panes lie 8 cm before the boards, for from that far a smaller step does not show.
const S = (W, D) => [[W, D + 0.08], [-W, D + 0.08]];

// A gable to the lake with two windows, a bay window below them and a porch set into the corner.
register("fremont03-bay-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "white", wall = boards(kit, record.paint, trim), rect = [-W, -D, W, D], s = S(W, D);
  volume(kit, rect, 0, H, wall, { roof: "gable", ridge: "in", rise: record.rise, over: 0.6, trim });
  for (const x of [1.9, 3.9]) sash(kit, s, x, 5.3, 0.78, 1.75, trim);
  kit.bay([W - 1.85, D], "back", { wide: 3.1, out: 0.7, from: 1.1, high: 3.2, foot: 0, facade: { ...wall, bays: 1, window: "sash", trim: "white" }, rise: 0.4, trim });
  dark(kit, s, 3.7, 6.1, 1.1, 4.2);
  board(kit, s, 6.1, 6.35, 1.1, 4.3, 0.12, "plain/white");
  board(kit, s, 3.7, 6.3, 0.95, 1.1, 0.12, "plain/white");
  sash(kit, s, 4.5, -0.3, 0.8, 1.05, trim, { bars: [1, 1] });
});

// A gable of shingles over a porch of two storeys, the whole width of the house.
register("fremont03-gallery-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "white", wall = boards(kit, record.paint, trim), rect = [-W, -D, W, D], p = 1.7;
  volume(kit, [-W, -D, W, D - p], 0, H, wall);
  kit.gable(rect, H, record.rise, { along: "v", over: 0.45, trim });
  const face = kit.facade({ on: "shingles", paint: "tan", trim, bays: 0 });
  kit.wall([W, D], [-W, D], 0.02, face, { from: H, foot: 0, gable: record.rise });
  kit.wall([-W, -D], [W, -D], 0.02, face, { from: H, foot: 0, gable: record.rise });
  sash(kit, S(W, D), W, H + 0.45, 0.8, 1.2, trim);
  const s = S(W, D - p);
  for (const z of [0.2, 3.95]) { dark(kit, s, 0.5, 1.5, z, z + 2.1); sash(kit, s, W + 1.2, z + 0.7, 0.8, 1.4, trim); }
  // Its two floors and the beams under them.
  const low = Math.min(kit.ground(-W, D), kit.ground(W, D)) - 0.3;
  for (const z of [0, 3.75]) kit.box([-W, D - p, z - 0.25], [W, D, z], "deck/white", { under: true });
  kit.box([-W, D - 0.2, H - 0.3], [W, D, H], "plain/white", { under: true });
  for (const u of [-W + 0.09, 0, W - 0.09]) kit.post([u, D - 0.1], low, H, 0.17, "white");
  kit.solid(-W, D - p, W, D);
  for (const z of [0, 3.75]) { kit.rail([W, D - 0.1], [-W, D - 0.1], z); for (const u of [-W, W]) kit.rail([u, D - p], [u, D], z); }
});

// White, a gable to the lake with two windows, and below them a door and two windows. A low wing
// at the left has one tall window.
register("fremont03-white-gable", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "white", wall = boards(kit, "white", trim), rect = [-W, -D, W, D], s = S(W, D);
  volume(kit, rect, 0, H, wall, { roof: "gable", ridge: "in", rise: record.rise, over: 0.5, trim });
  for (const x of [1.9, 5.3]) sash(kit, s, x, 3.05, 0.7, 1.75, trim);
  dark(kit, s, 1.5, 2.45, 0, 2.5);
  for (const x of [3.4, 5.3]) sash(kit, s, x, 0.2, 0.75, 1.9, trim);
  const wing = [W, -D, W + 2.3, D - 0.6];
  volume(kit, wing, 0, 4.2, boards(kit, "cream", trim), { roof: "lean", over: 0.2 });
  kit.lean(wing, 4.2, 4.9, { up: "left", over: 0.2, trim });
  dark(kit, S(W, D - 0.6).map(([u, v], i) => (i ? [W, v] : [W + 2.3, v])), 0.85, 1.55, 0.7, 3.1);
  kit.solid(...wing);
});

// One storey under a low roof, a dormer with three windows, a porch at the left half.
register("fremont03-cottage", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "white", wall = boards(kit, record.paint, trim), rect = [-W, -D, W, D], p = 1.8, m = 0.4;
  volume(kit, [-W, -D, W, D - p], 0, H, wall);
  volume(kit, [-W, D - p, m, D], 0, H, { ...{ back: wall, left: wall, right: wall }, front: null });
  kit.gable(rect, H, record.rise, { along: "u", over: 0.5, trim });
  for (const [a, b] of [[[W, -D], [W, D]], [[-W, D], [-W, -D]]]) kit.wall(a, b, 0.02, wall, { from: H, foot: 0, gable: record.rise });
  for (const x of [4.3, 5.5]) sash(kit, S(W, D), x, 1.35, 0.72, 1.4, trim);
  kit.box([m, D - p, -0.2], [W, D, 0], "deck/plank", { under: true });
  dark(kit, [[W, D - p], [m, D - p]], 1.5, 2.4, 0, 2.1);
  kit.box([m, D - 0.2, H - 0.35], [W, D, H], "plain/white", { under: true });
  for (const u of [m + 0.1, W - 0.1]) kit.post([u, D - 0.1], 0, H, 0.16, "white");
  kit.rail([W, D - 0.1], [m, D - 0.1], 0);
  kit.solid(m, D - p, W, D);
  kit.dormer([-0.2, D - 1.6], "back", { wide: 2.5, high: 0.95, rise: 0.35, deep: 2, z: H + 0.55, facade: kit.facade({ on: "clapboard", paint: "white", trim, bays: 0, corners: true }) });
  for (const x of [-0.75, 0, 0.75]) sash(kit, [[1.05, D - 1.58], [-1.45, D - 1.58]], 1.25 + x, H + 0.7, 0.5, 0.65, trim, { bars: [1, 1] });
});

// Two storeys under a hipped roof with a belt between them. The small wing at the left has a
// pointed roof that reaches the belt.
register("fremont03-hip-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "white", wall = boards(kit, "white", trim), rect = [-W, -D, W, D], s = S(W, D), belt = 4.05;
  volume(kit, rect, 0, H, wall, { roof: "hip", rise: record.rise, over: 0.6, trim });
  for (const x of [2.4, 4.85, 7.2]) sash(kit, s, x, 4.7, 0.62, 1.6, trim);
  kit.band(corners(rect), belt, belt + 0.18, 0.12, "plain/white");
  const wing = [W - 4.1, D, W + 0.1, D + 2.6];
  volume(kit, wing, 0, 3.1, { left: wall, right: wall, back: wall, front: null }, { roof: "hip", rise: 1, over: 0.3, trim });
  kit.solid(...wing);
  for (const x of [5.1, 6.9]) sash(kit, s, x, 1.1, 0.75, 1.7, trim);
});

// Large and white, a hipped roof, a gabled dormer with three windows and two thin chimneys. The
// house before it hides the ground floor. The record faces east, so the lake side is on the left.
register("fremont03-dormer-house", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "white", wall = boards(kit, "white", trim), rect = [-W, -D, W, D];
  volume(kit, rect, 0, H, wall, { roof: "hip", rise: record.rise, over: 0.7, trim });
  const S2 = [[-W, D], [-W, -D]], l = long(S2);
  for (const x of [1.6, l - 1.6]) sash(kit, S2, x, H - 2.5, 0.85, 1.9, trim);
  kit.dormer([-W + 1.5, 0], "left", { wide: 4, high: 1.6, rise: 1.7, deep: 3.4, z: H + 0.7, over: 0.45, facade: wall });
  for (const x of [-1.05, 0, 1.05]) sash(kit, [[-W + 1.5, 2], [-W + 1.5, -2]], 2 + x, H + 1.05, 0.8, 0.95, trim, { bars: [1, 1] });
  for (const v of [-3.3, 3]) kit.chimney([0.2, v], H + 1.5, H + record.rise + 1.2, { wide: 0.5, deep: 0.5 });
});

// ---- in photograph IF

// The Temperance Hall of the sheet of 1893, by 1903 a dark house without a name. Scales in the gable, a belt
// between the storeys, a tall window with a white cap and an open door with a step.
register("fremont03-hall", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, B = 0.35, trim = "brown", wood = boards(kit, "brown", trim), rect = [-W, -D, W, D], z = (h) => h - B;
  volume(kit, rect, 0, H, wood, { roof: "gable", ridge: "in", rise: record.rise, over: 0.45, trim });
  const [F] = sides(...rect), w = 2 * W, x = (m) => w - m;
  kit.wall([-W, -D - 0.03], [W, -D - 0.03], 0.02, kit.facade({ on: "scales", paint: "weathered", trim, bays: 0 }), { from: H, foot: 0, gable: record.rise });
  board(kit, F, 0, w, H - 0.1, H + 0.12, 0.09, "plain/brown");
  kit.band(corners(rect), z(3.62), z(3.84), 0.08, "plain/brown");
  opening(kit, ...F, { x: x(2.9), y: z(6.26), w: 1.06, h: 2.2, trim, ring: 0.26, bars: [2, 2], sash: "weathered", lit: 0 });
  board(kit, F, x(3.85), x(2), z(8.76), z(8.86), 0.2, "plain/white");
  dark(kit, F, x(3.5), x(2.3), z(0.48), z(3.07));
  kit.fine(() => {
    for (const m of [3.62, 2.16]) board(kit, F, x(m) - 0.14, x(m) + 0.14, z(0.4), z(3.3), 0.06, "plain/brown");
    board(kit, F, x(3.85), x(1.95), z(3.15), z(3.4), 0.1, "plain/brown");
    board(kit, F, x(3.8), x(2), z(0.32), z(0.48), 0.16, "plain/weathered");
    kit.box([x(3.6) - W, -D - 0.55, z(0) - 0.05], [x(2.3) - W, -D - 0.1, z(0.2)], "deck/plank");
    // On the walk in front of it: the hydrant at the corner and seven barrels, one with a second on it.
    const barrel = (u, v, up = 0) => { const g = kit.ground(u, v) + up; kit.lathe([u, v], [[0.24, g], [0.3, g + 0.25], [0.31, g + 0.42], [0.3, g + 0.6], [0.24, g + 0.82], [0, g + 0.82]], { sides: 12, skin: "boards/weathered" }); for (const q of [0.12, 0.68]) kit.lathe([u, v], [[0.285, g + q], [0.29, g + q + 0.05]], { sides: 12, skin: "plain/iron" }); };
    for (const [u, v] of [[2.05, -16.9], [2, -17.6], [2.35, -18.15], [2.1, -18.9], [2.6, -19.1]]) barrel(u, v);
    barrel(2.75, -18.5); barrel(2.75, -18.5, 0.82);
    const [hu, hv] = [1.64, -18.7], g = kit.ground(hu, hv);
    kit.lathe([hu, hv], [[0.19, g], [0.19, g + 0.08], [0.12, g + 0.12], [0.12, g + 0.62], [0.17, g + 0.66], [0.17, g + 0.72], [0.1, g + 0.86], [0.04, g + 0.92], [0, g + 0.92]], { sides: 12, skin: "plain/iron" });
    for (const [a, b] of [[1, 0], [-1, 0], [0, -1]]) kit.beam([hu, hv, g + 0.52], [hu + 0.24 * a, hv + 0.24 * b, g + 0.52], 0.13, 0.13, "plain/iron");
  });
});

// The large shingled house on Woodland Park Avenue, later Noble's hospital. The side to Albion Place
// is drawn as IF has it: a steep gable with a loggia under a round white arch, and at the right
// a main roof with two chimneys, a gabled loggia of its own and a porch. A drawing of the
// front, printed by Dorpat, is not followed. Below the upper storey, trees hide the house.
register("fremont03-mansion", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, trim = "white", EAVE = 6.1, on = { on: "shingles", paint: "weathered", trim, bays: 0, corners: false, foot: "stone", lit: 0 }, wall = kit.facade(on);
  const c = -1.55, h = 3.7, f = -D, top = 4.4, F = [[c - h, f], [c + h, f]];
  // The main house and its roof, whose ridge runs along the street.
  const M = [-W, f + 2.5, c + 5.6, D];
  volume(kit, M, 0, EAVE - 0.5, wall, { roof: "hip", rise: 4.7, over: 0.7, trim: "brown" });
  // The gable, its upper part hung a little over the wall below.
  volume(kit, [c - h, f, c + h, f + 5], 0, EAVE, { front: wall, left: wall, right: wall, back: null });
  kit.gable([c - h, f - 0.25, c + h, f + 7], EAVE, top, { along: "v", over: 0.35, ends: [0.25, 0], trim: "brown" });
  const g = [[c - h, f - 0.25], [c + h, f - 0.25]], at = kit.onWall(...g), r = 1.42, sill = 6.95 - 0.3, spring = 7.15 - 0.3, n = 10;
  // Its shingles go round the arch.
  const slope = (x) => EAVE + top * (1 - Math.abs(x - h) / h), arc = Array.from({ length: n + 1 }, (_, i) => [h - r * Math.cos((i * Math.PI) / n), spring + r * Math.sin((i * Math.PI) / n)]);
  const shingle = (pts) => kit.plane(pts.map(([x, y]) => at(x, y, 0)), wall);
  shingle([[0, EAVE], [2 * h, EAVE], [2 * h - ((sill - EAVE) * h) / top, sill], [((sill - EAVE) * h) / top, sill]]);
  shingle([[((sill - EAVE) * h) / top, sill], [h - r, sill], [h - r, spring], [((spring - EAVE) * h) / top, spring]]);
  shingle([[h + r, sill], [2 * h - ((sill - EAVE) * h) / top, sill], [2 * h - ((spring - EAVE) * h) / top, spring], [h + r, spring]]);
  const S1 = spring + r;
  for (let i = 0; i < n; i++) {
    const [a, b] = [arc[i], arc[i + 1]], out = (p, left) => (left ? h - (h * (EAVE + top - p[1])) / top : h + (h * (EAVE + top - p[1])) / top), left = i < n / 2;
    shingle(left ? [[out(a, true), a[1]], a, b, [out(b, true), b[1]]] : [a, b, [out(b, false), b[1]], [out(a, false), a[1]]]);
  }
  shingle([[h - (h * (EAVE + top - S1)) / top, S1], [h + (h * (EAVE + top - S1)) / top, S1], [h, EAVE + top]]);
  // The loggia behind it, dark, with a door and posts.
  kit.plane([[c - r - 0.4, f + 1.2, sill], [c + r + 0.4, f + 1.2, sill], [c + r + 0.4, f + 1.2, S1 + 0.1], [c - r - 0.4, f + 1.2, S1 + 0.1]], "plain/black");
  kit.quad([c - r - 0.4, f - 0.2, sill], [c + r + 0.4, f - 0.2, sill], [c + r + 0.4, f + 1.2, sill], [c - r - 0.4, f + 1.2, sill], "deck/plank");
  arc.slice(1).forEach((b, i) => { const a = arc[i], o = ([x, y], k) => [h + (x - h) * k, spring + (y - spring) * k]; kit.plane([at(...o(a, 1), 0.06), at(...o(b, 1), 0.06), at(...o(b, 1.11), 0.06), at(...o(a, 1.11), 0.06)], "plain/white"); });
  kit.fine(() => { for (const u of [-0.95, 0.35, 0.95]) kit.post([c + u, f + 0.1], sill, spring + 0.9, 0.1, "brown"); });
  opening(kit, ...g, { x: h, y: 9.0 - 0.3, w: 0.28, h: 0.95, trim, ring: 0.09, bars: [1, 1], lit: 0 });
  for (const x of [-0.95, 0.05, 1]) opening(kit, ...g, { x: h + x - 0.15, y: 6.45 - 0.3, w: 0.28, h: 0.24, head: "round", trim, ring: 0.09, bars: [1, 1], sill: false, lit: 0 });
  board(kit, g, -0.1, 2 * h + 0.1, EAVE - 0.12, EAVE + 0.06, 0.12, "plain/weathered");
  // The upper storey: a window at the left, a small one high up, two at the right. Belts below.
  for (const [x, y, w, l] of [[h - 1.75, 4.5, 0.75, 1.45], [h - 0.4, 5.35, 0.55, 0.4], [h + 1.3, 4.5, 0.72, 1.5], [h + 2.55, 4.5, 0.72, 1.5]]) opening(kit, ...F, { x, y: y - 0.3, w, h: l, trim, ring: 0.1, bars: [1, l > 1 ? 2 : 1], lit: 0 });
  board(kit, F, 0, 2 * h, 4.0, 4.16, 0.08, "plain/weathered");
  // The loggia with its little gable in the slope at the right, and three openings in its parapet.
  const q = c + 3.7, G = [[q - 1.3, f + 2.2], [q + 1.3, f + 2.2]];
  volume(kit, [q - 1.3, f + 2.2, q + 1.3, f + 6], EAVE - 0.6, 7.75, { front: wall, left: wall, right: wall, back: null });
  kit.gable([q - 1.3, f + 2.2, q + 1.3, f + 6.4], 7.75, 1.3, { along: "v", over: 0.25, ends: [0.3, 0], trim: "brown" });
  kit.wall(...G, 0.02, wall, { from: 7.75, foot: 0, gable: 1.3 });
  dark(kit, G, 0.3, 2.3, 6.55, 7.6);
  opening(kit, ...G, { x: 1.15, y: 6.6, w: 0.5, h: 0.95, head: "round", trim, ring: 0.09, bars: [1, 2], out: 0.09, lit: 0 });
  for (const x of [0.2, 1.75, 2.4]) board(kit, G, x - 0.05, x + 0.05, 6.5, 7.65, 0.1, "plain/white");
  for (const x of [0.6, 1.4, 2.15]) opening(kit, ...G, { x, y: 5.95, w: 0.28, h: 0.24, head: "round", trim, ring: 0.09, bars: [1, 1], sill: false, lit: 0 });
  // The porch at the right corner.
  const P = [c + 3.7, f + 0.9, c + 6.4, f + 4.6];
  kit.lean([P[0], P[1], P[2], P[3] - 1], 5.3, 6.2, { up: "back", over: 0.3, trim });
  for (const u of [P[0] + 0.1, (P[0] + P[2]) / 2, P[2] - 0.1]) kit.post([u, P[1] + 0.1], 4.1, 5.3, 0.14, "white");
  volume(kit, P, 0, 4.1, wall); kit.flat(corners(P), 4.1, "deck/plank"); kit.solid(...P);
  kit.chimney([c + 1.6, f + 4], 7.5, 10.5, { wide: 0.85, deep: 0.7 });
  kit.chimney([c - 3.1, f + 5.5], 8, 10.7, { wide: 0.6, deep: 0.6 });
});

// The barn of that house, gone by 1908. The front looks south to Blewett Street. The upper floor
// hangs over the open ground floor there, its wall curves with the roof. Long roof to Albion Place,
// a louvred gable at its left, and a louvred cupola on the ridge.
register("fremont03-barn", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, B = -0.3, trim = "white", paint = record.paint, wall = boards(kit, paint, trim, { corners: false }), f = -D, MID = 2.45 - B, z = (h) => h - B;
  const RISE = 3.9, over = 0.55, open = 2.6;
  // The ground floor stops short of the front, where posts carry the floor above.
  volume(kit, [-W, f + 2.6, W, D], 0, H, wall);
  volume(kit, [-W, f, -W + 1, f + 2.6], 0, MID, wall);
  kit.wall([-W, f + 2.6], [-W, f], H - MID, wall, { from: MID, foot: 0 });
  kit.box([-W, f, MID - 0.22], [W + 0.9, f + 2.7, MID], "deck/plank", { under: true });
  for (const u of [-W + 2.6, W - 0.5]) kit.post([u, f + 0.15], kit.ground(u, f) - 0.1, MID - 0.2, 0.17, "white");
  kit.solid(-W, f, W + 0.9, f + 2.6);
  dark(kit, [[-W + 1, f + 2.55], [W, f + 2.55]], 0.2, 2.6, 0, 2.2);
  // The roof: a hip whose foot is lifted, open to the front with a wall that sweeps out at the right.
  kit.hip([-W, f + 0.9, W, D], H, RISE, { over, trim: "white" });
  const hood = [[-W, MID], [W + 0.9, MID], [W + 0.15, MID + 0.45], [W - 0.7, MID + 1.35], [W - 1.35, MID + 2.7], [W - 1.7, H + 1.25], [-W + 1.35, H + 1.25], [-W + 0.85, H + 0.4], [-W, H - 0.05]];
  kit.plane(hood.map(([u, v]) => [u, f, v]), wall);
  for (let i = 1; i < 8; i++) { const a = hood[i], b = hood[i + 1]; kit.plane([[a[0], f - 0.25, a[1]], [a[0], f + 2.6, a[1]], [b[0], f + 2.6, b[1]], [b[0], f - 0.25, b[1]]], "roof/shingle"); }
  const door1 = [[-W, f], [W, f]];
  board(kit, door1, 1.65, 3.4, MID + 0.35, MID + 2.35, 0.06, "plain/white");
  board(kit, door1, 1.55, 3.5, MID + 2.42, MID + 2.52, 0.14, "plain/white");
  dark(kit, door1, 2.95, 3.3, MID + 0.4, MID + 2.25, 0.07);
  for (const x of [1.75, 2.35]) dark(kit, door1, x, x + 0.45, MID + 1.2, MID + 2.2, 0.08);
  kit.fine(() => { for (let u = -W; u < W + 0.9; u += 0.3) kit.box([u, f - 0.28, MID - 0.14], [u + 0.09, f, MID - 0.02], "plain/white", { under: true }); });
  // The side to Albion Place: four small windows in frames, one below the eave, two belts.
  const L = [[-W, D], [-W, f]], l = long(L);
  board(kit, L, 0, l, MID - 0.06, MID + 0.08, 0.1, "plain/" + paint);
  board(kit, L, 0, l, H - 0.32, H - 0.05, 0.12, "plain/white");
  for (const x of [1.1, 4.35, 6.75]) opening(kit, ...L, { x, y: z(0.62), w: 0.42, h: 0.72, trim: paint, ring: 0.12, bars: [1, 1], lit: 0, hood: 0.12 });
  opening(kit, ...L, { x: 1.35, y: z(3.1), w: 0.85, h: 0.85, trim: paint, ring: 0.1, bars: [4, 4], sash: "grey", lit: 0 });
  // The louvred gable at the north end of the ridge.
  const slats = (a, b, x0, x1, y0, y1, gap = 0.2) => { const p = kit.onWall(a, b); for (let y = y0; y < y1; y += gap) kit.bar(p, x0(y), x1(y), y, y + gap * 0.55, 0.07, "plain/white"); };
  const T = H + 2.0, k = 1.45, gv = 1.1, gu = -1.9;
  kit.wall([gu, gv + k], [gu, gv - k], 0.02, kit.facade({ on: "plain", paint: "black", trim, bays: 0 }), { from: T, foot: 0, gable: 2.1 });
  kit.gable([gu, gv - k, 1, gv + k], T, 2.1, { along: "u", over: 0.25, ends: [0.25, 0], trim: "weathered" });
  kit.fine(() => slats([gu, gv + k], [gu, gv - k], (y) => ((y - T) / 2.1) * k, (y) => 2 * k - ((y - T) / 2.1) * k, T + 0.08, T + 1.95));
  // The cupola.
  const v0 = 0.6, C = [-0.75, v0 - 0.75, 0.75, v0 + 0.75], base = H + RISE - 0.75;
  volume(kit, C, base, base + 1.75, kit.facade({ on: "plain", paint: "black", trim, bays: 0 }), { roof: "hip", rise: 0.75, over: 0.45, trim: "weathered" });
  kit.fine(() => { for (const [a, b] of sides(...C)) { slats(a, b, () => 0.1, () => 1.4, base + 0.75, base + 1.68, 0.19); for (const x of [0, 1.4]) board(kit, [a, b], x, x + 0.1, base + 0.5, base + 1.75, 0.09, "plain/white"); } });
  kit.box([-0.3, v0 - 0.3, base + 2.2], [0.3, v0 + 0.3, base + 2.95], "tinroof/weathered");
});

// ---- two homes known from a photograph each

// The J. W. Wheeler house, 1903. White clapboard on a stone foundation, two storeys and a hipped
// roof with open rafters. The front has a porch on columns at the right and a bay window at the
// left. The long side has an upper storey that stands out under a gable, over a bay window.
register("fremont03-wheeler", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "white", wall = boards(kit, "white", trim, { corners: false, foot: "stone" }), rect = [-W, -D, W, D], f = -D, t = "plain/white";
  volume(kit, rect, 0, H, wall, { roof: "hip", rise: record.rise, over: 0.75, trim });
  const [F, R] = sides(...rect), rafters = (path, z, out, every = 0.75) => kit.fine(() => path.forEach((a, i) => {
    const b = path[(i + 1) % path.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
    for (let x = 0.3; x < l; x += every) kit.bar(p, x - 0.05, x + 0.05, z - 0.16, z - 0.03, out, t);
  }));
  rafters(corners(rect), H - 0.36, 0.62);
  kit.band(corners(rect), -0.12, 0.12, 0.05, t);
  for (const x of [2, 4.75]) sash(kit, F, x, 3.75, 1, 1.8, trim);
  // The bay at the left of the front, its roof joined to that of the porch.
  kit.bay([-W + 1.95, f], "front", { wide: 3.4, out: 0.95, from: 0, high: 2.7, facade: { ...wall, bays: 0 }, rise: 0.7, trim });
  const i = 1.7 - 0.95 * 0.62, bay = [[-W + 0.25, f], [-W + 1.95 - i, f - 0.95], [-W + 1.95 + i, f - 0.95], [-W + 3.65, f]];
  sash(kit, [bay[1], bay[2]], i, 0.75, 1.35, 1.7, trim); sash(kit, [bay[0], bay[1]], long([bay[0], bay[1]]) / 2, 0.75, 0.6, 1.7, trim); sash(kit, [bay[2], bay[3]], long([bay[2], bay[3]]) / 2, 0.75, 0.6, 1.7, trim);
  // The porch: a flat roof on two round columns, a rail of thin sticks, a stair to the right.
  const P = [W - 3.5, f - 1.9, W - 0.1, f];
  kit.box([P[0], P[1], -0.3], [P[2], P[3], 0], "deck/white", { under: true });
  kit.wall([P[0], P[1]], [P[2] - 1, P[1]], 0.02, kit.facade({ on: "rubble", paint: "granite", trim, bays: 0, foot: "stone" }), { from: -0.3 });
  kit.box([P[0] - 0.55, P[1] - 0.6, 2.75], [P[2] + 0.5, f, 2.95], "plain/white", { under: true });
  kit.hip([P[0] - 0.4, P[1] - 0.45, P[2] + 0.35, f + 0.6], 2.95, 0.4, { over: 0.15, trim });
  kit.box([P[0], P[1], 2.45], [P[2], P[1] + 0.2, 2.75], t, { under: true });
  rafters([[P[0], P[1]], [P[2], P[1]], [P[2], f], [P[0], f]], 2.78, 0.5, 0.42);
  for (const [u, v] of [[P[0] + 0.14, P[1] + 0.14], [P[2] - 1.15, P[1] + 0.14]]) { kit.box([u - 0.2, v - 0.2, 0], [u + 0.2, v + 0.2, 0.95], t); kit.lathe([u, v], [[0.17, 0.95], [0.14, 1.05], [0.12, 2.32], [0.18, 2.36], [0.18, 2.46]], { sides: 10, skin: t }); }
  kit.box([P[2] - 0.2, f - 0.12, 0], [P[2], f, 2.45], t);
  kit.rail([P[0] + 0.3, P[1] + 0.1], [P[2] - 1.35, P[1] + 0.1], 0.05, { high: 0.75, pattern: "spindles" });
  kit.rail([P[0] + 0.1, f], [P[0] + 0.1, P[1] + 0.3], 0.05, { high: 0.75, pattern: "spindles" });
  kit.steps([P[2] - 0.5, P[1]], [0, -1], { wide: 1.1, top: 0, skin: "plank", sides: "white" });
  kit.solid(P[0], P[1] - 0.6, P[2], f);
  door(kit, ...F, { x: 4.25, w: 0.95, h: 2.1, light: 0, trim, paint: "brown" });
  sash(kit, F, 5.45, 0.85, 0.75, 1.35, trim, { bars: [4, 5] });
  // The long side: an oval window with four keys, a small one with small panes, and the low door.
  const oval = (wallOf, x, y, w, h) => {
    const p = kit.onWall(...wallOf), n = 16, e = (k, i) => [x + (w / 2 + k) * Math.cos((i * 2 * Math.PI) / n), y + (h / 2 + k) * Math.sin((i * 2 * Math.PI) / n)];
    kit.plane(Array.from({ length: n }, (_, i) => p(...e(0, i), 0.05)), "plain/slate");
    kit.fine(() => {
      for (let i = 0; i < n; i++) kit.plane([p(...e(0, i), 0.07), p(...e(0.12, i), 0.07), p(...e(0.12, i + 1), 0.07), p(...e(0, i + 1), 0.07)], t);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) kit.bar(p, x + dx * (w / 2 + 0.13) - 0.1, x + dx * (w / 2 + 0.13) + 0.1, y + dy * (h / 2 + 0.13) - 0.1, y + dy * (h / 2 + 0.13) + 0.1, 0.1, t);
    });
  };
  oval(R, 1.35, 4.9, 0.5, 0.95);
  opening(kit, ...R, { x: 1.4, y: 1.65, w: 0.8, h: 0.62, trim, ring: 0.12, bars: [5, 4], lit: 0 });
  sash(kit, R, 4.35, 3.7, 0.85, 1.75, trim);
  board(kit, R, 3.1, 3.85, -1, 1.1, 0.05, "plain/brown");
  // The gabled part above and the bay under it.
  const Q = [W, f + 5.4, W + 0.75, f + 8.6];
  volume(kit, [W - 0.5, Q[1], Q[2], Q[3]], 2.75, H, { ...{ front: wall, right: wall, back: wall }, left: null });
  kit.gable([W - 3, Q[1], Q[2], Q[3]], H, 1.55, { along: "u", over: 0.5, ends: [0, 0.5], trim });
  kit.wall([Q[2], Q[1]], [Q[2], Q[3]], 0.02, wall, { from: H, foot: 0, gable: 1.55 });
  const G = [[Q[2], Q[1]], [Q[2], Q[3]]];
  sash(kit, G, 1.6, 3.7, 0.85, 1.75, trim); oval(G, 1.6, H + 0.55, 0.45, 0.6);
  kit.quad([W - 0.5, Q[3], 2.75], [Q[2], Q[3], 2.75], [Q[2], Q[1], 2.75], [W - 0.5, Q[1], 2.75], "plain/white");
  kit.bay([W, f + 6.7], "right", { wide: 2.7, out: 0.65, from: 0, high: 2.5, facade: { ...wall, bays: 0 }, roof: "flat", trim });
  const j = 1.35 - 0.65 * 0.62, b2 = [[W, f + 5.35], [W + 0.65, f + 6.7 - j], [W + 0.65, f + 6.7 + j], [W, f + 8.05]];
  sash(kit, [b2[1], b2[2]], j, 0.7, 1.1, 1.6, trim); sash(kit, [b2[0], b2[1]], long([b2[0], b2[1]]) / 2, 0.7, 0.55, 1.6, trim);
  // The kitchen wing behind, one storey, with three windows.
  const K = [-W + 1, D, W - 0.05, D + 4.2];
  volume(kit, K, 0, 3.05, wall, { roof: "hip", rise: 1.1, over: 0.6, trim });
  kit.solid(...K);
  const KR = [[K[2], D], [K[2], K[3]]];
  sash(kit, R, 9.05, 0.95, 0.65, 1.15, trim);
  for (const x of [1.2, 2.05]) sash(kit, KR, x, 0.55, 0.65, 1.5, trim);
  kit.chimney([W - 1.9, f + 3.2], H + 0.4, H + record.rise + 0.75, { wide: 0.7, deep: 0.6, skin: "brick/brick" });
});

// The Lough residence, 1889: a storey and a half of unpainted looking clapboard, a steep gable to the
// street and two dormers that break the eave on the left. A low hipped house stands beside it.
register("fremont03-lough", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, trim = "tan", wall = boards(kit, record.paint, trim), rect = [-W, -D, W, D];
  volume(kit, rect, 0, H, wall, { roof: "gable", ridge: "in", rise: record.rise, over: 0.45, trim });
  const [F, , , L] = sides(...rect), l = long(L);
  sash(kit, F, W + 0.1, 3.35, 0.85, 1.75, trim, { hood: 0.12 });
  door(kit, ...F, { x: 1.7, w: 0.85, h: 2.05, light: 0.3, trim, paint: "brown" });
  sash(kit, F, 3.85, 0.65, 0.95, 1.65, trim, { hood: 0.12 });
  for (const x of [l - 2.1, l - 5]) {
    sash(kit, L, x, 0.65, 0.8, 1.75, trim, { hood: 0.12 });
    const v = D - x, z = H - 0.15, w = 0.65, u = -W - 0.03;
    // The front of the dormer stands on the wall below, at the eave.
    kit.wall([u, v + w], [u, v - w], 2, wall, { from: z, foot: 0, gable: 0.75 });
    for (const s of [-1, 1]) kit.plane([[u, v + s * w, H - 0.1], [-W + 1.7, v + s * w, H + 1.9], [-W + 1.7, v + s * w, z + 2], [u, v + s * w, z + 2]], wall);
    kit.gable([u, v - w, -W + 2.6, v + w], z + 2, 0.75, { along: "u", over: 0.25, ends: [0.3, 0], trim });
    sash(kit, [[u, v + w], [u, v - w]], w, z + 0.2, 0.72, 1.6, trim);
  }
  kit.chimney([0, -D + 3.9], H + 1.5, H + record.rise + 0.8, { wide: 0.6, deep: 0.6, skin: "brick/brick" });
});
