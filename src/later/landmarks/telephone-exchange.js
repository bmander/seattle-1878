// The house at the southwest corner of Second and Cherry, from outside. What is within, the
// signs and the wires stand in src/exchange, and both take their measures from
// src/exchange/exchangePlan.js.
//
// The Sanborn maps of 1884 and 1888 give the plan, two storeys of wood with a flat roof, a room
// on the corner, and a narrow one behind it on Cherry. Polk's directory of 1887 has the Sunset
// Telephone Company and the Western Union at this corner. No photograph of it is known to us, so
// the windows, the door on Second, the cornice and the paint are guesses. The room on the corner
// has real openings (hollow in the record), so all faces look out.
import { register } from "./index.js";
import { door, house, room, windows } from "../../exchange/exchangePlan.js";
import { stoop } from "../../exchange/exchangeFloors.js";

register("telephone-exchange", (kit) => {
  // From the frame of the house: u is north of the middle and v west of it.
  const h = house.l[1], d = house.s[1], { first, eave } = house;
  const wood = kit.facade({ on: "clapboard", paint: "tan", trim: "cream", storeys: 1, first, bays: 0, window: "sash", lit: 0.5, foot: "boards" }), plain = { ...wood, corners: false };
  const face = (a, b) => ({ a, b, at: (x) => [a[0] + ((b[0] - a[0]) * x) / Math.hypot(b[0] - a[0], b[1] - a[1]), a[1] + ((b[1] - a[1]) * x) / Math.hypot(b[0] - a[0], b[1] - a[1])], on: kit.onWall(a, b) });
  const front = face([-h, -d], [h, -d]), north = face([h, -d], [h, d]), west = face([h, d], [-h, d]), south = face([-h, d], [-h, -d]);
  const piece = (w, x0, x1, z0, z1, look = plain, more = {}) => x1 - x0 > 0.01 && z1 > z0 && kit.wall(w.at(x0), w.at(x1), z1 - z0, look, { from: z0, relief: look !== plain, ...more });
  const deep = -2.2; // below the ground on every side

  // --- The corner room, a wall with holes in it. Each hole is [from, to, sill, head].
  const span = ({ at, wide, low, high }, x) => [...[x(at - wide / 2), x(at + wide / 2)].sort((a, b) => a - b), low, high];
  const holesOf = (w, x0, x1, holes) => {
    let x = x0;
    for (const [from, to, low, high] of holes) {
      piece(w, x, from, 0, first, plain, { foot: deep });
      piece(w, from, to, high, first);
      piece(w, from, to, 0, Math.max(low, 0.005), plain, { foot: deep });
      x = to;
    }
    piece(w, x, x1, 0, first, plain, { foot: deep });
    kit.fine(() => {
      for (const [from, to, low, high] of holes) {
        for (const p of [from - 0.11, to]) kit.bar(w.on, p, p + 0.11, low > 0 ? low : 0, high + 0.11, 0.035, "plain/cream", { top: false });
        kit.bar(w.on, from - 0.16, to + 0.16, high + 0.11, high + 0.18, 0.11, "plain/cream");
        if (low > 0.1) { kit.bar(w.on, from - 0.15, to + 0.15, low - 0.09, low, 0.1, "plain/cream"); kit.bar(w.on, from + 0.05, to - 0.05, 0.12, low - 0.16, 0.03, "boards/cream"); }
      }
    });
  };
  const alongFront = (l) => l + h, alongCherry = (s) => d - s;
  const split = alongFront(room.l[0]), back = alongCherry(room.s[0]);
  piece(front, 0, split, 0, first, { ...wood, bays: 2, door: 0 }, { foot: deep }); // the stair to the lodgings, and a window
  holesOf(front, split, 2 * h, [span(windows.east[0], alongFront), [alongFront(door.l - door.wide / 2), alongFront(door.l + door.wide / 2), 0, door.transom]]);
  holesOf(north, 0, back, windows.north.map((w) => span(w, alongCherry)).sort((a, b) => a[0] - b[0]));
  piece(north, back, 2 * d, 0, first, { ...wood, bays: 2, door: 0 }, { foot: deep }); // the office of the Puget Sound Telegraph on Cherry
  piece(west, 0, 2 * h, 0, first, plain, { foot: deep });
  piece(south, 0, 2 * d, 0, first, { ...wood, bays: 2 }, { foot: deep });

  // --- The lodgings upstairs, the cornice and the roof.
  const high = eave - first, up = { ...wood, first: high };
  piece(front, 0, 2 * h, first, eave, { ...up, bays: 4 });
  piece(north, 0, 2 * d, first, eave, { ...up, bays: 4 });
  piece(west, 0, 2 * h, first, eave, { ...up, bays: 1 });
  piece(south, 0, 2 * d, first, eave, { ...up, bays: 3 });
  kit.quad([-h, -d, eave + 0.02], [h, -d, eave + 0.02], [h, d, eave + 0.02], [-h, d, eave + 0.02], "tarroof/tar");
  const top = 0.75; // the two fronts hide the roof
  piece(front, 0, 2 * h, eave, eave + top);
  piece(north, 0, 2 * d, eave, eave + top);
  kit.quad([h, -d + 0.12, eave], [-h, -d + 0.12, eave], [-h, -d + 0.12, eave + top], [h, -d + 0.12, eave + top], "boards/weathered");
  kit.quad([h - 0.12, d, eave], [h - 0.12, -d, eave], [h - 0.12, -d, eave + top], [h - 0.12, d, eave + top], "boards/weathered");
  kit.cornice([front.a, front.b, north.b], eave + top - 0.62, { high: 0.62, out: 0.5, skin: "cream", style: "bracket", closed: false });
  kit.fine(() => {
    kit.band([front.a, front.b, north.b], first - 0.08, first + 0.12, 0.1, "plain/cream", { closed: false });
    for (const [w, x] of [[front, 0], [front, 2 * h - 0.14], [north, 0], [north, 2 * d - 0.14], [front, split - 0.07], [north, back - 0.07]]) kit.bar(w.on, x, x + 0.14, 0, x === split - 0.07 || x === back - 0.07 ? first - 0.08 : eave, 0.035, "plain/cream", { top: false });
    kit.eaves([west.a, west.b, south.b], eave + 0.12, { trim: "weathered", deep: 0.2, over: 0, closed: false });
  });
  // A chimney for the stoves, and the step at the door while the street lies low.
  kit.chimney([-1.1, -4.2], eave - 0.1, eave + 1.9, { wide: 0.55, deep: 0.5, skin: "brick/darkbrick" });
  kit.box([stoop.l[0], -stoop.s[1], -1.1], [stoop.l[1], -d, stoop.z], "deck/plank");
});
