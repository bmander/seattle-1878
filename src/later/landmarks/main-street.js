// The blocks at First Avenue South and Main Street: the Squire-Latimer Building, later the
// Grand Central Hotel, the Marshall Buildings with the Windsor and later the Globe Hotel, the
// Leland beside them, and the New England Hotel across the street. After photographs of the
// 1890s and 1900s by unnamed photographers and by Frank Shaw in 1961.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const BRICK = "brick/brick", STONE = "ashlar/sandstone", ROCK = "rustic/sandstone", FINE = "plain/sandstone";
const steps = (kit, f, x, wide) => {
  const [q, r] = [f.at(x, 0.05), f.at(x, 1.05)];
  kit.steps(q, [r[0] - q[0], r[1] - q[1]], { wide, top: 0, skin: "sandstone", solid: true });
};

register("squire-latimer", (kit, record, plan) => {
  // First edge First Avenue South from the north, second Main Street.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 18.4, TOP = 20.4;
  const look = { levels: [0, 5.5, 9.9, 14.3, EAVE], skin: BRICK, stone: STONE, foot: ROCK, high: TOP, wood: "brown", lit: 0.22 };
  const o = { w: 1.22, pitch: 1.95, course: true, ledge: false }, store = shop({ h: 4.4, skin: ROCK, wood: "bottle" });
  const three = [wins(3, { ...o, h: 3, sill: 0.55, lintel: "long" }), wins(3, { ...o, h: 2.9, sill: 0.6, head: 1, ring: 0.2, ringSkin: BRICK }), wins(3, { ...o, h: 2.8, sill: 0.55, head: 2, ring: 0.2, ringSkin: BRICK, label: true, labelSkin: "plain/terracotta" })];
  const five = [wins(5, { ...o, pitch: 1.72, h: 3, sill: 0.55, lintel: "long" }), wins(1, { w: 3.5, h: 3.4, sill: 0.45, head: 2, across: 3, up: 2, posts: 3, ring: 0.34, ringSkin: BRICK, course: true }), wins(5, { ...o, pitch: 1.72, h: 2.8, sill: 0.55, head: 2, ring: 0.2, ringSkin: BRICK, label: true, labelSkin: "plain/terracotta" })];
  const dress = (f, wide) => {
    f.rect(0, f.l, EAVE, TOP, BRICK);
    // A window on both sides of the great arch.
    const h = (f.x[wide] + f.x[wide + 1]) / 2;
    for (const s of [-1, 1]) f.glass(h + s * 3.1, 10.5, 1.1, 2.9, { head: 1, up: 2, out: 0.03 });
    kit.fine(() => {
      f.course(5.1, 5.5, 0.26, FINE);
      f.course(9.65, 9.85, 0.1, FINE);
      f.row(0.05, f.l - 0.05, 17.95, 0.16, 0.16, "plain/terracotta", { every: 0.38, high: 0.42 });
      f.course(18.4, 18.62, 0.3, "plain/terracotta");
      f.course(TOP - 0.18, TOP + 0.04, 0.12, "plain/terracotta");
      f.x.forEach((x) => {
        const s = Math.max(0, x - 0.45), t = Math.min(f.l, x + 0.45);
        f.bar(s, t, 5.5, TOP + 0.75, 0.24, BRICK);
        f.bar(s, t, TOP + 0.75, TOP + 0.95, 0.34, FINE);
        f.bar(s + 0.12, t - 0.12, TOP + 0.95, TOP + 1.25, 0.2, FINE);
        f.bar(s, t, 0, 5.1, 0.2, ROCK, { under: false });
      });
      // The parapet over the wide bay is pierced by narrow arches.
      for (let k = 0; k < 11; k++) f.bar(h - 3.9 + k * 0.72, h - 3.9 + k * 0.72 + 0.32, 18.85, 20, 0.02, "plain/black");
    });
  };
  const first = new Front(kit, a, b, look);
  first.bays([[8.6, [store, ...three]], [8.6, [store, ...three]], [10.4, [entry({ w: 3, h: 4.5, skin: ROCK, back: 2, ring: 0.6, ringOut: 0.3, inside: FINE }), ...five]], [8.6, [store, ...three]], [8.6, [store, ...three]]]);
  dress(first, 2);
  const h = (first.x[2] + first.x[3]) / 2;
  kit.fine(() => {
    // Clusters of short columns carry the arch over the way to the hotel.
    for (const s of [-1, 1]) for (const k of [0, 1, 2]) first.column(h + s * (1.72 + k * 0.36), 0, 2.7, 0.15, 0.2, FINE);
    for (const s of [-1, 1]) first.bar(h + s * 2.1 - 0.6, h + s * 2.1 + 0.6, 2.7, 3, 0.5, FINE);
    first.bar(h - 3, h + 3, 5.15, 5.6, 0.6, FINE);
    kit.letters("SQUIRE-LATIMER", first.at(h - 2.6), first.at(h + 2.6), 5.18, 0.34, { ink: "black", out: 0.62 });
    steps(kit, first, h, 3);
    first.awning(first.x[1] + 0.6, first.x[2] - 0.6, 3.8, 1.9);
    first.awning(first.x[4] + 0.6, first.x[5] - 0.6, 3.8, 1.9);
  });
  const blind = wins(1, { w: 0.95, h: 1.9, sill: 1.9, head: 2, skin: ROCK, ring: 0.3 }), side = new Front(kit, b, c, look);
  side.bays([[7.6, [blind, ...three]], [10.4, [wins(3, { w: 0.95, pitch: 2.6, h: 1.9, sill: 1.9, head: 2, skin: ROCK, ring: 0.3 }), ...five]], [7.6, [store, ...three]], [7.6, [store, ...three]]]);
  dress(side, 1);
  kit.fine(() => {
    kit.rail(side.at(0.3, 1.3), side.at(side.x[2] - 0.3, 1.3), 0, { pattern: "ironrail", high: 0.95, skin: "iron" });
  });
  kit.wall(e, a, TOP - 0.4, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, e, TOP - 0.4, { storeys: 4, first: 5.5, bays: 12, cap: 0.4 });
  roofOver(kit, ring, TOP - 1.1, { parapet: 0.9, lights: [[-8, 2, 4, 12], [8, 2, 4, 12]], huts: [[0, 9, 4, 4]], chimneys: [[-14, 14, 2], [14, 14, 2]] });
  kit.cylinder([0, -plan.q.d / 2 + 2], TOP - 1, TOP + 8, 0.08, 0.04, { sides: 6, skin: "plain/white" });
});

register("marshall-buildings", (kit, record, plan) => {
  // One front of 37 metres on First Avenue South with a pavilion at each end, the hotel's side on Main Street.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 18.3, TOP = 19.7, HIGH = 21.3;
  const BUFF = "brick/tan", look = { levels: [0, 5.3, 10.1, 14.2, EAVE], skin: BUFF, stone: STONE, foot: ROCK, high: HIGH, wood: "brown", lit: 0.22 };
  const pair = { w: 1.18, pitch: 1.6, course: true, ledge: false, lintel: "long" };
  const store = shop({ h: 4.5, skin: ROCK, wood: "brown" });
  const mid = (ground) => [ground, wins(2, { ...pair, h: 3.4, sill: 0.45, skin: ROCK }), wins(2, { ...pair, h: 2.75, sill: 0.5 }), wins(2, { ...pair, h: 2.75, sill: 0.45 })];
  const end = (ground) => [ground, wins(1, { w: 2.6, h: 3.5, sill: 0.5, head: 2, across: 2, up: 2, posts: 2, skin: ROCK, ring: 0.6 }), wins(2, { w: 1.12, pitch: 1.85, h: 2.75, sill: 0.5, lintel: true }), wins(2, { w: 1.12, pitch: 1.85, h: 3.2, sill: 0.35, ledge: false })];
  const dress = (f, ends) => {
    f.rect(0, f.l, EAVE, TOP, BUFF);
    kit.fine(() => {
      f.course(4.85, 5.3, 0.3, ROCK);
      f.course(9.8, 10.1, 0.26, FINE);
      // The cornice runs between the pavilions, which have one of their own higher up.
      f.bar(f.x[1], f.x[f.x.length - 2], 17.7, 17.95, 0.14, FINE);
      f.bar(f.x[1], f.x[f.x.length - 2], 17.95, 18.3, 0.42, FINE);
      f.course(TOP - 0.15, TOP + 0.05, 0.08, FINE);
      for (const x of f.x.slice(1, -1)) f.bar(x - 0.5, x + 0.5, 0, 4.85, 0.16, ROCK, { under: false }), f.bar(x - 0.62, x + 0.62, 4.3, 4.85, 0.3, ROCK);
    });
    for (const i of ends) {
      // The pavilion rises over the cornice between two ribbed stacks.
      const [x0, x1] = [f.x[i], f.x[i + 1]], mid = (x0 + x1) / 2;
      kit.fine(() => {
        for (const h of [mid - 0.925, mid + 0.925]) {
          kit.arch(f.a, f.b, { at: h, foot: 18, wide: 1.2, high: 0.6, thick: 0.32, out: 0.16, skin: FINE, sides: 10, head: 2 });
          f.bar(h - 0.72, h + 0.72, 17.75, 18, 0.14, ROCK);
          f.poly([[h - 0.58, 18], [h + 0.58, 18], [h + 0.41, 18.41], [h, 18.58], [h - 0.41, 18.41]], "plain/terracotta", 0.03);
        }
        f.bar(x0 + 1, x1 - 1, 19.6, 20, 0.34, FINE);
        f.bar(x0 + 1, x1 - 1, HIGH - 0.2, HIGH + 0.02, 0.14, FINE);
      });
      f.rect(x0, x1, TOP, HIGH, BUFF);
      kit.quad(f.p(x1, TOP - 1, -0.5), f.p(x0, TOP - 1, -0.5), f.p(x0, HIGH, -0.5), f.p(x1, HIGH, -0.5), BUFF);
      kit.quad(f.p(x0, HIGH, 0), f.p(x1, HIGH, 0), f.p(x1, HIGH, -0.5), f.p(x0, HIGH, -0.5), FINE);
      for (const x of [x0 + 0.02, x1 - 1.02]) {
        const q = [f.p(x, 0, 0.3), f.p(x + 1, 0, 0.3), f.p(x + 1, 0, -0.8), f.p(x, 0, -0.8)].map((k) => [k[0], k[1]]);
        kit.walls(q, 23.6 - 17, kit.facade({ on: "brick", paint: "tan" }), { from: 17, relief: false, foot: 0 });
        kit.flat(q, 23.6, FINE);
        kit.fine(() => {
          for (const k of [0.1, 0.42, 0.74]) f.bar(x + k, x + k + 0.18, 16.2, 23.3, 0.42, BUFF);
          f.bar(x - 0.05, x + 1.05, 23.3, 23.6, 0.48, FINE);
        });
      }
    }
  };
  const first = new Front(kit, a, b, look), door = entry({ w: 1.9, h: 3.9, skin: ROCK, back: 1.2, head: 0, inside: FINE });
  first.bays([[5.6, end(store)], ...Array(6).fill([4.3, mid(store)]), [5.6, end(store)]]);
  dress(first, [0, 7]);
  const side = new Front(kit, e, a, look), dim = wins(2, { w: 0.8, pitch: 2, h: 1.1, sill: 2.7, skin: ROCK });
  side.bays([[5.4, end(dim)], ...[dim, dim, door, dim, dim].map((g) => [(33.7 - 10.8) / 5, mid(g)]), [5.4, end(store)]]);
  dress(side, [0, 6]);
  kit.fine(() => {
    kit.letters("WINDSOR HOTEL", side.at(side.x[3] + 0.2, 0), side.at(side.x[4] - 0.2, 0), 4.9, 0.36, { ink: "gold", board: "black", out: 0.33 });
    steps(kit, side, (side.x[3] + side.x[4]) / 2, 2.2);
    first.awning(first.x[0] + 0.5, first.x[1] - 0.5, 4, 1.9);
    first.awning(first.x[4] + 0.5, first.x[5] - 0.5, 4, 1.9);
  });
  // Red brick towards the Leland, with a wall that steps down to the back.
  const l = Math.hypot(c[0] - b[0], c[1] - b[1]);
const south = (t) => [b[0] + ((c[0] - b[0]) * t) / l, b[1] + ((c[1] - b[1]) * t) / l], bare = kit.facade({ on: "brick", paint: "brick", foot: "stone" });
  kit.wall(b, c, TOP, bare);
  kit.wall(south(0), south(3), HIGH - TOP, bare, { from: TOP, foot: 0 });
  kit.wall(south(3), south(6.5), HIGH - TOP - 0.6, bare, { from: TOP, foot: 0 });
  kit.fine(() => {
    const m = (t) => [b[0] + ((c[0] - b[0]) * t) / l, b[1] + ((c[1] - b[1]) * t) / l];
    kit.letters("MITCHELL LEWIS & STAVER CO.", m(2), m(l - 4), 16.6, 1.5, { ink: "white", board: "brick", font: 1, out: 0.05 });
    kit.letters("MACHINERY", m(5), m(l - 8), 14.4, 1.7, { ink: "white", board: "brick", font: 1, out: 0.05 });
  });
  rear(kit, c, e, TOP - 0.4, { storeys: 4, first: 5.3, bays: 10, cap: 0.4 });
  roofOver(kit, ring, TOP - 1, { parapet: 0.9, wall: BRICK, lights: [[-9, 0, 4, 10], [8, 0, 4, 10]], huts: [[0, 6, 4, 4]], chimneys: [[17.5, 6, 2.2], [-6, 13, 2]] });
});

register("leland-hotel", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, e] = ring, EAVE = 13.2, TOP = 14.2;
  const f = new Front(kit, a, b, { levels: [0, 4.8, 9, EAVE], skin: BRICK, stone: FINE, foot: "ashlar/granite", high: TOP, wood: "bottle" });
  const four = { w: 0.95, pitch: (f.l - 0.7) / 4, sill: 0.65, head: 2, ring: 0.24, course: true, label: true };
  f.bays([[1, [shop({ w: f.l - 0.9, h: 4, wood: "bottle", door: 0.2 }), wins(4, { ...four, h: 2.65 }), wins(4, { ...four, h: 2.55 })]]]);
  f.rect(0, f.l, EAVE, TOP, BRICK);
  kit.fine(() => {
    for (const x of [0, f.l / 2 - 0.3, f.l - 0.6]) f.bar(x, x + 0.6, 4.8, 12.6, 0.14, BRICK, { under: false });
    f.course(8.35, 8.65, 0.08, FINE);
    for (let k = 0; k < 4; k++) f.bar(0.65 + (k * (f.l - 0.7)) / 4, 0.05 + ((k + 1) * (f.l - 0.7)) / 4, 12.6, 13, 0.08, "plain/terracotta");
    f.course(4.2, 4.65, 0.14, "plain/bottle");
    f.course(4.65, 4.85, 0.34, "plain/bottle");
    kit.letters("THE LELAND", f.at(1), f.at(f.l - 1), 4.25, 0.36, { ink: "gold", board: "bottle", out: 0.17 });
    for (const x of [0, f.l - 0.6]) f.bar(x, x + 0.6, EAVE, TOP + 0.45, 0.2, BRICK);
  });
  kit.cornice([a, b], 13.3, { high: 0.95, out: 0.55, skin: "terracotta", style: "bracket", every: 0.6, closed: false });
  // A low gable in the middle of the cornice.
  const h = f.l / 2;
  f.poly([[h - 1.7, TOP], [h + 1.7, TOP], [h, TOP + 1.05]], "plain/terracotta", 0.3);
  kit.fine(() => {
    for (const s of [-1, 1]) kit.beam(f.p(h + s * 1.85, TOP, 0.32), f.p(h, TOP + 1.12, 0.32), 0.3, 0.14, "plain/terracotta");
  });
  kit.wall(b, c, TOP - 0.1, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  kit.wall(e, a, TOP - 0.1, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  kit.fine(() => {
    const m = (t) => [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t];
    kit.letters("THE LELAND", m(0.05), m(0.62), 10.6, 1.6, { ink: "white", board: "black", font: 1, out: 0.05 });
  });
  rear(kit, c, e, TOP - 0.4, { storeys: 3, first: 4.8, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.9, { parapet: 0.8, lights: [[0, -4, 2.4, 6], [0, 7, 2.4, 5]] });
});

register("new-england-hotel", (kit, record, plan) => {
  // First edge First Avenue South from the corner, the last edge is the cut corner, before it Main Street.
  const ring = ringOf(plan.q), [a, b, c, d, e] = ring, EAVE = 12.9, TOP = 14.2;
  const look = { levels: [0, 5, 9, EAVE], skin: BRICK, stone: FINE, foot: "ashlar/granite", high: TOP, wood: "bottle", lit: 0.25 };
  const store = shop({ h: 4.2, wood: "bottle" }), win = (w, k = {}) => [wins(1, { w, h: 2.75, sill: 0.45, across: 2, posts: 2, lintel: true, ...k }), wins(1, { w, h: 2.75, sill: 0.4, across: 2, posts: 2, ...k })];
  const dress = (f) => {
    f.rect(0, f.l, EAVE, TOP, BRICK);
    kit.fine(() => {
      f.course(4.35, 4.8, 0.12, "plain/bottle");
      f.course(4.8, 5, 0.3, "plain/bottle");
      f.course(TOP - 0.15, TOP + 0.05, 0.1, "plain/terracotta");
      for (const x of f.x) f.bar(Math.max(0, x - 0.32), Math.min(f.l, x + 0.32), 5, TOP + 0.3, 0.16, BRICK);
      for (let i = 0; i + 1 < f.x.length; i++) {
        f.row(f.x[i] + 0.4, f.x[i + 1] - 0.4, 8.55, 0.12, 0.08, "plain/terracotta", { every: 0.28, high: 0.4 });
        f.bar(f.x[i] + 0.32, f.x[i + 1] - 0.32, 12.75, 12.95, 0.1, "plain/terracotta");
      }
    });
  };
  const first = new Front(kit, a, b, look), main = new Front(kit, d, e, look), cut = new Front(kit, e, a, look);
  first.bays(Array(4).fill([1, [store, ...win(1.75)]]));
  main.bays([...Array(4).fill([4, [wins(1, { w: 1.3, h: 2, sill: 1.7, lintel: true }), ...win(1.75)]]), [3.6, [entry({ w: 1.5, h: 3.3, back: 1, head: 0 }), ...win(1.75)]], ...Array(3).fill([4, [store, ...win(1.75)]])]);
  cut.bays([[1, [entry({ w: 2.6, h: 4, head: 0, back: 1.1 }), ...win(3.4, { across: 3, posts: 3 })]]]);
  for (const f of [first, main, cut]) dress(f);
  kit.fine(() => {
    kit.letters("NEW ENGLAND HOTEL", main.at(main.x[3]), main.at(main.x[6]), 4.4, 0.36, { ink: "gold", board: "bottle", out: 0.15 });
    kit.letters("NEW ENGLAND", cut.at(0.2), cut.at(cut.l - 0.2), 4.4, 0.34, { ink: "gold", board: "bottle", out: 0.15 });
    first.awning(first.x[1] + 0.2, first.x[3] - 0.2, 3.9, 1.8);
  });
  kit.wall(b, c, TOP - 0.2, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, d, TOP - 0.3, { storeys: 3, first: 5, cap: 0.4 });
  roofOver(kit, ring, TOP - 0.9, { parapet: 0.8, lights: [[0, 4, 2.6, 6]], chimneys: [[-4.6, -3, 2], [4.6, 5, 2]] });
});
