// The enlargement of 1882 of Our Lady of Good Help, on the corner of Third and Washington.
// The church of 1870 with its spire is in the model of 1878 and stays there. Here are only the
// two wings, the vestry behind, the second porch, and the terrace with its stairs. The outline
// is that of the map of 1888. The street side is read off a photograph of 1904. The floor and
// the ridge are those of the old church. The back is a guess. Record frame: the front looks
// northwest to Washington Street, u runs southwest.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { buttress, cross, door, opening, pinnacle } from "./church-parts.js";

register("good-help-wings", (kit, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "white", t = "plain/" + trim, on = "clapboard/" + paint, roof = "roof/shingle";
  const wall = kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "wall" });
  const eave = 5.62, ridge = 10.15, l = -12.4, r = 20.3, f = -5.3, b = 5.8;
  // One long roof across the old nave, which stands inside it from u -5 to 4.2.
  kit.body([
    mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high: eave, rise: ridge - eave, ridge: "across", skin: roof, trim, over: 0.4 }),
    mass({ at: [-7.6, 8.2], size: [4.9, 5.4], high: 3.4, rise: 1.6, ridge: "in", skin: roof, trim, over: 0.3 }),
    mass({ at: [-8.4, 12.4], size: [3.2, 3.2], high: 2.5, rise: 1, ridge: "in", skin: roof, trim, over: 0.25 }),
  ], { dress: () => wall });
  kit.lean([4.2, b, r, 7.7], 2.6, 3.5, { up: "front", over: 0.2, skin: roof, trim });
  kit.wall([r, 7.7], [4.2, 7.7], 2.6, wall);
  kit.wall([r, b], [r, 7.7], 2.6, wall, { relief: false });
  // Lancets with diamond panes, and the windows of the school under the floor.
  const lancet = (a, c, x, y = 1.1, w = 1.05, h = 3.9) => opening(kit, a, c, { x, y, w, h, head: "pointed", trim, ring: 0.16, bars: [2, 5], sides: 5, lit: 0.35 });
  const L = [[l, f], [-5, f]], R = [[4.2, f], [r, f]], E = [[r, f], [r, b]], W = [[l, b], [l, f]], N = [[r, b], [l, b]];
  for (const x of [2.1, 5]) lancet(...L, x);
  for (const x of [2.1, 5.1, 8.2]) lancet(...R, x);
  for (const x of [2.2, 5.2, 8.2]) opening(kit, ...R, { x, y: -1.9, w: 0.95, h: 1.25, trim, bars: [2, 2], lit: 0.4 });
  for (const e of [E, W]) { lancet(...e, 5.55, 1.6, 1.3, 5.4); for (const x of [2.3, 8.8]) lancet(...e, x, 1.1, 0.95, 3.4); }
  for (const x of [2.5, 6, 9.5, 13, 29]) lancet(...N, x, 1.3, 0.95, 3);
  kit.fine(() => {
    for (const [a, c] of [L, R, E, W]) { const p = kit.onWall(a, c), w = Math.hypot(c[0] - a[0], c[1] - a[1]); kit.bar(p, 0, w, -0.35, -0.1, 0.1, t); kit.bar(p, 0, w, eave - 0.75, eave - 0.5, 0.08, t); }
    for (const x of [3.6, 6.6, 9.8]) { const p = kit.onWall(...R); kit.bar(p, x - 0.12, x + 0.12, -2.4, eave - 0.5, 0.09, t); }
  });
  cross(kit, [r + 0.2, (f + b) / 2], ridge, 1.7, trim, "v");

  // The porches: a gable between two piers with needles.
  const porch = (u, v, wide, deep, high) => {
    const h = wide / 2, a = [u - h, v - deep], c = [u + h, v - deep], p = kit.onWall(a, c);
    kit.wall(a, c, high, wall, { gable: h * 1.45 });
    kit.wall(c, [u + h, v], high, wall, { relief: false });
    kit.wall([u - h, v], a, high, wall, { relief: false });
    kit.gable([u - h, v - deep, u + h, v + 0.5], high, h * 1.45, { along: "v", over: 0.2, ends: [0.3, 0], skin: roof, trim });
    door(kit, a, c, { x: h, w: 1.45, h: 2.35, light: 1.35, head: "pointed", paint: "brown", trim, ring: 0.2 });
    for (const s of [-1, 1]) {
      buttress(kit, a, c, h + s * (h + 0.05), 0.42, [[0.5, 0.75], [1.7, 0.5], [high - 0.4, 0.26]], on, t);
      pinnacle(kit, [u + s * (h + 0.05), v - deep - 0.05], high - 0.6, high + 1, 0.36, 1.7, { skin: on, roof: t, trim });
    }
    kit.solid(u - h, v - deep, u + h, v);
    kit.fine(() => kit.bar(p, 0, wide, high - 0.12, high + 0.08, 0.1, t));
  };
  porch(18, f, 3.4, 1.9, 3.1);

  // The terrace: boards painted white, a balustrade on it, the landings and their stairs.
  const low = -2.7, board = kit.facade({ on: "boards", paint, trim, bays: 0, foot: "wall" }), balusters = (a, c, z) => kit.fine(() => {
    const n = Math.max(1, Math.round(Math.hypot(c[0] - a[0], c[1] - a[1]) / 4.5));
    for (let i = 0; i <= n; i++) { const q = [a[0] + ((c[0] - a[0]) * i) / n, a[1] + ((c[1] - a[1]) * i) / n]; kit.post(q, z, z + 1.05, 0.24, t); kit.finial(q, z + 1.05, 0.45, trim); }
    kit.rail(a, c, z, { high: 0.85, skin: trim });
  });
  const line = [[l, -13], [r, -13], [r, -7.4]];
  for (let i = 1; i < line.length; i++) kit.wall(line[i - 1], line[i], 0.02, board, { from: low, foot: [line[i - 1], line[i]].map((q) => Math.min(low - 0.2, kit.ground(...q) - 0.4)) });
  kit.wall([l, f], [l, -13], 0.02, board, { from: low, foot: [[l, f], [l, -13]].map((q) => Math.min(low - 0.2, kit.ground(...q) - 0.4)) });
  kit.flat([[l, -13], [r, -13], [r, f], [l, f]], low, "deck/plank");
  balusters([l + 3, -12.95], [r - 0.1, -12.95], low);
  const land = (u0, u1, v0, v1) => {
    for (const [a, c] of [[[u0, v0], [u1, v0]], [[u1, v0], [u1, v1]], [[u0, v1], [u0, v0]]]) kit.wall(a, c, 0.02, board, { from: -0.08, foot: low });
    kit.flat([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], -0.06, "deck/plank");
  };
  land(-5, 4.2, -11.8, -7.6);
  balusters([-5, -11.75], [4.2, -11.75], -0.06); balusters([4.15, -11.75], [4.15, -7.8], -0.06);
  land(15.6, 20.3, -9.4, -7.2);
  balusters([15.6, -9.35], [17.6, -9.35], -0.06);
  const flight = (from, way, wide) => {
    const n = 15, z = (k) => -0.06 + ((low + 0.06) * k) / n, d = 0.34, s = [-way[1], way[0]];
    for (let k = 0; k < n; k++) {
      const q = (i, j) => [from[0] + way[0] * i * d + s[0] * j, from[1] + way[1] * i * d + s[1] * j], h = wide / 2, c = [q(k, -h), q(k + 1, -h), q(k + 1, h), q(k, h)], us = c.map((p) => p[0]), vs = c.map((p) => p[1]);
      kit.box([Math.min(...us), Math.min(...vs), low], [Math.max(...us), Math.max(...vs), z(k + 1)], t);
    }
    kit.fine(() => { for (const j of [-wide / 2, wide / 2]) { const q = (k) => [from[0] + way[0] * k * d + s[0] * j, from[1] + way[1] * k * d + s[1] * j]; kit.beam([...q(0), 0.85], [...q(n), low + 0.9], 0.12, 0.12, t); for (let k = 0; k <= n; k += 1) kit.post(q(k), z(k), z(k) + 0.88, 0.07, t); } });
  };
  flight([-5, -10.7], [-1, 0], 2);
  flight([19, -9.4], [0, -1], 2.2);
  kit.solid(l, -13, r, f);
});
