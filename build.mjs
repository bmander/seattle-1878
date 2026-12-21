import { build } from "esbuild";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync as mkdir,
  copyFileSync as copy,
} from "node:fs";
const dir = "dist/";
mkdir(dir, { recursive: true });
const files = ["grounds.bin", "university.jpg"];
for (const f of files) copy("public/" + f, dir + f);
for (const [font, weight, file] of [
  ["source-serif-4", 400, "serif"],
  ["manrope", 600, "sans"],
]) {
  copy(
    "node_modules/@fontsource/" + font + "/files/" + font + "-latin-" + weight + "-normal.woff2",
    dir + file + ".woff2",
  );
}
const license = ["three", "leaflet", "fflate", "@fontsource/manrope", "@fontsource/source-serif-4"]
  .map((k) => k + "\n" + read("node_modules/" + k + "/LICENSE", "utf8"))
  .join("\n\n");
write(dir + "licenses.txt", license);
const result = await build({
  entryPoints: ["src/main.js"],
  bundle: true,
  write: false,
  format: "iife",
  target: "es2020",
  minify: true,
});
const js = result.outputFiles[0].text;
write(dir + "viewer.js", js);
const html = read("src/index.html", "utf8").replace(
  "/*CSS*/",
  () =>
    read("node_modules/leaflet/dist/leaflet.css", "utf8") + "\n" + read("src/style.css", "utf8"),
);
write(
  dir + "index.html",
  html.replace("<script>/*APP*/</script>", '<script src="viewer.js?v=block28a"></script>'),
);
import { cpSync } from "node:fs";
cpSync("public/sound","dist/sound",{ recursive: true });
cpSync("public/coast", "dist/coast", { recursive: true });
cpSync("public/survey", "dist/survey", { recursive: true });

cpSync("public/distance", "dist/distance", { recursive: true });

// Share the decoded walking surfaces with the street section. Embed the
// small schedule so the exported diagram also works independently offline.
import { gunzipSync } from "node:zlib";
const {place,inventory}=JSON.parse(gunzipSync(read("public/coast/index.gz")));
const {grade,commercialWalks,hotelWalk,origin,angle,bankStep,bankWalkAO}=place;
const block28=inventory.filter(q=>q.district==="Front & James")
  .concat(inventory.filter(q=>q.id==="S202" || q.id==="S382"));
write(dir+"survey/block28/index.html",read("src/block28.html","utf8").replace("/*SITES*/",()=>
  JSON.stringify(block28).replaceAll("<","\\u003c")));
const sites=inventory.filter(q=>q.district==="Commercial Street"||["S104","S105","S384"].includes(q.id));
write(dir+"commercial.html",read("src/commercial.html","utf8").replace("/*SCHEDULE*/",()=>
  JSON.stringify({grade,commercialWalks,hotelWalk,origin,angle,bankStep,bankWalkAO,sites}).replaceAll("<","\\u003c")));
copy("src/felker.html",dir+"felker.html");

// Local plan drawn from the walkable meshes. Store only bank contours, not
// the elevation grid, so this study can load without WebGL or a tile server.
import {pointTrips} from "./src/peninsula.js";
const south = place.peninsula;
function contour(level){
 const left=[],right=[];
 for(const g of [south.north,south]){
  for(let j=g.vs.length-1;j>=0;j--){
   const row=g.grid[j], a=row.findIndex(h=>h>level),b=row.findLastIndex(h=>h>level);
   if(a<0)continue;
   const edge=(i,d)=>g.us[i+d]===undefined?g.us[i]:
       +(g.us[i]+(g.us[i+d]-g.us[i])*(level-row[i])/(row[i+d]-row[i])).toFixed(2);
   left.push([edge(a,-1),-g.vs[j]]);right.push([edge(b,1),-g.vs[j]]);
  }
 }
 return left.concat(right.reverse());
}
const peninsulaSites=inventory.filter(i=>i.id>="S406"&&i.id<="S424").map(i=>({
 ...i,parts:i.parts.map(([x,y,w,d,a])=>{
   const X=x-origin[0],Y=y-origin[1];
   return [X*Math.cos(angle)+Y*Math.sin(angle),X*Math.sin(angle)-Y*Math.cos(angle),w,d,(angle-a)*180/Math.PI]
 })
}));
const plan={sites:peninsulaSites,levels:[-54.65,-53.5,-52,-50.48].map(contour),
  routes:pointTrips,trees:south.trees,paths:south.paths,rail:south.rail};
write(dir+"peninsula.html",read("src/peninsula.html","utf8").replace("/*DATA*/",()=>
 JSON.stringify(plan).replaceAll("<","\\u003c")));

copy("src/fit.html",dir+"fit.html");
copy("src/fit.css",dir+"fit.css");
await build({entryPoints:["src/fit.js"],bundle:true,minify:true,target:"es2020",outfile:dir+"fit.js"});

// Reproduce the editor's initial draft for inspection and offline exchange.
import { camera, sites as fitSites, newDraft, validateDraft } from "./src/fitGeometry.js";
import { refit } from "./src/fitSolver.js";
const views = JSON.parse(read("public/survey/controls.json", "utf8")).photos.map(camera);
// Keep the local observations separate from the shared camera measurements.
import { projectPoint } from "./src/photoGeometry.js";
const block31 = inventory.filter(s=>s.ridgePicks).map(({id,name,notes,ridgePicks,ridgePoint})=>{
  const plates = Object.entries(ridgePicks).map(([letter,[x,y,span,role]])=>{
    const q = views.find(v=>v.letter===letter);
    const {w,h,title,j,window} = q;
    const [u,v] = projectPoint(q,ridgePoint);
    const years = [window.captured_at_lower,window.captured_at_upper].map(d=>d?.slice(0,4));
    const date = !years[1] ? years[0]+" or later" : years[0]===years[1] ? years[0] : years.join("–");
    return {letter,title,date,file:j+".jpg",w,h,x,y,span,role,model:[u*w,v*h]};
  });
  return {id,name,notes,plates};
});
write(dir+"survey/block31.html",read("src/block31.html","utf8")
  .replace("/*STUDY*/",()=>JSON.stringify(block31).replaceAll("<","\\u003c")));

for (const [id, site] of Object.entries(fitSites)) {
  if (!site.picks) continue;
  const draft = validateDraft(newDraft(id, views), views);
  draft.params = refit(draft, views);
  write(dir + "survey/" + id + "-fit.json", JSON.stringify(draft, null, 2) + "\n");
}

// Use the same field notes in the walk and in the project documentation.
// These are checked-in sources, never content supplied at runtime.
import { marked } from "marked";
import { chapters } from "./src/research.js";
import { existsSync } from "node:fs";
cpSync("public/research", dir, {recursive:true});
const marion = JSON.parse(read("public/survey/marion.json","utf8"));
marion.sizes = JSON.parse(read("public/survey/thumb/sizes.json","utf8"));
marion.controls = Object.fromEntries(inventory.filter(s=>marion.studies[s.id]).map(s=>[s.id,s.controls[0]?.id]));
write(dir+"Marion.html",read("src/marion.html","utf8")
  .replace("/*STUDY*/",()=>JSON.stringify(marion).replaceAll("<","\\u003c")));
const sections = new Map();
for (const section of read("README.md","utf8").split(/^#{2,4} /m)) {
  const [heading, ...body] = section.split("\n");
  sections.set(heading.trim(),body.join("\n").trim());
}
const notes = {};
for (const site of inventory.concat(place.millPhases.early)) {
  for (const name of chapters(site)) {
    if (notes[name]) continue;
    const section = sections.get(name);
    if (!section) throw Error("Missing research section " + name);
    const html = marked.parse(section.replaceAll("http://127.0.0.1:3000/", "./")
      .replaceAll("](public/", "]("));
    for (const [,url] of html.matchAll(/href="([^"]+)"/g)) {
      if (!url.startsWith("https://") && !existsSync(dir + url.split(/[?#]/)[0]))
        throw Error("Missing study link " + url);
    }
    notes[name] = html.replaceAll('<a href=', '<a target="_blank" rel="noopener" href=');
  }
}
write(dir+"research.json",JSON.stringify(notes));
