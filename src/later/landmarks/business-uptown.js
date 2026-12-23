// Business blocks round the edge of the old centre: the Starr-Boyd Building at the bend of
// First Avenue, the Colman Building, the Colonial Block, and those farther north, the Hotel
// Diller, the Arlington, the Brooklyn and the Masonic Temple.
//
// Footprints and storeys are those of the Sanborn map of 1893. The fronts follow the
// photographs named in the records.
import { register } from "./index.js";
import { arch, arcOf, capital, corners, course, front, open, panels, piece, plainWalls, ring, roofs, shop, slab, slab4, urn } from "./business-kit.js";

const BRICK = "brick/brick", DARK = "brick/darkbrick", PALE = "brick/tan", STONE = "rustic/sandstone", TILE = "plain/terracotta", SMOOTH = "plain/sandstone", WHITE = "plain/white", CREAM = "plain/cream";
const spot = (e, x, o = 0) => e.p(x, 0, o).slice(0, 2);
const setup = (plan) => { const u = plan.q.w / 2, v = plan.q.d / 2; return [u, v, corners([-u, -v, u, v])]; };
const arcAt = (x, y, r, n = 8) => Array.from({ length: n + 1 }, (_, i) => [x - r * Math.cos((i * Math.PI) / n), y + r * Math.sin((i * Math.PI) / n)]);

// ---- Starr-Boyd Building, four storeys across the bend. A dome over the door, rows of
// tall arches on both sides of it, a wide bay under a great arch at the south end.
register("starr-boyd", (kit, record, plan) => {
  const path = plan.q.ring ?? setup(plan)[2], [a, b] = path;
  const z = [0, 5.4, 9.4, 13.2, 17], top = 18.3, more = { trim: "brown", deep: 0.35 };
  const flat = (n, wide = 0.6) => open({ n, wide, low: 0.6, top: 0.8, ...more, sill: BRICK });
  const tall = open({ n: 3, wide: 0.6, low: 0.7, top: 0.9, up: 2, head: "round", ring: BRICK, thick: 0.3, proud: 0.16, panes: [1, 4], ...more });
  const s = shop({ trim: "black", lit: 0.75 }), P = [0.6, 0.18];
  const great = open({ n: 3, wide: 0.86, low: 0.6, top: 1.5, ...more }), small = arch({ wide: 0.5, low: 0.7, top: 1.2, panes: [1, 2], ring: BRICK, thick: 0.3, ...more });
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[P], [6.6, s, flat(3), { ...small, n: 3, wide: 0.62 }, great], [P], [6.4, s, flat(3), tall], [P], [2.8, arch({ metres: 1.7, low: 0, top: 1.4, deep: 1.6, panes: [2, 2], lit: 1 }), flat(1, 0.66), arch({ wide: 0.6, low: 0.4, top: 0.9, panes: [2, 2], ring: BRICK, thick: 0.4, ...more }), flat(1, 0.62)], [P], [5.2, s, flat(3), tall], [P], [2, s, flat(1, 0.55), small, flat(1, 0.55)], [[0.5, 0.18]]] });
  plainWalls(kit, path, [[1, 0], [2, 3], [3, 9]], z[4], { storeys: 4, first: 5.4 });
  roofs(kit, path, z[4], top - z[4], { chimneys: [[2, 2], [-8, 2]], lights: [[-2, -6, 3, 6]] });
  course(kit, [a, b], 4.85, 0.55, 0.35, "plain/black");
  for (const y of [9.05, 9.3]) course(kit, [a, b], y, 0.16, 0.14, BRICK);
  kit.cornice([a, b], z[4] - 0.05, { high: 0.7, out: 0.4, skin: BRICK, style: "dentil", closed: false });
  // The south end is carried up round its great arch.
  slab(kit, f.p, slab4(f.x[0], top, f.x[2] + 0.6, 21), BRICK, { front: 0.12, back: -0.5 });
  kit.bar(f.p, f.x[0], f.x[3], 20.7, 21, 0.4, BRICK);
  // The dome of tin over the door.
  const m = (f.x[5] + f.x[6]) / 2, at = kit.onWall(a, b)(m, 0, -1.9), h = 1.95;
  kit.lathe(at.slice(0, 2), [[h * 1.36, top - 0.2], [h * 1.36, top + 0.9], [h * 1.45, top + 1], [h * 1.2, top + 1.9], [h * 0.75, top + 2.6], [0.2, top + 3.1], [0.12, top + 3.6], [0.02, top + 5.4]], { sides: 4, skin: "plain/tin", turn: Math.PI / 4 });
  slab(kit, f.p, slab4(f.x[4], 16.9, f.x[7], top + 1), BRICK, { front: 0.22 });
  const posts = [f.x[2] + 0.3, f.x[4] + 0.3, f.x[6] + 0.3, f.x[8] + 0.3, f.x[11] - 0.25];
  for (const [i, x] of posts.entries()) { const y = i === 0 ? 21.9 : top + 1.9; slab(kit, f.p, slab4(x - 0.32, 16, x + 0.32, y), BRICK, { front: 0.32, back: -0.35 }); slab(kit, f.p, slab4(x - 0.42, y, x + 0.42, y + 0.25), SMOOTH, { front: 0.42, back: -0.45 }); }
  for (const x of [f.x[3] + 2, f.x[3] + 4.6, f.x[7] + 1.7, f.x[7] + 3.6]) kit.chimney(kit.onWall(a, b)(x, 0, -0.7).slice(0, 2), top - 0.6, top + 0.9, { wide: 1, deep: 0.8, skin: BRICK });
  kit.fine(() => {
    // The great arch is blind, with a small one inside, over a band of leaves.
    const M = (f.x[1] + f.x[2]) / 2;
    ring(kit, f.p, arcAt(M, 15.9, 2.55, 12), 0.75, BRICK, 0.22);
    ring(kit, f.p, arcAt(M, 15.9, 1.05, 8), 0.3, BRICK, 0.14);
    for (const s2 of [-1, 1]) panels(kit, f.p, M + s2 * 2.95 - 0.45, M + s2 * 2.95 + 0.45, 14.9, 15.9, { every: 0.3 });
    panels(kit, f.p, f.x[1], f.x[2], 12.75, 13.35, { every: 0.45 });
    // Panels between the two rows of the tall arches, shafts between them.
    for (const i of [3, 7]) for (let k = 0; k < 3; k++) { const x0 = f.x[i] + ((f.x[i + 1] - f.x[i]) * k) / 3, w = (f.x[i + 1] - f.x[i]) / 3; kit.bar((x, y, o) => f.p(x, y, o - 0.35), x0 + w * 0.2, x0 + w * 0.8, 12.75, 13.5, 0.2, TILE); if (k) kit.cylinder(spot(f, x0, 0.08), 9.6, 14.9, 0.16, 0.15, { sides: 8, skin: BRICK, cap: false }), capital(kit, f.p, x0, 14.7, 0.4, 0.5, 0.24, TILE); }
    // The field of small squares round the arch over the door.
    for (const [x0, x1] of [[f.x[5] - 0.3, f.x[5] + 0.5], [f.x[6] - 0.5, f.x[6] + 0.3]]) for (let y = 9.7; y < 12.4; y += 0.36) panels(kit, f.p, x0, x1, y, y + 0.26, { every: 0.27, out: 0.24 });
    kit.bar(f.p, f.x[4], f.x[7], 9.2, 9.6, 0.4, BRICK), kit.bar(f.p, f.x[4], f.x[7], 12.85, 13.15, 0.4, BRICK);
    panels(kit, f.p, f.x[5] + 0.2, f.x[6] - 0.2, 17.3, 18.6, { every: 1.2, out: 0.3 });
    panels(kit, f.p, f.x[9] + 0.1, f.x[10] - 0.1, 17.1, 18, { every: 0.9, out: 0.2 });
    ring(kit, f.p, arcAt(m, 4 - 0.85, 0.85), 0.35, SMOOTH, 0.2);
    for (const s2 of [-1.25, 1.25]) kit.cylinder(spot(f, m + s2, 0.2), 0, 3, 0.14, 0.13, { sides: 8, skin: TILE }), capital(kit, f.p, m + s2, 2.9, 0.4, 0.4, 0.34, SMOOTH);
    kit.letters("STARR-BOYD", spot(f, f.x[5]), spot(f, f.x[6]), 4.45, 0.34, { ink: "sandstone", board: "terracotta", out: 0.1 });
  });
});

// ---- The first Colman Building: two storeys and a basement, light in colour, with round
// arches in both storeys on Columbia Street and behind the shops on First Avenue.
register("colman-building", (kit, record, plan) => {
  const [u, v] = setup(plan), SKIN = "plain/buff", w = 2 * u, z = [0, 4.9, 9], top = 9.9, back = -v + 15.8;
  const more = { trim: "brown", deep: 0.35, ring: CREAM, thick: 0.22, panes: [2, 2] };
  const one = arch({ wide: 0.5, low: 0.55, top: 0.8, ...more }), s = shop({ trim: "olive", lit: 0.7 });
  const path = corners([-u, -v, u, back]), [a, b, c, d] = path;
  // Seven stores of 9 metres and the way in between them, 2.4 metres before the rest in height.
  const unit = [[9.1, s, { ...one, n: 3 }], [0.5]];
  const f = front(kit, a, b, { z, skin: SKIN, trim: "cream", cols: [[[0.6, 0.12]], ...[0, 1, 2, 3].flatMap(() => unit), [[4.6, 0.25], arch({ metres: 2.6, low: 0, top: 0.8, deep: 1.6, panes: [2, 2], lit: 1 }), { ...one, n: 2 }], [0.5], ...[0, 1, 2].flatMap(() => unit)] });
  // The south end runs the whole depth of the lot, and its street side has arches below too.
  const S1 = -u + 17.4, N1 = u - 16.6;
  const g = front(kit, [-u, v], [-u, -v], { z, skin: SKIN, trim: "cream", cols: [[[0.5, 0.12]], ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(() => [[3.4, arch({ wide: 0.58, low: 0.5, top: 0.7, ...more }), one]]), [[0.5, 0.12]], [5.2, s, { ...one, wide: 0.42 }], [[0.6, 0.12]]] });
  const h = front(kit, [u, -v], [u, v], { z, skin: SKIN, trim: "cream", cols: [[[0.6, 0.12]], [5.2, s, { ...one, wide: 0.42 }], [[0.5, 0.12]], ...[0, 1, 2, 3, 4, 5, 6, 7].map(() => [3.4, arch({ wide: 0.58, low: 0.5, top: 0.7, ...more }), one]), [[0.5, 0.12]]] });
  // Behind: ends and middle of two storeys, stores of one storey between them.
  const wall = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys: 2, first: 4.9, lit: 0.25, foot: "wall" });
  const rear = (l, r, tall) => { const box = corners([l, back - 0.1, r, v]), y = tall ? z[2] : 4.9; for (const i of [1, 2, 3]) if (!((l < -u + 0.1 && i === 3) || (r > u - 0.1 && i === 1))) kit.wall(box[i], box[(i + 1) % 4], y, { ...wall, storeys: tall ? 2 : 1, bays: i === 2 ? Math.max(1, Math.round((r - l) / 3.8)) : 4 }); roofs(kit, box, y, 0.8, { cap: "sandstone", lights: tall ? [] : [[(l + r) / 2, 4, 2.2, 5]] }); };
  const cuts = [-u, S1, S1 + 7.9, S1 + 16.9, S1 + 23.6, S1 + 32.3, N1, u];
  cuts.slice(1).forEach((r, i) => rear(cuts[i], r, i % 2 === 0));
  kit.wall(c, d, z[2], { ...wall, bays: 16 });
  roofs(kit, path, z[2], top - z[2], { skin: BRICK, chimneys: [[-18, -10], [4, -10], [20, -10]], lights: [[-26, -10, 3, 6], [-8, -10, 3, 6], [14, -10, 3, 6], [27, -10, 3, 6]] });
  const line = [[-u, v], a, b, [u, v]];
  course(kit, line, 4.45, 0.45, 0.35, "plain/olive");
  kit.cornice(line, z[2] - 0.1, { high: 0.75, out: 0.35, skin: CREAM, style: "dentil", closed: false });
  slab(kit, f.p, slab4(f.x[9], top - 0.4, f.x[10], top + 0.9), SKIN, { front: 0.28 });
  kit.bar(f.p, f.x[9] - 0.15, f.x[10] + 0.15, top + 0.75, top + 1, 0.45, CREAM);
  kit.fine(() => {
    for (const e of [f, g, h]) for (const x of e.x.slice(1, -1)) kit.bar(e.p, x - 0.22, x + 0.22, 4.95, z[2] - 0.1, 0.1, SKIN);
    kit.letters("COLMAN BUILDING", spot(f, f.x[9] + 0.3), spot(f, f.x[10] - 0.3), 8.95, 0.4, { ink: "brown", board: "buff", out: 0.3 });
    kit.sign("PUGET SOUND SAVINGS BANK", spot(f, f.x[1]), spot(f, f.x[2]), 4.42, 0.46, { out: 0.4 });
  });
});

// ---- Hotel Diller, four storeys. The corner is cut, with a stone door below and a bay
// window through three storeys above it. A pediment stands over the middle of the front.
register("hotel-diller", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, r = 2.3, e0 = [-u, -v + r], e1 = [-u + r, -v], round = [e0, e1, b, c, d], w = 2 * u - r;
  const z = [0, 4.7, 8.3, 11.9, 15.4], top = 16.9, more = { trim: "white", deep: 0.25, sill: SMOOTH, lintel: SMOOTH, lintelHigh: 0.3 };
  const four = open({ n: 4, wide: 0.6, low: 0.75, top: 0.6, ...more }), three = { ...four, n: 3 }, s = shop({ trim: "black", lit: 0.7 }), P = [0.55, 0.16];
  const f = front(kit, e1, b, { z, skin: BRICK, cols: [[P], [6.6, s, four, four, four], [P], [6, s, four, four, four], [P], [6, shop({ trim: "black", door: 0, lit: 0.6 }), four, four, four], [P]] });
  const one = open({ wide: 0.5, low: 0.75, top: 0.6, ...more }), pane = open({ wide: 0.5, low: 1, top: 0.7, ...more });
  const g = front(kit, d, e0, { z, skin: BRICK, cols: [[P], ...[0, 1, 2].map(() => [2, null, one, one, one]), [P], ...[1, 1, 1, 0, 1, 1, 1].map((x) => [2.1, x ? pane : null, one, one, one]), [3.6], [P]] });
  // The cut corner and its door.
  const m = front(kit, e0, e1, { z: [0, 4.7], skin: BRICK, base: STONE, cols: [[1, arch({ metres: 1.7, low: 0, top: 0.95, deep: 1, panes: [2, 2], lit: 1, skin: SMOOTH, ring: SMOOTH, thick: 0.55, proud: 0.16 })]] });
  kit.wall(e0, e1, z[4] - 4.7, kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "none" }), { from: 4.7, foot: 0, relief: false });
  // The bay: five sides that come forward from the cut.
  const mid = [(e0[0] + e1[0]) / 2, (e0[1] + e1[1]) / 2], o = [[-1.6, 0.05], [-1.35, 0.75], [-0.75, 1.35], [0.75, 1.35], [1.35, 0.75], [1.6, 0.05]].map(([x, y]) => m.p(m.long / 2 + x, 0, y).slice(0, 2));
  const light = kit.facade({ on: "plain", paint: "cream", trim: "white", window: "sash", bays: 1, storeys: 3, first: 3.6, lit: 0.5 });
  for (let i = 0; i < 5; i++) kit.wall(o[i], o[i + 1], z[4] - 4.9, i === 0 || i === 4 ? { ...light, bays: 0 } : light, { from: 4.9, foot: 0 });
  kit.flat(o, 4.9, SMOOTH);
  kit.flat([...o].reverse(), 4.92, SMOOTH);
  for (const y of [4.75, 8.1, 11.7, 15.2]) kit.band(o, y, y + 0.35, 0.16, CREAM, { closed: false });
  kit.flat(o, z[4] + 0.05, "tarroof/tar");
  plainWalls(kit, path, [[1, 0], [2, 6]], z[4], { storeys: 4, first: 4.7 });
  roofs(kit, round, z[4], top - z[4], { chimneys: [[u - 0.6, 3], [2, v - 0.6], [-u + 0.8, 5]], lights: [[0, 2, 3, 6]], hut: [5, 7] });
  const line = [d, e0, ...o, e1, b];
  course(kit, [d, e0], 4.45, 0.2, 0.1, SMOOTH);
  course(kit, [e1, b], 4.3, 0.4, 0.35, "plain/black");
  kit.cornice(line, z[4] - 0.35, { high: 1.35, out: 0.7, skin: SMOOTH, style: "bracket", every: 0.6, closed: false });
  kit.fine(() => {
    // Under every window a small sunk panel on two brackets.
    for (const [e, list] of [[f, [[1, 4], [3, 4], [5, 4]]], [g, [1, 2, 3, 5, 6, 7, 8, 9, 10, 11].map((i) => [i, 1])]]) for (const [i, n] of list) for (let k = 0; k < n; k++) for (const y of [8.45, 12.05]) { const s2 = (e.x[i + 1] - e.x[i]) / n, x = e.x[i] + s2 * (k + 0.5); kit.bar(e.p, x - s2 * 0.28, x + s2 * 0.28, y, y + 0.3, 0.07, DARK); }
    for (const e of [f, g]) for (const y of [7.55, 11.2, 14.75]) kit.bar(e.p, 0, e === g ? g.x[12] : e.long, y, y + 0.12, 0.08, SMOOTH);
    for (const i of [0, 2, 4, 6]) for (const y of [4.75, 8, 11.6]) capital(kit, f.p, (f.x[i] + f.x[i + 1]) / 2, y, 0.55, 0.7, 0.36, TILE);
    kit.letters("HOTEL DILLER", spot(f, f.x[3] + 0.8), spot(f, f.x[4] - 0.8), 8.38, 0.42, { ink: "brown", board: "sandstone", out: 0.13 });
    for (const x of [f.x[2] + 0.27, f.x[6] + 0.27]) urn(kit, spot(f, x, 0.2), top, 0.9);
  });
  // The pediment.
  const x0 = f.x[3] + 1.3, x1 = f.x[4] - 1.3;
  slab(kit, f.p, slab4(x0, top - 0.5, x1, top + 1.5), BRICK, { front: 0.4 });
  slab(kit, f.p, [[x0 - 0.35, top + 1.5], [x1 + 0.35, top + 1.5], [(x0 + x1) / 2, top + 2.9]], SMOOTH, { front: 0.6 });
  kit.fine(() => panels(kit, f.p, x0 + 0.3, x1 - 0.3, top + 0.5, top + 1.2, { every: 0.6, out: 0.48 }));
});

// ---- The Arlington, or Gilmore and Kirkman Building, four storeys on First Avenue and
// seven on the alley. Pairs of windows between slim shafts, the uppermost arched, a corbelled
// cornice, and at the corner a round tower with a lantern and a tall cone.
register("arlington-hotel", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, r = 2.3;
  const z = [0, 5, 8.6, 12.2, 16.2], top = 17.7, more = { trim: "brown", deep: 0.3, sill: SMOOTH };
  const two = open({ n: 2, wide: 0.66, low: 0.7, top: 0.7, lintel: SMOOTH, lintelHigh: 0.2, ...more }), last = open({ n: 2, wide: 0.66, low: 0.6, top: 0.95, head: "round", ring: DARK, thick: 0.24, ...more });
  const s = shop({ trim: "black", lit: 0.65 }), P = (o = 0.12) => [[0.42, o]], cells = (low) => [low, two, two, last];
  const e = [u - r, -v], n = [u, -v + r];
  const f = front(kit, a, e, { z, skin: BRICK, cols: [P(), [2.6, arch({ metres: 1.6, low: 0, top: 1, deep: 1.2, panes: [2, 2], ring: SMOOTH, thick: 0.4, lit: 1 }), two, two, last], P(), ...[0, 1, 2, 3, 4, 5, 6].flatMap((i) => [[4, ...cells(i % 3 === 1 ? shop({ trim: "black", door: 0, lit: 0.5 }) : s)], P()])] });
  const low = open({ n: 1, wide: 0.24, low: 0.7, top: 1.3, head: "low", ring: SMOOTH, thick: 0.2, trim: "brown" });
  const g = front(kit, n, c, { z, skin: BRICK, cols: [P(), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [[3.4, ...cells(i ? low : null)], P()])] });
  // Below First Avenue, where the ground falls to the alley.
  const cellar = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "arch", storeys: 3, first: 3.4, bays: 8, lit: 0.2, foot: "wall" });
  // They stand a hand before the plain foot of the walls above.
  const o = 0.08, low1 = [n[0] + o, n[1]], low2 = [c[0] + o, c[1] + o], low3 = [d[0], d[1] + o];
  kit.wall(low1, low2, 10.2, cellar, { from: -10.2 }), kit.wall(low2, low3, 10.2, { ...cellar, bays: 9 }, { from: -10.2 });
  plainWalls(kit, path, [[2, 9], [3, 4]], z[4], { storeys: 4, first: 5 });
  // The corner below the tower.
  kit.wall(e, b, 5, kit.facade({ on: "brick", paint: "brick", trim: "black", ground: "shop", first: 5, door: 15, lit: 0.6 })), kit.wall(b, n, 5, kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "none", foot: "wall" }));
  roofs(kit, [a, e, n, c, d], z[4], top - z[4], { chimneys: [[-u + 0.6, 4], [-u + 0.6, 11], [4, v - 0.6]], lights: [[-10, 1, 3, 6], [-2, 1, 3, 6], [7, 1, 3, 6]], hut: [0, 11] });
  course(kit, [a, b, c], 4.55, 0.45, 0.32, SMOOTH);
  for (const y of [8.5, 12.1]) { course(kit, [a, e], y, 0.18, 0.16, SMOOTH); course(kit, [n, c], y, 0.18, 0.16, SMOOTH); }
  for (const [p, q] of [[a, e], [n, c]]) kit.cornice([p, q], z[4] - 0.1, { high: 1.35, out: 0.6, skin: SMOOTH, style: "corbel", every: 0.55, closed: false });
  // The tower.
  const at = [u - r, -v + r], R = 2.75, side = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "arch", bays: 1, storeys: 1, lit: 0.45 });
  const ringOf = (rad, k = 12) => Array.from({ length: k }, (_, i) => { const t = ((i + 0.5) * 2 * Math.PI) / k; return [at[0] + rad * Math.cos(t), at[1] + rad * Math.sin(t)]; });
  const wide = ringOf(R / Math.cos(Math.PI / 12));
  for (let i = 0; i < 12; i++) for (const [k, y] of [5, 8.6, 12.2].entries()) { const t = (((i + 1) * 30) % 360), seen = t > 250 || t < 20, bare = !seen || t === 300; kit.wall(wide[i], wide[(i + 1) % 12], z[k + 2] - y + (k === 2 ? 1.7 : 0), { ...side, bays: bare ? 0 : 1, window: k === 2 ? "arch" : "lintel", first: z[k + 2] - y }, { from: y, foot: 0 }); }
  kit.lathe(at, [[1.2, 4.3], [2.1, 4.6], [R + 0.12, 5], [R + 0.12, 5.2]], { sides: 12, skin: SMOOTH });
  for (const y of [8.5, 12.1]) kit.band(wide, y, y + 0.2, 0.12, SMOOTH);
  kit.lathe(at, [[R + 0.05, 16.4], [R + 0.4, 17.1], [R + 0.4, 17.9], [R - 0.2, 18]], { sides: 24, skin: SMOOTH });
  const eight = kit.turret({ at, wide: 4.7, sides: 8, from: 17.9, high: 3.9, facade: { ...side, window: "lintel" }, roof: "cone", rise: 8.6, skin: "slateroof/slateroof", trim: "sandstone", over: 0.35, bell: 0.1, finial: 2 });
  kit.fine(() => {
    for (const p of eight.path) kit.post(p, 17.9, 22.3, 0.34, "brick/brick"), kit.lathe(p, [[0.28, 22.3], [0.02, 22.9]], { sides: 6, skin: SMOOTH });
    // The slim shafts between the pairs run through three storeys.
    for (const q of [f, g]) for (let i = 0; i < q.x.length - 1; i += 2) { const x = (q.x[i] + q.x[i + 1]) / 2; kit.bar(q.p, x - 0.16, x + 0.16, 5.1, 15.4, 0.26, BRICK); for (const y of [4.95, 15.2]) kit.bar(q.p, x - 0.24, x + 0.24, y, y + 0.4, 0.36, SMOOTH); }
    for (const q of [f, g]) for (let i = 1; i < q.x.length - 1; i += 2) for (const y of [8.75, 12.35]) panels(kit, q.p, q.x[i] + 0.3, q.x[i + 1] - 0.3, y, y + 0.3, { every: 1.4 });
    // A pointed post where the tower meets the corner of the lot.
    kit.box([u - 0.45, -v - 0.12, 0], [u + 0.12, -v + 0.45, 13.4], BRICK), kit.hip([u - 0.5, -v - 0.17, u + 0.17, -v + 0.5], 13.4, 1.1, { over: 0.05, skin: SMOOTH });
    kit.letters("ARLINGTON", spot(f, 0.2), spot(f, f.x[3]), 4.58, 0.38, { ink: "brown", board: "sandstone", out: 0.35 });
  });
});

// ---- The Brooklyn, a narrow brick front on Second Avenue and a long one uphill on
// University Street: flat windows, then arches, then small arches under a deep frieze.
register("brooklyn-building", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, z = [0, 4.9, 8.9, 12.8, 16.2], top = 18, more = { trim: "brown", deep: 0.35 };
  const two = (n) => open({ n, wide: 0.72, low: 0.6, top: 0.7, panes: [2, 2], sill: SMOOTH, ...more }), big = (n) => arch({ n, wide: 0.74, low: 0.5, top: 0.75, panes: [2, 2], ring: PALE, thick: 0.4, proud: 0.12, bars: "plain/brown", ...more }), small = (n) => open({ n, wide: 0.56, low: 0.6, top: 0.7, head: "round", ring: PALE, thick: 0.2, ...more });
  const f = front(kit, a, b, { z, skin: PALE, cols: [[[0.9, 0.12], { skin: STONE }], [7.5, shop({ trim: "brown", lit: 0.7 }), two(3), big(3), small(6)], [[0.9, 0.12], { skin: STONE }]] });
  const low = open({ wide: 0.36, low: 2, top: 1, skin: PALE, ...more });
  const g = front(kit, d, a, { z, skin: PALE, cols: [[[0.7, 0.12]], [6, open({ metres: 1.5, low: 0.6, top: 0.8, trim: "brown" }), two(3), small(3), small(4)], [[0.6, 0.12]], [2.8, arch({ metres: 1.8, low: 0, top: 1, deep: 1, panes: [2, 2], ring: STONE, thick: 0.5 }), two(1), big(1), small(2)], [[0.6, 0.12]], ...[0, 1, 2, 3, 4].map(() => [3.2, low, two(1), big(1), small(2)]), [3, shop({ trim: "brown", door: 15 }), two(1), big(1), small(2)], [[0.9, 0.12], { skin: STONE }]] });
  plainWalls(kit, path, [[1, 7], [2, 2]], z[4], { storeys: 4, first: 4.9 });
  roofs(kit, path, z[4], top - z[4], { chimneys: [[u - 0.6, 2], [u - 0.6, 10]], lights: [[0, 2, 2.6, 6]], hut: [0, 11] });
  const line = [d, a, b];
  course(kit, line, 4.45, 0.4, 0.3, TILE);
  course(kit, line, 12.6, 0.22, 0.18, SMOOTH);
  kit.cornice(line, z[4], { high: 0.7, out: 0.3, skin: PALE, style: "corbel", closed: false });
  kit.cornice(line, z[4] + 0.95, { high: 0.85, out: 0.45, skin: PALE, style: "dentil", closed: false });
  kit.fine(() => {
    kit.letters("BROOKLYN", spot(f, 0.9), spot(f, w - 0.9), 8.32, 0.72, { ink: "white", board: "tan", out: 0.14 });
    for (const y of [1, 2, 3, 4]) for (const x of [0.43, w - 0.43]) kit.bar(f.p, x - 0.45, x + 0.45, y - 0.9, y - 0.06, 0.28, STONE);
    for (let i = 0; i <= 3; i++) capital(kit, f.p, 0.9 + 2.5 * i, 11, 0.55, 0.35, 0.18, SMOOTH);
    for (const i of [4, 6, 7, 8, 9, 10, 11]) kit.bar(g.p, g.x[i] - 0.25, g.x[i] + 0.25, 5, 11.2, 0.14, PALE), kit.bar(g.p, g.x[i] - 0.32, g.x[i] + 0.32, 11.1, 11.35, 0.22, SMOOTH);
  });
});

// ---- Masonic Temple at Second and Pike, three storeys. Rough stone below, great arches
// round the corner, an arcade along Second Avenue.
register("masonic-temple", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u;
  const z = [0, 5.1, 9.4, 14.2], top = 15.6, more = { trim: "brown", deep: 0.4 };
  const wide = open({ wide: 0.6, low: 0.8, top: 0.6, panes: [3, 2], sill: BRICK, ...more }), great = arch({ wide: 0.66, low: 0.5, top: 0.9, panes: [3, 2], ring: BRICK, thick: 0.75, proud: 0.18, bars: "plain/brown", ...more });
  const s = shop({ trim: "brown", lit: 0.75 }), P = (o = 0.2) => [[0.9, o], { skin: STONE }];
  const f = front(kit, a, b, { z, skin: BRICK, base: STONE, cols: [P(), [6.6, s, wide, great], P(), [12.4, s, open({ n: 6, wide: 0.62, low: 0.7, top: 0.7, head: "round", ring: BRICK, thick: 0.3, ...more }), open({ n: 6, wide: 0.64, low: 0.3, top: 1.8, sill: SMOOTH, ...more })], P(), [8.4, s, open({ n: 2, wide: 0.52, low: 0.8, top: 0.6, panes: [2, 2], sill: BRICK, ...more }), arch({ n: 2, wide: 0.56, low: 0.5, top: 1.1, panes: [2, 2], ring: BRICK, thick: 0.5, ...more })], P()] });
  const six = (n, low) => [low, open({ n, wide: 0.6, low: 0.8, top: 0.6, sill: BRICK, ...more }), open({ n, wide: 0.6, low: 0.5, top: 1.1, head: "round", ring: BRICK, thick: 0.34, proud: 0.14, ...more })];
  const cellar = (n) => open({ n, wide: 0.42, low: 1.6, top: 1, skin: STONE, ...more });
  const g = front(kit, d, a, { z, skin: BRICK, base: STONE, cols: [P(), [4.4, arch({ metres: 2.4, low: 0.4, top: 0.6, deep: 1.2, panes: [2, 2], skin: STONE }), open({ n: 2, wide: 0.55, low: 0.8, top: 0.6, ...more }), open({ n: 2, wide: 0.55, low: 0.6, top: 1.2, ...more })], P(), ...[0, 1, 2].flatMap((i) => [[4.4, ...six(2, i ? { ...cellar(2), wide: 0.34 } : { skin: STONE })], [0.4, { skin: STONE }]]), [9.6, ...six(5, cellar(4))], P(), [6.6, open({ metres: 4.6, low: 1.1, top: 0.7, panes: [1, 1], skin: STONE, ...more }), wide, great], P()] });
  plainWalls(kit, path, [[1, 6], [2, 7]], z[3], { storeys: 3, first: 5.1 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[u - 0.6, 0], [0, v - 0.6]], lights: [[-5, 2, 3, 7], [6, 2, 3, 7]], hut: [0, 12] });
  const line = [d, a, b];
  course(kit, line, 4.7, 0.4, 0.3, SMOOTH);
  kit.cornice(line, z[3] + 0.5, { high: 0.7, out: 0.3, skin: BRICK, style: "corbel", closed: false });
  course(kit, line, top - 0.15, 0.25, 0.3, SMOOTH);
  for (const [e, list] of [[f, [0, 2, 4, 6]], [g, [0, 2, 4, 6, 9, 11]]]) for (const i of list) { const x = (e.x[i] + e.x[i + 1]) / 2; slab(kit, e.p, slab4(x - 0.45, 13.9, x + 0.45, top + 0.7), BRICK, { front: 0.36, back: -0.45 }); slab(kit, e.p, [[x - 0.52, top + 0.7], [x + 0.52, top + 0.7], [x, top + 1.1]], SMOOTH, { front: 0.42, back: -0.5 }); }
  kit.fine(() => {
    // Woven brick under the great arches, and light clay panels over the flat windows.
    for (const [e, i] of [[f, 1], [g, g.x.length - 3]]) for (let y = 8.85; y < 9.8; y += 0.24) panels(kit, e.p, e.x[i] + 0.2, e.x[i + 1] - 0.2, y, y + 0.16, { every: 0.3, skin: DARK });
    panels(kit, f.p, f.x[3] + 0.2, f.x[4] - 0.2, 12.7, 14, { every: 1.9, skin: TILE });
    for (let k = 0; k < 6; k++) kit.bar(f.p, f.x[3] + ((k + 0.5) * (f.x[4] - f.x[3])) / 6 - 0.35, f.x[3] + ((k + 0.5) * (f.x[4] - f.x[3])) / 6 + 0.35, 13, 13.7, 0.14, SMOOTH);
    for (const i of [0, 2, 4, 6]) for (let y = 0; y < 4.6; y += 0.95) kit.bar(f.p, f.x[i] - 0.05, f.x[i + 1] + 0.05, y, y + 0.86, 0.38, STONE);
    for (const i of [2, 4]) capital(kit, f.p, (f.x[i] + f.x[i + 1]) / 2, 4.6, 1, 0.9, 0.42, SMOOTH);
    kit.letters("MASONIC TEMPLE", spot(f, f.x[3] + 1), spot(f, f.x[4] - 1), 4.72, 0.36, { ink: "brown", board: "sandstone", out: 0.33 });
  });
});

// ---- Colonial Block, two storeys of wood that the fire did not reach: quoined strips of
// white between the windows, and a balustrade with urns round the roof.
register("colonial-block", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, SKIN = "clapboard/tan", z = [0, 4.4, 8], top = 9;
  const more = { trim: "white", deep: 0.12, low: 0.8, top: 0.75, lintel: WHITE, sill: WHITE, panes: [1, 2] }, one = open({ wide: 0.56, ...more }), three = open({ n: 3, wide: 0.72, ...more }), s = shop({ trim: "brown", lit: 0.75 }), Q = [0.55, 0.06];
  const f = front(kit, a, b, { z, skin: SKIN, trim: "white", cols: [[Q], [6.2, s, three], [Q], [6.2, s, three], [Q], [6.2, s, three], [Q], [6.2, s, { ...one, n: 2, wide: 0.46 }], [Q], [6.6, s, { ...one, n: 2, wide: 0.5 }], [Q]] });
  const g = front(kit, b, c, { z, skin: SKIN, trim: "white", cols: [[Q], [2.6, s, null], [5.6, open({ metres: 1.2, ...more, low: 2.6, top: 0.9 }), { ...one, n: 3, wide: 0.62 }], [Q], [3.4, open({ metres: 1.4, low: 0, top: 1.4, trim: "white", panes: [2, 1], lit: 0.8 }), arch({ metres: 1.2, low: 0.6, top: 0.6, panes: [2, 2], trim: "white", ring: WHITE, thick: 0.2, deep: 0.12 })], [2]] });
  for (const [p, q, n] of [[c, d, 9], [d, a, 0]]) kit.wall(p, q, z[2], kit.facade({ on: "clapboard", paint: "tan", trim: "white", window: "sash", storeys: 2, first: 4.4, bays: n, lit: 0.25 }));
  kit.flat(path, z[2] + 0.2, "tarroof/tar");
  const line = [a, b, c];
  kit.quad([...c, 8], [...d, 8], [...d, 8.9], [...c, 8.9], SKIN), kit.quad([...d, 8], [...a, 8], [...a, 8.9], [...d, 8.9], SKIN);
  for (const [p, q] of [[a, b], [b, c]]) kit.quad([...p, 8], [...q, 8], [...q, 8.9], [...p, 8.9], WHITE);
  course(kit, line, 4, 0.4, 0.28, WHITE);
  kit.cornice(line, 8.15, { high: 0.75, out: 0.5, skin: "white", style: "dentil", closed: false });
  kit.chimney([4, 3], 8, 10.6), kit.chimney([-6, 3], 8, 10.6), kit.chimney([14, 2], 8, 10.6);
  for (const [e, at] of [[f, [0, 2, 4, 6, 8, 10]], [g, [0, 3, 5]]]) {
    const xs = at.map((i) => (e.x[i] + e.x[Math.min(i + 1, e.x.length - 1)]) / 2);
    for (let i = 1; i < xs.length; i++) kit.rail(spot(e, xs[i - 1], 0.2), spot(e, xs[i], 0.2), 8.95, { high: 0.85, pattern: "cross", skin: "white" });
    for (const x of xs) kit.bar((p, y, o) => e.p(p, y, o + 0.02), x - 0.17, x + 0.17, 8.9, 9.95, 0.36, WHITE), urn(kit, spot(e, x, 0.2), 9.95, 1, WHITE);
  }
  kit.fine(() => {
    // Quoins on the strips.
    for (const [e, list] of [[f, [0, 2, 4, 6, 8, 10]], [g, [0, 3]]]) for (const i of list) for (let y = 4.5; y < 7.9; y += 0.5) kit.bar(e.p, e.x[i], e.x[i + 1], y, y + 0.42, 0.14, WHITE);
    // The door upstairs on Columbia Street, under its small pediment.
    const m = (g.x[4] + g.x[5]) / 2;
    for (const s2 of [-1, 1]) kit.bar(g.p, m + s2 - 0.16, m + s2 + 0.16, 0, 3.2, 0.3, WHITE);
    kit.bar(g.p, m - 1.4, m + 1.4, 3.2, 3.5, 0.6, WHITE);
    slab(kit, g.p, [[m - 1.5, 3.5], [m + 1.5, 3.5], [m, 4.2]], WHITE, { front: 0.6, back: 0 });
  });
});
