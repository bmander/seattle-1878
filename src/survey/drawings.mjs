// The town drawn through every solved camera, as plain files for seattle/tools/tones.py: for each
// photograph the number of the building in every pixel (.seen), one over its distance (.depth),
// and the names and the camera (.json). The drawing is that of sightings.mjs.
//   node src/survey/drawings.mjs build/tones
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { gather, landmarks, modelNames } from "../later/bundle.mjs";
import { pack } from "../later/ground/bake.js";
import { gunzipSync } from "node:zlib";

const [folder = "build/tones", part, of] = process.argv.slice(2), bundle = folder + "/drawings.mjs";
if (part === undefined) {
  mkdirSync(folder, { recursive: true });
  const contents = `export { town, draw } from "./src/survey/sightings.mjs"; export { views } from "./src/survey/controls.js";`;
  await build({ stdin: { contents, resolveDir: "." }, bundle: true, outfile: bundle, platform: "node", format: "esm", target: "node22", plugins: [landmarks] });
  // Each has the whole town in memory, about 1 GB.
  const parts = Math.min(4, availableParallelism());
  const codes = await Promise.all(Array.from({ length: parts }, (_, i) => new Promise((done) =>
    spawn(process.execPath, [process.argv[1], folder, i, parts], { stdio: "inherit" }).on("close", done))));
  if (codes.some(Boolean)) throw Error("A drawing failed.");
} else {
  const { town, draw, views } = await import(pathToFileURL(bundle));
  const world = await town(gather("data/later/records/", modelNames()).records, new Uint8Array(gunzipSync(pack())));
  for (const [i, q] of views.entries()) {
    if (i % of !== +part) continue;
    const when = world.city.cameras[q.letter], { wide, high, seen, depth } = draw({ ...q, when }, world), names = {};
    for (const n of new Set(seen)) {
      const id = n && world.name(n);
      if (id) names[n] = id;
    }
    writeFileSync(`${folder}/${q.letter}.seen`, seen);
    writeFileSync(`${folder}/${q.letter}.depth`, depth);
    const { letter, j, cam, axes, fov, centre = [0.5, 0.5] } = q;
    writeFileSync(`${folder}/${q.letter}.json`, JSON.stringify({ letter, j, cam, axes, fov, centre, wide, high, names, year: when.best }));
  }
}
