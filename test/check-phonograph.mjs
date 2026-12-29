import { offsetAt, offsets, pitch, rooms, wing, rear, service, serving, kitchenDoor, sliding, thickness } from "../src/phonograph/residencePlan.js";
// Tests of the way up to the little room in the tower of the Stetson and Post Block: on foot
// from Second by the long stair of 1881, and from Marion over the terrace of the shops, the
// model, and the two phonographs with what there is to play on them.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import * as T from "three";
import { HAND, Machine } from "../src/phonograph/machine.js";
import { cylinders, file, foils, HOME, kindAt, stock } from "../src/phonograph/records.js";
import { distance, stands, storey, towerFloors, within } from "../src/phonograph/towerFloors.js";
import { angle, attic, bay, bellAt, FLOOR, flights, floors, front, gate, GONE, hall, inside, lamps, levels, machine as its, outside, parlour, parlourThings, rack, SITE, solids, stand, START, SWAP, tower, trunk, windows } from "../src/phonograph/towerPlan.js";
import "./kit/page.mjs";
import { alive } from "../src/time.js";
import { LAST } from "../src/years.js";
import { laterTown } from "./kit/later.mjs";

const { abs, hypot, max, min, round } = Math, X = (p) => tower.mid[0] + p, Y = (q) => tower.mid[1] + q;
const date = { now: 1885 };
const { records: all, streets, later } = await laterTown(date, ({ at }) => at && hypot(at[0] - SITE.at[0], at[1] - SITE.at[1]) < 90);
for (const id of SITE.records) {
  const r = all.find((q) => q.id === id);
  assert.deepEqual([r.at, r.turn, r.floor], [SITE.at, SITE.turn, FLOOR], `The house lies where ${id} is`);
}
const pose = { x: 0, y: 0, z: 0 }, world = towerFloors(pose, () => date.now).extend(later.extend(streets));

// Everywhere one gets by steps of 10 cm from a place, as [x, y, z] from the ground floor.
const G = 0.1;
function reach([x, y, z], box) {
  const seen = new Set(), queue = [], add = (i, j, h) => { const k = `${i},${j},${round((h - FLOOR) / 1.1)}`; if (!seen.has(k)) { seen.add(k); queue.push([i, j, h]); } };
  add(round(x / G), round(y / G), z);
  for (const [i, j, h] of queue)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const s = (i + a) * G, l = (j + b) * G;
      if (s < box[0] || s > box[1] || l < box[2] || l > box[3]) continue;
      pose.z = h;
      const [p, q] = outside(i * G, j * G), [X, Y] = outside(s, l);
      if (world.clear(p, q, X, Y)) add(i + a, j + b, world.height(X, Y));
    }
  return queue.map(([i, j, h]) => [i * G, j * G, h - FLOOR]);
}
const gap = (list, [x, y, z]) => list.reduce((least, [a, b, c]) => (abs(c - z) < 0.2 ? min(least, hypot(a - x, b - y)) : least), 99);
// Verify clear sizes against the proposed rooms, independent of the furniture
// and of the geometry of the projecting window bays.
const schedule = {front:[14,18],back:[14,18],dining:[12,14],kitchen:[12,14],main:[14,15.5],second:[14,14],small:[7.5,11],bath:[7.5,7.5]};
assert(abs(5*pitch-115*.3048)<1e-8);
for(const [name,[width,depth]] of Object.entries(schedule)) {
  const [a,b,c,d]=rooms[name];
  assert(abs(b-a-width*.3048)<1e-8 && abs(d-c-depth*.3048)<1e-8, name);
}
const places = {
  "back parlour":[1.1,1.34,0],"dining room":[-.37,6.77,0], kitchen:[-.59,11.4,0],
  "front chamber":[.12,-2.7,4],"back chamber":[.1,3.33,4],"small chamber":[-1.89,-3,4], bath:[-2.01,4.28,4],
  hall: [-1.8, 0, 0], "back of the hall": [-1.8, 2.8, 0], "landing at the back": [-2.8, 2.6, levels.upper], "window over the door": [-2.2, -4.7, levels.upper],
  "head of the attic stairs": [-2.8, 3.94, levels.attic], attic: [0, 0, levels.attic], "way into the tower": [X(1), Y(1.4), levels.attic], "windows of the tower": [X(-0.1), Y(-0.75), levels.attic], parlour: [0, -2, 0], "bay window": [X(0.9), Y(-0.8), 0], "before the fire": [2.1, -0.94, 0], "beside the organ": [2.19, -1.58, 0],
  "corner of the tower stairs": [X(-1.1), Y(1.1), flights.third.top], gallery: [X(0.9), Y(1.1), levels.gallery], "north end of the gallery": [X(-1.1), Y(-0.9), levels.gallery],
  "west light of the bell": [X(0), Y(-0.4), levels.bell], machine: stand.at,
};
for (const [year, name, from, box] of [[1885, "Second Street", [-2.06, -16], [-18, 18, -17, 15]], [1892, "Marion Street", [18.05, 4], [-18, 21, -11, 15]], [1903.4, "Marion Street", [18.05, 4], [-18, 21, -11, 15]]]) {
  date.now = year;
  const height = streets.height(...outside(...from)), list = reach([...from, height], box);
  for (const [name, p] of Object.entries(places)) assert(gap(list, p) < 0.25, `${year}: no way on foot to the ${name}, only to ${gap(list, p).toFixed(2)} m`);
  const homes = offsets.map(dx => list.filter(([x])=>offsetAt(x)===dx));
  offsets.forEach((dx,i)=>{
    for (const key of ["hall","parlour","back parlour","dining room","kitchen","front chamber","back chamber","small chamber","bath","attic"]) {
      const [x,y,z]=places[key];
      assert(gap(homes[i],[x+dx,y,z])<.25,year+" house "+(i+1)+" "+key);
    }
    if(dx) assert(!homes[i].some(([x,y,z])=>z>levels.attic+.1),"Only one tower");
  });
  let least = 9;
  for (const [x, y, z] of list) {
    const [p, q] = [x - tower.mid[0], y - tower.mid[1]];
    if (!within(...outside(x, y), FLOOR + z)) continue;
    if (z > levels.bell - 0.05) {
      // The head stays under the slopes of the bell.
      const [a, b] = bellAt(z + 1.75);
      least = min(least, a - abs(p), b - abs(q));
      assert(z < levels.bell + 0.05);
    }
    else {
      const u=x-offsetAt(x), between=([a,b],t)=>t>a&&t<b;
      assert(abs(u)<pitch/2-.05, "In a party wall");
      if (z>=levels.attic-.1) assert(abs(p)<tower.p && abs(q)<tower.q+.2 || between(attic.x,u)&&y>attic.y[0]-.2&&y<attic.y[1],"Out of the attic");
      else if (y<front+.1) assert(between(bay.x,u)&&y>bay.y[0] || between(gate.x,u)&&z<1,"In front wall");
      else if (y>rear) {
        assert(z<.1 && u>wing[0] && u<wing[1] && y<wing[3],"Out of rear wing");
        if (y<wing[2]) assert([service,serving].some(r=>between(r,u)));
        if (y>rooms.dining[3] && y<rooms.kitchen[2]) assert(between(kitchenDoor,u));
      }
      else if(z<1 && u>parlour.x[0] && y>rooms.front[3] && y<rooms.back[2]) assert(between(sliding,u),"In the sliding partition");
    }
  }
  assert(least > 0.05, `The head is ${least.toFixed(2)} m from the roof`);
  const inner = list.filter(([x, y, z]) => within(...outside(x, y), FLOOR + z)).length;
  assert(inner > 1800, `Only ${inner} places in the house`);
  console.log(`Verified the way from ${name} in ${year} up to the little room, ${inner} places in the house, the head ${least.toFixed(2)} m from the roof`);
}
{
  // Head room over every tread: the floor above lies high enough, but for a duck of a hand.
  for (const [a, b, c, d, z] of floors) {
    const x = (a + b) / 2, y = (c + d) / 2;
    for (const [e, f, g, h, up] of floors) if (up > z + 0.5 && x > e && x < f && y > g && y < h) assert(up - z > 1.85, `Only ${(up - z).toFixed(2)} m over ${[x, y, z].map((v) => v.toFixed(2))}`);
  }
  for (const [a, b, c, d, z] of floors) assert(a < b && c < d && Number.isFinite(z), `Floor ${[a, b, c, d, z]}`);
  for (const s of solids) assert(s.length === 6 && s.every(Number.isFinite) && s[4] < s[5] && s[0] < s[1] && s[2] < s[3], `Solid ${s}`);
  for (const [x, y, z, , on] of lamps) assert(within(...outside(x, y), FLOOR + z) && storey(...outside(x, y), FLOOR + z - 0.3) === on, `Lamp ${on}`);
  // The windows lie in the walls of their rooms, and the things in the parlour on its floor.
  for (const { x, half, z } of windows.parlour) assert(x - half > bay.x[0] + 0.1 && x + half < bay.x[1] - 0.1 && z[1] < bay.head);
  for (const [name, [a, b, c, d, h]] of Object.entries(parlourThings)) assert(a < b && c < d && h <= parlour.high && b <= parlour.x[1] && d <= parlour.y[1] && (c > parlour.y[0] ? a > parlour.x[0] : a > bay.x[0] && c > bay.y[0]), `${name} stands in a wall`);
  // Whatever stands in the little room stands under its roof.
  const [hx, hy] = its.half, [mx, my] = its.at;
  for (const [x, y, z] of [[mx - hx, my - hy, 1.54], [mx - hx, my + hy, 1.54], [mx, my + hy + 0.08, 0.9], [mx - 0.02, my - 0.3, 1.4], [rack.x[0], rack.y[1], 1.02], [trunk.x[1], trunk.y[1], 0.42], [lamps[4][0], lamps[4][1] + 0.13, 2.45]]) {
    const [a, b] = bellAt(levels.bell + z);
    assert(abs(x - tower.mid[0]) < a && abs(y - tower.mid[1]) < b, `Through the roof at ${[x, y, z]}`);
  }
  // The door is open just as long as the walk shows the block, or one would look into an empty shell.
  for (const year of [1880, 1882, 1889, 1890, 1893.4, 1893.6, 1897, LAST]) assert.equal(stands(year), SITE.records.some((id) => alive(all.find((r) => r.id === id), year)), `The house and its records differ in ${year}`);
  assert(!stands(START - 0.01) && stands(START) && stands(GONE - 0.01) && !stands(GONE) && SWAP > START && SWAP < GONE);
  assert.equal(distance(...outside(-2, 0), FLOOR + 1), 0);
  const [p, q] = inside(...outside(3, -4));
  assert(hypot(p - 3, q + 4) < 1e-9);
}
{
  const { towerModel } = await import("../src/phonograph/towerModel.js"), scene = new T.Scene(), model = towerModel(scene), machine = new Machine();
  let steps = 0, faces = 0;
  while (model.grow()) assert(++steps < 100);
  const seen = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, hold = () => new Set(model.grabs.filter(seen).map((g) => g.name));
  // In every year there is something to take hold of for each control and each record, and no more.
  for (const [year, more] of [[1882, []], [1896.9, []], [1897, ["crank"]], [1900.5, ["crank"]], [LAST, ["crank"]]]) {
    machine.become(kindAt(year));
    const there = stock(year);
    machine.put(there[0]);
    model.show(machine, 1, 0.1, there);
    assert.deepEqual([...hold()].sort(), ["needle", "turn", ...more, ...there.map((_, i) => `record-${i + 1}`)].sort(), `What a hand finds in ${year}`);
  }
  // Pick real panels from either parlor, then walk the same cached cell
  // with the doors open, partly shut and shut. Each house moves alone.
  const { centre, track, travel } = await import("../src/phonograph/slidingDoors.js");
  const { doors } = model,
    walker = { z: FLOOR };
  const roomsOnly = towerFloors(walker, () => 1883, doors).extend({ height: () => FLOOR - 5, valid: () => false, clear: () => false });
  const across = (x) => roomsOnly.clear(...outside(x, track - 0.37), ...outside(x, track + 0.37));
  const themes = [],
    papers = new Set();
  model.group.traverse((o) => {
    if (o.userData.family) themes.push(o.userData.family);
    if (o.name === "Parlour, parlour") papers.add(o.material.uniforms.drawn.value);
  });
  assert.deepEqual(themes.sort(), ["Burke", "Ferry", "Frauenthal", "Post", "Stetson"]);
  assert.equal(papers.size, 5);
  assert(!doors.toggle(model.group));
  for (const [i, pair] of doors.pairs.entries()) {
    const x = centre + pair.offset;
    assert.equal(pair.leaves.length, 2);
    assert(across(x));
    const hit = (side, from) => {
      const point = (u, y) => new T.Vector3(u, 1.17, -y).applyMatrix4(model.group.matrixWorld);
      const start = point(x, track + from * 1.2),
        end = point(x + side * (pair.gap.value + 0.099), track);
      const ray = new T.Raycaster(start, end.sub(start).normalize(), 0, 2);
      const hits = [];
      model.parts.neighbours.focus(x);
      model.group.traverseVisible((o) => {
        if (o.isMesh && o.material.depthWrite) o.raycast(ray, hits);
      });
      const first = hits.sort((a, b) => a.distance - b.distance)[0]?.object;
      assert.equal(first?.userData.house, i, first?.name);
      assert.equal(first.userData.slide, side);
      assert(doors.toggle(first));
    };
    hit(-1, -1);
    assert(doors.step(0.36, x, track - 1, 0));
    assert(Math.abs(pair.gap.value - travel / 2) < 0.001);
    assert(across(x) && !across(x + 0.39));
    doors.step(0.4, x, track - 1, 0);
    assert(!across(x));
    for (const other of doors.pairs) if (other !== pair) assert(across(centre + other.offset));
    hit(1, 1);
    doors.step(0.01, x, track + 1, 0, true);
    assert(across(x));
    // Reverse a partial close, including automatic reopening for a walker.
    hit(1, -1);
    doors.step(0.23, x, track - 1, 0);
    doors.step(1, x, track, 0);
    assert.equal(pair.gap.value, travel);
    assert(!doors.step(0.1, x, track, 0));
  }
  model.parts.neighbours.focus(null);
  console.log("Verified all five interiors and the sliding doors from both sides");
  const geometry = new Set();
  const box = new T.Box3(), to = new T.Matrix4().copy(model.group.matrixWorld).invert(), v = new T.Vector3();
  model.group.traverse((o) => {
    if (!o.isMesh || o.geometry.type === "BoxGeometry") return;
    const { position } = o.geometry.attributes;
    // Repeated houses share buffers. Count each geometry against the
    // original memory budget once, but check containment in every house.
    if (!geometry.has(o.geometry)) faces += position.count / 3;
    geometry.add(o.geometry);
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(o.matrixWorld).applyMatrix4(to);
      assert(Number.isFinite(v.x + v.y + v.z), `${o.name} has a hole in its numbers`);
      box.expandByPoint(v);
      // Nothing of it comes out of the shell.
      const [x, y, z] = [v.x, -v.z, v.y], [a, b] = [abs(x - tower.mid[0]), abs(y - tower.mid[1])];
      if (z > 12.4 && z < 14.9) { const [c, d] = bellAt(z); assert(a < c + 0.24 && b < d + 0.24, `${o.name} through the bell at ${[x, y, z].map((n) => n.toFixed(2))}`); }
      else if (z > 10) assert(a < 1.57 && b < 1.53 || z > 12, `${o.name} through the tower at ${[x, y, z].map((n) => n.toFixed(2))}`);
      else {
        const u=x-offsetAt(x);
        assert(abs(u)<pitch/2+.001 && y<wing[3]+thickness && y>front-1.15,
          o.name+" through a wall at "+[x,y,z]);
        if (y>rear+thickness) assert(u>wing[0]-thickness && u<wing[1]+thickness && z<2.76,o.name+" outside the wing");
        if (y<front-.03) assert(u>-.45 && u<2.7,o.name+" outside the bay");
      }
    }
  });
  console.log(`${round(faces / 1000)} thousand triangles in ${steps} steps`);
  assert(faces > 20000 && faces < 330000, `${faces} triangles`);
  assert(box.max.y < 15.2 && box.min.y > -0.25, `From ${box.min.y} to ${box.max.y}`);
  console.log("Verified the model of the house and of both machines");
}
{
  // --- The Home Phonograph. ---
  const m = new Machine("wax"), run = (s, crank = 0) => { for (let t = 0; t < s; t += 1 / 60) m.step(1 / 60, crank); }, side = cylinders[0];
  assert(!m.lower(), "There is no cylinder on it");
  m.spring = 1;
  m.play(side, 20);
  run(5);
  assert(abs(m.rpm - side.rpm) < 0.5 && m.sounding && m.at > 1.5 && m.at < 5, `${m.rpm} turns and ${m.at} s after 5 s`);
  assert(abs(m.along - m.at / 20) < 0.01, `The reproducer at ${m.along}`);
  const news = [];
  for (let i = 0; i < 25; i++) run(1), news.push(...m.take());
  assert(news.includes("touch") && news.includes("end") && m.brake && !m.down && m.rpm === 0 && m.along === 0, "The cylinder ends, and the machine with it");
  // What comes over the wire is waited for.
  m.play(side, 100), m.waiting = true, run(6);
  assert(m.at === 0 && m.sounding);
  m.waiting = false, run(2);
  assert(m.at > 1.9);
  // The spring plays four or five cylinders, then the speed sinks, and the crank brings it back.
  m.play(side, 1e6), m.spring = 1;
  let full = 0;
  while (m.rate > 0.98 || full < 5) run(1), full++;
  assert(full > 500 && full < 700, `A full spring lasts ${full} s`);
  run(30);
  assert(m.rate < 0.9);
  run(4, 1);
  assert(m.rate > 0.98 && m.spring > 0.15);
  m.spring = 0.004, run(30);
  assert(m.rpm === 0 && m.brake, "It stands still once it has run down");
  // --- The tinfoil phonograph, which has no spring and an uneven hand. ---
  assert(m.become("foil") && !m.become("foil") && !m.record && m.kind === "foil");
  m.play(foils[0]);
  m.spring = 0;
  run(3);
  let [low, up] = [9e9, 0];
  for (let i = 0; i < 300; i++) run(1 / 30), low = min(low, m.rpm), up = max(up, m.rpm);
  assert(low > HAND * 0.94 && up < HAND * 1.06 && up - low > HAND * 0.02, `The hand turns it ${low} to ${up} times a minute`);
  run(20);
  assert(m.brake && m.rpm === 0 && m.take().includes("end"), "The foil ends");
}
{
  // --- Nothing is there before its time. ---
  for (const year of [START, 1885, 1890, 1896.9]) assert.deepEqual(stock(year), foils, `In ${year} there is only the foil`);
  assert(kindAt(HOME - 0.01) === "foil" && kindAt(HOME) === "wax" && stock(HOME).length > 1);
  for (let year = START, last = null; year <= LAST; year += 0.05) {
    const now = stock(year);
    assert(now.length && now.every((r) => r.year <= year), `Something is too early in ${year}`);
    // The keys of the records stay: the list only grows at its end.
    if (last && kindAt(year) === kindAt(year - 0.05)) assert.deepEqual(now.slice(0, last.length), last);
    last = now;
  }
  assert.deepEqual(stock(LAST), cylinders, "In the last year all of them are there");
  for (const r of cylinders) assert(r.rpm > 100 && r.rpm <= 160 && (r.wax === "black") === (r.year >= 1902), `${r.title}: moulded cylinders are black and come in 1902`);
}
{
  // --- The files. ---
  const credits = readFileSync("public/sound/credits.txt", "utf8").replace(/\s+/g, " "), all = [...foils, ...cylinders];
  for (const r of all) {
    const f = "public/" + file(r);
    assert(existsSync(f), `${f} is missing`);
    const size = statSync(f).size, b = readFileSync(f);
    assert(size > r.long * 5e3 && size < 3e6, `${f} has ${size} bytes`);
    assert(b.subarray(0, 3).toString() === "ID3" || b[0] === 0xff, `${f} is no mp3`);
    assert(credits.includes(r.title.replace("’", "'")) && credits.includes(r.by.replace("’", "'")), `The credits do not name ${r.title}`);
  }
  assert.deepEqual(readdirSync("public/sound/records").sort(), all.map((r) => `${r.id}.mp3`).sort(), "There is a file that nobody plays");
  console.log(`Verified both machines, the foil and the ${cylinders.length} cylinders`);
}
void [angle];
