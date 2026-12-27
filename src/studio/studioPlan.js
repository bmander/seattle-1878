// The rooms of E. M. Sammis in the Felker House in metres. x runs east along Jackson Street from
// the west wall of the house, y north from under its ridge, z up from the floor.
//
// Measured: the house, by seattle/builders/felker.py, with its front door and its windows, and
// the scenery, by seattle/fits/fit_studio.py from four portraits (data/studio.json).
// Told: that the gallery was on the ground floor in August 1864, by Clarence Bagley, who was there.
// Guessed: which room it was, its partitions and ceiling, the hall, and all that no portrait shows.
// docs/research/sammis-studio.md says more.
import measured from "../../data/studio.json" with { type: "json" };
const { PI, cos, sin } = Math;

export const SITE = { id: "S406", at: [-557.24947, -813.11952], turn: -0.56723, long: 11.1, deep: 7.55 };
export const DECK = -49.052; // the lower gallery of the house, at the front door
export const FLOOR = DECK + 0.03;
export const angle = SITE.turn;
const ca = cos(angle), sa = sin(angle);
export const outside = (x, y) => { const u = x - SITE.long / 2; return [SITE.at[0] + u * ca - y * sa, SITE.at[1] + u * sa + y * ca]; };
export const inside = (X, Y) => { const a = X - SITE.at[0], b = Y - SITE.at[1]; return [a * ca + b * sa + SITE.long / 2, b * ca - a * sa]; };

// From before the sitting of August 1864 until the gallery over Kellogg's drug store opens, LE0013.
// Nobody says when Sammis came to the house or left it.
export const START = 1864.5, GONE = 1865.2;
export const SAT = 1864.62; // August 1864, for the links
export const stands = (year) => year >= START && year < GONE;

export const face = SITE.deep / 2; // the outside of the front and of the back
export const wall = 0.155, thin = 0.1;
export const room = { x: [6.6, SITE.long - wall], y: [-face + wall, face - wall], high: 3 };
export const hall = { x: [4.55, room.x[0] - thin], y: [-0.9, room.y[1]], high: 3 };
// The front door as the town has it: the middle, half the leaf, and the foot of the light over it.
export const gate = { x: 5.55, half: 0.485, low: 0.0175, high: 2.18, leaf: 0.94 };
export const door = { y: [2.35, 3.2], high: 2.05 }; // from the hall into the studio
// Windows from within: along the wall, sill and head over the floor.
const sash = (at, half, sill, high) => ({ at, half, z: [sill - 0.03, sill + high - 0.03] });
export const windows = { north: [sash(7.77, 0.415, 0.94, 1.77), sash(9.99, 0.415, 0.94, 1.77)], east: [sash(-2.06, 0.345, 0.94, 0.83), sash(0, 0.385, 0.94, 1.65), sash(2.06, 0.385, 0.94, 1.65)] };
export const openings = [
  ...windows.north.map(({ at, half, z }) => ({ at: [at, room.y[1], (z[0] + z[1]) / 2], way: [0, -1], area: 2 * half * (z[1] - z[0]) })),
  ...windows.east.map(({ at, half, z }) => ({ at: [room.x[1], at, (z[0] + z[1]) / 2], way: [-1, 0], area: 2 * half * (z[1] - z[0]) })),
];
export const porch = [{ at: [gate.x, room.y[1], 1.1], way: [0, -1], area: 3 }];

// --- The scenery, in the measures of the fit: x to the right of the photographer along the back
// wall, y through it, away from the camera, z up. on() brings a point of it into the house.
export const middle = 8.8; // where the x of the fit begins. Only the width of the room bounds it
export const on = (x, y, z) => [middle - x, room.y[0] - y, z];
export const { shape, views } = measured;
export const sitting = views.seattle;
export const lens = on(...sitting.camera.slice(0, 3));
export const look = { turn: PI - sitting.camera[3], pitch: sitting.camera[4] };
// The pedestal from its corner that is nearest to the camera, and its middle.
export const pedestal = (() => {
  const [px, py, turn] = sitting.pedestal, w = shape.wide, u = [cos(turn), sin(turn)], v = [-u[1], u[0]];
  return { corner: [px, py], u, v, mid: [px + (w / 2) * (u[0] + v[0]), py + (w / 2) * (u[1] + v[1])] };
})();
// The left edge of the curtain in the picture of the chief, as x and height, below the point
// where its upper border cuts it off. The rest of the curtain is a guess.
export const drape = { edge: [[0.62, 1.7], [0.65, 1.41], [0.7, 0.99], [0.74, 0.82], [0.78, 0.64], [0.84, 0.49], [0.91, 0.39]], bands: [[0.96, 1.03], [1.45, 1.51]], out: 0.15 };
// The chair by its arms and its right front leg, the white cloth on the floor by its front edge.
// The octagons of the carpet are measured on the floor of the portraits, laid flat, and before
// the cloth the pattern ends.
export const chair = { at: [0.3, -0.52], arms: 0.64, seat: 0.43 };
export const cloth = [[-1.25, -1.3], [-0.6, -1.47], [-0.27, -1.484], [0.3, -1.435], [0.49, -1.384], [0.78, -1.37], [0.98, -1.3], [0.9, -1.17], [0.62, -1.16], [0.5, -1.02], [0.47, -0.45], [-0.3, -0.36], [-1.2, -0.42]];
export const carpet = { x: [-1.95, 2.12], y: [-1.34, -0.03], pitch: 0.41, spot: [0.69, -0.6] };

// What waits along the walls, for other sitters: x, y in the house.
export const things = { tub: [10.4, 1.05], stand: [7.05, -0.2], folding: [7.0, 0.95], table: [10.5, 3.15] };
export const lamps = [[10.62, 3.2, 1.2, 0.8], [4.75, 2.35, 1.75, 0.7]]; // on the table, and on the wall of the hall

// --- Where one can stand. ---
export const floors = [[...room.x, ...room.y, 0], [...hall.x, ...hall.y, 0], [hall.x[1], room.x[0], ...door.y, 0], [gate.x - gate.half, gate.x + gate.half, room.y[1] - 0.05, face + 0.35, 0]];
const box = (x0, x1, y0, y1) => [x0, x1, y0, y1], about = ([x, y], r, s = r) => box(x - r, x + r, y - s, y + s), T = 0.3;
const [px, py] = on(...pedestal.mid, 0), [cx, cy] = on(...chair.at, 0);
export const camera = about([lens[0], lens[1] + 0.2], 0.24, 0.32);
export const solids = [
  // The walls.
  box(room.x[0] - thin, room.x[1] + T, room.y[0] - T, room.y[0] + 0.03), box(room.x[1], room.x[1] + T, ...room.y),
  box(room.x[0] - thin, room.x[1] + T, room.y[1], room.y[1] + T), box(hall.x[1], room.x[0], room.y[0], door.y[0]), box(hall.x[1], room.x[0], door.y[1], room.y[1]),
  box(hall.x[0] - T, hall.x[0], hall.y[0] - T, hall.y[1] + T), box(hall.x[0], hall.x[1], hall.y[0] - T, hall.y[0]),
  box(hall.x[0], gate.x - gate.half, room.y[1], face + 0.1), box(gate.x + gate.half, hall.x[1], room.y[1], face + 0.1),
  // The open leaf of the front door.
  box(gate.x - gate.half - 0.02, gate.x - gate.half + 0.2, room.y[1] - gate.leaf, room.y[1]),
  // What stands about.
  about([px, py], 0.24), about([cx, cy], 0.27), box(room.x[0], 7.65, room.y[0], room.y[0] + 0.24),
  about(things.tub, 0.2), about(things.stand, 0.16), about(things.folding, 0.26, 0.22), box(things.table[0] - 0.55, room.x[1], things.table[1] - 0.32, room.y[1]),
];
export const reach = { x: [hall.x[0], room.x[1]], y: [room.y[0], face + 0.35] };
