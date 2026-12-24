// The sun over the slider of years: where it stands, how the date travels, and that the
// sky never flashes.
import assert from "node:assert/strict";
import { Film, declination, height } from "../src/sunTrail.js";
import { FIRE, FIRST, LAST, WALK, YEAR, travel, when } from "../src/time.js";

// The sky at noon through the year at Seattle, and evening at the end of every trip.
const top = (day) => (Math.asin(height(Math.floor(day) + 0.5)) * 180) / Math.PI;
assert.ok(Math.abs(top(172) - 65.8) < 0.2 && Math.abs(top(355) - 19) < 0.2);
assert.ok(Math.abs(declination(80.5)) < 0.01);
for (let day = 0; day < YEAR; day++) assert.ok(height(day + 0.83) < 0, `The sun is still up on day ${day}`);
assert.ok(Math.abs((when.days % 1) - 0.83) < 1e-9);

// A trip begins and ends slowly enough to see single days, whichever way it goes.
const FRAME = 1 / 60, at = (year) => Math.floor((year - FIRST) * YEAR) + 0.83;
for (const [from, to] of [[WALK, FIRE], [FIRST, LAST], [LAST, FIRST], [WALK, WALK + 1 / 12], [WALK, WALK - 1]]) {
  let trip = { days: at(from), speed: 0 }, frames = [];
  while (trip.days !== at(to)) {
    const next = travel(trip, at(to), FRAME);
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
let trip = { days: at(WALK), speed: 0 };
for (let i = 0; i < 25; i++) trip = travel(trip, at(FIRE), FRAME);
const { days, speed } = trip;
trip = travel(trip, at(FIRST), FRAME);
assert.ok(Math.abs(trip.days - days) <= speed * FRAME);
while (trip.days !== at(FIRST)) trip = travel(trip, at(FIRST), FRAME);

// One day leaves one line, where the sun was.
const COLS = 128, ROWS = 960, SPAN = 84, film = new Film(), noon = COLS / 2;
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
let worst = 0;
for (const pace of [0.5, 1, 1.25, 1.35, 1.45, 1.6, 1.75, 1.9, 2.2, 3, 5, 9, 15, 30]) {
  film.clear();
  const rows = [], seconds = 3;
  for (let r = row(-22); r < row(22); r += 3) rows.push({ r, low: null, high: null, up: null, flashes: 0 });
  let now = 4000;
  for (let i = 0; i < (seconds + 1) * 60; i++) {
    film.frame(now, (now += (pace * YEAR) / 60), FRAME);
    if (i < 60) continue;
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
  const share = rows.map((q) => q.flashes / seconds).sort((a, b) => b - a)[Math.floor(rows.length / 4)];
  worst = Math.max(worst, share);
  if (process.argv.includes("--list")) console.log(`${pace} years a second: ${share.toFixed(1)} flashes a second`);
  assert.ok(share <= 3, `${share.toFixed(1)} flashes a second at ${pace} years a second`);
}
console.log(`Verified the sun of every day, five trips and at most ${worst.toFixed(1)} flashes a second.`);
