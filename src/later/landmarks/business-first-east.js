// The east side of First Avenue, then Front Street, from Pioneer Place to Spring Street:
// the Tremont, Lowman & Hanford, the Scheuermann, Sullivan and Gottstein blocks, the five
// fronts between Columbia and Marion, the Frye Block, the Griffith Block and the Holyoke.
//
// Footprints and storeys are those of the Sanborn map of 1893. The fronts follow the
// photographs of Warner and of Curtis named in the records.
import { register } from "./index.js";
import { arch, arcOf, capital, corners, course, front, open, panels, piece, plainWalls, ring, roofs, shop, slab, slab4, urn } from "./business-kit.js";

const BRICK = "brick/brick", DARK = "brick/darkbrick", BUFF = "brick/tan", STONE = "rustic/sandstone", GRANITE = "rustic/granite", TILE = "plain/terracotta", SMOOTH = "plain/sandstone", WHITE = "plain/white", CREAM = "plain/cream";
const spot = (e, x, o = 0) => e.p(x, 0, o).slice(0, 2);
const setup = (plan) => { const u = plan.q.w / 2, v = plan.q.d / 2; return [u, v, corners([-u, -v, u, v])]; };
const half = (x, y, r, n = 8) => Array.from({ length: n + 1 }, (_, i) => [x - r * Math.cos((i * Math.PI) / n), y + r * Math.sin((i * Math.PI) / n)]);
// A flat ring in relief: roundels, rosettes and scrolls.
const roundel = (kit, p, x, y, r, skin, out = 0.08) => { const at = (i) => { const w = (i * Math.PI) / 5; return [Math.cos(w), Math.sin(w)]; }; for (let i = 0; i < 10; i++) { const [a, b] = at(i), [c, d] = at(i + 1); kit.quad(p(x + a * r * 0.55, y + b * r * 0.55, out), p(x + a * r, y + b * r, out * 0.4), p(x + c * r, y + d * r, out * 0.4), p(x + c * r * 0.55, y + d * r * 0.55, out), skin); } };
// A frieze of scrolls in cast clay.
const scrolls = (kit, p, x0, x1, y0, y1, skin = SMOOTH, field = TILE) => kit.fine(() => {
  kit.bar(p, x0, x1, y0, y1, 0.05, field);
  const h = y1 - y0, n = Math.max(1, Math.round((x1 - x0) / (h * 0.9)));
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; roundel(kit, p, x, y0 + h * 0.5, h * 0.4, skin, 0.13); if (i) kit.bar(p, x - (x1 - x0) / n / 2 - 0.05, x - (x1 - x0) / n / 2 + 0.05, y0 + h * 0.15, y1 - h * 0.15, 0.1, skin); }
});

// ---- Scheuermann Block, three storeys at Cherry Street. Five arches on First Avenue and
// nine on Cherry, light stone in the heads, a board with the clothiers' name round the top.
register("scheuermann-block", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u;
  const z = [0, 5, 8.9, 13], top = 13.9, more = { trim: "brown", deep: 0.3, sill: SMOOTH, bars: "plain/brown" };
  const two = open({ wide: 0.6, low: 0.75, top: 0.85, head: "low", ring: SMOOTH, thick: 0.32, panes: [2, 2], ...more });
  const three = arch({ wide: 0.6, low: 0.7, top: 0.55, ring: SMOOTH, thick: 0.3, panes: [2, 2], ...more });
  const s = shop({ trim: "cream", lit: 0.9 });
  const f = front(kit, a, b, { z, skin: BUFF, cols: [[0.4], ...[0, 1, 2, 3].map((i) => [3.5, i === 1 ? shop({ trim: "maroon", door: 0, lit: 0.5 }) : s, two, three]), [3.5, { ...s, door: 0 }, two, three], [0.7, null]] });
  const low = open({ wide: 0.42, low: 2.7, top: 1.3, panes: [2, 1], trim: "brown", deep: 0.25, lintel: SMOOTH, sill: SMOOTH });
  const g = front(kit, b, c, { z, skin: BUFF, cols: [[0.7, null], [3.5, { ...s, door: 0 }, two, three], [3.5, s, two, three], ...[0, 1, 2, 3, 4, 5, 6].map(() => [3.5, low, two, three]), [0.4]] });
  plainWalls(kit, path, [[2, 5], [3, 0]], z[3], { storeys: 3, first: 5 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[-u + 0.6, 2], [2, v - 0.6]], lights: [[-3, 0, 3, 6], [3, 6, 3, 6]] });
  const line = [a, b, c];
  course(kit, line, z[1] - 0.3, 0.3, 0.2, SMOOTH);
  course(kit, line, z[2] - 0.12, 0.2, 0.14, SMOOTH);
  kit.cornice(line, z[3] - 0.15, { high: 0.75, out: 0.4, skin: SMOOTH, style: "dentil", closed: false });
  // The board, black with white letters.
  for (const [p, q, words] of [[a, b, "H. HERSHBERG & CO."], [b, c, "H. HERSHBERG & CO. CLOTHIERS."]]) { kit.letters(words, p, q, top - 0.1, 1.6, { ink: "white", board: "black", out: 0.12, font: 1 }); kit.quad([...q, top - 0.1], [...p, top - 0.1], [...p, top + 1.5], [...q, top + 1.5], "boards/weathered"); }
  kit.fine(() => {
    // Light infill between the arches of the top storey, as fans under each head.
    for (const e of [f, g]) for (let i = 1; i < e.x.length - 2 + (e === g ? 1 : 0); i++) {
      const m = (e.x[i] + e.x[i + 1]) / 2, r = (e.x[i + 1] - e.x[i]) * 0.3;
      if (m < 0.8) continue;
      kit.bar((x, y, o) => e.p(x, y, o - 0.3), m - r, m + r, 11.25, 11.4, 0.12, "plain/brown");
      for (const k of [-1, 0, 1]) kit.beam(e.p(m, 11.35, -0.24), e.p(m + k * r * 0.7, 11.35 + r * (k ? 0.7 : 1), -0.24), 0.07, 0.07, "plain/brown");
      for (const k of [-1, 1]) kit.bar(e.p, m + k * (r + 0.17) - 0.17, m + k * (r + 0.17) + 0.17, 11.1, 11.36, 0.13, SMOOTH);
    }
    // The corner stands on a round column with a bracket.
    kit.lathe([u - 0.15, -v + 0.15], [[0.5, 0], [0.5, 0.5], [0.34, 0.7], [0.3, 3.7], [0.62, 4.4], [0.7, 4.7], [0.7, 5]], { sides: 12, skin: CREAM });
    kit.lathe([u, -v], [[0.05, 5], [0.55, 5.6], [0.55, 6.6], [0.15, 6.9]], { sides: 10, skin: "plain/tin" });
    kit.sign("W.A. HASBROUCK & CO. DRUGGISTS", spot(f, 0.3), spot(f, f.x[2] - 0.2), 4.12, 0.45, { out: 0.2 });
    kit.sign("H. HERSHBERG & CO.", spot(f, f.x[3]), spot(f, w - 0.8), 4.12, 0.45, { out: 0.2 });
  });
});

// ---- Sullivan Building, four storeys, the same to left and right of a square tower.
register("sullivan-building", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u;
  const z = [0, 5.2, 8.9, 12.6, 17], top = 18.9, more = { trim: "brown", deep: 0.35, sill: SMOOTH };
  const flat3 = open({ n: 3, wide: 0.7, low: 0.8, top: 0.45, lintel: SMOOTH, lintelHigh: 0.24, ...more });
  const great = arch({ wide: 0.86, low: 0.3, top: 0.7, panes: [3, 3], ring: SMOOTH, thick: 0.45, proud: 0.14, bars: "plain/brown", ...more });
  const tall = arch({ n: 2, wide: 0.66, low: 0.8, top: 0.5, up: 2, panes: [2, 3], ring: SMOOTH, thick: 0.35, deep: 0.45, bars: "plain/brown", trim: "brown" });
  const slim3 = open({ n: 3, wide: 0.6, low: 0.4, top: 1.5, head: "round", ring: SMOOTH, thick: 0.2, ...more });
  const s = shop({ trim: "brown", lit: 0.75 }), door = arch({ metres: 2.5, low: 0, top: 0.9, deep: 1.8, panes: [2, 2], lit: 1, skin: STONE });
  const P = [0.8, 0.2], big = [5.4, s, flat3, flat3, great], mid = [4.7, s, tall, slim3];
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[P], big, [P], mid, [[4.6, 0.25], door, { ...flat3, wide: 0.6 }, { ...flat3, wide: 0.6 }, { ...slim3, wide: 0.56 }], mid, [P], big, [P]] });
  plainWalls(kit, path, [[1, 0], [2, 8], [3, 0]], z[4], { storeys: 4, first: 5.2 });
  roofs(kit, path, z[4], top - z[4], { chimneys: [[-u + 0.6, 4], [u - 0.6, 7]], lights: [[-7, 3, 3, 7], [7, 3, 3, 7]], hut: [0, 9] });
  course(kit, [a, b], 4.75, 0.42, 0.34, SMOOTH);
  const side = [[0, f.x[3]], [f.x[6], w]], q = (x, y, o) => f.p(x, y, o);
  // The end bays rise above the middle.
  for (const [x0, x1] of side) {
    slab(kit, f.p, slab4(x0, top, x1, top + 0.9), BRICK, { front: 0.2 });
    kit.bar(f.p, x0, x1, 17, top + 0.02, 0.2, BRICK);
    for (const [y, h, o] of [[top + 0.55, 0.2, 0.5], [top + 0.75, 0.25, 0.65]]) kit.bar(f.p, x0 - 0.1, x1 + 0.1, y, y + h, o, SMOOTH);
    scrolls(kit, (x, y, o) => q(x, y, o + 0.2), x0 + 0.9, x1 - 0.9, 17.4, 18.5);
  }
  for (const [x0, x1] of [[f.x[3], f.x[4]], [f.x[5], f.x[6]]]) { scrolls(kit, f.p, x0 + 0.2, x1 - 0.2, 16.1, 17.1); kit.bar(f.p, x0, x1, top - 0.35, top + 0.05, 0.35, SMOOTH); panels(kit, f.p, x0 + 0.1, x1 - 0.1, 17.5, 18.4, { every: 0.55, skin: DARK }); }
  // The tower.
  const l = -u + f.x[4], r = -u + f.x[5], y1 = 23.6;
  kit.box([l, -v - 0.25, 17], [r, -v + 4.4, y1], BRICK);
  for (const [y, h, o] of [[y1 - 2.1, 0.3, 0.15], [y1 - 0.35, 0.4, 0.4]]) kit.band(corners([l, -v - 0.25, r, -v + 4.4]), y, y + h, o, SMOOTH);
  for (const [x, y] of [[l + 0.4, -v + 0.15], [r - 0.4, -v + 0.15], [l + 0.4, -v + 4], [r - 0.4, -v + 4]]) kit.box([x - 0.42, y - 0.42, y1], [x + 0.42, y + 0.42, y1 + 0.9], SMOOTH), kit.hip([x - 0.42, y - 0.42, x + 0.42, y + 0.42], y1 + 0.9, 0.4, { over: 0.05, skin: SMOOTH });
  kit.cylinder([(l + r) / 2, -v + 2], y1, y1 + 9, 0.09, 0.05, { sides: 6, skin: "white" });
  kit.fine(() => {
    const T = (x, y, o) => f.p(x, y, o + 0.25), x0 = f.x[4], x1 = f.x[5], m = (x0 + x1) / 2;
    // Louvres between slim shafts at the top of the tower.
    for (const s2 of [-1.15, 0, 1.15]) kit.bar(T, m + s2 - 0.36, m + s2 + 0.36, 18.9, 21.2, 0.03, "plain/black"), kit.bar(T, m + s2 - 0.42, m + s2 + 0.42, 21.1, 21.45, 0.12, SMOOTH);
    for (const s2 of [-0.58, 0.58]) kit.cylinder(spot(f, m + s2, 0.38), 18.7, 21, 0.14, 0.12, { sides: 8, skin: SMOOTH, cap: false });
    kit.bar(T, x0, x1, 18.35, 18.7, 0.22, SMOOTH);
    for (const y of [12.1, 8.55]) kit.bar(T, x0 + 0.1, x1 - 0.1, y, y + 0.55, 0.28, SMOOTH);
    // The stone round the door and the name over it.
    ring(kit, T, half(m, 4.3 - 1.25, 1.25), 0.65, STONE, 0.2);
    kit.letters("SULLIVAN", T(m - 1.6, 0, 0).slice(0, 2), T(m + 1.6, 0, 0).slice(0, 2), 4.78, 0.36, { ink: "brown", board: "sandstone", out: 0.14 });
    // Leaves under the springing of the arches, panels between the floors of the end bays.
    for (const i of [0, 2, 6, 8]) capital(kit, (x, y, o) => f.p(x, y, o + 0.2), (f.x[i] + f.x[i + 1]) / 2, 12.2, 0.7, 0.9, 0.2, SMOOTH);
    for (const i of [1, 7]) scrolls(kit, f.p, f.x[i] + 0.15, f.x[i + 1] - 0.15, 8.75, 9.45);
    for (const i of [3, 5]) { const x = [f.x[i], f.x[i + 1]], s3 = (x[1] - x[0]) / 2; for (let k = 0; k < 2; k++) { const at = x[0] + s3 * (k + 0.5), h = s3 * 0.33; kit.bar((X, y, o) => f.p(X, y, o - 0.45), at - h, at + h, 8.85, 9.6, 0.25, SMOOTH); } }
    for (const [i, words] of [[3, "FRISCH BROS."]]) kit.sign(words, spot(f, f.x[i] + 0.2), spot(f, f.x[i + 1] - 0.2), 4.25, 0.42, { out: 0.2 });
  });
});

// ---- Gottstein Block at Columbia Street, later the Brunswick Hotel. The corner is round.
// Flat windows, then arched ones under a corbel course, then flat ones and a rich frieze.
register("gottstein-block", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, r = 2.6, w = 2 * u;
  const turn = [180, 203, 247, 270].map((t) => [-u + r + r * Math.cos((t * Math.PI) / 180), -v + r + r * Math.sin((t * Math.PI) / 180)]), round = [...turn, b, c, d];
  const z = [0, 5, 8.9, 12.9, 16.5], top = 18.4, more = { trim: "brown", deep: 0.3 };
  const cells = (n, low) => [low, open({ n, wide: 0.72, low: 0.55, top: 0.6, sill: SMOOTH, ...more }), open({ n, wide: 0.72, low: 0.5, top: 0.9, head: "round", ring: BRICK, thick: 0.2, ...more }), open({ n, wide: 0.72, low: 0.65, top: 0.6, sill: SMOOTH, ...more })];
  const s = shop({ trim: "black", lit: 0.85 }), P = [0.8, 0.15];
  const f = front(kit, turn[3], b, { z, skin: BRICK, cols: [[P], [4.6, ...cells(2, s)], [P], [7, ...cells(3, s)], [P], [7, ...cells(3, s)], [P]] });
  const lamp = open({ n: 1, wide: 0.5, low: 2.6, top: 1.2, ...more });
  const g = front(kit, d, turn[0], { z, skin: BRICK, cols: [[P], ...[0, 1, 2].flatMap(() => [[4, ...cells(2, lamp)], [P]]), [4.4, ...cells(2, lamp)], [P], [4.6, ...cells(2, s)], [P]] });
  const m = front(kit, turn[1], turn[2], { z, skin: BRICK, cols: [[1, shop({ trim: "black", door: 0, lit: 0.9 }), open({ wide: 0.86, low: 0.55, top: 0.6, ...more }), arch({ wide: 0.86, low: 0.5, top: 0.9, panes: [2, 2], ...more }), open({ wide: 0.92, low: 0.65, top: 0.6, panes: [2, 2], ...more })]] });
  for (const i of [0, 2]) kit.wall(turn[i], turn[i + 1], z[4], kit.facade({ on: "brick", paint: "brick", window: "none", foot: "wall", trim: "brick" }), { relief: false });
  plainWalls(kit, path, [[1, 0], [2, 7]], z[4], { storeys: 4, first: 5 });
  roofs(kit, round, z[4], top - z[4], { chimneys: [[u - 0.6, 3], [2, v - 0.6]], lights: [[-3, 2, 3, 7], [5, 2, 3, 7]], hut: [2, 11] });
  const line = [d, ...turn, b];
  course(kit, line, 4.5, 0.5, 0.35, "plain/black");
  course(kit, line, 8.75, 0.25, 0.2, SMOOTH);
  kit.cornice(line, 12.75, { high: 0.7, out: 0.32, skin: BRICK, style: "corbel", closed: false });
  course(kit, line, 13.5, 0.18, 0.4, SMOOTH);
  kit.cornice(line, top - 0.6, { high: 0.6, out: 0.45, skin: TILE, style: "dentil", closed: false });
  for (const [e, list] of [[f, [1, 3, 5]], [g, [1, 3, 5, 7, 9]]]) for (const i of list) scrolls(kit, e.p, e.x[i] + 0.1, e.x[i + 1] - 0.1, 16.5, 17.7, TILE, DARK);
  scrolls(kit, m.p, 0, m.long, 16.5, 17.7, TILE, DARK);
  // Piers of brick with a light railing between them.
  for (const e of [f, g]) {
    const at = []; for (let i = 0; i < e.x.length - 1; i += 2) at.push((e.x[i] + e.x[i + 1]) / 2);
    for (const x of at) { slab(kit, e.p, slab4(x - 0.45, top - 0.7, x + 0.45, top + 0.75), BRICK, { front: 0.2, back: -0.45 }); slab(kit, e.p, slab4(x - 0.55, top + 0.75, x + 0.55, top + 0.95), SMOOTH, { front: 0.3, back: -0.55 }); }
    for (let i = 1; i < at.length; i++) kit.rail(spot(e, at[i - 1] + 0.45, 0), spot(e, at[i] - 0.45, 0), top, { high: 0.7, pattern: "rail", skin: "white" });
  }
  for (let i = 0; i < 3; i++) kit.rail(turn[i], turn[i + 1], top, { high: 0.7, pattern: "rail", skin: "white" });
  kit.fine(() => {
    for (const [e, list] of [[f, [[1, 2], [3, 3], [5, 3]]], [g, [[1, 2], [3, 2], [5, 2], [7, 2], [9, 2]]]]) for (const [i, n] of list) {
      const x0 = e.x[i], s2 = (e.x[i + 1] - x0) / n;
      panels(kit, e.p, x0 + 0.1, x0 + s2 * n - 0.1, 8.95, 9.35, { every: 0.45 });
      for (let k = 1; k < n; k++) for (const [y0, y1] of [[5.1, 8.3], [9.4, 11.2], [13.7, 15.9]]) kit.cylinder(spot(e, x0 + s2 * k, 0.06), y0, y1, 0.13, 0.13, { sides: 8, skin: BRICK, cap: false }), kit.bar(e.p, x0 + s2 * k - 0.2, x0 + s2 * k + 0.2, y1, y1 + 0.2, 0.24, TILE);
      // Hanging arches over the storey of round heads.
      for (let x = x0 + 0.25; x < x0 + s2 * n - 0.2; x += 0.5) kit.bar(e.p, x - 0.09, x + 0.09, 12.2, 12.8, 0.14, BRICK);
    }
    kit.sign("SAN FRANCISCO SHOE STORE", spot(g, g.x[7]), spot(g, g.x[10]), 4.05, 0.42, { out: 0.2 });
  });
});

// ---- Between Columbia and Marion. The Roxwell at the corner and the Maltby House beside
// it have the same plain style: large windows with flat heads between shallow piers.
const plain = (n, more = {}) => open({ n, wide: 0.62, low: 0.75, top: 0.75, deep: 0.28, trim: "cream", panes: [2, 2], ...more });
register("roxwell-block", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, z = [0, 4.7, 8.4, 11.9], top = 12.9, P = [0.75, 0.14];
  const win = plain(2), s = shop({ trim: "maroon", lit: 0.85 });
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[P], ...[0, 1, 2].flatMap(() => [[5.2, s, win, win], [P]])] });
  const g = front(kit, b, c, { z, skin: BRICK, cols: [[P], [5.4, s, win, win], [P], [5.4, shop({ trim: "maroon", door: 0 }), win, win], ...[0, 1, 2].flatMap(() => [[P], [5.6, open({ wide: 0.3, low: 2, top: 1.2, n: 2, trim: "cream" }), win, win]]), [P]] });
  plainWalls(kit, path, [[2, 5], [3, 0]], z[3], { storeys: 3, first: 4.7 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[-u + 0.6, 0], [0, v - 0.6]], lights: [[-3, 3, 3, 6], [3, 3, 3, 6]] });
  const line = [a, b, c];
  course(kit, line, 4.2, 0.4, 0.35, "plain/maroon");
  kit.cornice(line, z[3] - 0.1, { high: 0.9, out: 0.35, skin: BRICK, style: "corbel", closed: false });
  for (const [p, q, words] of [[a, b, "HYAMS, PAUSON & CO."], [b, c, "HYAMS, PAUSON & CO. CLOTHIERS"]]) { kit.letters(words, p, q, top + 0.05, 1.5, { ink: "white", board: "black", out: 0.02, font: 1 }); kit.quad([...q, top], [...p, top], [...p, top + 1.6], [...q, top + 1.6], "boards/weathered"); }
  kit.fine(() => {
    for (const e of [f, g]) for (let i = 1; i < e.x.length - 1; i += 2) for (const y of [7.7, 8.65, 11.2, 5]) kit.bar(e.p, e.x[i], e.x[i + 1], y, y + 0.16, 0.08, SMOOTH);
    // Two lamps of iron and glass hang at the corner of the second storey.
    for (const [x, y] of [[u + 0.25, -v + 1], [u - 1, -v - 0.25]]) kit.box([x - 0.35, y - 0.35, 5.2], [x + 0.35, y + 0.35, 6.9], "glass/black", { under: true }), kit.hip([x - 0.35, y - 0.35, x + 0.35, y + 0.35], 6.9, 0.35, { over: 0.08, skin: "plain/iron" });
    kit.sign("HYAMS, PAUSON & CO.", spot(f, 0.5), spot(f, w - 0.5), 4.12, 0.5, { out: 0.4 });
    kit.sign("HYAMS, PAUSON & CO.", spot(g, 0.5), spot(g, g.x[4]), 4.12, 0.5, { out: 0.4 });
  });
});
register("maltby-house", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, z = [0, 4.7, 8.4, 11.9], top = 13;
  const win = plain(3, { wide: 0.56 }), s = shop({ trim: "maroon", lit: 0.7 });
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[[0.6, 0.12]], [8, s, win, win], [[0.6, 0.12]], [8, s, win, win], [[0.6, 0.12]]] });
  plainWalls(kit, path, [[1, 0], [2, 5], [3, 0]], z[3], { storeys: 3, first: 4.7 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[-u + 0.6, 3], [u - 0.6, 5]], lights: [[0, 2, 3, 6]] });
  course(kit, [a, b], 4.2, 0.4, 0.3, "plain/maroon");
  kit.cornice([a, b], z[3] + 0.1, { high: 0.9, out: 0.32, skin: BRICK, style: "corbel", closed: false });
  kit.fine(() => {
    for (const i of [1, 3]) for (const y of [7.7, 11.2]) kit.bar(f.p, f.x[i], f.x[i + 1], y, y + 0.18, 0.09, SMOOTH), panels(kit, f.p, f.x[i] + 0.2, f.x[i + 1] - 0.2, y + 0.3, y + 0.6, { every: 0.9, skin: BRICK });
  });
});
// X.L.N.T. Lodgings: windows with low arches, joined by a line of light stone.
register("xlnt-lodgings", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, z = [0, 4.8, 8.6, 12.2], top = 13.4;
  const win = open({ n: 3, wide: 0.52, low: 0.7, top: 0.9, head: "low", ring: SMOOTH, thick: 0.18, deep: 0.3, trim: "brown", panes: [2, 2], sill: SMOOTH, more: (q, o) => { for (const [x0, x1] of [[o.l - 0.75, o.l - 0.15], [o.r + 0.15, o.r + 0.75]]) kit.bar(q, x0, x1, o.spring - 0.02, o.spring + 0.16, 0.07, SMOOTH); } });
  const f = front(kit, a, b, { z, skin: DARK, cols: [[[0.6, 0.12]], [8, shop({ trim: "black" }), win, win], [[0.6, 0.12]], [8, shop({ trim: "black" }), win, win], [[0.6, 0.12]]] });
  plainWalls(kit, path, [[1, 0], [2, 5], [3, 0]], z[3], { storeys: 3, first: 4.8 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[-u + 0.6, 1], [u - 0.6, 5]], lights: [[0, 3, 3, 6]] });
  course(kit, [a, b], 4.3, 0.42, 0.35, "plain/black");
  course(kit, [a, b], 8.45, 0.18, 0.12, SMOOTH);
  kit.cornice([a, b], z[3] + 0.05, { high: 1.1, out: 0.4, skin: DARK, style: "corbel", closed: false });
  kit.fine(() => {
    for (const i of [1, 3]) panels(kit, f.p, f.x[i] + 0.1, f.x[i + 1] - 0.1, 8.1, 8.4, { every: 0.35, skin: BRICK });
    // The board on an iron arm over the walk.
    const x = f.x[2] + 0.2; kit.beam(f.p(x, 6.9, 0), f.p(x, 6.9, 1.9), 0.06, 0.06, "plain/iron");
    kit.box([-u + x - 0.05, -v - 1.8, 5.5], [-u + x + 0.05, -v - 0.2, 6.8], WHITE, { under: true });
    const A = [-u + x + 0.06, -v - 1.8], B = [-u + x + 0.06, -v - 0.2], C = [-u + x - 0.06, -v - 0.2], D = [-u + x - 0.06, -v - 1.8];
    for (const [p, q] of [[A, B], [C, D]]) kit.letters("X.L.N.T.", p, q, 6.15, 0.55, { ink: "black", board: "white", out: 0.02 }), kit.letters("ROOMS", p, q, 5.55, 0.55, { ink: "black", board: "white", out: 0.02 });
  });
});
// Odd Fellows Hall: striped shafts of brick and stone, a tall gable on pilasters.
register("odd-fellows-hall-first", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, z = [0, 5, 8.9, 13], top = 14, S = [0.55, 0.16];
  const win = open({ wide: 0.72, low: 0.6, top: 0.7, deep: 0.4, trim: "cream", lintel: SMOOTH, sill: SMOOTH }), wide = open({ n: 2, wide: 0.8, low: 0.6, top: 0.7, deep: 0.4, trim: "cream", lintel: SMOOTH, sill: SMOOTH });
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[S], [1.7, shop({ trim: "cream", door: 0 }), win, win], [S], [3, shop({ trim: "cream" }), wide, wide], [S], [1.7, shop({ trim: "cream" }), win, win], [S]] });
  plainWalls(kit, path, [[1, 0], [2, 3], [3, 0]], z[3], { storeys: 3, first: 5 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[u - 0.6, 3]], lights: [[0, 3, 2.4, 6]] });
  kit.cornice([a, b], z[3] - 0.2, { high: 1.2, out: 0.6, skin: SMOOTH, style: "bracket", every: 0.6, closed: false });
  course(kit, [a, b], 4.4, 0.6, 0.4, "plain/maroon");
  // The gable.
  const x0 = f.x[2] - 0.1, x1 = f.x[5] + 0.1, m = w / 2, e = top + 2.3;
  slab(kit, f.p, slab4(x0, top, x1, e), BRICK, { front: 0.05, back: -0.6 });
  slab(kit, f.p, [[x0 - 0.25, e], [x1 + 0.25, e], [m, e + 1.9]], BRICK, { front: 0.12, back: -0.6 });
  for (const [p, q] of [[[x0 - 0.35, e - 0.02], [m, e + 1.95]], [[m, e + 1.95], [x1 + 0.35, e - 0.02]]]) kit.beam(f.p(...p, 0.1), f.p(...q, 0.1), 0.7, 0.2, SMOOTH);
  kit.bar(f.p, x0 - 0.3, x1 + 0.3, e - 0.25, e, 0.4, SMOOTH);
  kit.fine(() => {
    for (const i of [0, 2, 4, 6]) for (let y = 5.2; y < 12.6; y += 0.62) if (y < 8.2 || y > 8.9) kit.bar(f.p, f.x[i] - 0.02, f.x[i + 1] + 0.02, y, y + 0.3, 0.24, SMOOTH);
    for (const x of [x0 + 0.25, m - 0.95, m + 0.95, x1 - 0.25]) kit.bar(f.p, x - 0.2, x + 0.2, top, e - 0.25, 0.2, SMOOTH);
    for (const x of [f.x[0] + 0.3, f.x[7] - 0.3]) kit.bar(f.p, x - 0.3, x + 0.3, top, top + 0.8, 0.2, SMOOTH), urn(kit, spot(f, x, -0.05), top + 0.8, 1.1);
    course(kit, [a, b], 8.5, 0.35, 0.25, SMOOTH);
    // Columns of iron before the shop.
    for (const i of [0, 2, 4, 6]) kit.cylinder(spot(f, (f.x[i] + f.x[i + 1]) / 2, 0.3), 0.5, 4, 0.13, 0.11, { sides: 10, skin: CREAM }), kit.bar(f.p, (f.x[i] + f.x[i + 1]) / 2 - 0.22, (f.x[i] + f.x[i + 1]) / 2 + 0.22, 4, 4.4, 0.5, CREAM);
    kit.letters("I.O.O.F.", spot(f, m - 0.85), spot(f, m + 0.85), top + 1.1, 0.5, { ink: "brown", board: "sandstone", out: 0.22 });
  });
});
// The hall beside it: light, two pairs of tall arched windows on each floor.
register("society-hall-first", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, z = [0, 4.9, 8.7, 12.6], top = 13.4, SKIN = "plain/buff";
  const pair = open({ n: 2, wide: 0.6, low: 0.65, top: 0.9, head: "round", deep: 0.35, trim: "brown", ring: SMOOTH, thick: 0.22, panes: [1, 2] });
  const f = front(kit, a, b, { z, skin: SKIN, cols: [[0.9], [2.9, shop({ trim: "brown", door: 0 }), pair, pair], [1.4], [2.9, shop({ trim: "brown" }), pair, pair], [0.9]] });
  plainWalls(kit, path, [[1, 0], [2, 3], [3, 5]], z[3], { storeys: 3, first: 4.9, skin: BRICK });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[u - 0.6, 0]], lights: [[0, 3, 2.4, 6]] });
  kit.cornice([a, b], z[3] - 0.1, { high: 0.95, out: 0.55, skin: SMOOTH, style: "dentil", closed: false });
  course(kit, [a, b], 4.45, 0.45, 0.35, "plain/brown");
  for (const y of [5.35, 7.35, 8.55, 9.15, 11.2]) course(kit, [a, b], y, 0.16, 0.08, SMOOTH);
});

// ---- Frye Block at Marion Street, the Hotel Stevens: five white storeys, windows with low
// arches under hoods, a deep cornice with urns and an iron cresting.
register("frye-block", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, SKIN = "plain/white";
  const z = [0, 4.9, 8.6, 12.1, 15.6, 19.1], top = 20.2;
  const win = open({ wide: 0.46, low: 0.6, top: 0.8, head: "low", deep: 0.25, trim: "brown", panes: [2, 2], sill: WHITE });
  const s = shop({ trim: "white", lit: 0.75 }), P = [0.75, 0.16], col = (k, low, long = 4) => [long, low, k, k, k, k];
  const f = front(kit, a, b, { z, skin: SKIN, cols: [[P], ...[1, 2, 2, 2, 1, 2, 2, 2, 1].flatMap((n, i) => [col(n > 1 ? { ...win, wide: 0.54 } : { ...win, wide: 0.56 }, i === 4 ? arch({ metres: 2.2, low: 0, top: 1.2, deep: 1.4, panes: [2, 2], lit: 1 }) : s, 3.3), [P]])] });
  const g = front(kit, b, c, { z, skin: SKIN, cols: [[P], col(win, { ...s, door: 0 }, 3.6), ...[0, 1, 2, 3, 4, 5].flatMap((i) => [[P], col(win, i > 3 ? shop({ trim: "white", door: 0 }) : open({ wide: 0.3, low: 2.2, top: 1.4, trim: "brown" }), 3.6)]), [P]] });
  plainWalls(kit, path, [[2, 9], [3, 7]], z[5], { storeys: 5, first: 4.9, skin: BRICK });
  roofs(kit, path, z[5], top - z[5], { chimneys: [[-u + 0.6, 2], [-u + 0.6, 10], [4, v - 0.6], [-6, v - 0.6]], lights: [[-7, 2, 4, 7], [7, 2, 4, 7]], hut: [0, 9] });
  const line = [a, b, c];
  course(kit, line, 4.45, 0.45, 0.4, WHITE);
  for (const y of z.slice(2, 5)) course(kit, line, y - 0.05, 0.2, 0.22, WHITE);
  kit.cornice(line, z[5] - 0.3, { high: 1.35, out: 0.85, skin: WHITE, style: "bracket", every: 0.8, closed: false });
  kit.fine(() => {
    for (const e of [f, g]) {
      const n = e.x.length - 1, q = (x, y, o) => e.p(x, y, o + 0.16);
      for (let i = 0; i < n; i += 2) {
        const m = (e.x[i] + e.x[i + 1]) / 2;
        for (const y of z.slice(2, 6)) kit.bar(q, m - 0.42, m + 0.42, y - 0.55, y - 0.2, 0.12, WHITE);
        kit.bar(q, m - 0.3, m + 0.3, z[5] - 0.2, top + 0.2, 0.9, WHITE);
        if (i % 4 === 0 || n < 12) { kit.bar((x, y, o) => e.p(x, y, o + 0.3), m - 0.35, m + 0.35, top + 0.1, top + 0.75, 0.3, WHITE); urn(kit, spot(e, m, 0.3), top + 0.75, 1.35, WHITE); }
      }
      // Hoods over the windows.
      for (let i = 1; i < n; i += 2) for (let k = 1; k < 5; k++) {
        const m = (e.x[i] + e.x[i + 1]) / 2, h = (e.x[i + 1] - e.x[i]) * (e === f ? 0.27 : 0.23), t = z[k + 1] - 0.8;
        ring(kit, e.p, arcOf(m - h - 0.08, m + h + 0.08, t - 0.26, t + 0.03, 5), 0.24, WHITE, 0.2);
        for (const s2 of [-1, 1]) kit.bar(e.p, m + s2 * (h + 0.2) - 0.11, m + s2 * (h + 0.2) + 0.11, t - 0.8, t - 0.22, 0.14, WHITE);
        kit.bar(e.p, m - 0.1, m + 0.1, t, t + 0.42, 0.26, WHITE);
      }
    }
    for (const [p, q] of [[a, b], [b, c]]) kit.rail(p, q, top + 0.05, { high: 0.8, pattern: "cresting", skin: "white" });
    kit.letters("HOTEL STEVENS", spot(f, f.x[9] - 1), spot(f, f.x[10] + 1), 4.48, 0.38, { ink: "black", board: "white", out: 0.44 });
  });
  kit.cylinder([0, -v + 2], z[5], z[5] + 10, 0.1, 0.05, { sides: 6, skin: "white" });
});

// ---- Griffith Block, three white storeys in three parts, a pediment over the middle one.
register("griffith-block", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, SKIN = "plain/white", z = [0, 4.6, 8.2, 11.6], top = 12.8, P = [0.6, 0.15];
  const win = (n) => open({ n, wide: 0.5, low: 0.75, top: 0.65, deep: 0.25, trim: "brown", lintel: WHITE, sill: WHITE }), s = shop({ trim: "cream" });
  const f = front(kit, a, b, { z, skin: SKIN, cols: [[P], [5.2, s, win(3), win(3)], [P], [5.6, s, win(4), win(4)], [P], [5.2, s, win(3), win(3)], [P]] });
  plainWalls(kit, path, [[1, 2], [2, 5], [3, 0]], z[3], { storeys: 3, first: 4.6 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[-u + 0.6, 1], [u - 0.6, 4]], lights: [[0, 3, 3, 6]] });
  course(kit, [a, b], 4.15, 0.4, 0.35, CREAM);
  course(kit, [a, b], 8.1, 0.18, 0.18, WHITE);
  kit.cornice([a, b], z[3] - 0.05, { high: 1.2, out: 0.6, skin: WHITE, style: "bracket", every: 0.7, closed: false });
  slab(kit, f.p, slab4(f.x[3] + 0.6, top, f.x[4] - 0.6, top + 0.8), WHITE, { front: 0.1 });
  slab(kit, f.p, [[f.x[3] + 0.3, top + 0.8], [f.x[4] - 0.3, top + 0.8], [w / 2, top + 2.1]], WHITE, { front: 0.25 });
  kit.fine(() => {
    for (const i of [0, 2, 4, 6]) for (const y of [7.6, 11]) kit.bar(f.p, f.x[i] - 0.08, f.x[i + 1] + 0.08, y, y + 0.4, 0.28, WHITE);
    panels(kit, f.p, w / 2 - 1.6, w / 2 + 1.6, top + 0.2, top + 0.65, { every: 1.6, skin: CREAM, out: 0.16 });
    for (const x of [0.3, w - 0.3]) urn(kit, spot(f, x), top, 1, WHITE);
  });
});

// ---- Holyoke Block at Spring Street, five storeys. Stone posts below, brick between bands
// of stone above, windows in twos, a plain cornice that leans out.
register("holyoke-block", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u;
  const z = [0, 5.2, 9, 12.8, 16.5, 20.2], top = 21.9, more = { deep: 0.4, trim: "brown", sill: SMOOTH };
  const win = open({ n: 2, wide: 0.72, low: 0.55, top: 0.6, lintel: SMOOTH, lintelHigh: 0.26, ...more }), last = arch({ n: 2, wide: 0.72, low: 0.55, top: 0.5, panes: [1, 2], ...more });
  const s = shop({ trim: "brown", lit: 0.8 }), P = (o = 0.12) => [[0.75, o], { skin: STONE }], up = (n) => [win, win, win, { ...win, n }].map((x) => ({ ...x, n }));
  const f = front(kit, a, b, { z: [5.2, ...z.slice(2)].map((y) => y), skin: BRICK, cols: [[[1.1, 0.12]], [2.6, ...up(2)], [0.45], [2.6, ...up(2)], [0.45], [2.6, ...up(2)], [[0.9, 0.12]], [2.6, ...up(2)], [0.45], [2.6, ...up(2)], [[0.9, 0.12]]] });
  const under = front(kit, a, b, { z: [0, 5.2], skin: STONE, cols: [[[1.1, 0.14]], [8.7, s], [[0.9, 0.14]], [5.65, { ...s }], [[0.9, 0.14]]] });
  const low = open({ n: 2, wide: 0.5, low: 2.4, top: 0.8, ...more, skin: STONE });
  const g = front(kit, d, a, { z, skin: BRICK, base: STONE, cols: [P(), ...[0, 1, 2, 3, 4, 5].flatMap((i) => [[4.2, i === 1 ? arch({ metres: 2.2, low: 1.8, top: 0.5, deep: 1.2, panes: [2, 2], skin: STONE }) : low, ...up(3)], P(0.1)]), [3.4, { ...s, door: 0 }, win, win, win, last], [[1.1, 0.12], { skin: STONE }]] });
  plainWalls(kit, path, [[1, 0], [2, 5]], z[5], { storeys: 5, first: 5.2 });
  roofs(kit, path, z[5], top - z[5], { chimneys: [[u - 0.6, 3], [2, v - 0.6]], lights: [[1, 2, 4, 8]], hut: [3, 11] });
  const line = [d, a, b];
  for (const y of [5, 8.85, 12.65, 16.35]) course(kit, line, y, 0.32, 0.2, SMOOTH);
  // The cornice: a slope of iron with a rib over every pier.
  course(kit, line, 20.1, 0.35, 0.25, SMOOTH);
  const A = -u, V = -v, lean = (p, q, r2, t) => kit.quad(p, q, r2, t, "plain/brown");
  lean([A, V, 20.45], [u, V, 20.45], [u, V - 0.75, 21.7], [A - 0.75, V - 0.75, 21.7]);
  lean([A, v, 20.45], [A, V, 20.45], [A - 0.75, V - 0.75, 21.7], [A - 0.75, v, 21.7]);
  kit.band(line, 21.7, 22, 0.8, "plain/brown", { closed: false });
  kit.plane([[u, V, 20.45], [u, V, 21.7], [u, V - 0.75, 21.7]], "plain/brown"), kit.plane([[A, v, 21.7], [A, v, 20.45], [A - 0.75, v, 21.7]], "plain/brown");
  kit.fine(() => {
    for (const [e, list] of [[f, [0, 6, 10]], [g, [0, 2, 4, 6, 8, 10, 12, 14]]]) for (const i of list) { const x = (e.x[i] + e.x[i + 1]) / 2; kit.beam(e.p(x, 20.4, 0.05), e.p(x, 21.72, 0.8), 0.4, 0.16, "plain/brown"); for (const y of [8.2, 12, 15.7, 19.4]) capital(kit, (X, y2, o) => e.p(X, y2, o + 0.1), x, y, 0.75, 0.6, 0.14, SMOOTH); }
    for (const y of [1, 2, 3, 4]) for (const x of [0.55, under.x[2] + 0.45, w - 0.45]) kit.bar(under.p, x - 0.55, x + 0.55, y - 0.85, y - 0.05, 0.3, STONE);
  });
});

// ---- Lowman & Hanford, printers and stationers, in its first form: four storeys, arches
// only at the top, five roundels, and the long board on the roof.
register("lowman-hanford", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, z = [0, 5.4, 9, 12.4, 16.6], top = 17.4;
  const win = open({ n: 4, wide: 0.7, low: 0.7, top: 0.55, deep: 0.35, trim: "brown", sill: SMOOTH, lintel: SMOOTH, lintelHigh: 0.2 }), last = { ...win, head: "round", top: 1.2, low: 0.6, lintel: undefined, ring: BUFF, thick: 0.34, proud: 0.12 };
  const f = front(kit, a, b, { z, skin: BUFF, cols: [[0.5], [8.7, shop({ trim: "brown", lit: 0.85 }), win, win, last], [0.5]] });
  plainWalls(kit, path, [[1, 2], [2, 3], [3, 0]], z[4], { storeys: 4, first: 5.4 });
  roofs(kit, path, z[4], top - z[4], { chimneys: [[u - 0.6, 3]], lights: [[0, 3, 2.6, 6]] });
  kit.cornice([a, b], z[4] + 0.1, { high: 0.75, out: 0.35, skin: SMOOTH, style: "dentil", closed: false });
  // The board, higher in the middle.
  const board = { front: 0.05, back: -0.1, edge: SMOOTH };
  slab(kit, f.p, slab4(0, top, w, top + 1.38), "plain/slate", board);
  slab(kit, f.p, [[w * 0.18, top + 1.38], [w * 0.82, top + 1.38], [w * 0.8, top + 2.1], [w / 2, top + 2.35], [w * 0.2, top + 2.1]], "plain/slate", board);
  kit.letters("STATIONERY & PRINTING CO.", spot(f, 0.15), spot(f, w - 0.15), top + 0.55, 0.72, { ink: "white", board: "slate", out: 0.1 });
  kit.fine(() => {
    kit.letters("LOWMAN & HANFORD", spot(f, w * 0.21), spot(f, w * 0.79), top + 1.38, 0.62, { ink: "white", board: "slate", out: 0.1 });
    kit.letters("LITHOGRAPHING", spot(f, w * 0.25), spot(f, w * 0.75), top + 0.08, 0.42, { ink: "white", board: "slate", out: 0.1 });
    for (let i = 0; i < 5; i++) { const x = 0.6 + ((w - 1.2) * i) / 4; roundel(kit, f.p, x, 15.95, 0.36, SMOOTH, 0.12); }
    kit.bar(f.p, 0, w, 4.45, 5.35, 0.14, TILE);
    kit.letters("LOWMAN & HANFORD", spot(f, 1.2), spot(f, w - 1.2), 4.6, 0.6, { ink: "sandstone", board: "terracotta", out: 0.17 });
    kit.bar(f.p, 0, w, 5.35, 5.55, 0.3, SMOOTH), kit.bar(f.p, 0, w, 4.3, 4.45, 0.3, SMOOTH);
    for (let i = 0; i <= 4; i++) kit.bar(f.p, f.x[1] + ((f.x[2] - f.x[1]) * i) / 4 - 0.38, f.x[1] + ((f.x[2] - f.x[1]) * i) / 4 + 0.38, 14.15, 14.35, 0.16, SMOOTH);
  });
});

// ---- Tremont Building, later the Howard: a tall base of rough stone, then wide windows,
// then great arches, and a parapet of sunk squares.
register("tremont-building", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, z = [0, 6.8, 10.4, 15], top = 17;
  const more = { deep: 0.4, trim: "brown", bars: "plain/brown", sill: SMOOTH }, wide = open({ wide: 0.8, low: 0.7, top: 0.6, panes: [3, 2], ...more }), great = arch({ wide: 0.84, low: 0.5, top: 0.9, panes: [3, 3], ring: BRICK, thick: 0.55, proud: 0.14, ...more });
  const stone = { skin: STONE }, gate = arch({ wide: 0.84, low: 0, top: 0.8, deep: 0.7, skin: STONE, inside: kit.facade({ on: "glass", paint: "brown", trim: "brown", bays: 3, storeys: 2, window: "none", lit: 0.7 }) });
  const f = front(kit, a, b, { z, skin: BRICK, base: STONE, cols: [[0.5, stone], [3.9, open({ n: 2, wide: 0.6, low: 4, top: 0.7, panes: [1, 2], skin: STONE, trim: "brown", deep: 0.4 }), wide, great], [0.5, stone], [3.9, gate, wide, great], [0.5, stone], [3.9, gate, wide, great], [0.5, stone]] });
  plainWalls(kit, path, [[1, 0], [2, 4], [3, 0]], z[3], { storeys: 3, first: 6.8 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[-u + 0.6, 2], [u - 0.6, 4]], lights: [[0, 3, 3, 6]] });
  course(kit, [a, b], 6.65, 0.35, 0.25, SMOOTH);
  course(kit, [a, b], 10.2, 0.25, 0.2, SMOOTH);
  kit.cornice([a, b], z[3] - 0.1, { high: 0.7, out: 0.35, skin: BRICK, style: "corbel", closed: false });
  course(kit, [a, b], top - 0.2, 0.3, 0.3, BRICK);
  kit.fine(() => {
    // The way in under the stone wall at the left.
    kit.bar(f.p, f.x[1] + 0.5, f.x[2] - 0.5, 0, 3.2, 0.03, "plain/black"), kit.bar(f.p, f.x[1] + 0.2, f.x[2] - 0.2, 3.2, 3.8, 0.2, STONE);
    for (const i of [3, 5]) { const m = (f.x[i] + f.x[i + 1]) / 2, r = (f.x[i + 1] - f.x[i]) * 0.42; ring(kit, f.p, half(m, 6 - r, r, 10), 0.6, STONE, 0.16); }
    for (const [x0, x1] of [[0.3, w * 0.33], [w * 0.67, w - 0.3]]) for (const y of [15.75, 16.25]) panels(kit, f.p, x0, x1, y, y + 0.36, { every: 0.62, skin: DARK });
    for (const i of [1, 3, 5]) for (const s of [0, 1]) kit.bar(f.p, f.x[i + s] - 0.42, f.x[i + s] + 0.42, 12.4, 12.65, 0.18, SMOOTH);
    kit.letters("TREMONT", spot(f, w / 2 - 1.9), spot(f, w / 2 + 1.9), 15.75, 0.85, { ink: "brown", board: "sandstone", out: 0.12 });
  });
});
