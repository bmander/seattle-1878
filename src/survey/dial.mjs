// Runs sundial.mjs over the town of a photograph, for seattle/tools/sundial.py:
//   node src/survey/dial.mjs JD < strokes.json > answer.json
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { build } from "esbuild";
import { gather, landmarks, modelNames } from "../later/bundle.mjs";

const letter = process.argv[2], dial = JSON.parse(readFileSync(0, "utf8"));
const { outputFiles: [{ text }] } = await build({
  stdin: { contents: 'export { town } from "./sightings.mjs"; export { read } from "./sundial.mjs"; export { unpack } from "../later/ground/known.js"; export { views } from "./controls.js";', resolveDir: "src/survey" },
  bundle: true, write: false, platform: "node", format: "esm", target: "node22", plugins: [landmarks],
});
mkdirSync("build", { recursive: true });
// Each photograph has its own file, as several may run at once.
const file = `build/sundial-${letter}.mjs`;
writeFileSync(file, text);
const { town, read, unpack, views } = await import(pathToFileURL(file));
const q = views.find((v) => v.letter === letter), open = (path) => new Uint8Array(gunzipSync(readFileSync(path)));
if (!q) throw Error("There is no photograph " + letter);
// Only the houses near the camera, or laying them out takes long.
const { records } = gather("data/later/records/", modelNames()), known = unpack(open("dist/later/known.gz"));
// The floors lie in the order of the records. After a change of the records they would go to other houses.
if (known.floors.length !== records.length) throw Error("The build is older than the records: run python3 -m seattle.town and npm run build first");
const near = records.map((r) => !r.at || Math.hypot(r.at[0] - q.cam[0], r.at[1] - q.cam[1]) < (dial.reach ?? 400) + 100), mine = (_, i) => near[i];
const world = await town(records.filter(mine), open("dist/later/ground.gz"), { ...known, floors: known.floors.filter(mine) });
// The best date of a photograph decides what stands. Strokes may ask for another.
const when = world.city.cameras[letter], photo = { ...q, when: { ...when, best: dial.year ?? when.best } };
process.stdout.write(JSON.stringify(read(photo, dial.size, dial, world)));
