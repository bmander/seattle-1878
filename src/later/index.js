// The town after 1878 in the scene. Every building has a shell that is made once and
// lies in squares of 200 m, and detail that is made when the eye comes near. Neither is
// made again when the date changes: the shader leaves out what does not stand.
import { hearths } from "../smoke.js";
import * as T from "three";
import { bytes } from "../bytes.js";
import { facade, packYear, unseen } from "./facade.js";
import { drawGlyphs } from "./glyphs.js";
import { CELL, Kit, Sink, floors, raise, shelling, squares, surveying } from "./town.js";
import { called, footprint } from "./plan.js";
import { showing } from "../chunks.js";
import { faces } from "../sift.js";
import { advance, spare } from "../spare.js";
import { span } from "../time.js";

// A part of a sink as a geometry of its own.
export function geometryOf(sink, first = 0, count = sink.count - first, start = 0, length = sink.indices - start) {
  const g = new T.BufferGeometry(), to = first + count, bytes = (a) => new Uint8Array(a.slice(first, to).buffer);
  g.setAttribute("position", new T.BufferAttribute(sink.position.slice(3 * first, 3 * to), 3));
  g.setAttribute("face", new T.BufferAttribute(sink.face.slice(4 * first, 4 * to), 4));
  g.setAttribute("look", new T.BufferAttribute(bytes(sink.look), 4));
  g.setAttribute("bays", new T.BufferAttribute(bytes(sink.bays), 4));
  g.setAttribute("rest", new T.BufferAttribute(bytes(sink.rest), 4));
  g.setAttribute("life", new T.BufferAttribute(new Uint16Array(sink.life.slice(first, to).buffer), 2));
  const index = count > 65535 ? new Uint32Array(length) : new Uint16Array(length);
  for (let i = 0; i < length; i++) index[i] = sink.index[start + i] - first;
  g.setIndex(new T.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

export async function loadRecords(url = "later/city.gz") {
  const data = await bytes(url).catch(() => null);
  return data ? JSON.parse(new TextDecoder().decode(data)) : [];
}

const NEAR = 50, DETAIL = 170, STEP = 20;
const spot = (x, y, size) => Math.floor(x / size) * 100003 + Math.floor(y / size);

// Town and landscape are drawn one after the other with depths of their own. A square
// is drawn with the landscape, where the hills and the woods stand, and then laid into
// the depths of the town without colour, so that it hides the houses behind it. Only
// what is within reach of the hand is drawn with the town.
function pair(geometry, skin, blind, town, far) {
  const here = new T.Mesh(geometry, skin), there = new T.Mesh(geometry, skin);
  here.name = there.name = "Later";
  town.add(here);
  far.add(there);
  // Sorted by the date when it comes into view. pick() wants the faces of a building together.
  const index = geometry.index.array.slice(), sort = faces(geometry, Infinity, index), { now } = skin.uniforms;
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

export async function createLater({ viewer, city, terrain, when, invalidate = () => {}, records, under }) {
  records ??= await loadRecords();
  const land = terrain.outland, ground = floors(terrain, under);
  const found = await spare.through(surveying(records, ground)), byId = new Map(found.map((e) => [e.r.id, e])), sites = new Map();
  const u = viewer.material.uniforms, now = { value: 0 };
  const shared = { now, visibility: u.visibility, seaPass: u.seaPass, glyphs: { value: drawGlyphs(T) } };
  const skin = facade(shared, false), lace = facade(shared), blind = unseen(shared);
  // A house that one can walk into is drawn by itself and from the outside only. From within
  // one looks out through its walls, and a lining with the real windows stands before them.
  const outer = { skin: facade(shared, false), lace: facade(shared), blind: unseen(shared) };
  for (const m of Object.values(outer)) m.side = T.FrontSide;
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
  const standing = (e, year) => e.life[0] <= year && year < e.life[1], stands = (e) => standing(e, when.now);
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
  for (const e of found) {
    // Of an open one the builder says where the walls are, and one can go in.
    for (const { rect, ring, round } of e.r.open ? [] : footprint(e.r)) {
      if (rect) solid(e, ...rect);
      else if (ring) solid(e, 0, 0, 2 * Math.max(...ring.map(([u]) => Math.abs(u))), 2 * Math.max(...ring.map(([, v]) => Math.abs(v))));
      else solid(e, 0, 0, 2 * round, 2 * round);
    }
    // One can walk around every building, wherever it stands.
    const i = Math.floor(e.q.x / STEP), j = Math.floor(e.q.y / STEP);
    for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) nearby.add((i + a) * 100003 + j + b);
  }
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
    return { ...old, valid, clear };
  }

  // ---- shells, one square after another
  const hollow = found.filter((e) => e.r.hollow), chunks = squares(found.filter((e) => !e.r.hollow));
  for (const e of hollow) chunks.push((e.chunk = { ...squares([e])[0], hollow: true }));
  const kit = new Kit(new Sink(1 << 15)), detail = new Kit(new Sink(1 << 14));
  let waiting = [...chunks], done;
  const ready = new Promise((ok) => (done = ok)), stats = { buildings: found.length, triangles: 0, vertices: 0, chunks: chunks.length };
  function* shape(chunk) {
    const { sink } = kit;
    yield* shelling(kit, chunk);
    yield;
    chunk.piece = null;
    if (sink.indices) {
      const geometry = geometryOf(sink);
      chunk.piece = chunk.hollow ? pair(geometry, outer.skin, outer.blind, group, far) : pair(geometry, skin, blind, group, far);
      const { min, max } = geometry.boundingBox;
      chunk.box = geometry.boundingBox;
      chunk.min = min;
      chunk.max = max;
    }
    for (const e of chunk.members) for (const box of e.solids) solid(e, ...box);
    for (const e of chunk.members) for (const at of e.smokes) smokes.add(at, () => stands(e));
    stats.triangles += sink.indices / 3;
    stats.vertices += sink.count;
  }
  // The last comes first: of the squares with a house that stands at the date the nearest to
  // the eye, also when it hops away while the town is still being built. Then all others.
  let eye = [NaN, NaN], sorted = null, work = null;
  const away = (c) => Math.hypot((c.i + 0.5) * CELL - eye[0], (c.j + 0.5) * CELL - eye[1]) || 0;
  function next() {
    const key = [...eye, when.now, when.goal].join();
    if (sorted !== key) {
      sorted = key;
      for (const c of waiting) c.due = c.members.some((e) => stands(e) || standing(e, when.goal));
      waiting.sort((a, b) => a.due - b.due || away(b) - away(a));
    }
    return waiting.at(-1);
  }
  const quit = spare.add({
    waiting: () => !!work || waiting.length > 0,
    soon: () => (work?.chunk ?? next()).due,
    // Houses are quickly made and seen from afar. So those within two kilometres come along
    // with the streets within 250 metres.
    far: () => away(work?.chunk ?? next()) / 8,
    work(until) {
      if (!work) {
        const chunk = next();
        waiting.pop();
        work = { chunk, steps: shape(chunk) };
      }
      const { chunk, steps } = work;
      if (!advance(steps, until).done) return;
      work = null;
      if (!waiting.length) done(stats);
      if (chunk.members.some(stands)) spare.show(invalidate, !next()?.due);
    },
  });

  // Whether every house that stands at the date and so many metres from the eye is there, with
  // the detail near by. What has never been looked at has no eye yet.
  function settled(reach) {
    const near = (chunk) => !!chunk?.due && away(chunk) < reach;
    return !wanted.length && !near(work?.chunk) && !near(next());
  }

  // How many squares of such houses are still to come, for the bar of the opening.
  function left(reach) {
    next();
    return waiting.filter((c) => c.due && away(c) < reach).length + (work?.chunk.due ? 1 : 0);
  }

  // ---- detail near the eye
  const fine = new Map(), cells = new Map();
  for (const e of found) {
    const k = e.r.hollow ? "in" + e.r.id : spot(e.q.x, e.q.y, NEAR);
    if (!cells.has(k)) cells.set(k, { x: (Math.floor(e.q.x / NEAR) + 0.5) * NEAR, y: (Math.floor(e.q.y / NEAR) + 0.5) * NEAR, members: [] });
    cells.get(k).members.push(e);
  }
  // How far a cell with its overhanging buildings is from the eye.
  const apart = (c, x, y) => Math.hypot(Math.max(0, Math.abs(c.x - x) - NEAR / 2), Math.max(0, Math.abs(c.y - y) - NEAR / 2));
  function refine(cell) {
    const sink = detail.sink;
    sink.reset();
    for (const e of cell.members) raise(detail, e, true);
    if (sink.indices && cell.members[0].r.hollow) return pair(geometryOf(sink), outer.lace, outer.blind, group, far);
    return sink.indices ? pair(geometryOf(sink), lace, blind, group, far) : { place() {}, drop() {} };
  }
  let at = null, wanted = [];
  function stream(x, y, high) {
    if (!at || Math.hypot(x - at[0], y - at[1]) > 6) {
      at = [x, y];
      wanted = [];
      const n = Math.ceil(DETAIL / NEAR) + 1, i = Math.floor(x / NEAR), j = Math.floor(y / NEAR);
      if (high < DETAIL)
        for (const e of hollow) {
          const key = "in" + e.r.id, cell = cells.get(key);
          if (!fine.has(key) && apart(cell, x, y) < DETAIL) wanted.push([apart(cell, x, y), key, cell]);
        }
      if (high < DETAIL)
        for (let a = -n; a <= n; a++)
          for (let b = -n; b <= n; b++) {
            const key = (i + a) * 100003 + j + b, cell = cells.get(key);
            if (cell && !fine.has(key) && apart(cell, x, y) < DETAIL) wanted.push([apart(cell, x, y), key, cell]);
          }
      wanted.sort((a, b) => b[0] - a[0]);
      for (const [key, piece] of fine)
        if (high >= DETAIL + 40 || apart(cells.get(key), x, y) > DETAIL + 40) piece.drop(), fine.delete(key);
    }
    const t = performance.now();
    while (wanted.length && performance.now() - t < (spare.covered ? 200 : 5)) {
      const [, key, cell] = wanted.pop();
      if (!cell.members.some(stands)) continue;
      const piece = refine(cell);
      piece.chunk = cell.members[0].chunk;
      fine.set(key, piece);
    }
    if (wanted.length) invalidate();
  }
  const stop = when.on(() => (at = null));

  // Called before every picture, with the camera as it will be.
  function update(pose, camera) {
    const { x, y: z, z: back } = camera.position, y = -back, joined = camera.far > 1e5;
    smokes.update(when.now);
    now.value = Math.max(0, Math.min(65534, (when.now - 1850) * 1000));
    if (waiting.length && !(Math.hypot(x - eye[0], y - eye[1]) < 60)) eye = [x, y];
    const floor = ground(x, y);
    stream(x, y, Number.isFinite(floor) ? z - floor : 0);
    for (const c of chunks) {
      if (!c.piece) continue;
      if (c.seen !== when.now) (c.seen = when.now), (c.alive = c.members.some(stands));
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
  return {
    update, settled, left, pick, extend, group, records, looks: [skin, lace, blind, ...Object.values(outer)], ready, stats, built,
    faces: shellOf,
    byId: (id) => byId.get(id)?.r,
    // The same object each time, by which the outlines and the panel know the building again.
    site(id) {
      if (!sites.has(id) && byId.has(id)) sites.set(id, siteOf(byId.get(id).r));
      return sites.get(id) ?? null;
    },
    dispose() {
      quit();
      stop();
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
