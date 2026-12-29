// The row on the east side of Second Avenue from Cherry Street south, which the fire of 1889
// spared, as photographs CV and HM show it in that summer.
//
// Measured: the fronts, cornices, gables, roofs and upper windows, in CV to about 0.3 m; the
// upper windows, the gallery and the chimney of 622 in HM as well. The plans are those of the
// Sanborn map of 1893, which the fronts in CV meet within 0.5 m. Guessed: the shops under the
// galleries, which stand in deep shade, the sides, the backs, how far the galleries reach over
// the walk, and all colours. See docs/research/after-the-fire.md.
//
// Written in the metres of the scene and in elevations, as in valley-middle.js.
import { register } from "./index.js";
import { door } from "./church-parts.js";
import { house } from "./valley-middle.js";

const ROOF = "roof/shingle";

// A front to the west at x, from the north end n to the south end s. Along it one counts from n.
const along = (P, x, n, s) => ({ a: P(x, n), b: P(x, s), at: (y) => n - y });

// The roof over the walk, on posts at the kerb. It has a board along its edge and, if `rail`
// is given, a low parapet on top.
function gallery({ kit, X, Y, Z, P, posts, trim }, x, n, s, z, { reach = 2.6, board = 0.35, list, foot, rail, brace = 0 }) {
  const w = x - reach, skin = "plain/" + trim;
  kit.box([X(w), Y(s), Z(z) - 0.1], [X(x), Y(n), Z(z)], "tarroof/tar", { under: true });
  kit.box([X(w) - 0.06, Y(s) - 0.06, Z(z) - board], [X(w) + 0.06, Y(n) + 0.06, Z(z) + 0.03], skin, { under: true });
  for (const y of [s, n]) kit.box([X(w), Y(y) - 0.05, Z(z) - board], [X(x), Y(y) + 0.05, Z(z) + 0.03], skin, { under: true });
  if (rail) for (const [p, q] of [[[w, n], [w, s]], [[x, n], [w, n]], [[w, s], [x, s]]]) kit.rail(P(...p), P(...q), Z(z), { high: rail, skin: trim });
  posts(list.map((y) => [w + 0.1, y]), foot, z - board, 0.16);
  // Curved braces from the posts to the board.
  if (brace) kit.fine(() => {
    for (const y of list) for (const way of [-1, 1]) {
      if (y + way * brace > n || y + way * brace < s) continue;
      const bow = [[0, -brace], [0.3, -0.35 * brace], [1, 0]].map(([k, h]) => [X(w) + 0.1, Y(y + way * brace * k), Z(z) - board + h]);
      for (let i = 1; i < 3; i++) kit.beam(bow[i - 1], bow[i], 0.09, 0.09, skin);
    }
  });
}
// Show windows with a door between them, in the shade of a gallery.
function shopfront({ kit, Z, trim }, f, y0, y1, floor, head, paint = "bottle") {
  const l = f.at(y0), r = f.at(y1), mid = (l + r) / 2, p = kit.onWall(f.a, f.b);
  const pane = (x0, x1) => {
    const A = p(x0, 0, 0.04).slice(0, 2), B = p(x1, 0, 0.04).slice(0, 2);
    kit.wall(A, B, head - floor - 0.6, { on: "glass", paint, trim: paint, bays: 2, storeys: 1, window: "none", top: "none", ground: "same", door: 15, first: 0, lit: 0.45 }, { from: Z(floor) + 0.6, foot: 0, relief: false });
    kit.fine(() => {
      kit.bar(p, x0 - 0.08, x1 + 0.08, Z(floor) + 0.42, Z(floor) + 0.62, 0.12, "plain/" + trim);
      kit.bar(p, x0 - 0.08, x1 + 0.08, Z(head), Z(head) + 0.2, 0.12, "plain/" + trim);
    });
  };
  pane(l, mid - 0.65), pane(mid + 0.65, r);
  door(kit, f.a, f.b, { x: mid, y: Z(floor), w: 1, h: head - floor - 0.1, light: 0.5, trim, paint: "brown" });
}

// ---- The brick front of the Dodge and the Kilgen Block: a pale cornice and in its middle a
// gable with pale raking edges.
function brick(k, { x, n, s, back, floor, cornice, gable, half, top, windows, sill, head }) {
  const { kit, X, Y, Z, P, west } = k, f = along(P, x, n, s), red = (bays) => kit.facade({ on: "brick", paint: "brick", trim: "brick", window: bays ? "brick" : "none", storeys: 2, first: 3.6, bays, lit: 0.2, foot: "wall" });
  const path = [P(x, n), P(x, s), P(back, s), P(back, n)], roof = Z(cornice) - 0.5;
  kit.wall(path[0], path[1], Z(cornice), red(0), { relief: false });
  kit.wall(path[1], path[2], Z(cornice), red(4)), kit.wall(path[2], path[3], Z(cornice), red(3)), kit.wall(path[3], path[0], Z(cornice), red(4));
  kit.flat(path, roof, "tarroof/tar");
  // The parapet has a back.
  for (let i = 0; i < 4; i++) { const p = path[i], q = path[(i + 1) % 4]; kit.quad([...q, roof], [...p, roof], [...p, Z(cornice)], [...q, Z(cornice)], "brick/brick"); }
  kit.solid(X(x), Y(s), X(back), Y(n));
  kit.cornice([P(x, n), P(x, s)], Z(cornice) - 0.45, { high: 0.45, out: 0.4, skin: "white", style: "plain", closed: false });
  const mid = [X(x) - 0.05, Y(gable), Z(top)], l = [X(x) - 0.05, Y(gable + half), Z(cornice)], r = [X(x) - 0.05, Y(gable - half), Z(cornice)], deep = ([a, b, c]) => [a + 0.35, b, c];
  kit.plane([l, r, mid], "brick/brick"), kit.plane([deep(r), deep(l), deep(mid)], "brick/brick");
  for (const e of [l, r]) kit.beam(e, mid, 0.5, 0.24, "plain/white");
  for (const y of windows) west(x, y, sill, head, 0.85, { trim: "sandstone" });
  return f;
}

// ---- Dodge Block, 612-614 Second. The sheet of 1893 has "Lewelling" beside its name.
register("atf-second-612", house((k) => {
  const x = -206.65, n = -541.45, s = -551.5, floor = -k.Z(0);
  const f = brick(k, { x, n, s, back: -186.5, floor, cornice: -34.05, gable: -545.95, half: 2.4, top: -31.8, windows: [-543, -544.1, -549.8, -550.9], sill: -37.5, head: -35.65 });
  door(k.kit, f.a, f.b, { x: f.at(-546.9), y: k.Z(-38.6), w: 0.9, h: 2.6, light: 0.6, trim: "sandstone", paint: "brown" });
  gallery(k, x, n, s, -39.05, { board: 0.25, list: [n - 0.15, -546.6, s + 0.15], foot: floor, brace: 0.8 });
  shopfront(k, f, -542, -546, floor, -39.6), shopfront(k, f, -547.1, -551.1, floor, -39.6);
}));

// ---- Kilgen Block, 606-610 Second. Its south end stands behind a derrick in CV; the gable
// is taken to be its middle, which agrees with the map. White awnings hang from the gallery.
// They carry two lines of letters that cannot be read. In CV the walk lies about 1.5 m lower
// than the street of the scene, so the shops here are low and the awnings short.
register("atf-second-606", house((k) => {
  const { kit, X, Y, Z } = k, x = -206.95, n = -552.65, s = -571, floor = -k.Z(0);
  const windows = [-555.2, -558.1, -561, -563.8, -566.5, -569.2].flatMap((y) => [y + 0.5, y - 0.5]);
  const f = brick(k, { x, n, s, back: -192.35, floor, cornice: -34.35, gable: -561.8, half: 2.45, top: -32.5, windows, sill: -38, head: -35.75 });
  gallery(k, x, n, s, -38.35, { board: 0.55, list: [n - 0.15, -557, -561.4, -564.4, -567.8, s + 0.15], foot: floor });
  for (const [a, b] of [[-552.7, -557.9], [-558.1, -561.2]]) {
    const w = X(x - 2.7), q = [[w, Y(a), Z(-38.9)], [w - 0.7, Y(a), Z(-39.9)], [w - 0.7, Y(b), Z(-39.9)], [w, Y(b), Z(-38.9)]];
    kit.plane(q, "plain/white"), kit.plane([...q].reverse(), "plain/white");
  }
  for (const [a, b] of [[-553.2, -558.4], [-559.2, -564.6], [-565.4, -570.4]]) shopfront(k, f, a, b, floor, -39.3);
}));

// ---- 616-618 Second: a frame house under a hipped roof, in place of the dwelling that stood
// farther back on the lot of the Dodge Block in 1888. Whether it is that house, moved, is open.
register("atf-second-616", house((k) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, south } = k;
  const x = -206.65, n = -530.55, s = -540.35, back = -201.1, floor = -Z(0), eave = -35.65;
  const main = part(x, s, back, n, eave, -32.6, { roof: "none", storeys: 2 }), rear = part(back, -539.8, -194.7, -531, -38.4, -38.3, { roof: "flat", storeys: 1 });
  kit.body([main, rear], { dress: (q) => (q.mass === main && q.side === "left" ? plain : guess(q.mass === main ? 2 : 1, q.long, 3.4)) });
  kit.hip([X(x), Y(s), X(back), Y(n)], Z(eave), 3.05, { over: 0.55, trim, skin: ROOF });
  west(x, -539, -38.2, -36.3), west(x, -536.6, -38.2, -36.3);
  // The boards on the front: a long one to the left, a small one to the right.
  const p = kit.onWall(P(x, n), P(x, s));
  kit.bar(p, 0.15, 5, Z(-38.2), Z(-37), 0.08, "plain/white");
  kit.bar(p, n + 538.6, n + 540, Z(-39), Z(-37.9), 0.1, "plain/white");
  const f = along(P, x, n, s);
  gallery(k, x, n - 0.05, -536, -39.75, { reach: 2, board: 0.2, list: [n - 0.2, -533.4, -535.9], foot: floor });
  shopfront(k, f, -531, -535.4, floor, -39.9), shopfront(k, f, -536, -539.9, floor, -39.9);
}));

// ---- 622 Second, at the corner of Cherry: the old hipped house with a veranda, brought out to
// the street and set over shops by June 1889. HM has its windows, the brackets under the eave,
// the gallery on posts with curved braces and the chimney.
register("atf-second-622", house((k) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, stack } = k;
  const x = -206.6, n = -515.9, s = -528.2, back = -194.2, floor = -Z(0), eave = -34.2;
  const main = part(x, s, back, n, eave, -32.2, { roof: "none", storeys: 2 });
  kit.body([main], { dress: (q) => (q.side === "left" ? plain : guess(2, q.long, 3.6)) });
  kit.hip([X(x), Y(s), X(back), Y(n)], Z(eave), 1.95, { over: 0.75, trim, skin: ROOF });
  stack(-200.4, -517, -33.2, -31, { wide: 0.85, deep: 0.6 });
  for (const y of [-518.1, -521.5, -524.7, -526]) west(x, y, -36.95, -35.3, 0.85);
  // Brackets under the eave, in pairs.
  const p = kit.onWall(P(x, n), P(x, s));
  kit.fine(() => { for (const at of [0.35, 4, 7.3, 11.9]) for (const d of [-0.18, 0.18]) kit.bar(p, at + d - 0.07, at + d + 0.07, Z(eave) - 0.75, Z(eave) - 0.05, 0.5, "plain/" + trim); });
  gallery(k, x, n - 0.1, s + 0.1, -38, { reach: 2.6, board: 0.4, rail: 0.5, list: [-516.3, -519.4, -522.4, -525.3, -527.9], foot: floor, brace: 0.9 });
  const f = along(P, x, n, s);
  shopfront(k, f, -516.6, -521.8, floor, -38.9), shopfront(k, f, -522.6, -527.7, floor, -38.9);
}));

// ---- 713 Third, the white gabled house of 1878 (S429) as it stood after the fire: two floors
// and a gable to the west, over a basement. CV and HM each put its south west corner within a
// metre of the plan of 1888, which it keeps here. The low wing that this map has on the west
// does not show in CV. The side toward Third is a guess, but for the plan of its veranda.
register("atf-third-713", house((k) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west, south, belt, lean, deck, posts } = k, l = -142.6, r = -133.8, s = -459, m = -454.5, n = -451.2, e = -26.9, floor = -Z(0);
  const main = part(l, s, r, m, e, -23.6, { roof: "gable", ridge: "across", storeys: 2, over: 0.35 });
  const side = part(l, m, r, n, -27.4, -25.6, { roof: "lean", up: "front", storeys: 2, over: 0.25 });
  kit.body([main, side], { dress: (q) => (q.side === "right" || q.side === "back" ? guess(2, q.long) : plain) });
  west(l, (s + m) / 2, -26.5, -24.9, 0.75);
  for (const x of [1.05, 4, 7.7]) south(s, l + x, -29.9, -28.3, 0.8);
  west(l, -452.6, -29.7, -28.4, 0.8);
  west(l, -454.4, -32.7, -31.3), west(l, -456.3, -32.7, -31.3);
  belt([l, s], [r, s], -31.3, -31.1);
  door(kit, P(l, n), P(l, s), { x: 6.2, y: Z(floor), w: 0.85, h: 2, light: 0.3, trim, paint: "brown" });
  deck(r, s, -131.9, n, -31.3);
  lean(r, s, -131.8, n, -28.9, -28.5, "left");
  posts([s + 0.1, -456.4, -453.8, n - 0.1].map((y) => [-132, y]), -31.3, -28.9);
}));

// ---- The small false front on the alley, with two tall windows under a white cornice, in CV
// and HM. It is later than the map of 1888 and gone before the Seattle Block. CV and HM look
// almost the same way, so it may be 2 m off from west to east. No side of it shows in CV, so it is shallow here.
register("atf-alley-front", house((k) => {
  const { kit, X, Y, Z, P, trim, plain, guess, part, west } = k, l = -169, r = -166.6, s = -470.5, n = -466.2, top = -31.35;
  const main = part(l + 0.05, s, r, n, -32.1, -32, { roof: "flat", storeys: 1 });
  kit.body([main], { dress: (q) => (q.side === "left" ? plain : guess(1, q.long)) });
  kit.box([X(l), Y(s), Z(-32.2)], [X(l) + 0.15, Y(n), Z(top)], "clapboard/" + k.paint);
  kit.cornice([P(l, n), P(l, s)], Z(top) - 0.3, { high: 0.35, out: 0.35, skin: "white", style: "plain", closed: false });
  west(l, -467.5, -34.2, -32.2, 0.75), west(l, -469, -34.2, -32.2, 0.75);
}));
