// The town after 1878 in the scene. Every building has a shell that is made once and
// lies in squares of 200 m, and detail that is made when the eye comes near. Neither is
// made again when the date changes: the shader leaves out what does not stand.
// The crew makes both, see src/crew/later.js. The page hands them to the graphics card.
import { hearths } from "../smoke.js";
import * as T from "three";
import { facade, unseen } from "./facade.js";
import { drawGlyphs } from "./glyphs.js";
import { CELL, NEAR, arraysOf, celling, floors, keyOf, squaring, surveying } from "./layout.js";
import { createCrew } from "../crew.js";
import { apartFrom, roomFrom } from "../files.js";
import { finish, houses as housesFile } from "./begin.js";
import { glance } from "./glance.js";
import { houseDay } from "./days.js";
import { called, footprint } from "./plan.js";
import { immobile, showing } from "../chunks.js";
import { faces } from "../sift.js";
import { drawable, spare } from "../spare.js";
import { span } from "../time.js";

// What lies in a sink as a geometry of its own.
export const geometryOf = (sink) => geometryFrom(arraysOf(sink));
function geometryFrom({ position, face, look, bays, rest, life, index, box, sphere: [x, y, z, r] }) {
  const g = new T.BufferGeometry(), set = (name, list, size) => g.setAttribute(name, new T.BufferAttribute(list, size));
  set("position", position, 3);
  for (const [name, list] of Object.entries({ face, look, bays, rest })) set(name, list, 4);
  set("life", life, 2);
  g.setIndex(new T.BufferAttribute(index, 1));
  g.boundingSphere = new T.Sphere(new T.Vector3(x, y, z), r);
  g.boundingBox = new T.Box3(new T.Vector3(...box.slice(0, 3)), new T.Vector3(...box.slice(3)));
  return g;
}

// The records of the houses, each on a line of its own, see lines() in bundle.mjs.
export function* reading(data) {
  const text = new TextDecoder().decode(data), list = [];
  for (let from = text.indexOf("\n") + 1, to; (to = text.indexOf("\n", from)) > 0; from = to + 1) {
    list.push(JSON.parse(text.slice(from, text[to - 1] === "," ? to - 1 : to)));
    yield;
  }
  return list;
}
async function loadRecords() {
  const data = await housesFile().catch(() => null);
  return data ? spare.through(reading(data)) : [];
}

const DETAIL = 170, STEP = 20;
const BATCH = 150; // Houses in one order for shells: some hundredths of a second.
const SOON = 10; // Squares whose models the crew fetches while it makes those before them.
const MARGIN = 40; // Metres by which houses may stand out of their square.
const AGAIN = [2000, 8000, 30000]; // Milliseconds after which an order that failed is given once more, and again.
// The models that these houses have, for the crew to fetch.
const modelsOf = (members) => [...new Set(members.map((e) => e.r.model).filter(Boolean))];
const spot = (x, y, size) => Math.floor(x / size) * 100003 + Math.floor(y / size);

// Town and landscape are drawn one after the other with depths of their own. A square
// is drawn with the landscape, where the hills and the woods stand, and then laid into
// the depths of the town without colour, so that it hides the houses behind it. Only
// what is within reach of the hand is drawn with the town.
function pair(geometry, skin, blind, town, far) {
  const here = immobile(new T.Mesh(geometry, skin)), there = immobile(new T.Mesh(geometry, skin));
  here.name = there.name = "Later";
  town.add(here);
  far.add(there);
  // Sorted by the date when it comes into view. pick() wants the faces of a building together.
  const index = geometry.index.array, sort = faces(geometry), { now } = skin.uniforms;
  // Until update() says where it is drawn, for a square may come before the walk knows its walls.
  here.visible = there.visible = false;
  for (const m of [here, there]) m.userData.cull = (view) => showing(m, view.intersectsBox(geometry.boundingBox)) && sort(Math.fround(now.value));
  return {
    geometry, index,
    place(where) {
      here.visible = where === "town" || where === "far";
      there.visible = where === "far" || where === "shared";
      here.material = where === "far" ? blind : skin;
      here.renderOrder = where === "far" ? -9 : 0;
    },
    drop() {
      town.remove(here);
      far.remove(there);
      geometry.dispose();
    },
  };
}

// laid: { order, crew, floors, awaits } of createGround(), which says how the crew has laid out the
// town, and where streets are still to come.
// Without it, as in the tests, the page does all for the records that it is given.
export async function createLater({ viewer, city, terrain, when, invalidate = () => {}, records, under, laid }) {
  records ??= await loadRecords();
  const land = terrain.outland, ground = floors(terrain, under), { order, crew, floors: levels, awaits } = laid ?? { order: {}, crew: createCrew({}), floors: null, awaits: () => false };
  crew.lend("later.houses", { records, height: ground, floors: levels });
  const found = await spare.through(surveying(records, ground, { floors: levels, seeds: false })), byId = new Map(found.map((e) => [e.r.id, e])), sites = new Map();
  const u = viewer.material.uniforms, now = { value: 0 };
  const shared = { now, visibility: u.visibility, seaPass: u.seaPass, glyphs: { value: drawGlyphs(T) } };
  const skin = facade(shared, false), lace = facade(shared), blind = unseen(shared);
  // A house that one can walk into is drawn by itself and from the outside only. From within
  // one looks out through its walls, and a lining with the real windows stands before them.
  const outer = { skin: facade(shared, false), lace: facade(shared), blind: unseen(shared) };
  for (const m of Object.values(outer)) m.side = T.FrontSide;
  const drawn = drawable(viewer, [skin, lace, blind, ...Object.values(outer)], 5000);
  // For the shadows. The lace has holes, and stands for itself.
  skin.shade = blind, outer.skin.shade = outer.blind;
  const group = new T.Group(), far = new T.Group();
  group.name = far.name = "Later town";
  const smokes = hearths(group);
  viewer.scene.add(group);
  viewer.far.add(far);

  // ---- where the walls are
  const walls = new Map(), nearby = new Set(), solid = (e, u, v, w, d) => {
    const { x, y, c, s } = e.q, a = x + u * c - v * s, b = y + u * s + v * c, r = Math.hypot(w, d) / 2 + 0.4;
    const row = [a, b, w / 2 + 0.29, d / 2 + 0.29, c, s, e];
    for (let i = Math.floor((a - r) / 12); i <= Math.floor((a + r) / 12); i++)
      for (let j = Math.floor((b - r) / 12); j <= Math.floor((b + r) / 12); j++) {
        const k = i * 100003 + j;
        if (!walls.has(k)) walls.set(k, []);
        walls.get(k).push(row);
      }
  };
  const standing = (e, year) => e.life[0] <= year && year < e.life[1], stands = (e) => standing(e, when.clock);
  function inside(path, u, v) {
    let odd = false;
    for (let i = 0, j = path.length - 1; i < path.length; j = i++) {
      const [a, b] = path[i], [c, d] = path[j];
      if (b > v !== d > v && u < ((c - a) * (v - b)) / (d - b) + a) odd = !odd;
      const t = Math.max(0, Math.min(1, ((u - a) * (c - a) + (v - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
      if (Math.hypot(u - a - t * (c - a), v - b - t * (d - b)) < 0.29) return true;
    }
    return odd;
  }
  // Has a later building a wall here?
  function built(x, y) {
    for (const [a, b, w, d, c, s, e] of walls.get(spot(x, y, 12)) ?? []) {
      const u = (x - a) * c + (y - b) * s, v = (y - b) * c - (x - a) * s;
      if (Math.abs(u) >= w || Math.abs(v) >= d || !stands(e)) continue;
      if (!e.q.ring || inside(e.q.ring, (x - e.q.x) * e.q.c + (y - e.q.y) * e.q.s, (y - e.q.y) * e.q.c - (x - e.q.x) * e.q.s)) return true;
    }
    return false;
  }
  await spare.through((function* () {
    for (const e of found) {
      yield;
      // Of an open one the builder says where the walls are, and one can go in.
      for (const { rect, ring, round } of e.r.open ? [] : footprint(e.r)) {
        if (rect) solid(e, ...rect);
        else if (ring) solid(e, 0, 0, 2 * Math.max(...ring.map(([u]) => Math.abs(u))), 2 * Math.max(...ring.map(([, v]) => Math.abs(v))));
        else solid(e, 0, 0, 2 * round, 2 * round);
      }
    }
    // One can walk around every building, wherever it stands.
    for (const [i, j] of new Map(found.map(({ q: { x, y } }) => [spot(x, y, STEP), [Math.floor(x / STEP), Math.floor(y / STEP)]])).values()) {
      yield;
      for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) nearby.add((i + a) * 100003 + j + b);
    }
  })());
  function extend(old) {
    const height = old.height;
    function valid(x, y) {
      if (built(x, y)) return false;
      if (old.valid(x, y)) return true;
      if (!land?.beyond(x, y) || land.within(x, y) || !nearby.has(spot(x, y, STEP)) || land.wet(x, y)) return false;
      const z = height(x, y);
      return Number.isFinite(z) && z >= -54.52;
    }
    function clear(x, y, X, Y) {
      let h = height(x, y);
      const n = Math.max(1, Math.ceil(Math.hypot(X - x, Y - y) / 0.2));
      for (let i = 1; i <= n; i++) {
        const a = x + ((X - x) * i) / n, b = y + ((Y - y) * i) / n, k = height(a, b);
        if (!valid(a, b) || !Number.isFinite(k) || Math.abs(h - k) > 0.38) return false;
        h = k;
      }
      return true;
    }
    return { ...old, valid, bay: (x, y) => !built(x, y) && !!old.bay?.(x, y), clear };
  }

  // ---- shells, some squares at a time
  const [chunks, cells] = await spare.through((function* () {
    return [yield* squaring(found), yield* celling(found)];
  })());
  const byKey = new Map(chunks.map((c) => [c.key, c])), view = glance();
  let waiting = [...chunks], batches = new Map(), gone = false, done, eye = [NaN, NaN];
  const ready = new Promise((ok) => (done = ok)), stats = { buildings: found.length, triangles: 0, vertices: 0, chunks: chunks.length };
  for (const c of chunks) c.room = roomFrom([c.i, c.j], CELL, MARGIN);
  function shape(chunk, { arrays, houses }) {
    chunk.members.forEach((e, i) => Object.assign(e, houses[i]));
    chunk.piece = null;
    if (arrays) {
      const geometry = geometryFrom(arrays);
      chunk.piece = chunk.hollow ? pair(geometry, outer.skin, outer.blind, group, far) : pair(geometry, skin, blind, group, far);
      const { min, max } = geometry.boundingBox;
      chunk.box = geometry.boundingBox;
      chunk.min = min;
      chunk.max = max;
      stats.triangles += arrays.index.length / 3;
      stats.vertices += arrays.position.length / 3;
    }
    for (const e of chunk.members) for (const box of e.solids) solid(e, ...box);
    for (const e of chunk.members) for (const at of e.smokes) smokes.add(at, () => stands(e));
  }
  // The last comes first, see glance.js: of the squares with a house that stands at the date.
  // Then all others. Houses are quickly made and seen from afar. So those within two kilometres
  // come along with the streets within 250 metres.
  function rank() {
    const key = when.now + "," + when.goal;
    for (const c of waiting) {
      if (c.dated !== key) (c.dated = key), (c.due = c.members.some((e) => stands(e) || standing(e, when.goal)));
      c.away = apartFrom([c.i, c.j], CELL, ...eye) || 0;
      c.rank = view.rank(c.away, c.room, c.due, 1 / 8);
    }
    waiting.sort((a, b) => b.rank - a.rank);
    // What was ordered for another view or date moves on with the rest.
    for (const [batch, asked] of batches) asked.ahead(Math.min(...batch.map((c) => c.rank)));
  }
  // No more orders than the crew has hands for, so that the first of the next view need not wait.
  function pass() {
    while (!gone && batches.size < 2 * crew.hands) {
      const first = waiting.findLast((c) => !c.ordered);
      if (!first) return;
      if (!first.due && spare.moving) return void spare.later(pass);
      const batch = [];
      for (let k = waiting.length - 1, houses = 0; k >= 0 && houses < BATCH; k--) {
        const c = waiting[k];
        if (c.ordered) continue;
        if (c.due !== first.due) break;
        c.ordered = true;
        batch.push(c);
        houses += c.members.length;
      }
      const last = batch.filter((c) => c.tries >= AGAIN.length).map((c) => c.key), soon = waiting.filter((c) => !c.ordered && c.due === first.due).slice(-SOON);
      const asked = crew.call("later.shells", { ...order, keys: batch.map((c) => c.key), last, models: modelsOf(batch.flatMap((c) => c.members)), soon: modelsOf(soon.flatMap((c) => c.members)) }, { rank: first.rank });
      batches.set(batch, asked);
      asked.then(async (made) => {
        await drawn;
        if (!gone) for (const one of made) shape(byKey.get(one.key), one);
      }).catch((error) => gone || console.error("The houses of " + batch.map((c) => c.key).join(" "), error)).then(() => {
        batches.delete(batch);
        if (gone) return;
        // What did not come stays among those that wait, for the line may only have been down.
        const lost = batch.filter((c) => c.piece === undefined && (c.tries ??= 0) < AGAIN.length);
        if (lost.length) setTimeout(() => {
          for (const c of lost) c.ordered = false;
          pass();
        }, AGAIN[lost[0].tries]);
        for (const c of lost) c.tries++;
        waiting = waiting.filter((c) => !batch.includes(c) || lost.includes(c));
        if (batch.some((c) => c.members.some(stands))) spare.show(invalidate, !waiting.some((c) => c.due));
        if (waiting.length) pass();
        else done(stats);
      });
    }
  }

  // Whether every house that stands at the date and so many metres from the eye is there, with
  // the detail near by.
  const settled = (reach) => !wanted.length && !left(reach);
  // How many squares of such houses are still to come, for the ring of src/entry/.
  function left(reach) {
    rank();
    return waiting.filter((c) => c.due && c.away < reach).length;
  }

  // ---- detail near the eye
  const fine = new Map(), hollow = [...cells.values()].filter((c) => c.hollow);
  for (const c of cells.values()) c.room = roomFrom([c.i, c.j], NEAR, MARGIN);
  // How far a cell with its overhanging buildings is from the eye.
  const apart = (c, x, y) => apartFrom([c.i, c.j], NEAR, x, y);
  function refine(cell, arrays) {
    if (!arrays) return { place() {}, drop() {} };
    const geometry = geometryFrom(arrays);
    return cell.hollow ? pair(geometry, outer.lace, outer.blind, group, far) : pair(geometry, lace, blind, group, far);
  }
  let at = null, wanted = []; // The cells that are on their way.
  function stream(x, y, high) {
    if (at && Math.hypot(x - at[0], y - at[1]) <= 6) return;
    at = [x, y];
    const near = new Set(), n = Math.ceil(DETAIL / NEAR) + 1, take = (cell) => {
      if (cell && !fine.has(cell.key) && apart(cell, x, y) < DETAIL && cell.members.some(stands)) near.add(cell);
    };
    if (high < DETAIL) {
      hollow.forEach(take);
      for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) take(cells.get(keyOf(x + a * NEAR, y + b * NEAR)));
    }
    for (const [key, piece] of fine)
      if (high >= DETAIL + 40 || apart(cells.get(key), x, y) > DETAIL + 40) piece.drop(), fine.delete(key);
    for (const cell of wanted) if (!near.has(cell)) cell.order.cancel();
    const before = wanted;
    wanted = [...near];
    for (const cell of wanted) {
      const first = view.rank(apart(cell, x, y), cell.room);
      if (before.includes(cell)) {
        cell.order.ahead(first);
        continue;
      }
      const asked = (cell.order = crew.call("later.detail", { ...order, key: cell.key, models: modelsOf(cell.members), plain: modelsOf(cell.members.filter((e) => e.plain)) }, { rank: first }));
      asked.catch((error) => {
        if (error.name === "AbortError") throw error;
        console.error("The detail of " + cell.key, error);
        return null;
      }).then((arrays) => {
        if (gone || cell.order !== asked) return;
        const piece = refine(cell, arrays);
        piece.chunk = cell.members[0].chunk;
        fine.set(cell.key, piece);
        wanted = wanted.filter((c) => c !== cell);
        cell.order = null; // It holds the arrays, and the cell stays for good.
        spare.show(invalidate, !wanted.length);
      }, () => {});
    }
  }
  const stop = when.on(() => (at = null));

  // Called before every picture, with the camera as it will be.
  function update(pose, camera) {
    const { x, y: z, z: back } = camera.position, y = -back, joined = camera.far > 1e5;
    smokes.update(when.clock);
    now.value = Math.min(65534, houseDay(when.clock));
    eye = [x, y];
    view.from(camera);
    if (waiting.length) rank(), pass();
    const floor = ground(x, y);
    stream(x, y, Number.isFinite(floor) ? z - floor : 0);
    for (const c of chunks) {
      if (!c.piece) continue;
      if (c.seen !== when.clock) (c.seen = when.clock), (c.lives = c.members.some(stands)), (c.waits = true);
      // No house stands before the street and the ground under it.
      c.waits &&= c.lives && awaits(c.room);
      c.alive = c.lives && !c.waits;
      const reach = Math.hypot(Math.max(0, c.min.x - x, x - c.max.x), Math.max(0, c.min.y - z, z - c.max.y), Math.max(0, c.min.z - back, back - c.max.z));
      c.where = !c.alive ? "none" : joined ? "shared" : reach < 25 ? "town" : "far";
      c.piece.place(c.where);
    }
    for (const piece of fine.values()) piece.place(piece.chunk.where ?? "none");
  }

  // ---- what is under the pointer
  const ball = new T.Sphere(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), point = new T.Vector3(), normal = new T.Vector3();
  function pick({ ray, far: end = Infinity }) {
    let best = null, limit = end;
    for (const chunk of chunks) {
      if (!chunk.piece || !chunk.alive || !ray.intersectsBox(chunk.box)) continue;
      const { index: array, geometry: { attributes: { position } } } = chunk.piece;
      for (const e of chunk.members) {
        if (!e.count || !stands(e)) continue;
        ball.center.set(e.q.x, e.floor + e.tall / 2, -e.q.y);
        ball.radius = Math.hypot(e.reach, e.tall / 2 + 3);
        if (!ray.intersectsSphere(ball)) continue;
        for (let i = e.first; i < e.first + e.count; i += 3) {
          a.fromBufferAttribute(position, array[i]);
          b.fromBufferAttribute(position, array[i + 1]);
          c.fromBufferAttribute(position, array[i + 2]);
          if (!ray.intersectTriangle(a, b, c, false, point)) continue;
          const distance = point.distanceTo(ray.origin);
          if (distance >= limit) continue;
          limit = distance;
          best = { record: e.r, distance, point: point.clone(), face: { normal: normal.subVectors(b, a).cross(c.sub(a)).normalize().clone() } };
        }
      }
    }
    if (best) best.site = siteOf(best.record);
    return best;
  }
  // The shell of one building for its outline on a photograph, as nine map coordinates for each
  // triangle, or null while it is not drawn yet.
  function shellOf(id) {
    const e = byId.get(id), piece = e?.count && e.chunk.piece;
    if (!piece) return null;
    const { index: array, geometry: { attributes: { position: p } } } = piece, list = [];
    for (let i = e.first; i < e.first + e.count; i += 3)
      list.push([0, 1, 2].flatMap((k) => { const j = array[i + k]; return [p.getX(j), -p.getZ(j), p.getY(j)]; }));
    return list;
  }
  // From where the page looks now, before it draws the first of them.
  if (viewer.camera) {
    view.from(viewer.camera);
    eye = [viewer.camera.position.x, -viewer.camera.position.z];
  }
  rank();
  pass();
  if (!chunks.length) done(stats);
  if (laid) ready.then(() => finish(crew));
  return {
    update, settled, left, pick, extend, group, records, ready, stats, built,
    faces: shellOf,
    byId: (id) => byId.get(id)?.r,
    // Whether a building stands in the picture by now.
    drawn: (id) => !!byId.get(id)?.chunk?.alive,
    // The same object each time, by which the outlines and the panel know the building again.
    site(id) {
      if (!sites.has(id) && byId.has(id)) sites.set(id, siteOf(byId.get(id).r));
      return sites.get(id) ?? null;
    },
    dispose() {
      gone = true;
      stop();
      for (const cell of wanted) cell.order.cancel();
      crew.lend("later.houses");
      for (const c of chunks) c.piece?.drop();
      for (const piece of fine.values()) piece.drop();
      viewer.scene.remove(group);
      viewer.far.remove(far);
      shared.glyphs.value.dispose();
      skin.dispose();
      lace.dispose();
      blind.dispose();
      for (const m of Object.values(outer)) m.dispose();
    },
  };
}

// A record in the form that the inspector knows.
export function siteOf(r) {
  const [from, to] = span(r);
  return { ...r, name: called(r), district: r.district ? r.district.replace(/^landmarks-.*/, "landmark").replaceAll("-", " ") : "Later town", controls: [], views: [], later: r, life: [from, to] };
}
