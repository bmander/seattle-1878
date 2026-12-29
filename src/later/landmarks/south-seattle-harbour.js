// What stands south of King Street in the photographs FG of May 1896, FE of about 1900 and FD of about 1901.
//
// south-harbour-read: single timbers, planks, sheets of water and boards that were read by eye in a photograph.
// seattle/fits/fit_south_seattle_harbour.py turns their pixels into metres and writes them into data/later/south-seattle-harbour.json, by the id of the record:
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
