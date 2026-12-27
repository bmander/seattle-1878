// Every building seen from above, with the years it stood: the town of 1878, the gables that
// stood on South Second before it, and the later town. The map and approach.js ask here.
import { grid } from "./later/ground/plan.js";
import { called, footprint, frame, named } from "./later/plan.js";
import { lives } from "./lives.js";
import { inside } from "./outskirts.js";
import { onPoint } from "./peninsula.js";
import { span } from "./time.js";

const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
// Part of a building of 1878: its middle, size, bearing and how far its sides lean.
const slab = ([x, y, w, d, turn, shear = 0]) => corners.map(([i, j]) => {
  const u = (i * w) / 2, v = (j * d) / 2 + u * shear, c = Math.cos(turn), s = Math.sin(turn);
  return [x + u * c - v * s, y + u * s + v * c];
});
function slabs(record) {
  const { x, y, c, s } = frame(record), place = ([u, v]) => [x + u * c - v * s, y + u * s + v * c];
  return footprint(record).map(({ rect, ring, round }) => (
    ring ?? (round ? Array.from({ length: 12 }, (_, i) => [round * Math.cos(i * Math.PI / 6), round * Math.sin(i * Math.PI / 6)])
      : corners.map(([i, j]) => [rect[0] + (i * rect[2]) / 2, rect[1] + (j * rect[3]) / 2]))).map(place));
}

export const boxOf = (points) => points.reduce(([l, b, r, t], [x, y]) => [Math.min(l, x), Math.min(b, y), Math.max(r, x), Math.max(t, y)], [Infinity, Infinity, -Infinity, -Infinity]);
export const meets = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
export const stands = ({ from, to }, year) => from <= year && year < to;
// The buildings of the walk of 1878, with the gables that stood on South Second before.
export const sites1878 = (city) => [...city.inventory, ...city.place.millPhases.early].filter((s) => s.parts);

// { id, name, from, to, shapes, box: [west, south, east, north] }. `named` says that the name is more than the kind.
function row(id, name, named, [from, to], shapes, stage) {
  const box = boxOf(shapes.flat());
  return { id, name, named, from, to, shapes, box, at: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], stage };
}

const CELL = 60; // metres
// All of them, as a generator for spare.js or whole().
export function* footprints(city, records = []) {
  const rows = sites1878(city).map((s) => row(s.id, s.name, true, span(s.life), s.parts.map(slab), s.stage));
  for (const [i, r] of records.entries()) {
    rows.push(row(r.id, called(r), named(r), span(r), slabs(r), "later"));
    // Open ground, which the map shows fainter than a house.
    if (r.model === "cemetery") rows.at(-1).ground = true;
    if (i % 200 === 199) yield;
  }
  const ids = new Map(rows.map((r) => [r.id, r])), cells = grid(CELL);
  for (const r of rows) cells.add(r, r.box);
  return {
    rows,
    byId: (id) => ids.get(id),
    // The building that stands at a place in a year.
    at: (x, y, year) => cells.at(x, y).findLast((r) => stands(r, year) && r.shapes.some((s) => inside(x, y, s))),
    // Those that reach into a box in a year.
    within(box, year) {
      // Seen from afar, the box has more squares than there are with houses.
      const [l, b, r, t] = box, many = ((r - l) * (t - b)) / CELL ** 2 > cells.cells.size;
      return (many ? rows : cells.over(box)).filter((r) => stands(r, year) && meets(r.box, box));
    },
  };
}

// The wharves, as { shape, from, to }. Those of 1878 have their dates in the index of the town.
export function wharves(city, plan) {
  const out = [], put = (thing, shapes) => {
    const [from, to] = thing ? lives.span(lives.number(thing)) : [-Infinity, Infinity];
    for (const shape of shapes) out.push({ shape, from, to });
  };
  const box = ([l, r, b, t]) => [[l, b], [r, b], [r, t], [l, t]], down = (rect) => box(rect).map((p) => onPoint(city.place, p));
  const run = ([a, b, , e, f, , right, left]) => {
    const long = Math.hypot(e - a, f - b), u = (e - a) / long, v = (f - b) / long;
    return [[a, b, right], [e, f, right], [e, f, left], [a, b, left]].map(([x, y, out]) => [x - v * out, y + u * out]);
  };
  put("wharf:yesler", city.waterfront.decks.map((shape) => shape.map((p) => onPoint(city.waterfront, p))));
  put("wharf:commercial", city.wharves.decks.map(down));
  put("wharf:king", city.place.peninsula.decks.map(down));
  put("wharf:seneca", (city.strand?.decks ?? []).map(box));
  put("wharf:pike", city.pike.map(run));
  put("rails:lake", city.pier.map(run));
  put(null, city.place.gasworks.decks.map(down));
  for (const record of new Set((plan?.zones ?? []).map((zone) => zone.record))) {
    if (record?.kind !== "deck" || !record.outline) continue;
    const [from, to] = span(record), shape = [];
    for (let i = 0; i < record.outline.length; i += 2) shape.push([record.outline[i], record.outline[i + 1]]);
    out.push({ shape, from, to });
  }
  return out;
}
