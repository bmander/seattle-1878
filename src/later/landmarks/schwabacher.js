// The house of Schwabacher Brothers, L-shaped round the corner of First Avenue South and Yesler
// Way, and the small stone building of the National Bank of Commerce that fills the corner.
// Elmer Fisher's building of 1890 burned out on 27 June 1892. The map of 1893 calls it "being
// rebuilt". The First Avenue front of the new building, by Emil de Neuf, is seen in photographs
// of about 1900: buff brick, three bays of triple windows and an arcade on top. No good
// picture of the front of 1890 was found. Here both of its fronts are red brick with round arches.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

const LEVELS = [0, 5.6, 9.7, 13.6, 17.3], TOP = 19.5;

function house(kit, ring, rebuilt) {
  const [a, b, c, d, e, g] = ring;
  const red = { levels: LEVELS, skin: "brick/brick", stone: "ashlar/sandstone", foot: "rustic/granite", high: TOP, wood: "brown", lit: rebuilt ? 0.12 : 0.22 };
  const buff = { ...red, skin: "brick/tan", stone: "ashlar/buff" };
  const old = (f, n) => {
    const store = shop({ h: 4.7, wood: "bottle", skin: "rustic/granite" }), w = 2.5;
    f.bays(Array(n).fill([1, [store, wins(2, { w: 1.15, pitch: 1.55, h: 2.75, sill: 0.5, lintel: "long" }), wins(2, { w: 1.15, pitch: 1.55, h: 2.6, sill: 0.45, lintel: "long" }), wins(1, { w, h: 2.95, sill: 0.35, head: 2, across: 2, posts: 2, ring: 0.36, label: true })]]));
    f.rect(0, f.l, 17.3, TOP, "brick/brick");
    kit.fine(() => {
      f.course(5.25, 5.6, 0.24, "plain/sandstone");
      f.course(13.4, 13.6, 0.16, "plain/sandstone");
      for (const x of f.x) {
        const s = Math.max(0, x - 0.42), t = Math.min(f.l, x + 0.42);
        f.bar(s, t, 5.6, 17.6, 0.18, "brick/brick", { under: false });
        f.bar(s, t, 0, 5.2, 0.16, "rustic/granite", { under: false });
        f.bar(s, t, TOP, TOP + 0.8, 0.12, "brick/brick");
      }
      f.awning(0.5, f.x[1] - 0.5, 3.9, 1.9);
    });
    kit.cornice([f.at(0), f.at(f.l)], 18.3, { high: 0.9, out: 0.4, skin: "plain/terracotta", style: "corbel", closed: false });
  };
  const yesler = new Front(kit, d, e, red);
  old(yesler, 3);
  if (!rebuilt) old(new Front(kit, a, b, red), 4);
  else {
    const f = new Front(kit, a, b, buff), three = { w: 1.05, pitch: 1.32, ledge: false }, T = "plain/buff";
    const bay = [4.4, [shop({ h: 4.6, wood: "brown", skin: "rustic/sandstone", door: 0.5 }), wins(3, { ...three, h: 2.75, sill: 0.5, course: true, lintel: "long", columns: true }), wins(3, { ...three, h: 2.6, sill: 0.45, course: true, lintel: "long", columns: true }), wins(3, { ...three, h: 2.4, sill: 0.4, head: 2, course: true, columns: true, ring: 0.2, ringSkin: "plain/buff", label: true })]], pier = [0.85, [blank("rustic/sandstone"), blank("ashlar/tan"), blank("ashlar/tan"), blank()]];
    f.bays([pier, bay, pier, bay, pier, bay, pier]);
    f.rect(0, f.l, 17.3, TOP, "brick/tan");
    kit.fine(() => {
      for (const [y0, y1, out] of [[4.75, 5.3, 0.16], [5.3, 5.6, 0.36], [9.45, 9.65, 0.14], [13.35, 13.6, 0.26], [17.1, 17.3, 0.1]]) f.course(y0, y1, out, T);
      kit.letters("SCHWABACHER BROS. & CO.", f.at(1), f.at(f.l - 1), 4.8, 0.42, { ink: "gold", board: "black", out: 0.19 });
      for (const i of [0, 2, 4, 6]) f.bar(f.x[i] + 0.03, f.x[i + 1] - 0.03, 0, 4.7, 0.16, "rustic/sandstone", { under: false });
      // Lozenges of brick and round bosses in the frieze.
      for (let k = 0; k < 10; k++) {
        const x = 0.9 + (k * (f.l - 1.8)) / 9;
        kit.cylinder([f.at(x, 0.1)[0], f.at(x, 0.1)[1]], 17.75, 18.15, 0.17, 0.17, { sides: 8, skin: T });
      }
    });
    kit.cornice([a, b], 18.55, { high: 0.95, out: 0.5, skin: T, style: "corbel", closed: false });
  }
  // The inner corner, against the bank, and the walls to the neighbour and the alley.
  const bare = kit.facade({ on: "brick", paint: "brick", foot: "stone" });
  kit.wall(b, c, TOP - 0.4, bare);
  kit.wall(c, d, TOP - 0.4, bare);
  kit.wall(g, a, TOP - 0.4, bare);
  rear(kit, e, g, TOP - 0.6, { storeys: 4, first: 5.6, cap: 0.4, lit: 0.1 });
  roofOver(kit, ring, TOP - 0.8, { parapet: 0.7 });
  const mid = [(a[0] + b[0] + c[0] + g[0]) / 4, (a[1] + b[1] + c[1] + g[1]) / 4];
  kit.box([mid[0] - 3, mid[1] - 2, TOP - 0.8], [mid[0] + 3, mid[1] + 2, TOP], "tinroof/tin", { top: false });
  kit.gable([mid[0] - 3, mid[1] - 2, mid[0] + 3, mid[1] + 2], TOP, 0.9, { along: "u", over: 0.08, skin: "glass/slate", trim: "tin" });
}
register("schwabacher-1890", (kit, record, plan) => house(kit, ringOf(plan.q), false));
register("schwabacher-1893", (kit, record, plan) => house(kit, ringOf(plan.q), true));

// The bank: 23 feet high in 1893, stone on both streets. It is later seen a storey higher.
register("bank-of-commerce", (kit, record, plan) => {
  // First edge Yesler Way from the corner to the alley, last the cut corner, before it First Avenue South.
  const ring = ringOf(plan.q), [a, b, c, d, e] = ring, TOP = 7.9, EAVE = 7;
  const look = { levels: [0, 4.2, EAVE], skin: "ashlar/sandstone", stone: "ashlar/sandstone", foot: "rustic/sandstone", high: TOP, lit: 0.4, wood: "brown" }, FINE = "plain/sandstone", ROCK = "rustic/sandstone";
  const arch = wins(1, { w: 2.1, h: 3.2, sill: 0.5, head: 2, across: 2, up: 2, skin: ROCK, ring: 0.45 }), two = wins(2, { w: 0.95, pitch: 1.3, h: 1.75, sill: 0.55, course: true, lintel: "long" });
  const dress = (f) => {
    f.rect(0, f.l, EAVE, TOP, "ashlar/sandstone");
    kit.fine(() => {
      f.course(3.95, 4.2, 0.18, FINE);
      for (const x of f.x.slice(1, -1)) f.bar(x - 0.22, x + 0.22, 4.2, EAVE, 0.08, FINE, { under: false });
    });
  };
  const yesler = new Front(kit, a, b, look), first = new Front(kit, d, e, look), cut = new Front(kit, e, a, look);
  yesler.bays(Array(5).fill([1, [arch, two]]));
  first.bays([[1, [arch, two]]]);
  cut.bays([[1, [entry({ w: 1.9, h: 3.5, skin: ROCK, back: 1, ring: 0.45, inside: FINE }), wins(1, { w: 1.7, h: 1.75, sill: 0.55, across: 2, posts: 2, course: true, lintel: true })]]]);
  for (const f of [yesler, first, cut]) dress(f);
  kit.cornice([d, e, a, b], 7.05, { high: 0.8, out: 0.5, skin: "sandstone", style: "dentil", closed: false });
  kit.fine(() => {
    kit.letters("NATIONAL BANK OF COMMERCE", yesler.at(1.5), yesler.at(yesler.l - 1.5), 6.95, 0.36, { ink: "black", out: 0.1 });
    const [q, r] = [cut.at(cut.l / 2, 0.05), cut.at(cut.l / 2, 1.05)];
    kit.steps(q, [r[0] - q[0], r[1] - q[1]], { wide: 2.4, top: 0, skin: "sandstone", solid: true });
  });
  for (const [p, q] of [[b, c], [c, d]]) kit.wall(p, q, TOP, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  roofOver(kit, ring, TOP - 0.6, { parapet: 0.55, wall: "ashlar/sandstone", lights: [[0, 1, 3, 2]] });
});
