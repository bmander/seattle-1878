// The ground of the town after 1878, from data/later/ground/*.json: streets, walks, decks,
// trestles, rails and poles, each with its life, and the land that was cleared.
//
//   const ground = await createGround({ viewer, city, terrain, when, invalidate });
//   ground.group            joins the scene
//   ground.extend(town)     the walk's terrain with these surfaces at when.now
//   ground.update(now)      before each frame: the date, and which squares are wanted
//   ground.pick(ray)        { distance, point, face, object, record } of the first surface
//   ground.top(x, y, year)  { z, kind, record } of what one stands on there, or null
//   ground.cleared(x, y, year)
import * as T from "three";
import { bytes } from "../city.js";
import { apartFrom, nameOf, streetFile, streetsFrom, STREETS } from "../files.js";
import { clearedOn, clearing, dig, dugFrom, felled, lay, lift, TRENCH } from "../clearing.js";
import { base, SEA } from "./ground/base.js";
import { sorting, steps } from "./ground/mesh.js";
import { unpack } from "./ground/pack.js";
import { unpack as unpackSquare } from "./ground/ready.js";
import { FROM, planning, SQUARE } from "./ground/plan.js";
import { crossings } from "./ground/names.js";
import { living } from "./ground/living.js";
import { materials } from "./ground/shader.js";
import { walk } from "./ground/walk.js";
import { lives } from "../lives.js";
import { advance, spare } from "../spare.js";

// Metres from the eye to the edge of a square: built, thrown away, small things seen,
// poles and piles seen.
const REACH = 1850, DROP = 2600, NEAR = 260, MID = 1150, FOOT = 750;
const PATIENCE = 10; // Seconds for a square to come before the page makes it.
// They count only while the page has time to look: what came while it was busy is not late.
async function patience() {
  for (let i = 0; i < PATIENCE; i++) await new Promise((done) => setTimeout(done, 1000));
  throw new Error("too slow");
}
const still = () => {};

// ready: whether the ground is the one from which the build has made its squares.
export async function createGround({ viewer, city, terrain, when, invalidate, data = null, pose = null, ready = false }) {
  const soon = () => Math.max(when.now, when.goal) >= FROM;
  // The squares that the build has made, by name: null while one is on its way, its bytes, or
  // false if it did not come.
  const files = new Map();
  const streets = ready ? await bytes("later/streets.json").then((b) => JSON.parse(new TextDecoder().decode(b)), () => null) : null, known = new Set(streets?.squares);
  function ask(name) {
    if (!known.has(name) || files.has(name)) return;
    files.set(name, null);
    Promise.race([bytes(streetFile(name, streets.version)), patience()]).catch((error) => {
      console.warn("The page makes the streets of " + name + " itself:", error.message);
      return false;
    }).then((file) => {
      files.set(name, file);
      spare.wake();
    });
  }
  // They come while the streets are planned. In 1878 none shows, and none is fetched.
  if (pose && streets && soon()) streetsFrom(streets.squares, SQUARE, [pose.x, pose.y]).forEach(ask);
  const { records, field, yards } = unpack(data ?? await bytes("later/ground.gz"));
  const texture = lay(field), ground = base(terrain, city), plan = await spare.through(planning(records, ground));
  const all = [...(await spare.through(sorting(plan, { yards }))).values()];
  dig(...await spare.through(plan.trenches(TRENCH)));
  const looks = materials(viewer.material.uniforms), group = new T.Group();
  viewer.scene.add(group);
  // Trees go where a later house or street has cleared the land.
  viewer.fell?.(clearedOn);
  // The brush and the trees of the lots go with the ground they stand on.
  for (const [id, { at }] of Object.entries(city.things ?? {})) {
    if (!/^(yard|tree)@/.test(id) || !at) continue;
    const z = ground.ground(...at);
    if (z !== null) lives.end(id, dugFrom(...at, z));
  }
  group.name = "Later ground";
  for (const square of all) square.middle = [(square.i + 0.5) * SQUARE, (square.j + 0.5) * SQUARE];
  // A box along x, its two ends first, and a prism of five sides, one metre each. See living.js.
  const unit = shape(new T.BoxGeometry(1, 1, 1).translate(0.5, 0, 0)), round = prism();
  const card = new T.BufferGeometry();
  card.setAttribute("position", new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  card.setIndex([0, 1, 2, 0, 2, 3]);
  // Five sides and an end, along x from 0 to 1. The end comes first, see living.js.
  function prism() {
    const g = new T.BufferGeometry(), at = [], index = [2, 1, 0, 3, 2, 0, 4, 3, 0];
    for (const x of [1, 0]) for (let i = 0; i < 5; i++) at.push(x, 0.5 * Math.cos(i * 1.2566), 0.5 * Math.sin(i * 1.2566));
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5;
      index.push(i, j, i + 5, j, j + 5, i + 5);
    }
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    g.setIndex(index);
    return g;
  }
  function shape(g) {
    g.deleteAttribute("normal"), g.deleteAttribute("uv");
    return g;
  }

  // Things are drawn as long as the eye is within reach of their square. See living.js.
  function mesh(kind, geometry, look, square, sphere, reach) {
    geometry.boundingSphere = sphere;
    const m = kind === "wires" ? new T.LineSegments(geometry, look) : new T.Mesh(geometry, look);
    m.name = "Later " + kind;
    m.userData.reach = reach;
    // pick() knows the lives. The rays of the town would hit what is not there.
    m.raycast = still;
    m.matrixAutoUpdate = false;
    square.group.add(m);
    return m;
  }
  function instances(kind, model, rows, names, sizes, look, square, sphere, reach) {
    if (!rows.count) return;
    const g = new T.InstancedBufferGeometry();
    g.setAttribute("position", model.getAttribute("position"));
    g.setIndex(model.index);
    rows.lists.forEach((list, i) => g.setAttribute(names[i], new T.InstancedBufferAttribute(list, sizes[i])));
    g.instanceCount = rows.count;
    mesh(kind, g, look, square, sphere, reach);
  }
  // Works on a square until the time is up. True once it stands.
  function raise(square, until) {
    const name = nameOf(square), file = files.get(name);
    let step;
    try {
      step = advance(square.work ??= file ? unpackSquare(square, file) : steps(square, plan), until);
    } catch (error) {
      if (!file) throw error;
      console.warn(error.message);
      files.set(name, false);
      square.work = null;
      return false;
    }
    if (!step.done) return false;
    const made = step.value;
    square.work = null;
    if (file) files.delete(name);
    square.group = new T.Group();
    const [x, y] = square.middle, z = Number.isFinite(made.low) ? (made.low + made.high) / 2 : 0;
    const sphere = new T.Sphere(new T.Vector3(x, z, -y), Math.hypot(SQUARE * 0.76, (made.high - made.low) / 2 + 15));
    if (made.faces.count) {
      const g = new T.BufferGeometry();
      ["spot", "way", "look", "life"].forEach((name, i) => g.setAttribute(name, new T.BufferAttribute(made.faces.lists[i], [3, 2, 4, 2][i])));
      g.setIndex(new T.BufferAttribute(made.faces.index, 1));
      square.faces = mesh("faces", g, looks.faces, square, sphere, Infinity);
      square.tops = made.faces.tops / 3;
    }
    const names = ["from", "to", "size", "look", "life"], sizes = [3, 3, 2, 4, 2];
    for (const [where, reach, posts] of [["near", NEAR, NEAR], ["mid", MID, FOOT]]) {
      instances("timber", unit, made.beams[where], names, sizes, looks.timber, square, sphere, reach);
      instances("posts", round, made.posts[where], names, sizes, looks.timber, square, sphere, posts);
    }
    instances("leaves", card, made.leaves, ["root", "sort", "life"], [4, 2, 2], looks.leaves, square, sphere, MID);
    if (made.wires.count) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(made.wires.lists[0], 3));
      g.setAttribute("life", new T.BufferAttribute(made.wires.lists[1], 2));
      mesh("wires", g, looks.wires, square, sphere, NEAR);
    }
    living(square, FOOT);
    group.add(square.group);
    return true;
  }
  function raze(square) {
    for (const m of square.group.children) {
      // The model of a timber is shared.
      m.geometry.dispose();
    }
    group.remove(square.group);
    square.group = square.faces = null;
  }

  // The squares within reach that are not built yet, the farthest first.
  let wanted = [];
  function update(now = when.now) {
    clearing.today.value = now;
    const eye = viewer.camera.position, x = eye.x, y = -eye.z;
    wanted = [];
    for (const square of all) {
      const far = apartFrom([square.i, square.j], SQUARE, x, y);
      square.far = far;
      if (square.group) {
        if (far > DROP) raze(square);
      } else if (far < REACH) {
        wanted.push(square);
        if (far <= STREETS && !square.work && soon()) ask(nameOf(square));
      }
    }
    wanted.sort((p, q) => q.far - p.far);
    if (wanted.length) spare.wake();
  }
  // Nothing of this stands in 1878. Then it is only built ahead, while the eye rests.
  // What is still on its way is passed over.
  const next = () => wanted.findLast((square) => square.work || files.get(nameOf(square)) !== null);
  const quit = spare.add({
    waiting: () => !!next(),
    soon,
    far: () => next().far,
    work(until) {
      const square = next();
      if (!raise(square, until)) return;
      wanted.splice(wanted.indexOf(square), 1);
      if (when.now >= FROM) spare.show(invalidate, !wanted.length);
    },
  });

  const hitting = {};
  function pick(ray) {
    let best = null;
    for (const square of all) {
      const m = square.faces;
      if (!m || !ray.ray.intersectsSphere(m.geometry.boundingSphere)) continue;
      const { index, attributes: { spot, life } } = m.geometry, now = when.now;
      // Without a box of its own each triangle is asked, but only once for a click.
      const a = hitting.a ??= new T.Vector3(), b = hitting.b ??= new T.Vector3(), c = hitting.c ??= new T.Vector3(), p = hitting.p ??= new T.Vector3();
      const at = (v, i) => v.set(spot.array[3 * i], spot.array[3 * i + 2], -spot.array[3 * i + 1]);
      for (let f = 0; f < index.count; f += 3) {
        const i = index.array[f], j = index.array[f + 1], k = index.array[f + 2];
        if (now < life.array[2 * i] || now >= life.array[2 * i + 1]) continue;
        if (!ray.ray.intersectTriangle(at(a, i), at(b, j), at(c, k), false, p)) continue;
        const distance = p.distanceTo(ray.ray.origin);
        if (distance < ray.near || distance > ray.far || (best && distance >= best.distance)) continue;
        const normal = new T.Vector3().subVectors(b, a).cross(c.clone().sub(a)).normalize();
        if (normal.y < 0) normal.negate();
        best = { distance, point: p.clone(), object: m, face: { a: i, b: j, c: k, normal } };
      }
    }
    if (best) best.record = plan.top(best.point.x, -best.point.z, when.now)?.zone.record ?? null;
    return best;
  }

  let met;
  return {
    group, plan, update, pick, looks: Object.values(looks),
    get crossings() { return (met ??= crossings(plan.ways)); },
    // Squares within reach that do not stand yet.
    get waiting() { return wanted.length; },
    // Whether all of them stand that are so many metres from the eye.
    settled: (reach) => !wanted.length || wanted.at(-1).far > reach,
    left: (reach) => wanted.filter((square) => square.far <= reach).length,
    extend: (town) => walk(town, plan, ground, () => when.now),
    cleared: (x, y, year = when.now) => felled(x, y, year, field) >= 0,
    top(x, y, year = when.now) {
      const found = plan.top(x, y, year);
      return found && { z: found.z, kind: found.zone.kind, record: found.zone.record };
    },
    dispose() {
      quit();
      for (const square of all) if (square.group) raze(square);
      group.removeFromParent();
      for (const look of Object.values(looks)) look.dispose();
      for (const g of [unit, round, card]) g.dispose();
      texture.dispose();
      lift();
    },
  };
}
export { SEA };

export { footing } from "./ground/walk.js";
// The ground, the buildings and the fleet as one thing for the viewer.
export function join(ground, town, fleet) {
  return {
    ...town, ground, fleet,
    get crossings() { return ground.crossings; },
    update(pose, camera) {
      ground.update();
      town.update(pose, camera);
      fleet?.update(undefined, camera);
    },
    settled: (reach) => town.settled(reach) && ground.settled(reach) && (fleet?.settled ?? true),
    // What is made until then. The houses farther off come along, see far() in index.js.
    left: (reach) => town.left(8 * reach) + ground.left(reach),
    pick(ray) {
      const a = town.pick(ray), b = ground.pick(ray);
      return a && !(b?.distance < a.distance) ? a : b;
    },
    extend: (old) => town.extend(ground.extend(old)),
    dispose() {
      town.dispose();
      ground.dispose();
      fleet?.dispose();
    },
  };
}
