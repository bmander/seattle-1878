// The register of the buildings, its map and the research behind each of them.
import assert from "node:assert/strict";
import fs from "node:fs";
import * as t from "three";
import { buildingAt, evidence } from "../src/survey/buildings.js";
import { photos } from "../src/survey/controls.js";
import { camera as fitCamera } from "../src/survey/fitGeometry.js";
import { projectPoint } from "../src/survey/photoGeometry.js";
import { researchFor } from "../src/survey/research.js";
import { check, finish } from "./kit/check.mjs";
import { meshes } from "./kit/files.mjs";
import { map, northWalk, onSurface, sides, uv, world } from "./kit/town.mjs";

await check("the story of a later building", () => {
  const later = (about) => researchFor({ id: "CO0286", later: { about } }, []).summary;
  assert.equal(later("Five houses in one row."), "Five houses in one row.");
  assert.match(later(undefined), /footprint is estimated/);
});
// Check the entire research index, including both versions of Mill Street.
await check("the research index", () => {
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
});
// Test every point-to-camera link, including multiple marks in one photo.
await check("every point leads to its cameras", () => {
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
});
// Keep the map, geometry, source index and downloadable register in sync.
await check("the map, the register and the sources agree", () => {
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
  const [tile]=meshes("public/coast/"+early[0]+".bin", sides);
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
});
finish("The register");
