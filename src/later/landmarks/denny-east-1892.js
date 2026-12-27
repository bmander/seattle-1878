// The houses in front of photographs BG and BD, on the east slope of Denny Hill about 1892:
// 1935, 1933 and 1923 Fifth with their sheds, the white house across the street, 514 to 522
// Virginia, the Norwegian and Danish Baptist church, and the painted fence on Fourth.
//
// Measured: walls, eaves, ridges, chimneys and the windows of the sides that a photograph
// shows, from the lines of sight of the two together (seattle/fits/fit_denny_east_1892.py).
// Most corners agree within 0.3 m. The outlines follow the Sanborn map of 1893. The sides
// to the east and north that no photograph shows, the doors and the colours are guesses.
// All stand square to the streets: u runs east and v north.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { bargeTruss, door, opening, sides } from "./church-parts.js";

const roof = "roof/shingle";
const box = (l, f, r, b, high, more) => mass({ at: [(l + r) / 2, (f + b) / 2], size: [r - l, b - f], high, skin: roof, ...more });
const boards = (kit, paint, trim, more) => kit.facade({ on: "clapboard", paint, trim, bays: 0, corners: true, foot: "boards", ...more });
const rough = (kit, paint = "weathered") => kit.facade({ on: "boards", paint, trim: paint, bays: 0, foot: "boards" });
// Windows in a side of a box. Places are along u on front and back, along v on left and right.
const lights = (kit, [l, f, r, b], side, places, y, w, h, more) => {
  const [F, R, B, L] = sides(l, f, r, b), wall = { front: F, right: R, back: B, left: L }[side];
  for (const p of places) opening(kit, ...wall, { x: { front: p - l, right: p - f, back: r - p, left: b - p }[side], y, w, h, bars: [1, 2], ...more });
};
const chimney = (kit, at, z0, z1, wide, skin, cap) => {
  kit.chimney(at, z0, z1, { wide, deep: wide, skin });
  if (cap) kit.fine(() => kit.box([at[0] - wide / 2 - 0.09, at[1] - wide / 2 - 0.09, z1 - 0.35], [at[0] + wide / 2 + 0.09, at[1] + wide / 2 + 0.09, z1 + 0.03], cap, { under: true }));
};

// 1935 Fifth: two hipped blocks side by side, the eastern one stepping out to the south. Light
// cresting on both ridges, brackets, tall windows, a dark basement, a hipped kitchen behind.
register("fifth-1935", (kit, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "white", E = [-0.65, -5.05, 6.45, 5.05], W = [-6.45, -3.65, -0.65, 5.25], K = [-12.25, -5.05, -6.45, -0.05];
  const wall = boards(kit, paint, trim);
  kit.body([
    box(...E, 3.6, { roof: "hip", rise: 2.4, over: 0.45, trim }), box(...W, 3.6, { roof: "hip", rise: 2.45, over: 0.45, trim }),
    box(...K, 2.7, { roof: "hip", rise: 1.1, over: 0.3, trim }),
  ], { dress: () => wall });
  lights(kit, E, "front", [-0.05, 1.55, 5.35], 0.6, 0.8, 2.5, { trim }); lights(kit, W, "front", [-4, -2.45], 0.6, 0.8, 2.5, { trim });
  lights(kit, K, "front", [-9.2], 0.7, 0.8, 1.5, { trim }); lights(kit, W, "left", [3.2], 0.7, 0.9, 2.1, { trim });
  lights(kit, E, "back", [1, 4.6], 0.6, 0.8, 2.3, { trim }); lights(kit, E, "right", [-3.2, 3.2], 0.6, 0.9, 2.4, { trim });
  door(kit, [6.45, -5.05], [6.45, 5.05], { x: 5.6, w: 1.1, h: 2.3, light: 0.5, trim, paint: "brown" });
  // The board under the eave and the brackets that stand on it, in BD.
  kit.fine(() => {
    for (const m of [E, W]) for (const [a, b] of sides(...m)) {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), n = Math.round(l / 2.2);
      kit.bar(p, 0, l, 2.98, 3.4, 0.04, "plain/" + trim);
      for (let i = 0; i <= n; i++) kit.beam(p(0.1 + ((l - 0.2) * i) / n, 2.85, 0.05), p(0.1 + ((l - 0.2) * i) / n, 3.24, 0.24), 0.1, 0.1, "plain/brown", { ends: false });
    }
  });
  // On each ridge a low white box with palings on it.
  for (const [u, f, b, z] of [[2.9, -1.6, 1.6, 5.85], [-3.55, -0.85, 2.45, 5.85]]) {
    kit.box([u - 0.75, f, z - 0.5], [u + 0.75, b, z + 0.15], "plain/white");
    const q = [[u - 0.72, f + 0.03], [u + 0.72, f + 0.03], [u + 0.72, b - 0.03], [u - 0.72, b - 0.03]];
    q.forEach((a, i) => kit.rail(a, q[(i + 1) % 4], z + 0.15, { high: 0.42, pattern: "spindles", skin: "white" }));
  }
  chimney(kit, [-3.65, -2.95], 3.6, 6, 0.4, "brick/darkbrick", "plain/black"); chimney(kit, [3.65, -1.85], 4.6, 6.6, 0.42, "brick/darkbrick", "plain/black"); chimney(kit, [0.4, 4], 3.4, 6.3, 0.42, "brick/darkbrick", "plain/black");
  kit.veranda([6.45, 0.6, 7.6, 3.6], { open: { right: true, front: true, back: true }, steps: "right", trim, eave: 2.5, rise: 0.4, foot: "boards" });
  // The gabled shed behind, a building of its own on the map.
  kit.body([box(-12.05, 2.15, -7.75, 6.25, 3, { rise: 1.5, ridge: "in", over: 0.25, trim: "weathered" })], { dress: () => rough(kit) });
});

// 1933 Fifth, the steep white gable. Its door is to the street, one storey below the hill.
register("fifth-1933", (kit, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "white", M = [-4.15, -3.35, 4.15, 3.35], wall = boards(kit, paint, trim);
  // The kitchen is a body of its own, or the roof of the gable would run on over it.
  kit.body([box(...M, 2.3, { rise: 2.95, ridge: "across", over: 0.35, trim })], { dress: () => wall });
  kit.body([box(-8.15, -2.85, -4.15, 2.35, 1.15, { roof: "hip", rise: 1.45, over: 0.3, trim })], { dress: () => wall });
  lights(kit, M, "left", [1.6], 2.1, 0.5, 0.85, { trim, hood: 0.12 }); lights(kit, M, "left", [-0.05], 2.95, 0.7, 0.9, { trim, hood: 0.12 });
  lights(kit, M, "right", [0], 3, 0.8, 1.2, { trim }); lights(kit, M, "front", [-3.7, -1.4, 2], 0.6, 0.75, 1.3, { trim }); lights(kit, M, "back", [-1.8, 2], 0.6, 0.75, 1.3, { trim });
  door(kit, [4.15, -3.35], [4.15, 3.35], { x: 2.2, w: 0.95, h: 2.05, light: 0.4, trim, paint: "brown" });
  // BG shows the stones or bricks of the chimney as a net of light joints, and a white cap.
  chimney(kit, [-0.15, 0], 4.8, 6.9, 0.6, "brick/pinkbrick", "plain/cream");
  // An iron pipe with a wide foot on the kitchen, in BD.
  kit.box([-6.5, 0.3, 1.8], [-5.9, 0.9, 2.5], "plain/cream");
  kit.cylinder([-6.2, 0.6], 2.4, 4.9, 0.11, 0.11, { sides: 8, skin: "plain/iron" }); kit.cylinder([-6.2, 0.6], 2.5, 3.1, 0.42, 0.14, { sides: 8, skin: "plain/iron" });
  // A pipe up the gable, in BD.
  kit.fine(() => kit.box([-4.27, -1.55, 1.9], [-4.15, -1.4, 3.6], "plain/brown"));
  kit.veranda([4.15, -3.35, 5.5, 3.35], { open: { right: true, front: true, back: true }, steps: "right", trim, eave: 1.95, rise: 0.3, foot: "boards" });
});

// 1923 Fifth: a long hipped house. A railed platform on the ridge, with a white chimney and a
// ladder up to it. On the south a second hip stands out, with a deep cornice.
register("fifth-1923", (kit, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "white", M = [-7.55, -3.4, 7.55, 3.4], S = [-0.95, -5.2, 3.35, 0], wall = boards(kit, paint, trim), top = 5.3;
  kit.body([box(...M, 3.4, { roof: "hip", rise: 2.6, deck: 0.29, over: 0.4, trim }), box(...S, 3.4, { roof: "hip", rise: 1.7, over: 0.5, trim })], { dress: () => wall });
  lights(kit, M, "left", [-1.6, 1.6], 0.8, 0.85, 1.7, { trim }); lights(kit, M, "back", [-5, -1.5, 2, 5.5], 0.8, 0.85, 1.7, { trim });
  lights(kit, S, "left", [-4.3], 0.7, 0.8, 1.9, { trim }); lights(kit, S, "front", [0.2, 2.2], 0.7, 0.85, 1.9, { trim }); lights(kit, M, "right", [-1.8, 1.8], 0.7, 0.9, 1.9, { trim }); lights(kit, M, "front", [-5.4, -3, 5.4], 0.8, 0.85, 1.7, { trim });
  door(kit, [7.55, -3.4], [7.55, 3.4], { x: 3.4, w: 1, h: 2.2, light: 0.5, trim, paint: "brown" });
  kit.steps([7.55, 0], [1, 0], { wide: 1.6, top: 0, skin: "plank" });
  const P = [[-4.9, -1.1], [4.9, -1.1], [4.9, 1.1], [-4.9, 1.1]];
  P.forEach((a, i) => kit.rail(a, P[(i + 1) % 4], top, { high: 0.65, pattern: "spindles", skin: "white" }));
  kit.fine(() => { for (const [a, b] of P.map((a, i) => [a, P[(i + 1) % 4]])) kit.beam([...a, top + 0.65], [...b, top + 0.65], 0.12, 0.06, "plain/white"); for (const a of P) kit.post(a, top, top + 0.75, 0.12, "plain/white"); });
  chimney(kit, [-1.9, 0.5], 5, 7.2, 0.6, "plain/white", "plain/black");
  // The ladder on the west slope.
  kit.fine(() => {
    const p = [-7.5, -0.1, 3.55], q = [-4.95, -0.1, top + 0.1], at = (s, k) => [p[0] + (q[0] - p[0]) * k, p[1] + s, p[2] + (q[2] - p[2]) * k];
    for (const s of [-0.22, 0.22]) kit.beam(at(s, 0), at(s, 1), 0.06, 0.08, "plain/weathered");
    for (let i = 0; i < 9; i++) kit.beam(at(-0.22, (i + 0.5) / 9), at(0.22, (i + 0.5) / 9), 0.05, 0.05, "plain/weathered", { ends: false });
  });
});

// Two sheds on the alley behind it, of upright boards.
register("fifth-alley-shed", (kit) => void kit.body([box(-5.1, -1.7, 5.1, 1.7, 3.3, { rise: 1.75, ridge: "across", over: 0.3, trim: "white" })], { dress: () => rough(kit) }));
register("fifth-alley-lean", (kit) => void kit.body([box(-1.65, -2.2, 1.65, 2.2, 2.2, { roof: "lean", up: "right", rise: 1, over: 0.15, trim: "weathered" })], { dress: () => rough(kit) }));

// The white house at Fifth and Virginia. The porch to the street was grown over with a vine.
register("fifth-virginia-corner", (kit, record) => {
  const paint = record.paint ?? "white", trim = record.trim ?? "brown", M = [-3.55, -3.1, 3.55, 3.1];
  kit.body([box(...M, 3.9, { rise: 3.5, ridge: "across", over: 0.45, trim })], { dress: () => boards(kit, paint, "white") });
  lights(kit, M, "left", [-1.15, 1.3], 3.2, 1, 1.6, { trim, bars: [2, 2] }); lights(kit, M, "right", [-1.2, 1.2], 3.2, 0.95, 1.5, { trim });
  lights(kit, M, "front", [-1.9, 0, 2.2], 0.9, 0.8, 1.6, { trim }); lights(kit, M, "back", [-1.8, 1.8], 0.9, 0.8, 1.6, { trim }); lights(kit, M, "left", [1.6], 0.8, 0.9, 1.4, { trim });
  door(kit, [-3.55, 3.1], [-3.55, -3.1], { x: 4.2, w: 1, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.veranda([-5.1, -3.1, -3.55, 3.1], { open: { left: true, front: true, back: true }, steps: "left", trim, eave: 2.35, rise: 0.5, posts: 3, foot: "boards" });
  // The vine: a dark mass on the edge of the roof of the porch and down its posts.
  kit.fine(() => {
    for (let i = 0; i < 70; i++) {
      const v = -3.3 + 6.6 * kit.rand(), hang = kit.rand() ** 2, u = -5.35 + 0.8 * (1 - hang) * kit.rand(), z = 2.85 - 1.1 * hang, r = 0.14 + 0.16 * kit.rand();
      kit.box([u - r, v - r, z - r], [u + r, v + r, z + r * 0.7], "plain/olive", { under: true });
    }
  });
});

// 514, 518 and 522 Virginia: three narrow houses alike, stepping down the hill. Gable to the
// street, a long window in it, a low porch in front and a kitchen behind.
register("virginia-row", (kit, record) => {
  const paint = record.paint ?? "brown", trim = record.trim ?? paint, M = [-2.65, -3.95, 2.65, 3.95], K = [-2.65, 3.95, 1.4, 7.3], wall = boards(kit, paint, trim);
  kit.body([box(...M, 4.7, { storeys: 2, rise: 3, ridge: "in", over: 0.4, trim }), box(...K, 2.5, { roof: "lean", up: "front", rise: 0.8, over: 0.2, trim })], { dress: () => wall });
  lights(kit, M, "front", [0], 3.6, 0.9, 2, { trim }); lights(kit, M, "front", [1.2], 0.6, 0.85, 1.8, { trim }); lights(kit, M, "right", [-1.8, 1.6], 0.8, 0.8, 1.6, { trim });
  if (record.id !== "DE0220") lights(kit, M, "left", [-1.5, 1.8], 0.8, 0.8, 1.6, { trim });
  door(kit, [-2.65, -3.95], [2.65, -3.95], { x: 1.2, w: 0.95, h: 2.1, light: 0.4, trim, paint: "brown" });
  kit.veranda([-2.65, -5.4, 2.65, -3.95], { eave: 2.45, rise: 0.5, trim, steps: "front", gap: -1.4, posts: 4, foot: "boards" });
  for (const v of [-0.4, 3.6]) chimney(kit, [0, v], 7, 8.75, 0.5, "plain/white");
});

// The church of the Norwegian and Danish Baptists. The gable to Sixth has a lattice of
// timber and one great pointed window, the tower at the corner a clock face, or a round
// window like one, louvres and four steep gables under the spire.
register("norwegian-danish-baptist", (kit, record) => {
  const paint = record.paint ?? "cream", trim = record.trim ?? "brown", t = "plain/" + trim, N = [-8.95, -4.8, 8.95, 4.8], T = [-5.35, -6.8, 2.35, 0.2], wall = boards(kit, paint, trim);
  kit.body([box(...N, 4.6, { rise: 5.9, ridge: "across", over: 0.45, trim }), box(...T, 4.4, { rise: 5.5, ridge: "in", over: 0.45, trim })], { dress: () => wall });
  const [F, R, B, L] = sides(...N), S = sides(...T)[0], glass = { head: "pointed", trim, sides: 6, lit: 0 };
  opening(kit, ...L, { x: 4.8, y: 0.7, w: 3.1, h: 5.3, ring: 0.24, bars: [4, 4], ...glass });
  opening(kit, ...S, { x: 4.2, y: 0.5, w: 1.9, h: 5.6, ring: 0.2, bars: [2, 4], ...glass });
  for (const x of [2.6, 6, 9.4, 12.8]) opening(kit, ...B, { x, y: 1, w: 1, h: 2.8, ring: 0.15, bars: [2, 3], ...glass });
  for (const x of [13, 16]) opening(kit, ...F, { x, y: 1, w: 1, h: 2.8, ring: 0.15, bars: [2, 3], ...glass });
  for (const x of [2.8, 6.8]) opening(kit, ...R, { x, y: 1, w: 1, h: 2.8, ring: 0.15, bars: [2, 3], ...glass });
  // Beams across the gable, and between them and its point a net of crossing ones.
  {
    const p = kit.onWall(...L), foot = 6.6, top = 10.3, half = (z) => ((10.5 - z) / 5.9) * 4.8 - 0.15;
    kit.bar(p, 4.8 - half(foot), 4.8 + half(foot), foot - 0.12, foot + 0.12, 0.1, t);
    for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) {
      // From the foot up until the slope of the gable is met.
      const x0 = k * 0.78, w = half(foot), len = Math.min(top - foot, (w - s * x0) / (1 + w / (10.4 - foot)));
      if (Math.abs(x0) < w && len > 0.15) kit.beam(p(4.8 + x0, foot, 0.05), p(4.8 + x0 + s * len, foot + len, 0.05), 0.12, 0.07, t, { ends: false });
    }
  }
  bargeTruss(kit, ...S, 4.4, 5.5, { share: 0.25, out: 0.3, trim });
  // The tower. Heights over the floor of the church.
  const Q = [-9.9, -7, -7, -4.1], path = [[Q[0], Q[1]], [Q[2], Q[1]], [Q[2], Q[3]], [Q[0], Q[3]]], m = [-8.45, -5.55], half = 1.45, grown = (k) => path.map(([u, v]) => [m[0] + (u - m[0]) * k, m[1] + (v - m[1]) * k]);
  const skirt = (z, rise, k) => { const a = grown(k), b = grown(1.0); a.forEach((_, i) => { const j = (i + 1) % 4; kit.quad([...a[i], z], [...a[j], z], [...b[j], z + rise], [...b[i], z + rise], "plain/" + paint); }); kit.band(a, z - 0.22, z, 0.03, t); };
  kit.walls(path, 12.4, wall);
  skirt(6.2, 0.8, 1.32); skirt(9, 0.6, 1.22);
  const sidesOf = path.map((a, i) => [a, path[(i + 1) % 4]]);
  sidesOf.forEach(([a, b], i) => {
    const p = kit.onWall(a, b);
    kit.fine(() => { for (let k = 0; k < 8; k++) kit.bar(p, 0.12 + k * 0.36, 0.26 + k * 0.36, 5.55, 6.05, 0.22, t); });
    // The round face, in BD and BG on the side to Sixth.
    if (i === 3 || i === 0) {
      const c = [half, 7.75], n = 20, ring = (r, o) => Array.from({ length: n }, (_, k) => p(c[0] + r * Math.cos((2 * Math.PI * k) / n), c[1] + r * Math.sin((2 * Math.PI * k) / n), o));
      const A = ring(0.68, 0.06), C = ring(0.44, 0.06); for (let k = 0; k < n; k++) kit.quad(C[k], A[k], A[(k + 1) % n], C[(k + 1) % n], t);
      kit.plane(ring(0.44, 0.04), "plain/" + paint);
      kit.beam(p(c[0], c[1], 0.07), p(c[0], c[1] + 0.36, 0.07), 0.05, 0.03, t); kit.beam(p(c[0], c[1], 0.07), p(c[0] + 0.25, c[1], 0.07), 0.05, 0.03, t);
    }
    for (const x of [0.88, 2.02]) opening(kit, a, b, { x, y: 10.1, w: 0.85, h: 1.9, head: "pointed", trim, ring: 0.14, bars: [1, 6], sides: 5, lit: 0 });
    // A steep gable over each side.
    const g = p(half, 14.4, 0.12), l = p(-0.1, 12.2, 0.12), r = p(2 * half + 0.1, 12.2, 0.12), c = [...m, 14.4];
    kit.plane([l, r, g], "clapboard/" + paint); kit.plane([l, g, c], roof); kit.plane([g, r, c], roof);
    kit.fine(() => { kit.beam(l, g, 0.18, 0.16, t, { ends: false }); kit.beam(r, g, 0.18, 0.16, t, { ends: false }); });
    kit.fine(() => { kit.box([a[0] - 0.18, a[1] - 0.18, 9.7], [a[0] + 0.18, a[1] + 0.18, 13], "clapboard/" + trim); });
    kit.spire(a, 0.24, 13, 1.7, { sides: 4, over: 0.04, bell: 0, skin: roof, trim });
  });
  kit.spire(m, 1.2, 12.6, 8.2, { sides: 8, over: 0.12, bell: 0.08, skin: roof, trim, finial: 0.4 });
  door(kit, path[3], path[0], { x: half, w: 1.7, h: 3.1, head: "pointed", light: 1.2, trim, paint: "brown" });
  kit.steps([Q[0], m[1]], [-1, 0], { wide: 2.2, top: 0, skin: "plank" });
});

// The rails along the east walk of Fourth, painted with advertisements. Only the words that
// can be read in BD are set. u runs south along the walk, which falls that way. The posts,
// the rails and their heights are measured, and so are the places of the words.
register("fourth-painted-fence", (kit, record) => {
  const half = record.size[0] / 2, fall = 0.045, at = (u, z) => [u, 0, z - fall * u];
  const rail = (a, b, z, skin) => kit.beam(at(a, z), at(b, z), 0.05, 0.2, skin);
  for (const u of [-2.25, -1.19, -0.13, 2.45, half - 0.1]) kit.beam([u, 0.06, -0.8 - fall * u], [u, 0.06, 0.83 - fall * u], 0.11, 0.09, "plain/weathered");
  rail(-2.25, half, 0.73, "plain/white"); rail(-half, half, 0.36, "plain/white");
  // The top rail comes down to the lower one at the north end.
  kit.beam([-half, 0, 0.36 + fall * half], [-2.25, 0, 0.83 + fall * 2.25], 0.05, 0.11, "plain/weathered");
  // Each word on a level piece of its own, as the rail falls 45 mm to the metre.
  const words = (text, a, b, z) => kit.fine(() => kit.letters(text, [a, -0.03], [b, -0.03], z - 0.08 - (fall * (a + b)) / 2, 0.16, { ink: "black", out: 0.02, fill: 1 }));
  words("RAYMONDS", -3.37, -2.35, 0.36); words("$3", -2.2, -2.04, 0.36); words("SHOE", -2.0, -1.72, 0.36); words("IS THE", -1.66, -1.32, 0.36); words("BOSS", -1.25, -0.9, 0.36);
  words("HAVEN", -1.42, -0.85, 0.73); words("NEED", 3, 3.4, 0.73); words("MONEY", 3.5, half, 0.73);
});

// The square pole at the west walk of Fourth, with one arm and one insulator, in BD.
register("fourth-pole", (kit) => {
  kit.beam([0, 0, -1], [0, 0, 7.55], 0.21, 0.21, "plain/brown");
  kit.beam([0.85, -0.13, 7.35], [-0.95, -0.13, 7.2], 0.09, 0.11, "plain/brown");
  kit.fine(() => kit.cylinder([-0.8, -0.13], 7.25, 7.5, 0.045, 0.035, { sides: 6, skin: "plain/white" }));
});
