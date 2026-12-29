import { randomSeries } from "../evening.js";
import { chance } from "../maths.js";
import { barrel, both, bucket, chain, coat, coil, hat, lantern, oilCan, pail, pin, shelf, spanner, spike, stick, tin, wad, wedge } from "../machinery/things.js";
import { nuts } from "../mill/millParts.js";
import { planks } from "../mill/millTools.js";
import { B, BIN, BUTTS, CHEST, COIL, HUT, KEDGE, PAIL, STONE } from "./driverDeck.js";
import { tackle } from "./driverLeads.js";
// What lies about on the deck: coal, water, tools, lines, and the shelter where the crew hangs
// its coats. b is what one sees from afar, f what only shows from nearby.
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
  // The shovel, its blade under the coal, and its grip at the height of a hand.
  b.shade = 1;
  const foot = [s1 - 0.28, mid + 0.42, 0.44], grip = [s1 + 0.28, mid + 0.62, 1.12];
  b.rod("ash", foot, grip, 0.018, 0.016, 9).rod("ash", [grip[0], grip[1] - 0.065, grip[2] + 0.02], [grip[0], grip[1] + 0.065, grip[2] + 0.02], 0.016, 0.016, 8);
  stick(b, "worn", [foot[0] + 0.06, foot[1] + 0.02, foot[2] + 0.08], [foot[0] - 0.24, foot[1] - 0.09, foot[2] - 0.02], 0.24, 0.006, [0, 0, 1]);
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

// Three walls and a roof at the stern, open toward the bow.
export function hut(b, f) {
  const [s0, s1] = HUT.s, [l0, l1] = HUT.l, [z0, z1] = HUT.high, roof = (s) => z0 + ((z1 - z0) * (s - s0)) / (s1 - s0);
  b.shade = 0.85;
  for (const l of [l0 + 0.035, l1 - 0.035]) for (const s of [s0 + 0.05, s1 - 0.05]) b.block("fir", [s - 0.045, s + 0.045], [l - 0.035, l + 0.035], [0, roof(s)], 0.008);
  // Boards on end, with battens over the joints outside.
  for (const [wall, l] of [[0, l0], [1, l1]]) for (let i = 0; i < 6; i++) {
    const w = (s1 - s0) / 6, a = s0 + i * w + 0.003, c = s0 + (i + 1) * w - 0.003;
    b.shade = 0.7 + 0.45 * chance(i, 60 + wall);
    b.along = "z"; b.cut("weather", "l", [l - 0.011, l + 0.011], [[a, 0.02], [c, 0.02], [c, roof(c)], [a, roof(a)]]); b.along = null;
    if (i) b.box("weather", [a - 0.02, a + 0.02], wall ? [l + 0.011, l + 0.024] : [l - 0.024, l - 0.011], [0.02, roof(a)]);
  }
  for (let i = 0; i < 7; i++) { const w = (l1 - l0) / 7; b.shade = 0.7 + 0.45 * chance(i, 62); b.along = "z"; b.box("weather", [s0 - 0.011, s0 + 0.011], [l0 + i * w + 0.003, l0 + (i + 1) * w - 0.003], [0.02, z0]); b.along = null; }
  b.shade = 0.8;
  b.block("fir", [s1 - 0.09, s1 - 0.01], [l0 - 0.02, l1 + 0.02], [z1 - 0.1, z1], 0.008).block("fir", [s0 + 0.01, s0 + 0.09], [l0 - 0.02, l1 + 0.02], [z0 - 0.09, z0], 0.008);
  // Tarred canvas over boards.
  for (let i = 0; i < 8; i++) { const a = s0 - 0.12 + ((s1 - s0 + 0.3) * i) / 8, c = a + (s1 - s0 + 0.3) / 8 - 0.004; b.shade = 0.7 + 0.3 * chance(i, 66); b.face("fir", [a, l0 - 0.1, roof(a) + 0.002], [c, l0 - 0.1, roof(c) + 0.002], [c, l1 + 0.1, roof(c) + 0.002], [a, l1 + 0.1, roof(a) + 0.002]); }
  b.shade = 1.4;
  b.surface("roof", Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const s = s0 - 0.14 + ((s1 - s0 + 0.34) * i) / 8; return [s, l0 - 0.12 + ((l1 - l0 + 0.24) * j) / 8, roof(s) + 0.024 + 0.007 * chance(i, j + 70)]; })));
  b.shade = 0.8;
  for (const s of [s0 - 0.13, s1 + 0.19]) b.block("fir", [s - 0.012, s + 0.012], [l0 - 0.13, l1 + 0.13], [roof(s) - 0.05, roof(s) + 0.036], 0.004);

  // Inside: a bench with a locker under it.
  const w0 = l0 + 0.07, w1 = l1 - 0.07;
  planks(b, "fir", [s0 + 0.03, s0 + 0.46], [w0, w1], [0.43, 0.46], 0.14, "l");
  b.shade = 0.7;
  planks(b, "board", [s0 + 0.4, s0 + 0.42], [w0, w1], [0.03, 0.43], 0.3, "z");
  // Coats and hats on spikes along the back.
  const back = (x, y, z) => [s0 + 0.011 + y, x, z];
  coat(f, back, 1.75, 1.72, "soot", 1.6, 0.86, 1); hat(f, back, 1.38, 1.7, "walnut", 0.8, 0.12);
  coat(f, back, 1.02, 1.74, "inBlue", 0.6, 0.8, 4); hat(f, back, 0.66, 1.72, "soot", 1.4, 0.1);
  // On one side a shelf with oil and tallow, and a lantern. On the other the saw and spanners.
  const port = (x, y, z) => [x, l1 - 0.011 - y, z], star = (x, y, z) => [x, l0 + 0.011 + y, z];
  shelf(f, port, s0 + 0.12, s1 - 0.2, 1.32, 0.2);
  oilCan(f, [s0 + 0.35, l1 - 0.12, 1.32], 1, -1.9); oilCan(f, [s0 + 0.62, l1 - 0.11, 1.32], 0.8, -1.2, "brass");
  tin(f, [s0 + 0.84, l1 - 0.12, 1.32], 0.06, 0.19); f.turned("oak", [s0 + 1.04, l1 - 0.12, 1.32], [s0 + 1.04, l1 - 0.12, 1.46], [[0, 0.06], [0.5, 0.068], [1, 0.06]], 12, 1);
  lantern(f, port, s1 - 0.16, 1.86);
  for (const [i, long] of [0.42, 0.34, 0.26].entries()) spanner(f, star, s1 - 0.2 - 0.16 * i, 1.55, long, 0.02);
  coil(f, "rope", star, s0 + 0.36, 1.66, 0.2, 5, 0.011, 0.05, 16, 5); spike(f, star, s0 + 0.36, 1.68, 0.16);
  // The dinner pails, a cup, and what somebody has left on the bench.
  pail(f, [s0 + 0.22, 1.86, 0.46], 0.078, 0.14, 0.4); pail(f, [s0 + 0.26, 0.6, 0.46], 0.07, 0.13, 1.2);
  f.turned("tin", [s0 + 0.24, 1.5, 0.46], [s0 + 0.24, 1.5, 0.54], [[0, 0.036], [1, 0.042], [1, 0.039], [0.1, 0.034], [0.1, 0]], 14);
  f.shade = 0.9; wad(f, "duck", [s0 + 0.24, 1.16, 0.46], 0.1, 5, 0.4);
  f.box("linen", [s0 + 0.12, s0 + 0.36], [0.8, 0.98], [0.46, 0.468]);

  // Outside, toward the boiler, the long saw for the heads of the piles, and an axe.
  const out = (x, y, z) => [x, l0 - 0.024 - y, z], teeth = [];
  for (let i = 0; i < 44; i++) teeth.push([s0 + 0.1 + i * 0.028, 1.02 + 0.035 * sin((i / 43) * PI) * -1], [s0 + 0.114 + i * 0.028, 1.045 - 0.035 * sin((i / 43) * PI)]);
  f.shade = 1;
  f.cut("blade", "l", [l0 - 0.034, l0 - 0.031], [...teeth, [s0 + 0.1 + 43.5 * 0.028, 1.13], [s0 + 0.1, 1.13]]);
  for (const s of [s0 + 0.12, s0 + 1.3]) f.turned("ash", [s, l0 - 0.033, 1.08], [s, l0 - 0.033, 1.36], [[0, 0.013], [0.4, 0.018], [0.8, 0.016], [1, 0.019]], 10, 1);
  pin(f, out, s0 + 0.4, 1.1, 0.07); pin(f, out, s0 + 0.95, 1.1, 0.07);
  f.rod("ash", [s0 + 0.55, l0 - 0.06, 0.03], [s0 + 0.7, l0 - 0.05, 0.86], 0.017, 0.014, 8);
  f.cut("worn", "l", [l0 - 0.072, l0 - 0.05], [[s0 + 0.62, 0.8], [s0 + 0.76, 0.76], [s0 + 0.83, 0.74], [s0 + 0.85, 0.89], [s0 + 0.77, 0.86], [s0 + 0.62, 0.87]], { bevel: 0.006 });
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

  // Rings for the heads of the piles, one on the other, with the maul that drives them leaning on the chest.
  for (const i of [0, 1, 2, 3]) { const p = [3.55 + 0.06 * (i % 3), 2.45 - 0.03 * i, 0.034 + i * 0.066]; b.shade = 0.9 + 0.1 * i; b.turned("rust", [p[0], p[1], p[2] - 0.032], [p[0] + 0.004 * i, p[1], p[2] + 0.032], [[0, 0.182], [0, 0.202], [1, 0.202], [1, 0.182], [0, 0.182]], 26); }
  b.shade = 0.9;
  b.rod("ash", [s1 + 0.17, l0 + 0.06, 0.12], [s1 + 0.02, l0 + 0.16, 0.92], 0.019, 0.016, 9);
  b.turned("oak", [s1 + 0.16, l0 - 0.08, 0.1], [s1 + 0.18, l0 + 0.2, 0.1], [[0, 0.085], [0.12, 0.095], [0.5, 0.09], [0.88, 0.095], [1, 0.085]], 16, 1);
  for (const k of [0.01, 0.2]) f.turned("rust", [s1 + 0.165, l0 - 0.08 + k, 0.1], [s1 + 0.166, l0 - 0.05 + k, 0.1], [[0, 0.098], [1, 0.098]], 16);

  // Pike poles and a sounding pole with a mark at every foot, on two crutches along the starboard rail.
  for (const s of [0.1, 3.3]) { b.shade = 0.8; b.block("oak", [s - 0.03, s + 0.03], [-B + 0.12, -B + 0.36], [0, 0.07], 0.008); for (const l of [0.14, 0.34]) b.rod("oak", [s, -B + l, 0.06], [s, -B + l + (l > 0.2 ? 0.02 : -0.01), 0.3], 0.016, 0.013, 7); }
  for (const i of [0, 1, 2]) {
    const l = -B + 0.18 + 0.05 * i, z = 0.095 + 0.045 * (i % 2);
    b.shade = 0.85 + 0.15 * i;
    b.rod("ash", [-0.8 + 0.1 * i, l, z], [4.0 + 0.12 * i, l, z], 0.024, 0.02, 8);
    if (i < 2) b.turned("iron", [3.96 + 0.12 * i, l, z], [4.24 + 0.12 * i, l, z], [[0, 0.024], [0.3, 0.02], [0.4, 0.012], [1, 0.002]], 8).pipe("iron", [[4.06 + 0.12 * i, l, z], [4.14 + 0.12 * i, l + 0.06, z], [4.09 + 0.12 * i, l + 0.09, z]], 0.007, { bend: 0.02, n: 5 });
    else for (let k = 0; k < 14; k++) f.turned(k % 5 ? "soot" : "red", [-0.4 + k * 0.3048, l, z], [-0.37 + k * 0.3048, l, z], [[0, 0.0255], [1, 0.0255]], 9);
  }

  // A new line, coiled down flat, and a keg of spikes with some wedges beside it.
  const [cs, cl] = COIL;
  for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) {
    const q = 0.33 - 0.036 * i - 0.006 * k;
    (k < 3 && i ? f : b).shade = 0.72 + 0.35 * chance(i, 90 + k);
    (k < 3 && i ? f : b).ring("rope", [cs + 0.008 * (chance(k, i) - 0.5), cl, 0.02 + 0.036 * k], [0.02 * (chance(i, k) - 0.5), 0, 1], q, 0.0185, 26, 5);
  }
  b.shade = 0.9;
  b.rod("rope", [cs + 0.3, cl - 0.1, 0.16], [cs + 0.52, cl - 0.42, 0.02], 0.019, 0.019, 6);
  const keg = [1.62, -2.42];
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
