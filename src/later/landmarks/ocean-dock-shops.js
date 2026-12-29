// The shops at the mill on Yesler's wharf, as photograph CA has them from the south-west in 1882.
//
// cps-boiler-works: the Seattle Boiler Works. A square front of two floors stands before the west half of
// the south end, a tall wall of boards before the east half, and a low gabled shop runs back from them.
// cps-hide-store: the hide store beside it. The wall of boards goes on at the same height, with an open
// bay below, and the east corner is lower and white.
// The heights and the widths are measured. The north ends are guessed.
import { register } from "./index.js";
import { gap, hall, onDeck } from "./works-parts.js";

const boards = (kit, more = {}) => kit.facade({ on: "boards", paint: "weathered", trim: "weathered", window: "none", foot: "boards", bays: 0, ...more });

register("cps-boiler-works", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, s = -w / 2, plain = boards(kit, { storeys: 1, first: 3.2 });
  // The shop behind, its ridge along the length.
  const shop = hall(kit, { at: [2.4, 0], size: [w - 4.8, d], high: 3.2, rise: 3, along: "u", facade: plain });
  gap(kit, shop.path[0], shop.path[1], 6, { wide: 3, high: 2.8 });
  // The front of two floors: two windows over a window and a door, all trimmed white.
  const x = d / 2 - 5.8, house = [[s, x], [s + 4.8, x], [s + 4.8, d / 2], [s, d / 2]];
  house.forEach((p, i) => kit.wall(p, house[(i + 1) % 4], 6, boards(kit, { storeys: 2, first: 3, trim: "white" })));
  kit.flat(house, 5.7, "tarroof/tar");
  const p = kit.onWall([s, d / 2], [s, x]);
  const window = (at, sill, wide, high) => {
    kit.bar(p, at - wide / 2 - 0.14, at + wide / 2 + 0.14, sill - 0.14, sill + high + 0.14, 0.06, "plain/white");
    kit.quad(p(at - wide / 2, sill, 0.07), p(at + wide / 2, sill, 0.07), p(at + wide / 2, sill + high, 0.07), p(at - wide / 2, sill + high, 0.07), "plain/black");
  };
  kit.fine(() => { window(1.3, 3.7, 0.85, 1.4), window(3.8, 3.7, 0.85, 1.4), window(1.2, 0.8, 1.2, 1.3), window(4.1, 0.05, 1, 2.1); });
  // The tall wall of boards.
  const wall = [[s, -d / 2], [s + 4.8, -d / 2], [s + 4.8, x], [s, x]];
  wall.forEach((a, i) => kit.wall(a, wall[(i + 1) % 4], 6.9, boards(kit, { storeys: 1, first: 6.9 })));
  kit.flat(wall, 6.6, "tarroof/tar");
});

register("cps-hide-store", (kit, record, plan) => {
  onDeck(kit);
  const { w, d } = plan.q, s = -w / 2, split = -d / 2 + 2.6;
  const tall = [[s, split], [w / 2, split], [w / 2, d / 2], [s, d / 2]], low = [[s, -d / 2], [w / 2, -d / 2], [w / 2, split], [s, split]];
  tall.forEach((a, i) => kit.wall(a, tall[(i + 1) % 4], 6.9, boards(kit, { storeys: 1, first: 6.9 })));
  kit.flat(tall, 6.6, "tarroof/tar");
  low.forEach((a, i) => i !== 2 && kit.wall(a, low[(i + 1) % 4], 5.6, boards(kit, { storeys: 1, first: 5.6, paint: "white", trim: "white" })));
  kit.flat(low, 5.3, "tarroof/tar");
  gap(kit, [s, d / 2], [s, split], 3.2, { wide: 4.6, high: 2.8 });
});
