// Occidental Avenue between Main and Jackson Streets: on the west side the Ingels Block, the
// Waltham Block and the four-storey row that the map of 1893 shows as being built, all after
// one photograph of about 1899. On the east side the State Building, of which no old
// photograph was found: its size is from the map, its front is made up in the manner of the time.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const BRICK = "brick/brick", FINE = "plain/sandstone";

register("ingels-block", (kit, record, plan) => {
  // First edge Occidental Avenue from the corner, last the cut corner, before it Jackson Street.
  const ring = ringOf(plan.q), [a, b, c, d, e] = ring, EAVE = 11.6, TOP = 13.4;
  const BLOCK = "ashlar/buff", TRIM = "plain/buff", look = { levels: [0, 4.4, 8, EAVE], skin: BLOCK, stone: TRIM, foot: "ashlar/granite", high: TOP, wood: "brown", lit: 0.25 };
  const store = shop({ h: 3.7, wood: "brown", skin: BLOCK }), two = { w: 1.05, pitch: 1.75, h: 2.6, ledge: false, course: true };
  const bay = [store, wins(2, { ...two, sill: 0.35 }), wins(2, { ...two, sill: 0.5 })];
  const dress = (f) => {
    f.rect(0, f.l, EAVE, TOP, BLOCK);
    kit.fine(() => {
      f.course(3.75, 4.2, 0.12, TRIM);
      f.course(4.2, 4.42, 0.36, TRIM);
      f.course(11.4, 11.55, 0.12, TRIM);
      for (const x of f.x) f.bar(Math.max(0, x - 0.42), Math.min(f.l, x + 0.42), 0, 11.4, 0.12, BLOCK, { under: false });
      for (let i = 0; i + 1 < f.x.length; i++) for (const s of [-0.87, 0.87]) for (const k of [-0.27, 0.27]) f.bar((f.x[i] + f.x[i + 1]) / 2 + s - k - 0.22, (f.x[i] + f.x[i + 1]) / 2 + s - k + 0.22, 7.45, 7.95, 0.05, TRIM);
    });
  };
  const occ = new Front(kit, a, b, look), jackson = new Front(kit, d, e, look), cut = new Front(kit, e, a, look);
  occ.bays(Array(3).fill([1, bay]));
  jackson.bays(Array(7).fill([1, bay]));
  cut.bays([[1, [entry({ w: 2.1, h: 3.5, skin: BLOCK, back: 1, ring: 0.3 }), wins(1, { w: 2, h: 2.75, sill: 0.35 }), wins(1, { w: 2, h: 2.7, sill: 0.5 })]]]);
  for (const f of [occ, jackson, cut]) dress(f);
  kit.cornice([d, e, a, b], 12.5, { high: 0.9, out: 0.55, skin: "buff", style: "plain", closed: false });
  // A block with the year stands on the corner, a small balcony hangs over the door.
  const h = cut.l / 2, q = [cut.at(0.1, 0.1), cut.at(cut.l - 0.1, 0.1), cut.at(cut.l - 0.1, -0.7), cut.at(0.1, -0.7)];
  kit.walls(q, 1.75, kit.facade({ on: "plain", paint: "buff" }), { from: TOP - 0.1, foot: 0, relief: false });
  kit.flat(q, TOP + 1.65, TRIM);
  kit.fine(() => {
    cut.bar(0, cut.l, TOP + 1.45, TOP + 1.7, 0.24, TRIM);
    kit.letters("1889", cut.at(h - 0.6), cut.at(h + 0.6), TOP + 0.55, 0.5, { ink: "black", board: "cream", out: 0.13 });
    kit.letters("INGELS BLOCK", cut.at(0.3), cut.at(cut.l - 0.3), 11.75, 0.42, { ink: "black", board: "buff", out: 0.04 });
    cut.bar(0.1, cut.l - 0.1, 4.2, 4.42, 0.85, TRIM);
    kit.rail(cut.at(0.2, 0.75), cut.at(cut.l - 0.2, 0.75), 4.42, { pattern: "spindles", high: 0.7, skin: "buff" });
    for (const s of [-1, 1]) cut.column(h + s * 1.35, 0.4, 3.5, 0.14, 0.2, TRIM);
    kit.letters("CRESCENT COFFEE & SPICE CO.", occ.at(0.6), occ.at(occ.l - 0.6), 3.8, 0.34, { ink: "gold", board: "black", out: 0.15 });
  });
  kit.wall(b, c, TOP - 0.3, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, d, TOP - 0.3, { storeys: 3, first: 4.4, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.9, { parapet: 0.8, wall: BRICK, lights: [[0, 5, 4, 6]] });
});

// Two shops, two rows of three windows, the upper one an arcade.
register("waltham-block", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 13, TOP = 15, WHITE = "plain/cream";
  const f = new Front(kit, a, b, { levels: [0, 4.9, 8.8, EAVE], skin: BRICK, stone: FINE, foot: "ashlar/granite", high: TOP, wood: "maroon", lit: 0.22 });
  const o = { w: 1.65, pitch: 2.45, ledge: false, course: true };
  f.bays([[1, [shop({ h: 4, wood: "maroon" }), wins(3, { ...o, h: 2.9, sill: 0.3 }), wins(3, { ...o, h: 3.15, sill: 0.45, head: 2, across: 2, ring: 0.3, ringSkin: BRICK, label: true, labelSkin: "plain/terracotta", columns: true, columnSkin: "plain/terracotta" })]], [1, [shop({ h: 4, wood: "maroon" }), wins(3, { ...o, h: 2.9, sill: 0.3 }), wins(3, { ...o, h: 3.15, sill: 0.45, head: 2, across: 2, ring: 0.3, ringSkin: BRICK, label: true, labelSkin: "plain/terracotta", columns: true, columnSkin: "plain/terracotta" })]]]);
  f.rect(0, f.l, EAVE, TOP, BRICK);
  kit.fine(() => {
    for (const x of f.x) f.bar(Math.max(0, x - 0.4), Math.min(f.l, x + 0.4), 0, 4.1, 0.2, WHITE, { under: false });
    f.course(4.1, 4.5, 0.12, WHITE);
    f.course(4.5, 4.85, 0.36, WHITE);
    f.course(8.5, 8.7, 0.12, WHITE);
    f.row(0.05, f.l - 0.05, 13, 0.16, 0.22, "plain/terracotta", { every: 0.42, high: 0.7 });
    f.course(13.7, 13.9, 0.26, "plain/terracotta");
    f.course(TOP - 0.2, TOP + 0.05, 0.34, "plain/terracotta");
    for (const x of [0, f.l - 0.8]) f.bar(x, x + 0.8, 13, TOP + 0.4, 0.3, BRICK);
    kit.letters("WALTHAM", f.at(f.l / 2 - 2.4), f.at(f.l / 2 + 2.4), 14.05, 0.6, { ink: "cream", board: "brick", out: 0.05 });
  });
  for (const [p, q] of [[b, c], [e, a]]) kit.wall(p, q, TOP - 0.3, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, e, TOP - 0.4, { storeys: 3, first: 4.9, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.9, { parapet: 0.8, lights: [[-4, 2, 2.6, 8], [4, 2, 2.6, 8]], chimneys: [[0, 9, 1.8]] });
});

register("main-street-row", (kit, record, plan) => {
  // Four shops, over each three windows; two floors stand between tall piers under one arcade.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 17.4, TOP = 20;
  const LIGHT = "brick/buff", TRIM = "plain/buff", look = { levels: [0, 4.8, 9, EAVE], skin: LIGHT, stone: TRIM, foot: "ashlar/granite", high: TOP, wood: "bottle", lit: 0.12 };
  const bay = (ground) => [ground, wins(3, { w: 1.35, pitch: 2.5, h: 2.85, sill: 0.3, ledge: false }), { ...wins(3, { w: 1.35, pitch: 2.5, h: 7.5, sill: 0.3, head: 2, up: 4, deep: 0.36, panels: [[3, 3.9, LIGHT]], ring: 0.28, ringSkin: LIGHT, label: true, labelSkin: "plain/terracotta", ledge: false }) }];
  const dress = (f) => {
    f.rect(0, f.l, EAVE, TOP, LIGHT);
    kit.fine(() => {
      f.course(4, 4.5, 0.12, "plain/bottle");
      f.course(4.5, 4.8, 0.32, "plain/bottle");
      f.course(8.25, 8.65, 0.1, "plain/tan");
      f.course(8.65, 9, 0.4, TRIM);
      // The second floor and the piers of the shops are laid in bands.
      for (let y = 5; y < 8.1; y += 0.42) for (let i = 0; i + 1 < f.x.length; i++) {
        const h = (f.x[i] + f.x[i + 1]) / 2, cuts = [f.x[i], h - 3.175, h - 1.825, h - 0.675, h + 0.675, h + 1.825, h + 3.175, f.x[i + 1]];
        for (let k = 0; k < 8; k += 2) if (cuts[k + 1] > cuts[k]) f.bar(cuts[k], cuts[k + 1], y, y + 0.3, 0.07, TRIM, { ends: false, under: false });
      }
      for (const x of f.x) for (let y = 0.1; y < 3.8; y += 0.42) f.bar(Math.max(0, x - 0.5), Math.min(f.l, x + 0.5), y, y + 0.32, 0.12, TRIM, { under: false });
      // Capitals under the arcade.
      for (let i = 0; i + 1 < f.x.length; i++) for (const k of [-1.25, 1.25]) f.bar((f.x[i] + f.x[i + 1]) / 2 + k - 0.55, (f.x[i] + f.x[i + 1]) / 2 + k + 0.55, 15.65, 16, 0.12, TRIM);
      for (const x of f.x) f.bar(Math.max(0, x - 0.85), Math.min(f.l, x + 0.85), 15.65, 16, 0.12, TRIM);
      f.row(0.05, f.l - 0.05, 17.55, 0.2, 0.22, TRIM, { every: 0.5, high: 0.75 });
      f.course(18.3, 18.5, 0.3, TRIM);
    });
  };
  const store = shop({ h: 3.9, wood: "bottle" }), occ = new Front(kit, a, b, look), main = new Front(kit, b, c, look);
  occ.bays(Array(4).fill([1, bay(store)]));
  main.bays([[1, bay(store)], [1, bay(wins(3, { w: 1.2, pitch: 2.5, h: 1.6, sill: 1.9 }))]]);
  dress(occ);
  dress(main);
  kit.cornice([a, b, c], 19.35, { high: 0.65, out: 0.55, skin: "buff", style: "plain", closed: false });
  kit.wall(e, a, TOP - 0.2, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, e, TOP - 0.4, { storeys: 4, first: 4.8, bays: 9, cap: 0.4 });
  roofOver(kit, ring, TOP - 1, { parapet: 0.9, wall: BRICK, lights: [[-9, 0, 4, 6], [9, 0, 4, 6]], huts: [[0, 3, 4, 4]] });
});

register("state-building", (kit, record, plan) => {
  // First edge Occidental Avenue from the corner of Main Street, last Main Street.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 17.2, TOP = 18.6, ROCK = "rustic/sandstone";
  const look = { levels: [0, 5, 9.2, 13.2, EAVE], skin: BRICK, stone: "ashlar/sandstone", foot: ROCK, high: TOP, wood: "brown", lit: 0.2 };
  const o = { w: 1.2, pitch: 1.7, course: true, ledge: false }, bay = (n, ground) => [ground, wins(n, { ...o, h: 2.9, sill: 0.5, lintel: "long" }), wins(n, { ...o, h: 2.7, sill: 0.5, lintel: "long" }), wins(n, { ...o, h: 2.75, sill: 0.45, head: 2, ring: 0.2, ringSkin: BRICK, label: true, labelSkin: FINE })];
  const store = shop({ h: 4.1, skin: ROCK, wood: "brown" }), door = entry({ w: 2.2, h: 4.2, skin: ROCK, back: 1.6, ring: 0.5, inside: FINE });
  const dress = (f) => {
    f.rect(0, f.l, EAVE, TOP, BRICK);
    kit.fine(() => {
      f.course(4.65, 5, 0.22, FINE);
      f.course(13, 13.2, 0.14, FINE);
      for (const x of f.x) f.bar(Math.max(0, x - 0.42), Math.min(f.l, x + 0.42), 5, 16.9, 0.18, BRICK, { under: false });
    });
  };
  const occ = new Front(kit, a, b, look), main = new Front(kit, e, a, look);
  occ.bays([[1, bay(3, store)], [1, bay(3, store)], [0.72, bay(2, door)], [1, bay(3, store)], [1, bay(3, store)]]);
  main.bays([[1, bay(3, wins(3, { w: 1, pitch: 1.9, h: 2.4, sill: 1.6, head: 1, skin: ROCK }))], [1, bay(3, wins(3, { w: 1, pitch: 1.9, h: 2.4, sill: 1.6, head: 1, skin: ROCK }))], [0.72, bay(2, door)], [1, bay(3, store)], [1, bay(3, store)]]);
  dress(occ);
  dress(main);
  const h = (occ.x[2] + occ.x[3]) / 2;
  kit.fine(() => {
    kit.letters("STATE BUILDING", occ.at(h - 2.3), occ.at(h + 2.3), 4.68, 0.28, { ink: "black", out: 0.24 });
    occ.awning(occ.x[1] + 0.5, occ.x[2] - 0.5, 3.8, 1.8);
  });
  kit.cornice([e, a, b], 17.6, { high: 1, out: 0.5, skin: "terracotta", style: "corbel", closed: false });
  kit.wall(b, c, TOP - 0.2, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, e, TOP - 0.4, { storeys: 4, first: 5, cap: 0.4 });
  roofOver(kit, ring, TOP - 1, { parapet: 0.9, lights: [[-5, 0, 3, 9], [6, 0, 3, 9]], huts: [[10, -8, 4, 4]] });
});
