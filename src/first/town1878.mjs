import fs from "node:fs";
import zlib from "node:zlib";
import * as T from "three";
import { beacon } from "../beacon.js";
import { extend } from "../city.js";
import { nearRelief } from "../horizon.js";
import { outland } from "../outland.js";
import { decode } from "../scene.js";
import { makeTerrain } from "../terrain.js";

// The ground of 1878 from what the bake wrote, for the build of the first ground and for the
// tests that stand on it.
const gunzip = (name) => {
  const data = fs.readFileSync(new URL("../../public/" + name, import.meta.url));
  return new Uint8Array(data[0] === 31 ? zlib.gunzipSync(data) : data);
};
// phase says which shops stand on Mill Street and how low the yards south of it lie, see mill.js.
export function town1878(phase = 0) {
  const bytes = gunzip("grounds.bin"), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10)))), scene = new T.Scene();
  decode(bytes, meta, scene, new T.MeshBasicMaterial());
  const city = JSON.parse(new TextDecoder().decode(gunzip("coast/index.gz")));
  const slope = beacon(gunzip("distance/beacon.gz"), new T.Scene(), "").ground;
  const outer = outland(nearRelief(gunzip("distance/shore.gz"), city), slope, city);
  return { city, town: extend(Object.assign(makeTerrain(scene.getObjectByName("land"), meta.trees), { outland: outer }), city, phase) };
}
