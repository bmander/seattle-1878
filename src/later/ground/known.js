// What build.mjs has worked out of the later ground and its houses, so that neither the page nor
// its crew has to: the file later/known.gz. It is right only for the ground on which it was made.
//
//   measured   lists of numbers for planning() in plan.js
//   trenches   [heights, days] for dig() in clearing.js, as half floats
//   squares    [i, j, first, last] for each square of the ground, with the years between which
//              it has anything
//   gone       { id: year } of the yards and trees that a street or a yard digs away
//   floors     how high the ground floor of each house lies, in the order of the records
//
// Unzipped it is a line of JSON and then the numbers, for each list first the low bytes of all,
// then the next.
import { half, dig, dugFrom, TRENCH } from "../../clearing.js";
import { headOf, joined } from "../../repack.js";
import { surveying } from "../layout.js";
import { sorting, yearsOf } from "./mesh.js";

// Works all of it out, in small steps. plan is that of planning(), things those of the city,
// buildings the records of the houses, and height what floors() in layout.js gives for them.
export function* measure({ plan, yards, things, buildings, height }) {
  const squares = [];
  for (const square of (yield* sorting(plan, { yards })).values()) {
    const [first, last] = yearsOf(square);
    squares.push([square.i, square.j, first, Math.min(last, 9999)]);
  }
  const [heights, days] = yield* plan.trenches(TRENCH);
  dig(heights, days);
  // The brush and the trees of the lots go with the ground they stand on.
  const gone = {};
  for (const [id, { at }] of Object.entries(things ?? {})) {
    if (!/^(yard|tree)@/.test(id) || !at) continue;
    yield;
    const z = plan.ground.ground(...at), year = z === null ? Infinity : dugFrom(...at, z);
    if (year < Infinity) gone[id] = year;
  }
  // A record without a life has no floor.
  const floor = new Map((yield* surveying(buildings, height, { seeds: false })).map((e) => [e.r, e.floor]));
  return { measured: plan.measured, trenches: [half(heights), half(days)], squares, gone, floors: Float32Array.from(buildings, (r) => floor.get(r) ?? 0) };
}

const shapes = [["lengths", Uint16Array], ["values", Float64Array], ["heights", Uint16Array], ["within", Uint16Array], ["from", Uint16Array], ["to", Uint16Array], ["floors", Float32Array]];
// The two numbers of each cell lie together on the graphics card, but not in the file.
const part = (list, k) => list.filter((_, i) => i % 2 === k);
function both(a, b) {
  const list = new Uint16Array(2 * a.length);
  for (let i = 0; i < a.length; i++) list[2 * i] = a[i], list[2 * i + 1] = b[i];
  return list;
}

// Most streets are the only one at their place, and the second layer says the same as the first. In
// the file it is the difference to that, by the sign added or taken away.
function second(list, sign) {
  const n = list.length / TRENCH.layers, out = list.slice();
  for (let i = n; i < 2 * n; i++) out[i] += sign * list[i - n];
  return out;
}

export function pack({ measured, trenches: [heights, days], squares, gone, floors }) {
  const lists = {
    // A place without ground.
    lengths: measured.map((list) => list.length), values: measured.flat().map((v) => v ?? NaN),
    heights: second(part(heights, 0), -1), within: second(part(heights, 1), -1), from: second(part(days, 0), -1), to: second(part(days, 1), -1), floors,
  };
  const head = { squares, gone, counts: shapes.map(([name]) => lists[name].length) };
  const parts = shapes.map(([name, Type]) => {
    const list = Type.from(lists[name]), n = list.length, wide = Type.BYTES_PER_ELEMENT;
    // Of the trenches the difference to the one before. The rest is without order.
    const own = Type === Uint16Array ? list.map((v, i) => v - (i ? list[i - 1] : 0)) : list, bytes = new Uint8Array(own.buffer), out = new Uint8Array(bytes.length);
    for (let i = 0; i < n; i++) for (let k = 0; k < wide; k++) out[k * n + i] = bytes[i * wide + k];
    return out;
  });
  return joined(head, parts);
}

export function unpack(data) {
  const { squares, gone, counts } = headOf(data), made = {};
  let at = data.indexOf(10) + 1;
  shapes.forEach(([name, Type], s) => {
    const n = counts[s], wide = Type.BYTES_PER_ELEMENT, bytes = new Uint8Array(n * wide), list = (made[name] = new Type(bytes.buffer));
    if (at + n * wide > data.length) throw Error("Incomplete survey of the later ground");
    for (let k = 0; k < wide; k++) for (let i = 0; i < n; i++) bytes[i * wide + k] = data[at++];
    if (Type === Uint16Array) for (let i = 1; i < n; i++) list[i] += list[i - 1];
  });
  let from = 0;
  const measured = Array.from(made.lengths, (n) => Array.from(made.values.subarray(from, (from += n)), (v) => (Number.isNaN(v) ? null : v)));
  return { squares, gone, measured, trenches: [both(second(made.heights, 1), second(made.within, 1)), both(second(made.from, 1), second(made.to, 1))], floors: made.floors };
}
