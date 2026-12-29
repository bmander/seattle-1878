// The outer end of Yesler's wharf in the spring of 1888, from photographs CQ and BW: the two
// freight houses in an L, LW0014, and the freight warehouse with the sign painter, LW0015.
// Lengths and breadths are those of the map of 1888. Eaves and ridges are read in both pictures,
// which agree to half a metre. Doors, windows and boards are read in CQ, and the south side in
// BW too. The map draws hips on LW0014; both pictures show gables to the south and the east.
//
// u runs south, v towards the town.
import { register } from "./index.js";
import { corners } from "../build.js";
import { cargo, gap, onDeck, onRoof, slider } from "./works-parts.js";

const wood = (kit, paint, more = {}) => kit.facade({ on: "boards", paint, trim: paint, bays: 0, foot: "boards", corners: false, lit: 0, ...more });
const pane = (kit, p, x, z, wide, high, trim = "weathered") => kit.fine(() => {
  kit.bar(p, x - wide / 2 - 0.09, x + wide / 2 + 0.09, z - 0.09, z + high + 0.09, 0.05, "plain/" + trim);
  kit.bar(p, x - wide / 2, x + wide / 2, z, z + high, 0.06, "plain/black");
});

register("yesler-ell-1888", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, L = -w / 2, R = w / 2, F = -d / 2, M = F + 11, E = d / 2, N = R - 12.3;
  const high = 3.4, rise = 3.55, low = 3.3, up = 3.1;
  const white = wood(kit, "white"), pale = wood(kit, "canvas", { on: "clapboard" }), old = wood(kit, "weathered");
  kit.wall([L, F], [R, F], high, white);
  kit.wall([R, F], [R, M], high, pale, { gable: rise });
  kit.wall([R, M], [R, E], low, old);
  kit.wall([R, E], [N, E], low, old, { gable: up });
  kit.wall([N, E], [N, M], low, old);
  kit.wall([N, M], [L, M], high, old);
  kit.wall([L, M], [L, F], high, old, { gable: rise });
  kit.gable([L, F, R, M], high, rise, { along: "u", over: 0.3, ends: [0.6, 0.6], skin: "roof/shingle", trim: "weathered", deep: 0.2 });
  // The roof of the east wing runs into the slope of the other one.
  const m = (N + R) / 2, o = 0.35, z = low - (o * up) / (R - m), g = E + 0.55, valley = (h) => M - ((h - high) / rise) * 5.5 - 0.05;
  kit.plane([[R + o, valley(z), z], [R + o, g, z], [m, g, low + up], [m, valley(low + up), low + up]], "roof/shingle");
  kit.plane([[N - o, g, z], [N - o, valley(z), z], [m, valley(low + up), low + up], [m, g, low + up]], "roof/shingle");
  kit.fine(() => {
    for (const s of [N - o, R + o]) { kit.box([s - 0.03, M + 0.4, z - 0.18], [s + 0.03, g, z + 0.02], "plain/weathered", { under: true }); kit.beam([s, g, z - 0.08], [m, g, low + up - 0.08], 0.06, 0.24, "plain/weathered"); }
  });
  // West side, painted white: a low opening, two doors that stand open, a small window.
  const a = [L, F], b = [R, F], x = (u) => u - L;
  gap(kit, a, b, x(-8.1), { wide: 4.6, high: 1.7, trim: "white" });
  gap(kit, a, b, x(-0.6), { wide: 2.9, high: 2.7, trim: "white" });
  gap(kit, a, b, x(3.5), { wide: 2.8, high: 2.7, trim: "white" });
  pane(kit, kit.onWall(a, b), x(9.5), 1.0, 1.0, 1.0);
  // South gable: two small windows and a white door at the corner.
  const s = kit.onWall([R, F], [R, M]);
  for (const v of [-10.9, -6.05]) pane(kit, s, v - F, 2.05, 0.75, 0.85);
  kit.bar(s, 7.75, 9.85, 0.03, 2.2, 0.07, "plain/white");
  // East wing: a white door near its corner.
  const t = kit.onWall([R, M], [R, E]);
  kit.bar(t, 8.75, 10.95, 0.03, 2.35, 0.07, "plain/white");
  pane(kit, t, 4.6, 1.5, 1.2, 0.45);
  slider(kit, [L + 0.01, M], [L, F], 5.5, { wide: 3.2, high: 2.9, skin: "weathered", trim: "weathered" });
  slider(kit, [N, M], [L, M], 14, { wide: 3.2, high: 2.9, skin: "weathered", trim: "weathered" });
  // White letters high on the west slope. CQ shows the band and its length, not the words.
  const on = (u, k) => [u, F + 5.5 * k, high + rise * k + 0.1];
  onRoof(kit, "YESLER'S WHARF", on(-14.5, 0.74), on(10.5, 0.74), on(-14.5, 0.92), 1.15);
  kit.fine(() => {
    // The post before the south wall in BW.
    kit.cylinder([R + 1.4, 6.5], 0, 5.4, 0.13, 0.1, { sides: 8, skin: "timber/pile" });
  });
  cargo(kit, [L + 3, M + 1.5, N - 2, M + 7], 10);
});

register("yesler-sign-store-1888", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, high = 4.4, rise = 3, [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]);
  const old = wood(kit, "weathered");
  kit.wall(a, b, high, old, { gable: rise });
  for (const [p, q] of [[b, c], [e, a]]) kit.wall(p, q, high, old);
  kit.wall(c, e, high, old, { gable: rise });
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "v", over: 0.35, ends: [0.6, 0.6], skin: "roof/shingle", trim: "weathered", deep: 0.2 });
  // The long side towards the bay carries the samples of the sign painter: three rows of white
  // letters that CQ is too small to read. They are drawn as strokes of the right length.
  const p = kit.onWall(b, c), from = d / 2;
  kit.fine(() => {
    for (const [v0, v1, z, tall] of [[3.3, 12.3, 2.45, 0.6], [2.9, 15.0, 1.45, 0.62], [2.3, 15.2, 0.35, 0.62]]) {
      let x = v0 + from;
      while (x < v1 + from - 0.4) { const l = 0.38 + 0.3 * kit.rand(); kit.bar(p, x, x + l, z + 0.08 * kit.rand(), z + tall, 0.03, "plain/white"); x += l + (kit.chance(0.16) ? 0.6 : 0.14); }
    }
    kit.bar(p, from + 6, from + 15, 3.65, 3.9, 0.03, "plain/white");
  });
  slider(kit, a, b, w / 2, { wide: 3, high: 3, skin: "weathered", trim: "weathered" });
  slider(kit, c, e, w / 2, { wide: 3, high: 3, skin: "weathered", trim: "weathered" });
  // The stair at the south-east corner is on the map.
  kit.fine(() => { for (let i = 0; i < 8; i++) kit.box([-w / 2 + 0.1 + i * 0.28, d / 2 + 0.02, 0.24 * i], [-w / 2 + 0.4 + i * 0.28, d / 2 + 1.1, 0.24 * (i + 1)], "plank"); });
});

register("cps-baggage-1888", (kit, record, plan) => {
  // CO0374, waiting and baggage rooms. BW shows the south side: two dark doors with the light
  // of a window above, then an office of five openings under a board, and the dark east gable.
  onDeck(kit);
  const { w, d } = plan.q, high = record.wall, rise = record.rise, [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]);
  const old = wood(kit, "weathered"), pale = wood(kit, "canvas");
  // u runs north here and v runs west: the south side is from e to a.
  kit.wall(a, b, high, old, { gable: rise });
  kit.wall(b, c, high, old);
  kit.wall(c, e, high, old, { gable: rise });
  kit.wall(e, a, high, pale);
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "v", over: 0.4, ends: [0.5, 0.5], skin: "roof/shingle", trim: "weathered", deep: 0.2 });
  const s = kit.onWall(e, a);
  gap(kit, e, a, d * 0.15, { wide: 2.0, high: 2.2, trim: "canvas" });
  gap(kit, e, a, d * 0.38, { wide: 2.2, high: 2.1, trim: "canvas" });
  kit.fine(() => {
    // The office: a white frame with a door between four windows.
    const x0 = d * 0.62, x1 = d - 0.2;
    kit.bar(s, x0, x1, 2.3, 2.62, 0.1, "plain/white");
    for (let i = 0; i < 5; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / 5, foot = i === 3 ? 0.05 : 0.7;
      kit.bar(s, x - 0.55, x + 0.55, foot - 0.08, 2.2, 0.05, "plain/white");
      kit.bar(s, x - 0.42, x + 0.42, foot, 2.08, 0.07, i === 3 ? "plain/brown" : "plain/black");
    }
  });
  slider(kit, b, c, d * 0.3, { wide: 2.8, high: 2.5, skin: "weathered", trim: "weathered" });
  slider(kit, b, c, d * 0.7, { wide: 2.8, high: 2.5, skin: "weathered", trim: "weathered" });
});

register("cps-receiving-1888", (kit, record, plan) => {
  // VR0003, on Harrington & Smith's wharf: boards on end, a hipped roof, a lit slope to the east.
  onDeck(kit);
  const { w, d } = plan.q, high = record.wall, p = corners([-w / 2, -d / 2, w / 2, d / 2]);
  p.forEach((a, i) => kit.wall(a, p[(i + 1) % 4], high, wood(kit, "weathered")));
  kit.hip([p[0][0], p[0][1], p[2][0], p[2][1]], high, record.rise, { over: 0.4, skin: "roof/shingle", trim: "weathered" });
  slider(kit, p[1], p[2], d / 2, { wide: 3, high: 2.3, skin: "weathered", trim: "weathered" });
  for (const x of [0.25, 0.75]) slider(kit, p[2], p[3], w * x, { wide: 3, high: 2.3, skin: "weathered", trim: "weathered" });
  cargo(kit, [-w / 2 + 1, -d / 2 - 2.2, w / 2 - 6, -d / 2 - 0.6], 6);
});

register("cps-hay-1888", (kit, record, plan) => {
  // LW0019, the hay warehouse: a long shed of boards on end. A post and a joint in the eaves
  // stand at 0.63 of its length, and the part behind them is a little lower.
  onDeck(kit);
  const { w, d } = plan.q, high = record.wall, rise = record.rise, L = -w / 2, R = w / 2, F = -d / 2, B = d / 2, m = L + 0.63 * w, step = 0.22, old = wood(kit, "weathered");
  kit.wall([L, F], [m, F], high, old);
  kit.wall([m, F], [R, F], high - step, old);
  kit.wall([R, F], [R, B], high - step, old, { gable: rise });
  kit.wall([R, B], [m, B], high - step, old);
  kit.wall([m, B], [L, B], high, old);
  kit.wall([L, B], [L, F], high, old, { gable: rise });
  kit.gable([L, F, m, B], high, rise, { along: "u", over: 0.35, ends: [0.5, 0.12], skin: "roof/shingle", trim: "weathered", deep: 0.2 });
  kit.gable([m, F, R, B], high - step, rise, { along: "u", over: 0.35, ends: [0, 0.5], skin: "roof/shingle", trim: "weathered", deep: 0.2 });
  kit.fine(() => {
    kit.post([m, F - 0.12], 0, high + 0.35, 0.24, "timber/weathered");
    const s = kit.onWall([L, F], [R, F]);
    kit.bar(s, w * 0.27, w * 0.27 + 0.6, 0.6, 1.9, 0.05, "plain/canvas");
    // The door in the east gable, paler than the boards.
    const g = kit.onWall([R, F], [R, B]);
    kit.bar(g, d * 0.58, d * 0.8, 0.03, 1.9, 0.06, "boards/canvas");
  });
  slider(kit, [R, B], [L, B], w * 0.3, { wide: 3, high: 2.3, skin: "weathered", trim: "weathered" });
  slider(kit, [R, B], [L, B], w * 0.75, { wide: 3, high: 2.3, skin: "weathered", trim: "weathered" });
});
