import * as T from "three";
import { opened } from "./first/woods.js";
import { advance, spare } from "./spare.js";
import { MAPPED, span, when } from "./time.js";

// Every vertex of the town carries the number of its owner: a building, a fence, a
// wharf, a ship. Here is the table of when each owner stands. The shaders look it
// up on the graphics card, and picking and walking ask the same numbers, so that a
// new date moves no geometry. Number 0 is the ground, which is always there.
const WIDE = 256, EVER = 1e5;

// Two numbers for each owner: first and last date. The walk, the view from above and
// every photograph ask the same two, so that a camera shows the town of its day.
let table = new Float32Array([-EVER, EVER]), count = 1, trees = new Map(), loaded, ids = [], numbers = new Map(), texture;
// What end() was told before there was a town. load() takes it over.
let told = [];

function grow(rows) {
  const next = new Float32Array(2 * WIDE * rows);
  for (let i = 0; i < next.length; i++) next[i] = i % 2 ? EVER : -EVER;
  next.set(table.subarray(0, Math.min(table.length, next.length)));
  table = next;
  const old = texture;
  texture = new T.DataTexture(table, WIDE, rows, T.RGFormat, T.FloatType);
  texture.needsUpdate = true;
  old?.dispose();
  uniforms.lives.value = texture;
}
const uniforms = { lives: { value: null }, year: { value: when.now } };
when.on((year) => (uniforms.year.value = year));

function put(i, life) {
  if (2 * i >= table.length) grow(Math.ceil((i + 1) / WIDE) + 8);
  table.set(life.map((v) => Math.max(-EVER, Math.min(EVER, v))), 2 * i);
  texture.needsUpdate = true;
}
// Numbers kept as runs in the index: number, length, number, length.
export function runs(packed = []) {
  const out = [];
  for (let i = 0; i < packed.length; i += 2) for (let n = packed[i + 1]; n--;) out.push(packed[i]);
  return out;
}
export const thingSpan = ([start, end]) => [start ?? -Infinity, end === null || end === MAPPED ? Infinity : end];

// Yards, fences and planted trees of the town of 1878 that have no first year. They came some
// time after the forest was cut there, and the town grew little before 1865. Guesses. A trunk
// is drawn as part of its yard and comes with its tree.
const town = ([x, y]) => (x > -342 && x < 265 && y > -940 && y < 740) || (x > -560 && x <= -342 && y > -940 && y < -590);
function settled(id, { at, life = [null, null] }, trunk) {
  if (!at || !/^(yard|fence|tree)@/.test(id) || !town(at) || !(life[0] === null || (life[0] < 1860 && trunk(at)))) return thingSpan(life);
  const [x, y] = at, start = Math.max(1865, opened(x, y) + 1.5) + (Math.abs(x * 7.31 + y * 3.77) % 3);
  return thingSpan([life[1] === null ? start : Math.min(start, life[1] - 1), life[1]]);
}

let held = null;
export const lives = {
  uniforms,
  load(city) {
    ids = [...(city.owners ?? [""])];
    numbers = new Map(ids.map((id, i) => [id, i]));
    trees = new Map();
    table = table.slice(0, 2);
    const sites = new Map([...city.inventory, ...city.place.millPhases.early].map((s) => [s.id, s]));
    // The campus and Beacon Hill come from files of their own. They need numbers too.
    for (const id of sites.keys()) if (!numbers.has(id)) numbers.set(id, ids.push(id) - 1);
    count = ids.length;
    loaded = city;
    grow(Math.ceil(count / WIDE) + 8);
    const planted = Object.entries(city.things ?? {}).filter(([id]) => id.startsWith("tree@")).map(([, t]) => t.at);
    const trunk = ([x, y]) => planted.some(([a, b]) => Math.hypot(a - x, b - y) < 3.6);
    for (const [i, id] of ids.entries()) {
      const site = sites.get(id), thing = city.things?.[id];
      if (site?.life) put(i, span(site.life));
      else if (thing) put(i, settled(id, thing, trunk));
    }
    for (const one of told.splice(0)) lives.end(...one);
  },
  get city() { return loaded; },
  number: (id) => numbers.get(id) ?? 0,
  id: (i) => ids[i] || null,
  // An owner for all trees that fall in one year, and that stood from another on.
  until(year, from = -Infinity) {
    if (!Number.isFinite(year)) return 0;
    const last = Math.round(year * 100) / 100, key = `${from},${last}`;
    if (!trees.has(key)) {
      trees.set(key, count);
      put(count++, [from, last]);
    }
    return trees.get(key);
  },
  // The year that is asked for: that of during(), else the date of the walk.
  get year() { return held ?? when.now; },
  // Asks what stood in one year whatever the date of the walk is.
  during(year, fn) {
    held = year;
    try {
      return fn();
    } finally {
      held = null;
    }
  },
  // An owner that goes before its time.
  end(id, year) {
    if (!loaded) return void told.push([id, year]);
    const i = numbers.get(id);
    if (i && year < table[2 * i + 1]) put(i, [table[2 * i], year]);
  },
  alive(i, year = held ?? when.now) {
    if (!i || 2 * i >= table.length) return true;
    const at = Math.fround(year), k = 2 * i;
    return !(at < table[k]) && at < table[k + 1];
  },
  span: (i) => [table[2 * i], table[2 * i + 1]],
};
grow(1);

export const lifeGLSL = `
uniform sampler2D lives;
uniform float year;
bool standing(float owner){
 int i=int(owner+.5);
 if(i==0)return true;
 vec2 life=texelFetch(lives,ivec2(i%${WIDE},i/${WIDE}),0).xy;
 return year>=life.x&&year<life.y;
}`;

// Trees fall when a house takes their place or a hill is cleared. Each answer to
// felling.add() is a year for a spot, or null where the tree stays.
let falls = [], stands = [], woods = new Map(), planted = false;
export const felling = {
  version: 0,
  load(city) {
    const cut = new Map(), { foliage = [], campus = [] } = city.felled ?? {};
    for (const [i, year] of foliage) cut.set(`${city.foliage[i][1]},${city.foliage[i][2]}`, year);
    for (const [x, y, year] of campus) cut.set(`${x},${y}`, year);
    // What was added before there was a town counts from the first tree on.
    const before = planted ? [] : falls;
    planted = true;
    stands = [];
    woods = new Map();
    falls = [...before, (x, y) => cut.get(`${x},${y}`), (x, y) => woods.get(`${x},${y}`)];
  },
  // The year for one tree. It has to be told before the tree is drawn.
  until: (x, y, year) => woods.set(`${x},${y}`, year),
  year: (x, y) => Math.min(EVER, ...falls.map((fn) => fn(x, y) ?? EVER)),
  add(fn) {
    falls.push(fn);
    felling.version++;
    // In small steps, for there are many. The promise is there once all have their dates.
    return spare.through((function* () { for (const update of stands) yield* update(); })());
  },
  // Trees of one mesh as [x, y, vertices]. The dates change with every new answer.
  // Stumps have an owner of their own, and go with it unless something takes them before.
  own(geometry, rows, kept = true, whole = 0) {
    const owner = new T.BufferAttribute(new Uint16Array(geometry.attributes.position.count), 1);
    geometry.setAttribute("owner", owner);
    const [from, to] = lives.span(whole), first = from > -EVER ? from : -Infinity;
    const update = function* () {
      let at = 0;
      for (const [x, y, n] of rows) {
        yield;
        const year = felling.year(x, y);
        owner.array.fill(year < Math.min(to, EVER) ? lives.until(year, first) : whole, at, (at += n));
      }
      owner.needsUpdate = true;
    };
    advance(update());
    if (kept) stands.push(update);
  },
  // Cards with one place each, as [x, z, -y, height].
  cards(geometry, items) {
    const end = new T.InstancedBufferAttribute(new Float32Array(items.length / 4), 1);
    geometry.setAttribute("end", end);
    const update = function* () {
      for (let i = 0; i < end.array.length; i++) {
        if (i % 50 === 0) yield;
        end.array[i] = felling.year(items[4 * i], -items[4 * i + 2]);
      }
      end.needsUpdate = true;
    };
    advance(update());
    stands.push(update);
  },
};
