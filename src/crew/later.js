// The later town for the crew: its ground and its houses as arrays, ready for the graphics card.
// Each of the crew lays the town out for itself, once, from the files of the walk. An order says
// which town it means: { ready, phase }. ready is for the ground of the build, whose measures are
// in later/known.gz, see known.js. Otherwise phase tells the shops and the grade of Mill Street,
// see mill.js, and all is measured here.
//
// The page may share the files that it has, by crew.share():
//   later.files    { name: bytes }
// Where the page does the jobs itself, it lends what it has already, by crew.lend():
//   later.town     { city, town, first } as below
//   later.plan     the plan of the streets
//   later.houses   { records, height, floors } for surveying() in layout.js
import { bytes, unzipped } from "../bytes.js";
import { FAR_FILE, LAND_FILE, STREETS_FILE, TOWN_FILES, knownFile } from "../files.js";
import { surface, unpackFirst } from "../first/surface.js";
import { base } from "../later/ground/base.js";
import { measure, unpack as unpackKnown } from "../later/ground/known.js";
import { sorting, steps } from "../later/ground/mesh.js";
import { unpack } from "../later/ground/pack.js";
import { planning } from "../later/ground/plan.js";
import { compact } from "../later/ground/compact.js";
import { unpack as unpackSquare } from "../later/ground/ready.js";
import { rooms } from "../later/ground/room.js";
import { arraysOf, cellsOf, floors, squares, standing, surveying } from "../later/layout.js";
import { townFrom } from "../first/townFrom.js";

// A thing is made when it is first asked for.
const kept = new Map();
function once(name, make) {
  if (!kept.has(name)) {
    const made = make();
    // What did not come may come the next time.
    made.catch?.(() => kept.delete(name));
    kept.set(name, made);
  }
  return kept.get(name);
}
const json = (data) => JSON.parse(new TextDecoder().decode(data));
// Files that the page has already come with the order, packed as they were sent.
const file = (name, files) => (files?.[name] ? unzipped(files[name]) : bytes(name)), had = (shared) => shared.get("later.files");

const earth = (files) => once("earth", async () => unpack(await file("later/ground.gz", files)));
const buildings = (shared) => once("buildings", async () => json(await file("later/city.gz", had(shared))));
const list = (files) => once("list", async () => json(await file(STREETS_FILE, files)));
const known = (files) => once("known", async () => {
  const name = knownFile((await list(files)).known);
  return unpackKnown(await file(name, files));
});
// What draws the houses. It comes when houses are wanted, and the page has it only where it does the
// jobs itself. The model of a landmark comes with the first order for its house.
let kit = null;
const builders = () => once("builders", async () => {
  const [town, rough] = await Promise.all([import("../later/town.js"), import("../later/rough.js")]);
  kit = new town.Kit(new town.Sink(1 << 15));
  return { ...town, ...rough };
});
// What the houses with a model are from afar.
const far = (shared) => once("far", async () => {
  const [{ unpack }, data] = await Promise.all([builders(), file(FAR_FILE, had(shared))]);
  return unpack(data);
});
const town1878 = (phase, files) => once("town " + phase, async () => {
  const [grounds, index, hill, shore, flats, point, first] = await Promise.all([...TOWN_FILES, LAND_FILE].map((name) => file(name, files)));
  return { ...townFrom({ grounds, index, hill, shore, flats, point }, phase), first: surface(unpackFirst(first)).height };
});

// The files for the streets, then the plan and what each square needs.
async function gather({ ready, phase }, shared) {
  const [{ records, yards }, there, measures] = await Promise.all([earth(had(shared)), shared.get("later.town") ?? town1878(phase, had(shared)), ready ? known(had(shared)) : null]);
  return once(`streets ${ready ? "ready" : phase}`, () => ({ records, yards, ...there, plan: shared.get("later.plan") ?? null, measured: measures?.measured, floors: measures?.floors, squares: null }));
}
function* planned(streets) {
  return (streets.plan ??= yield* planning(streets.records, base(streets.town, streets.city), streets.measured));
}
function* sorted(streets) {
  const plan = yield* planned(streets);
  return (streets.squares ??= yield* sorting(plan, { yards: streets.yards }));
}

// What the page needs for its own plan of the streets: the records of the ground, the field of
// its clearings, and all that known.js has. `streets` are the names of the squares that the build
// has made, and their version.
export async function begin({ ready, phase }, shared) {
  const files = had(shared);
  // All are asked for at once.
  const [{ records, field }, made] = await Promise.all([earth(files), ready ? known(files) : null, ready ? list(files) : null]);
  // The page takes these with it, and the houses here still need their floors.
  const rest = { records, field: field.slice() };
  if (made) return { ...rest, ...made, trenches: made.trenches.map((a) => a.slice()), floors: made.floors.slice(), streets: await list(files) };
  const streets = await gather({ ready, phase }, shared), records1893 = await buildings(shared);
  return (function* () {
    const plan = yield* planned(streets);
    return { ...rest, ...(yield* measure({ plan, yards: streets.yards, things: streets.city.things, buildings: records1893, height: floors(streets.town, standing(plan, streets.first)) })), streets: null };
  })();
}

const ready = (made) => (made.faces.count && (made.faces = compact(made.faces)), made);
// One square of the ground as steps() in mesh.js gives it, with the room that each of its parts
// takes up and its faces as compact.js has them. packed is its file, if the build has made one.
export async function square(order, shared) {
  const { i, j, packed } = order, key = i + "," + j;
  if (packed) {
    try {
      const data = await unzipped(packed);
      return (function* () {
        return ready(rooms(yield* unpackSquare({ i, j, key }, data)));
      })();
    } catch (error) {
      console.warn(`The crew makes the streets of ${key} itself:`, error.message);
    }
  }
  const streets = await gather(order, shared);
  return (function* () {
    const all = yield* sorted(streets);
    return ready(rooms(yield* steps(all.get(key), streets.plan)));
  })();
}

// The houses, by the squares of layout.js.
async function settle(order, shared) {
  const lent = shared.get("later.houses");
  if (lent) return (lent.town ??= { ...lent, chunks: null });
  const [streets, records] = await Promise.all([gather(order, shared), buildings(shared)]);
  return once(`houses ${order.ready ? "ready" : order.phase}`, () => ({ records, streets, floors: streets.floors, chunks: null }));
}
function* found(houses) {
  if (houses.chunks) return houses;
  const { streets } = houses;
  if (streets) houses.height = floors(streets.town, standing(yield* planned(streets), streets.first));
  const list = yield* surveying(houses.records, houses.height, { floors: houses.floors });
  houses.chunks = new Map(squares(list).map((chunk) => [chunk.key, chunk]));
  houses.cells = cellsOf(list);
  return houses;
}
// The shells of some squares, each house drawn by `draw`, see shelling() in town.js. For each square its
// arrays, null where nothing is drawn, and for each of its houses where its triangles are and what one
// bumps into. A square with a model that is `missing` is left out, to be ordered again. Those in `last`
// will not be, and get a plain house of its kind instead, marked as `plain`.
function* drawn(houses, { keys, last = [] }, missing, shelling, draw) {
  const { chunks } = yield* found(houses), made = [];
  for (const key of keys) {
    const { members } = chunks.get(key);
    if (!last.includes(key) && members.some((e) => missing.has(e.r.model))) continue;
    yield* shelling(kit, { members }, draw);
    yield;
    made.push({ key, arrays: kit.sink.indices ? arraysOf(kit.sink) : null, houses: members.map(({ r, first, count, tall, solids, smokes }) => ({ first, count, tall, solids, smokes, plain: missing.has(r.model) })) });
  }
  return made;
}
// `models` are the names of the models that the houses have, and `soon` those of the next order.
export async function shells(order, shared) {
  const [houses, { fetched, shelling }] = await Promise.all([settle(order, shared), builders()]), coming = fetched(order.models);
  fetched(order.soon);
  return drawn(houses, order, await coming, shelling);
}
// The same as they are from afar, see rough.js. Only a few models are drawn there as well.
export async function rough(order, shared) {
  const { models = [] } = order, [houses, { fetched, shelling, stand }, shapes] = await Promise.all([settle(order, shared), builders(), models.length ? far(shared).catch((error) => console.warn("The far houses are plain for now:", error.message)) : null]);
  const needed = new Set(shapes?.values().map((house) => house.model));
  const missing = shapes ? await fetched(models.filter((name) => needed.has(name))) : new Set(models);
  return drawn(houses, order, missing, shelling, (kit, e) => stand(kit, e, shapes));
}
// The detail of the houses that stand close together, for an eye that is near. A house whose model
// does not come gets none, for its shell is that of the model. Nor do those with a model in `plain`:
// they have the shell of a plain house, and the model may have come since.
export async function detail(order, shared) {
  const [houses, { fetched, raise }] = await Promise.all([settle(order, shared), builders()]), bare = new Set([...await fetched(order.models), ...order.plain ?? []]);
  return (function* () {
    const { members } = (yield* found(houses)).cells.get(order.key);
    kit.sink.reset();
    for (const e of members) {
      if (!bare.has(e.r.model)) raise(kit, e, true);
      yield;
    }
    return kit.sink.indices ? arraysOf(kit.sink) : null;
  })();
}
// Lays out the houses ahead of the first order for them, and has their builders come.
export async function ahead(order, shared) {
  far(shared).catch(() => {});
  const [houses] = await Promise.all([settle(order, shared), builders()]);
  return (function* () {
    yield* found(houses);
  })();
}
