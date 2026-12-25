// Reads the files of the repository, from wherever a check is started.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as T from "three";
import { decode } from "../../src/scene.js";

const text = (bytes) => new TextDecoder().decode(bytes);
// The bytes of a file that may be packed or not.
export const read = (path) => {
  const data = readFileSync(new URL("../../" + path, import.meta.url));
  return new Uint8Array(data[0] === 31 ? gunzipSync(data) : data);
};
export const json = (path) => JSON.parse(text(read(path)));
// The files of the bake begin with a line that says what is in them.
export const headed = (path) => {
  const bytes = read(path);
  return { bytes, meta: JSON.parse(text(bytes.subarray(0, bytes.indexOf(10)))) };
};
// The meshes of such a file, and its first line.
export function meshes(path, material = new T.MeshBasicMaterial()) {
  const { bytes, meta } = headed(path), scene = new T.Scene();
  decode(bytes, meta, scene, material);
  return [scene, meta];
}
