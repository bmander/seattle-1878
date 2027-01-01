// The photographs and their cameras: that the town lies where the survey and the hand picks have
// it in the scans, the wires in the air, the search from a spot, and the outlines of buildings.
import assert from "node:assert/strict";
import fs from "node:fs";
import * as t from "three";
import { beacon } from "../src/beacon.js";
import { toScene } from "../src/coords.js";
import { landing, walkHit } from "../src/hop.js";
import { evidence } from "../src/survey/buildings.js";
import { photos } from "../src/survey/controls.js";
import { initial as fitStart, camera as fitCamera, projection as fitProject } from "../src/survey/fitGeometry.js";
import { blocked, funnels, labelPoint, makeHighlight, makeWires } from "../src/survey/funnels.js";
import { frustum, photoLens, projectPoint, toWorld } from "../src/survey/photoGeometry.js";
import { buildingFaces, silhouette, outlines } from "../src/survey/silhouette.js";
import { photosAtSpot, frameSpot, sightlineBlocked } from "../src/survey/spotPhotos.js";
import { check, finish } from "./kit/check.mjs";
import { read } from "./kit/files.mjs";
import { site260 } from "./kit/marks.mjs";
import { baseScene, campus, map, ray, uv, world } from "./kit/town.mjs";

await check("S260 in three photographs", () => {
  for (const letter of ["W","AR","Z"]) {
    const q = fitCamera(photos.find(p=>p.letter===letter));
    const m = q.marks.find(m=>m.i===312);
    const pixel = fitProject(site260,fitStart(site260),q)["East peak"];
    // AR stands at the window of BO and X, where the fence and the pole of the yard put it. Its print
    // has this house 0.9 m to the side of where W and Z cross. See docs/research/moore-panorama-1872.md.
    assert(Math.hypot(pixel[0]-m.obs[0]*q.w,pixel[1]-m.obs[1]*q.h)<(letter==="AR"?17:4),letter);
  }
});
await check("a gable for reference only", () => {
  for (const letter of ["P","AU"]) {
    const ridge = photos.find(q => q.letter === letter).marks.find(m => m.i === 178);
    assert.equal(ridge.modeled, false, "Disputed white gable is a reference only");
  }
});
// Fixed metre-scale geometry, including an off-screen apex, distant stations
// and the normal camera clipping planes. Walking and zoom never change the VBO.
await check("the wires of the cameras", () => {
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
});
// The funnel under the mouse has its edges in one buffer that is written again for each, and its
// date over the upper edge of the picture, or what is in view of it.
await check("the funnel under the mouse", () => {
  const camera = new t.PerspectiveCamera(60,1,.075,1800);
  const station=(cam,ahead=1)=>({cam,axes:[[ahead,0,0],[0,0,1],[0,ahead,0]],aspect:1.4,fov:31});
  const {visible,update}=makeWires(camera,[station([0,20,0]),station([4,40,0]),station([0,2,0],-1)]);
  update();
  const {mesh,show}=makeHighlight(), {data}=mesh.geometry.attributes.instanceStart;
  assert(!mesh.visible);
  show(visible[1]);
  assert(mesh.visible && !mesh.material.depthWrite);
  assert.equal(mesh.geometry.instanceCount,8);
  assert.deepEqual([...data.array.slice(0,3)],visible[1].apex.toArray());
  assert.deepEqual([...data.array.slice(4*6,4*6+3)],[...new Float32Array(visible[1].vertices[1].toArray())]);
  show(null);
  assert(!mesh.visible);
  const flat=v=>v.clone().project(camera), near=(a,b)=>assert(Math.abs(a-b)<1e-9,`${a} is not ${b}`);
  // In full view it stands over the middle of the upper edge.
  for(const row of visible.slice(0,2)){
    const [,l,r]=row.vertices.map(flat),at=labelPoint(camera,row);
    near(at.x,(l.x+r.x)/2);
    near(at.y,l.y);
  }
  // One that points at the eye has its picture behind it. What shows still gets the label.
  const facing=labelPoint(camera,visible[2]);
  assert(Math.abs(facing.x)<=1+1e-9 && facing.y>0 && facing.y<=1+1e-9);
  // Of an edge that leaves the view, the middle of the part within counts.
  camera.rotation.y=-.55;
  update();
  const [,l,r]=visible[0].vertices.map(flat),cut=labelPoint(camera,visible[0]);
  assert(l.x<-1 && r.x>-1);
  near(cut.x,(r.x-1)/2);
  // Close behind the lens every edge can be out of view.
  camera.rotation.y=0;
  camera.fov=10;
  camera.position.set(0,0,-20.6);
  camera.updateProjectionMatrix();
  update();
  assert.equal(labelPoint(camera,visible.find(r=>r.i===0)),null);
});
// From inside a funnel, clicks and the mouse go through it to what lies beyond.
await check("inside a funnel", () => {
  const camera = new t.PerspectiveCamera(60,1,.075,1800), scene = new t.Scene(), opened = [];
  const station=d=>({cam:[0,d,0],axes:[[1,0,0],[0,0,1],[0,1,0]],aspect:1.4,fov:60,centre:[.5,.7]});
  const label={}, elements={photos:{checked:true},cameraLabel:label}, before=globalThis.document;
  globalThis.document={querySelector:()=>({hidden:false}),getElementById:id=>elements[id]};
  try {
    const domElement={clientWidth:800,clientHeight:800,style:{}};
    const wires=funnels({camera,renderer:{domElement},scene},[station(0),station(20)],i=>opened.push(i),()=>{});
    const at=z=>{ camera.position.z=z; wires.draw(); return wires.visible.map(r=>r.inside); };
    label.style={};
    // Before the lens of the first, both take clicks. The nearer one comes first.
    assert.deepEqual(at(3),[false,false]);
    assert(wires.enter(400,400) && opened.pop()===0);
    wires.hover(400,400);
    assert.equal(domElement.style.cursor,"pointer");
    // Inside it, a click opens the second one through it, and beside that one nothing.
    assert.deepEqual(at(-4),[true,false]);
    assert.equal(wires.pick(400,400).row.i,1);
    assert(wires.enter(400,400) && opened.pop()===1);
    assert(!wires.enter(400,790) && !opened.length);
    wires.hover(400,790);
    assert(label.hidden && domElement.style.cursor==="");
    assert(wires.lines.visible && wires.lines.geometry.drawRange.count===32);
    // Turned round to the lens, still nothing. Past the picture it takes clicks again.
    camera.rotation.y=Math.PI;
    assert.deepEqual(at(-4),[true]);
    assert(!wires.enter(400,400));
    assert.deepEqual(at(-9),[false]);
    assert(wires.enter(400,400) && opened.pop()===0);
  } finally {
    globalThis.document=before;
  }
});
// A photo search uses the entire solved catalog, including cameras behind
// the walker. The ground point must coincide with the rendered lens.
await check("the photographs of a spot", () => {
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
});
// The same four image rays must hit the corners of the floating scan and
// all measured features must still align inside a full-window projection.
await check("the scans in the air", () => {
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
});
// A double click on a photograph leads to the ground at that place of the scan, also where one has
// zoomed in and the print does not fill the page.
await check("the ground in a photograph", () => {
  const camera=new t.PerspectiveCamera(60,1,.15,1800), width=1010, screenW=1280, screenH=760;
  const scene=new t.Scene(), rect={left:0,top:0,width:screenW,height:screenH}, canvas={getBoundingClientRect:()=>rect};
  scene.children=[campus,baseScene];
  let found=0, blocked=0;
  for(const letter of ["M","F","Z"]) for(const crop of [{left:0,top:0,scale:1},{left:.3,top:.45,scale:2}]) {
    const q=photos.find(p=>p.letter===letter), box={x:131,y:47,width,screenW,screenH};
    photoLens(camera,{...q,crop},box);
    camera.updateMatrixWorld();
    for(let u=.35;u<.8;u+=.1) for(let v=.5;v<.95;v+=.1) {
      const x=box.x+(u-crop.left)*width*crop.scale, y=box.y+(v-crop.top)*width*crop.scale/q.aspect;
      const at=landing(walkHit({scene,camera},canvas,x,y),world);
      if(!at){blocked++;continue;}
      found++;
      const back=projectPoint(q,[...at,world.height(...at)]);
      // The feet stand up to 0.28 m from the drawn ground, which shows more the nearer it is.
      const far=Math.hypot(at[0]-q.cam[0],at[1]-q.cam[1]), slack=.3/far/Math.tan(q.fov*Math.PI/360)+1e-6;
      assert(Math.abs(back[0]-u)<slack && Math.abs(back[1]-v)<slack*q.aspect,`${letter} ${u} ${v}: ${back}`);
    }
  }
  assert(found>20 && blocked>20,`${found} on open ground, ${blocked} on walls`);
  console.log(`Verified ${found} places to jump to in three photographs, and ${blocked} that walls or the sky hide`);
});
// The outline of a building on a scan that lists it.
await check("the outlines of buildings", () => {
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
  console.log('Verified all '+photos.length+' camera funnels and cropped photographic overlays on desktop and mobile.');
});
await check("every photograph has its letter", () => {
  assert.equal(photos.map((p) => p.letter).join(""), "ABCDEFGHIJKLMNOPQRSTUVWXYZAAABACADAEAFAGAHAIAJAKALAMANAOAPAQARASATAUAVAWAXAYAZBABB");
});
// The road should sit about one floor above the wharf. Check the
// actual rendered terrain against the runtime collision surface.
await check("cameras stand above the street", () => {
  for (const q of photos.filter((q) => ["C", "E"].includes(q.letter))) {
    const [x, y, z] = q.cam;
    const above = z - world.height(x, y);
    assert(above > 1.35 && above < 1.65, "Street camera height " + above);
    console.log(q.title, above.toFixed(2), "m above street");
  }
});
// Both Cherry views measure the same five modeled controls. They stay at the
// same XYZ positions as the corresponding panorama features.
await check("the points of Cherry Street", () => {
  for (const i of [175, 211, 224, 266, 333]) {
    const marks = photos.slice(16, 18).map((q) => q.marks.find((m) => m.i === i));
    assert(marks.every((m) => m.modeled));
    assert.deepEqual(marks[0].xyz, marks[1].xyz);
  }
});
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
await check("the windows and steps of the school", () => {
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
});
await check("every photograph against the model", () => {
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
        // The roofs were solved with AR 7 m farther north, before it went to the window of the Moore house.
        assert(Math.hypot(px-picks[i][0],py-picks[i][1])<(q.letter==="AR"?7.2:5),"Check Main roof outline "+i);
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
});
// Check the rendered relief after packing, in the same coordinate frame
// used for the photo funnels. A second, coarse hill cannot cover this cell.
await check("Beacon Hill from AU", () => {
  const buffer = read("public/distance/beacon.gz");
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
  // Point 45 is known from AU alone, which does not say how far off it is. CG, CH and BX give
  // the place, 4 m nearer the shore: see docs/research/beacon-panorama.md. It has to lie on
  // the mark in AU all the same.
  const solved={45:[-4.98,-1525.3,-30.59]};
  for(const [id,xyz] of Object.entries(solved)){
    const mark=camera.marks.find(m=>m.i===+id), [u,v,far]=camera.axes.map(a=>a.reduce((sum,k,i)=>sum+k*(xyz[i]-camera.cam[i]),0));
    const lens=.5/Math.tan(camera.fov*Math.PI/360), high=967/1500;
    const off=Math.hypot(.5+lens*u/far-mark.obs[0],(.5-lens*v/far/high-mark.obs[1])*high)*1500;
    assert(off<2,"Beacon Hill roof "+id+" is "+off+" px from its mark in AU");
  }
  for(const id of [28,29,30,31,289,287,288,38,41,42,44,45]){
    const aim=toWorld(solved[id]??camera.marks.find(m=>m.i===id).xyz);
    let nearest=Infinity;
    const p=new t.Vector3();
    for(let i=0;i<geometry.attributes.position.count;i++){
      if(geometry.attributes.kind.getX(i)<=0)continue;
      nearest=Math.min(nearest,p.fromBufferAttribute(geometry.attributes.position,i).distanceTo(aim));
    }
    assert(nearest<.65,"Beacon Hill roof "+id+" offset "+nearest);
  }
  console.log("AU camera clearance",ground.distance.toFixed(3),"m and 12 hillside roof controls verified");
});
// Native scan diagnostics are distinct from the scaled fitting-tool picks.
await check("the study of Marion Street", () => {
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
});
finish("The photographs");
