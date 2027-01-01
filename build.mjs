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
import { availableParallelism } from "node:os";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { Worker } from "node:worker_threads";
import { gunzipSync, gzip, gzipSync } from "node:zlib";
import { build } from "esbuild";
import { marked } from "marked";
import { camera, sites as fitSites, newDraft, validateDraft } from "./src/survey/fitGeometry.js";
import { refit } from "./src/survey/fitSolver.js";
import { pointTrips } from "./src/peninsula.js";
import { projectPoint } from "./src/survey/photoGeometry.js";
import { views as allViews } from "./src/survey/controls.js";
import { laterMarks, leanPhotographs } from "./src/survey/lean.mjs";
import { chapters, titles, whole } from "./src/survey/chapters.js";
import { pack as packGround } from "./src/later/ground/bake.js";
import { bakeFirst } from "./src/first/bake.js";
import { burnTown } from "./src/later/fire.mjs";
import { gather, landmarks, landmarksApart, lines, modelNames, packed } from "./src/later/bundle.mjs";
import { address } from "./src/bytes.js";
import { lives } from "./src/lives.js";
import { meshFiles, packTown } from "./src/pack.mjs";
import { unpack as unpackTables } from "./src/tables.js";
import { FIRST, REBUILT } from "./src/years.js";
import { tilesFrom } from "./src/city.js";
import { FAR_FILE, FIRST_FILES, GONE_FILE, LAND_FILE, LATER_FILES, MOON, HARRIS, OLD_MAPS, PICTURES, STARS, TOWN_FILES, WEATHER, gablesOf, knownFile, streetFile, streetsFrom, tileFile } from "./src/files.js";
import { threshold } from "./src/places.js";
import { FROM, SQUARE } from "./src/later/ground/plan.js";
import { files as streetFiles, known } from "./src/later/ground/squares.mjs";
import { LETTER } from "./src/entry/size.js";
import { skies } from "./src/entry/skies.mjs";
import { photographs } from "./src/photographs/bundle.mjs";
import { geojson, listed, packed as packPrecision, precision } from "./src/precision/bake.mjs";
import { SHARE, social } from "./src/brand/social.mjs";
import { copyright } from "./src/pages/copyright.mjs";
import { offline } from "./src/offline/bake.mjs";

// `npm run build -- quick` is for looking at a change of a building: it takes the photographs, the
// models and the quality of the last whole build as they were. Publish and test a whole one only.
const quick = process.argv.includes("quick");
const latest = (folder) => existsSync(folder) ? readdirSync(folder).filter((f) => /^[0-9a-f]{16}\.(gz|json)$/.test(f)).map((f) => folder + "/" + f).sort((a, b) => age(b) - age(a))[0]?.replace(/\.\w+$/, "") : undefined;

// The baked town is not in the repository, so it can be missing, or older than what it is made of.
const baked = "public/coast/index.gz", placed = "public/coast/maps.json", harris = "public/" + HARRIS;
if (![baked, placed, harris].every((file) => existsSync(file))) {
  console.error("public/coast/ is empty or lacks some files. Bake the town first, which takes about three minutes:\n  pip install -r requirements.txt\n  python3 -m seattle.town");
  process.exit(1);
}
const age = (file) => statSync(file).mtimeMs;
const [newest] = ["seattle", "data"]
  .flatMap((folder) => readdirSync(folder, { recursive: true }).map((f) => folder + "/" + f))
  .filter((f) => /\.(py|json)$/.test(f) && !/^(seattle\/(blender|fits|studies|tools)|data\/(first|sundials))\/|^data\/(studio|alki|precision)\.json$/.test(f))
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
write(dir + "licenses.txt", "seattle-time-machine\n" + read("LICENSE", "utf8") + "\n\n" + license);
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
  plugins: [landmarksApart, leanPhotographs],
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
// The sounds of the engines, of the exchange, of the first electric station, of the mill, of the pile driver and of the power house run in a thread of their own.
const voices = [["engines/engineVoice", "engine-voice"], ["exchange/exchangeVoice", "exchange-voice"], ["house/houseVoice", "house-voice"], ["lightworks/lightVoice", "light-voice"], ["mill/millVoice", "mill-voice"], ["piledriver/driverVoice", "driver-voice"], ["power/powerVoice", "power-voice"], ["streetcars/cableVoice", "cable-voice"], ["streetcars/electricVoice", "electric-voice"], ["streetcars/horseVoice", "horse-voice"]];
for (const [entry, file] of voices.filter(([entry]) => existsSync(`src/${entry}.js`)))
  await build({ entryPoints: [`src/${entry}.js`], bundle: true, minify: true, format: "iife", target: "es2020", outfile: dir + file + ".js" });
const html = read("src/index.html", "utf8").replace(
  "/*CSS*/",
  () =>
    ["src/style.css", "src/engines/cab.css", "src/rails/board.css", "src/machinery/guide.css", "src/machinery/manual.css", "src/exchange/scanBook.css", "src/inventory.css", "src/precision/panel.css"].map((f) => read(f, "utf8")).join("\n"),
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
// A tile that the last bake left empty would stay behind.
rmSync(dir + "coast", { recursive: true, force: true });
for (const folder of ["books", "sound", "coast", "survey", "distance", "tower"])
  cpSync("public/" + folder, dir + folder, { recursive: true });
// The meshes of 1878 packed closer, see pack.mjs. Kept in build/ like the streets below.
{
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/pack.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22" });
  const city = burnTown(readJSONgz(baked)), years = (lives.load(city), lives.years);
  const files = meshFiles(readdirSync("public/coast").filter((f) => f.endsWith(".bin")).map((f) => "coast/" + f)), key = createHash("sha256").update(text).update(years).update(JSON.stringify(city.fire)).update(read(baked));
  for (const file of files) key.update(file).update(read("public/" + file));
  const name = "build/meshes/" + key.digest("hex").slice(0, 10);
  if (!existsSync(name + "/ready")) {
    console.log("Packing the meshes of 1878…");
    for (const folder of ["coast", "distance"]) mkdir(`${name}/${folder}`, { recursive: true });
    const shrink = promisify(gzip);
    await packTown({
      city, years, files,
      read(file) {
        const data = read("public/" + file);
        return new Uint8Array(data[0] === 31 ? gunzipSync(data) : data);
      },
      keep: async (file, data) => write(`${name}/${file}`, await shrink(data, { level: 9 })),
    });
    write(name + "/ready", "");
  }
  for (const file of [...files, GONE_FILE, "coast/index.gz"]) copy(`${name}/${file}`, dir + file);
}
cpSync("data/later/fleet.json", dir + "later/fleet.json");
cpSync("data/later/ferries.json", dir + "later/ferries.json");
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
  for (const file of TOWN_FILES) key.update(read("public/" + file));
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
const first = bakeFirst();
write(dir + LAND_FILE, first);

// What takes the longest in laying out the later ground and its houses, see known.js. It is kept
// in build/ as well, and its version goes with the list of the streets.
{
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/later/ground/squares.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22", plugins: [landmarks] });
  const key = createHash("sha256").update(text).update(ground).update(first).update(JSON.stringify(later.records));
  for (const file of TOWN_FILES) key.update(read("public/" + file));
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

// What the houses with a model are from afar, see src/later/rough.mjs. Kept in the same way.
{
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/later/rough.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22", plugins: [landmarks] });
  const key = createHash("sha256").update(text).update(ground).update(first).update(JSON.stringify(later.records));
  for (const file of TOWN_FILES) key.update(read("public/" + file));
  const name = "build/far/" + key.digest("hex").slice(0, 16);
  if (!existsSync(name + ".gz")) {
    console.log("Simplifying the landmarks for whoever is far away…");
    mkdir("build/far", { recursive: true });
    write(name + ".mjs", text);
    write(name + ".gz", gzipSync((await import(pathToFileURL(name + ".mjs"))).file(later.records, ground, first, read(dir + "later/known.gz")), { level: 9 }));
  }
  copy(name + ".gz", dir + FAR_FILE);
}

// Which photographs show which building, for the panel of a building, which building stands at
// every place in a photograph, and the ground of the map. Drawing the town for every camera takes
// a minute, so the answers are kept in build/ for as long as the code, the records and the baked
// files that they come from stay the same.
{
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/survey/sightings.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22", plugins: [landmarks] });
  const key = createHash("sha256").update(text).update(JSON.stringify(later.records)).update(ground);
  for (const file of [...TOWN_FILES, "coast/base.bin", "distance/ranges.gz"]) key.update(read("public/" + file));
  const last = quick && latest("build/sightings"), name = last || "build/sightings/" + key.digest("hex").slice(0, 16);
  if (!existsSync(name + ".gz")) {
    console.log("Finding the buildings in every photograph…");
    mkdir(name, { recursive: true });
    write(name + ".mjs", text);
    // Each thread lays out the town for itself and draws its share of the photographs.
    const parts = Math.max(1, Math.min(4, availableParallelism())), { list } = await import(pathToFileURL(name + ".mjs"));
    const found = await Promise.all(Array.from({ length: parts }, (_, part) => new Promise((done, fail) => {
      const thread = new Worker("./src/survey/lookout.mjs", { workerData: { name, records: later.records, ground: new Uint8Array(gunzipSync(ground)), share: [part, parts] } });
      thread.on("message", done).on("error", fail).on("exit", (code) => code && fail(Error("A thread that draws the photographs ended with " + code)));
    })));
    write(name + ".gz", gzipSync(JSON.stringify(list(found.flat())), { level: 9 }));
  }
  copy(name + ".gz", dir + "survey/sightings.gz");
  cpSync(name, dir + "survey/seen", { recursive: true });
  write(dir + "survey/marks.gz", gzipSync(JSON.stringify(laterMarks(allViews)), { level: 9 }));
}
// Where the old maps show a building, for its panel.
write(dir + OLD_MAPS, gzipSync(read(placed), { level: 9 }));
// All photographs, on a page of their own with a contact sheet and timelines.
const town = unpackTables(new Uint8Array(gunzipSync(read(dir + "coast/index.gz")))), sightings = readJSONgz(dir + "survey/sightings.gz");
// How precisely the scene is known, for the page about it, the photographs and `npm run precision`.
// Taking the models apart needs all of them, and some seconds, so what it finds is kept as well.
let made;
{
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/precision/parts.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22", plugins: [landmarks] });
  const key = createHash("sha256").update(text).update(JSON.stringify(later.records));
  for (const file of [...TOWN_FILES, ...readdirSync("public/coast").filter((f) => f.endsWith(".bin")).map((f) => "coast/" + f), "../data/glover/ground_yards.json", "../data/fences.json", "../data/fences_south.json"]) key.update(read("public/" + file));
  const last = quick && latest("build/parts"), name = last || "build/parts/" + key.digest("hex").slice(0, 16);
  if (!existsSync(name + ".json")) {
    mkdir("build/parts", { recursive: true });
    write(name + ".mjs", text);
    write(name + ".json", JSON.stringify((await import(pathToFileURL(name + ".mjs"))).parts(later.records)));
  }
  made = readJSON(name + ".json");
}
const precise = precision({ records: later.records, sightings, ground: dir + "survey/seen/ground.gz", parts: made });
await Promise.all([["precision", packPrecision(precise)], ["quality", JSON.stringify(listed(precise))]].map(async ([name, data]) => write(`${dir}survey/${name}.gz`, await promisify(gzip)(data, { level: 9 }))));
write(dir + "survey/control-points.geojson", JSON.stringify(geojson(precise)));
write("build/precision.json", JSON.stringify({ summary: precise.summary, photos: precise.photos, work: precise.work }));
write(dir + "survey/photographs.gz", packed(photographs({ city: town, records: later.records, sightings, ratings: precise.photos })));
await build({ entryPoints: ["src/photographs/index.js"], bundle: true, minify: true, format: "iife", target: "es2020", outfile: dir + "photographs.js" });
write(dir + "photographs.html", read("src/photographs.html", "utf8")
  .replace("/*CSS*/", () => read("src/photographs/style.css", "utf8"))
  .replaceAll("/*DATA*/", () => versioned("survey/photographs.gz"))
  .replace("/*APP*/", () => versioned("photographs.js")));
// Who owns what, see docs/copyright.md.
write(dir + "copyright.html", copyright(read("docs/copyright.md", "utf8"), read("src/pages/copyright.html", "utf8"), town.cameras));

// The entry: a script within the page, which shows a photo and starts the downloads. Its bar goes by
// the sizes of the files, so those have to be there by now. Each comes with the year from which it
// is needed, 1 if only a visit without a link needs it, and the year from which it is needed no
// more. The first picture of the walk waits for some, and the rest comes after those.
{
  const { at: [x, y], look: [yaw] } = threshold;
  const town1893 = without("src/later/all.js");
  // Servers pack scripts on the way. The viewer counts with all that it cannot start without.
  const sent = (rows) => rows.map(([file, ...when]) => {
    const name = file.split("?")[0];
    return [address(file), name === "viewer.js" ? zipped(viewerFiles) : name.endsWith(".js") ? zipped([name]) : statSync(dir + name).size, ...when];
  });
  const files = {
    first: sent([
      [versioned("viewer.js"), FIRST],
      ...[...FIRST_FILES, ...PICTURES, WEATHER].map((f) => [f, FIRST]),
    ]),
    rest: sent([
      ...[gablesOf(town), STARS, MOON].map((f) => [f, FIRST]),
      [GONE_FILE, FIRST, 0, REBUILT],
      // The crew begins with these.
      ...[...LATER_FILES, knownFile(streets.known)].map((f) => [f, FROM]),
      ...tilesFrom(town, { x, y, yaw }).map(({ id, from, until }) => [tileFile(id), Math.max(FIRST, from), 1, ...until < Infinity ? [until] : []]),
      ...streetsFrom(streets.squares, SQUARE, [x, y]).map((name) => [streetFile(name, streets.version), FROM, 1]),
      // The mill and the engines come when somebody is near, like all other insides.
      ...town1893.map((file) => [file, FROM]),
    ]),
  };
  // The photograph of the opening: a small one for the page itself, and a sharp one.
  mkdir(dir + "entry", { recursive: true });
  for (const file of readdirSync(dir + "entry")) rmSync(dir + "entry/" + file);
  rmSync(dir + "opening", { recursive: true, force: true });
  rmSync(dir + "opening.js", { force: true });
  copy(`public/survey/later/${LETTER}.jpg`, dir + "entry/photo.jpg");
  const define = { FILES: JSON.stringify(files), PHOTO: JSON.stringify(versioned("entry/photo.jpg")), SKIES: JSON.stringify(skies()) };
  const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/entry/index.js"], bundle: true, minify: true, write: false, format: "iife", target: "es2022", define });
  write(dir + "index.html", html
    .replace("/*ENTRYPHOTO*/", () => "data:image/jpeg;base64," + read(`public/survey/thumb/${LETTER}.jpg`, "base64"))
    .replace("/*LOGO*/", () => "data:image/svg+xml;base64," + read("src/brand/logo-on-dark.svg", "base64"))
    .replace("/*ENTRY*/", () => text.trim().replaceAll("</script", "<\\/script"))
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

// Every page gets the icon of the site, by its way up from its own folder, and what a link to it
// shows elsewhere.
for (const file of ["favicon.ico", "touch.png", SHARE.file]) copy("src/brand/" + file, dir + file);
const icon = versioned("favicon.ico"), touch = versioned("touch.png"), share = versioned(SHARE.file);
for (const name of readdirSync(dir, { recursive: true })) {
  if (!name.endsWith(".html")) continue;
  const up = "../".repeat(name.split(/[\\/]/).length - 1), html = read(dir + name, "utf8");
  // A page of an earlier build may still lie here with its icon.
  if (!html.includes('rel="icon"')) {
    let tags;
    try {
      tags = social(html, share);
    } catch (e) {
      throw Error(`${name}: ${e.message}`);
    }
    write(dir + name, html.replace("<title", () => `<link rel="icon" href="${up}${icon}"><link rel="apple-touch-icon" href="${up}${touch}">${tags}<title`));
  }
}

// The service worker and the list of what it may keep. This stays the last step, since it notes
// the contents of all files of the walk.
await offline(dir);
