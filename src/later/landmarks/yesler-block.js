// The building at First Avenue and Yesler Way that Henry Yesler began in 1890 and that the
// Mutual Life company gave its later name. Two records use this file. Elmer Fisher's ground
// floor stood from late in 1890 under a temporary roof; with six storeys it was finished late in 1892.
// The upper floors from the survey photographs of 1984 and one of about 1900: buff brick over
// brown stone, great arches over two floors, rows of small ones over the next two, an attic
// under a deep cornice. What the unfinished block looked like is a guess.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const BUFF = "brick/buff", ROCK = "rustic/sandstone", STONE = "ashlar/sandstone", FINE = "plain/sandstone", RED = "plain/terracotta";

register("yesler-block-1890", (kit, record, plan) => {
  // The first edge is Yesler Way, the second First Avenue.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, low = record.storeys < 2, TOP = low ? 5.9 : 25.6, EAVE = 24;
  const look = { levels: low ? [0, 5.3] : [0, 5.3, 13.4, 20.8, EAVE], skin: BUFF, stone: STONE, foot: ROCK, high: TOP, lit: low ? 0 : 0.22, wood: "brown" };
  const triple = [
    { ...wins(3, { w: 1.02, pitch: 1.5, h: 6.6, sill: 0.35, head: 2, up: 4, ring: 0.18, ringSkin: BUFF, label: true, labelSkin: FINE, panels: [[2.75, 3.55, BUFF]], columns: true, course: true }) },
    wins(3, { w: 1.02, pitch: 1.5, h: 2.15, sill: 0.45, course: true }),
  ];
  const great = (w) => wins(1, { w, h: 7.35, sill: 0.3, head: 2, across: 3, up: 4, posts: 3, panels: [[2.9, 3.9, BUFF]], ring: 0.42, ringSkin: BUFF, label: true, labelSkin: RED, deep: 0.4, course: true });
  const door = entry({ w: 2.3, h: 4.6, skin: ROCK, back: 1.8, ring: 0.6, ringOut: 0.2, inside: FINE }), store = shop({ h: 4.4, skin: ROCK, wood: "bottle", lit: low ? 0 : 0.5 });
  const cells = (ground, w) => (low ? [ground] : [ground, great(w), ...triple]);
  const dress = (f) => {
    if (!low) f.rect(0, f.l, EAVE, TOP, BUFF);
    kit.fine(() => {
      f.course(4.95, 5.3, 0.22, FINE);
      for (const x of f.x) {
        const s = Math.max(0, x - 0.5), t = Math.min(f.l, x + 0.5);
        f.bar(s, t, 0, 4.9, 0.12, ROCK, { under: false });
        if (low) continue;
        f.bar(s + 0.08, t - 0.08, 5.3, 20.4, 0.12, BUFF, { under: false });
        f.bar(s, t, 9.75, 10.15, 0.2, RED);
        f.bar(s, t, 18.7, 19.2, 0.2, RED);
      }
      if (low) return;
      for (const [y0, y1, out] of [[13.15, 13.4, 0.2], [20.4, 20.55, 0.1], [20.55, 20.8, 0.26], [23.75, 23.95, 0.1]]) f.course(y0, y1, out, y0 > 20 ? RED : FINE);
      f.row(0.05, f.l - 0.05, 20.22, 0.14, 0.12, RED, { every: 0.3, high: 0.2 });
    });
  };
  const yesler = new Front(kit, a, b, look);
  yesler.bays([[1, cells(store, 3.9)], [1, cells(store, 3.9)], [1, cells(store, 3.9)]]);
  dress(yesler);
  const first = new Front(kit, b, c, look);
  first.bays([[1, cells(store, 4.2)], [1, cells(store, 4.2)], [1, cells(door, 4.2)], [1, cells(store, 4.2)], [1, cells(store, 4.2)]]);
  dress(first);
  const h = first.l / 2;
  kit.fine(() => {
    for (const s of [-1, 1]) for (const o of [1.4, 1.75]) first.column(h + s * o, 0, 3.3, 0.15, 0.12, FINE);
    const [q, r] = [first.at(h, 0.1), first.at(h, 1.1)];
    kit.steps(q, [r[0] - q[0], r[1] - q[1]], { wide: 2.6, top: 0, skin: "granite", solid: true });
    if (!low) first.awning(first.x[1] + 0.6, first.x[2] - 0.6, 3.8, 1.8), yesler.awning(0.7, yesler.x[1] - 0.6, 3.8, 1.8);
  });
  if (low) {
    // Bare walls of brick behind, tarred boards over all.
    kit.wall(c, e, TOP, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
    kit.wall(e, a, TOP, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
    for (const f of [yesler, first]) f.rect(0, f.l, 5.3, TOP, "boards/weathered");
    kit.flat(ring, TOP, "tarroof/tar");
    kit.fine(() => {
      // Stubs of the iron posts that were to carry the next floor.
      for (let i = -1; i < 2; i++) for (let j = -2; j < 3; j++) kit.post([i * 3.6, j * 5], TOP - 0.1, TOP + 0.9, 0.24, "iron");
    });
    return;
  }
  kit.cornice([a, b, c], 23.95, { high: 1.65, out: 1.05, skin: "terracotta", every: 0.62, closed: false });
  kit.wall(c, e, TOP - 0.7, kit.facade({ on: "brick", paint: "pinkbrick", foot: "stone" }));
  kit.wall(e, a, TOP - 0.7, kit.facade({ on: "brick", paint: "pinkbrick", window: "brick", storeys: 6, first: 5.3, bays: 6, ground: "blank", door: 2, foot: "stone", lit: 0.2 }));
  roofOver(kit, ring, TOP - 0.8, { parapet: 0.7, wall: "brick/buff", lights: [[-1, 2, 3, 8], [-2, -9, 3, 3]], huts: [[4, 8, 4, 5, 2.6]] });
  kit.cylinder([b[0] - 0.9, b[1] + 0.9], TOP - 0.8, TOP + 10, 0.09, 0.04, { sides: 6, skin: "plain/white" });
});
