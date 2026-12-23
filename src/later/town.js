// Records into triangles. No drawing here, so that the tests can run it.
import { Kit, Sink } from "./build.js";
import { KINDS, floorOf, footprint, frame, lifeOf, plan, twins } from "./plan.js";
import { dwelling, tenement } from "./houses.js";
import { block, store, warehouse } from "./blocks.js";
import { boathouse, carbarn, depot, mill, outhouse, power, shed, stable, tank } from "./works.js";
import { church, school } from "./civic.js";
import { landmark } from "./landmarks/index.js";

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
  const own = r.model && landmark(r.model);
  const p = plan(r, e.seed);
  if (own) own(kit, r, p);
  else BUILDERS[p.kind](kit, p);
  if (r.piles && !own) for (const part of footprint(r)) {
    const [u, v, w, d] = part.rect ?? [0, 0, q.w, q.d], ring = part.ring ?? [[u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [u - w / 2, v + d / 2]];
    kit.piles(ring, -0.12, {});
  }
}

export const CELL = 200;
// What is known of every building before it is drawn: place, floor, life, reach.
export function survey(records, height) {
  const seed = twins(records), list = [];
  for (const r of records) {
    const q = frame(r), life = lifeOf(r);
    if (!(life[1] > life[0])) continue;
    let reach = 0;
    for (const { rect, ring, round } of footprint(r)) {
      if (rect) reach = Math.max(reach, Math.hypot(Math.abs(rect[0]) + rect[2] / 2, Math.abs(rect[1]) + rect[3] / 2));
      else if (ring) for (const [u, v] of ring) reach = Math.max(reach, Math.hypot(u, v));
      else reach = Math.max(reach, round);
    }
    list.push({ r, q, life, reach: reach + 3, floor: floorOf(r, height), ground: height, seed: seed(r), first: 0, count: 0, chunk: null });
  }
  return list;
}
// Sort the buildings into squares, and give each a stretch of the triangles of its square.
export function shells(list, sink = new Sink(1 << 16)) {
  const cells = new Map(), kit = new Kit(sink), chunks = [];
  for (const e of list) {
    const key = Math.floor(e.q.x / CELL) + "," + Math.floor(e.q.y / CELL);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(e);
  }
  for (const [key, members] of cells) {
    const chunk = { key, members, vertex: sink.count, index: sink.indices, from: Infinity, to: -Infinity };
    for (const e of members) {
      const at = sink.indices;
      e.vertex = sink.count - chunk.vertex;
      try {
        raise(kit, e, false);
      } catch (error) {
        console.error("Building " + e.r.id + ": " + (error.stack ?? error.message));
      }
      e.first = at - chunk.index;
      e.count = sink.indices - at;
      e.chunk = chunk;
      chunk.from = Math.min(chunk.from, e.life[0]);
      chunk.to = Math.max(chunk.to, e.life[1]);
    }
    chunk.vertices = sink.count - chunk.vertex;
    chunk.indices = sink.indices - chunk.index;
    chunks.push(chunk);
  }
  return { sink, chunks };
}
export { Kit, Sink };
