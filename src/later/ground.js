// The ground of the town after 1878, from data/later/ground/*.json: streets, walks, decks,
// trestles, rails and poles, each with its life, and the land that was cleared.
//
//   const ground = await createGround({ viewer, city, terrain, when, invalidate });
//   ground.group            joins the scene
//   ground.extend(town)     the walk's terrain with these surfaces at when.now
//   ground.update()         before each frame: the date, and which squares are wanted
//   ground.pick(ray)        { distance, point, face, object, record } of the first surface
//   ground.top(x, y, year)  { z, kind, record } of what one stands on there, or null
//   ground.cleared(x, y, year)
//
// What takes long is done by the crew, see src/crew/later.js: it measures the old ground and
// makes the squares. The page plans the streets from its measures and hands the squares to the
// graphics card.
import * as T from "three";
import { crew as workers, createCrew } from "../crew.js";
import { packed } from "../bytes.js";
import { dateAt, kindle, latest } from "../burning.js";
import { STREETS, apartFrom, nameOf, roomFrom, streetFile } from "../files.js";
import { clearing, dig, felled, lift, patch, patched } from "../clearing.js";
import { base, SEA } from "./ground/base.js";
import { FROM, planning, SQUARE } from "./ground/plan.js";
import { crossing } from "./ground/names.js";
import { dayOf } from "./ground/compact.js";
import { living } from "./ground/living.js";
import { P } from "./ground/mesh.js";
import { materials } from "./ground/shader.js";
import { walk } from "./ground/walk.js";
import { drawable, spare, whole } from "../spare.js";
import { hang, kindleLamps, unhang } from "../streetLight.js";
import { spent } from "../passing.js";
import { begin, clear, prepare } from "./begin.js";
import { glance } from "./glance.js";

// Metres from the eye to the edge of a square: built, thrown away, small things seen,
// poles and piles seen.
const REACH = 1850, DROP = 2600, NEAR = 260, MID = 1150, FOOT = 750;
const BESIDE = 60; // Metres from the eye within which a square waits for the plan.
const PATIENCE = 10; // Seconds for a file to come before the crew makes its square.
const FETCHES = 6; // Files on their way at the same time.
// They count only while the page has time to look: what came while it was busy is not late.
async function patience() {
  for (let i = 0; i < PATIENCE; i++) await new Promise((done) => setTimeout(done, 1000));
  throw new Error("too slow");
}
const still = () => {};

// ready: whether the ground is the one from which the build has made its squares. fitted: whether a
// building of 1878 stands otherwise than in the files. The crew does not know of it, and the page
// does all by itself. opens({ update }) is called when the first squares can come, long before all is
// ready, and risen(room) when one has come. begun: what begin() in begin.js has given for this ground, if it was called.
export async function createGround({ viewer, city, terrain, when, invalidate, ready = false, fitted = false, phase = 0, begun = null, risen = () => {}, opens = () => {} }) {
  const soon = () => Math.max(when.now, when.goal) >= FROM;
  const crew = fitted ? createCrew({}) : workers;
  let order = { ready, phase };
  crew.lend("later.town", { city, town: terrain, first: (...at) => viewer.first?.height(...at) ?? null });
  const first = begun ?? begin(crew, order);
  if (!begun) prepare(crew, order);
  let made = await first.catch((error) => {
    // Files of two builds, or one that is missing. Then all is measured anew.
    if (!ready) throw error;
    console.warn("The later ground of the build does not fit:", error.message);
  });
  made ??= await begin(crew, order = { ready: false, phase });
  const { records, field, streets } = made, known = new Set(streets?.squares), ground = base(terrain, city);
  // The files of squares, by name: null while one is on its way, its bytes, or false if it did not come.
  const files = new Map();
  let coming = 0;
  // One that is near and in view waits for none of the others, and they let all other files go ahead.
  function ask(name, first) {
    if (files.has(name) || (coming >= FETCHES && !first)) return;
    files.set(name, null);
    coming++;
    Promise.race([packed(streetFile(name, streets.version), undefined, first ? "auto" : "low"), patience()]).catch((error) => {
      console.warn("The crew makes the streets of " + name + " itself:", error.message);
      return false;
    }).then((file) => {
      coming--;
      files.set(name, file);
      pass();
    });
  }
  const { texture, fallen } = clear(made);
  let plan = null;
  kindle(city?.fire);
  dig(...made.trenches);
  // Until a square stands the old ground lies there, and one walks on that.
  for (const [i, j] of made.squares) patch(i, j, false);
  const all = made.squares.map(([i, j, first, last]) => ({ i, j, first, last, middle: [(i + 0.5) * SQUARE, (j + 0.5) * SQUARE], group: null, far: Infinity, order: null }));
  const looks = materials(viewer.material.uniforms), group = new T.Group();
  viewer.scene.add(group);
  group.name = "Later ground";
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
  function mesh(kind, geometry, look, square, sphere, reach, box) {
    geometry.boundingSphere = sphere;
    const m = kind === "wires" ? new T.LineSegments(geometry, look) : new T.Mesh(geometry, look);
    m.name = "Later " + kind;
    m.userData.reach = reach;
    m.userData.box = box;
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
    mesh(kind, g, look, square, sphere, reach, rows.box);
  }
  // What the crew has made of a square joins the scene.
  function raise(square, made) {
    square.group = new T.Group();
    const [x, y] = square.middle, z = Number.isFinite(made.low) ? (made.low + made.high) / 2 : 0;
    const sphere = new T.Sphere(new T.Vector3(x, z, -y), Math.hypot(SQUARE * 0.76, (made.high - made.low) / 2 + 15));
    if (made.faces.count) {
      const g = new T.BufferGeometry();
      const { lists, size, from, step } = made.faces;
      ["spot", "way", "look", "life"].forEach((name, i) => g.setAttribute(name, new T.BufferAttribute(lists[i], [size, 2, 4, 2][i])));
      // Only the graphics card asks for these, see lost().
      for (const name of ["way", "look"]) spent(g.attributes[name]);
      g.setIndex(new T.BufferAttribute(made.faces.index, 1));
      // Its corners are whole numbers of steps, see compact.js, and so is its sphere.
      const m = square.faces = mesh("faces", g, looks.faces, square, sphere.clone(), Infinity, made.faces.box);
      m.matrix.makeScale(step, step, step).setPosition(...from);
      m.matrixWorld.copy(m.matrix);
      g.boundingSphere.applyMatrix4(m.matrix.clone().invert());
      square.sphere = sphere;
      square.tops = made.faces.tops / 3;
      square.index = made.faces.index;
    }
    const names = ["from", "to", "size", "look", "life"], sizes = [3, 3, 2, 4, 2];
    for (const [where, reach, posts] of [["near", NEAR, NEAR], ["mid", MID, FOOT]]) {
      instances("timber", unit, made.beams[where], names, sizes, looks.timber, square, sphere, reach);
      instances("posts", round, made.posts[where], names, sizes, looks.timber, square, sphere, posts);
    }
    for (const where of ["near", "mid"]) hang(square, made.posts[where], P.bulb);
    instances("leaves", card, made.leaves, ["root", "sort", "life"], [4, 2, 2], looks.leaves, square, sphere, MID);
    if (made.wires.count) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(made.wires.lists[0], 3));
      g.setAttribute("life", new T.BufferAttribute(made.wires.lists[1], 2));
      mesh("wires", g, looks.wires, square, sphere, NEAR, made.wires.box);
    }
    living(square, FOOT, awaits);
    group.add(square.group);
    patch(square.i, square.j, true);
    risen(room(square));
  }
  function raze(square) {
    for (const m of square.group.children) {
      // The model of a timber is shared.
      m.geometry.dispose();
    }
    unhang(square);
    group.remove(square.group);
    square.group = square.faces = square.index = null;
    patch(square.i, square.j, false);
  }

  // A card that has lost its memory gets all squares anew, as they come into reach.
  const lost = () => all.forEach((square) => square.group && raze(square)), canvas = viewer.renderer?.domElement;
  canvas?.addEventListener("webglcontextlost", lost);

  // The squares within reach that do not stand yet, the first to be made last.
  const drawn = drawable(viewer, Object.values(looks), 5000);
  let wanted = [], gone = false;
  const view = glance();
  // Whether a square has anything at the date, or at the one to which the years glide.
  const due = ({ first, last }) => [when.now, when.goal].some((year) => year >= first && year < last);
  const room = ({ i, j }) => roomFrom([i, j], SQUARE);
  function update() {
    clearing.today.value = when.now;
    const eye = viewer.camera.position, x = eye.x, y = -eye.z;
    kindleLamps(when.now, eye);
    view.from(viewer.camera);
    wanted = [];
    for (const square of all) {
      const far = apartFrom([square.i, square.j], SQUARE, x, y);
      square.far = far;
      if (square.group) {
        if (far > DROP) raze(square);
      } else if (far < REACH && !square.broken) {
        square.due = due(square);
        square.rank = view.rank(far, room(square), square.due);
        square.order?.ahead(square.rank);
        // Those behind one's back can wait until the crew has made them, and cost no traffic.
        square.fetch = square.due && known.has(nameOf(square)) && (far <= STREETS || view.sees(room(square)));
        wanted.push(square);
      }
    }
    wanted.sort((p, q) => q.rank - p.rank);
    if (wanted.length) pass();
  }
  // Orders the next squares, no more than the crew has hands for, so that the first of the next
  // view need not wait. In 1878 nothing of this shows. Then no file is fetched for it, and the
  // squares are only made ahead, while the eye rests.
  let ordered = 0;
  function pass() {
    if (gone) return;
    const shows = soon();
    if (!shows && spare.moving) return void spare.later(pass);
    for (let k = wanted.length - 1; k >= 0 && ordered < 2 * crew.hands + 1; k--) {
      const square = wanted[k], name = nameOf(square);
      if (square.order) continue;
      if (shows && square.fetch) ask(name, square.rank < NEAR);
      // Without the plan one cannot stand on it, and so not next to it. Its file comes all the same.
      if (!plan && square.far < BESIDE) continue;
      const file = files.get(name);
      if (file === null) continue;
      // It waits for one of those that are on their way.
      if (file === undefined && shows && square.fetch) continue;
      files.delete(name);
      const data = { ...order, i: square.i, j: square.j, packed: file || null };
      square.order = crew.call("later.square", data, { rank: square.rank, transfer: file ? [file.buffer] : [] });
      ordered++;
      square.order.then(async (made) => {
        await drawn;
        if (gone) return;
        raise(square, made);
        wanted = wanted.filter((other) => other !== square);
        if (due(square)) spare.show(invalidate, !wanted.some((other) => other.due));
      }).catch((error) => {
        if (gone) return;
        console.error("The streets of " + name, error);
        // Once more without the file, which may have gone down with a worker.
        if (file) return void files.set(name, false);
        square.broken = true;
        patch(square.i, square.j, true);
        wanted = wanted.filter((other) => other !== square);
      }).finally(() => {
        square.order = null;
        ordered--;
        pass();
      });
    }
  }

  // Whether streets are still to come in a part of the map, so that a house there has to wait.
  const awaits = ([w, s, e, n]) => wanted.some((q) => q.due && w < (q.i + 1) * SQUARE && e > q.i * SQUARE && s < (q.j + 1) * SQUARE && n > q.j * SQUARE);

  // How many squares are still to come that have anything at the date so many metres from the eye.
  const left = (reach) => wanted.filter((square) => square.due && square.far <= reach).length;

  const hitting = {};
  function pick(ray) {
    let best = null;
    for (const square of all) {
      const m = square.faces;
      if (!m || !ray.ray.intersectsSphere(square.sphere)) continue;
      const { index } = square, { spot, life } = m.geometry.attributes, now = dayOf(when.now), late = dayOf(latest());
      // Without a box of its own each triangle is asked, but only once for a click.
      const a = hitting.a ??= new T.Vector3(), b = hitting.b ??= new T.Vector3(), c = hitting.c ??= new T.Vector3(), p = hitting.p ??= new T.Vector3();
      const at = (v, i) => v.fromBufferAttribute(spot, i).applyMatrix4(m.matrix);
      for (let f = 0; f < index.length; f += 3) {
        const i = index[f], j = index[f + 1], k = index[f + 2];
        const stands = (day) => day >= life.array[2 * i] && day < life.array[2 * i + 1];
        if (!stands(now) && !stands(late)) continue;
        if (!ray.ray.intersectTriangle(at(a, i), at(b, j), at(c, k), false, p)) continue;
        const distance = p.distanceTo(ray.ray.origin);
        if (distance < ray.near || distance > ray.far || (best && distance >= best.distance) || !stands(dayOf(dateAt(p.x, -p.z)))) continue;
        const normal = new T.Vector3().subVectors(b, a).cross(c.clone().sub(a)).normalize();
        if (normal.y < 0) normal.negate();
        best = { distance, point: p.clone(), object: m, face: { a: i, b: j, c: k, normal } };
      }
    }
    if (best) best.record = plan.top(best.point.x, -best.point.z, dateAt(best.point.x, -best.point.z))?.zone.record ?? null;
    return best;
  }

  // Without workers the page needs the plan for the squares themselves.
  if (!crew.alone) opens({ update });
  plan = await spare.through(planning(records, ground, made.measured));
  crew.lend("later.plan", plan);
  await fallen;
  update();
  // Found in spare time. Who asks before gets them at once.
  const search = crossing(plan.ways);
  let met;
  spare.through(search, { far: () => 0 }).then((all) => (met ??= all));
  return {
    group, plan, records, update, pick, laid: { order, crew, floors: made.floors, awaits },
    get crossings() { return (met ??= whole(search)); },
    // Squares within reach that do not stand yet.
    get waiting() { return wanted.length; },
    // Whether all of them stand that have anything at the date so many metres from the eye.
    settled: (reach) => !left(reach),
    left,
    extend: (town) => walk(town, plan, ground, dateAt, patched),
    cleared: (x, y, year = when.now) => felled(x, y, year, field) >= 0,
    top(x, y, year = dateAt(x, y)) {
      const found = plan.top(x, y, year);
      return found && { z: found.z, kind: found.zone.kind, record: found.zone.record };
    },
    dispose() {
      gone = true;
      canvas?.removeEventListener("webglcontextlost", lost);
      for (const name of ["later.town", "later.plan"]) crew.lend(name);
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
    // Whether all that shows at the date within so many metres of the eye has been built.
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
