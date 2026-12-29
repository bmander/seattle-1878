import { chance } from "../maths.js";
import { both, oilCan, stick } from "../machinery/things.js";
import { drawing, engineMaterial, plate, shop } from "../machinery/workshop.js";
import { pile, stations } from "./driverPlan.js";
import { rates } from "./account.js";
import { money } from "../inventory.js";
import { BENCH, BIN, CAN, CLOCK, COCKS, CORD, CY, DR, LEVERS, RAIL, RINGS, TALLY, WOOD } from "./driverDeck.js";
// The things on the deck that a hand takes hold of, beside the levers of the engine and the fittings
// of the boiler, and what one carries from one place to another. Each is a drawing by itself, so that
// it can light up, move or go. Points are in the frame of the scow, and what is carried has its own,
// with the eye in the middle, ahead, to the left and up.
const at = (point, draw, open = 7) => { const b = shop(point); b.open = open; b.shade = 0.9; draw(b); return b; };

// Split wood in two rows by the rail.
export const woodPile = () => at([0, 0, 0], (b) => {
  const [s0, s1] = WOOD.s, [l0, l1] = WOOD.l;
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - row; i++) {
    const s = s0 + 0.05 + 0.078 * (i + row / 2), z = 0.045 + 0.074 * row;
    b.shade = 0.7 + 0.5 * chance(i, row);
    b.rod(chance(row, i) > 0.7 ? "bark" : "split", [s, l0 + 0.03 * chance(i, 2), z], [s + 0.01, l1 - 0.03 * chance(i, 3), z], 0.037, 0.034, 6);
  }
  b.shade = 0.7;
  for (const s of [s0, s1]) b.rod("oak", [s, l1 - 0.06, 0], [s, l1 - 0.06, 0.46], 0.02, 0.018, 7);
});
// The shovel in the bin, its blade under the coal, and its grip at the height of a hand.
export const shovelIn = () => at([0, 0, 0], (b) => {
  const s1 = BIN.s[1], mid = (BIN.l[0] + BIN.l[1]) / 2, foot = [s1 - 0.28, mid + 0.42, 0.44], grip = [s1 + 0.28, mid + 0.62, 1.12];
  b.rod("ash", foot, grip, 0.018, 0.016, 9).rod("ash", [grip[0], grip[1] - 0.065, grip[2] + 0.02], [grip[0], grip[1] + 0.065, grip[2] + 0.02], 0.016, 0.016, 8);
  stick(b, "worn", [foot[0] + 0.06, foot[1] + 0.02, foot[2] + 0.08], [foot[0] - 0.24, foot[1] - 0.09, foot[2] - 0.02], 0.24, 0.006, [0, 0, 1]);
});
export const canOnShelf = () => at(CAN, (b) => oilCan(b, CAN, 1.15, -1.9, "brass"));
export const ringPile = () => at([...RINGS, 0], (b) => {
  for (const i of [0, 1, 2, 3, 4]) { const p = [RINGS[0] + 0.03 * (i % 3), RINGS[1] - 0.02 * (i % 2), 0.034 + i * 0.066]; b.shade = 0.9 + 0.1 * i; hoop(b, p, [0.05 * (chance(i, 1) - 0.5), 0, 1]); }
});
const hoop = (b, [s, l, z], [x, y, w]) => b.turned("rust", [s - 0.032 * x, l - 0.032 * y, z - 0.032 * w], [s + 0.032 * x, l + 0.032 * y, z + 0.032 * w], [[0, pile.butt + 0.004], [0, pile.butt + 0.024], [1, pile.butt + 0.024], [1, pile.butt + 0.004], [0, pile.butt + 0.004]], 28);

// Rods under the cylinders join the cocks, and a shaft across brings them to one lever.
export function cockRods(b) {
  const [s, l] = COCKS, z = 0.44;
  for (const k of both) b.rod("worn", [CY.s[0] + 0.03, k * CY.l, z], [CY.s[1] - 0.03, k * CY.l, z], 0.007, 0.007, 6);
  b.rod("worn", [s, -CY.l, 0.3], [s, l + 0.02, 0.3], 0.012, 0.012, 8);
  for (const k of both) b.rod("worn", [s, k * CY.l, 0.3], [s, k * CY.l, z], 0.01, 0.01, 6);
  b.block("cast", [s - 0.05, s + 0.05], [l - 0.06, l - 0.03], [0, 0.34], 0.006);
}
// The toggle on the cord of the dogs.
export const toggle = () => at(CORD, (b) => {
  const [s, l, z] = CORD;
  b.rod("rope", [s, l, z], [s, l, 2.2], 0.007, 0.007, 5, 0).turned("walnut", [s, l - 0.075, z], [s, l + 0.075, z], [[0, 0.012], [0.2, 0.02], [0.5, 0.017], [0.8, 0.02], [1, 0.012]], 12, 1);
  b.ball("red", [s, l, z + 0.05], 0.022, 8);
});

// The rail with the levers of the four reels, and the rods that go aft from them to the shaft of the winch.
export function leverRail(b) {
  const { s, l: [l0, l1], z } = RAIL;
  b.shade = 0.9;
  b.block("oak", [s - 0.05, s + 0.05], [l0, l1], [z - 0.04, z + 0.04], 0.012);
  for (const l of [l0 + 0.06, l1 - 0.06]) b.block("oak", [s - 0.045, s + 0.045], [l - 0.045, l + 0.045], [0, z - 0.04], 0.01).block("oak", [s - 0.14, s + 0.14], [l - 0.06, l + 0.06], [0, 0.05], 0.01);
  Object.values(LEVERS).forEach((l, i) => {
    for (const k of both) b.block("cast", [s - 0.045, s + 0.045], [l + k * 0.024 - 0.006, l + k * 0.024 + 0.006], [z + 0.03, z + 0.1], 0.004);
    b.pipe("worn", [[s, l, z - 0.02], [s, l, 0.07], [2.6, 1.05 + 0.13 * i, 0.05], [DR.s + 0.35, 0.92 - 0.05 * i, 0.12], [DR.s + 0.12, 0.88 - 0.055 * i, DR.z - 0.02]], 0.009, { bend: 0.09, n: 5 });
  });
}
// Red to port and green to starboard, like the casks over the anchors. Those of the quarters have a white band.
const side = (id) => (id[0] === "p" ? "red" : "green"), astern = (id) => id[1] === "q";
export const PIVOT = RAIL.z + 0.075;
export const reelLever = (id) => at([RAIL.s, LEVERS[id], PIVOT], (b) => {
  const { s } = RAIL, l = LEVERS[id], z = PIVOT;
  b.rod("worn", [s, l - 0.034, z], [s, l + 0.034, z], 0.009, 0.009, 8).rod("worn", [s, l, z], [s, l, z + 0.27], 0.012, 0.01, 9);
  b.turned("ash", [s, l, z + 0.2], [s, l, z + 0.36], [[0, 0.012], [0.12, 0.019], [0.5, 0.021], [0.88, 0.018], [1, 0.01]], 14, 1);
  b.ball(side(id), [s, l, z + 0.375], 0.027, 10);
  if (astern(id)) b.turned("white", [s, l, z + 0.29], [s, l, z + 0.33], [[0, 0.0212], [1, 0.0205]], 14);
});
const lettered = (metal, wide, high, draw) => engineMaterial({ ...metal.uniforms, lift: { value: 0 } }, drawing(wide, high, draw));
const written = (c, text, x, y, size, color = "#1c1712") => { c.font = `600 ${size}px Georgia, serif`; c.fillStyle = color; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(text, x, y); };
// Below the levers, a little tilted: the scow from above under every lever, with the line that it works.
export function railBoard(metal) {
  const { s, l: [l0, l1], z } = RAIL, W = 1050, H = 210;
  const map = lettered(metal, W, H, (c) => {
    c.fillStyle = "#d9cba6"; c.fillRect(0, 0, W, H);
    for (const [id, text] of [["pq", "QUARTER"], ["pb", "BOW"], ["sb", "BOW"], ["sq", "QUARTER"]]) {
      const x = ((l1 - LEVERS[id]) / (l1 - l0)) * W, k = id[0] === "p" ? -1 : 1, q = id[1] === "q" ? 1 : -1, y = 72, wide = 21, long = 46;
      c.strokeStyle = "#1c1712"; c.lineWidth = 5; c.strokeRect(x - wide, y - long, 2 * wide, 2 * long);
      c.fillStyle = "#1c1712"; c.fillRect(x - 7, y - long - 9, 14, 9);
      c.strokeStyle = k < 0 ? "#a3271d" : "#1f6a3a"; c.lineWidth = 9; c.beginPath(); c.moveTo(x + k * wide, y + q * long * 0.9); c.lineTo(x + k * 78, y + q * (long + 15)); c.stroke();
      written(c, k < 0 ? "PORT" : "STARB’D", x, 156, 34); written(c, text, x, 190, 34);
    }
  });
  return plate(map, [s - 0.125, (l0 + l1) / 2, z - 0.05], [0, -1, 0], [0.62, 0, 0.785], l1 - l0, 0.21);
}
// The end of the pile line, as it comes off the winch head to starboard, with an eye to hold it by.
export const lineEnd = () => at([DR.s, -0.79, DR.z], (b) => {
  b.pipe("rope", [[DR.s, -0.8, DR.z + 0.13], [DR.s - 0.16, -0.95, DR.z + 0.12], [DR.s - 0.3, -1.12, 0.5], [DR.s - 0.28, -1.2, 0.1], [DR.s - 0.05, -1.28, 0.02], [DR.s + 0.28, -1.22, 0.02], [DR.s + 0.3, -1.42, 0.02], [DR.s - 0.1, -1.46, 0.02]], 0.016, { bend: 0.1, n: 6 });
  for (let i = 0; i < 3; i++) b.ring("rope", [DR.s, -0.74 - i * 0.034, DR.z], [0, 1, 0.02], 0.131, 0.0165, 24, 6);
});

// The two books lie on the bench of the shelter.
export const bookOn = (paint, l) => at([BENCH[0], l, BENCH[1]], (b) => {
  const [s, z] = BENCH;
  b.block("cream", [s - 0.1, s + 0.1], [l - 0.13, l + 0.13], [z + 0.006, z + 0.034], 0.002);
  for (const x of [z, z + 0.034]) b.block(paint, [s - 0.108, s + 0.108], [l - 0.138, l + 0.138], [x, x + 0.006], 0.002);
  b.block(paint, [s - 0.108, s + 0.108], [l + 0.13, l + 0.139], [z, z + 0.04], 0.002);
});
// The payroll: a board on the wall of the shelter, and a tag for each man of the crew.
export function tally(metal) {
  const { s: [s0, s1], l, z: [z0, z1] } = TALLY, face = ([a, c], [e, g], map, out = 0) => plate(map, [(a + c) / 2, l - 0.014 - out, (e + g) / 2], [1, 0, 0], [0, 0, 1], c - a, g - e);
  const head = face([s0 + 0.02, s1 - 0.02], [z1 - 0.13, z1 - 0.015], lettered(metal, 620, 116, (c) => { c.fillStyle = "#2c2a27"; c.fillRect(0, 0, 620, 116); written(c, "ON THE PAYROLL", 310, 62, 60, "#e8dcc0"); }));
  const wide = (s1 - s0 - 0.06) / 3;
  const tags = Object.fromEntries(stations.map(({ id, crew }, i) => {
    const a = s0 + 0.03 + i * wide, one = (on) => face([a + 0.012, a + wide - 0.012], [z0 + 0.04, z1 - 0.16], lettered(metal, 200, 320, (c) => {
      c.fillStyle = on ? "#eadfc2" : "#4a3a2a"; c.fillRect(0, 0, 200, 320);
      c.fillStyle = "#15110d"; c.beginPath(); c.arc(100, 30, 10, 0, 7); c.fill();
      const ink = on ? "#1c1712" : "#a08c70";
      written(c, crew[0].toUpperCase() + crew.slice(1), 100, 120, 40, ink); written(c, on ? "aboard" : "ashore", 100, 185, 36, ink); written(c, `${money(rates.day[id])} a day`, 100, 258, 28, ink);
    }), 0.006);
    return [id, { on: one(true), off: one(false), at: [a + wide / 2, l - 0.03, (z0 + z1 - 0.12) / 2] }];
  }));
  return { head, tags, wide };
}
// A clock in a square case on the same wall, and its two hands, that turn about their own ends.
export const clockCase = () => at(CLOCK, (b) => {
  const [s, l, z] = CLOCK;
  b.block("walnut", [s - 0.16, s + 0.16], [l - 0.06, l + 0.01], [z - 0.16, z + 0.16], 0.01);
  b.ball("brass", [s, l - 0.071, z], 0.008, 8);
});
export const clockDial = (metal) => {
  const [s, l, z] = CLOCK, W = 320, m = W / 2;
  return plate(lettered(metal, W, W, (c) => {
    c.fillStyle = "#3b2416"; c.fillRect(0, 0, W, W);
    c.fillStyle = "#e9dfc6"; c.beginPath(); c.arc(m, m, m * 0.97, 0, 7); c.fill();
    for (let i = 0; i < 60; i++) { c.save(); c.translate(m, m); c.rotate((i * Math.PI) / 30); c.fillStyle = "#15110d"; c.fillRect(i % 5 ? -1 : -2.5, -m * 0.93, i % 5 ? 2 : 5, m * 0.08); c.restore(); }
    for (let i = 1; i < 13; i++) written(c, String(i), m + m * 0.7 * Math.sin((i * Math.PI) / 6), m - m * 0.7 * Math.cos((i * Math.PI) / 6), 38);
  }), [s, l - 0.062, z], [1, 0, 0], [0, 0, 1], 0.28, 0.28);
};
export const clockHand = (long, wide, out) => { const [s, l, z] = CLOCK, b = shop([s, l - out, z]); b.block("soot", [s - wide, s + wide], [l - out - 0.001, l - out + 0.001], [z - 0.02, z + long], 0.0005); return b; };
export const tallyBoard = () => at([0, 0, 0], (b) => { const { s, l, z } = TALLY; b.block("board", s, [l - 0.012, l + 0.004], z, 0.004); });

// --- What one carries. ---
export const carried = {
  wood: () => at([0, 0, 0], (b) => { for (let i = 0; i < 6; i++) { b.shade = 0.8 + 0.4 * chance(i, 3); const s = 0.52 + 0.075 * (i % 3) + 0.03 * (i > 2), z = -0.36 + 0.07 * (i > 2); b.rod(i % 4 ? "split" : "bark", [s, 0.2 + 0.03 * chance(i, 1), z], [s + 0.02, -0.24, z + 0.01], 0.036, 0.034, 6); } }),
  coal: () => at([0, 0, 0], (b) => {
    b.rod("ash", [0.28, -0.3, -0.42], [0.86, -0.17, -0.36], 0.017, 0.016, 9);
    stick(b, "worn", [0.84, -0.17, -0.365], [1.14, -0.11, -0.36], 0.24, 0.007, [0, 0, 1]);
    for (let i = 0; i < 34; i++) { const s = 0.9 + 0.2 * chance(i, 1), l = -0.14 + 0.19 * (chance(i, 2) - 0.5); b.lump("coal", [s, l, -0.34 + 0.05 * chance(i, 3) * (1 - 40 * (l + 0.14) ** 2)], 0.02 + 0.025 * chance(i, 4), () => chance(i, 5)); }
  }),
  match: () => at([0, 0, 0], (b) => { b.rod("ash", [0.42, -0.16, -0.2], [0.5, -0.11, -0.14], 0.0035, 0.003, 5); }),
  oil: () => at([0, 0, 0], (b) => oilCan(b, [0.55, -0.2, -0.36], 1.3, 0.5, "brass")),
  ring: () => at([0, 0, 0], (b) => hoop(b, [0.62, -0.08, -0.32], [-0.5, 0.1, 0.86])),
};
export const FLAME = [0.502, -0.109, -0.128];
