// The sun over the slider of years: where it stands, how the date travels, and that the
// sky never flashes.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { COLS, Film, ROWS, SPAN, sunTrail } from "../src/sunTrail.js";
import { skyOf } from "../src/daylight.js";
import { meanSky, skies } from "../src/meanSky.js";
import { cloud, weather } from "../src/weather.js";
import { declination, way as wayTo } from "../src/sun.js";
import { ABLAZE, FIRE, FIRST, LAST, WALK, YEAR, dusk, travel, when } from "../src/time.js";

// The weather reaches from the first day to past the last, see check-weather.mjs. The clouds
// come first in its file, in shares of the sky, and summer is the clear season.
const file = gunzipSync(readFileSync(new URL("../public/distance/weather.gz", import.meta.url))), cover = file.subarray(0, file.length / 6);
assert.ok(cover.length >= 8 * Math.ceil((LAST - FIRST) * YEAR) && cover.every((c) => c <= 100));
assert.equal(cloud(0, 0.5), 0);
weather(file);
const noons = (from, to) => {
  const days = [...Array(cover.length / 8).keys()].filter((day) => day % YEAR >= from && day % YEAR < to);
  return days.reduce((sum, day) => sum + cloud(day, 0.5), 0) / days.length;
};
assert.ok(noons(181, 243) < 0.62 && noons(334, 365) > 0.75);
// Noon of the sun falls into the fifth part of the day, from 12 to 3 by the clock.
assert.ok(Math.abs(cloud(100, 0.5) * 100 - (cover[803] + (cover[804] - cover[803]) * (12.1556 / 3 - 3.5))) < 1e-6);

// The sky at noon through the year at Seattle, and evening at the end of every trip.
const rad = Math.PI / 180, lat = 47.608 * rad;
// Height of the sun as a sine. Midnight is where a day begins.
const height = (day) => {
  const d = declination(day) * rad;
  return Math.sin(lat) * Math.sin(d) + Math.cos(lat) * Math.cos(d) * Math.cos(2 * Math.PI * ((day % 1) - 0.5));
};
const top = (day) => Math.asin(height(Math.floor(day) + 0.5)) / rad;
assert.ok(Math.abs(top(172) - 65.8) < 0.2 && Math.abs(top(355) - 19) < 0.2);
assert.ok(Math.abs(declination(80.5)) < 0.01);
for (let day = 0; day < YEAR; day++) assert.ok(height(dusk(FIRST + (day + 0.5) / YEAR)) < 0, `The sun is still up on day ${day}`);
assert.equal(when.days, dusk(WALK));

// A trip begins and ends slowly enough to see single days, whichever way it goes.
const FRAME = 1 / 60;
for (const [from, to] of [[WALK, FIRE], [FIRST, LAST], [LAST, FIRST], [WALK, WALK + 1 / 12], [WALK, WALK - 1]]) {
  let trip = { days: dusk(from), speed: 0 }, frames = [];
  while (trip.days !== dusk(to)) {
    const next = travel(trip, dusk(to), FRAME);
    assert.ok((next.days - trip.days) * (to - from) > 0, "The date turns back on its way");
    frames.push(Math.abs(next.days - trip.days));
    trip = next;
    assert.ok(frames.length < 180, `From ${from} to ${to} takes more than three seconds`);
  }
  assert.equal(trip.speed, 0);
  assert.ok(frames[0] < 0.1 && frames.at(-1) < 0.1);
  if (Math.abs(to - from) > 5) assert.ok(Math.max(...frames) > 100);
}
// Turning round on the way does not jump.
let trip = { days: dusk(WALK), speed: 0 };
for (let i = 0; i < 25; i++) trip = travel(trip, dusk(FIRE), FRAME);
const { days, speed } = trip;
trip = travel(trip, dusk(FIRST), FRAME);
assert.ok(Math.abs(trip.days - days) <= speed * FRAME);
while (trip.days !== dusk(FIRST)) trip = travel(trip, dusk(FIRST), FRAME);

// One day leaves one line, where the sun was.
const film = new Film(), noon = COLS / 2;
const row = (dec) => Math.floor(((dec + SPAN / 2) / SPAN) * ROWS);
film.expose(172, 173);
for (let c = 0; c < COLS; c++)
  for (let r = 0; r < ROWS; r++) if (film.data[r * COLS + c]) assert.ok(Math.abs(r - row(23.44)) < 8);
film.clear();
film.expose(0, 365);
assert.ok(film.data.slice(row(25) * COLS).every((v) => !v) && film.data.slice(0, row(-25) * COLS).every((v) => !v));

// No more than three flashes a second at any steady pace. A flash is a rise and a fall by a
// tenth of full white, as in the guidelines for the web (WCAG 2.3.1). It counts where a good
// part of the band does it at once.
const bright = (v) => 0.12 + 0.75 * (1 - Math.exp(-v * 1.15));
// Exposes a frame for every day that next gives, until it gives none, and counts from the
// frame start on.
function flashes(next, start = 0, dt = FRAME) {
  film.clear();
  const rows = [];
  for (let r = row(-22); r < row(22); r += 3) rows.push({ r, low: null, high: null, up: null, flashes: 0 });
  let now = next(), n = 0;
  for (let day; (day = next()) !== undefined; now = day) {
    film.frame(now, day, dt);
    if (n++ < start) continue;
    for (const q of rows) {
      // Over some two degrees of the sky, and not a single line.
      let v = 0;
      for (let k = -12; k <= 12; k++) v += bright(film.data[(q.r + k) * COLS + noon]) / 25;
      q.low = Math.min(q.low ?? v, v);
      q.high = Math.max(q.high ?? v, v);
      if (q.up !== true && v > q.low + 0.1) (q.up = true), (q.high = v);
      if (q.up !== false && v < q.high - 0.1) {
        if (q.up) q.flashes++;
        (q.up = false), (q.low = v);
      }
      if (q.up) q.low = v;
      else q.high = v;
    }
  }
  return rows.map((q) => q.flashes).sort((a, b) => b - a)[Math.floor(rows.length / 4)];
}
let worst = 0;
const last = (LAST - FIRST) * YEAR, seconds = 3;
for (const pace of [0.02, 0.05, 0.15, 0.3, 0.5, 1, 1.25, 1.35, 1.45, 1.6, 1.75, 1.9, 2.2, 3, 5, 9, 15, 30, 60]) {
  // On a slow screen, too, more goes by between two frames.
  for (const rate of [60, 30]) {
    // Back and forth between the first day and the last, where there is weather.
    let i = 0;
    const next = () => {
      if (i > (seconds + 1) * rate) return;
      const way = (4000 + (i++ * pace * YEAR) / rate) % (2 * last);
      return way < last ? way : 2 * last - way;
    };
    const share = flashes(next, rate, 1 / rate) / seconds;
    worst = Math.max(worst, share);
    if (process.argv.includes("--list")) console.log(`${pace} years a second, ${rate} frames: ${share.toFixed(1)} flashes a second`);
    assert.ok(share <= 3, `${share.toFixed(1)} flashes a second at ${pace} years a second and ${rate} frames`);
  }
}
// A whole trip lasts less than three seconds, and flashes no more often than one second may.
for (const [from, to] of [[FIRST, LAST], [LAST, FIRST], [WALK, FIRE], [WALK, WALK + 3]]) {
  let trip = { days: dusk(from), speed: 0 }, done = false;
  const n = flashes(() => {
    if (done) return;
    const { days } = trip;
    done = days === dusk(to);
    trip = travel(trip, dusk(to), FRAME);
    return days;
  });
  if (process.argv.includes("--list")) console.log(`From ${from} to ${to}: ${n} flashes`);
  assert.ok(n <= 3, `${n} flashes from ${from} to ${to}`);
}

// Once a whole year is on the film, every frame has the gaps of other days in the same band.
// Some years have more sun than others, but its middle stays within a few degrees.
film.clear();
const bands = [], pace = (20 * YEAR) / 60;
for (let i = 0; i < 40; i++) {
  film.frame(2000 + i * pace, 2000 + (i + 1) * pace, FRAME);
  if (i >= 30) bands.push(film.data.slice());
}
const total = (band) => band.reduce((sum, v) => sum + v, 0);
const middle = (band) => (band.reduce((sum, v, k) => sum + v * Math.floor(k / COLS), 0) / total(band)) * (SPAN / ROWS) - SPAN / 2;
if (process.argv.includes("--list")) console.log("Middle of the band", bands.map((band) => middle(band).toFixed(1)).join(" "));
for (const [i, band] of bands.entries()) {
  if (!i) continue;
  const change = band.reduce((sum, v, k) => sum + Math.abs(v - bands[i - 1][k]), 0) / total(band);
  assert.ok(change > 0.02 && change < 0.4, `Two frames differ by ${change.toFixed(3)}`);
  assert.ok(Math.abs(middle(band)) < 6, `The band stands at ${middle(band).toFixed(1)} degrees`);
}
// It is the weather of the year up to the date, however the date got there.
const year = new Film(), slid = new Film();
year.expose(5000 - 365, 5000);
for (let day = 5600; day > 5000; day -= 40) slid.frame(day, day - 40, FRAME);
slid.clear();
slid.frame(5040, 5000, FRAME);
const gain = total(slid.data) / total(year.data);
assert.ok(gain > 0.2 && year.data.every((v, i) => Math.abs(slid.data[i] / gain - v) < 1e-3));

// Behind the tracks stands the mean of all the skies that go by. Its table gives what one gets
// by adding up the skies of every hour, here halfway up, where the clouds count for little.
const linear = (v) => ((Math.min(1, v) + 0.055) / 1.055) ** 2.4, screen = (v) => 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055;
const halfway = (from, to) => [...meanSky(from, to).slice(3, 6)].map(screen);
const lum = (c) => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2];
for (const [from, to] of [[9500, 9865], [9801, 9831], [9660, 9690], [9800, 9801]]) {
  const sum = [0, 0, 0], hours = (to - from) * 24;
  for (let h = 0; h < hours; h++) skyOf(from + (h + 0.5) / 24).high.forEach((v, i) => { sum[i] += linear(v) / hours; });
  halfway(from, to).forEach((v, i) => assert.ok(Math.abs(v - screen(sum[i])) < 0.035, `Mean sky from ${from} to ${to}: ${v} instead of ${screen(sum[i])}`));
}
// It is brighter in June than in December, and bluer than grey. Less than a day counts as one.
const june = halfway(9660, 9690), december = halfway(9801, 9831);
assert.ok(lum(june) > lum(december) + 0.06 && june[2] > june[0] + 0.08 && december[2] > december[0]);
assert.deepEqual(meanSky(9660.2, 9660.3), meanSky(9659.3, 9660.3));
// The mornings glow in the east, the evenings in the west.
const WEST = wayTo(0, 270), { dawnWay, duskWay } = skies.uniforms, side = (w) => w.value.x * WEST[0] + w.value.y * WEST[2];
skies.step(9500, 9865, FRAME, true);
assert.ok(side(duskWay) > 0.7 && side(dawnWay) < -0.5);
// No part of it flashes at any pace, from one day a second to all years in one.
let shimmer = 0;
for (const pace of [1, 2, 3, 4, 6, 9, 14, 25, 50, 90, 180, 365, 550, 730, 1100, 2000, 4000, 9000]) {
  const SECONDS = 6, marks = ["meanTop", "meanHigh", "meanLow"].map((name) => ({ name, low: 0, high: 0, up: null, turns: 0 }));
  for (let i = 0; i < (SECONDS + 1) * 60; i++) {
    const at = (n) => { const way = (4000 + (n * pace) / 60) % (2 * last); return way < last ? way : 2 * last - way; };
    skies.step(at(i), at(i + 1), FRAME, !i);
    for (const m of marks) {
      const v = lum(skies.uniforms[m.name].value.toArray().map(screen));
      if (i <= 60) { m.low = m.high = v; continue; }
      m.low = Math.min(m.low, v);
      m.high = Math.max(m.high, v);
      if (m.up !== true && v - m.low > 0.1) (m.up = true), m.turns++, (m.high = v);
      else if (m.up !== false && m.high - v > 0.1) (m.up = false), m.turns++, (m.low = v);
    }
  }
  const share = Math.max(...marks.map((m) => m.turns)) / 2 / SECONDS;
  shimmer = Math.max(shimmer, share);
  if (process.argv.includes("--list")) console.log(`${pace} days a second: the sky itself flashes ${share.toFixed(1)} times a second`);
  assert.ok(share <= 3, `The sky flashes ${share.toFixed(1)} times a second at ${pace} days a second`);
}

// The sky of a whole trip through the app. The last picture is the still evening again.
const step = () => {
  const from = when.days;
  when.step(FRAME);
  return sunTrail.step(FRAME, from);
};
when.set(FIRE, { animate: true });
let shown = 0;
while (step()) assert.ok(++shown < 500, "The sky does not come to rest");
const { exposed, rush, daylight } = sunTrail.uniforms;
const still = () => !exposed.value && rush.value === 0 && daylight.value.toArray().every((v) => v === 1);
assert.ok(when.now === ABLAZE && shown > 60 && still());
// A date that is set at once leaves nothing on the sky, also in the middle of a trip.
when.set(FIRST, { animate: true });
for (let i = 0; i < 30; i++) step();
assert.ok(when.now < FIRE && exposed.value);
when.set(WALK);
assert.ok(when.now === WALK && step() && still() && !step());

// Days that a hand pulls past draw their tracks as well, although the date itself takes them
// whole and at once. A few days a second lie side by side, and do not blink one by one.
for (const pace of [5, 16, 60, 400]) {
  const start = Math.floor(when.at), hour = when.at - start;
  let at = when.at, least = Infinity, most = 0;
  for (let i = 0; i < 180; i++) {
    const from = at;
    at += pace * FRAME;
    when.to(Math.floor(at - hour) + hour, { follows: true });
    when.step(FRAME);
    assert.ok(sunTrail.step(FRAME, from, at) && exposed.value);
    if (i < 60) continue;
    least = Math.min(least, rush.value);
    most = Math.max(most, rush.value);
  }
  assert.ok(least > 0.1 && most - least < 0.05, `The mean sky counts from ${least} to ${most} at ${pace} days a second`);
  // Let go, the tracks fade.
  assert.ok(step() && exposed.value && rush.value > least * 0.8);
  let left = 0;
  while (step()) assert.ok(++left < 500, "The sky does not come to rest");
  assert.ok(left > 30 && still());
  when.set(WALK);
  step();
}
{
  const film = new Film(), days = 16 * FRAME, lit = [];
  for (let i = 0; i < 180; i++) {
    film.frame(4200 + i * days, 4200 + (i + 1) * days, FRAME);
    if (i > 60) lit.push(film.data.reduce((sum, v) => sum + v, 0));
  }
  assert.ok(Math.min(...lit) > 0.2 * Math.max(...lit), "The tracks blink");
}

console.log(`Verified the sun of every day, five trips and at most ${worst.toFixed(1)} flashes a second, ${shimmer.toFixed(1)} of the mean sky.`);
