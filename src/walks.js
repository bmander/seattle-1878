import {
  boardwalkFocus,
  boardwalkPath,
  cherry,
  cherryFocus,
  denny,
  dennyFocus,
  focus,
  path,
  stops,
  wharfFocus,
  wharfPath,
} from "./itinerary.js";

// Every guided walk, keyed by the name used in links. The main walk has no
// name. Each street appears once in each direction, sharing one line of points.
//   ends    captions at either end of the slider
//   back    follow the points from last to first
//   begin   button label at the start
//   next    the walk offered on arrival, with its button label and note
//   photo   the comparison photograph to suggest
const byHill = { group: "hill", route: () => denny, finish: "Walk back",
  arrived: "Walk back   ·   M for the route map" };
const byBoards = { group: "boards", route: boardwalkPath, begin: "Walk the boards", photo: "X",
  finish: "Walk back", arrived: "Walk back along the boardwalk" };
const byWharf = { group: "wharf", route: wharfPath, photo: "D", finish: "Walk back" };
const byCherry = { group: "cherry", route: () => cherry, finish: "Walk back",
  arrived: "Walk back along Cherry   ·   M for the route map" };

export const walks = new Map(Object.entries({
  "": {
    group: "main", route: () => path, focus: (points, s) => focus(s),
    ends: ["University", "Yesler’s Mill"], begin: "Start walk",
    next: "wharf", finish: "Walk the wharf",
    arrived: "You’ve reached the mill   ·   Continue onto the wharf",
    marks: () => stops.map(([s]) => s),
  },
  denny: {
    ...byHill, focus: (points, s) => dennyFocus(s),
    ends: ["Denny Hill", "University"], begin: "Walk down", next: "summit",
  },
  summit: {
    ...byHill, back: true, focus: (points, s) => dennyFocus(s, true),
    ends: ["University", "Denny Hill"], begin: "Walk uphill", next: "denny",
  },
  boards: { ...byBoards, focus: boardwalkFocus, ends: ["Pike", "Union"], next: "backboards" },
  backboards: {
    ...byBoards, back: true, focus: (points, s) => boardwalkFocus(points, s, true),
    ends: ["Union", "Pike"], next: "boards",
  },
  wharf: {
    ...byWharf, focus: wharfFocus, ends: ["Mill", "Wharf end"], begin: "Walk the wharf",
    next: "inbound", arrived: "Walk back to the mill",
  },
  inbound: {
    ...byWharf, back: true, focus: (points, s) => wharfFocus(points, s, true),
    ends: ["Wharf end", "Mill"], begin: "Walk to town",
    next: "wharf", arrived: "Walk back to the wharf end",
  },
  cherry: {
    ...byCherry, focus: (points, s) => cherryFocus(s),
    ends: ["Front", "Fourth"], begin: "Walk uphill", next: "downhill",
  },
  downhill: {
    ...byCherry, back: true, focus: (points, s) => cherryFocus(s, true),
    ends: ["Fourth", "Front"], begin: "Walk down", next: "cherry",
  },
}));
