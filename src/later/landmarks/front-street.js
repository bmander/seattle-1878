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
import { along, awning, front, outline, piers, span } from "./burnt-parts.js";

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

// A window under a hood of stone with ears and a keystone, as IQ has them on nos 59 to 61.
function hooded(kit, a, b, x, z0, z1, wide, { stone = "plain/cream", frame = "plain/brown", key = 0.45, blocks = 0 } = {}) {
  const p = kit.onWall(a, b), h = wide / 2, rise = wide * 0.32, s = z1 - rise;
  kit.plane([p(x - h, z0, 0.02), p(x + h, z0, 0.02), ...Array.from({ length: 9 }, (_, i) => p(x + h * Math.cos((i * Math.PI) / 8), s + rise * Math.sin((i * Math.PI) / 8), 0.02))], "glass/black");
  kit.arch(a, b, { at: x, foot: s, wide, high: rise, thick: 0.34, out: 0.22, skin: stone, sides: 8 });
  for (const q of [-1, 1]) {
    const m = x + q * (h + 0.17);
    kit.bar(p, m - 0.24, m + 0.24, s - 0.3, s + 0.02, 0.26, stone);
    for (let k = 1; k <= blocks; k++) kit.bar(p, m - 0.17, m + 0.17, s - 0.3 - 0.95 * k, s - 0.95 * k, 0.12, stone);
    kit.bar(p, x + q * h - 0.05, x + q * h + 0.05, z0, s, 0.06, frame);
  }
  kit.bar(p, x - 0.12, x + 0.12, z1 + 0.05, z1 + 0.34 + key, 0.26, stone);
  kit.bar(p, x - h, x + h, (z0 + s) / 2 - 0.04, (z0 + s) / 2 + 0.04, 0.05, frame);
  kit.bar(p, x - h - 0.2, x + h + 0.2, z0 - 0.16, z0, 0.2, stone);
}

const painted = (kit, paint, on = "plain") => kit.facade({ on, paint, trim: "cream", storeys: 1, bays: 0, window: "none" });
const shopfront = (kit, a, b, low, bays, door, paint = "cream") => kit.wall(a, b, low, kit.facade({ on: "plain", paint, trim: "maroon", storeys: 1, first: low, bays, ground: "shop", door, window: "none", lit: 0.6 }));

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
  // cove. IQ shows no. 60 with four single windows under hoods and a cornice on brackets. Heights from the walk at -48.7.
  LK0011(kit, ring) {
    // IQ shows it in bare brick with hoods and blocks of stone. Heights from the walk, places from the south wall.
    const [a, b] = ring, l = span(a, b), low = 6.1, top = 11.95, p = kit.onWall(a, b), stone = "plain/cream", m = 5.45;
    shopfront(kit, a, b, low, 3, 1);
    kit.wall(a, b, top - low, painted(kit, "brick", "brick"), { from: low, relief: false });
    shell(kit, ring, top, { storeys: 2, low, bays: 3, high: 0.5, paint: "tan", bare: [3], signs: { text: ["THE ARCADE", "W. P. BOYD & CO."] } });
    kit.bar(p, 0, l, top - 0.3, top - 0.12, 0.5, stone);
    kit.bar(p, 0, l, top - 0.12, top + 0.02, 0.62, stone);
    for (const [x0, x1] of [[0.9, m - 2], [m + 2, l]]) {
      const c = along(a, b, x0, 0.5), d = along(a, b, x1, 0.5), e = along(a, b, x1, -1.5), g = along(a, b, x0, -1.5);
      kit.quad([...c, top], [...d, top], [...e, top + 1], [...g, top + 1], "tinroof/tin");
      kit.quad([...e, top - 0.4], [...g, top - 0.4], [...g, top + 1], [...e, top + 1], "boards/weathered");
      kit.fine(() => {
        for (let x = x0 + 0.25; x < x1; x += 0.46) kit.beam([...along(a, b, x, 0.5), top + 0.05], [...along(a, b, x, -1.5), top + 1.05], 0.09, 0.1, "plain/tan");
        kit.rail(along(a, b, x0, -1.5), along(a, b, x1, -1.5), top + 1, { high: 0.65, pattern: "cresting", skin: "iron" });
      });
    }
    // The gable, cut off level at its top, on a pavilion of brick.
    const face = [[m - 2.05, top - 0.3], [m + 2.05, top - 0.3], [m + 2.05, 13.25], [m + 0.42, 14.62], [m - 0.42, 14.62], [m - 2.05, 13.25]];
    kit.plane(face.map(([x, z]) => p(x, z, 0.16)), "brick/brick");
    kit.plane([...face].reverse().map(([x, z]) => p(x, z, -1.7)), "brick/brick");
    for (const s of [-1, 1]) {
      const w = [p(m + s * 2.05, top - 0.3, 0.16), p(m + s * 2.05, top - 0.3, -1.7), p(m + s * 2.05, 13.25, -1.7), p(m + s * 2.05, 13.25, 0.16)];
      kit.quad(...(s > 0 ? w : w.reverse()), "brick/brick");
      const r = [p(m + s * 2.5, 13.1, 0.42), p(m + s * 0.5, 14.78, 0.42), p(m + s * 0.5, 14.78, -1.9), p(m + s * 2.5, 13.1, -1.9)];
      kit.quad(...(s > 0 ? r : r.reverse()), "tinroof/tin");
      kit.fine(() => {
        kit.beam(p(m + s * 2.45, 13.02, 0.3), p(m + s * 0.45, 14.68, 0.3), 0.3, 0.3, stone);
        kit.bar(p, m + s * 2.05 - 0.3, m + s * 2.05 + 0.3, 12.7, 13.1, 0.34, stone);
        kit.bar(p, m + s * 1.05 - 0.27, m + s * 1.05 + 0.27, 10.7, 12.1, 0.26, stone);
      });
    }
    kit.box([...along(a, b, m - 0.5, 0.44), 14.6], [...along(a, b, m + 0.5, -1.9), 14.85], "plain/cream", { under: true });
    kit.box([...along(a, b, 0, 0.45), top - 0.95], [...along(a, b, 0.75, -0.4), top + 0.1], "plain/cream", { under: true });
    kit.fine(() => {
      kit.plane(Array.from({ length: 11 }, (_, i) => p(m + 0.72 * Math.cos((i * Math.PI) / 10), 12 + 0.62 * Math.sin((i * Math.PI) / 10), 0.18)), "plain/black");
      kit.arch(a, b, { at: m, foot: 12, wide: 1.44, high: 0.62, thick: 0.3, out: 0.3, skin: stone, sides: 9 });
      // Blocks of stone in the frieze, small brackets, and the band on which the hoods stand.
      for (let x = 0.5; x < l; x += 0.52) if (Math.abs(x - m) > 1.5) kit.bar(p, x - 0.09, x + 0.09, top - 0.62, top - 0.3, 0.36, stone);
      kit.bar(p, 0, l, 10.88, 11.02, 0.14, stone);
      for (const x of [0.2, 2, 4.35, 6.85, 9.75, l - 0.2]) {
        kit.bar(p, x - 0.2, x + 0.2, low + 0.2, 10.88, 0.1, "brick/brick");
        for (const z of [low + 0.2, 10.55, 11.02]) kit.bar(p, x - 0.24, x + 0.24, z, z + 0.33, 0.16, stone);
      }
      for (const [x, w] of [[0.95, 0.95], [3.15, 1.2], [5.5, 1.05], [8.45, 1.25]]) hooded(kit, a, b, x, 7.15, 10.25, w, { key: 0.3 });
      kit.bar(p, 0, l, low - 0.12, low + 0.12, 0.35, stone);
    });
  },
  LK0012: (kit, ring) => twin(kit, ring),
  // No 61, measured in IQ: four hooded windows to a floor, a deep cove with ribs, and over it a parapet with
  // four piers, iron rails between them and a pediment. Heights from the walk at -48.7.
  LK0013(kit, ring) {
    const [a, b] = ring, l = span(a, b), low = 5.95, top = 16.75, p = kit.onWall(a, b), trim = "plain/white", m = 4.62, bays = [1.54, 3.67, 5.53, 7.66];
    shopfront(kit, a, b, low, 4, 2);
    kit.wall(a, b, top - low, painted(kit, "cream"), { from: low, relief: false });
    shell(kit, ring, 17.4, { low, paint: "tan", bare: [3], high: 0.55 });
    cove(kit, p, 0, l, top - 0.95, top - 0.2, 0.8, "plain/tan", trim, Array.from({ length: 15 }, (_, i) => 0.15 + ((l - 0.3) * i) / 14));
    kit.bar(p, 0, l, top - 0.2, top, 0.95, trim);
    kit.wall(a, b, 17.95 - top, painted(kit, "cream"), { from: top, relief: false });
    kit.bar(p, 0, l, 17.85, 18, 0.12, trim);
    const caps = [0.4, m - 2.2, m + 2.2, l - 0.4];
    piers(kit, a, b, caps, 17.9, 18.95, { wide: 0.62, deep: 0.6, skin: "plain/cream", cap: trim });
    const face = [[m - 2, 17.95], [m + 2, 17.95], [m + 2, 18.95], [m + 0.45, 20.1], [m + 0.45, 20.5], [m - 0.45, 20.5], [m - 0.45, 20.1], [m - 2, 18.95]];
    kit.plane(face.map(([x, z]) => p(x, z, 0.1)), "plain/cream");
    kit.plane([...face].reverse().map(([x, z]) => p(x, z, -0.4)), "plain/cream");
    for (const s of [-1, 1]) {
      const w = [p(m + s * 2, 17.95, 0.1), p(m + s * 2, 17.95, -0.4), p(m + s * 2, 18.95, -0.4), p(m + s * 2, 18.95, 0.1)];
      kit.quad(...(s > 0 ? w : w.reverse()), "plain/cream");
      kit.beam(p(m + s * 2.15, 18.95, -0.12), p(m + s * 0.4, 20.24, -0.12), 0.7, 0.18, trim);
    }
    kit.box([...along(a, b, m - 0.65, 0.3), 20.45], [...along(a, b, m + 0.65, -0.6), 20.65], "plain/cream", { under: true });
    kit.fine(() => {
      for (const x of caps) kit.lathe(along(a, b, x, -0.1), [[0.22, 19.1], [0.08, 19.3], [0.2, 19.55], [0.05, 19.7], [0.02, 20.1]], { sides: 7, skin: trim });
      for (const [x0, x1] of [[0.7, m - 2.55], [m + 2.55, l - 0.7]]) kit.rail(along(a, b, x0), along(a, b, x1), 18, { high: 0.8, pattern: "cresting", skin: "iron" });
      kit.plane(Array.from({ length: 11 }, (_, i) => p(m + 0.7 * Math.cos((i * Math.PI) / 10), 18.95 + 0.6 * Math.sin((i * Math.PI) / 10), 0.12)), "plain/black");
      kit.arch(a, b, { at: m, foot: 18.95, wide: 1.4, high: 0.6, thick: 0.2, out: 0.2, skin: trim, sides: 8 });
      kit.bar(p, m - 1.3, m + 1.3, 18.3, 18.85, 0.14, "plain/tan");
      kit.bar(p, 0, l, 11.1, 11.28, 0.26, trim);
      kit.bar(p, 0, l, 10.85, 10.95, 0.14, trim);
      kit.bar(p, 0, l, 15.42, 15.55, 0.16, trim);
      kit.bar(p, 0, l, low - 0.05, low + 0.3, 0.42, trim);
      for (const x of [0.25, 2.61, 6.6, l - 0.25]) for (const [z0, z1] of [[low + 0.3, 10.85], [11.28, 15.42]]) kit.bar(p, x - 0.22, x + 0.22, z0, z1, 0.14, trim);
      for (const x of bays) for (const [z0, z1] of [[7.1, 9.95], [11.9, 14.6]]) hooded(kit, a, b, x, z0, z1, 1.05, { stone: trim, key: 0.1 });
      kit.letters("HARDWARE", along(a, b, 1.6, 0.18), along(a, b, l - 1.6, 0.18), low - 0.62, 0.45, { ink: "gold", board: "black", out: 0.04 });
    });
  },
  // No 62, the Safe Deposit Building with the Merchants National Bank, measured in IQ: a front of light stone
  // with tall windows under small lights, one, two and one, and a steep gable with crockets. The walk is at -48.7.
  LK0014(kit, ring) {
    const [a, b] = ring, l = span(a, b), low = 6.2, belt = 10.8, top = 15.55, stone = "plain/sandstone", p = kit.onWall(a, b), m = l / 2, light = "plain/cream";
    kit.wall(a, b, top, painted(kit, "cream"), { relief: false });
    shell(kit, ring, top, { low, paint: "pinkbrick" });
    kit.bar(p, 0, l, top - 0.15, top + 0.12, 0.35, stone);
    // The gable with the arch in its foot, between two small towers.
    const h = 2.55, apex = 20.2;
    kit.plane([p(m - h, top, 0.14), p(m + h, top, 0.14), p(m + h, 16.4, 0.14), p(m, apex, 0.14), p(m - h, 16.4, 0.14)], light);
    kit.plane([p(m + h, top, -0.8), p(m - h, top, -0.8), p(m - h, 16.4, -0.8), p(m, apex, -0.8), p(m + h, 16.4, -0.8)], "brick/pinkbrick");
    for (const s of [-1, 1]) {
      const r = [p(m + s * (h + 0.15), 16.3, 0.36), p(m, apex + 0.22, 0.36), p(m, apex + 0.22, -0.95), p(m + s * (h + 0.15), 16.3, -0.95)];
      kit.quad(...(s > 0 ? r : r.reverse()), light);
      kit.fine(() => {
        kit.beam(p(m + s * (h + 0.1), 16.25, 0.24), p(m, apex + 0.1, 0.24), 0.28, 0.32, stone);
        for (let k = 1; k < 6; k++) { const q = k / 6; kit.box(p(m + s * (h + 0.3) * (1 - q) - 0.12, 16.4 + (apex - 16.4) * q, -0.1), p(m + s * (h + 0.3) * (1 - q) + 0.12, 16.72 + (apex - 16.4) * q, 0.24), "plain/sandstone", { under: true }); }
      });
    }
    piers(kit, a, b, [m - h - 0.45, m + h + 0.45], top, 17.7, { wide: 0.75, deep: 0.8, skin: light, cap: stone });
    piers(kit, a, b, [0.4, l - 0.4], top, 16.6, { wide: 0.7, deep: 0.8, skin: light, cap: stone });
    kit.fine(() => {
      const c = ring[2], w = span(b, c);
      // The end of a painted sign along the north wall, in CO and CP. The name cannot be read.
      kit.letters("& CO. CLOTHIERS", along(b, c, w - 14.6, 0.08), along(b, c, w - 0.6, 0.08), top - 0.75, 1.35, { ink: "white", board: "black" });
      kit.lathe(p(m, 0, -0.2).slice(0, 2), [[0.12, apex + 0.1], [0.08, apex + 0.6], [0.34, apex + 0.85], [0.08, apex + 1], [0.2, apex + 1.25], [0.03, apex + 1.7]], { sides: 6, skin: "plain/sandstone" });
      kit.plane(Array.from({ length: 13 }, (_, i) => p(m + 1.15 * Math.cos((i * Math.PI) / 12), 15.85 + 0.95 * Math.sin((i * Math.PI) / 12), 0.16)), "plain/black");
      kit.arch(a, b, { at: m, foot: 15.85, wide: 2.3, high: 0.95, thick: 0.35, out: 0.34, skin: stone, sides: 10 });
      kit.letters("1884", along(a, b, m - 0.7, 0.16), along(a, b, m + 0.7, 0.16), 17.35, 0.5, { ink: "black", board: "cream" });
      kit.letters("MERCHANTS NATIONAL BANK", along(a, b, 0.5, 0.12), along(a, b, l - 0.5, 0.12), belt - 0.02, 0.38, { ink: "black", board: "sandstone", out: 0.28 });
      for (const [z, o] of [[low - 0.12, 0.34], [low + 0.2, 0.2], [belt - 0.2, 0.3], [belt + 0.4, 0.2]]) kit.bar(p, 0, l, z, z + 0.16, o, stone);
      // Each window has a high sash and a small light over a bar of stone.
      for (const x of [1, 3.8, 5.5, l - 1]) for (const [z0, z1] of [[7, 10.3], [11.75, 14.95]]) {
        const w1 = x === 1 || x === l - 1 ? 1.05 : 1.2, k = z1 - 0.95;
        for (const [q, r] of [[z0, k - 0.12], [k + 0.12, z1]]) kit.plane([p(x - w1 / 2, q, 0.02), p(x + w1 / 2, q, 0.02), p(x + w1 / 2, r, 0.02), p(x - w1 / 2, r, 0.02)], "glass/black");
        kit.bar(p, x - w1 / 2, x + w1 / 2, (z0 + k) / 2 - 0.04, (z0 + k) / 2 + 0.04, 0.05, "plain/brown");
        kit.bar(p, x - w1 / 2 - 0.2, x + w1 / 2 + 0.2, z0 - 0.2, z0, 0.2, stone);
        kit.bar(p, x - w1 / 2 - 0.2, x + w1 / 2 + 0.2, z1, z1 + 0.24, 0.24, stone);
        kit.bar(p, x - w1 / 2 - 0.1, x + w1 / 2 + 0.1, k - 0.12, k + 0.12, 0.12, light);
      }
      for (const x of [0.2, 2.1, 4.65, l - 2.1, l - 0.2]) for (const [z0, z1] of [[low + 0.36, belt - 0.2], [belt + 0.56, top - 0.15]]) kit.bar(p, x - 0.18, x + 0.18, z0, z1, 0.18, light);
      // The banking house: a wide arched window between two high narrow doors.
      const hole = (x, half, foot, spring, rise) => {
        kit.plane([p(x - half, foot, 0.03), p(x + half, foot, 0.03), ...Array.from({ length: 9 }, (_, i) => p(x + half * Math.cos((i * Math.PI) / 8), spring + rise * Math.sin((i * Math.PI) / 8), 0.03))], "glass/black");
        kit.arch(a, b, { at: x, foot: spring, wide: 2 * half, high: rise, thick: 0.4, out: 0.24, skin: stone });
      };
      hole(m, 1.5, 1.9, 4.95, 0.55);
      kit.bar(p, m - 0.06, m + 0.06, 1.9, 5.4, 0.1, "plain/maroon");
      kit.bar(p, m - 1.75, m + 1.75, 1.6, 1.9, 0.25, stone);
      kit.bar(p, m - 1.5, m + 1.5, 4.1, 4.25, 0.12, "plain/maroon");
      for (const x of [0.95, l - 0.95]) { hole(x, 0.5, 0.15, 5, 0.25); kit.bar(p, x - 0.42, x + 0.42, 0.15, 2.8, 0.08, "boards/maroon"); }
      kit.letters("BANK", along(a, b, m - 0.75, 0.12), along(a, b, m + 0.75, 0.12), 4.35, 0.42, { ink: "gold", board: "black" });
    });
  },
  // Nos 63 to 66, measured in IQ and DW: both upper floors stand out 1.8 m over the walk in one block, with a
  // window in its side and narrow windows along its front, under a flat roof. The walk is at -48.6.
  LK0015(kit, ring) {
    const [a, b] = ring, l = span(a, b), low = 6.2, belt = 10.5, top = 16.05, p = kit.onWall(a, b), out = 1.75, s0 = 1.2, s1 = 14.9, skin = "plain/cream", trim = "plain/tan";
    shopfront(kit, a, b, low, 5, 2, "tan");
    kit.wall(a, b, top - low, painted(kit, "cream"), { from: low, relief: false });
    shell(kit, ring, top, { low, bays: 4, high: 0.2 });
    kit.bar(p, s0, s1, low, top - 0.5, out, skin, { under: true });
    // The flat roof goes over the wall and the block, with a rim and brackets.
    kit.bar(p, 0, l, top - 0.2, top, 0.45, trim);
    kit.bar(p, s0 - 0.55, s1 + 0.55, top - 0.5, top - 0.2, out + 0.5, skin);
    kit.bar(p, s0 - 0.62, s1 + 0.62, top - 0.2, top, out + 0.62, trim);
    kit.bar(p, s0 - 0.3, s1 + 0.3, belt + 0.45, belt + 0.75, out + 0.35, trim);
    kit.bar(p, s0 - 0.3, s1 + 0.3, low - 0.25, low + 0.1, out + 0.3, trim);
    const q = (x, z, o) => p(x, z, o + out), c = p(s0, 0, 0).slice(0, 2), d = p(s0, 0, out).slice(0, 2), e = p(s1, 0, out).slice(0, 2), g = p(s1, 0, 0).slice(0, 2);
    kit.fine(() => {
      for (const [z0, z1] of [[7.3, 10], [11.5, 14.05]]) {
        for (const x of [3.7, 6.15, 7.2, 8.3, 10, 12.4, 13.45]) tall(kit, q, x, 0.62, z0, z1, trim);
        for (const [u, v] of [[c, d], [e, g]]) tall(kit, kit.onWall(u, v), 0.9, 0.7, z0 - 0.1, z1 - 0.1, trim);
        for (const x of [s0 + 0.15, 4.95, 9.2, 11.2, s1 - 0.15]) kit.bar(q, x - 0.13, x + 0.13, z0 - 0.5, z1 + 0.55, 0.1, trim);
        for (const [u, v] of [[c, d], [e, g]]) { const r = kit.onWall(u, v); for (const x of [0.12, out - 0.12]) kit.bar(r, x - 0.1, x + 0.1, z0 - 0.5, z1 + 0.55, 0.08, trim); }
        kit.bar(q, s0, s1, z1 + 0.55, z1 + 0.72, 0.14, trim);
      }
      for (let x = s0 - 0.2; x < s1 + 0.3; x += 0.62) {
        kit.bar(q, x - 0.08, x + 0.08, top - 0.85, top - 0.5, 0.42, trim);
        kit.bar(q, x - 0.06, x + 0.06, belt + 0.2, belt + 0.45, 0.26, trim);
      }
      kit.bar(q, 4.95, 9.1, 6.75, 7.1, 0.12, "plain/black");
      kit.rail(along(a, b, l - 0.4, -2.6), along(a, b, l - 0.4, 0.6), top + 0.05, { high: 0.9, pattern: "cresting", skin: "iron" });
      kit.letters("INSURANCE", along(a, b, 3, 0.2), along(a, b, 6.6, 0.2), low - 0.85, 0.45, { ink: "cream", board: "black", out: 0.05 });
    });
    // Three chimneys on the north wall.
    piers(kit, along(a, b, l - 0.35, -4), along(a, b, l - 0.35, 1.5), [1.85, 2.9, 4.4], top, top + 2.35, { wide: 0.7, deep: 0.6, skin: "plain/cream", cap: "plain/sandstone" });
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

function twin(kit, ring) {
  const [a, b] = ring, l = span(a, b), low = 6.1, top = 11.85, p = kit.onWall(a, b), trim = "plain/white";
  shopfront(kit, a, b, low, 3, 1);
  kit.wall(a, b, top - low, painted(kit, "cream"), { from: low, relief: false });
  shell(kit, ring, top, { storeys: 2, low, bays: 3, high: 0.7, paint: "tan", signs: { text: ["HARDWARE CO."], ink: "black" } });
  kit.bar(p, 0, l, top - 0.3, top - 0.12, 0.72, trim);
  kit.bar(p, 0, l, top - 0.12, top + 0.05, 0.86, trim);
  slope(kit, a, b, top + 0.05, 0.9, 1.4);
  piers(kit, along(a, b, 0, -1.6), along(a, b, l, -1.6), [2.87, l - 0.8], top + 0.1, top + 1.35, { wide: 1.3, deep: 0.8, skin: "plain/buff", cap: trim });
  kit.fine(() => {
    for (const [x0, x1] of [[0.3, 2.17], [3.57, l - 1.5]]) kit.rail(along(a, b, x0, -1.6), along(a, b, x1, -1.6), top + 0.95, { high: 0.65, pattern: "cresting", skin: "iron" });
    // Large brackets under the cornice, and below them a band with dentils between two rims.
    for (let x = 0.3; x < l; x += (l - 0.6) / 7) {
      kit.bar(p, x - 0.12, x + 0.12, top - 0.62, top - 0.3, 0.6, trim);
      kit.bar(p, x - 0.1, x + 0.1, top - 0.95, top - 0.62, 0.3, trim);
    }
    kit.bar(p, 0, l, top - 1.02, top - 0.94, 0.16, trim);
    for (let x = 0.2; x < l - 0.1; x += 0.3) kit.bar(p, x - 0.07, x + 0.07, top - 1.2, top - 1.02, 0.12, trim);
    kit.bar(p, 0, l, top - 1.34, top - 1.26, 0.14, trim);
    kit.bar(p, 0, l, low - 0.12, low + 0.12, 0.35, trim);
    for (const x of [0.2, l - 0.2]) kit.bar(p, x - 0.2, x + 0.2, low, top - 1.34, 0.12, trim);
    for (const x of [2, 3.9, 5.25, 7.2]) hooded(kit, a, b, x, 7, 9.75, 1.1, { stone: trim, key: 0.15 });
  });
  // In the summer of 1885 a booth of canvas stood here, as IQ shows. It is drawn with the wooden stores.
  kit.during(1885.6, 1890, () => awning(kit, a, b, 0.4, l - 0.4, 3.9, { skin: "tinroof/tin", drop: 0.4, out: 2.8 }));
}

register("front-street", (kit, record, plan) => (HOUSES[record.id] ?? HOUSES.LK0011)(kit, outline(plan)));
