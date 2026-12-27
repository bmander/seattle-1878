// The west side of Second Avenue from Cherry Street to Marion: the building of the
// Washington Territory Investment Company, the Downs and the Hinckley blocks, the Haller
// Building, the Douthitt Building and the Epler Block, all of 1889 and 1890.
//
// Footprints, storeys and the heights of the walls (46, 62, 75, 65, 52 and 64 feet) are
// those of the Sanborn map of 1893. The fronts follow the photographs by Warner and Curtis
// named in the records. The rear walls, the roofs and the colours of the brick are guesses.
import { register } from "./index.js";
import { arch, ball, bend, capital, corners, course, front, open, panels, piece, piers, plainWalls, readWall, ring, roofs, sash, shop, slab, slab4, urn } from "./business-kit.js";

const BRICK = "brick/brick", DARK = "brick/darkbrick", STONE = "rustic/sandstone", TILE = "plain/terracotta", SMOOTH = "plain/sandstone";
const spot = (e, x, o = 0) => e.p(x, 0, o).slice(0, 2);

// ---- Washington Territory Investment Company, with the Washington National Bank on the corner.
register("washington-territory-investment", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path;
  const z = [0, 4.9, 9, 13.2], top = 14.6, rib = { sill: SMOOTH, deep: 0.35 };
  const tall = (n) => [open({ n, wide: 0.62, low: 0.85, top: 0.75, ...rib }), open({ n, wide: 0.62, low: 0.5, top: 0.75, head: "round", ring: BRICK, thick: 0.24, ...rib })];
  const pair = (low) => [low, open({ n: 2, wide: 0.7, low: 0.85, top: 0.75, ...rib, panes: [2, 2] }), open({ n: 2, wide: 0.7, low: 0.5, top: 0.75, head: "round", ring: BRICK, thick: 0.28, ...rib, panes: [2, 2] })];
  const bank = open({ wide: 0.8, low: 0.8, top: 0.7, panes: [2, 1], lit: 0.9, trim: "brown" }), store = shop({ trim: "brown" });
  const one = [open({ wide: 0.55, low: 0.85, top: 0.7, ...rib, panes: [2, 2] }), arch({ wide: 0.55, low: 0.6, top: 0.8, ring: BRICK, ...rib, panes: [2, 2], bars: TILE })];
  const f = front(kit, a, b, { z, skin: BRICK, trim: "sandstone", cols: [[0.5], [5.4, bank, ...tall(4)], [0.6], [4.6, open({ wide: 0.5, low: 0.05, top: 0.8, deep: 1.5, panes: [2, 2], lit: 1 }), ...tall(3)], [0.6], [6, store, ...tall(4)], [0.5]] });
  const g = front(kit, d, a, { z, skin: BRICK, trim: "sandstone", cols: [[0.4], ...[0, 1, 2, 3, 4].flatMap(() => [[5, ...pair(open({ wide: 0.8, low: 0.8, top: 0.8, panes: [2, 1], lit: 0.6, trim: "brown" }))], [0.6]]), [3.8, bank, ...one], [0.5]] });
  plainWalls(kit, path, [[1, 0], [2, 5]], z[3], { storeys: 3, first: 4.9 });
  roofs(kit, path, z[3], top - z[3], { chimneys: [[-2, v - 0.6], [u - 0.6, 6]], lights: [[1, 3, 2.4, 5]], hut: [3, 10] });
  const line = [d, a, b];
  course(kit, line, 4.5, 0.42, 0.2, SMOOTH);
  course(kit, line, z[3] - 0.35, 0.25, 0.14, TILE);
  kit.cornice(line, z[3] + 0.1, { high: 0.6, out: 0.3, skin: BRICK, style: "corbel", closed: false });
  kit.fine(() => {
    piers(kit, f.p, f.x.slice(1, -1).map((x, i) => x + (i % 2 ? -0.02 : 0.02)), 5, z[3] - 0.4, { wide: 0.3, out: 0.13 });
    for (const x of [f.x[0] + 0.28, f.x[7] - 0.28]) kit.bar(f.p, x - 0.26, x + 0.26, 5, z[3], 0.16, BRICK);
    for (let i = 1; i < g.x.length - 1; i += 2) kit.bar(g.p, (g.x[i - 1] + g.x[i]) / 2 - 0.28, (g.x[i - 1] + g.x[i]) / 2 + 0.28, 0, z[3] - 0.3, 0.15, BRICK);
    for (const i of [1, 3, 5]) panels(kit, f.p, f.x[i] + 0.2, f.x[i + 1] - 0.2, 8.6, 9.2, { every: 0.65, skin: BRICK });
    for (let i = 1; i < 11; i += 2) panels(kit, g.p, g.x[i] + 0.2, g.x[i + 1] - 0.2, 8.6, 9.2, { every: 0.7, skin: BRICK });
    // The stone doorway in the middle of the front.
    for (const x of [f.x[3] + 0.5, f.x[4] - 0.5]) kit.bar(f.p, x - 0.4, x + 0.4, 0, 4.5, 0.35, SMOOTH);
    kit.letters("WASHINGTON NATIONAL BANK", spot(f, f.x[1] + 0.8), spot(f, f.x[2] - 0.8), 2.4, 0.4, { ink: "gold", board: "black", out: -0.2 });
    // The telegraph office on Cherry Street put its name up in one tall board.
    kit.bar(g.p, 0.7, 1.1, 0.8, 6.6, 0.16, "plain/black");
    [..."TELEGRAPH"].forEach((s, i) => kit.letters(s, spot(g, 0.72), spot(g, 1.08), 6 - i * 0.6, 0.5, { ink: "white", board: "black", out: 0.2 }));
  });
  // A pine cone on the corner pier and pointed caps over the doorway bay.
  slab(kit, f.p, slab4(0, top, 0.8, top + 0.9), BRICK, { back: -0.8 });
  kit.lathe([-u + 0.4, -v + 0.4], [[0.22, top + 0.9], [0.38, top + 1.2], [0.36, top + 1.6], [0.02, top + 2.2]], { sides: 8, skin: TILE });
  const m = (f.x[3] + f.x[4]) / 2;
  slab(kit, f.p, [[m - 1.4, top], [m + 1.4, top], [m, top + 2.5]], BRICK, { front: 0.12 });
  for (const s of [-1.9, 1.9]) slab(kit, f.p, slab4(m + s - 0.3, top - 0.2, m + s + 0.3, top + 0.7), BRICK, { front: 0.14, back: -0.5 });
  kit.fine(() => ball(kit, spot(f, m, 0), top + 2.35, 0.3, TILE));
});

// ---- Downs Block: two rows of high arched windows and a deep crown of light corbels.
register("downs-block", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path;
  const z = [0, 4.9, 9.2, 13.6, 16.6], top = 17.4, more = { sill: SMOOTH, ring: SMOOTH, thick: 0.24, deep: 0.35, key: SMOOTH };
  const side = (low) => [low, open({ n: 3, wide: 0.6, low: 0.65, top: 0.75, head: "round", ...more }), open({ n: 3, wide: 0.6, low: 0.5, top: 0.75, head: "round", ...more })];
  const f = front(kit, a, b, { z, skin: BRICK, trim: "sandstone", cols: [[0.5], [6.6, ...side(shop({ trim: "slate" }))], [0.5], [3, open({ wide: 0.6, low: 0.05, top: 1, deep: 1.4, panes: [2, 2], lit: 1 }), open({ wide: 0.56, low: 0.65, top: 0.75, ...more, panes: [2, 2] }), open({ wide: 0.56, low: 0.5, top: 0.9, ...more, panes: [2, 2] }), arch({ wide: 0.62, low: 0.35, top: 0.45, ring: SMOOTH, deep: 0.35, panes: null, inside: kit.facade({ on: "brick", paint: "brick", bays: 0 }) })], [0.5], [6.6, ...side(shop({ trim: "slate" }))], [0.5]] });
  plainWalls(kit, path, [[1, 0], [2, 5], [3, 0]], z[4], { storeys: 4, first: 4.9 });
  roofs(kit, path, z[4], top - z[4], { chimneys: [[u - 0.6, 3], [-u + 0.6, 7]], lights: [[-4, 2, 2, 5], [4, 4, 2, 5]], hut: [0, 9] });
  course(kit, [a, b], 4.5, 0.45, 0.35, "plain/slate");
  kit.cornice([a, b], z[4] - 0.3, { high: 0.9, out: 0.75, skin: "sandstone", style: "bracket", every: 0.8, closed: false });
  kit.fine(() => {
    for (let i = 0; i < 7; i += 2) kit.bar(f.p, f.x[i] + 0.02, f.x[i + 1] - 0.02, 5, z[4] - 0.3, 0.16, BRICK);
    // The corbels are as long as a storey is high, seen from the street.
    for (const [s, e] of [[f.x[1], f.x[2]], [f.x[5], f.x[6]]]) for (let i = 0; i < 9; i++) {
      const x = s + 0.35 + ((e - s - 0.7) * i) / 8;
      kit.bar(f.p, x - 0.13, x + 0.13, 14.7, 16.3, 0.34, SMOOTH), kit.bar(f.p, x - 0.09, x + 0.09, 14.2, 14.7, 0.18, SMOOTH);
    }
    kit.bar(f.p, f.x[1], f.x[6], 13.75, 13.95, 0.14, SMOOTH);
  });
  const [m0, m1] = [f.x[2] - 0.1, f.x[5] + 0.1];
  slab(kit, f.p, slab4(m0, top, m1, top + 1), BRICK, { front: 0.3 });
  slab(kit, f.p, [[m0, top + 1], [m1, top + 1], [(m0 + m1) / 2, top + 2.1]], SMOOTH, { front: 0.36 });
  kit.fine(() => {
    for (const x of [m0, m1]) urn(kit, spot(f, x), top + 1, 1.1);
    kit.letters("DOWNS BLOCK", spot(f, m0 + 0.2), spot(f, m1 - 0.2), top + 0.2, 0.55, { ink: "black", board: "sandstone", out: 0.34 });
  });
});

// ---- Hinckley Block, five storeys and a square dome at Columbia Street, in which
// photographs were printed. White stones break the piers at every floor.
register("hinckley-block", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path;
  const z = [0, 4.9, 8.9, 12.7, 16.5, 20.4], top = 22.2, W = "plain/cream", more = { sill: W, deep: 0.35 };
  const flat = (n) => [1, 1, 1, 1].map(() => open({ n, wide: 0.7, low: 0.7, top: 0.7, lintel: W, lintelHigh: 0.2, ...more }));
  const round = (n) => [1, 1, 1, 1].map(() => open({ n, wide: 0.66, low: 0.65, top: 0.65, head: "round", ring: DARK, thick: 0.2, ...more }));
  const store = shop({ trim: "maroon" });
  const last = (n) => [...round(n).slice(0, 3), arch({ wide: 0.82, low: 0.3, top: 0.4, ring: W, thick: 0.25, panes: [4, 2], bars: TILE, deep: 0.4 })];
  const f = front(kit, a, b, { z, skin: BRICK, trim: "cream", lit: 0.4, cols: [[0.6], [6.4, store, ...round(4)], [0.7], [6.6, store, ...flat(3)], [0.7], [4.4, open({ wide: 0.5, low: 0.05, top: 0.8, deep: 1.5, panes: [2, 2], lit: 1 }), ...flat(2)], [0.7], [6.6, store, ...flat(3)], [0.7], [6.4, store, ...last(3)], [0.6]] });
  const g = front(kit, b, c, { z, skin: BRICK, trim: "cream", lit: 0.4, cols: [[0.6], [6, store, ...last(3)], [0.7], [6, store, ...flat(2)], [0.7], [6, open({ n: 2, wide: 0.6, low: 1.4, top: 0.9, ...more }), ...flat(2)], [0.7], [6, open({ n: 2, wide: 0.6, low: 1.4, top: 0.9, ...more }), ...flat(2)], [0.6]] });
  plainWalls(kit, path, [[2, 8], [3, 0]], z[5], { storeys: 5, first: 4.9 });
  roofs(kit, path, z[5], top - z[5], { chimneys: [[-u + 0.6, 5], [-7, v - 0.6], [6, v - 0.6]], lights: [[-8, 3, 3, 6], [3, 4, 3, 6]], hut: [-2, 10] });
  const line = [a, b, c];
  course(kit, line, 4.5, 0.4, 0.3, "plain/maroon");
  for (const y of z.slice(2, 5)) course(kit, line, y - 0.1, 0.18, 0.1, DARK);
  kit.cornice(line, z[5] + 0.05, { high: 1.1, out: 0.6, skin: BRICK, style: "corbel", closed: false });
  kit.fine(() => {
    for (const e of [f, g]) for (let i = 0; i < e.x.length - 1; i += 2) {
      const [x0, x1] = [e.x[i] + 0.04, e.x[i + 1] - 0.04], m = (x0 + x1) / 2;
      kit.bar(e.p, x0, x1, 5, z[5], 0.2, BRICK);
      for (const y of z.slice(1, 6)) kit.bar(e.p, m - 0.36, m + 0.36, y + (y < 6 ? 0.2 : -0.35), y + (y < 6 ? 0.9 : 0.45), 0.34, W);
    }
    for (const i of [2, 4, 6]) urn(kit, spot(f, (f.x[i] + f.x[i + 1]) / 2, -0.1), top, 1.5, W);
    kit.sign("HINCKLEY BLOCK", spot(f, f.x[5] + 0.3), spot(f, f.x[6] - 0.3), 4.25, 0.45, { out: 0.35 });
    kit.sign("WARNER & RANDOLPH PHOTOGRAPHERS", spot(f, f.x[3] + 0.4), spot(f, f.x[4] - 0.4), 8.7, 0.45, { board: "white", ink: "black" });
  });
  // The gabled middle of the parapet and the dome on its square drum.
  slab(kit, f.p, slab4(f.x[4], top, f.x[7], top + 0.9), BRICK, { front: 0.25 });
  slab(kit, f.p, [[f.x[4], top + 0.9], [f.x[7], top + 0.9], [(f.x[4] + f.x[7]) / 2, top + 2.4]], BRICK, { front: 0.3 });
  const s = 6.9, at = [u - s / 2 - 0.15, -v + s / 2 + 0.15], drum = kit.facade({ on: "plain", paint: "cream", trim: "cream", window: "roundpair", bays: 2, lit: 0.6 });
  const rect = (h) => [at[0] - h, at[1] - h, at[0] + h, at[1] + h], ringed = corners(rect(s / 2));
  kit.walls(ringed, 1.9, drum, { from: top - 0.4, foot: 0 });
  kit.cornice(ringed, top + 1.3, { high: 0.45, out: 0.3, skin: "cream", style: "dentil" });
  const rows = Array.from({ length: 6 }, (_, i) => [(s / 2) * (0.32 + 0.68 * Math.cos((i / 5) * Math.PI / 2)), top + 1.75 + 3.3 * Math.sin((i / 5) * Math.PI / 2)]);
  for (let i = 1; i < 6; i++) {
    const [p, q] = [corners(rect(rows[i - 1][0])), corners(rect(rows[i][0]))];
    for (let k = 0; k < 4; k++) kit.quad([...p[k], rows[i - 1][1]], [...p[(k + 1) % 4], rows[i - 1][1]], [...q[(k + 1) % 4], rows[i][1]], [...q[k], rows[i][1]], "tinroof/tin");
  }
  const crown = corners(rect(rows[5][0]));
  kit.flat(crown, rows[5][1], "tinroof/tin");
  kit.fine(() => {
    for (let k = 0; k < 4; k++) kit.rail(crown[k], crown[(k + 1) % 4], rows[5][1], { high: 0.6, pattern: "cresting", skin: "iron" });
    for (let i = 1; i < 6; i++) for (let k = 0; k < 4; k++) kit.beam([...corners(rect(rows[i - 1][0]))[k], rows[i - 1][1]], [...corners(rect(rows[i][0]))[k], rows[i][1]], 0.16, 0.16, "plain/tin", { ends: false });
  });
  kit.cylinder(at, rows[5][1], rows[5][1] + 6.5, 0.07, 0.03, { sides: 6, skin: "plain/white" });
});

// ---- Haller Building, Second and Columbia. The corner bay rises over the rest with a
// giant arch on both streets, round shafts at its edges and the names in the parapet.
register("haller-building", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path;
  const z = [0, 4.9, 8.6, 12.3, 15.7, 19.6], top = 21.2, crest = 23.8, more = { deep: 0.4, sill: SMOOTH };
  const big = (low) => [low, open({ n: 2, wide: 0.74, low: 0.8, top: 0.4, ...more, panes: [2, 2] }), open({ n: 2, wide: 0.74, low: 0.5, top: 0.6, head: "low", ring: TILE, thick: 0.25, ...more, panes: [2, 2] }), open({ wide: 0.76, low: 0.55, top: 0.3, ...more, panes: [4, 2], bars: TILE }), arch({ wide: 0.76, low: 0.3, top: 0.65, ring: BRICK, thick: 0.5, proud: 0.16, panes: [4, 2], bars: TILE, deep: 0.45 })];
  const pair = (low, n = 2) => [low, open({ n, wide: 0.7, low: 0.8, top: 0.4, ...more, panes: [2, 2] }), open({ n, wide: 0.74, low: 0.5, top: 0.55, head: "round", ring: TILE, thick: 0.28, ...more, panes: [2, 2] }), open({ n: n * 2, wide: 0.64, low: 0.55, top: 0.4, ...more }), open({ n: n * 2, wide: 0.64, low: 0.4, top: 0.9, head: "round", ring: BRICK, thick: 0.2, ...more })];
  const glassy = open({ n: 2, wide: 0.6, low: 0.9, top: 0.7, panes: [2, 2], deep: 0.5, trim: "brown" });
  const f = front(kit, a, b, { z, skin: BRICK, trim: "sandstone", cols: [[[0.8, 0.12]], [[5, 0.12], ...big(open({ wide: 0.62, low: 0.2, top: 0.9, deep: 0.9, panes: [3, 2], lit: 0.9, trim: "brown" }))], [[0.8, 0.12]], [6, ...pair(shop({ trim: "bottle" }))], [0.7],
    [[3.2, 0.2], arch({ wide: 0.55, low: 0.05, top: 0.8, deep: 1.4, panes: [2, 2], lit: 1, ring: STONE, thick: 0.45 }), open({ n: 2, wide: 0.55, low: 0.9, top: 0.6, head: "round", ring: TILE, thick: 0.2, ...more }), open({ wide: 0.6, low: 0.6, top: 0.5, ...more, panes: [2, 2] }), open({ wide: 0.6, low: 0.6, top: 0.5, ...more, panes: [2, 2] }), arch({ wide: 0.6, low: 0.5, top: 0.9, ring: BRICK, panes: [2, 2], ...more })], [0.7]] });
  const g = front(kit, d, a, { z, skin: BRICK, trim: "sandstone", cols: [[0.7], [4.2, ...big(glassy)], [0.7], ...[0, 1].flatMap(() => [[8.4, ...pair({ ...glassy, n: 4 }, 3)], [0.5]]), [[0.8, 0.12]], [[5, 0.12], ...big(glassy)], [[0.8, 0.12]]] });
  plainWalls(kit, path, [[1, 0], [2, 4]], z[5], { storeys: 5, first: 4.9 });
  roofs(kit, path, z[5], top - z[5], { chimneys: [[u - 0.6, 3], [0, v - 0.6]], lights: [[1, 1, 2.4, 6]], hut: [3, 9] });
  const line = [d, a, b];
  course(kit, line, 4.45, 0.5, 0.26, SMOOTH);
  course(kit, line, 8.5, 0.25, 0.2, TILE);
  course(kit, line, z[3] + 0.05, 0.25, 0.2, TILE);
  kit.cornice(line, z[5] + 0.1, { high: 0.75, out: 0.35, skin: BRICK, style: "corbel", closed: false });
  // The raised corner: a box over both corner bays.
  const [w0, w1] = [f.x[3], 2 * v - g.x[7]], raised = [[-u, -v], [-u + w0, -v], [-u + w0, -v + w1], [-u, -v + w1]];
  kit.walls(raised, crest - top + 1.2, "brick/brick", { from: top - 1.2, foot: 0 });
  kit.flat(raised, crest - 0.1, "tarroof/tar");
  kit.band(raised, crest - 0.25, crest + 0.1, 0.16, BRICK);
  kit.fine(() => {
    for (const [e, x0, x1, name] of [[f, f.x[0], f.x[3], "G. MORRIS HALLER"], [g, g.x[7], g.x[10], "HALLER BUILDING"]]) {
      for (let i = 0; i < 9; i++) { const x = x0 + 0.9 + ((x1 - x0 - 1.8) * (i + 0.5)) / 9; kit.bar(e.p, x - 0.13, x + 0.13, top - 0.6, top + 0.75, 0.24, BRICK); }
      kit.bar(e.p, x0 + 0.5, x1 - 0.5, top + 0.75, top + 1, 0.3, BRICK);
      kit.letters(name, spot(e, x0 + 0.8), spot(e, x1 - 0.8), top + 1.3, 0.75, { ink: "sandstone", board: "brick", out: 0.1 });
    }
    for (const x of f.x.slice(3, 6)) kit.bar(f.p, x - 0.3, x + 0.3, 5, z[5], 0.16, BRICK);
    for (const x of g.x.slice(0, 7)) kit.bar(g.p, x + (x < 1 ? 0.35 : 0) - 0.3, x + (x < 1 ? 0.35 : 0) + 0.3, 0, z[5], 0.16, BRICK);
    for (const x of [0.4, f.x[2] + 0.4]) capital(kit, f.p, x, 16.4, 0.85, 1, 0.3, TILE);
    for (const x of [g.x[7] + 0.4, g.x[9] + 0.4]) capital(kit, g.p, x, 16.4, 0.85, 1, 0.3, TILE);
    kit.sign("SEATTLE NATIONAL BANK", spot(f, 0.6), spot(f, f.x[3] - 0.4), 4.5, 0.4, { out: 0.42 });
  });
  for (const q of [...raised.slice(0, 2), raised[3]]) kit.lathe(q, [[0.05, top - 3.2], [0.55, top - 1.9], [0.62, top - 1.6], [0.62, crest + 0.3], [0.66, crest + 0.5], [0.5, crest + 0.9], [0.02, crest + 1.25]], { sides: 10, skin: BRICK });
  kit.lathe(d, [[0.05, z[5] - 1.6], [0.5, z[5] - 0.6], [0.5, top + 0.5], [0.4, top + 0.9], [0.02, top + 1.2]], { sides: 10, skin: BRICK });
  // The doorway bay ends in a small block of its own.
  slab(kit, f.p, slab4(f.x[5], top - 0.2, f.x[6], top + 0.9), BRICK, { front: 0.24, back: -0.6 });
  kit.fine(() => { for (const x of [f.x[5] + 0.3, f.x[6] - 0.3]) kit.lathe(spot(f, x), [[0.3, top + 0.9], [0.32, top + 1.2], [0.02, top + 1.6]], { sides: 8, skin: TILE }); });
});

// ---- Douthitt Building, four storeys between its larger neighbours.
register("douthitt-building", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path;
  const z = [0, 4.7, 8.3, 11.8, 15.4], top = 16.6, more = { sill: SMOOTH, deep: 0.3 };
  const four = (low) => [low, open({ n: 4, wide: 0.6, low: 0.75, top: 0.6, ...more }), open({ n: 4, wide: 0.6, low: 0.6, top: 0.5, ...more }), open({ n: 4, wide: 0.6, low: 0.5, top: 0.8, head: "round", ring: BRICK, thick: 0.22, ...more })];
  const f = front(kit, a, b, { z, skin: BRICK, trim: "sandstone", cols: [[0.6], [5.3, ...four(shop({ trim: "white" }))], [0.7], [5.3, shop({ trim: "maroon" }), open({ n: 2, wide: 0.7, low: 0.75, top: 0.5, ...more, panes: [2, 2] }), open({ n: 2, wide: 0.7, low: 0.6, top: 0.5, ...more, panes: [2, 2] }), arch({ n: 2, wide: 0.76, low: 0.4, top: 0.7, ring: BRICK, thick: 0.26, panes: [2, 2], ...more })], [0.6]] });
  plainWalls(kit, path, [[1, 0], [2, 4], [3, 0]], z[4], { storeys: 4, first: 4.7 });
  roofs(kit, path, z[4], top - z[4], { chimneys: [[-u + 0.6, 5]], lights: [[1, 2, 2.4, 6]] });
  course(kit, [a, b], 4.35, 0.4, 0.25, SMOOTH);
  kit.cornice([a, b], z[4] - 0.05, { high: 0.8, out: 0.35, skin: BRICK, style: "corbel", closed: false });
  kit.fine(() => { for (let i = 0; i < 5; i += 2) kit.bar(f.p, f.x[i] + 0.03, f.x[i + 1] - 0.03, 4.75, z[4], 0.16, BRICK); });
});

// ---- Epler Block, with its name in a gable of open brickwork over the middle.
register("epler-block", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path;
  const z = [0, 4.8, 8.8, 12.7, 17.1], top = 18.5, more = { sill: TILE, lintel: TILE, deep: 0.4, panes: [1, 3] };
  const two = () => open({ n: 2, wide: 0.72, low: 0.65, top: 0.75, ...more }), store = shop({ trim: "maroon" });
  const f = front(kit, a, b, { z, skin: BRICK, trim: "terracotta", cols: [[1.5], [3.9, store, two(), two(), two()], [1], [[1, 0.22]], [[5.4, 0.22], store, two(), two(), arch({ n: 2, wide: 0.8, low: 0.4, top: 0.9, ring: TILE, thick: 0.2, deep: 0.45, bars: TILE, panes: [2, 2] })], [[1, 0.22]], [1], [3.9, store, two(), two(), two()], [1.5]] });
  plainWalls(kit, path, [[1, 7], [3, 0]], z[4], { storeys: 4, first: 4.8 });
  // The back as photograph CW shows it: eight windows on every floor.
  readWall(kit, c, d, z[4], { top, skin: "brick/buff", cols: [[8.2, 6.9], [6.5, 5.2], [4.4, 3.2], [2.4, 1.1], [0.4, -0.9], [-1.8, -2.9], [-3.8, -5.1], [-6, -7.1]], rows: [[18.6, 20.9], [22.5, 25.2], [26.5, 29.3], [30.4, 32.9]] });
  roofs(kit, path, z[4], top - z[4], { chimneys: [[u - 0.6, 5], [-5, v - 0.6], [6, v - 0.6]], lights: [[-5, 2, 2.6, 6], [5, 2, 2.6, 6]], hut: [0, 8] });
  course(kit, [a, b], 4.35, 0.45, 0.3, "plain/maroon");
  kit.cornice([a, b], z[4] - 0.35, { high: 0.8, out: 0.35, skin: BRICK, style: "corbel", closed: false });
  const [m0, m1] = [f.x[3], f.x[6]], m = (m0 + m1) / 2;
  slab(kit, f.p, slab4(m0, z[4] - 0.2, m1, top + 0.6), BRICK, { front: 0.42 });
  slab(kit, f.p, [[m0 - 0.1, top + 0.6], [m1 + 0.1, top + 0.6], [m, top + 4.2]], BRICK, { front: 0.42 });
  for (const x of [0.4, m0 + 0.35, m1 - 0.35, 2 * u - 0.4]) kit.lathe(spot(f, x, 0.35), [[0.04, z[4] - 2.6], [0.42, z[4] - 1.6], [0.42, top + 1.1], [0.46, top + 1.3], [0.3, top + 1.7], [0.02, top + 1.95]], { sides: 10, skin: BRICK });
  kit.fine(() => {
    const p = (x, y, o) => f.p(x, y, o);
    // The great arch round the paired windows, and the little lamp-black squares of the parapet.
    ring(kit, p, Array.from({ length: 13 }, (_, i) => [m - 2.75 * Math.cos((i * Math.PI) / 12), 14.55 + 2.4 * Math.sin((i * Math.PI) / 12)]), 0.45, TILE, 0.36);
    const holes = (x0, x1, y0, rows, tip) => { for (let r = 0; r < rows; r++) for (let x = x0; x < x1; x += 0.36) if (!tip || Math.abs(x + 0.1 - m) < tip - r * 0.36 * 0.9) kit.bar(p, x, x + 0.2, y0 + r * 0.36, y0 + r * 0.36 + 0.2, tip ? 0.44 : 0.04, "plain/black"); };
    holes(0.9, m0 - 0.2, top - 0.95, 2), holes(m1 + 0.2, 2 * u - 0.9, top - 0.95, 2), holes(m - 2, m + 2, top + 1.35, 5, 1.9);
    kit.letters("EPLER BLOCK", spot(f, m - 1.9), spot(f, m + 1.9), top + 0.35, 0.65, { ink: "sandstone", board: "brick", out: 0.46 });
    for (const x of [f.x[1], f.x[2], f.x[7], f.x[8]]) for (const y of [8.5, 12.4]) kit.bar(p, x - 0.1, x + 0.1, y, y + 0.3, 0.14, TILE);
  });
});
