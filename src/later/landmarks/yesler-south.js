// The south side of Yesler Way between First and Occidental Avenues: the Sanderson Block with
// the Merchants' Café, its narrow neighbour at 111, and the Korn Block at the corner, by Elmer
// Fisher, 1889 to 1890. After photographs of the fronts as they stand and of about 1900. Together with
// them the Scheuerman Block at First Avenue and Cherry Street, by the same architect, after a
// photograph by La Roche of about 1892 that looks up Cherry Street.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const BRICK = "brick/brick", FINE = "plain/sandstone";
const party = (kit, sides, high) => sides.forEach(([p, q]) => kit.wall(p, q, high, kit.facade({ on: "brick", paint: "brick", foot: "stone" })));

register("merchants-cafe", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 12.3, TOP = 13.4, BLUE = "plain/slate";
  const f = new Front(kit, a, b, { levels: [0, 4.9, 8.8, EAVE], skin: BRICK, stone: FINE, foot: "ashlar/granite", high: TOP, wood: "bottle", lit: 0.3 });
  const four = { w: 0.92, pitch: f.l / 4 - 0.02, ledge: false, across: 2, up: 3 };
  f.bays([[1, [shop({ w: f.l - 0.7, h: 4.1, wood: "bottle", door: 0.5 }), wins(4, { ...four, h: 2.4, sill: 0.4 }), wins(4, { ...four, h: 2.4, sill: 0.5 })]]]);
  f.rect(0, f.l, EAVE, TOP, BRICK);
  kit.fine(() => {
    // Stepped brick over the windows, belts of stone with panels between them.
    for (const y of [7.75, 11.75]) for (let k = 0; k < 4; k++) for (const j of [0, 1, 2]) f.bar(f.l / 2 + (k - 1.5) * four.pitch - 0.5 - j * 0.07, f.l / 2 + (k - 1.5) * four.pitch + 0.5 + j * 0.07, y + j * 0.14, y + j * 0.14 + 0.1, 0.05 + j * 0.04, BRICK);
    f.course(8.22, 8.36, 0.14, BLUE);
    f.course(9.05, 9.22, 0.14, BLUE);
    for (let k = 0; k < 4; k++) f.bar(f.l / 2 + (k - 1.5) * four.pitch - 0.42, f.l / 2 + (k - 1.5) * four.pitch + 0.42, 8.5, 8.92, 0.05, BLUE);
    f.course(4.15, 4.7, 0.16, "plain/bottle");
    f.course(4.7, 4.95, 0.4, "plain/slate");
    for (const x of [0, f.l - 0.35]) f.bar(x, x + 0.35, 4.5, 5.25, 0.45, "plain/slate");
    kit.letters("MERCHANTS CAFE", f.at(0.4), f.at(f.l - 0.4), 4.2, 0.44, { ink: "gold", board: "bottle", out: 0.19 });
    f.course(12.35, 12.5, 0.08, "plain/terracotta");
    f.course(TOP - 0.15, TOP + 0.05, 0.1, FINE);
    f.awning(0.3, f.l - 0.3, 3.7, 1.7);
  });
  kit.wall(b, c, TOP - 0.1, kit.facade({ on: "brick", paint: "brick", window: "brick", storeys: 3, first: 4.9, bays: 5, ground: "blank", door: 1, foot: "stone", lit: 0.25 }));
  party(kit, [[e, a]], TOP - 0.1);
  rear(kit, c, e, TOP - 0.3, { storeys: 3, first: 4.9, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.7, { parapet: 0.6, lights: [[1.5, 0, 3, 1.8]] });
});

register("yesler-111", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 12.2, TOP = 13.6, PINK = "brick/pinkbrick";
  const f = new Front(kit, a, b, { levels: [0, 4.6, 8.4, EAVE], skin: PINK, stone: FINE, foot: "ashlar/granite", high: TOP, wood: "brown", lit: 0.25 });
  const o = { w: 2, pitch: 3.2, across: 3, posts: 2, lintel: true };
  f.bays([[1, [shop({ w: f.l - 0.8, h: 3.9, wood: "brown", door: 0.3 }), wins(2, { ...o, h: 2.5, sill: 0.4 }), wins(2, { ...o, h: 2.6, sill: 0.5 })]]]);
  f.rect(0, f.l, EAVE, TOP, PINK);
  kit.fine(() => {
    for (const x of [0, f.l / 2 - 0.35, f.l - 0.7]) f.bar(x, x + 0.7, 4.8, 12.6, 0.14, PINK, { under: false });
    f.course(4.05, 4.5, 0.14, "plain/brown");
    f.course(4.5, 4.7, 0.34, "plain/brown");
    f.course(8.15, 8.35, 0.12, FINE);
    f.row(0.05, f.l - 0.05, 12.65, 0.14, 0.14, PINK, { every: 0.34, high: 0.35 });
    f.course(13, 13.2, 0.2, PINK);
    f.course(TOP - 0.12, TOP + 0.06, 0.12, FINE);
  });
  party(kit, [[b, c], [e, a]], TOP - 0.1);
  rear(kit, c, e, TOP - 0.3, { storeys: 3, first: 4.6, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.7, { parapet: 0.6, lights: [[0, 1, 2, 5]], chimneys: [[3, 4]] });
});

register("korn-block", (kit, record, plan) => {
  // First edge Yesler Way from the corner to the west, last the cut corner, before it Occidental Avenue.
  const ring = ringOf(plan.q), [a, b, c, d, e] = ring, EAVE = 12.6, TOP = 13.5, PINK = "brick/pinkbrick", BLUE = "plain/slate";
  const look = { levels: [0, 4.6, EAVE], skin: PINK, stone: FINE, foot: "ashlar/granite", high: TOP, wood: "bottle", lit: 0.25 };
  const arch = (w, n) => wins(1, { w, h: 7.1, sill: 0.4, head: 2, across: n, up: 4, posts: n, panels: [[3, 3.9, BLUE]], ring: 0.34, ringSkin: PINK, label: true, labelSkin: "plain/black", deep: 0.34 });
  const store = shop({ h: 3.9, wood: "bottle" });
  const dress = (f) => {
    f.rect(0, f.l, EAVE, TOP, PINK);
    kit.fine(() => {
      f.course(4.1, 4.55, 0.16, "plain/bottle");
      for (const x of f.x) f.bar(Math.max(0, x - 0.26), Math.min(f.l, x + 0.26), 4.6, 11, 0.16, PINK, { under: false }), f.bar(Math.max(0, x - 0.34), Math.min(f.l, x + 0.34), 10.3, 10.6, 0.26, BLUE), f.bar(Math.max(0, x - 0.3), Math.min(f.l, x + 0.3), 0, 4.1, 0.14, "plain/bottle", { under: false });
      f.course(13, 13.15, 0.1, PINK);
      f.course(TOP - 0.15, TOP + 0.05, 0.16, FINE);
    });
  };
  const yesler = new Front(kit, a, b, look), cut = new Front(kit, e, a, look), occ = new Front(kit, d, e, look);
  yesler.bays([[2.5, [store, arch(1.15, 1)]], [5, [store, arch(3, 3)]], [5, [store, arch(3, 3)]], [2.5, [entry({ w: 1.4, h: 3.5, head: 0, back: 1 }), arch(1.15, 1)]]]);
  cut.bays([[1, [entry({ w: 1.9, h: 3.6, head: 0, back: 1 }), arch(1.8, 2)]]]);
  occ.bays([[4.6, [store, arch(3, 3)]], [4.6, [store, arch(3, 3)]], [4.6, [store, arch(3, 3)]], [2.4, [store, arch(1.15, 1)]]]);
  for (const f of [yesler, cut, occ]) dress(f);
  party(kit, [[b, c]], TOP - 0.1);
  rear(kit, c, d, TOP - 0.3, { storeys: 3, first: 4.6, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.7, { parapet: 0.6, lights: [[0, 1, 5, 3]], chimneys: [[-4, 6]] });
});

register("scheuerman-block", (kit, record, plan) => {
  // First edge First Avenue, second Cherry Street, which climbs beside it.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 13.1, TOP = 14.4, DARK = "plain/maroon";
  const look = { levels: [0, 4.9, 8.9, EAVE], skin: BRICK, stone: "ashlar/sandstone", foot: "ashlar/granite", high: TOP, wood: "maroon", lit: 0.25 };
  const wide = [wins(1, { w: 3.1, h: 3.1, sill: 0.4, head: 1, across: 3, up: 2, posts: 3, ring: 0.36 }), wins(1, { w: 3, h: 3.55, sill: 0.3, head: 2, across: 3, up: 2, posts: 3, ring: 0.36 })];
  const slim = [wins(1, { w: 1.35, h: 3, sill: 0.45, head: 1, across: 2, ring: 0.28 }), wins(1, { w: 1.35, h: 3.3, sill: 0.4, head: 2, across: 2, ring: 0.28 })];
  const first = new Front(kit, a, b, look), cherry = new Front(kit, b, c, look), store = shop({ h: 4, wood: "maroon" });
  first.bays(Array(4).fill([1, [store, ...wide]]));
  const low = wins(1, { w: 1.2, h: 2.2, sill: 1.7, lintel: true });
  cherry.bays([[1.25, [store, ...slim]], [1.25, [store, ...slim]], ...[low, low, entry({ w: 1.5, h: 3.3, back: 1, head: 0 }), low, low, low, low, low].map((g) => [1, [g, ...slim]])]);
  for (const f of [first, cherry]) {
    f.rect(0, f.l, EAVE, TOP, BRICK);
    kit.fine(() => {
      const end = f === first ? f.l : f.x[2];
      f.bar(0, end, 4.1, 4.6, 0.14, DARK);
      f.bar(0, end, 4.6, 4.9, 0.4, DARK);
      if (f === cherry) f.bar(end, f.l, 4.7, 4.9, 0.12, FINE);
      for (const x of f.x) f.bar(Math.max(0, x - 0.3), Math.min(f.l, x + 0.3), 4.9, 13.1, 0.14, BRICK, { under: false });
      f.course(8.5, 8.68, 0.1, "plain/terracotta");
      f.course(13.05, 13.25, 0.18, "plain/terracotta");
      // A round boss in the head of each wide window.
      if (f === first) for (let i = 0; i < 4; i++) {
        const h = (f.x[i] + f.x[i + 1]) / 2;
        f.bar(h - 1.45, h + 1.45, 11.15, 11.3, -0.1, "plain/maroon");
        f.poly(Array.from({ length: 10 }, (_, k) => [h + 0.42 * Math.cos((k * Math.PI) / 5), 11.85 + 0.42 * Math.sin((k * Math.PI) / 5)]), "plain/maroon", -0.12);
      }
    });
  }
  kit.cornice([a, b, c], 13.55, { high: 0.9, out: 0.65, skin: "maroon", style: "plain", closed: false });
  kit.fine(() => {
    kit.letters("HATTERS   HERSHBERG & CO.   FURNISHERS", first.at(0.5), first.at(first.l - 0.5), 4.15, 0.38, { ink: "gold", board: "maroon", out: 0.17 });
    for (let i = 0; i < 4; i++) first.awning(first.x[i] + 0.15, first.x[i + 1] - 0.15, 3.9, 1.5);
    // Large boards on the roof edge carry the name to both streets.
    for (const [f, text] of [[first, "HERSHBERG & CO."], [cherry, "HERSHBERG & CO. CLOTHIERS"]]) {
      const [p, q] = [f.at(0.4, -0.5), f.at(f.l - 0.4, -0.5)];
      for (const [m, n] of [[p, q], [q, p]]) kit.quad([...m, TOP - 0.3], [...n, TOP - 0.3], [...n, TOP + 1.9], [...m, TOP + 1.9], "plain/black");
      kit.letters(text, p, q, TOP + 0.3, 1.35, { ink: "white", board: "black", font: 1, out: 0.04 });
    }
  });
  party(kit, [[e, a]], TOP - 0.1);
  rear(kit, c, e, TOP - 0.3, { storeys: 3, first: 4.9, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.7, { parapet: 0.6, lights: [[-3, 2, 3, 8], [4, 4, 3, 6]], chimneys: [[0, 12]] });
});
