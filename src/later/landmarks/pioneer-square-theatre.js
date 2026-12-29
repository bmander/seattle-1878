// The Seattle Theatre of 1892 at Third Avenue and Cherry Street, with the rooms of the Rainier Club in its front building.
//
// Wilhelm Hester's photograph 100 (letter KC, before 1904) is solved against the map of 1893, and both streets were
// drawn flat from it. Heights hold to about 0.3 m: the eaves of the hall come out at the 62 feet that the map prints.
// A second view, Seattle collection 1461, shows what the poles hide there. The walls to the east and the north are
// a guess, and so are all colors. KC shows all walls as pale as the fronts.
import { register } from "./index.js";
import { ROCK, SAND, strip } from "./pioneer-square-parts.js";
import { Front, entry, ringOf, roofOver, shop, wins } from "./street-front.js";

const PALE = "brick/buff", STONE = "plain/sandstone";
const RING = { ring: 0.26, ringSkin: PALE, ledge: true };

register("ps-rainier-club", (kit, record, plan) => {
  const [a, b, c, d] = ringOf(plan.q), EAVE = 14.4, TOP = 15.4;
  const look = { levels: [0, 6.5, 9.9, EAVE], skin: PALE, stone: SAND, foot: ROCK, wood: "brown", high: TOP, deep: 0.3 };
  const third = new Front(kit, a, b, look), cherry = new Front(kit, b, c, look);
  const low = wins(1, { w: 1.5, h: 2.35, sill: 2.65, head: 2, up: 2, ...RING }), mid = (w = 1.05) => wins(1, { w, h: 2.3, sill: 0.15, up: 2, ledge: false });
  const top = (w = 1.05) => wins(1, { w, h: 2.1, sill: 0.35, head: 2, up: 2, ...RING }), small = wins(1, { w: 1.05, h: 1.25, sill: 1.2, up: 1, ledge: false });
  const door = { h: 4.2, sill: 0.9, head: 0, back: 2.2, inside: "plain/brown" };
  strip(third, 0, 6.5, [[1.9, low], [5.2, low], [9.1, low], [11.9, low], [15.3, entry({ w: 2.1, h: 5.1, back: 1, ring: 0.6, ringSkin: ROCK })], [18.8, low], [21.5, low], [26.1, shop({ w: 4.7, h: 5.2 })], [32, entry({ w: 3.5, ...door })]]);
  strip(third, 6.5, 9.9, [[1.9, small], [5.2, small], ...[9.1, 11.9, 14.6, 16, 18.8, 21.5, 24.5, 27.3].map((x) => [x, mid()]), ...[30.8, 32, 33.2].map((x) => [x, mid(0.85)])]);
  strip(third, 9.9, EAVE, [...[1.9, 5.2, 9.1, 11.9, 14.6, 16, 18.8, 21.5, 24.5, 27.3].map((x) => [x, top()]), ...[30.8, 32, 33.2].map((x) => [x, top(0.85)])]);
  const side = { ...low, sill: 3.3, h: 1.95 };
  strip(cherry, 0, 6.5, [[3.05, entry({ w: 3.7, ...door })], [7.3, side], [10.3, side]]);
  strip(cherry, 6.5, 9.9, [2.8, 5.6, 7.2, 10.3].map((x) => [x, mid()]));
  strip(cherry, 9.9, EAVE, [2.8, 5.6, 7.2, 10.3].map((x) => [x, top()]));
  for (const f of [third, cherry]) f.rect(0, f.l, EAVE, TOP, PALE);
  kit.cornice([a, b, c], EAVE, { high: 1, out: 0.6, skin: "sandstone", style: "bracket", every: 0.62, closed: false });
  kit.fine(() => {
    for (const f of [third, cherry]) {
      f.course(5.85, 6, 0.08, STONE);
      f.course(6.5, 6.66, 0.12, STONE);
      f.course(13.62, 13.76, 0.1, STONE);
      // Bands of stone between the arches and the cornice.
      for (let y = 12.55; y < 13.5; y += 0.3) f.bar(0, f.l, y, y + 0.08, 0.03, STONE, { ends: false });
    }
    // Rough stone up to the sills of the club, and in the piers at the door of the theatre.
    for (const [x0, x1] of [[0, 14.2], [16.4, 23.6]]) third.bar(x0, x1, -0.6, 2.6, 0.1, ROCK);
    for (const [f, x0, x1] of [[third, 28.8, 30.1], [third, 33.85, third.l + 0.1], [cherry, -0.1, 1.1], [cherry, 5, 5.9]]) for (let y = 0; y < 5; y += 0.42) f.bar(x0, x1, y, y + 0.34, 0.16, ROCK);
    for (const [f, x0, x1] of [[third, 29.9, third.l + 0.1], [cherry, -0.1, 5.3]]) {
      f.bar(x0, x1, 5.12, 5.86, 0.2, STONE);
      kit.letters("SEATTLE THEATRE", f.at(x0 + 0.3), f.at(x1 - 0.3), 5.28, 0.42, { ink: "brown", out: 0.24, font: 1 });
    }
    // Blocks of stone at the sides of the windows of the second floor.
    for (const [f, list, w] of [[third, [9.1, 11.9, 18.8, 21.5, 24.5, 27.3], 1.05], [cherry, [2.8, 10.3], 1.05]]) for (const x of list) {
      f.bar(x - w / 2 - 0.15, x + w / 2 + 0.15, 8.95, 9.25, 0.05, STONE);
      for (const s of [-1, 1]) for (let y = 6.8; y < 8.9; y += 0.5) f.bar(x + s * (w / 2 + 0.12) - 0.1, x + s * (w / 2 + 0.12) + 0.1, y, y + 0.22, 0.04, STONE);
    }
  });
  for (const [f, x, w] of [[third, 32, 3.4], [cherry, 3.05, 3.6], [third, 15.3, 2]]) {
    const p = f.at(x, -0.35), q = f.at(x, 1);
    kit.steps(p, [q[0] - p[0], q[1] - p[1]], { wide: w, top: x === 15.3 ? 0 : 0.9, skin: "sandstone", solid: true });
  }
  kit.wall(d, a, TOP - 0.3, kit.facade({ on: "brick", paint: "brick", foot: "stone" }), { relief: false });
  roofOver(kit, [a, b, c, d], TOP - 0.7, { parapet: 0.5, lights: [], chimneys: [] });
});

register("ps-seattle-theatre", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, d, e, g] = ring, TOP = 17.8, STAGE = 21.85, BACK = kit.facade({ on: "brick", paint: "buff", foot: "stone" });
  const f = new Front(kit, a, b, { levels: [0, 4.9, 13.4, TOP], skin: PALE, stone: SAND, foot: ROCK, wood: "brown", high: TOP, deep: 0.3 });
  const arch = (w, h, sill, up = 2) => wins(1, { w, h, sill, head: 2, up, ...RING }), flat = (sill, h) => wins(1, { w: 1, h, sill, up: 2 });
  strip(f, 0, 4.9, [[3.7, arch(1.35, 2.45, 0.75)], [6.6, arch(1.35, 2.45, 0.75)], ...[10.6, 13.6].map((x) => [x, entry({ w: 2.2, h: 3.1, head: 0, back: 0.6, inside: "plain/brown" })]), [17.5, arch(1.15, 1.7, 1.5, 1)], [20.3, arch(1.15, 1, 2.2, 1)]]);
  const pair = [3.5, 5.25], far = [17, 18.75], main = [9.35, 11.35, 13.35];
  strip(f, 4.9, 7.8, [...main.map((x) => [x, flat(0.8, 1.45)])]);
  strip(f, 7.8, 13.4, [...pair.map((x) => [x, { ...flat(2.5, 1.8) }]), ...main.map((x) => [x, arch(1.25, 3.5, 0.9, 4)]), ...far.map((x) => [x, flat(2.5, 1.8)])]);
  for (const x of [...pair, ...far]) f.glass(x, 7.2, 1, 2.1, { out: 0.03 });
  strip(f, 13.4, TOP, [2.1, 6.55, 11, 15.45, 19.9].flatMap((x) => [-1.1, 0, 1.1].map((s) => [x + s, wins(1, { w: 0.62, h: 1.75, sill: 0.5, head: 2, up: 1, ring: 0.14, ringSkin: PALE, ledge: false })])));
  kit.cornice([a, b], TOP - 0.55, { high: 0.55, out: 0.35, skin: "sandstone", style: "dentil", closed: false });
  kit.fine(() => {
    f.bar(0, f.l, 4, 4.9, 0.05, PALE, { ends: false });
    f.course(3.95, 4.1, 0.1, STONE);
    f.course(4.86, 5, 0.12, STONE);
    f.course(13.72, 13.9, 0.1, STONE);
    f.course(16.5, 16.62, 0.06, STONE);
    for (const x of [...pair, ...far]) f.bar(x - 0.65, x + 0.65, 7.02, 7.2, 0.1, STONE);
    for (const y of [5.7, 6.6, 7.5, 8.4, 9.3, 10.2, 11.1]) for (const x of [8.35, 14.35]) f.bar(x - 0.22, x + 0.22, y, y + 0.45, 0.07, STONE);
    // Stone round the two doors, and knobs over the three arches.
    for (const x of [9.2, 12.1, 15]) for (let y = 0; y < 3; y += 0.42) f.bar(x - 0.28, x + 0.28, y, y + 0.34, 0.12, ROCK);
    f.bar(9, 15.2, 3.12, 3.5, 0.14, STONE);
    for (const x of [8.35, 10.35, 12.35, 14.35]) f.bar(x - 0.16, x + 0.16, 12.7, 13.02, 0.12, STONE);
    // The rough foot steps up with the street.
    for (const [x0, x1, y] of [[0, 2.6, -1.1], [2.6, 5, -0.7], [5, 9, -0.2], [15.3, 18.4, 0.9], [18.4, f.l, 1.5]]) f.bar(x0, x1, y - 2.2, y, 0.09, ROCK);
  });
  const h = [b, c], hall = [a, b, [b[0], c[1]], [a[0], c[1]]], stage = [[a[0], c[1]], d, e, g];
  kit.wall(...h, TOP, BACK, { relief: false });
  kit.wall([a[0], c[1]], a, TOP, BACK, { relief: false });
  for (let i = 0; i < 4; i++) kit.wall(stage[i], stage[(i + 1) % 4], STAGE, BACK, { relief: false });
  roofOver(kit, hall, TOP - 0.8, { parapet: 0.6, lights: [], chimneys: [] });
  roofOver(kit, stage, STAGE - 0.8, { parapet: 0.6, lights: [], chimneys: [] });
  // The shaft for air at the west edge of the roof, and two chimneys of the stage.
  kit.box([a[0] + 0.3, a[1] + 5.6, TOP - 0.8], [a[0] + 2.4, a[1] + 8.4, TOP + 1.9], "brick/darkbrick");
  for (const s of [0.35, 0.8]) kit.chimney([g[0] + 0.7, g[1] + (c[1] - g[1]) * s], STAGE - 0.8, STAGE + 1, { wide: 0.6, deep: 0.6 });
});
