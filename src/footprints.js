// Every building seen from above, with the years it stood: the town of 1878, the gables that
// stood on South Second before it, and the later town. The map and approach.js ask here.
import { called, footprint, frame } from "./later/plan.js";
import { lives } from "./lives.js";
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

// { id, name, from, to, shapes, box: [west, south, east, north] }. `named` says that the name is more than the kind.
function row(id, name, named, [from, to], shapes, more) {
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of shapes.flat()) box[0] = Math.min(box[0], x), box[1] = Math.min(box[1], y), box[2] = Math.max(box[2], x), box[3] = Math.max(box[3], y);
  return { id, name, named, from, to, shapes, box, at: [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], ...more };
}
export const stands = ({ from, to }, year) => from <= year && year < to;
export const inside = (shape, x, y) => {
  let odd = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [a, b] = shape[i], [c, d] = shape[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
};

const CELL = 60;
export function footprints(city, records = []) {
  const rows = [...city.inventory, ...city.place.millPhases.early].filter((s) => s.parts)
    .map((s) => row(s.id, s.name, true, span(s.life), s.parts.map(slab), { stage: s.stage }));
  for (const r of records) rows.push(row(r.id, called(r), !!r.name && !/^(Dwelling|Cottage|Tenement|Shed|Stable|Shop|Store|Outbuilding|Building|House)\b/.test(r.name), span(r), slabs(r), { stage: "later" }));
  const ids = new Map(rows.map((r) => [r.id, r])), cells = new Map();
  for (const r of rows)
    for (let i = Math.floor(r.box[0] / CELL); i <= Math.floor(r.box[2] / CELL); i++)
      for (let j = Math.floor(r.box[1] / CELL); j <= Math.floor(r.box[3] / CELL); j++) {
        const key = i * 100003 + j;
        (cells.get(key) ?? cells.set(key, []).get(key)).push(r);
      }
  return {
    rows,
    byId: (id) => ids.get(id),
    // The building that stands at a place in a year.
    at: (x, y, year) => cells.get(Math.floor(x / CELL) * 100003 + Math.floor(y / CELL))?.findLast((r) => stands(r, year) && r.shapes.some((s) => inside(s, x, y))),
    // Those that reach into a box in a year.
    within([west, south, east, north], year) {
      const found = new Set();
      for (let i = Math.floor(west / CELL); i <= Math.floor(east / CELL); i++)
        for (let j = Math.floor(south / CELL); j <= Math.floor(north / CELL); j++)
          for (const r of cells.get(i * 100003 + j) ?? [])
            if (stands(r, year) && r.box[0] <= east && r.box[2] >= west && r.box[1] <= north && r.box[3] >= south) found.add(r);
      return [...found];
    },
  };
}

// The wharves, as { shape, from, to }. Those of 1878 have their dates in the index of the town.
export function wharves(city, plan) {
  const out = [], put = (thing, shapes) => {
    const [from, to] = thing ? lives.span(lives.number(thing)) : [-Infinity, Infinity];
    for (const shape of shapes) out.push({ shape, from, to });
  };
  const { origin, angle, decks } = city.waterfront, c = Math.cos(angle), s = Math.sin(angle);
  const box = ([l, r, b, t]) => [[l, b], [r, b], [r, t], [l, t]], down = (rect) => box(rect).map((p) => onPoint(city.place, p));
  const run = ([a, b, , e, f, , right, left]) => {
    const long = Math.hypot(e - a, f - b), u = (e - a) / long, v = (f - b) / long;
    return [[a, b, right], [e, f, right], [e, f, left], [a, b, left]].map(([x, y, out]) => [x - v * out, y + u * out]);
  };
  put("wharf:yesler", decks.map((shape) => shape.map(([u, v]) => [origin[0] + u * c - v * s, origin[1] + u * s + v * c])));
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
