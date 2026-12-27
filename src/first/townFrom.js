// The town of 1878 as one walks on it, without anything to see: from the files that the bake
// wrote or that the build has packed, unzipped. Of the meshes and of Beacon Hill it also takes
// what meshes.js has read already. The walk has the same from createViewer() in scene.js and
// extend() in city.js.
import * as T from "three";
import { beacon } from "../beacon.js";
import { extend } from "../city.js";
import { nearRelief } from "../horizon.js";
import { point as pointOf } from "../alki/ground.js";
import { bedOf, unpack as unpackBed } from "../flats/bed.js";
import { outland } from "../outland.js";
import { readMeshes } from "../meshes.js";
import { decode } from "../scene.js";
import { unpack } from "../tables.js";
import { makeTerrain } from "../terrain.js";

export function townFrom({ grounds, index, hill, shore, flats, point }, phase = 0) {
  const land = grounds.parts ? grounds : readMeshes(grounds), { meta } = land, scene = new T.Scene();
  decode(land, meta, scene, new T.MeshBasicMaterial());
  const city = unpack(index), slope = beacon(hill, new T.Scene(), "").ground, outer = outland(nearRelief(shore, city), slope, city, flats && bedOf(unpackBed(flats)), pointOf(point));
  return { city, town: extend(Object.assign(makeTerrain(scene.getObjectByName("land"), meta.trees), { outland: outer }), city, phase) };
}
