// Second Avenue between James and Madison, as it was built up after the fire of 1889:
// the Burke Building, the Bailey Block, the New York Block and the Boston Block.
//
// Footprints and storeys are those of the Sanborn map of 1893, which also gives the height
// of the walls: Burke 75 feet, New York 102, Bailey 90, Boston 56. The fronts are drawn after
// photographs of 1889 to 1892 named in data/later/records/landmarks-business.json. The heights of
// the single storeys are read off those photographs and are right to about a foot. The
// colours are guesses where the photograph is all there is.
import { register } from "./index.js";
import { opening } from "./church-parts.js";
import { arch, awning, ball, bend, capital, corners, course, front, glass, grow, open, panels, piece, piers, plainWalls, ring, roofs, sash, shop, slab, slab4 } from "./business-kit.js";

const BRICK = "brick/brick", STONE = "rustic/sandstone", TILE = "plain/terracotta", SMOOTH = "plain/sandstone";

// ---- Burke Building, Elmer Fisher, 1889 to 1891. A rounded corner, giant arches at the
// ends and a doorway bay between two shafts that rise over the parapet.
register("burke-building", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, r = 3.2;
  const z = [0, 5.3, 9.05, 12.8, 16.4, 20.4, 23.4], top = 24.7;
  const a = [-u + r, -v], b = [u, -v], c = [u, v], d = [-u, v], e = [-u, -v + r];
  const turn = bend([-u + r, -v + r], r, 180, 6), path = [...turn, b, c, d];
  const stone = { skin: STONE };
  const windows = (n) => kit.facade({ on: "plain", paint: "terracotta", trim: "terracotta", window: n > 1 ? "triple" : "lintel", bays: 1, storeys: 3, first: 3.7, lit: 0.42, belts: true });
  const wide = (low) => [low, { ...open({ wide: 0.8, low: 0.15, top: 0.35, deep: 0.35, inside: windows(3), up: 3 }) }, arch({ wide: 0.8, low: 0.2, top: 0.45, ring: TILE, thick: 0.4, bars: TILE, panes: [3, 2], deep: 0.45 }), open({ n: 3, wide: 0.72, low: 0.5, top: 0.75, sill: SMOOTH, panes: [1, 2] })];
  const slim = (low, n) => [low, { ...open({ n, wide: 0.68, low: 0.15, top: 0.5, head: "round", deep: 0.4, inside: windows(1), ring: TILE, thick: 0.22, up: 3 }) }, open({ n, wide: 0.66, low: 0.55, top: 0.35, deep: 0.3 }), open({ n, wide: 0.66, low: 0.5, top: 0.75, deep: 0.3 })];
  const stall = { ...open({ wide: 0.86, low: 0.5, top: 0.75, head: "low", panes: [2, 1], lit: 0.8, deep: 0.35, sill: SMOOTH }), ...stone };
  const low = { ...open({ n: 2, wide: 0.55, low: 1.1, top: 0.75, head: "low", panes: [1, 2], sill: SMOOTH, ring: SMOOTH }), ...stone };
  const low3 = { ...low, n: 3 };

  const street = front(kit, a, b, { z, skin: BRICK, base: STONE, cols: [
    [4.2, ...wide(stall)], [8.1, ...slim(shop({ trim: "black" }), 4)],
    [[4.6, 0.35], { ...arch({ wide: 0.6, low: 0, top: 0.95, deep: 1.6, panes: [2, 2], lit: 1, ring: STONE, thick: 0.75, proud: 0.2 }), ...stone },
      { ...open({ wide: 0.6, low: 0.1, top: 0.3, deep: 0.25, inside: windows(3), up: 3 }) }, arch({ wide: 0.6, low: 0.2, top: 0.7, ring: TILE, bars: TILE, thick: 0.3 }), open({ n: 2, wide: 0.55, low: 0.4, top: 0.8 })],
    [8.1, ...slim(shop({ trim: "black" }), 4)], [4.1, ...wide(shop({ trim: "black" }))], [4.1, ...wide(stall)],
  ] });
  const side = front(kit, d, e, { z, skin: BRICK, base: STONE, cols: [[4.1, ...wide(low)], [4.1, ...wide(low)], [6.4, ...slim(low3, 3)], [6.4, ...slim(low3, 3)], [4.2, ...wide(low)]] });
  // The bend at the corner, six flat pieces with one row of curved windows under an arch.
  for (let i = 0; i < 6; i++) {
    const [g, h] = [turn[i], turn[i + 1]], edge = i === 0 || i === 5, pane = { wide: 0.94, deep: 0.16, panes: [1, 2], trim: "bottle" };
    front(kit, g, h, { z: [0, 5.3, 9.05, 12.8, 16.4, 20.4, 23.4], skin: BRICK, base: STONE, cols: [[1,
      edge ? { ...open({ wide: 0.02, low: 2, top: 3 }), ...stone, kind: undefined, skin: STONE } : { ...open({ ...pane, low: i === 2 || i === 3 ? 0.05 : 0.9, top: 1.3, lit: 1 }), ...stone },
      ...(edge ? [null, null, null, null, null] : [open({ ...pane, low: 0.8, top: 0.5 }), open({ ...pane, low: 0.8, top: 0.5 }), open({ ...pane, low: 0.8, top: 0.5 }),
        open({ ...pane, low: 0.4, top: i === 1 || i === 4 ? 1.5 : 0.75 }), open({ ...pane, low: 0.5, top: 0.75 })])]] });
  }
  plainWalls(kit, [b, c, d], [[0, 7], [1, 8]], z.at(-1), { storeys: 6, first: 5.3 });
  const line = [d, ...turn, b];
  roofs(kit, path, z.at(-1), top - z.at(-1), { chimneys: [[u - 0.6, -3], [u - 0.6, 8], [-6, v - 0.6], [7, v - 0.6]], lights: [[-3, 3, 5, 8], [9, 6, 3, 5]], hut: [4, 10] });
  course(kit, line, 5, 0.42, 0.28, SMOOTH);
  course(kit, line, z[5] - 0.18, 0.4, 0.24, TILE);
  kit.cornice(line, z[6] - 0.35, { high: 0.8, out: 0.42, skin: TILE, style: "dentil", closed: false });
  kit.fine(() => {
    for (const y of [8.5, 12.25]) panels(kit, street.p, 0, 4.0, y, y + 0.45, { every: 0.5 }), course(kit, turn, y - 0.05, 0.55, 0.09, TILE);
    course(kit, turn, 15.85, 0.55, 0.09, TILE);
    kit.band(line, top - 0.55, top - 0.1, 0.05, TILE, { closed: false });
    // Shafts of brick between the bays, with leaves where the arches spring.
    piers(kit, side.p, side.x.slice(0), 5.4, z[6] - 0.4, { wide: 0.62, out: 0.14 });
    piers(kit, street.p, [0.05, street.x[1], street.x[4], street.x[5], street.x[6] - 0.3], 5.4, z[6] - 0.4, { wide: 0.62, out: 0.14 });
    for (const x of [0.05, street.x[1], street.x[5], street.x[6] - 0.3]) capital(kit, street.p, x, 17.4, 0.7, 0.75, 0.24, TILE);
    for (const x of [0.3, side.x[1], side.x[2], side.x[4], side.x[5]]) capital(kit, side.p, x, 17.4, 0.7, 0.75, 0.24, TILE);
    // The balcony over the way in.
    const [m0, m1] = [street.x[2], street.x[3]];
    kit.bar(street.p, m0 + 0.3, m1 - 0.3, 5.0, 5.3, 1.25, SMOOTH);
    const at = (x) => street.p(x, 5.3, 1.2);
    kit.rail(at(m0 + 0.35), at(m1 - 0.35), 5.3, { high: 0.85, pattern: "spindles", skin: "sandstone" });
    for (const x of [m0 + 0.75, m1 - 0.75]) kit.cylinder(street.p(x, 0, 0.62).slice(0, 2), 0, 3.2, 0.2, 0.18, { sides: 10, skin: "plain/granite" });
  });
  // The two shafts of the doorway bay and the gable wall between them.
  const [m0, m1] = [street.x[2], street.x[3]];
  for (const x of [m0 + 0.35, m1 - 0.35]) {
    kit.bar(street.p, x - 0.45, x + 0.45, 5.3, top + 1.7, 0.72, BRICK);
    slab(kit, street.p, slab4(x - 0.45, top, x + 0.45, top + 1.7), BRICK, { back: -0.5 });
    kit.lathe(street.p(x, 0, 0.2).slice(0, 2), [[0.55, top + 1.7], [0.6, top + 2], [0.45, top + 2.5], [0.02, top + 3]], { sides: 8, skin: TILE });
  }
  slab(kit, street.p, slab4(m0 + 0.8, top - 0.2, m1 - 0.8, top + 1.3), BRICK, { front: 0.36 });
  kit.fine(() => {
    kit.bar(street.p, m0 + 0.8, m1 - 0.8, top + 1.15, top + 1.4, 0.5, TILE);
    for (const k of [-0.7, 0, 0.7]) kit.lathe(street.p((m0 + m1) / 2 + k, 0, 0.1).slice(0, 2), [[0.3, top + 1.4], [0.32, top + 1.7], [0.02, top + 2.1 - Math.abs(k) * 0.3]], { sides: 8, skin: TILE });
    kit.letters("BURKE BUILDING", street.p(m0 + 0.9, 0, 0).slice(0, 2), street.p(m1 - 0.9, 0, 0).slice(0, 2), top + 0.25, 0.42, { ink: "sandstone", board: "brick", out: 0.4 });
    kit.sign("SEATTLE DRY GOODS STORE", street.p(street.x[1] + 0.8, 0, 0).slice(0, 2), street.p(street.x[2] - 0.6, 0, 0).slice(0, 2), 4.62, 0.42, { out: 0.2 });
  });
});

// ---- Bailey Block, Charles Saunders, 1889 to 1892, now the Broderick Building. Rough
// Tenino sandstone on both streets, square openings only, a frieze under a plain cornice.
register("bailey-block", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path;
  // The floors as photograph CZ has them on Second Avenue, 4 m apart, the last close below the crown.
  const z = [0, 5.5, 9.7, 13.8, 17.8, 21.9, 25.1], top = 26.6;
  const pane = { panes: [1, 2], sill: SMOOTH, deep: 0.45, trim: "brown" };
  const rows = (n) => [open({ n, wide: 0.74, low: 0.9, top: 0.7, ...pane }), open({ n, wide: 0.78, low: 0.75, top: 0.6, ...pane, panes: [1, 3] }), open({ n, wide: 0.78, low: 0.75, top: 0.6, ...pane, panes: [1, 3] }), open({ n, wide: 0.78, low: 0.75, top: 0.65, ...pane })];
  const attic = (n) => open({ n, wide: 0.72, low: 0.55, top: 0.7, ...pane, sill: undefined });
  const wide = (low, n = 3) => [low, ...rows(n), attic(n === 3 ? 4 : 2)], sheet = open({ wide: 0.86, low: 0.75, top: 1, deep: 0.5, panes: [3, 1], lit: 0.8, bars: "plain/bottle", trim: "bottle" });
  const solid = { kind: "open", ...open({ n: 2, wide: 0.5, low: 1.5, top: 1.4, ...pane }) };
  const f = front(kit, a, b, { z, skin: STONE, trim: "sandstone", cols: [
    [0.5, null], [3.7, ...wide(shop({ trim: "brown" }), 2)], [3.7, ...wide(shop({ trim: "brown" }), 2)], [3.9, ...wide(shop({ trim: "brown" }), 2)],
    [4, open({ wide: 0.52, low: 0.1, top: 0.9, deep: 1.7, panes: [2, 2], lit: 1, reveal: SMOOTH }), open({ wide: 0.7, low: 0.35, top: 0.5, deep: 0.3, panes: [3, 2], trim: "brown" }), ...rows(2).slice(1), attic(2)],
    [7.2, ...wide(sheet)], [7.2, ...wide({ ...sheet, low: 0.2 })], [0.6, null],
  ] });
  const g = front(kit, b, c, { z, skin: STONE, trim: "sandstone", cols: [
    [0.6, null], [5.6, ...wide(sheet)], [6.4, ...wide(solid)], [5, ...wide(solid, 2)], [5, ...wide(open({ wide: 0.4, low: 0.05, top: 1.6, panes: [2, 2], deep: 0.7, trim: "brown" }), 2)], [5, ...wide(solid, 2)], [0.5, null],
  ] });
  plainWalls(kit, path, [[2, 8]], z[6], { storeys: 6, first: 5.5 });
  // In CZ the wall over the Butler Block is almost white, with a few faint windows.
  plainWalls(kit, path, [[3, 5]], z[6], { storeys: 6, first: 5.5, skin: "brick/white" });
  roofs(kit, path, z[6], top - z[6], { skin: SMOOTH, chimneys: [[-u + 0.6, 4], [-4, v - 0.6], [8, v - 0.6]], lights: [[-3, 3, 5, 9], [8, 2, 2.4, 4]], hut: [2, 11] });
  const line = [a, b, c];
  course(kit, line, 5.05, 0.5, 0.16, SMOOTH);
  course(kit, line, 9.15, 0.5, 0.3, SMOOTH);
  course(kit, line, z[5] - 0.2, 0.55, 0.34, SMOOTH);
  // The frieze and the crown.
  course(kit, line, z[6] - 0.1, 0.25, 0.16, SMOOTH);
  course(kit, line, top - 0.75, 0.35, 0.35, SMOOTH);
  course(kit, line, top - 0.4, 0.55, 0.75, SMOOTH);
  kit.fine(() => {
    for (const [e, long] of [[f, 2 * u], [g, 2 * v]]) {
      // Thin mouldings frame each group of bays through three floors.
      for (let i = 1; i < e.x.length - 1; i++) {
        const x = e.x[i];
        for (const s of [-0.28, 0.28]) kit.bar(e.p, x + s - 0.06, x + s + 0.06, 9.8, z[5] - 0.4, 0.1, SMOOTH);
        if (i < e.x.length - 2) kit.bar(e.p, x + 0.28, e.x[i + 1] - 0.28, z[5] - 0.55, z[5] - 0.4, 0.1, SMOOTH);
      }
      for (let x = 0.3; x < long - 0.2; x += 0.32) kit.bar(e.p, x, x + 0.17, z[5] - 0.38, z[5] - 0.18, 0.28, SMOOTH);
      for (const x of e.x.slice(1, -1)) for (const s of [-0.3, 0.3]) kit.bar(e.p, x + s - 0.2, x + s + 0.2, top - 1.45, top - 0.75, 0.4, SMOOTH);
    }
    // The doorway: piers, a balcony on them.
    const [m0, m1] = [f.x[4], f.x[5]];
    for (const x of [m0 + 0.45, m1 - 0.45]) kit.bar(f.p, x - 0.45, x + 0.45, 0, 4.9, 0.55, SMOOTH);
    kit.bar(f.p, m0 - 0.2, m1 + 0.2, 4.9, 5.25, 1.15, SMOOTH);
    kit.rail(f.p(m0 - 0.1, 5.25, 1.1), f.p(m1 + 0.1, 5.25, 1.1), 5.25, { high: 0.85, pattern: "spindles", skin: "sandstone" });
    for (const x of [m0 - 0.05, m1 + 0.05]) kit.bar(f.p, x - 0.2, x + 0.2, 5.25, 6.2, 1.2, SMOOTH);
    kit.sign("SAVINGS BANK", f.p(f.x[6] + 1, 0, 0).slice(0, 2), f.p(f.x[7] - 2.4, 0, 0).slice(0, 2), 2.6, 0.4, { out: -0.35 });
  });
});

// ---- New York Block, Elmer Fisher, begun after the fire and finished in 1892. Seven
// storeys: two of rough stone, an arcade of brick four floors high, a loggia, battlements,
// and a round shaft at the corner that an eagle carries.
register("new-york-block", (kit, record, plan) => {
  const u = plan.q.w / 2, v = plan.q.d / 2, path = corners([-u, -v, u, v]), [a, b, c, d] = path;
  const z = [0, 5, 9.6, 13.6, 17.4, 21.1, 25.3, 29], top = 31.4;
  const well = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "lintelpair", bays: 1, storeys: 3, first: 3.85, lit: 0.42 });
  const low = open({ wide: 0.66, low: 1, top: 0.65, deep: 0.6, panes: [2, 2], trim: "brown", skin: STONE }), upper = open({ wide: 0.66, low: 0.7, top: 0.8, deep: 0.6, panes: [2, 2], trim: "brown", skin: STONE });
  const bay = (g = low, h = upper) => [g, h, { ...open({ wide: 0.66, low: 0.4, top: 0, deep: 0.55, inside: well, up: 3 }) },
    arch({ wide: 0.66, low: 0.15, top: 0.75, deep: 0.9, ring: BRICK, thick: 0.42, proud: 0.12, trim: "brown", panes: [2, 2] }), open({ wide: 0.62, low: 0.75, top: 0.75, deep: 1, panes: [2, 2], trim: "brown", skin: SMOOTH })];
  const store = shop({ trim: "brown", skin: STONE }), big = open({ n: 2, wide: 0.78, low: 0.7, top: 0.8, deep: 0.5, panes: [1, 2], trim: "brown", skin: STONE });
  // Second Avenue: ten arches, the stores below them as wide as two.
  const f = front(kit, a, b, { z, skin: BRICK, base: STONE, cols: [
    [0.4, { ...low, kind: undefined }, { ...low, kind: undefined }], ...[0, 1, 2, 3, 4].map(() => [3.45, ...bay(store, big)]),
    [3.7, open({ wide: 0.56, low: 0.05, top: 0.6, deep: 1.8, panes: [2, 2], lit: 1, skin: SMOOTH }), open({ wide: 0.6, low: 0.7, top: 1.1, deep: 0.3, panes: [3, 2], skin: SMOOTH }), ...bay().slice(2)],
    [3.45, ...bay()], [3.45, ...bay()], [3.45, ...bay()], [1.6, { skin: STONE }, { skin: STONE }],
  ] });
  const g = front(kit, b, c, { z, skin: BRICK, base: STONE, cols: [
    [1.6, { skin: STONE }, { skin: STONE }], ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => [3.45, ...bay(i === 5 ? { ...low, low: 0.05 } : low)]), [0.5, { skin: STONE }, { skin: STONE }],
  ] });
  plainWalls(kit, path, [[2, 9], [3, 0]], z[7], { storeys: 7, first: 5 });
  roofs(kit, path, z[7], 0.8, { chimneys: [[-u + 0.6, 6], [-6, v - 0.6], [9, v - 0.6]], lights: [[-4, 3, 6, 9]], hut: [6, 9] });
  const line = [a, b, c];
  course(kit, line, 4.65, 0.4, 0.14, STONE);
  course(kit, line, 9.3, 0.45, 0.3, SMOOTH);
  course(kit, line, z[6] - 0.25, 0.45, 0.32, SMOOTH);
  kit.cornice(line, z[7] - 0.45, { high: 1.15, out: 0.85, skin: SMOOTH, style: "bracket", every: 0.62, closed: false });
  for (const [e, long] of [[f, 2 * u], [g, 2 * v]]) {
    // Battlements: a wall with slits between higher blocks.
    slab(kit, e.p, slab4(0, z[7] + 0.7, long, z[7] + 1), SMOOTH, { front: 0.12 });
    slab(kit, e.p, slab4(0, top - 0.55, long, top - 0.3), SMOOTH, { front: 0.12 });
    slab(kit, e.p, slab4(0, z[7] + 1, long, top - 0.55), SMOOTH, { front: -0.1, back: -0.3 });
    for (const x of e.x.slice(1, -1)) slab(kit, e.p, slab4(x - 0.5, z[7] + 0.7, x + 0.5, top + 0.35), SMOOTH, { front: 0.18, back: -0.4 });
    kit.fine(() => {
      for (let x = 0.3; x < long; x += 0.46) kit.bar((s, y, o) => e.p(s, y, o - 0.1), x - 0.13, x + 0.13, z[7] + 1, top - 0.55, 0.2, SMOOTH, { top: false, under: false });
      const shafts = e.x.slice(1, -1);
      for (const x of shafts) {
        kit.bar(e.p, x - 0.45, x + 0.45, 9.75, 10.2, 0.22, SMOOTH);
        capital(kit, e.p, x, 21.2, 1.0, 0.8, 0.2, TILE);
        kit.bar(e.p, x - 0.62, x + 0.62, 20.95, 21.15, 0.12, TILE);
        // Two columns of the loggia before each pier.
        for (const s of [-0.62, 0.62]) if (x + s > 0.3 && x + s < long - 1.2) kit.cylinder(e.p(x + s, 0, 0.02).slice(0, 2), z[6] + 0.75, z[7] - 0.75, 0.15, 0.13, { sides: 8, skin: "plain/granite", cap: false });
      }
      for (const x of [...shafts].slice(1, -1)) kit.lathe(e.p(x, 0, 0.15).slice(0, 2), [[0.02, 23.4], [0.28, 24], [0.34, 24.5], [0.2, 24.9]], { sides: 6, skin: TILE });
      // The banded piers of the loggia.
      for (let y = z[6] + 0.55; y < z[7] - 0.5; y += 0.42) for (const x of e.x.slice(1, -1)) kit.bar(e.p, x - 0.42, x + 0.42, y, y + 0.32, 0.07, SMOOTH);
    });
  }
  // The rounded corner and its shaft.
  kit.cylinder([u - 0.75, -v + 0.75], -2.5, 9.4, 1.3, 1.3, { sides: 16, skin: STONE });
  kit.cylinder([u - 0.75, -v + 0.75], 9.4, z[6] - 3, 1.12, 1.12, { sides: 16, skin: BRICK });
  kit.cylinder([u - 0.65, -v + 0.65], z[6] - 1.8, top + 2.4, 1.25, 1.2, { sides: 16, skin: SMOOTH });
  kit.lathe([u - 0.65, -v + 0.65], [[1.1, z[6] - 3], [1.6, z[6] - 2.2], [1.45, z[6] - 1.8]], { sides: 16, skin: TILE });
  kit.fine(() => {
    for (let y = z[6] - 1.6; y < top + 2; y += 0.5) kit.cylinder([u - 0.65, -v + 0.65], y, y + 0.36, 1.34, 1.34, { sides: 16, skin: SMOOTH });
    kit.at({ at: [u - 0.65, -v + 0.65], turn: 45 }, () => {
      // The eagle, wings half open.
      const p = kit.onWall([-1.6, -1.5], [1.6, -1.5], z[6] - 3.6);
      slab(kit, p, [[1.3, 0], [1.9, 0], [2.05, 1.2], [1.6, 1.75], [1.15, 1.2]], TILE, { front: 0.3, back: -0.1 });
      for (const s of [-1, 1]) slab(kit, p, s < 0 ? [[1.2, 0.3], [1.3, 1.2], [0.2, 1.9], [0.45, 0.9]] : [[2, 0.3], [2.75, 0.9], [3, 1.9], [1.9, 1.2]], TILE, { front: 0.18, back: -0.1 });
    });
    // The doorway with the name over it.
    const [m0, m1] = [f.x[6], f.x[7]];
    for (const x of [m0 + 0.35, m1 - 0.35]) kit.bar(f.p, x - 0.4, x + 0.4, 0, 9.9, 0.45, SMOOTH), capital(kit, f.p, x, 4.2, 0.8, 0.6, 0.6, SMOOTH), capital(kit, f.p, x, 9.3, 0.8, 0.6, 0.6, SMOOTH);
    kit.letters("NEW YORK", f.p(m0 + 0.75, 0, 0).slice(0, 2), f.p(m1 - 0.75, 0, 0).slice(0, 2), 8.6, 0.5, { ink: "brown", board: "sandstone", out: 0.35 });
    kit.rail(f.p(m0 + 0.2, 9.8, 0.5), f.p(m1 - 0.2, 9.8, 0.5), 9.9, { high: 0.7, pattern: "ironrail", skin: "iron" });
    const s = (x, o) => f.p(x, 0, o).slice(0, 2);
    kit.letters("COMMERCIAL NATIONAL BANK", s(f.x[9] + 0.7, -0.5), s(f.x[10] - 0.7, -0.5), 2.7, 0.4, { ink: "gold", board: "black", out: 0.05 });
  });
});

// ---- Boston Block, 1888. It stood when the fire stopped across the street, and for a
// year it was the business centre of the town. Four storeys, plain and early for its kind.
// The roof and the height of the walls are measured on photograph CX, taken from across the
// street late in 1890: tin that falls from the edge on Columbia, a row of six chimneys, a
// skylight, no parapet on the streets but a low railing of wrought iron.
// Until the rebuilding after the fire it was half as deep. In the summer of 1889 (CV, and UW
// seattle/3194 of June) its bare south wall ends 15 metres from Second, and a wall of brick one
// storey high goes on from there. Late in 1890 (CX) the roof runs back to the full depth of the
// map of 1893. The month between is a guess.
register("boston-block", (kit, record, plan) => {
  kit.during(0, 1890.3, () => boston(kit, plan, 14.9));
  kit.during(1890.3, 3000, () => boston(kit, plan, plan.q.d));
});
function boston(kit, plan, deep) {
  const early = deep < plan.q.d, u = plan.q.w / 2, v0 = plan.q.d / 2, v = deep - v0, path = corners([-u, -v0, u, v]), [a, b, c, d] = path;
  const z = [0, 5.1, 9.4, 13.6, 18.1], top = 19.6;
  const three = (n) => [open({ n, wide: 0.84, low: 0.6, top: 0.55, deep: 0.35, sill: SMOOTH, lintel: SMOOTH }), open({ n, wide: 0.84, low: 0.7, top: 0.6, deep: 0.35, sill: SMOOTH, lintel: SMOOTH }), open({ n, wide: 0.84, low: 0.7, top: 0.9, deep: 0.35, sill: SMOOTH })];
  const store = shop({ trim: "white" }), bay = (n = 3, low = store) => [n * 1.42, low, ...three(n)];
  const f = front(kit, a, b, { z, skin: BRICK, cols: [[0.6], bay(), [0.7], bay(), [0.7], bay(), [0.7], [3.6, arch({ wide: 0.72, low: 0, top: 0.7, deep: 1.4, panes: [2, 2], lit: 1, ring: STONE, thick: 0.7, proud: 0.2 }), ...three(2)], [0.7], bay(), [0.7], bay(), [0.7], bay(), [0.6]] });
  const g = front(kit, d, a, { z, skin: BRICK, cols: early ? [[0.6], bay(2, open({ wide: 0.45, low: 0, top: 1.4, panes: [2, 2] })), [0.7], bay(3, open({ n: 3, wide: 0.7, low: 1.4, top: 0.9, head: "low" })), [0.7], bay(), [0.6]] : [[0.6], bay(3, open({ n: 3, wide: 0.7, low: 1.4, top: 0.9, head: "low" })), [0.7], bay(3, open({ n: 3, wide: 0.7, low: 1.4, top: 0.9, head: "low" })), [0.7], bay(2, open({ wide: 0.45, low: 0, top: 1.4, panes: [2, 2] })), [0.7], bay(3, open({ n: 3, wide: 0.7, low: 1.4, top: 0.9, head: "low" })), [0.7], bay(), [0.6]] });
  plainWalls(kit, path, [[1, 0], [2, 9]], z[4], { storeys: 4, first: 5.1 });
  // The one row of windows of the south wall, 8 metres from the front.
  for (const y of [5.95, 10.2, 14.4]) opening(kit, b, [u, -v0 + 16], { x: 8, y, w: 1.05, h: 2.25, trim: "brick", bars: [1, 2], lit: 0.25 });
  if (early) kit.block({ at: [0, (v + v0) / 2], size: [2 * u, v0 - v], high: 5.1, facade: kit.facade({ on: "brick", paint: "brick", trim: "brick", bays: 0 }), roof: "flat" });
  // The walls to the top, then the roof behind them.
  for (const [p, q] of [[a, b], [b, c], [c, d], [d, a]]) kit.wall(p, q, (p === c ? 19.35 : top) - z[4], kit.facade({ on: "brick", paint: "brick", trim: "brick", bays: 0 }), { from: z[4], foot: 0, relief: false });
  // Measured on CX, the roof falls from the front and the north side to a drain at the back,
  // under a low wall. South of the drain it cannot be seen: it is drawn level across (guess).
  const drain = -7.5, low = 18.1, rear = 19.35, tin = "tinroof/tin";
  kit.plane([[-u, -v0, top], [drain, -v0, top - 0.2], [drain, v, low], [-u, v, 19.15]], tin);
  kit.plane([[drain, -v0, top - 0.2], [u, -v0, top - 0.2], [u, v, low], [drain, v, low]], tin);
  const inner = kit.facade({ on: "brick", paint: "darkbrick", trim: "brick", bays: 0 });
  kit.wall(d, c, rear - low, inner, { from: low, foot: 0, relief: false });
  kit.wall(c, b, top - low, inner, { from: low, foot: 0, relief: false });
  kit.band([b, c, d], rear - 0.02, rear + 0.08, 0.06, "plain/tin", { closed: false });
  for (const y of [-10, -5.7, -1.3, 3.3, 8.1, 12.65]) if (y < v) kit.chimney([-u + 0.45, y], 18.9, 20.92, { wide: 0.75, deep: 1.25, skin: "brick/brick" });
  kit.chimney([-10.5, -10.6], 18.7, 20.95, { wide: 0.62, deep: 0.75, skin: "brick/brick" });
  for (const x of [-13.7, -5.15, 5, 13]) kit.chimney([x, v - 0.45], low, 20.14, { wide: 0.86, deep: 0.7, skin: "brick/brick" });
  // The skylight over the stairs, with a round ventilator at its north end.
  const [s0, s1, s2, s3] = [-8, 8, -7.6, -4.8], mid = (s2 + s3) / 2, sill = 18.87;
  kit.box([s0, s2, low], [s1, s3, sill + 0.12], "plain/tin", { top: false });
  kit.gable([s0, s2, s1, s3], sill + 0.12, 0.75, { along: "u", over: 0.05, skin: "glass/slate", trim: "white", deep: 0.06 });
  for (const [x, y0, y1] of [[s0, s3, s2], [s1, s2, s3]]) kit.wall([x, y0], [x, y1], 0.02, kit.facade({ on: "plain", paint: "white", bays: 0 }), { from: sill + 0.1, foot: 0, gable: 0.75, relief: false });
  kit.lathe([s0 + 0.45, mid], [[0.24, sill + 0.75], [0.24, sill + 1.35], [0.32, sill + 1.35], [0.02, sill + 1.65]], { sides: 12, skin: "white" });
  kit.fine(() => {
    for (let x = s0; x <= s1 + 0.01; x += 1.04) for (const [y0, y1] of [[s2, mid], [s3, mid]]) kit.beam([x, y0, sill + 0.14], [x, y1, sill + 0.89], 0.07, 0.05, "plain/white");
  });
  const line = [d, a, b];
  course(kit, line, 4.85, 0.35, 0.22, "plain/white");
  course(kit, line, z[3] + 0.32, 0.22, 0.12, SMOOTH);
  kit.cornice(line, z[4] - 0.35, { high: 1.45, out: 0.35, skin: BRICK, style: "corbel", closed: false });
  // The crown is of dark metal, in three mouldings.
  for (const [y0, y1, out] of [[19.2, 19.32, 0.38], [19.32, 19.5, 0.45], [19.5, top + 0.02, 0.55]]) kit.band(line, y0, y1, out, "plain/tar", { closed: false });
  kit.fine(() => {
    // The piers of brick run through to the cornice. Windows in the bare south wall.
    for (const e of [f, g]) for (let i = 0; i < e.x.length - 1; i += 2) kit.bar(e.p, e.x[i] + 0.05, e.x[i + 1] - 0.05, 5.2, z[4] - 0.4, 0.14, BRICK);
    // The railing: four thin bars, and every 1.6 metres two posts with a heart of two
    // scrolls between them and half an octagon at each side.
    for (const [p, q] of [[d, a], [a, b]]) {
      const at = kit.onWall(p, q, top + 0.03), l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round((l - 1.3) / 1.6), w = (l - 2.9) / (n - 1), o = 0.05;
      const iron = (x0, y0, x1, y1, t = 0.03) => kit.beam(at(x0, y0, o), at(x1, y1, o), t, t, "plain/iron", { ends: false });
      for (const y of [0.05, 0.7]) iron(0, y, l, y);
      for (const x of [0.03, l - 0.03]) iron(x, -0.05, x, 0.9, 0.05);
      for (let i = 0; i < n; i++) {
        const c = 1.45 + i * w;
          if (i) for (const y of [0.26, 0.53]) iron(c - w + 0.38, y, c - 0.38, y);
        for (const s of [-1, 1]) {
          iron(c + s * 0.21, -0.04, c + s * 0.21, 0.84, 0.045);
          kit.pyramid(at(c + s * 0.21, 0, o).slice(0, 2), 0.09, top + 0.86, 0.14, { skin: "iron", trim: "iron", over: 0, finial: 0 });
          const heart = [[0.06, 0.55], [0.04, 0.61], [0.09, 0.66], [0.15, 0.63], [0.17, 0.55], [0.13, 0.44], [0, 0.27], [0.04, 0.22], [0.1, 0.24], [0.15, 0.19], [0.14, 0.11], [0.08, 0.08], [0.05, 0.13]];
          for (let k = 1; k < heart.length; k++) iron(c + s * heart[k - 1][0], heart[k - 1][1], c + s * heart[k][0], heart[k][1]);
          iron(c + s * 0.21, 0.7, c + s * 0.38, 0.53);
          iron(c + s * 0.38, 0.53, c + s * 0.38, 0.26);
          iron(c + s * 0.38, 0.26, c + s * 0.21, 0.05);
        }
      }
    }
    kit.sign("BOSTON BLOCK", f.p(f.x[7] - 0.4, 0, 0).slice(0, 2), f.p(f.x[8] + 0.4, 0, 0).slice(0, 2), 4.55, 0.4, { out: 0.3 });
  });
}
