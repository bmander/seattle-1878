// Frye's Opera House at Front and Marion Streets, opened in December 1884, burnt on 6 June
// 1889. A business block of three storeys under a mansard toward Front Street, the theatre
// behind it with a way in from Marion Street.
//
// From the maps of 1884 and 1888: the outline, the depth of the two parts, the storeys.
// From a photograph of about 1887 and the bird's-eye view of 1884: windows with small
// pediments in threes between quoined piers, arched dormers in threes, the square dome in
// the middle of Front Street, the painted signs of the drug store, the arched windows and
// urns of the theatre. Guesses: the height of the dome, the north and east walls, colours.
import { register } from "./index.js";
import { grow } from "../build.js";
import { along, dormer, front, outline, piers, span } from "./burnt-parts.js";

register("frye-opera-house", (kit, record, plan) => {
  const [a, b, c, d] = outline(plan), low = 5, each = 4.35, floors = [low, each, each], top = low + 2 * each;
  const l = span(a, b), deep = 18.3, e = along(b, c, deep), f = along(a, d, deep), stone = "plain/cream";
  const face = kit.facade({ on: "plain", paint: "buff", trim: "cream", window: "lintel", lit: 0.35 });
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", lit: 0.2 });
  const shop = { paint: "maroon", trim: "maroon" }, three = (wide) => ({ wide, up: "lintel", n: 3 });
  const west = front(kit, a, b, { floors, face, piers: 0.8, out: 0.22, shop, parts: [three(6), three(6), three(6.6), three(6), three(6)] });
  const south = front(kit, b, e, { floors, face, piers: 0.8, out: 0.22, shop, parts: [{ wide: 5.6, up: "lintel", n: 2, low: "shop" }, { wide: 5.6, up: "lintel", n: 2, low: "blank" }, { wide: 4, up: "lintel", low: "blank" }, { wide: 2.4, up: "none", low: "door" }] });
  kit.wall(f, a, top, { ...rear, storeys: 3, first: low, bays: 4 });
  kit.fine(() => {
    // A pediment on every window, and the painted belt of the druggists.
    for (const [p, q, made, count] of [[a, b, west, () => 3], [b, e, south, (i) => [2, 2, 1, 0][i]]])
      for (let i = 0; i < made.edges.length - 1; i++) for (let j = 0; j < count(i); j++) for (let k = 0; k < 2; k++) {
        const w = made.edges[i + 1] - made.edges[i], x = made.edges[i] + ((j + 0.5) * w) / count(i);
        kit.pediment(along(p, q, x - 0.72), along(p, q, x + 0.72), low + k * each + 2.82, 0.36, { skin: "cream", out: 0.24 });
      }
    const band = (p, q, x0, x1, z, h, t) => kit.letters(t, along(p, q, x0, 0.36), along(p, q, x1, 0.36), z, h, { ink: "cream", board: "black", out: 0.03 });
    band(a, b, l - 6.5, l - 1, low + each - 0.14, 0.42, "PRESCRIPTIONS");
    band(b, e, 1.2, 9, low + each - 0.14, 0.42, "DRUGS & MEDICINES");
  });

  // Cornice, mansard with its dormers, piers between them.
  const block = [a, b, e, f], z = top + 0.75, high = 4;
  kit.cornice([f, a, b, e], top - 0.4, { high: 1.15, out: 0.75, skin: "cream", every: 0.7, closed: false });
  const up = grow(block, -1.3);
  for (let i = 0; i < 4; i++) kit.plane([[...block[i], z], [...block[(i + 1) % 4], z], [...up[(i + 1) % 4], z + high], [...up[i], z + high]], i === 2 ? "tarroof/tar" : "slateroof/slateroof");
  kit.flat(up, z + high, "tarroof/tar");
  kit.band(up, z + high - 0.15, z + high + 0.3, 0.3, stone);
  const arched = { ...face, window: "roundtriple" }, wide = { wide: 3.5, high: 2.9, deep: 1.5, face: arched, rise: 0.55, back: 0.35 };
  for (const i of [0, 1, 3, 4]) dormer(kit, a, b, (west.edges[i] + west.edges[i + 1]) / 2, z, wide);
  for (const i of [0, 1]) dormer(kit, b, e, (south.edges[i] + south.edges[i + 1]) / 2, z, wide);
  dormer(kit, b, e, (south.edges[2] + south.edges[3]) / 2, z, { ...wide, wide: 2.6, face: { ...face, window: "roundpair" } });
  piers(kit, a, b, west.edges.map((x) => Math.min(l - 0.5, Math.max(0.5, x))), z - 0.1, z + 3.6, { wide: 0.8, deep: 0.8, skin: "plain/buff", cap: stone });
  piers(kit, b, e, south.edges.slice(1, 4), z - 0.1, z + 3.6, { wide: 0.8, deep: 0.8, skin: "plain/buff", cap: stone });
  // The large sign round the corner.
  kit.fine(() => {
    const s = (p, q, x0, x1, t) => kit.letters(t, along(p, q, x0, 0.95), along(p, q, x1, 0.95), z + 0.55, 1.05, { ink: "white", board: "black", out: 0.06 });
    s(a, b, l - 6.8, l + 0.9, "DRUGS");
    s(b, e, -0.9, 13.6, "THE SEATTLE PHARMACY");
  });

  // The square dome over the middle of Front Street: a base with an arched window, the
  // curved roof with ribs, a small lantern and a flag.
  const m = l / 2, base = 7.4, at = along(a, b, m, -base / 2 + 0.25);
  kit.at({ at, turn: 0 }, () => {
    const h = base / 2, ring = [[-h, -h], [h, -h], [h, h], [-h, h]], foot = z, wall = 3.6;
    kit.walls(ring, wall, (i) => kit.facade({ ...face, window: "roundtriple", bays: i === 2 ? 0 : 1 }), { from: foot });
    kit.cornice(ring, foot + wall - 0.4, { high: 0.8, out: 0.5, skin: "cream", every: 0.6 });
    const y = foot + wall + 0.4, k = Math.SQRT2;
    const curve = [[h + 0.1, 0], [h - 0.05, 1.3], [h - 0.55, 2.8], [h - 1.45, 4.1], [h - 2.5, 4.9], [1.05, 5.2]];
    kit.lathe([0, 0], curve.map(([r, q]) => [r * k, y + q]), { sides: 4, skin: "slateroof/slateroof", turn: Math.PI / 4 });
    // Round lights in the curve.
    kit.pyramid([0, 0], 2.3, y + 5.2 + 1.6, 1.5, { over: 0.25, skin: "tinroof/tin" });
    kit.walls([[-1, -1], [1, -1], [1, 1], [-1, 1]], 1.7, kit.facade({ ...face, bays: 1, window: "slit" }), { from: y + 5.1 });
    kit.fine(() => {
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (let i = 1; i < curve.length; i++) {
        const [r0, q0] = curve[i - 1], [r1, q1] = curve[i];
        kit.beam([sx * r0, sy * r0, y + q0], [sx * r1, sy * r1, y + q1], 0.24, 0.2, stone);
      }
      kit.cylinder([0, -h + 0.25], y + 0.2, y + 0.22, 0.01, 0.01, { sides: 6, skin: stone });
      kit.pediment([-1.7, -h - 0.1], [1.7, -h - 0.1], y + 0.05, 1.5, { skin: "cream", out: 0.35, curved: true });
      kit.post([0, 0], y + 8.2, y + 12.5, 0.09, "plain/white");
    });
  });

  // The theatre: a taller hall of brick, on Marion Street a wall of its own with arches.
  const hall = 15.4, g = span(e, c);
  const stage = kit.facade({ ...face, window: "round", storeys: 1, bays: 1 });
  front(kit, e, c, { floors: [low + 1.5, 5, hall - low - 6.5], face, piers: 0.7, out: 0.25, sills: false, string: false, parts: [{ wide: 3.6, up: ["roundpair", "round"], low: { window: "pair" } }, { wide: 4, up: ["roundpair", "round"], low: { ...stage, window: "arch", top: "arch" } }, { wide: 4.6, up: ["roundtriple", "roundpair"], low: { window: "none", bays: 0 } }, { wide: 4, up: ["roundpair", "round"], low: { window: "pair" } }] });
  kit.wall(c, d, hall + 0.9, { ...rear, storeys: 3, bays: 5 });
  kit.wall(d, f, hall + 0.9, { ...rear, storeys: 3, bays: 0 });
  kit.wall(f, e, hall - top + 0.9, { ...rear, bays: 0 }, { from: top });
  kit.flat([f, e, c, d], hall + 0.3, "tarroof/tar");
  kit.cornice([e, c], hall - 0.9, { high: 0.95, out: 0.6, skin: "cream", style: "dentil", closed: false });
  const urns = [0.4, g * 0.24, g * 0.5 - 2.3, g * 0.5 + 2.3, g * 0.76, g - 0.4];
  piers(kit, e, c, urns, hall, hall + 1.5, { wide: 0.6, skin: "plain/buff", cap: stone });
  kit.fine(() => {
    for (const x of urns) kit.lathe(along(e, c, x, -0.2), [[0.12, hall + 1.7], [0.1, hall + 1.95], [0.3, hall + 2.3], [0.27, hall + 2.65], [0.06, hall + 3], [0.02, hall + 3.3]], { sides: 8, skin: stone });
    kit.rail(along(e, c, 0.4), along(e, c, g - 0.4), hall + 0.05, { high: 1.05, pattern: "spindles", skin: "cream" });
    // The arched way in from Marion Street.
    const p = kit.onWall(e, c), x = g * 0.59, r = 1.5, y = 2.7;
    kit.plane([p(x - r, 0.1, 0.05), p(x + r, 0.1, 0.05), ...Array.from({ length: 9 }, (_, i) => p(x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8), 0.05))], "plain/black");
    kit.arch(e, c, { at: x, foot: y, wide: 2 * r, high: r, thick: 0.45, out: 0.25, skin: stone });
    for (const s of [-1, 1]) kit.bar(p, x + s * (r + 0.22) - 0.22, x + s * (r + 0.22) + 0.22, 0, y, 0.25, stone);
    kit.letters("OPERA HOUSE", along(e, c, x - 2, 0.2), along(e, c, x + 2, 0.2), 5, 0.5, { ink: "black", board: "cream" });
  });
  kit.pediment(along(e, c, g / 2 - 2.3, 0.1), along(e, c, g / 2 + 2.3, 0.1), hall + 1.2, 1.9, { skin: "cream", out: 0.5 });
  kit.wall(along(e, c, g / 2 - 2.3), along(e, c, g / 2 + 2.3), 1.3, kit.facade({ ...face, bays: 0 }), { from: hall });
});
