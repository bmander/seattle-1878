import { randomSeries } from "../evening.js";
import { chance } from "../maths.js";
import { barrel, both, bucket, chain, coat, coil, hat, lantern, oilCan, pail, pin, shelf, spanner, spike, stick, tin, wedge } from "../machinery/things.js";
import { nuts } from "../mill/millParts.js";
import { planks } from "../mill/millTools.js";
import { B, BENCH, BIN, BUTTS, CHEST, COILS, HOUSE, KEDGE, PAIL, roofAt, SHELF, STONE, STOVE } from "./driverDeck.js";
import { tackle } from "./driverLeads.js";
// What lies about on the deck: coal, water, tools, lines, and the house over the machinery, where the
// crew hangs its coats. b is what one sees from afar, f what only shows from nearby.
const { cos, PI, sin } = Math;

// Half a ton for the day in a bin of planks, with the shovel standing in it.
export function coal(b, f) {
  const [s0, s1] = BIN.s, [l0, l1] = BIN.l;
  for (let k = 0; k < 2; k++) {
    const z = [0.02 + 0.27 * k, 0.285 + 0.27 * k];
    b.shade = 0.7 + 0.2 * k;
    b.block("oak", [s0, s0 + 0.05], [l0 + 0.05, l1 - 0.05], z, 0.006).block("oak", [s0, s1], [l0, l0 + 0.05], z, 0.006).block("oak", [s0, s1], [l1 - 0.05, l1], z, 0.006);
    // On the side toward the boiler the upper board is out, so that the shovel gets in.
    if (!k) b.block("oak", [s1 - 0.05, s1], [l0 + 0.05, l1 - 0.05], z, 0.006);
  }
  for (const s of [s0 + 0.09, s1 - 0.09]) for (const l of [l0 - 0.045, l1 + 0.045]) b.block("oak", [s - 0.04, s + 0.04], [l - 0.04, l + 0.04], [0, 0.64], 0.008), f.studs("rust", [0.1, 0.22, 0.38, 0.5].map((z) => [s, l > -1.7 ? l + 0.04 : l - 0.04, z]), [0, l > -1.7 ? 1 : -1, 0], 0.01, 0.4);
  b.shade = 1;
  const mid = (l0 + l1) / 2, high = (s, l) => 0.48 + 0.3 * (1 - ((l - mid) / 0.86) ** 2) * (1 - 0.5 * ((s - s0 - 0.5) / 0.5) ** 2) - 0.34 * Math.max(0, (s - s0 - 0.45) / 0.5) ** 1.5;
  b.surface("coal", Array.from({ length: 9 }, (_, i) => Array.from({ length: 13 }, (_, j) => { const s = s0 + 0.05 + (0.89 * i) / 8, l = l0 + 0.05 + (1.72 * j) / 12; return [s, l, high(s, l) - 0.03]; })));
  const random = randomSeries(1878);
  for (let i = 0; i < 520; i++) { const s = s0 + 0.1 + 0.8 * random(), l = l0 + 0.1 + 1.62 * random(); (i % 2 ? f : b).lump("coal", [s, l, high(s, l) + random() * 0.02], 0.022 + 0.06 * random() ** 2, random); }
  for (let i = 0; i < 60; i++) f.lump("coal", [s1 + 0.05 + 0.5 * random() ** 2, mid + 1.1 * (random() - 0.5), 0.014], 0.01 + random() * 0.026, random);
  // A slice bar and a rake for the fire lie along the bin.
  for (const [i, l] of [l1 + 0.1, l1 + 0.16].entries()) f.rod("iron", [s0 + 0.05, l, 0.02], [s1 + 0.42, l + 0.05, 0.02], 0.011, 0.011, 6).box("iron", i ? [s1 + 0.41, s1 + 0.43] : [s1 + 0.42, s1 + 0.58], i ? [l - 0.05, l + 0.15] : [l + 0.02, l + 0.08], [0.008, i ? 0.07 : 0.018]);
}

export function water(b, f) {
  const [first, second] = BUTTS;
  barrel(b, [...first, 0], [...first, 0.95], 0.36, { open: 0.86, tone: 0.8 });
  barrel(b, [...second, 0], [...second, 0.95], 0.36, { tone: 0.7, seed: 3 });
  bucket(b, [...PAIL, 0], { water: 0.7 });
  // A dipper hangs on the rim of the open one, and the other has a tap with a tub under it.
  const [s, l] = first;
  f.turned("tin", [s + 0.4, l - 0.05, 0.72], [s + 0.4, l - 0.05, 0.8], [[0, 0.045], [1, 0.05], [1, 0.046], [0.1, 0.042], [0.1, 0]], 14).pipe("tin", [[s + 0.36, l - 0.05, 0.79], [s + 0.35, l - 0.05, 0.98], [s + 0.31, l - 0.05, 1.0], [s + 0.29, l - 0.05, 0.94]], 0.006, { bend: 0.02, n: 5 });
  f.rod("brass", [second[0] + 0.32, second[1] - 0.1, 0.2], [second[0] + 0.44, second[1] - 0.13, 0.19], 0.014, 0.012, 8).rod("brass", [second[0] + 0.4, second[1] - 0.12, 0.2], [second[0] + 0.4, second[1] - 0.12, 0.26], 0.008, 0.012, 6);
}

// The house over the boiler and the engine, of boards on a light frame, with a low roof. The scows of 1874
// and 1889 both have one, as wide as leaves room to walk past on either side.
const WINDOWS = { "-1": [-3.62, -2.92], 1: [-2.3, -1.6] }, SILL = [1.24, 1.8]; // on the starboard side and to port
export function house(b, f) {
  const { s: [aft, fore], l: wide, eave, ridge, door, mouth, gap } = HOUSE, skin = 0.022, high = 1.95;
  const span = (l, x, y) => (l > 0 ? [x, y] : [-y, -x]), rows = Math.round(eave / 0.19), each = eave / rows;
  // Sills and posts.
  b.shade = 0.75;
  const posts = [aft + 0.05, (aft + fore) / 2 - 1.1, (aft + fore) / 2 + 0.9, fore - 0.05];
  for (const l of both) {
    b.block("fir", [aft, fore], span(l, wide - 0.09, wide - skin), [0, 0.08], 0.006).block("fir", [aft, fore], span(l, wide - 0.08, wide - skin), [eave - 0.1, eave], 0.006);
    for (const s of posts) b.block("fir", [s - 0.045, s + 0.045], span(l, wide - 0.09, wide - skin), [0.08, eave - 0.1], 0.006);
    b.block("fir", [fore - 0.09, fore], span(l, mouth, mouth + 0.09), [0, eave], 0.008);
  }
  // Boards along the sides, one lapped over the next, with a window in each.
  for (const l of both) {
    const [w0, w1] = WINDOWS[l], [z0, z1] = SILL;
    for (let i = 0; i < rows; i++) {
      const z = [i * each + 0.003, (i + 1) * each], cut = z[1] > z0 && z[0] < z1, joint = aft + 1.6 + 2.6 * chance(i, l + 31);
      for (const [k, [p, q]] of (cut ? [[aft, w0], [w1, fore]] : [[aft, joint], [joint + 0.004, fore]]).entries()) {
        b.shade = 0.7 + 0.4 * chance(i, 32 + k + l);
        b.along = "s";
        b.cut("weather", "s", [p, q], [[l * (wide - skin), z[0]], [l * (wide + 0.008), z[0]], [l * (wide - 0.006), z[1]], [l * (wide - skin), z[1]]]);
      }
      b.along = null;
      if (!cut) f.studs("rust", posts.map((s) => [s, l * (wide + 0.004), z[0] + 0.04]), [0, l, 0], 0.008, 0.4);
    }
    // The boards that the window cuts through are made good with a frame, and bars cross in it. There is no glass left.
    b.shade = 1;
    const face = span(l, wide - 0.05, wide + 0.02);
    for (const s of [w0, w1]) b.block("cream", [s - 0.035, s + 0.035], face, [z0 - 0.12, z1 + 0.12], 0.005);
    for (const z of [z0, z1]) b.block("cream", [w0 - 0.07, w1 + 0.07], face, z === z0 ? [z0 - 0.12, z0 + 0.03] : [z1 - 0.03, z1 + 0.12], 0.005);
    for (let i = 1; i < 3; i++) b.box("cream", [w0 + ((w1 - w0) * i) / 3 - 0.01, w0 + ((w1 - w0) * i) / 3 + 0.01], span(l, wide - 0.025, wide - 0.005), SILL);
    b.box("cream", [w0, w1], span(l, wide - 0.025, wide - 0.005), [(z0 + z1) / 2 - 0.01, (z0 + z1) / 2 + 0.01]);
    for (const s of [aft, fore]) b.block("fir", s > 0 ? [fore - 0.02, fore + 0.025] : [aft - 0.025, aft + 0.02], span(l, wide - 0.08, wide + 0.02), [0, eave], 0.005);
  }
  // Astern and before the engine the boards stand on end, up to the slope of the roof.
  const upright = (s, l0, l1, low, k) => {
    const n = Math.max(1, Math.round((l1 - l0) / 0.24));
    for (let i = 0; i < n; i++) {
      const p = l0 + ((l1 - l0) * i) / n + 0.003, q = l0 + ((l1 - l0) * (i + 1)) / n - 0.003, middle = p < 0 && q > 0 ? [[0, ridge]] : [];
      b.shade = 0.7 + 0.45 * chance(i, 60 + k);
      b.along = "z"; b.cut("weather", "s", s, [[p, low], [q, low], [q, roofAt(q)], ...middle, [p, roofAt(p)]]); b.along = null;
    }
  };
  const [d0, d1] = door, back = [aft, aft + skin], front = [fore - skin, fore];
  upright(back, -wide, d0, 0.02, 1); upright(back, d0, d1, high, 2); upright(back, d1, wide, 0.02, 3);
  upright(front, -wide, -mouth, 0.02, 4); upright(front, mouth, wide, 0.02, 5); upright(front, -mouth, mouth, eave - 0.02, 6);
  b.shade = 0.8;
  b.block("fir", [aft + skin, aft + 0.08], [-wide + 0.09, wide - 0.09], [high, high + 0.09], 0.006).block("fir", [fore - 0.1, fore - skin], [-wide + 0.09, wide - 0.09], [eave - 0.12, eave + 0.02], 0.008);
  for (const l of door) b.block("fir", [aft - 0.02, aft + 0.07], [l - 0.035, l + 0.035], [0, high], 0.005);
  // The door of plank is slid aside on its bar.
  const slid = d0 - (d1 - d0) - 0.06;
  for (let i = 0; i < 4; i++) { const w = (d1 - d0) / 4; b.shade = 0.75 + 0.35 * chance(i, 67); b.along = "z"; b.box("board", [aft - 0.055, aft - 0.03], [slid + i * w + 0.003, slid + (i + 1) * w - 0.003], [0.06, high - 0.02]); b.along = null; }
  b.shade = 0.7;
  for (const z of [0.35, 1.5]) b.box("board", [aft - 0.075, aft - 0.055], [slid + 0.03, d0 - 0.09], [z, z + 0.13]);
  b.box("rust", [aft - 0.085, aft - 0.072], [slid - 0.05, d1 + 0.05], [high + 0.03, high + 0.07]);
  for (const l of [slid + 0.15, d0 - 0.2]) b.ring("rust", [aft - 0.08, l, high + 0.05], [1, 0, 0], 0.045, 0.01, 14, 5);

  // The roof: boards down the slope with battens over the joints, on rafters. Round the smoke box a gap is left,
  // with a curb about it, where the heat goes out and the pipes go over.
  const s0 = aft - 0.14, s1 = fore + 0.16, out = wide + 0.13, n = Math.round((s1 - s0) / 0.3), step = (s1 - s0) / n;
  for (const l of both) for (let i = 0; i < n; i++) {
    const p = s0 + i * step, q = p + step, open = q > gap.s[0] + 0.02 && p < gap.s[1] - 0.02, top = open ? gap.l : 0;
    b.shade = 0.75 + 0.4 * chance(i, 70 + l);
    b.along = "l";
    b.cut("grey", "s", [p + 0.002, q - 0.002], [[l * top, roofAt(top)], [l * out, roofAt(out)], [l * out, roofAt(out) + 0.024], [l * top, roofAt(top) + 0.024]]);
    b.shade = 0.7;
    if (i) b.cut("weather", "s", [p - 0.025, p + 0.025], [[l * top, roofAt(top) + 0.024], [l * out, roofAt(out) + 0.024], [l * out, roofAt(out) + 0.04], [l * top, roofAt(top) + 0.04]]);
    if (i % 3 === 1) b.cut("fir", "s", [p - 0.025, p + 0.025], [[l * top, roofAt(top)], [l * (wide - 0.03), roofAt(wide - 0.03)], [l * (wide - 0.03), roofAt(wide - 0.03) - 0.08], [l * top, roofAt(top) - 0.08]]);
    b.along = null;
  }
  b.shade = 0.8;
  for (const l of both) {
    b.block("fir", [s0, s1], span(l, out - 0.01, out + 0.015), [roofAt(out) - 0.05, roofAt(out) + 0.03], 0.004);
    b.block("fir", [gap.s[0] - 0.03, gap.s[1] + 0.03], span(l, gap.l - 0.03, gap.l), [roofAt(gap.l) - 0.06, roofAt(gap.l) + 0.13], 0.005);
    for (const [p, q] of [[s0, gap.s[0]], [gap.s[1], s1]]) b.cut("weather", "s", [p, q], [[0, ridge + 0.05], [l * 0.13, roofAt(0.13) + 0.045], [l * 0.13, roofAt(0.13) + 0.062], [0, ridge + 0.07]]);
  }
  for (const s of gap.s) b.cut("fir", "s", [s - 0.03, s], [[-gap.l, roofAt(gap.l) - 0.06], [gap.l, roofAt(gap.l) - 0.06], [gap.l, roofAt(gap.l) + 0.13], [0, ridge + 0.13], [-gap.l, roofAt(gap.l) + 0.13]]);

  // The stove of the crew, and its thin pipe through the roof.
  const [hs, hl] = STOVE, cover = roofAt(hl);
  b.shade = 0.8;
  b.box("rust", [hs - 0.34, hs + 0.34], [hl - 0.42, hl + 0.42], [0, 0.006]);
  b.block("cast", [hs - 0.2, hs + 0.2], [hl - 0.28, hl + 0.28], [0.2, 0.56], 0.015).block("cast", [hs - 0.23, hs + 0.23], [hl - 0.31, hl + 0.31], [0.56, 0.59], 0.006);
  for (const x of both) for (const y of both) b.rod("cast", [hs + x * 0.17, hl + y * 0.24, 0.2], [hs + x * 0.2, hl + y * 0.27, 0.006], 0.022, 0.014, 7);
  f.block("iron", [hs + 0.2, hs + 0.212], [hl - 0.1, hl + 0.14], [0.27, 0.46], 0.004).ball("brass", [hs + 0.225, hl - 0.06, 0.37], 0.014, 7);
  for (const l of [-0.12, 0.12]) f.ring("iron", [hs + 0.03, hl + l, 0.592], [0, 0, 1], 0.085, 0.005, 18, 5);
  f.turned("tin", [hs + 0.03, hl + 0.12, 0.595], [hs + 0.03, hl + 0.12, 0.76], [[0, 0.095], [0.7, 0.09], [0.75, 0.095], [0.95, 0.03], [1, 0.008]], 18, 1).pipe("tin", [[hs + 0.1, hl + 0.12, 0.65], [hs + 0.17, hl + 0.12, 0.7], [hs + 0.19, hl + 0.12, 0.75]], 0.012, { bend: 0.03, n: 7 });
  b.shade = 0.9;
  b.rod("soot", [hs - 0.1, hl, 0.59], [hs - 0.1, hl, 3.45], 0.062, 0.062, 14);
  b.turned("rust", [hs - 0.1, hl, cover - 0.01], [hs - 0.1, hl, cover + 0.09], [[0, 0.16], [0.5, 0.15], [1, 0.066]], 16, 1);
  b.turned("rust", [hs - 0.1, hl, 3.5], [hs - 0.1, hl, 3.58], [[0, 0.11], [1, 0.01]], 14);
  for (const x of both) b.rod("rust", [hs - 0.1, hl + x * 0.06, 3.42], [hs - 0.1, hl + x * 0.08, 3.51], 0.005, 0.005, 4);

  // To port of the door a bench with a locker under it.
  const in0 = aft + skin, wall = wide - skin, w0 = BENCH[2], w1 = wall - 0.07;
  planks(b, "fir", [in0 + 0.03, in0 + 0.5], [w0, w1], [0.43, 0.46], 0.14, "l");
  b.shade = 0.7;
  planks(b, "board", [in0 + 0.44, in0 + 0.46], [w0, w1], [0.03, 0.43], 0.3, "z");
  // Coats and hats on spikes along the back.
  const rear = (x, y, z) => [in0 + y, x, z], port = (x, y, z) => [x, wall - y, z], star = (x, y, z) => [x, -wall + y, z];
  coat(f, rear, 1.95, 1.72, "soot", 1.6, 0.86, 1); hat(f, rear, 1.6, 1.7, "walnut", 0.8, 0.12);
  coat(f, rear, 1.24, 1.74, "inBlue", 0.6, 0.8, 4); hat(f, rear, 0.88, 1.72, "soot", 1.4, 0.1);
  // The dinner pails, a cup, and what somebody has left on the bench.
  pail(f, [in0 + 0.22, 2.1, 0.46], 0.078, 0.14, 0.4); pail(f, [in0 + 0.26, 1.85, 0.46], 0.07, 0.13, 1.2);
  f.turned("tin", [in0 + 0.24, 1.62, 0.46], [in0 + 0.24, 1.62, 0.54], [[0, 0.036], [1, 0.042], [1, 0.039], [0.1, 0.034], [0.1, 0]], 14);
  // A shelf with oil and tallow by the engine, with a lantern beside it. Over against it hang a line and spanners.
  const [h0, h1] = SHELF.s, hz = SHELF.z;
  shelf(f, port, h0, h1, hz, 0.24);
  oilCan(f, [h0 + 0.2, wall - 0.12, hz], 0.8, -1.2, "brass");
  tin(f, [h1 - 0.26, wall - 0.13, hz], 0.06, 0.19); f.turned("oak", [h1 - 0.1, wall - 0.13, hz], [h1 - 0.1, wall - 0.13, hz + 0.14], [[0, 0.06], [0.5, 0.068], [1, 0.06]], 12, 1);
  lantern(f, port, h1 + 0.35, 1.86);
  for (const [i, long] of [0.42, 0.34, 0.26].entries()) spanner(f, star, 0.9 - 0.16 * i, 1.55, long, 0.02);
  coil(f, "rope", star, 0.2, 1.66, 0.2, 5, 0.011, 0.05, 16, 5); spike(f, star, 0.2, 1.68, 0.16);
  // The long saw for the heads of the piles, and an axe, on the starboard wall before the wood.
  const x0 = -1.15, teeth = [], by = (x, y, z) => star(x, 0.02 + y, z);
  for (let i = 0; i < 44; i++) teeth.push([x0 + i * 0.028, 1.02 - 0.035 * sin((i / 43) * PI)], [x0 + 0.014 + i * 0.028, 1.045 - 0.035 * sin((i / 43) * PI)]);
  f.shade = 1;
  f.cut("blade", "l", [-wall + 0.021, -wall + 0.024], [...teeth, [x0 + 43.5 * 0.028, 1.13], [x0, 1.13]]);
  for (const s of [x0 + 0.02, x0 + 1.2]) f.turned("ash", [s, -wall + 0.024, 1.08], [s, -wall + 0.024, 1.36], [[0, 0.013], [0.4, 0.018], [0.8, 0.016], [1, 0.019]], 10, 1);
  pin(f, by, x0 + 0.3, 1.1, 0.07); pin(f, by, x0 + 0.85, 1.1, 0.07);
  f.rod("ash", [x0 + 0.45, -wall + 0.09, 0.03], [x0 + 0.6, -wall + 0.05, 0.86], 0.017, 0.014, 8);
  f.cut("worn", "l", [-wall + 0.04, -wall + 0.062], [[x0 + 0.52, 0.8], [x0 + 0.66, 0.76], [x0 + 0.73, 0.74], [x0 + 0.75, 0.89], [x0 + 0.67, 0.86], [x0 + 0.52, 0.87]], { bevel: 0.006 });
}

export function tools(b, f) {
  // The chest stands open: a till with small things, and long ones below.
  const [s0, s1] = CHEST.s, [l0, l1] = CHEST.l;
  b.shade = 0.9;
  for (const l of [l0, l1 - 0.025]) b.block("oak", [s0, s1], [l, l + 0.025], [0, 0.42], 0.006);
  for (const s of [s0, s1 - 0.025]) b.block("oak", [s, s + 0.025], [l0 + 0.025, l1 - 0.025], [0, 0.42], 0.006);
  b.box("board", [s0 + 0.02, s1 - 0.02], [l0 + 0.02, l1 - 0.02], [0, 0.03]);
  b.shade = 0.8;
  stick(b, "walnut", [s0 + 0.45, l1 + 0.0, 0.43], [s0 + 0.45, l1 + 0.14, 0.85], 0.96, 0.028, [0, 1, 0]);
  for (const s of [s0 + 0.2, s1 - 0.2]) f.box("rust", [s - 0.025, s + 0.025], [l0 - 0.003, l0], [0.3, 0.42]).rod("rust", [s - 0.04, l1 + 0.004, 0.425], [s + 0.04, l1 + 0.004, 0.425], 0.008, 0.008, 7);
  for (const s of [s0, s1]) f.pipe("rope", [[s, l0 + 0.14, 0.28], [s + (s > s0 ? 0.05 : -0.05), l0 + 0.18, 0.2], [s + (s > s0 ? 0.05 : -0.05), l0 + 0.27, 0.2], [s, l0 + 0.31, 0.28]], 0.01, { bend: 0.04, n: 6 });
  f.shade = 0.9;
  f.box("fir", [s0 + 0.03, s0 + 0.42], [l0 + 0.03, l1 - 0.03], [0.27, 0.285]);
  for (let i = 0; i < 4; i++) f.rod("worn", [s0 + 0.08, l0 + 0.08 + 0.08 * i, 0.3], [s0 + 0.25, l0 + 0.07 + 0.08 * i, 0.3], 0.011, 0.006, 6).turned("ash", [s0 + 0.25, l0 + 0.07 + 0.08 * i, 0.3], [s0 + 0.38, l0 + 0.06 + 0.08 * i, 0.3], [[0, 0.01], [0.3, 0.016], [1, 0.013]], 8, 1);
  for (const [i, l] of [0.09, 0.19, 0.31].entries()) f.rod("ash", [s0 + 0.14, l0 + l, 0.1 + 0.03 * i], [s1 - 0.08, l0 + l - 0.03, 0.16 + 0.03 * i], 0.016, 0.014, 8).block("worn", [s1 - 0.17, s1 - 0.09], [l0 + l - 0.09, l0 + l + 0.05], [0.13 + 0.03 * i, 0.18 + 0.03 * i], 0.008);
  for (let i = 0; i < 26; i++) { const s = s0 + 0.5 + 0.34 * chance(i, 80), l = l0 + 0.08 + 0.28 * chance(i, 81), w = 6.28 * chance(i, 82); f.rod("rust", [s, l, 0.04 + 0.03 * chance(i, 83)], [s + 0.11 * cos(w) * 0.5, l + 0.11 * sin(w), 0.05 + 0.03 * chance(i, 84)], 0.006, 0.005, 5); }

  // The maul that drives the rings leans on the chest.
  b.shade = 0.9;
  b.rod("ash", [s1 + 0.17, l0 + 0.06, 0.12], [s1 + 0.02, l0 + 0.16, 0.92], 0.019, 0.016, 9);
  b.turned("oak", [s1 + 0.16, l0 - 0.08, 0.1], [s1 + 0.18, l0 + 0.2, 0.1], [[0, 0.085], [0.12, 0.095], [0.5, 0.09], [0.88, 0.095], [1, 0.085]], 16, 1);
  for (const k of [0.01, 0.2]) f.turned("rust", [s1 + 0.165, l0 - 0.08 + k, 0.1], [s1 + 0.166, l0 - 0.05 + k, 0.1], [[0, 0.098], [1, 0.098]], 16);

  // Pike poles and a sounding pole with a mark at every foot, on two crutches along the starboard rail.
  for (const s of [1.0, 4.2]) { b.shade = 0.8; b.block("oak", [s - 0.03, s + 0.03], [-B + 0.12, -B + 0.36], [0, 0.07], 0.008); for (const l of [0.14, 0.34]) b.rod("oak", [s, -B + l, 0.06], [s, -B + l + (l > 0.2 ? 0.02 : -0.01), 0.3], 0.016, 0.013, 7); }
  for (const i of [0, 1, 2]) {
    const l = -B + 0.18 + 0.05 * i, z = 0.095 + 0.045 * (i % 2);
    b.shade = 0.85 + 0.15 * i;
    b.rod("ash", [0.1 + 0.1 * i, l, z], [4.9 + 0.12 * i, l, z], 0.024, 0.02, 8);
    if (i < 2) b.turned("iron", [4.86 + 0.12 * i, l, z], [5.14 + 0.12 * i, l, z], [[0, 0.024], [0.3, 0.02], [0.4, 0.012], [1, 0.002]], 8).pipe("iron", [[4.96 + 0.12 * i, l, z], [5.04 + 0.12 * i, l + 0.06, z], [4.99 + 0.12 * i, l + 0.09, z]], 0.007, { bend: 0.02, n: 5 });
    else for (let k = 0; k < 14; k++) f.turned(k % 5 ? "soot" : "red", [0.5 + k * 0.3048, l, z], [0.53 + k * 0.3048, l, z], [[0, 0.0255], [1, 0.0255]], 9);
  }

  // Lines coiled down before the winch, one end of each left out, and a keg of spikes with some wedges.
  for (const [j, [cs, cl, r]] of COILS.entries()) {
    for (let k = 0; k < 5 - j; k++) for (let i = 0; i < 6; i++) {
      const q = r - 0.02 - 0.038 * i - 0.006 * k + 0.02 * chance(i, k + 9 * j), to = k < 4 - j && i ? f : b;
      to.shade = 0.72 + 0.35 * chance(i, 90 + k + j);
      to.ring("rope", [cs + 0.03 * (chance(k, i + j) - 0.5), cl + 0.03 * (chance(i + j, k) - 0.5), 0.02 + 0.036 * k], [0.03 * (chance(i, k) - 0.5), 0.03 * (chance(k, i) - 0.5), 1], q, 0.0185, 26, 5);
    }
    b.shade = 0.9;
    const y = Math.sign(cl), p = (s, l) => [cs + s, cl + y * l, 0.02];
    b.pipe("rope", [[cs - r + 0.04, cl, 0.13], p(-r - 0.1, 0.1), p(-r - 0.15, 0.4), p(0.1, 0.62), p(0.5, 0.45), p(0.55, 0.7)], 0.018, { bend: 0.16, n: 6 });
  }
  const keg = [1.62, -2.5];
  barrel(b, [...keg, 0], [...keg, 0.42], 0.15, { open: 0.8, tone: 0.9, seed: 7 });
  for (let i = 0; i < 16; i++) { const w = 6.28 * chance(i, 95), q = 0.1 * chance(i, 96); f.rod("rust", [keg[0] + q * cos(w), keg[1] + q * sin(w), 0.3], [keg[0] + 1.3 * q * cos(w + 0.3), keg[1] + 1.3 * q * sin(w + 0.3), 0.4 + 0.05 * chance(i, 97)], 0.008, 0.011, 6); }
  for (let i = 0; i < 5; i++) wedge(f, [keg[0] - 0.36 + 0.09 * chance(i, 98), keg[1] - 0.2 + 0.1 * i, 0.002], 0.2, 0.5 + chance(i, 99));
  f.shade = 0.9;

  // A spare anchor with its stock of wood, a chain, and two blocks.
  const [ks, kl] = KEDGE;
  b.shade = 0.9;
  b.rod("rust", [ks - 0.5, kl, 0.12], [ks + 0.46, kl, 0.07], 0.026, 0.034, 10);
  b.pipe("rust", [[ks + 0.2, kl - 0.3, 0.05], [ks + 0.4, kl - 0.18, 0.06], [ks + 0.47, kl, 0.07], [ks + 0.4, kl + 0.18, 0.06], [ks + 0.2, kl + 0.3, 0.05]], 0.03, { bend: 0.14, n: 9 });
  for (const k of both) b.cut("rust", "z", [0.075, 0.095], [[ks + 0.13, kl + k * 0.33], [ks + 0.25, kl + k * 0.2], [ks + 0.3, kl + k * 0.34]], { bevel: 0.004 });
  b.rod("oak", [ks - 0.42, kl - 0.29, 0.04], [ks - 0.42, kl + 0.29, 0.2], 0.036, 0.036, 8).ring("rust", [ks - 0.55, kl, 0.12], [0, 1, 0.3], 0.06, 0.011, 16, 6);
  chain(f, [[ks - 0.6, kl, 0.08], [ks - 0.66, kl + 0.12, 0.02], [ks - 0.5, kl + 0.3, 0.02], [ks - 0.2, kl + 0.24, 0.02], [ks - 0.05, kl + 0.1, 0.02], [ks - 0.25, kl - 0.1, 0.02], [ks + 0.02, kl - 0.2, 0.02]], 0.032);
  tackle(f, [ks + 0.12, kl - 0.48, 0.11], 0.075);

  // The grindstone in its frame, wet from a can that drips on it.
  const [gs, gl] = STONE;
  b.shade = 0.85;
  for (const l of both) for (const s of both) stick(b, "oak", [gs + s * 0.3, gl + l * 0.17, 0], [gs + s * 0.22, gl + l * 0.1, 0.62], 0.06, 0.05, [0, 1, 0]);
  for (const l of both) b.block("oak", [gs - 0.33, gs + 0.33], [gl + l * 0.1 - 0.03, gl + l * 0.1 + 0.03], [0.6, 0.67], 0.008);
  b.turned("stone", [gs, gl - 0.045, 0.7], [gs, gl + 0.045, 0.7], [[0, 0.02], [0, 0.245], [0.1, 0.255], [0.9, 0.253], [1, 0.243], [1, 0.02]], 40);
  b.rod("worn", [gs, gl - 0.16, 0.7], [gs, gl + 0.18, 0.7], 0.012, 0.012, 8).pipe("worn", [[gs, gl - 0.15, 0.7], [gs, gl - 0.19, 0.7], [gs + 0.13, gl - 0.19, 0.78], [gs + 0.13, gl - 0.28, 0.78]], 0.011, { bend: 0.03, n: 7 }).rod("ash", [gs + 0.13, gl - 0.21, 0.78], [gs + 0.13, gl - 0.31, 0.78], 0.017, 0.017, 8);
  nuts(f, both.map((l) => [gs, gl + l * 0.1, 0.725]), [0, 0, 1], 0.014);
  tin(f, [gs + 0.3, gl + 0.1, 0.67], 0.04, 0.12);
}
