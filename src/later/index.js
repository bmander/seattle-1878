// The town after 1878 in the scene. Every building has a shell that is made once and
// lies in squares of 200 m, and detail that is made when the eye comes near. Neither is
// made again when the date changes: the shader leaves out what does not stand.
import * as T from "three";
import { gunzipSync } from "fflate";
import { facade, packYear, unseen } from "./facade.js";
import { drawGlyphs } from "./glyphs.js";
import { CELL, Kit, Sink, raise, shells, survey } from "./town.js";
import { footprint } from "./plan.js";

// A part of a sink as a geometry of its own.
export function geometryOf(sink, first = 0, count = sink.count - first, start = 0, length = sink.indices - start) {
  const g = new T.BufferGeometry(), to = first + count, bytes = (a) => new Uint8Array(a.slice(first, to).buffer);
  g.setAttribute("position", new T.BufferAttribute(sink.position.slice(3 * first, 3 * to), 3));
  g.setAttribute("face", new T.BufferAttribute(sink.face.slice(4 * first, 4 * to), 4));
  g.setAttribute("look", new T.BufferAttribute(bytes(sink.look), 4));
  g.setAttribute("bays", new T.BufferAttribute(bytes(sink.bays), 4));
  g.setAttribute("rest", new T.BufferAttribute(bytes(sink.rest), 4));
  g.setAttribute("life", new T.BufferAttribute(new Uint16Array(sink.life.slice(first, to).buffer), 2));
  const index = count > 65535 ? new Uint32Array(length) : new Uint16Array(length);
  for (let i = 0; i < length; i++) index[i] = sink.index[start + i] - first;
  g.setIndex(new T.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  g.computeBoundingBox();
  return g;
}

export async function loadRecords(url = "later/city.gz") {
  const reply = await fetch(url);
  if (!reply.ok) return [];
  const data = new Uint8Array(await reply.arrayBuffer());
  return JSON.parse(new TextDecoder().decode(data[0] === 31 ? gunzipSync(data) : data));
}
