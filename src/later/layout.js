// Where the later houses stand, by squares, without what draws them: the builders are in town.js.
// The page needs no more than this where it has a crew. No drawing here, so that the tests can run it.
import { SEA } from "./ground/base.js";
import { floorOf, footprint, frame, lifeOf, twins } from "./plan.js";
import { roomOf } from "../meshes.js";
import { whole } from "../spare.js";
import { SUMMER as FIRST } from "../time.js";
import { START } from "../years.js";
import { lives } from "../lives.js";

export const CELL = 200;
// The height on which a later building was set, for survey(): the walk's ground, and
// a later street or wharf where the building stands on one. The old wharves count as they are
// on the day on which the walk begins, so that a house does not depend on when somebody comes.
export function floors(terrain, under) {
  const land = terrain.outland;
  return (x, y, year) => {
    // Year 0 is a house older than the walk, on the ground of 1878.
    let z = year ? under?.(x, y, year) ?? null : null;
    if (z !== null) return z;
    if (!land?.beyond(x, y)) z = lives.during(START, () => terrain.height(x, y));
    if (!Number.isFinite(z)) z = land?.height(x, y);
    // The bed of the bay under a wharf.
    return Number.isFinite(z) ? Math.max(z, SEA - 4) : NaN;
  };
}
// What stands under a house of a year: a street or a wharf, or the ground before the town was graded.
export const standing = (plan, first) => (x, y, year) => plan.top(x, y, year)?.z ?? (year ? first(x, y, year) : null);
// What is known of every building before it is drawn: place, floor, life, reach. Who knows the
// floors already gives them in the order of the records, see known.js, which keeps them as floats. The page draws nothing
// itself where it has a crew, and leaves out the seeds, by which houses of one kind look alike.
export const survey = (records, height) => whole(surveying(records, height));
export function* surveying(records, height, { floors = null, seeds = true } = {}) {
  const seed = seeds ? twins(records) : () => null, list = [];
  for (const [i, r] of records.entries()) {
    yield;
    const q = frame(r), life = lifeOf(r);
    if (!(life[1] > life[0])) continue;
    // The ground as it lay when the house was built.
    const year = Number.isFinite(life[0]) ? life[0] + 0.05 : (r.start ?? r.built?.[1]) <= FIRST ? FIRST + 0.05 : 0, there = (x, y) => height(x, y, year);
    let reach = 0;
    for (const { rect, ring, round } of footprint(r)) {
      if (rect) reach = Math.max(reach, Math.hypot(Math.abs(rect[0]) + rect[2] / 2, Math.abs(rect[1]) + rect[3] / 2));
      else if (ring) for (const [u, v] of ring) reach = Math.max(reach, Math.hypot(u, v));
      else reach = Math.max(reach, round);
    }
    list.push({ r, q, life, reach: reach + 3, floor: floors ? floors[i] : Math.fround(floorOf(r, there)), ground: there, seed: seed(r), first: 0, count: 0, chunk: null });
  }
  return list;
}
// The houses by squares of a size, each { key, i, j, hollow, members }. A house that one can walk
// into has one of its own.
function* grouped(list, size) {
  const cells = new Map();
  for (const e of list) {
    yield;
    const i = Math.floor(e.q.x / size), j = Math.floor(e.q.y / size), key = e.r.hollow ? "in" + e.r.id : i + "," + j;
    if (!cells.has(key)) cells.set(key, { key, i, j, hollow: !!e.r.hollow, members: [] });
    cells.get(key).members.push(e);
  }
  return cells;
}
// Buildings are drawn by squares, so that those out of view cost nothing.
export const squares = (list) => whole(squaring(list));
export function* squaring(list) {
  const chunks = [...(yield* grouped(list, CELL)).values()];
  for (const chunk of chunks) for (const e of chunk.members) e.chunk = chunk;
  return chunks;
}
// Detail is drawn by smaller squares.
export const NEAR = 50;
export const cellsOf = (list) => whole(celling(list));
export const celling = (list) => grouped(list, NEAR);
export const keyOf = (x, y) => Math.floor(x / NEAR) + "," + Math.floor(y / NEAR);
// What lies in a sink as arrays of its own, for a geometry. Two years lie in one number of `life`.
export function arraysOf({ count, indices, position: corners, face, look, bays, rest, life, index }) {
  const bytes = (a) => new Uint8Array(a.slice(0, count).buffer), position = corners.slice(0, 3 * count);
  return {
    position, face: face.slice(0, 4 * count), look: bytes(look), bays: bytes(bays), rest: bytes(rest),
    life: new Uint16Array(life.slice(0, count).buffer), index: (count > 65535 ? Uint32Array : Uint16Array).from(index.subarray(0, indices)), ...roomOf(position),
  };
}
