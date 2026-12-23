import * as T from "three";
import { FIRE, LAST, span, when } from "./time.js";

// Every vertex of the town carries the number of its owner: a building, a fence, a
// wharf, a ship. Here is the table of when each owner stands. The shaders look it
// up on the graphics card, and picking and walking ask the same numbers, so that a
// new date moves no geometry. Number 0 is the ground, which is always there.
const WIDE = 256, EVER = 1e5;
// A guessed date can be off by years. A photograph hides only what is out by more.
const ROOM = [6, 4];

// Four numbers for each owner: first and last date, and the same with room for error.
let table = new Float32Array([-EVER, EVER, -EVER, EVER]), count = 1, trees = new Map(), loaded, ids = [], numbers = new Map(), texture;

function grow(rows) {
  const next = new Float32Array(4 * WIDE * rows);
  for (let i = 0; i < next.length; i++) next[i] = i % 2 ? EVER : -EVER;
  next.set(table.subarray(0, Math.min(table.length, next.length)));
  table = next;
  const old = texture;
  texture = new T.DataTexture(table, WIDE, rows, T.RGBAFormat, T.FloatType);
  texture.needsUpdate = true;
  old?.dispose();
  uniforms.lives.value = texture;
}
// view is 0 on foot and in the view from above, 1 or 2 in a photograph.
const uniforms = { lives: { value: null }, year: { value: when.now }, view: { value: 0 } };
when.on((year) => (uniforms.year.value = year));

function put(i, [start, end], [from, to] = [start, end]) {
  if (4 * i >= table.length) grow(Math.ceil((i + 1) / WIDE) + 8);
  const row = [start, end, Math.min(start, from), Math.max(end, to)];
  table.set(row.map((v) => Math.max(-EVER, Math.min(EVER, v))), 4 * i);
  texture.needsUpdate = true;
}
// Numbers kept as runs in the index: number, length, number, length.
export function runs(packed = []) {
  const out = [];
  for (let i = 0; i < packed.length; i += 2) for (let n = packed[i + 1]; n--;) out.push(packed[i]);
  return out;
}
// The dates that a photograph goes by. It never loses a building that was measured in it.
function loose({ life, matches }, cameras = {}) {
  const [start, end] = span(life), guess = life.guess ?? [];
  const seen = Object.keys(matches ?? {}).map((letter) => cameras[letter]?.best).filter(Number.isFinite);
  return [Math.min(guess.includes("start") ? start - ROOM[0] : start, ...seen),
    Math.max(end !== FIRE && guess.includes("end") ? end + ROOM[1] : end, ...seen.map((year) => year + 0.01))];
}
export const thingSpan = ([start, end]) => [start ?? -Infinity, end === null || end >= LAST ? Infinity : end];

let held = null;
export const lives = {
  uniforms,
  load(city) {
    ids = [...(city.owners ?? [""])];
    numbers = new Map(ids.map((id, i) => [id, i]));
    trees = new Map();
    table = table.slice(0, 4);
    const sites = new Map([...city.inventory, ...city.place.millPhases.early].map((s) => [s.id, s]));
    // The campus and Beacon Hill come from files of their own. They need numbers too.
    for (const id of sites.keys()) if (!numbers.has(id)) numbers.set(id, ids.push(id) - 1);
    count = ids.length;
    loaded = city;
    grow(Math.ceil(count / WIDE) + 8);
    for (const [i, id] of ids.entries()) {
      const site = sites.get(id), thing = city.things?.[id];
      if (site?.life) put(i, span(site.life), loose(site, city.cameras));
      else if (thing) {
        const [start, end] = thingSpan(thing.life ?? [null, null]);
        const by = (thing.by ?? []).map((k) => sites.get(k)).filter((s) => s?.life).map((s) => loose(s, city.cameras));
        // Ships, walks and trees were in the photographs before they had a date.
        put(i, [start, end], by.length ? [Math.min(...by.map((s) => s[0])), end === FIRE ? end : Math.max(...by.map((s) => s[1]))]
          : [-Infinity, end === FIRE ? end : Infinity]);
      }
    }
  },
  get city() { return loaded; },
  number: (id) => numbers.get(id) ?? 0,
  id: (i) => ids[i] || null,
  // An owner for all trees that fall in one year.
  until(year) {
    if (!Number.isFinite(year)) return 0;
    const key = Math.round(year * 100) / 100;
    if (!trees.has(key)) {
      trees.set(key, count);
      put(count++, [-Infinity, key]);
    }
    return trees.get(key);
  },
  // Asks what stood in one year whatever the date of the walk is.
  during(year, fn) {
    held = year;
    try {
      return fn();
    } finally {
      held = null;
    }
  },
  alive(i, year = held ?? when.now, photo = false) {
    if (!i || 4 * i >= table.length) return true;
    const at = Math.fround(year), k = 4 * i + (photo ? 2 : 0);
    return !(at < table[k]) && at < table[k + 1];
  },
  span: (i) => [table[4 * i], table[4 * i + 1]],
};
grow(1);

// Marks 64 and 128 part the photographs before and after 1880, and 192 has the shops on
// Mill Street. There they decide, in the walk the life does.
export const lifeGLSL = `
uniform sampler2D lives;
uniform float year;
uniform int view;
bool standing(float owner,inout float mark){
 int i=int(owner+.5), k=int(mark+.5);
 if(i==0)return true;
 vec4 life=texelFetch(lives,ivec2(i%${WIDE},i/${WIDE}),0);
 bool marked=k>=64&&k<192;
 if(view==0){
  if(marked)mark-=k>=128?128.:64.;
  return year>=life.x&&year<life.y;
 }
 return k>=64||year>=life.z&&year<life.w;
}`;

// Trees fall when a house takes their place or a hill is cleared. Each answer to
// felling.add() is a year for a spot, or null where the tree stays.
let falls = [], stands = [];
export const felling = {
  version: 0,
  load(city) {
    const cut = new Map(), { foliage = [], campus = [] } = city.felled ?? {};
    for (const [i, year] of foliage) cut.set(`${city.foliage[i][1]},${city.foliage[i][2]}`, year);
    for (const [x, y, year] of campus) cut.set(`${x},${y}`, year);
    stands = [];
    falls = [(x, y) => cut.get(`${x},${y}`)];
  },
  year: (x, y) => Math.min(EVER, ...falls.map((fn) => fn(x, y) ?? EVER)),
  add(fn) {
    falls.push(fn);
    felling.version++;
    for (const update of stands) update();
  },
  // Trees of one mesh as [x, y, vertices]. The dates change with every new answer.
  own(geometry, rows, kept = true) {
    const owner = new T.BufferAttribute(new Uint16Array(geometry.attributes.position.count), 1);
    geometry.setAttribute("owner", owner);
    const update = () => {
      let at = 0;
      for (const [x, y, n] of rows) {
        const year = felling.year(x, y);
        owner.array.fill(year < EVER ? lives.until(year) : 0, at, (at += n));
      }
      owner.needsUpdate = true;
    };
    update();
    if (kept) stands.push(update);
  },
  // Cards with one place each, as [x, z, -y, height].
  cards(geometry, items) {
    const end = new T.InstancedBufferAttribute(new Float32Array(items.length / 4), 1);
    geometry.setAttribute("end", end);
    const update = () => {
      for (let i = 0; i < end.array.length; i++) end.array[i] = felling.year(items[4 * i], -items[4 * i + 2]);
      end.needsUpdate = true;
    };
    update();
    stands.push(update);
  },
};
