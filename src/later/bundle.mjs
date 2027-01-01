// What build.mjs needs for the later town: every model in src/later/landmarks/ is taken
// into the bundle or becomes a piece beside it, and all records become one file.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { burn } from "./fire.mjs";
import { PAINTS } from "./styles.js";
import { CURRENT } from "./wiring.js";
import { KINDS, ROOFS, SIDES, STYLES, WALLS } from "./plan.js";

const folder = "src/later/landmarks/";
export const models = () => readdirSync(folder).filter((f) => f.endsWith(".js") && f !== "index.js").sort();
// The names under which they register, for checking the records.
export const namesIn = (file) => [...readFileSync(folder + file, "utf8").matchAll(/\bregister\(\s*["'`]([\w-]+)/g)].map((m) => m[1]);
export const modelNames = () => models().flatMap(namesIn);
const including = (line) => ({
  name: "landmarks",
  setup(build) {
    build.onLoad({ filter: /landmarks[\\/]index\.js$/ }, ({ path }) => ({
      contents: readFileSync(path, "utf8") + models().map(line).join(""),
      loader: "js",
    }));
  },
});
// All of them at once, for the tools of the build and the page that shows one model alone.
export const landmarks = including((f) => `import "./${f}";\n`);
// For the walk: each file is a piece that comes when one of its models is wanted, see fetched() in
// landmarks/index.js. One without a model has parts for others and comes with them.
export const landmarksApart = including((f) => {
  const names = namesIn(f);
  return names.length ? `apart(${JSON.stringify(names)}, () => import("./${f}"));\n` : "";
});

const number = Number.isFinite;
const numbers = (n, m = n) => (v) => Array.isArray(v) && v.length >= n && v.length <= m && v.every(number);
const one = (list) => (v) => list.includes(v);
const some = (list) => (v) => Array.isArray(v) && v.every((x) => list.includes(x));
const rows = (test) => (v) => Array.isArray(v) && v.every(test);
const text = (v) => typeof v === "string";
const flag = (v) => typeof v === "boolean" || v === 1 || v === 0;
const bounds = (v) => v === null || (Array.isArray(v) && v.length === 2 && v.every((x) => x === null || number(x)) && !(number(v[0]) && number(v[1]) && v[0] > v[1]));
const paints = Object.keys(PAINTS);
// What a field may hold, and in words. ERAS.md explains the fields.
const fields = {
  id: [text, "a text"], name: [text, "a text"], kind: [one(KINDS), "one of " + KINDS.join(", ")],
  at: [numbers(2), "[x, y]"], size: [(v) => numbers(2)(v) && v[0] > 0.5 && v[1] > 0.5 && v[0] < 400 && v[1] < 400, "[width, depth] in metres"], turn: [number, "degrees"],
  outline: [(v) => numbers(6, 400)(v) && v.length % 2 === 0, "[x, y, x, y, …] with three corners or more"],
  storeys: [(v) => number(v) && v > 0 && v <= 14, "a number up to 14"], basement: [flag, "true or false"],
  wings: [rows((w) => Array.isArray(w) && w.length >= 4 && w.slice(0, 4).every(number) && w[2] > 0 && w[3] > 0 && (w[4] == null || number(w[4])) && (w[5] == null || ROOFS.includes(w[5])) && (w[6] == null || ["in", "across"].includes(w[6])) && w.slice(7).every((x) => x == null || number(x))), "[[u, v, w, d, storeys, roof, ridge, wall, rise], …]"],
  porches: [rows(numbers(4, 5)), "[[u, v, w, d, storeys], …]"],
  walls: [one(WALLS), "one of " + WALLS.join(", ")], roof: [one(ROOFS), "one of " + ROOFS.join(", ")], ridge: [one(["in", "across"]), "in or across"],
  wall: [number, "metres"], rise: [number, "metres"], clip: [(v) => number(v) && v > 0, "metres"], floor: [number, "an elevation"], hollow: [flag, "true or false"], open: [flag, "true or false"], piles: [flag, "true or false"],
  porch: [one(["full", "door", "wrap", "none"]), "full, door, wrap or none"], steps: [one(["aside"]), "aside"], door: [one(["left", "right"]), "left or right"], balcony: [flag, "true or false"],
  bays: [rows((b) => Array.isArray(b) && SIDES.includes(b[0]) && number(b[1]) && (b[2] == null || number(b[2]))), "[[side, position, storeys], …]"],
  towers: [rows((t) => t && numbers(2)(t.at) && number(t.high)), '[{"at": [u, v], "wide", "sides", "high", "roof", "rise"}, …]'],
  shop: [some(SIDES), "a list of sides"], party: [some(SIDES), "a list of sides"], style: [one(STYLES), "one of " + STYLES.join(", ")],
  chimneys: [(v) => number(v) || rows(numbers(2, 3))(v), "a number or [[u, v, height], …]"],
  stack: [rows((s) => Array.isArray(s) && s.slice(0, 4).every(number) && (s[4] == null || ["brick", "iron"].includes(s[4]))), '[[u, v, wide, high, "brick" or "iron"], …]'],
  paint: [one(paints), "one of " + paints.join(", ")], trim: [one(paints), "one of " + paints.join(", ")],
  tall: [(v) => number(v) && v > 0.5 && v < 2, "a factor between 0.5 and 2"], frame: [(v) => number(v) && v > 0, "metres"], measured: [numbers(3, 4), "[x, y, turn, lift]"], basin: [(v) => numbers(6, 400)(v) && v.length % 2 === 0, "[x, y, x, y, …] with three corners or more"], filled: [number, "a year"], lights: [(v) => numbers(2)(v) && v[0] >= 0 && v[0] < v[1] && v[1] <= 1, "[from, to] between 0 and 1"],
  pictures: [(v) => typeof v === "object" && !Array.isArray(v) && Object.entries(v).every(([url, caption]) => /^https?:/.test(url) && text(caption) && caption), '{"https://…": "caption", …}'],
  wired: [one(CURRENT), "one of the days in src/later/wiring.js: " + CURRENT.join(", ")],
  sign: [text, "a text"], model: [text, "a name"], built: [bounds, "[year, year]"], gone: [bounds, "[year, year]"], start: [number, "a year"], end: [number, "a year"], since: [number, "a year"],
};
const notes = ["about", "why", "sources", "guessed", "was", "koch", "legend", "district"];
// Streets, tracks and wharves are drawn by the ground, not from here.
const grounds = new Set(["street", "deck", "rail", "wall", "fill", "yard", "fence", "board fence", "cleared", "water", "poles", "pole line"]);
const dropped = new Set(["read", "maps", "trace", "evidence", "replaces", "rails", "x"]);

// Reads all records. Says what is wrong with a record and leaves it out.
export function gather(dir = "data/later/records/", known) {
  const problems = [], kept = [], ids = new Map(), replaced = new Set();
  const all = [];
  for (const file of existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort() : []) {
    let list;
    try {
      list = JSON.parse(readFileSync(dir + file, "utf8"));
      if (!Array.isArray(list)) throw Error("not a list");
    } catch (error) {
      problems.push(`${file}: ${error.message}`);
      continue;
    }
    for (const r of list) all.push([file, r]);
  }
  // Years drawn by later_years.py for those that have only bounds.
  const years = existsSync("data/later/years.json") ? JSON.parse(readFileSync("data/later/years.json", "utf8")) : {};
  for (const [, r] of all) {
    // "start, colours" is a list. A sentence stays one.
    if (text(r.guessed)) r.guessed = /^[\w-]+(, *[\w-]+)*$/.test(r.guessed) ? r.guessed.split(/, */) : [r.guessed];
    // Null is a building that the model of 1878 shows to its end.
    if (years[r.id] === null) r.x = "in the model of 1878";
    const drawn = years[r.id] ?? [];
    if (drawn[2] != null) r.since = drawn[2];
    ["start", "end"].forEach((key, i) => {
      if (drawn[i] == null || (key === "end" && r.end != null)) return;
      r[key] = drawn[i];
      if (!(key === "start" && r.since) && !r.guessed?.includes(key)) r.guessed = [...(r.guessed ?? []), key];
    });
  }
  for (const [, r] of all) if (!r.x) for (const id of [].concat(r.replaces ?? [])) replaced.add(id);
  for (const [file, r] of all) {
    if (r.x || replaced.has(r.id) || grounds.has(r.kind)) continue;
    const wrong = check(r, known), label = `${file} ${r.id ?? "without id"}`;
    if (ids.has(r.id)) wrong.push("the id is used in " + ids.get(r.id) + " too");
    ids.set(r.id, file);
    problems.push(...wrong.map((w) => label + ": " + w));
    if (wrong.some((w) => !w.startsWith("unknown"))) continue;
    kept.push(compact(r, file.slice(0, -5)));
  }
  return { records: burn(kept), problems };
}
export function check(r, known) {
  const wrong = [];
  for (const need of ["id", "kind"]) if (r[need] === undefined) wrong.push(need + " is missing");
  if (!r.outline && !(r.at && r.size)) wrong.push("needs at and size, or an outline");
  for (const [key, value] of Object.entries(r)) {
    if (value === null || notes.includes(key) || dropped.has(key)) continue;
    const rule = fields[key];
    if (!rule) wrong.push("unknown field " + key);
    else if (!rule[0](value)) wrong.push(`${key} is ${JSON.stringify(value).slice(0, 60)}, but has to be ${rule[1]}`);
  }
  if (r.model && known && !known.includes(r.model)) wrong.push("unknown model " + r.model + ", so it is drawn as an ordinary building");
  return wrong;
}
function compact(r, district) {
  const q = { district };
  for (const [key, value] of Object.entries(r)) if (value !== null && !dropped.has(key) && !(key === "turn" && value === 0)) q[key] = round(value);
  return q;
}
const round = (v) => (number(v) ? Math.round(v * 1000) / 1000 : Array.isArray(v) ? v.map(round) : v);
export const packed = (records) => gzipSync(JSON.stringify(records), { level: 9 });
// With a line for each record, so that the page can read them in small steps.
export const lines = (records) => gzipSync("[\n" + records.map((r) => JSON.stringify(r)).join(",\n") + "\n]", { level: 9 });
