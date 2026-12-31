// What George Moore's panorama of 1872 shows from his house above Pike Street: the yard with
// its shed and privy, the cottage and the barn on Pike, the shed on Second Street, the fences
// between them, and what lay on Yesler's wharf.
//
// BO, BP, X and AR were taken within a metre of each other. So they give the direction of a
// thing to a few centimetres in the yard, and its distance only from the ground it stands on
// or from the size of a door or a board. docs/research/moore-panorama-1872.md has the numbers.
// Places are written in metres of the scene, x, y and height, and turned into the frame of the
// record by placed(). What the camera could not see is plain wall.
import { register } from "./index.js";
import { door, sash, wood } from "./commercial-1865.js";
import { hall, onDeck } from "./works-parts.js";

const PICKET = ["timber/weathered", "timber/weathered", "timber/grey"];
const OLD = "boards/weathered", PALE = "boards/grey", DARK = "plain/black";
// From the scene to the frame of a record that is not turned or turned by half.
function placed(record, plan) {
  const { x, y, c, s } = plan.q, z = record.floor;
  return (a, b, h) => {
    const p = [(a - x) * c + (b - y) * s, (b - y) * c - (a - x) * s];
    return h === undefined ? p : [...p, h - z];
  };
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// Both sides of a thin sheet, as of boards nailed side by side.
function sheet(kit, a, b, c, d, skin) {
  kit.quad(a, b, c, d, skin);
  kit.quad(b, a, d, c, skin);
}
// Boards side by side from the line a b to the line d c, each as wide as `wide`, with dark gaps.
function boarded(kit, a, b, c, d, { wide = 0.25, gap = 0.02, skins = [OLD], ragged = 0, thick = 0.03 } = {}) {
  const n = Math.max(1, Math.round(Math.hypot(...b.map((v, i) => v - a[i])) / wide)), g = gap / wide / 2;
  for (let i = 0; i < n; i++) {
    const [s, t] = [(i + g) / n, (i + 1 - g) / n], end = ragged * (kit.rand() - 0.5);
    const p = mix(a, b, s), q = mix(a, b, t), r = mix(d, c, t), o = mix(d, c, s);
    const far = (from, to) => { const l = Math.hypot(...to.map((v, k) => v - from[k])); return mix(from, to, 1 + end / l); };
    const skin = skins[Math.floor(kit.rand() * skins.length)], up = (v) => [v[0], v[1], v[2] + thick];
    sheet(kit, up(p), up(q), up(far(q, r)), up(far(p, o)), skin);
  }
}
// Pickets of the yard nailed to the far side of two rails. rows gives the line and the heights
// of the two rails and of the tops, as [x, y, low rail, top rail, tops].
function yardFence(kit, at, rows, { out, every = 0.16, wide = 0.1, posts = [] }) {
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1], rows[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    for (const k of [2, 3]) kit.beam(at(p[0], p[1], p[k]), at(q[0], q[1], q[k]), 0.05, 0.1, "plain/canvas", { ends: false });
    const n = Math.round(l / every), way = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
    for (let j = 0; j < n; j++) {
      const r = mix(p, q, (j + 0.5) / n), h = 0.05 * (kit.rand() - 0.5), foot = r[2] - 0.12 + 0.06 * kit.rand();
      const [a, b] = [-1, 1].map((s) => [r[0] + out[0] + (s * way[0] * wide) / 2, r[1] + out[1] + (s * way[1] * wide) / 2]);
      sheet(kit, at(...a, foot), at(...b, foot), at(...b, r[4] + h), at(...a, r[4] + h), kit.pick(PICKET));
    }
  }
  for (const [x, y, low, high, thick = 0.2] of posts) kit.cylinder(at(x, y), low - floorOf(at), high - floorOf(at), thick / 2, thick / 2.3, { sides: 7, skin: "timber/weathered" });
}
// The height of the floor of a record, from its placed().
const floorOf = (at) => -at(0, 0, 0)[2];
// A fence that follows the ground, seen from afar: one face with the pickets cut out of it, and its rail.
function farFence(kit, at, line, { high = 1.4, pattern = "pickets", skin = "weathered", rail = 0.75, cap = false, step = 4, posts = 0 } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = 0; k < n; k++) {
      const a = at(...mix(p, q, k / n)), b = at(...mix(p, q, (k + 1) / n)), g = [kit.ground(...a), kit.ground(...b)];
      const up = (h) => [[...a, g[0] + h], [...b, g[1] + h]], foot = up(0.06), top = up(high);
      if (pattern === "boards") sheet(kit, foot[0], foot[1], top[1], top[0], "boards/" + skin);
      else if (pattern === "pickets") for (let j = 0, m = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2); j < m; j++) {
        const f = (t) => mix(foot[0], foot[1], t), h = (t) => mix(top[0], top[1], t), s = j / m, t = (j + 0.55) / m;
        sheet(kit, f(s), f(t), h(t), h(s), "plain/" + skin);
      }
      for (const h of pattern === "rails" ? [0.45, 0.8, high] : [rail]) kit.beam(...up(h), 0.05, 0.11, "plain/" + skin, { ends: false });
      if (cap) kit.beam(...up(high + 0.03), 0.24, 0.05, "plain/canvas", { ends: false });
      if (posts || pattern === "rails") kit.post(a, g[0] - 0.3, g[0] + (posts || high + 0.1), 0.13, "boards/" + skin);
    }
  }
}

// The burnt stump down the slope, split into three shells. BP and X have its outline against the
// gardens. Each row is a height with the east and the west edge, and the depth is a guess.
const STUMP = [
  [[-14.9, -228.1, -229.15], [-9.93, -228.39, -229.05], [-7.9, -228.56, -228.95], [-7.0, -228.6, -229.15], [-6.1, -228.74, -229.25]],
  [[-14.9, -228.95, -229.65], [-9.93, -229.01, -229.52], [-7.48, -229.2, -229.65], [-6.36, -229.32, -229.72], [-5.8, -229.5, -229.74], [-5.02, -229.56, -229.75]],
  [[-14.9, -229.5, -230.95], [-9.93, -229.57, -230.62], [-7.48, -229.74, -230.6], [-6.41, -229.8, -230.64], [-6.18, -229.8, -230.3], [-5.36, -229.8, -230.02], [-4.78, -229.8, -229.95]],
];
function burntStump(kit, at) {
  for (const rows of STUMP) {
    const ring = ([z, a, b]) => Array.from({ length: 8 }, (_, i) => { const t = (i * Math.PI) / 4; return at((a + b) / 2 + (Math.cos(t) * (b - a)) / 2, 361 + Math.sin(t) * (0.12 + 0.4 * Math.abs(b - a)), z); });
    for (let k = 1; k < rows.length; k++) {
      const p = ring(rows[k - 1]), q = ring(rows[k]);
      for (let i = 0; i < 8; i++) sheet(kit, p[i], p[(i + 1) % 8], q[(i + 1) % 8], q[i], "timber/tar");
    }
  }
  const p = at(-229.5, 361);
  kit.solid(p[0] - 1.2, p[1] - 0.6, p[0] + 1.2, p[1] + 0.6);
}

// The shed in the yard. BP and X show the whole roof of long shakes in thirteen courses, a dark
// open front with boards as high as a man's chest, and a closed end of pale boards. The front
// looks at the house, so u goes west here.
register("moore-shed-1872", (kit, record, plan) => {
  const at = placed(record, plan), [L, R] = [-1.69, 1.69], ridge = -5.2 - record.floor, front = -2.68, back = 2.5, eave = ridge - 1.1, rear = ridge - 1.05;
  const y0 = front + 0.22, y1 = back - 0.2, low = eave + 0.02, h = ridge - 0.1, g = Math.min(kit.ground(0, y0), kit.ground(R, y0)) - 0.3, deep = Math.min(kit.ground(0, y1), g) - 0.2;
  sheet(kit, [L + 0.12, y1, deep], [R - 0.12, y1, deep], [R - 0.12, y1, rear], [L + 0.12, y1, rear], OLD);
  for (const u of [L + 0.12, R - 0.12]) {
    const side = [[u, y0, deep], [u, y1, deep], [u, y1, rear], [u, 0, h], [u, y0, low]];
    kit.plane(side, OLD);
    kit.plane(side.toReversed(), OLD);
  }
  // Thirteen courses on the side of the yard, laid over each other.
  const pitch = (k) => [front - 0.05 + ((0 - front) * k) / 13, eave + ((ridge - eave) * k) / 13];
  for (let k = 0; k < 13; k++) {
    const [a, p] = pitch(k), [b, q] = pitch(k + 1.1);
    kit.quad([L, a, p + 0.022], [R, a, p + 0.022], [R, b, q + 0.004], [L, b, q + 0.004], "plain/canvas");
    kit.quad([L, a, p - 0.02], [R, a, p - 0.02], [R, a, p + 0.022], [L, a, p + 0.022], DARK);
  }
  kit.plane([[R, back, rear], [L, back, rear], [L, -0.02, ridge], [R, -0.02, ridge]], PALE);
  sheet(kit, [L, front, eave - 0.03], [R, front, eave - 0.03], [R, 0, ridge - 0.04], [L, 0, ridge - 0.04], DARK);
  sheet(kit, [L, 0, ridge - 0.04], [R, 0, ridge - 0.04], [R, back, rear - 0.04], [L, back, rear - 0.04], DARK);
  burntStump(kit, at);
  // Nothing can be seen inside. A dark face stands behind the opening.
  sheet(kit, [L + 0.14, y0 + 0.4, g], [R - 0.14, y0 + 0.4, g], [R - 0.14, y0 + 0.4, low + 0.1], [L + 0.14, y0 + 0.4, low + 0.1], DARK);
  // The closed strip of pale boards is at the west end.
  kit.box([R - 0.45, y0 - 0.02, g], [R - 0.12, y0 + 0.03, low], "boards/canvas");
  kit.box([L + 0.1, y0 - 0.02, g], [L + 0.22, y0 + 0.08, low], "timber/weathered");
  kit.post([R - 0.5, y0 + 0.1], g, low, 0.1, "timber/weathered");
  kit.solid(L, y0, R, y1);
  kit.fine(() => {
    // Boards half as high as the opening, with a way in between them.
    const u = (x) => at(x, 405)[0], top = -7.05 - record.floor;
    for (const [from, to, seed] of [[L + 0.22, u(-243.9), 0.12], [u(-244.5), R - 0.46, 0.15]]) boarded(kit, [from, y0, g], [to, y0, g], [to, y0, top], [from, y0, top], { wide: 0.19, gap: 0.028, skins: ["timber/weathered", OLD, "timber/plank"], ragged: seed, thick: 0 });
    // Joints of the shakes, which run crooked.
    for (let k = 0; k < 13; k++) for (let i = 0; i < 9; i++) {
      const o = L + 0.2 + 0.37 * i + 0.25 * kit.rand(), [a, p] = pitch(k), [b, q] = pitch(k + 0.97);
      kit.quad([o, a, p + 0.026], [o + 0.014, a, p + 0.026], [o + 0.014, b, q + 0.012], [o, b, q + 0.012], "plain/weathered");
    }
  });
});

// The privy against the west end of the shed: five wide boards for a roof, and no door in its opening.
register("moore-privy-1872", (kit, record, plan) => {
  const at = placed(record, plan), z = (h) => h - record.floor, f = 404.6, b = 403.15, l = -245.75, r = -247.26;
  const g = Math.min(kit.ground(0, 0), kit.ground(...at(-246.5, f))) - 0.25, high = z(-6.36), top = z(-5.93);
  const [p, q, s, t] = [at(l, f), at(r, f), at(r, b), at(l, b)], up = (v, h) => [...v, h];
  sheet(kit, up(q, g), up(s, g), up(s, top), up(q, high), OLD);
  sheet(kit, up(s, g), up(t, g), up(t, top), up(s, top), OLD);
  sheet(kit, up(t, g), up(p, g), up(p, high), up(t, top), OLD);
  const u = (x) => [...at(x, f)], [m, n] = [u(-246.1), u(-246.56)];
  boarded(kit, up(p, g), up(m, g), up(m, high), up(p, high), { wide: 0.17, gap: 0.01, skins: [OLD, PALE], thick: 0 });
  boarded(kit, up(n, g), up(q, g), up(q, high), up(n, high), { wide: 0.23, gap: 0.01, skins: [OLD, PALE], thick: 0 });
  const back = (v) => [v[0], v[1] + 0.18];
  sheet(kit, up(back(m), g), up(back(n), g), up(back(n), high), up(back(m), high), DARK);
  kit.box([Math.min(m[0], n[0]), m[1] + 0.02, high - 0.1], [Math.max(m[0], n[0]), m[1] + 0.06, high], OLD);
  boarded(kit, at(l, f + 0.24, -6.3), at(r + 0.02, f + 0.24, -6.27), at(r + 0.02, b - 0.08, -5.84), at(l, b - 0.08, -5.86), { wide: 0.3, gap: 0.022, skins: ["boards/canvas"], ragged: 0.05 });
  kit.beam(at(l, b - 0.02, -5.8), at(r, b - 0.02, -5.78), 0.08, 0.05, PALE);
  yard(kit, record, plan);
});

// The fence of the yard. Tops, rails and ground are read off BO, BP, X and AR on the lines y 403.2
// and x -254.15. The pole that BO and AR have before the bay stands behind it.
function yard(kit, record, plan) {
  const at = placed(record, plan), S = 403.2, W = -254.15;
  const south = [[W, S, -7.39, -6.45, -6.24], [-251.8, S, -7.63, -6.68, -6.4], [-249.3, S, -7.81, -6.86, -6.65], [-247.25, S, -7.86, -6.95, -6.73]];
  const east = [[-240.5, S, -8.35, -7.41, -7.26], [-238.1, S, -8.52, -7.6, -7.41], [-235.9, S, -8.71, -7.81, -7.59], [-233.5, S, -8.92, -8.02, -7.79], [-230.5, S, -9.2, -8.31, -8.09], [-226.5, S, -9.55, -8.66, -8.44]];
  const west = [[W, S, -7.39, -6.46, -6.27], [W, 406.2, -7.03, -6.09, -5.91], [W, 409.9, -6.53, -5.59, -5.43], [W, 414.5, -6.1, -5.16, -5.0]];
  const post = (x, y, top, thick) => [x, y, top - 1.9, top, thick];
  yardFence(kit, at, south, { out: [0, -0.06], posts: [post(W, S + 0.08, -6.3, 0.17), post(-251.81, S + 0.12, -6.62, 0.2), post(-249.28, S + 0.12, -6.83, 0.24)] });
  yardFence(kit, at, east, { out: [0, -0.06], posts: [post(-238.3, S + 0.1, -7.5, 0.2), post(-236.3, S + 0.1, -7.85, 0.2), post(-234.1, S + 0.1, -7.9, 0.26), post(-231.7, S + 0.1, -7.95, 0.24), post(-228.4, S + 0.1, -8.4, 0.2)] });
  yardFence(kit, at, west, { out: [-0.06, 0], every: 0.15, wide: 0.1, posts: [post(W + 0.1, 406.33, -6.05, 0.18), post(W + 0.1, 407.27, -5.88, 0.18), post(W + 0.1, 410.6, -5.45, 0.2)] });
  // The brace between two posts, perhaps of a gate, and loose boards against the rail.
  kit.beam(at(W + 0.08, 406.4, -6.15), at(W + 0.08, 407.2, -7.0), 0.04, 0.09, "boards/canvas");
  for (const [a, b, c, d] of [[404.7, -7.35, 405.9, -6.75], [404.75, -7.25, 405.95, -6.95]]) kit.beam(at(W + 0.25, a, d), at(W + 0.35, c, b), 0.05, 0.14, PALE);
  for (const [a, b] of [[at(W, S), at(-247.25, S)], [at(-240.5, S), at(-226.5, S)], [at(W, S), at(W, 414.5)]]) kit.solid(Math.min(a[0], b[0]) - 0.1, Math.min(a[1], b[1]) - 0.1, Math.max(a[0], b[0]) + 0.1, Math.max(a[1], b[1]) + 0.1);
  const p = at(-258.5, 390);
  kit.cylinder(p, kit.ground(...p) - 0.6, -2.5 - record.floor, 0.1, 0.085, { sides: 8, skin: "timber/pile" });
  // An older line of pickets half way down to Pike, close set, over the fence of the yard in BO and BP.
  farFence(kit, at, [[-227.7, 378.3], [-231.5, 379.3], [-240, 377], [-253.4, 376]], { high: 1.05, step: 2.5 });
  // Another line comes down the slope in the east. X has its end.
  farFence(kit, at, [[-204.8, 387], [-206.6, 371.4]], { high: 1.2, step: 2.5 });
}

// The cottage on Pike as BP and BO have it, before the shingled lean-to that W shows. The boards on
// its west half hang from the eave and do not reach the ground.
register("pike-cottage-1872", (kit, record, plan) => {
  const at = placed(record, plan), P = (x, y, z) => at(x, y, z), n = 351.0, s = 345.4, e = -248.1, w = -256.4, eave = -13.1, top = -12.05, m = 348.2, hip = -250.15;
  const wall = wood(kit, "weathered", { corners: false }), h = eave - record.floor - 0.05, a = at(e, n), b = at(-251.75, n), c = at(-251.75, m + 0.6), d = at(w, m + 0.6), f = at(w, s), g = at(e, s);
  // Walls go round with the outside to the right of the way.
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, f], [f, g], [g, a]]) kit.wall(p, q, h, wall);
  const [E, W, N, S] = [e + 0.22, w - 0.28, n + 0.3, s - 0.3], skin = "roof/weathered";
  kit.plane([P(E, N, eave), P(W, N, eave - 0.1), P(W, m, top - 0.1), P(hip, m, top + 0.12)].reverse(), skin);
  kit.plane([P(E, N, eave), P(W, N, eave - 0.1), P(W, m, top - 0.1), P(hip, m, top + 0.12)], skin);
  sheet(kit, P(E, S, eave), P(W, S, eave - 0.1), P(W, m, top - 0.1), P(hip, m, top + 0.12), skin);
  for (const o of [[P(E, N, eave), P(E, S, eave), P(hip, m, top + 0.12)]]) kit.plane(o, skin), kit.plane(o.toReversed(), skin);
  sheet(kit, P(W + 0.28, n, eave - 0.1), P(W + 0.28, s, eave - 0.1), P(W + 0.28, m, top - 0.12), P(W + 0.28, m, top - 0.12), OLD);
  kit.beam(P(E, N, eave - 0.07), P(W, N, eave - 0.17), 0.05, 0.12, "plain/brown");
  // The boards under the eave, fourteen of them, longer toward the west end.
  boarded(kit, P(-252.0, n + 0.12, eave - 0.06), P(-255.2, n + 0.12, eave - 0.1), P(-255.2, n + 0.12, -15.15), P(-252.0, n + 0.12, -15.05), { wide: 0.31, gap: 0.05, skins: [PALE, PALE, OLD], ragged: 0.12, thick: 0 });
  boarded(kit, P(-255.2, n + 0.12, eave - 0.1), P(-256.4, n + 0.12, eave - 0.1), P(-256.4, n + 0.12, -15.75), P(-255.2, n + 0.12, -15.25), { wide: 0.3, gap: 0.05, skins: [PALE], ragged: 0.25, thick: 0 });
  for (const x of [-252.0, -256.35]) kit.post(at(x, n), kit.ground(...at(x, n)) - 0.2, h, 0.12, "timber/weathered");
  const flue = at(-250.5, 349.4), z = -record.floor;
  kit.box([flue[0] - 0.19, flue[1] - 0.19, -13.2 + z], [flue[0] + 0.19, flue[1] + 0.19, -11.98 + z], "brick/darkbrick");
  kit.box([flue[0] - 0.24, flue[1] - 0.24, -11.98 + z], [flue[0] + 0.24, flue[1] + 0.24, -11.86 + z], DARK);
  kit.fine(() => {
    const p = kit.onWall(a, b), at0 = (x) => Math.abs(x - e);
    sash(kit, p, at0(-250.72), at0(-251.55), -15.05 + z, -13.5 + z, { up: 4 });
    // The dark patch beside the flue, where shingles are gone.
    const q = (x, t) => P(x, n + 0.3 - (n + 0.3 - m) * t, eave + (top - eave) * t + 0.04);
    sheet(kit, q(-249.45, 0.28), q(-250.4, 0.12), q(-250.4, 0.3), q(-249.6, 0.45), "roof/shingle");
  });
  // Tall pickets along the south side of Pike with the garden behind them, and a lower line before them.
  farFence(kit, at, [[-221.5, 305.2], [-246.5, 306], [-262, 305.4], [-277.5, 303.2]], { high: 1.6, step: 5, rail: 1.2 });
  farFence(kit, at, [[-222, 317], [-240, 316.6], [-257, 317.4], [-275, 316.6]], { high: 1.0, step: 5 });
});

// The barn of upright boards at Front and Pike, with a lean-to under a roof of new boards. The door
// in its east end stands open. South and west side are guesses.
register("pike-barn-1872", (kit, record, plan) => {
  const at = placed(record, plan), z = -record.floor, n = 338, s = 331.4, e = -285.85, w = -293.75, eave = -14.4 + z, rise = 1.32, wall = wood(kit, "weathered", { on: "boards", corners: false });
  const [a, b, c, d] = [at(e, n), at(w, n), at(w, s), at(e, s)];
  kit.wall(a, b, eave, wall);
  kit.wall(b, c, eave, wall, { gable: rise });
  kit.wall(c, d, eave, wall);
  kit.wall(d, a, eave, wall, { gable: rise });
  kit.gable([Math.min(a[0], b[0]), Math.min(a[1], c[1]), Math.max(a[0], b[0]), Math.max(a[1], c[1])], eave, rise, { along: "u", over: 0.25, ends: [0.15, 0.15], skin: "roof/grey", trim: "weathered" });
  // The lean-to: its roof falls to the north, and its east end is open.
  const g = kit.ground(...at(-287.5, 340)) - 0.3, P = (x, y, h) => [...at(x, y), h + z], f = 339.75, l = -286.1, r = -288.75;
  boarded(kit, P(l + 0.12, f + 0.2, -15.95), P(r - 0.12, f + 0.2, -15.95), P(r - 0.12, n, -15.4), P(l + 0.12, n, -15.4), { wide: 0.27, gap: 0.03, skins: ["boards/canvas", "boards/canvas", PALE], ragged: 0.08 });
  const [p, q, t] = [at(l, f), at(r, f), at(r, n)], u = (v, h) => [...v, h];
  sheet(kit, u(p, g), u(q, g), u(q, -15.95 + z), u(p, -15.95 + z), OLD);
  sheet(kit, u(q, g), u(t, g), u(t, -15.4 + z), u(q, -15.95 + z), OLD);
  {
    // The doorway with one white leaf swung back, and the dark beside the lean-to.
    const v = (y, h, o = 0.05) => [...at(e + o, y), h + z];
    sheet(kit, v(336.35, -18.05), v(337.45, -18.05), v(337.45, -15.45), v(336.35, -15.45), DARK);
    for (const y of [336.3, 337.5]) kit.beam(v(y, -18.0, 0.08), v(y, -15.35, 0.08), 0.1, 0.12, "plain/white");
    sheet(kit, v(336.4, -16.3, 0.1), v(337.4, -16.3, 0.1), v(337.4, -15.45, 0.1), v(336.4, -15.45, 0.1), "plain/canvas");
  }
  const pipe = at(-293.05, 335.6);
  kit.cylinder(pipe, -14.0 + z, -13.1 + z, 0.13, 0.13, { sides: 7, skin: "plain/iron" });
  // Two fences run on to the west along Pike. The far one is of boards.
  farFence(kit, at, [[-277.5, 303.2], [-288, 303.6], [-303, 303]], { high: 1.7, pattern: "boards", step: 5 });
  farFence(kit, at, [[-279, 316.5], [-287, 318], [-287, 331.2]], { high: 1.4, step: 4 });
  // Along Front the boards have a pale cap. They bend with the brow of the bluff.
  farFence(kit, at, [[-296, 214], [-303, 219], [-306, 226], [-306.5, 246], [-305.5, 265], [-304.5, 284], [-303, 303]], { high: 1.3, pattern: "boards", cap: true, step: 4, posts: 1.35 });
  // Pickets across the gardens between Union and Pike.
  farFence(kit, at, [[-262.5, 277], [-273, 278], [-280, 274], [-288, 266], [-296, 259]], { high: 1.05, step: 4 });
});

// The open shed on Second at Union, two floors high, with a cover of boards over the ground floor.
// BP and BO have its north side.
register("second-street-shed-1872", (kit, record, plan) => {
  const { w, d } = plan.q, [a, b, c, e] = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], eave = record.wall, wall = wood(kit, "weathered", { on: "boards", corners: false });
  kit.wall(a, b, eave, wall);
  kit.wall(b, c, eave, wall, { gable: record.rise });
  kit.wall(c, e, eave, wall);
  kit.wall(e, a, eave, wall, { gable: record.rise });
  kit.gable([a[0], a[1], c[0], c[1]], eave, record.rise, { along: "u", over: 0.35, ends: [0.15, 0.15], skin: "roof/grey", trim: "weathered" });
  // The upper floor lies open in the shade of the eave.
  const f = -d / 2;
  kit.box([-w / 2 + 0.15, f - 0.06, eave - 1.05], [w / 2 - 0.15, f + 0.02, eave - 0.05], DARK);
  boarded(kit, [-w / 2, f - 1.5, 2.75], [w / 2 - 0.25, f - 1.5, 2.75], [w / 2 - 0.25, f, eave - 1.05], [-w / 2, f, eave - 1.05], { wide: 0.3, gap: 0.02, skins: ["boards/grey", "boards/canvas"] });
  // Turned to the north, the west end is at the right.
  kit.box([w / 2 - 1.6, f - 0.05, 0], [w / 2 - 0.45, f + 0.02, 2.5], DARK);
  kit.box([w / 2 - 0.3, f - 0.12, -0.2], [w / 2, f + 0.05, eave - 0.1], "boards/canvas");
  for (const u of [-w / 2 + 0.1, 0, w / 2 - 0.3]) kit.post([u, f - 1.4], kit.ground(u, f - 1.4) - 0.2, 2.75, 0.12, "timber/weathered");
});

// A white store with its gable to the cove, and the lumber that lay along the wharf on both sides of it.
register("yesler-wharf-1872", (kit, record, plan) => {
  const { w, d } = plan.q;
  onDeck(kit);
  const it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, facade: wood(kit, "white"), skin: "roof/weathered", trim: "white", over: 0.2 }), [a, b] = it.path;
  kit.fine(() => {
    const p = kit.onWall(a, b);
    door(kit, p, 1.6, 2.5, 1.95, { leaf: "plain/brown" });
    sash(kit, p, 4.2, 5.0, 0.8, 1.8);
  });
  // Stacks as AR has them, row behind row. Their places along the wharf are read, their number is a guess.
  // u falls to the east, v away from the cove.
  const stacks = [[-74, 4], [-66, 2], [-58, -2], [-50, -6], [-43, -9], [-35, -10], [-27, -8], [-19, -5], [-11, -2], [-62, 11], [-52, 8], [-41, 5], [-30, 4], [-20, 7], [15, -3], [30, 1], [37, 4]];
  for (const [u, v] of stacks) {
    const high = 1.2 + 1.9 * kit.rand(), h = 0.9 + 0.5 * kit.rand(), l = 5.6 + 1.6 * kit.rand(), skin = kit.pick(["boards/canvas", "boards/tan", "boards/grey"]);
    kit.box([u - l / 2, v - h, 0.2], [u + l / 2, v + h, high], skin);
    kit.box([u - l / 2 + 0.3, v - h + 0.1, 0], [u + l / 2 - 0.3, v + h - 0.1, 0.2], DARK, { top: false });
    kit.fine(() => { for (let z = 0.6; z < high; z += 0.45) kit.box([u - l / 2 - 0.02, v - h - 0.02, z], [u + l / 2 + 0.02, v + h + 0.02, z + 0.035], DARK, { top: false }); });
    kit.solid(u - l / 2, v - h, u + l / 2, v + h);
  }
});

// A small white steamer at the edge of the wharf in AR. Only her length and her two houses can be read.
register("small-steamer-1872", (kit, record, plan) => kit.afloat(() => {
  const { w, d } = plan.q, b = d / 2, water = -1.1;
  const ring = (z, k) => [[-w / 2 + 0.5, -b * k], [w / 2 - 4.5, -b * k], [w / 2 - 1.6, -b * k * 0.6], [w / 2, 0], [w / 2 - 1.6, b * k * 0.6], [w / 2 - 4.5, b * k], [-w / 2 + 0.5, b * k]].map(([u, v]) => [u, v, z]);
  const low = ring(water - 0.5, 0.82), rim = ring(0, 1);
  for (let i = 0; i < rim.length; i++) { const j = (i + 1) % rim.length; kit.quad(low[i], low[j], rim[j], rim[i], i === rim.length - 1 ? "boards/white" : "boards/black"); }
  kit.plane(rim, "deck/weathered");
  for (let i = 0; i < rim.length; i++) { const p = rim[i], q = rim[(i + 1) % rim.length]; kit.beam([p[0], p[1], 0.25], [q[0], q[1], 0.25], 0.08, 0.5, "plain/white"); }
  const house = (u0, u1, z0, z1, deep) => { kit.box([u0, -deep, z0], [u1, deep, z1 - 0.1], "plain/white"); kit.box([u0 - 0.2, -deep - 0.2, z1 - 0.1], [u1 + 0.2, deep + 0.2, z1], "plain/white", { under: true }); };
  house(-6.2, 1.8, 0, 2.0, b - 0.55), house(2.4, 4.5, 0, 3.2, 1.0);
  for (const s of [-1, 1]) {
    for (const u of [-5.4, -3.6, -1.8, 0.2]) kit.box([u, s * (b - 0.55) - 0.03, 0.9], [u + 0.7, s * (b - 0.55) + 0.03, 1.5], DARK);
    kit.box([2.8, s - 0.03, 2.1], [3.9, s + 0.03, 2.8], DARK);
  }
  kit.cylinder([0.8, 0], 1.9, 5.0, 0.28, 0.28, { sides: 10, skin: "plain/iron" });
  kit.post([5.4, 0], 0, 6.5, 0.14, "timber/weathered");
}));

// The white house on Pike before its porch and its wing. X has the north side and the west gable.
register("pike-house-1872", (kit, record, plan) => {
  const { w, d } = plan.q, it = hall(kit, { size: [w, d], high: record.wall, rise: record.rise, along: "u", facade: wood(kit, "white", { corners: false }), skin: "roof/weathered", trim: "white", over: 0.35 }), [a, b, c] = it.path;
  kit.fine(() => {
    const north = kit.onWall(a, b), west = kit.onWall(b, c);
    sash(kit, north, 0.95, 1.65, 1.3, 2.25, { trim: "plain/white" });
    sash(kit, west, 2.42, 2.92, 3.5, 4.8, { trim: "plain/white", up: 4 });
    sash(kit, west, 3.05, 3.55, 0.8, 2.2, { trim: "plain/white", up: 4 });
    // A sloping board against the west sill.
    sheet(kit, [w / 2 + 0.05, 0.2 - d / 2, 0.05], [w / 2 + 0.05, d / 2 - 0.1, 0.1], [w / 2 + 0.75, d / 2 - 0.1, -0.35], [w / 2 + 0.75, 0.2 - d / 2, -0.4], "boards/canvas");
  });
});

// Two sheds of upright boards and a privy below Third Street. X has their north and west sides.
register("third-street-sheds-1872", (kit, record, plan) => {
  const at = placed(record, plan), z = -record.floor, old = wood(kit, "weathered", { on: "boards", corners: false }), pale = wood(kit, "canvas", { on: "boards", corners: false });
  const rect = (e, n, w, s) => [...at(e, n), ...at(w, s)], ring = ([a, b, c, d]) => [[a, b], [c, b], [c, d], [a, d]];
  // One roof that rises away from Pike.
  const low = rect(-151, 301.7, -156.2, 293), [a, b, c, d] = ring(low), [p, q] = [-16.95 + z, -15.25 + z];
  for (const [m, n, skin] of [[b, c, pale], [d, a, old]]) kit.wall(m, n, m === b ? p : q, skin);
  for (const [m, n, skin] of [[a, b, old], [c, d, old]]) kit.wall(m, n, p, skin, { top: m === a ? [[5.2, p], [0, q]] : [[5.2, q], [0, p]] });
  kit.lean(low, p, q, { up: "left", over: 0.3, skin: "roof/canvas", trim: "weathered" });
  // The barn with its gable to the north, and a shed against its east side.
  const barn = rect(-135.8, 272.5, -144.2, 263.7), [e, f, g, h] = ring(barn), eave = -16.3 + z, rise = 2.2;
  kit.wall(e, f, eave, old, { gable: rise });
  kit.wall(f, g, eave, pale);
  kit.wall(g, h, eave, old, { gable: rise });
  kit.wall(h, e, eave, old);
  kit.gable(barn, eave, rise, { along: "v", over: 0.3, skin: "roof/canvas", trim: "weathered" });
  const side = rect(-131.5, 272.4, -135.8, 266), [i, j, k, l] = ring(side), [m, n] = [-16.4 + z, -15.3 + z];
  kit.wall(i, j, m, old);
  kit.wall(k, l, n, old);
  kit.wall(l, i, m, old, { top: [[6.4, m], [0, n]] });
  kit.lean(side, m, n, { up: "back", over: 0.2, skin: "roof/canvas", trim: "weathered" });
  // The privy. Its door stands open to the north.
  const hut = rect(-156.15, 287.5, -157.45, 285.4), [o, r, t, v] = ring(hut), top = -17.4 + z;
  kit.wall(o, r, top, old, { gable: 1 });
  kit.wall(r, t, top, pale);
  kit.wall(t, v, top, old, { gable: 1 });
  kit.wall(v, o, top, old);
  kit.gable(hut, top, 1.0, { along: "v", over: 0.15, skin: "roof/canvas", trim: "weathered", deep: 0.05 });
  kit.fine(() => {
    const y = o[1] - 0.05;
    sheet(kit, [o[0] + 0.15, y, 0], [r[0] - 0.15, y, 0], [r[0] - 0.15, y, top], [o[0] + 0.15, y, top], DARK);
    const x = at(-139.8, 272.5)[0];
    sheet(kit, [x - 0.3, e[1] - 0.05, 2.5], [x + 0.35, e[1] - 0.05, 2.5], [x + 0.35, e[1] - 0.05, 3.5], [x - 0.3, e[1] - 0.05, 3.5], "plain/canvas");
  });
});
