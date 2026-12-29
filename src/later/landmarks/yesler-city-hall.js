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
register("ych-tyee", (kit, record, plan) => kit.at({ at: [0, 0], z: 0.8, turn: 0 }, () => {
  const W = plan.q.w / 2, D = plan.q.d / 2, wall = brickOf(kit), stone = "plain/buff", dark = "plain/brown";
  const zw = 6.75, ze = 6.4, top = (u) => ze + ((u + W) / (2 * W)) * (zw - ze), c = 3.3;
  const shop = (on) => kit.facade({ on: "brick", paint: "brick", trim: "brown", bays: on, ground: "shop", foot: "wall", storeys: 1 });
  // The five shops step up with the street.
  const cuts = [-W, -10, -1.5, 3.5, 9.8, W - c], floors = [1.5, 1.1, 0.6, 0.1, -0.8];
  for (let i = 0; i < 5; i++) {
    const [a, b] = [[cuts[i], -D], [cuts[i + 1], -D]], f = floors[i];
    under(kit, a, b, top(cuts[i]), top(cuts[i + 1]), shop(Math.max(2, Math.round((cuts[i + 1] - cuts[i]) / 2.4))), { from: f, foot: f });
    kit.wall(a, b, f + 1.9, wall, { from: -1.9, foot: 0, relief: false });
  }
  // The corner is open below the roof, with the door across it.
  kit.wall([W - c, -D], [W, -D + c], top(W - c) + 0.8, kit.facade({ on: "boards", paint: "brown", trim: "buff", bays: 2, ground: "shop", storeys: 1 }), { from: -0.8, foot: -0.8 });
  kit.plane([[W - c, -D, -0.8], [W, -D, -0.8], [W, -D + c, -0.8]], "deck/plank");
  for (const [a, b] of [[[W - c, -D], [W, -D]], [[W, -D], [W, -D + c]]]) kit.wall(a, b, 1.2, wall, { from: -2, foot: 0, relief: false });
  kit.plane([[W - c, -D, 5.7], [W, -D + c, 5.7], [W, -D, 5.7]], "boards/brown");
  kit.post([W - 0.45, -D + 0.2], -0.8, 5.7, 0.24, "plain/iron");
  kit.fine(() => { for (const z of [-0.8, 5.3]) kit.box([W - 0.66, -D - 0.01, z], [W - 0.24, -D + 0.41, z + 0.3], "plain/iron", { under: true }); });
  const A = [W, -D + c], B = [W, D], x = (m) => m - c;
  kit.wall(A, B, zw + 5.5, wall, { from: -5.5, foot: 0 }); kit.wall([W, D], [-W, D], ze + 5.5, wall, { from: -5.5, foot: 0, top: [[0, zw + 5.5], [2 * W, ze + 5.5]] });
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
    bars(kit, A, B, [[x(l), x(r), -1.6, 5.66, 0.12]], stone);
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
}));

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

// The shed in the hollow behind the hardware row, in EP between the row and the dwelling: a high open lean-to under a roof of loose
// boards that falls to the west, dark below, with a pale board on end and slats beside it. Its sides away from EP are guessed.
register("ych-plank-shed", (kit, record, plan) => {
  const W = plan.q.w / 2, D = plan.q.d / 2, H = record.wall, rise = record.rise;
  const wall = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0, foot: "boards" });
  const [F, R, B, L] = sides(-W, -D, W, D), z = (u) => H + rise * (W - u) / (2 * W);
  under(kit, ...F, H + rise, H, wall); kit.wall(...R, H, wall); under(kit, ...B, H, H + rise, wall); kit.wall(...L, H + rise, wall);
  slope(kit, [-W - 0.15, -D - 0.15, W + 0.25, D + 0.15], z(-W - 0.15), z(W + 0.25), "timber/weathered");
  kit.fine(() => {
    for (let i = 0; i < 9; i++) {
      const u = -W + 0.1 + (i * (2 * W + 0.1)) / 8, a = -D - 0.1 - 0.35 * kit.rand(), b = D + 0.75 * kit.rand() - 0.2;
      kit.beam([u, a, z(u) + 0.1], [u + 0.2 * (kit.rand() - 0.5), b, z(u) + 0.1], 0.24, 0.07, kit.chance(0.45) ? "timber/plank" : "timber/weathered");
    }
    // To the west the first bay is open, then the board on end, then slats.
    bars(kit, ...R, [[0.1, 1.4, 0, H - 0.35, 0.04]], "plain/black");
    bars(kit, ...R, [[1.45, 1.72, H - 1.75, H + 0.35, 0.12], [1.25, 1.45, H - 1.75, H - 0.4, 0.1]], "plain/white");
    for (const y of [0.55, 1.35, 2.2]) bars(kit, ...R, [[1.75, 2 * D - 0.4, H - y - 0.17, H - y, 0.08]], "timber/plank");
  });
});

// The wedge between Jefferson, Third and Yesler. Its shops are in EP, EQ and ER and on no map of their time; that of 1905 has
// the lines of the lot. u runs along Yesler, v into the lot. M gives a place in metres from the west tip along Yesler.
// The Hair Store at the west end: a false front to the west, an open shop with an awning under a plain wall, and the wall of
// posters with STAFFS OF LIFE that EQ shows from near by.
// Timber lies on Yesler before the row in EP, in two stacks and in loose sticks along the walk. It is gone in EQ of July 1899.
const timber = (kit) => {
  const o = (m, v) => [m - 8.85, v - 2.6], z = (m, v) => kit.ground(...o(m, v)), stick = (m0, v0, m1, v1, up, w, h, skin) => kit.beam([...o(m0, v0), z(m0, v0) + up], [...o(m1, v1), z(m1, v1) + up], w, h, skin);
  const stack = (m0, m1, v0, v1, rows, high) => {
    const n = Math.max(2, Math.round((v1 - v0) / 0.4)), w = (v1 - v0) / n;
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) {
      const a = m0 + kit.rand() * 0.7, b = m1 - kit.rand() * 1.6, v = v0 + (i + 0.5) * w;
      if (j < rows - 1 && i && i < n - 1) continue;
      stick(a, v, b, v, 0.2 + (j + 0.5) * high, w * 0.88, high * 0.86, j === rows - 1 || kit.chance(0.3) ? "timber/plank" : "timber/weathered");
    }
    for (const m of [m0 + 1.2, (m0 + m1) / 2, m1 - 2.2]) stick(m, v0, m, v1, 0.1, 0.2, 0.2, "timber/weathered");
  };
  stack(1.6, 12.6, -7.7, -5.1, 5, 0.28); stack(15.6, 24, -7.6, -5.4, 4, 0.25); stack(-9.2, 1.0, -6.4, -5.2, 2, 0.28);
  for (const [a, v, b, w, s] of [[-10.3, -7.2, -1.3, -6.9, 0], [-10.0, -6.8, 0.4, -6.5, 1], [-9.2, -6.3, 1.2, -6.1, 1], [2.6, -8.3, 13.4, -8.5, 0], [3.4, -8.8, 12.4, -9.0, 1], [5, -9.4, 14.5, -9.3, 0]]) stick(a, v, b, w, 0.14, 0.26, 0.14, s ? "timber/weathered" : "timber/plank");
};
register("ych-hair-store", (kit, record, plan) => {
  kit.during(1894.4, 1899, () => timber(kit));
  const W = plan.q.w / 2, D = plan.q.d / 2, M = (m) => m - 8.85, k = M(9.6), H = 5.5, T = 5.75;
  const grey = kit.facade({ on: "clapboard", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" }), pale = kit.facade({ on: "clapboard", paint: "buff", trim: "white", bays: 0, foot: "boards" });
  const dark = kit.facade({ on: "boards", paint: "black", trim: "brown", bays: 0, foot: "boards" }), shop = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 4, ground: "shop", storeys: 1, foot: "boards" });
  const F = [[-W, -D], [W, -D]];
  // Behind the open front the shop lies in the shade.
  kit.wall([-W, -D + 0.9], [k + 1.9, -D + 0.9], 3.2, shop); kit.wall([k + 1.9, -D + 0.9], [k + 1.9, -D], 3.2, dark, { foot: -0.4 });
  kit.wall([-W, -D], [k, -D], H - 3.2, grey, { from: 3.2, foot: 0 }); kit.wall([k, -D], [k + 1.9, -D], T - 3.2, pale, { from: 3.2, foot: 0 }); kit.wall([k + 1.9, -D], [W, -D], T, pale);
  kit.plane([[-W, -D, 3.2], [-W, -D + 0.9, 3.2], [k + 1.9, -D + 0.9, 3.2], [k + 1.9, -D, 3.2]], "boards/brown");
  kit.plane([[-W, -D, 0], [k + 1.9, -D, 0], [k + 1.9, -D + 0.9, 0], [-W, -D + 0.9, 0]], "deck/plank");
  kit.wall([W, -D], [W, D], T, grey); kit.wall([W, D], [-W, D], 4.6, grey);
  kit.plane([[-W, -D, H - 0.12], [W, -D, H - 0.12], [W, D, 4.55], [-W, D, 4.55]], tar);
  // The false front.
  const A = [-W, D], B = [-W, -D], p = kit.onWall(A, B), w = 2 * D;
  kit.wall(A, B, 6.5, dark); kit.wall([-W + 0.15, -D], [-W + 0.15, D], 2.2, dark, { from: 4.3, foot: 0 }); kit.box([-W, -D, 6.42], [-W + 0.16, D, 6.52], "plain/brown");
  write(kit, A, B, "HAIR", 0.35, 4.35, 4.72, 1.45, { out: 0.06, fill: 1 }); write(kit, A, B, "=STORE", 0.25, 5.0, 3.55, 1.0, { out: 0.06, fill: 1 });
  opening(kit, A, B, { x: 3.4, y: 0, w: 1.3, h: 2.3, trim: "brown", ring: 0.1, bars: [2, 2], sill: false }); door(kit, A, B, { x: 1.1, w: 0.9, h: 2.1, trim: "brown", paint: "brown" });
  kit.quad(p(0.25, 2.35, 0.9), p(3.5, 2.35, 0.9), p(3.5, 2.95, 0.05), p(0.25, 2.95, 0.05), "boards/weathered"); kit.quad(p(0.25, 2.93, 0.05), p(3.5, 2.93, 0.05), p(3.5, 2.33, 0.9), p(0.25, 2.33, 0.9), "boards/brown");
  kit.quad(p(1.4, 0.1, 1.1), p(4.2, 0.35, 1.1), p(4.2, 1.95, 0.35), p(1.4, 1.95, 0.35), "canvas/white"); kit.quad(p(4.2, 0.34, 1.1), p(1.4, 0.09, 1.1), p(1.4, 1.94, 0.35), p(4.2, 1.94, 0.35), "canvas/white");
  kit.fine(() => {
    const g = kit.ground(-W - 0.95, 1.2);
    for (const x of [0.75, 1.32]) for (let i = 0; i < 8; i++) { const z = Math.min(g, 0) + i * 0.3, q = p(x, 0, 0.98); kit.post(q.slice(0, 2), z, z + 0.3, 0.13, i % 2 ? "plain/black" : "plain/white"); }
  });
  // The awning over the walk, with its closed west end.
  const q = kit.onWall(...F), [l, r] = [W + M(5.2), W + M(9.6)], out = 2.2;
  kit.quad(q(l, 1.9, out), q(r, 1.9, out), q(r, 3.75, 0.05), q(l, 3.75, 0.05), "canvas/canvas"); kit.quad(q(r, 1.88, out), q(l, 1.88, out), q(l, 3.73, 0.05), q(r, 3.73, 0.05), "canvas/canvas");
  for (const x of [l, r]) for (const s of [0, 1]) { const t = [q(x, 1.9, out), q(x, 3.75, 0.05), q(x, 2.2, 0.05)]; kit.plane(s ? t : t.reverse(), "canvas/canvas"); }
  kit.fine(() => { for (const x of [0.12, 1.5]) kit.bar(q, x, x + 0.1, 0, 3.2, 0.06, "plain/white"); });
  // The wall of posters.
  const X = (m) => W + M(m), white = "plain/white", sheet = (a, b, y0, y1, skin = white, o = 0.05) => panel(kit, ...F, X(a), X(b), y0, y1, o, skin);
  sheet(9.65, 14.85, 4.55, 5.62); write(kit, ...F, "STAFFS OF LIFE", X(9.7), X(14.7), 4.7, 0.78, { ink: "black", out: 0.08, fill: 1 });
  kit.fine(() => {
    for (const [a, b, y0, y1] of [[11.75, 12.55, 0.9, 2.75], [12.62, 13.2, 0.9, 2.7], [13.26, 13.76, 0.9, 2.66], [13.82, 14.7, 1.55, 2.6], [11.8, 13.2, 3.2, 4.3]]) { sheet(a, b, y0, y1); if (b - a < 0.85 && y1 > 2.6) for (const y of [1.0, 1.95]) sheet(a + 0.07, b - 0.07, y, y + 0.72, "plain/tan", 0.06); }
    write(kit, ...F, "IMPERIAL", X(12), X(13.1), 3.3, 0.3, { ink: "black", out: 0.07 });
    for (const x of [13.98, 14.4]) write(kit, ...F, "ALASKA", X(x - 0.12), X(x + 0.26), 2.25, 0.14, { ink: "black", out: 0.07 });
    // Two painted loaves with faces.
    for (const [m, y] of [[10.6, 3.75], [14.05, 3.55]]) for (const [h, w0, o] of [[0.62, 0.55, 0.05]]) { const c = Array.from({ length: 10 }, (_, i) => q(X(m) + w0 * Math.cos((i * Math.PI) / 5), y + h * 0.6 * Math.sin((i * Math.PI) / 5), o)); kit.plane(c, "plain/cream"); }
  });
});

// Crawford & Hannon on the corner of Third. The front on Yesler and the one across the corner are alike: a door under the name between two
// windows, and a heavy cornice. They stand on a boarded terrace at the height of Third, with a cigar sign along Yesler. A narrow shop leans on them.
register("ych-crawford-hannon", (kit) => {
  const o = ([m, v]) => [m - 19.9, v - 6.2], A = o([14.9, 0]), K = o([16.9, 0]), B = o([21.6, 0]), C = o([24.92, 4.34]), N = o([19.53, 12.3]), Z = o([14.9, 9.3]);
  const wood = kit.facade({ on: "clapboard", paint: "tan", trim: "brown", bays: 0, foot: "boards" }), plain = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0, foot: "boards" }), H = 4.35, low = 3.45, t = "plain/brown";
  kit.wall(A, K, low, plain); kit.wall(K, B, H, wood); kit.wall(B, C, H, wood); kit.wall(C, N, H, plain); kit.wall(N, Z, 3.6, plain); kit.wall(Z, A, low, plain); kit.wall(K, [K[0], K[1] + 6], H - low, plain, { from: low, foot: 0 });
  kit.flat([A, K, B, C, N, Z], 3.3, tar);
  for (const [a, b] of [[B, K], [C, B], [N, C]]) kit.wall(a, b, H - 3.2, plain, { from: 3.2, foot: 0 });
  for (const [a, b] of [[K, B], [B, C]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), m = l / 2, s = l / 4.7;
    for (const [y0, y1, d] of [[3.98, 4.4, 0.34], [3.82, 3.98, 0.24], [3.42, 3.56, 0.22]]) kit.bar(p, -0.05, l + 0.05, y0, y1, d, t);
    kit.fine(() => { for (let i = 0; i <= 11; i++) kit.bar(p, 0.05 + (i * (l - 0.25)) / 11, 0.2 + (i * (l - 0.25)) / 11, 3.56, 3.82, 0.17, t); });
    for (const x of [0.02, l - 0.36]) kit.bar(p, x, x + 0.34, 0, 3.42, 0.08, t);
    for (const e of [-1, 1]) {
      const x = m + e * 1.38 * s;
      opening(kit, a, b, { x, y: 0.95, w: 0.82 * s, h: 1.9, trim: "brown", sash: "white", ring: 0.09, bars: [1, 2], lit: 0.1 });
      kit.fine(() => {
        // Small panes in the upper sash, and a lattice over it.
        for (let i = 1; i < 6; i++) kit.bar(p, x + (i / 6 - 0.5) * 0.82 * s - 0.012, x + (i / 6 - 0.5) * 0.82 * s + 0.012, 1.9, 2.85, 0.07, "plain/white");
        for (let i = 1; i < 6; i++) kit.bar(p, x - 0.41 * s, x + 0.41 * s, 1.9 + i * 0.158 - 0.012, 1.9 + i * 0.158 + 0.012, 0.07, "plain/white");
        panel(kit, a, b, x - 0.41 * s, x + 0.41 * s, 2.98, 3.38, 0.04, "plain/buff");
        kit.screen(p(x - 0.41 * s, 2.98, 0.07), p(x + 0.41 * s, 2.98, 0.07), 0.4, "lattice", "brown");
      });
    }
    panel(kit, a, b, m - 0.92 * s, m + 0.92 * s, 2.62, 3.4, 0.05, "plain/buff");
    write(kit, a, b, "CRAWFORD", m - 0.75 * s, m + 0.75 * s, 3.12, 0.22, { ink: "brown", out: 0.07 }); write(kit, a, b, "&", m - 0.2, m + 0.2, 2.95, 0.17, { ink: "brown", out: 0.07 }); write(kit, a, b, "HANNON", m - 0.62 * s, m + 0.62 * s, 2.7, 0.22, { ink: "brown", out: 0.07 });
    door(kit, a, b, { x: m, w: 1.0, h: 2.35, light: 0.4, trim: "brown", paint: "brown" });
  }
  // The narrow shop: painted lines over a window, and small panes with bills below.
  opening(kit, A, K, { x: 0.78, y: 1.05, w: 1.2, h: 1.02, trim: "brown", ring: 0.08, bars: [3, 1], lit: 0.1 });
  kit.fine(() => { for (const [x, w] of [[0.45, 0.5], [1.05, 0.5]]) panel(kit, A, K, x - w / 2, x + w / 2, 0.42, 0.85, 0.05, "plain/white"); for (const y of [2.95, 2.62, 2.3]) panel(kit, A, K, 0.25, 1.65, y, y + 0.1, 0.05, "plain/buff"); });
  // The terrace on the corner, and the sign along the walk.
  const S = o([27.2, 0]), deck = kit.facade({ on: "boards", paint: "brown", trim: "brown", bays: 0, foot: "boards" });
  kit.plane([[...B, 0], [...S, 0], [...C, 0]], "deck/plank"); kit.solid(B[0], B[1], C[0], C[1] - 1.5);
  const g = -2.4; kit.wall(B, S, -g, deck, { from: g, foot: 0, relief: false }); kit.wall(S, C, -g, deck, { from: g, foot: 0, relief: false });
  const a = o([15.6, 0]), b = o([26.8, 0]);
  bars(kit, a, b, [[0, 11.2, -1.5, -0.08, 0.1]], "plain/brown"); panel(kit, a, b, 0.06, 11.14, -1.44, -0.14, 0.11, "plain/black");
  write(kit, a, b, "Sandow=5c Cigar", 0.3, 10.9, -1.25, 0.95, { out: 0.13, fill: 1 });
});
