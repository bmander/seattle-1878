// The great fire of 6 June 1889: when it was where, what goes in which hour, and that the date,
// the tables and the shaders are fine enough to tell.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { burning, burntAt, dateAt, kindle, latest } from "../src/burning.js";
import { houseDay, packLife, yearOfDay } from "../src/later/days.js";
import { gather, modelNames } from "../src/later/bundle.mjs";
import { read as records1889 } from "../src/later/ground/bake.js";
import { burnt, burnTown, caught, falls, fire, front, middle } from "../src/later/fire.mjs";
import { dated, lives } from "../src/lives.js";
import { sift } from "../src/sift.js";
import { go } from "../src/timeline.js";
import { ABLAZE, CALM, FIRE, LAST, SUMMER, alive, dayOf, hourAt, lifeWords, span, when, yearAt } from "../src/time.js";
import { unpack } from "../src/tables.js";
import { check, finish, log } from "./kit/check.mjs";
import { json, read } from "./kit/files.mjs";

const DAY = dayOf(FIRE), { records, problems } = gather("data/later/records/", modelNames());
const on6June = (year) => year > CALM && year <= FIRE, near = (a, b, by, name) => assert(Math.abs(a - b) <= by, `${name}: ${a}, not ${b}`);
const ends = records.filter((r) => on6June(span(r)[1])), hour = (id) => hourAt(records.find((r) => r.id === id).end);

await check("the places name their books and their hour", () => {
  assert(!problems.length, problems.join());
  for (const q of fire.reached) {
    assert(q.why && q.place && ["text", "order", "guess"].includes(q.known) && q.sources.every((s) => fire.books[s]), q.place);
    near(caught(...q.at), q.hour, 0.01, q.place);
  }
});
await check("what is told of single buildings comes true", () => {
  // Bagley and Grant: the walls of the Kenney Block at 4:40, the Occidental Hotel alight at 6:30, …
  near(hour("CO0751"), 16.667, 0.06, "Kenney Block");
  const order = ["LK0022", "CO0203", "LK0006", "LK0007", "CO0751", "CO0542", "LK0010", "LK0005", "PS0023", "LW0030"].map(hour);
  log(order.map((h) => h.toFixed(2)).join(" "));
  order.forEach((h, i) => assert(!i || h > order[i - 1], `The order of number ${i}: ${order}`));
  assert(hour("LK0005") > 18.5 && hour("LK0006") > 15.5 && hour("LK0006") < 16.5);
  assert(falls(-300, -400, "brick") > falls(-300, -400));
});
await check("all that burnt goes during the afternoon and the evening", () => {
  assert(ends.length > 500);
  for (const r of ends) {
    if (!burnt(...middle(r))) { assert(r.end === FIRE, r.id + " lies outside"); continue; }
    assert(r.end > yearAt(14.75) && r.end < yearAt(21.6), `${r.id} at ${hourAt(r.end)}`);
    assert(alive(r, yearAt(14.5)) && !alive(r, FIRE), r.id);
  }
  // Some go in every half hour, and none waits for another day.
  for (let h = 15.5; h < 21; h += 0.5) assert(ends.some((r) => hourAt(r.end) >= h && hourAt(r.end) < h + 0.5), `Nothing goes at ${h}`);
  // Nothing that burnt stands among the ruins that begin with the last of it.
  const ruins = records.filter((r) => /^(LK003|VQ02)/.test(r.id) && on6June(span(r)[0]));
  assert(ruins.length >= 13);
  for (const r of ruins) assert(r.start > yearAt(15) && r.start < yearAt(20), r.id);
  assert.equal(records.find((r) => r.id === "LK0030").start, records.find((r) => r.id === "LK0005").end);
  // A new house does not come on the night of the fire.
  assert(!records.some((r) => span(r)[0] > CALM && span(r)[0] < FIRE && !ruins.includes(r)));
});
await check("the town of 1878 burns by the same hours, and the page gets them", () => {
  const town = burnTown(json("public/coast/index.gz")), page = unpack(read("dist/coast/index.gz"));
  const gone = town.inventory.filter((s) => s.life && on6June(span(s.life)[1]) && span(s.life)[1] < FIRE);
  assert(gone.length > 80, String(gone.length));
  const same = new Map(page.inventory.map((s) => [s.id, s.life?.end]));
  for (const s of gone) assert.equal(same.get(s.id), s.life.end, s.id);
  lives.load(page);
  for (const s of gone) {
    const i = lives.number(s.id), at = s.life.end;
    assert(lives.alive(i, at - 1e-6) && !lives.alive(i, at + 1e-6), `${s.id} is not told to the minute`);
  }
  const has = JSON.parse(readFileSync("data/later/streetcars.json", "utf8")).cars.filter((c) => c.gone?.[1] === FIRE);
  for (const c of has) assert(alive(c, CALM) && !alive(c, ABLAZE), `${c.id} runs on in the fire`);
});
await check("a house keeps its hour in 16 bits", () => {
  let last = -1;
  for (let year = 1850; year < LAST; year += 0.0103) assert(packLife(year) >= last && packLife(year) < 65000), (last = packLife(year));
  last = -1;
  for (let h = 0; h < 23; h += 1 / 6) { const v = packLife(yearAt(h)); assert(v > last, `Hour ${h}`); last = v; }
  for (const year of [1878.33, 1888.27, yearAt(16.667), yearAt(21), FIRE, 1889.485, 1893.5]) near(yearOfDay(packLife(year)), year, 5.1e-4, "And back");
  assert(packLife(FIRE) > packLife(yearAt(22.7)));
  near(houseDay(FIRE + 0.001) - houseDay(FIRE), 1, 1e-6, "After the fire a number is a thousandth of a year again");
  for (const r of ends) assert(houseDay(r.end - 1e-5) < packLife(r.end) && houseDay(r.end + 1e-5) >= packLife(r.end) - 0.5, r.id);
  assert(dated(yearAt(16)) < dated(yearAt(16.01)));
});
await check("the clock goes by the minute on this day only, and the date in three steps", () => {
  when.set(1885.6);
  assert.equal(when.clock, when.now);
  const at = (h) => (when.to(DAY + h / 24), [when.now, when.clock]);
  assert.deepEqual(at(12)[0], CALM);
  assert.deepEqual(at(16)[0], ABLAZE);
  near(hourAt(when.clock), 16, 1e-6, "The hour");
  assert.deepEqual(at(23), [FIRE, FIRE]);
  // The hours go by, and everybody hears of each minute, never of one before.
  at(14.5);
  let last = 0, heard = 0;
  const off = when.on(() => heard++), days = new Set();
  for (let h = 14.5; h <= 21.75; h += 1 / 60) { at(h); assert(when.clock >= last); last = when.clock; days.add(when.now); }
  off();
  assert(heard > 400 && days.size === 2 && !ends.some((r) => r.end < FIRE && alive(r, when.clock)));
  // The days before and after have no such hours.
  when.to(DAY + 1 + 0.5);
  assert(when.now > FIRE && when.clock === when.now);
  when.to(DAY - 1 + 0.9);
  assert(when.now < CALM && when.clock === when.now);
});
await check("wharves, streets and poles go where the fire has passed", () => {
  const at = (h) => when.to(DAY + h / 24), wharf = [-520, -460], inshore = [-400, -300], hill = [-100, -300];
  at(17);
  assert.equal(dateAt(...wharf), ABLAZE, "Without the hours all goes at once");
  kindle(unpack(read("dist/coast/index.gz")).fire);
  for (const [x, y] of [wharf, inshore, [-300, -600], [-640, -700]]) near(burntAt(x, y), caught(x, y) + fire.falls.ground, 0.03, `${x}, ${y}`);
  assert.equal(burntAt(...hill), null);
  // What the records call a wharf of that day burns, to its end in the bay, and all before the last date.
  const decks = records1889("data/later/ground").filter((r) => r.kind === "deck" && r.outline && span(r)[1] === FIRE);
  assert(decks.length > 25, String(decks.length));
  for (const { id, outline } of decks) for (let i = 0; i < outline.length; i += 2) {
    const hour = burntAt(outline[i], outline[i + 1]);
    assert(hour > 14.75 && hour < 22, `${id} at ${outline.slice(i, i + 2)}: ${hour}`);
  }
  const gone = (h, place) => (at(h), dateAt(...place) === FIRE);
  assert(!gone(14.5, inshore) && burning.value.x < 0 && latest() === when.now);
  assert(gone(17, inshore) && !gone(17, wharf) && gone(18.5, wharf) && !gone(22, hill) && latest() === FIRE);
  // Yesler's wharf was burning at five. A ship is off by then.
  assert(!gone(17.2, wharf) && dateAt(...wharf, when.now, true) === FIRE);
  assert(gone(23, hill) && gone(23, wharf) && burning.value.x < 0);
  // Another year asks for itself.
  at(20);
  assert.equal(dateAt(...wharf, 1888), 1888);
  when.set(1885.6);
  assert.equal(dateAt(...wharf), when.now);
  // The card gets what stands at either date. What goes and what comes are both among them.
  const days = [1880, 1889.43, 1889.43, 1890, 1880, 1889, 1891, 1892], { order, alive } = sift(4, days, (i) => i, ABLAZE, FIRE);
  assert.deepEqual([alive, ...order.slice(0, 2)], [2, 0, 1]);
  assert.equal(sift(4, days, (i) => i, ABLAZE).alive, 1);
});
await check("a photograph of the fire keeps its moment", () => {
  when.to(DAY + 20 / 24);
  const { hour } = when, back = when.goal;
  when.set(1889.429, { exact: true });
  assert(when.clock === 1889.429 && records.every((r) => !on6June(span(r)[1]) || alive(r, when.clock)), "It shows its first hour");
  when.pass(60);
  assert.equal(when.clock, 1889.429);
  when.set(back);
  near(hourAt(when.clock), hour, 0.02, "And the hour is back");
});
await check("a trip through the years stops before the fire and goes on through it", () => {
  for (const from of [SUMMER, LAST]) {
    // The hour of the day stays as it is on a trip.
    when.set(from);
    when.to(Math.floor(when.at) + 14 / 24);
    go(FIRE);
    let last = when.clock;
    for (let i = 0; when.now !== when.goal; i++) {
      assert(i < 5000);
      when.step(1 / 60);
      if (when.now === when.goal) break;
      assert(from === SUMMER ? when.clock >= last && when.clock <= CALM : when.clock <= last && when.clock >= CALM);
      last = when.clock;
    }
    assert(when.hour > 13 && when.hour < 14.75, "One comes before it begins");
    assert(ends.every((r) => alive(r, when.clock)));
  }
});
await check("the panel of a building tells the hour", () => {
  assert.match(lifeWords(records.find((r) => r.id === "CO0751")).gone, /^Gone in the fire of 6 June 1889, about 4:40 pm$/);
});
finish("The great fire");
