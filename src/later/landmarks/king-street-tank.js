// The water tower of the sash and door works at the foot of King Street. The photographers of
// 1880 to 1888 climbed to its gallery for AC, AL, AS, AT and BW.
//
// Places and sizes come from seattle/fits/fit_king_street_tank.py, from AQ, BS and CO and the map
// of 1888. The frame, the cap, the gallery with its rail, the tank with its hoops and the ladder
// at its north-east corner are measured in AQ. The ladder up to the gallery, the pipe, the braces
// of the east and south sides below the deck and the whole of the office, which only the map
// has, are guesses. See docs/research/king-street-tank.md.
//
// The frame is that of the record: u to the east, v to the north, heights from the lowest girt.
import { register } from "./index.js";
import { gap, hall } from "./works-parts.js";

// Half widths and heights in metres.
const LOW = 2.92, TOP = 1.51, CAP = 1.87, GALLERY = 2.35, FOOT = 1.78, LIP = 1.66;
const GIRTS = [0, 5.08, 9.72], UNDER = 12.01, FLOOR = 12.62, RAIL = 13.46, CREST = 16.27, DECK = 0.86, MUD = -7;
const HOOPS = [0.29, 0.66, 1.23, 1.79, 2.35, 2.88, 3.5];
// The map of 1884 has the bare frame and that of 1888 the office. Its deck came with the shed beside it.
const OFFICE = 1886.5, EVER = 1915;

register("king-street-tank", (kit) => {
  const wood = "timber/weathered", old = "timber/pile", iron = "plain/iron";
  const wide = (z) => LOW + ((TOP - LOW) * z) / UNDER, square = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const leg = ([a, b], z) => [a * wide(z), b * wide(z), z];

  // Four legs that lean in. They stand in the mud. kit.ground gives the deck here, so their depth is set.
  for (const s of square) {
    kit.beam(leg(s, 0), leg(s, UNDER), 0.27, 0.27, wood, { ends: false });
    kit.beam(leg(s, MUD), leg(s, 0), 0.34, 0.34, old, { ends: false });
  }
  square.forEach((s, i) => {
    const e = square[(i + 1) % 4], tie = (p, z0, q, z1, w = 0.07, h = 0.17) => kit.beam(leg(p, z0), leg(q, z1), w, h, wood, { ends: false });
    for (const z of GIRTS) tie(s, z, e, z, 0.14, 0.24);
    [...GIRTS, UNDER].slice(1).forEach((z, k) => {
      tie(s, GIRTS[k] + 0.15, e, z - 0.15);
      tie(e, GIRTS[k] + 0.15, s, z - 0.15);
    });
    // One brace a side below the lowest girt, down to the north on the west side.
    const [from, to] = i % 2 ? [s, e] : [e, s];
    tie(from, -0.1, to, -4.2);
  });
  // A thin rail on the west side, and a plank left lying on it and on the girts behind.
  kit.beam([-wide(7.8), -wide(7.8), 7.8], [-wide(7.8), wide(7.8), 7.8], 0.07, 0.12, wood, { ends: false });
  kit.beam([-2.05, -2.9, 6.55], [-1.7, 0.4, 6.6], 0.24, 0.05, "timber/plank");

  // The cap: beams on the legs, joists across them, and the planks of the gallery that reach beyond.
  for (const k of [-1, 1]) kit.beam([-CAP, k * TOP, UNDER + 0.16], [CAP, k * TOP, UNDER + 0.16], 0.3, 0.32, wood);
  for (let i = 0; i < 7; i++) {
    const u = -CAP + 0.1 + ((2 * CAP - 0.2) * i) / 6;
    kit.beam([u, -CAP, UNDER + 0.43], [u, CAP, UNDER + 0.43], 0.2, 0.24, wood);
  }
  kit.box([-GALLERY, -GALLERY, FLOOR - 0.07], [GALLERY, GALLERY, FLOOR], "deck/weathered", { under: true });

  // The rail has a post at each corner and one between. It is open on the east where the ladder comes up.
  const edge = GALLERY - 0.05, ring = square.map(([a, b]) => [a * edge, b * edge]);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % 4], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], rail = (p, q) => kit.beam([...p, RAIL], [...q, RAIL], 0.09, 0.06, wood);
    kit.post(a, FLOOR, RAIL, 0.09, wood);
    if (i === 1) {
      for (const [p, v] of [[a, -0.35], [b, 0.35]]) rail(p, [edge, v]), kit.post([edge, v], FLOOR, RAIL, 0.08, wood);
    } else kit.post(m, FLOOR, RAIL, 0.08, wood), rail(a, b);
  });

  // The tank: staves that lean in, seven hoops and a lid of boards on two joists.
  kit.cylinder([0, 0], FLOOR, CREST, FOOT, LIP, { sides: 20, skin: "boards/weathered", cap: false });
  kit.cylinder([0, 0], CREST - 0.12, CREST - 0.1, LIP - 0.02, LIP - 0.02, { sides: 20, skin: "deck/weathered" });
  const at = (z) => FOOT + ((LIP - FOOT) * z) / (CREST - FLOOR);
  for (const h of HOOPS) {
    const r = at(h), z = FLOOR + h;
    kit.lathe([0, 0], [[r - 0.02, z - 0.04], [r + 0.02, z - 0.04], [r + 0.02, z + 0.04], [r - 0.02, z + 0.04]], { sides: 20, skin: iron });
  }
  for (const v of [-0.6, 0.6]) kit.beam([-1.5, v, CREST + 0.02], [1.5, v, CREST + 0.02], 0.12, 0.12, wood);

  // A ladder. foot and head are its middle, across is the way of its rungs.
  const ladder = (foot, head, [a, b], half, skin = wood) => {
    const on = (t, k) => [0, 1, 2].map((i) => foot[i] + (head[i] - foot[i]) * t + (i < 2 ? k * half * [a, b][i] : 0)), n = Math.floor((head[2] - foot[2]) / 0.32);
    for (const k of [-1, 1]) kit.beam(on(0, k), on(1, k), 0.06, 0.1, skin);
    kit.fine(() => { for (let i = 1; i < n; i++) kit.beam(on(i / n, -1), on(i / n, 1), 0.045, 0.045, skin, { ends: false }); });
  };
  const d = Math.SQRT1_2;
  ladder([3.5 * d, 3.5 * d, FLOOR - 0.35], [1.78 * d, 1.78 * d, CREST + 0.05], [d, -d], 0.27);
  ladder([LOW + 0.32, 0, -0.4], [GALLERY + 0.08, 0, RAIL + 0.1], [0, 1], 0.24);
  // The pipe from the pump and to the hydrants.
  kit.cylinder([-0.1, -0.42], -3, FLOOR, 0.06, 0.06, { sides: 6, skin: iron, cap: false });

  // The office under the frame, between an open shed on the west and one on the east.
  kit.during(OFFICE, EVER, () => {
    const w = 1.92, n = 3.6, s = -3.6, f = { on: "boards", paint: "barn", trim: "white", storeys: 1, first: 2.6, window: "cottage", foot: "boards", door: 15 };
    const h = hall(kit, { at: [0, 0], size: [2 * w, n - s], from: DECK, high: 2.6, rise: 0.95, facade: kit.facade({ ...f, bays: 1 }), side: kit.facade({ ...f, bays: 2 }), foot: -0.05, trim: "white", over: 0.2 });
    gap(kit, h.path[1], h.path[2], (n - s) / 2, { from: DECK, wide: 0.9, high: 2.05, trim: "white" });
    for (const [k, out] of [[-1, 3.75], [1, 3.6]]) {
      const [a, b] = k > 0 ? [w, out] : [-out, -w], eave = DECK + 2.1, top = DECK + 2.5;
      kit.lean([a, s, b, n], eave, top, { up: k > 0 ? "left" : "right", over: 0.1, trim: "weathered" });
      for (const v of [s + 0.1, 0, n - 0.1]) kit.post([k * (out - 0.1), v], DECK, eave, 0.14, wood);
      kit.solid(a, s, b, n);
    }
    kit.solid(-w, s, w, n);
  });
});
