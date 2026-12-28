// What moves beside the ferries, and the head of the slip at West Seattle. All of these have their
// own places and no part in fleet.json. src/ferries/town.js puts them there.
import { both, lantern, paddleWheel, post, railing, rope, spar } from "./kit.js";

const { min, max } = Math;

// The wheel of a boat with a stern wheel, about its axle.
export const sternWheel = (b, { r, half, arms }, fine) => paddleWheel(b, 0, [-half, half], 0, r, { arms }, fine);

// The bridge between the pier and the boat, from its hinge to the boat, with a rail at each side.
function apron(b, { long, beam }, fine) {
  b.along = "l";
  b.box("board", [0, long], [-beam / 2, beam / 2], [-0.12, 0]);
  b.along = null;
  for (const l of [-beam / 2 + 0.2, 0, beam / 2 - 0.2]) b.box("walnut", [0, long], [l - 0.14, l + 0.14], [-0.5, -0.12]);
  if (fine) for (let s = 1.2; s < long; s += 1.2) b.box("ash", [s - 0.04, s + 0.04], [-1.7, 1.7], [0, 0.035]);
  for (const side of both) railing(b, [[0, side * (beam / 2 - 0.1), 0], [long - 0.8, side * (beam / 2 - 0.1), 0]], 1, { bars: 2, every: 2, paint: "board", r: 0.08 }, fine);
  for (const side of both) b.box("board", [0, long], [side * (beam / 2 - 0.25) - 0.12, side * (beam / 2 - 0.25) + 0.12], [0, 0.26]);
}
// Two gantries of timber that stand on the arms of the slip and hold the end of the bridge. The
// ropes run over their wheels to boxes of stone. z is 0 at the deck, s at the first gantry.
function gantries(b, { beam, high, apart }, fine) {
  for (const s of [0, apart]) {
    for (const side of both) {
      const l = side * beam / 2;
      b.box("board", [s - 0.17, s + 0.17], [l - 0.17, l + 0.17], [-2.4, high]);
      spar(b, "board", [s, l, high - 1.5], [s, l - side * 1.5, high - 0.1], 0.1, 0.1, 4);
      spar(b, "board", [s - 1.8, l, 0], [s, l, high * 0.62], 0.1, 0.1, 4);
      b.box("walnut", [s + 0.3, s + 1.1], [min(l - side * 0.1, l + side * 0.7), max(l - side * 0.1, l + side * 0.7)], [1.2, 2.3]);
      b.rod("iron", [s + 0.7, l - 0.09, high + 0.35], [s + 0.7, l + 0.09, high + 0.35], 0.42, 0.42, fine ? 14 : 7);
      rope(b, [s + 0.7 + 0.1, l + side * 0.3, high + 0.7], [s + 0.7, l + side * 0.3, 2.3], 0.03);
      rope(b, [s + 0.7, l - side * 0.45, high + 0.7], [s + 0.7, l - side * 0.75, -2.2], 0.03);
    }
    b.box("board", [s - 0.2, s + 0.2], [-beam / 2 - 0.9, beam / 2 + 0.9], [high - 0.05, high + 0.35]);
    if (fine) lantern(b, s, 0, high - 0.6);
  }
  if (fine) for (const side of both) for (const s of [-4, 14]) post(b, "walnut", s, side * (beam / 2 + 0.6), 0, 0.8, 0.16);
}

// A plain wharf of planks on piles. Each of parts is [s0, s1, l0, l1].
function wharf(b, { parts }, fine) {
  for (const [s0, s1, l0, l1] of parts) {
    const n = max(1, Math.round((s1 - s0) / 4.6)), m = max(1, Math.round((l1 - l0) / 3.4));
    b.along = s1 - s0 > l1 - l0 ? "l" : "s";
    b.box("board", [s0, s1], [l0, l1], [-0.12, 0]);
    b.along = null;
    for (const l of [l0, l1]) b.box("walnut", [s0, s1], [l - 0.12, l + 0.12], [-0.45, 0.2]);
    for (let i = 0; i <= n; i++) {
      const s = s0 + 0.2 + ((s1 - s0 - 0.4) * i) / n;
      b.box("walnut", [s - 0.14, s + 0.14], [l0, l1], [-0.45, -0.12]);
      for (let j = 0; j <= m; j++) b.turned("bark", [s, l0 + 0.2 + ((l1 - l0 - 0.4) * j) / m, -9], [s, l0 + 0.2 + ((l1 - l0 - 0.4) * j) / m, -0.4], [[0, 0.19], [1, 0.16]], fine ? 7 : 4);
    }
  }
  const [s0, s1, l0, l1] = parts.at(-1);
  for (let l = l0 + 1.5; l < l1; l += 8) post(b, "walnut", s1 - 0.5, l, 0, 0.9, 0.17);
}

export const slip = {
  "milton-wharf": { draw: wharf, look: "none seen", long: 105, beam: 36, parts: [[-45, 92, -3.5, 3.5], [92, 102, -18, 18]] },
  "nellie-wheel": { draw: sternWheel, look: "UW transportation 848", long: 4.8, beam: 5.1, r: 2.4, half: 2.56, arms: 13 },
  "ferry-apron": { draw: apron, look: "the gangplank at Harbor Avenue in Dorpat 2011, length chosen for the tides", long: 14.6, beam: 5.6 },
  "ferry-gantries": { draw: gantries, look: "the photograph of the harbour of West Seattle, about 1890, in Dorpat 2011", long: 14, beam: 15.4, high: 6.4, apart: 6 },
};
