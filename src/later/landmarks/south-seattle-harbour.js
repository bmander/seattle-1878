// What stands south of King Street in the photographs FG of May 1896, FE of about 1900 and FD of about 1901.
//
// south-harbour-read: single timbers, planks, sheets of water and boards that were read by eye in a photograph.
// seattle/fits/fit_south_seattle_harbour.py turns their pixels into metres and writes them into data/later/south-seattle-harbour.json, by the id of the record:
//     ["trestle", [p, q, …], wide, deep, every]   a dark girder along a line, and with `every` a bent of piles each so many metres
//     ["beam", p, q, wide, high, skin]   ["plane", [p, q, r, …], skin]   ["box", low, high, skin]   ["post", [u, v], z0, z1, thick, skin]
// south-harbour-shed: the white shed on legs beside the depot. Its front, its window and its braces are read, the back is a guess.
// south-harbour-load: two tiers of pale goods on two flat cars. What they are cannot be read.
import { register } from "./index.js";
import { hall } from "./works-parts.js";
import PARTS from "../../../data/later/south-seattle-harbour.json" with { type: "json" };

// The feet of the shed, below its floor.
const LEGS = 3.2;
// The things on the two flat cars, one beside the other.
const PIECES = 13;

register("south-harbour-read", (kit, record) => {
  for (const [kind, ...p] of PARTS[record.id]) {
    if (kind === "beam") kit.beam(...p);
    else if (kind === "plane") kit.plane(...p);
    else if (kind === "trestle") {
      const [line, wide, deep, every] = p;
      let rest = 0;
      line.slice(1).forEach((b, i) => {
        const a = line[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (s) => a.map((x, k) => x + ((b[k] - x) * s) / long), out = [((b[1] - a[1]) / long) * wide / 2, ((a[0] - b[0]) / long) * wide / 2];
        kit.beam([a[0], a[1], a[2] - deep / 2], [b[0], b[1], b[2] - deep / 2], wide, deep, "plain/pile", { ends: false });
        if (!every) return;
        for (; rest < long; rest += every) for (const side of [-1, 1]) {
          const [x, y, z] = at(rest);
          kit.beam([x + out[0] * side * 0.8, y + out[1] * side * 0.8, z - deep], [x + out[0] * side, y + out[1] * side, z - 9], 0.45, 0.45, "plain/pile", { ends: false });
        }
        rest -= long;
      });
    }
    else if (kind === "box") kit.box(...p, { under: true });
    else if (kind === "post") {
      const [[u, v], from, to, thick, skin] = p, h = thick / 2;
      kit.box([u - h, v - h, from], [u + h, v + h, to], skin);
    }
  }
});

register("south-harbour-shed", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, foot = LEGS, f = kit.facade({ on: "boards", paint: "white", trim: "white", bays: 0, foot: "boards", corners: true });
  hall(kit, { size: [w, d], from: 0.02, high, rise: record.rise, along: "u", facade: f, trim: "white", over: 0.12, foot: 0 });
  kit.box([-w / 2 - 0.15, -d / 2 - 0.15, -0.32], [w / 2 + 0.15, d / 2 + 0.15, 0], "plain/white", { under: true });
  const wall = kit.onWall([-w / 2, -d / 2], [w / 2, -d / 2]);
  // A small dark window left of the middle, and a door at the right end.
  kit.bar(wall, w * 0.3, w * 0.38, high * 0.3, high * 0.88, 0.03, "plain/black");
  kit.bar(wall, w * 0.84, w * 0.95, 0.1, high * 0.9, 0.03, "plain/weathered");
  for (const u of [-w / 2 + 0.2, -w * 0.16, w * 0.16, w / 2 - 0.2]) for (const v of [-d / 2 + 0.2, d / 2 - 0.2]) kit.post([u, v], -foot, -0.3, 0.3, "timber/pile");
  for (const [p, q] of [[-0.32, 0.3], [0.3, -0.32]]) kit.beam([p * w, -d / 2 + 0.05, -0.6], [q * w, -d / 2 + 0.05, -foot * 0.62], 0.1, 0.22, "plain/weathered");
});

register("south-harbour-load", (kit, record, plan) => {
  // Thirteen or fourteen pale pieces in a row, in two tiers, over the length of two cars.
  const { w, d } = plan.q, n = PIECES, tier = record.wall / 2, step = w / n;
  for (let i = 0; i < n; i++) for (let k = 0; k < 2; k++) {
    const u = -w / 2 + (i + 0.5) * step, z = k * tier;
    kit.box([u - step * 0.36, -d / 2, z + 0.12], [u + step * 0.36, d / 2, z + tier - 0.12], k ? "plain/canvas" : "plain/tan");
    kit.beam([u - step * 0.45, -d / 2 - 0.05, z + 0.1], [u + step * 0.4, -d / 2 - 0.05, z + tier - 0.1], 0.08, 0.14, "plain/brown");
  }
});

// The white grain elevator by the bay, after FD, where it is 36 pixels wide. South is at the left of its front.
// Measured: the front, the heights, the band under the roof, the five rows of windows, the cupola and the two low
// houses beside it. Guessed: the back, the north end and what the low houses are for.
register("south-harbour-elevator", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall, L = -w / 2, F = -d / 2, plain = kit.facade({ on: "boards", paint: "white", trim: "white", bays: 0, foot: "boards", corners: true });
  const rect = [L, F, w / 2, d / 2], path = [[L, F], [w / 2, F], [w / 2, d / 2], [L, d / 2]];
  path.forEach((a, i) => kit.wall(a, path[(i + 1) % 4], high, plain));
  kit.gable(rect, high, record.rise, { along: "u", over: 0.9, skin: "tarroof/tar", trim: "brown" });
  const rows = (a, b, long) => {
    const on = kit.onWall(a, b);
    // The shadow of the eave, the band of lights and the dark board below it.
    kit.bar(on, 0, long, high - 1.1, high, 0.35, "plain/brown");
    kit.bar(on, 0, long, high - 5.3, high - 4.0, 0.3, "plain/brown");
    kit.bar(on, 0, long, high - 4.0, high - 1.1, 0.06, "plain/brown");
    const n = Math.round(long / 3.05), step = long / n;
    for (let i = 0; i < n; i++) kit.bar(on, i * step + 0.5, (i + 1) * step - 0.5, high - 3.8, high - 1.4, 0.12, "plain/white");
  };
  path.forEach((a, i) => { const b = path[(i + 1) % 4]; rows(a, b, Math.hypot(b[0] - a[0], b[1] - a[1])); });
  const front = kit.onWall(path[0], path[1]);
  // The dark row on the south half, the bays of the north half and the door between them.
  kit.bar(front, w * 0.09, w * 0.47, high - 11, high - 9.7, 0.05, "plain/weathered");
  for (const x of [0.475, 0.59, 0.71, 0.82, 0.935]) {
    kit.bar(front, w * x - 0.75, w * x + 0.75, 3.4, high - 5.3, 0.04, "plain/weathered");
    for (const z of [3.6, 8.6, 12.8, 17]) kit.bar(front, w * x - 0.75, w * x + 0.75, z, z + 2.9, 0.09, "plain/black");
  }
  kit.bar(front, w * 0.36, w * 0.41, 2.6, 6.4, 0.08, "plain/black");
  // The cupola, 9 m wide below and 4 m above.
  const c = L + w * 0.285, step = kit.facade({ on: "boards", paint: "brown", trim: "white", bays: 2, storeys: 1, first: 5.2, window: "sash" });
  const tower = (u, half, deep, z0, z1) => { const p = [[u - half, -deep], [u + half, -deep], [u + half, deep], [u - half, deep]]; p.forEach((a, i) => kit.wall(a, p[(i + 1) % 4], z1 - z0, step, { from: z0, foot: 0 })); };
  tower(c, 4.2, 4, high + 0.4, high + 6.4);
  kit.gable([c - 4.2, -4, c + 4.2, 4], high + 6.4, 0.8, { along: "u", over: 0.5, skin: "tarroof/tar", trim: "brown" });
  tower(c + 0.9, 1.9, 1.9, high + 7, high + 9);
  kit.pyramid([c + 0.9, 0], 4.4, high + 9, 1.2, { over: 0.3, skin: "tarroof/tar" });
  // The white house at the south end, whose roof falls to the north, and the open shed at the north end.
  const low = kit.facade({ on: "boards", paint: "white", trim: "white", bays: 0, foot: "boards" }), s = [L - 21, F + 3, L, d / 2 - 3];
  const [a, b, c2, e] = [[s[0], s[1]], [s[2], s[1]], [s[2], s[3]], [s[0], s[3]]];
  kit.wall(a, b, 9.6, low, { top: [[21, 9.6], [0, 12.4]] });
  kit.wall(c2, e, 9.6, low, { top: [[21, 12.4], [0, 9.6]] });
  kit.wall(e, a, 12.4, low);
  kit.plane([[s[0] - 0.5, s[1] - 0.7, 12.5], [s[2], s[1] - 0.7, 9.7], [s[2], s[3] + 0.7, 9.7], [s[0] - 0.5, s[3] + 0.7, 12.5]], "tarroof/tar");
  const n = [w / 2, F + 1, w / 2 + 19, d / 2 - 4];
  kit.wall([n[2], n[1]], [n[2], n[3]], 5.4, low);
  kit.wall([n[2], n[3]], [n[0], n[3]], 7.2, low);
  kit.lean([n[0], n[1], n[2], n[3]], 6.6, 7.6, { up: "back", over: 0.6, skin: "tarroof/tar" });
  for (let i = 0; i <= 6; i++) kit.post([n[0] + 0.4 + (i * 18.2) / 6, n[1] + 0.2], 0, 6.6, 0.5, "plain/white");
});
