import { hallX, street, pitch, thickness, backWall, backDoor, breasts, crossDoor, furniture, kitchenDoor, largeDoors, offsets, rear, rooms, service, serving, sliding, wing } from "./residencePlan.js";
// The way up to the room in the tower of the Stetson and Post Block, in metres. The frame is
// that of the record: the front looks west to Second, x runs south to Marion, y east into the
// house, z up from the ground floor. It is the third of the five houses, the one with the tower.
//
// Measured, by seattle/fits/fit_stetson_post.py, is only what one sees from the street: the
// width of the house, its door and its floors, the tower and its roof with the round lights.
// The 1880 room list survives. We still have to infer the stairs, the partitions, the landings, the attic, that there ever
// was a room under the bell, and that somebody kept a phonograph in it. See docs/research/stetson-post.md.
const { PI, cos, sin, max, min, round } = Math;

export const SITE = { records: ["CO0286", "CO0295"], at: [-194.6, -290.2], turn: 269.2 };
export const FLOOR = -28; // the ground floor of the records
export const angle = (SITE.turn * PI) / 180;
const ca = cos(angle), sa = sin(angle);
export const outside = (x, y) => [SITE.at[0] + x * ca - y * sa, SITE.at[1] + x * sa + y * ca];
export const inside = (X, Y) => { const a = X - SITE.at[0], b = Y - SITE.at[1]; return [a * ca + b * sa, b * ca - a * sa]; };
// The years of the two records. In the last days of July 1889 the shops take the place of the stairs.
export const START = 1881.165, SWAP = 1889.61, GONE = 1919; // the row stood longer than the walk lasts

// The openings that the shell has, see later/landmarks/stetson-post.js.
export const gate = { x: [-2.69, -1.43], sill: 0.02, head: 2.32 };
export const oculus = { z: 14.05, r: 0.24 };
export const front = street; // the outside of the front wall

// The floors: the hall, the landing over it, the attic and the tower beside it, a gallery in
// the tower, and the little room under the bell.
export const levels = { hall: 0, upper: 4, attic: 7.15, gallery: 9.85, bell: 12.3 };
export const hall = { x: hallX, y: [rooms.front[2], rear], high: 3.75 };
export const upper = { ...hall, high: 6.9 };
// The front parlour behind the first door of the hall. The foot of the tower is its bay.
export const parlour = { x: rooms.front.slice(0, 2), y: rooms.front.slice(2), high: 3.6, door: [-3.33, -2.48], head: 2.3 };
export const attic = { x: [hall.x[0], parlour.x[1]], y: [-3.36, 5.2], high: 9.85 };

// A flight goes from its first riser in a direction, x or y, up or down along it. side has the
// two edges, n the risers, and the last riser leads onto the floor above.
const flight = (along, way, from, side, z, n, rise, tread) => ({ along, way, from, side, z, n, rise, tread, to: from + way * (n - 1) * tread, top: z + n * rise });
export const flights = {
  first: flight("y", 1, -2.73, [hall.x[0], hall.x[0]+0.95], 0, 22, 4 / 22, 0.25),
  second: flight("y", 1, -0.73, [hall.x[0], hall.x[0]+0.95], 4, 18, 0.175, 0.25),
};
const [first, second] = [flights.first, flights.second];

// The tower, from its middle: p to the south and q to the east.
export const tower = { mid: [1.12, -4.95], p: 1.47, q: 1.42 };
export const at = (p, q) => [tower.mid[0] + p, tower.mid[1] + q];
const [cx, cy] = tower.mid, X = (p) => cx + p, Y = (q) => cy + q;
export const arch = { x: [X(0.55), X(1.4)], head: 9.12, y: [Y(tower.q), attic.y[0]] }; // from the attic into the tower
export const bay = { x: [X(-1.4), X(1.4)], y: [Y(-tower.q), parlour.y[0]], head: 3.2 };
// The windows on the street that one can look through, as the middle, the half of the width,
// the sill and the head. Those of the tower have round heads on the third floor.
export const windows = {
  parlour: [-0.44, 0.44].map((p) => ({ x: X(p), half: 0.34, z: [0.95, 3.05] })),
  landing: { x: -2.06, half: 0.39, z: [4.48, 6.22] },
  tower: [-0.462, 0.462].map((p) => ({ x: X(p), half: 0.3, z: [7.55, 9.47] })),
  eye: { x: X(0), r: 0.3, z: 10.2 },
};
const well = -0.73; // p of the open side of the first flight in the tower, and q of its foot is -0.68
Object.assign(flights, {
  third: flight("y", 1, Y(-0.68), [X(-tower.p), X(well)], levels.attic, 8, 0.18, 0.2),
  fourth: flight("x", 1, X(well), [Y(0.72), Y(tower.q)], levels.attic + 1.44, 7, 0.18, 0.21),
  ladder: flight("y", -1, Y(0.65), [X(0.28), X(0.9)], levels.gallery, 11, 2.45 / 11, 0.13),
});
const { third, fourth, ladder } = flights;
export const landing = { x: [X(-tower.p), X(well)], y: [Y(0.72), Y(tower.q)], z: third.top };

// The floors in the tower and the attic with their holes, as [x0, x1, y0, y1].
export const boards = {
  attic: [[second.side[1], attic.x[1], attic.y[0], attic.y[1]], [attic.x[0], second.side[1], second.to, attic.y[1]], [attic.x[0], second.side[1], attic.y[0], 0.27]],
  gallery: [[X(-tower.p), X(tower.p), Y(-tower.q), Y(-0.1)], [X(well), X(tower.p), Y(-0.1), Y(0.72)], [fourth.to, X(tower.p), Y(0.72), Y(tower.q)]],
  upper: [[first.side[1], upper.x[1], ...upper.y], [upper.x[0], first.side[1], first.to, upper.y[1]], [upper.x[0], first.side[1], upper.y[0], -0.62]],
};

// The room under the bell. Its walls are upright for a little and then lean in as the roof does.
// rows has half the width, half the depth and the height of the lining at each bend.
export const hatch = { x: [X(0.24), X(0.94)], y: [ladder.to, Y(0.55)] };
const skin = 0.09; // from the roof to the boards within
export const rows = [[-0.12, 12.3], [-0.22, 12.95], [-0.4, 13.7], [-0.56, 14.45], [-0.68, 14.86]].map(([o, z]) => [1.57 + o - skin, 1.52 + o - skin, z]);
export const bellAt = (z) => {
  const i = max(1, rows.findIndex((r) => r[2] >= z)), [a, b] = [rows[i - 1], rows[i]], t = (z - a[2]) / (b[2] - a[2]);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
};
export const high = rows.at(-1)[2];

// What stands in it. The phonograph turns its back to the north light. high is the top of its stand.
export const machine = { at: at(-0.72, -0.04), half: [0.27, 0.25], high: 0.84 };
export const rack = { x: [X(-0.44), X(-0.08)], y: [Y(0.56), Y(1.02)], z: 0.6 };
export const trunk = { x: [X(0.28), X(0.9)], y: [Y(0.64), Y(1.06)], z: 0.42 };

// Where ?station= puts one down: before the machine. Then the turn to the left of east and the pitch.
export const stand = { at: [...at(-0.14, -0.08), levels.bell], turn: PI / 2, pitch: -0.8 };

// Oil lamps as [x, y, z of the flame, strength, the storey that it lights].
export const lamps = [
  [-1.42, -1.2, 2.05, 1.5, 0], [-1.42, 0.53, 6.0, 1.3, 1], [0.9, 1.1, 8.26, 1.5, 2], [X(1.3), Y(-0.75), 8.75, 0.8, 3], [X(-0.08), Y(0.06), levels.bell + 2.16, 1.15, 4], [X(1.3), Y(0.3), 11.5, 1.4, 3],
  // In the parlour one over the table, and the fire.
  [1.05, -2.75, 2.05, 1.75, 5], [2.58, -0.44, 0.4, 0.75, 5],
  [0.92, 2.61, 2.14, 1.85, 5], [2.58, 1.21, 0.4, 0.75, 5],
  [-1.28, 8.28, 2.01, 1.8, 0], [-1.37, 12.56, 2.04, 1.65, 0],
  [0.81, -3, 6.11, 1.45, 1], [0.81, 3.12, 6.11, 1.45, 1],
  [-1.88, -3.87, 6.15, 0.85, 1], [-2.02, 4.02, 6.13, 0.88, 1],
];
// Every window, for its light: middle, the way the light comes in, its area and its storey.
export const openings = [
  { at: [-2.06, front, 1.3], way: [0, 1], area: 2.6, storey: 0 },
  { at: [-2.06, front, 5.35], way: [0, 1], area: 1.3, storey: 1 }, { at: [X(0), Y(-tower.q), 2], way: [0, 1], area: 2.6, storey: 5 },
  { at: [X(0), Y(-tower.q), 8.45], way: [0, 1], area: 2, storey: 3 }, { at: [X(0), Y(-tower.q), 10.35], way: [0, 1], area: 0.3, storey: 3 },
  { at: [2.32, rear, 1.85], way: [0,-1], area: 1.7, storey: 5 },
  { at: [1.12, -6.37, 5.42], way: [0,1], area: 2.3, storey: 1 },
  ...[-1.53, 1.97].map(x => ({ at: [x, rear, 5.35], way: [0,-1], area: 1.4, storey: 1 })),
  ...[7.15, 9.32, 11.59, 13.76].map(y => ({ at: [wing[1], y, 1.58], way: [-1,0], area: 1.28, storey: 0 })),
  ...[[0, -1.09, 0, 1], [0, 1.09, 0, -1], [-1.13, 0, 1, 0], [1.13, 0, -1, 0]].map(([p, q, u, v]) => ({ at: [X(p), Y(q), oculus.z], way: [u, v], area: 0.3, storey: 4 })),
];

// --- Where one can stand. ---
// Floors as [x0, x1, y0, y1, height].
const treads = ({ along, way, from, side, z, n, rise, tread }) => Array.from({ length: n - 1 }, (_, k) => {
  const run = [from + way * k * tread, from + way * (k + 1) * tread].sort((a, b) => a - b);
  return [...(along === "y" ? [...side, ...run] : [...run, ...side]), z + (k + 1) * rise];
});
// The parts of a floor around the foot of a flight, where only its treads count.
const beside = ([a, b, c, d], { side, from, to, along }) => {
  const run = [from, to].sort((p, q) => p - q), [[e, f], [g, h]] = along === "y" ? [side, run] : [run, side];
  if (e >= b || f <= a || g >= d || h <= c) return [[a, b, c, d]];
  return [[a, e, c, d], [f, b, c, d], [max(a, e), min(b, f), c, g], [max(a, e), min(b, f), h, d]].filter((q) => q[1] - q[0] > 0.01 && q[3] - q[2] > 0.01);
};
// What stands in the parlour: [x0, x1, y0, y1, height].
export const parlourThings = {
  table: [0.55, 1.55, -3.25, -2.25, 0.76],
  settee: [-0.89, -0.19, -1.51, -0.01, 1.1], organ: [2.76, 3.33, -3.25, -2.05, 2.1], stool: [2.05, 2.45, -2.85, -2.45, 0.5],
  chair: [1.75, 2.45, -4.45, -3.75, 1.05], rocker: [-0.75, -0.1, -4.95, -4.25, 1.05], fern: [0.94, 1.3, -6.2, -5.84, 1.5], desk: [2.88, 3.33, -5.0, -3.95, 1.3],
};
// The other furniture on the way up: a stand for hats in the hall, a chest on the landing, a
// telescope and a bench at the windows of the tower.
export const hatStand = [-1.53, hall.x[1], -4.36, -3.62, 2.2], chest = [-1.53, hall.x[1], -4.95, -4.05, 0.86];
export const bench = [X(-0.62), X(1.4), Y(-tower.q), Y(-tower.q) + 0.38, 0.44], telescope = [X(0.34), X(0.74), Y(-0.98), Y(-0.6), 1.5];
const porch = [-3.11, -1.01, front - 1.13, front, 0];
export const floors = [
  ...beside([...hall.x, ...hall.y], first).map((b) => [...b, 0]), [gate.x[0], gate.x[1], front, hall.y[0], 0], porch,
  [...parlour.x, ...parlour.y, 0], [hall.x[1], parlour.x[0], ...parlour.door, 0], [...bay.x, ...bay.y, 0],
  ...[rooms.back, rooms.dining, rooms.kitchen].map(r => [...r, 0]),
  ...[rooms.main, rooms.second].map(r => [...r, levels.upper]),
  [...sliding, parlour.y[1], rooms.back[2], 0], [hall.x[1], parlour.x[0], ...backDoor, 0],
  ...[service, serving].map(x => [...x, rear, wing[2], 0]), [...kitchenDoor, rooms.dining[3], rooms.kitchen[2], 0],
  ...largeDoors.map(y => [hall.x[1], parlour.x[0], ...y, levels.upper]), [...bay.x, ...bay.y, levels.upper],
  ...Object.values(flights).flatMap(treads),
  ...boards.upper.map((b) => [...b, levels.upper]), ...boards.attic.map((b) => [...b, levels.attic]),
  [...arch.x, ...arch.y, levels.attic], [X(well), X(tower.p), Y(-tower.q), Y(tower.q), levels.attic], [X(-tower.p), X(well), Y(-tower.q), Y(-0.68), levels.attic],
  [...landing.x, ...landing.y, landing.z], ...boards.gallery.flatMap((b) => beside(b, ladder)).map((b) => [...b, levels.gallery]),
  // All of the bell but the hatch.
  [X(-1.1), X(1.1), Y(-1.1), hatch.y[0], levels.bell], [X(-1.1), hatch.x[0], hatch.y[0], Y(1.1), levels.bell], [hatch.x[1], X(1.1), hatch.y[0], Y(1.1), levels.bell], [...hatch.x, hatch.y[1], Y(1.1), levels.bell],
];
// What stands in the attic, in the same way.
export const attics = [[0.4, 1.35, 0.8, 1.45, 0.75], [0.9, 3.33, 2.1, 3, 1], [-0.65, 0.15, 2.3, 3, 0.85], [2.8, 3.33, -2.65, -0.4, 0.4], [2.95, 3.33, -0.1, 1.3, 2.7], [-0.7, -0.2, -3.3, -2.75, 1.6], [-1.9, -1, 2.35, 3, 1.1], [-3.2, -2.3, 2.45, 3, 1.2]].map(([a,b,c,d,h]) => c > 2 ? [a,b,c+2.14,d+2.14,h] : [a,b,c,d,h]);
// What is in the way, as [x0, x1, y0, y1, from, to].
const w = (x0, x1, y0, y1, from, to) => [x0, x1, y0, y1, from, to], T = 0.1;
const about = ([[a, b], [c, d]], from, to) => [w(a - T, a, c, d, from, to), w(b, b + T, c, d, from, to), w(a, b, c - T, c, from, to), w(a, b, d, d + T, from, to)];
const [near, far] = [at(-0.86, -0.82), at(0.92, 0.86)], M = 0.16; // how near one comes to a wall
export const margin = M;
// A partition, in plan, split at the clear openings.
function partition(x, y, from, to, cuts = [], alongX = true) {
  const [a, b] = alongX ? x : y, ends = [a, ...cuts.flat(), b];
  const result = [];
  for (let i = 0; i < ends.length; i += 2) {
    const run = [ends[i], ends[i + 1]];
    result.push([...(alongX ? [...run, ...y] : [...x, ...run]), from, to]);
  }
  return result;
}
export const solids = [
  w(-pitch/2,hall.x[0],...hall.y,-1,6.9), w(parlour.x[1],pitch/2,...hall.y,-1,6.9),
  ...partition([hall.x[1],parlour.x[0]],hall.y,-1,3.75,[parlour.door,backDoor],false),
  ...partition([hall.x[1],parlour.x[0]],hall.y,4,6.9,largeDoors,false),
  ...partition(parlour.x,[parlour.y[1],rooms.back[2]],0,3.6,[sliding]),
  ...partition(attic.x,[rear,backWall],0,3.6,[service,serving]),
  ...partition(wing.slice(0,2),[rooms.dining[3], rooms.kitchen[2]],0,2.65,[kitchenDoor]),
  w(wing[0]-thickness,wing[0],...wing.slice(2),0,2.65), w(wing[1],wing[1]+thickness,...wing.slice(2),0,2.65),
  w(...wing.slice(0,2),wing[3],wing[3]+thickness,0,2.65),
  w(...attic.x,rear,backWall,4,6.9), w(...parlour.x,rooms.main[3],rooms.second[2],4,6.9),
  ...[[rooms.small[3],rooms.small[3]+thickness],[rooms.bath[2]-thickness,rooms.bath[2]]].flatMap(y => partition(hall.x,y,4,6.9,[crossDoor])),
  ...breasts,
  ...[sliding[0],sliding[1]-.23].map(x=>w(x,x+.23,parlour.y[1],rooms.back[2],0,2.64)),
  w(kitchenDoor[1]-.05,kitchenDoor[1]+.01,rooms.kitchen[2],rooms.kitchen[2]+.91,0,2.2),
  ...Object.entries(furniture).flatMap(([key, boxes]) => {
    const z = ["back","dining","kitchen"].includes(key) ? 0 : levels.upper;
    return boxes.map(r => [...r,z,z+1.8]);
  }),
  w(hall.x[0], gate.x[0], front, hall.y[0], -1, 3.75), w(gate.x[1], hall.x[1], front, hall.y[0], -1, 3.75), w(...hall.x, front, hall.y[0], 4, 6.9),
  // Beside the first flight and behind it, beside the second, and the rail over the first.
  w(first.side[1], first.side[1] + 0.04, first.from + 0.1, first.to, 0, 1.6), w(...first.side, first.to, first.to + 0.08, 0, 3.6),
  w(first.side[1], first.side[1] + 0.04, first.from + 0.1, first.to, 2, 3.9), w(second.side[1], second.side[1] + 0.05, second.from + 0.1, first.to, 4, 7.05), w(second.side[1], second.side[1] + 0.05, first.to, second.to, 6.25, 7.05),
  // The leaf of the front door that stands into the hall. The other lies against the wall.
  w(-1.46, -1.4, hall.y[0], hall.y[0] + 0.62, 0, 2.3),
  // The parlour, its bay, the leaf of its door and what stands there.
  ...partition(parlour.x,[front,parlour.y[0]],-1,6.9,[bay.x]), ...about([bay.x, bay.y], -1, 6.9).slice(0, 3),
  w(parlour.x[0], parlour.x[0] + 0.12, parlour.door[1], parlour.door[1] + 0.84, 0, 2.3), ...Object.values(parlourThings).map(([a, b, c, d, z]) => w(a, b, c, d, 0, z)),
  w(...hatStand.slice(0, 4), 0, 2.2), w(...chest.slice(0, 4), levels.upper, levels.upper + 0.86),
  // The attic, and the rail round its stairs.
  ...about([attic.x, attic.y], levels.attic, 9.9).slice(0, 2), w(...attic.x, attic.y[1], attic.y[1] + T, levels.attic, 9.9),
  w(attic.x[0], arch.x[0], attic.y[0] - 0.05, attic.y[0], levels.attic, 9.9), w(arch.x[1], attic.x[1], attic.y[0] - 0.05, attic.y[0], levels.attic, 9.9),
  w(second.side[1], second.side[1] + 0.05, 0.27, second.to - 0.1, levels.attic - 0.2, 8.1), w(...second.side, 0.22, 0.27, levels.attic - 0.2, 8.1),
  // The tower below the bell.
  w(X(-tower.p) - T, X(-tower.p), Y(-1.5), Y(1.5), levels.attic, 12.1), w(X(tower.p), X(tower.p) + T, Y(-1.5), Y(1.5), levels.attic, 12.1), w(X(-1.5), X(1.5), Y(-tower.q) - T, Y(-tower.q), levels.attic, 12.1),
  w(X(-1.5), arch.x[0], Y(tower.q), Y(tower.q) + 0.04, levels.attic, 12.1), w(arch.x[1], X(1.5), Y(tower.q), Y(tower.q) + 0.04, levels.attic, 12.1), w(...arch.x, Y(tower.q), Y(tower.q) + 0.04, levels.gallery, 12.1),
  w(...bench.slice(0, 4), levels.attic, levels.attic + 0.44), w(...telescope.slice(0, 4), levels.attic, levels.attic + 1.5),
  // Its first flight, the space under the second, and the rails of the gallery.
  w(X(well), X(well) + 0.04, third.from + 0.1, Y(0.72), levels.attic, 9.6), w(X(well), fourth.to - 0.02, Y(0.72) - 0.04, Y(0.72), levels.attic, 9.7), w(fourth.to - 0.04, fourth.to, Y(0.72), Y(tower.q), levels.attic, 8.8),
  w(X(well), X(well) + 0.03, Y(-0.1), Y(0.72), levels.gallery, 10.8), w(X(well), fourth.to - 0.1, Y(0.7), Y(0.72), levels.gallery, 10.8), w(X(-tower.p), X(well), Y(-0.13), Y(-0.1), levels.gallery, 10.8),
  // The ladder stands free. One goes round it, and up from its foot alone.
  w(ladder.side[0] - 0.04, ladder.side[0], ladder.to, ladder.from - 0.12, levels.gallery, 12.2), w(...ladder.side, ladder.to - 0.04, ladder.to, levels.gallery, 12),
  // The room under the bell, as far as a head goes under its slopes, and the rail of its hatch.
  w(near[0] - 1, near[0] - M, Y(-2), Y(2), levels.bell, 15), w(far[0] + M, far[0] + 1, Y(-2), Y(2), levels.bell, 15), w(X(-2), X(2), near[1] - 1, near[1] - M, levels.bell, 15), w(X(-2), X(2), far[1] + M, far[1] + 1, levels.bell, 15),
  w(hatch.x[0] - 0.03, hatch.x[0], hatch.y[0] + 0.32, hatch.y[1], levels.bell - 0.3, 13.1), w(hatch.x[0] - 0.03, hatch.x[1], hatch.y[1], hatch.y[1] + 0.03, levels.bell - 0.3, 13.1),
  w(machine.at[0] - machine.half[0], machine.at[0] + machine.half[0], machine.at[1] - machine.half[1], machine.at[1] + machine.half[1] + 0.08, levels.bell, 13.4),
  ...attics.map(([a, b, c, d, h]) => w(a, b, c, d, levels.attic, levels.attic + h)),
  w(...rack.x, ...rack.y, levels.bell, 13.3), w(...trunk.x, ...trunk.y, levels.bell, 13),
];

// --- The way in from the street, which the fire of 1889 did not take but the shops did. ---
const line = { step: front - 1.13, landing: [-9.05, -10.55, -2.1], wall: front - 7.86, c: -2.06, half: 0.61 };
const outer = (v0, z0, v1, z1, n, x, z = (k) => z0 + ((z1 - z0) * (k + 1)) / n, m = n - 1) => Array.from({ length: m }, (_, k) => [...x, ...[v0 + ((v1 - v0) * k) / m, v0 + ((v1 - v0) * (k + 1)) / m].sort((a, b) => a - b), z(k)]);
const doors = offsets.map(x => x + line.c);
const posts = (c) => [-0.89, 0.89].map((s) => w(c + s - 0.19, c + s + 0.19, front - 0.85, front, -0.5, 3));
const house = offsets.flatMap(x => [
  w(x - pitch / 2, x + gate.x[0], front, front + 0.1, -1, 3.75),
  w(x + gate.x[1], x + bay.x[0], front, front + 0.1, -1, 3.75),
  w(x + bay.x[1], x + pitch / 2, front, front + 0.1, -1, 3.75),
  ...[-1, 1].map(s => w(x + 1.12 + s*1.5 - 0.08, x + 1.12 + s*1.5 + 0.08, front - 1.14, front, -1, 3.75)),
  w(x - 0.45, x + 2.69, front - 1.14, bay.y[0], -1, 3.75),
]);
// The long stair to Second. foot is the height of the walk before it.
export function stairs(foot) {
  const x = [line.c - line.half, line.c + line.half], [near, far, z] = line.landing, low = min(-4.37, foot), end = line.wall + 0.1, n = round((z - low) / 0.185);
  return {
    floors: [...outer(line.step, 0, near, z, 11, x), [...x, far, near, z], ...outer(far, z, end, low, n, x), [x[0], x[1], end - 0.7, end, low]],
    solids: [...posts(line.c), ...[[x[0] - 0.1, x[0]], [x[1], x[1] + 0.1]].map((q) => w(...q, end - 0.1, line.step, -9, 1.2)), ...[porch[0], porch[1]].map((e) => w(e - 0.03, e + 0.03, porch[2], front, -1, 1)), ...[[porch[0], x[0]], [x[1], porch[1]]].map((q) => w(...q, porch[2] - 0.03, porch[2] + 0.03, -1, 1))],
  };
}
// The terrace over the shops, and the stair on Marion.
export function terrace(foot) {
  const o = 18.53, x = [17.58, o], low = max(-4.4, foot), rest = [-3.05, -2.07, -2.08];
  const down = (v0, z0, v1, z1) => { const n = max(2, round((z0 - z1) / 0.19)); return outer(v0, z0, v1, z1, n, x, (k) => z0 + ((z1 - z0) * (k + 1)) / n, n); };
  return {
    floors: [[-17, 17.83, -7.75, front, 0], [17.23, o, -7.6, -6.1, -0.16], ...down(-6.1, -0.16, rest[0], rest[2]), [...x, rest[0], rest[1], rest[2]], ...down(rest[1], rest[2], 0.55, low), [...x, 0.55, 1.1, low]],
    solids: [...house, ...doors.flatMap(posts), w(o - 0.1, o, -7.6, 0.55, -5, 1), w(17.48, 17.58, -6.1, 0.55, -5, 1), w(16.9, o, -7.6, -7.5, -1, 1), w(17.58, 17.83, -6.1, front, -1, 1)],
  };
}
export const reach = { x: [-17.6, 18.9], y: [-14, 15.1] };
