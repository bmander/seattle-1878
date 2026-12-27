// The meshes of 1878 packed closer for the page, see repack.js. The large one of the town goes into
// two files, see halves.js, and the index gets the years of each tile, so that the page can leave out
// what has nothing to show. build.mjs keeps the files until this code or what it reads changes.
import { deflateRawSync } from "node:zlib";
import { GONE_FILE } from "./files.js";
import { cut, ownersOf } from "./halves.js";
import { headOf, pack, packHill, packRelief } from "./repack.js";
import { pack as packTables } from "./tables.js";
import { REBUILT } from "./years.js";

const HILL = "distance/beacon.gz", RELIEFS = ["distance/shore.gz", "distance/ranges.gz", "distance/alki.gz"];
export const meshFiles = (tiles) => ["grounds.bin", HILL, ...RELIEFS, ...tiles];

// years are those of lives.load(city), read(file) gives a file of the bake unzipped, and
// keep(file, data) stores one for the page.
export async function packTown({ city, years, files, read, keep }) {
  const tileYears = {};
  // Hundredths of a year are enough, and never too short.
  const bound = (v, round) => Math.abs(v) < 1e4 ? round(100 * v) / 100 : null;
  const one = async (file) => {
    const whole = read(file);
    if (file === HILL) return keep(file, packHill(whole));
    if (RELIEFS.includes(file)) return keep(file, packRelief(whole));
    if (file === "coast/base.bin") return Promise.all(cut(whole, (owner) => years[2 * owner + 1] > REBUILT).map((half, i) => keep(i ? GONE_FILE : file, pack(half))));
    const tile = file.match(/^coast\/(.*_[12])\.bin$/)?.[1];
    if (tile) {
      const owners = new Set(headOf(whole).signOwners ?? []);
      for (const { index, own } of ownersOf(whole)) for (const corner of index) owners.add(own[corner]);
      const span = [bound(Math.min(...[...owners].map((o) => years[2 * o])), Math.floor), bound(Math.max(...[...owners].map((o) => years[2 * o + 1])), Math.ceil)];
      if (span.some((v) => v !== null)) tileYears[tile] = span;
    }
    return keep(file, pack(whole));
  };
  // Few at a time, for each is large when unpacked.
  for (let i = 0; i < files.length; i += 8) await Promise.all(files.slice(i, i + 8).map(one));
  // The rest of the index says what the bake wrote, see tables.js.
  await keep("coast/index.gz", packTables({ ...city, tileYears }, (data) => deflateRawSync(data, { level: 6 }).length));
}
