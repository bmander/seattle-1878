// The buildings of 1878: that the bake has them as the register, the houses and the survey say,
// how they stand on the ground, and the churches, homes and lots of the hill on foot.
import assert from "node:assert/strict";
import fs from "node:fs";
import { extend, prepareMethodist } from "../src/city.js";
import { prepareMill, LOWER } from "../src/mill.js";
import { point } from "../src/streetLines.js";
import { evidence } from "../src/survey/buildings.js";
import { photos, views } from "../src/survey/controls.js";
import { makeTerrain } from "../src/terrain.js";
import { when } from "../src/time.js";
import { Surfaces, measure, extras } from "./standing.mjs";
import { check, finish } from "./kit/check.mjs";
import { meshes } from "./kit/files.mjs";
import { controls, fittedEast, gable1878, measurements, railJoint, spire1878, spire332, star1878, terry1878 } from "./kit/marks.mjs";
import { LAVA, baseScene, campus, map, meta, northWalk, sides, world } from "./kit/town.mjs";

// Oriented footprints [x, y, width, depth, angle] and the space between two, negative where they overlap.
const rect = ([x, y, w, d, a]) => ({
  x,
  y,
  r: [w / 2, d / 2],
  axes: [
    [Math.cos(a), Math.sin(a)],
    [-Math.sin(a), Math.cos(a)],
  ],
});
function gap(a, b) {
  const size = (p, u, v) =>
    p.axes.reduce((total, [x, y], i) => total + p.r[i] * Math.abs(x * u + y * v), 0);
  return Math.max(
    ...[...a.axes, ...b.axes].map(
      ([u, v]) => Math.abs((a.x - b.x) * u + (a.y - b.y) * v) - size(a, u, v) - size(b, u, v),
    ),
  );
}
// Where the model leaves the survey, it stays near it. kit/marks.mjs says why it does.
await check("the points that lie elsewhere than surveyed", () => {
  const rawEast = controls.get("LAVENWUTPS2VK");
  assert.equal(rawEast.i,312);
  assert(Math.abs(rawEast.xyz[1]-fittedEast[1]-3.46)<.02 && Math.abs(rawEast.xyz[0]-fittedEast[0])<.3);
  const laterStar = controls.get("6MRMTPHRS4NOC");
  assert.equal(laterStar.i,112);
  const rawRail=controls.get("CW3QZGPZRS442");
  assert.equal(rawRail.i,182);
  const surveyedAt = i => [...controls.values()].find(m => m.i === i).xyz;
  for (const [i, at, far] of [[336, spire1878, 1], [295, gable1878, 2.2], [301, terry1878, 2.9]]) assert(Math.hypot(...at.map((v,k)=>v-surveyedAt(i)[k])) < far, "Point "+i);
});
function checkPoints(sc) {
  for (const mesh of sc.children) {
    const v = mesh.geometry.attributes.position.array;
    for (const mark of controls.values()) {
      const [x, y, z] = mark.i === 312 ? fittedEast : mark.i === 112 ? star1878 : mark.i === 182 ? railJoint : mark.i === 336 ? spire1878 : mark.i === 295 ? gable1878 : mark.i === 301 ? terry1878 : mark.i === 332 ? spire332 : mark.xyz;
      for (let i = 0; i < v.length; i += 3) {
        const dx = v[i] - x;
        if (dx * dx > mark.min) continue;
        const d = dx * dx + (v[i + 1] - z) ** 2 + (v[i + 2] + y) ** 2;
        if (d < mark.min) mark.min = d;
      }
    }
  }
}
function whole(sc) {
  for (let mesh of sc.children) {
    let geo = mesh.geometry;
    for (let i of geo.index.array) assert(i < geo.attributes.position.count);
    assert(Number.isFinite(geo.boundingSphere.radius));
  }
  checkPoints(sc);
}
// Check every emissive lamp pane in the town tiles. House windows have
// separate materials. The original Blender porch sconces stay on the house.
const lamps = [
  [-360.82, -597.49],
  [-352.06, -587.13],
  [-375.71, -620.5],
  [-301.84, -633.99],
];
const seen = new Set();
function checkLamps(group) {
  for (const mesh of group.children) {
    const { position, ink } = mesh.geometry.attributes;
    for (let i = 0; i < ink.count; i++) {
      if (ink.getX(i) % 64 !== 35) continue;
      const x = position.getX(i),
        y = -position.getZ(i);
      const id = lamps.findIndex(([a, b]) => Math.hypot(x - a, y - b) < 0.36);
      assert(id !== -1, "Unexpected street lamp at " + [x, y]);
      seen.add(id);
    }
  }
}
const surfaces = new Surfaces();
// Every file of the bake is taken in once: its triangles, its lamps, its walls and its corners.
await check("the files of the bake", () => {
  whole(campus);
  whole(baseScene);
  checkLamps(baseScene);
  for (const group of [campus, baseScene]) for (const mesh of group.children) if (mesh.name !== "land") surfaces.add(mesh);
  for (let id of map.tiles) {
    const [group] = meshes("public/coast/" + id + ".bin", sides);
    whole(group);
    checkLamps(group);
    if (!id.endsWith("_3")) for (const mesh of group.children) surfaces.add(mesh);
  }
  assert.equal(seen.size, 4);
  console.log("Four downtown lamps, including both measured poles");
  console.log(map.tiles.length, "detail files decoded and validated");
});
// Points 243, 244 and 285 are references only. Their solved depths disagree
// with the map of 1884 and with T, AL or AV. Point 258 joins the gable of S014
// in AY to other houses in G, AC and BA.
await check("the survey in the meshes", () => {
  assert.equal(controls.size, 168);
  assert.equal(measurements.length, 637);
  for (const m of controls.values()) {
    // Rectangular chimney tops are anchored at the center of their caps.
    // Point 100 is the middle of a roof lantern. The survey is good to .9 m in
    // height there, and fit_wharf.py places the lantern from a closer view.
    const radius = [77, 164, 171, 190, 277, 278, 181].includes(m.i) ? 0.5 : m.i === 100 ? 1.2 : 0.34;
    assert(m.min < radius * radius, m.name + " nearest vertex is " + Math.sqrt(m.min) + " m away");
  }
  console.log(controls.size, "landmarks near decoded mesh vertices");
});
await check("buildings described in files", () => {
  // Buildings described in data/buildings/ agree with the register, the bake and the scans.
  const sites = JSON.parse(fs.readFileSync("data/register.json","utf8"));
  const scans = JSON.parse(fs.readFileSync("public/survey/thumb/sizes.json","utf8"));
  const files = fs.readdirSync("data/buildings").filter(f=>f.endsWith(".json"));
  assert(files.length);
  for (const file of files) {
    const id = file.slice(0,-5), b = JSON.parse(fs.readFileSync("data/buildings/"+file,"utf8"));
    const site = sites.find(s=>s.id===id);
    assert.equal(site?.name, b.about[0], id+": run python3 -m seattle.building fit --write");
    const drawn = map.place.buildings.filter(([name])=>name===b.about[0]).map(([,...row])=>row);
    assert.deepEqual(drawn, site.parts, id+": run python3 -m seattle.town after fitting");
    assert(b.guessed.length && Object.keys({...b.priors,...b.plan}).every(k=>k in b.sizes), id);
    for (const letter of b.fit) assert(site.views.includes(letter) && b.picks[letter], id+" "+letter);
    // A pick is a point, perhaps with one unknown coordinate, or a line through two pixels.
    const inside = (letter,[x,y]) => x>=0 && y>=0 && x<=scans[letter][0] && y<=scans[letter][1];
    for (const [letter,marks] of Object.entries(b.picks))
      for (const [name,mark] of Object.entries(marks))
        assert(mark.length===2 && (name.includes(" to ")
          ? mark.every(p=>inside(letter,p)) && Math.hypot(mark[1][0]-mark[0][0],mark[1][1]-mark[0][1])>5
          : mark.some(v=>v!==null) && inside(letter,mark.map(v=>v ?? 0))), `${id} ${letter} ${name}`);
    // A better fit may move a wall. It must not end up inside the house next door.
    const others = sites.filter(s=>s.id!==id && s.parts);
    for (const mine of site.parts) for (const other of others) for (const part of other.parts) {
      const into = -gap(rect(mine),rect(part));
      assert(into<.3, `${id} runs ${into} m into ${other.id}`);
    }
  }
  // Corrected cameras stay close to the Viewfinder poses and to the surveyed points.
  // AN has no surveyed point of its own, and the five of AS left its lens free,
  // so fit_yard.py solves AS from the yard. All points of I lie on the row right before it,
  // and fit_gallery.py found the camera 11 m from its pose. These three may go farther.
  const corrections = JSON.parse(fs.readFileSync("data/cameras.json","utf8"));
  const surveyed = JSON.parse(fs.readFileSync("public/survey/controls.json","utf8")).photos;
  // BY belongs to the later town. Its marks lie far across the valley and were placed with
  // the old pose, and fit_valley.py brings it into the tower with the houses below it.
  // CF and CD do too. fit_docks.py solves them from the buildings on the docks.
  // CO is the right half of U. fit_judkins.py turns it with houses on Second Avenue.
  const later = JSON.parse(fs.readFileSync("data/later/photographs.json","utf8")).photos;
  for (const [letter,c] of Object.entries(corrections.cameras)) {
    const free = ["AN","AS","I"].includes(letter);
    assert((scans[letter] || ["BY","CD","CF","CO"].includes(letter)) && c.move.length===3 && c.turn.length===3, letter);
    assert(Math.hypot(...c.move)<(free ? 30 : 10) && Math.hypot(...c.turn)<(free ? .2 : .02), letter+" moved too far");
    assert(Math.abs(c.lens)<(free ? .5 : .06), letter+" changed its lens");
    assert(c.controls[1]<c.controls[0]+(letter==="BY" ? 3 : 1.2), letter+" left its surveyed points");
    // The viewer turns the pose as cameras.py does and keeps the axes square.
    const q = views.find(p=>p.letter===letter), was = surveyed.concat(later).find(p=>p.letter===letter);
    const dot = (a,b) => a.reduce((sum,v,i)=>sum+v*b[i],0);
    q.axes.forEach((a,i)=>q.axes.forEach((b,j)=>assert(Math.abs(dot(a,b)-(i===j))<1e-4,letter)));
    const turn = Math.acos((q.axes.reduce((sum,a,i)=>sum+dot(a,was.axes[i]),0)-1)/2);
    assert(Math.abs(turn-Math.hypot(...c.turn))<1e-4, letter);
    assert(Math.abs(Math.tan(was.fov*Math.PI/360)/Math.tan(q.fov*Math.PI/360)-Math.exp(c.lens))<1e-9, letter);
  }
  // The points that move are the ones a building names, the five of fit_yard.py, the eight of fit_sammis.py
  // and the nine of fit_gallery.py.
  // They stay near the survey.
  const shops = ["192","193","206","207","209","219","220","221"], grocery = ["171","177","227","277","278","279","280","281","282"];
  const named = files.flatMap(f=>Object.keys(JSON.parse(fs.readFileSync("data/buildings/"+f,"utf8")).points ?? {}));
  assert.deepEqual(Object.keys(corrections.points).sort(), [...named,"37","50","54","55","56",...shops,...grocery].sort());
  for (const [i,xyz] of Object.entries(corrections.points)) {
    const from = surveyed.flatMap(p=>p.marks).find(m=>m.i===+i).xyz;
    // AS and AU meet at a narrow angle at point 50, so it slides with the camera.
    assert(Math.hypot(...xyz.map((v,k)=>v-from[k]))<(i==="50" ? 20 : 15), "Surveyed point "+i+" moved too far");
  }
  console.log(`Verified ${files.length} buildings described by files`);
});
await check("houses and the print of 1878", () => {
  // Houses in data/houses/ stand in the bake with their evidence. Every building of the census of the 1878 print is accounted for.
  const read = (folder,skip) => fs.readdirSync(folder).filter(f=>f.endsWith(".json") && !skip.test(f))
    .map(f=>JSON.parse(fs.readFileSync(folder+"/"+f,"utf8")));
  const houses = Object.assign({}, ...read("data/houses",/^-/));
  const known = new Map(map.inventory.map(s=>[s.id,s]));
  for (const [id,q] of Object.entries(houses)) {
    assert(known.get(id)?.parts.length===1+(q.wings?.length ?? 0), id+": run town.py");
    const [x,y,w,d] = known.get(id).parts[0];
    assert(Math.hypot(x-q.at[0],y-q.at[1])<.01 && Math.abs(w-q.size[0])<.01 && Math.abs(d-q.size[1])<.01, id+": run town.py");
    for (const k of ["place","size","shape"]) assert(["photograph","document","map","print","guess"].includes(q.evidence[k]), id);
  }
  const drawn = read("data/glover",/^(ties|ground)/).flat();
  assert.equal(new Set(drawn.map(r=>r.id)).size, drawn.length);
  for (const r of drawn.filter(r=>r.is))
    assert(r.is==="absent" ? r.why && ["photograph","document","map"].includes(r.source) : known.get(r.is)?.parts, `Print ${r.id} is ${r.is}`);
  const open = drawn.filter(r=>!r.is), absent = drawn.filter(r=>r.is==="absent"), built = drawn.filter(r=>r.is && r.is!=="absent");
  assert.deepEqual(open.map(r=>r.id), [], "Print buildings without an answer");
  assert.deepEqual(absent.map(r=>r.id).sort(), ["C184", "H169", "H170", "H197", "H198", "H199", "N89"], "docs/research names every building that is left out");
  // The building of a print entry stands in the walk, not only in the photographs of 1880 and later.
  for (const r of built) assert(!houses[r.is]?.since && !known.get(r.is).later, `Print ${r.id} is ${r.is}, which is later`);
  console.log(`Verified ${Object.keys(houses).length} houses. Of ${drawn.length} buildings of the 1878 print ${built.length} stand, as ${new Set(built.map(r=>r.is)).size} buildings. Left out on purpose: ${absent.map(r=>r.id).join(", ") || "none"}`);
});
// How the buildings stand on their ground. standing.mjs lists every finding.
await check("how the buildings stand on their ground", () => {
  const woods = makeTerrain(campus.getObjectByName("land"), meta.trees).woods;
  const { found, shapes } = measure(world, map, surfaces, extras(map, woods));
  const of = (kind) => found.filter((f) => f.kind === kind), ids = (kind) => [...new Set(of(kind).map((f) => f.id))];
  assert(Object.values(shapes).filter((sides) => sides.length).length > 900, "Too few buildings were measured");
  for (const kind of ["overlap", "fences", "planks", "plants"]) assert.deepEqual(of(kind), [], kind);
  // The sheds on the roadway of Yesler's wharf, and S121 and S138 on Commercial.
  const roadway = ["S101", "S102", "S121", "S138", "S1541"];
  assert.deepEqual(ids("street").filter((id) => !roadway.includes(id)), [], "Buildings in a street");
  // Of about 170 doors without a way down, 170 bare wall ends and 450 windows cut by
  // the ground in the first count, these are left. They belong to sites that were
  // fitted to photographs. A new building must not add to them.
  const most = { doors: 0, loft: 0, air: 0, windows: 0, sunk: 143 };
  for (const [kind, n] of Object.entries(most)) assert(of(kind).length <= n, `${of(kind).length} findings of the kind ${kind}, node test/standing.mjs ${kind} lists them`);
  // What houses.py builds stands on something, and one can leave it by the door.
  const drawn = new Set(map.inventory.filter((s) => s.record).map((s) => s.id));
  const own = (kind, least) => ids(kind).filter((id) => drawn.has(id) && of(kind).some((f) => f.id === id && f.size > least));
  assert.deepEqual(own("air", 0.3), [], "Walls in the air");
  assert.deepEqual(own("doors", 0.75), [], "Doors out of reach");
  console.log("Verified how", Object.keys(shapes).length, "buildings stand on the ground");
});
// The wharves carry no plants.
await check("no plants on the wharves", () => {
  for (const [kind, x, y] of map.foliage)
    assert(!map.strand.decks.some(([a, b, c, d]) => x > a && x < b && y > c && y < d), kind + " on a wharf at " + [x, y]);
});
// No crown or bush grows into a house. trees.py narrows or drops those that would.
await check("no plants in the houses", () => {
  const parts = map.inventory.flatMap((s) => (s.parts || []).map(([x, y, w, d, a = 0]) =>
    ({ id: s.id, x, y, w, d, c: Math.cos(a), s: Math.sin(a), roof: -1000, leaves: [] })));
  const cells = new Map();
  for (const p of parts) {
    const reach = Math.hypot(p.w, p.d) / 2;
    for (let i = Math.floor((p.x - reach) / 10); i <= (p.x + reach) / 10; i++)
      for (let j = Math.floor((p.y - reach) / 10); j <= (p.y + reach) / 10; j++) {
        const key = i + "," + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(p);
      }
  }
  const leaf = new Set([37, 38, 40, 52, 53]), ground = new Set([39, 41, 45, 46]);
  for (const id of ["base", ...map.tiles.filter((id) => id.endsWith("_1"))])
    for (const { geometry } of meshes("public/coast/" + id + ".bin", sides)[0].children) {
      const p = geometry?.attributes.position, ink = geometry?.attributes.ink;
      if (!ink) continue;
      for (let i = 0; i < p.count; i++) {
        const k = ink.getX(i), x = p.getX(i), y = -p.getZ(i), h = p.getY(i);
        if (ground.has(k % 64)) continue;
        for (const q of cells.get(Math.floor(x / 10) + "," + Math.floor(y / 10)) || []) {
          const u = Math.abs(q.c * (x - q.x) + q.s * (y - q.y)), v = Math.abs(q.c * (y - q.y) - q.s * (x - q.x));
          if (leaf.has(k % 64)) {
            if (u < q.w / 2 - 0.6 && v < q.d / 2 - 0.6) q.leaves.push(h);
          } else if (u < q.w / 2 && v < q.d / 2) q.roof = Math.max(q.roof, h);
        }
      }
    }
  const grown = parts.filter((q) => q.leaves.some((h) => h < q.roof - 0.5)).map((q) => q.id);
  assert(parts.filter((q) => q.roof > -1000).length > 900);
  assert.deepEqual(grown, [], "Plants inside houses");
  console.log("Verified", parts.length, "footprints clear of leaves");
});
// Brown Church. Verify the actual triangles along all four walls, the
// walk up from Second and the sightline over the bank from landmark 4.
await check("the Brown Church", () => {
  const { origin: [x,y], treads } = map.church;
  const [cx,cy,w,d] = map.inventory.find(s => s.id === "S001").parts[0];
  const floor = treads[0][3];
  const [sx,sy] = point(414);
  const eye = world.height(sx,sy)+1.67;
  for (const t of [world, extend({}, map, LAVA)]) {
    for (let i=0; i<=64; i++) {
      const u=i/64-.5;
      for (const j of [-.5,.5]) {
        assert(t.height(cx+u*w,cy+j*d)<floor-.35);
        assert(t.height(cx+j*w,cy+u*d)<floor-.35);
      }
    }
    for (const [a,b,v,z] of treads) {
      assert.equal(t.height(x+(a+b)/2,y+v),z);
    }
    assert(t.clear(-217,y,x+1.95,y) && t.clear(x+1.95,y,-217,y));
    assert(!t.valid(x+1.1,y) && !t.valid(cx,cy));
    for (let i=1; i<100; i++) {
      const f=i/100;
      assert(t.height(sx+(x+2.54-sx)*f, sy+(y-sy)*f) < eye+(floor-eye)*f);
    }
  }
});
// Plymouth's spire stands on the southwest corner. Walk from Second,
// ascend the south flight and check the uphill bank in both periods.
await check("Plymouth Church", () => {
  const { origin: [x, y], treads } = map.plymouth;
  const { parts } = map.inventory.find(s => s.id === "S002");
  const tip = measurements.find(m => m.i === 315).xyz;
  assert(Math.hypot(x-tip[0],y-tip[1]) < .001);
  assert(Math.hypot(x-parts[1][0],y-parts[1][1]) < .001);
  assert(x < parts[0][0] && y < parts[0][1]);
  for (const t of [world, extend({}, map, LAVA)]) {
    for (const [cx, cy, w, d] of parts) {
      assert(!t.valid(cx,cy));
      for (let i=0; i<=64; i++) {
        const u=i/64-.5;
        for (const j of [-.5,.5]) {
          assert(t.height(cx+u*w,cy+j*d) < treads[0][3]-.35);
          if (cx+j*w < x-1.3 || cx+j*w > x+1.3)
            assert(t.height(cx+j*w,cy+u*d) < treads[0][3]-.35);
        }
      }
    }
    for (const [a,b,v,z] of treads) assert.equal(t.height(x-v,y+(a+b)/2),z);
    assert(t.clear(-211.2,-110,-217,-115));
    assert(t.clear(-211.2,-110,x,y-7) && t.clear(x,y-7,x,y-2));
    assert(t.clear(x,y-2,x,y-7) && t.clear(-217,-115,...point(414)));
  }
});
// S441 is set back from Madison. Walk up to the inner porch without
// crossing either wing, and verify the bench beneath the service wing.
await check("S441 on Madison", () => {
  const {origin:[x,y],treads}=map.madison;
  const site=map.inventory.find(s=>s.id==="S441");
  assert.deepEqual(site.views,["F","AL"]);
  assert.equal(site.controls.length,0);
  for (const t of [world,extend({},map,LAVA)]) {
    for (const [i,j,w,d] of site.parts) {
      assert(!t.valid(i,j));
      for (const a of [-.5,.5]) for (const b of [-.5,.5]) {
        const dz=treads[0][3]-t.height(i+w*a,j+d*b);
        assert(dz>.1 && dz<2.4);
      }
    }
    for (const [lo,hi,v,z] of treads) assert.equal(t.height(x-v,y+(lo+hi)/2),z);
    assert(!t.valid(-175.9,-208.75) && !t.valid(-182,-198.1) && !t.valid(-182,-201.7));
    assert(!t.valid(-171,-210.65));
    const walk=[point(294),[-131,-202],[-131,-214],[-171,-214],[-194,-214],[x,-211],[x,y+1.32]];
    for (let i=1;i<walk.length;i++) {
      assert(t.clear(...walk[i-1],...walk[i]) && t.clear(...walk[i],...walk[i-1]),"Madison leg "+i);
    }
  }
});
// House 5. Return through the opening in the west fence on Third.
// The raised lot must meet the steps and keep the lower sashes clear.
await check("House 5", () => {
  const { origin: [x,y], treads } = map.house5;
  const parts = map.inventory.find(s=>s.id==="S005").parts;
  assert.equal(parts.length,2);
  const [[cx,cy,w,d]] = parts;
  // The uphill floor is one step higher than the porch.
  const floor = JSON.parse(fs.readFileSync("public/survey/architecture.json")).sites.S005.center[2];
  assert(Math.abs(floor - treads[0][3] - .21) < 1e-6);
  for (const t of [world, extend({}, map, LAVA)]) {
    assert(!t.valid(cx,cy));
    for (const a of [-.5,.5]) for (const b of [-.5,.5])
      assert(t.height(cx+a*w,cy+b*d) < floor-.2);
    for (const [a,b] of parts) assert(!t.valid(a,b));
    for (const [lo,hi,v,z] of treads) assert.equal(t.height(x-v,y+(lo+hi)/2),z);
    const path = [point(294), [-131,-202], [-131.2,-195.5]];
    for (let i=1;i<path.length;i++) {
      assert(t.clear(...path[i-1],...path[i]));
      assert(t.clear(...path[i],...path[i-1]));
    }
    // Pass underneath the north shed from both ends, avoiding its three posts.
    const shed = [path[1],[-131,-214],[-151,-214],[-154,-202],[-149,-203.15],[-141.5,-203.15]];
    for (let i=1;i<shed.length;i++) {
      assert(t.clear(...shed[i-1],...shed[i]) && t.clear(...shed[i],...shed[i-1]), "House 5 shed leg "+i);
    }
    for (const post of [-148.28,-145.18,-142.17]) assert(!t.valid(post,-202.26));
    assert(t.clear(-146.7,-203.15,-146.7,-201.9));
    // Walk to the southwest viewpoint, up the stair and along the porch.
    const porch = [path[1],[-131,-214],[-152,-220],[x,y-3],[x,y+.55],[x-4.38,y+.55],[x+2.42,y+.55]];
    for (let i=1;i<porch.length;i++) {
      assert(t.clear(...porch[i-1],...porch[i]) && t.clear(...porch[i],...porch[i-1]), "House 5 porch leg "+i);
    }
  }
});
// Check the new downhill building lots against oriented footprints and street edges.
await check("the lots of the hill", () => {
  const { first, homes, sheds, plants, rays } = map.slope;
  const streets = map.roads.map(([[x, y], [a, b], w]) =>
    rect([(x + a) / 2, (y + b) / 2, Math.hypot(a - x, b - y), w * 2, Math.atan2(b - y, a - x)]),
  );
  const blocks = map.buildings.map(rect);
  const waterfront = map.inventory.filter(site => site.detailF);
  assert.equal(waterfront.length,7);
  for (const site of waterfront) {
    const ref=evidence(site).references.find(v=>v.photo.letter==="F");
    assert.equal(ref.guide,site.id);
    assert(fs.existsSync("dist/survey/details/"+site.id+".jpg"));
  }
  for (const site of waterfront) {
    const [x,y] = site.parts[0];
    const k = blocks.findIndex(b => Math.hypot(x-b.x,y-b.y)<.0001);
    assert(k>=0 && !world.valid(x,y),site.id+" collision");
    assert(streets.every(s => gap(blocks[k],s)>0),site.id+" in a street");
    assert(blocks.every((b,j) => k===j || gap(blocks[k],b)>0),site.id+" overlaps another lot");
  }
  // Columbia reservations and lots must agree in the walk and register.
  const hillside = map.inventory.filter(s => s.detailS);
  assert.equal(hillside.length, 8);
  assert.equal(hillside.filter(s => s.stage==="control").length, 3);
  for (const site of hillside) {
    if (site.stage==="estimate")
      assert.equal(evidence(site).references.find(v=>v.photo.letter==="S")?.guide,site.id);
    assert(fs.existsSync("dist/survey/details/"+site.id+".jpg"));
    for (const part of site.parts) {
      const [x,y] = part, lot = rect(part);
      assert(!world.valid(x,y),site.id+" missing collision");
      assert(streets.every(s => gap(lot,s)>0),site.id+" in a street");
      // A connected wing can share one wall with the parent footprint.
      assert(blocks.every(b=> (b.x===x && b.y===y) || gap(lot,b)>0 ||
        (gap(lot,b)>-1e-8 && site.parts.some(([u,v])=>b.x===u && b.y===v))),site.id+" overlaps a lot");
    }
  }
  assert(world.clear(-314,-405,-307,-402.36));
  assert(world.clear(-229.5,-403.86,-209,-404.12));
  // Walk east on the planks all the way to the uphill gate.
  for(let x=-210;x<=-167.45;x+=.5){
    const run=map.walks.find(([a,b,c,d,w])=>a<=x && c>=x &&
      Math.abs(b+421)<1 && Math.abs(d+421)<1 && w>1.8);
    assert(run,"South sidewalk at "+x);
    assert(world.valid(x,run[1]));
  }
  const south=hillside.filter(s=>s.ridgePicks);
  assert.deepEqual(south.map(s=>s.id),["S497","S498"]);
  for(const [x,y] of [[-217.4,-416.2],[-225.8,-442],[-176,-417.4]])assert(world.valid(x,y));
  for(const {id} of south){
    const {origin:[x,y],treads}=map.columbia[id];
    const gate=-211.4, porch=x+treads[0][1]-.69;
    assert(world.clear(gate,y,porch,y) && world.clear(porch,y,gate,y),id+" stairs");
    let last=world.height(gate,y);
    for(let u=gate;u<=porch;u+=.04){
      const h=world.height(u,y);
      assert(world.valid(u,y) && Math.abs(h-last)<.24,id+" tread at "+u);
      last=h;
    }
  }
  const veranda=map.columbia.S485;
  // Follow the north plank line through both perpendicular sidewalks.
  // A clear dirt crossing alone would pass the collision check.
  let previous=northWalk(-307);
  for(let x=-306.75;x<=-132;x+=.25){
    const [u,v,h]=northWalk(x);
    assert(map.walks.some(([a,b,c,d,w])=>{
      const k=Math.max(0,Math.min(1,((c-a)*(u-a)+(d-b)*(v-b))/((c-a)**2+(d-b)**2)));
      return Math.hypot(u-a-k*(c-a),v-b-k*(d-b))<w/2;
    }),"Missing boards on Columbia at "+x);
    assert(h>previous[2] && h-previous[2]<.075,"Columbia slope at "+x);
    assert(world.clear(previous[0],previous[1],u,v) && world.clear(u,v,previous[0],previous[1]));
    previous=[u,v,h];
  }
  const around=[[-210.7,-350],[-210.7,-404.1],[-198.24,-404.1],
    [-198.24,-401.04],[-208.21,-401.04],[-208.21,-396.4]];
  for (const terrain of [world,extend({},map,LAVA)]) {
    for (let i=1;i<around.length;i++){
      const a=around[i-1],b=around[i];
      assert(terrain.clear(...a,...b) && terrain.clear(...b,...a),"Second to S485, leg "+i);
    }
    assert(!terrain.valid(-209,-396.4) && !terrain.valid(-205,-402.4));
    assert(terrain.clear(-228,-412,-188,-412));
    assert(terrain.clear(-219,-445,-219,-362));
    const rise=terrain.height(-197.5,-391)-terrain.height(-208,-391);
    assert(rise>1.4 && rise<1.7,"Yard must climb toward Third");
    assert(!terrain.valid(-196.6,-395) && !terrain.valid(-202,-390),"Lot returns");
    let last=terrain.height(-198.24,-404);
    for(let i=1;i<=60;i++){
      const h=terrain.height(-198.24,-404+i*.05);
      assert(h>=last-.002 && h-last<.20,"Gate step "+i);
      last=h;
    }
    assert(terrain.height(-204,-401.04)===veranda.floor);
    assert(terrain.height(-208.21,-396.4)===veranda.floor);
  }
  const cottage=map.columbia.S484;
  const [cx,cy]=cottage.origin;
  const [left,,porchY]=cottage.treads[0];
  assert(world.clear(cx+left-3.9,cy+porchY,cx+left+.5,cy+porchY),"Columbia porch stairs");
  for (const id of ["S387", "S388", "S389", "S390", "S150", "S425", "S426", "S427", "S428"]) {
    const site = map.inventory.find(s => s.id === id);
    assert(site.stage === "estimate" && site.walk && site.source);
    for (const [x,y] of site.parts) {
      const i = blocks.findIndex(p => Math.hypot(p.x-x,p.y-y) < .0001);
      assert(i >= 0);
      for (const [j, other] of blocks.entries())
        if (i !== j) {
          const sameSite=site.parts.some(([a,b])=>Math.hypot(other.x-a,other.y-b)<.0001);
          assert(gap(blocks[i],other) > (sameSite ? -1e-6 : 0), id+" overlaps "+j);
        }
    }
  }
  assert.equal(map.north.first + map.north.count, first);
  for (let i = map.north.first; i < first + homes + sheds; i++) {
    const p = blocks[i];
    for (let j = 0; j < i; j++)
      assert(gap(p, blocks[j]) > 0.32, "Building overlap on the slope " + i + " with " + j);
    let margin = Math.min(...streets.map((s) => gap(p, s)));
    assert(margin > 0, "Siting inside the right-of-way at " + i);
  }
  const v = baseScene.children[0].geometry.attributes.position;
  for (const [name, [x, y, z]] of Object.entries({ ...rays, ...map.north.ridges })) {
    if (name === "crown" || name === "elm") continue;
    let error = Infinity;
    for (let k = 0; k < v.count; k++) {
      if (Math.abs(v.getX(k) - x) > 0.25) continue;
      error = Math.min(error, Math.hypot(v.getX(k) - x, v.getY(k) - z, v.getZ(k) + y));
    }
    assert(error < 0.04, "Roof missing from resident mesh at " + name);
  }
  console.log(
    homes,
    "residential buildings,",
    sheds,
    "outbuildings,",
    plants,
    "trees and shrubs,",
    Object.keys(rays).length,
    "image rays",
  );
});
// A change of church silhouette must survive the independent switch of
// Mill Street frontages. The inactive tower cannot intercept picking rays.
await check("the Methodist church in both its shapes", () => {
  const [scene]=meshes("public/coast/base.bin", sides);
  const mill=prepareMill(scene,map.place);
  const geo=scene.getObjectByName("base").geometry;
  const from=map.inventory.find(s=>s.id==="S218").life.then[0].from;
  const church=prepareMethodist(geo,{...map.methodist,from});
  const {origin:[x,y],spire,pinnacles}=map.methodist;
  const indices=geo.index.array, start=indices.indexOf(spire[0]), split=indices.indexOf(pinnacles[0]);
  assert.equal(start+spire[1],split);
  const original=indices.slice(start,split+pinnacles[1]);
  const sightings=photos.filter(q=>q.marks.some(m=>m.i===262 || m.i===332));
  assert.equal(sightings.length,12);
  for(const q of [null,...sightings,null]){
    mill(q?.letter==="P"?LAVA:LOWER);
    // The date of the picture chooses the tower that its marks show.
    church(q ? map.cameras[q.letter].best : when.now);
    const early=!!q?.marks.some(m=>m.i===262);
    const active=early?split:start, len=early?pinnacles[1]:spire[1];
    assert.deepEqual(indices.slice(active,active+len),original.slice(active-start,active-start+len));
    const hidden=early?indices.subarray(start,split):indices.subarray(split,split+pinnacles[1]);
    assert(hidden.every(i=>i===hidden[0]));
    const peak=early?262:332;
    const [X,Y,Z]=early ? measurements.find(m=>m.i===peak).xyz : spire332;
    let best=Infinity;
    for(let j=active;j<active+len;j++){
      const p=geo.attributes.position, i=indices[j];
      best=Math.min(best,Math.hypot(p.getX(i)-X,p.getY(i)-Z,p.getZ(i)+Y));
    }
    assert(best<.05,"Active Methodist tip "+peak);
  }
  assert(world.clear(-211.5,y,x-.65,y) && world.clear(x-.65,y,-211.5,y));
  let h=world.height(-211.5,y);
  for(let a=-211.46;a<x-.65;a+=.04){
    const next=world.height(a,y);
    assert(world.valid(a,y) && Math.abs(next-h)<.215,"Church approach "+a);
    h=next;
  }
  assert(!world.valid(x+2,y));
  console.log("First Methodist steps, spire and early pinnacles verified");
});
finish("The buildings");
