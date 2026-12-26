// The town of 1878 as one walks on it, without anything to see: from the files that the bake
// wrote or that the build has packed, unzipped. The walk has the same from createViewer() in
// scene.js and extend() in city.js.
import * as T from "three";
import { beacon } from "../beacon.js";
import { extend } from "../city.js";
import { nearRelief } from "../horizon.js";
import { outland } from "../outland.js";
import { decode } from "../scene.js";
import { makeTerrain } from "../terrain.js";

export function townFrom({ grounds, index, hill, shore }, phase = 0) {
  const text = new TextDecoder(), meta = JSON.parse(text.decode(grounds.subarray(0, grounds.indexOf(10)))), scene = new T.Scene();
  decode(grounds, meta, scene, new T.MeshBasicMaterial());
  const city = JSON.parse(text.decode(index)), slope = beacon(hill, new T.Scene(), "").ground, outer = outland(nearRelief(shore, city), slope, city);
  return { city, town: extend(Object.assign(makeTerrain(scene.getObjectByName("land"), meta.trees), { outland: outer }), city, phase) };
}
