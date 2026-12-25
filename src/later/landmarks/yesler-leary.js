// The Yesler-Leary Building of 1883 at the corner of Front and Mill, burnt on 6 June 1889,
// and its neighbours along Mill Street: the long brick row with the store of Z. C. Miles
// and the narrow Post Building.
//
// From the maps of 1884 and 1888: outlines, three storeys and a basement, the walls 48 feet
// high, the place of the five oriels. CC, the view from the coal wharf in the winter of 1887
// to 1888, has the top of the cornice of the corner building 17.2 m over the street, 2 m more than the
// map, and its blank west wall free above the roof of the west part. That part has three storeys
// on both maps, so they were low ones: its roof is at most 12.5 m over the street. From photographs of about 1884 to 1888: the round
// arched windows in pairs, the oriels with their crested caps, the eight-sided corner bay
// over the door of the bank, the lantern and the bell-shaped spire with a vane. Guesses:
// the height of the spire (its tip 29 m over the floor) and all colours. The photographs
// show light walls and trimmings of a middling dark tone.
import { register } from "./index.js";
import { grow } from "../build.js";
import { along, angle, awning, front, oriel, outline, piers, span } from "./burnt-parts.js";

register("yesler-leary", (kit, record, plan) => {
  const [a, b, c, d, e] = outline(plan), low = 5.1, each = 5.55, floors = [low, each, each], top = low + 2 * each;
  const face = kit.facade({ on: "plain", paint: "cream", trim: "sage", window: "roundpair", lit: 0.35 });
  const bay = { ...face, paint: "sage", trim: "sage", window: "round" }, dark = "plain/sage";
  const mill = span(a, b), side = span(c, d);

  // Mill Street and Front Street. The parts between the oriels hold a pair of windows each.
  const shops = { low: "shop", up: "roundpair" };
  front(kit, a, b, { floors, face, piers: 0.5, parts: [{ wide: 0.3, up: "none", low: "shop" }, { wide: 4.6, ...shops, up: "none" }, { wide: 5.7, ...shops, n: 2 }, { wide: 4.6, ...shops, up: "none" }, { wide: 4.2, ...shops }, { wide: 4, up: "none", low: "blank" }] });
  front(kit, c, d, { floors, face, piers: 0.5, parts: [{ wide: 4, up: "none", low: "blank" }, { wide: 4.4, up: "roundpair", low: { window: "roundpair" } }, { wide: 4.6, ...shops, up: "none" }, { wide: 4.7, ...shops }, { wide: 4.6, ...shops, up: "none" }, { wide: 5, ...shops }, { wide: 5, ...shops }] });
  const hung = { wide: 4.7, out: 1.15, slant: 1.25, from: low + 0.1, floors: [each - 0.05, each - 0.05], face: bay, high: 1.3, brow: 0.75 };
  for (const x of [0.105, 0.545]) oriel(kit, a, b, { ...hung, at: 2.45 + (x - 0.105) * mill });
  for (const x of [10.6, 19.9]) oriel(kit, c, d, { ...hung, at: x });
  // The corner itself: the way into the bank between two pillars.
  kit.wall(b, c, top, kit.facade({ ...face, bays: 0 }));

  // Back walls of plain brick.
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys: 3, first: low, lit: 0.25 });
  kit.wall(d, e, top, { ...rear, bays: 2 });
  kit.wall(e, a, top, { ...rear, bays: 0 });

  // Cornice, parapet and what stands on it.
  const street = [a, b, c, d];
  kit.cornice(street, top - 0.35, { high: 1.35, out: 0.75, skin: "sage", closed: false, every: 0.95 });
  kit.parapet([a, b, c, d, e], top, 1.15, "plain/cream", { cap: "sage" });
  kit.flat([a, b, c, d, e], top + 0.2, "tarroof/tar");
  piers(kit, a, b, [0.5, 8, mill - 9, mill - 3.6], top + 1, top + 2.5, { skin: dark, cap: dark });
  piers(kit, c, d, [3.6, 7.9, 15.3, 22.6, side - 5, side - 0.5], top + 1, top + 2.5, { skin: dark, cap: dark });
  for (const [p, q, xs] of [[a, b, [6.7]], [c, d, [13.4, 24.4]]])
    for (const x of xs) kit.pediment(along(p, q, x - 1.5), along(p, q, x + 1.5), top + 1.05, 0.9, { skin: "sage", out: 0.6, curved: x === 13.4 });
  kit.fine(() => {
    for (const [p, q, x0, x1] of [[a, b, 9.6, mill - 10], [c, d, 25, side - 5.5], [c, d, 4, 7.4]]) kit.rail(along(p, q, x0), along(p, q, x1), top + 1.2, { high: 0.6, pattern: "cresting", skin: "iron" });
  });

  // The corner bay, its lantern and the spire.
  const turn = (angle(b, c) * Math.PI) / 180, wide = 4.5;
  const [m, n] = along(b, c, span(b, c) / 2, -0.55), at = [m, n], bays = { ...bay, bays: 1 };
    const eight = (r) => Array.from({ length: 8 }, (_, i) => [at[0] + (r / Math.cos(Math.PI / 8)) * Math.cos(turn - Math.PI / 2 - Math.PI / 8 + (i * Math.PI) / 4), at[1] + (r / Math.cos(Math.PI / 8)) * Math.sin(turn - Math.PI / 2 - Math.PI / 8 + (i * Math.PI) / 4)]);
  const ring = eight(wide / 2);
  for (const [z, h] of [[low + 0.15, each - 0.15], [low + each, each]]) kit.walls(ring, h, kit.facade(bays), { from: z });
  const foot = eight(wide * 0.3);
  for (let i = 0; i < 8; i++) kit.quad([...foot[i], low - 0.5], [...foot[(i + 1) % 8], low - 0.5], [...ring[(i + 1) % 8], low + 0.15], [...ring[i], low + 0.15], dark);
  kit.cornice(ring, top - 0.4, { high: 1.45, out: 0.85, skin: "sage", every: 0.8 });
  kit.flat(grow(ring, 0.85), top + 1.05, "tinroof/tin");
  kit.fine(() => {
    kit.band(ring, low + each - 0.25, low + each + 0.2, 0.24, dark);
    kit.band(ring, low + 0.1, low + 0.75, 0.12, dark);
    // Small round gables over the cornice of the corner.
    for (let i = 0; i < 8; i++) kit.pediment(along(ring[i], ring[(i + 1) % 8], 0.1, 0.55), along(ring[i], ring[(i + 1) % 8], span(ring[i], ring[(i + 1) % 8]) - 0.1, 0.55), top + 1.05, 0.75, { skin: "sage", out: 0.18, curved: true });
  });
  const lamp = eight(1.75), z = top + 1.05, drum = 3.1;
  kit.walls(lamp, drum, kit.facade({ ...bay, bays: 1 }), { from: z });
  kit.cornice(lamp, z + drum - 0.4, { high: 0.75, out: 0.4, skin: "sage", every: 0.6 });
  kit.fine(() => {
    for (let i = 0; i < 8; i++) {
      const g = lamp[i], h = lamp[(i + 1) % 8];
      kit.pediment(along(g, h, 0.1, 0.25), along(g, h, span(g, h) - 0.1, 0.25), z + drum + 0.35, 0.7, { skin: "sage", out: 0.15, curved: true });
      kit.lathe(grow(lamp, 0.25)[i], [[0.1, z + drum + 0.3], [0.05, z + drum + 0.7], [0.14, z + drum + 0.85], [0.02, z + drum + 1.15]], { sides: 6, skin: dark });
    }
  });
  const s = z + drum + 0.35, spin = Math.PI / 8 - turn;
  kit.lathe(at, [[2.1, s], [1.98, s + 1.1], [1.7, s + 2.7], [1.28, s + 4.4], [0.8, s + 6.1], [0.42, s + 7.1], [0.4, s + 7.3], [0.62, s + 7.5], [0.36, s + 7.75], [0.34, s + 8.5], [0.12, s + 8.8]], { sides: 8, skin: "tinroof/tin", turn: spin });
  // Ribs with studs, and the vane.
  kit.fine(() => {
    const rows = [[2.1, 0], [1.98, 1.1], [1.7, 2.7], [1.28, 4.4], [0.8, 6.1], [0.42, 7.1]];
    for (let i = 0; i < 8; i++) for (let k = 1; k < rows.length; k++) {
      const [r0, y0] = rows[k - 1], [r1, y1] = rows[k], t = turn - Math.PI / 2 - Math.PI / 8 + (i * Math.PI) / 4;
      kit.beam([at[0] + r0 * Math.cos(t), at[1] + r0 * Math.sin(t), s + y0], [at[0] + r1 * Math.cos(t), at[1] + r1 * Math.sin(t), s + y1], 0.1, 0.12, dark);
    }
    kit.post(at, s + 8.6, s + 12.6, 0.07, "plain/iron");
    for (const [w, y] of [[0.75, 10.6], [0.95, 11.9]]) {
      kit.beam([at[0] - w, at[1], s + y], [at[0] + w, at[1], s + y], 0.05, 0.05, "plain/gold");
      if (y < 11) kit.beam([at[0], at[1] - w, s + y], [at[0], at[1] + w, s + y], 0.05, 0.05, "plain/gold");
    }
    kit.plane([[at[0] + 0.5, at[1], s + 11.65], [at[0] + 1.1, at[1], s + 11.9], [at[0] + 0.5, at[1], s + 12.15]], "plain/gold");
  });

  // The door of the bank under the corner bay.
  kit.fine(() => {
    const l = span(b, c), p = kit.onWall(b, c), mid = l / 2;
    kit.bar(p, mid - 1.05, mid + 1.05, 0, 3.4, 0.06, "glass/black");
    kit.bar(p, mid - 1.3, mid + 1.3, 3.4, 3.95, 0.2, dark);
    kit.letters("BANK", along(b, c, mid - 0.95, 0.2), along(b, c, mid + 0.95, 0.2), 3.48, 0.38, { ink: "cream", board: "black", out: 0.03 });
    for (const x of [mid - 1.45, mid + 1.45]) {
      const q = along(b, c, x, 0.32);
      kit.cylinder(q, 0.7, 3.3, 0.16, 0.14, { sides: 10, skin: dark, cap: false });
      kit.box([q[0] - 0.26, q[1] - 0.26, -0.2], [q[0] + 0.26, q[1] + 0.26, 0.7], dark);
      kit.box([q[0] - 0.26, q[1] - 0.26, 3.3], [q[0] + 0.26, q[1] + 0.26, 3.95], dark);
    }
  });
  awning(kit, a, b, 1.2, 6.6, 3.9);
  awning(kit, a, b, 12.2, 16.4, 3.9);
});

register("yesler-miles", (kit, record, plan) => {
  const ring = outline(plan), [a, b] = ring, low = 4.5, each = 3.35, top = low + 2 * each;
  const face = kit.facade({ on: "brick", paint: "brick", trim: "tan", window: "brickpair", lit: 0.35 });
  const tall = { ...face, window: "lintelpair" };
  // Six divisions between brick piers. The first and the last are narrow.
  const parts = [1, 1.75, 1.75, 1.75, 1.75, 1].map((wide) => ({ wide, up: wide > 1.2 ? ["lintelpair", "brickpair"] : ["lintel", "brick"], low: "shop" }));
  const { edges } = front(kit, a, b, { floors: [low, each, each], face: tall, parts, piers: 0.6, pier: "brick/brick", shop: { paint: "tan", trim: "maroon" } });
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys: 3, first: low, lit: 0.2 });
  for (let i = 1; i < ring.length; i++) kit.wall(ring[i], ring[(i + 1) % ring.length], top + (i === ring.length - 1 ? 1.6 : 0.5), { ...rear, bays: i === 2 ? 7 : 0 });
  kit.flat(ring, top + 0.25, "tarroof/tar");
  kit.cornice([a, b], top - 0.6, { high: 1.3, out: 0.75, skin: "tan", closed: false, every: 0.8 });
  // The slope of tin behind the cornice, with a chimney over every party wall.
  const [c, d] = [along(a, b, 0, -1.8), along(a, b, span(a, b), -1.8)];
  kit.quad([...a, top + 0.7], [...b, top + 0.7], [...d, top + 1.6], [...c, top + 1.6], "tinroof/tin");
  kit.quad([...d, top + 0.25], [...c, top + 0.25], [...c, top + 1.6], [...d, top + 1.6], "boards/weathered");
  piers(kit, a, b, edges.map((x) => Math.min(span(a, b) - 0.6, Math.max(0.6, x))), top + 0.6, top + 3.2, { deep: 0.9, skin: "brick/brick", cap: "brick/darkbrick" });
  // The painted wall over the roof of the neighbour, read in a photograph of about 1887.
  const e = ring[ring.length - 1], l = span(e, a);
  kit.fine(() => {
    const at = (x) => along(e, a, x);
    ["Z.C.MILES,", "STOVES, RANGES", "& TIN-WARE."].forEach((t, i) => kit.letters(t, at(l - 12), at(l - 0.6), top + 0.1 - i * 1.15, 1.15, { ink: "cream", board: "black" }));
  });
});

register("post-building", (kit, record, plan) => {
  const ring = outline(plan), [a, b] = ring, l = span(a, b), low = 5.4, up = 4.8, top = low + up;
  const face = kit.facade({ on: "plain", paint: "cream", trim: "tan", window: "round", lit: 0.35 });
  // Below, iron columns with a stair between two offices, above three groups of tall arches.
  front(kit, a, b, { floors: [low, up], face, piers: 0.5, parts: [{ wide: 3, up: "roundpair", low: { window: "roundpair" } }, { wide: 2.8, up: "roundpair", low: { ground: "door", door: 0, window: "none", top: "none" } }, { wide: 3, up: "roundpair", low: { window: "roundpair" } }] });
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", storeys: 2, first: low, lit: 0.25 });
  kit.wall(b, ring[2], top + 0.6, { ...rear, bays: 0 });
  kit.wall(ring[2], ring[3], top + 0.4, { ...rear, bays: 3 });
  kit.wall(ring[3], a, top + 0.6, { ...rear, bays: 6, ground: "blank", door: 1 });
  kit.flat(ring, top + 0.3, "tarroof/tar");
  kit.cornice([a, b], top - 0.45, { high: 1.25, out: 0.8, skin: "tan", closed: false, every: 0.75 });
  // The round hood in the middle, with a shell of its own.
  const r = 1.5, p = kit.onWall(a, b), m = l / 2, z = top + 0.75, arc = Array.from({ length: 11 }, (_, i) => [m - r * Math.cos((i * Math.PI) / 10), z + r * Math.sin((i * Math.PI) / 10)]);
  kit.plane(arc.slice().reverse().map(([x, y]) => p(x, y, 0.05)), "plain/cream");
  for (let i = 1; i < arc.length; i++) {
    const [g, h] = [arc[i - 1], arc[i]], o = (q, k) => [m + (q[0] - m) * k, z + (q[1] - z) * k];
    kit.quad(p(...g, 1), p(...h, 1), p(...o(h, 1.18), 1), p(...o(g, 1.18), 1), "plain/tan");
    kit.quad(p(...o(g, 1.18), 1), p(...o(h, 1.18), 1), p(...o(h, 1.18), -0.8), p(...o(g, 1.18), -0.8), "tinroof/tin");
    kit.quad(p(...g, 0), p(...h, 0), p(...h, 1), p(...g, 1), "plain/tan");
  }
  kit.fine(() => {
    for (const q of [m - 2.9, m + 2.9]) kit.cylinder(p(q, 0, -0.3).slice(0, 2), top + 0.8, top + 1.7, 0.3, 0.16, { sides: 8, skin: "plain/tan" });
    kit.letters(record.sign ?? "POST BUILDING", along(a, b, 0.7, 0.16), along(a, b, l - 0.7, 0.16), low + 0.02, 0.42, { ink: "cream", board: "sage", out: 0.16 });
    // A flight up to the first office floor on either side of the door.
    for (const s of [0.24, 0.76]) kit.box([...along(a, b, l * s - 1, 0.05), 0], [...along(a, b, l * s + 1, 0.12), 0.7], "plain/tan");
  });
});
