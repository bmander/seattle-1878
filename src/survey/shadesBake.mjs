// Writes the town of every photograph to build/shades/ for seattle/tools/sun.py, which calls this.
//   node src/survey/shadesBake.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { build } from "esbuild";
import { gather, landmarks, modelNames } from "../later/bundle.mjs";
import { pack } from "../later/ground/bake.js";

const folder = "build/shades";
mkdirSync(folder, { recursive: true });
const { outputFiles: [{ text }] } = await build({ entryPoints: ["src/survey/shades.mjs"], bundle: true, write: false, platform: "node", format: "esm", target: "node22", plugins: [landmarks] });
writeFileSync(folder + "/shades.mjs", text);
const { shades } = await import(pathToFileURL(folder + "/shades.mjs"));
console.log(await shades(gather("data/later/records/", modelNames()).records, new Uint8Array(gunzipSync(pack())), folder), "triangles");
