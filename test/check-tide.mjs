// The tide: what the constants give against the levels that NOAA took from its gauge, the water of the
// walk, and the flats of the Duwamish that it covers and lays bare.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { afloat, floats, launch, lowest } from "../src/afloat.js";
import { DEEP, XS, YS, bedOf, unpack } from "../src/flats/bed.js";
import { town1878 } from "../src/first/town1878.mjs";
import { lives } from "../src/lives.js";
import { within } from "../src/outskirts.js";
import { FIRST, LAST, WALK, dayOf, decimal, when } from "../src/time.js";
import { FOOT, SEA, feet, pace, sea, table, tide, tideAt, turnsBetween } from "../src/tide.js";
import { told } from "../src/tideGauge.js";

const constants = JSON.parse(readFileSync(new URL("../data/tides.json", import.meta.url)));
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length, near = (a, b, by, what) => assert.ok(Math.abs(a - b) < by, `${what}: ${a}, not ${b}`);

// ---- the table
// Nineteen years, in which the plane of the moon's way swings once round. The higher high water and the lower low water
// of each day have the means that the gauge has, though nothing in the constants says so.
{
  const from = dayOf(1870), highs = [], lows = [], all = [];
  for (let day = from; day < from + 6940; day += 1) {
    const rows = table(day);
    assert.ok(rows.length >= 2 && rows.length <= 5, `${rows.length} high and low waters on day ${day}`);
    rows.slice(1).forEach((row, i) => assert.ok(row.high !== rows[i].high && row.at > rows[i].at && (row.high ? row.z > rows[i].z : row.z < rows[i].z), `The waters of day ${day}`));
    if (day % 5 === 0) for (let h = 0; h < 24; h++) all.push(tideAt(day + h / 24));
  }
  // A day of the moon has 24 hours and 50 minutes. In one of the sun a water is sometimes left out.
  for (let at = from; at < from + 6940; at += 1.03505) {
    const rows = turnsBetween(at, at + 1.03505), up = rows.filter((r) => r.high).map((r) => r.z), down = rows.filter((r) => !r.high).map((r) => r.z);
    if (up.length) highs.push(Math.max(...up));
    if (down.length) lows.push(Math.min(...down));
  }
  near(mean(highs), 0, 0.02, "The mean higher high water");
  near(mean(lows), -constants.datums.high, 0.02, "The mean lower low water");
  near(mean(all), constants.datums.mean - constants.datums.high, 0.01, "The mean water");
  const most = Math.max(...highs), least = Math.min(...lows);
  assert.ok(most > 0.3 && most < 0.75 && least > -5 && least < -4.4, `From ${least} to ${most}`);
}
// What the service itself predicts for some hours of those years, by the clock of Greenwich and in metres above mean
// lower low water: https://api.tidesandcurrents.noaa.gov/api/prod/, station 9447130.
for (const [text, level] of [
  ["1851-08-14T03:00Z", 3.389], ["1851-11-24T14:00Z", 3.737], ["1878-07-02T19:00Z", -0.697], ["1878-07-03T20:00Z", -0.615], ["1878-10-10T09:00Z", 1.683],
  ["1878-11-27T23:00Z", 2.58], ["1896-01-02T12:00Z", 2.657], ["1896-05-28T19:00Z", -1.015], ["1903-01-30T06:00Z", 0.381], ["1903-06-26T20:00Z", -0.905],
]) near(tideAt(dayOf(FIRST) + (Date.parse(text) - Date.UTC(FIRST, 0, 1)) / 864e5 - 122.334 / 360) + constants.datums.high, level, 0.08, `The tide of ${text}`);
// Nothing jumps where one part of the reckoning ends and the next begins.
for (let at = 0; at < dayOf(LAST); at += 10) near(tideAt(at + 1e-6), tideAt(at - 1e-6), 0.01, `Day ${at}`);
// High water comes about fifty minutes later every day, as the moon does.
{
  const from = dayOf(1878.3), twice = turnsBetween(from, from + 29.53).filter((r) => r.high).length;
  assert.ok(twice >= 55 && twice <= 58, `${twice} high waters in a month`);
}
near(feet(0) * FOOT, 3.463, 1e-9, "The high tide of the town in the tables");
{
  const at = dayOf(decimal("1878-07-02")) + 0.49, now = told(at);
  assert.ok(now.high < -1 && now.rows.length >= 3 && now.rows.every((r) => /^\d+:\d\d [ap]m$/.test(r.clock)), JSON.stringify(now));
  assert.equal(now.way, Math.abs(pace(at)) < 0.06 ? "slack" : pace(at) > 0 ? "rising" : "falling");
}

// ---- the water of the walk
when.set(WALK);
sea.step(0.016, false);
for (let i = 0; i < 400; i++) sea.step(0.05, false);
near(sea.level, SEA + tideAt(when.at), 0.01, "The water at the start");
// Somebody who sets another hour sees the water go there, and not by way of its mean.
{
  const from = sea.level, to = when.at + 0.3;
  when.to(to);
  const goal = SEA + tideAt(when.at);
  for (let i = 0; i < 40; i++) {
    sea.step(0.016, false);
    assert.ok(sea.level > Math.min(from, goal) - 0.02 && sea.level < Math.max(from, goal) + 0.02, `The water at ${sea.level} between ${from} and ${goal}`);
  }
  near(sea.level, goal, 0.01, "The water at another hour");
}
// A photograph has the town at high tide at once, and the walk gets its own tide back.
sea.step(0.016, true);
assert.equal(tide.tideline.value, SEA);
sea.step(0.016, false);
near(sea.level, SEA + tideAt(when.at), 1e-6, "The water after a photograph");

// ---- the flats
const read = (name) => new Uint8Array(gunzipSync(readFileSync(new URL("../public/distance/" + name, import.meta.url))));
const ground = unpack(read("flats.gz")), bed = bedOf(ground), at = (x, y) => bed(x, y) - SEA;
const map = JSON.parse(readFileSync(new URL("../data/tideflats.json", import.meta.url)));
assert.equal(ground.heights.length, XS.length * YS.length);
assert.ok(ground.heights.every((z) => z >= -16.01 && z < 3), "The heights of the ground");
assert.equal(bed(XS[0] - 1, 0), null);
const tester = (rings) => { const tests = rings.map(within); return (x, y) => tests.reduce((odd, test) => odd !== test(x, y), false); };
const onFlats = tester(map.flats), inChannel = tester(map.channels);
let flats = 0, dry = 0, wet = 0, water = 0;
for (let y = -3800; y < -900; y += 25) for (let x = -4400; x < -300; x += 25) {
  if (!onFlats(x, y)) continue;
  const z = at(x, y), channel = inChannel(x, y);
  // Every high tide covers them but at the very edge.
  assert.ok(z < 0.75, `The flats at ${x}, ${y} are at ${z}`);
  if (channel) water++, (wet += z < -2.5);
  else flats++, (dry += z > -3.46);
}
assert.ok(dry / flats > 0.93, `${dry} of ${flats} places lie dry at mean lower low water`);
assert.ok(wet / water > 0.6, `${wet} of ${water} places in the channels are deep`);
// The area that the map hatches, in square kilometres.
assert.ok(flats * 625e-6 > 5 && flats * 625e-6 < 9, `${flats * 625e-6} square kilometres`);
// The river has water at every tide, and its banks stand above the highest.
for (const [x, y] of [[-2300, -4180], [-3600, -5300], [-2900, -5900]]) {
  const row = Array.from({ length: 41 }, (_, i) => Math.min(at(x + 10 * (i - 20), y), at(x, y + 10 * (i - 20))));
  assert.ok(Math.min(...row) < -4.6, `The river near ${x}, ${y} is ${Math.min(...row)}`);
}
for (const [x, y] of [[-2600, -4700], [-3300, -4600], [-2000, -4500]]) assert.ok(at(x, y) > 0.1 && at(x, y) < 2.5, `The marsh at ${x}, ${y} is ${at(x, y)}`);
// Ships lay at the wharves at any tide. Before the town the bottom falls away.
for (const [x, y] of [[-560, -560], [-520, -400], [-600, 100]]) assert.ok(at(x, y) < DEEP, `The bay at ${x}, ${y} is ${at(x, y)}`);

// ---- one walks on the marsh, and not on the mud
const { city, town } = town1878();
near(town.outland.height(-2600, -4700), bed(-2600, -4700), 1e-6, "The marsh under one's feet");
assert.ok(!(town.outland.height(-2000, -2200) > SEA), "The relief has the bay where the flats are");

// ---- what floats
lives.load(city);
launch(city, bed);
const rest = (id) => afloat.rests.value.image.data[lives.number(id)], ships = city.owners.filter((id) => id.startsWith("ship:"));
assert.ok(ships.length > 15);
for (const id of ships) assert.ok(floats(lives.number(id)) && rest(id) < 0 && rest(id) > -90, `${id} goes down to ${rest(id)}`);
assert.ok(rest("raft:yesler") < -90 && rest("beach") < -150 && rest("wharf:commercial") === 0 && lowest("S063", [0, 0], bed) === 0);
console.log(`The tide from 1851 to 1903, ${(flats * 625e-6).toFixed(1)} square kilometres of flats, and ${ships.length} ships that go up and down.`);
