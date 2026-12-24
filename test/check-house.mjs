// Tests of the house that is built of a bill of lumber: the order of the work, the loads,
// what has to wait for what, the model on its lot, and the carpenters. Every block runs,
// then the failures are listed together.
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import * as T from "three";
import miller from "../data/orders/miller.json" with { type: "json" };
import { beacon } from "../src/beacon.js";
import { extend } from "../src/city.js";
import { nearRelief } from "../src/horizon.js";
import { DAY, Job, reason } from "../src/house/job.js";
import { houseModel } from "../src/house/houseModel.js";
import { Bill } from "../src/mill/bill.js";
import { billPages } from "../src/mill/billBook.js";
import { outland } from "../src/outland.js";
import { decode } from "../src/scene.js";
import { makeTerrain } from "../src/terrain.js";
import { day, decimal, when } from "../src/time.js";

const began = performance.now(), failures = [];
let count = 0;
async function check(name, body) {
  count++;
  try { await body(); } catch (e) { failures.push([name, e]); }
}
const { abs, hypot, max, min } = Math, foot = 0.3048;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const sawn = (n = 99) => { const bill = new Bill(miller); bill.lines.slice(0, n).forEach((q) => bill.stack(q)); return bill; };
const go = (job) => { while (job.haul() || job.build()); return job; };

await check("every piece of work has its turn", () => {
  const { order, sticks, extras, stages, works } = miller, total = sticks.length + extras.length;
  assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: total }, (_, i) => i));
  assert(stages.every(({ to }, i) => to > (stages[i - 1]?.to ?? 0)) && stages.at(-1).to === total);
  const { items } = new Job(new Bill(miller)), n = (name) => items.filter((q) => q.name === name).length;
  assert.equal(n("steps"), 2, "steps before both outer doors");
  const wanted = (what) => sum(works.items.filter((q) => what.test(q.what)).map((q) => q.want));
  assert.deepEqual([n("window"), n("door")], [wanted(/^Window/), wanted(/door$/)], "as many as the works make");
  assert(items.every(({ name }, k) => { const job = new Job(new Bill(miller)); if (k % 97) return true; job.up = k; return job.deed; }), "every kind of work has a name");
});
await check("nothing hangs in the air", () => {
  // Whatever goes up touches wood that is there, or the foundation. In feet, with some play.
  const { items } = new Job(new Bill(miller)), there = [], play = 0.75;
  const loose = [];
  for (const { stick } of items) {
    if (!stick) continue;
    const [, u0, v0, z0, u1, v1, z1] = stick, box = [min(u0, u1), max(u0, u1), min(v0, v1), max(v0, v1), min(z0, z1), max(z0, z1)];
    const held = box[4] < 0.8 || there.some((q) => [0, 2, 4].every((i) => q[i] <= box[i + 1] + play && box[i] <= q[i + 1] + play));
    if (!held) loose.push(stick);
    there.push(box);
  }
  assert.deepEqual(loose, []);
});
await check("the wagons bring all of it, and in time", () => {
  const { pieces, loads, loadDays, days, needs, items, dates, total } = sawn().job;
  assert.equal(pieces.length, new Bill(miller).pieces);
  assert(loads.length >= 20 && loads.length <= 30 && loads.every((q) => q.feet <= 640) && loads.at(-1).to === pieces.length);
  assert.equal(days.length, total);
  assert(needs.every((n, k) => n < 0 || loadDays[n] <= days[k]), "no stick before its load");
  assert(needs.every((n, k) => (n < 0) === !items[k].stick), "every stick is cut from a piece");
  assert(items.every(({ name }, k) => !["window", "door"].includes(name) || days[k] >= dates.ready));
  assert([...loadDays, ...days].every((d) => new Date(Date.UTC(1878, 0, 1 + Math.floor((d - 1878) * 365 + 0.01))).getUTCDay() !== 0), "nobody works on Sundays");
  assert.deepEqual([day(days[0]), day(days.at(-1))], ["3 June 1878", day(decimal(miller.site.done))]);
});
await check("the work waits for what is missing", () => {
  const bill = new Bill(miller), { job } = bill;
  assert(job.waits === "wagons" && !job.haul() && !job.build() && !job.missing.length);
  job.sent = true;
  assert(!job.haul() && job.waits === "lumber" && /has not sawn/.test(reason(job)));
  for (const q of bill.lines) {
    bill.stack(q);
    go(job);
    assert(!job.done && reason(job), "and says why");
  }
  assert(job.hauled === job.loads.length && job.waits === "works" && /windows/.test(reason(job)));
  assert(!job.items.slice(0, job.up).some(({ name }) => name === "window" || name === "door"));
  bill.asked = true;
  go(job);
  assert(job.done && job.waits === "done" && !job.deed && job.nextItem === null && job.nextLoad === null);
  assert.equal(sum(job.stock({ hauled: job.hauled, up: job.up })), 0, "nothing is left over");
});
await check("lumber is on the wharf, at the lot or in the house", () => {
  const bill = sawn(), { job } = bill;
  bill.asked = job.sent = true;
  go(job);
  let last = { hauled: 0, up: 0 };
  for (let year = job.dates.ordered; year < 1878.52; year += DAY) {
    const seen = job.shown(year), gone = job.gone(seen.hauled), stock = job.stock(seen);
    assert(seen.hauled >= last.hauled && seen.up >= last.up);
    assert(gone.every((n, i) => n >= stock[i] && stock[i] >= 0 && n <= bill.lines[i].lot));
    last = seen;
  }
  assert.deepEqual(last, { hauled: job.loads.length, taken: job.loads.length, up: job.total });
  assert.deepEqual([job.shown(1878.33), job.shown(job.dates.until)].map((q) => q.up + q.hauled), [0, 0]);
  assert.equal(job.shown(1880).up, job.total);
});
await check("without a visitor the crew builds it, a day at a time", () => {
  const bill = new Bill(miller), { job } = bill, { dates } = job, up = (year) => job.shown(year).up;
  assert.deepEqual([job.own, up(1878.33), up(dates.frame - DAY), up(job.days.at(-1)), up(1882), up(dates.until)], [false, 0, 0, job.total, job.total, 0]);
  // A day that has come is whole, whatever was rounded off, and the pieces rise one by one on the way there.
  for (const at of new Set(job.days)) assert.equal(up(at - 5e-5), job.days.filter((q) => q <= at).length, `${at}`);
  let last = 0, most = 0;
  for (let year = dates.frame - DAY; year < job.days.at(-1); year += DAY / 40) { const n = up(year); assert(n >= last); most = max(most, n - last); last = n; }
  assert(most < 14, `${most} at once`);
  const seen = job.shown(dates.frame + 4 * DAY);
  assert(seen.hauled > 4 && seen.taken === seen.hauled && job.stock(seen).some((n) => n > 0) && job.stock(seen).every((n) => n >= 0), "with lumber beside it");
  // The first lot on the wharf makes it the house of the visitor, until the order goes back.
  bill.stack(bill.lines[0]);
  assert.deepEqual([job.own, up(1882)], [true, 0]);
  Object.assign(bill, { asked: true });
  job.sent = true;
  bill.clear();
  assert.deepEqual([job.own, up(1882), bill.kept], [false, job.total, new Bill(miller).kept]);
  assert(!bill.done);
});
await check("the order book tells known from supposed", () => {
  const bill = new Bill(miller), pages = billPages(bill, false, 1878.45), html = (key) => pages.find((q) => new RegExp(key).test(JSON.stringify([q.key, q.id, q.title]) )).html;
  const days = html("Day by day"), about = html("What we know");
  const rows = (text) => [...text.matchAll(/<tr>.*?<\/tr>/gs)].map(([q]) => q).filter((q) => /<td>/.test(q));
  assert(rows(days).length === 8 && rows(about).length > 10);
  for (const row of [...rows(days), ...rows(about)]) assert.equal([...row.matchAll(/class="mark (known|supposed|reckoned)"/g)].length, 1, row);
  // Only what a newspaper of the time says counts as known.
  const known = rows(days).filter((q) => /mark known/.test(q));
  assert(known.length === 1 && /4 June/.test(known[0]) && /loc\.gov/.test(known[0]));
  const dates = [...days.matchAll(/data-act="day-([\d-]+)"/g)].map((q) => q[1]);
  assert.deepEqual(dates, [...dates].sort());
  assert.deepEqual([dates[0], dates.at(-1)], [miller.ordered, miller.site.done]);
});
await check("the browser keeps the house", () => {
  const bill = sawn(9), { job } = bill, again = () => { const other = new Bill(miller); other.restore(JSON.parse(JSON.stringify(bill.kept))); return other; };
  job.sent = true;
  go(job);
  assert(job.up > 0 && job.up < job.total);
  assert.deepEqual(again().kept, bill.kept);
  // A store from before there was a house, and stores that tell nonsense.
  const old = new Bill(miller);
  old.restore({ stacked: [0, 1], asked: true });
  assert.deepEqual([old.job.kept, old.stacked.length], [{ sent: false, hauled: 0, up: 0 }, 2]);
  for (const bad of [null, 3, { sent: true, hauled: 1e9, up: 1e9 }, { sent: true, hauled: "x", up: -4 }, { hauled: 5, up: 5 }]) {
    old.restore({ stacked: [], asked: false, job: bad });
    assert.deepEqual([old.job.hauled, old.job.up], [0, 0], JSON.stringify(bad));
  }
});
await check("the paper offers what can be done at the house", () => {
  const bill = new Bill(miller), page = (site) => billPages(bill, false, 1878.45, site).find(({ html }) => /In this order/.test(html)).html;
  const acts = (site) => [...page(site).matchAll(/data-act="(\w+)"/g)].map((q) => q[1]);
  assert.deepEqual(acts(), ["house", "rise"]);
  for (const q of bill.lines) bill.stack(q);
  assert.deepEqual(acts(), ["send", "drive", "house"]);
  bill.job.sent = true;
  assert.deepEqual([acts(), acts({ mine: true })], [["drive", "house", "finish"], ["drive", "house", "finish", "crew"]]);
  bill.asked = true;
  go(bill.job);
  assert.deepEqual(acts(), ["house", "rise"]);
  assert(/Finished/.test(page()) && !/undefined|NaN/.test(billPages(bill, false, 1878.6).map((q) => q.html).join("")));
});

// ------------------------------------------------------------------ On the lot
const read = (name) => { const d = fs.readFileSync(new URL("../public/" + name, import.meta.url)); return new Uint8Array(d[0] === 31 ? zlib.gunzipSync(d) : d); };
const bytes = read("grounds.bin"), meta = JSON.parse(new TextDecoder().decode(bytes.subarray(0, bytes.indexOf(10)))), land = new T.Scene();
decode(bytes, meta, land, new T.MeshBasicMaterial());
const city = JSON.parse(new TextDecoder().decode(read("coast/index.gz")));
const slope = beacon(read("distance/beacon.gz"), new T.Scene(), "").ground;
const town = extend(Object.assign(makeTerrain(land.getObjectByName("land"), meta.trees), { outland: outland(nearRelief(read("distance/shore.gz"), city), slope, city) }), city);
const bill = sawn(), { job } = bill;
bill.asked = job.sent = true;
const model = houseModel({ scene: new T.Scene(), software: true }, bill, (x, y) => town.height(x, y));
const all = () => { while (model.show(job.total)); };

await check("the lot is free, and one can walk around the house", () => {
  const boxes = [...model.walls];
  for (const [s0, s1, l0, l1] of boxes) for (let s = s0; s <= s1; s += 0.4) for (let l = l0; l <= l1; l += 0.4) assert(town.valid(...model.outside(s, l)), `something stands at ${s}, ${l}`);
  model.stock(job.gone(job.loads.length));
  for (const [s0, s1, l0, l1] of model.stacks) for (const s of [s0, s1]) for (const l of [l0, l1]) assert(town.valid(...model.outside(s, l)), `no room for a stack at ${s}, ${l}`);
  const [, back, , side] = [model.walls[0][0], model.walls[1][1], 0, model.walls[0][3]];
  for (const [s, l] of [[-1.5, 0], [back / 2, side + 1], [back + 1, 0]]) assert(town.valid(...model.outside(s, l)));
});
await check("a later house of this size takes over the lot", () => {
  const years = fs.readFileSync(new URL("../data/later/years.json", import.meta.url), "utf8");
  assert.equal(+years.match(new RegExp(`"${miller.site.record}":\\s*\\[([\\d.]+)`))[1], miller.site.until);
});
await check("the model has all of the house, and stands on its ground", () => {
  all();
  const box = new T.Box3(), { long, wide, ell } = miller.house;
  let vertices = 0;
  model.group.updateMatrixWorld(true);
  for (const mesh of model.group.children.filter((q) => ["frame", "foundation"].includes(q.name))) {
    const { position } = mesh.geometry.attributes;
    vertices += position.count;
    assert(position.array.every(Number.isFinite));
    for (let i = 0; i < position.count; i += 3) box.expandByPoint(new T.Vector3().fromBufferAttribute(position, i));
  }
  assert(box.max.x > (long + ell) * foot && box.max.x < (long + ell) * foot + 3 && box.min.x < 0 && box.min.x > -4, "long");
  assert(box.max.z - box.min.z > wide * foot && box.max.z - box.min.z < wide * foot + 2, "wide");
  assert(box.max.y > 7 && box.max.y < 11, "high");
  // The foundation goes into the ground all around.
  const [s0, s1, l0, l1] = model.walls[0];
  for (const [s, l] of [[s0, l0], [s0, l1], [s1, l0], [s1, l1], [model.walls[1][1], 0]]) {
    const ground = town.height(...model.outside(s, l)) - model.base;
    assert(ground < -0.1 && box.min.y < ground, `ground at ${ground}`);
  }
  assert(vertices < 5e5, `${vertices} vertices`);
});
await check("it grows piece by piece", () => {
  const drawn = () => sum(model.group.children.filter((q) => q.name === "frame" && q.visible).map((q) => q.geometry.drawRange.count));
  let last = -1;
  for (let n = 0; n <= job.total; n += 61) {
    model.show(n);
    assert(drawn() > last);
    last = drawn();
  }
  model.show(0);
  assert.equal(drawn(), 0);
  model.launch(3);
  model.launch(job.total - 1);
  assert(model.aloft === 2 && model.fly(0.3) === 2 && model.fly(2) === 0 && !model.group.children.some((q) => q.name === "flying"));
});

// ------------------------------------------------------------------ The carpenters
await check("the carpenters build, and hand over the hammer", async () => {
  const nodes = {}, node = () => ({ hidden: true, textContent: "", append() {}, replaceChildren() {}, setAttribute() {}, classList: { toggle() {}, add() {}, remove() {} }, style: { setProperty() {} }, dataset: {} });
  globalThis.document = { querySelector: () => null, getElementById: (id) => (nodes[id] ??= node()), createElement: node, body: node() };
  const { building } = await import("../src/house/building.js");
  const mine = new Bill(miller), pose = { x: 0, y: 0, z: 0, photo: null }, viewer = { scene: new T.Scene(), software: true, terrain: {} };
  let papers = 0;
  const site = building({ viewer, terrain: () => town, pose, reducedMotion: { matches: false }, api: { invalidate() {}, changed() {}, stand([x, y]) { Object.assign(pose, { x, y }); } } }, { bill: mine, paper() { papers++; }, keep() {} });
  const run = (seconds, dt = 0.1) => { for (let i = 0; i < seconds / dt; i++) site.step(dt); };
  const { job } = mine;
  run(1);
  assert(!site.model, "nothing is made for somebody far away");
  // On the evening of the walk there is nothing on the lot yet, but the line of days is there.
  Object.assign(pose, { x: miller.site.at[0] + 12, y: miller.site.at[1] });
  when.set(1878.33);
  run(1);
  assert(!nodes.days.hidden && !nodes.dayPlay.hidden && !site.model?.group.visible);
  // Whoever comes to the lot and has nothing to do with it sees the house go up by itself.
  site.act("rise");
  assert(site.days.running);
  let seen = 0;
  for (let i = 0; i < 400 && site.days.running; i++) { site.step(0.05); const { up } = job.shown(when.now); assert(up >= seen); seen = up; }
  run(1);
  assert(seen === job.total && !nodes.days.hidden && /finished/.test(nodes.dayWord.textContent), `${seen}, ${nodes.dayWord.textContent}`);
  assert(job.up === 0 && !mine.kept.job.sent, "and it stays the work of the crew");
  site.act("day-1878-06-04");
  run(1);
  assert(!site.days.running && /^4 June · /.test(nodes.dayWord.textContent), nodes.dayWord.textContent);
  nodes.dayLine.value = 0;
  nodes.dayLine.oninput();
  run(1);
  assert(job.shown(when.now).up === 0 && /foundation/.test(nodes.dayWord.textContent));
  Object.assign(pose, { x: 0, y: 0 });
  run(1);
  assert(nodes.days.hidden);
  for (const q of mine.lines) mine.stack(q);
  when.set(job.dates.sawn);
  run(3);
  assert(site.model.group.visible && job.hauled === 0, "nobody has sent the wagons");
  site.act("send");
  site.act("house");
  run(30);
  assert(job.hauled > 2 && job.up > 20 && when.now >= job.dates.frame - 0.001, `${job.hauled} loads, ${job.up} pieces`);
  // Walls keep a walker out.
  const at = (s, l) => site.model.outside(s, l);
  assert(viewer.terrain.vehicles(...at(3, 0)) && !viewer.terrain.vehicles(...at(-3, 0)));
  // Beside the house E takes the hammer, and the crew stands by.
  const press = () => nodes.aboard.onclick?.();
  [pose.x, pose.y] = at(-1.5, 0);
  run(1);
  const before = job.up;
  press();
  assert(job.up === before + 1 && site.mine);
  run(20);
  assert.equal(job.up, before + 1, "the crew waits");
  site.act("crew");
  run(5);
  assert(job.up > before + 5 && !site.mine);
  // An earlier day shows the house of that day, and nothing is built there.
  const up = job.up;
  when.set(job.dates.sawn);
  run(5);
  assert.equal(job.up, up);
  // Without anybody near no piece goes up.
  when.set(job.latest);
  Object.assign(pose, { x: 0, y: 0 });
  run(10);
  assert.equal(job.up, up);
  // The rest at once, with the windows ordered.
  site.act("finish");
  run(60);
  assert(job.done && mine.asked && site.model.stacks.length === 0, `${job.up} of ${job.total}`);
  assert(abs(when.now - job.days.at(-1)) < 2 * DAY);
  when.set(job.dates.until + 0.1);
  run(1);
  assert(!site.model.group.visible && !viewer.terrain.vehicles(...at(3, 0)), "and it makes way for the later town");
  assert(papers === 0);
});

for (const [name, e] of failures) console.error(`\n✗ ${name}\n${e.message}\n${(e.stack ?? "").split("\n").filter((l) => /\.m?js:/.test(l)).slice(0, 4).join("\n")}`);
console.log(`\n${count - failures.length} of ${count} checks of the house passed in ${((performance.now() - began) / 1000).toFixed(1)} s`);
process.exit(failures.length ? 1 : 0);
