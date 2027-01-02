// The vocabulary that the shader in facade.js and the builders share: paints,
// surfaces, windows, and where the windows of a wall stand. Metres throughout.

// Linear reflectance, like the palette of the town. A trim takes one of the
// first 32, since three bits of its byte hold the footing.
export const PAINTS = {
  white: [0.86, 0.82, 0.71],
  cream: [0.79, 0.68, 0.46],
  buff: [0.6, 0.45, 0.26],
  grey: [0.37, 0.37, 0.36],
  sage: [0.3, 0.34, 0.235],
  olive: [0.21, 0.205, 0.105],
  tan: [0.49, 0.37, 0.22],
  brown: [0.185, 0.105, 0.06],
  barn: [0.235, 0.072, 0.045],
  slate: [0.17, 0.205, 0.24],
  weathered: [0.27, 0.235, 0.205],
  brick: [0.33, 0.112, 0.06],
  pinkbrick: [0.45, 0.215, 0.145],
  sandstone: [0.44, 0.32, 0.205],
  granite: [0.42, 0.42, 0.41],
  bottle: [0.035, 0.058, 0.036],
  black: [0.028, 0.026, 0.026],
  maroon: [0.13, 0.032, 0.024],
  shingle: [0.066, 0.056, 0.055],
  tin: [0.2, 0.205, 0.21],
  tar: [0.045, 0.043, 0.045],
  iron: [0.062, 0.06, 0.062],
  gold: [0.62, 0.43, 0.13],
  terracotta: [0.42, 0.165, 0.085],
  verdigris: [0.16, 0.26, 0.2],
  canvas: [0.62, 0.56, 0.43],
  plank: [0.21, 0.165, 0.125],
  pile: [0.105, 0.078, 0.058],
  redroof: [0.16, 0.062, 0.043],
  slateroof: [0.075, 0.08, 0.092],
  darkbrick: [0.19, 0.075, 0.048],
  blue: [0.13, 0.19, 0.27],
  cattail: [0.4, 0.315, 0.175],
  // The mown bank before the Stetson and Post Block, near the colour of src/grass.js.
  turf: [0.115, 0.135, 0.07],
  // Fir and cedar that an ax or a froe laid open within the year.
  rived: [0.35, 0.275, 0.195],
};
export const paintNames = Object.keys(PAINTS);
const paintIndex = Object.fromEntries(paintNames.map((k, i) => [k, i]));
export function paint(name) {
  const i = paintIndex[name];
  if (i === undefined) throw Error(`Unknown paint ${name}. Known: ${paintNames.join(", ")}`);
  return i;
}

// What a face is made of. "lamplit" is a plain face indoors, which has its light from the lamps of the
// house and not from the sky.
export const SURFACES = [
  "clapboard", "shingles", "scales", "boards", "brick", "ashlar", "rustic", "corrugated",
  "log", "plain", "roof", "tinroof", "tarroof", "slateroof", "deck", "timber",
  "piles", "screen", "letters", "glass", "lamp", "castiron", "canvas", "crib", "rubble", "coal", "mat", "lamplit",
];
const surfaceIndex = Object.fromEntries(SURFACES.map((k, i) => [k, i]));
export function surface(name) {
  const i = surfaceIndex[name];
  if (i === undefined) throw Error(`Unknown surface ${name}. Known: ${SURFACES.join(", ")}`);
  return i;
}
// What a wall stands on, below its floor.
export const FOOTINGS = ["stone", "brick", "boards", "lattice", "posts", "crib", "basement", "wall"];
// Patterns of a screen, which is one face with holes in it.
export const SCREENS = ["rail", "spindles", "cresting", "lattice", "braces", "pickets", "ironrail", "fringe", "truss"];
// What the ground floor of a wall has.
export const GROUNDS = ["same", "shop", "blank", "door", "wagon", "arcade"];

// Windows. w and h are the opening, sill its height above the floor, head how it
// closes at the top (0 flat, 1 a segment, 2 round, 3 pointed, 4 the arch of a basket,
// 5 flat with round corners), group how many stand
// together, gap the post between them, casing the boards or stones round it, deep
// how far the sash lies behind the wall, across and up the panes of one sash, and
// hood 1 a cap of wood, 2 a stone lintel, 3 a ring of brick or stone.
// kind 1 has iron shutters, 3 is a loading door, 4 has small coloured panes round the upper
// sash, 5 is leaded. 6 has `across` casements under a transom of `up` lights, 7 a sash whose
// rails meet in a broad band. The sashes of these two are dark.
const w = (w, h, sill, head, group, gap, casing, deep, across, up, hood, kind = 0) =>
  ({ w, h, sill, head, group, gap, casing, deep, across, up, hood, kind });
// Metres to a pixel of the scan of the front elevation of Denny Hall. landmarks/denny-hall.js has
// all its lengths in these pixels.
export const SHEET = 0.0178;
const hall = (wide, high, sill, head, across, up, kind = 6) => w(wide * SHEET, high * SHEET, sill * SHEET, head, 1, 0, 0, 0.24, across, up, 0, kind);
export const WINDOWS = {
  none: w(0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0),
  sash: w(0.86, 1.72, 0.72, 0, 1, 0, 0.125, 0.07, 1, 1, 1),
  cottage: w(0.8, 1.42, 0.82, 0, 1, 0, 0.11, 0.06, 2, 1, 1),
  old: w(0.8, 1.5, 0.8, 0, 1, 0, 0.1, 0.06, 3, 2, 1),
  pair: w(0.76, 1.72, 0.72, 0, 2, 0.14, 0.125, 0.07, 1, 1, 1),
  queen: w(0.92, 1.68, 0.76, 0, 1, 0, 0.13, 0.07, 1, 1, 1, 4),
  tall: w(0.82, 2.02, 0.6, 1, 1, 0, 0.14, 0.09, 1, 1, 1),
  brick: w(1.02, 2.0, 0.72, 1, 1, 0, 0, 0.17, 1, 1, 3),
  brickpair: w(0.92, 2.05, 0.72, 1, 2, 0.42, 0, 0.17, 1, 1, 3),
  lintel: w(1.08, 2.0, 0.72, 0, 1, 0, 0, 0.17, 1, 1, 2),
  lintelpair: w(1.0, 2.1, 0.68, 0, 2, 0.2, 0, 0.2, 1, 1, 2),
  triple: w(0.94, 2.1, 0.68, 0, 3, 0.2, 0, 0.22, 1, 1, 2),
  round: w(1.1, 2.35, 0.6, 2, 1, 0, 0, 0.24, 1, 1, 3),
  roundpair: w(0.96, 2.35, 0.6, 2, 2, 0.36, 0, 0.24, 1, 1, 3),
  roundtriple: w(0.86, 2.3, 0.6, 2, 3, 0.3, 0, 0.24, 1, 1, 3),
  school: w(1.12, 2.5, 0.9, 0, 1, 0, 0.14, 0.1, 2, 2, 1),
  schoolpair: w(1.06, 2.5, 0.9, 0, 2, 0.16, 0.14, 0.1, 2, 2, 1),
  lancet: w(0.9, 3.5, 1.5, 3, 1, 0, 0.13, 0.12, 2, 3, 1, 5),
  mill: w(1.15, 1.5, 1.05, 0, 1, 0, 0.1, 0.06, 3, 2, 0),
  barn: w(0.72, 0.8, 1.35, 0, 1, 0, 0.09, 0.05, 2, 1, 0),
  shutter: w(1.15, 1.9, 0.8, 1, 1, 0, 0, 0.14, 1, 1, 3, 1),
  loft: w(1.7, 2.1, 0.02, 0, 1, 0, 0.13, 0.05, 1, 1, 0, 3),
  slit: w(0.55, 0.62, 1.7, 0, 1, 0, 0.09, 0.05, 1, 1, 0),
  arch: w(2.1, 2.9, 0.5, 2, 1, 0, 0, 0.3, 2, 1, 3),
  classroom: w(0.94, 3.0, 1.15, 0, 1, 0, 0.14, 0.1, 2, 1, 1),
  // The iron front of the Yesler-Leary Building, which has mouldings of its own.
  shoulderone: w(0.68, 2.4, 0.76, 1, 1, 0, 0, 0.14, 1, 1, 0),
  shoulderpair: w(0.66, 2.4, 0.76, 1, 2, 0.46, 0, 0.1, 1, 1, 0),
  shouldertriple: w(0.66, 2.4, 0.76, 1, 3, 0.46, 0, 0.1, 1, 1, 0),
  ogeeone: w(0.68, 2.53, 0.67, 2, 1, 0, 0, 0.14, 1, 1, 0),
  ogeepair: w(0.66, 2.53, 0.67, 2, 2, 0.46, 0, 0.1, 1, 1, 0),
  ogeetriple: w(0.66, 2.53, 0.67, 2, 3, 0.46, 0, 0.1, 1, 1, 0),
  lantern: w(0.66, 1.5, 0.62, 2, 1, 0, 0, 0.15, 1, 1, 0),
  bankpair: w(0.72, 3.7, 0.95, 2, 2, 0.6, 0, 0.25, 1, 1, 0),
  // The Miles store beside it, and the tall pairs of the Post Building.
  storeone: w(1.7, 3.5, 0.25, 0, 1, 0, 0, 0.22, 1, 1, 2),
  storepair: w(1.45, 3.5, 0.25, 0, 2, 0.4, 0, 0.22, 1, 1, 2),
  storearch: w(1.7, 3.0, 0.2, 1, 1, 0, 0, 0.22, 1, 1, 3),
  storearches: w(1.45, 3.0, 0.2, 1, 2, 0.4, 0, 0.22, 1, 1, 3),
  postpair: w(0.86, 2.85, 0.65, 2, 2, 0.3, 0, 0.16, 1, 1, 3),
  // The Occidental Hotel of 1884, as fit_first_street_car.py measures it: the windows of its
  // walls, the four and the narrow one of its oriels, and the tall ones of its bank.
  hotel: w(1.02, 2.9, 0.92, 2, 1, 0, 0, 0.24, 1, 1, 3),
  hotelfour: w(0.62, 2.9, 0.92, 2, 4, 0.32, 0, 0.12, 1, 1, 0),
  hotelslit: w(0.5, 2.9, 0.92, 2, 1, 0, 0, 0.12, 1, 1, 0),
  hotelbank: w(1.35, 3.4, 0.5, 2, 1, 0, 0, 0.32, 1, 1, 3),
  // The Lumber Exchange, as CY shows its north side.
  office: w(1.4, 2.05, 0.72, 0, 2, 0.45, 0, 0.2, 1, 1, 0),
  // The B. F. Day School in Fremont: the pairs of its ends, the threes of its fronts and
  // the low ones of its basement.
  daypair: w(1.25, 3.12, 1.12, 0, 2, 0.38, 0, 0.2, 3, 2, 2),
  daythree: w(1.42, 3.12, 1.12, 0, 3, 0.42, 0, 0.2, 3, 2, 2),
  daylow: w(1.25, 1.3, 0.15, 0, 2, 0.38, 0, 0.2, 3, 1, 0),
  daylowthree: w(1.42, 1.3, 0.15, 0, 3, 0.42, 0, 0.2, 3, 1, 0),
  // The Denny School: round heads on the ground floor, segments above, one, two or three together.
  // The hoods over them are in its model.
  dennyone: w(1.0, 2.85, 1.3, 2, 1, 0, 0.11, 0.08, 1, 1, 0),
  dennytwo: w(0.78, 2.85, 1.3, 2, 2, 0.3, 0.11, 0.08, 1, 1, 0),
  dennythree: w(0.75, 2.85, 1.3, 2, 3, 0.255, 0.11, 0.08, 1, 1, 0),
  dennyupone: w(1.0, 2.85, 1.3, 1, 1, 0, 0.11, 0.08, 1, 1, 0),
  dennyuptwo: w(0.78, 2.85, 1.3, 1, 2, 0.3, 0.11, 0.08, 1, 1, 0),
  dennyupthree: w(0.75, 2.85, 1.3, 1, 3, 0.255, 0.11, 0.08, 1, 1, 0),
  // The brick Central School: the windows of its two floors, one, two or three together, those of the
  // third floor of the pavilions and of the towers, the great window and the small one of the gables.
  centralone: w(0.95, 2.8, 1.4, 0, 1, 0, 0, 0.16, 2, 2, 0),
  centraltwo: w(0.95, 2.8, 1.4, 0, 2, 0.38, 0, 0.16, 2, 2, 0),
  centralthree: w(0.95, 2.8, 1.4, 0, 3, 0.38, 0, 0.16, 2, 2, 0),
  centralthird: w(0.95, 1.95, 0.92, 1, 1, 0, 0, 0.16, 2, 2, 0),
  centraltall: w(0.95, 3.65, 1.27, 1, 1, 0, 0, 0.16, 2, 2, 0),
  centraltallthree: w(0.95, 3.65, 1.27, 1, 3, 0.35, 0, 0.16, 2, 2, 0),
  centralgreat: w(3.72, 4.0, 0.42, 1, 1, 0, 0, 0.25, 6, 2, 0),
  centralsmall: w(1.1, 1.35, 0.57, 1, 1, 0, 0, 0.14, 2, 1, 0),
  // The court house of 1891 after imlsmohai 5859: its basement, the offices and the court rooms.
  courtbase: w(1.15, 1.95, 0.6, 0, 1, 0, 0, 0.26, 1, 1, 2),
  courtbasepair: w(1.0, 1.95, 0.6, 0, 2, 0.5, 0, 0.26, 1, 1, 2),
  courtlow: w(0.8, 2.6, 1.12, 0, 1, 0, 0, 0.22, 1, 1, 0),
  courtlowpair: w(0.8, 2.6, 1.12, 0, 2, 0.46, 0, 0.22, 1, 1, 0),
  courthigh: w(0.8, 3.35, 0.96, 2, 1, 0, 0, 0.22, 1, 1, 0),
  courthighpair: w(0.8, 3.35, 0.96, 2, 2, 0.46, 0, 0.22, 1, 1, 0),
  // Denny Hall of the university, off the sheets of the architect, see landmarks/denny-hall.js:
  // the ground floor, the floor above, the basement, the threes of the middle.
  hallarch: hall(103, 181, 61, 4, 2, 1),
  hallflat: hall(103, 173, 46, 0, 2, 1),
  hallbase: hall(103, 82, 21, 0, 2, 0),
  hallthree: hall(177, 168, 46, 0, 3, 3),
  hallslit: hall(30, 72, 161, 0, 1, 0),
  hallslithigh: hall(30, 72, 111, 0, 1, 0),
  hallsmall: hall(110, 68, 148, 0, 2, 0),
  hallcellar: hall(64, 101, 0, 0, 1, 0),
  // Its porch, its attic, and the low wings at both ends, where the west one has only small lights.
  hallporch: hall(134, 165, 56, 4, 3, 3),
  halldoor: hall(135, 236, 0, 4, 2, 1),
  hallside: hall(100, 238, 0, 5, 2, 1),
  hallgable: hall(108, 127, 30, 0, 2, 2),
  hallgablethree: hall(188, 127, 30, 0, 3, 3),
  halldormer: hall(98, 155, 19, 2, 2, 1),
  hallend: hall(112, 194, 25, 2, 2, 2),
  hallpyramid: hall(104, 126, 6, 0, 2, 0),
  hallpyramidpair: hall(212, 128, 6, 0, 2, 0),
  hallapse: hall(75, 184, 61, 5, 1, 1, 7),
  hallapselow: hall(75, 82, 21, 0, 2, 0),
  hallapsehigh: hall(68, 66, 176, 5, 1, 0),
};
export const windowNames = Object.keys(WINDOWS);
const windowIndex = Object.fromEntries(windowNames.map((k, i) => [k, i]));
export function windowStyle(name) {
  const i = windowIndex[name];
  if (i === undefined) throw Error(`Unknown window ${name}. Known: ${windowNames.join(", ")}`);
  return i;
}

export const DOOR = { w: 0.96, h: 2.12, over: 0.42 };
export const WAGON = { w: 3.1, h: 3.1 };
// A shop bay is about this wide.
export const SHOP = 4.6;

// The openings of a wall, as the shader draws them. x is the middle, y the foot.
export function openings(f, wide, high) {
  const found = [], n = f.storeys, first = n > 1 ? f.first : high;
  const each = n > 1 ? (high - first) / (n - 1) : high;
  const cell = f.bays ? wide / f.bays : 0;
  for (let k = 0; k < n; k++) {
    const base = k ? first + (k - 1) * each : 0, room = k ? each : first;
    if (f.ground === "blank" && k < f.door) continue;
    if (!k && f.ground === "shop") continue;
    const style = k && k === n - 1 ? f.top : f.window, s = WINDOWS[style];
    for (let i = 0; i < f.bays; i++) {
      const x = (i + 0.5) * cell;
      if (!k && f.ground === "wagon") {
        found.push({ x, y: 0, w: Math.min(WAGON.w, cell - 0.5), h: Math.min(WAGON.h, room - 0.4), head: 0, casing: 0.14, hood: 1, door: true, k });
        continue;
      }
      if (!k && f.ground === "door" && i === f.door) {
        found.push({ x, y: 0, w: Math.min(DOOR.w, cell - 0.3), h: Math.min(DOOR.h + DOOR.over, room - 0.25), head: 0, casing: 0.13, hood: 1, door: true, k });
        continue;
      }
      if (!s.w) continue;
      const span = s.group * s.w + (s.group - 1) * s.gap, fit = Math.min(1, (cell - 0.24) / span);
      const sill = Math.max(Math.min(s.sill, 0.3), Math.min(s.sill, room - s.h - 0.35)), h = Math.min(s.h, room - sill - 0.3);
      if (h < 0.3 || fit < 0.35) continue;
      for (let j = 0; j < s.group; j++)
        found.push({ ...s, x: x + fit * (-span / 2 + s.w / 2 + j * (s.w + s.gap)), y: base + sill, w: s.w * fit, h, k, first: !j, last: j === s.group - 1 });
    }
  }
  return found;
}
