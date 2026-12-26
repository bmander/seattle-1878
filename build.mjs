import { createHash } from "node:crypto";
import {
  copyFileSync as copy,
  cpSync,
  existsSync,
  mkdirSync as mkdir,
  readdirSync,
  readFileSync as read,
  rmSync,
  statSync,
  writeFileSync as write,
} from "node:fs";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { deflateRawSync, gunzipSync, gzip, gzipSync } from "node:zlib";
import { build } from "esbuild";
import { marked } from "marked";
import { camera, sites as fitSites, newDraft, validateDraft } from "./src/survey/fitGeometry.js";
import { refit } from "./src/survey/fitSolver.js";
import { pointTrips } from "./src/peninsula.js";
import { projectPoint } from "./src/survey/photoGeometry.js";
import { chapters, titles, whole } from "./src/survey/chapters.js";
import { pack as packGround } from "./src/later/ground/bake.js";
import { bakeFirst } from "./src/first/bake.js";
import { gather, landmarks, lines, modelNames, packed } from "./src/later/bundle.mjs";
import { address } from "./src/bytes.js";
import { cut, ownersOf } from "./src/halves.js";
import { lives } from "./src/lives.js";
import { pack as packMeshes, packHill, packRelief } from "./src/repack.js";
import { pack as packTables, unpack as unpackTables } from "./src/tables.js";
import { FIRST, MILLED, REBUILT } from "./src/years.js";
import { tilesFrom } from "./src/city.js";
import { EXTRAS, FIRST_FILES, GONE_FILE, LATER_FILES, PICTURES, gablesOf, knownFile, streetFile, streetsFrom, tileFile } from "./src/files.js";
import { threshold } from "./src/places.js";
import { FROM, SQUARE } from "./src/later/ground/plan.js";
import { files as streetFiles, known } from "./src/later/ground/squares.mjs";
import { bake } from "./src/opening/bake.mjs";
import { FACES } from "./src/entry/faces.js";
import { keyOf } from "./src/entry/key.mjs";
import { photographs } from "./src/photographs/bundle.mjs";
import { offline } from "./src/offline/bake.mjs";

// The baked town is not in the repository, so it can be missing, or older than what it is made of.
const baked = "public/coast/index.gz";
if (!existsSync(baked)) {
  console.error("public/coast/ is empty. Bake the town first, which takes about three minutes:\n  pip install -r requirements.txt\n  python3 -m seattle.town");
  process.exit(1);
}
const age = (file) => statSync(file).mtimeMs;
const [newest] = ["seattle", "data"]
  .flatMap((folder) => readdirSync(folder, { recursive: true }).map((f) => folder + "/" + f))
  .filter((f) => /\.(py|json)$/.test(f) && !/^(seattle\/(blender|fits|studies|tools)|data\/first)\//.test(f))
  .sort((a, b) => age(b) - age(a));
if (age(newest) > age(baked)) console.warn(`${newest} is newer than the baked town. If it changes the town of 1878, run python3 -m seattle.town.`);

const dir = "dist/";
mkdir(dir, { recursive: true });
const readJSON = (file) => JSON.parse(read(file, "utf8")), readJSONgz = (file) => JSON.parse(gunzipSync(read(file)));
// Fill the /*NAME*/ slot of a study page with its data. The page then works
// offline. Escaping "<" keeps the data from closing its script element.
function page(source, name, slot, data) {
  const json = JSON.stringify(data).replaceAll("<", "\\u003c");
  write(dir + name, read(source, "utf8").replace("/*" + slot + "*/", () => json));
}
// Name a script by its contents, so a cached copy never outlives a release.
const versioned = (name) =>
  name + "?v=" + createHash("sha256").update(read(dir + name)).digest("hex").slice(0, 10);
copy("public/roads.jpg", dir + "roads.jpg");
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
  // The viewer and its crew, see src/crew.js. They share the pieces that both need.
  entryPoints: { viewer: "src/main.js", crew: "src/crew/worker.js" },
  define: { LATER: String(existsSync("src/later/index.js")) },
  bundle: true,
  write: false,
  format: "esm",
  splitting: true,
  outdir: dir,
  entryNames: "[name]",
  chunkNames: "code/[name]-[hash]",
  metafile: true,
  target: "es2020",
  minify: true,
  plugins: [landmarks],
});
// What only some views need is in files of its own, in code/. The page fetches the later town
// with its years, and the mill and the other houses with somebody near them.
rmSync(dir + "code", { recursive: true, force: true });
mkdir(dir + "code");
for (const { path, contents } of result.outputFiles) write(path, contents);
const pieces = Object.fromEntries(Object.entries(result.metafile.outputs).map(([path, piece]) => [path.slice(dir.length), piece]));
// A piece and all that it cannot start without.
function wholeOf(entry) {
  const files = new Set([Object.keys(pieces).find((file) => pieces[file].entryPoint === entry)]);
  for (const file of files) for (const { path, kind } of pieces[file].imports) if (kind === "import-statement") files.add(path.slice(dir.length));
  return [...files];
}
const viewerFiles = wholeOf("src/main.js"), without = (entry) => wholeOf(entry).filter((file) => !viewerFiles.includes(file));
// The address of the viewer has a version, so a piece that asked for it would start a second one.
if (Object.values(pieces).some(({ imports }) => imports.some(({ path }) => [dir + "viewer.js", dir + "crew.js"].includes(path)))) throw Error("A piece of the viewer imports viewer.js or crew.js.");
const zipped = (files) => files.reduce((sum, file) => sum + gzipSync(read(dir + file)).length, 0);
// The sounds of the engines, of the exchange, of the mill and of the power house run in a thread of their own.
const voices = [["engines/engineVoice", "engine-voice"], ["exchange/exchangeVoice", "exchange-voice"], ["house/houseVoice", "house-voice"], ["mill/millVoice", "mill-voice"], ["power/powerVoice", "power-voice"], ["streetcars/cableVoice", "cable-voice"], ["streetcars/electricVoice", "electric-voice"]];
for (const [entry, file] of voices.filter(([entry]) => existsSync(`src/${entry}.js`)))
  await build({ entryPoints: [`src/${entry}.js`], bundle: true, minify: true, format: "iife", target: "es2020", outfile: dir + file + ".js" });
const html = read("src/index.html", "utf8").replace(
  "/*CSS*/",
  () =>
    ["src/style.css", "src/engines/cab.css", "src/machinery/manual.css", "src/exchange/scanBook.css", "src/inventory.css"].map((f) => read(f, "utf8")).join("\n"),
);
// The building register, on the Sanborn maps.
await build({ entryPoints: ["src/survey/register.js"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: dir + "register.js" });
write(dir + "register.html", read("src/register.html", "utf8")
  .replace("/*CSS*/", () => ["node_modules/leaflet/dist/leaflet.css", "src/survey/register.css"].map((f) => read(f, "utf8")).join("\n"))
  .replace("<script>/*APP*/</script>", () => `<script src="${versioned("register.js")}"></script>`));
// The later town: its records in one file, and a page that shows its models alone.
mkdir(dir + "later", { recursive: true });
const later = gather("data/later/records/", modelNames());
for (const problem of later.problems.slice(0, 40)) console.warn("data/later/records/" + problem);
if (later.problems.length > 40) console.warn(`and ${later.problems.length - 40} more problems in data/later/records/`);
write(dir + "later/city.gz", lines(later.records));
copy("data/later/samples/gallery.json", dir + "later/gallery.json");
await build({ entryPoints: ["src/later/gallery.js"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: dir + "gallery.js", plugins: [landmarks] });
write(dir + "later.html", read("src/later.html", "utf8").replace("/*APP*/", () => versioned("gallery.js")));
for (const folder of ["books", "sound", "coast", "survey", "distance"])
  cpSync("public/" + folder, dir + folder, { recursive: true });
// The meshes of 1878 packed closer, see repack.js. The large one of the town goes into two files,
// see halves.js, and the index gets the years of each tile, so that the page can leave out what
// has nothing to show. Kept in build/ like the streets below.
{
  const city = readJSONgz("public/coast/index.gz"), years = (lives.load(city), lives.uniforms.lives.value.image.data);
  const reliefs = ["distance/shore.gz", "distance/ranges.gz"], meshes = ["grounds.bin", "distance/beacon.gz", ...reliefs, ...readdirSync("public/coast").filter((f) => f.endsWith(".bin")).map((f) => "coast/" + f)], key = createHash("sha256").update(read("src/repack.js")).update(read("src/halves.js")).update(read("src/tables.js")).update(read("src/weave.js")).update(String(REBUILT)).update(years).update(read(baked));
  for (const file of meshes) key.update(file).update(read("public/" + file));
  const name = "build/meshes/" + key.digest("hex").slice(0, 10);
  if (!existsSync(name + "/ready")) {
    console.log("Packing the meshes of 1878…");
    for (const folder of ["coast", "distance"]) mkdir(`${name}/${folder}`, { recursive: true });
    const shrink = promisify(gzip), keep = async (file, data) => write(`${name}/${file}`, await shrink(data, { level: 9 })), tileYears = {};
    // Hundredths of a year are enough, and never too short.
    const bound = (v, round) => Math.abs(v) < 1e4 ? round(100 * v) / 100 : null;
    const one = async (file) => {
      const data = read("public/" + file), whole = new Uint8Array(data[0] === 31 ? gunzipSync(data) : data);
      if (file === "distance/beacon.gz") return keep(file, packHill(whole));
      if (reliefs.includes(file)) return keep(file, packRelief(whole));
      if (file === "coast/base.bin") return Promise.all(cut(whole, (owner) => years[2 * owner + 1] > REBUILT).map((half, i) => keep(i ? GONE_FILE : file, packMeshes(half))));
      const tile = file.match(/^coast\/(.*_[12])\.bin$/)?.[1];
      if (tile) {
        const owners = new Set(JSON.parse(new TextDecoder().decode(whole.subarray(0, whole.indexOf(10)))).signOwners ?? []);
        for (const { index, own } of ownersOf(whole)) for (const corner of index) owners.add(own[corner]);
        const span = [bound(Math.min(...[...owners].map((o) => years[2 * o])), Math.floor), bound(Math.max(...[...owners].map((o) => years[2 * o + 1])), Math.ceil)];
        if (span.some((v) => v !== null)) tileYears[tile] = span;
      }
      return keep(file, packMeshes(whole));
    };
    // Few at a time, for each is large when unpacked.
    for (let i = 0; i < meshes.length; i += 8) await Promise.all(meshes.slice(i, i + 8).map(one));
    // The rest of the index says what the bake wrote, see tables.js.
    await keep("coast/index.gz", packTables({ ...city, tileYears }, (data) => deflateRawSync(data, { level: 6 }).length));
    write(name + "/ready", "");
  }
  for (const file of [...meshes, GONE_FILE, "coast/index.gz"]) copy(`${name}/${file}`, dir + file);
}
cpSync("data/later/fleet.json", dir + "later/fleet.json");
// The street cars, and the tracks that their lines are strung from.
cpSync("data/later/streetcars.json", dir + "later/streetcars.json");
cpSync("data/later/ground/carlines.json", dir + "later/carlines.json");

// Streets, wharves, rails and clearings after 1878, for src/later/ground.js.
const ground = packGround();
write(dir + "later/ground.gz", ground);

// The same made ready for the graphics card, one file for each square with much in it. The page
// fetches those around the eye and makes the others by itself. It takes half a minute, so the
// files are kept in build/ like the sightings below.
let streets;
{
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/later/ground/squares.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22" });
  const key = createHash("sha256").update(text).update(ground);
  for (const file of ["grounds.bin", "coast/index.gz", "distance/beacon.gz", "distance/shore.gz"]) key.update(read("public/" + file));
  const version = key.digest("hex").slice(0, 10), name = "build/streets/" + version;
  if (!existsSync(name + ".json")) {
    console.log("Laying the streets of the later town…");
    mkdir(name, { recursive: true });
    const squares = [];
    for (const [square, data] of streetFiles(ground)) {
      write(`${name}/${square}.gz`, gzipSync(data, { level: 9 }));
      squares.push(square);
    }
    write(name + ".json", JSON.stringify({ version, squares }));
  }
  streets = readJSON(name + ".json");
  copy(name + ".json", dir + "later/streets.json");
  rmSync(dir + "later/streets", { recursive: true, force: true });
  cpSync(name, dir + "later/streets", { recursive: true });
}

// The ground as it lay before the town was filled and graded, for src/first/.
mkdir(dir + "first", { recursive: true });
const { bytes: first, ...firstGround } = bakeFirst();
write(dir + "first/land.gz", first);

// What takes the longest in laying out the later ground and its houses, see known.js. It is kept
// in build/ as well, and its version goes with the list of the streets.
{
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/later/ground/squares.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22", plugins: [landmarks] });
  const key = createHash("sha256").update(text).update(ground).update(first).update(JSON.stringify(later.records));
  for (const file of ["grounds.bin", "coast/index.gz", "distance/beacon.gz", "distance/shore.gz"]) key.update(read("public/" + file));
  const version = key.digest("hex").slice(0, 10), name = `build/known/${version}.gz`;
  if (!existsSync(name)) {
    console.log("Measuring the ground of the later town…");
    mkdir("build/known", { recursive: true });
    write(name, gzipSync(known(ground, first, later.records), { level: 9 }));
  }
  copy(name, dir + "later/known.gz");
  streets.known = version;
  write(dir + "later/streets.json", JSON.stringify(streets));
}

// Which photographs show which building, for the panel of a building, which building stands at
// every place in a photograph, and the ground of the map. Drawing the town for every camera takes
// a minute, so the answers are kept in build/ for as long as the code, the records and the baked
// files that they come from stay the same.
{
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/survey/sightings.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22", plugins: [landmarks] });
  const key = createHash("sha256").update(text).update(JSON.stringify(later.records)).update(ground);
  for (const file of ["grounds.bin", "coast/base.bin", "coast/index.gz", "distance/beacon.gz", "distance/shore.gz"]) key.update(read("public/" + file));
  const name = "build/sightings/" + key.digest("hex").slice(0, 16);
  if (!existsSync(name + ".gz")) {
    console.log("Finding the buildings in every photograph…");
    mkdir(name, { recursive: true });
    write(name + ".mjs", text);
    const { sightings } = await import(pathToFileURL(name + ".mjs"));
    // Other threads pack one photograph while the next is drawn.
    const packing = [], keep = (file, data) => packing.push(promisify(gzip)(data, { level: 9 }).then((small) => write(`${name}/${file}.gz`, small)));
    const list = await sightings(later.records, new Uint8Array(gunzipSync(ground)), keep);
    await Promise.all(packing);
    write(name + ".gz", gzipSync(JSON.stringify(list), { level: 9 }));
  }
  copy(name + ".gz", dir + "survey/sightings.gz");
  cpSync(name, dir + "survey/seen", { recursive: true });
}
// All photographs, on a page of their own with a contact sheet and timelines.
const town = unpackTables(new Uint8Array(gunzipSync(read(dir + "coast/index.gz"))));
write(dir + "survey/photographs.gz", packed(photographs({ city: town, records: later.records, sightings: readJSONgz(dir + "survey/sightings.gz") })));
await build({ entryPoints: ["src/photographs/index.js"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: dir + "photographs.js" });
write(dir + "photographs.html", read("src/photographs.html", "utf8")
  .replace("/*CSS*/", () => read("src/photographs/style.css", "utf8"))
  .replaceAll("/*DATA*/", () => versioned("survey/photographs.gz"))
  .replace("/*APP*/", () => versioned("photographs.js")));

// The entry and the opening: scripts within the page, a worker that draws, and the town that it draws. The
// bar goes by the sizes of the files that it fetches, so those have to be there by now. Each
// comes with the year from which it is needed, 1 if only a visit without a link needs it, and
// the year from which it is needed no more.
{
  mkdir(dir + "opening", { recursive: true });
  write(dir + "opening/town.gz", bake(later.records, firstGround));
  const small = { bundle: true, minify: true, format: "iife", target: "es2022" };
  await build({ ...small, entryPoints: ["src/opening/stage.js"], outfile: dir + "opening.js" });
  const { at: [x, y], look: [yaw] } = threshold;
  const sent = [
    ...[...FIRST_FILES, gablesOf(town), ...PICTURES, ...EXTRAS].map((f) => [f, FIRST]),
    [GONE_FILE, FIRST, 0, REBUILT],
    ...[...LATER_FILES, knownFile(streets.known)].map((f) => [f, FROM]),
    ...tilesFrom(town, { x, y, yaw }).map(({ id, from, until }) => [tileFile(id), Math.max(FIRST, from), 1, ...until < Infinity ? [until] : []]),
    ...streetsFrom(streets.squares, SQUARE, [x, y]).map((name) => [streetFile(name, streets.version), FROM, 1]),
  ].map(([file, ...when]) => [address(file), statSync(dir + file.split("?")[0]).size, ...when]);
  // Servers pack scripts on the way. The viewer counts with all that it cannot start without.
  const mill = without("src/mill/order.js"), town1893 = without("src/later/all.js");
  sent.unshift([versioned("viewer.js"), zipped(viewerFiles), FIRST],
    // What both need is listed once.
    ...mill.map((file) => [file, zipped([file]), MILLED[0], ...town1893.includes(file) ? [] : [0, MILLED[1]]]),
    ...town1893.filter((file) => !mill.includes(file)).map((file) => [file, zipped([file]), FROM]));
  // A script within the page, with some names in it that only the build knows.
  const inline = async (file, names) => {
    const define = Object.fromEntries(Object.entries(names).map(([name, value]) => [name, JSON.stringify(value)]));
    const { outputFiles: [{ text }] } = await build({ ...small, entryPoints: [file], write: false, define });
    return text.trim().replaceAll("</script", "<\\/script");
  };
  // The picture with which a visit without a link opens. picture.mjs has taken it.
  mkdir(dir + "entry", { recursive: true });
  for (const { name } of FACES) copy(`src/entry/${name}.webp`, `${dir}entry/${name}.webp`);
  const picture = readJSON("src/entry/picture.json"), face = ({ name }) => versioned(`entry/${name}.webp`), webp = (file) => "data:image/webp;base64," + read(file, "base64");
  if (picture.key !== keyOf()) console.warn("The town has changed since the picture of the entry was taken. If it shows from Denny Hill in 1886, run node src/entry/picture.mjs and build again.");
  const gate = await inline("src/entry/gate.js", { FILES: sent, FRONT: face(FACES[0]) });
  const entry = await inline("src/entry/index.js", { PICTURE: picture, FACE_FILES: Object.fromEntries(FACES.map((f) => [f.name, face(f)])), SMALL_FACES: webp("src/entry/small.webp") });
  const opening = await inline("src/opening/index.js", { STAGE: versioned("opening.js"), TOWN: versioned("opening/town.gz") });
  write(dir + "index.html", html
    .replace("/*GATE*/", () => gate)
    .replace("/*ENTRYPOSTER*/", webp("src/entry/poster.webp"))
    .replace("/*ENTRY*/", () => entry)
    .replace("/*POSTER*/", "data:image/webp;base64," + read("src/opening/poster.webp", "base64"))
    .replace("/*OPENING*/", () => opening)
    .replace("<script>/*APP*/</script>", () => viewerFiles.filter((file) => file !== "viewer.js").map((file) => `<link rel="modulepreload" href="${file}">`).join("") + `<script id="viewer" type="module" src="${versioned("viewer.js")}" data-crew="${versioned("crew.js")}" async fetchpriority="high"></script>`));
}

// Share the decoded walking surfaces with the street section. Embed the
// small schedule so the exported diagram also works independently offline.
const {place,inventory}=JSON.parse(gunzipSync(read("public/coast/index.gz")));
const {grade,commercialWalks,hotelWalk,origin,angle,bankStep,bankWalkAO}=place;
const block28=inventory.filter(q=>q.district==="Front & James")
  .concat(inventory.filter(q=>q.id==="S202" || q.id==="S382"));
page("src/pages/block28.html","survey/block28/index.html","SITES",block28);
const sites=inventory.filter(q=>q.district==="Commercial Street"||["S104","S105","S384"].includes(q.id));
page("src/pages/commercial.html","commercial.html","SCHEDULE",
  {grade,commercialWalks,hotelWalk,origin,angle,bankStep,bankWalkAO,sites});
copy("src/pages/felker.html",dir+"felker.html");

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
page("src/pages/peninsula.html","peninsula.html","DATA",plan);

copy("src/survey/fit.css",dir+"fit.css");
await build({entryPoints:["src/survey/fit.js"],bundle:true,minify:true,target:"es2020",outfile:dir+"fit.js"});
write(dir+"fit.html",read("src/survey/fit.html","utf8").replace("/*APP*/",()=>versioned("fit.js")));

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
page("src/pages/block31.html","survey/block31.html","STUDY",block31);

for (const [id, site] of Object.entries(fitSites)) {
  if (!site.picks) continue;
  const draft = validateDraft(newDraft(id, views), views);
  draft.params = refit(draft, views);
  write(dir + "survey/" + id + "-fit.json", JSON.stringify(draft, null, 2) + "\n");
}

// The walk shows the chapters of docs/research/.
// These are checked-in sources, never content supplied at runtime.
cpSync("public/research", dir, {recursive:true});
const marion = readJSON("public/survey/marion.json");
marion.sizes = readJSON("public/survey/thumb/sizes.json");
marion.controls = Object.fromEntries(inventory.filter(s=>marion.studies[s.id]).map(s=>[s.id,s.controls[0]?.id]));
page("src/pages/marion.html","Marion.html","STUDY",marion);
const notes = {};
for (const id of Object.keys(titles)) {
  const file = "docs/research/" + id + ".md";
  if (!existsSync(file)) throw Error("Missing research chapter " + file);
  // What stands before the first subheading, or all of a few. The files link to public/, which is the root of the site.
  const all = read(file,"utf8").replace(/^# .*\n/,""), text = whole.has(id) ? all : all.split(/^#{2,4} /m)[0];
  const html = marked.parse(text.trim().replaceAll("http://127.0.0.1:3000/", "./")
    .replaceAll("](../../public/research/", "](").replaceAll("](../../public/", "]("));
  for (const [,url] of html.matchAll(/href="([^"]+)"/g)) {
    if (!url.startsWith("https://") && !existsSync(dir + url.split(/[?#]/)[0]))
      throw Error(file + ": the site has no page " + url);
  }
  notes[id] = html.replaceAll('<a href=', '<a target="_blank" rel="noopener" href=');
}
for (const site of inventory.concat(place.millPhases.early))
  for (const id of chapters(site)) if (!notes[id]) throw Error(site.id + ": no research chapter " + id);
write(dir+"research.json",JSON.stringify(notes));

// Every page gets the icon of the site, by its way up from its own folder.
for (const file of ["favicon.ico", "touch.png"]) copy("src/brand/" + file, dir + file);
const icon = versioned("favicon.ico"), touch = versioned("touch.png");
for (const name of readdirSync(dir, { recursive: true })) {
  if (!name.endsWith(".html")) continue;
  const up = "../".repeat(name.split(/[\\/]/).length - 1), html = read(dir + name, "utf8");
  // A page of an earlier build may still lie here with its icon.
  if (!html.includes('rel="icon"')) {
    write(dir + name, html.replace("<title", `<link rel="icon" href="${up}${icon}"><link rel="apple-touch-icon" href="${up}${touch}"><title`));
  }
}

// The service worker and the list of what it may keep. This stays the last step, since it notes
// the contents of all files of the walk.
await offline(dir);
