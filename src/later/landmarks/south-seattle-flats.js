// What stands on the tide flats by the South Canal in photograph FC of about 1902, and the piles under Grant Street in FF.
//
// flats-trestle: a low trestle over the washed earth, at the left of FC. flats-marks: the row of piles with a beam along it, a hut at
// the edge of the water, and rows of single piles in the water beyond. All of them are cast on the flats,
// 1.2 m below Grant Street, or on the water. The trestle and the row come out due east and west, as the
// streets on the tide lands do, which the camera did not know. How the trestle is braced is a guess.
// flats-bents: bents of piles under Grant Street, 4.877 m apart, as seattle/fits/fit_south_flats.py has them. The five piles of a bent
// and their caps are read in the nearest ones.
//
// The records have no turn, so u is east and v is north of the place of the record.
import { register } from "./index.js";

const pile = "timber/pile", FLATS = 0;

register("flats-trestle", (kit) => {
  // Bents from the edge of the picture to where the trees hide it.
  const top = 4.8, half = 1.1, w = 30, step = 4.6;
  kit.box([-w, -half, top - 0.35], [w, half, top], "deck/plank", { under: true });
  for (const s of [-1, 1]) kit.beam([-w, s * half, top + 0.95], [w, s * half, top + 0.95], 0.1, 0.12, pile);
  for (let u = -w + 0.6, i = 0; u <= w; u += step, i++) {
    for (const s of [-1, 1]) kit.beam([u, s * 1.3, FLATS - 1], [u, s * 0.85, top - 0.6], 0.3, 0.3, pile, { ends: false });
    kit.fine(() => {
      kit.beam([u, -1.3, top - 0.47], [u, 1.3, top - 0.47], 0.3, 0.26, pile);
      const s = i % 2 ? 1 : -1;
      kit.beam([u + 0.18, -1.2 * s, 0.7], [u + 0.18, 0.9 * s, top - 0.8], 0.07, 0.22, pile);
    });
    for (const k of [0, step / 2]) if (u + k < w) for (const s of [-1, 1]) kit.beam([u + k, s * half, top], [u + k, s * half, top + 0.95], 0.12, 0.12, pile, { ends: false });
  }
});

// The place of the record is (-1150, -3070), on the flats.
const at = (x, y, z = 0) => [x + 1150, y + 3070, z];
// Rows of single piles in the water: from, to, and how many.
const ROWS = [[[-1351, -2681], [-1289, -2611], 15], [[-1264, -2480], [-1190, -2430], 14], [[-1386, -2245], [-1176, -2043], 26]];

register("flats-marks", (kit) => {
  for (let i = 0; i <= 36; i++) {
    const x = -1197 + i * 2.33;
    // Every third one is thicker in the picture, and the beam begins at the tenth.
    kit.beam(at(x, -3069, -1), at(x, -3069, i % 3 ? 3.4 : 4.2), 0.32, 0.32, pile, { ends: false });
  }
  kit.beam(at(-1155, -3069, 4.3), at(-1113, -3069, 4.3), 0.5, 0.5, pile);
  kit.box(at(-1113, -2787, -0.5), at(-1107.4, -2783, 2.7), "boards/pile");
  for (const [a, b, n] of ROWS) for (let i = 0; i < n; i++) {
    const x = a[0] + ((b[0] - a[0]) * i) / (n - 1), y = a[1] + ((b[1] - a[1]) * i) / (n - 1), odd = ((i * 7) % 5) / 5;
    kit.beam(at(x, y, -3.4), at(x, y, 0.6 + odd * 1.6), 0.38, 0.38, pile, { ends: false });
  }
});

register("flats-bents", (kit) => {
  // Along Grant Street to the south-west from (-1390, -3795), which is the place of the record. Its floor is the water.
  const way = [-0.5216, -0.8532], out = [-0.8532, 0.5216], spot = (t, s, z) => [way[0] * t + out[0] * s, way[1] * t + out[1] * s, z];
  for (let k = 0; k < 28; k++) {
    const t = -16.24 + 4.877 * k;
    for (let i = 0; i < 5; i++) {
      const s = -6.25 + i * 3.125, draw = () => kit.beam(spot(t, s * 1.03, -1.2), spot(t, s, 2.35), 0.36, 0.36, pile, { ends: false });
      if (i % 2) kit.fine(draw); else draw();
    }
    kit.beam(spot(t, -6.6, 2.5), spot(t, 6.6, 2.5), 0.32, 0.32, pile, { ends: false });
  }
});
