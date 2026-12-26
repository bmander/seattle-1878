// Records into triangles. No drawing here, so that the tests can run it.
import { Kit, Sink } from "./build.js";
import { SEA } from "./ground/base.js";
import { KINDS, floorOf, footprint, frame, lifeOf, plan, twins } from "./plan.js";
import { dwelling, tenement } from "./houses.js";
import { block, store, warehouse } from "./blocks.js";
import { boathouse, carbarn, depot, mill, outhouse, power, shed, stable, tank } from "./works.js";
import { church, school } from "./civic.js";
import { landmark } from "./landmarks/index.js";
import { whole } from "../spare.js";
import { SUMMER as FIRST } from "../time.js";
import { START } from "../years.js";
import { lives } from "../lives.js";

const hotel = (kit, p) => (p.r.walls && p.r.walls !== "frame" ? block : tenement)(kit, p);
export const BUILDERS = {
  dwelling, tenement, boarding: tenement, hotel, store, block, warehouse, shed, stable, barn: stable, mill, factory: mill,
  church, school, public: school, hospital: school, depot, power, carbarn, tank, boathouse, outhouse,
};
if (KINDS.some((k) => !BUILDERS[k])) throw Error("A kind without a builder");

// Draw one building into the sink of the kit. The first run gives the shell, a second
// one with near the detail.
export function raise(kit, e, near) {
  const { r, q } = e;
  kit.near = near;
  kit.begin({ id: r.id, x: q.x, y: q.y, z: e.floor, turn: q.turn, life: e.life, ground: e.ground, seed: e.seed });
  // Heights of a model times this, where a photograph measures the cornice.
  kit.tall = r.tall ?? 1;
  const own = r.model && landmark(r.model);
  const p = plan(r, e.seed);
  try {
    if (own) own(kit, r, p);
    else BUILDERS[p.kind](kit, p);
  } catch (error) {
    kit.deep = 0;
    console.error(`Building ${r.id} (${r.model ?? r.kind}): ${error.stack ?? error}`);
  }
  if (r.piles && !own) for (const part of footprint(r)) {
    const [u, v, w, d] = part.rect ?? [0, 0, q.w, q.d], ring = part.ring ?? [[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]];
    kit.piles(ring, -0.12, {});
  }
}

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
// Buildings are drawn by squares, so that those out of view cost nothing. A house that one can
// walk into is drawn by itself.
export const squares = (list) => whole(squaring(list));
export function* squaring(list) {
  const cells = new Map();
  for (const e of list) {
    yield;
    const i = Math.floor(e.q.x / CELL), j = Math.floor(e.q.y / CELL), key = e.r.hollow ? "in" + e.r.id : i + "," + j;
    if (!cells.has(key)) cells.set(key, { key, i, j, hollow: !!e.r.hollow, members: [] });
    e.chunk = cells.get(key);
    e.chunk.members.push(e);
  }
  return [...cells.values()];
}
// Detail is drawn by smaller squares. A house that one can walk into has one of its own.
export const NEAR = 50;
export const cellsOf = (list) => whole(celling(list));
export function* celling(list) {
  const cells = new Map(), middle = (v) => (Math.floor(v / NEAR) + 0.5) * NEAR;
  for (const e of list) {
    yield;
    const key = e.r.hollow ? "in" + e.r.id : keyOf(e.q.x, e.q.y);
    if (!cells.has(key)) cells.set(key, { key, x: middle(e.q.x), y: middle(e.q.y), members: [] });
    cells.get(key).members.push(e);
  }
  return cells;
}
export const keyOf = (x, y) => Math.floor(x / NEAR) + "," + Math.floor(y / NEAR);
// The shells of one square, alone in the sink. Each building knows its triangles.
export const shell = (kit, chunk) => whole(shelling(kit, chunk));
export function* shelling(kit, chunk) {
  const { sink } = kit;
  sink.reset();
  for (const e of chunk.members) {
    yield;
    const at = sink.count;
    e.first = sink.indices;
    raise(kit, e, false);
    e.count = sink.indices - e.first;
    e.solids = kit.solids;
    e.smokes = kit.smokes;
    let top = 3;
    for (let i = at; i < sink.count; i++) top = Math.max(top, sink.position[3 * i + 1] - e.floor);
    e.tall = top;
  }
}
// A part of a sink as arrays of its own, for a geometry. Two years lie in one number of `life`.
export function arraysOf(sink, first = 0, count = sink.count - first, start = 0, length = sink.indices - start) {
  const to = first + count, bytes = (a) => new Uint8Array(a.slice(first, to).buffer);
  const index = count > 65535 ? new Uint32Array(length) : new Uint16Array(length), position = sink.position.slice(3 * first, 3 * to);
  for (let i = 0; i < length; i++) index[i] = sink.index[start + i] - first;
  return {
    position, face: sink.face.slice(4 * first, 4 * to), look: bytes(sink.look), bays: bytes(sink.bays), rest: bytes(sink.rest),
    life: new Uint16Array(sink.life.slice(first, to).buffer), index, ...roomOf(position),
  };
}
// The box around corners, as [least x, y, z, most x, y, z], and the sphere about its middle.
export function roomOf(position) {
  const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < position.length; i += 3) for (let k = 0; k < 3; k++) {
    const v = position[i + k];
    if (v < box[k]) box[k] = v;
    if (v > box[k + 3]) box[k + 3] = v;
  }
  const [x, y, z] = [0, 1, 2].map((k) => (box[k] + box[k + 3]) * 0.5);
  let far = 0;
  for (let i = 0; i < position.length; i += 3) far = Math.max(far, (position[i] - x) ** 2 + (position[i + 1] - y) ** 2 + (position[i + 2] - z) ** 2);
  return { box, sphere: [x, y, z, Math.sqrt(far)] };
}
export { Kit, Sink };
