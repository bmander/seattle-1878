// The low town and the shore of 1878 on foot: Front Street with its stairs, the wharves and the
// ships, Mill and Commercial Street, the cove, and the point with its yards.
import assert from "node:assert/strict";
import fs from "node:fs";
import * as t from "three";
import { extend } from "../src/city.js";
import { prepareMill, millPhase, millSettings, BEFORE, GABLES, LOWER } from "../src/mill.js";
import { pointTrips, onPoint } from "../src/peninsula.js";
import { residences } from "../src/places.js";
import { point } from "../src/streetLines.js";
import { buildingAt, evidence } from "../src/survey/buildings.js";
import { photos } from "../src/survey/controls.js";
import { projectPoint, toWorld } from "../src/survey/photoGeometry.js";
import { makeTerrain } from "../src/terrain.js";
import { when } from "../src/time.js";
import { check, finish } from "./kit/check.mjs";
import { controls, measurements, railJoint } from "./kit/marks.mjs";
import { sounding } from "./kit/sounding.mjs";
import { LAVA, baseScene, campus, map, meta, onSurface, ray, uv, world } from "./kit/town.mjs";

// Front and Stewart. Climb each approach, then turn the gallery corner.
await check("Front and Stewart", () => {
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
});
// S260. Cross the boards, climb the stair and turn along the veranda.
await check("the house S260", () => {
  const {origin:[x,y],treads}=map.arthur;
  for(const ground of [world,extend({},map,LAVA)]) {
    const path=[[-310.75,141.2],[-310.75,y-3.67],[x+1.6,y-3.67],[x+1.6,y-7.8]];
    for(let i=1;i<path.length;i++) {
      assert(ground.clear(...path[i-1],...path[i]) && ground.clear(...path[i],...path[i-1]));
    }
    for(const [a,b,v,z] of treads) assert.equal(ground.height(x+(a+b)/2,y+v),z);
  }
});
// S072 retains its lower floor behind the raised Front Street walk.
await check("the Denny home", () => {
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
});
// S063 stands beyond the wall. Cross the inclined bridge, then turn
// north down to the double doors or climb west to the upper landing.
await check("the bridge to S063", () => {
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
});
// Front Street at Madison. Keep the S064 storefront on the raised grade
// and the stair continuous down to the low timber apron in both phases.
await check("Front Street at Madison", () => {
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
});
// Ships float at the tide, clear of the wharves and of each other.
await check("ships float clear", () => {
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
});
// The old fill and boardwalk must be absent even when looking down.
await check("the ground of Front Street", () => {
  for(const [x,y] of [[-321,-292],[-323,-268],[-321,-305]]) {
    ray.set(new t.Vector3(x,-41,-y),new t.Vector3(0,-1,0));
    assert(!ray.intersectObjects(baseScene.children).some(hit=>hit.point.y>-54.5));
  }
  for(const [a,b,v] of map.arthur.treads) onSurface(map.arthur.origin[0]+(a+b)/2,map.arthur.origin[1]+v);
  for(const [a,b] of map.dennyhome.treads) onSurface(map.dennyhome.origin[0]+(a+b)/2,map.dennyhome.origin[1]);
  for(const [a,b,c,d] of map.hallDeck) onSurface((a+c)/2,(b+d)/2);
  for(const [a,b,c,d] of map.baxterDeck) onSurface((a+c)/2,(b+d)/2);
  onSurface(-315,-240);
});
// Cross both ramps, the inside trestle and the working aprons. The south board barn stands
// where AY and W cross, and leaves a strip of the apron along its west side.
await check("the wharves at Seneca", () => {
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
});
// The beach and the narrow board return are walkable in both timelines.
// Check against decoded triangles so a misordered deck bounds array can't
// turn the whole hillside into a level platform.
await check("the beach", () => {
  const [x,y,,,,,,via]=residences.get("strand");
  assert.deepEqual(via.slice(4,4+map.strand.path.length),map.strand.path);
  const route = [[-310.75,141.2], ...via.slice(3), [x,y], [-399,136], [-401,143], [-392,144],
    [-377.9,143],[-377.9,127],[-375.1,126],[-375.1,124.7],[-378,124.7],[-380.5,124.7],[-383,125.3],[-397,125.4],[-397,131.3],[-388,131.3]];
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
    assert(!ground.valid(-420,128) && !ground.valid(-440,145));
    assert(ground.valid(-397,128));
  }
  console.log("Front Street bluff, beach, landing and five shore estimates checked");
});
// Our Lady of Good Help. The same physical spire must be visible in
// all three in-app cameras, independently of the ground underneath it.
await check("Our Lady of Good Help and the creek", () => {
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
  // The street is solid over the creek, which runs under it in a culvert.
  const [west,east,south,north,top] = map.place.creek.bridge, half = (north-south)/2;
  for (const v of [south+.7,-89,north-.7]) assert(world.height(...uv(341,v))===top && world.valid(...uv(341,v)),"Fill over the culvert at "+v);
  for (const [u,v] of map.place.creek.profile.filter(([,v]) => v===-94 || v===-84)) assert(top>world.height(...uv(u,v))+.5,"No creek beside the fill at "+v);
  assert(west<339 && east>343,"The fill reaches both banks");
  // From the garden to the tidal outlet, check every metre of the
  // profile against the walkable ground and sample the actual water mesh.
  const {profile} = map.place.creek;
  let previous = Infinity;
  for(const [u,v,z] of profile){
    const [x,y] = uv(u,v);
    assert(z < previous, "Creek runs uphill at " + v);
    previous = z;
    if(Math.abs(v+89) <= half+.6) continue;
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
  console.log("S306 spire, gates, culvert and downhill channel to Gas Cove verified");
});
// Main continues from the lower town to the two-room school. Look
// for gaps in the two terrain joins, including the water under the planks.
await check("Main Street and the South School", () => {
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
});
// The gas works are an estimate. Test the visible roof group and the
// walk out to the berth without treating these rays as optical controls.
await check("the gas works", () => {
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
                  [679,327,"S050"],[249,324,"S451"],[355,380,"S452"],[739,476,"S453"],[795,494,"S453"]]],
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
});
// Walk up Mill, then check the sightline through the baked scene from K.
// This is a single-view estimate. Keep the pixel checks out of the shared solve.
await check("S449 on Mill Street", () => {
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
});
// The far landscape is the ground east of the walk. Slopes left in the town's
// mesh would bury the houses there.
await check("no old ground east of the walk", () => {
  const {position,ink}=baseScene.getObjectByName("base").geometry.attributes;
  let ground=0;
  for(let i=0;i<ink.count;i++)
    if(ink.getX(i)%64===41 && position.getX(i)>160 && -position.getZ(i)>-860 && -position.getZ(i)<700)ground++;
  assert.equal(ground,0,"Ground of the town's mesh east of the walk");
});
// Test the route, continuous walkable veranda and all three footprints.
await check("Felker House", () => {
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
});
// All peninsula branches must work on foot.
await check("the ways of the peninsula", () => {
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
});
// AS has no store S410, so it is later than the summer of 1880. The depot S419, the
// engine house S420, the cabin S421, the office S422 and the barn S1920 are not
// on the print. None stands in the walk of 1878. The depot was built over water,
// and the two stores of the print stand on the ground of S410, so that ground is
// closed all the same. The others leave open deck or ground.
await check("the yards and the coal wharf", () => {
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
  // The covered car on the north track is known from AS of the summer of 1880, and does not stand there before that year.
  const year=when.now;
  assert(world.valid(...uv(32.5,-373.7)),"No car stands there in 1878");
  when.set(1880.8);
  assert(!world.valid(...uv(32.5,-373.7)),"The car of 1880");
  when.set(year);
  console.log("All peninsula and South Second starts on rendered ground. All return legs clear both ways.");
});
// Commercial views are not an eye-height calibration set. O is a
// snow view, AO has a locked camera height and M and N may span grades.
await check("the step of the bank", () => {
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
});
// Check the full run of each Commercial sidewalk and access by stairs.
await check("the walks of Commercial Street", () => {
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
});
// Check both shop approaches and the full length of the new walks.
await check("the shops of Mill Street", () => {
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
});
// S384. Check the high plank walk, grade transitions and road in the
// decoded base scene, including both triangles on the sloping shoulder.
await check("the San Francisco Hotel", () => {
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
});
// Check the actual street wall, not just the positions of the two roof points.
await check("the Occidental Hotel", () => {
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
});
await check("Mill, Commercial and South Second", () => {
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
});
await check("Front Street and its wharf stairs", () => {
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
});
// This moves the ground and the shops of the meshes, so it comes last.
// Verify the same South Second lots, triangulated grade and occluders on
// foot and in P, even after opening AV or inspecting the later frontage.
await check("both frontages of Mill Street on both grades", () => {
  assert(!residences.has("millgable") && pointTrips.millgable);
  const earlyLots=JSON.parse(fs.readFileSync("public/survey/Seattle-Lava-Beds.geojson")).features;
  assert(map.place.millPhases.early.every(s=>pointTrips[s.walk]&&earlyLots.some(l=>l.id===s.id)));
  assert(!earlyLots.some(l=>map.place.millPhases.laterIds.includes(l.id)));
  const early=extend(makeTerrain(campus.getObjectByName("land"),meta.trees),map,LAVA);
  const apply=prepareMill(baseScene,map.place), below=sounding(baseScene.children);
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
    return below(...uv(u,v),-32);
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
});
finish("The waterfront");
