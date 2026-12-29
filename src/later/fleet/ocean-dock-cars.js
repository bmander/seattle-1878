// The freight cars on the City Dock in photograph BW, about the spring of 1888. The arch of the
// name, the words uphill on the right, the open doors and the order of the cars are read
// there. Of the numbers only 7322 can be read, the others are left out. The two tank cars are
// long plain cylinders on flat cars. Their far ends and the brakes are drawn as was usual.
import { both } from "./kit.js";
import { wharfCar } from "./king-street-cars.js";

function tankCar(under) {
  return (b, o, fine) => {
    const h = o.long / 2, z = o.floor, r = o.round, y = z + 0.12 + r, n = fine ? 18 : 10;
    under(b, { ...o, shaft: 1.2 }, fine);
    b.box("board", [-h, h], [-o.wide / 2, o.wide / 2], [z - 0.02, z + 0.06]);
    b.turned("claret", [-h + 0.45, 0, y], [h - 0.45, 0, y], [[0, 0], [0, r * 0.92], [0.012, r], [0.988, r], [1, r * 0.92], [1, 0]], n);
    if (!fine) return;
    // Seams of the plates, the saddles, and the irons that hold the tank down.
    for (let i = 1; i < 6; i++) { const s = -h + 0.45 + ((o.long - 0.9) * i) / 6; b.turned("iron", [s - 0.03, 0, y], [s + 0.03, 0, y], [[0, r + 0.012], [1, r + 0.012]], n); }
    for (const s of [-h * 0.62, 0, h * 0.62]) b.box("board", [s - 0.14, s + 0.14], [-r * 0.9, r * 0.9], [z + 0.06, z + 0.42]);
    b.turned("iron", [0, 0, y + r - 0.04], [0, 0, y + r + 0.22], [[0, 0.26], [1, 0.26], [1, 0]], 12);
    for (const side of both) for (let i = 0; i <= 6; i++) { const s = -h + 0.15 + ((o.long - 0.3) * i) / 6; b.box("board", [s - 0.05, s + 0.05], [side * (o.wide / 2 - 0.09) - 0.05, side * (o.wide / 2 - 0.09) + 0.05], [z + 0.06, z + 0.55]); }
    for (const side of both) b.box("cream", [-h, h], [side * (o.wide / 2 - 0.02) - 0.03, side * (o.wide / 2 - 0.02) + 0.03], [z - 0.1, z + 0.09]);
  };
}
const base = { gauge: "standard", long: 10.3, base: 6.9, wide: 2.65, beam: 2.65, floor: 1.15, high: 2.1, paint: "claret", ink: "#e4dfd0", gap: 1.1, look: "photograph BW" };
const words = "AIR BRAKE|EXPRESS FREIGHT";
export const dockCars = (under) => ({
  ...Object.fromEntries(Object.entries({
    "cps-dock-shut": { freight: words },
    "cps-dock-7322": { number: "7322" },
    "cps-dock-open": { door: "open", freight: words },
    "cps-dock-laden": { door: "open", load: true },
    "cps-dock-plain": {},
    "cps-dock-right": { door: "open", nameAt: 2.9 },
    "cps-dock-weight": { door: "open", weight: "CAPT|WT" },
  }).map(([name, more]) => [name, { ...base, draw: wharfCar(under), ...more }])),
  "cps-dock-tank": { ...base, draw: tankCar(under), long: 10.2, high: 1.7, round: 0.78, gap: 1.1 },
});
