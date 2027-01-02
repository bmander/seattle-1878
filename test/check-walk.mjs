// The walk through the town of 1878: the hand on the glass and the links, what one hears, the
// ground of the streets and hills, the way through the mill, and the far country.
import assert from "node:assert/strict";
import fs from "node:fs";
import * as t from "three";
import { beacon } from "../src/beacon.js";
import { townSounds, received, mill, millLevel, eveningScore, randomSeries } from "../src/evening.js";
import { walkHit, landing } from "../src/hop.js";
import { nearRelief } from "../src/horizon.js";
import { lakeAt } from "../src/lakes.js";
import { lives } from "../src/lives.js";
import { plan as millPlan, stations } from "../src/mill/millPlan.js";
import { stitch } from "../src/outland.js";
import { gap as offLine } from "../src/maths.js";
import { growth, inside, within } from "../src/outskirts.js";
import { nearestCorner, region } from "../src/placeName.js";
import { findPlace, landmarks, placeNames, residences } from "../src/places.js";
import { boardwalkPath, wharfPath, denny, cherry, path, total, point } from "../src/streetLines.js";
import { buildingAt } from "../src/survey/buildings.js";
import { photos } from "../src/survey/controls.js";
import { sites as fitSites } from "../src/survey/fitGeometry.js";
import { makeTerrain } from "../src/terrain.js";
import { soundsOf } from "../src/sound.js";
import { walkFov } from "../src/lens.js";
import { parseView, streetView, viewHash, viewZoom } from "../src/viewHash.js";
import { walkInput } from "../src/walkInput.js";
import { check, finish } from "./kit/check.mjs";
import { headed, read } from "./kit/files.mjs";
import { star1878 } from "./kit/marks.mjs";
import { baseScene, campus, map, meta, onSurface, ray, world } from "./kit/town.mjs";

const pier = wharfPath(map);
const relief = nearRelief(read("public/distance/shore.gz"), map), outer = world.outland;
const slope = beacon(read("public/distance/beacon.gz"), new t.Scene(), "").ground;
// Fingers are separate pointers. Losing one capture must never turn the
// other finger into a tap, or discard its position for subsequent panning.
await check("two fingers on the glass", () => {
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
});
// In Game Mode the mouse has no cursor: it turns the view the way it goes, without a button, and
// clicks what is in the middle.
await check("the mouse without a cursor", () => {
  let middle = [400, 300], enabled = true;
  const pans = [], picks = [], hops = [], aims = [];
  const canvas = {setPointerCapture() { assert(!middle, "The browser refuses to capture a locked pointer"); }};
  const input = walkInput(canvas, {
    enabled: () => enabled, hover() {}, zoom: () => 1, setZoom() {},
    pan: (x,y) => pans.push([x,y]), crosshair: () => middle, aim: (...at) => aims.push(at),
    pick: (x,y) => { picks.push([x,y]); return [x,y]; }, travel: dest => hops.push(dest),
  });
  const send = (type, more) => canvas["onpointer"+type]({pointerType:"mouse",pointerId:1,isPrimary:true,
    button:0,clientX:7,clientY:9,movementX:0,movementY:0,timeStamp:0,...more});
  assert(!input.active);
  send("move",{movementX:12,movementY:-5});
  assert.deepEqual(pans,[[-12,5]]);
  assert.deepEqual(aims,[middle]);
  assert(input.active);
  send("move");
  assert.equal(pans.length,1);
  // A hand that shakes during the click still clicks.
  for (const detail of [1,2]) {
    send("down");
    send("move",{movementX:20});
    send("up");
    canvas.onclick({detail});
  }
  canvas.ondblclick({button:0});
  assert.deepEqual(picks,[middle,middle]);
  assert.deepEqual(hops,[middle]);
  enabled = false;
  send("move",{movementX:3});
  assert.equal(pans.length,3);
  // With the cursor back, only a drag turns the view.
  enabled = true;
  middle = null;
  send("move",{clientX:50,movementX:43});
  assert.equal(pans.length,3);
  send("down",{clientX:50});
  send("move",{clientX:70});
  assert.deepEqual(pans.at(-1),[20,0]);
  console.log("Verified looking, clicking and hopping with the crosshair, and dragging afterwards");
});
// Compare the saved field of view with actual Three.js rays, including
// portrait displays. The lens does not depend on where one stands.
await check("links and fields of view", () => {
  const { degToRad, radToDeg } = t.MathUtils;
  const cam = new t.PerspectiveCamera();
  for (const aspect of [0.46, 1, 1.78, 2.5]) {
    for (const zoom of [.65, 1, 2.3, 5]) {
      for (const [x,y] of [[-308.4,-248.5],[-256,553],[-250,577]]) {
        const pose = { x,y,zoom,yaw:degToRad(57.5+3*360),pitch:-0.14 };
        cam.aspect = aspect;
        cam.fov = walkFov(aspect);
        cam.zoom = zoom;
        cam.updateProjectionMatrix();
        const width = radToDeg(2 * Math.atan(1/cam.projectionMatrix.elements[0]));
        const hash = viewHash(pose,aspect);
        assert.equal(new URLSearchParams(hash.slice(1)).get("az"), "0");
        const v = parseView(hash);
        const google = new URL(streetView(pose,aspect)).searchParams;
        const [lat,lng] = google.get("viewpoint").split(",").map(Number), hashed = new URLSearchParams(hash.slice(1));
        assert(Math.abs(lat-hashed.get("lat"))<1e-7 && Math.abs(lng-hashed.get("lng"))<1e-7);
        assert.equal(google.get("heading"),"0");
        assert(Math.abs(google.get("pitch")-radToDeg(pose.pitch))<.006);
        assert(Math.abs(google.get("fov")-Math.min(100,Math.max(10,width)))<.006);
        assert(Math.abs(v.fov-width)<.000051);
        assert(Math.abs(v.pitch-pose.pitch)<.00001);
        assert(Math.hypot(v.x-x,v.y-y)<.0001);
        const restored = viewZoom(aspect,v.fov);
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
});
await check("the bake follows grades.json", () => {
  // The bake must follow the ground elevations in grades.json.
  const grades = JSON.parse(fs.readFileSync("data/grades.json","utf8"));
  const stale = "Run town.py after editing grades.json";
  const {level, main_street:main, early_drop:earlyDrop} = grades.lower_town;
  assert.deepEqual(map.place.lowerTown, {level, main:[main.from,main.per_metre], earlyDrop}, stale);
  assert.deepEqual(map.frontGrade, grades.front_street.profile, stale);
  assert.deepEqual(map.place.grade,
    grades.commercial_street.profile.map(([s,h])=>[-s,h]).reverse(), stale);
});
// Still evening. Check absolute reference levels and relative air loss,
// the campus / working wharf contrast and the actual scheduled sample keys.
await check("the sounds of the evening", () => {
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
  // The birds have a file of their own, for the years in which nothing else of this sounds.
  for(const b of town.birds)assert(Object.keys(bank).filter(k=>k.startsWith(b.kind)).every(k=>bank[k].file==="birds"),b.kind);
  for(const [key,{file,start,length}] of Object.entries(bank))
    assert(start>=0 && 8*fs.statSync("public/sound/"+file+".mp3").size/96000>start+length,key+" lies within "+file);
  assert.deepEqual([soundsOf(1893.33),soundsOf(1878.33)],[["birds"],["birds","town","bark"]]);
  assert(cuts>=18 && cuts<47 && runs>=16 && runs<=50);
  for(const name of ["bank.json","birds.mp3","town.mp3","bark.mp3","credits.txt"])
    assert(fs.readFileSync("dist/sound/"+name).equals(fs.readFileSync("public/sound/"+name)));
  console.log("Verified evening sound levels, bird territories and ten minutes of scheduled events");
});
// The roadway lies even across where street_ends in grades.json sets it. Only
// the banks beside it may be steep.
await check("no street end is steep across", () => {
  // The axis is one x, or points from south to north.
  const middle = (axis, y) => {
    if (!Array.isArray(axis)) return axis;
    const next = axis.findIndex((p) => p[1] >= y), i = next < 0 ? axis.length - 1 : Math.max(1, next);
    const [[a, b], [c, d]] = [axis[i - 1], axis[i]];
    return a + (c - a) * Math.min(1, Math.max(0, (y - b) / (d - b)));
  };
  for (const [name, q] of Object.entries(JSON.parse(fs.readFileSync("data/grades.json")).street_ends.roads)) {
    const [low, high] = [q.profile[0][0] + q.ends, q.profile.at(-1)[0] - q.ends];
    for (let y = low; y <= high; y += 2)
      for (let d = -q.half; d < q.half - 1; d += 2)
        assert(Math.abs(world.height(middle(q.axis, y) + d + 2, y) - world.height(middle(q.axis, y) + d, y)) < 0.5, `${name} is steep across at ${[middle(q.axis, y) + d, y]}`);
  }
});
// Everything that is modelled can be walked to: the hills around the surveyed town, the shore and the wharves.
await check("the walk beyond the surveyed town", () => {
  const spots = [[400,-90,"First Hill","Near Eighth & Seneca"],[172,-230,"First Hill","Near Sixth & Madison"],[-420,1200,"Belltown","Near Second & Wall"],
    [140,-1700,"Beacon Hill","South-east of South Sixth & Main"],[281,1000,"Woods toward Lake Union","North-east of Fifth & Lenora"],
    [-580,289,"Waterfront","South-west of Front & Pike"],[-400,296.3,"Waterfront","Near Front & Pike"],
    [-588,-533,"Waterfront","West of Commercial & Washington"],[-462,-600,"Waterfront","Near Commercial & Washington"],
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
  // The later streets come while one stands there. The same corner does not turn its name round.
  const { name, at } = corners[0], turned = name.split(" & ").reverse().join(" & ");
  assert.equal(nearestCorner({ x: at[0], y: at[1] }, 1886, [{ at, name: turned, start: -Infinity, end: Infinity }]).name, name);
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
  // The tiles of the relief had four islands in the mouth of the bay.
  for (const [x, y] of [[-3590,2110],[-3480,3540],[-3990,4890],[-4110,6080]]) assert(outer.height(x, y) < -58, `Land in Elliott Bay at ${[x, y]}`);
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
  // From Front Street onto the planks of the coal track and out over the bunker, also on a date before the town of 1878.
  // Coal cars fill the outer end of the track until the railway is gone.
  for (const [year, end] of [[1872.5232, -587], [1878.33, -587], [1880, -608]]) lives.during(year, () => {
    const way = [[-309.3, 317.8], [-316, 322.2], [-325.6, 324.5], [-401.4, 295.8], [-439, 281.6], [end, 281.6 - (end + 439) * 9 / 172.5]];
    way.slice(1).forEach((at, i) => assert(world.clear(...way[i], ...at), `The coal track is not one walk from Front to ${at} in ${year}`));
    for (const x of [-591, -600, -608]) assert.equal(world.valid(x, 281.6 - (x + 439) * 9 / 172.5), year > 1879, `The coal cars at ${x} in ${year}`);
  });
  assert(world.clear(-330, -318, -324, -316) && world.clear(-333, -323, -333, -334), "Way down to the beach at Marion");
  console.log("Verified the walk beyond the surveyed town,", houses, "buildings, step at its edge", worst.toFixed(3));
});
await check("the way from the University to the mill", () => {
  let prev = point(0);
  for (let i = 1; i <= Math.ceil(total * 10); i++) {
    let p = point(i / 10);
    assert(world.clear(...prev, ...p), "blocked near " + p);
    prev = p;
  }
  for (let i = 1; i < path.length; i++)
    assert(world.clear(...path[i - 1].slice(0, 2), ...path[i].slice(0, 2)));
  console.log("University to mill clear", total.toFixed(1), "metres");
});
await check("the way out on the wharf", () => {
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
});
// The mill is open. One walks up from the wharf, through the hall and over the stile to
// every station, and never through a wall, a machine or the edge of a floor.
await check("the walk through the mill", () => {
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
});
// Pick through the walk camera, including the current lens and canvas offset.
// A visible surface must agree with the walking model at that exact location.
await check("a double click finds ground and buildings", () => {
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
});
// James lies in the cutting that J shows, below the lots on both sides.
await check("James Street in its cutting", () => {
  for (const [x, y, z, off] of [[-222, -600, -43.9, .4], [-161, -604, -36.4, .8], [-124, -599, -33.9, .8], [-24, -600, -20.5, .5]])
    assert(Math.abs(world.height(x, y) - z) < off, "James at x " + x);
  for (const [x, y, z] of [[-94, -584, -26.7], [-60, -584, -21.9], [-160, -615, -34.3]])
    assert(Math.abs(world.height(x, y) - z) < 0.8, "Lot beside James at x " + x);
  for (let x = -250; x < 20; x += 5)
    assert(world.height(x + 5, -600) > world.height(x, -600) - 0.3, "James falls at x " + x);
});
// Third passes the heights printed in 1888 and seen in BQ as far as Seneca, then the walk seen in V and X. The
// Horton house stands on the foot seen in BQ, V and U.
await check("Third Street and the campus", () => {
  for (const [y, z] of [[-136, -17.5], [-38, -16.05], [53, -16.6], [186, -17.5]])
    assert(Math.abs(world.height(-115, y) - z) < 0.35, "Third at y " + y);
  for (let y = -30; y < 180; y += 10)
    assert(world.height(-115, y + 10) < world.height(-115, y) + 0.3, "A rise on Third at y " + y);
  for (const [x, y, z] of [[-94.8, 36.9, -15.7], [-131.7, 97.6, -17.5], [-134, 20, -18.7], [-90, -16, -13.9]])
    assert(Math.abs(world.height(x, y) - z) < 0.7, "Foot at " + [x, y]);
  for (const x of [-143, -120, -109, -99, -90, -80, -73])
    for (const y of [-90, -70.5, -40.5, 12.5, 40.5, 57]) {
      ray.set(new t.Vector3(x, world.height(x, y) + 3, -y), new t.Vector3(0, -1, 0));
      const near = ray.intersectObject(campus.getObjectByName("land"))
        .some((hit) => Math.abs(hit.point.y - world.height(x, y) + 0.05) < 0.17);
      assert(near, "Campus ground at " + [x, y]);
    }
});
// Check the entire Cherry branch in both directions, including the exact
// endpoints and the three cross streets.
await check("the ways to the houses", () => {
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
});
// Every named start in the page, register and notes must resolve, stand on
// open ground and have clear legs both ways along its way there on foot.
await check("the named places", () => {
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
});
// Uphill entrances should stand clear of the ground after interpolation
// across the same terrain triangles the walker uses.
await check("doors above the ground", () => {
  for (const [x, y, sill] of [
    [-129.57, 488.74, 0.174],
    [-136, 486.3, 0.174],
    [-196, 488, 2.24],
    [-189.25, 514.08, 5.785],
  ]) {
    assert(world.height(x, y) < sill - 0.1, "Buried door near " + x + "," + y);
  }
});
await check("streets, fences and sidewalks", () => {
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
});
await check("Denny Hill", () => {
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
});
await check("Cherry Street", () => {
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
});
// Columbia and Cherry were graded. From one stretch of 12 m to the next the
// roadway may ease into another slope, but it has no steps, and both reach the
// heights printed at the crossings (Sanborn 1888 and 1893, feet).
await check("even grades on Columbia and Cherry", () => {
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
});
// The gulch, by the heights circled on the Sanborn sheet of 1888, with the
// trestle on Jefferson over it and water that runs down to Fourth.
await check("the gulch", () => {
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
  // It was filled in the autumn of 1890, and then the place is no gulch any more.
  const { filled } = map.place.gulch;
  assert.equal(lives.during(filled - .01, () => region({ x: 45, y: -668 }, world)), "The Gulch");
  assert.notEqual(lives.during(filled, () => region({ x: 45, y: -668 }, world)), "The Gulch");
  console.log("Even grades on Columbia and Cherry, and the gulch from Eighth to Fourth, checked");
});
// Verify the two relief grids and guard against an accidental azimuth
// reversal or a return of modern port fill in front of the wharf cameras.
await check("the far country and the plants", async () => {
  function elevationGrid(name) {
    const { bytes: b, meta: { x, y, step } } = headed("public/distance/" + name + ".gz");
    const offset = b.indexOf(10) + 1;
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
    // planting.json has what a photograph shows with its years, here as the rows sown first.
    const sown = JSON.parse(fs.readFileSync("data/planting.json"));
    for (const row of sown) assert(row.sources?.some((s) => /^photograph /.test(s)), row.id + " names no photograph");
    const planted = map.foliage.slice(0, map.sown.length);
    for (const [, x, y] of planted) assert(sown.some((r) => (r.at ?? []).some(([a, b]) => Math.hypot(a - x, b - y) < 0.45)), "No record of the plant at " + [x, y]);
    const placed = (kind, x, y) => planted.some((p) => p[1] === x && p[2] === y) || yards.landmarks.some((g) => g.rows.some(([, a, b]) => Math.hypot(a - x, b - y) < 0.1)) ||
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
});
finish("The walk");
