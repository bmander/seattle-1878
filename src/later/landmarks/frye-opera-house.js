// Frye's Opera House at Front and Marion Streets, opened in December 1884, burnt on 6 June
// 1889. A business block of three storeys under a mansard toward Front Street, the theatre
// behind it with a way in from Marion Street.
//
// From the maps of 1884 and 1888: the outline, the depth of the two parts, the storeys.
// From two photographs from the wharves, CD and CF: every height of the west front, the
// mansard with a higher part at each end, the square dome with its flat top, the arched
// windows in threes, the sign of the drug store. From a photograph of about 1887 and the
// bird's-eye view of 1884: the pediments, the quoined piers, the arched windows and urns of
// the theatre. frye-opera-house-bare has the walls of the autumn of 1884, as CO shows them
// from the north. Guesses: the south wall behind the front, the back, colours.
import { register } from "./index.js";
import { grow } from "../build.js";
import { along, dormer, front, outline, piers, span } from "./burnt-parts.js";

const low = 7.5, second = 4.65, third = 5.2, top = low + second + third, hall = 19.4;
// The four corners, and those between the front and the theatre.
function corners(plan) {
  const [a, b, c, d] = outline(plan), deep = 17;
  return [a, b, c, d, along(b, c, deep), along(a, d, deep)];
}

register("frye-opera-house-bare", (kit, record, plan) => {
  const [a, b, c, d, e, f] = corners(plan);
  // Bare brick with empty openings. The wall on the north side is stepped to the outline of
  // the roof to come, and at the back it stops at open piers.
  const bare = kit.facade({ on: "brick", paint: "pinkbrick", trim: "brick", window: "none", bays: 0 });
  const open = kit.facade({ on: "brick", paint: "pinkbrick", trim: "brick", window: "none", storeys: 1, bays: 0 });
  for (const [p, q, w] of [[a, b, 15], [b, e, 7]]) {
    kit.wall(p, q, top, bare);
    const n = kit.onWall(p, q), step = span(p, q) / w;
    kit.fine(() => { for (let i = 0; i < w; i++) for (const y of [low + 0.7, low + second + 0.7]) kit.bar(n, (i + 0.5) * step - 0.5, (i + 0.5) * step + 0.5, y, y + 2.7, 0.04, "plain/black", { ends: false }); });
    kit.fine(() => { for (let i = 0; i < w / 3 - 0.5; i++) kit.bar(n, i * 3 * step + 0.6, Math.min(span(p, q) - 0.4, (i + 1) * 3 * step - 0.6), 0.2, 4.2, 0.04, "plain/black", { ends: false }); });
  }
  const x = span(f, a);
  kit.wall(f, a, top + 4, bare);
  kit.wall(along(f, a, x - 6.6), a, 2.1, open, { from: top + 4 });
  kit.wall(e, c, hall, bare); kit.wall(c, d, hall, bare); kit.wall(d, f, hall, bare);
  kit.wall(f, e, hall, bare);
  const deck = [a, b, e, f];
  kit.flat(deck, low + second, "plank"); kit.flat([f, e, c, d], low + second, "plank");
  for (const [p, q] of [[d, f], [e, c]]) piers(kit, p, q, [0.4, 0.22, 0.43, 0.64, 0.85].map((k, i) => i ? k * span(p, q) + 0.8 : k), hall, hall + 2.8, { wide: 0.7, deep: 0.5, skin: "brick/pinkbrick", cap: "plank" });
});

register("frye-opera-house", (kit, record, plan) => {
  const [a, b, c, d, e, f] = corners(plan), floors = [low, second, third], l = span(a, b), stone = "plain/cream";
  const face = kit.facade({ on: "plain", paint: "buff", trim: "cream", window: "lintel", lit: 0.35 });
  const rear = kit.facade({ on: "brick", paint: "brick", trim: "brick", window: "brick", lit: 0.2 });
  const shop = { paint: "maroon", trim: "maroon" }, three = (wide) => ({ wide, up: "lintel", n: 3 });
  const g = span(e, c);
  const west = front(kit, a, b, { floors, face, piers: 0.8, out: 0.22, shop, parts: [three(6), three(6), three(6.6), three(6), three(6)] });
  const south = front(kit, b, e, { floors, face, piers: 0.8, out: 0.22, shop, parts: [{ wide: 5.6, up: "lintel", n: 2, low: "shop" }, { wide: 5.6, up: "lintel", n: 2, low: "blank" }, { wide: 4, up: "lintel", low: "blank" }, { wide: 2.4, up: "none", low: "door" }] });
  kit.wall(f, a, top, { ...rear, storeys: 3, first: low, bays: 4 });
  kit.fine(() => {
    // A pediment on every window, and the painted belt of the druggists.
    for (const [p, q, made, count] of [[a, b, west, () => 3], [b, e, south, (i) => [2, 2, 1, 0][i]]])
      for (let i = 0; i < made.edges.length - 1; i++) for (let j = 0; j < count(i); j++) for (let k = 0; k < 2; k++) {
        const w = made.edges[i + 1] - made.edges[i], x = made.edges[i] + ((j + 0.5) * w) / count(i);
        kit.pediment(along(p, q, x - 0.72), along(p, q, x + 0.72), low + k * second + 2.95, 0.36, { skin: "cream", out: 0.24 });
      }
    const band = (p, q, x0, x1, z, h, t) => kit.letters(t, along(p, q, x0, 0.36), along(p, q, x1, 0.36), z, h, { ink: "cream", board: "black", out: 0.03 });
    band(a, b, l - 6.5, l - 1, low + second - 0.14, 0.42, "PRESCRIPTIONS");
    band(b, e, 1.2, 9, low + second - 0.14, 0.42, "DRUGS & MEDICINES");
  });

  // The cornice and the mansard. The end bays rise two metres above the rest.
  const z = top + 0.35, high = 3.7, ends = 6, slate = "slateroof/slateroof";
  const slope = (ring, from, tall, lean, skip = []) => {
    const up = grow(ring, -lean);
    for (let i = 0; i < 4; i++) if (!skip.includes(i)) kit.plane([[...ring[i], from], [...ring[(i + 1) % 4], from], [...up[(i + 1) % 4], from + tall], [...up[i], from + tall]], slate);
    kit.flat(up, from + tall, "tarroof/tar");
    kit.band(up, from + tall - 0.1, from + tall + 0.2, 0.2, "tinroof/tin");
  };
  kit.cornice([f, a, b, e], top - 0.75, { high: 1.1, out: 0.8, skin: "cream", every: 0.7, closed: false });
  slope([a, b, e, f], z, high, 0.6);
  slope([a, along(a, b, ends), along(f, e, ends), f], z, high + 2.1, 0.7);
  slope([along(a, b, l - ends - 0.6), b, e, along(f, e, l - ends - 0.6)], z, high + 2.1, 0.7);
  const arched = { ...face, window: "roundtriple", on: "slateroof", paint: "slateroof" }, wide = { wide: 3.3, high: 2.7, deep: 1, face: arched, rise: 0.3, back: 0.15 };
  for (const i of [0, 1, 3, 4]) dormer(kit, a, b, (west.edges[i] + west.edges[i + 1]) / 2, z, wide);
  for (const i of [0, 1]) dormer(kit, b, e, (south.edges[i] + south.edges[i + 1]) / 2, z, wide);
  dormer(kit, b, e, (south.edges[2] + south.edges[3]) / 2, z, { ...wide, wide: 2.6, face: { ...arched, window: "roundpair" } });
  piers(kit, a, b, west.edges.map((x) => Math.min(l - 0.5, Math.max(0.5, x))), z - 0.1, z + 3.9, { wide: 0.8, deep: 0.8, skin: "plain/buff", cap: stone });
  piers(kit, b, e, south.edges.slice(1, 4), z - 0.1, z + 3.9, { wide: 0.8, deep: 0.8, skin: "plain/buff", cap: stone });
  // The large sign round the corner, and a flagpole on each end.
  kit.fine(() => {
    const s = (p, q, x0, x1, t) => kit.letters(t, along(p, q, x0, 0.95), along(p, q, x1, 0.95), z + 0.45, 1.05, { ink: "white", board: "black", out: 0.06 });
    s(a, b, l - 6.8, l + 0.9, "DRUGS");
    s(b, e, -0.9, 13.6, "THE SEATTLE PHARMACY");
    for (const x of [ends / 2, l - ends / 2]) kit.post(along(a, b, x, -3), z + high + 2, z + high + 8.5, 0.07, "plain/white");
  });

  // The square dome over the middle of Front Street. The front runs up from the cornice with
  // four arched lights, the two in the middle taller, and the roof curves in to a flat top.
  const base = 7.2, at = along(a, b, l / 2 + 0.2, -base / 2 - 0.05);
  kit.at({ at, turn: 0 }, () => {
    const h = base / 2, ring = [[-h, -h], [h, -h], [h, h], [-h, h]], foot = z + 3.7, k = Math.SQRT2;
    kit.walls(ring, 3.7, () => kit.facade({ on: "slateroof", paint: "slateroof", trim: "cream", bays: 0 }), { from: z });
    const curve = [[h, 0], [h - 0.1, 1.4], [h - 0.5, 3], [h - 1.05, 4.5], [h - 1.65, 5.7], [h - 2.1, 6.3]];
    kit.lathe([0, 0], curve.map(([r, q]) => [r * k, foot + q]), { sides: 4, skin: slate, turn: Math.PI / 4 });
    const cap = [[-1.55, -1.55], [1.55, -1.55], [1.55, 1.55], [-1.55, 1.55]];
    kit.flat(cap, foot + 6.3, "tarroof/tar");
    kit.band(cap, foot + 6.2, foot + 6.5, 0.15, "tinroof/tin");
    kit.fine(() => {
      const p = kit.onWall([-h, -h], [h, -h]);
      for (const [x, wide, tall] of [[0.9, 0.75, 3], [2.95, 0.95, 4], [4.25, 0.95, 4], [6.3, 0.75, 3]]) {
        const r = wide / 2, y = z + 0.3 + tall;
        kit.plane([p(x - r, z + 0.3, 0.1), p(x + r, z + 0.3, 0.1), ...Array.from({ length: 9 }, (_, i) => p(x + r * Math.cos((i * Math.PI) / 8), y + r * Math.sin((i * Math.PI) / 8), 0.1))], "glass/black");
        for (const s of [-1, 1]) kit.bar(p, x + s * r - 0.09, x + s * r + 0.09, z + 0.25, y, 0.16, stone);
        kit.arch([-h, -h], [h, -h], { at: x, foot: y, wide, high: r, thick: 0.15, out: 0.14, skin: stone });
      }
      for (const [x, y] of cap) kit.post([x, y], foot + 6.4, foot + 7.4, 0.06, "plain/cream");
    });
  });

  // The theatre: a taller hall of brick, on Marion Street a wall of its own with arches.
   const stage = kit.facade({ ...face, window: "round", storeys: 1, bays: 1 });
  front(kit, e, c, { floors: [low + 1.5, 5, hall - low - 6.5], face, piers: 0.7, out: 0.25, sills: false, string: false, parts: [{ wide: 3.6, up: ["roundpair", "round"], low: { window: "pair" } }, { wide: 4, up: ["roundpair", "round"], low: { ...stage, window: "arch", top: "arch" } }, { wide: 4.6, up: ["roundtriple", "roundpair"], low: { window: "none", bays: 0 } }, { wide: 4, up: ["roundpair", "round"], low: { window: "pair" } }] });
  kit.wall(c, d, hall + 0.9, { ...rear, storeys: 3, bays: 5 });
  kit.wall(d, f, hall + 0.9, { ...rear, storeys: 3, bays: 0 });
  kit.wall(f, e, hall - top + 0.9, { ...rear, bays: 0 }, { from: top });
  kit.flat([f, e, c, d], hall + 0.3, "tarroof/tar");
  kit.cornice([e, c], hall - 2.6, { high: 0.95, out: 0.6, skin: "cream", style: "dentil", closed: false });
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
