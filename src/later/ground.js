// The ground of the town after 1878, from data/later/ground/*.json: streets, walks, decks,
// trestles, rails and poles, each with its life, and the land that was cleared.
//
//   const ground = await createGround({ viewer, city, terrain, when, invalidate });
//   ground.group            joins the scene
//   ground.extend(town)     the walk's terrain with these surfaces at when.now
//   ground.update(now)      before each frame: the date, and squares near the eye
//   ground.pick(ray)        { distance, point, face, object, record } of the first surface
//   ground.top(x, y, year)  { z, kind, record } of what one stands on there, or null
//   ground.cleared(x, y, year)
import * as T from "three";
import { bytes } from "../city.js";
import { clearedOn, clearing, dig, felled, lay, lift, TRENCH } from "../clearing.js";
import { base, SEA } from "./ground/base.js";
import { squares, steps } from "./ground/mesh.js";
import { unpack } from "./ground/pack.js";
import { plan as draw, SQUARE } from "./ground/plan.js";
import { crossings } from "./ground/names.js";
import { living } from "./ground/living.js";
import { materials } from "./ground/shader.js";
import { walk } from "./ground/walk.js";
import { WALK } from "../time.js";

// Metres from the eye to the edge of a square: built, thrown away, small things seen,
// poles and piles seen. From the height of Glover's print one sees much farther. See overlook.js.
const REACH = 1850, DROP = 2600, ALOFT = 7000, NEAR = 260, MID = 1150, FOOT = 750;
const still = () => {};

export async function createGround({ viewer, city, terrain, when, invalidate, data = null }) {
  const { records, field, yards } = unpack(data ?? await bytes("later/ground.gz"));
  const texture = lay(field), ground = base(terrain, city), plan = draw(records, ground), all = [...squares(plan, { yards }).values()];
  let begun = performance.now();
  dig(...await plan.trenches(TRENCH, async () => {
    if (performance.now() - begun < 12) return;
    await new Promise((done) => setTimeout(done));
    begun = performance.now();
  }));
  const looks = materials(viewer.material.uniforms), group = new T.Group();
  viewer.scene.add(group);
  // Trees go where a later house or street has cleared the land.
  viewer.fell?.(clearedOn);
  group.name = "Later ground";
  for (const square of all) square.middle = [(square.i + 0.5) * SQUARE, (square.j + 0.5) * SQUARE];
  // A box along x and a prism of five sides, one metre each.
  const unit = shape(new T.BoxGeometry(1, 1, 1).translate(0.5, 0, 0)), round = prism();
  const card = new T.BufferGeometry();
  card.setAttribute("position", new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3));
  card.setIndex([0, 1, 2, 0, 2, 3]);
  // Five sides and an end, along x from 0 to 1.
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

  function mesh(kind, geometry, look, square, sphere) {
    geometry.boundingSphere = sphere;
    const m = kind === "wires" ? new T.LineSegments(geometry, look) : new T.Mesh(geometry, look);
    m.name = "Later " + kind;
    // pick() knows the lives. The rays of the town would hit what is not there.
    m.raycast = still;
    m.matrixAutoUpdate = false;
    square.group.add(m);
    return m;
  }
  function instances(kind, model, rows, names, sizes, look, square, sphere) {
    if (!rows.count) return null;
    const g = new T.InstancedBufferGeometry();
    g.setAttribute("position", model.getAttribute("position"));
    g.setIndex(model.index);
    rows.lists.forEach((list, i) => g.setAttribute(names[i], new T.InstancedBufferAttribute(list, sizes[i])));
    g.instanceCount = rows.count;
    return mesh(kind, g, look, square, sphere);
  }
  // Works on a square until the time is up. True once it stands.
  function raise(square, until = Infinity) {
    square.work ??= steps(square, plan);
    let made = square.work.next();
    while (!made.done && performance.now() < until) made = square.work.next();
    if (!made.done) return false;
    made = made.value, square.work = null;
    square.group = new T.Group();
    const [x, y] = square.middle, z = Number.isFinite(made.low) ? (made.low + made.high) / 2 : 0;
    const sphere = new T.Sphere(new T.Vector3(x, z, -y), Math.hypot(SQUARE * 0.76, (made.high - made.low) / 2 + 15));
    if (made.faces.count) {
      const g = new T.BufferGeometry();
      ["spot", "way", "look", "life"].forEach((name, i) => g.setAttribute(name, new T.BufferAttribute(made.faces.lists[i], [3, 2, 4, 2][i])));
      g.setIndex(new T.BufferAttribute(made.faces.index, 1));
      square.faces = mesh("faces", g, looks.faces, square, sphere);
      square.tops = made.faces.tops / 3;
    }
    const names = ["from", "to", "size", "look", "life"], sizes = [3, 3, 2, 4, 2];
    square.near = [], square.mid = [];
    for (const [where, list] of [["near", square.near], ["mid", square.mid]]) {
      list.push(instances("timber", unit, made.beams[where], names, sizes, looks.timber, square, sphere));
      list.push(instances("posts", round, made.posts[where], names, sizes, looks.timber, square, sphere));
    }
    square.mid.push(instances("leaves", card, made.leaves, ["root", "sort", "life"], [4, 2, 2], looks.leaves, square, sphere));
    if (made.wires.count) {
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(made.wires.lists[0], 3));
      g.setAttribute("life", new T.BufferAttribute(made.wires.lists[1], 2));
      square.near.push(mesh("wires", g, looks.wires, square, sphere));
    }
    square.near = square.near.filter(Boolean), square.mid = square.mid.filter(Boolean);
    living(square);
    group.add(square.group);
    return true;
  }
  function raze(square) {
    for (const m of square.group.children) {
      // The model of a timber is shared.
      m.geometry.dispose();
    }
    group.remove(square.group);
    square.group = square.faces = square.near = square.mid = null;
  }

  // What is near enough to be seen. living.js leaves out what does not stand or lies out of view.
  function show({ far, faces, near, mid }) {
    for (const m of near) m.userData.near = far < NEAR;
    for (const m of mid) m.userData.near = far < (m.name === "Later posts" ? FOOT : MID);
    if (faces) (faces.userData.near = true), (faces.userData.feet = far < FOOT);
  }

  const stats = { squares: all.length, built: 0, waiting: 0 };
  let asked = false, waited = 0;
  function update(now = when.now) {
    clearing.today.value = now;
    const eye = viewer.camera.position, x = eye.x, y = -eye.z, half = SQUARE / 2;
    let waiting = 0, built = 0;
    // The opening shows 1878 first. The later ground comes when the date moves.
    const high = eye.y > 200, reach = high && now !== WALK ? ALOFT : REACH, drop = eye.y > 95 ? Infinity : DROP;
    const wanted = [];
    for (const square of all) {
      const [a, b] = square.middle, far = Math.hypot(Math.max(0, Math.abs(a - x) - half), Math.max(0, Math.abs(b - y) - half));
      square.far = far;
      if (square.group) {
        if (far > drop) raze(square);
        else {
          built++;
          show(square);
        }
      } else if (far < reach) wanted.push(square);
    }
    wanted.sort((p, q) => p.far - q.far);
    // The squares at the feet at once, others as time allows.
    // Where a picture takes long, the squares get longer too.
    const until = performance.now() + (viewer.software ? (high ? 200 : 40) : high ? 24 : 7) + (asked ? 0 : Math.min(300, waited / 2));
    for (const square of wanted) {
      if (square.far > 60 && performance.now() > until || !raise(square, square.far > 60 ? until : Infinity)) waiting++;
      else {
        built++;
        show(square);
      }
    }
    Object.assign(stats, { built, waiting });
    if (waiting && !asked) {
      asked = true;
      const begun = performance.now();
      setTimeout(() => {
        asked = false;
        waited = performance.now() - begun;
        invalidate();
      });
    }
  }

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
    group, stats, plan, update, pick,
    get crossings() { return (met ??= crossings(plan.ways)); },
    extend: (town) => walk(town, plan, ground, () => when.now),
    cleared: (x, y, year = when.now) => felled(x, y, year, field) >= 0,
    top(x, y, year = when.now) {
      const found = plan.top(x, y, year);
      return found && { z: found.z, kind: found.zone.kind, record: found.zone.record };
    },
    // Builds everything within reach at once, for a picture.
    settle() {
      do update();
      while (stats.waiting);
    },
    dispose() {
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
