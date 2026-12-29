// The H. K. Owens Building of 1892 at Second Avenue South and Yesler Way, later the Metropole.
//
// A photograph of about 1900 (letter KD) is solved against the map of 1893, and both fronts were drawn flat from it.
// Lengths along the fronts hold to about 0.1 m. The heights hang on the walk at the wall, taken at 45 m below zero.
// The same picture shows the north half of 109 Second Avenue South beside it. The south half is taken to be like it.
// The Queen City Hotel on Occidental Avenue is drawn flat from Wilse's photograph of the bank beside it (letter KE).
// Victor Steinbrueck's elevation of 1969 has the same two bays on Yesler Way. The wall to the alley is a guess, and so are all colors.
import { register } from "./index.js";
import { BRICK, DARK, shell, side, strip } from "./pioneer-square-parts.js";
import { Front, entry, ringOf, roofOver, shop, wins } from "./street-front.js";

const STONE = "rubble/sandstone", SMOOTH = "plain/sandstone";

register("ps-owens-building", (kit, record, plan) => {
  const [a, b, c, d] = ringOf(plan.q), F2 = 6.2, F3 = 10.2, EAVE = 13.95, TOP = 14.65;
  const look = { levels: [0, F2, F3, EAVE], skin: STONE, stone: SMOOTH, foot: STONE, wood: "brown", high: TOP, deep: 0.3 };
  const second = new Front(kit, a, b, look), yesler = new Front(kit, b, c, look);
  const wide = [2.2, 5.45, 9.95, 13.05, 22.05, 25.2, 29.2, 32.3], middle = [16.6, 18.45], short = [1.2, 3.25];
  const flat = (w) => wins(1, { w, h: 2.4, sill: 0.12, across: w > 1.5 ? 2 : 1, up: 1, ledge: false });
  const arch = (w, h) => wins(1, { w, h, sill: 0.15, head: 2, across: w > 1.5 ? 2 : 1, up: 2, ring: 0.6, ringSkin: SMOOTH, ledge: false });
  const pane = wins(1, { w: 1.15, h: 2.4, sill: 0.2, up: 2, ledge: false });
  const sorted = (list) => list.sort((p, q) => p[0] - q[0]);

  strip(second, 0, F2, [[3.9, shop({ w: 6, h: 4.95 })], [11.45, shop({ w: 5.7, h: 4.95 })], [17.6, entry({ w: 3, h: 4.3, back: 1.4, ring: 0.7, ringSkin: SMOOTH, inside: "plain/brown" })], [23.55, shop({ w: 5.6, h: 5 })], [30.85, shop({ w: 5.8, h: 5 })]]);
  strip(second, F2, F3, sorted([...wide.map((x) => [x, flat(2.1)]), ...middle.map((x) => [x, flat(1.2)])]));
  strip(second, F3, EAVE, sorted([...wide.map((x) => [x, arch(2.05, 2.65)]), ...middle.map((x) => [x, pane])]));
  strip(yesler, 0, F2, [[2.55, shop({ w: 2.9, h: 5 })]]);
  strip(yesler, F2, F3, short.map((x) => [x, flat(0.9)]));
  strip(yesler, F3, EAVE, short.map((x) => [x, arch(0.85, 2.6)]));
  for (const f of [second, yesler]) f.rect(0, f.l, EAVE, TOP, STONE);
  kit.cornice([a, b, c], EAVE, { high: TOP - EAVE, out: 0.6, skin: "brown", style: "dentil", every: 0.42, closed: false });

  kit.fine(() => {
    for (const [f, x0, x1] of [[second, 0, 14.55], [second, 20.35, second.l], [yesler, 0, yesler.l]]) {
      f.bar(x0, x1, 6, 6.25, 0.2, SMOOTH);
      f.bar(x0, x1, 10.1, 10.32, 0.12, SMOOTH);
    }
    second.bar(14.55, 20.35, 10.1, 10.32, 0.12, SMOOTH);
    // Smooth stone over the windows of the second floor.
    for (const x of wide) second.bar(x - 1.35, x + 1.35, 8.76, 9.25, 0.05, SMOOTH);
    for (const x of short) yesler.bar(x - 0.7, x + 0.7, 8.76, 9.25, 0.05, SMOOTH);
    // The middle bay: two thin posts up to a course over the second floor, a shelf on blocks, and a frame of smooth stone.
    for (const x of [14.75, 20.15]) second.bar(x - 0.2, x + 0.2, 0, 9.3, 0.18, SMOOTH);
    second.bar(14.5, 20.4, 9.3, 9.5, 0.26, SMOOTH);
    second.bar(15.05, 19.85, 6.1, 6.3, 0.3, SMOOTH);
    for (let x = 15.3; x < 19.8; x += 0.52) second.bar(x - 0.13, x + 0.13, 5.8, 6.1, 0.2, SMOOTH);
    for (const [x0, x1, y0, y1] of [[15.6, 15.95, 6.3, 9], [17.25, 17.8, 6.3, 9], [19.1, 19.45, 6.3, 9], [15.6, 15.98, 10.32, 13.2], [17.2, 17.85, 10.32, 13.2], [19.07, 19.45, 10.32, 13.2], [15.6, 19.45, 12.85, 13.25]]) second.bar(x0, x1, y0, y1, 0.06, SMOOTH);
    for (const [x0, x1] of [[14.95, 16.05], [19.15, 19.95]]) second.bar(x0, x1, 2.7, 2.85, 0.2, SMOOTH);
    // The signs. The market stood at the south end, the drug store of G. O. Guy at the corner.
    second.bar(0.05, 8.55, 5.45, 5.98, 0.16, "plain/brown");
    kit.letters("MARKET", second.at(5.9), second.at(8.2), 5.52, 0.4, { ink: "white", board: "brown", out: 0.2 });
    second.bar(20.4, second.l + 0.1, 5.05, 5.9, 0.14, "plain/brown");
    yesler.bar(-0.1, yesler.l, 5.05, 5.9, 0.14, "plain/brown");
    kit.letters("G. O. GUY Ph. G. LEADING DRUGGIST", second.at(21.2), second.at(33.8), 5.26, 0.45, { ink: "white", board: "brown", out: 0.18 });
  });
  // The tall sign that hung over the walk of Yesler Way at the alley, in photograph KE.
  kit.fine(() => {
    const p = yesler.at(yesler.l - 0.1, 0.25), q = yesler.at(yesler.l - 0.1, 1.45);
    for (const [u, v] of [[p, q], [q, p]]) {
      kit.quad([...u, 3], [...v, 3], [...v, 12.4], [...u, 12.4], "plain/black");
      [..."GOGUY"].forEach((c, i) => kit.letters(c, u, v, 11.2 - i * 1.3, 1, { ink: "white", board: "black", out: 0.03 }));
    }
    for (const z of [4, 11.6]) kit.beam([...yesler.at(yesler.l - 0.1, 0), z], [...p, z], 0.04, 0.04, "plain/iron");
  });
  second.awning(1, 6.85, 4.75, 1.6, "plain/canvas");
  side(kit, c, d, TOP - 0.2);
  side(kit, d, a, TOP - 0.2);
  roofOver(kit, [a, b, c, d], TOP - 0.7, { parapet: 0.5, lights: [], chimneys: [] });
});

register("ps-109-second-south", (kit, record, plan) => {
  // The outline begins with the wall to the Owens Building, so the front is its last edge.
  const [b, c, d, a] = ringOf(plan.q), TOP = 19.8, F = [0, 5.8, 9.9, 14.2, 17.2];
  const f = new Front(kit, a, b, { levels: [...F, TOP], skin: DARK, stone: SMOOTH, foot: DARK, wood: "brown", high: TOP, deep: 0.3 }), bays = [f.l / 4, (f.l * 3) / 4];
  const sash = wins(1, { w: 1.1, h: 2.7, sill: 0.3, up: 2, ledge: false }), attic = wins(1, { w: 0.8, h: 0.8, sill: 0.35, up: 1, ledge: false });
  strip(f, 0, F[1], bays.map((x) => [x, shop({ w: 3.7, h: 4.8 })]));
  strip(f, F[1], F[2], bays.flatMap((x) => [[x - 0.95, sash], [x + 0.9, sash]]));
  strip(f, F[2], F[3], bays.map((x) => [x, wins(1, { w: 2.85, h: 2.95, sill: 0.15, head: 2, across: 2, up: 2, ring: 0.5, ringSkin: DARK, ledge: false })]));
  strip(f, F[3], F[4], bays.map((x) => [x, wins(1, { w: 3.5, h: 2.5, sill: 0.2, head: 1, across: 3, up: 2, ring: 0.2, ringSkin: DARK, ledge: false })]));
  strip(f, F[4], TOP, bays.flatMap((x) => [-1.05, 0, 1.15].map((s) => [x + s, attic])));
  kit.fine(() => {
    for (const x of bays) {
      f.bar(x - 1.9, x + 1.75, 8.95, 9.17, 0.12, SMOOTH);
      f.bar(x - 1.75, x + 1.75, 9.9, 10.04, 0.12, SMOOTH);
      f.bar(x - 1.9, x + 1.9, 14.2, 14.4, 0.14, SMOOTH);
    }
    f.course(5.2, 5.75, 0.12, DARK);
    f.course(18.4, 18.52, 0.08, DARK);
    f.course(19.62, TOP, 0.12, DARK);
  });
  for (const x of bays) f.awning(x - 1.85, x + 1.85, 4.7, 1.6, "plain/canvas");
  side(kit, b, c, 17.6);
  side(kit, c, d, 17.6);
  side(kit, d, a, 17.6);
  // The front stands higher than the roof, and its ends step down to the side walls.
  for (const [p, q] of [[a, d], [b, c]]) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]), at = (m, z) => [p[0] + ((q[0] - p[0]) * m) / l, p[1] + ((q[1] - p[1]) * m) / l, z];
    kit.quad(at(0, 17.6), at(1.4, 17.6), at(0.8, 18.8), at(0, TOP), "brick/brick");
    kit.quad(at(0, TOP), at(0.8, 18.8), at(1.4, 17.6), at(0, 17.6), "brick/brick");
  }
  kit.quad([...b, 17.2], [...a, 17.2], [...a, TOP], [...b, TOP], "brick/brick");
  roofOver(kit, [a, b, c, d], 17.1, { parapet: 0.3, lights: [], chimneys: [] });
});

register("ps-queen-city-hotel", (kit, record, plan) => {
  const [a, b, c, d] = ringOf(plan.q), F2 = 5.3, F3 = 8.8, EAVE = 12.4, TOP = 13.8;
  const f = new Front(kit, a, b, { levels: [0, F2, F3, EAVE], skin: DARK, stone: SMOOTH, foot: DARK, wood: "brown", high: TOP, deep: 0.3 }), at = [1.6, 4, 7.35, 10.7, 13.1];
  strip(f, 0, F2, [[3, shop({ w: 4.9, h: 4.4 })], [7.5, entry({ w: 1.9, h: 4.2, head: 0, back: 0.8, inside: "plain/brown" })], [12.1, shop({ w: 4.4, h: 4.4 })]]);
  strip(f, F2, F3, at.map((x) => [x, wins(1, { w: 1.6, h: 2.5, sill: 0.45, head: 2, across: 2, up: 2, ring: 0.32, ringSkin: "plain/cream", ledge: false })]));
  strip(f, F3, EAVE, at.map((x) => [x, wins(1, { w: 1.5, h: 2, sill: 0.6, across: 2, up: 2, ledge: false })]));
  f.rect(0, f.l, EAVE, TOP, DARK);
  kit.cornice([a, b], EAVE, { high: 0.75, out: 0.8, skin: "brown", style: "bracket", every: 0.7, closed: false });
  kit.fine(() => {
    for (const x of [5.7, 9.1]) f.bar(x - 0.22, x + 0.22, F2, EAVE, 0.12, DARK);
    for (const x of at) {
      f.bar(x - 0.95, x + 0.95, 11.45, 11.62, 0.14, SMOOTH);
      f.bar(x - 0.95, x + 0.95, 9.22, 9.4, 0.14, SMOOTH);
      f.bar(x - 0.8, x + 0.8, 11.85, 12.15, 0.05, DARK);
    }
    for (const [x0, x1] of [[0.3, 5.7], [9.6, 14.6]]) {
      f.bar(x0, x1, 4.5, 4.75, 0.3, "plain/brown");
      f.bar(x0, x1, 4.95, 5.5, 0.4, "plain/brown");
    }
    for (const x of [6.25, 8.75]) f.bar(x - 0.2, x + 0.2, 0, 4.45, 0.18, "plain/cream");
    f.bar(6, 9, 4.45, 4.75, 0.24, "plain/cream");
    kit.letters("QUEEN CITY HOTEL", f.at(3.2), f.at(11.7), 8.72, 0.5, { ink: "white", board: "brown", out: 0.18 });
    f.bar(f.l - 0.7, f.l, TOP, TOP + 0.22, 0.06, SMOOTH);
    f.bar(0, 0.7, TOP, TOP + 0.22, 0.06, SMOOTH);
  });
  shell(kit, [a, b, c, d], 12.9);
  kit.quad([...b, 12.4], [...a, 12.4], [...a, TOP], [...b, TOP], BRICK);
  roofOver(kit, [a, b, c, d], 12.3, { parapet: 0.4, lights: [], chimneys: [] });
});
