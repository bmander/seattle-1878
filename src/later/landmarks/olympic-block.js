// The Olympic Block at the south-east corner of First Avenue South and Yesler Way, 1889 to
// 1890. Grey stone on both streets: rough blocks and shop fronts below, two floors under
// tall arches between slender columns, an attic of small arches, a balustrade. The round
// corner has a porch with columns and a loggia over it. The front on Yesler Way is measured
// on a photograph that looks straight at it, and the 60 feet of the map of 1893. What the
// corner had above the cornice is not to be seen: the low dome is a guess.
import { register } from "./index.js";
import { Front, blank, bow, entry, rear, ringOf, shop, wins } from "./street-front.js";

const STONE = "ashlar/granite", ROCK = "rustic/granite", FINE = "plain/granite", EAVE = 17.5, TOP = 18.4;

register("olympic-block", (kit, record, plan) => {
  // The first edge of the outline is Yesler Way, from the alley to the corner.
  const ring = ringOf(plan.q), [a, b, c, d] = ring;
  const R = 2.7, one = Math.hypot(b[0] - a[0], b[1] - a[1]), two = Math.hypot(c[0] - b[0], c[1] - b[1]);
  const p1 = [b[0] - ((b[0] - a[0]) / one) * R, b[1] - ((b[1] - a[1]) / one) * R], p2 = [b[0] + ((c[0] - b[0]) / two) * R, b[1] + ((c[1] - b[1]) / two) * R];
  const o = [p1[0] + p2[0] - b[0], p1[1] + p2[1] - b[1]];
  const look = { levels: [0, 7.1, 14.95, EAVE], skin: STONE, stone: "ashlar/granite", foot: ROCK, high: TOP, wood: "brown" };
  const small = wins(3, { w: 0.78, pitch: 1.06, h: 1.5, sill: 0.45, head: 2, ring: 0.1, ledge: false, up: 2 });
  const tall = (w, across) => wins(1, { w, h: 6.75, sill: 0.12, head: 2, across, up: 4, posts: across, panels: [[2.9, 4.35, FINE]], ring: 0.2, label: true, deep: 0.34, ledge: false });
  const twin = wins(2, { w: 1.24, pitch: 1.75, h: 6.7, sill: 0.12, head: 2, up: 4, panels: [[2.9, 4.35, FINE]], ring: 0.18, label: true, deep: 0.34, ledge: false });
  const store = (wide) => shop({ w: wide - 0.5, h: 6, wood: "bottle", skin: ROCK });
  const dress = (f, piers) => {
    f.rect(0, f.l, EAVE, TOP, STONE);
    kit.fine(() => {
      f.course(6.75, 7.1, 0.3, FINE);
      f.course(14.75, 14.95, 0.24, FINE);
      f.course(15.2, 15.36, 0.1, FINE);
      f.course(17.15, 17.4, 0.12, FINE);
      for (const x of piers) {
        for (const s of [-0.13, 0.13]) f.column(x + s * 1.05, 7.12, 14.6, 0.12, 0.06, FINE);
        f.bar(x - 0.42, x + 0.42, 14.35, 14.75, 0.3, FINE);
        f.bar(x - 0.13, x + 0.13, 15.4, 17.1, 0.08, FINE);
      }
      for (let i = 0; i + 1 < f.x.length; i++) {
        // The carved panels between the floors.
        const h = (f.x[i] + f.x[i + 1]) / 2;
        if (f.x[i + 1] - f.x[i] < 2) continue;
        for (let k = -2; k < 3; k++) kit.cylinder(f.p(h + k * 0.52, 0, -0.12), 10.62, 11.02, 0.16, 0.1, { sides: 6, skin: FINE });
      }
    });
  };

  const yesler = new Front(kit, a, p1, look), bay = (cell, w = 4.05) => [w, [store(w), cell, small]];
  yesler.bays([[0.4, [blank(ROCK), blank(), blank()]], bay(tall(2.75, 3)), bay(tall(2.75, 3)), bay(tall(2.75, 3)), bay(tall(2.75, 3)), [4.5, [entry({ w: 2.9, h: 5.5, skin: ROCK, back: 2, ring: 0.75, ringSkin: FINE, ringOut: 0.2, inside: FINE }), twin, small]], bay(tall(2.75, 3)), bay(tall(2.75, 3)), [0.5, [blank(ROCK), blank(), blank()]]]);
  dress(yesler, yesler.x.slice(1, -1));
  const hall = (yesler.x[5] + yesler.x[6]) / 2;
  kit.fine(() => {
    // Short columns carry the arch of the door, and rough piers stand at the ends.
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) yesler.column(hall + s * (1.68 + k * 0.3), 2.6, 4, 0.12, 0.04, FINE);
    kit.letters("OLYMPIC BLOCK", yesler.at(hall - 1.7), yesler.at(hall + 1.7), 6.32, 0.4, { ink: "black", out: 0.1 });
    for (const i of [1, 5, 6, 8]) yesler.bar(yesler.x[i] - 0.28, yesler.x[i] + 0.28, 0, 6.7, 0.18, ROCK, { under: false });
    yesler.awning(yesler.x[2] + 0.25, yesler.x[3] - 0.25, 4, 1.8);
  });

  const first = new Front(kit, p2, c, look), n = 4, w = (first.l - 0.9) / n;
  first.bays([[0.5, [blank(ROCK), blank(), blank()]], ...Array(n).fill([w, [store(w), tall(2.75, 3), small]]), [0.4, [blank(ROCK), blank(), blank()]]]);
  dress(first, first.x.slice(1, -1));
  kit.fine(() => {
    for (const i of [1, 2, 5]) first.bar(first.x[i] - 0.3, first.x[i] + 0.3, 0, 6.7, 0.18, ROCK, { under: false });
  });

  // The round corner. The porch is open below, its columns stand on five steps.
  const g0 = (Math.atan2(p1[1] - o[1], p1[0] - o[0]) * 180) / Math.PI, g1 = (Math.atan2(p2[1] - o[1], p2[0] - o[0]) * 180) / Math.PI, turn = ((g1 - g0 + 720) % 360) || 90;
  const drum = bow(o, R + 0.55, g0 - 6, g0 + turn + 6, 6), inner = bow(o, R - 1.2, g0, g0 + turn, 4);
  drum.slice(1).forEach((q, i) => {
    const f = new Front(kit, drum[i], q, { ...look, levels: [7.6, 14.95, EAVE] });
    f.bays([[1, [i % 2 ? blank() : wins(1, { w: 0.98, h: 6.2, sill: 0.4, up: 4, panels: [[2.5, 3.9, FINE]], ledge: false }), wins(1, { w: 0.6, h: 1.5, sill: 0.45, head: 2, ring: 0.1, ledge: false })]]]);
    if (i % 2) f.glass(f.l / 2, 8, 0.9, 6.2, { up: 4, out: 0.02 }), f.bar(0.12, f.l - 0.12, 10.5, 11.9, 0.08, FINE);
    f.rect(0, f.l, EAVE, TOP, STONE);
  });
  for (const [z0, z1, r] of [[3.95, 4.55, 0.75], [6.9, 7.6, 0.75]]) kit.band(bow(o, R, g0 - 6, g0 + turn + 6, 8), z0, z1, r, FINE, { closed: false });
  kit.flat([...drum, o], 4.5, FINE);
  kit.flat([...drum, o], 6.95, FINE);
  inner.slice(1).forEach((q, i) => {
    const f = new Front(kit, inner[i], q, { ...look, levels: [0, 4.5, 7.6], foot: STONE });
    f.bays([[1, [i === 1 || i === 2 ? wins(1, { w: 0.85, h: 3, sill: 0.02, up: 2, ledge: false, lit: 0.8 }) : blank(), wins(1, { w: 0.6, h: 1.9, sill: 0.2, ledge: false })]]]);
  });
  kit.wall(p1, inner[0], 7.6, kit.facade({ on: "ashlar", paint: "granite" }), { relief: false });
  kit.wall(inner.at(-1), p2, 7.6, kit.facade({ on: "ashlar", paint: "granite" }), { relief: false });
  const posts = bow(o, R + 0.35, g0 + 4, g0 + turn - 4, 3);
  for (const q of posts) kit.cylinder(q, -0.2, 4, 0.24, 0.21, { sides: 10, skin: FINE, cap: false });
  kit.fine(() => {
    for (const q of posts) {
      kit.lathe(q, [[0.36, 0], [0.36, 0.2], [0.28, 0.32], [0.25, 0.4]], { sides: 10, skin: FINE });
      kit.lathe(q, [[0.22, 3.4], [0.3, 3.6], [0.4, 3.95]], { sides: 10, skin: FINE });
    }
    for (const q of bow(o, R + 0.4, g0 + 2, g0 + turn - 2, 5)) kit.cylinder(q, 4.55, 6.92, 0.13, 0.12, { sides: 8, skin: FINE, cap: false });
    for (const q of bow(o, R + 0.62, g0 - 3, g0 + turn + 3, 6)) kit.cylinder(q, 7.6, 14.7, 0.13, 0.12, { sides: 8, skin: FINE, cap: false });
    kit.band(drum, 14.65, 14.95, 0.28, FINE, { closed: false });
    for (let k = 0; k < 4; k++) {
      const path = bow(o, R + 0.9 + k * 0.32, g0, g0 + turn, 8);
      kit.band(path, -0.17 * (k + 1) - 0.4, -0.17 * k, 0, "ashlar/granite", { closed: false, under: false });
      kit.flat([...path, o], -0.17 * k, "plain/granite");
    }
  });

  // Dentils and the balustrade, with pedestals over the piers.
  kit.cornice([a, p1], EAVE, { high: 0.9, out: 0.6, skin: "granite", style: "dentil", closed: false });
  kit.cornice([p2, c], EAVE, { high: 0.9, out: 0.6, skin: "granite", style: "dentil", closed: false });
  kit.cornice(drum, EAVE, { high: 0.9, out: 0.5, skin: "granite", style: "dentil", closed: false });
  for (const [f, xs] of [[yesler, yesler.x], [first, first.x]]) {
    f.bar(0, f.l, TOP + 1, TOP + 1.18, 0.1, FINE);
    kit.fine(() => {
      for (let i = 1; i + 1 < xs.length - 1; i++) {
        const [x0, x1] = [xs[i] + 0.35, xs[i + 1] - 0.35], k = Math.round((x1 - x0) / 0.3);
        for (let j = 0; j <= k; j++) kit.lathe(f.at(x0 + ((x1 - x0) * j) / k), [[0.05, TOP], [0.1, TOP + 0.35], [0.05, TOP + 0.75], [0.08, TOP + 1]], { sides: 5, skin: FINE });
      }
    });
    for (const x of xs.slice(1, -1)) f.bar(x - 0.35, x + 0.35, TOP, TOP + 1.25, 0.16, FINE);
  }
  kit.dome(o, R + 0.6, TOP + 0.5, 1.7, { sides: 16, rows: 4, skin: "tinroof/verdigris" });
  kit.cylinder(o, TOP - 0.2, TOP + 0.5, R + 0.6, R + 0.6, { sides: 16, skin: FINE, cap: false });

  kit.wall(c, d, TOP - 0.3, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, d, a, TOP - 0.3, { storeys: 4, first: 7.1, cap: 0 });
  const inside = [a, p1, o, p2, c, d];
  kit.flat(inside, TOP - 0.7, "tarroof/tar");
});
