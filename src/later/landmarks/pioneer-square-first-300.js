// First Avenue South from Main Street on: the hotel of Matilda Winehill at the corner, later the Vaughan Block, and the
// house of the A. Hambach Company beside it. After Asahel Curtis 2094 of 1901, letter KB.
//
// The camera is solved against the map of 1893 and the two streets were drawn flat from it. Heights, piers, windows
// and the bays of wood are measured to about 0.1 m. The third bay of the Hambach house lies half outside the picture and
// repeats the first. Colors are a guess, only light and dark is certain, and so are the walls toward the yards.
import { register } from "./index.js";
import { BRICK, ROCK, SAND, angle, pier, shell, side, strip } from "./pioneer-square-parts.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const TERRA = "plain/terracotta", WOOD = "plain/cream";

register("ps-winehill-block", (kit, record, plan) => {
  // The outline begins at the west edge of the cut corner: Main Street, the back, the south wall, First Avenue South, the cut.
  const ring = ringOf(plan.q), [a, b, c, d, e] = ring, EAVE = 14.2, TOP = 15.1;
  const look = { levels: [0, 5.05, 9.5, EAVE], skin: BRICK, stone: SAND, foot: "brick/brick", wood: "brown", high: TOP, deep: 0.3 };
  const main = new Front(kit, a, b, look), first = new Front(kit, d, e, look), cut = new Front(kit, e, a, look), p = [blank(), blank(), blank()];
  const head = { head: 1, ring: 0.3, ringSkin: SAND, ledge: false }, up = (w, n = 1) => [wins(1, { w, h: 3, sill: 0.75, across: n, posts: n, up: 3, ...head }), wins(1, { w, h: 2.35, sill: 0.35, across: n, posts: n, ...head })];
  const small = wins(1, { w: 1.2, h: 1.3, sill: 2.9, across: 2, up: 1, ...head }), store = (o) => shop({ h: 4.5, ...o });
  main.bays([
    [2.35, [store({ w: 1.7, door: null }), ...up(1)]], [0.6, p], [2.65, [small, ...up(1.55, 2)]], [0.4, p], [2.95, [small, ...up(1.5, 2)]], [0.45, p],
    [2.65, [small, ...up(0.95)]], [0.45, p], [2.85, [entry({ w: 1, h: 3.5, head: 1, back: 0.25, inside: BRICK, ring: 0.25, ringSkin: SAND }), ...up(1)]], [0.55, p],
    [5, [entry({ w: 1.9, h: 4.2, head: 1, back: 0.6, inside: BRICK }), blank(), blank()]], [0.3, p], [3, [store({ w: 2.9 }), ...up(1)]], [0.6, p],
    [2.75, [store({ w: 2.7 }), ...up(1.5, 2)]], [0.4, p], [2.95, [store({ w: 2.9, door: null }), ...up(1.5, 2)]], [0.5, p],
  ]);
  first.bays([
    [0.5, p], [1.7, [store({ w: 1.68, door: null }), ...up(0.95)]], [0.4, [store({ w: 0.28, door: null }), blank(), blank()]], [1.4, [store({ w: 1.38 }), ...up(0.75)]], [0.4, [store({ w: 0.28, door: null }), blank(), blank()]],
    [1.5, [store({ w: 1.48, door: null }), ...up(0.95)]], [0.5, p], [1.7, [store({ w: 1.6, door: null }), ...up(0.95)]], [0.4, [store({ w: 0.28, door: null }), blank(), blank()]], [1.45, [store({ w: 1.4, door: null }), ...up(1)]], [0.65, p],
  ]);
  cut.bays([[1, [entry({ w: 1.9, h: 4.1, head: 1, back: 0.9, skin: BRICK, ring: 0.3, ringSkin: BRICK }), blank(), blank()]]]);
  for (const [f, thick, thin, caps] of [
    [main, [1, 5, 9, 13, 17], [3, 7, 11, 15], [1, 3, 5, 7, 9, 11, 13, 15]],
    [first, [0, 6, 10], [2, 4, 8], [0, 2, 4, 6, 8]],
  ]) {
    f.rect(0, f.l, EAVE, TOP, BRICK);
    kit.fine(() => {
      f.course(4.9, 5.1, 0.24);
      f.course(14, EAVE + 0.15, 0.24, SAND);
      f.course(TOP - 0.16, TOP, 0.1, SAND);
      f.row(0.1, f.l - 0.1, 13.72, 0.13, 0.12, BRICK, { every: 0.28, high: 0.22 });
      for (const i of thick) {
        f.bar(f.x[i] + 0.03, f.x[i + 1] - 0.03, 5.1, 13.7, 0.2, BRICK, { under: false });
        f.bar(f.x[i], f.x[i + 1], 0, 0.75, 0.24, SAND, { under: false });
        f.bar(f.x[i] - 0.05, f.x[i + 1] + 0.05, 4, 4.5, 0.26, SAND);
      }
      for (const i of thin) f.bar(f.x[i] + 0.03, f.x[i + 1] - 0.03, 5.1, 13.7, 0.12, BRICK, { under: false });
      // The sills run from pier to pier.
      for (let i = 0; i + 1 < f.x.length; i++) if (f.x[i + 1] - f.x[i] > 1 && f.x[i + 1] - f.x[i] < 4) for (const y of [5.8, 9.85]) f.bar(f.x[i], f.x[i + 1], y - 0.17, y, 0.12, SAND);
      // Recessed fields in the parapet.
      for (let i = 0; i + 1 < caps.length; i++) f.bar(f.x[caps[i] + 1] + 0.2, f.x[caps[i + 1]] - 0.2, 14.5, 14.86, 0.05, "brick/darkbrick");
    });
    for (const i of caps) pier(kit, f, (f.x[i] + f.x[i + 1]) / 2, EAVE, 15.55, 0.5, BRICK, SAND);
  }
  pier(kit, main, main.l - 0.3, EAVE, 15.55, 0.5, BRICK, SAND);
  pier(kit, first, first.l - 0.3, EAVE, 15.9, 0.6, BRICK, SAND);
  // The iron beam over the shops.
  main.bar(main.x[11], main.x[17], 4.1, 4.9, 0.12, "plain/brown");
  first.bar(first.x[1], first.x[10], 4.5, 4.95, 0.12, "plain/brown");

  // The bay on the cut corner is of wood: windows of two lights with pilasters, a panel with the name, a pointed roof.
  const n = cut.at(cut.l / 2, 1), m = cut.at(cut.l / 2), OUT = 0.45, w0 = cut.at(0.1, OUT), w1 = cut.at(cut.l - 0.1, OUT);
  const bay = new Front(kit, w0, w1, { levels: [5.7, 9.4, 12.6, 13.7, 16.4], skin: WOOD, stone: WOOD, wood: "brown", high: 16.4, deep: 0.14 });
  bay.bays([[1, [wins(2, { w: 1.02, pitch: 1.2, h: 3.05, sill: 0.15, up: 3, ledge: false }), wins(2, { w: 1.02, pitch: 1.2, h: 2.3, sill: 0.6, ledge: false }), blank(WOOD), blank(WOOD)]]]);
  for (const [i, j] of [[cut.at(0.1, 0), w0], [w1, cut.at(cut.l - 0.1, 0)]]) kit.quad([...i, 5.7], [...j, 5.7], [...j, 16.4], [...i, 16.4], WOOD);
  kit.flat([cut.at(0.1, 0), w0, w1, cut.at(cut.l - 0.1, 0)].reverse(), 5.7, WOOD);
  const top = [cut.at(-0.1, OUT + 0.25), cut.at(cut.l + 0.1, OUT + 0.25), cut.at(cut.l + 0.1, -2.2), cut.at(-0.1, -2.2)], peak = cut.at(cut.l / 2, -0.85);
  kit.at({ at: peak, z: 0, turn: angle(e, a) }, () => {
    const h = cut.l / 2;
    kit.box([-h + 0.15, -1.2, EAVE], [h - 0.15, 1.2, 16.4], WOOD);
    kit.box([-h - 0.2, -1.5, 16.4], [h + 0.2, 1.5, 16.65], WOOD);
    kit.pyramid([0, 0], cut.l + 0.1, 16.65, 2, { skin: "slateroof/slateroof", over: 0 });
    kit.fine(() => kit.box([-0.05, -0.05, 18.4], [0.05, 0.05, 20.4], "plain/white"));
  });
  kit.fine(() => {
    for (const y of [9.05, 9.75, 12.45, 13.55]) bay.course(y, y + 0.14, 0.14, WOOD);
    for (const [y0, y1] of [[5.85, 9], [10, 12.4]]) for (const x of [0.1, bay.l / 2, bay.l - 0.1]) bay.bar(x - 0.09, x + 0.09, y0, y1, 0.1, WOOD, { under: false });
    for (const x of [0.3, 0.9, 1.5, 2.1]) if (x < bay.l - 0.5) bay.bar(x + 0.05, x + 0.5, 12.8, 13.35, 0.04, "plain/buff");
    kit.arch(w0, w1, { at: bay.l / 2, foot: 14, wide: bay.l - 0.6, high: 1.9, thick: 0.12, out: 0.06, skin: WOOD, sides: 8, head: 1 });
    kit.letters("VAUGHAN", bay.at(0.35), bay.at(bay.l - 0.35), 14.75, 0.5, { ink: "buff", out: 0.08, font: 1 });
    kit.letters("BLOCK", bay.at(0.8), bay.at(bay.l - 0.8), 14.15, 0.38, { ink: "buff", out: 0.08, font: 1 });
    kit.letters("COMMERCIAL", bay.at(-0.1), bay.at(bay.l + 0.1), 5.12, 0.36, { ink: "cream", board: "maroon", out: 0.12, font: 1 });
    kit.letters("ALASKA", bay.at(-0.1), bay.at(bay.l + 0.1), 5.48, 0.28, { ink: "cream", board: "maroon", out: 0.12, font: 1 });
    kit.letters("HOTEL.", bay.at(-0.1), bay.at(bay.l + 0.1), 4.72, 0.4, { ink: "cream", board: "maroon", out: 0.12, font: 1 });
    kit.letters("HEUSSY & FILZ", first.at(1.6), first.at(4.9), 4.55, 0.5, { ink: "sandstone", board: "black", out: 0.24, font: 1 });
    kit.letters("DRUGGISTS", first.at(0.6), first.at(1.6), 4.55, 0.5, { ink: "white", board: "maroon", out: 0.24, font: 1 });
    kit.letters("CHEMISTS", first.at(4.9), first.at(5.95), 4.55, 0.5, { ink: "white", board: "maroon", out: 0.24, font: 1 });
    kit.letters("DRUGS", first.at(2.1), first.at(4.5), 2.45, 0.65, { ink: "white", board: "black", out: 1.1, font: 1 });
    first.bar(0.7, 5.95, 4.1, 4.5, 0.7, "canvas/canvas");
  });

  // The other bay hangs over the door of the hotel on Main Street, two floors with a gable.
  const x0 = main.x[10] + 0.05, x1 = x0 + 2, O = 0.85;
  const over = new Front(kit, main.at(x0, O), main.at(x1, O), { levels: [5.1, 9.2, 13.1], skin: WOOD, stone: WOOD, wood: "brown", high: 13.1, deep: 0.12 });
  over.bays([[1, [wins(2, { w: 0.72, pitch: 0.86, h: 2.85, sill: 0.85, up: 3, ledge: false }), wins(2, { w: 0.72, pitch: 0.86, h: 2.05, sill: 0.95, ledge: false })]]]);
  for (const [i, j] of [[main.at(x0, 0), main.at(x0, O)], [main.at(x1, O), main.at(x1, 0)]]) {
    const cheek = new Front(kit, i, j, { levels: [5.1, 9.2, 13.1], skin: WOOD, stone: WOOD, wood: "brown", high: 13.1, deep: 0.1 });
    cheek.bays([[1, [wins(1, { w: 0.6, h: 2.85, sill: 0.85, up: 3, ledge: false }), wins(1, { w: 0.6, h: 2.05, sill: 0.95, ledge: false })]]]);
  }
  kit.flat([main.at(x0, 0), main.at(x0, O), main.at(x1, O), main.at(x1, 0)].reverse(), 5.1, WOOD);
  kit.flat([main.at(x0, 0), main.at(x0, O), main.at(x1, O), main.at(x1, 0)], 13.1, "tinroof/tin");
  kit.pediment(main.at(x0 - 0.15, 0), main.at(x1 + 0.15, 0), 13.1, 0.85, { out: O + 0.15, skin: "cream", trim: "cream" });
  // Behind it, the window that stands beside the bay on each floor.
  for (const [y, h] of [[5.8, 3], [9.85, 2.35]]) main.glass(x1 + 1.35, y, 0.9, h, { head: 1, out: 0.03 });
  kit.fine(() => {
    for (const y of [5.1, 5.85, 9, 9.75, 12.3, 12.95]) over.course(y, y + 0.12, 0.12, WOOD);
    kit.letters("ALASKA COMMERCIAL HOTEL", main.at(x1 + 0.1), main.at(x1 + 4), 4.3, 0.4, { ink: "white", board: "brown", out: 0.16, font: 1 });
  });
  side(kit, c, d, TOP - 0.2);
  rear(kit, b, c, TOP - 0.5, { storeys: 3, first: 5, cap: 0 });
  roofOver(kit, ring, 13.9, { parapet: 0.9, lights: [[-6, 0, 3, 2], [3, 0, 3, 2]], chimneys: [[9, 3, 2], [-11, -1, 2]] });
});

register("ps-hambach", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b] = ring, PALE = "brick/cream", STONE = "rustic/sandstone", EAVE = 15.1, TOP = 17.3;
  const f = new Front(kit, a, b, { levels: [0, 5.8, 10.35, EAVE], skin: PALE, stone: SAND, foot: "ashlar/sandstone", wood: "brown", high: TOP, deep: 0.35 });
  const pair = [shop({ h: 5, w: 3.75, door: 0.5 }), wins(2, { w: 1.4, pitch: 1.85, h: 3.35, sill: 0.75, up: 3, ledge: false }), wins(2, { w: 1.35, pitch: 1.85, h: 2.95, sill: 0.8, head: 2, ring: 0.36, ringSkin: "ashlar/sandstone", label: true, ledge: false })];
  const p = [blank(STONE), blank(), blank()], glass = [{ ...pair[0], door: null }, ...pair.slice(1)];
  f.bays([[0.95, p], [3.75, glass], [1.3, p], [3.75, pair], [1.3, p], [3.75, glass], [0.95, p]]);
  f.rect(0, f.l, EAVE, TOP, PALE);
  kit.cornice([a, b], EAVE, { high: 1.25, out: 0.7, skin: "brown", style: "dentil", closed: false });
  const posts = [f.x[0] + 0.5, (f.x[2] + f.x[3]) / 2, (f.x[4] + f.x[5]) / 2, f.l - 0.5];
  // The parapet stands higher over the middle bay, which carries the name.
  kit.at({ at: f.at(f.l / 2, -0.2), z: 0, turn: angle(a, b) }, () => kit.box([-(posts[2] - posts[1]) / 2, -0.2, TOP], [(posts[2] - posts[1]) / 2, 0.2, 18], PALE));
  posts.forEach((x, i) => {
    const mid = i === 1 || i === 2, z = mid ? 18 : 17.1;
    pier(kit, f, x, EAVE + 0.6, z, 0.85, PALE, SAND);
    kit.at({ at: f.at(x, 0.1 - 0.42), z: 0, turn: angle(a, b) }, () => kit.pyramid([0, 0], 1, z, 0.5, { skin: TERRA, over: 0 }));
  });
  kit.fine(() => {
    f.course(5.5, 5.85, 0.14, STONE);
    f.course(10, 10.35, 0.1, STONE);
    f.course(8.9, 9.02, 0.04);
    f.course(TOP - 0.12, TOP + 0.04, 0.08, TERRA);
    for (const i of [0, 2, 4, 6]) {
      const [x0, x1] = [f.x[i], f.x[i + 1]];
      // Rough blocks in the piers of the shops, with a carved one on top.
      for (let y = 0.95; y < 4.9; y += 0.42) f.bar(x0 + 0.02, x1 - 0.02, y, y + 0.32, 0.16, STONE);
      f.bar(x0, x1, 0, 0.9, 0.14, SAND, { under: false });
      f.bar(x0 + 0.03, x1 - 0.03, 5.02, 5.42, 0.14, TERRA);
      f.bar(x0, x1, 13, 13.4, 0.1, TERRA);
      f.bar(x0 + 0.04, x1 - 0.04, 5.85, 15, 0.08, PALE, { under: false });
    }
    for (const i of [1, 3, 5]) {
      const [x0, x1] = [f.x[i], f.x[i + 1]], m = (x0 + x1) / 2;
      f.bar(x0, x1, 5.02, 5.42, 0.05, "plain/brown");
      for (const y of [6.55, 11.12]) f.bar(x0, x1, y - 0.17, y, 0.14, "plain/brown");
      for (const s of [-1, 1]) for (const y of [6, 10.55]) f.bar(m + s * 0.92 - 0.65, m + s * 0.92 + 0.65, y, y + 0.3, 0.03, PALE);
      f.bar(m - 0.24, m + 0.24, 13, 13.4, 0.12, TERRA);
      for (const y of [14.65, 14.85]) f.bar(x0, x1, y, y + 0.08, 0.1, PALE);
    }
    kit.letters("A. HAMBACH CO.", f.at(posts[1] + 0.55), f.at(posts[2] - 0.55), 16.7, 0.8, { ink: "cream", board: "terracotta", out: 0.06, font: 1 });
    kit.letters("305", f.at(f.x[5] + 1.4), f.at(f.x[5] + 2.2), 2.95, 0.25, { ink: "gold", out: -0.28, font: 1 });
    kit.letters("A. HAMBACH CO.", f.at(f.x[5] + 0.9), f.at(f.x[6] - 0.3), 2.5, 0.28, { ink: "gold", out: -0.28, font: 1 });
  });
  shell(kit, ring, TOP - 0.3, "brick");
  roofOver(kit, ring, 15.6, { parapet: 1.2, lights: [[-3, 0, 2.4, 6], [3, 6, 2.4, 6]], huts: [[4, -8, 3, 3]] });
});

// 309 First Avenue South, the Maud Building. No view before 1903 shows its front plainly. Asahel Curtis 2033 of about
// 1906 has it at a slant, with the great cornice, and Victor Steinbrueck's elevation of 1969, after which the widths and
// heights are read, has the same openings and the year 1889 on the wall.
register("ps-maud-building", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b] = ring, STONE = "ashlar/sandstone", EAVE = 14, TOP = 15.5;
  const f = new Front(kit, a, b, { levels: [0, 4.6, 8.6, 12.4, EAVE], skin: STONE, stone: SAND, foot: ROCK, wood: "brown", high: TOP, deep: 0.3 });
  const k = f.l / 9.1, at = [1.57, 3.42, 5.9, 7.6].map((x) => x * k);
  strip(f, 0, 4.6, [[1.28 * k, entry({ w: 1.35, h: 3.8, back: 0.8, ring: 0.45, ringSkin: SAND })], [5.56 * k, shop({ w: 6.05 * k, h: 3.75 })]]);
  strip(f, 4.6, 8.6, at.map((x) => [x, wins(1, { w: 1.14, h: 2.55, sill: 0.6, up: 3 })]));
  strip(f, 8.6, 12.4, at.map((x) => [x, wins(1, { w: 1.14, h: 2.7, sill: 0.65, head: 2, up: 3, ring: 0.32, ringSkin: SAND })]));
  strip(f, 12.4, EAVE, at.map((x) => [x, wins(1, { w: 0.92, h: 0.78, sill: 0.5, up: 1, ledge: false })]));
  f.rect(0, f.l, EAVE, TOP, STONE);
  kit.cornice([a, b], EAVE, { high: 1.15, out: 1.15, skin: "brown", style: "bracket", every: 0.8, closed: false });
  kit.fine(() => {
    // Two iron posts carry the beam over the shop.
    for (const x of [4.63, 6.7]) f.column(x * k, 0, 3.75, 0.14, 0.02, "plain/brown");
    f.bar(2.5 * k, f.l, 3.75, 4.3, 0.1, "plain/brown");
    f.bar(2.3 * k, f.l, 4.3, 4.5, 0.28, "plain/brown");
    for (const x of at) {
      f.bar(x - 0.78, x + 0.78, 7.76, 8.15, 0.06, SAND);
      f.bar(x - 0.57, x + 0.57, 6.8, 6.98, -0.15, "plain/brown");
      for (let i = 0; i < 4; i++) for (const y of [8.32, 8.62]) f.bar(x - 0.56 + i * 0.28, x - 0.32 + i * 0.28, y, y + 0.24, 0.05, TERRA);
    }
    kit.letters("MAUD", f.at(4.15 * k), f.at(5.1 * k), 13.25, 0.26, { ink: "brown", out: 0.03, font: 1 });
    kit.letters("1889", f.at(4.25 * k), f.at(5 * k), 12.9, 0.24, { ink: "brown", out: 0.03, font: 1 });
  });
  shell(kit, ring, TOP - 0.6);
  roofOver(kit, ring, 14.2, { parapet: 0.7, lights: [[0, 2, 2, 3]], chimneys: [[-4, 6], [4, -4]] });
});
