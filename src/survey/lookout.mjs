// A thread of build.mjs that draws its share of the photographs, see look() in sightings.mjs. It
// packs one while it draws the next. `name` is the bundle and the folder for the files.
import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import { parentPort, workerData } from "node:worker_threads";
import { gzip } from "node:zlib";

const { name, records, ground, share } = workerData, packing = [];
const { look } = await import(pathToFileURL(name + ".mjs"));
const found = await look(records, ground, (file, data) => packing.push(promisify(gzip)(data, { level: 9 }).then((small) => writeFileSync(`${name}/${file}.gz`, small))), share);
await Promise.all(packing);
parentPort.postMessage(found);
