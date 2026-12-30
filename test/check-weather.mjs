// The weather of every hour: its file, what is known of some days, and the words for it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { daylight, light, skyOf } from "../src/daylight.js";
import { FIRST, HOUR, LAST, WALK, YEAR, dayOf, decimal, when } from "../src/time.js";
import { basis, inferred, origin, reasons, written } from "../src/diaries.js";
import { fair, inWords, lender, source, weather, weatherAt } from "../src/weather.js";
import { reading } from "../src/weatherGlass.js";

const day = (text) => dayOf(decimal(text));
// Without its file the sky stays clear, and there is nothing to read off.
assert.ok(fair(weatherAt(5000)) && reading(5000) === null);

const file = gunzipSync(readFileSync(new URL("../public/distance/weather.gz", import.meta.url))), days = file.length / 48;
assert.ok(Number.isInteger(days) && days >= Math.ceil((LAST - FIRST) * YEAR));
// Rain of six kinds, snow only where something falls, and fog.
assert.ok(file.subarray(24 * days).every((c) => c < 32 && (c & 7) < 6 && (!(c & 8) || c & 7)));
weather(file);

let snow = 0, rain = 0, hours = 0;
const warmth = Array(12).fill(0).map(() => []);
for (let at = 0; at < days; at += 1 / 6) {
  const w = weatherAt(at), text = `Day ${at}`;
  for (const k of ["cloud", "rain", "snow", "fog", "wet", "lies"]) assert.ok(w[k] >= 0 && w[k] <= 1, `${text}, ${k} ${w[k]}`);
  assert.ok(w.warm > -20 && w.warm < 39, `${text}, ${w.warm} °C`);
  // Snow does not fall into warm air.
  if (w.snow > 0.9) assert.ok(w.warm < 4, `${text}, snow at ${w.warm} °C`);
  hours++;
  rain += w.rain > 0.04;
  snow += w.rain > 0.04 && w.snow > 0.5;
  warmth[new Date(Date.UTC(FIRST, 0, 1) + at * 864e5).getUTCMonth()].push(w.warm);
}
assert.ok(rain / hours > 0.1 && rain / hours < 0.25 && snow / hours > 0.001 && snow / hours < 0.02, `Rain in ${rain / hours} and snow in ${snow / hours} of the hours`);
const mean = warmth.map((list) => list.reduce((a, b) => a + b) / list.length);
assert.ok(mean[0] > 1 && mean[0] < 6 && mean[6] > 15 && mean[6] < 20, `January ${mean[0]} °C and July ${mean[6]} °C`);
// Nothing jumps, least of all at midnight.
for (let at = 1; at < days - 1; at++) assert.ok(Math.abs(weatherAt(at + 0.02).warm - weatherAt(at - 0.02).warm) < 2.5, `Midnight before day ${at}`);

// The big snow of January 1880, the dry day of the Great Fire and the cold January of 1862.
const most = (from, to, what) => { let v = -99; for (let at = from; at < to; at += 1 / 24) v = Math.max(v, what(weatherAt(at))); return v; };
assert.ok(most(day("1880-01-06"), day("1880-01-13"), (w) => w.lies) > 0.8);
assert.ok(most(day("1889-06-06"), day("1889-06-07"), (w) => w.rain) === 0 && most(day("1889-06-06"), day("1889-06-07"), (w) => w.warm) > 18);
let frost = 0;
for (let d = day("1862-01-01"); d < day("1862-02-01"); d += 1 / 8) frost += weatherAt(d).warm / 248;
assert.ok(frost < mean[0] - 1.5, `January 1862 at ${frost} °C, others at ${mean[0]}`);
assert.match(source(day("1878-05-01")), /Olympia/);
assert.match(source(day("1874-05-01")), /Esquimalt/);
assert.match(source(day("1865-05-01")), /barometer/);
assert.match(source(day("1851-08-01")), /Borrowed/);
for (const [from, to] of [["1851-08-01", "1863-08-01"], ["1852-02-29", "1864-02-29"], ["1855-12-30", "1867-12-30"]]) {
  const [lent, own] = [from, to].map((d) => weatherAt(day(d) + 0.5));
  for (const k in own) assert.ok(Math.abs(lent[k] - own[k]) < 1e-6, `${k} of ${from} is not that of ${to}`);
}

// Phelps on the Battle of Seattle: overcast from the evening before.
for (let at = day("1856-01-25") + 0.85; at < day("1856-01-26") + 0.9; at += 1 / 24) assert.ok(weatherAt(at).cloud > 0.97, `${weatherAt(at).cloud} of the sky under cloud at the battle`);

// The evening of the walk had gaps in its clouds as it was painted, and it was dry until night.
const walk = dayOf(WALK) + HOUR / 24;
for (let h = -1; h <= 1; h += 0.25) assert.ok(fair(weatherAt(walk + h / 24)), `The walk ${h} hours later`);
const settled = (at) => { when.to(at); for (let i = 0; i < 2000 && daylight.step(1 / 60); i++); };
settled(walk);
assert.equal(light.other.value, 0);
// On another date the evening is still only under a fair sky.
let shut = day("1878-12-01") + HOUR / 24;
while (weatherAt(shut).rain < 0.4) shut++;
settled(shut);
assert.ok(light.other.value === 1 && light.falling.value > 0.35 && light.deck.value > 0 && light.murk.value > 0);
daylight.step(1 / 60, {});
assert.ok(!light.falling.value && !light.murk.value && !light.deck.value, "A photograph is compared without rain");
when.to(Math.floor(shut) + 0.5);
daylight.step(1 / 60, {});
assert.ok(light.other.value === 1 && light.beamLight.value.x > 0.8 && !light.falling.value && !light.murk.value && !light.deck.value, "Nor is there any by day");
settled(shut);

// Under a closed sky the light is duller and has no sun in it, and it is still day.
const sum = (c) => c[0] + c[1] + c[2];
let clear, dull;
for (let d = day("1880-06-01"); !(clear && dull); d++) {
  const { cloud, rain, fog } = weatherAt(d + 0.5);
  if (cloud < 0.1) clear ??= skyOf(d + 0.5);
  if (cloud === 1 && !rain && !fog) dull ??= skyOf(d + 0.5);
}
assert.ok(sum(dull.beam) < 0.03 * sum(clear.beam) && dull.stars === 0 && dull.deck === 1 && !clear.deck);
assert.ok(sum(dull.low) > 1.2 && sum(dull.low) < sum(clear.low) && Math.max(...dull.high) - Math.min(...dull.high) < 0.1);
// A leap of years reaches its weather within a second.
settled(day("1889-06-06") + 0.5);
when.to(shut);
let frames = 0;
while (daylight.step(1 / 60) && light.falling.value < 0.35) frames++;
assert.ok(frames < 75, `${frames} frames until it rains`);

const said = (w) => inWords({ cloud: 1, rain: 0, snow: 0, fog: 0, ...w });
assert.deepEqual([{ cloud: 0 }, { cloud: 0.3 }, { cloud: 0.5 }, { cloud: 0.8 }, {}, { fog: 1 }, { rain: 0.1 }, { rain: 0.5 }, { rain: 0.7 }, { rain: 1 }, { rain: 0.5, snow: 1 }, { rain: 1, snow: 1 }].map(said),
  ["Clear", "Fair", "Partly cloudy", "Cloudy", "Overcast", "Fog", "Drizzle", "Light rain", "Rain", "Heavy rain", "Light snow", "Heavy snow"]);
const { fahrenheit, celsius } = reading(day("1889-06-06") + 0.6);
assert.ok(Math.abs(fahrenheit - 32 - celsius * 1.8) <= 1.4);

// The diaries, as the archive has them.
assert.match(source(day("1900-05-01")), /Seattle/);
assert.equal(lender(day("1878-05-01")), null);
for (const [at, from] of [["1851-08-01", "1863-08-01"], ["1855-12-31", "1867-12-31"]]) assert.equal(lender(day(at)), day(from), at);
for (const at of ["1856-01-01", "1893-12-31", "1903-07-01"]) assert.equal(lender(day(at)), null, at);
const book = JSON.parse(gunzipSync(readFileSync(new URL("../public/distance/diaries.gz", import.meta.url))));
const cells = (text) => { const { places, rows } = written(book, day(text)); return Object.fromEntries(rows.map(({ name, cells }) => [name, Object.fromEntries(cells.map((c, i) => [places[i], c && [c.text, c.more, c.doubted].join("|")]))])); };
const first = cells("1878-05-01");
assert.deepEqual(first.Highest, { Olympia: "57 °F|13.9 °C|false", Esquimalt: "55 °F|12.8 °C|false" });
assert.deepEqual(first["Rain and melted snow"], { Olympia: "0.03 in|0.8 mm|false", Esquimalt: "0.01 in|0.3 mm|false" });
assert.equal(cells("1880-01-10").Lowest.Olympia, "26 °F|−3.3 °C|false");
assert.match(cells("1878-01-07").Highest.Olympia, /true$/);
assert.ok(cells("1900-05-01").Highest.Seattle);
for (const none of ["1851-08-01", "1856-01-26", "1871-12-31"]) assert.equal(written(book, day(none)), null, none);
// Every degree that was written was a whole one.
for (const { TMAX, TMIN } of Object.values(book)) for (const e of [...TMAX, ...TMIN]) if (e !== null) { const f = [e].flat()[0] * 0.18 + 32; assert.ok(Math.abs(f - Math.round(f)) < 0.1, `${f} °F`); }
assert.deepEqual(basis(book, day("1889-06-06")), { hours: "Olympia", warmth: "Olympia" });
// Days with a gap in one diary or both, or with a warmth at Olympia that the archive doubts.
assert.deepEqual(basis(book, day("1882-03-09")), { hours: null, warmth: "Olympia" });
assert.deepEqual(basis(book, day("1893-01-25")), { hours: "Esquimalt", warmth: "Olympia" });
assert.deepEqual(basis(book, day("1878-01-07")), { hours: "Olympia", warmth: "Esquimalt" });
assert.deepEqual(basis(book, day("1865-05-01")), { hours: null, warmth: null });
assert.deepEqual(basis(book, day("1903-07-02")), { hours: "Seattle", warmth: "Seattle" });
// From 1894 on the walk is as warm, as cold and as wet as Seattle's own observer noted.
// The file has means of three hours and no gap at midnight, so a short peak or one at midnight comes out lower.
const own = { days: 0, high: 0, low: 0, far: 0 };
for (let at = day("1894-01-01"); at < days - 1; at++) {
  if (basis(book, at).warmth !== "Seattle" || basis(book, at).hours !== "Seattle") continue;
  const noted = (what) => [book.Seattle[what][at - book.Seattle.from]].flat(), hour = Array.from({ length: 24 }, (_, i) => weatherAt(at + (i + 0.5) / 24)), warm = hour.map((w) => w.warm);
  const high = Math.abs(Math.max(...warm) - noted("TMAX")[0] / 10), low = Math.abs(Math.min(...warm) - noted("TMIN")[0] / 10), codes = file.subarray(24 * (days + at), 24 * (days + at + 1));
  if (noted("PRCP")[1] !== "T") assert.equal(codes.some((c) => c & 7), noted("PRCP")[0] > 0, `Rain on day ${at}`);
  if (noted("SNOW")[1] !== "T" && noted("PRCP")[0]) assert.equal(codes.some((c) => c & 8), noted("SNOW")[0] > 0, `Snow on day ${at}`);
  own.days++;
  own.high += high;
  own.low += low;
  own.far += Math.max(high, low) > 3;
}
assert.ok(own.days > 3600 && own.high / own.days < 0.8 && own.low / own.days < 0.8 && own.far / own.days < 0.01, `${own.days} days in Seattle, off by ${own.high / own.days} and ${own.low / own.days} °C, ${own.far} of them by more than 3`);
assert.match(reasons(book, day("1878-05-01")), /as the scene was painted/);
assert.match(reasons(book, day("1856-01-26")), /Phelps/);
assert.match(inferred(day("1889-06-06") + 0.6).heading, /^\d+ °F, [a-z ]+$/);
assert.match(inferred(day("1880-01-10") + 0.6).heading, /snow/);
for (const at of ["1851-08-01", "1889-06-06", "1880-01-10"]) assert.doesNotMatch(Object.values(inferred(day(at) + 0.6)).join(), /NaN|undefined/);
for (const [at, words] of [["1903-07-02", "from the day’s record at Seattle"], ["1851-08-01", "from 1 Aug 1863, twelve years later"], ["1889-06-06", "from the day’s record at Olympia"], ["1865-05-01", "from old barometer readings"]]) assert.equal(origin(book, day(at)), words);
console.log(`${days} days of weather, rain in ${(100 * rain / hours).toFixed(0)}% of the hours and snow in ${(100 * snow / hours).toFixed(1)}%`);
