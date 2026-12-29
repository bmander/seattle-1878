// cps-ymca: the house of the Young Men's Christian Association on Front Street at Spring, as CQ
// shows it from the City Dock in 1887. Two floors on the street, and two more under them to the bay.
//
// The cornice, the windows of the south side, the verandahs at the back with their two gables and
// the stairs between them are measured in CQ, in the planes that the maps give. The low roof is in
// CO. The front on the street and the north side are guesses.
import { register } from "./index.js";
import { corners } from "../build.js";

register("cps-ymca", (kit, record) => {
  const [wide, deep] = record.size, w = wide / 2, d = deep / 2, back = d - 5.1, rect = [-w, -d, w, back], [a, b, c, e] = corners(rect);
  const high = 6.7, white = "plain/white", low = -8.2;
  const plain = kit.facade({ on: "clapboard", paint: "white", trim: "white", bays: 0, storeys: 1, first: high, window: "none", foot: "wall", lit: 0 });
  const shop = kit.facade({ on: "clapboard", paint: "white", trim: "white", storeys: 2, first: 3.6, bays: 5, window: "sash", ground: "shop", foot: "boards", lit: 0.35 });
  kit.wall(a, b, high, shop);
  for (const [p, q] of [[b, c], [c, e], [e, a]]) kit.wall(p, q, high, plain);
  kit.hip(rect, high + 0.1, 1.2, { over: 0.2, skin: "roof/weathered" });
  kit.cornice([b, c, e, a], high - 0.45, { high: 0.6, out: 0.55, skin: "white", style: "plain", every: 1.4, closed: false });
  const window = (p, x, y0, y1, half = 0.5) => {
    kit.bar(p, x - half - 0.12, x + half + 0.12, y0 - 0.12, y1 + 0.12, 0.05, white);
    kit.bar(p, x - half, x + half, y0, y1, 0.07, "plain/black");
    kit.fine(() => { kit.bar(p, x - half, x + half, (y0 + y1) / 2 - 0.04, (y0 + y1) / 2 + 0.04, 0.1, white); kit.bar(p, x - 0.02, x + 0.02, y0, y1, 0.09, white); kit.bar(p, x - half - 0.2, x + half + 0.2, y0 - 0.22, y0 - 0.12, 0.13, white); });
  };
  // The south side, from the back to the street: five windows over three, and one below.
  const south = kit.onWall(e, a);
  for (const x of [2.5, 5.7, 8.9, 12.8, 16.9]) window(south, x, 2.4, 4.7);
  for (const x of [2.5, 10.2, 13.6, 16.7]) window(south, x, -2.3, 0.2);
  window(south, 2.2, -7, -5);
  const west = kit.onWall(c, e);
  for (const x of [2, 5.4, 12.4, 15.8]) for (const [y0, y1] of [[1, 3.4], [-4.8, -2.4]]) window(west, x, y0, y1);
  // The verandahs at the back: two decks, posts, rails, and two gables with white boards.
  const o0 = back, o1 = d - 0.1;
  for (const z of [0.4, -5.7]) kit.box([-w, o0, z - 0.25], [w, o1, z], "deck/weathered", { under: true });
  for (const m of [-w / 2, w / 2]) {
    const r = [m - w / 2, o0, m + w / 2, o1];
    kit.gable(r, 5.2, 2, { along: "v", over: 0.3, skin: "roof/shingle", trim: "white" });
    kit.plane([[m + w / 2, o1, 5.2], [m - w / 2, o1, 5.2], [m, o1, 7.15]], "boards/white");
  }
  kit.fine(() => {
    for (let i = 0; i <= 6; i++) kit.post([-w + 0.1 + ((wide - 0.2) * i) / 6, o1 - 0.1], low, 5.2, 0.17, white);
    kit.beam([-w, o1 - 0.1, 5.1], [w, o1 - 0.1, 5.1], 0.2, 0.3, white);
    for (const z of [0.4, -5.7]) for (const y of [0.45, 1]) {
      kit.beam([-w, o1 - 0.1, z + y], [w, o1 - 0.1, z + y], 0.07, 0.12, white);
      kit.beam([-w + 0.1, o0, z + y], [-w + 0.1, o1, z + y], 0.07, 0.12, white);
    }
    // One stair above the other at the south end, going down to the north.
    for (const [top, foot] of [[0.4, -5.7], [-5.7, low]]) {
      const run = (top - foot) * 0.95, u = -w + 1.6;
      for (const s of [1.2, 2.3]) for (const h of [-0.1, 0.9]) kit.beam([u, o1 - s, top + h], [u + run, o1 - s, foot + h], 0.08, h < 0 ? 0.26 : 0.1, white);
      const n = Math.round((top - foot) / 0.22);
      for (let i = 1; i < n; i++) { const x = u + (run * i) / n, z = top + ((foot - top) * i) / n; kit.box([x - 0.14, o1 - 2.3, z - 0.04], [x + 0.14, o1 - 1.2, z], "deck/weathered"); }
    }
    // The balcony over the walk on Front Street.
    kit.box([-w, -d - 3, 3.35], [w, -d, 3.55], "deck/weathered", { under: true });
    for (let i = 0; i <= 5; i++) kit.post([-w + 0.1 + ((wide - 0.2) * i) / 5, -d - 2.9], 0, 6.2, 0.15, white);
    for (const y of [4, 4.55]) kit.beam([-w, -d - 2.9, y], [w, -d - 2.9, y], 0.07, 0.12, white);
    kit.lean([-w, -d - 3.1, w, -d], 6.2, 6.7, { up: "back", over: 0.1, skin: "roof/weathered", trim: "white" });
  });
});
