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
// a later street or wharf where the building stands on one.
export function floors(terrain, under) {
  const land = terrain.outland;
  return (x, y, year) => {
    // Year 0 is a house older than the walk, on the ground of 1878.
    let z = year ? under?.(x, y, year) ?? null : null;
    if (z !== null) return z;
    if (!land?.beyond(x, y)) z = terrain.height(x, y);
    if (!Number.isFinite(z)) z = land?.height(x, y);
    // The bed of the bay under a wharf.
    return Number.isFinite(z) ? Math.max(z, SEA - 4) : NaN;
  };
}
// What is known of every building before it is drawn: place, floor, life, reach.
export const survey = (records, height) => whole(surveying(records, height));
export function* surveying(records, height) {
  const seed = twins(records), list = [];
  for (const r of records) {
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
    list.push({ r, q, life, reach: reach + 3, floor: floorOf(r, there), ground: there, seed: seed(r), first: 0, count: 0, chunk: null });
  }
  return list;
}
// Buildings are drawn by squares, so that those out of view cost nothing.
export function squares(list) {
  const cells = new Map();
  for (const e of list) {
    const i = Math.floor(e.q.x / CELL), j = Math.floor(e.q.y / CELL), key = i + "," + j;
    if (!cells.has(key)) cells.set(key, { key, i, j, members: [] });
    e.chunk = cells.get(key);
    e.chunk.members.push(e);
  }
  return [...cells.values()];
}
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
export { Kit, Sink };
