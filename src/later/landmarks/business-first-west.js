// The west side of First Avenue, then Front Street, from Pioneer Place to Columbia Street:
// Kline & Rosenberg's store, the Gordon Hardware Company, the Safe Deposit Building with
// the Merchants National Bank, the Washington Building, the Union Block and the store of
// Toklas, Singerman & Company.
//
// Footprints and storeys are those of the Sanborn map of 1893. The fronts follow Warner's
// photographs, among them two taken from close by with a long plate. The heights are
// measured on those photographs against the widths on the map, and may be off by a metre.
// The backs to Post Street follow photograph CW of 1890 (docs/research/new-docks-1890.md),
// which also gives the heights of the cornices, "tall" in the records.
import { register } from "./index.js";
import { arch, ball, capital, corners, course, front, open, panels, plainWalls, readWall, ring, roofs, shop, slab, slab4, urn } from "./business-kit.js";
import { painted } from "./works-parts.js";

const BRICK = "brick/brick", PINK = "brick/pinkbrick", STONE = "rustic/sandstone", GRANITE = "rustic/granite", TILE = "plain/terracotta", SMOOTH = "plain/sandstone";
const spot = (e, x, o = 0) => e.p(x, 0, o).slice(0, 2);
const setup = (plan) => { const u = plan.q.w / 2, v = plan.q.d / 2; return [u, v, corners([-u, -v, u, v])]; };

// ---- Safe Deposit Building with the Merchants National Bank, seven storeys on a lot nine
// metres wide. One arch of rough stone takes in the two lowest. Balls stand on the shafts.
register("safe-deposit-building", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u;
  const z = [0, 9.6, 13.1, 16.6, 20.1, 23.6, 27.1], top = 29.4;
  const four = open({ n: 4, wide: 0.82, low: 0.35, top: 0.35, deep: 0.35, panes: [2, 2], trim: "brown", lit: 0.45 });
  const inside = kit.facade({ on: "glass", paint: "bottle", trim: "brown", bays: 5, storeys: 2, window: "none", lit: 0.8 });
  const f = front(kit, a, b, { z, skin: BRICK, base: GRANITE, cols: [[0.95, { skin: GRANITE }], [w - 1.9, open({ metres: w - 2.6, low: 0, top: 1.75, head: "round", deep: 1.1, skin: GRANITE, inside })], [0.95, { skin: GRANITE }]].map((q, i) => i === 1 ? [...q, four, four, four, four, four] : q) });
  plainWalls(kit, path, [[1, 7], [3, 7]], z[6], { storeys: 7, first: 5, skin: PINK });
  readWall(kit, c, d, z[6], { top, skin: PINK, cols: [[3.7, 1.7, 2], [-1.6, -3.6, 2]], rows: [[11.3, 14.1], [16.2, 18.6], [20.2, 22.5], [24, 26.3], [27.6, 30], [31.2, 33.3]] });
  { const p = kit.onWall(c, d); for (const x of [0.3, u - 1.3, u + 1.2, w - 0.3]) kit.bar(p, x - 0.3, x + 0.3, 0, z[6], 0.22, PINK); }
  roofs(kit, path, z[6], top - z[6], { skin: BRICK, chimneys: [[-u + 0.6, 3], [u - 0.6, 9]], lights: [[0, 3, 2, 6]] });
  // Bare brick over the neighbours, with the painted boards that made it a landmark.
  kit.letters("MERCHANTS NATIONAL BANK.", kit.onWall(d, a)(5, 0, 0).slice(0, 2), a, top - 2, 1.6, { ink: "white", board: "black", out: 0.06, font: 1, fill: 0.96 });
  for (const [i, words] of ["DRUG CO.", "& HOLMES", "STEWART"].entries()) kit.letters(words, kit.onWall(b, c)(1, 0, 0).slice(0, 2), kit.onWall(b, c)(8, 0, 0).slice(0, 2), 25.4 + i * 1.3, 1.2, { ink: "black", board: "white", out: 0.06, font: 1, fill: 0.9 });
  kit.fine(() => {
    const p = f.p, m = u;
    // Stones of the arch and the columns inside it.
    const h = w / 2 - 1.3, arc = Array.from({ length: 13 }, (_, i) => [m - h * Math.cos((i * Math.PI) / 12), 7.85 - h + h * Math.sin((i * Math.PI) / 12)]);
    ring(kit, p, arc, 1.1, GRANITE, 0.2);
    for (let y = 0.2; y < 9; y += 0.85) for (const x of [0.06, w - 1.16]) kit.bar(p, x, x + 1.1, y, y + 0.72, 0.26, GRANITE);
    kit.bar(p, 0, w, 9.1, 9.6, 0.28, TILE);
    for (const x of [m - 1.55, m + 1.55]) kit.cylinder(p(x, 0, -0.65).slice(0, 2), 0.9, 4.4, 0.24, 0.21, { sides: 12, skin: "plain/granite" }), kit.bar((s, y, o) => p(s, y, o - 0.95), x - 0.35, x + 0.35, 0, 0.9, 0.62, "plain/granite"), kit.bar((s, y, o) => p(s, y, o - 0.95), x - 0.34, x + 0.34, 4.4, 4.95, 0.66, SMOOTH);
    kit.bar((s, y, o) => p(s, y, o - 1), 1.35, w - 1.35, 4.95, 5.6, 0.55, "plain/brown");
    // Panels of cast ornament below each row of windows, and small arches over the last.
    for (const y of z.slice(2, 6)) { kit.bar(p, 1.1, w - 1.1, y - 0.12, y + 0.02, 0.1, SMOOTH); panels(kit, p, 1.2, w - 1.2, y - 0.02, y + 0.32, { every: 0.8 }); }
    for (let i = 0; i < 4; i++) { const x = 1 + ((w - 2) * (i + 0.5)) / 4; ring(kit, p, Array.from({ length: 7 }, (_, k) => [x - 0.55 * Math.cos((k * Math.PI) / 6), 27.35 + 0.55 * Math.sin((k * Math.PI) / 6)]), 0.2, TILE, 0.12); }
    kit.bar(p, 0.9, w - 0.9, 28.35, 28.6, 0.2, TILE);
    panels(kit, p, 1, w - 1, 28.75, 29.25, { every: 0.9 });
    kit.sign("MERCHANTS NATIONAL BANK", spot(f, 1.6, -0.45), spot(f, w - 1.6, -0.45), 5.02, 0.45, { board: "brown" });
  });
  // The two shafts, their leaves and the balls.
  for (const x of [0.45, w - 0.45]) {
    kit.bar(f.p, x - 0.42, x + 0.42, 9.6, top + 0.6, 0.3, BRICK);
    kit.box([-u + x - 0.42, -v, z[6]], [-u + x + 0.42, -v + 0.9, top + 2.4], BRICK);
    kit.bar(f.p, x - 0.36, x + 0.36, top + 0.5, top + 2.4, 0.22, BRICK);
    kit.fine(() => {
      capital(kit, f.p, x, 27.5, 0.9, 1.2, 0.42, TILE);
      kit.bar(f.p, x - 0.45, x + 0.45, 19.4, 20.3, 0.42, SMOOTH), kit.bar(f.p, x - 0.5, x + 0.5, top + 2.2, top + 2.5, 0.4, SMOOTH);
    });
    ball(kit, [-u + x, -v + 0.3], top + 2.4, 0.55, "plain/slate");
  }
  // A gable with curved shoulders and the name.
  slab(kit, f.p, slab4(1.9, top, w - 1.9, top + 1.8), BRICK, { front: 0.1 });
  slab(kit, f.p, [[1.7, top + 1.8], [w - 1.7, top + 1.8], [w / 2, top + 3.6]], TILE, { front: 0.24 });
  for (const s of [0, 1]) { const x = (q) => (s ? w - q : q), pts = [[x(0.9), top], [x(1.9), top], [x(1.9), top + 1.5], [x(1.55), top + 0.75]]; slab(kit, f.p, s ? pts.reverse() : pts, BRICK, { front: 0.08 }); }
  kit.fine(() => kit.letters("SAFE DEPOSIT", spot(f, 2.1), spot(f, w - 2.1), top + 0.45, 0.95, { ink: "sandstone", board: "brick", out: 0.18 }));
});

// ---- Gordon Hardware Company, 1889, five storeys with the wares on boards between them.
register("gordon-hardware", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u;
  const z = [0, 5.4, 9.1, 12.7, 16.3, 20.2], top = 21.8;
  const one = (n) => open({ n, wide: n > 1 ? 0.74 : 0.7, low: 1, top: 0.75, head: "low", ring: SMOOTH, thick: 0.18, key: SMOOTH, deep: 0.25, trim: "white", lit: 0.25 });
  const row = (n) => [one(n), one(n), one(n), { ...one(n), top: 1.1 }];
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[[0.4, 0.1]], [2, shop({ trim: "maroon" }), ...row(1)], [[0.4, 0.1]], [3.5, shop({ trim: "maroon", door: 0 }), ...row(2)], [[0.4, 0.1]], [2, shop({ trim: "maroon" }), ...row(1)], [[0.4, 0.1]]] });
  plainWalls(kit, path, [[1, 0], [3, 4]], z[5], { storeys: 5, first: 5.4 });
  readWall(kit, c, d, z[5], { top, skin: PINK, cols: [[3.1, 1.7], [0.5, -0.8], [-2, -3.3]], rows: [[8.1, 10.4], [12, 14.5], [16.4, 18.4], [20.5, 22.4], [24.1, 26]] });
  roofs(kit, path, z[5], top - z[5], { chimneys: [[-u + 0.6, 4]], lights: [[0, 3, 2, 6]] });
  kit.bar(f.p, 0, w, 5, 5.35, 0.35, "plain/maroon");
  kit.cornice([a, b], z[5] - 0.2, { high: 1.3, out: 0.45, skin: SMOOTH, style: "dentil", closed: false });
  slab(kit, f.p, [[f.x[2], top], [f.x[5], top], [f.x[5], top + 1.2], [w / 2, top + 2.5], [f.x[2], top + 1.2]], BRICK, { front: 0.12 });
  kit.fine(() => {
    for (const [i, words] of ["SPORTING GOODS", "RAILWAY AND MILL SUPPLIES.", "IRON STEEL CHAIN & C."].entries()) kit.sign(words, spot(f, 0.45), spot(f, w - 0.45), z[i + 2] - 0.15, 0.62, { out: 0.4 });
    kit.sign("627  GORDON HARDWARE CO.  629", spot(f, 0.5), spot(f, w - 0.5), 4.45, 0.45, { out: 0.32 });
    for (const y of z.slice(2, 6)) for (const i of [0, 2, 4, 6]) kit.bar(f.p, f.x[i] - 0.02, f.x[i + 1] + 0.02, y - 0.35, y + 0.1, 0.34, SMOOTH), kit.bar(f.p, f.x[i] + 0.05, f.x[i + 1] - 0.05, y - 1.9, y - 1.7, 0.2, SMOOTH);
    for (const i of [0, 2, 4, 6]) { const x = (f.x[i] + f.x[i + 1]) / 2; kit.box([-u + x - 0.22, -v - 0.12, top], [-u + x + 0.22, -v + 0.32, top + 1], SMOOTH); urn(kit, spot(f, x, -0.1), top + 1, 0.8); }
    for (const [s, e] of [[0.6, f.x[2]], [f.x[5], w - 0.6]]) kit.rail(spot(f, s), spot(f, e), top + 0.1, { high: 0.75, pattern: "cresting", skin: "iron" });
    kit.letters("GORDON", spot(f, w / 2 - 1.1), spot(f, w / 2 + 1.1), top + 1.35, 0.42, { ink: "white", board: "brick", out: 0.18 });
    kit.letters("1889", spot(f, w / 2 - 1.1), spot(f, w / 2 + 1.1), top + 0.85, 0.4, { ink: "white", board: "brick", out: 0.18 });
    kit.letters("HARDWARE CO", spot(f, w / 2 - 1.5), spot(f, w / 2 + 1.5), top + 0.35, 0.42, { ink: "white", board: "brick", out: 0.18 });
  });
});

// ---- Kline & Rosenberg, clothiers: a painted front of iron with columns and thin arches.
register("kline-rosenberg", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, IRON = "castiron/buff";
  const z = [0, 3.9, 6.9, 10.5, 13.6], top = 14.4, more = { trim: "brown", deep: 0.3, low: 0.5, top: 0.6 };
  const f = front(kit, a, b, { z, skin: IRON, cols: [[0.4], ...[0, 1].flatMap(() => [[4.2, shop({ trim: "olive" }), open({ n: 2, wide: 0.84, ...more }), arch({ n: 2, wide: 0.8, ...more, ring: "plain/buff", thick: 0.16, panes: [1, 2] }), open({ n: 4, wide: 0.7, ...more, head: "round", ring: "plain/buff", thick: 0.14 })], [0.4]])] });
  plainWalls(kit, path, [[1, 0], [3, 0]], z[4], { storeys: 4, first: 3.9 });
  readWall(kit, c, d, z[4], { top, skin: PINK, cols: [[3.2, 1.6, 2], [0.7, -0.9, 2], [-1.8, -3.4, 2]], rows: [[7.4, 9.9], [11.2, 14], [15.3, 17.9], [19.1, 21.6]] });
  roofs(kit, path, z[4], top - z[4], { chimneys: [[-u + 0.6, 4]], lights: [[0, 2, 2, 5]] });
  for (const y of z.slice(1, 4)) kit.cornice([a, b], y - 0.45, { high: 0.55, out: 0.3, skin: "plain/buff", style: "dentil", closed: false });
  kit.cornice([a, b], z[4] - 0.1, { high: 0.9, out: 0.5, skin: "plain/buff", style: "bracket", every: 0.6, closed: false });
  kit.letters("KLINE & ROSENBERG", a, b, top, 1.7, { ink: "white", board: "slate", out: 0.05, font: 1 });
  kit.quad([...b, top], [...a, top], [...a, top + 1.7], [...b, top + 1.7], "boards/weathered");
  kit.fine(() => { for (const i of [0, 2, 4]) for (const [y0, y1] of [[4, 6.2], [7, 9.8], [10.6, 13.1]]) { const x = (f.x[i] + f.x[i + 1]) / 2; kit.cylinder(spot(f, x, 0.12), y0, y1, 0.17, 0.15, { sides: 10, skin: "plain/buff", cap: false }); kit.bar(f.p, x - 0.24, x + 0.24, y1 - 0.1, y1 + 0.2, 0.34, "plain/buff"); } });
});

// ---- Washington Building, six storeys: a wide arch on each side of narrow lights.
register("washington-building", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u;
  const z = [0, 5, 8.7, 12.3, 16.2, 19.7, 23], top = 24.4, more = { deep: 0.4, trim: "brown", low: 0.55, top: 0.55 };
  const wide = (low) => [low, open({ n: 3, wide: 0.84, ...more }), open({ n: 3, wide: 0.84, ...more }), arch({ wide: 0.88, low: 0.3, top: 0.4, deep: 0.5, trim: "brown", ring: TILE, thick: 0.35, bars: "plain/brown", panes: [3, 2] }), open({ n: 2, wide: 0.78, ...more, panes: [2, 2] }), open({ n: 2, wide: 0.78, ...more, panes: [2, 2] })];
  const slim = [open({ wide: 0.62, low: 0.7, top: 0.9, ...{ deep: 0.4 } }), open({ n: 3, wide: 0.64, ...more }), open({ n: 3, wide: 0.64, ...more }), open({ n: 3, wide: 0.64, ...more, head: "round", ring: TILE, thick: 0.2 }), open({ n: 3, wide: 0.64, ...more }), open({ n: 3, wide: 0.64, ...more })];
  slim[0] = arch({ wide: 0.62, low: 0, top: 0.9, deep: 1.5, panes: [2, 2], lit: 1, skin: STONE, ring: SMOOTH, thick: 0.6, proud: 0.16 });
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[[0.9, 0.18]], [4.2, ...wide(shop({ trim: "maroon" }))], [[0.5, 0.1]], [4, ...slim], [[0.5, 0.1]], [4.2, ...wide(shop({ trim: "maroon" }))], [[0.9, 0.18]]] });
  plainWalls(kit, path, [[1, 3], [3, 0]], z[6], { storeys: 6, first: 5 });
  readWall(kit, c, d, z[6], { top, skin: PINK, cols: [[6.3, 4.1, 2], [3, 0.9, 2], [-0.9, -3, 2], [-4.2, -6.3, 2]], rows: [[7, 10.4], [11.9, 14.4], [16.2, 18.6], [20.1, 22.5], [23.9, 26.3], [27.4, 29.6]] });
  { const p = kit.onWall(c, d); for (const x of [0.35, u, w - 0.35]) kit.bar(p, x - 0.3, x + 0.3, 0, z[6], 0.2, PINK); }
  roofs(kit, path, z[6], top - z[6], { chimneys: [[u - 0.6, 4], [-u + 0.6, 9]], lights: [[0, 3, 3, 6]], hut: [3, 9] });
  course(kit, [a, b], 4.55, 0.42, 0.32, TILE);
  course(kit, [a, b], z[4] + 0.05, 0.25, 0.25, TILE);
  kit.cornice([a, b], z[6] - 0.1, { high: 1.2, out: 0.55, skin: BRICK, style: "corbel", closed: false });
  kit.fine(() => {
    for (const y of [z[2], z[3]]) for (const i of [1, 3, 5]) panels(kit, f.p, f.x[i] + 0.1, f.x[i + 1] - 0.1, y - 0.42, y + 0.4, { every: 0.45 });
    for (let k = 0; k <= 3; k++) { const x = f.x[3] + ((f.x[4] - f.x[3]) * k) / 3; for (const y of [8.4, 12]) capital(kit, f.p, x, y, 0.45, 0.9, 0.3, TILE); kit.cylinder(spot(f, x, 0.1), 5.2, 15.2, 0.16, 0.16, { sides: 8, skin: BRICK, cap: false }); capital(kit, f.p, x, 14.9, 0.42, 0.5, 0.3, TILE); }
    for (const x of [0.45, w - 0.45]) capital(kit, f.p, x, 14.4, 0.8, 1.2, 0.36, TILE), capital(kit, f.p, x, 21.9, 0.8, 1.1, 0.36, TILE);
    kit.letters("WASHINGTON", spot(f, f.x[3] + 0.5), spot(f, f.x[4] - 0.5), 4.02, 0.42, { ink: "brown", board: "sandstone", out: 0.28 });
    kit.sign("STEWART & HOLMES DRUG CO.", spot(f, f.x[1] + 0.2), spot(f, f.x[2] - 0.2), 4.15, 0.36, { out: 0.2 });
  });
});

// ---- Union Block, four storeys. The southern third is brick, the rest is faced with
// light stone. A slope of tin with an iron cresting, and a dormer with an arched head.
register("union-block", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u, PALE = "ashlar/buff";
  const z = [0, 5, 9.2, 13.2, 17], top = 18.4, more = { deep: 0.4, trim: "brown", sill: SMOOTH };
  const flat = open({ wide: 0.62, low: 0.85, top: 0.85, ...more, panes: [2, 2] }), tall = open({ n: 3, wide: 0.52, low: 0.6, top: 0.95, head: "round", ring: SMOOTH, thick: 0.16, skin: PALE, ...more }), low3 = { ...tall, head: "flat", ring: undefined };
  const one = { ...tall, n: 1, wide: 0.5 }, store = shop({ trim: "brown" });
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[0.6], [3.6, store, flat, flat, flat], [0.6], [3.6, store, flat, flat, flat], [0.6], [6.4, store, low3, tall, tall], [0.6, null, { skin: PALE }, { skin: PALE }, { skin: PALE }], [2.2, open({ wide: 0.62, low: 0.05, top: 0.9, deep: 1.4, panes: [2, 2], lit: 1 }), one, one, one], [0.6, null, { skin: PALE }, { skin: PALE }, { skin: PALE }], [6.4, store, low3, tall, tall], [0.6, null, { skin: PALE }, { skin: PALE }, { skin: PALE }]] });
  plainWalls(kit, path, [[1, 0], [3, 0]], z[4], { storeys: 4, first: 5 });
  readWall(kit, c, d, z[4], { top, skin: PINK, cols: [[12.4, 11.3], [10, 8.9], [7.5, 6.4], [5.1, 4], [1.4, 0.3], [-1.1, -2.2], [-3.5, -4.6], [-6.4, -7.5], [-8.6, -9.7], [-10.8, -11.9]], rows: [[7.5, 9.8], [11.3, 13.6], [15, 17.4], [18.8, 20.8]] });
  painted(kit, "CITY OF PARIS", [u - 0.8, v + 0.03], [2.6, v + 0.03], z[4] - 0.35, 1.05);
  roofs(kit, path, z[4], top - z[4], { chimneys: [[-u + 0.6, 3], [u - 0.6, 6], [0, v - 0.6]], lights: [[-7, 2, 2.4, 5], [5, 2, 2.4, 5]], hut: [0, 8] });
  course(kit, [a, b], 4.55, 0.42, 0.32, "plain/brown");
  for (const y of [z[2], z[3]]) course(kit, [a, b], y + 0.02, 0.24, 0.2, SMOOTH);
  kit.cornice([a, b], z[4] - 0.55, { high: 1.05, out: 0.8, skin: "sandstone", style: "bracket", every: 0.62, closed: false });
  // The slope of tin behind the gutter and the walls at its ends.
  kit.quad(f.p(0, top - 0.95, 0.85), f.p(w, top - 0.95, 0.85), f.p(w, top + 1, -0.35), f.p(0, top + 1, -0.35), "tinroof/tin");
  kit.quad(f.p(w, top - 0.4, -0.35), f.p(0, top - 0.4, -0.35), f.p(0, top + 1, -0.35), f.p(w, top + 1, -0.35), "boards/weathered");
  const walls = [0.25, f.x[5] - 0.3, w - 0.25];
  for (const x of walls) for (const s of [-0.25, 0.25]) kit.plane(s < 0 ? [f.p(x + s, top - 1, -0.4), f.p(x + s, top - 1, 0.85), f.p(x + s, top - 0.2, 0.95), f.p(x + s, top + 1.3, -0.1), f.p(x + s, top + 1.3, -0.4)] : [f.p(x + s, top + 1.3, -0.4), f.p(x + s, top + 1.3, -0.1), f.p(x + s, top - 0.2, 0.95), f.p(x + s, top - 1, 0.85), f.p(x + s, top - 1, -0.4)], SMOOTH);
  for (const x of walls) kit.quad(f.p(x - 0.25, top - 0.2, 0.95), f.p(x + 0.25, top - 0.2, 0.95), f.p(x + 0.25, top + 1.3, -0.1), f.p(x - 0.25, top + 1.3, -0.1), SMOOTH);
  const m = (f.x[7] + f.x[8]) / 2;
  slab(kit, f.p, slab4(m - 1.35, top - 0.6, m + 1.35, top + 0.9), SMOOTH, { front: 0.9, back: -0.3 });
  slab(kit, f.p, [[m - 1.6, top + 0.9], [m + 1.6, top + 0.9], [m, top + 2.6]], SMOOTH, { front: 1, back: -0.3 });
  kit.fine(() => {
    ring(kit, f.p, Array.from({ length: 9 }, (_, i) => [m - 0.85 * Math.cos((i * Math.PI) / 8), top + 0.3 + 0.85 * Math.sin((i * Math.PI) / 8)]), 0.25, SMOOTH, 1.12);
    slab(kit, f.p, Array.from({ length: 9 }, (_, i) => [m + 0.8 * Math.cos((i * Math.PI) / 8), top + 0.3 + 0.8 * Math.sin((i * Math.PI) / 8)]), "plain/brown", { front: 0.94, back: 0.8 });
    urn(kit, spot(f, m, 0.4), top + 2.5, 0.9);
    for (const x of walls) urn(kit, spot(f, x, -0.2), top + 1.3, 1.5);
    kit.rail(spot(f, 0.6, -0.35), spot(f, walls[1] - 0.3, -0.35), top + 1, { high: 1, pattern: "cresting", skin: "iron" });
    kit.rail(spot(f, walls[1] + 0.3, -0.35), spot(f, m - 1.4, -0.35), top + 1, { high: 0.6, pattern: "cresting", skin: "iron" });
    kit.rail(spot(f, m + 1.4, -0.35), spot(f, w - 0.6, -0.35), top + 1, { high: 0.6, pattern: "cresting", skin: "iron" });
    // Pilasters with brackets at every floor.
    for (const i of [0, 2, 4, 6, 8, 10]) for (const [k, y] of [[1, 5], [2, 9.25], [3, 13.25]]) kit.bar(f.p, f.x[i] + 0.06, f.x[i + 1] - 0.06, y, z[k + 1] - 0.4, 0.16, i > 5 ? PALE : BRICK), kit.bar(f.p, f.x[i], f.x[i + 1], z[k + 1] - 0.75, z[k + 1] - 0.1, 0.34, SMOOTH);
    // The hoods of the windows lean out like small eaves.
    for (const [s, e, n] of [[f.x[5], f.x[6], 3], [f.x[7], f.x[8], 1], [f.x[9], f.x[10], 3]]) for (let k = 0; k < n; k++) { const x = s + ((e - s) * (k + 0.5)) / n; for (const y of [8.55, 12.55]) kit.quad(f.p(x - 0.62, y, 0.28), f.p(x + 0.62, y, 0.28), f.p(x + 0.5, y + 0.25, 0.02), f.p(x - 0.5, y + 0.25, 0.02), SMOOTH); }
    kit.sign("UNION BLOCK", spot(f, f.x[7] - 0.4), spot(f, f.x[8] + 0.4), 4.15, 0.36, { out: 0.2 });
    for (const [i, words] of ["JEWELRY FACTORY.", "ALBERT HANSEN'S"].entries()) kit.sign(words, spot(f, 0.6), spot(f, f.x[4]), 12.45 + i * 0.72, 0.7, { ink: "black", board: "white", out: 0.42 });
  });
});

// ---- Toklas, Singerman & Company, dry goods, rebuilt after the fire at Columbia Street.
// Brick with stripes of stone, three groups of four windows, a gable in the middle.
register("toklas-singerman", (kit, record, plan) => {
  const [u, v, path] = setup(plan), [a, b, c, d] = path, w = 2 * u;
  const z = [0, 5.5, 9.4, 14, 17.5], top = 19, more = { deep: 0.35, sill: SMOOTH, trim: "brown" };
  const four = (low) => [low, open({ n: 4, wide: 0.62, low: 0.45, top: 0.5, ...more }), open({ n: 4, wide: 0.6, low: 0.6, top: 0.9, head: "round", ring: BRICK, thick: 0.24, ...more }), open({ n: 4, wide: 0.6, low: 0.7, top: 0.7, ...more })];
  const pair = (low, n = 2) => [low, open({ n, wide: 0.6, low: 0.45, top: 0.5, ...more }), open({ n, wide: 0.6, low: 0.6, top: 0.9, head: "round", ring: BRICK, thick: 0.24, ...more }), open({ n, wide: 0.6, low: 0.7, top: 0.7, ...more })];
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[0.8], ...[0, 1, 2].flatMap(() => [[6.6, ...four(shop({ trim: "black", lit: 0.95 }))], [0.9]])] });
  const lunette = arch({ wide: 0.42, low: 2.6, top: 1.3, ring: SMOOTH, thick: 0.35, deep: 0.3 });
  const g = front(kit, b, c, { z, skin: BRICK, cols: [[0.7], [4, ...pair(shop({ trim: "black", lit: 0.95 }))], [0.8], ...[0, 1, 2].flatMap((i) => [[4.6, ...pair(lunette, i === 1 ? 4 : 2)], [0.8]]), [6, ...pair({ ...lunette, n: 2 }, 3)], [0.7]] });
  plainWalls(kit, path, [[3, 0]], z[4], { storeys: 4, first: 5.5 });
  readWall(kit, c, d, z[4], { top, skin: "brick/buff", cols: [[6.6, 5.2, 2], [3.7, 2.4, 2], [1.4, 0.1, 2], [-1.2, -2.5, 2], [-4, -5.4, 2], [-6.6, -7.8, 2], [-9.1, -10.4, 2]], rows: [[7.6, 10.4], [12, 14.9], [16.6, 19.4], [21.2, 23.6]] });
  kit.fine(() => kit.bar(kit.onWall(c, d), 3.4, 3.55, 0, z[4], 0.12, "plain/black"));
  roofs(kit, path, z[4], top - z[4], { chimneys: [[-u + 0.6, 4], [3, v - 0.6]], lights: [[-3, 2, 4, 8]], hut: [6, 8] });
  const line = [a, b, c];
  course(kit, [a, b], 4.95, 0.55, 0.35, "plain/black");
  course(kit, line, 13.75, 0.35, 0.26, TILE);
  course(kit, line, z[4] + 0.2, 0.2, 0.12, SMOOTH);
  kit.cornice(line, top - 0.7, { high: 0.6, out: 0.25, skin: BRICK, style: "corbel", closed: false });
  kit.fine(() => {
    // The stripes.
    for (const y of [6.8, 8.6, 10.9, 12.2, 15.2, 16.4]) for (const e of [f, g]) for (let i = 0; i < e.x.length - 1; i += 2) kit.bar(e.p, e.x[i], e.x[i + 1], y, y + 0.22, 0.13, SMOOTH);
    for (const e of [f, g]) for (let i = 0; i < e.x.length - 1; i += 2) kit.bar(e.p, e.x[i] + 0.1, e.x[i + 1] - 0.1, 5.6, z[4], 0.1, BRICK);
    kit.sign("TOKLAS, SINGERMAN & CO.", spot(f, f.x[3] - 2), spot(f, f.x[4] + 2), 4.98, 0.42, { out: 0.4 });
  });
  const posts = [0.35, f.x[2] + 0.45, f.x[4] + 0.45, w - 0.35], m = w / 2;
  for (const x of posts) { kit.box([-u + x - 0.35, -v - 0.1, top - 0.8], [-u + x + 0.35, -v + 0.6, top + 0.9], BRICK); kit.lathe(spot(f, x, -0.25), [[0.42, top + 0.9], [0.45, top + 1.1], [0.22, top + 1.5], [0.02, top + 2.2]], { sides: 8, skin: SMOOTH }); }
  for (const v0 of [6, -3]) { kit.box([u - 0.6, v0 - 0.35, top - 0.8], [u + 0.1, v0 + 0.35, top + 0.9], BRICK); kit.lathe([u - 0.25, v0], [[0.42, top + 0.9], [0.22, top + 1.5], [0.02, top + 2.2]], { sides: 8, skin: SMOOTH }); }
  slab(kit, f.p, [[m - 2, top], [m + 2, top], [m + 2, top + 0.9], [m, top + 3.1], [m - 2, top + 0.9]], BRICK, { front: 0.12 });
  kit.fine(() => { for (const s of [-0.7, 0, 0.7]) kit.bar(f.p, m + s - 0.17, m + s + 0.17, top + 0.4, top + 1.6, 0.16, "plain/black"); for (const s of [-1, 1]) kit.beam(f.p(m, top + 3.1, 0.14), f.p(m + s * 2, top + 0.9, 0.14), 0.18, 0.22, SMOOTH); });
});
