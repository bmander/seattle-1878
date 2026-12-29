// The foot of Yesler before the City Hall: the shops, sheds and lodging houses that stand in front of
// First Hill in photograph EP of about 1895, from Third South up to Fifth.
//
// Measured in EP, whose camera is solved in seattle/fits/fit_yesler_city_hall.py: the sides toward the camera,
// which are the west and the south, with their roofs, boards, windows, chimneys and pipes. Plans follow the
// Sanborn map of 1893, moved as the fit moves its blocks. The sides that look away, the colours and the shop
// fronts on Yesler are guesses.
import { register } from "./index.js";
import { door, opening, sides } from "./church-parts.js";

const tar = "tarroof/tar", gravel = "tarroof/weathered";
const brickOf = (kit, more) => kit.facade({ on: "brick", paint: "brick", trim: "sandstone", bays: 0, foot: "wall", ...more });
// A roof that falls evenly from one side to the other. z0 at the left, z1 at the right.
const slope = (kit, [l, f, r, b], z0, z1, skin) => kit.plane([[l, f, z0], [r, f, z1], [r, b, z1], [l, b, z0]], skin);
// A wall whose top follows such a roof, down to the floor or to `from`.
const under = (kit, a, b, ha, hb, skin, more) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), from = more?.from ?? 0;
  kit.wall(a, b, Math.min(ha, hb) - from, skin, { ...more, top: [[0, ha - from], [l, hb - from]] });
};
// A bar in the plane of a wall, given in metres from its left end and above the floor.
const bars = (kit, a, b, list, skin) => { const p = kit.onWall(a, b); for (const [x0, x1, y0, y1, out] of list) kit.bar(p, x0, x1, y0, y1, out, skin); };
const panel = (kit, a, b, x0, x1, y0, y1, out, skin) => { const p = kit.onWall(a, b); kit.plane([p(x0, y0, out), p(x1, y0, out), p(x1, y1, out), p(x0, y1, out)], skin); };
const write = (kit, a, b, text, x0, x1, y, high, more) => { const p = kit.onWall(a, b), q = (x) => p(x, 0, 0).slice(0, 2); kit.letters(text, q(x0), q(x1), y, high, { ink: "white", font: 0, ...more }); };
// A window of two sashes in boards, x its middle.
const sash = (kit, a, b, x, y, w, h, more) => opening(kit, a, b, { x, y, w, h, trim: "white", ring: 0.11, bars: [1, 2], ...more });
// A stove pipe with its cap.
const pipe = (kit, at, z0, z1, r = 0.11, skin = "plain/iron") => { kit.cylinder(at, z0, z1, r, r, { sides: 8, skin }); kit.fine(() => kit.cylinder(at, z1 - 0.12, z1 + 0.06, r * 1.7, r * 1.7, { sides: 8, skin })); };

// 301 to 309 Yesler, the Tyee Saloon on the corner. u runs west along Yesler, v away from it. The roof reaches over
// the open corner on an iron column. The board over the arches of the west side and the four below it are read off EP.
register("ych-tyee", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, wall = brickOf(kit), stone = "plain/buff", dark = "plain/brown";
  const zw = 6.75, ze = 6.4, top = (u) => ze + ((u + W) / (2 * W)) * (zw - ze), c = 3.3;
  const shop = (on) => kit.facade({ on: "brick", paint: "brick", trim: "brown", bays: on, ground: "shop", foot: "wall", storeys: 1 });
  // The five shops step up with the street.
  const cuts = [-W, -10, -1.5, 3.5, 9.8, W - c], floors = [2.2, 1.6, 1.1, 0.6, 0];
  for (let i = 0; i < 5; i++) {
    const [a, b] = [[cuts[i], -D], [cuts[i + 1], -D]], f = floors[i];
    under(kit, a, b, top(cuts[i]), top(cuts[i + 1]), shop(Math.max(2, Math.round((cuts[i + 1] - cuts[i]) / 2.4))), { from: f, foot: f });
    if (f) kit.wall(a, b, f + 0.6, wall, { from: -0.6, foot: 0, relief: false });
    else kit.wall(a, b, 0.6, wall, { from: -0.6, foot: 0, relief: false });
  }
  // The corner is open below the roof, with the door across it.
  kit.wall([W - c, -D], [W, -D + c], top(W - c), kit.facade({ on: "boards", paint: "brown", trim: "buff", bays: 2, ground: "shop", storeys: 1 }), { foot: -0.6 });
  kit.plane([[W - c, -D, 0], [W, -D, 0], [W, -D + c, 0]], "deck/plank");
  kit.plane([[W - c, -D, 5.7], [W, -D + c, 5.7], [W, -D, 5.7]], "boards/brown");
  kit.post([W - 0.45, -D + 0.2], -0.9, 5.7, 0.24, "plain/iron");
  kit.fine(() => { for (const z of [-0.3, 5.3]) kit.box([W - 0.66, -D - 0.01, z], [W - 0.24, -D + 0.41, z + 0.3], "plain/iron", { under: true }); });
  const A = [W, -D + c], B = [W, D], x = (m) => m - c;
  kit.wall(A, B, zw, wall); kit.wall([W, D], [-W, D], ze, wall, { top: [[0, zw], [2 * W, ze]] });
  kit.wall([-W, D], [-W, -D], ze, brickOf(kit, { bays: 3, window: "brick", storeys: 1 }));
  slope(kit, [-W, -D - 0.55, W + 0.45, D], ze, zw, tar);
  // The dark cornice on the two streets.
  for (const [a, b] of [[[-W, -D], [W + 0.4, -D]], [[W, -D - 0.5], [W, D]]]) {
    const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), h = a[1] === b[1] ? [ze, zw] : [zw, zw], out = 0.5;
    const at = (s, z, o) => p(s ? l : 0, h[s] + z, o);
    kit.quad(at(0, -0.42, out), at(1, -0.42, out), at(1, 0.02, out), at(0, 0.02, out), dark);
    kit.quad(at(0, -0.95, 0.06), at(1, -0.95, 0.06), at(1, -0.42, out), at(0, -0.42, out), dark);
  }
  // Two piers with a sunk face, one at the end.
  for (const [l, r] of [[3.32, 4.36], [13.18, 13.72], [17.5, 18.1]]) {
    bars(kit, A, B, [[x(l), x(r), -0.4, 5.66, 0.12]], stone);
    kit.fine(() => { bars(kit, A, B, [[x(l) - 0.05, x(r) + 0.05, 5.3, 5.66, 0.2], [x(l) + 0.14, x(l) + 0.2, 0, 5.1, 0.16], [x(r) - 0.2, x(r) - 0.14, 0, 5.1, 0.16]], stone); });
  }
  bars(kit, A, B, [[x(4.4), x(13.1), 4.84, 5.68, 0.1]], "plain/white");
  panel(kit, A, B, x(4.48), x(13.02), 4.92, 5.6, 0.12, "plain/black");
  write(kit, A, B, "TYEE SALOON", x(4.75), x(12.8), 4.98, 0.56, { fill: 1, out: 0.13, board: "black" });
  for (const [m, w, y] of [[6.3, 0.95, 4.42], [8.78, 0.95, 4.42], [11.3, 0.95, 4.42], [14.85, 1.08, 4.66], [16.8, 1.08, 4.66]]) {
    opening(kit, A, B, { x: x(m), y: 0.9, w, h: y - 0.9, head: "segment", ring: 0, trim: "brown", bars: [1, 2] });
    kit.fine(() => kit.arch(A, B, { at: x(m), foot: 0.9, wide: w + 0.12, high: y - 0.86, thick: 0.13, out: 0.1, skin: "plain/buff", sides: 8, head: 1 }));
  }
  // Painted boards between the arches, each with a cap.
  for (const [l, r, y] of [[4.42, 5.74, 3.74], [6.76, 8.26, 3.74], [9.26, 10.76, 3.74], [11.78, 13.14, 3.74]]) {
    bars(kit, A, B, [[x(l), x(r), y, y + 0.17, 0.2]], stone);
    bars(kit, A, B, [[x(l), x(r), 1.0, y - 0.1, 0.07]], "plain/white");
    panel(kit, A, B, x(l) + 0.09, x(r) - 0.09, 1.09, y - 0.19, 0.08, "plain/black");
  }
  kit.fine(() => {
    write(kit, A, B, "FINE", x(7), x(8), 3.18, 0.28, { out: 0.1 });
    write(kit, A, B, "WHISKIES", x(6.88), x(8.14), 2.82, 0.28, { out: 0.1 });
    write(kit, A, B, "BRANDIES", x(6.88), x(8.14), 2.42, 0.3, { out: 0.1 });
    // Two lines painted aslant.
    const p = kit.onWall(A, B), aslant = (text, x0, y0, x1, y1, high) => {
      const n = text.length, l = Math.hypot(x1 - x0, y1 - y0), d = [(x1 - x0) / l, (y1 - y0) / l], s = l / n;
      for (let i = 0; i < n; i++) {
        const q = [x0 + d[0] * (i + 0.5) * s, y0 + d[1] * (i + 0.5) * s], f = (e) => p(q[0] + e * s * 0.5, 0, 0).slice(0, 2);
        kit.letters(text[i], f(-1), f(1), q[1] - high / 2, high, { ink: "white", out: 0.1 });
      }
    };
    aslant("SALOON", x(4.62), 1.75, x(5.5), 3.35, 0.32);
    aslant("CIGARS", x(9.45), 1.7, x(10.55), 3.0, 0.32);
    // Stubs of chimneys along the west edge, stove pipes, and the frame of a board at the north edge.
    for (const [u, v, h] of [[14.3, -7.4, 0.55], [15.6, -4.9, 0.42], [15.5, 4.5, 0.62], [15.9, 8.8, 0.7]]) kit.chimney([u, v], zw - 0.1, zw + h, { wide: 0.62, deep: 0.5 });
  });
  pipe(kit, [4.6, 8.7], 6.5, 9.05, 0.13); pipe(kit, [2.8, 8.95], 6.5, 10.9, 0.12, "plain/white");
  kit.fine(() => {
    const [u, v, z] = [0.35, -9.3, top(0.35)];
    kit.box([u - 0.05, v - 0.62, z + 0.5], [u + 0.05, v + 0.62, z + 2.35], "plain/weathered", { under: true });
    const o = Array.from({ length: 14 }, (_, i) => { const w = (i * Math.PI) / 7; return [u + 0.07, v + 0.36 * Math.cos(w), z + 1.5 + 0.55 * Math.sin(w)]; });
    kit.plane(o, "plain/black");
    for (const e of [-0.55, 0.55]) kit.beam([u, v + e, z], [u, v + e, z + 0.6], 0.09, 0.09, "timber/weathered");
    for (const e of [-0.32, 0.32]) kit.beam([u - 0.9, v + 0.2 + e, z], [u - 0.9, v + 0.2 + e, z + 2.75], 0.08, 0.08, "timber/plank");
    for (let i = 0; i < 6; i++) kit.beam([u - 0.9, v - 0.12, z + 0.4 + i * 0.42], [u - 0.9, v + 0.52, z + 0.4 + i * 0.42], 0.05, 0.05, "timber/plank");
    for (const e of [0, 0.5]) kit.beam([u - 0.9 - e, v + 0.3, z + 2.1 - e], [u - 1.9, v + 2.1, z + 0.05], 0.08, 0.08, "timber/plank");
    // The light patch in the roof.
    const patch = [[14.6, 8.6], [14.4, 5], [13.4, 4.6], [10.7, 5.5], [10.6, 6.9], [6.7, 7.9], [7.2, 8.9], [11, 9]];
    kit.plane(patch.map(([a, b]) => [a, b, top(a) + 0.03]), "canvas/canvas");
  });
});

// The low building south of the Tyee, seen from above: a gravel roof that falls to the back, with a coping
// along its east edge. No map covers it. Its street front and its south end are not in EP.
register("ych-gravel-roof", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, wall = brickOf(kit), zw = record.wall ?? 4.4, ze = zw - 2.4;
  kit.wall([-W, -D], [W, -D], zw + 0.5, kit.facade({ on: "brick", paint: "brick", trim: "brown", bays: 7, ground: "shop", storeys: 1, foot: "wall" }));
  under(kit, [W, -D], [W, D], zw, ze, wall); under(kit, [-W, D], [-W, -D], ze, zw, wall);
  kit.wall([W, D], [-W, D], ze + 0.55, wall);
  kit.plane([[-W, -D, zw], [W, -D, zw], [W, D, ze], [-W, D, ze]], "tarroof/tan");
  kit.box([-W, D - 0.35, ze - 0.05], [W, D, ze + 0.55], "brick/brick", { top: false });
  kit.box([-W, D - 0.42, ze + 0.55], [W, D + 0.06, ze + 0.68], "plain/white", { under: true });
  kit.fine(() => {
    // A sound timber laid across the coping, and refuse on the gravel.
    const z = (v) => zw - ((v + D) / (2 * D)) * 2.4;
    kit.beam([-2.1, 9.4, z(9.4) + 0.2], [-3.4, 14.6, ze + 0.95], 0.3, 0.3, "timber/plank");
    for (let i = 0; i < 26; i++) {
      const u = -W + 0.6 + kit.rand() * 9, v = -D + 9 + kit.rand() * (2 * D - 10), a = kit.rand() * 0.5 - 0.25, l = 0.5 + kit.rand() * 1.6;
      kit.beam([u, v, z(v) + 0.06], [u + l * Math.cos(a + 1.4), v + l * Math.sin(a), z(v + l * Math.sin(a)) + 0.06], 0.16, 0.06, kit.chance(0.5) ? "timber/plank" : "timber/weathered");
    }
  });
});

// 313 to 317 Yesler: a hardware and tin shop, a candy factory, a meat and fish market, in one row of brick under
// two flat roofs. The west side stands over the roof of the Tyee across the alley.
register("ych-hardware", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, wall = brickOf(kit), H = 6.45, m = -0.4, light = "plain/buff";
  const shop = kit.facade({ on: "brick", paint: "brick", trim: "brown", bays: 3, ground: "shop", storeys: 1, foot: "wall" });
  for (const [a, b] of [[-W, -3.7], [-3.7, m], [m, 7.7], [7.7, W]]) kit.wall([a, -D], [b, -D], H + 0.35, shop);
  const A = [W, -D], B = [W, D];
  kit.wall(A, B, H + 0.4, wall); kit.wall(B, [-W, D], H, wall); kit.wall([-W, D], [-W, -D], H - 0.2, wall);
  kit.flat([[m, -D], [W, -D], [W, D], [m, D]], H, "tarroof/tan"); kit.flat([[-W, -D], [m, -D], [m, D], [-W, D]], H - 0.55, tar);
  kit.quad([m, D, H - 0.55], [m, -D, H - 0.55], [m, -D, H], [m, D, H], "brick/brick");
  kit.parapet([[W, -D], [W, D]], H, 0.4, "brick/brick", { closed: false, cap: "brick", thick: 0.3 });
  kit.parapet([[m, -D], [W, -D]], H, 0.35, "brick/brick", { closed: false, thick: 0.3 });
  kit.box([-W, -D, H - 0.6], [-W + 0.3, D, H - 0.18], "brick/brick"); kit.box([-W - 0.05, -D, H - 0.18], [-W + 0.36, D, H - 0.08], "plain/white", { under: true });
  // The shop front that turns the corner: two light piers, the board, the sashes below it.
  bars(kit, A, B, [[0.05, 1.05, -0.3, 5.9, 0.1], [7.9, 8.66, -0.3, 5.9, 0.1]], light);
  bars(kit, A, B, [[0.05, 1.05, 5.98, 6.86, 0.08], [7.9, 8.66, 5.98, 6.86, 0.08], [1.05, 7.9, 6.0, 6.7, 0.03]], light);
  bars(kit, A, B, [[-0.1, 8.75, 5.62, 5.98, 0.34], [1.05, 7.9, 6.7, 6.86, 0.2]], "plain/brown");
  panel(kit, A, B, 1.05, 7.9, 4.12, 5.62, 0.05, "plain/black");
  write(kit, A, B, "HARDWARE", 1.6, 7.7, 4.72, 0.62, { fill: 1, out: 0.08, board: "black" });
  for (const x of [1.95, 3.1, 4.35, 5.35, 6.35, 7.3]) opening(kit, A, B, { x, y: 0.7, w: 0.95, h: 3.35, trim: "brown", ring: 0.08, bars: [1, 3], lit: 0.1 });
  kit.fine(() => bars(kit, A, B, [[0, 1.1, 5.0, 5.12, 0.16], [0, 1.1, 4.62, 4.72, 0.16], [7.85, 8.72, 5.0, 5.12, 0.16], [7.85, 8.72, 4.62, 4.72, 0.16]], light));
  for (const x of [10.27, 13.55, 16.92]) {
    opening(kit, A, B, { x, y: 3.62, w: 1.75, h: 1.12, head: "segment", ring: 0, trim: "brown", bars: [2, 1], sill: false, lit: 0 });
    kit.fine(() => bars(kit, A, B, [[x - 1.12, x + 1.12, 5.08, 5.24, 0.2], [x - 1.05, x + 1.05, 3.46, 3.6, 0.18]], light));
  }
  // Two flues that lean out of the wall between the windows.
  for (const x of [12.0, 15.2]) {
    const p = kit.onWall(A, B);
    kit.bar(p, x - 0.24, x + 0.24, 5.0, 7.2, 0.24, "brick/brick");
    kit.fine(() => kit.bar(p, x - 0.42, x + 0.42, 6.92, 7.3, 0.36, "brick/darkbrick"));
  }
  kit.chimney([7.9, -4.2], H - 0.05, H + 0.55, { wide: 0.8, deep: 0.4 });
  // White boards against the south wall.
  const [S] = [[W, D]], q = kit.onWall(S, [-W, D]);
  kit.bar(q, 1.2, 4.6, 2.6, 5.9, 0.1, "boards/white");
});

// The dwelling on the alley. Its gable looks west over the roofs. Below the attic there are two floors and a cellar on the slope,
// and a narrow wing with a lean roof holds the stair on the north side.
register("ych-alley-dwelling", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall ?? 7.6, rise = record.rise ?? 2.05;
  const wall = kit.facade({ on: "clapboard", paint: "brown", trim: "white", bays: 0, corners: true, storeys: 2, foot: "boards" });
  const side = kit.facade({ on: "clapboard", paint: "brown", trim: "white", bays: 2, corners: true, storeys: 2, foot: "boards" });
  const [F, R, B, L] = sides(-W, -D, W, D);
  kit.wall(...F, H, wall, { gable: rise }); kit.wall(...B, H, side, { gable: rise }); kit.wall(...R, H, side); kit.wall(...L, H, side);
  kit.gable([-W, -D, W, D], H, rise, { along: "v", over: 0.5, ends: [0.45, 0.45], skin: "tinroof/white", trim: "white" });
  for (const [x, y] of [[1.94, 6.28], [3.72, 6.36]]) sash(kit, ...F, x, y, 0.82, 1.35);
  for (const [x, y] of [[0.86, 3.25], [2.64, 3.72], [4.77, 3.7]]) sash(kit, ...F, x, y, x < 1 ? 1.02 : 0.78, x < 1 ? 2.15 : 1.75, { trim: "brown", sash: "white" });
  for (const x of [0.86, 2.64, 4.77]) sash(kit, ...F, x, 1.33, x < 1 ? 0.7 : 0.74, x < 1 ? 0.9 : 1.32);
  kit.fine(() => {
    // Two rain pipes and the boards between the floors.
    bars(kit, ...F, [[3.42, 3.52, 0.2, 6.2, 0.1], [2 * W - 0.35, 2 * W - 0.25, 0.2, 7.2, 0.1]], "plain/black");
    bars(kit, ...F, [[0, 2 * W, 2.95, 3.12, 0.06]], "plain/brown");
    door(kit, ...F, { x: 0.86, y: -2.3, w: 0.9, h: 2, trim: "brown", paint: "brown" });
  });
  kit.chimney([1.5, 0.4], H + 0.6, 10.25, { wide: 0.55, deep: 0.55 });
  const s = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0, foot: "boards" }), l = -W - 2.1;
  under(kit, [l, -D + 0.1], [-W, -D + 0.1], 7.2, 6.95, s); kit.wall([l, D - 2], [l, -D + 0.1], 7.2, s); under(kit, [-W, D - 2], [l, D - 2], 6.95, 7.2, s);
  slope(kit, [l - 0.15, -D - 0.1, -W, D - 1.8], 7.28, 7.0, "roof/shingle");
  kit.solid(l, -D + 0.1, -W, D - 2);
});
