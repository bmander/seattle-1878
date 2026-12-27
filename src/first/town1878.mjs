import fs from "node:fs";
import zlib from "node:zlib";
import { townFrom } from "./townFrom.js";

// The ground of 1878 from what the bake wrote, for the build of the first ground and for the
// tests that stand on it.
const gunzip = (name) => {
  const data = fs.readFileSync(new URL("../../public/" + name, import.meta.url));
  return new Uint8Array(data[0] === 31 ? zlib.gunzipSync(data) : data);
};
// phase says which shops stand on Mill Street and how low the yards south of it lie, see mill.js.
// Without the flats for flats/bake.mjs, which makes them.
export function town1878(phase = 0, bare = false) {
  return townFrom({ grounds: gunzip("grounds.bin"), index: gunzip("coast/index.gz"), hill: gunzip("distance/beacon.gz"), shore: gunzip("distance/shore.gz"), flats: bare ? null : gunzip("distance/flats.gz"), point: gunzip("distance/alki.gz") }, phase);
}
