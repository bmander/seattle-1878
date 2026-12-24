// Tests of the telephone exchange as a place: the way on foot from Second Street to the board
// in its first and in its last year, the model with all that a hand can take, its front, the
// books, and the voice. The works have check-exchange.mjs.
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import * as T from "three";
import { beacon } from "../src/beacon.js";
import { extend } from "../src/city.js";
import { nearRelief } from "../src/horizon.js";
import { base } from "../src/later/ground/base.js";
import { pack } from "../src/later/ground/bake.js";
import { unpack } from "../src/later/ground/pack.js";
import { plan as draw } from "../src/later/ground/plan.js";
import { walk } from "../src/later/ground/walk.js";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { outland } from "../src/outland.js";
import { controls, named, plain, thing } from "../src/exchange/exchangeControls.js";
import { distance, exchangeFloors, inside, outside } from "../src/exchange/exchangeFloors.js";
import { bench, board, chair, desk, door, END, FLOOR, HOUSE, house, LINES, PAIRS, room, SITE, solids, START, stations } from "../src/exchange/exchangePlan.js";
import { ExchangeVoice, blows, outputs, quiet } from "../src/exchange/exchangeVoice.js";
import { clicks, morse } from "../src/exchange/exchangeSound.js";
import { decode } from "../src/scene.js";
import { makeTerrain } from "../src/terrain.js";

const { abs, hypot, max, min, round, sqrt } = Math;
const pen = new Proxy({}, { get: (o, k) => o[k] ?? (k === "measureText" ? () => ({ width: 40, actualBoundingBoxAscent: 1, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: 1 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(4 * w * h) }) : () => pen), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => pen }) };
const near = (list, key) => assert.equal(new Set(list.map(key)).size, list.length);

const records = gather("data/later/records/", modelNames()).records, record = records.find((r) => r.id === SITE.record);
{
  // The record of the house, the plan and the model say the same.
  assert(record?.hollow && record.model === "telephone-exchange");
  assert.deepEqual(record.at, SITE.origin);
  assert.deepEqual(record.size, [house.l[1] - house.l[0], house.s[1] - house.s[0]].map((x) => round(x * 100) / 100));
  assert(record.turn === 90 && record.floor === FLOOR && record.start === HOUSE[0] && record.gone[1] === HOUSE[1]);
  assert(HOUSE[0] < START && START < END && END < HOUSE[1]);
  assert(!records.some((r) => r.id === "CO0688"), "The draft of the house stands beside it");
}

// --- The ground, the streets and the neighbours, as the walk has them.
const gz = (p) => { const d = fs.readFileSync(p); return new Uint8Array(d[0] === 31 ? zlib.gunzipSync(d) : d); };
const bytes = gz("public/grounds.bin"), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10)))), scene = new T.Scene();
decode(bytes, meta, scene, new T.MeshBasicMaterial());
const city = JSON.parse(new TextDecoder().decode(gz("public/coast/index.gz"))), slope = beacon(gz("public/distance/beacon.gz"), new T.Scene(), "").ground;
const old = extend(Object.assign(makeTerrain(scene.getObjectByName("land"), meta.trees), { outland: outland(nearRelief(gz("public/distance/shore.gz"), city), slope, city) }), city);
const plans = unpack(new Uint8Array(zlib.gunzipSync(pack(".")))), ground = base(old, city), plan = draw(plans.records, ground), when = { now: START, on: () => () => {} };
const { createLater } = await import("../src/later/index.js");
const viewer = { scene: new T.Scene(), far: new T.Scene(), material: { uniforms: { visibility: { value: 0 }, seaPass: { value: 0 } } } };
const later = await createLater({ viewer, city, terrain: old, when, records: records.filter(({ at }) => at && hypot(at[0] - SITE.origin[0], at[1] - SITE.origin[1]) < 60), under: (x, y, year) => plan.top(x, y, year)?.z });
await later.ready;
const pose = { x: 0, y: 0, z: 0 }, feet = exchangeFloors(pose, { stands: () => when.now >= START && when.now < END });
const world = feet.extend(later.extend(walk(old, plan, ground, () => when.now)));

// Everywhere one gets by steps of a hand's breadth from a place, as [s, l].
const G = 0.12;
function reach([s, l]) {
  const seen = new Set(), queue = [], add = (i, j) => { const k = `${i},${j}`; if (!seen.has(k)) { seen.add(k); queue.push([i, j]); } };
  add(round(s / G), round(l / G));
  for (const [i, j] of queue) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const s = (i + a) * G, l = (j + b) * G;
    if (s < house.s[0] - 2 || s > house.s[1] + 5 || l < house.l[0] - 3 || l > house.l[1] + 4) continue;
    if (world.clear(...outside(i * G, j * G), ...outside(s, l))) add(i + a, j + b);
  }
  return queue.map(([i, j]) => [i * G, j * G]);
}
const gap = (list, [s, l]) => min(...list.map(([a, b]) => hypot(a - s, b - l)));
const within = ([s, l]) => s > room.s[0] && s < room.s[1] && l > room.l[0] && l < room.l[1], street = [house.s[1] + 3, door.l];
{
  const sizes = [];
  for (const year of [START + 0.01, 1885.5, 1887.9]) {
    when.now = year;
    const list = reach(street), seat = [stations[0].at[0] + 0.95, stations[0].at[1]];
    assert(list.length > 1500, `Only ${list.length} places in ${year}`);
    assert(gap(list, seat) < 0.35, `${year}: no way on foot to the board, only to ${gap(list, seat).toFixed(2)} m`);
    for (const [name, p] of Object.entries({ list: [0.3, 1.0], telegraph: [1.0, 4.1], desk: [1.3, 0.55], door: [5.0, door.l], books: stations[1].at, bench: [3.9, 0.2] })) assert(gap(list, p) < 0.45, `${year}: no way on foot to the ${name}, only to ${gap(list, p).toFixed(2)} m`);
    for (const p of list) if (within(p)) { assert(world.height(...outside(...p)) === FLOOR); assert(!solids.some(([a, b, c, d]) => p[0] > a && p[0] < b && p[1] > c && p[1] < d), `Stands in a thing at ${p}`); }
    sizes.push(list.filter(within).length);
    // Nobody walks through a wall or a window.
    for (const [a, b] of [[[5, 1.3], [6.4, 1.3]], [[0.9, 5], [0.9, 6.2]], [[-1.2, 3.5], [-2.4, 3.5]], [[2.4, -0.5], [2.4, -1.6]]]) assert(!world.clear(...outside(...a), ...outside(...b)), `${year}: through the wall at ${a}`);
  }
  assert(new Set(sizes).size === 1, `The room changes with the street: ${sizes}`);
  // Without the exchange the house is shut.
  for (const year of [1880.5, 1888.6]) { when.now = year; assert.equal(reach(street).filter(within).length, 0, `One walks into the house in ${year}`); }
  assert.equal(distance(...outside(1, 1), FLOOR), 0);
  assert(abs(distance(...outside(room.s[1] + 5, 1), FLOOR) - 5) < 1e-9);
  const [s, l] = inside(...outside(3, -4));
  assert(hypot(s - 3, l + 4) < 1e-9);
  for (const box of solids) assert(box.length === 4 && box[0] < box[1] && box[2] < box[3], `${box}`);
  assert(desk && bench && chair && board);
  console.log(`Verified the walk into the exchange in three years, ${sizes[0]} places in the room, and a shut house without it`);
}
when.now = START + 0.3;
{
  const { exchangeModel } = await import("../src/exchange/exchangeModel.js"), { Exchange, dice } = await import("../src/exchange/exchangeWorks.js");
  const model = exchangeModel(new T.Scene(), SITE), exchange = new Exchange({ random: dice(5) }), state = { point: null, hand: null, lift: 0, crank: 0 };
  while (model.grow());
  assert(model.ready);
  model.show(exchange, 0, 0, state);
  near(model.grabs, (g) => g.name);
  const names = new Set(model.grabs.map((g) => g.name)), eye = new T.Vector3(stations[0].at[0], stations[0].at[2] + 1.62, -stations[0].at[1]), origin = model.group.matrixWorld.clone().invert();
  const all = [...Array.from({ length: LINES }, (_, i) => i + 1).flatMap((n) => ["jack" + n, "drop" + n]), ...Array.from({ length: PAIRS }, (_, i) => i + 1).flatMap((n) => ["off" + n, "cam" + n, `plug${n}a`, `plug${n}b`, `key${n}a`, `key${n}b`])];
  for (const name of all) {
    assert(names.has(name), `Nothing to take hold of for ${name}`);
    const middle = new T.Box3().setFromObject(model.grabs.find((g) => g.name === name)).getCenter(new T.Vector3()).applyMatrix4(origin), far = eye.distanceTo(middle);
    assert(far < 1.9, `${name} is ${far.toFixed(2)} m from the eye`);
  }
  for (const g of model.grabs) assert(named(g.name) && thing(g.name), `No control for ${g.name}`);
  for (const id of ["lockwood", "victoria", "poole", "meetings"]) assert(names.has("scan-" + id), "Not on the shelf: " + id);
  for (const c of controls) assert(plain[c.id]?.name && plain[c.id].does, `No words for ${c.id}`);
  near(controls.flatMap((c) => c.keys), (k) => k);
  for (const name of outputs.filter((n) => n !== "ear" && n !== "generator")) assert(model.places[name], "No place " + name);
  // Every plug finds its jack, and a day of work has no wrong number in it.
  let triangles = 0;
  model.group.traverse((m) => { if (m.geometry && !names.has(m.name)) triangles += ((m.geometry.index ?? m.geometry.attributes.position).count / 3) * (m.count ?? 1); });
  assert(triangles > 5e4 && triangles < 4e5, `${round(triangles)} triangles`);
  for (let i = 0; i < 900; i++) { exchange.step(0.1); exchange.take(); if (i % 5 === 0) model.show(exchange, i / 10, 0.1, { ...state, hand: i % 200 < 60 ? "10a" : null, point: i % 200 < 60 ? "jack44" : null }); }
  model.group.updateMatrixWorld(true);
  model.group.traverse((m) => {
    assert(m.matrixWorld.elements.every(Number.isFinite), "A wrong number in " + (m.name || "a part"));
    const p = m.geometry?.attributes.position?.array;
    if (p) for (let i = 0; i < p.length; i++) if (!Number.isFinite(p[i])) assert.fail("A wrong number in the shape of " + (m.name || "a part"));
  });
  // The shadows come to an end.
  let turns = 0;
  while (model.uniforms.shaded.value < 1 && turns++ < 2000) model.shade(50, 0.1);
  assert.equal(model.uniforms.shaded.value, 1);
  console.log(`Verified the model of the exchange: ${round(triangles / 1000)} thousand triangles, ${model.grabs.length} things to take hold of`);

  const { exchangeFront } = await import("../src/exchange/exchangeFront.js"), front = exchangeFront(new T.Scene());
  const shows = (year, its, in_) => { front.show(year, its, in_); return front.group.visible ? front.group.children.map((g) => +g.visible).join("") : "none"; };
  assert.deepEqual([shows(1879, false, false), shows(1881, false, false), shows(1884, true, false), shows(1884, true, true), shows(1888.6, false, false), shows(1890, false, false)], ["none", "011", "110", "100", "011", "none"]);
}
{
  // The books: no hole in the text, every tag closed, and each source with a link.
  const { exchangeBook, listBook } = await import("../src/exchange/exchangeBook.js"), { handbook, sources } = await import("../src/exchange/exchangeHandbook.js");
  const text = (book) => { const list = typeof book === "function" ? book() : book; return JSON.stringify(list.pages ? [...(typeof list.pages === "function" ? list.pages() : list.pages)] : list).replaceAll('\\"', '"'); };
  for (const [name, book] of Object.entries({ exchangeBook, listBook, handbook })) {
    const all = text(book);
    assert(all.length > 3000, `${name} has ${all.length} letters`);
    assert(!/undefined|NaN|\[object/.test(all), `A hole in ${name}: ${/.{60}(undefined|NaN|\[object).{30}/.exec(all)?.[0]}`);
    for (const tag of ["p", "h3", "h4", "strong", "button", "table", "tr", "td", "svg", "div", "ol", "li", "a", "kbd"]) {
      const opened = all.match(new RegExp(`<${tag}(?=[ >])`, "g"))?.length ?? 0, closed = all.match(new RegExp(`</${tag}>`, "g"))?.length ?? 0;
      assert.equal(opened, closed, `${name}: ${opened} <${tag}> and ${closed} </${tag}>`);
    }
  }
  const all = text(handbook);
  // The scans: every picture is there, every bookmark and every button of the rules leads to a page,
  // and what is printed as odd lies on the right.
  const { scans, scan, picture, pictureOf, printed } = await import("../src/exchange/scans.js"), { bend, spreadOf } = await import("../src/exchange/scanBook.js");
  for (const b of scans) {
    assert(b.n % 2 === 0, `${b.id} has half a leaf`);
    const have = new Set(fs.readdirSync("public/books/" + b.id));
    assert.equal(have.size, b.n - b.blank.length, b.id);
    for (let k = 0; k < b.n; k++) { const url = picture(b, k); assert(url ? have.has(url.split("/").pop()) : b.blank.includes(k)); const p = printed(b, k); if (p) assert(p[0] % 2 !== k % 2 && pictureOf(b, ...p) === k, `${b.id} ${k}`); }
    assert(b.marks.length > 9 && b.marks.every(([k, title], i) => title && k >= 0 && k < b.n && !(i && b.marks[i - 1][0] >= k)), `The bookmarks of ${b.id}`);
    // The model of the book is as wide as its pages.
    assert(abs(b.size[1] / b.size[0] - b.aspect) < 0.03, `${b.id}: ${b.size[1] / b.size[0]}`);
  }
  assert(picture(scans[0], -1) === null && picture(scans[0], scans[0].n) === null);
  assert.deepEqual([0, 1, 2, 3, 4].map(spreadOf), [0, 1, 1, 2, 2]);
  const acts = [...all.matchAll(/data-act="([^"]+)"/g)].map((m) => m[1].split(" "));
  assert(acts.length > 12);
  for (const [id, p, y] of acts) assert(pictureOf(scan(id), +p, y) > 0, `${id} ${p}`);
  // A leaf starts flat, ends flat, and never bends back through the pages below it.
  for (const t of [0, 0.1, 0.35, 0.5, 0.8, 1]) { const a = bend(t); let z = 0; for (const [i, x] of a.entries()) { assert(x >= 0 && x <= Math.PI + 1e-9 && (!i || x >= a[i - 1])); z += Math.sin(x); assert(z > -1e-9); } }
  assert(bend(0).every((x) => x === 0) && bend(1).every((x) => abs(x - Math.PI) < 1e-9));
  for (const link of Object.values(sources)) assert(all.includes(link), `No link to ${link}`);
  console.log("Verified the three books of the exchange");
}
{
  // The voice: silence at rest, a sound for every blow, a voice only at the ear, nothing over full.
  const rate = 48000, block = 128;
  const sound = (seconds, state, strikes = []) => {
    const v = new ExchangeVoice(rate, { seed: 7 }), n = Math.ceil((rate * seconds) / block), out = outputs.map(() => new Float32Array(n * block)), part = out.map(() => new Float32Array(block));
    v.set({ ...quiet(), ...state });
    for (const [name, level, wait, where] of strikes) v.trigger({ name, level, where, wait });
    for (let i = 0; i < n; i++) { v.render(...part); part.forEach((x, k) => out[k].set(x, i * block)); }
    return Object.fromEntries(outputs.map((name, k) => [name, out[k]]));
  };
  const rms = (x) => sqrt(x.reduce((e, v) => e + v * v, 0) / x.length), peak = (x) => x.reduce((e, v) => max(e, abs(v)), 0);
  const still = sound(0.5, {});
  for (const name of outputs) assert(peak(still[name]) < 1e-3, `${name} is not silent at rest`);
  for (const blow of blows) {
    const all = sound(0.6, {}, [[blow, 0.9, 0, blow === "speech" ? [8, 180, 1] : undefined]]), loud = outputs.filter((name) => peak(all[name]) > 0.02);
    assert(loud.length === 1 && loud[0] === (["ring", "rattle", "speech"].includes(blow) ? "ear" : ["down", "up"].includes(blow) ? "sounder" : "board"), `${blow} is heard from ${loud}`);
    for (const x of Object.values(all)) assert(x.every(Number.isFinite) && peak(x) <= 1.2, `${blow} is too loud: ${peak(x)}`);
  }
  const work = sound(1, { turn: 1, line: 1, night: 1 });
  assert(rms(work.generator) > 0.01 && rms(work.bell) > 0.01 && rms(work.ear) > 1e-4 && rms(work.ear) < 0.05, `generator ${rms(work.generator)}, bell ${rms(work.bell)}, ear ${rms(work.ear)}`);
  // American Morse: every letter, and no more than one lever's worth of clicks.
  assert.equal(Object.keys(morse).length, 26);
  const [list, long] = clicks("SEATTLE", 1);
  assert(list.length % 2 === 0 && long > 2 && long < 6);
  for (let i = 1; i < list.length; i++) assert(list[i][2] > list[i - 1][2] && list[i][0] !== list[i - 1][0]);
  console.log("Verified the voice of the exchange");
}
