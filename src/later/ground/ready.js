// A square of the later ground that build.mjs has made already, as what steps() in mesh.js
// gives. To make the streets around the eye takes the page longer than to fetch them.
//
// The file, unzipped, is a line of JSON and then the columns that it names, one after another.
// A column holds whole numbers: each as its difference to the one before, the sign in the
// lowest bit, first the low bytes of all, then the next. Zipped that takes some three bytes a corner.
import { SQUARE } from "./plan.js";

export const FINE = 128; // Steps in a metre. So a corner lies up to 4 mm beside its place.
const LUCK = 4096;
const text = new TextDecoder();

// The parts of a square, with the size of each row and how fine its numbers are.
const things = [[3, FINE], [3, FINE], [2, 1000], [4, 1], [2, "life"]];
const PARTS = {
  "beams near": things, "beams mid": things, "posts near": things, "posts mid": things,
  wires: [[3, FINE], [2, "life"]],
  leaves: [[4, FINE], [2, LUCK], [2, "life"]],
};
const part = (made, name) => name.split(" ").reduce((o, k) => o[k], made);
// Places count from the middle of the square.
const placed = (size, fine) => fine === FINE && size > 2;
const middle = (square) => [(square.i + 0.5) * SQUARE, (square.j + 0.5) * SQUARE, 0];

// For the build. frames has a row for each piece that one walks on: its first corner, how many
// they are, and where the seams of its planks begin and run. Their place follows from that.
export function pack(square, made, frames) {
  const columns = [], sizes = [], spans = new Map(), dates = [], away = middle(square);
  const column = (n, value) => {
    const low = new Uint8Array(4 * n);
    let last = 0, most = 0;
    for (let i = 0; i < n; i++) {
      const v = value(i), d = v - last, u = d < 0 ? -2 * d - 1 : 2 * d;
      if (!Number.isInteger(v) || u >= 2 ** 32) throw Error(`${v} does not fit in square ${square.key}`);
      last = v;
      most = Math.max(most, u);
      for (let k = 0; k < 4; k++) low[k * n + i] = Math.floor(u / 256 ** k) & 255;
    }
    const wide = most ? Math.floor(Math.log2(most) / 8) + 1 : 0;
    sizes.push([n, wide]);
    columns.push(low.subarray(0, wide * n));
  };
  const life = (list) => column(list.length / 2, (i) => {
    const key = list[2 * i] + "," + list[2 * i + 1];
    if (!spans.has(key)) spans.set(key, spans.size), dates.push(list[2 * i], list[2 * i + 1]);
    return spans.get(key);
  });
  // The kind of a leaf and its luck may not reach the next whole number.
  const step = (list, size, fine, k) => (i) => (fine === LUCK ? Math.floor : Math.round)((list[size * i + k] - (placed(size, fine) ? away[k] ?? 0 : 0)) * fine);
  const rows = (list, size, fine) => {
    for (let k = 0; k < size; k++) column(list.length / size, step(list, size, fine, k));
  };
  const { faces } = made, [spot, way, look, days] = faces.lists, free = new Uint8Array(faces.count).fill(1), kinds = new Map(), told = [];
  let next = 0;
  for (const [first, count, ...frame] of frames) {
    const key = frame.join();
    if (!kinds.has(key)) kinds.set(key, kinds.size), told.push(frame);
    free.fill(0, first, first + count);
  }
  rows(spot, 3, FINE);
  column(frames.length, (i) => { const gap = frames[i][0] - next; next = frames[i][0] + frames[i][1]; return gap; });
  column(frames.length, (i) => frames[i][1]);
  column(frames.length, (i) => kinds.get(frames[i].slice(2).join()));
  const others = [...free.keys()].filter((i) => free[i]);
  for (const k of [0, 1]) column(others.length, (i) => Math.round(way[2 * others[i] + k] * FINE));
  rows(look, 4, 1);
  life(days);
  column(faces.index.length, (i) => faces.index[i]);
  const counts = {};
  for (const [name, lists] of Object.entries(PARTS)) {
    const { count, lists: from } = part(made, name);
    if (!(counts[name] = count)) continue;
    lists.forEach(([size, fine], n) => {
      if (fine === "life") life(from[n]);
      // The end of a timber as seen from its beginning.
      else if (n === 1) for (let k = 0; k < size; k++) {
        const [here, there] = [0, 1].map((e) => step(from[e], size, fine, k));
        column(count, size === 3 ? (i) => there(i) - here(i) : there);
      }
      else rows(from[n], size, fine);
    });
  }
  const head = JSON.stringify({ faces: faces.count, tops: faces.tops, counts, frames: told, dates, low: made.low, high: made.high, sizes });
  return Buffer.concat([Buffer.from(head + "\n"), ...columns]);
}

// The same as steps() in mesh.js, in small steps too.
export function* unpack(square, bytes) {
  const nl = bytes.indexOf(10), head = JSON.parse(text.decode(bytes.subarray(0, nl))), away = middle(square);
  if (head.sizes.reduce((sum, [n, wide]) => sum + n * wide, nl + 1) !== bytes.length) throw Error("Incomplete square " + square.key);
  let at = nl + 1, next = 0;
  // Gives each number of the next column to put(value, row).
  const column = (put) => {
    const [n, wide] = head.sizes[next++];
    for (let i = 0, last = 0; i < n; i++) {
      let u = 0;
      for (let k = wide - 1; k >= 0; k--) u = u * 256 + bytes[at + k * n + i];
      put((last += u % 2 ? -(u + 1) / 2 : u / 2), i);
    }
    at += n * wide;
    return n;
  };
  const life = (n) => {
    const list = new Float32Array(2 * n);
    column((k, i) => ((list[2 * i] = head.dates[2 * k]), (list[2 * i + 1] = head.dates[2 * k + 1])));
    return list;
  };
  // The end of a timber counts from its beginning.
  const rows = (n, size, fine, begin = null) => {
    const list = new (fine === 1 ? Uint8Array : Float32Array)(size * n);
    for (let k = 0; k < size; k++) {
      const from = placed(size, fine) ? away[k] ?? 0 : 0;
      if (begin && size === 3) column((v, i) => (list[3 * i + k] = v / fine + begin[3 * i + k]));
      else column((v, i) => (list[size * i + k] = v / fine + from));
    }
    return list;
  };
  const n = head.faces, spot = rows(n, 3, FINE), way = new Float32Array(2 * n), free = new Uint8Array(n).fill(1);
  yield;
  const pieces = [];
  let from = 0;
  column((gap, i) => (pieces[i] = [gap]));
  column((count, i) => pieces[i].push(count));
  column((kind, i) => {
    const [gap, count] = pieces[i], [ox, oy, u, v, arc] = head.frames[kind];
    from += gap;
    for (const end = from + count; from < end; from++) {
      const x = spot[3 * from] - ox, y = spot[3 * from + 1] - oy;
      way[2 * from] = arc + x * u + y * v;
      way[2 * from + 1] = y * u - x * v;
      free[from] = 0;
    }
  });
  const others = [...free.keys()].filter((i) => free[i]);
  for (const k of [0, 1]) column((v, i) => (way[2 * others[i] + k] = v / FINE));
  yield;
  const look = rows(n, 4, 1), days = life(n), index = new Uint32Array(head.sizes[next][0]);
  column((v, i) => (index[i] = v));
  const made = { faces: { count: n, lists: [spot, way, look, days], index, tops: head.tops }, beams: {}, posts: {}, low: head.low, high: head.high };
  for (const [name, lists] of Object.entries(PARTS)) {
    yield;
    const count = head.counts[name], [group, reach] = name.split(" ");
    const rest = { count, lists: [] };
    if (count) for (const [n, [size, fine]] of lists.entries()) {
      const list = fine === "life" ? life(count) : rows(count, size, fine, n === 1 ? rest.lists[0] : null);
      rest.lists.push(list);
    }
    if (reach) made[group][reach] = rest;
    else made[group] = rest;
  }
  return made;
}
