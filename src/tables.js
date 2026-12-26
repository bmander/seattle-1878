// The index of the town for the page. The bake writes it as plain JSON, which the tools and the
// tests read, and three quarters of that are lists of numbers. build.mjs takes those out and
// packs them in columns, each number as what it differs from its neighbour. Nothing is lost
// but the sign of a zero: unpack() gives the very object of the bake. In the file a line of JSON comes first, with a
// note where each list was, and then the numbers in planes of bytes.
import { whole } from "./spare.js";

const text = new TextDecoder(), letters = new TextEncoder();
const FEW = 24; // Shorter lists stay as they are.
const NOTE = "$"; // No key of the index has this name.

// What a number of a table is expected to be: nothing, the one above, the one to the left, or
// what a plane through three neighbours gives.
const guesses = [
  () => 0,
  (q, i, j, wide) => (i ? q[(i - 1) * wide + j] : 0),
  (q, i, j, wide) => (j ? q[i * wide + j - 1] : i ? q[(i - 1) * wide] : 0),
  (q, i, j, wide) => (i ? q[(i - 1) * wide + j] : 0) + (j ? q[i * wide + j - 1] - (i ? q[(i - 1) * wide + j - 1] : 0) : 0),
];
// The number of digits behind the point, or null for a number that would not fit.
const digits = (v) => (/e/.test(v) ? null : String(v).split(".")[1]?.length ?? 0);

// size tells how large some bytes are once they are packed, to choose between the guesses.
export function pack(whole, size) {
  const out = [], owners = new Map(whole.owners?.map((id, i) => [id, i]));
  let at = 0;
  // Numbers and null, in rows of one length.
  function table(rows, wide) {
    const list = rows.flat();
    let point = 0;
    for (const v of list) if (v !== null) {
      const n = digits(v);
      if (n === null || n > 6) return null;
      point = Math.max(point, n);
    }
    const scale = 10 ** point, q = list.map((v) => (v === null ? null : Math.round(v * scale) + 0));
    const least = q.reduce((m, v) => (v === null ? m : Math.min(m, v)), 0), most = q.reduce((m, v) => Math.max(m, v ?? 0), 0);
    if (least < -(2 ** 28) || most > 2 ** 28 || list.some((v, i) => v !== null && q[i] / scale !== v)) return null;
    const none = list.includes(null) ? least - 1 : undefined;
    for (let i = 0; i < q.length; i++) q[i] ??= none;
    let best = null;
    for (const [guess, of] of guesses.entries()) {
      const steps = q.map((v, k) => v - of(q, Math.floor(k / wide), k % wide, wide)).map((d) => (d < 0 ? -2 * d - 1 : 2 * d));
      const last = steps.reduce((m, v) => Math.max(m, v), 0), planes = last < 256 ? 1 : last < 65536 ? 2 : last < 2 ** 24 ? 3 : 4, data = new Uint8Array(planes * q.length);
      steps.forEach((v, i) => { for (let b = 0; b < planes; b++) data[b * q.length + i] = (v / 256 ** b) & 255; });
      const bytes = size(data);
      if (!best || bytes < best.bytes) best = { bytes, data, note: { t: "table", n: rows.length, wide, point, guess, planes, at, none } };
    }
    at += best.data.length;
    out.push(best.data);
    return best.note;
  }
  const number = (v) => typeof v === "number" || v === null, plain = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  function put(v) {
    if (Array.isArray(v)) return list(v);
    if (!plain(v)) return v;
    if (NOTE in v) throw Error("The index has a key " + NOTE);
    const keys = Object.keys(v), values = Object.values(v);
    if (keys.length >= FEW && values.every(plain)) {
      // Most of these names are in the list of owners too.
      const known = keys.every((key) => owners.has(key));
      return { [NOTE]: { t: "named", known, keys: known ? list(keys.map((key) => owners.get(key))) : keys, of: records(values) } };
    }
    return Object.fromEntries(keys.map((key, i) => [key, put(values[i])]));
  }
  function list(v) {
    if (v.length < FEW) return v.map(put);
    if (v.every(number)) {
      const note = v.some((x) => x !== null) && table(v.map((x) => [x]), 1);
      return note ? { [NOTE]: { ...note, t: "list" } } : v;
    }
    if (v.every(plain)) return { [NOTE]: { t: "records", ...records(v) } };
    const wide = v[0]?.length;
    if (!v.every((row) => Array.isArray(row) && row.length === wide) || !wide) return v.map(put);
    const note = v.every((row) => row.every(number)) && table(v, wide);
    return { [NOTE]: note || { t: "columns", n: v.length, of: Array.from({ length: wide }, (_, j) => list(v.map((row) => row[j]))) } };
  }
  // Objects with much the same keys, as one list for each key.
  function records(v) {
    const names = [...new Set(v.flatMap(Object.keys))];
    return { n: v.length, of: Object.fromEntries(names.map((name) => {
      const at = v.flatMap((q, i) => (name in q ? [i] : []));
      return [name, [at.length < v.length ? list(at) : 0, list(at.map((i) => v[i][name]))]];
    })) };
  }
  const first = letters.encode(JSON.stringify(put(whole)) + "\n"), all = new Uint8Array(first.length + at);
  all.set(first);
  let from = first.length;
  for (const data of out) all.set(data, from), (from += data.length);
  return all;
}

export const unpack = (bytes) => whole(unpacking(bytes));
// The same in steps, see spare.js.
export function* unpacking(bytes) {
  // Some tests and tools give the plain file of the bake.
  const line = bytes.indexOf(10), from = line + 1;
  if (line < 0 || from === bytes.length) return JSON.parse(text.decode(bytes));
  function table({ n, wide, point, guess, planes, at, none }) {
    const many = n * wide, q = new Int32Array(many), scale = 10 ** point, start = from + at;
    for (let i = 0, k = 0; i < n; i++) for (let j = 0; j < wide; j++, k++) {
      let u = 0;
      for (let b = planes - 1; b >= 0; b--) u = u * 256 + bytes[start + b * many + k];
      const step = u & 1 ? -(u + 1) / 2 : u / 2, up = i ? q[k - wide] : 0;
      q[k] = step + (guess === 0 ? 0 : guess === 1 ? up : guess === 2 ? (j ? q[k - 1] : up) : up + (j ? q[k - 1] - (i ? q[k - wide - 1] : 0) : 0));
    }
    return (k) => (q[k] === none ? null : q[k] / scale);
  }
  function records({ n, of }) {
    const all = Array.from({ length: n }, () => ({}));
    for (const [name, [at, values]] of Object.entries(of)) {
      const places = at ? take(at) : null;
      take(values).forEach((v, i) => (all[places ? places[i] : i][name] = v));
    }
    return all;
  }
  const kinds = {
    list(note) {
      const of = table(note);
      return Array.from({ length: note.n }, (_, i) => of(i));
    },
    table(note) {
      const of = table(note);
      return Array.from({ length: note.n }, (_, i) => Array.from({ length: note.wide }, (_, j) => of(i * note.wide + j)));
    },
    columns({ n, of }) {
      const columns = of.map(take);
      return Array.from({ length: n }, (_, i) => columns.map((column) => column[i]));
    },
    records,
    named({ keys, known, of }) {
      const all = records(of);
      return Object.fromEntries(take(keys).map((key, i) => [known ? head.owners[key] : key, all[i]]));
    },
  };
  function take(v) {
    if (v === null || typeof v !== "object") return v;
    if (Array.isArray(v)) return v.map(take);
    const note = v[NOTE];
    if (note) return kinds[note.t](note);
    for (const key in v) v[key] = take(v[key]);
    return v;
  }
  const head = JSON.parse(text.decode(bytes.subarray(0, line)));
  if (!head || typeof head !== "object" || Array.isArray(head) || head[NOTE]) return take(head);
  for (const key in head) {
    head[key] = take(head[key]);
    yield;
  }
  return head;
}
