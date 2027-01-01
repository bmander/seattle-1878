// Records into triangles. No drawing here, so that the tests can run it. Where they stand is in
// layout.js. Only the crew draws, so the page does not import this file: it comes with the first
// order for houses, see src/crew/later.js. The models of the landmarks are not in it. Whoever draws
// houses in the walk asks fetched() for theirs first, or they get the plain house of their kind.
import { Kit, Sink } from "./build.js";
import { KINDS, footprint, plan } from "./plan.js";
import { dwelling, tenement } from "./houses.js";
import { block, store, warehouse } from "./blocks.js";
import { boathouse, carbarn, depot, mill, outhouse, power, shed, stable, tank } from "./works.js";
import { church, school } from "./civic.js";
import { fetched, landmark } from "./landmarks/index.js";
import { whole } from "../spare.js";

const hotel = (kit, p) => (p.r.walls && p.r.walls !== "frame" ? block : tenement)(kit, p);
export const BUILDERS = {
  dwelling, tenement, boarding: tenement, hotel, store, block, warehouse, shed, stable, barn: stable, mill, factory: mill,
  church, school, public: school, hospital: school, depot, power, carbarn, tank, boathouse, outhouse,
};
if (KINDS.some((k) => !BUILDERS[k])) throw Error("A kind without a builder");

// Sets the kit to one building, of which nothing is drawn yet.
export const settle = (kit, { r, q, floor, life, ground, seed }) => kit.begin({ id: r.id, x: q.x, y: q.y, z: floor, turn: q.turn, life, ground, seed, wired: r.wired });
// Draw one building into the sink of the kit. The first run gives the shell, a second
// one with near the detail. With `plain` it is the house of its kind, whatever its model.
export function raise(kit, e, near, plain = false) {
  const { r, q } = e;
  kit.near = near;
  settle(kit, e);
  // Heights of a model times this, where a photograph measures the cornice.
  kit.tall = r.tall ?? 1;
  const own = !plain && r.model && landmark(r.model);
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
// The shells of one square, alone in the sink. Each building knows its triangles. `draw` is how
// one of them comes into the sink, see rough.js for another way.
export const shell = (kit, chunk) => whole(shelling(kit, chunk));
export function* shelling(kit, chunk, draw = (kit, e) => (raise(kit, e, false), kit)) {
  const { sink } = kit;
  sink.reset();
  for (const e of chunk.members) {
    yield;
    const at = sink.count;
    e.first = sink.indices;
    const { solids, smokes } = draw(kit, e);
    e.count = sink.indices - e.first;
    e.solids = solids;
    e.smokes = smokes;
    let top = 3;
    for (let i = at; i < sink.count; i++) top = Math.max(top, sink.position[3 * i + 1] - e.floor);
    e.tall = top;
  }
}
export { Kit, Sink, fetched };
