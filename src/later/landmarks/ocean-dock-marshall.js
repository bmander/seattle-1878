// cps-marshall-1882: the Marshall Block in its first year, before the painted sign on its back.
// CA shows a whitewashed back wall with three arched windows, a flue, a balcony and a dark annex at
// its south corner, a bare pale side to the south and a white coping. All of that is measured.
// The front on Commercial Street and the north side are guesses, as in marshall-block-1888.
import { register } from "./index.js";
import { corners } from "../build.js";

register("cps-marshall-1882", (kit, record, { q }) => {
  const { w, d } = q, high = record.wall ?? 11.5, [a, b, c, e] = corners([-w / 2, -d / 2, w / 2, d / 2]);
  const f = kit.facade({ on: "brick", paint: "brick", trim: "sandstone", storeys: 2, first: 5.4, bays: 6, window: "arch", ground: "shop", lit: 0.4 });
  const wall = (paint) => kit.facade({ on: "brick", paint, trim: paint, storeys: 1, bays: 0, window: "none", lit: 0 });
  kit.wall(a, b, high, f);
  kit.wall(b, c, high, wall("white"));
  kit.wall(c, e, high, wall("white"));
  kit.wall(e, a, high, wall("grey"));
  kit.flat([a, b, c, e], high - 0.5, "tarroof/tar");
  kit.parapet([a, b, c, e], high - 0.5, 0.5, "brick/white", { cap: "white", thick: 0.35 });
  kit.cornice([a, b], high, { high: 0.9, out: 0.5, skin: "sandstone", closed: false });
  const back = kit.onWall(c, e), x = (u) => w / 2 - u, y = d / 2;
  for (const u of [-1.6, -4.3, -7]) {
    kit.bar(back, x(u) - 0.42, x(u) + 0.42, 5.8, 8, 0.04, "plain/black");
    kit.bar(back, x(u) - 0.28, x(u) + 0.28, 8, 8.3, 0.04, "plain/black");
    kit.fine(() => kit.bar(back, x(u) - 0.42, x(u) + 0.42, 6.95, 7.05, 0.07, "plain/white"));
  }
  kit.bar(back, x(-5.45), x(-6.1), 7.3, high - 0.1, 0.16, "brick/grey");
  // The annex, one tall dark box of boards.
  const box = corners([-w / 2, y, -5.7, y + 3.4]), dark = kit.facade({ on: "boards", paint: "brown", trim: "brown", storeys: 1, bays: 0, window: "none", lit: 0 });
  for (const i of [1, 2, 3]) kit.wall(box[i], box[(i + 1) % 4], 7.2, dark);
  kit.lean([-w / 2, y, -5.7, y + 3.4], 7.2, 7.4, { up: "front", over: 0.1, skin: "tarroof/tar", trim: "brown" });
  // The balcony under the windows.
  kit.box([-5.7, y, 4.85], [2.4, y + 1.5, 5], "deck/weathered", { under: true });
  kit.fine(() => {
    for (const h of [0.45, 0.95]) kit.beam([-5.7, y + 1.45, 5 + h], [2.4, y + 1.45, 5 + h], 0.07, 0.1, "timber/weathered");
    for (let i = 0; i <= 6; i++) kit.post([-5.6 + (i * 7.9) / 6, y + 1.45], i % 2 ? 5 : 0, 6, 0.11, "timber/weathered");
  });
});
