import { createHash } from "node:crypto";
import {
  copyFileSync as copy,
  cpSync,
  existsSync,
  mkdirSync as mkdir,
  readFileSync as read,
  writeFileSync as write,
} from "node:fs";
import { gunzipSync } from "node:zlib";
import { build } from "esbuild";
import { marked } from "marked";
import { camera, sites as fitSites, newDraft, validateDraft } from "./src/fitGeometry.js";
import { refit } from "./src/fitSolver.js";
import { pointTrips } from "./src/peninsula.js";
import { projectPoint } from "./src/photoGeometry.js";
import { chapters } from "./src/research.js";
import { pack as packGround } from "./src/later/ground/bake.js";
import { gather, landmarks, modelNames, packed } from "./later/bundle.mjs";

const dir = "dist/";
mkdir(dir, { recursive: true });
const readJSON = (file) => JSON.parse(read(file, "utf8"));
// Fill the /*NAME*/ slot of a study page with its data. The page then works
// offline. Escaping "<" keeps the data from closing its script element.
function page(source, name, slot, data) {
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  write(dir + name, read(source, "utf8").replace("/*" + slot + "*/", () => json));
}
// Name a script by its contents, so a cached copy never outlives a release.
const versioned = (name) =>
  name + "?v=" + createHash("sha256").update(read(dir + name)).digest("hex").slice(0, 10);
for (const f of ["grounds.bin", "roads.jpg"]) copy("public/" + f, dir + f);
mkdir(dir + "overlook", { recursive: true });
copy("public/overlook/print.webp", dir + "overlook/print.webp");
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
  define: { LATER: String(existsSync("src/later/index.js")) },
  bundle: true,
  write: false,
  format: "iife",
  target: "es2020",
  minify: true,
  plugins: [landmarks],
});
const js = result.outputFiles[0].text;
write(dir + "viewer.js", js);
const { sheet, aspect } = readJSON("public/overlook/camera.json");
const sheetRule = ":root{" + Object.entries({ ...sheet, aspect }).map(([k, v]) => `--sheet-${k}:${v}`).join(";") + "}\n";
// The sounds of the engines and of the mill run in a thread of their own.
for (const [entry, file] of [["engineVoice", "engine-voice"], ["millVoice", "mill-voice"]])
  await build({ entryPoints: [`src/${entry}.js`], bundle: true, minify: true, format: "iife", target: "es2020", outfile: dir + file + ".js" });
const html = read("src/index.html", "utf8").replace(
  "/*CSS*/",
  () =>
    sheetRule + ["node_modules/leaflet/dist/leaflet.css", "src/style.css", "src/cab.css", "src/manual.css"].map((f) => read(f, "utf8")).join("\n"),
);
write(
  dir + "index.html",
  html.replace("<script>/*APP*/</script>", `<script src="${versioned("viewer.js")}"></script>`),
);
// The later town: its records in one file, and a page that shows its models alone.
mkdir(dir + "later", { recursive: true });
const later = gather("later/records/", modelNames());
for (const problem of later.problems.slice(0, 40)) console.warn("later/records/" + problem);
if (later.problems.length > 40) console.warn(`and ${later.problems.length - 40} more problems in later/records/`);
write(dir + "later/city.gz", packed(later.records));
copy("later/samples/gallery.json", dir + "later/gallery.json");
await build({ entryPoints: ["src/later/gallery.js"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: dir + "gallery.js", plugins: [landmarks] });
write(dir + "later.html", read("src/later.html", "utf8").replace("/*APP*/", () => versioned("gallery.js")));
for (const folder of ["sound", "coast", "survey", "distance"])
  cpSync("public/" + folder, dir + folder, { recursive: true });
cpSync("later/fleet.json", dir + "later/fleet.json");

// Streets, wharves, rails and clearings after 1878, for src/later/ground.js.
write(dir + "later/ground.gz", packGround());

// Share the decoded walking surfaces with the street section. Embed the
// small schedule so the exported diagram also works independently offline.
const {place,inventory}=JSON.parse(gunzipSync(read("public/coast/index.gz")));
const {grade,commercialWalks,hotelWalk,origin,angle,bankStep,bankWalkAO}=place;
const block28=inventory.filter(q=>q.district==="Front & James")
  .concat(inventory.filter(q=>q.id==="S202" || q.id==="S382"));
page("src/block28.html","survey/block28/index.html","SITES",block28);
const sites=inventory.filter(q=>q.district==="Commercial Street"||["S104","S105","S384"].includes(q.id));
page("src/commercial.html","commercial.html","SCHEDULE",
  {grade,commercialWalks,hotelWalk,origin,angle,bankStep,bankWalkAO,sites});
copy("src/felker.html",dir+"felker.html");

// Local plan drawn from the walkable meshes. Store only bank contours, not
// the elevation grid, so this study can load without WebGL or a tile server.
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
page("src/peninsula.html","peninsula.html","DATA",plan);

copy("src/fit.css",dir+"fit.css");
await build({entryPoints:["src/fit.js"],bundle:true,minify:true,target:"es2020",outfile:dir+"fit.js"});
write(dir+"fit.html",read("src/fit.html","utf8").replace("/*APP*/",()=>versioned("fit.js")));

// Reproduce the editor's initial draft for inspection and offline exchange.
const views = readJSON("public/survey/controls.json").photos.map(camera);
// Keep the local observations separate from the shared camera measurements.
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
page("src/block31.html","survey/block31.html","STUDY",block31);

for (const [id, site] of Object.entries(fitSites)) {
  if (!site.picks) continue;
  const draft = validateDraft(newDraft(id, views), views);
  draft.params = refit(draft, views);
  write(dir + "survey/" + id + "-fit.json", JSON.stringify(draft, null, 2) + "\n");
}

// Use the same field notes in the walk and in the project documentation.
// These are checked-in sources, never content supplied at runtime.
cpSync("public/research", dir, {recursive:true});
const marion = readJSON("public/survey/marion.json");
marion.sizes = readJSON("public/survey/thumb/sizes.json");
marion.controls = Object.fromEntries(inventory.filter(s=>marion.studies[s.id]).map(s=>[s.id,s.controls[0]?.id]));
page("src/marion.html","Marion.html","STUDY",marion);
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
