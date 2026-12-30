// The file dist/later/ground.gz, unzipped: a line of JSON, then the field of
// clearings and streets, then the yards. bake.js writes it.
import { FIELD } from "../../clearing.js";
import { FIRST } from "../../years.js";
export const YARD = 14; // bytes of a plant or a fence
const text = new TextDecoder();

export function unpack(bytes) {
  const nl = bytes.indexOf(10), { records, yards: count } = JSON.parse(text.decode(bytes.subarray(0, nl)));
  let at = nl + 1;
  const n = FIELD.wide * FIELD.high, field = new Uint8Array(2 * n);
  for (let k = 0; k < 2; k++) for (let i = 0; i < n; i++) field[2 * i + k] = bytes[at++];
  const view = new DataView(bytes.buffer, bytes.byteOffset + at), yards = [];
  if (view.byteLength !== count * YARD) throw Error("Incomplete ground");
  // kind 0 tree, 1 shrub: x, y, height. kind 2 pickets, 3 boards: from and to.
  // 4 white pickets on a base board, 5 high boards: those of records, with posts on the right.
  // 6 rails on posts, 7 boards of a man's height, 8 the low pickets of a record, 9 a clipped hedge. From 10 on what a record plants: 10 round tree, 11 shrub, 12 fir, 13 dead
  // trunk, 14 stump, 15 street tree, 16 stone, 17 fir on a bare trunk, 20 grass, 21 fern, 22 bramble, 23 weeds, each with its height and its width, 0 where the kind decides. Trunks are to the centimetre.
  // The last number is the year of the last photograph that shows a plant, to a quarter, or FIRST for none.
  for (let i = 0; i < count; i++) {
    const o = i * YARD, kind = view.getUint8(o), v = [1, 2, 3, 4].map((k) => view.getInt16(o + 2 * k, true));
    const end = view.getUint16(o + 12, true);
    yards.push([kind, v[0] / 4, v[1] / 4, kind < 2 || kind > 9 ? v[2] / 100 : v[2] / 4, kind === 13 || kind === 14 ? v[3] / 100 : v[3] / 4, FIRST + view.getUint16(o + 10, true) / 200, end === 65535 ? Infinity : FIRST + end / 200, FIRST + view.getUint8(o + 1) / 4]);
  }
  return { records, field, yards };
}
