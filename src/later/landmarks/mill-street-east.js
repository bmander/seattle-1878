// The east side of Front Street from Yesler Hall to Columbia Street, as IQ shows it from the roof of the
// Occidental Hotel in about July 1885. Places and widths are those of the map of 1884. The heights, the roofs
// and what is on the south sides are measured in IQ. It sees no front on Front Street but from behind, so the
// shop fronts there are guesses, and so are all colours, the north sides and the backs.
import { register } from "./index.js";
import { span } from "./burnt-parts.js";
import { scene } from "./mill-street.js";

const bare = (kit, paint, on = "clapboard", more = {}) => kit.facade({ on, paint, trim: "white", storeys: 1, bays: 0, window: "none", ...more });
const shops = (kit, a, b, high, paint, trim, bays, door) => kit.wall(a, b, high, kit.facade({ on: "plain", paint, trim, storeys: 1, first: high, bays, ground: "shop", door, window: "none", lit: 0.6 }));

// A window with its frame, sill and cap. `pair` puts a post in the middle, `round` a flat arch with a hood on top.
function light(kit, a, b, x, z0, z1, wide, { pair = false, round = 0, trim = "plain/white", cap = 0.2 } = {}) {
  const p = kit.onWall(a, b), h = wide / 2, m = (z0 + z1) / 2, s = z1 - round;
  const head = round ? Array.from({ length: 9 }, (_, i) => p(x + h * Math.cos((i * Math.PI) / 8), s + round * Math.sin((i * Math.PI) / 8), 0.03)) : [p(x + h, z1, 0.03), p(x - h, z1, 0.03)];
  kit.plane([p(x - h, z0, 0.03), p(x + h, z0, 0.03), ...head], "glass/black");
  for (const q of [-1, 1]) kit.bar(p, x + q * (h + 0.06) - 0.07, x + q * (h + 0.06) + 0.07, z0, s, 0.1, trim);
  if (pair) kit.bar(p, x - 0.07, x + 0.07, z0, z1 - 0.02, 0.09, trim);
  kit.bar(p, x - h, x + h, m - 0.04, m + 0.04, 0.07, trim);
  kit.bar(p, x - h - 0.2, x + h + 0.2, z0 - 0.14, z0, 0.18, trim);
  if (round) kit.arch(a, b, { at: x, foot: s, wide, high: round, thick: 0.24, out: 0.17, skin: trim, sides: 8 });
  else if (cap) kit.bar(p, x - h - 0.2, x + h + 0.2, z1, z1 + cap, 0.2, trim);
}
// Turned posts between two rails.
function balusters(kit, a, b, z, high, trim, every = 0.3) {
  const p = kit.onWall(a, b), l = span(a, b);
  kit.bar(p, 0, l, z, z + 0.1, 0.12, trim);
  kit.bar(p, 0, l, z + high - 0.12, z + high, 0.16, trim);
  for (let x = every / 2; x < l; x += every) kit.bar(p, x - 0.06, x + 0.06, z + 0.1, z + high - 0.12, 0.08, trim);
}

// Yesler Hall with one roof from Front Street to its back wall. In the photographs of 1878 to 1880 two lower
// fronts stand before it. DW has a new front at the street, XA0016: from then on only the part behind it is drawn.
register("mill-street-yesler-hall", (kit, record) => {
  const { at, up } = scene(record), eave = up(-40.1), ridge = up(-37), top = up(-36.9), s = -524.05, n = -515.35, e = -272.2, floor = up(-49.2);
  const side = bare(kit, "weathered"), body = (w) => {
    const [u0, v0] = at(w, s), [u1, v1] = at(e, n);
    kit.wall([u0, v0], [u1, v0], eave, side);
    kit.wall([u1, v0], [u1, v1], eave, bare(kit, "weathered"), { gable: ridge - eave });
    kit.wall([u1, v1], [u0, v1], eave, side);
    kit.wall([u0, v1], [u0, v0], eave, side, { gable: ridge - eave });
    kit.gable([u0, v0, u1, v1], eave, ridge - eave, { along: "u", over: 0.35, ends: [0, 0.3], skin: "roof/shingle", trim: "weathered" });
  };
  kit.during(1850, 1887.1, () => {
    body(-305.9);
    const a = at(-306.1, n), b = at(-306.1, s), l = span(a, b), p = kit.onWall(a, b);
    shops(kit, a, b, floor + 4, "white", "brown", 3, 1);
    kit.wall(a, b, top - floor - 4, bare(kit, "white"), { from: floor + 4 });
    kit.quad([...at(-305.85, s), floor], [...at(-305.85, n), floor], [...at(-305.85, n), top], [...at(-305.85, s), top], "boards/weathered");
    for (const y of [s, n]) kit.quad([...at(-306.1, y), floor], [...at(-305.85, y), floor], [...at(-305.85, y), top], [...at(-306.1, y), top], "plain/white");
    // The cornice is a flat shelf of boards.
    kit.bar(p, -0.1, l + 0.1, top - 0.12, top, 0.95, "plain/white");
    kit.bar(p, 0, l, top - 0.45, top - 0.12, 0.35, "plain/white");
    kit.fine(() => {
      for (let x = 0.3; x < l; x += 1.35) kit.bar(p, x - 0.08, x + 0.08, top - 0.7, top - 0.12, 0.7, "plain/white");
      for (const x of [l * 0.2, l * 0.5, l * 0.8]) light(kit, a, b, x, up(-43.6), up(-41.2), 0.95, { trim: "plain/brown" });
    });
  });
  kit.during(1887.1, 1890, () => body(-296));
  // The lean-to on the south side towards the back, seen in IQ as a low strip of roof.
  const [u0, v0] = at(-295.8, s - 3.4), [u1, v1] = at(e, s);
  kit.wall([u0, v0], [u1, v0], up(-44.6), side, { relief: false });
  kit.wall([u1, v0], [u1, v1], up(-44.6), side, { relief: false });
  kit.wall([u0, v1], [u0, v0], up(-44.6), side, { relief: false });
  kit.quad([u0 - 0.15, v0 - 0.2, up(-44.6)], [u1 + 0.15, v0 - 0.2, up(-44.6)], [u1 + 0.15, v1, up(-43.5)], [u0 - 0.15, v1, up(-43.5)], "roof/shingle");
  kit.chimney(at(-289.4, -521.2), up(-39.2), up(-36.7), { wide: 0.75, deep: 0.75, skin: "brick/brick" });
  kit.fine(() => {
    const a = at(-306.1, s), b = at(e, s);
    for (const x of [-292.6, -287.3, -281, -275.5]) light(kit, a, b, x + 306.1, up(-42.45), up(-40.7), 0.95, { trim: "plain/white" });
    const c = at(e, n), d = at(-306.1, n);
    for (const x of [4, 9.5, 15, 20.5, 26]) light(kit, c, d, x, up(-43.6), up(-41.2), 0.95, { trim: "plain/white" });
  });
});

// Sullivan's Block: a square house of two floors under a hip roof that is cut off by a deck of tin.
register("mill-street-sullivan", (kit, record) => {
  const { at, up } = scene(record), [w, d] = record.size, h = w / 2, k = d / 2, eave = up(-39.05), top = up(-37.7), low = 4.6;
  const side = bare(kit, "weathered"), a = [-h, k], b = [-h, -k], l = d, p = kit.onWall(a, b);
  kit.wall([-h, -k], [h, -k], eave, side);
  kit.wall([h, -k], [h, k], eave, kit.facade({ on: "clapboard", paint: "weathered", trim: "white", storeys: 2, bays: 5, window: "sash" }));
  kit.wall([h, k], [-h, k], eave, side);
  shops(kit, a, b, low, "cream", "brown", 4, 1);
  kit.wall(a, b, top - low, bare(kit, "white"), { from: low });
  kit.hip([-h + 0.2, -k, h, k], eave, 4.5, { over: 0.3, skin: "roof/shingle", trim: "white", deck: 0.378 });
  // The front stands above the eave as a wall of boards with a cornice.
  kit.quad([-h + 0.18, -k, eave - 0.4], [-h + 0.18, k, eave - 0.4], [-h + 0.18, k, top], [-h + 0.18, -k, top], "boards/weathered");
  for (const v of [-k, k]) kit.quad([-h, v, eave - 0.4], [-h + 0.18, v, eave - 0.4], [-h + 0.18, v, top], [-h, v, top], "plain/white");
  kit.bar(p, 0, l, top - 0.1, top + 0.05, 0.6, "plain/white");
  kit.chimney(at(-300.4, -472), up(-38.8), up(-37.2), { wide: 0.6, deep: 0.6, skin: "brick/brick" });
  kit.fine(() => {
    kit.bar(p, 0, l, top - 0.35, top - 0.1, 0.3, "plain/white");
    for (let x = 0.3; x < l; x += 0.9) kit.bar(p, x - 0.07, x + 0.07, top - 0.55, top - 0.1, 0.46, "plain/white");
    for (let i = 0; i < 8; i++) light(kit, a, b, l * (i + 0.5) / 8, up(-43), up(-40.6), 0.95, { trim: "plain/brown" });
    light(kit, [-h, -k], [h, -k], 14.2, up(-42.95), up(-41.65), 0.85, { trim: "plain/white" });
    // A long hatch on the deck.
    const [u, v] = at(-298.7, -466);
    kit.box([u - 1.2, v - 0.35, up(-36.4)], [u + 1.2, v + 0.35, up(-36)], "tinroof/tin");
  });
});

// The brick Clayton Block, plastered or painted white: windows in turn wide and narrow between flat piers, a deep cornice
// and a balustrade between posts. The two upper floors of the south side are measured.
register("mill-street-clayton", (kit, record) => {
  const { at, up } = scene(record), [w, d] = record.size, h = w / 2, k = d / 2, top = up(-32.3), white = "plain/white", low = up(-43);
  const wall = bare(kit, "cream", "plain"), corners = [[-h, -k], [h, -k], [h, k], [-h, k]];
  const sides = [[corners[0], corners[1], [[1.75, 1], [5.2, 0], [8.7, 1], [12.3, 0], [15.75, 1]]], [corners[3], corners[0], [[2.1, 1], [5.7, 0], [9.2, 1], [12.7, 0], [16.3, 1]]]];
  kit.wall(corners[1], corners[2], top, kit.facade({ on: "brick", paint: "brick", trim: "brick", storeys: 3, bays: 4, window: "brick" }));
  kit.wall(corners[2], corners[3], top, kit.facade({ on: "brick", paint: "brick", trim: "brick", storeys: 3, bays: 2, window: "brick" }));
  kit.flat(corners, top - 0.2, "tarroof/tar");
  for (const [a, b, bays] of sides) {
    const l = span(a, b), p = kit.onWall(a, b), front = b[0] < 0;
    if (front) shops(kit, a, b, low, "cream", "brown", 4, 1);
    kit.wall(a, b, top - (front ? low : 0), wall, front ? { from: low } : {});
    kit.bar(p, -0.3, l + 0.3, top - 0.35, top, 0.75, white);
    kit.bar(p, 0, l, top - 0.6, top - 0.35, 0.4, white);
    kit.fine(() => {
      kit.bar(p, 0, l, top - 1.5, top - 0.6, 0.1, "plain/tan");
      kit.bar(p, 0, l, top - 1.65, top - 1.5, 0.2, white);
      for (let x = 0.5; x < l; x += 1.15) kit.bar(p, x - 0.09, x + 0.09, top - 0.75, top - 0.35, 0.6, white);
      kit.bar(p, 0, l, up(-37.9), up(-37.65), 0.28, white);
      kit.bar(p, 0, l, up(-37.5), up(-37.3), 0.2, white);
      kit.bar(p, 0, l, low - 0.15, low + 0.2, 0.3, white);
      for (const x of front ? [0.25, 3.9, 7.4, 10.9, 14.5, l - 0.25] : [0.25, 3.6, 6.6, 10.8, 13.8, l - 0.25]) for (const [z0, z1] of [[low + 0.2, up(-37.9)], [up(-37.3), top - 1.65]]) kit.bar(p, x - 0.2, x + 0.2, z0, z1, 0.12, white);
      for (const [x, pair] of bays) for (const [z0, z1] of [[up(-41.2), up(-38.3)], [up(-36.9), up(-34.1)]]) light(kit, a, b, x, z0, z1, pair ? 1.9 : 1.05, { pair, round: 0.35 });
      if (!front) for (const [x, pair] of bays) light(kit, a, b, x, up(-46.2), up(-44), pair ? 1.9 : 1.05, { pair });
      // The posts of the balustrade, and its thin rail.
      for (const x of front ? [0.4, 4.7, 9.2, 13.7, l - 0.4] : [0.4, 3.1, 7.2, 10.2, 14.2, l - 0.3]) kit.box(p(x - 0.25, top, -0.5), p(x + 0.25, top + 1.5, 0.05), "plain/white");
      kit.rail(p(0, 0, -0.2).slice(0, 2), p(l, 0, -0.2).slice(0, 2), top, { high: 0.85, pattern: "cresting", skin: "iron" });
    });
  }
  // A low roof with four slopes over the east part.
  const [u, v] = at(-295.1, -396);
  kit.pyramid([u, v], 6.6, top - 0.2, 2, { skin: "tinroof/tin", over: 0 });
});

// Three dwellings under one plan, each 0.58 m higher than the one below it: an arched door with a narrow window
// over it, a bay of two floors with a balustrade, a strip of bare brick, and a low roof behind.
register("mill-street-columbia-row", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, k = d / 2, one = w / 3, white = "plain/white";
  const plaster = bare(kit, "cream", "plain"), brick = kit.facade({ on: "brick", paint: "brick", trim: "brick", storeys: 2, bays: 2, window: "brick" });
  for (let i = 0; i < 3; i++) {
    const z = (v) => up(v + 0.88 + (i - 1) * 0.58), u0 = -h + i * one, u1 = u0 + one, bay = [u0 + 1.85, u0 + 5.5], out = 0.7, f = -k + out, top = z(-38);
    const a = [u0, f], b = [u1, f], p = kit.onWall(a, b), c = [bay[0], -k], e = [bay[1], -k], q = kit.onWall(c, e);
    kit.wall(a, [bay[1], f], top, plaster);
    kit.wall([bay[1], f], b, top, bare(kit, "brick", "brick"));
    kit.wall(b, [u1, k], top, bare(kit, "brick", "brick"));
    kit.wall([u1, k], [u0, k], top, brick);
    kit.wall([u0, k], a, top, bare(kit, "brick", "brick"));
    kit.wall(c, e, top, plaster);
    kit.wall(e, [bay[1], f], top, plaster);
    kit.wall([bay[0], f], c, top, plaster);
    kit.flat([[u0, f], [u1, f], [u1, k], [u0, k]], top - 0.05, "tarroof/tar");
    kit.flat([c, e, [bay[1], f], [bay[0], f]], top - 0.05, "tarroof/tar");
    kit.hip([u0 + 0.15, f + 0.3, u1 - 0.6, k], top, 1.9, { over: 0, skin: "roof/shingle", trim: "white" });
    for (const [r, l0, l1] of [[p, -0.05, bay[0] - u0], [p, bay[1] - u0, one], [q, -0.3, bay[1] - bay[0] + 0.3]]) {
      kit.bar(r, l0, l1, top - 0.18, top, 0.42, white);
      kit.bar(r, l0, l1, top - 1, top - 0.85, 0.14, white);
      kit.fine(() => kit.bar(r, l0, l1, top - 0.85, top - 0.18, 0.08, "plain/tan"));
    }
    kit.box([u0, f, top], [bay[0], f + 0.25, top + 0.65], white);
    kit.fine(() => {
      balusters(kit, c, e, top, 0.7, white);
      light(kit, c, e, (bay[1] - bay[0]) / 2, z(-41.4), z(-39.55), 1.9, { pair: true });
      light(kit, c, e, (bay[1] - bay[0]) / 2, z(-44.9), z(-43), 1.9, { pair: true });
      light(kit, a, b, 0.92, z(-41.2), z(-39.6), 0.7);
      // The door stands back under a round arch.
      const m = 0.92, foot = z(-46.8), spring = z(-43.45);
      kit.plane([p(m - 0.72, foot, 0.03), p(m + 0.72, foot, 0.03), ...Array.from({ length: 11 }, (_, j) => p(m + 0.72 * Math.cos((j * Math.PI) / 10), spring + 0.72 * Math.sin((j * Math.PI) / 10), 0.03))], "plain/black");
      kit.arch(a, b, { at: m, foot: spring, wide: 1.44, high: 0.72, thick: 0.24, out: 0.17, skin: white, sides: 10 });
      kit.bar(p, m - 0.42, m + 0.42, foot, foot + 2.2, 0.06, "plain/brown");
      kit.bar(p, 0, bay[0] - u0, z(-42.1), z(-41.95), 0.1, white);
    });
    kit.chimney([u1 - 0.9, f + 3], top, top + 1.9, { wide: 0.7, deep: 0.5, skin: "brick/brick" });
  }
});

// The white house on Cherry Street behind the meat market, with its gable to the street.
register("mill-street-cherry-gable", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, k = d / 2, eave = up(-40.4), ridge = up(-37.7), low = 3.8;
  const side = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 2, bays: 2, window: "sash", ground: "door" });
  shops(kit, [-h, -k], [h, -k], low, "white", "brown", 2, 1);
  kit.wall([-h, -k], [h, -k], eave - low, bare(kit, "white"), { from: low, gable: ridge - eave });
  kit.wall([h, -k], [h, k], eave, bare(kit, "white"));
  kit.wall([h, k], [-h, k], eave, side, { gable: ridge - eave });
  kit.wall([-h, k], [-h, -k], eave, bare(kit, "white"));
  kit.gable([-h, -k, h, k], eave, ridge - eave, { along: "v", over: 0.4, ends: [0.35, 0.3], skin: "roof/shingle", trim: "white" });
  kit.chimney([0.3, 0.6], ridge - 0.5, up(-36.8), { wide: 0.8, deep: 0.6, skin: "plain/white" });
  kit.fine(() => {
    for (const x of [w * 0.22, w * 0.5, w * 0.78]) light(kit, [-h, -k], [h, -k], x, up(-43.4), up(-41.7), 0.95);
    light(kit, [-h, -k], [h, -k], w / 2, up(-41), up(-40.15), 1.05);
  });
});

// The lodging house on Columbia Street from behind: two galleries under a white gable. IQ sees its south end.
register("mill-street-columbia-lodgings", (kit, record) => {
  const { up } = scene(record), [w, d] = record.size, h = w / 2, k = d / 2, eave = up(-36.6), ridge = up(-34.1), deck = up(-40.2), out = 1.8, f = -k + out;
  const dark = bare(kit, "brown"), face = kit.facade({ on: "clapboard", paint: "brown", trim: "white", storeys: 2, bays: 3, window: "sash", ground: "door" });
  kit.wall([-h, f], [h, f], eave, kit.facade({ on: "clapboard", paint: "brown", trim: "white", storeys: 2, bays: 3, window: "sash", ground: "door", first: deck }));
  kit.wall([h, f], [h, k], eave, dark);
  kit.wall([h, k], [-h, k], eave, face, { gable: ridge - eave });
  kit.wall([-h, k], [-h, f], eave, dark);
  kit.gable([-h, -k, h, k], eave, ridge - eave, { along: "v", over: 0.4, ends: [0.3, 0.3], skin: "roof/shingle", trim: "white" });
  kit.plane([[-h, -k, eave], [h, -k, eave], [0, -k, ridge]], "clapboard/white");
  kit.box([-h, -k, up(-37.5)], [h, f, eave], "plain/tan", { under: true });
  kit.box([-h, -k, deck - 0.2], [h, f, deck], "plain/white", { under: true });
  for (const u of [-h + 0.1, -h + w / 3, -h + (2 * w) / 3, h - 0.1]) kit.post([u, -k + 0.1], kit.ground(u, -k), up(-37.5), 0.13, "plain/white");
  kit.rail([-h, -k + 0.1], [h, -k + 0.1], deck, { high: 0.95, skin: "white" });
  for (const u of [-h, h]) kit.rail([u, -k + 0.1], [u, f], deck, { high: 0.95, skin: "white" });
});

// Two shops of 1878 between the hall and the Masonic Hall, in their last summer. IQ sees them from behind and above:
// two false fronts, one roof that falls to the south, and before them a gallery over the walk with a tall flagpole.
register("mill-street-low-store", (kit, record) => {
  const { at, up } = scene(record), f = -306.6, back = -296.4, n = -532.1, m = -537.2, s = -541, side = bare(kit, "weathered"), floor = up(-49.6);
  const roof = (y) => -40.45 + (y - n) * 0.16;
  const [a, b, c, d] = [at(back, s), at(back, n), at(f, n), at(f, s)];
  kit.wall(d, a, up(roof(s)), side);
  kit.quad([...a, floor], [...b, floor], [...b, up(roof(n))], [...a, up(roof(s))], "clapboard/weathered");
  kit.wall(b, c, up(roof(n)), side);
  kit.quad([...at(f - 0.1, s - 0.2), up(roof(s))], [...at(back + 0.2, s - 0.2), up(roof(s))], [...at(back + 0.2, n + 0.15), up(roof(n))], [...at(f - 0.1, n + 0.15), up(roof(n))], "roof/shingle");
  for (const [y1, y0, top] of [[n, m, -39.9], [m, s, -40.6]]) {
    const p = at(f, y1), q = at(f, y0), low = up(-46);
    shops(kit, p, q, low, "white", "brown", 2, 1);
    kit.wall(p, q, up(top) - low, bare(kit, "white"), { from: low });
    kit.quad([...at(f + 0.12, y0), low], [...at(f + 0.12, y1), low], [...at(f + 0.12, y1), up(top)], [...at(f + 0.12, y0), up(top)], "boards/weathered");
    for (const y of [y0, y1]) kit.quad([...at(f, y), low], [...at(f + 0.12, y), low], [...at(f + 0.12, y), up(top)], [...at(f, y), up(top)], "plain/white");
    kit.bar(kit.onWall(p, q), 0, y1 - y0, up(top) - 0.1, up(top) + 0.05, 0.35, "plain/white");
  }
  kit.chimney(at(-302.6, -535), up(-41.3), up(-40.7), { wide: 0.8, deep: 0.6, skin: "brick/brick" });
  kit.chimney(at(-297.2, -534.5), up(-41.3), up(-39.2), { wide: 0.5, deep: 0.5, skin: "brick/brick" });
  kit.fine(() => kit.lathe(at(-301.3, -536), [[0.14, up(-41.3)], [0.14, up(-39.6)], [0.25, up(-39.5)], [0.05, up(-39.1)]], { sides: 7, skin: "tinroof/tin" }));
  const g = up(-41.6), [x0, x1, y0, y1] = [-310.4, -308.7, -537.2, -530.8];
  const p = at(x0, y0), q = at(x1, y1), e = at(f, y1 - 1);
  kit.box([p[0], p[1], g - 0.14], [q[0], q[1], g], "boards/weathered", { under: true });
  kit.box([q[0], e[1], g - 0.14], [e[0], q[1], g], "boards/weathered", { under: true });
  for (const y of [y0, (y0 + y1) / 2, y1]) kit.post(at(x0 + 0.1, y), Math.max(-0.6, kit.ground(...at(x0 + 0.1, y))), g, 0.14, "plain/white");
  for (const [u, v] of [[at(x0, y0), at(x0, y1)], [at(x0, y1), at(x1, y1)], [at(x1, y0), at(x0, y0)]]) kit.rail(u, v, g, { high: 0.95, skin: "white" });
  kit.fine(() => kit.lathe(at(-309.05, -530.7), [[0.11, g], [0.09, g + 5], [0.05, up(-31.4)], [0.12, up(-31.3)], [0.02, up(-31.1)]], { sides: 7, skin: "plain/white" }));
});
