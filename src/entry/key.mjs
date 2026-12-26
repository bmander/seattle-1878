// What the picture was taken of, in one word: the ground, the houses and the records of the town.
// build.mjs compares it, to say when the picture may show a town that has changed since.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";

const under = (folder) => readdirSync(folder, { recursive: true }).filter((f) => f.endsWith(".json")).map((f) => folder + "/" + f.replaceAll("\\", "/")).sort();
export function keyOf() {
  const hash = createHash("sha256");
  for (const file of ["public/grounds.bin", "public/coast/base.bin", "public/coast/index.gz", ...under("data/later/records"), ...under("data/later/ground")]) {
    const data = readFileSync(file);
    // A packed file may hold the hour of its making.
    hash.update(file).update(data[0] === 31 && data[1] === 139 ? gunzipSync(data) : data);
  }
  return hash.digest("hex").slice(0, 16);
}
