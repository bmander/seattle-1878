// Where everything stands in the telephone exchange at Second and Cherry. Metres in the
// frame of the house: s east from its middle, l north of it, z above the floor of the room.
//
// Polk's directory of 1887 has both the Sunset Telephone Co. and the Western Union at the
// southwest corner of Second and Cherry. The Sanborn sheet of August 1884 gives that house,
// two storeys of wood, and letters its corner room "W.U. TEL. OFF." The sheet of April 1888
// has a barber there. So the exchange is in the corner room between those dates. The board is
// the "Standard" one of the Western Electric Company for a hundred lines, as J. Poole
// describes and draws it. A manager in Brooklyn said in 1889 that his exchange had changed to
// "the so-called Western Electric standard" in 1882. Which board stood in Seattle, where it stood in the room, and all
// the furniture are ours. See docs/telephone-exchange.md.
export const inch = 0.0254;
export const SITE = { origin: [-236.8, -519.3], angle: 0, record: "LB0038" };
// The walk on Second lies at -43.6 until the street is graded, and at -43.0 after that. One
// floor serves both, with a step that the new walk buries.
export const FLOOR = -43.2;
// The life of the house, as in its record LB0038. It burnt on 6 June 1889 about six, see later/fire.mjs.
export const HOUSE = [1879.83, 1889.42946];
export const START = 1883.18, END = 1888.2, OPENED = 1883.5; // 7 March 1883. OPENED is the date of ?station=
export const stands = (year) => year >= START && year < END;
export const house = { s: [-5.8, 5.8], l: [-5.5, 5.5], wall: 0.15, first: 3.8, eave: 6.9 };
export const room = { s: [-1.55, 5.65], l: [-0.75, 5.35], high: 3.45 };
// Openings in the outer walls: the middle, the width, the sill and the head.
export const door = { l: 4.25, wide: 1.0, high: 2.3, transom: 2.95 };
export const windows = { east: [{ at: 1.3, wide: 2.3, low: 0.62, high: 2.95 }], north: [{ at: 0.9, wide: 1.9, low: 0.62, high: 2.95 }, { at: 3.95, wide: 1.9, low: 0.62, high: 2.95 }] };
// Gas lights: [s, l, z of the flame, strength]. The first hangs over the board, the last is by the books.
export const lamps = [[0.5, 2.2, 2.18, 1], [4.2, 2.0, 2.35, 0.8], [2.42, 5.17, 1.82, 0.5], [1.3, -0.57, 1.75, 0.6], [-1.2, 3.6, 1.72, 0.6]];

// --- The board. Its operator looks west. x is to the right of its middle, which is north. ---
export const LINES = 100, PAIRS = 10;
export const board = {
  l: 2.2, half: 0.46, back: -0.75, face: -0.35, edge: 0.12, shelf: 0.76, top: 1.62, cornice: 1.74,
  drop: { x: 0.064, z: 0.045, top: 1.56 }, // ten rows of ten
  jack: { x: 0.032, z: 0.036, top: 1.075 }, // five rows of twenty
  spare: 0.872, off: 0.812, // the row for other tables, and the ring-off drops
  rows: { a: -0.245, b: -0.185, cam: -0.08, key: 0.045 }, // on the shelf, along s
};
const col = (i, n, wide) => (i - (n - 1) / 2) * wide;
// The places of line n, from 1, and of pair i, from 1: [x, z].
export const dropAt = (n) => [col((n - 1) % 10, 10, board.drop.x), board.drop.top - Math.floor((n - 1) / 10) * board.drop.z];
export const jackAt = (n) => [col((n - 1) % 20, 20, board.jack.x), board.jack.top - Math.floor((n - 1) / 20) * board.jack.z];
export const pairAt = (i) => col(i - 1, PAIRS, board.drop.x);
export const spareAt = (i) => col(i, 20, board.jack.x);
export const across = (x) => board.l + x;
export const generator = { x: [0.355, 0.445], s: [-0.3, -0.06], high: 0.135, crank: [-0.18, 0.84], arm: 0.062 }; // on the shelf at the right, its crank as [s, z]
export const hook = { x: -0.39, z: 1.33 }, night = { x: 0.39, z: 1.2 }, transmitter = { x: -0.4, s: 0.06, z: 1.44 };

// --- What else stands in the room. ---
export const side = { s: [-0.45, 0.06], l: [2.78, 3.24], z: 0.74 }; // the little table for the books
export const shelf = { s: [-1.55, -1.34], l: [2.8, 3.36], z: 1.0, low: 0.7 }; // the books, on the wall behind that table
export const list = { l: 1.38, z: 1.28, wide: 0.52, high: 0.76 }; // the list of subscribers, on a stand
export const counter = { s: [2.6, 3.1], l: [3.05, 5.35], z: 1.06 };
export const rail = { s: 2.85, l: [-0.75, 1.5], z: 0.92 };
export const telegraph = { s: [-0.3, 1.7], l: [4.7, 5.33], z: 0.75 };
export const desk = { s: [0.55, 2.05], l: [-0.73, -0.05], z: 0.76 };
export const stove = { at: [4.95, -0.1], r: 0.27, high: 0.95 };
export const bench = { s: [3.4, 4.45], l: [-0.73, -0.33], z: 0.45 };
export const chair = { at: [0.62, 2.2], seat: 0.5 };
export const cells = { s: [-1.5, -1.2], l: [0.2, 1.1] }; // the jars of the batteries
export const bell = [-1.53, 3.75, 2.5], clock = [-1.53, 4.55, 2.15];

// The two places where a hand can work: the board, and the shelf with the books. near is from
// how far each shows. The eye of somebody who sits is lower.
export const SIT = -0.4;
export const stations = [
  { id: "exchange", name: "The exchange", crew: "operator", at: [0.55, 2.2, SIT], look: [Math.PI, -0.6], near: 2.1 },
  { id: "books", name: "The bookshelf", crew: "operator", at: [-0.74, 3.07, 0], look: [Math.PI, -0.6], near: 1.4 }];
// The chair is not among them. Who walks up to it sits down, see exchangeFloors.js.
export const solids = [
  [board.back, board.edge, board.l - board.half - 0.04, board.l + board.half + 0.04],
  [side.s[0], side.s[1], ...side.l], [-0.42, -0.26, list.l - list.wide / 2, list.l + list.wide / 2],
  [...counter.s, ...counter.l], [rail.s - 0.04, rail.s + 0.04, ...rail.l], [...telegraph.s, ...telegraph.l], [...desk.s, ...desk.l],
  [stove.at[0] - 0.3, stove.at[0] + 0.3, stove.at[1] - 0.3, stove.at[1] + 0.3], [...bench.s, ...bench.l], [...cells.s, ...cells.l], [...shelf.s, ...shelf.l],
];
