// The Phoenix Hotel and the Chin Gee Hee Building at South Second and Washington Streets, the St. James Hotel
// beside them, and the house at 112 Second Avenue South across the street.
//
// Photograph KF, of about 1900, is solved against the map of 1893. The fronts of the first two were drawn flat from it.
// Photograph KG looks down South Second Street a few years later. It is a small copy, taken at a slant, and it gives the
// other two fronts to about 0.3 m. Both pictures show the Phoenix Hotel, and its courses tie their heights together.
// Behind the pole in KF, 3 m of the wall on Washington Street are hidden. All colors are guesses.
import { urn } from "./business-kit.js";
import { register } from "./index.js";
import { BRICK, DARK, pier, shell, side, strip } from "./pioneer-square-parts.js";
import { Front, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const PALE = "plain/sandstone", WOOD = "plain/brown", span = (f, x0, x1) => [f.at(x0, 0.1), f.at(x1, 0.1)];

register("ps-phoenix-hotel", (kit, record, plan) => {
  const [a, b, c, d] = ringOf(plan.q), F2 = 5.6, F3 = 9.35, EAVE = 13.4, TOP = 14.5;
  const look = { levels: [0, F2, F3, EAVE], skin: BRICK, stone: PALE, foot: BRICK, wood: "brown", high: TOP, deep: 0.3 };
  const second = new Front(kit, a, b, look), wash = new Front(kit, b, c, look);
  const front = [1.2, 3.1, 5.1, 6.9, 8.85, 11.15, 12.8, 14.85, 17], flank = [1.1, 4.1, 8.2, 13.1, 16.3];
  const low = wins(1, { w: 0.95, h: 2.05, sill: 0.6, up: 2, ledge: false }), high = wins(1, { w: 0.95, h: 1.95, sill: 0.45, up: 2, ledge: false });
  strip(second, 0, F2, [[2.7, shop({ w: 4.6, h: 4.6 })], [8.5, shop({ w: 5.6, h: 4.6 })], [12.45, entry({ w: 1, h: 3.4, head: 0, back: 0.3 })], [15.2, entry({ w: 3.4, h: 4.3, head: 0, back: 0.7, inside: "plain/brown" })]]);
  strip(wash, 0, F2, [[1.75, shop({ w: 2.7, h: 4.5 })], [8.2, wins(1, { w: 1, h: 1.35, sill: 3.55, up: 1 })], [13.1, wins(1, { w: 1, h: 1.35, sill: 3.55, up: 1 })], [16.5, entry({ w: 1.5, h: 4.4, head: 0, back: 0.4 })]]);
  for (const [f, at] of [[second, front], [wash, flank]]) {
    strip(f, F2, F3, at.map((x) => [x, low]));
    strip(f, F3, EAVE, at.map((x) => [x, high]));
    f.rect(0, f.l, EAVE, TOP, BRICK);
    kit.fine(() => {
      f.bar(0, f.l, 5.45, 5.75, 0.45, PALE);
      f.bar(0, f.l, 4.75, 4.85, 0.3, PALE);
      f.bar(0, f.l, 9.1, 9.42, 0.16, PALE);
      f.bar(0, f.l, 14.1, 14.5, 0.36, WOOD);
      // Rows of small brick corbels under the course and under the cornice.
      for (let x = 0.2; x < f.l; x += 0.42) f.bar(x - 0.1, x + 0.1, 8.82, 9.1, 0.12, BRICK), f.bar(x - 0.13, x + 0.13, 13.45, 14.1, 0.2, BRICK);
      // The pale stone hoods, joined by a band at their feet.
      for (const y of [8.35, 11.8]) {
        let last = 0;
        for (const x of [...at, f.l + 0.75]) {
          if (x - 0.75 > last) f.bar(last, Math.min(f.l, x - 0.75), y - 0.42, y - 0.18, 0.07, PALE);
          last = x + 0.75;
          if (x < f.l) f.bar(x - 0.75, x + 0.75, y - 0.05, y + 0.38, 0.12, PALE), f.bar(x - 0.62, x + 0.62, y - (y > 9 ? 2.15 : 2.35), y - (y > 9 ? 2 : 2.2), 0.14, PALE);
        }
      }
    });
  }
  // The gable over the front with the date stone, two posts with urns beside it and one at every corner.
  kit.pediment(...span(second, 7.35, 10.4), TOP - 0.1, 1.95, { out: 0.25, skin: BRICK, trim: "sandstone" });
  for (const x of [6.9, 10.95]) pier(kit, second, x, TOP - 0.1, TOP + 0.9, 0.7, BRICK, PALE);
  kit.fine(() => {
    second.bar(8.5, 9.3, 14.55, 15, 0.12, PALE);
    urn(kit, second.at(8.87, 0.1), TOP + 1.75, 1.3);
    for (const x of [6.9, 10.95]) urn(kit, second.at(x, -0.1), TOP + 0.9, 1.1);
    for (const x of [1, 18.1]) urn(kit, second.at(x, -0.2), TOP, 1.3);
    for (const x of [1.6, 5.5, 14.5, 16.9]) urn(kit, wash.at(x, -0.2), TOP, 1.3);
    // Iron spikes between them.
    for (const [f, x0, x1] of [[second, 11.7, 17.5], [wash, 2.4, 4.9], [wash, 6.2, 13.7]]) {
      kit.beam([...f.at(x0, -0.1), TOP + 0.3], [...f.at(x1, -0.1), TOP + 0.3], 0.04, 0.04, "plain/iron");
      for (let x = x0; x <= x1; x += 0.8) {
        const q = f.at(x, -0.1);
        kit.beam([...q, TOP], [...q, TOP + 1.15], 0.04, 0.04, "plain/iron");
        kit.beam([...f.at(x - 0.14, -0.1), TOP + 0.9], [...f.at(x + 0.14, -0.1), TOP + 0.9], 0.04, 0.08, "plain/iron");
      }
    }
    // The two name boards, and the signs of the drug store and the saloon.
    kit.letters("PHOENIX HOTEL", second.at(5.15), second.at(12.6), 12.4, 0.5, { ink: "brown", board: "cream", out: 0.1 });
    kit.letters("PHOENIX HOTEL", wash.at(4.75), wash.at(12.2), 12.15, 0.5, { ink: "brown", board: "cream", out: 0.1 });
    kit.letters("DRUGS", second.at(2.25), second.at(3.85), 3.6, 0.42, { ink: "white", board: "black", out: 0.35 });
    kit.letters("OUR HOUSE", second.at(6.1), second.at(10.9), 4.95, 0.35, { ink: "white", board: "brown", out: 0.14 });
    // The iron post at the corner, and the dark paint on the foot of the wall.
    second.bar(17.3, second.l, 0, 5.45, 0.12, WOOD);
    for (const [x0, x1] of [[3.25, 15.6], [17.4, wash.l]]) wash.bar(x0, x1, -0.6, 2.4, 0.03, "plain/brown");
  });
  second.awning(6, 11.3, 4.95, 2.4, "plain/canvas");
  rear(kit, c, d, 13.6, { storeys: 3, first: 5 });
  side(kit, d, a, 14);
  roofOver(kit, [a, b, c, d], TOP - 0.9, { parapet: 0.6, lights: [[2, 0, 1.6, 2.4]], chimneys: [] });
});

register("ps-chin-gee-hee", (kit, record, plan) => {
  const [a, b, c, d] = ringOf(plan.q), F2 = 5.75, F3 = 9.4, EAVE = 13.25, TOP = 14.35;
  const f = new Front(kit, a, b, { levels: [0, F2, F3, EAVE], skin: BRICK, stone: PALE, foot: BRICK, wood: "brown", high: TOP, deep: 0.3 }), at = [0.75, 2.35, 3.95, 5.6, 7.3, 8.9, 10.45, 12];
  strip(f, 0, F2, [[3.15, shop({ w: 5.5, h: 4.4 })], [9.3, shop({ w: 5.6, h: 4.4 })]]);
  strip(f, F2, F3, at.map((x) => [x, wins(1, { w: 0.85, h: 2.45, sill: 0.35, up: 2, ledge: false })]));
  strip(f, F3, EAVE, at.map((x) => [x, wins(1, { w: 0.85, h: 2.25, sill: 0.2, head: 2, up: 2, ring: 0.3, ringSkin: PALE, ledge: false })]));
  f.rect(0, f.l, EAVE, TOP, BRICK);
  kit.cornice([a, b], EAVE, { high: 0.95, out: 0.7, skin: "brown", style: "bracket", every: 1.62, closed: false });
  kit.pediment(...span(f, 4.6, 8.4), TOP - 0.15, 1.4, { out: 0.7, skin: "brown", trim: "brown" });
  for (const x of [0.45, f.l - 0.45]) pier(kit, f, x, EAVE, TOP + 0.6, 0.85, BRICK, PALE);
  kit.fine(() => {
    for (const x of at) {
      f.bar(x - 0.68, x + 0.68, 8.55, 8.85, 0.1, PALE);
      f.bar(x - 0.6, x + 0.6, 5.95, 6.08, 0.12, PALE);
      f.bar(x - 0.6, x + 0.6, 9.46, 9.58, 0.12, PALE);
    }
    f.bar(0, f.l, 5.15, 5.35, 0.3, WOOD);
    f.bar(0, f.l, 5.5, 5.75, 0.45, WOOD);
    for (const [x0, x1] of [[0.7, 4.5], [8.1, 12]]) f.bar(x0, x1, 3.1, 3.5, 0.3, "plain/white");
  });
  shell(kit, [a, b, c, d], 13.6);
  roofOver(kit, [a, b, c, d], TOP - 0.9, { parapet: 0.6, lights: [[0, 0, 1.6, 3]], chimneys: [] });
});

register("ps-st-james-hotel", (kit, record, plan) => {
  // The outline has a lower part behind. The front is its first edge.
  const [a, b, c, d] = ringOf(plan.q), F = [0, 7.45, 11.5, 15.55, 18.3], TOP = 21.4;
  const f = new Front(kit, a, b, { levels: F, skin: DARK, stone: PALE, foot: DARK, wood: "brown", high: TOP, deep: 0.3 });
  const wide = [1.25, 2.95, 4.6, 7.25, 9, 10.7, 13.15, 14.8, 16.45], small = [1.1, 2.35, 3.55, 4.75, 6.9, 7.85, 8.85, 9.8, 10.75, 12.95, 14.15, 15.35, 16.55];
  const tall = (sill) => wins(1, { w: 1.1, h: 2.75, sill, head: 1, up: 2, ring: 0.3, ringSkin: DARK, label: true, ledge: false });
  strip(f, 0, F[1], [[3, shop({ w: 5.4, h: 5.6 })], [9.05, shop({ w: 5, h: 5.6 })], [14.9, shop({ w: 5, h: 5.6 })]]);
  strip(f, F[1], F[2], wide.map((x) => [x, tall(0.25)]));
  strip(f, F[2], F[3], wide.map((x) => [x, tall(0.25)]));
  strip(f, F[3], F[4], small.map((x) => [x, wins(1, { w: 0.75, h: 1.6, sill: 0.2, head: 2, up: 1, ring: 0.2, ringSkin: DARK, ledge: false })]));
  f.rect(0, f.l, F[4], TOP, DARK);
  kit.cornice([a, b], 18.9, { high: 1.3, out: 0.7, skin: "brown", style: "bracket", every: 0.9, closed: false });
  kit.pediment(...span(f, 5.7, 12.4), 20.3, 3, { out: 0.45, skin: DARK, trim: "brown" });
  kit.fine(() => {
    for (const x of [0.3, 6.05, 11.95, f.l - 0.3]) f.bar(x - 0.28, x + 0.28, F[1], 18.9, 0.16, DARK);
    for (const y of [11.3, 15.4]) f.bar(0, f.l, y, y + 0.2, 0.2, PALE);
    f.bar(0, f.l, 7.1, 7.5, 0.45, WOOD);
    f.bar(0, f.l, 6.35, 6.5, 0.3, WOOD);
    for (const [x0, x1] of [[0.4, 5.6], [12.6, f.l - 0.3]]) f.bar(x0, x1, 20.55, 21.3, 0.05, PALE);
    f.bar(7.2, 10.6, 18.35, 18.8, 0.12, PALE);
    kit.letters("ST. JAMES HOTEL", f.at(6.3), f.at(11.8), 11.28, 0.42, { ink: "white", board: "brown", out: 0.3 });
    urn(kit, f.at(9.05, 0.1), 23.3, 1);
  });
  // The low part behind, of one floor on the map.
  for (const [u0, v0, u1, v1, high] of record.wings ?? []) kit.box([u0 - record.size[0] / 2, v0 - record.size[1] / 2, -1], [u1 - record.size[0] / 2, v1 - record.size[1] / 2, high], "brick/brick");
  side(kit, b, c, TOP - 0.6, "darkbrick");
  rear(kit, c, d, TOP - 1.6, { storeys: 4, first: 6 });
  side(kit, d, a, TOP - 0.6, "darkbrick");
  roofOver(kit, [a, b, c, d], 20.2, { parapet: 0.6, lights: [], chimneys: [] });
});

register("ps-112-second-south", (kit, record, plan) => {
  // The front is the last edge of the outline.
  const [b, c, d, a] = ringOf(plan.q), F2 = 6.1, F3 = 10.2, EAVE = 13.65, TOP = 16;
  const f = new Front(kit, a, b, { levels: [0, F2, F3, EAVE], skin: BRICK, stone: PALE, foot: BRICK, wood: "brown", high: TOP, deep: 0.45 }), at = [1.75, 4.15, 6.45, 8.75];
  strip(f, 0, F2, [[f.l / 2, shop({ w: 9, h: 5 })]]);
  strip(f, F2, F3, at.map((x) => [x, wins(1, { w: 1.6, h: 2.55, sill: 0.3, up: 2, ledge: false })]));
  strip(f, F3, EAVE, at.map((x) => [x, wins(1, { w: 1.6, h: 2.35, sill: 0.25, up: 2, ledge: false })]));
  f.rect(0, f.l, EAVE, TOP, BRICK);
  kit.fine(() => {
    for (const x of [0.35, 2.95, 5.3, 7.6, f.l - 0.35]) f.bar(x - 0.3, x + 0.3, F2, EAVE, 0.18, BRICK);
    for (let x = 0.3; x < f.l; x += 0.45) f.bar(x - 0.12, x + 0.12, 14, 14.6, 0.16, BRICK);
    f.bar(0, f.l, 13.55, 13.8, 0.12, BRICK);
    f.bar(0, f.l, 14.6, 15, 0.34, PALE);
    f.bar(0, f.l, 15.85, 16.1, 0.16, PALE);
    // A parapet of small posts between two pale ones.
    for (let x = 0.9; x < f.l - 0.6; x += 0.24) f.bar(x - 0.05, x + 0.05, 15, 15.85, 0.1, BRICK);
    for (const x of [0.35, f.l - 0.35]) f.bar(x - 0.35, x + 0.35, 14.7, 16.45, 0.3, PALE);
    for (const x of at) f.bar(x - 0.95, x + 0.95, F2 + 0.12, F2 + 0.28, 0.14, PALE);
    f.bar(0, f.l, 5.75, 6.1, 0.4, WOOD);
    kit.letters("WINE CREEK WINERY", f.at(0.6), f.at(9.8), 9.5, 0.62, { ink: "cream", board: "brown", out: 0.24 });
  });
  f.awning(0.4, f.l - 0.4, 5.3, 1.6, "plain/canvas");
  side(kit, b, c, 15);
  rear(kit, c, d, 14.4, { storeys: 3, first: 5 });
  side(kit, d, a, 15);
  roofOver(kit, [a, b, c, d], 14.4, { parapet: 0.6, lights: [], chimneys: [] });
});
