// The show strip of Front Street: the brick row on its west side from the Yesler-Leary
// Building to Columbia Street, built between about 1880 and 1887, burnt on 6 June 1889.
// One model, "front-street", with a pattern for each house, found by the id of the record.
//
// From the maps of 1884 and 1888: widths, depths, storeys and the heights of the walls (40
// to 60 feet). CC, from the coal wharf, has the backs and the side of no. 61 at the heights of
// the map, 40 and 56 feet over the street, and the names painted on the backs of nos 56 to 60.
// From photographs of about 1887 and an engraving: the count and shape of the windows, the
// oriels, gables, cornices, piers and shop fronts. Guesses: the brick below the paint, all
// colours, the back walls.
import { register } from "./index.js";
import { along, awning, front, oriel, outline, piers, rank, span } from "./burnt-parts.js";

// A slope of tin from the cornice up to a deck behind it.
function slope(kit, a, b, z, rise, deep) {
  const l = span(a, b), c = along(a, b, 0, -deep), d = along(a, b, l, -deep);
  kit.quad([...a, z], [...b, z], [...d, z + rise], [...c, z + rise], "tinroof/tin");
  kit.quad([...d, z - 0.6], [...c, z - 0.6], [...c, z + rise], [...d, z + rise], "boards/weathered");
  for (const [p, q] of [[a, c], [b, d]]) kit.plane([[...p, z], [...q, z], [...q, z + rise]], "boards/weathered", { twoSided: true });
}

// A steep gable that stands on the front wall, seen from both sides.
function peak(kit, a, b, x, wide, z, rise, skin, trim, { blind = false, finial = true } = {}) {
  const p = kit.onWall(a, b), h = wide / 2, deep = 0.7;
  kit.plane([p(x - h, z, 0.12), p(x + h, z, 0.12), p(x, z + rise, 0.12)], skin);
  kit.plane([p(x + h, z, -deep), p(x - h, z, -deep), p(x, z + rise, -deep)], skin);
  for (const s of [-1, 1]) {
    const foot = [x + s * (h + 0.12), z - 0.05], q = [foot, [x, z + rise + 0.2]];
    const [c, d] = s < 0 ? q : [q[1], q[0]];
    kit.quad(p(...c, 0.3), p(...d, 0.3), p(...d, -deep - 0.1), p(...c, -deep - 0.1), "tinroof/tin");
    kit.fine(() => kit.beam(p(c[0], c[1] - 0.14, 0.2), p(d[0], d[1] - 0.14, 0.2), 0.26, 0.28, trim));
  }
  kit.fine(() => {
    if (blind) {
      const r = wide * 0.2;
      kit.plane(Array.from({ length: 11 }, (_, i) => p(x + r * Math.cos((i * Math.PI) / 10), z + rise * 0.16 + r * Math.sin((i * Math.PI) / 10), 0.15)), "plain/tan");
      kit.arch(a, b, { at: x, foot: z + rise * 0.16, wide: 2 * r, high: r, thick: 0.3, out: 0.24, skin: trim });
    } else kit.bar(p, x - h * 0.45, x + h * 0.45, z + rise * 0.2, z + rise * 0.28, 0.2, trim);
    if (finial) kit.lathe(p(x, 0, -0.2).slice(0, 2), [[0.16, z + rise], [0.08, z + rise + 0.4], [0.2, z + rise + 0.6], [0.05, z + rise + 0.8], [0.02, z + rise + 1.5]], { sides: 6, skin: trim });
  });
}
const urn = (kit, at, z, skin) => kit.lathe(at, [[0.28, z], [0.12, z + 0.25], [0.3, z + 0.6], [0.2, z + 0.85], [0.03, z + 1.3]], { sides: 8, skin });

// A narrow window as high as its floor, with a flat arch, its frame, bar and sill.
function tall(kit, p, m, wide, z0, z1, trim) {
  const h = wide / 2;
  kit.plane([p(m - h, z0, 0.02), p(m + h, z0, 0.02), p(m + h, z1 - 0.18, 0.02), p(m, z1, 0.02), p(m - h, z1 - 0.18, 0.02)], "glass/black");
  for (const s of [-1, 1]) kit.bar(p, m + s * (h + 0.05) - 0.05, m + s * (h + 0.05) + 0.05, z0, z1 - 0.1, 0.07, trim);
  kit.bar(p, m - h, m + h, (z0 + z1) / 2 - 0.03, (z0 + z1) / 2 + 0.03, 0.05, trim);
  kit.bar(p, m - h - 0.15, m + h + 0.15, z0 - 0.12, z0, 0.14, trim);
  kit.bar(p, m - h - 0.1, m + h + 0.1, z1, z1 + 0.14, 0.12, trim);
}

// A cove that leans out under the edge of the roof, with a rib at each of the places given.
function cove(kit, p, x0, x1, z0, z1, out, skin, trim, ribs) {
  kit.quad(p(x0, z0, 0.1), p(x1, z0, 0.1), p(x1, z1, out), p(x0, z1, out), skin);
  kit.plane([p(x0, z0, 0), p(x0, z0, 0.1), p(x0, z1, out), p(x0, z1, 0)], trim, { twoSided: true });
  kit.plane([p(x1, z0, 0), p(x1, z0, 0.1), p(x1, z1, out), p(x1, z1, 0)], trim, { twoSided: true });
  kit.bar(p, x0, x1, z1, z1 + 0.2, out + 0.1, trim);
  kit.fine(() => { for (const x of ribs) kit.beam(p(x, z0 + 0.05, 0.16), p(x, z1, out + 0.04), 0.12, 0.16, trim); });
}

// Rear and party walls and the roof, the same for all.
function shell(kit, ring, top, { high = 0.6, bays = 3, storeys = 3, low, skip = [], paint = "brick", bare = [], signs }) {
  const rear = kit.facade({ on: "brick", paint, trim: "brick", window: "brick", storeys, first: low, lit: 0.2 });
  for (let i = 1; i < ring.length; i++) if (!skip.includes(i)) {
    const a = ring[i], b = ring[(i + 1) % ring.length], back = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]);
    kit.wall(a, b, top + high, { ...rear, ...(bare.includes(i) ? { paint: "brick" } : {}), bays: back && i === Math.floor(ring.length / 2) ? bays : 0 });
  }
  kit.flat(ring, top + 0.15, "tarroof/tar");
  // The painted back over the water, as CC has it from the coal wharf.
  if (signs) {
    const [a, b] = [ring[2], ring[3]], l = span(a, b), p = kit.onWall(a, b), z = top + high;
    kit.bar(p, 0, l, z - 2.3, z, 0.04, signs.board ?? "plain/cream", { ends: false });
    signs.text.forEach((t, i) => kit.letters(t, along(a, b, 0.3, 0.07), along(a, b, l - 0.3, 0.07), z - (signs.text.length > 1 ? 1.05 + 1.05 * i : 1.5), 0.95, { ink: signs.ink ?? "cream", board: signs.ink ? undefined : "black" }));
  }
}

const HOUSES = {
  // Nos 56 to 58, measured in DW, DY, EC and DU: single windows at both ends and groups of three between them,
  // flat strips up to a cove with ribs, a tin slope with chimney-like piers. Heights from the walk at -48.95.
  LK0010(kit, ring) {
    const [a, b] = ring, l = span(a, b), low = 5.95, top = 11.05, p = kit.onWall(a, b);
    const n = [1, 3, 3, 3, 1], wide = n.map((k) => (k > 1 ? (l - 4.8) / 3 : 2.4)), edges = [0];
    for (const w of wide) edges.push(edges[edges.length - 1] + w);
    const shop = kit.facade({ on: "plain", paint: "cream", trim: "maroon", storeys: 1, first: low, bays: 7, ground: "shop", door: 3, window: "none", lit: 0.6 });
    kit.wall(a, b, low, shop);
    kit.wall(a, b, top - low, kit.facade({ on: "plain", paint: "buff", trim: "cream", storeys: 1, bays: 0, window: "none" }), { from: low, relief: false });
    shell(kit, ring, top, { storeys: 2, low, bays: 0, high: 1, paint: "tan", signs: { text: ["DRUGS", "A. B. STEWART & CO."] } });
    cove(kit, p, 0, l, top - 1.35, top - 0.15, 0.7, "plain/tan", "plain/cream", edges.map((x) => Math.min(l - 0.2, Math.max(0.2, x))));
    slope(kit, a, b, top + 0.05, 1.25, 1.7);
    piers(kit, a, b, [1.3, edges[1] + 2.75, edges[2], edges[3], l - 1.3], top + 0.3, top + 2.4, { wide: 0.7, deep: 0.65, skin: "plain/buff", cap: "plain/cream" });
    kit.fine(() => {
      kit.bar(p, 0, l, low - 0.12, low + 0.1, 0.35, "plain/cream");
      for (const x of edges) {
        const m = Math.min(l - 0.2, Math.max(0.2, x));
        kit.bar(p, m - 0.2, m + 0.2, low, top - 0.95, 0.12, "plain/cream");
      }
      n.forEach((k, i) => {
        for (let q = 0; q < k; q++) tall(kit, p, (edges[i] + edges[i + 1]) / 2 + (q - (k - 1) / 2) * 1.45, 0.72, low + 0.42, top - 1.62, "plain/cream");
      });
    });
  },
  // Nos 59 and 60, a pair of one height, measured in DW and DY: no. 59 has a small gable in the middle of its
  // cove, no. 60 a cove without a break over three groups of windows. Heights from the walk at -48.7.
  LK0011: (kit, ring) => twin(kit, ring, true),
  LK0012: (kit, ring) => twin(kit, ring, false),
  // No 61: windows one, two, one, a pediment with finials.
  LK0013(kit, ring) {
    const [a, b] = ring, l = span(a, b), low = 5.4, each = 5.55, top = low + 2 * each + 0.6;
    const face = kit.facade({ on: "plain", paint: "tan", trim: "cream", window: "round", lit: 0.35 });
    const { edges } = front(kit, a, b, { floors: [low, each, each + 0.6], face, piers: 0.55, parts: [{ wide: 2.4, up: ["brick", "round"] }, { wide: 4, up: ["brickpair", "roundpair"] }, { wide: 2.4, up: ["brick", "round"] }], shop: { paint: "tan", trim: "black" } });
    // IQ has the south wall in bare brick, the cornice below the plain edge of the wall, and the pediment on it.
    shell(kit, ring, top, { low, paint: "tan", bare: [3] });
    kit.cornice([a, b], top - 0.95, { high: 0.9, out: 0.95, skin: "cream", every: 0.65, closed: false });
    kit.parapet(ring, top + 0.2, 0.9, "plain/tan", { cap: "cream" });
    peak(kit, a, b, l / 2, 4.2, top + 1.1, 1.3, "plain/tan", "plain/cream");
    kit.fine(() => { for (const x of [0.5, edges[1], edges[2], l - 0.5]) urn(kit, along(a, b, x, 0.1), top + 1.1, "plain/cream"); });
    kit.fine(() => kit.letters("HARDWARE", along(a, b, 1.6, 0.18), along(a, b, l - 1.6, 0.18), low - 0.55, 0.45, { ink: "gold", board: "black", out: 0.04 }));
  },
  // No 62, the Safe Deposit Building with the Merchants National Bank.
  LK0014(kit, ring) {
    const [a, b] = ring, l = span(a, b), low = 5.4, each = 4.8, top = low + 2 * each + 0.8, stone = "plain/sandstone";
    const face = kit.facade({ on: "brick", paint: "pinkbrick", trim: "sandstone", window: "lintel", lit: 0.35 });
    const { edges } = front(kit, a, b, { floors: [low, each, each + 0.8], face, piers: 0.75, out: 0.28, parts: [{ wide: 2.3, up: ["lintel", "brick"], low: "blank" }, { wide: 4.4, up: ["lintelpair", "brickpair"], low: "blank" }, { wide: 2.3, up: ["lintel", "brick"], low: "blank" }] });
    shell(kit, ring, top, { low, paint: "pinkbrick" });
    kit.cornice([a, b], top - 0.55, { high: 1.05, out: 0.6, skin: "sandstone", every: 0.55, closed: false, style: "corbel" });
    kit.parapet(ring, top + 0.2, 0.7, "brick/pinkbrick", { cap: "sandstone" });
    peak(kit, a, b, l / 2, 4.7, top + 0.75, 4.1, "brick/pinkbrick", stone, { blind: true });
    piers(kit, a, b, [0.45, edges[1], edges[2], l - 0.45], top + 0.4, top + 2.3, { wide: 0.7, skin: "brick/pinkbrick", cap: stone });
    // The end of a painted sign along the north wall, in CO and CP. The name cannot be read.
    kit.fine(() => {
      const c = ring[2], w = span(b, c);
      kit.letters("& CO. CLOTHIERS", along(b, c, w - 14.6, 0.08), along(b, c, w - 0.6, 0.08), top - 0.75, 1.35, { ink: "white", board: "black" });
    });
    // The banking house: a wide arched window between two arched doors.
    kit.fine(() => {
      const p = kit.onWall(a, b);
      const hole = (x, half, foot, spring, skin) => {
        kit.plane([p(x - half, foot, 0.05), p(x + half, foot, 0.05), ...Array.from({ length: 9 }, (_, i) => p(x + half * Math.cos((i * Math.PI) / 8), spring + half * 0.45 * Math.sin((i * Math.PI) / 8), 0.05))], skin);
        kit.arch(a, b, { at: x, foot: spring, wide: 2 * half, high: half * 0.45, thick: 0.45, out: 0.24, skin: stone });
      };
      const [m1, m, m2] = [0, 1, 2].map((i) => (edges[i] + edges[i + 1]) / 2);
      hole(m, 1.45, 1.1, 3.35, "glass/black");
      kit.bar(p, m - 0.05, m + 0.05, 1.1, 3.9, 0.1, "plain/maroon");
      kit.bar(p, m - 1.6, m + 1.6, 0.85, 1.1, 0.25, stone);
      kit.bar(p, m - 1.45, m + 1.45, 3.15, 3.3, 0.12, "plain/maroon");
      kit.letters("BANK", along(a, b, m - 0.75, 0.12), along(a, b, m + 0.75, 0.12), 3.32, 0.42, { ink: "gold", board: "black" });
      for (const x of [m1, m2]) {
        hole(x, 0.72, 0.1, 3.3, "plain/black");
        kit.bar(p, x - 0.55, x + 0.55, 0.12, 2.5, 0.09, "boards/maroon");
      }
      kit.letters("MERCHANTS NATIONAL BANK", along(a, b, 0.9, 0.3), along(a, b, l - 0.9, 0.3), top - 1.2, 0.42, { ink: "black", board: "sandstone", out: 0.05 });
      kit.letters("1884", along(a, b, l / 2 - 0.6, 0.16), along(a, b, l / 2 + 0.6, 0.16), top + 0.85, 0.42, { ink: "black", board: "sandstone" });
    });
  },
  // Nos 63 to 66: two bay windows on both sides of three lights under a gable.
  LK0015(kit, ring) {
    const [a, b] = ring, l = span(a, b), low = 5, each = 4.6, top = low + 2 * each;
    const face = kit.facade({ on: "plain", paint: "cream", trim: "tan", window: "round", lit: 0.35 });
    front(kit, a, b, { floors: [low, each, each], face, piers: 0.35, parts: [{ wide: 5.6, up: "none" }, { wide: 4.4, up: "roundtriple" }, { wide: 5.6, up: "none" }], shop: { paint: "tan", trim: "black" } });
    shell(kit, ring, top, { low, bays: 4 });
    kit.cornice([a, b], top - 0.3, { high: 1.2, out: 0.7, skin: "tan", every: 0.6, closed: false });
    for (const x of [l * 0.18, l * 0.82]) oriel(kit, a, b, { at: x, wide: 5.4, out: 1.25, slant: 1.3, window: "roundpair", from: low + 0.15, floors: [each - 0.15, each], face, mid: 1, side: 1, high: 1.3, brow: 0.75 });
    peak(kit, a, b, l / 2, 4, top + 0.85, 2, "plain/cream", "plain/tan");
    kit.fine(() => {
      kit.rail(along(a, b, 0, -0.4), along(a, b, l, -0.4), top + 0.9, { high: 0.7, pattern: "cresting", skin: "iron" });
      kit.letters("INSURANCE", along(a, b, l / 2 - 1.9, 0.22), along(a, b, l / 2 + 1.9, 0.22), low - 0.1, 0.5, { ink: "cream", board: "black", out: 0.05 });
    });
    awning(kit, a, b, l * 0.36, l * 0.98, 4.1);
  },
  // The Union Block: four stores, segment arches with keystones, an eagle over the middle.
  LK0016(kit, ring) {
    const [a, b] = ring, l = span(a, b), low = 5.1, each = 4.8, top = low + 2 * each + 0.4;
    const face = kit.facade({ on: "plain", paint: "cream", trim: "buff", window: "brick", lit: 0.35 });
    const four = { wide: 5.9, up: ["brickpair", "roundpair"], n: 2 };
    const { edges } = front(kit, a, b, { floors: [low, each, each + 0.4], face, piers: 0.45, parts: [four, four, { wide: 2.5, up: ["lintel", "round"], low: "door" }, four, four], shop: { paint: "cream", trim: "maroon" } });
    shell(kit, ring, top, { low, bays: 5 });
    kit.cornice([a, b], top - 0.6, { high: 1.3, out: 0.85, skin: "cream", every: 0.6, closed: false });
    slope(kit, a, b, top + 0.7, 1.35, 1.6);
    kit.fine(() => kit.rail(along(a, b, 0, -1.6), along(a, b, l, -1.6), top + 2.05, { high: 0.5, pattern: "cresting", skin: "iron" }));
    const m = l / 2;
    kit.box([...along(a, b, m - 1.5, 0.3), top - 0.5], [...along(a, b, m + 1.5, -1.2), top + 2.1], "plain/cream");
    kit.pediment(along(a, b, m - 1.75, 0.1), along(a, b, m + 1.75, 0.1), top + 2.05, 1.25, { skin: "cream", out: 0.5 });
    piers(kit, a, b, [0.5, edges[1], edges[4], l - 0.5], top + 0.6, top + 2.5, { skin: "plain/cream", cap: "plain/buff" });
    kit.fine(() => {
      const p = kit.onWall(a, b);
      kit.arch(a, b, { at: m, foot: top + 0.15, wide: 1.7, high: 0.85, thick: 0.3, out: 0.55, skin: "plain/buff" });
      kit.letters("UNION BLOCK", along(a, b, m - 1.35, 0.34), along(a, b, m + 1.35, 0.34), top + 1.35, 0.34, { ink: "black", board: "cream", out: 0.03 });
      // The eagle, wings spread.
      const z = top + 3.35, w = (s) => [p(m + s * 0.1, z + 0.45, 0.1), p(m + s * 1.05, z + 0.95, 0.05), p(m + s * 0.8, z + 0.35, 0.05), p(m + s * 0.15, z + 0.12, 0.1)];
      kit.lathe(p(m, 0, 0.05).slice(0, 2), [[0.06, z - 0.05], [0.2, z + 0.25], [0.17, z + 0.6], [0.08, z + 0.72], [0.1, z + 0.85], [0.02, z + 0.98]], { sides: 7, skin: "plain/gold" });
      for (const s of [-1, 1]) for (const q of [w(s), w(s).reverse()]) kit.plane(q, "plain/gold");
      // Keystones over the windows of both floors.
      for (const k of [0, 1, 3, 4]) for (let j = 0; j < 4; j++) {
        const x = edges[k] + ((j + 0.5) * (edges[k + 1] - edges[k])) / 4;
        kit.bar(p, x - 0.07, x + 0.07, low + 2.72, low + 3.2, 0.14, "plain/buff");
      }
    });
    kit.post(along(a, b, l - 1.2, -3), top, top + 9.5, 0.12, "plain/white");
  },
  // Toklas & Singerman, dry goods: brick piers, belts of stone, gables, 1887.
  LK0017(kit, ring) {
    const [a, b, c, d] = ring, l = span(a, b), side = span(b, c), low = 5.4, each = 5, top = low + 2 * each + 0.8, stone = "plain/sandstone";
    const face = kit.facade({ on: "brick", paint: "darkbrick", trim: "sandstone", window: "lintel", lit: 0.35 });
    const part = { wide: 6, up: ["lintelpair", "roundpair"], n: 1 }, mid = { wide: 6, up: "triple", n: 1 };
    const { edges } = front(kit, a, b, { floors: [low, each, each + 0.8], face, piers: 0.95, out: 0.34, pier: "brick/darkbrick", parts: [part, mid, mid, part], shop: { paint: "bottle", trim: "bottle" } });
    const no = { low: "blank", up: "none" }, w = { low: { window: "brick" }, up: "lintelpair" };
    const n = front(kit, b, c, { floors: [low, each, each + 0.8], face, piers: 0.8, out: 0.24, pier: "brick/darkbrick", parts: [{ wide: 5, up: ["lintelpair", "roundpair"], low: "shop" }, { wide: 5, ...w }, { wide: 3, up: "slit", low: "blank" }, { wide: 5, ...w }, { wide: 5, ...no }, { wide: 5, ...w }, { wide: 5, ...w }], shop: { paint: "bottle", trim: "bottle" } });
    shell(kit, ring, top, { low, bays: 6, skip: [1], high: 0.9, paint: "darkbrick" });
    kit.cornice([a, b, c], top - 0.7, { high: 1.1, out: 0.55, skin: "sandstone", every: 0.55, style: "corbel", closed: false });
    kit.parapet(ring, top + 0.3, 0.9, "brick/darkbrick", { cap: "sandstone" });
    const caps = edges.map((x) => Math.min(l - 0.6, Math.max(0.6, x)));
    piers(kit, a, b, caps, top - 0.2, top + 2.5, { wide: 1.05, deep: 0.95, skin: "brick/darkbrick", cap: stone });
    piers(kit, b, c, [n.edges[1], side - 0.6], top - 0.2, top + 2.3, { wide: 0.95, deep: 0.9, skin: "brick/darkbrick", cap: stone });
    peak(kit, a, b, l / 2, 5.2, top + 1, 3.6, "brick/darkbrick", stone, { blind: true });
    for (const i of [0, 3]) {
      const m = (edges[i] + edges[i + 1]) / 2;
      kit.pediment(along(a, b, m - 1.7), along(a, b, m + 1.7), top + 0.95, 1.25, { skin: "sandstone", out: 0.35, curved: true });
    }
    kit.fine(() => {
      const p = kit.onWall(a, b);
      // Belts of stone at the heads of the windows, and iron columns before the shops.
      for (const z of [low + 1.05, low + 3.7, low + each + 1.05, low + each + 3.9]) for (const x of caps) kit.bar(p, x - 0.53, x + 0.53, z, z + 0.22, 0.42, stone);
      for (let i = 0; i < 4; i++) for (const s of [0.34, 0.66]) {
        const x = edges[i] + s * (edges[i + 1] - edges[i]);
        kit.cylinder(p(x, 0, 0.12).slice(0, 2), 0, low - 0.7, 0.1, 0.09, { sides: 8, skin: "castiron/bottle", cap: false });
      }
      kit.letters("TOKLAS & SINGERMAN", along(a, b, 4, 0.48), along(a, b, l - 4, 0.48), low - 0.62, 0.62, { ink: "gold", board: "black", out: 0.05 });
      kit.letters("1887", along(a, b, l / 2 - 0.75, 0.16), along(a, b, l / 2 + 0.75, 0.16), top + 1.1, 0.5, { ink: "black", board: "sandstone" });
    });
  },
};

function twin(kit, ring, south) {
  const [a, b] = ring, l = span(a, b), low = 6.1, top = 11.85, p = kit.onWall(a, b), trim = "plain/cream", paint = south ? "tan" : "buff";
  kit.wall(a, b, low, kit.facade({ on: "plain", paint: "cream", trim: "maroon", storeys: 1, first: low, bays: 3, ground: "shop", door: 1, window: "none", lit: 0.6 }));
  kit.wall(a, b, top - low, kit.facade({ on: "plain", paint, trim: "cream", storeys: 1, bays: 0, window: "none" }), { from: low, relief: false });
  shell(kit, ring, top, { storeys: 2, low, bays: 3, high: 0.7, paint: "tan", bare: south ? [3] : [], signs: south ? { text: ["THE ARCADE", "W. P. BOYD & CO."] } : { text: ["HARDWARE CO."], ink: "black" } });
  const part = l / 3, groups = [0.5, 1.5, 2.5].map((k) => k * part), strips = [0.2, part, 2 * part, l - 0.2];
  if (south) {
    const m = l * 0.5, h = 1.55;
    cove(kit, p, 0, m - h, top - 1.05, top - 0.1, 0.72, "plain/tan", trim, [0.2, part * 0.7]);
    cove(kit, p, m + h, l, top - 1.05, top - 0.1, 0.72, "plain/tan", trim, [2.3 * part, l - 0.2]);
    kit.box([...along(a, b, m - h, 0.3), top - 1.1], [...along(a, b, m + h, -0.5), top + 0.4], "plain/buff");
    peak(kit, a, b, m, 2 * h, top + 0.35, 2.25, "plain/buff", trim, { blind: true, finial: false });
  } else cove(kit, p, 0, l, top - 1.05, top - 0.1, 0.72, "plain/tan", trim, strips);
  slope(kit, a, b, top + 0.1, 0.9, 1.4);
  piers(kit, a, b, south ? [0.5, l - 0.5] : [l * 0.36, l - 0.5], top + 0.3, top + 1.9, { wide: 0.65, skin: "plain/buff", cap: trim });
  kit.fine(() => {
    kit.bar(p, 0, l, low - 0.12, low + 0.12, 0.35, trim);
    for (const x of strips) kit.bar(p, x - 0.2, x + 0.2, low, top - 1, 0.12, trim);
    for (const g of groups) for (const q of south ? [-0.6, 0.6] : [-0.95, 0, 0.95]) tall(kit, p, g + q, south ? 0.8 : 0.62, low + 0.4, top - 2.1, trim);
  });
  if (!south) awning(kit, a, b, 0.4, l - 0.4, 3.9, { skin: "tinroof/tin", drop: 0.4, out: 2.8 });
}

register("front-street", (kit, record, plan) => (HOUSES[record.id] ?? HOUSES.LK0011)(kit, outline(plan)));
