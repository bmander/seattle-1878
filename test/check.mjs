import { sites as fitSites, world as fitWorld, initial as fitStart, camera as fitCamera, projection as fitProject } from "../src/survey/fitGeometry.js";
import { researchFor } from "../src/survey/research.js";
import { buildingAt, evidence } from "../src/survey/buildings.js";
import { walkHit, landing } from "../src/hop.js";
import { blocked, makeWires } from "../src/survey/funnels.js";
import { photosAtSpot, frameSpot, sightlineBlocked } from "../src/survey/spotPhotos.js";
import { buildingFaces, silhouette, outlines } from "../src/survey/silhouette.js";
import { frustum, photoLens, projectPoint, toWorld } from "../src/survey/photoGeometry.js";
import {pointTrips,onPoint} from "../src/peninsula.js";
import { plan as millPlan, stations } from "../src/mill/millPlan.js";
import { findPlace, landmarks, placeNames, residences } from "../src/places.js";
import { nearestCorner, region } from "../src/placeName.js";
import { nearRelief } from "../src/horizon.js";
import { beacon } from "../src/beacon.js";
import { lakeAt } from "../src/lakes.js";
import { gap as offLine, growth, inside, within } from "../src/outskirts.js";
import { outland, stitch } from "../src/outland.js";
import { decode } from "../src/scene.js";
import { Surfaces, measure, extras } from "./standing.mjs";
import { prepareMill, millPhase, millSettings, BEFORE, GABLES, LOWER } from "../src/mill.js";
import { extend, prepareMethodist } from "../src/city.js";
import fs from "node:fs";
import z from "node:zlib";
import * as t from "three";
import { makeTerrain } from "../src/terrain.js";
import {
  boardwalkPath,
  wharfPath,
  denny,
  cherry,
  path,
  total,
  point,
} from "../src/streetLines.js";
import assert from "node:assert/strict";
import { when } from "../src/time.js";
import { parseView, viewHash, viewZoom, walkFov } from "../src/viewHash.js";
import { townSounds, received, mill, millLevel, eveningScore, randomSeries } from "../src/evening.js";
import { walkInput } from "../src/walkInput.js";
// Fingers are separate pointers. Losing one capture must never turn the
// other finger into a tap, or discard its position for subsequent panning.
{
  const canvas = {setPointerCapture() {}};
  let zoom = 1, picks = 0;
  const hops = [], pans = [];
  const input = walkInput(canvas, {
    enabled: () => true, hover() {},
    zoom: () => zoom, setZoom: z => { zoom = z; },
    pan: (x,y) => pans.push([x,y]),
    pick: (x,y) => { picks++; return y > 0 ? [x,y] : null; },
    travel: dest => hops.push(dest),
  });
  function send(type, id, x, y=300, timeStamp=0) {
    canvas["onpointer"+type]({pointerType:"touch",pointerId:id,isPrimary:id===1,
      button:0,clientX:x,clientY:y,timeStamp});
    if (type==="up") canvas.onlostpointercapture({pointerId:id});
  }
  function tap(x, time, y=300) {
    send("down",1,x,y,time);
    send("up",1,x+3,y,time+65);
  }
  tap(100,0);
  send("down",1,100);
  send("down",2,200);
  send("move",1,50);
  send("move",2,250);
  assert.equal(zoom,2);
  send("move",2,100);
  assert.equal(zoom,.5);
  assert.deepEqual(pans,[]);
  send("up",1,50);
  assert(input.active);
  send("move",2,118,295);
  send("up",2,118,295);
  assert.deepEqual(pans,[[18,-5]]);
  assert.equal(picks,1);
  assert(!input.active);
  tap(100,200);
  assert.equal(hops.length,0);
  tap(114,460);
  assert.deepEqual(hops,[[117,300]]);
  // A synthetic double-click following the touch sequence cannot hop twice.
  canvas.onclick({detail:2});
  canvas.ondblclick({button:0});
  tap(100,1000);
  tap(100,1700);
  tap(230,1900);
  tap(230,2100,-1);
  send("down",1,230);
  send("cancel",1,230);
  tap(230,2250);
  input.reset();
  tap(230,2400);
  assert.equal(hops.length,1);
  console.log("Verified touch zoom, pan, capture loss and double-tap travel");
}
// Compare the saved field of view with actual Three.js rays, including
// portrait displays and the Denny Hill lens transition.
{
  const { degToRad, radToDeg } = t.MathUtils;
  const cam = new t.PerspectiveCamera();
  for (const aspect of [0.46, 1, 1.78, 2.5]) {
    for (const zoom of [.65, 1, 2.3, 5]) {
      for (const [x,y] of [[-308.4,-248.5],[-256,553],[-250,577]]) {
        const pose = { x,y,zoom,yaw:degToRad(57.5+3*360),pitch:-0.14 };
        cam.aspect = aspect;
        cam.fov = walkFov(pose,aspect);
        cam.zoom = zoom;
        cam.updateProjectionMatrix();
        const width = radToDeg(2 * Math.atan(1/cam.projectionMatrix.elements[0]));
        const hash = viewHash(pose,aspect);
        assert.equal(new URLSearchParams(hash.slice(1)).get("az"), "0");
        const v = parseView(hash);
        assert(Math.abs(v.fov-width)<.000051);
        assert(Math.abs(v.pitch-pose.pitch)<.00001);
        assert(Math.hypot(v.x-x,v.y-y)<.0001);
        const restored = viewZoom(v,aspect,v.fov);
        assert(Math.abs(zoom-restored)<.0001);
        assert.equal(viewHash({...v,zoom:restored},aspect),hash);
      }
    }
  }
  const link = "#lat=47.604537523&lng=-122.335986489&az=274.834&alt=9.74&fov=78.3211";
  const v = parseView(link);
  assert(Math.hypot(v.x+308.4,v.y+248.5)<.0001);
  assert(Math.abs(Math.sin(v.yaw-2.49))<.00001 && Math.abs(v.pitch-.17)<.00001);
  for (const bad of ["", "#lat=1", link.replace("9.74", "NaN"), link.replace("78.3211",""),
                     link.replace("274.834","361")])
    assert.equal(parseView(bad),null);
  // Links shared while there was a guided walk still open.
  assert.deepEqual(parseView(link+"&walk=main,609"),v);
  console.log("Verified walking links, geographic bearings and horizontal fields of view.");
}
// Point 221 is a parapet of the 1860s, gone in the later views of the street.
// Point 173 is a reference only: R shows its corner 6 m south of where C and H put it.
const measurements = photos.flatMap((p) => p.marks.filter((m) => m.modeled && m.i !== 221));
const controls = new Map(measurements.map((m) => [m.id, { ...m, min: Infinity }]));
// The mapped bearing at S260 constrains the east tip more tightly than
// its survey depth. Verify the offset, the mesh and the original picks.
const site260 = fitSites.S260, fittedEast = fitWorld(site260.points["East peak"]);
const rawEast = controls.get("LAVENWUTPS2VK");
assert.equal(rawEast.i,312);
assert(Math.abs(rawEast.xyz[1]-fittedEast[1]-3.46)<.02 && Math.abs(rawEast.xyz[0]-fittedEast[0])<.3);
// Keep the original ridge observations and check the inferred 1878
// vertex separately. The 1879 report gives a displacement, not a level.
const laterStar = controls.get("6MRMTPHRS4NOC");
assert.equal(laterStar.i,112);
// B and the larger print of AY cross at the south gable of the mill of 1878.
const star1878 = [-372.6, -49.996, -42.9];
// Check the fitted rail joint as well as the original L and K picks below.
const rawRail=controls.get("CW3QZGPZRS442");
assert.equal(rawRail.i,182);
const yaw=-32.5*Math.PI/180;
// F and AR together set the spire of the Brown Church north of the surveyed tip,
// and F the north gable of S327 south of point 295. AV, T and AL put the west
// gable of the Terry house on the lot of 1884, north-east of point 301.
const surveyedAt = i => [...controls.values()].find(m => m.i === i).xyz;
const spire1878 = fitWorld(fitSites.S001.points.Tip), gable1878 = [-47.75, -200.685, 1.72], terry1878 = [-91, -577.9, -15.3];
for (const [i, at, far] of [[336, spire1878, 1], [295, gable1878, 2.2], [301, terry1878, 2.9]]) assert(Math.hypot(...at.map((v,k)=>v-surveyedAt(i)[k])) < far, "Point "+i);
const railJoint=[rawRail.xyz[0]-.72*Math.cos(yaw)+.22*Math.sin(yaw),
                 rawRail.xyz[1]-.72*Math.sin(yaw)-.22*Math.cos(yaw),rawRail.xyz[2]+.012];
// S shows the Methodist spire half a metre north of its solved point.
const spire332 = measurements.find(m=>m.i===332).xyz.map((v,k)=>v+[0,.475,.09][k]);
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
function load(file) {
  const b = z.gunzipSync(fs.readFileSync("public/" + file)),
    m = JSON.parse(b.slice(0, b.indexOf(10))),
    sc = new t.Scene();
  decode(b, m, sc, new t.MeshBasicMaterial({ side: t.DoubleSide }));
  for (let mesh of sc.children) {
    let geo = mesh.geometry;
    for (let i of geo.index.array) assert(i < geo.attributes.position.count);
    assert(Number.isFinite(geo.boundingSphere.radius));
  }
  checkPoints(sc);
  return [sc, m];
}
const [campus, meta] = load("grounds.bin");
const LAVA = GABLES | LOWER;
const map = JSON.parse(z.gunzipSync(fs.readFileSync("public/coast/index.gz")));
{
  // The bake must follow the ground elevations in grades.json.
  const grades = JSON.parse(fs.readFileSync("data/grades.json","utf8"));
  const stale = "Run town.py after editing grades.json";
  const {level, main_street:main, early_drop:earlyDrop} = grades.lower_town;
  assert.deepEqual(map.place.lowerTown, {level, main:[main.from,main.per_metre], earlyDrop}, stale);
  assert.deepEqual(map.frontGrade, grades.front_street.profile, stale);
  assert.deepEqual(map.place.grade,
    grades.commercial_street.profile.map(([s,h])=>[-s,h]).reverse(), stale);
}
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
{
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
  const later = JSON.parse(fs.readFileSync("data/later/photographs.json","utf8")).photos;
  for (const [letter,c] of Object.entries(corrections.cameras)) {
    const free = ["AN","AS","I"].includes(letter);
    assert((scans[letter] || ["BY","CD","CF"].includes(letter)) && c.move.length===3 && c.turn.length===3, letter);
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
}
{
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
}
// The ground beyond the town's own grid, as horizon.js hands it to the walk.
const gunzip = (path) => {
  const data = fs.readFileSync(path);
  return new Uint8Array(data[0] === 31 ? z.gunzipSync(data) : data);
};
const relief = nearRelief(gunzip("public/distance/shore.gz"), map);
const slope = beacon(gunzip("public/distance/beacon.gz"), new t.Scene(), "").ground;
const outer = outland(relief, slope, map);
const world = extend(Object.assign(makeTerrain(campus.getObjectByName("land"), meta.trees), { outland: outer }), map);
function northWalk(x) {
  const y=-403.87-(x+219.11)*(x< -219.11 ? .01963 : .00560);
  return [x,y,world.height(x,y)];
}

const [baseScene] = load("coast/base.bin");
// Still evening. Check absolute reference levels and relative air loss,
// the campus / working wharf contrast and the actual scheduled sample keys.
{
  const trees = makeTerrain(campus.getObjectByName("land"),meta.trees).woods;
  const town=townSounds(map,world,trees,baseScene.getObjectByName("base").geometry);
  const ear=([x,y])=>new t.Vector3(x,world.height(x,y)+1.67,-y);
  const quad=ear(point(0)), hill=ear(point(0,denny)), pier=ear(point(30,wharfPath(map)));
  assert(Math.abs(received(mill[2],2)-90)<.01);
  assert(Math.abs(received(mill[2],4)-84)<.1);
  assert(received(mill[2],500)-received(mill[2],1000)>7);
  assert(millLevel(quad)>32 && millLevel(quad)<36);
  assert(millLevel(hill)>26 && millLevel(hill)<30);
  assert(millLevel(pier)>66 && millLevel(pier)<71);
  assert(millLevel(quad,false)<millLevel(quad)-4);
  assert(town.birds.some(b=>b.kind==="robin" && b.at.distanceTo(quad)<40));
  assert(!town.birds.some(b=>b.at.distanceTo(pier)<50));
  const grist = town.loops.find(s=>s.key==="grist").at;
  const star = map.inventory.find(s=>s.id==="S380");
  assert.equal(star.parts.length,1);
  const [sx,sy,sw,sd] = star.parts[0];
  assert(Math.abs(grist.x-sx)<sw/2 && Math.abs(-grist.z-sy)<sd/2);
  assert(Math.hypot(star1878[0]-sx,star1878[1]-sy+sd/2)<.01);
  assert(world.valid(-384,sy) && !world.valid(sx,sy));
  const seen=new Set(town.loops.map(s=>s.key));
  const run=eveningScore(town,quad,randomSeries(13));
  const bank=JSON.parse(fs.readFileSync("public/sound/bank.json"));
  let lastBark=-Infinity, lastCut=-Infinity, lastBlow=-Infinity, lastRun, lastSite;
  const engines=town.loops.filter(s=>s.rpm);
  assert.deepEqual(engines.map(s=>s.rpm),[55,86.25]);
  assert(engines[0].db>engines[1].db && engines[0].at.distanceTo(engines[1].at)>5);
  for(const {key,rpm} of engines){
    const {length,turns}=bank[key];
    assert(Number.isInteger(turns) && Math.abs(rpm*length/(60*turns)-1)<.03);
  }
  assert(!Object.keys(bank).some(k=>k.startsWith("puff")));
  let cuts=0, runs=0;
  for(let now=0;now<600;now+=.25)run(now,(s,delay=0)=>{
    seen.add(s.key);
    assert(Number.isFinite(received(s,quad.distanceTo(s.at))));
    if(s.key.startsWith("cut")){
      assert(s.at===mill[2].at && s.mill && s.cutting && !delay);
      assert(now-lastCut>=9 && bank[s.key].length>2);
      lastCut=now+bank[s.key].length;
      cuts++;
    }
    if(s.key.startsWith("blow")){
      assert(bank[s.key].length>1 && !delay && s.key!==lastRun);
      assert(now-lastBlow>=12 && lastSite!==s.at);
      lastSite=s.at;
      lastRun=s.key;
      lastBlow=now;
      runs++;
    }
    if(s.key==="bark"){
      assert(quad.distanceTo(s.at)>125 && now-lastBark>=87);
      lastBark=now;
    }
  });
  for(const id of ["engine","drive","cut0","song0","robin0","crown0","towhee0","wren0",
    "killdeer0","cars0","cup1","piano0","bark","door"])assert(seen.has(id),id);
  assert(cuts>=18 && cuts<47 && runs>=16 && runs<=50);
  for(const name of ["bank.json","evening.mp3","bark.mp3","credits.txt"])
    assert(fs.readFileSync("dist/sound/"+name).equals(fs.readFileSync("public/sound/"+name)));
  console.log("Verified evening sound levels, bird territories and ten minutes of scheduled events");
}
// Front and Stewart. Climb each approach, then turn the gallery corner.
for (const t of [world, extend({}, map, LAVA)]) {
  for (const [id, {origin:[x,y],axis:[c,s],treads}] of Object.entries(map.stewart)) {
    const p = (u,v=0) => [x+c*u-s*v,y+s*u+c*v];
    const site = map.inventory.find(site => site.id === id);
    for (const [a,b] of site.parts) assert(!t.valid(a,b));
    for (const [lo,hi,v,z] of treads) {
      const q = p((lo+hi)/2,v);
      assert(t.valid(...q));
      assert.equal(t.height(...q), z);
    }
    const start = p(treads[0][0]-.4);
    const end = p((id==="S274" ? 1.7 : treads.at(-1)[1])-.42);
    assert(t.clear(...start,...end) && t.clear(...end,...start));
    if (id==="S274") {
      const v = treads.at(-1)[2];
      assert(t.clear(...p(.84), ...p(.84,v)));
      assert(t.clear(...p(.84,v), ...p(8,v)));
      assert(!t.valid(...p(0,-4)) && !t.valid(...p(4,v-.825)));
    }
  }
}
// Brown Church. Verify the actual triangles along all four walls, the
// walk up from Second and the sightline over the bank from landmark 4.
{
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
}
// The roadway lies even across where street_ends in grades.json sets it. Only
// the banks beside it may be steep.
for (const [name, q] of Object.entries(JSON.parse(fs.readFileSync("data/grades.json")).street_ends.roads)) {
  const [low, high] = [q.profile[0][0] + q.ends, q.profile.at(-1)[0] - q.ends];
  for (let y = low; y <= high; y += 2)
    for (let d = -q.half; d < q.half - 1; d += 2)
      assert(Math.abs(world.height(q.axis + d + 2, y) - world.height(q.axis + d, y)) < 0.5, `${name} is steep across at ${[q.axis + d, y]}`);
}
// Plymouth's spire stands on the southwest corner. Walk from Second,
// ascend the south flight and check the uphill bank in both periods.
{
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
}
// S441 is set back from Madison. Walk up to the inner porch without
// crossing either wing, and verify the bench beneath the service wing.
{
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
}
// S260. Cross the boards, climb the stair and turn along the veranda.
{
  const {origin:[x,y],treads}=map.arthur;
  for(const ground of [world,extend({},map,LAVA)]) {
    const path=[[-310.75,141.2],[-310.75,y-3.67],[x+1.6,y-3.67],[x+1.6,y-7.8]];
    for(let i=1;i<path.length;i++) {
      assert(ground.clear(...path[i-1],...path[i]) && ground.clear(...path[i],...path[i-1]));
    }
    for(const [a,b,v,z] of treads) assert.equal(ground.height(x+(a+b)/2,y+v),z);
  }
}
// S072 retains its lower floor behind the raised Front Street walk.
{
  const {origin:[x,y],treads,width}=map.dennyhome;
  const [[cx,cy,depth,span]]=map.inventory.find(s=>s.id==="S072").parts;
  assert(Math.abs(x-(cx-depth/2))<.001);
  assert(y-width>cy && y+width<cy+span/2, "The step must face the left bay");
  // A shows the plank walk unbroken here, so one step up to it replaces the stair down.
  assert.equal(treads.length,1);
  const path=[point(609),[-315,-303],[-314,-295],[-312.8,-292],[-309.5,y],[x-.5,y]];
  for (const t of [world,extend({},map,LAVA)]) {
    assert(!t.valid(x+1,y));
    for (const [a,b,,z] of treads) assert.equal(t.height(x+(a+b)/2,y),z);
    for(let i=1;i<path.length;i++)
      assert(t.clear(...path[i-1],...path[i]) && t.clear(...path[i],...path[i-1]),"Denny home leg "+i);
  }
}
// S063 stands beyond the wall. Cross the inclined bridge, then turn
// north down to the double doors or climb west to the upper landing.
{
  const [[x,y,length,width]] = map.inventory.find(s => s.id === "S063").parts;
  const south = y-width/2-.78;
  const east = x+length/2+.8;
  const wall = map.frontCut[2];
  assert(wall-(x+length/2)>8 && wall-(x+length/2)<9);
  for (const t of [world,extend({},map,LAVA)]) {
    const lip=t.height(wall,y);
    assert(!t.valid(x,y));
    assert(Math.abs(lip-t.height(-325,-248))<.5);
    assert(!t.valid(-321,y) && !t.valid(-323,-266));
    assert(!t.clear(-315,y,-321,y));
    assert(t.height(-333.35,south)>lip+.9 && t.height(east,y)<lip-3);
    let last=lip;
    for (let u=wall-.1;u>east;u-=.15) {
      const v=t.height(u,south);
      assert(v<=last+.005 && last-v<.12);
      last=v;
    }
    assert(last<lip-1.5);
    for (const path of [
      [point(609),[-315,-303],[-310,-303],[-315,south],[east,south],[-333.35,south]],
      [[-315,south],[east,south],[east,y]],
    ]) for(let i=1;i<path.length;i++) {
      assert(t.clear(...path[i-1],...path[i]) && t.clear(...path[i],...path[i-1]),"Brotherhood leg "+i);
    }
  }
}
// Front Street at Madison. Keep the S064 storefront on the raised grade
// and the stair continuous down to the low timber apron in both phases.
{
  const [[x,y,d]] = map.inventory.find(s => s.id === "S064").parts;
  const flight = map.baxterDeck.slice(3);
  const path = [point(609),[-315.4,-251],[-308.4,-248.5],[-324,-248],
                [-336,-248],[-336,-234]];
  assert.equal(flight.length,36);
  for (const t of [world,extend({},map,LAVA)]) {
    assert(Math.abs(t.height(-325,-248)+46.42)<.04);
    assert(Math.abs(t.height(x+d/2+.68,y)+46.4)<.05);
    assert(!t.valid(x,y) && t.valid(x+d/2+.68,y));
    assert(t.clear(-315,-290,-315,-180));
    for(let i=1;i<path.length;i++) {
      assert(t.clear(...path[i-1],...path[i]) && t.clear(...path[i],...path[i-1]),"Baxter leg "+i);
    }
    let prev=t.height(-325,-248);
    for(const [a,b,c,d,z] of flight) {
      const f=t.height((a+c)/2,(b+d)/2);
      assert(prev>f && prev-f<.19 && Math.abs(f-z)<.001);
      prev=f;
    }
    assert(Math.abs(prev-t.height(-336,-248))<.01);
  }
}
// House 5. Return through the opening in the west fence on Third.
// The raised lot must meet the steps and keep the lower sashes clear.
{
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
checkLamps(baseScene);
const surfaces = new Surfaces();
for (const group of [campus, baseScene]) for (const mesh of group.children) if (mesh.name !== "land") surfaces.add(mesh);
for (let id of map.tiles) {
  const group = load("coast/" + id + ".bin")[0];
  checkLamps(group);
  if (!id.endsWith("_3")) for (const mesh of group.children) surfaces.add(mesh);
}
assert.equal(seen.size, 4);
console.log("Four downtown lamps, including both measured poles");
console.log(map.tiles.length, "detail files decoded and validated");
// How the buildings stand on their ground. standing.mjs lists every finding.
{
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
}
// The wharves carry no plants.
for (const [kind, x, y] of map.foliage)
  assert(!map.strand.decks.some(([a, b, c, d]) => x > a && x < b && y > c && y < d), kind + " on a wharf at " + [x, y]);
// No crown or bush grows into a house. trees.py narrows or drops those that would.
{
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
    for (const { geometry } of load("coast/" + id + ".bin")[0].children) {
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
}
// Ships float at the tide, clear of the wharves and of each other.
{
  const ships = map.bay;
  const docks = map.docks.map(([a, b, c, d]) => [(a + c) / 2, (b + d) / 2, c - a, d - b]);
  const hulls = ships.map(({ name, bow, stern, beam }) => {
    const n = 24;
    return { name, beam, line: Array.from({ length: n + 1 }, (_, i) => bow.map((v, k) => v + ((stern[k] - v) * i) / n)) };
  });
  assert(hulls.length >= 10);
  const boxes = [...map.inventory.flatMap((s) => (s.parts || []).map((p) => [...p, s.id])), ...docks.map((p) => [...p, 0, "dock"])];
  for (const { name, beam, line } of hulls) {
    for (const [x, y] of line)
      for (const [a, b, w, d, turn = 0, id] of boxes) {
        const c = Math.cos(turn), s = Math.sin(turn);
        const u = Math.abs(c * (x - a) + s * (y - b)) - w / 2, v = Math.abs(c * (y - b) - s * (x - a)) - d / 2;
        assert(Math.hypot(Math.max(0, u), Math.max(0, v)) > beam / 2, name + " touches " + id);
      }
    for (const other of hulls)
      if (other.name !== name)
        assert(Math.min(...line.flatMap(([x, y]) => other.line.map(([u, v]) => Math.hypot(x - u, y - v)))) > (beam + other.beam) / 2, name + " and " + other.name);
  }
  for (const { name, beam, line } of hulls)
    for (const [x, y] of line)
      for (let i = 0; i < 12; i++) {
        const a = x + Math.cos(i * Math.PI / 6) * beam / 2, b = y + Math.sin(i * Math.PI / 6) * beam / 2;
        assert(world.planks(...world.local(a, b)) === null && world.coalWharf(a, b) === null, name + " lies under a wharf");
      }
  console.log("Verified", hulls.length, "vessels clear of wharves");
}
// Everything that is modelled can be walked to: the hills around the surveyed town, the shore and the wharves.
{
  const spots = [[400,-90,"First Hill","Near Eighth & Seneca"],[172,-230,"First Hill","Near Sixth & Madison"],[-420,1200,"Belltown","Near Second & Wall"],
    [140,-1700,"Beacon Hill","South-east of South Sixth & Main"],[281,1000,"Woods toward Lake Union","North-east of Fifth & Lenora"],
    [-600,290,"Waterfront","South-west of Front & Pike"],[-400,296.3,"Waterfront","Near Front & Pike"],
    [-572.4,-545,"Waterfront","West of Commercial & Washington"],[-462,-600,"Waterfront","Near Commercial & Washington"],
    [-333,-340,"Waterfront","Near Front & Marion"],[-462,-925,"South peninsula","Near South Second & King"],
    [-209,540,"Denny Hill","Near Second & Stewart"],[-30,-20,"University Hill","Near Fourth & Seneca"]];
  for (const [x, y, name, corner] of spots) {
    assert(world.valid(x, y) && Number.isFinite(world.height(x, y)), `${name} is out of reach at ${[x, y]}`);
    const { way, name: nearest } = nearestCorner({ x, y });
    assert.deepEqual([region({ x, y }, world), `${way} ${nearest}`], [name, corner]);
  }
  // Each corner has one name, and names the ground it stands on.
  const corners = JSON.parse(fs.readFileSync("public/survey/corners.json", "utf8"));
  assert.equal(new Set(corners.map((c) => c.name)).size, corners.length);
  for (const { name, at: [x, y] } of corners) assert.deepEqual(nearestCorner({ x, y }), { way: "Near", name });
  console.log("Verified", corners.length, "street corners");
  // The relief asks for the forest and the lakes by squares and bands. That gives what a look
  // at every lot, road and shore gives.
  {
    const { roads, cleared } = map.outskirts, lots = map.inventory.filter((s) => s.parts).flatMap((s) => s.parts), grows = growth(map.outskirts, lots);
    const slowly = (x, y) => lots.some(([a, b, w, d]) => Math.abs(a - x) < w / 2 + 12 && Math.abs(b - y) < d / 2 + 12) ||
      roads.some((r) => r.points.some((p, i) => i && offLine(x, y, r.points[i - 1], p) < 9)) ? 0 : cleared.some((ring) => inside(x, y, ring)) ? 0.1 : 1;
    const rings = [...cleared, ...map.lakes.map((l) => l.shore)].map((ring) => [ring, within(ring)]), met = new Set();
    // Even steps across the town, and the corners of the rings, where the bands could err.
    const spots = Array.from({ length: 6000 }, (_, i) => [-1500 + ((i * 0.6180339887) % 1) * 2600, -1100 + (i / 6000) * 3000]).concat(rings.flatMap(([ring]) => ring));
    for (const [x, y] of spots) {
      const free = grows(x, y);
      met.add(free);
      assert.equal(free, slowly(x, y), `The forest at ${x}, ${y}`);
      for (const [ring, holds] of rings) assert.equal(holds(x, y), inside(x, y, ring), `A ring at ${x}, ${y}`);
    }
    assert.equal(met.size, 3, "Tracks, clearings and woods");
  }
  // The coal railway ends at Lake Union. One can stand on the shore and not in the water.
  {
    const union = map.lakes.find((l) => l.name === "Lake Union"), at = lakeAt(map.lakes);
    const top = (x, y) => union.level - 54.65 - (x * x + y * y) / 14700000;
    const [x, y] = map.outskirts.roads.find((r) => r.name === "Railway to Lake Union").points.at(-1);
    assert(Math.min(...union.shore.map(([a, b]) => Math.hypot(a - x, b - y))) < 12, "The coal railway ends away from the lake");
    assert(world.valid(698, 1680) && world.height(698, 1680) > top(698, 1680), "The shore of Lake Union is out of reach");
    for (const [a, b] of [[760, 1800], [1000, 2100], [1500, 2800]]) {
      assert.equal(at(a, b), union);
      assert(world.outland.height(a, b) < top(a, b) && !world.valid(a, b), `One walks on Lake Union at ${[a, b]}`);
    }
    assert(map.foliage.every((p) => !at(p[1], p[2])), "A plant stands in a lake");
  }
  // The slip runs in as far as the back of the sheds, as T, the print and the view of 1881 show.
  assert(!world.valid(-504.6, -606.0), "Planks over the slip");
  for (const [x, y] of [[-900,900],[-700,1000],[-500,500],[-450,-1500],[1500,0],[700,2600]]) assert(!world.valid(x, y), `Open water or far country at ${[x, y]}`);
  let houses = 0;
  for (const { id, parts, walk, later } of map.inventory)
    for (const [x, y] of parts ?? [])
      if (outer.beyond(x, y) && id !== "S698" && walk !== "depot") {
        houses++;
        // Six buildings on Beacon Hill stand only when AU is open.
        assert.equal(world.valid(x, y), !!later, (later ? "Nothing should stand in the walk at " : "One can walk through ") + id);
      }
  assert(houses > 150);
  // No step where the town's grid meets the relief around it.
  const [east, south, north] = [map.xs.at(-1), map.ys[0], map.ys.at(-1)];
  let worst = 0;
  const across = (x, y, dx, dy) => {
    const [a, b] = [-0.05, 0.05].map((k) => world.height(x + dx * k, y + dy * k));
    worst = Math.max(worst, Math.abs(a - b));
  };
  for (let y = south + 5; y < north; y += 7) across(east, y, 1, 0);
  for (let x = -324; x < east; x += 7) across(x, north, 0, 1);
  for (let x = -60; x < east; x += 7) across(x, south, 0, 1);
  assert(worst < .25, "Step at the edge of the town " + worst);
  // The walker's feet are on the triangles of the relief and of the strip that joins it.
  const feet = ({ position, index, count }) => {
    let off = 0, seen = 0;
    for (let f = 0; f < count * 3; f += 3 * Math.max(1, Math.floor(count / 400))) {
      const [x, h, y] = [0, 1, 2].map((k) => (position[index[f] * 3 + k] + position[index[f + 1] * 3 + k] + position[index[f + 2] * 3 + k]) / 3);
      const [u, v] = [1, 2].map((n) => [0, 2].map((k) => position[index[f + n] * 3 + k] - position[index[f] * 3 + k]));
      if (Math.abs(u[0] * v[1] - u[1] * v[0]) < .01) continue; // stands on its edge
      const got = outer.height(x, -y);
      if (got === null || !outer.beyond(x, -y)) continue;
      seen++;
      off = Math.max(off, Math.abs(got - h));
    }
    assert(seen > 50 && off < .01, `${seen} triangles, ${off} m off`);
  };
  feet(stitch(relief, map));
  feet(slope);
  assert(world.clear(-325.4, 324.5, -401.4, 295.8) && world.clear(-401.4, 295.8, -439, 281.6) && world.clear(-439, 281.6, -608, 290.4), "The coal track is one walk from Front to its end");
  assert(world.clear(-330, -318, -324, -316) && world.clear(-333, -323, -333, -334), "Way down to the beach at Marion");
  console.log("Verified the walk beyond the surveyed town,", houses, "buildings, step at its edge", worst.toFixed(3));
}
// Check the new downhill building lots against oriented footprints and street edges.
{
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
}

let prev = point(0);
for (let i = 1; i <= Math.ceil(total * 10); i++) {
  let p = point(i / 10);
  assert(world.clear(...prev, ...p), "blocked near " + p);
  prev = p;
}
for (let i = 1; i < path.length; i++)
  assert(world.clear(...path[i - 1].slice(0, 2), ...path[i].slice(0, 2)));
console.log("University to mill clear", total.toFixed(1), "metres");

const pier = wharfPath(map);
assert.deepEqual(pier[0].slice(0, 2), path.at(-1).slice(0, 2));
for (let i = 0; i <= Math.ceil(pier.at(-1)[2] * 10); i++) {
  const d = i / 10,
    p = point(d, pier);
  assert(
    world.onPier(...p) && world.clear(...point(d - 0.1, pier), ...p),
    "Pier blocked near " + d + " m at " + p,
  );
  assert.equal(world.height(...p), -51.65);
}
console.log("Wharf clear", pier.at(-1)[2].toFixed(1), "metres");
// The mill is open. One walks up from the wharf, through the hall and over the stile to
// every station, and never through a wall, a machine or the edge of a floor.
{
  const { origin: [x0, y0], angle, hall } = map.waterfront, c = Math.cos(angle), s = Math.sin(angle);
  const at = ([u, v]) => [x0 + u * c - v * s, y0 + u * s + v * c];
  const level = (p) => world.height(...at(p)) - millPlan.floor;
  const clear = (a, b) => world.clear(...at(a), ...at(b)) && world.clear(...at(b), ...at(a));
  const { deck, half, length, solids, bridge, holes, open } = millPlan, bay = length / millPlan.bays;
  for (const name of ["south", "north"])
    for (let j = 0; j < millPlan.bays; j++) {
      const u = (j + 0.5) * bay, side = name === "south" ? -1 : 1;
      if (!open[name].includes(j)) assert(!clear([u, side * (half - 1)], [u, side * (half + 1)]) && !world.valid(...at([u, side * half])), `A wall to walk through at ${name} ${j}`);
    }
  for (const { name, box: [w, e, n, m] } of solids)
    for (const f of [0.02, 0.5, 0.98]) assert(!world.valid(...at([w + (e - w) * f, (n + m) / 2])), "One walks through the " + name);
  for (const { name, box: [w, e, n, m] } of holes) assert(!world.valid(...at([(w + e) / 2, (n + m) / 2])), "One walks over the " + name);
  for (const { name, solid, box: [w, e, n, m] } of millPlan.traps) assert.equal(world.valid(...at([(w + e) / 2, (n + m) / 2])), !solid, "The walk at the " + name);
  assert(!clear([60.8, 4.4], [63.4, 4.4]), "One walks out by the lumber hatch");
  // From the wharf by steps of a hand's breadth to all that can be reached.
  const step = 0.12, key = (i, j) => i + "," + j, from = [Math.round(54 / step), Math.round(-19.6 / step)];
  const seen = new Map([[key(...from), from]]), queue = [from];
  for (const [i, j] of queue)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = [i + a, j + b], p = next.map((v) => v * step), k = key(...next);
      if (seen.has(k) || p[0] < -3 || p[0] > 64 || p[1] < -21 || p[1] > 15 || !world.clear(...at([i * step, j * step]), ...at(p))) continue;
      seen.set(k, next);
      queue.push(next);
    }
  const reached = queue.map((q) => q.map((v) => v * step));
  for (const { id, at: [u, v, z] } of stations) {
    assert(world.valid(...at([u, v])) && Math.abs(level([u, v]) - z) < 0.01, "No footing at " + id);
    assert(reached.some(([a, b]) => Math.hypot(a - u, b - v) < 0.1), "No way on foot to " + id);
  }
  const [u, v] = [(bridge.s[0] + bridge.s[1]) / 2, (bridge.platform[0] + bridge.platform[1]) / 2];
  assert(Math.abs(level([u, v]) - bridge.top) < 0.01 && clear([u, -1.5], [u, 4.2]), "The stile over the rolls");
  // Nobody falls off the floor, neither at the gables nor from the open bays.
  const edges = [[[60.8, 0], [63.4, 0]], [[1, 0], [-1, 0]], [[41, 6], [41, 8]], [[20, -9], [20, -10.4]], [[17.35, 6], [17.35, 8]]];
  for (const [a, b] of edges) assert(!clear(a, b), "A drop at " + a);
  assert(Math.abs(level([20, -12]) - deck) < 0.01 && Math.abs(level([20, -8])) < 0.01, "Wharf and gallery");
  assert(hall.floors.length > 40 && reached.length > 20000);
  // A double click lands on the planks.
  const spot = at([25, -4]), plank = { distance: 1, point: { x: spot[0], y: millPlan.floor + 0.008, z: -spot[1] }, face: { normal: { y: 1 } } };
  assert.deepEqual(landing(plank, world)?.map((q) => +q.toFixed(6)), spot.map((q) => +q.toFixed(6)));
  console.log("Verified the walk through the mill to", stations.length, "stations");
}
// Pick through the walk camera, including the current lens and canvas offset.
// A visible surface must agree with the walking model at that exact location.
{
  const camera = new t.PerspectiveCamera(57, 1.35, 0.075, 1800);
  const rect = { left: 35, top: 60, width: 810, height: 600 };
  const canvas = { getBoundingClientRect: () => rect };
  const pick = (scene, x, y) => walkHit({ scene, camera }, canvas, x + rect.left, y + rect.top);
  const [x, y] = point(0);
  camera.position.set(x, world.height(x, y) + 1.67, -y);
  camera.rotation.set(0.215, -0.13 - Math.PI / 2, 0, "YXZ");
  camera.updateMatrixWorld();
  const hit = pick(campus, 421, 435);
  const dst = landing(hit, world);
  assert.equal(buildingAt(hit, map, true), null);
  assert.equal(buildingAt(pick(campus, 405, 300), map, true)?.id, "S370");
  camera.position.set(-213.2, world.height(-213.2,-225.95)+1.67, 225.95);
  camera.rotation.set(0.176, 2.31 - Math.PI / 2, 0, "YXZ");
  camera.updateMatrixWorld();
  assert.equal(buildingAt(pick(baseScene, 390, 400), map, true)?.id, "S001");
  camera.position.set(-211.2, world.height(-211.2,-110)+1.67, 110);
  camera.rotation.set(.49, .625 - Math.PI / 2, 0, "YXZ");
  camera.updateMatrixWorld();
  assert.equal(buildingAt(pick(baseScene, 405, 300), map, true)?.id, "S002");
  camera.position.set(-310,world.height(-310,-303)+1.67,303);
  camera.rotation.set(.17,2.61-Math.PI/2,0,"YXZ");
  camera.updateMatrixWorld();
  assert.equal(buildingAt(pick(baseScene,405,300),map,true)?.id,"S063");
  camera.position.set(-312.8,world.height(-312.8,-292)+1.67,292);
  camera.rotation.set(-.10,.54-Math.PI/2,0,"YXZ");
  camera.updateMatrixWorld();
  assert.equal(buildingAt(pick(baseScene,405,300),map,true)?.id,"S072");
  camera.position.set(-310.75,world.height(-310.75,141.2)+1.67,-141.2);
  camera.rotation.set(.244,.335-Math.PI/2,0,"YXZ");
  camera.updateMatrixWorld();
  assert.equal(buildingAt(pick(baseScene,405,300),map,true)?.id,"S260");
  camera.position.set(-308.4,world.height(-308.4,-248.5)+1.67,248.5);
  camera.rotation.set(.17,2.49-Math.PI/2,0,"YXZ");
  camera.updateMatrixWorld();
  assert.equal(buildingAt(pick(baseScene,405,300),map,true)?.id,"S064");
  camera.position.set(-194, world.height(-194,-214)+1.67, 214);
  camera.rotation.set(.26, .64 - Math.PI / 2, 0, "YXZ");
  camera.updateMatrixWorld();
  assert.equal(buildingAt(pick(baseScene,405,300),map,true)?.id,"S441");
  camera.position.set(-131.2, world.height(-131.2,-195.5)+1.67, 195.5);
  camera.rotation.set(.168, -2.07 - Math.PI / 2, 0, "YXZ");
  camera.updateMatrixWorld();
  assert.equal(buildingAt(pick(baseScene,405,300),map,true)?.id,"S005");
  camera.position.set(x, world.height(x,y)+1.67,-y);
  camera.rotation.set(0.215, -0.13 - Math.PI/2, 0, "YXZ");
  camera.updateMatrixWorld();
  assert(dst && dst[0] > x + 5 && dst[1] < y);
  assert.equal(landing(pick(campus, 405, 30), world), null);
  assert.equal(landing(pick(campus, 405, 310), world), null);
  assert.equal(landing(hit, { valid: () => false }), null);
  assert.equal(landing(hit, { valid: () => true, height: () => NaN }), null);
  camera.zoom = 2;
  camera.updateProjectionMatrix();
  const zoomed = landing(pick(campus, 437, 570), world);
  assert(zoomed && Math.hypot(zoomed[0] - dst[0], zoomed[1] - dst[1]) < 1e-5);
  for (const pos of [point(635), point(185, pier)]) {
    const [a, b] = pos;
    camera.position.set(a, world.height(a, b) + 1.67, -b);
    camera.rotation.set(-Math.PI / 2, 0, 0);
    camera.updateMatrixWorld();
    const ground = pick(baseScene, 405, 300);
    const here = landing(ground, world);
    assert(here && Math.hypot(here[0] - a, here[1] - b) < 1e-4);
    const cover = new t.Mesh(new t.BoxGeometry(2, 0.1, 2), new t.MeshBasicMaterial());
    cover.position.copy(camera.position);
    cover.position.y -= 0.8;
    cover.updateMatrixWorld();
    baseScene.add(cover);
    assert.equal(landing(pick(baseScene, 405, 300), world), null);
    baseScene.remove(cover);
  }
  console.log("Verified ground hops, zoom, sky, buildings, occlusion and wharf deck.");
}
// Points 243, 244 and 285 are references only. Their solved depths disagree
// with the map of 1884 and with T, AL or AV. Point 258 joins the gable of S014
// in AY to other houses in G, AC and BA.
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
import { toScene } from "../src/coords.js";
import { photos, views } from "../src/survey/controls.js";
// A change of church silhouette must survive the independent switch of
// Mill Street frontages. The inactive tower cannot intercept picking rays.
{
  const [scene]=load("coast/base.bin");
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
}
for (const letter of ["W","AR","Z"]) {
  const q = fitCamera(photos.find(p=>p.letter===letter));
  const m = q.marks.find(m=>m.i===312);
  const pixel = fitProject(site260,fitStart(site260),q)["East peak"];
  assert(Math.hypot(pixel[0]-m.obs[0]*q.w,pixel[1]-m.obs[1]*q.h)<4,letter);
}
// Check the entire research index, including both versions of Mill Street.
{
  const details = JSON.parse(fs.readFileSync("public/survey/details/index.json"));
  const notes = JSON.parse(fs.readFileSync("dist/research.json"));
  const all = map.inventory.concat(map.place.millPhases.early).filter(s=>s.parts);
  for (const site of all) {
    const {points,references} = evidence(site);
    const record = researchFor(site,points);
    assert(record.summary && record.chapters.length,site.id);
    for (const ch of record.chapters) assert(notes[ch],ch);
    for (const url of record.docs.keys()) {
      if (!url.startsWith("https://")) assert(fs.existsSync("dist/"+(url.split(/[?#]/)[0] || "index.html")),url);
    }
    if(site.ridgePicks){
      assert.equal(points.length,0);
      assert(record.docs.has("survey/block31.html#"+site.id));
      // The roofs were placed with the surveyed pose of T, which has moved a little.
      const limits={
        S497:{S:.1,T:2,AL:4,AM:12,AD:54},
        S498:{S:.1,AD:28},
      }[site.id];
      assert.deepEqual(Object.keys(site.ridgePicks),Object.keys(limits));
      assert.equal(references.length,site.views.length);
      for(const {photo,guide} of references){
        assert.equal(guide,site.id);
        const {letter,w,h}=fitCamera(photo);
        const [x,y]=site.ridgePicks[letter];
        const [i,j]=projectPoint(photo,site.ridgePoint);
        const delta=Math.hypot(i*w-x,j*h-y);
        assert(delta<limits[letter],site.id+" ridge in "+letter+" off by "+delta+" px");
      }
    }
    if (site.id==="S485") {
      const dir="dist/survey/stacy/";
      const plates=JSON.parse(fs.readFileSync(dir+"views.json"));
      assert(record.docs.has("survey/stacy/index.html"));
      assert.equal(points.length,0);
      assert.equal(references.length,6);
      assert.deepEqual(plates.S.west,site.detailS);
      for (const [k,v] of Object.entries(plates)) {
        if (v.image) {assert(fs.existsSync(dir+v.image));continue;}
        const ref=references.find(r=>r.photo.letter===k);
        assert.equal(ref.guide,site.id);
        const {w,h}=fitCamera(ref.photo),[x,y,a,b]=v.box;
        assert(x>=0 && y>=0 && x+a<=w && y+b<=h,k);
        const [west,south]=map.columbia.S485.peaks;
        function error(pt,obs) {
          const [i,j]=projectPoint(ref.photo,pt);
          return Math.hypot(w*i-obs[0],h*j-obs[1]);
        }
        if(k==="S"){
          assert(error(west,v.west)<1 && error(south,v.south)<3);
          // Approximate centres of the light strip in Peterson, scan pixels.
          // Each hypothesized station should project inside the strip.
          for(const [x,u,j] of [[-263,1192,600],[-244,1223,575],[-229,1244,556],
            [-220,1253,547],[-209,1259,532],[-198,1271,512],[-186,1282,501],[-165,1305,475]])
            assert(error(northWalk(x),[u,j])<7,"Columbia walk in S at "+x);
        }
        if(k==="AD")assert(error(west,v.west)<16 && error(south,v.south)<25);
        if(k==="AI" || k==="AM")assert(error(south,v.south)<10);
        for (const [i,j] of [v.west,v.south].filter(Boolean))
          assert(x<i && i<x+a && y<j && j<y+b,k);
      }
    }
    if (site.id==="S141") {
      assert.equal(record.cameras.size,6);
      assert(record.docs.has("Occidental-Hotel.html") && record.summary.includes("Collins"));
    }
    if (site.id==="S143") {
      assert.equal(details.S143.letter,"AG");
      assert.equal(record.cameras.size,5);
      assert(record.docs.has("Occidental-Stable.html") && record.summary.includes("Stevens"));
      const [x,y,w,d,rotation]=site.parts[0];
      assert(Math.abs(rotation+Math.PI/2-map.place.angle-30.5*Math.PI/180)<.0001);
      const [px,py]=points[0].views[0].mark.xyz;
      assert(Math.hypot(x+Math.sin(rotation)*(d+.5)/2-px,
                        y-Math.cos(rotation)*(d+.5)/2-py)<.001);
      assert(w>8 && w<9.5 && !world.valid(x,y));
    }
    if (["S148","S149"].includes(site.id)) {
      assert(record.docs.has("https://www.loc.gov/resource/sn83045610/1878-05-01/ed-1/?sp=3"));
      assert(record.chapters.includes("mill-street-south"));
    }
    assert.equal(record.docs.has("House-5.html"), site.id === "S005");
    assert.equal(record.docs.has("Weed-Leary.html"), site.id === "S441");
    if (site.source) assert(record.docs.has(site.source));
    if (site.evidence) assert(record.docs.has(site.evidence));
    assert.equal(record.docs.has("Occidental-Brotherhood.html"), site.id === "S063");
    if (site.id === "S063") {
      assert.equal(record.cameras.size,7);
      assert.equal(details.S063.letter,"A");
      assert(site.name.includes("Brotherhood"));
    }
    assert.equal(record.docs.has("Denny-Residence.html"), site.id === "S260");
    assert.equal(record.docs.has("Front-Beach.html"), site.id === "S260" || site.district === "Below Front Street");
    if (site.district === "Below Front Street") assert.deepEqual(references.map(r=>r.photo.letter), ["AC","AY"]);
    if (site.id === "S380") {
      assert(record.docs.has("Star-Mills-Seneca.html"));
      assert(fs.readFileSync("dist/Seneca.html","utf8").includes('id="star"'));
      assert.equal(record.cameras.size,2);
    }
    assert.equal(record.docs.has("Seneca.html"),site.district === "Seneca wharves");
    assert.equal(record.docs.has("Denny-Home.html"), site.id === "S072");
    if (site.id === "S072") {
      assert.equal(record.cameras.size,4);
      assert.equal(details.S072.letter,"AZ");
    }
    assert.equal(record.docs.has("Baxter.html"), site.id === "S064");
    if (site.id === "S064") {
      assert.equal(record.cameras.size,6);
      assert.equal(details.S064.letter,"F");
      assert.equal(details.S064.point,"PECNDOL6ZQIZ4");
      assert(site.name.includes("Baxter"));
    }
    const cover=details[site.id];
    if (cover) {
      const feature=points.find(p=>p.id===cover.point);
      assert(feature?.views.some(v=>v.photo.letter===cover.letter),site.id);
      assert(fs.existsSync("dist/survey/details/"+site.id+".jpg"));
    } else if(site.mapDetail) {
      assert(!points.length && site.source && fs.existsSync("dist/"+site.mapDetail),site.id);
    } else assert(!points.length && references.length,site.id);
    for (const study of ["Smith-house.html","Later-views-324.html"]) {
      assert.equal(record.docs.has(study),site.id==="S274");
    }
  }
  console.log("Verified research records for",all.length,"sites and",Object.keys(details).length,"measured details.");
}
// Test every point-to-camera link, including multiple marks in one photo.
{
  const mill = map.place.millPhases;
  const lookup = id => map.inventory.find(s => s.id === id);
  const get = id => evidence(lookup(id));
  for (const site of map.inventory.concat(mill.early)) {
    const {points, references} = evidence(site);
    assert.deepEqual(points.filter(p => !p.local).map(p => p.id), site.controls.map(c => c.id));
    for (const p of points) {
      const expected = photos.filter(q => q.marks.some(m => m.id === p.id));
      assert.deepEqual(p.views.map(v => v.photo.letter), expected.map(q => q.letter));
      for (const {i, mark} of p.views) {
        assert.deepEqual(mark, photos[i].marks.find(m => m.id === p.id));
        assert(!references.some(r => r.i === i));
      }
    }
  }
  assert.deepEqual(get("S072").points[0].views.map(v=>v.photo.letter),["F","AV","AZ","BA"]);
  const school = get("S000").points;
  assert.deepEqual(school.map(p=>p.views.length), [13,14,8]);
  assert(school.every(p=>p.views.some(v=>v.photo.letter==="AB")));
  assert.deepEqual(get("S001").points[0].views.map(v=>v.photo.letter), ["F","G","W","Z","AB","AC","AR","AZ","BA"]);
  assert.deepEqual(get("S002").points[0].views.map(v=>v.photo.letter), ["F","G","V","AC","AY"]);
  for (const id of ["S273","S274"])
    assert.deepEqual(get(id).points[0].views.map(v=>v.photo.letter), ["G","H","AC","AY"]);
  assert.deepEqual(get("S002").references.map(v=>v.photo.letter), ["Z"]);
  assert.deepEqual(get("S001").references.map(v=>v.photo.letter), []);
  assert.deepEqual(get("S370").points.map(p=>p.views.length), [18,4]);
  assert.equal(get("S437").points.length,0);
  assert.deepEqual(get("S441").references.map(r=>[r.photo.letter,r.guide]),[["F","madison"],["AL","madison"]]);
  assert.equal(get("S432").points.reduce((n,p)=>n+p.views.length,0),34);
  // The phase switches both the actual meshes and their eligible lots.
  function roof([x,y]) {
    return {object: { userData:{}, name:"roof",
      geometry:{attributes:{ink:{getX:()=>15}}}}, face:{a:0}, point:new t.Vector3(x,0,-y)};
  }
  for (const s of mill.early) {
    const hit=roof(s.parts[0]);
    assert.equal(buildingAt(hit,map,true)?.id,s.id);
    assert.notEqual(buildingAt(hit,map,false)?.id,s.id);
  }
  for (const id of mill.laterIds) {
    const hit=roof(lookup(id).parts[0]);
    assert.equal(buildingAt(hit,map,false)?.id,id);
    assert.notEqual(buildingAt(hit,map,true)?.id,id);
  }
  console.log("Verified building picks, point-specific camera lists and both Mill frontages.");
}
for (const letter of ["P","AU"]) {
  const ridge = photos.find(q => q.letter === letter).marks.find(m => m.i === 178);
  assert.equal(ridge.modeled, false, "Disputed white gable is a reference only");
}
// Fixed metre-scale geometry, including an off-screen apex, distant stations
// and the normal camera clipping planes. Walking and zoom never change the VBO.
{
  const camera = new t.PerspectiveCamera(60,1,.075,1800);
  function station(d,x=0) {
    return {cam:[x,d,0],axes:[[1,0,0],[0,0,1],[0,1,0]],aspect:1.4,fov:31};
  }
  const {lines,visible,update}=makeWires(camera,[
    station(4),station(80),station(205),station(612),station(1560),
    station(1850),station(-12),station(8,6)
  ]);
  const pos=lines.geometry.attributes.position;
  assert.equal(pos.count,8*5);
  const data=pos.array.slice();
  update();
  assert.deepEqual(visible.map(r=>r.i),[0,1,2,3,4,7]);
  assert.equal(lines.geometry.drawRange.count,6*16);
  const revision=lines.geometry.index.version;
  update();
  assert.equal(lines.geometry.index.version,revision);
  assert.equal(lines.geometry.index.getX(5*16),7*5);
  assert(lines.material.depthTest && !lines.material.map);
  const width=r=>r.vertices[1].clone().project(camera).distanceTo(r.vertices[2].clone().project(camera));
  const nearWidth=width(visible[0]);
  for(const r of visible){
    assert.equal(r.vertices[1].z,r.apex.z-8);
    assert(Math.abs(r.vertices[1].distanceTo(r.vertices[2])-16*Math.tan(31*Math.PI/360))<1e-9);
  }
  camera.position.z=108;
  update();
  assert(Math.abs(nearWidth/width(visible[0])-10)<1e-9);
  camera.zoom=2;
  camera.updateProjectionMatrix();
  update();
  assert(Math.abs(nearWidth/width(visible[0])-5)<1e-9);
  assert.deepEqual(pos.array,data);
  assert.equal(pos.version,0);
  camera.position.z=-4;
  update();
  assert(!visible.some(r=>r.i===0));
  assert.equal(lines.geometry.index.getX(0),5);
  update(true);
  assert(!lines.visible && !visible.length);
  // A wall hides the distant frame, but leaves the foreground frame selectable.
  const scene=new t.Scene(), caster=new t.Raycaster();
  const wall=new t.Mesh(new t.BoxGeometry(20,20,1),new t.MeshBasicMaterial());
  wall.position.z=-100;
  scene.add(wall,lines);
  scene.updateMatrixWorld();
  assert(blocked(scene,caster,new t.Vector3(0,0,-612)));
  assert(!blocked(scene,caster,new t.Vector3(0,0,-80)));
  assert(!blocked(scene,caster,new t.Vector3(100,0,-612)));
  console.log("Fixed wireframes, distant stations, occlusion and zoom verified");
}
// A photo search uses the entire solved catalog, including cameras behind
// the walker. The ground point must coincide with the rendered lens.
{
  // B looks past the board barns, which stood there by June 1878.
  const spot = {x:-374,y:-125,z:world.height(-374,-125)};
  const surfaces = [...baseScene.children,...campus.children].map(m=>m.geometry);
  for (const q of photos) q.when = map.cameras[q.letter];
  const results = photosAtSpot(photos,spot,surfaces);
  assert.equal(results.length,11);
  assert(results.some(m=>m.photo.letter==="B" && !m.obscured));
  assert(results.some(m=>m.photo.letter==="AY"));
  assert(results.some(m=>m.obscured));
  assert.equal(new Set(results.map(m=>m.index)).size,results.length);
  for(const [i,m] of results.entries()) {
    assert.equal(m.photo,photos[m.index]);
    assert(fs.existsSync("dist/survey/thumb/"+m.photo.letter+".jpg"));
    if(i) {
      const prev=results[i-1];
      assert(prev.obscured===m.obscured ? prev.detail>=m.detail : m.obscured);
    }
  }
  const camera = new t.PerspectiveCamera();
  for (const q of photos) {
    const crop = {left:0,top:0,scale:1}, w=1000, h=w/q.aspect;
    photoLens(camera,{...q,crop},{x:0,y:0,width:w,screenW:w,screenH:h});
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const p=toWorld([spot.x,spot.y,spot.z]).project(camera);
    const match=results.find(m=>m.photo===q);
    assert.equal(!!match,Math.abs(p.x)<=1 && Math.abs(p.y)<=1 && p.z<1,q.letter);
    if(match) assert(Math.hypot(match.uv[0]-(1+p.x)/2,match.uv[1]-(1-p.y)/2)<1e-6);
  }
  const q = {cam:[0,0,1.67],axes:[[1,0,0],[0,0,1],[0,1,0]],fov:90,aspect:2};
  const target={x:0,y:10,z:0};
  assert.equal(frameSpot(q,{x:0,y:-10,z:0}),null);
  assert.equal(frameSpot(q,{x:10.01,y:10,z:0}),null);
  assert.equal(frameSpot(q,{x:0,y:10,z:6.68}),null);
  assert.deepEqual(photosAtSpot([],target,[]),[]);
  const wall=new t.BoxGeometry(3,4,1).translate(0,1,-5);
  wall.setAttribute("ink",new t.Uint8BufferAttribute(new Uint8Array(wall.attributes.position.count),1));
  assert(sightlineBlocked([wall],q,target));
  wall.setDrawRange(0,0);
  assert(!sightlineBlocked([wall],q,target));
  wall.setDrawRange(0,Infinity);
  wall.translate(5,0,0);
  assert(!sightlineBlocked([wall],q,target));
  console.log("Verified spot search, projected pins, obstruction grouping and geometry updates");
}
// The same four image rays must hit the corners of the floating scan and
// all measured features must still align inside a full-window projection.
for(const q of photos){
  const {apex,rays}=frustum(q);
  const camera=new t.PerspectiveCamera();
  for(const [screenW,screenH,sidebar] of [[1280,800,0],[390,844,0],[1440,900,340]]){
    const width=Math.min(screenW*.94-sidebar,(screenH-190)*q.aspect);
    const box={screenW,screenH,width,x:(screenW-sidebar-width)/2,y:(screenH-width/q.aspect)/2};
    for(const crop of [{left:0,top:0,scale:1},{left:.12,top:.31,scale:3}]){
      photoLens(camera,{...q,crop},box);
      camera.updateMatrixWorld();
      function verify(p,u,v){
        const ndc=p.project(camera);
        const x=(ndc.x+1)*screenW/2,y=(1-ndc.y)*screenH/2;
        assert(Math.abs(x-box.x-(u-crop.left)*width*crop.scale)<.001,q.letter+' scan X');
        assert(Math.abs(y-box.y-(v-crop.top)*width*crop.scale/q.aspect)<.001,q.letter+' scan Y');
      }
      rays.forEach((ray,i)=>verify(apex.clone().addScaledVector(ray,8),+[1,2].includes(i),+(i>=2)));
      for(const p of q.marks)verify(toWorld(p.xyz),...p.fit);
    }
  }
}
// The outline of a building on a scan that lists it.
{
  const eye = {letter:"test",cam:[0,0,0],axes:[[1,0,0],[0,0,1],[0,1,0]],fov:90,aspect:2};
  const wall = (l,r,b,t) => [[l,10,b,r,10,b,r,10,t],[l,10,b,r,10,t,l,10,t]];
  const near = (a,b) => assert(a.length===b.length && a.every((v,i)=>Math.abs(v-b[i])<.003),a+" is not "+b);
  // Two walls that touch make one outline, wound either way and without an opening.
  const pair = silhouette(eye,[...wall(-4,0,-1,2),...wall(4,0,-1,2)]);
  near(pair.box,[.3,.3,.7,.6]);
  assert.equal(pair.lines.length,1);
  assert.equal(pair.lines[0].length,4);
  for (const [u,v] of pair.lines[0]) near([Math.abs(u-.5),Math.abs(v-.45)],[.2,.15]);
  const frame = silhouette(eye,[...wall(-4,-3,-1,2),...wall(3,4,-1,2),...wall(-4,4,1.5,2),...wall(-4,4,-1,-.5)]);
  assert.equal(frame.lines.length,1);
  near([Math.max(...silhouette(eye,wall(6,40,-1,1)).lines[0].map(p=>p[0]))],[1.02]);
  assert.equal(silhouette(eye,wall(12,14,-1,1)),null);
  assert.equal(silhouette(eye,wall(-1,1,-1,1).map(f=>f.map((v,i)=>i%3===1?-v:v))),null);

  const meshes = [...baseScene.children.filter(m=>m.geometry.attributes.ink),campus.getObjectByName("college")];
  const tracer = outlines(()=>meshes,()=>map.inventory,world.height);
  const photo = letter => photos.find(q=>q.letter===letter);
  const lookup = id => map.inventory.find(s=>s.id===id);
  for (const [id,letter] of Object.entries({S831:"AY",S000:"AB",S001:"F",S002:"F",S010:"F",S141:"P",S370:"V",S485:"S"})) {
    const site = lookup(id), q = photo(letter);
    const {points,references} = evidence(site);
    assert(references.some(r=>r.photo===q) || points.some(p=>p.views.some(v=>v.photo===q)),id+" is not listed in "+letter);
    const {lines,box:[l,top,r,b]} = tracer.trace(site,q);
    assert(lines.length>0 && lines.length<4,id+" falls apart in "+letter);
    // The surveyed corners of the building lie on or in its outline.
    for (const {feature,views} of points)
      for (const {mark} of views.filter(v=>v.photo===q && v.mark.modeled)) {
        const [u,v] = mark.fit, slack = .1*Math.max(r-l,b-top);
        assert(u>l-slack && u<r+slack && v>top-slack && v<b+slack,id+" leaves out "+feature+" in "+letter);
      }
  }
  // The roof search leads of the valley include photographs that miss the roof.
  assert.equal(tracer.trace(lookup("S288"),photo("V")),null);
  // Nothing is drawn below the ground, and the neighbour keeps its own half.
  const inside = (id,ground) => buildingFaces(lookup(id),map.inventory,meshes,ground);
  for (const f of inside("S010",world.height))
    for (let i=0;i<9;i+=3) assert(f[i+2]>=(world.height(f[i],f[i+1])??-Infinity)-1e-6);
  const south = new Set(inside("S010").map(String));
  assert(south.size && !inside("S009").some(f=>south.has(String(f))));
  console.log("Verified building outlines on the photographs that show them.");
}
console.log('Verified all '+photos.length+' camera funnels and cropped photographic overlays on desktop and mobile.');

assert.equal(photos.map((p) => p.letter).join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZAAABACADAEAFAGAHAIAJAKALAMANAOAPAQARASATAUAVAWAXAYAZBABB");
// The road should sit about one floor above the wharf. Check the
// actual rendered terrain against the runtime collision surface.
for (const q of photos.filter((q) => ["C", "E"].includes(q.letter))) {
  const [x, y, z] = q.cam;
  const above = z - world.height(x, y);
  assert(above > 1.35 && above < 1.65, "Street camera height " + above);
  console.log(q.title, above.toFixed(2), "m above street");
}
const ray = new t.Raycaster();
function onSurface(x, y) {
  ray.set(new t.Vector3(x, world.height(x, y) + 3, -y), new t.Vector3(0, -1, 0));
  const near = ray
    .intersectObjects(baseScene.children)
    .some((hit) => Math.abs(hit.point.y - world.height(x, y)) < 0.025);
  assert(near, "No geometry underfoot at " + x + "," + y);
}
// James lies in the cutting that J shows, below the lots on both sides.
{
  for (const [x, y, z, off] of [[-222, -600, -43.9, .4], [-161, -604, -36.4, .8], [-124, -599, -33.9, .8], [-24, -600, -20.5, .5]])
    assert(Math.abs(world.height(x, y) - z) < off, "James at x " + x);
  for (const [x, y, z] of [[-94, -584, -26.7], [-60, -584, -21.9], [-160, -615, -34.3]])
    assert(Math.abs(world.height(x, y) - z) < 0.8, "Lot beside James at x " + x);
  for (let x = -250; x < 20; x += 5)
    assert(world.height(x + 5, -600) > world.height(x, -600) - 0.3, "James falls at x " + x);
}
// Third passes the heights printed in 1888 as far as Seneca, then the walk seen in V and X. The
// Horton house keeps its eaves and stands on the foot seen in V and U.
{
  for (const [y, z] of [[-136, -17.5], [-38, -16.9], [53, -16.6], [186, -17.5]])
    assert(Math.abs(world.height(-115, y) - z) < 0.35, "Third at y " + y);
  for (let y = -30; y < 180; y += 10)
    assert(world.height(-115, y + 10) < world.height(-115, y) + 0.3, "A rise on Third at y " + y);
  for (const [x, y, z] of [[-94.8, 36.9, -15.7], [-131.7, 97.6, -17.5], [-134, 20, -18.7], [-90, -16, -12.2]])
    assert(Math.abs(world.height(x, y) - z) < 0.7, "Foot at " + [x, y]);
  for (const x of [-143, -120, -109, -99, -90, -80, -73])
    for (const y of [-90, -70.5, -40.5, 12.5, 40.5, 57]) {
      ray.set(new t.Vector3(x, world.height(x, y) + 3, -y), new t.Vector3(0, -1, 0));
      const near = ray.intersectObject(campus.getObjectByName("land"))
        .some((hit) => Math.abs(hit.point.y - world.height(x, y) + 0.05) < 0.17);
      assert(near, "Campus ground at " + [x, y]);
    }
}
// The old fill and boardwalk must be absent even when looking down.
for(const [x,y] of [[-321,-292],[-323,-268],[-321,-305]]) {
  ray.set(new t.Vector3(x,-41,-y),new t.Vector3(0,-1,0));
  assert(!ray.intersectObjects(baseScene.children).some(hit=>hit.point.y>-54.5));
}
for(const [a,b,v] of map.arthur.treads) onSurface(map.arthur.origin[0]+(a+b)/2,map.arthur.origin[1]+v);
for(const [a,b] of map.dennyhome.treads) onSurface(map.dennyhome.origin[0]+(a+b)/2,map.dennyhome.origin[1]);
for(const [a,b,c,d] of map.hallDeck) onSurface((a+c)/2,(b+d)/2);
for(const [a,b,c,d] of map.baxterDeck) onSurface((a+c)/2,(b+d)/2);
onSurface(-315,-240);
// Cross both ramps, the inside trestle and the working aprons. The south board barn stands
// where AY and W cross, and leaves a strip of the apron along its west side.
{
  const walk = [[-325,-37.25],[-345,-37.25],[-367,-36],[-370,-21],[-387,-21],
    [-370,-21],[-383.7,-34],[-383.7,-63],[-373.6,-66],[-373.6,-113],[-373.6,-135],[-373.6,-203],[-375.35,-205.5],[-375.35,-217.5],[-373.6,-218],[-375.35,-217.5],[-375.35,-205.5],[-373.6,-203],[-373.6,-135],
    [-404,-135],[-440,-135],[-404,-135],[-404,-113],[-404,-73],[-373.6,-73],[-364,-75],[-342,-75],[-325,-75]];
  for(const p of walk) onSurface(...p);
  for(const t of [world,extend({},map,LAVA)]) {
    for(let i=1;i<walk.length;i++)
      assert(t.clear(...walk[i-1],...walk[i]) && t.clear(...walk[i],...walk[i-1]), "Pier route "+walk[i]);
    for (const p of [[-390,-37],[-391,-51],[-355.5,-51],[-421,-100],[-425,-105]])
      assert(!t.valid(...p),"Open water at "+p);
    const wharves = map.inventory.filter(s=>s.district==="Seneca wharves");
    assert.equal(wharves.length,4);
    for (const site of wharves)
      for(const [x,y] of site.parts) assert(!t.valid(x,y),site.id);
  }
  console.log("Seneca wharves, slip and two approaches verified");
}
// The beach and the narrow board return are walkable in both timelines.
// Check against decoded triangles so a misordered deck bounds array can't
// turn the whole hillside into a level platform.
{
  const [x,y,,,,,,via]=residences.get("strand");
  assert.deepEqual(via.slice(4,4+map.strand.path.length),map.strand.path);
  const route = [[-310.75,141.2], ...via.slice(3), [x,y], [-391,110], [-375,97],
    [-374,79],[-377,79.15],[-391,79.15],[-393,79.57],[-408,79.88],[-408,85.8],[-399,86]];
  for(const xy of route.slice(1)) onSurface(...xy);
  for(const ground of [world,extend({},map,LAVA)]) {
    for(let j=1;j<route.length;j++) {
      const a=route[j-1],b=route[j];
      assert(ground.clear(...a,...b) && ground.clear(...b,...a), "Beach access at "+b);
    }
    for (const id of ["S442","S443","S444","S445","S446"]) {
      const site=map.inventory.find(s=>s.id===id);
      assert.deepEqual(site.views,["AY","AC"]);
      assert(!ground.valid(...site.parts[0].slice(0,2)),id);
    }
    assert(ground.height(-325,154)-ground.height(x,y)>20);
    assert(ground.height(-326,80)>-40);
    assert(!ground.valid(-420,83) && !ground.valid(-440,145));
    assert(ground.valid(-407.8,82));
  }
  console.log("Front Street bluff, beach, landing and five shore estimates checked");
}
// Check the entire Cherry branch in both directions, including the exact
// endpoints and the three cross streets.
for (const [name, [x, y, , , join, , , via = []]] of residences) {
  const line = [point(join, denny), ...via, [x, y]];
  for (let i = 1; i < line.length; i++)
    assert(
      world.valid(...line[i]) &&
        world.clear(...line[i - 1], ...line[i]) &&
        world.clear(...line[i], ...line[i - 1]),
      "No way on foot to " + name + " via " + line[i],
    );
}
for (const x of map.north.gates)
  assert(world.clear(x, 186, x, 195.09), "Blocked gate on Union at " + x);
console.log(map.north.count, "Union Street buildings, both gates and yard access checked");
// Every named start in the page, register and notes must resolve, stand on
// open ground and have clear legs both ways along its way there on foot.
{
  const named = new Set([
    ...placeNames.map((row) => [, row[0]]),
    ...["README.md", ...fs.readdirSync("docs",{recursive:true}).filter(f=>f.endsWith(".md")).map(f=>"docs/"+f)]
      .flatMap(f => [...fs.readFileSync(f,"utf8").matchAll(/[?&]place=(\w+)/g)]),
  ].map(m => m[1]));
  for (const site of [...map.inventory, ...map.place.millPhases.early, ...Object.values(fitSites)])
    if (site.walk) named.add(site.walk);
  for (const key of named.add("mill").add("logslip")) {
    const place = findPlace(key, map);
    assert(place, "Unknown place " + key);
    if (place.photo) assert(photos.some(q => q.letter===place.photo), "Unknown photo for " + key);
    const { at, look, way } = place;
    assert(world.valid(...at) && look.length===2 && look.every(Number.isFinite), "Bad view of " + key);
    for (let i=1; i<way.length; i++)
      assert(world.clear(...way[i-1],...way[i]) && world.clear(...way[i],...way[i-1]),
        "No way on foot to " + key + " leg " + i);
  }
  for (const { name, at } of landmarks) assert(world.valid(...at), "No footing at " + name);
  assert.equal(landmarks.length, 8);
  assert.equal(findPlace("constructor", map), undefined);
  console.log("Resolved", named.size, "named starts with clear ways there");
}
// Uphill entrances should stand clear of the ground after interpolation
// across the same terrain triangles the walker uses.
for (const [x, y, sill] of [
  [-129.57, 488.74, 0.174],
  [-136, 486.3, 0.174],
  [-196, 488, 2.24],
  [-189.25, 514.08, 5.785],
]) {
  assert(world.height(x, y) < sill - 0.1, "Buried door near " + x + "," + y);
}
const roadMap = JSON.parse(fs.readFileSync("public/survey/streets.json")).roads;
const feet = 0.3048;
for (const { name, axis, halfWidth, edges } of roadMap) {
  assert(Math.abs(halfWidth - 33 * feet) < 1e-8);
  for (let k = 1; k < axis.length; k++) {
    const [x, y] = axis[k - 1],
      [u, v] = axis[k];
    const d = (a, b) => ((a - x) * (y - v) + (b - y) * (u - x)) / Math.hypot(u - x, v - y);
    for (let side = 0; side < 2; side++)
      for (const j of [k - 1, k]) {
        assert(
          Math.abs(d(...edges[side][j]) - (side ? 1 : -1) * 33 * feet) < 0.0001,
          "Street width " + name,
        );
      }
  }
}
for (const [name, side, x, y, u, v] of map.fences) {
  const line = roadMap.find((r) => r.name === name).edges[side === 1 ? 1 : 0];
  for (const [a, b] of [
    [x, y],
    [u, v],
  ])
    assert(
      line.slice(1).some(([p, q], i) => {
        const [r, t] = line[i];
        return (
          Math.abs(Math.hypot(p - a, q - b) + Math.hypot(r - a, t - b) - Math.hypot(p - r, q - t)) <
          0.0001
        );
      }),
      "Fence alignment " + name + " " + [x, y, u, v],
    );
}
const planks = boardwalkPath(map);
for (const reverse of [false, true]) {
  const length = planks.at(-1)[2];
  let prev = point(reverse ? length : 0, planks);
  for (let i = 0; i <= Math.ceil(length * 10); i++) {
    const s = Math.min(i / 10, length),
      at = point(reverse ? length - s : s, planks);
    assert(world.clear(...prev, ...at), "Pike boardwalk blocked at " + at);
    prev = at;
  }
}
for (const [x, y, u, v] of map.walks) {
  if (Math.hypot(u - x, v - y) > 15)
    assert(world.clear(x, y, u, v), "Sidewalk blocked " + [x, y, u, v]);
}
console.log(
  roadMap.length,
  "rights-of-way at 66 feet,",
  map.fences.length,
  "frontage sections and",
  planks.at(-1)[2].toFixed(1),
  "metres of boardwalk both ways",
);
const hillLength = denny.at(-1)[2];
for (const reverse of [false, true]) {
  let prev = point(reverse ? hillLength : 0, denny);
  for (let j = 0; j <= Math.ceil(hillLength * 10); j++) {
    let s = Math.min(hillLength, j / 10),
      p = point(reverse ? hillLength - s : s, denny);
    assert(world.clear(...prev, ...p), "Denny Hill blocked near " + p);
    if (j % 170 === 0 && p[1] > 60) onSurface(...p);
    prev = p;
  }
}
console.log(
  "Denny Hill checked both ways",
  hillLength,
  denny.map(([x, y]) => world.height(x, y).toFixed(2)),
);
const reach = cherry.at(-1)[2];
assert(Math.abs(reach - 294.345) < 0.01);
assert(path.some(([x, y]) => Math.hypot(x - cherry[0][0], y - cherry[0][1]) < 0.01));
for (const reverse of [false, true]) {
  let prev = point(reverse ? reach : 0, cherry);
  for (let j = 0; j <= Math.ceil(reach * 10); j++) {
    const s = Math.min(reach, j / 10),
      p = point(reverse ? reach - s : s, cherry);
    assert(world.clear(...prev, ...p), "Cherry blocked near " + p);
    if (j % 73 === 0 || s === reach) onSurface(...p);
    prev = p;
  }
}
const heights = cherry.map(([x, y]) => world.height(x, y));
// Fourth has the 125 ft printed in 1888, which the feet of the houses beside it in S confirm.
assert(heights.every((h, i) => Math.abs(h - [-48.93, -43, -31.9, -16.9][i]) < 0.45));
console.log(
  "Verified Cherry Street in both directions",
  heights.map((h) => h.toFixed(2)),
);
// Both Cherry views measure the same five modeled controls. They stay at the
// same XYZ positions as the corresponding panorama features.
for (const i of [175, 211, 224, 266, 333]) {
  const marks = photos.slice(16, 18).map((q) => q.marks.find((m) => m.i === i));
  assert(marks.every((m) => m.modeled));
  assert.deepEqual(marks[0].xyz, marks[1].xyz);
}
const O = map.place.origin,
  C = Math.cos(map.place.angle),
  S = Math.sin(map.place.angle);
function uv(u, v) {
  return [O[0] + u * C - v * S, O[1] + u * S + v * C];
}
// Columbia and Cherry were graded. From one stretch of 12 m to the next the
// roadway may ease into another slope, but it has no steps, and both reach the
// heights printed at the crossings (Sanborn 1888 and 1893, feet).
{
  const line = (name) => JSON.parse(fs.readFileSync("public/survey/streets.json","utf8")).roads.find((r) => r.name === name).points;
  const middle = (points, x) => {
    const i = Math.max(1, points.findIndex((p) => p[0] >= x)), [a, b] = points[i-1], [c, d] = points[i];
    return [x, b + (d - b) * (x - a) / (c - a)];
  };
  for (const [name, west, steepest, crossings] of [
    ["Columbia", -292, .15, [[-121.1,86],[-23.8,130],[74,157]]],
    ["Cherry", -215, .16, [[-24.6,125],[72.4,172]]],
  ]) {
    const points = line(name), at = (x) => world.height(...middle(points, x));
    let grade;
    for (let x = west; x + 12 <= 72; x += 4) {
      const next = (at(x + 12) - at(x)) / 12;
      assert(next > -.01 && next < steepest, `${name} at ${x}: ${next}`);
      if (grade !== undefined) assert(Math.abs(next - grade) < .07, `Step on ${name} at ${x}`);
      grade = next;
    }
    for (const [x, feet] of crossings)
      assert(Math.abs(at(x) + 55 - feet * .3048) < .45, `${name} at ${x}: ${at(x) + 55}`);
  }
}
// The gulch, by the heights circled on the Sanborn sheet of 1888, with the
// trestle on Jefferson over it and water that runs down to Fourth.
{
  const { bridges, profile, course } = map.place.gulch;
  for (const [x, y, feet] of [[91,-627,80],[36,-683,60],[34,-692.3,100],[99.5,-577.5,130],[147,-581.5,140]])
    assert(Math.abs(world.height(x, y) + 55 - feet * .3048) < .9, `Gulch at ${[x, y]}: ${world.height(x, y) + 55}`);
  for (let i = 1; i < course.length; i++) assert(course[i][2] < course[i-1][2], "Upper creek runs uphill at " + course[i]);
  for (let i = 1; i < profile.length; i++) {
    const [x, y, z] = profile[i];
    assert(z <= profile[i-1][2], "Water runs uphill at " + [x, y]);
    if (Math.abs(y + 692.3) < 3.5) continue;
    assert(world.height(x, y) < z - .16 && world.height(x, y) > z - .7, "Dry bed in the gulch at " + [x, y]);
  }
  for (const [a, b, c, d, half] of bridges) {
    const run = Math.hypot(c - a, d - b), p = (c - a) / run, q = (d - b) / run;
    const on = (s, w) => [a + p * s - q * w, b + q * s + p * w];
    assert(world.clear(...on(-3, 0), ...on(run + 3, 0)) && world.clear(...on(run + 3, 0), ...on(-3, 0)), "Bridge at " + [a, b]);
    assert(world.height(...on(run / 2, 0)) > world.height(...on(run / 2, half + 1.5)) + .3, "No hollow under the bridge at " + [a, b]);
    onSurface(...on(run / 2, .1));
  }
  assert.equal(region({ x: 45, y: -668 }, world), "The Gulch");
  assert.equal(region({ x: -26, y: -692 }, world), "First Hill");
  console.log("Even grades on Columbia and Cherry, and the gulch from Eighth to Fourth, checked");
}
// Our Lady of Good Help. The same physical spire must be visible in
// all three in-app cameras, independently of the ground underneath it.
{
  const site = map.inventory.find(s=>s.id==="S306");
  const {points} = evidence(site);
  assert.deepEqual(points[0].views.map(v=>v.photo.letter).sort(), ["AU","U","V"]);
  const [x,y,length,width] = site.parts[0];
  assert.equal(length,18.288);
  assert.equal(width,9.144);
  assert(!world.valid(x,y));
  for (const {photo,mark} of points[0].views) {
    const aim = toWorld(mark.xyz);
    aim.y -= .22;
    const cam = toWorld(photo.cam);
    ray.set(cam,aim.clone().sub(cam).normalize());
    const hit = ray.intersectObjects(baseScene.children)[0];
    assert(hit && hit.point.distanceTo(aim)<.1,"Spire obscured in "+photo.letter);
    assert.equal(buildingAt(hit,map,false)?.id,site.id);
  }
  // Later Sanborn street corners constrain the broad slope. The church
  // floor stays independent of the estimated banks and stream channel.
  const level = (u,v) => world.height(...uv(u,v)) + 55;
  for (const [u,mill,wash] of [[198,34,14],[295,50,30],[390,80,40]]) {
    assert(Math.abs(level(u,0)-mill*.3048)<.12,"Mill corner at "+u);
    assert(Math.abs(level(u,-89)-wash*.3048)<.12,"Washington corner at "+u);
  }
  assert(level(305,-61.53)>level(295,-61.53)+2,"Entrance bank");
  assert(level(320,-67)>level(320,-78)+1.8,"South bank");
  assert(level(328,-62)>level(338,-62)+2.5,"Garden above the creek");
  assert(world.clear(...uv(295,0),...uv(295,-89)),"Walk downhill to Washington");
  assert(world.clear(...uv(295,-61.53),...uv(305.6,-61.53)),"West gate");
  assert(world.clear(...uv(329,-89),...uv(329,-51)),"Back garden");
  assert(world.clear(...uv(120,-89),...uv(357,-89)),"Washington Street crossing");
  assert(!world.valid(...uv(342,-78)),"Creek is open only at the crossing");
  for(const p of [[341,-89],[336,-74],[344,-50],[338,-80]])onSurface(...uv(...p));
  assert(world.height(...uv(341,-89))>world.height(...uv(341,-86)));
  // From the garden to the tidal outlet, check every metre of the
  // profile against the walkable ground and sample the actual water mesh.
  const {profile} = map.place.creek;
  let previous = Infinity;
  for(const [u,v,z] of profile){
    const [x,y] = uv(u,v);
    assert(z < previous, "Creek runs uphill at " + v);
    previous = z;
    if(Math.abs(v+89) <= 1.6) continue;
    if(Math.abs(v+189) <= 2.45){
      assert(world.height(x,y)>z+.5 && (Math.abs(v+189)>1.5 || world.valid(x,y)),"Main bridge deck");
      ray.set(new t.Vector3(x,z+.2,-y),new t.Vector3(0,-1,0));
      const hit=ray.intersectObjects(baseScene.children)[0];
      assert(hit && Math.abs(hit.point.y-z)<.03,"Water under Main");
      continue;
    }
    assert(world.height(x,y) < z-.10, "Dry bed at " + v);
    assert(!world.valid(x,y), "Walkable creek at " + v);
    if([-60,-115,-145,-185,-221].includes(v)){
      ray.set(new t.Vector3(x,z+2,-y),new t.Vector3(0,-1,0));
      const water = ray.intersectObjects(baseScene.children).find(hit=>{
        const {ink} = hit.object.geometry.attributes;
        return ink.getX(hit.face.a)===49 && ink.getW(hit.face.a)===100;
      });
      assert(water && Math.abs(water.point.y-z)<.03,"Water mesh at " + v);
    }
  }
  assert.equal(profile.find(p=>p[1]===-225)[2],-54.65);
  for(let v=-225;v>=-242;v--) assert(world.height(...uv(278,v))< -54.65,"Bar at "+v);
  console.log("S306 spire, gates, plank crossing and downhill channel to Gas Cove verified");
}
// Main continues from the lower town to the two-room school. Look
// for gaps in the two terrain joins, including the water under the planks.
{
  const at=(u,v)=>world.height(...uv(u,v));
  for(const line of map.place.creek.lanes){
    for(let i=1;i<line.length;i++){
      const [x,y]=line[i-1], [X,Y]=line[i];
      const a=uv(x,y), b=uv(X,Y);
      assert(world.clear(...a,...b) && world.clear(...b,...a),"Gas Cove lane "+line[i]);
      // Sample inside each segment. Test the two sides of the small
      // step at the quantized leading edge of the wharf separately.
      for(let k=0;k<10;k++)onSurface(...uv(x+(X-x)*k/10,y+(Y-y)*k/10));
    }
  }
  for(const [x,y] of [[150,-189],[164,-189],[302,-189],[369,-189],[390,-175],[411.5,-263.96],[411.5,-264.04]])onSurface(...uv(x,y));
  for(const [x,y,z] of [[390,-189,9.14],[390,-250,3.1],[411.5,-264,2.4],[545,-189,24.3]])
    assert(Math.abs(at(x,y)+55-z)<.26,"Gas Cove slope at "+[x,y]);
  for(let v=-190;v>=-250;v--)assert(at(390,v)<at(390,v+1),"Wharf road rises at "+v);
  assert(world.clear(...uv(321,-189),...uv(321,-234)),"Waterfront gate");
  const school=map.inventory.find(s=>s.id==="S050");
  const [peak]=evidence(school).points;
  assert.equal(peak.i,50);
  assert.deepEqual(peak.views.map(v=>v.photo.letter),["AS","AU"]);
  assert.deepEqual(evidence(school).references.map(v=>v.photo.letter),["AQ"]);
  assert(world.clear(...uv(554.85,-189),...uv(554.85,-217)), "South School gate");
  for (const [u,v] of [[547,-199.15],[542.5,-212],[561,-235.73],[579.08,-221],[504,-214]]) {
    assert(!world.valid(...uv(u,v)), "Schoolyard fence at "+[u,v]);
  }
  for(const site of map.inventory.filter(s=>/^S(050|45[1-4])$/.test(s.id))){
    for(const [x,y] of site.parts)assert(!world.valid(x,y),site.id+" wall");
  }
  assert.equal(evidence(map.inventory.find(s=>s.id==="S454")).references.length,0);
  console.log("Upper Main, creek bridge, waterfront gate and South School checked");
}
// The gas works are an estimate. Test the visible roof group and the
// walk out to the berth without treating these rays as optical controls.
{
  const site=map.inventory.find(s=>s.id==="S450");
  assert.equal(site.stage,"estimate");
  assert.equal(site.parts.length,5);
  assert.deepEqual(evidence(site).references.map(v=>v.guide),["gasworks","gasworks"]);
  for(const [x,y] of site.parts) assert(!world.valid(x,y));
  const pier=[[411.5,-262],[411.5,-288.5],[441,-288.5],[441,-309.7],[457.3,-309.7],[457.3,-332],[433,-332]];
  for(let i=1;i<pier.length;i++){
    const a=uv(...pier[i-1]),b=uv(...pier[i]);
    assert(world.clear(...a,...b)&&world.clear(...b,...a),"Wharf access at "+pier[i]);
    onSurface(...b);
  }
  assert(!world.valid(...uv(437,-320)),"Water between the piers");
  for(const [letter,w,targets] of [["AS",2000,[[1040,465],[1086,452],[1156,477],
                  [679,327,"S050"],[249,324,"S451"],[437,350,"S452"],[739,476,"S453"],[795,494,"S453"]]],
                                  ["AU",1500,[[982,430],[997,430],[1302,383,"S050"]]]]){
    const q=photos.find(p=>p.letter===letter);
    for(const [x,y,expected=site.id] of targets){
      const dir=new t.Vector3();
      const screen=[x-w/2,w/2/q.aspect-y,w/2/Math.tan(q.fov*Math.PI/360)];
      q.axes.forEach((axis,i)=>dir.addScaledVector(toWorld(axis),screen[i]));
      ray.set(toWorld(q.cam),dir.normalize());
      const hit=ray.intersectObjects(baseScene.children)[0];
      assert.equal(buildingAt(hit,map,false)?.id,expected,letter+" at "+[x,y]);
    }
  }
  console.log("Gas Cove landing, coal berth and two camera views verified");
}
// Walk up Mill, then check the sightline through the baked scene from K.
// This is a single-view estimate. Keep the pixel checks out of the shared solve.
{
  const site = map.inventory.find(q => q.id === "S449");
  assert.equal(site.stage, "estimate");
  assert.equal(site.parts.length, 2);
  for (const [x,y] of site.parts) assert(!world.valid(x,y));
  assert(world.clear(...uv(182,0), ...uv(514,0)));
  assert(world.clear(...uv(514,0), ...uv(552.5,-4.5)));
  const k = photos.find(p => p.letter === "K");
  for (const [x,y] of [[343,685],[343,698],[333,695]]) {
    const dir = new t.Vector3();
    const screen = [x-600,496.5-y,600/Math.tan(k.fov*Math.PI/360)];
    k.axes.forEach((a,i) => dir.addScaledVector(toWorld(a),screen[i]));
    ray.set(toWorld(k.cam),dir.normalize());
    const hit = ray.intersectObjects(baseScene.children)[0];
    assert.equal(buildingAt(hit,map,false)?.id, site.id, "K at "+[x,y]);
  }
}
// Test the route, continuous walkable veranda and all three footprints.
// The far landscape is the ground east of the walk. Slopes left in the town's
// mesh would bury the houses there.
{
  const {position,ink}=baseScene.getObjectByName("base").geometry.attributes;
  let ground=0;
  for(let i=0;i<ink.count;i++)
    if(ink.getX(i)%64===41 && position.getX(i)>160 && -position.getZ(i)>-860 && -position.getZ(i)<700)ground++;
  assert.equal(ground,0,"Ground of the town's mesh east of the walk");
}
{
 const site=map.inventory.find(q=>q.id==="S406");
 assert.equal(site.parts.length,3);
 // Check the actual gable triangle and the centre of the brick chimney cap.
 // Allow for the position quantization of the town's base mesh.
 const [gx,gy,gz]=controls.get("YEYKJTR7M5G4W").xyz;
 const [cx,cy,cz]=controls.get("VHKFBZJIILQPA").xyz;
 let gable=Infinity, cap=[];
 for (const mesh of baseScene.children) {
   const {position,ink}=mesh.geometry.attributes;
   for(let i=0;i<ink.count;i++){
     const x=position.getX(i), y=-position.getZ(i), z=position.getY(i);
     if(x>gx+5)continue;
     const m=ink.getX(i)%64;
     if(m===1)gable=Math.min(gable,Math.hypot(x-gx,y-gy,z-gz));
     if(m===17 && Math.abs(z-cz)<.02 && Math.hypot(x-cx,y-cy)<.42)cap.push([x,y]);
   }
 }
 assert(gable<.025,"Felker gable moved away from the west peak");
 assert(cap.length>=4);
 for(const [axis,coord] of [cx,cy].entries()){
   const values=cap.map(p=>p[axis]);
   assert(Math.abs((Math.min(...values)+Math.max(...values))/2-coord)<.02,"Shed chimney moved");
 }
 for(const [x,y] of site.parts)assert(!world.valid(x,y));
 const legs=[[0,0,0,-279],[0,-279,-33.6,-277.2],[0,-279,-61.3,-283.6],[-61.3,-283.6,-61.3,-296.7],
   [0,-279,-44,-279],[-44,-279,-44,-291.42],[-44,-291.42,-49.46,-291.42],
   [-49.46,-291.42,-49.46,-299.1],[-44,-291.42,-38.7,-291.42]];
 for(const [x,y,u,v] of legs){
  const a=uv(x,y), b=uv(u,v);
  assert(world.clear(...a,...b)&&world.clear(...b,...a),"Blocked at Felker House "+[x,y,u,v]);
  onSurface(...b);
 }
 const [u,v,h]=map.place.peninsula.peak;
 assert(Math.abs(world.height(...uv(-44,-291.42))-(h-8.41))<.01);
 assert(!world.valid(...uv(-49.9,-295)) || world.height(...uv(-49.9,-295))>h-8.42);
 assert(!world.valid(...uv(-110,-300)));
 console.log("Checked Felker House, Jackson Street, veranda and beach");
}
// All peninsula branches must work on foot.
for(const [key,[end,letter,via]] of Object.entries(pointTrips)){
 const line=[[0,0],...via,end].map(p=>onPoint(map.place,p));
 assert(photos.some(q=>q.letter===letter));
 for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i];
   assert(world.clear(...a,...b)&&world.clear(...b,...a),"Peninsula blocked at "+key+" leg "+i);
 }
 onSurface(...line.at(-1));
}
for(const id of ["S432","S433"]){
 const site=map.inventory.find(s=>s.id===id);
 assert(site && site.stage==="estimate");
 for (const [x,y] of site.parts)assert(!world.valid(x,y),"Plummer house collision");
}
assert(world.clear(...uv(98,-279),...uv(98,-216)));
assert(world.clear(...uv(98,-257),...uv(110,-257)));
// AS has no store S410, so it is later than October 1880. The depot S419, the
// engine house S420, the cabin S421, the office S422 and the barn S1920 are not
// on the print. None stands in the walk of 1878. The depot was built over water,
// and the two stores of the print stand on the ground of S410, so that ground is
// closed all the same. The others leave open deck or ground.
const yardSites=map.inventory.filter(s=>/^S4(0[7-9]|1[0-9]|2[0-3])$/.test(s.id));
assert.equal(yardSites.length,16);
for(const site of yardSites){
 for(const [x,y] of site.parts)assert.equal(world.valid(x,y),["S420","S421","S422"].includes(site.id),site.id+" collision");
}
for(const id of ["S1921","S1699","S2140","S2141","S2142"]){
 const site=map.inventory.find(s=>s.id===id);
 for(const [x,y] of site.parts)assert(!world.valid(x,y),id+" collision");
}
// A plank street, the pier by the pool and both decks of the coal wharf.
for(const [u,v,z] of [[93,-345,-51.22],[20,-358,-51.16],[-138,-338.6,-51.16],[-157,-341,-47.4],[-300,-291.8,-51.16]])
 assert(Math.abs(world.height(...uv(u,v))-z)<.06,"Yard deck "+[u,v,world.height(...uv(u,v))]);
assert(!world.valid(...uv(20,-366)),"The pool is open water");
assert(world.height(...uv(-48,-293))-world.height(...uv(-67,-300))>3.5);
assert(!world.valid(...uv(-93,-305)));
assert(!world.valid(...uv(32.5,-373.7)));
console.log("All peninsula and South Second starts on rendered ground. All return legs clear both ways.");
// Commercial views are not an eye-height calibration set. O is a
// snow view, AO has a locked camera height and M and N may span grades.
{
  const [u,v,z]=map.place.bankStep;
  const marks=photos.flatMap(q=>q.marks.filter(m=>m.i===82));
  assert(Math.abs(z+55-10.6*.3048)<1e-6);
  assert.deepEqual(photos.filter(q=>q.marks.some(m=>m.i===82)).map(q=>q.letter),["M","AO"]);
  for (const m of marks) assert(Math.hypot(...m.xyz.map((c,i)=>c-[...uv(u,v),z][i]))<1e-5);
  const landing=uv(u+.8,v-.85), walk=uv(-9.7,v-.85);
  assert(world.valid(...landing) && world.clear(...walk,...landing) && world.clear(...landing,...walk));
  assert(Math.abs(world.height(...landing)-z)<1e-5);
  assert(Math.abs(world.height(...walk)-z+.18)<1e-5);
  assert(map.place.bankWalkAO < world.height(...walk)-.7);
  onSurface(...landing);
  onSurface(...walk);
  const surfaces=new Map();
  for(const mesh of baseScene.children){
    const {position,ink}=mesh.geometry.attributes;
    for(let i=0;i<position.count;i++){
      const k=ink.getX(i);
      if(k===56||k===59)surfaces.set(k,Math.max(surfaces.get(k)??-Infinity,position.getY(i)));
    }
  }
  assert(Math.abs(surfaces.get(56)-world.height(...walk))<.01);
  assert(Math.abs(surfaces.get(59)-map.place.bankWalkAO)<.01);
  console.log("Bank benchmark, landing and distinct M and AO board levels checked");
}
// Check the full run of each Commercial sidewalk and access by stairs.
for (const [lane,north,south] of [[7.7,12,90],[-9.68,12,87],[7.7,103.2,176],[-9.8,103.2,175],[7.7,196.3,212]]) {
  const a=uv(lane,-north), b=uv(lane,-south);
  assert(world.clear(...a,...b) && world.clear(...b,...a), "Blocked Commercial walk "+[lane,north]);
  for(let s=north;s<south;s+=9) onSurface(...uv(lane,-s));
}
for (const [lane,stops] of [[-9.7,[22,40.4,60.7,76.2,85.6,105,123,143,161,174]],[7.7,[22.3,40,59.34,72.9,83.5,104.6,119,139,158,174,199]]]) {
  for(const s of stops) {
    const a=uv(0,-s), b=uv(lane,-s);
    assert(world.clear(...a,...b) && world.clear(...b,...a),"Blocked steps "+[lane,s]);
  }
}
for(const [l,r,s,e,z,k] of map.place.commercialWalks) {
  if(r-l>.33) continue;
  const q=uv((l+r)*.5,-(s+e)*.5);
  assert(Math.abs(world.height(...q)-z)<.001);
  onSurface(...q);
}
console.log("Checked Commercial Street walks and 21 flights of steps");
// Check both shop approaches and the full length of the new walks.
for (const [u, v] of [[58.5,5.6],[50,2.8],[39,3.9],[28,8]]) {
  assert(world.clear(...uv(0,0),...uv(u,v)), "Cannot resume from Mill Street");
  assert(world.clear(...uv(u,v),...uv(0,0)));
}
for (const [a,b,c,d,z] of map.place.millWalks) {
  const p=uv((a+b)/2,(c+d)/2);
  assert(Math.abs(world.height(...p)-z)<.015);
  assert(world.valid(...p));
  onSurface(...p);
}
for (const [a,b,v] of [[47.7,86.19,-9.2],[10.2,47.72,-9.47],[14.2,22.4,-9.83],[30.7,40.1,-9.74]]) {
  assert(world.clear(...uv(a,v),...uv(b,v)), "Mill sidewalk blocked");
  assert(world.clear(...uv(b,v),...uv(a,v)));
  assert(world.clear(...uv((a+b)/2,0),...uv((a+b)/2,v)));
}
for (const u of [40.67,37.42,34.72,31.49,28.5]) assert(!world.valid(...uv(u,-8.59)), "Missing awning support");
for (const u of [12,21,27,29,36,39]) {
  onSurface(...uv(u,-9.47));
  assert(world.clear(...uv(u,0),...uv(u,-9.47)), "Cannot step up at "+u);
}
onSurface(...uv(56,-8.5));
console.log("Mill Street storefronts, sidewalks and return paths checked");
// S384. Check the high plank walk, grade transitions and road in the
// decoded base scene, including both triangles on the sloping shoulder.
const [sfWall, sfEdge, sfSouth, sfNorth, sfZ] = map.place.hotelWalk;
const mid = (sfSouth + sfNorth) / 2;
assert(Math.abs(sfZ + 49.04) < .01);
// Count actual sash sills on the front wall. Quantization can shift a
// vertex by centimetres, so group sills within half a metre.
const sills = new Set();
for (const mesh of baseScene.children) {
  const {position: p, ink} = mesh.geometry.attributes;
  for (let i = 0; i < p.count; i++) {
    if (![46, 47].includes(ink.getX(i)) || ink.getZ(i) !== 0) continue;
    const [u, v] = world.local(p.getX(i), -p.getZ(i));
    if (Math.abs(u - sfWall - .146) < .04 && Math.abs(v - mid) < 5.5 && p.getY(i) > sfZ)
      sills.add(Math.round((p.getY(i) - sfZ) * 2));
  }
}
assert.equal(sills.size, 2, "San Francisco Hotel must have two storeys");
for (const v of [-229, -220, mid, -193, -180])
  for (const u of [-9.9, -8.4, -6, -4, 0, 11]) onSurface(...uv(u, v));
assert(world.clear(...uv(0, 0), ...uv(5.5, -219)), "Hotel detour blocked");
assert(world.clear(...uv(5.5, -219), ...uv(0, mid)), "Hotel road blocked");
assert(world.clear(...uv(0, mid), ...uv(sfWall + .88, mid)), "Hotel entrance blocked");
assert(world.clear(...uv(sfWall + .88, sfSouth - 2), ...uv(sfWall + .88, sfNorth + 2)), "Hotel walk blocked");
assert(!world.valid(...uv(sfEdge - .12, sfSouth)), "Gallery post missing");
assert(!world.valid(...uv(sfWall - .5, mid)), "Hotel wall missing");
console.log("Checked the San Francisco Hotel boardwalk, bank and cartway");
// Check the actual street wall, not just the positions of the two roof points.
const hotel = map.place.buildings.find(([name]) => name === "Occidental Hotel");
const wing = map.place.buildings.find(([name]) => name === "Occidental south wing");
const [, hx, hy, hw, hd, hr] = hotel;
const wallAngle = ((hr - map.place.angle) * 180) / Math.PI;
assert(Math.abs(wallAngle + 55.27) < .5, "Occidental must face across Pioneer Place");
const hotelXY = (along, depth) => [
  hx + along * Math.cos(hr) - (depth - hd / 2) * Math.sin(hr),
  hy + along * Math.sin(hr) + (depth - hd / 2) * Math.cos(hr),
];
const atControl = (id, point) => {
  const [x, y] = measurements.find((m) => m.i === id).xyz;
  assert(Math.hypot(x - point[0], y - point[1]) < 0.02, "Off hotel control " + id);
};
// The gable controls are at the projecting verges, outside the walls.
assert(hd > 30 && hd < 32 && hw > 8.3 && hw < 8.8);
atControl(263, hotelXY(0, -.64));
assert.equal(wing[5], hr);
const southEnd = hw / 2 + wing[3];
atControl(284, hotelXY(southEnd+.53, wing[4] / 2));
const gallery = map.place.boxes.find(([x,y,w,d,r])=>w>20 && w<22 && d<2.3 && Math.abs(r-hr)<.001);
assert(gallery);
atControl(283,[gallery[0]+(gallery[2]*Math.cos(hr)+gallery[3]*Math.sin(hr))/2,
               gallery[1]+(gallery[2]*Math.sin(hr)-gallery[3]*Math.cos(hr))/2]);
assert(!world.valid(...hotelXY(southEnd+.72,3)), "Mill gallery missing");
for (const x of [-6,0,6,12]) assert(world.height(...hotelXY(x,-2.2)) < -50.3);

const center = hotelXY((hw / 2 + southEnd) / 2, wing[4] / 2);
assert(Math.hypot(wing[1] - center[0], wing[2] - center[1]) < 0.02);
assert(!world.valid(hx, hy) && !world.valid(...center));
assert(!world.valid(...hotelXY(6, -1)), "Walked into the hotel porch");
assert(
  world.clear(...hotelXY(-6, -4.5), ...hotelXY(15, -4.5)),
  "Blocked in front of the Occidental",
);
assert(world.clear(...uv(90, 2), ...uv(115, 2)), "Mill Street blocked by hotel");
console.log("Verified Occidental frontage", wallAngle.toFixed(1), "degrees relative to Mill");
for (const [u, v, a, b] of [
  [0, 0, 0, -230],
  [0, 0, 193, 0],
  [0, 0, -35, 0],
  [0, -91, 32, -91],
  [0, -91, -32, -91],
  [0, 0, 53, 0.2],
  [0, 0, -9, -0.35],
  [0, 0, -1.5, -178.5],
  [99, 0, 99, -180],
]) {
  assert(world.clear(...uv(u, v), ...uv(a, b)), "Blocked near " + [u, v, a, b]);
}
for (const v of [-37, -72, -115, -144, -172, -193]) {
  onSurface(...uv(0, v));
  onSurface(...uv(99, v));
}
console.log("Verified Mill Street, Commercial, South Second and the side trips");
for (let y = -316; y >= -611; y -= 3) {
  onSurface(-317.4, y);
  assert(Math.abs(world.height(-317.4, y) - world.height(-317.4, y - 1)) < 0.065);
}
assert(world.height(-318, -480) - world.height(-342, -480) > 2.7);
assert(Math.abs(world.height(-342, -480) + 51.65) < 0.01);
for (const f of map.flights) {
  const x = -327.4,
    start = f.y - 0.3 * f.sign,
    end = f.y + f.sign * (f.depth * f.steps.length + 0.5);
  assert(world.clear(x, start, x, end) && world.clear(x, end, x, start));
  for (const [i, step] of f.steps.entries()) {
    const y = f.y + (i + 0.5) * f.depth * f.sign;
    onSurface(x, y);
    assert.equal(world.height(x, y), step);
  }
}
{
  // The stair at Columbia, from the street over its landing to the planking.
  const s = map.wharfStair, x = (s.x[0] + s.x[1]) / 2;
  const y = (s.landing[0] + s.landing[1]) / 2;
  const foot = s.landing[1] + s.depth * s.steps.length + 0.4;
  assert(world.clear(-324, y, x, y) && world.clear(x, y, x, foot));
  assert(world.clear(x, foot, x, y) && world.clear(x, y, -324, y));
  onSurface(x, y);
  for (const [i, step] of s.steps.slice(0, -1).entries()) {
    const v = s.landing[1] + (i + 0.5) * s.depth;
    onSurface(x, v);
    assert.equal(world.height(x, v), step);
  }
}
console.log("Verified Front Street and its three wharf stairs");
// The resident mesh must retain the two gables and both long walls in
// distant cameras. Recover each glass quad from the decoded town file.
// Hand measurements from the original scans in fit_school.py, converted
// into scan coordinates. Use the solved camera without roof adjustment.
const observations = {
  AB: [
    2428,
    [899.0, 647.0],
    [837.0, 649.5],
    [774.5, 652.5],
    [709.0, 656.0],
    [899.0, 727.5],
    [837.0, 730.5],
    [774.0, 735.0],
    [709.0, 739.5],
    [589.5, 647.0],
    [624.0, 652.0],
    [589.0, 722.0],
    [625.0, 731.5],
  ],
  AD: [
    8479,
    [2170.67, 1780.0],
    [2236.0, 1782.67],
    [2303.33, 1784.67],
    [2368.0, 1789.33],
    [2170.67, 1870.0],
    [2235.33, 1874.0],
    [2300.67, 1878.0],
    [2365.33, 1881.33],
    [2005.33, 1783.33],
    [2052.67, 1780.0],
    [2099.33, 1776.67],
  ],
  V: [
    2568,
    [1693.33, 342.67],
    [1671.0, 343.0],
    [1648.0, 343.0],
    [1627.0, 342.33],
    [1693.0, 372.67],
    [1671.33, 372.67],
    [1648.0, 372.33],
    [1627.67, 372.0],
  ],
  F: [
    1600,
    [633.59, 299.0],
    [646.95, 299.56],
    [662.27, 298.72],
    [673.69, 298.17],
    [681.21, 299.0],
    [689.01, 299.0],
    [697.36, 299.83],
  ],
  N: [
    1920,
    [1098.73, 624.05],
    [1110.07, 624.53],
    [1121.16, 624.29],
    [1132.02, 624.78],
    [1098.73, 639.99],
    [1110.07, 640.23],
    [1121.16, 639.75],
    [1132.5, 639.5],
  ],
};

const panes = [];
{
  const { position: p, ink } = baseScene.children[0].geometry.attributes;
  for (let i = 0; i < p.count; i++) {
    if (
      ink.getX(i) < 6 ||
      ink.getX(i) > 11 ||
      p.getX(i) < -100 ||
      p.getX(i) > -82 ||
      p.getZ(i) < 166 ||
      p.getZ(i) > 178
    )
      continue;
    const center = new t.Vector3();
    for (let j = i; j < i + 4; j++) {
      assert.equal(ink.getX(j), ink.getX(i));
      center.add(new t.Vector3().fromBufferAttribute(p, j));
    }
    const normal = new t.Triangle(
      ...[0, 1, 2].map((j) => new t.Vector3().fromBufferAttribute(p, i + j)),
    ).getNormal(new t.Vector3());
    panes.push({ center: center.multiplyScalar(0.25), normal });
    i += 3;
  }
  assert.equal(panes.length, 23);
  const {
    origin: [x, y],
    axis: [a, b],
    treads,
  } = map.school;
  for (const [w, e, v, z] of treads) {
    const u = (w + e) / 2,
      X = x + a * u - b * v,
      Y = y + b * u + a * v;
    assert.equal(world.height(X, Y), z);
    assert(world.clear(-117.75, Y, X, Y), "School steps unreachable at " + [X, Y]);
    ray.set(new t.Vector3(X, z + 0.45, -Y), new t.Vector3(0, -1, 0));
    const tread = ray.intersectObject(baseScene.children[0])[0];
    assert(tread && Math.abs(tread.point.y - z) < 0.01);
  }
  assert(Math.abs(world.height(x, y) + 11.58) < 0.1);
}

const errors = [];
for (const q of photos) {
  assert(fs.existsSync("public/survey/" + q.j + ".jpg"));
  const camera = new t.PerspectiveCamera(
    t.MathUtils.radToDeg(2 * Math.atan(Math.tan(t.MathUtils.degToRad(q.fov / 2)) / q.aspect)),
    q.aspect,
    0.15,
    650,
  );
  const [right, up, forward] = q.axes.map(([x, y, z]) => new t.Vector3(x, z, -y));
  camera.position.copy(toScene(q));
  camera.quaternion.setFromRotationMatrix(new t.Matrix4().makeBasis(right, up, forward.negate()));
  camera.updateMatrixWorld();
  if (observations[q.letter]) {
    const [width, ...points] = observations[q.letter];

    let sum = 0;
    const used = new Set();
    for (const [x, y] of points) {
      const residuals = panes.map(({ center: p, normal }) => {
        if (normal.dot(camera.position.clone().sub(p)) <= 0) return Infinity;
        const v = p.clone().project(camera);
        return (
          (Math.hypot(((v.x + 1) * width) / 2 - x, ((1 - v.y) * width) / (2 * q.aspect) - y) *
            900) /
          width
        );
      });
      const best = Math.min(...residuals);
      used.add(residuals.indexOf(best));
      sum += best * best;
    }
    assert.equal(used.size, points.length);
    const rms = Math.sqrt(sum / points.length);
    assert(rms < (q.letter === "N" ? 3 : 2.1)); // N was moved to agree with Commercial Street
    console.log(q.letter, points.length, "school window centres RMS (900px wide)", rms.toFixed(2));
  }
  if (q.letter === "AB") {
    // Compare the decoded pane and door corners against hand picks on
    // the original scan. The wall plane is inferred from the north peak.
    const cottage = campus.getObjectByName("college");
    const { position, ink } = cottage.geometry.attributes;
    const [x, y] = q.marks.find((p) => p.i === 339).xyz;
    const windows = new Map([
      [
        6,
        [
          [805, 1061],
          [841, 1057],
          [839, 1126],
          [805, 1129],
        ],
      ],
      [
        8,
        [
          [823, 1189],
          [869, 1185],
          [867, 1267],
          [822, 1271],
        ],
      ],
      [
        20,
        [
          [711, 1208],
          [759, 1203],
          [757, 1343],
          [709, 1351],
        ],
      ],
    ]);
    // Duplicated vertices can have different baked ambient visibility.
    const corners = new Set();
    let residual = 0;
    const pt = new t.Vector3();
    for (let i = 0; i < position.count; i++) {
      pt.fromBufferAttribute(position, i);
      if (pt.x < x - 2.9 || pt.x > x + 4.9 || Math.abs(-pt.z - y - 0.075) > 0.004) continue;
      const picks = windows.get(ink.getX(i));
      if (!picks) continue;
      pt.project(camera);
      const u = (pt.x + 1) * 1214,
        v = (1 - pt.y) * 832;
      const distances = picks.map(([a, b]) => Math.hypot(u - a, v - b));
      const err = Math.min(...distances);
      residual = Math.max(residual, err);
      corners.add(picks[distances.indexOf(err)]);
    }
    assert.equal(corners.size, 12);
    assert(residual < 2.5, "AB cottage corner error " + residual);
    const door = x + 1.661;
    assert(world.clear(door, y + 2.3, door, y + 0.75));
    for (let i = 1; i <= 4; i++) {
      const row = y + 0.279 + i * 0.283,
        z = world.height(door, row);
      ray.set(new t.Vector3(door, z + 0.5, -row), new t.Vector3(0, -1, 0));
      const tread = ray.intersectObject(cottage)[0];
      assert(tread && Math.abs(tread.point.y - z) < 0.005);
    }
    console.log("AB cottage openings, maximum error on scan", residual.toFixed(2), "px");
  }
  if (["F","S","N","O"].includes(q.letter)) {
    // Project both built ridge ends independently into the original scans.
    const [w,h,u,v] = {
      F:[1600,905,1338,325], S:[1920,1483,575,384],
      N:[1920,1259,1079,659], O:[1920,1222,1050,629],
    }[q.letter];
    const {position,ink}=baseScene.children[0].geometry.attributes;
    const [x,y,z]=q.marks.find(m=>m.i===246).xyz;
    const ends=[Infinity,Infinity];
    for(let i=0;i<position.count;i++) {
      if(ink.getX(i)!==15 || Math.abs(position.getX(i)-x)>.04 || Math.abs(position.getY(i)-z)>.04) continue;
      const p=new t.Vector3().fromBufferAttribute(position,i);
      const k=Math.abs(-p.z-y)<.05 ? 0 : 1;
      p.project(camera);
      const d=k===0 ? Math.hypot((1+p.x)*w/2-q.marks.find(m=>m.i===246).obs[0]*w,
        (1-p.y)*h/2-q.marks.find(m=>m.i===246).obs[1]*h) : Math.hypot((1+p.x)*w/2-u,(1-p.y)*h/2-v);
      ends[k]=Math.min(ends[k],d);
    }
    // N was moved to agree with Commercial Street.
    assert(ends.every(d=>d<(q.letter==="N" ? 6 : 3)),"Second and Marion in "+q.letter+" "+ends);
  }
  if (q.letter==="S") {
    // Scan coordinates in S include local sightlines, not independent
    // control measurements. Verify the baked roof, including hip ridges.
    const {position,ink}=baseScene.children[0].geometry.attributes;
    const roofs=[];
    for(let j=0;j<position.count;j++){
      if(ink.getX(j)!==15 || position.getZ(j)<350 || position.getZ(j)>460) continue;
      const p=new t.Vector3().fromBufferAttribute(position,j);
      const x=p.x,y=-p.z;
      p.project(camera);
      roofs.push([x,y,(1+p.x)*960,(1-p.y)*741.5]);
    }
    for(const site of map.inventory.filter(s=>s.detailS)){
      const [u,v]=site.detailS, [x,y,d,w]=site.parts[0];
      // The gable of S070 reaches over its porch, 1.7 m west of the wall.
      const reach=site.id==="S070"?2.2:.5;
      const r=roofs.filter(([a,b])=>Math.abs(x-a)<d/2+reach && Math.abs(y-b)<w/2+.5);
      const err=Math.min(...r.map(([,,i,j])=>Math.hypot(i-u,j-v)));
      assert(err<3,site.id+" near ridge in S, pixel error "+err);
    }
  }
  if(q.letter==="F"){
    // Verify a roof vertex at each image pick in the always-loaded mesh.
    // This checks the constructed sightline, not the assumed depth.
    const {position,ink}=baseScene.children[0].geometry.attributes;
    const roofs=[];
    for(let j=0;j<position.count;j++){
      if(ink.getX(j)!==15) continue;
      const p=new t.Vector3().fromBufferAttribute(position,j);
      const x=p.x,y=-p.z;
      p.project(camera);
      roofs.push([x,y,(1+p.x)*800,(1-p.y)*452.5]);
    }
    for(const site of map.inventory.filter(s=>s.detailF)){
      const [u,v]=site.detailF, [x,y,d,w]=site.parts[0];
      assert(site.stage==="estimate" && site.views.includes("F"));
      assert(roofs.some(([a,b,i,j])=> Math.abs(x-a)<d/2+.5 && Math.abs(y-b)<w/2+.5 &&
        Math.hypot(i-u,j-v)<.3),site.id+" missing roof pick in F");
    }
  }
  if(q.letter==="AB" || q.letter==="AR"){
    const stackProjection=JSON.parse(fs.readFileSync('public/survey/chimney.json'));
    const [sx,sy,sz]=stackProjection.tip;
    const chimney=new t.Vector3(sx,sz,-sy).project(camera);
    const [cx,cy]=stackProjection.views[q.letter];
    assert(Math.hypot((1+chimney.x)/2-cx,(1-chimney.y)/2-cy)<1e-6,"Stale chimney projection");
    const {corners,views}=JSON.parse(fs.readFileSync('public/survey/main-roofs.json'));
    const {fit,picks,size:[w,h]}=views[q.letter];
    assert.equal(corners.length,7);
    for(const [i,[u,v,z]] of corners.entries()){
      const [x,y]=uv(u,v);
      const ndc=new t.Vector3(x,z,-y).project(camera);
      const px=(1+ndc.x)*w/2, py=(1-ndc.y)*h/2;
      assert(Math.hypot(px-fit[i][0],py-fit[i][1])<.003,"Stale roof labels "+q.letter);
      assert(Math.hypot(px-picks[i][0],py-picks[i][1])<5,"Check Main roof outline "+i);
    }
  }
  let sq = 0;
  for (const {
    xyz: [x, y, z],
    fit,
    obs,
  } of q.marks) {
    const v = new t.Vector3(x, z, -y).project(camera),
      u = (v.x + 1) / 2,
      w = (1 - v.y) / 2;
    assert(Math.hypot(u - fit[0], w - fit[1]) < 1e-7);
    const err = 900 * Math.hypot(u - obs[0], (w - obs[1]) / q.aspect);
    if (!q.credit && !q.library) errors.push(err);
    // Three.js subfrustum and DOM overlay must agree after zooming and panning.
    const left = 0.27,
      top = 0.12,
      scale = 3;
    camera.setViewOffset(q.aspect, 1, q.aspect * left, top, q.aspect / scale, 1 / scale);
    const zoomed = new t.Vector3(x, z, -y).project(camera);
    assert(Math.abs((zoomed.x + 1) / 2 - (fit[0] - left) * scale) < 1e-7);
    assert(Math.abs((1 - zoomed.y) / 2 - (fit[1] - top) * scale) < 1e-7);
    camera.clearViewOffset();
    sq += (u - obs[0]) ** 2 + ((w - obs[1]) / q.aspect) ** 2;
  }
  const rms = 900 * Math.sqrt(sq / q.marks.length);
  console.log(q.title, "RMS (900px wide)", rms.toFixed(2));
  if(q.credit){
    const native=q.letter==="AW"?768:729;
    assert(Math.abs(rms*native/900-q.rms)<.003 && q.rms<7);
    assert(q.localFit && !q.station && !q.photo);
    assert(q.marks.length===19 && q.marks.every(m=>m.id.startsWith("plummer-")));
  } else assert(Math.abs(rms - q.rms) < 0.002);
}
assert.equal(errors.length, 847);
errors.sort((a, b) => a - b);
console.log(
  errors.length,
  "observations. Median px",
  (errors[Math.floor(errors.length / 2)] + errors[Math.floor((errors.length - 1) / 2)]) / 2,
  "RMS px",
  Math.sqrt(errors.reduce((s, v) => s + v * v, 0) / errors.length),
);

// Verify the two relief grids and guard against an accidental azimuth
// reversal or a return of modern port fill in front of the wharf cameras.
function elevationGrid(name) {
  const b = z.gunzipSync(fs.readFileSync("public/distance/" + name + ".gz"));
  const offset = b.indexOf(10) + 1;
  const { x, y, step } = JSON.parse(b.subarray(0, offset - 1));
  const n = x.length * y.length;
  assert.equal(b.length, offset + 2 * n);
  for (const axis of [x, y]) assert(axis.every((v, i) => !i || axis[i - 1] < v));
  const sample = (i) => (((b[offset + i] + 256 * b[offset + n + i]) << 16) >> 16) * step;
  const nearest = (a, k) =>
    a.reduce((best, v, i) => (Math.abs(v - k) < Math.abs(a[best] - k) ? i : best), 0);
  return {
    height: (u, v) => sample(nearest(y, v) * x.length + nearest(x, u)),
    peak: () => {
      let p = 0;
      for (let i = 1; i < n; i++) if (sample(i) > sample(p)) p = i;
      return [x[p % x.length], y[Math.floor(p / x.length)], sample(p)];
    },
  };
}
const sound = elevationGrid("shore");
for (const at of [
  [-750, -400],
  [-2130, -1520],
  [-3300, -50],
  [-721, -596],
])
  assert(sound.height(...at) < 0);
assert(sound.height(-4250, 0) > 40 && sound.height(636, 0) > 75);
// The hills beyond the walk pass through the heights printed at the crossings.
{
  const { levels, high_water: sea } = JSON.parse(fs.readFileSync("data/grades.json")).outskirts;
  const off = levels.points
    .filter(([x, y]) => x > 260 || y > 800 || (x < -420 && y > 440))
    .map(([x, y, feet]) => sound.height(x, y) - 54.65 + 55 - feet * 0.3048);
  assert(off.length > 100);
  const rms = Math.sqrt(off.reduce((s, v) => s + v * v, 0) / off.length);
  assert(rms < 3.5, "Street heights beyond the walk, RMS " + rms);
  for (const [x, y] of sea.points.filter(([, y]) => y > 330)) {
    assert(sound.height(x - 40, y) < 0, "Bay at " + y);
    assert(sound.height(x + 45, y) > 0, "Shore at " + y);
  }
  // Plants keep out of houses and away from the hand-planted ground.
  const yards = JSON.parse(fs.readFileSync("data/glover/ground_yards.json"));
  const within = (x, y, ring) => ring.reduce((odd, [a, b], i) => {
    const [c, d] = ring.at(i - 1);
    return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !odd : odd;
  }, false);
  const near = (x, y) => [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]].map(([a, b]) => [x + a, y + b]);
  const placed = (kind, x, y) => yards.landmarks.some((g) => g.rows.some(([, a, b]) => Math.hypot(a - x, b - y) < 0.1)) ||
    yards.trees.some(([k, a, b]) => k === kind && Math.hypot(a - x, b - y) < 0.1) ||
    yards.groups.some((g) => g.mix.some(([k]) => k === kind) && near(x, y).some((p) => within(...p, g.ring)));
  for (const row of [...yards.landmarks, ...yards.groups, ...yards.walks, ...yards.worn, ...yards.rough, ...yards.debris]) assert(row.photo);
  const parts = map.inventory.flatMap((s) => s.parts || []);
  for (const [kind, x, y] of map.foliage) {
    assert(["Fir", "Fruit", "Maple", "Alder", "Brush", "Stump", "Log", "Snag", "Young"].includes(kind));
    // Only a photograph puts a plant on the ground that photographs cover.
    // The orchard of the print between Third and Fourth at James is the exception.
    const orchard = x > -106 && x < -34 && y > -684 && y < -616;
    assert(orchard || !(x > -325 && x < 25 && y > -870 && y < 520) || placed(kind, x, y), "Plant without a photograph at " + [x, y]);
    assert(!parts.some(([a, b, w, d]) => Math.abs(a - x) < w / 2 && Math.abs(b - y) < d / 2), "Plant in a house at " + [x, y]);
  }
  console.log("Verified", off.length, "street heights, RMS", rms.toFixed(1), "m, and", map.foliage.length, "plants");
}
const [eastward, northward, summit] = elevationGrid("ranges").peak();
assert(summit > 4250 && summit < 4450);
const bearing =
  ((Math.atan2(eastward - denny[0][0], northward - denny[0][1]) * 180) / Math.PI + 360 - 32.5) %
  360;
assert(Math.abs(bearing - 152.5) < 0.3);
// The beaten track of Second keeps to V, and its strips cover both directions.
{
  const { streetField } = await import("../src/streetField.js");
  const { lanes, stretches } = streetField();
  const { data, width } = lanes.image, lines = stretches.image.data;
  // Metres right of the track, as strip() in roads.js has them.
  const right = (x, y, channel) => {
    const j = data[2 * (Math.floor(y + 760) * width + Math.floor(x + 400)) + channel];
    assert(j < 255 && j < lines.length / 8, "No street at " + [x, y]);
    const [a, b, dx, dy] = lines.slice(8 * j);
    return (x - a) * dy - (y - b) * dx;
  };
  for (const [x, y] of [[-207.4, 340], [-208.4, 322], [-212.4, 274], [-212.1, 264]])
    assert(Math.abs(right(x, y, 0)) < 0.1, "Second leaves the track of photograph V");
  assert(Math.abs(right(-270, -505, 1)) < 0.6, "Cherry has no lane");
  assert(fs.statSync("public/roads.jpg").size > 100000);
}
assert(fs.statSync("public/distance/clouds.jpg").size > 10000);
console.log("Elliott Bay open, Rainier bearing from Denny Hill", bearing.toFixed(2));

// Keep the map, geometry, source index and downloadable register in sync.
{
  const sites = map.inventory;
  const source = JSON.parse(fs.readFileSync('data/source-index.json'));
  const features = JSON.parse(fs.readFileSync('public/survey/Seattle-1878.geojson')).features;
  assert.equal(sites.length, features.length);
  assert.equal(new Set(sites.map(s => s.id)).size, sites.length);
  // Houses in data/houses/ come and go with their records. The hand-kept register does not.
  const count = stage => sites.filter(s => s.stage === stage && !s.record).length;
  assert.deepEqual([count('control'),count('estimate'),count('review')],[127,116,22]);
  assert.equal(sites.reduce((n,s)=>n+(s.mesh==='town'?s.parts.length:0),0),map.buildings.length);
  const letters = new Map(photos.map(p=>[p.letter,p]));
  for(const site of sites){
    const feature=features.find(f=>f.id===site.id);
    assert.equal(feature.geometry.type,site.stage==="review"?"Point":"MultiPolygon");
    assert.equal(feature.properties.name,site.name);
    if(site.stage==="review") assert(!site.parts && site.source && site.notes);
    if(site.stage==="control") assert(site.controls.length && Object.keys(site.matches).length);
    if(site.stage==="estimate") assert((site.views.length || site.mapDetail) && !site.controls.length);
    for(const c of site.controls)assert.equal(source.points[c.i].id,c.id);
    for(const view of site.views)assert(letters.has(view));
    for(const [l,id] of Object.entries(site.matches)){
      assert(letters.get(l).marks.some(m=>m.id===id));
      assert(site.controls.some(c=>c.id===id));
    }
  }
  const block = sites.filter(site=>site.district==="Front & James");
  assert.equal(block.length,16);
  assert(!sites.some(s=>s.id==="R188" || s.id==="R222"));
  for (const site of block) {
    const [x,y,w,d,a]=site.parts[0];
    assert(!world.valid(x,y),"No collision at "+site.id);
    const dx=(Math.abs(w*Math.cos(a))+Math.abs(d*Math.sin(a)))/2;
    const dy=(Math.abs(w*Math.sin(a))+Math.abs(d*Math.cos(a)))/2;
    assert(x-dx > -309 && x+dx < -231 && y-dy > -588 && y+dy < -515,site.id);
  }
  for(const [id,indices] of [["S500",[203,188]],["S501",[222]]]){
    const s=sites.find(s=>s.id===id);
    assert.deepEqual(s.controls.map(p=>p.i),indices);
    assert.equal(evidence(s).points.flatMap(p=>p.views).length,id==="S500"?8:3);
  }
  for (const path of [
    [[-319,-504.32],[-320,-553]], [[-222,-505.12],[-220,-538]],
    [[-270.7,-504.74],[-270.7,-595],[-274,-600]],
    [[-270.7,-594],[-253,-596]],
    [[-309.47,-513],[-309.47,-525],[-310.02,-529],[-310.02,-574],[-312.8,-579],[-312.8,-589.25],[-303,-589.25],[-301,-588.05],[-230.25,-589.48],[-230.25,-513.42]],
  ]) for (let j=1;j<path.length;j++) {
    const a=path[j-1],b=path[j];
    assert(world.clear(...a,...b) && world.clear(...b,...a),"Block 28 blocked "+a+" to "+b);
  }
  assert(world.height(-244.4,-582.5)<-46.5,"Buried Butler threshold");
  console.log("Block 28 controls, alley, sidewalks and house pad verified");
  const paired = sites.filter(s=>s.id==="S009"||s.id==="S010");
  assert.equal(paired.length,2);
  assert.equal(paired[1].controls.length,0);
  assert.deepEqual(paired[1].views.slice().sort(),Object.keys(paired[0].matches).sort());
  for (const s of paired) {
    const [x,y]=s.parts[0];
    assert(world.clear(-209.6,y,-209.6,-339.1));
    assert(world.clear(-209.6,-339.1+Math.sign(y+339.1)*1.1,-207.28,-339.1+Math.sign(y+339.1)*1.1));
    assert(world.clear(-209.6,y,-209.6,-339.1+Math.sign(y+339.1)*11));
    for(const [a,b] of s.parts)assert(!world.valid(a,b));
  }
  for (const [a,b,c,d,h] of map.twins) {
    assert(Math.abs(world.height((a+c)/2,(b+d)/2)-h)<.01);
  }
  onSurface(-209.6,-339.1);
  onSurface(-208.4,-338);
  for(const id of ["S381","S382","S383","S384","S385","S386","S387","S388","S389","S390","S098"]){
    for (const [x,y] of sites.find(s=>s.id===id).parts)
      assert(!world.valid(x,y),'Unblocked building '+id);
  }
  for(const s of sites.filter(s=>s.id==="S150" || /^S4(2[56789]|3[01])$/.test(s.id))){
    for(const [x,y] of s.parts)assert(!world.valid(x,y),s.id+" collision");
  }
  for(const [a,b,c,d,h] of map.place.lavaWalks){
    const p=uv((a+b)/2,(c+d)/2);
    assert(Math.abs(world.height(...p)-h)<.03);
    onSurface(...p);
  }
  const early=map.tiles.filter(id=>id.endsWith("_3"));
  assert.equal(early.length,1);
  const [tile]=load("coast/"+early[0]+".bin");
  const v=tile.children[0].geometry.attributes.position;
  for(const [u,b,z] of [[85.23,-22.22,-46.74],[88.69,-21.68,-48.9],
                      [107.42,8.84,-47.06],[110.78,8.98,-48.51]]){
    const [x,y]=uv(u,b);
    let distance=Infinity;
    for(let i=0;i<v.count;i++)distance=Math.min(distance,Math.hypot(v.getX(i)-x,v.getY(i)-z,v.getZ(i)+y));
    // The rectangular wall fits both corners to one plane, while
    // the east eave pick of the western building falls 54 cm off it.
    assert(distance < .56, "Missing P/AV roof "+u);
  }
  // The front was once truncated near -51.5. Test both stepped roof
  // edges and both door bottoms in the actual early comparison mesh.
  for(const [u,b,z] of [[81.69,-27.02,-51.1668],[88.79,-29,-51.7925],
                        [82.185,-26.9605,-54.12],[84.885,-28.9405,-54.12]]){
    const [x,y]=uv(u,b);
    let gap=Infinity;
    for(let i=0;i<v.count;i++)gap=Math.min(gap,Math.hypot(v.getX(i)-x,v.getY(i)-z,v.getZ(i)+y));
    assert(gap<.01,"Capped gable frontage changed at "+[u,b,z]+" by "+gap);
  }
  const plate=fs.readFileSync("public/survey/mill-study.html","utf8");
  const far=JSON.parse(plate.split('<script id="cameras" type="application/json">')[1].split('</script>')[0]);
  for(const q of far){
    if(q.file)assert(fs.existsSync("public/survey/"+q.file));
    const [dx,dy,depth]=q.axes.map(row=>row.reduce((s,t,i)=>s+t*([85.23,-22.22,-46.74][i]-q.origin[i]),0));
    const x=q.w/2+q.focal*dx/depth,y=q.h/2-q.focal*dy/depth;
    assert(depth>0 && y>0 && y<q.h && x>0 && (q.id===95 ? x>q.w : x<q.w));
  }
  console.log("Verified capped gable, two door sills and Beacon Hill coverage");
  assert.deepEqual(photos.filter(q=>q.marks.some(m=>m.i===269)).map(q=>q.letter),["P","AV"]);
  const tiles=fs.readdirSync('public/coast').filter(x=>x.endsWith('.bin')).sort();
  assert.deepEqual(tiles,["base",...map.tiles].map(s=>s+".bin").sort());
  console.log("Verified site evidence, Commercial Street sites, research queue and tile manifest");
}

// Verify the same South Second lots, triangulated grade and occluders on
// foot and in P, even after opening AV or inspecting the later frontage.
{
  assert(!residences.has("millgable") && pointTrips.millgable);
  const earlyLots=JSON.parse(fs.readFileSync("public/survey/Seattle-Lava-Beds.geojson")).features;
  assert(map.place.millPhases.early.every(s=>pointTrips[s.walk]&&earlyLots.some(l=>l.id===s.id)));
  assert(!earlyLots.some(l=>map.place.millPhases.laterIds.includes(l.id)));
  const early=extend(makeTerrain(campus.getObjectByName("land"),meta.trees),map,LAVA);
  const apply=prepareMill(baseScene,map.place);
  const settings=query=>millSettings(new URLSearchParams(query),map.place.millPhases);
  const walk=settings("");
  assert.deepEqual(walk,{earlyMill:false,lowGrade:true});
  assert.equal(millPhase(walk),LOWER);
  assert.equal(millPhase(settings("mill=later")),LOWER);
  assert.equal(millPhase(settings("mill=early")),LAVA);
  assert.equal(millPhase(settings("millGrade=high")),0);
  assert.equal(millPhase(settings("mill=early&millGrade=high")),GABLES);
  assert.equal(millPhase(settings("site=P01")),LAVA);
  assert.equal(millPhase(settings("site=S149&mill=early")),LOWER);
  for(const query of ["","mill=early&millGrade=high"]){
    const pose=settings(query), saved=millPhase(pose);
    pose.photo={j:28};
    // The date of the photograph has set the frontage. Its station sets the grade.
    assert.equal(millPhase(pose),saved & GABLES | LOWER);
    assert.equal(millPhase(pose,false),saved & GABLES);
    pose.photo={j:18};
    assert.equal(millPhase(pose),saved & GABLES);
    assert.equal(millPhase(pose,true),saved & GABLES | LOWER);
    pose.photo={j:23};
    assert.equal(millPhase(pose),saved);
    pose.photo=null;
    assert.equal(millPhase(pose),saved);
  }
  const shopsLow=extend({},map,LOWER), gablesHigh=extend({},map,GABLES);
  for(const [u,v] of [[78.8,-19],[86.5,-16],[116,-17],[129,-17],[143,-16],[164,-15]]){
    for(const [shops,gables] of [[world,gablesHigh],[shopsLow,early]])
      assert(!shops.valid(...uv(u,v)) && gables.valid(...uv(u,v)), "Incorrect shop collision "+[u,v]);
  }
  // L shows open street between the corner shop and the furniture store.
  assert(world.valid(...uv(107,-17)), "Something stands in South Second");
  // Post 182 is the west end of the rail, open on the alley side.
  const gallery=map.inventory.find(s=>s.id==="S149");
  const control=evidence(gallery).points[0];
  assert.equal(control.i,182);
  const [mx,my]=world.local(...control.views[0].mark.xyz);
  const [cx,cy,width,depth]=gallery.parts[0], [cu,cv]=world.local(cx,cy);
  const u=cu-width/2, v=cv+depth/2+2.07;
  assert(Math.abs(u-mx+.72)<.01 && Math.abs(v-my+.22)<.01);
  // Check the baked post at its rail joint, .106 m below the cap.
  const cap=hits(u,v).find(h=>h.object.geometry.attributes.ink.getX(h.face.a)===192+4);
  assert(cap && Math.abs(cap.point.y-.106-railJoint[2])<.04);
  const joint=[...uv(u,v),cap.point.y-.106];
  for (const [key,w,h,tolerance] of [["K",1200,993,2.9],["L",1000,735,3.2]]) {
    const q=photos.find(p=>p.letter===key);
    const [x,y]=projectPoint(q,joint), [a,b]=q.marks.find(m=>m.i===182).obs;
    assert(Math.abs(w*(x-a))<.5 && Math.abs(h*(y-b))<tolerance,"Gallery corner in "+key);
  }
  for (const terrain of [world,shopsLow]) {
    assert(terrain.valid(...uv(155,-15)), "Former shop blocks the alley");
    assert(terrain.clear(...uv(149,-8.6),...uv(166,-8.6)), "Walk under the gallery");
    assert(!terrain.valid(...uv(u,v-.126)) && early.valid(...uv(u,v-.126)));
    // Probe every plank at its centre, clear of the open joints.
    const [lo,hi]=map.place.millPhases.harnessWalk, n=Math.ceil((hi-lo)/.26);
    for (let i=0;i<n;i++){
      const along=lo+(hi-lo)*(i+.5)/n;
      const [x,y]=uv(along,-8.6);
      const deck=hits(along,-8.6).find(h=>h.object.geometry.attributes.ink.getX(h.face.a)===192+22 && h.point.y< -45);
      assert(deck && Math.abs(terrain.height(x,y)-deck.point.y)<.045, "Harness walk "+along);
    }
  }
  // The gables stand in their own years only.
  const today=when.now;
  when.set(BEFORE);
  for(const s of map.place.millPhases.early){
    for(const [x,y] of s.parts) assert(!early.valid(x,y),s.id+" missing wall");
  }
  when.set(today);
  const heightAt=(u,v)=>early.height(...uv(u,v));
  assert(Math.abs(heightAt(85.4,-30)+54.55)<.01,"High ground at shed sill");
  for(const [key,[end,letter,via]] of Object.entries(pointTrips)){
    if(letter!=="P" && key!=="mainroofs" && key!=="oldhouse" && !key.startsWith("soap") && !key.startsWith("stable"))continue;
    const line=[[0,0],...via,end].map(p=>onPoint(map.place,p));
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      assert(early.clear(...a,...b)&&early.clear(...b,...a),"Early phase return blocked at "+key);
    }
  }
  function hits(u,v){
    const [x,y]=uv(u,v);
    ray.set(new t.Vector3(x,-32,-y),new t.Vector3(0,-1,0));
    return ray.intersectObjects(baseScene.children);
  }
  function roofs(){
    const {corners}=JSON.parse(fs.readFileSync('public/survey/main-roofs.json'));
    for(const [u,v,z] of corners){
      const [x,y]=uv(u,v);
      let gap=Infinity;
      for(const obj of baseScene.children){
        const pos=obj.geometry?.attributes.position;
        if(!pos)continue;
        for(let i=0;i<pos.count;i++){
          if(Math.abs(pos.getX(i)-x)>.08)continue;
          gap=Math.min(gap,Math.hypot(pos.getX(i)-x,pos.getY(i)-z,pos.getZ(i)+y));
        }
      }
      assert(gap<.032,"Missing roof edge "+[u,v,z,gap]);
    }
    const stable=map.inventory.find(s=>s.id==="S438");
    assert(stable.stage==="estimate" && !stable.controls.length && stable.parts.length===1);
    assert(fs.existsSync("dist/"+stable.evidence));
    const [sx,sy]=stable.parts[0];
    for(const terrain of [world,early]){
      assert(!terrain.valid(sx,sy));
      assert(terrain.clear(...uv(106.68,-176.4),...uv(106.68,-157.2)));
      assert(terrain.clear(...uv(106.68,-176.4),...uv(131,-176.4)));
    }
    for(const u of [110,119,129]){
      assert(hits(u,-170.07).some(h=>Math.abs(h.point.y+43.225)<.04),"Missing stable ridge at "+u);
    }
    const factory=map.inventory.find(s=>s.id==="S437");
    assert(factory.stage==="estimate" && !factory.controls.length && factory.parts.length===3);
    assert(fs.existsSync("dist/"+factory.evidence));
    for(const [x,y] of factory.parts)assert(!world.valid(x,y)&&!early.valid(x,y));
    for(const [u,v,z] of [[113.64,-209.04,-39.33],[121.7,-203.225,-42.93],[119.34,-209.8,-47.53]]){
      assert(hits(u,v).some(h=>Math.abs(h.point.y-z)<.07),"Missing factory surface "+[u,v]);
    }
    assert(world.clear(...uv(106.68,-223),...uv(106.68,-196.8)));
    assert(world.clear(...uv(106.68,-196.8),...uv(131,-196.8)));
    for(const id of ["S434","S435","S436"]){
      const site=map.inventory.find(q=>q.id===id);
      const [x,y]=site.parts[0];
      assert(site.stage==="estimate"&&!world.valid(x,y)&&!early.valid(x,y));
    }
  }
  roofs();
  const shops=()=>hits(86.5,-16).some(hit=>hit.object.geometry.attributes.ink.getX(hit.face.a)>=192);
  assert(shops());
  apply(LAVA);
  roofs();
  const stack=photos.flatMap(q=>q.marks).find(m=>m.i===171).xyz;
  const chimney=()=>hits(...early.local(...stack)).some(h=>h.point.y>stack[2]-.1);
  assert(!chimney(),"Detached later shop chimney");
  assert(!shops(),"Old shops intercepting funnel clicks");
  for(const [phase,terrain] of [[LAVA,early],[LOWER,shopsLow],[0,world],[GABLES,gablesHigh],[LOWER,shopsLow]]){
    apply(phase);
    assert.equal(shops(),!(phase & GABLES));
    assert.equal(chimney(),shops());
    const street=terrain.height(...uv(97,-105));
    assert(Math.abs(street+(phase & LOWER ? 54.55 : 51.55))<.01);
    const gables=phase & LOWER ? early : gablesHigh;
    for(const v of map.place.millPhases.vs){
      for(const u of [91,94,97,100,103]){
        const xy=uv(u,v);
        assert(Math.abs(terrain.height(...xy)-gables.height(...xy))<1e-5,"Frontage changed grade at "+[u,v]);
      }
    }
    for(const [u,v] of [[85.4,-30],[84,-37],[88,-15],[97,-25],[97,-44],[97,-55],[97,-105],[97,-154],[97,-174],
        ...map.place.lavaWalks.map(([a,b,c,d])=>[(a+b)/2,(c+d)/2])]){
      const contact=hits(u,v).find(h=>[41,46,63].includes(h.object.geometry.attributes.ink.getX(h.face.a)));
      const ground=terrain.height(...uv(u,v));
      assert(contact&&Math.abs(contact.point.y-ground)<.035,"Ground mismatch "+[phase,u,v,contact?.point.y,ground]);
    }
  }
  apply(0);
  console.log("Verified Mill storefronts and gables on both grades, collision lots and occlusion");
}

// Check the rendered relief after packing, in the same coordinate frame
// used for the photo funnels. A second, coarse hill cannot cover this cell.
{
  const { beacon } = await import("../src/beacon.js");
  const buffer = new Uint8Array(z.gunzipSync(fs.readFileSync("public/distance/beacon.gz")));
  const scene = new t.Scene();
  const { bounds, forest, grove, show } = beacon(buffer, scene, "");
  assert(forest.length>4*2000 && forest.every(Number.isFinite));
  const mesh = scene.children[0];
  // The walk of 1878 has the eight houses of the print, clear of the firs, and
  // AU has them all.
  mesh.material = mesh.material.map(()=>new t.MeshBasicMaterial({side:t.DoubleSide}));
  const kinds = mesh.geometry.attributes.kind;
  const down = (x, y) => new t.Raycaster(toWorld([x, y, 120]), new t.Vector3(0,-1,0)).intersectObject(mesh);
  const slopeHouses = map.inventory.filter(s=>s.district==="Beacon Hill");
  assert.deepEqual([slopeHouses.length, slopeHouses.filter(s=>s.later).length], [14, 6]);
  for (const state of ["1878","logged"]) {
    show(state);
    for (const {id, later, parts:[[x, y]]} of slopeHouses)
      assert.equal(kinds.getX(down(x, y)[0].face.a)>.5, state==="logged" || !later, `${id} in ${state}`);
  }
  for (const {id, parts:[[x, y, w, d, a]]} of slopeHouses.filter(s=>!s.later))
    for (let i=0; i<forest.length; i+=4)
      assert(Math.hypot(forest[i]-x, -forest[i+2]-y)>Math.max(w,d)/2+4, "Fir against "+id);
  const camera = JSON.parse(fs.readFileSync("public/survey/controls.json")).photos.find(p=>p.letter==="AU");
  const [x, y, h] = camera.cam;
  assert(x>bounds[0] && x<bounds[1] && y>bounds[2] && y<bounds[3]);
  assert(grove.length%4===0 && grove.every(Number.isFinite));
  // A tree card is at most 41.2% of its height in width. Keep the
  // entire cross visible through the foreground from the AU camera.
  const spire = toWorld(camera.marks.find(m=>m.i===306).xyz);
  const start = toWorld(camera.cam);
  const delta = spire.clone().sub(start);
  for(let i=0; i<grove.length; i+=4) {
    const dx=grove[i]-start.x, dz=grove[i+2]-start.z;
    const f=(dx*delta.x+dz*delta.z)/(delta.x**2+delta.z**2);
    if(f<=0 || f>=1 || start.y+f*(delta.y-2.4)>grove[i+1]+grove[i+3])continue;
    assert(Math.hypot(dx-f*delta.x,dz-f*delta.z)>.206*grove[i+3]+f*.82,"AU tree over cross");
  }
  const geometry=mesh.geometry;
  const ray=new t.Raycaster(toWorld(camera.cam),new t.Vector3(0,-1,0));
  const ground=ray.intersectObject(mesh)[0];
  assert(Math.abs(ground.distance-1.67)<.04,"AU camera above the reconstructed grade");
  assert(Math.abs(h-ground.distance+55-83.36)<.04);
  for(const id of [28,29,30,31,289,287,288,38,41,42,44,45]){
    const aim=toWorld(camera.marks.find(m=>m.i===id).xyz);
    let nearest=Infinity;
    const p=new t.Vector3();
    for(let i=0;i<geometry.attributes.position.count;i++){
      if(geometry.attributes.kind.getX(i)<=0)continue;
      nearest=Math.min(nearest,p.fromBufferAttribute(geometry.attributes.position,i).distanceTo(aim));
    }
    assert(nearest<.65,"Beacon Hill roof "+id+" offset "+nearest);
  }
  console.log("AU camera clearance",ground.distance.toFixed(3),"m and 12 hillside roof controls verified");
}

// Native scan diagnostics are distinct from the scaled fitting-tool picks.
{
  const {studies,scans,facade}=JSON.parse(fs.readFileSync("public/survey/marion.json"));
  assert(fs.existsSync("dist/Marion.html"));
  assert.equal(Object.keys(scans).length,9);
  let marks=0, crossings=0;
  for (const [id,site] of Object.entries(studies)){
    const item=map.inventory.find(s=>s.id===id);
    assert.deepEqual(site.parts,item.parts);
    if(site.cp)assert(site.rays.Peak.gap<.12,id);
    for(const [l,v] of Object.entries(site.views)){
      assert(photos.find(p=>p.letter===l).j===scans[l]);
      const keys=Object.keys(v.marks);
      marks+=keys.length;
      for(const line of site.lines) for (const key of line)assert(v.model[key],id+" "+key);
      if(keys.length>=3)assert(v.offset.rms<=v.rms+.01);
      else assert.equal(v.offset,null);
    }
    for(const [key,r] of Object.entries(site.rays)){
      crossings++;
      assert(r.angle>=5 && r.scans.length>=2);
      for(const l of r.scans)assert(site.views[l].marks[key]);
      if(id==="S461")assert(!r.scans.includes("BA"));
    }
  }
  assert.equal(marks,112);
  assert.equal(crossings,27);
  assert(studies.S006.views.BA.check && studies.S006.views.BA.rms<2.2);
  const BA=studies.S461.views.BA;
  assert(BA.check && BA.rms>13 && BA.offset.rms<2 && BA.offset.up< -1.5);
  assert(facade.lift>1.5 && facade.lift<1.9 && facade.heldRms<.15);
  assert(Object.keys(facade.pairs).length===6);
  const [x,,width]=studies.S462.parts[0];
  assert(x+width/2<=-228);
  console.log("Verified Marion intersections, winter checks and frontage height comparison.");
}
