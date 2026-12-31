// The King County Court House from its front door to the lookout on top, in metres. The frame is
// that of the record: x runs south along the front on Seventh, y east into the house, z up from
// the floor of the basement storey. later/landmarks/court-house.js has the outside.
//
// Measured, off the Sanborn map of 1893: the hall through the length of the house, the way in
// with its two flights, the stair in the middle that parts to both sides, the ring of eight piers
// under the cupola and the two openings that light the hall. Off photographs: the first floor and
// the second after the windows, the course at the foot of the columns and the arches under them,
// the heights of the tower, the stair house within its columns with windows in it, and the open lantern.
// West Shore of 30 November 1889 lists the rooms and has the main stair run up to the dome.
// Guessed: the steps above the second floor, everything within the tower and the dome, the rooms
// behind the doors and which door is whose. docs/research/king-county-court-house.md says it one by one.
const { PI, cos, sin, hypot, floor } = Math;

export const SITE = { record: "LH0004", at: [319.6, -839.7], turn: 268.9 };
export const FLOOR = 31.54; // the basement storey, 0.3 above the lawn
export const angle = (SITE.turn * PI) / 180;
const ca = cos(angle), sa = sin(angle);
export const outside = (x, y) => [SITE.at[0] + x * ca - y * sa, SITE.at[1] + x * sa + y * ca];
export const inside = (X, Y) => { const a = X - SITE.at[0], b = Y - SITE.at[1]; return [a * ca + b * sa, b * ca - a * sa]; };
// The county moved in on 6 June 1891. It stayed until 1916, longer than the walk lasts.
export const START = 1891.43;

// The floors: the front door, the offices, the court rooms, the foot of the tower, the open
// gallery behind its columns, the room of the clock and the lookout in the lantern.
export const levels = { door: 0, offices: 3.1, courts: 7.6, tower: 14, bridge: 21.87, gallery: 24.3, clock: 33.2, shelf: 37.2, lookout: 41.1 };
export const slab = 0.32; // how thick a floor is
export const tower = [0.4, -3.4]; // its middle
const [tx, ty] = tower;
// A ring of eight corners with flat sides to the four streets, by how far its sides are off.
export const eight = (apothem) => Array.from({ length: 8 }, (_, i) => { const w = ((i + 0.5) * PI) / 4, r = apothem / cos(PI / 8); return [tx + r * cos(w), ty + r * sin(w)]; });

// --- The halls. ---
export const mid = 0.25; // of the way in
export const portico = { x: [-9.2, 9.5], y: [-21, -17], open: [-4.4, 0, 4.4].map((d) => [0.15 + d - 1.35, 0.15 + d + 1.35]), high: 2.78 };
export const gate = { x: [-1.2, 1.5], head: 2.6 }; // the front door
export const leaf = 1.3; // each half of the door, which stands open inward
export const light = { x: [-1.6, 1.9], z: [3.3, 6.5] }; // the window over it, which leads out on the portico
export const front = { face: -17, back: -16.55 };
export const entry = { x: [-2.1, 2.6], y: [front.back, -8.96], high: 7.25 };
export const rotunda = { x: [-5.05, 5.85], y: [-8.9, -1.2] };
export const wings = [[-27.5, -5.05], [5.85, 28.05]];
export const wing = { y: [-5.75, -1.2] };
export const ceilings = { offices: 7.28, courts: 13.68 };
export const wells = [[-13.9, -8.6], [8.9, 14.2]]; // openings in the floor above, under a skylight
export const well = { y: [-5.2, -1.75] };
export const ends = { half: 1.05, sill: 1.1, head: 3.45 }; // the windows at both ends of a hall, over its floor
export const pier = 0.46; // half of its width
// The piers that one sees. The two at the back stand in the rooms behind the hall.
export const piers = [[-2.26, -5.45], [2.26, -5.45], [-5.45, -2.26], [5.45, -2.26], [-5.45, 2.26], [5.45, 2.26]].map(([p, q]) => [tx + p, ty + q]);

// --- The stairs. A flight goes up from the middle of its first riser at `from` along the
// direction `way`. half is half its width, and its last riser leads onto the floor above. ---
const flight = (from, way, half, z, top, n, tread) => ({ from, way, half, z, top, n, rise: (top - z) / n, tread, run: (n - 1) * tread });
const { door, offices, courts, tower: foot, bridge, gallery, clock, shelf, lookout } = levels;
const [N, S, E, W] = [[-1, 0], [1, 0], [0, 1], [0, -1]];
const at = (p, q) => [tx + p, ty + q];
// The square stair within the walls of the stair house climbs side by side, five of them.
const turnIn = 1.04, out = 2.5, rung = (clock - gallery) / 5;
const around = [[[out, turnIn], W], [[turnIn, -out], N], [[-out, -turnIn], E], [[-turnIn, out], S], [[out, turnIn], W]];
// The landings on the way: in the way in, and where either main stair parts.
export const rests = { entry: offices * 6 / 16, first: offices + (courts - offices) * 13 / 22, second: courts + (foot - courts) * 21 / 31 };
export const flights = {
  steps: flight([mid, -15.3], E, 2.35, door, rests.entry, 6, 0.3),
  stairs: flight([mid, -11.66], E, 2.35, rests.entry, offices, 10, 0.3),
  first: flight([tx, -6.4], E, 1.8, offices, rests.first, 13, 0.25),
  firstNorth: flight([tx - 1.8, -2.3], N, 1.1, rests.first, courts, 9, 0.25),
  firstSouth: flight([tx + 1.8, -2.3], S, 1.1, rests.first, courts, 9, 0.25),
  second: flight([tx, -8.2], E, 1.5, courts, rests.second, 21, 0.24),
  secondNorth: flight([tx - 1.8, -2.3], N, 1.1, rests.second, foot, 10, 0.24),
  secondSouth: flight([tx + 1.8, -2.3], S, 1.1, rests.second, foot, 10, 0.24),
  // Round the walls of the tower.
  west: flight(at(-1.54, -4.3), S, 0.5, foot, foot + (bridge - foot) / 3, 13, 0.2567),
  south: flight(at(4.3, -1.54), E, 0.5, foot + (bridge - foot) / 3, foot + ((bridge - foot) * 2) / 3, 13, 0.2567),
  east: flight(at(1.54, 4.3), N, 0.5, foot + ((bridge - foot) * 2) / 3, bridge, 13, 0.2567),
  // From the bridge into the stair house, and up in it.
  bridge: flight(at(-1.5, out), S, 0.45, bridge, gallery, 12, 0.25),
  ...Object.fromEntries(around.map(([[p, q], way], i) => [`turn${i + 1}`, flight(at(p, q), way, 0.45, gallery + i * rung, gallery + (i + 1) * rung, 9, 0.26)])),
  // In the dome: along its north side to a shelf, and a ladder with steps from there.
  dome: flight(at(-1.9, 2.66), W, 0.4, clock, shelf, 20, 0.24),
  ladder: flight(at(0, -1.04), E, 0.35, shelf, lookout, 15, 0.13),
};
export const alongFlight = ({ from, way }, x, y) => { const a = x - from[0], b = y - from[1]; return [a * way[0] + b * way[1], b * way[0] - a * way[1]]; };
// A point of a flight from the way along it, across it to the left, and up from its foot.
export const onFlight = ({ from, way, z }, s, c, h) => [from[0] + way[0] * s - way[1] * c, from[1] + way[1] * s + way[0] * c, z + h];

// --- The tower. ---
export const drum = { in: 4.85, out: 5.31, eye: { z: 21.5, r: 0.75 } }; // its walls, and the round windows in all eight
export const stairHouse = { in: 2.95, out: 3.23, door: { half: 0.52, head: 26.45 }, windows: { half: 0.42, z: [25.45, 27.5] } };
export const balcony = { edge: 4.85, ceiling: 30.02 };
// The inside of the dome, as [r, z], a hand within its tin.
export const dome = [[5.3, 33.2], [5.15, 35.3], [4.7, 37], [3.85, 38.4], [2.75, 39.7], [2.1, 40.2], [2.1, 40.78]];
export const domeAt = (z) => { const i = Math.max(1, dome.findIndex(([, h]) => h >= z)), [[r, a], [s, b]] = [dome[i - 1], dome[i] ?? dome.at(-1)]; return b > a ? r + ((s - r) * (z - a)) / (b - a) : s; };
export const dial = { z: 34.76, r: 1.2, at: 4.72, half: 1.4 }; // the backs of the four clocks
export const clockTime = [7.4 / 12, 0.4].map((share) => share * 2 * PI); // 24 minutes past seven, as the outside has it: the hour hand and the other
export const lantern = { r: 1.5, sill: 41.85, head: 43.4 }; // the posts, the ledge at their feet and the roof

// --- Where one can stand. Floors are [height, outline], and holes in them [outline]. Where
// something to climb is less than a man over a floor, the floor does not count. ---
const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const box = (p0, p1, q0, q1) => rect(tx + p0, tx + p1, ty + q0, ty + q1);
const shape = (list) => list.map(([p, q]) => at(p, q));
const { first, firstNorth, second, secondNorth } = flights;
export const landings = {
  entry: rect(...entry.x, -13.8, -11.66), first: rect(tx - 1.8, tx + 1.8, first.from[1] + first.run, wing.y[1]), second: rect(tx - 1.8, tx + 1.8, second.from[1] + second.run, wing.y[1]),
};
// The corner of the tower between two flights, turned by quarters.
const turned = (list, k) => list.map(([p, q]) => [[p, q], [-q, p], [-p, -q], [q, -p]][k]);
const corner = [[1.54, -4.85], [2.009, -4.85], [4.85, -2.009], [4.85, -1.54], [3.8, -1.54], [1.54, -3.8]];
const nook = [[1.04, -2.95], [1.222, -2.95], [2.95, -1.222], [2.95, -1.04], [2.05, -1.04], [1.04, -2.05]];
export const corners = [0, 1, 2].map((k) => ({ z: foot + ((k + 1) * (bridge - foot)) / 3, path: shape(turned(corner, k)) }));
export const nooks = [0, 3, 2, 1].map((k, i) => ({ z: gallery + (i + 1) * rung, path: shape(turned(nook, k)) }));
export const gangway = shape([[-1.5, 3.84], [-3.34, 2], [-1.5, 2]]);
export const ledge = shape([[-2.3, -2.1], [-1.5, -2.9], [0.45, -2.9], [0.45, -1.04], [-0.45, -1.04], [-0.45, -1.9], [-2.3, -1.9]]);
export const hatch = box(-0.35, 0.35, -0.3, 0.78);
export const holes = {
  courts: [rect(firstNorth.from[0] - firstNorth.run, flights.firstSouth.from[0] + firstNorth.run, -3.4, -1.2), rect(-3.2, 4, -5.6, -3.4), ...wells.map((x) => rect(...x, ...well.y))],
  tower: [rect(secondNorth.from[0] - secondNorth.run, flights.secondSouth.from[0] + secondNorth.run, -3.4, -1.2), rect(tx - 1.5, tx + 1.5, -4.4, -3.4)],
  gallery: [box(-1.5, 1.25, 2.05, 2.95)],
  clock: [box(2.05, 2.95, -turnIn, 1.04), shape([[0.5, 2.05], [0.5, 2.95], [1.222, 2.95], [2.95, 1.222], [2.95, 1.04], [2.05, 1.04], [1.04, 2.05]])],
  lookout: [hatch],
};
export const circle = (r, n = 24) => Array.from({ length: n }, (_, i) => [tx + r * cos((i * 2 * PI) / n), ty + r * sin((i * 2 * PI) / n)]);
export const floors = [
  [door, rect(portico.x[0], portico.x[1], portico.y[0] - 0.35, front.face)], [door, rect(...gate.x, front.face, front.back)], [door, rect(...entry.x, front.back, -15.3)],
  [rests.entry, landings.entry], [offices, rect(...rotunda.x, -8.96, wing.y[1])], ...wings.map((x) => [offices, rect(...x, ...wing.y)]),
  [rests.first, landings.first], [courts, rect(...rotunda.x, ...rotunda.y), holes.courts], [courts, rect(wells[0][1] + 0.3, rotunda.x[0], ...wing.y)], [courts, rect(rotunda.x[1], wells[1][0] - 0.3, ...wing.y)],
  [rests.second, landings.second], [foot, eight(drum.in), holes.tower], ...corners.map(({ z, path }) => [z, path]), [bridge, gangway],
  [gallery, eight(balcony.edge), holes.gallery], ...nooks.map(({ z, path }) => [z, path]), [clock, circle(domeAt(clock + 1.7)), holes.clock],
  [shelf, ledge], [lookout, eight(lantern.r * cos(PI / 8)), holes.lookout],
];

// What stands in the way: lines [x, y, x, y, from, to], from both sides.
const lines = [], wall = (a, b, from, to) => lines.push([...a, ...b, from, to]);
const ring = (path, from, to, open = () => false) => path.forEach((a, i) => open(i) || wall(a, path[(i + 1) % path.length], from, to));
const rail = (a, b, z, high = 1) => wall(a, b, z - 0.1, z + high);
export const rails = []; // [a, b, z] the rails that keep one from an edge, for the model
const fence = (a, b, z) => { rails.push([a, b, z]); rail(a, b, z); };
{
  // Under the portico: its corner piers and the two between the arches.
  const [p0, p1] = portico.x, [f, b] = portico.y, open = portico.open;
  for (const [x0, x1] of [[p0, open[0][0]], [open[0][1], open[1][0]], [open[1][1], open[2][0]], [open[2][1], p1]]) { wall([x0, f], [x1, f], -1, 4); wall([x0, f + 1], [x1, f + 1], -1, 4); for (const x of [x0, x1]) wall([x, f], [x, f + 1], -1, 4); }
  for (const x of [p0, p1]) wall([x, f], [x, b], -1, 4);
  // The front with its door, and the way in.
  for (const y of [front.face, front.back]) { wall([p0, y], [gate.x[0], y], -1, 9); wall([gate.x[1], y], [p1, y], -1, 9); }
  for (const x of gate.x) wall([x, front.face], [x, front.back + leaf], -1, 3);
  for (const x of entry.x) wall([x, front.back], [x, rotunda.y[0]], -1, 9);
}
for (const [z, top] of [[offices, ceilings.offices], [courts, ceilings.courts]]) {
  const [x0, x1] = rotunda.x, [y0, y1] = rotunda.y, [c0, c1] = wing.y, [l, r] = z === offices ? [wings[0][0], wings[1][1]] : [wells[0][0] - 0.2, wells[1][1] + 0.2];
  wall([l, c1], [r, c1], z, top);
  wall([l, c0], [x0, c0], z, top), wall([x1, c0], [r, c0], z, top);
  for (const x of rotunda.x) wall([x, y0], [x, c0], z, top);
  if (z === offices) { wall([x0, y0], [entry.x[0], y0], z, top); wall([entry.x[1], y0], [x1, y0], z, top); } else wall([x0, y0], [x1, y0], z, top);
  if (z === offices) for (const x of [l, r]) wall([x, c0], [x, c1], z, top);
}
for (const [x, y] of piers) for (const z of [[offices, ceilings.offices], [courts, ceilings.courts]]) {
  const h = pier - 0.1, ring = [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]];
  ring.forEach((p, i) => wall(p, ring[(i + 1) % 4], ...z));
}
// The open sides of the floors over the stairs.
{
  const [x0, x1] = [holes.courts[0][0][0], holes.courts[0][1][0]], [t0, t1] = [holes.tower[0][0][0], holes.tower[0][1][0]];
  fence([-3.2, -5.6], [tx - 1.5, -5.6], courts), fence([tx + 1.5, -5.6], [4, -5.6], courts), fence([-3.2, -5.6], [-3.2, -3.4], courts), fence([4, -5.6], [4, -3.4], courts);
  fence([x0, -3.4], [-3.2, -3.4], courts), fence([4, -3.4], [x1, -3.4], courts);
  for (const x of [wells[0][1] + 0.3, wells[1][0] - 0.3]) fence([x, wing.y[0]], [x, wing.y[1]], courts);
  fence([t0, -3.4], [tx - 1.5, -3.4], foot), fence([tx + 1.5, -3.4], [t1, -3.4], foot), fence([t0, -1.2], [t1, -1.2], foot);
  fence([tx - 1.5, -4.4], [tx - 1.5, -3.4], foot), fence([tx + 1.5, -4.4], [tx + 1.5, -3.4], foot), fence([tx - 1.5, -4.4], [tx + 1.5, -4.4], foot);
}
// Along the flights: [name, side], to the left of the way up or to the right. A wall does it elsewhere.
export const banisters = [
  ["first", 1], ["first", -1], ["firstNorth", 1], ["firstNorth", -1], ["firstSouth", 1], ["firstSouth", -1], ["second", 1], ["second", -1], ["secondNorth", 1], ["secondNorth", -1], ["secondSouth", 1], ["secondSouth", -1],
  ["west", 1], ["south", 1], ["east", 1], ["bridge", -1], ["bridge", 1], ["turn1", -1], ["turn2", -1], ["turn3", -1], ["turn4", -1], ["turn5", -1], ["dome", 1], ["dome", -1], ["ladder", 1], ["ladder", -1],
];
for (const [name, side] of [...banisters, ["steps", 1], ["steps", -1], ["stairs", 1], ["stairs", -1]]) {
  const f = flights[name];
  // Bit by bit, since what stands beside a flight goes up with it.
  for (let k = 0; k < f.n - 1; k++) { const z = f.z + (k + 1) * f.rise, [a, b] = [k, k + 1].map((i) => onFlight(f, i * f.tread, side * f.half, 0).slice(0, 2)); wall(a, b, z - 0.35, z + 1); }
}
// The landings where the stairs part.
for (const [z, path] of [[rests.first, landings.first], [rests.second, landings.second]]) wall(path[3], path[2], z - 0.1, z + 1);
for (const s of [-1, 1]) fence([tx + s * 1.8, -3.4], [tx + s * 1.5, -3.4], rests.second);
// The tower: its walls, the inner edges of the corners, the bridge and the stair house.
ring(eight(drum.in), foot, 24.2);
corners.forEach(({ z, path }, i) => i < 2 && fence(path[5], path[4], z));
fence(gangway[1], corners[2].path[4], bridge), fence(gangway[0], corners[2].path[5], bridge);
fence(gangway[1], [gangway[2][0], gangway[2][1] + 0.05], bridge);
export const gateSide = 5; // the side of the ring that looks west
{
  const { half, head } = stairHouse.door;
  for (const a of [stairHouse.in, stairHouse.out]) {
    const path = eight(a), z = [gallery, a === stairHouse.in ? 32.9 : 30];
    ring(path, ...z, (i) => i === gateSide);
    const [p, q] = [path[gateSide], path[gateSide + 1]];
    wall(p, [tx - half, p[1]], ...z), wall([tx + half, q[1]], q, ...z), wall(p, q, head, z[1]);
  }
  for (const s of [-1, 1]) wall(at(s * half, -stairHouse.in), at(s * half, -stairHouse.out), gallery, head);
  ring(eight(balcony.edge), gallery, gallery + 1.1);
  // The posts at its corners.
  eight(3.62 * cos(PI / 8)).forEach(([x, y]) => { const d = hypot(x - tx, y - ty), u = [((x - tx) / d) * 0.2, ((y - ty) / d) * 0.2]; wall([x - u[0], y - u[1]], [x + u[0], y + u[1]], gallery, 30); });
  // Round the hole over the last steps from the bridge.
  fence(at(-1.5, 2.05), at(1.25, 2.05), gallery), fence(at(-1.5, 2.05), at(-1.5, 2.95), gallery);
  // The inner sides of the corners of the square stair.
  nooks.forEach(({ z, path }) => fence(path[5], path[4], z));
}
// The room of the clock, the shelf and the lookout.
{
  const c = clock, r = domeAt(clock + 1.7);
  for (const [u, v] of [E, S, W, N]) { const m = dial.at - 0.1, h = dial.half, a = at(u * m - v * h, v * m + u * h), b = at(u * m + v * h, v * m - u * h); wall(a, b, c, c + 4); }
  ring(circle(r), c, c + 3), ring(ledge, shelf - 0.1, shelf + 1, (i) => i > 2);
  fence(at(0.35, -1.04), at(0.45, -1.04), shelf), fence(at(-0.45, -1.04), at(-0.35, -1.04), shelf), fence(at(-0.45, -1.9), at(-0.45, -1.04), shelf), fence(at(-1.5, -1.9), at(-0.45, -1.9), shelf), rails.push(...[0, 1, 2].map((i) => [ledge[i], ledge[i + 1], shelf]));
  fence(at(2.05, -1.04), at(2.05, 1.04), c), fence(at(2.05, 1.04), at(1.04, 2.05), c), fence(at(1.04, 2.05), at(0.5, 2.05), c), fence(at(0.5, 2.05), at(0.5, 2.95), c);
  fence(at(0.5, 2.95), at(1.222, 2.95), c), fence(at(1.222, 2.95), at(2.95, 1.222), c), fence(at(2.95, 1.222), at(2.95, -1.04), c);
  ring(eight(lantern.r * cos(PI / 8) - 0.03), lookout, lookout + 3);
  for (const s of [-1, 1]) fence(at(s * 0.35, -0.3), at(s * 0.35, 0.78), lookout);
  fence(at(-0.35, -0.3), at(0.35, -0.3), lookout);
}
export const walls = lines;
export const reach = { x: [wings[0][0] - 0.2, wings[1][1] + 0.2], y: [portico.y[0] - 0.5, 2.2] };
export const near = (x, y) => (x > -9.6 && x < 9.9 && y > reach.y[0] && y < reach.y[1]) || (x > reach.x[0] && x < reach.x[1] && y > wing.y[0] - 0.2 && y < wing.y[1] + 0.2);
export const encloses = (path, x, y) => { let odd = false; for (let i = 0, j = path.length - 1; i < path.length; j = i++) { const [a, b] = path[i], [c, d] = path[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd; } return odd; };
// How high the step is at a place of a flight, or null beside it. A centimetre before and behind it
// counts as the floor there, so that no gap is left between the two.
export const treadAt = (f, x, y) => { const [s, c] = alongFlight(f, x, y); return s > -0.01 && s < f.run + 0.01 && Math.abs(c) <= f.half ? f.z + (s < 0 ? 0 : s > f.run ? f.n : floor(s / f.tread + 1e-6) + 1) * f.rise : null; };
export const far = (x, y) => hypot(x - tx, y - ty);

// Benches along the walls: the middle, the wall's y, the side to which one looks, and the floor.
export const benches = [[-12.4, wing.y[1], -1, offices], [13.2, wing.y[1], -1, offices], [-20.2, wing.y[0], 1, offices], [20.6, wing.y[0], 1, offices], [-2.45, rotunda.y[0], 1, courts], [3.25, rotunda.y[0], 1, courts]];
export const bench = { half: 0.8, deep: 0.46 };
for (const [x, y, s, z] of benches) { const { half, deep } = bench, e = y + s * deep; wall([x - half, e], [x + half, e], z, z + 1), wall([x - half, y], [x - half, e], z, z + 1), wall([x + half, y], [x + half, e], z, z + 1); }

// Radiators for the steam heat, as [x, y of the wall, way into the hall, half their length, floor]:
// under the windows at both ends, and in the round hall.
export const radiators = [
  [wings[0][0], (wing.y[0] + wing.y[1]) / 2, 1, 0.95, offices], [wings[1][1], (wing.y[0] + wing.y[1]) / 2, -1, 0.95, offices],
  ...[offices, courts].flatMap((z) => [[rotunda.x[0], -7.35, 1, 0.7, z], [rotunda.x[1], -7.35, -1, 0.7, z]]),
].map(([x, y, way, half, z]) => ({ at: [x, y], way, half, z }));
for (const { at: [x, y], way, half, z } of radiators) { const e = x + way * 0.3; wall([e, y - half], [e, y + half], z, z + 1); for (const v of [y - half, y + half]) wall([x, v], [e, v], z, z + 1); }
// The works of the four clocks, on a frame of iron in the corner to the north-west, from which rods run to the dials.
export const works = { at: [tx - 2.75, ty - 2.75], half: [0.5, 0.3], rods: 35.95 };
{ const { at: [x, y], half: [a, b] } = works, path = rect(x - a, x + a, y - b, y + b); path.forEach((p, i) => wall(p, path[(i + 1) % 4], clock, clock + 1.6)); }

// --- Who has which door, after the list of West Shore. y of the wall, x of the middle. ---
export const doors = {
  offices: [
    { x: -3.6, side: "front", name: "COUNTY AUDITOR" }, { x: 4.4, side: "front", name: "COUNTY TREASURER" },
    { x: -8, side: "front", name: "RECORDER" }, { x: -17, side: "front", name: "COMMISSIONERS" }, { x: -23, side: "front", name: "GRAND JURY" },
    { x: 8.8, side: "front", name: "ASSESSOR" }, { x: 17.6, side: "front", name: "COUNTY ATTORNEY" }, { x: 23.6, side: "front", name: "SURVEYOR" },
    { x: -7.6, side: "back", name: "SHERIFF" }, { x: -17, side: "back", name: "ABSTRACTERS" }, { x: -23, side: "back", name: "RECORD VAULT" },
    { x: 8.4, side: "back", name: "SCHOOL SUPERINTENDENT" }, { x: 17.6, side: "back", name: "WAITING ROOM" }, { x: 23.6, side: "back", name: "TOILET" },
  ],
  courts: [
    { x: 0.4, side: "front", name: "LAW LIBRARY" }, { x: -6.9, side: "front", name: "COURT ROOM No. 1", wide: 1.8 }, { x: 7.7, side: "front", name: "COURT ROOM No. 2", wide: 1.8 },
    { x: -6.9, side: "back", name: "COUNTY CLERK" }, { x: 7.7, side: "back", name: "WITNESS ROOM" },
  ],
};
// The windows and skylights, for the light: the middle, the way in and the area.
const sky = wells.map(([a, b]) => ({ at: [(a + b) / 2, (well.y[0] + well.y[1]) / 2, ceilings.courts], way: [0, 0, -1], area: 18 }));
export const openings = {
  halls: [
    { at: [mid, front.face, 4.9], way: [0, 1], area: 11 }, { at: [mid, front.face, 1.5], way: [0, 1], area: 4 }, ...sky,
    ...[[wings[0][0], 1], [wings[1][1], -1]].map(([x, s]) => ({ at: [x - s * 0.3, (wing.y[0] + wing.y[1]) / 2, offices + (ends.sill + ends.head) / 2], way: [s, 0], area: 5.6 })),
  ],
  tower: around8(drum.out).map((o) => ({ ...o, at: [...o.at, drum.eye.z], area: 1.77 })),
  house: around8(stairHouse.out).map((o, i) => (i === gateSide ? { ...o, at: [...o.at, 25.4], area: 2.2 } : { ...o, at: [...o.at, 26.5], area: 1.7 })),
  dome: [...around8(dial.at + 0.2).filter((_, i) => i % 2).map((o) => ({ ...o, at: [...o.at, dial.z], area: 4.5 })), { at: [tx, ty + 0.4, lookout], way: [0, 0, -1], area: 0.8 }],
};
// The middles of the eight sides of a ring, and the way inward. The even ones look to the corners of the house.
function around8(apothem) { return eight(apothem).map((a, i, all) => { const b = all[(i + 1) % 8], x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2; return { at: [x, y], way: [(tx - x) / apothem, (ty - y) / apothem] }; }); }

// Lamps as [x, y, z of the flame, strength]: gas brackets and hanging lamps, a guess.
export const lamps = {
  halls: [[mid, -13.4, 4.9, 1.5], [tx, -7.7, 6.1, 1.6], [-7.2, -3.5, 5.9, 1.3], [8, -3.5, 5.9, 1.3], [-18.5, -3.5, 5.9, 1.4], [19.2, -3.5, 5.9, 1.4], [-6.8, -3.5, 11.2, 1.3], [7.6, -3.5, 11.2, 1.3], [tx, -7.7, 11.6, 1.3]],
  tower: [[tx, ty, 17.6, 1.5], [tx - 4.5, ty + 0.9, 20.6, 1], [tx + 0.85, ty + 2.7, 26.9, 0.9], [tx - 2.7, ty - 0.2, 31, 0.9], [tx + 0.9, ty - 1.3, 35.5, 1.3]],
};
