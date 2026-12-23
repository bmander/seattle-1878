// The Pioneer Building on Pioneer Place, Elmer Fisher, begun in 1889 and finished in 1892.
// Six storeys of red brick over a ground floor of rough granite, three columns of oriels
// on the front with tall arches between them, and a tower over the middle that was taken
// down after the earthquake of 1949. Drawn from memory of photographs, without measures:
// 33.8 × 35 m on the lot, the eave at 26 m and the tip of the tower at 41 m are guesses.
//
// This is a worked example. The shell is made of walls whose windows the shader draws,
// a few hundred triangles in all, and the masonry that stands out is inside kit.fine.
import { register } from "./index.js";
import { corners } from "../build.js";

register("pioneer-building", (kit, record, plan) => {
  const { w, d } = plan.q, u = w / 2, v = d / 2, path = corners([-u, -v, u, v]);
  // Heights: ground floor, four floors under the arches, an attic of small arches.
  const base = 5.4, arcade = base + 4 * 3.85, attic = arcade + 4.1, top = attic + 1.3;
  const brick = "brick/brick", stone = "ashlar/granite", red = "brick/terracotta";

  const granite = kit.facade({ on: "rustic", paint: "granite", trim: "granite", ground: "arcade", first: base, foot: "wall", lit: 0.5 });
  const middle = kit.facade({ on: "brick", paint: "brick", trim: "terracotta", window: "lintel", storeys: 4, first: 3.85, lit: 0.4, belts: true });
  const upper = kit.facade({ on: "brick", paint: "brick", trim: "terracotta", window: "roundtriple", bays: 1, lit: 0.3 });
  const plain = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", window: "brick", storeys: 5, first: 3.85, lit: 0.25 });
  const oriel = kit.facade({ on: "plain", paint: "terracotta", trim: "terracotta", window: "lintel", storeys: 4, first: 3.85, lit: 0.45, belts: true });

  // One street front, divided in oriels and arched bays. Lengths along it add up to l.
  function front(a, b, parts) {
    const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]), sum = parts.reduce((s, [, x]) => s + x, 0);
    const at = (x) => p(x, 0, 0).slice(0, 2);
    kit.wall(a, b, base, { ...granite, bays: Math.round(l / 5.6) | 1 });
    let x = 0;
    for (const [what, share] of parts) {
      const wide = (share * l) / sum, x1 = x + wide, mid = x + wide / 2;
      if (what === "arch") {
        kit.wall(at(x), at(x1), arcade - base, { ...middle, bays: Math.max(1, Math.round(wide / 2.3)) }, { from: base });
        // A giant arch over four floors, its piers and the stones of its springing.
        const span = wide - 1.5;
        kit.arch(a, b, { at: mid, foot: base, wide: span, high: arcade - base - 0.9, thick: 0.62, out: 0.2, skin: red, sides: 14, head: 2 });
        kit.fine(() => {
          for (const [s, e] of [[x, x + 0.75], [x1 - 0.75, x1]]) {
            kit.bar(p, s, e, base, arcade - 0.5, 0.24, brick, { ends: true });
            kit.bar(p, s - 0.05, e + 0.05, arcade - 0.9 - span / 2 - 0.4, arcade - 0.9 - span / 2, 0.34, stone);
            kit.bar(p, s - 0.05, e + 0.05, base, base + 0.7, 0.34, stone);
          }
        });
      } else {
        kit.wall(at(x), at(x1), arcade - base, { ...middle, bays: 0 }, { from: base });
        // An oriel on a corbelled foot, four floors high.
        const h = wide / 2 - 0.35, out = 1.15, slant = 0.95;
        const ring = [p(mid - h, 0, 0), p(mid - h + slant, 0, out), p(mid + h - slant, 0, out), p(mid + h, 0, 0)].map((q) => q.slice(0, 2));
        kit.walls(ring, arcade - base - 0.3, (i) => ({ ...oriel, bays: i === 1 ? 2 : 1 }), { from: base + 0.3, open: true });
        kit.flat(ring, arcade, "tinroof/tin");
        kit.fine(() => {
          kit.flat(ring, base + 0.3, "plain/terracotta");
          kit.band(ring, base + 0.05, base + 0.32, 0.12, "plain/terracotta", { closed: false });
          kit.band(ring, arcade - 0.25, arcade + 0.2, 0.22, "plain/terracotta", { closed: false });
          for (let k = 1; k < 4; k++) kit.band(ring, base + 0.3 + k * 3.85 - 0.35, base + 0.3 + k * 3.85 + 0.1, 0.1, "plain/terracotta", { closed: false });
        });
      }
      kit.wall(at(x), at(x1), attic - arcade, { ...upper, bays: Math.max(1, Math.round(wide / 4.2)) }, { from: arcade });
      x = x1;
    }
  }
  const [a, b, c, e] = path;
  front(a, b, [["oriel", 1], ["arch", 1.5], ["oriel", 1.15], ["arch", 1.5], ["oriel", 1]]);
  front(e, a, [["arch", 1.2], ["oriel", 1], ["arch", 1.4], ["oriel", 1], ["arch", 1.2]]);
  for (const [p, q] of [[b, c], [c, e]]) kit.wall(p, q, top, { ...plain, storeys: 6, first: base, bays: Math.round((p === b ? d : w) / 4) });

  // Courses, the cornice of corbelled brick and the parapet.
  const street = [e, a, b];
  kit.band(street, base - 0.1, base + 0.3, 0.22, stone, { closed: false });
  kit.fine(() => {
    kit.band(street, arcade - 0.05, arcade + 0.3, 0.28, stone, { closed: false });
    kit.band(street, arcade + 0.95, arcade + 1.1, 0.1, stone, { closed: false });
  });
  kit.cornice(street, attic - 0.5, { high: 1.1, out: 0.6, skin: red, style: "corbel", closed: false });
  kit.parapet(path, attic, top - attic, brick, { cap: "terracotta" });
  kit.flat(path, attic + 0.1, "tarroof/tar");

  // The tower over the middle of the front, with turrets at its corners.
  const wide = 6.4, at = [0, -v + wide / 2], tower = kit.facade({ on: "brick", paint: "brick", trim: "terracotta", window: "roundtriple", bays: 1, lit: 0.5 });
  kit.turret({ at, wide, sides: 4, from: attic, high: 6.2, facade: tower, roof: "pyramid", rise: 7, skin: "slateroof/slateroof", over: 0.45, finial: 1.8, foot: 0 });
  kit.fine(() => {
    const ring = corners([at[0] - wide / 2, at[1] - wide / 2, at[0] + wide / 2, at[1] + wide / 2]);
    kit.cornice(ring, attic + 5.4, { high: 0.8, out: 0.35, skin: red, style: "corbel" });
    for (const q of ring) kit.turret({ at: q, wide: 1, sides: 8, from: attic + 3.4, high: 3.6, facade: kit.facade({ on: "brick", paint: "terracotta", trim: "terracotta" }), rise: 2, skin: "tinroof/verdigris", over: 0.12, finial: 0.7, foot: 0 });
  });

  // The way in, under the middle oriel.
  kit.fine(() => {
    kit.arch(a, b, { at: w / 2, foot: 0, wide: 4.3, high: 4.75, thick: 0.75, out: 0.34, skin: "rustic/granite", sides: 14 });
    const p = kit.onWall(a, b);
    for (const s of [-1, 1]) {
      const x = w / 2 + s * 2.55;
      for (const o of [-0.24, 0.24]) kit.cylinder(p(x + o, 0, 0.42), 0, 2.5, 0.17, 0.17, { sides: 10, skin: "plain/granite", cap: false });
      kit.bar(p, x - 0.5, x + 0.5, 2.5, 2.95, 0.66, "plain/granite");
      kit.bar(p, x - 0.5, x + 0.5, -0.3, 0.35, 0.66, "plain/granite");
    }
    kit.letters("PIONEER BUILDING", [-3.2, -v - 0.05], [3.2, -v - 0.05], base - 0.02, 0.55, { ink: "black", board: "granite", out: 0.36 });
  });

  // Chimneys, skylights over the two courts, a hut over the stairs.
  for (const x of [-0.62, 0.62]) {
    kit.box([x * u - 3, -3, attic], [x * u + 3, 6, attic + 0.9], "boards/weathered", { top: false });
    kit.gable([x * u - 3, -3, x * u + 3, 6], attic + 0.9, 1.5, { along: "v", over: 0.1, skin: "glass/slate", trim: "tin" });
  }
  for (const [x, y] of [[u - 0.5, -v * 0.4], [u - 0.5, v * 0.5], [-u * 0.4, v - 0.5], [u * 0.4, v - 0.5]]) kit.chimney([x, y], attic, top + 2.2, { wide: 0.8, deep: 1.3 });
});
