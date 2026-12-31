// The hours of the day: where the sun, the moon and the stars stand, how the time moves, and
// that the light of the walk's own evening is still the one in which the town was painted.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { weather, weatherAt } from "../src/weather.js";
import { hourOf, lightAt, moonAt, starsAt, sunAt, sunrise, sunset, way } from "../src/sun.js";
import { CALM, EVENING, FIRE, FIRST, HOUR, LAST, SUMMER, WALK, YEAR, dayOf, decimal, oclock, tens, weekday, when, yearOf } from "../src/time.js";
import { awake, daylight, light, palette, skyOf } from "../src/daylight.js";
import { PerspectiveCamera } from "three";
import { filled, iris, opened, placed } from "../src/iris.js";
import { walkFov } from "../src/lens.js";
import { DISC, SIZE, SLOPES } from "../src/moon.js";
import { CLOSE, called, geared, glass } from "../src/ribbon.js";
import { moment } from "../src/dateline.js";
import { stirring } from "../src/evening.js";
import { parseView, viewHash } from "../src/viewHash.js";

const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? "Value"}: ${a} instead of ${b}`);
const day = (y, m, d) => (Date.UTC(y, m - 1, d) - Date.UTC(FIRST, 0, 1)) / 864e5;
const walk = dayOf(WALK);
// Width and height of a JPEG.
function sizeOf(file) {
  for (let i = 2; i < file.length; i += 2 + file.readUInt16BE(i + 2)) if (file[i + 1] >= 0xc0 && file[i + 1] <= 0xc2) return [file.readUInt16BE(i + 7), file.readUInt16BE(i + 5)];
}

// Seattle's longest and shortest days, and noon.
assert.equal(walk, day(1878, 5, 1));
near(sunset(day(1878, 6, 21)) - sunrise(day(1878, 6, 21)), 15.98, 0.1, "Hours of the longest day");
near(sunset(day(1878, 12, 21)) - sunrise(day(1878, 12, 21)), 8.42, 0.1, "Hours of the shortest day");
near(sunAt(walk, 12).az, 180, 0.01);
assert.ok(sunAt(walk, 19).az > 270 && sunAt(walk, 5).az < 90);
// A direction has the length of one, and the evening glows where the old sky had its west.
const west = way(0, 270);
near(Math.hypot(...west), 1, 1e-9);
// New moon with the eclipse of 29 July 1878, full moon with that of 13 August.
assert.ok(moonAt(day(1878, 7, 29), 14).lit < 0.002 && moonAt(day(1878, 8, 12), 16).lit > 0.997);
const moon = moonAt(day(1878, 7, 29), 14), sun = sunAt(day(1878, 7, 29), 14);
const apart = Math.acos(way(moon.alt, moon.az).reduce((s, v, i) => s + v * way(sun.alt, sun.az)[i], 0)) / (Math.PI / 180);
assert.ok(apart < 3, "The moon misses the sun on the day of the eclipse");
// The north of its face lies at a right angle to the way of the moon among the stars, to within the
// 5 degrees by which that way is tilted. So the face leans left when it rises and right when it sets.
const lean = (at) => {
  const m = moonAt(at, (at % 1) * 24), a = way(m.alt, m.az), up = way(90, 0), pole = starsAt(at, (at % 1) * 24).map(([, y, z]) => -0.3978 * y + 0.9175 * z);
  const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0), right = [a[1] * up[2] - a[2] * up[1], a[2] * up[0] - a[0] * up[2], a[0] * up[1] - a[1] * up[0]];
  near(dot(a, pole), 0, 0.1, "The moon off its way");
  return { alt: m.alt, east: m.az < 180, right: Math.atan2(dot(pole, right), dot(pole, up) - dot(a, pole) * a[1]) / (Math.PI / 180) };
};
for (let i = 0; i < 400; i++) {
  const { alt, east, right } = lean(walk + i * 1.137);
  if (alt > 0 && alt < 12) assert.ok(east ? right < -5 : right > 5, `The moon leans by ${right} degrees in the ${east ? "east" : "west"}`);
}
// The picture of the face has its two squares, and the shader reads them as the tool has drawn them.
assert.deepEqual(sizeOf(readFileSync("public/distance/moon.jpg")), [2 * SIZE, SIZE]);
const tool = readFileSync("seattle/tools/moon.py", "utf8");
assert.ok(tool.includes(`SIZE, DISC = ${SIZE}, ${DISC} `) && +tool.match(/^SLOPES = (\S+)/m)[1] === SLOPES, "moon.js and moon.py differ");
// Polaris stands about as high as Seattle lies north, at every hour.
const ra = 37.95 * (Math.PI / 180), dec = 89.264 * (Math.PI / 180), pole = [Math.cos(dec) * Math.cos(ra), Math.cos(dec) * Math.sin(ra), Math.sin(dec)];
for (const h of [0, 5, 13, 21]) near(Math.asin(starsAt(walk, h)[1].reduce((s, v, i) => s + v * pole[i], 0)) / (Math.PI / 180), 47.6, 1.5, "Height of Polaris");
const stars = gunzipSync(readFileSync("public/distance/stars.gz"));
assert.ok(stars.length % 6 === 0 && stars.length > 6000);

// The walk begins in its evening. The date moves without the hour changing its light.
assert.ok(when.evening && Math.abs(when.hour - HOUR) < 1e-9 && when.now === WALK);
for (const year of [SUMMER, 1859, 1870.9, 1878.96, 1889.43, LAST]) {
  when.set(year);
  assert.ok(when.evening, `No evening in ${year}`);
  near(sunAt(dayOf(when.now), when.hour).alt, sunAt(walk, HOUR).alt, 1e-6, "Height of the sun in the evening");
}
when.set(WALK);
when.to(walk + 1 + 9 / 24);
assert.ok(!when.evening && when.hour > 8.99 && when.hour < 9.01);
near(when.now, WALK + 1 / 365, 2e-3);
when.to(walk + hourOf(walk, EVENING) / 24);
assert.ok(when.evening && when.now === WALK, "One does not come back to the walk");
when.to(-5);
assert.equal(when.at, dayOf(SUMMER), "The walk begins in the summer of its first year");
when.to(1e9);
assert.ok(when.now <= LAST);
when.to(NaN);
when.set(WALK);
when.rest();
assert.ok(when.evening && when.now === WALK);
for (let d = dayOf(SUMMER); d <= dayOf(LAST); d++) assert.equal(dayOf(yearOf(d)), d);
for (const d of [walk, day(1878, 12, 21), day(1880, 6, 21)]) for (let h = 0.25; h < 24; h += 0.5) near(hourOf(d, lightAt(d, h)), h, 1e-6, `Hour ${h}`);
// So does every day by its date, which is rounded when it is set.
for (let d = walk; d < walk + 800; d++) { when.set(decimal(new Date(Date.UTC(FIRST, 0, 1 + d)).toISOString().slice(0, 10))); assert.equal(dayOf(when.goal), d); }
when.set(WALK);
// A glide ends where it was sent.
when.to(walk + 0.25, { animate: true });
for (let i = 0; when.gliding; i++) { assert.ok(i < 400); when.step(1 / 60); }
near(when.at, walk + 0.25, 1e-9);
// The time passes by itself, over midnight as well, and is nobody's doing.
const moves = when.moves;
for (let i = 0; i < 3600; i++) when.pass(1 / 60);
near((when.at - walk - 0.25) * 86400, 60, 1e-3, "Seconds in a minute");
when.pass(-5);
when.pass(NaN);
near((when.at - walk - 0.25) * 86400, 60, 1e-3);
when.pass(18 * 3600);
assert.ok(dayOf(when.now) === walk + 1 && when.hour < 0.02 && when.moves === moves);
// A glide and a trip through the years go on, and the time that passed meanwhile is not lost.
when.to(walk + 0.25);
when.to(walk + 0.5, { animate: true });
for (let i = 0; when.gliding; i++) { assert.ok(i < 400); when.pass(2); when.step(1 / 60); if (!when.gliding) near((when.at - walk - 0.5) * 86400, 2 * (i + 1), 1e-3); }
when.to(walk + 0.5);
when.set(FIRE, { animate: true });
for (let i = 0; when.now !== when.goal; i++) { assert.ok(i < 2000); when.pass(i ? 0 : 90); when.step(1 / 60); }
assert.equal(when.now, CALM, "At noon nothing burns yet");
near(when.hour * 3600, 12 * 3600 + 90, 1);
when.to(1e9);
when.pass(1e6);
assert.ok(when.now <= LAST && dayOf(when.now) === dayOf(LAST));
assert.deepEqual([weekday(walk), oclock(HOUR), oclock(0), oclock(12.5), oclock(HOUR + 0.05)], ["Wed 1 May", "7:55 pm", "12:00 am", "12:30 pm", "7:58 pm"]);
assert.deepEqual([0, 4.75, 12, 16.5, 18.2, 19.92].map((h) => called(walk + h / 24)), ["night", "sunrise", "midday", "afternoon", "golden hour", "dusk"]);

// The words at the upper left and over the lines: the whole date at rest, and on a trip no more than one can read.
{
  when.set(WALK);
  when.rest();
  assert.deepEqual(moment(), { time: "7:55 pm", date: "Wed 1 May 1878", about: "The first scene" });
  when.to(walk + 1.5);
  assert.deepEqual(moment(), { time: "12:00 pm", date: "Thu 2 May 1878", about: "" }, "The walk is over on the next day");
  when.set(WALK);
  when.set(FIRE, { animate: true });
  const seen = new Set();
  for (let i = 0; when.now !== when.goal; i++) { assert.ok(i < 2000); when.step(1 / 60); seen.add(moment().date); }
  assert.ok(seen.has("1884") && [...seen].some((date) => /^[A-Z][a-z]+ 1889$/.test(date)), [...seen].join());
  assert.deepEqual([moment().date, moment().about], ["Thu 6 Jun 1889", "Great Fire"]);
  when.set(1901);
  assert.equal(moment().about, "", "A year without an event has only its date");
  when.set(WALK);
  when.rest();
}

// The magnifier: a day is as wide as it says around the needle, time runs one way up to the rim,
// and there it meets the tape. A place and its time are each other's inverse.
for (const [half, rim, unit, pixels] of [[196, 34, 104, 22], [98, 22, 82, 13], [196, 34, CLOSE, 22], [98, 22, CLOSE, 13]]) {
  const g = glass({ half, rim, unit, pixels });
  near(g.x(1 / 24), unit / 24, 1e-9, "An hour under the glass");
  near(g.day(half), (half / pixels) * YEAR, 1e-6, "The rim meets the tape");
  for (let x = -half * 1.5; x < half * 1.5; x++) {
    assert.ok(g.day(x + 1) > g.day(x), `Time runs back at ${x}`);
    near(g.x(g.day(x)), x, 1e-6, "Place of a time");
  }
}

// What one takes hold of stays under the finger: a day in the glass and a year on the rule. With
// shift a week on the rule is wide enough to choose, and a year still fits on the page.
for (const [unit, pixels] of [[104, 22], [82, 13]]) {
  assert.equal(geared({ hours: true, fine: false }, unit, pixels), unit);
  assert.equal(geared({ hours: true, fine: true }, unit, pixels), 24 * 60, "With shift a minute in the glass takes a pixel");
  near(geared({ hours: false, fine: false }, unit, pixels) * YEAR, pixels, 1e-9, "A year on the rule");
  const day = geared({ hours: false, fine: true }, unit, pixels);
  assert.ok(day * 7 >= 5 && day * YEAR < 500, `A week takes ${day * 7} pixels`);
}
// On a pull through the years the goal goes ahead at its hour, and the date follows. By hours it comes at once.
{
  when.set(WALK);
  when.to(walk + 0.5);
  when.to(walk + 0.75, { follows: true });
  assert.ok(when.now === when.goal && when.hour === 18);
  when.to(walk + 4000.75, { follows: true });
  assert.ok(when.now === WALK && dayOf(when.goal) === walk + 4000);
  near(when.hour, 18, 1e-9);
  // Whoever chooses the very day reads where it goes, and else where the town is.
  assert.deepEqual([moment(true).date, moment().date], ["Sat 13 Apr 1889", "1 May 1878"]);
  for (let i = 0; when.now !== when.goal; i++) { assert.ok(i < 2000); when.step(1 / 60); }
  assert.equal(dayOf(when.now), walk + 4000);
  near(when.hour, 18, 1e-9);
  when.set(WALK);
  when.rest();
}

// Links keep the hour, and those without one are of the evening.
const pose = { x: 0, y: 0, height: 10, yaw: 1, pitch: 0, zoom: 1 };
assert.equal(parseView(viewHash(pose, 1.5, WALK, 9.25), 1.5).hour, 9.25);
assert.ok(!Number.isFinite(parseView(viewHash(pose, 1.5, WALK), 1.5).hour));

// The numbers of the evening are those with which the shaders were written.
const evening = { skyHigh: [0.538, 0.605, 0.755], skyTop: [0.266, 0.332, 0.488], skyLow: [0.756, 0.794, 0.887], skyGlow: [0.858, 0.818, 0.814], cloudLight: [0.146, 0.135, 0.119], cloudBlush: [0.058, 0.023, -0.012], mistA: [0.68, 0.72, 0.829], mistB: [0.833, 0.794, 0.805], hazeNear: [0.36, 0.414, 0.59], hazeFar: [0.253, 0.297, 0.409], seaLight: [0.077, 0.093, 0.114], openLight: [0.082, 0.096, 0.144], beamLight: [0, 0, 0] };
function still(what) {
  for (let i = 0; i < 2000 && daylight.step(1 / 60); i++);
  assert.equal(light.other.value, 0, what);
  for (const [name, to] of Object.entries(evening)) light[name].value.toArray().forEach((v, i) => near(v, to[i], 1e-9, `${what}, ${name}`));
  near(light.glowWay.value.x, -0.84339, 1e-3);
}
weather(gunzipSync(readFileSync("public/distance/weather.gz")));
when.rest();
still("At the start");
// Noon of the Great Fire, under a clear sky. That of the walk was grey.
when.to(day(1889, 6, 6) + 0.5);
for (let i = 0; i < 2000 && daylight.step(1 / 60); i++);
assert.equal(light.other.value, 1);
assert.ok(light.beamLight.value.x > 0.8 && light.lampLight.value < 0.01);
// Photographs are compared in the light of the hour, which is there with the first frame even
// from one to another that is years away.
{
  const { hour } = when, [one, other] = [{}, {}];
  for (const [photo, year] of [[one, 1882.74], [other, 1892.55]]) {
    when.set(year);
    near(when.hour, hour, 0.01, "Noon stays noon");
    daylight.step(1 / 60, photo);
    assert.ok(light.other.value === 1 && !daylight.hurried && light.beamLight.value.x > 0.8 && light.lampLight.value < 0.01);
    assert.ok(!daylight.step(1 / 60, photo), "It stays as it is");
  }
  when.to(Math.floor(when.at) + 1 / 24);
  daylight.step(1 / 60, one);
  assert.ok(light.starLight.value > 0.5 && light.night.value > 0.5, "By night it is dark in a photograph as well");
}
// Or in the sun that their shadows tell, at once and under a clear sky, though the day was grey.
const { cameras } = JSON.parse(gunzipSync(readFileSync("public/coast/index.gz"))), told = Object.entries(cameras).filter(([, q]) => q.hour !== undefined);
const shot = {}, grey = day(1878, 5, 1) + 0.5;
assert.ok(weatherAt(grey).cloud > 0.4);
daylight.step(1 / 60, shot, grey);
assert.ok(light.other.value === 1 && light.beamLight.value.x > 0.8 && light.lampLight.value < 0.01);
assert.ok(!daylight.step(1 / 60, shot, grey), "The sun of a photograph stands still");
// The bearing and the height that the shadows gave, from docs/research.
for (const [letter, az, alt] of [["JD", 255, 37], ["BE", 214, 30], ["BU", 282, 18], ["EO", 180, 19], ["AS", 266, 32], ["BQ", 207, 30], ["BX", 173, 50], ["CY", 267, 28], ["DW", 134, 35], ["EF", 211, 42], ["EH", 208, 45], ["FG", 204, 38], ["HD", 222, 30], ["LA", 233, 13], ["LB", 223, 12], ["LC", 220, 14], ["CI", 292, 13]]) {
  const { best, hour } = cameras[letter], sun = sunAt(dayOf(best), hour);
  near(sun.az, az, 4, letter);
  near(sun.alt, alt, 4, letter);
  daylight.step(1 / 60, shot, dayOf(best) + hour / 24);
  near(Math.asin(light.sunWay.value.y) * 180 / Math.PI, sun.alt, 0.01, letter);
}
for (const [letter, { hour, hours: [a, b] }] of told) assert.ok(a <= hour && hour <= b && b - a < 6 && sunAt(dayOf(cameras[letter].best), hour).alt > 0, letter);
assert.equal(oclock(tens(15.65)), "3:40 pm");
// Without it the light of the hour is back, night as it is.
daylight.step(1 / 60, shot);
assert.ok(light.starLight.value > 0.5 && light.night.value > 0.5);
when.rest();
daylight.step(1 / 60, {});
assert.equal(light.other.value, 0, "The evening of a photograph is the painted one");
still("Back again");

// The light follows the passing time in small steps that nobody sees, and holds still between them.
{
  let steps = 0, last = light.skyHigh.value.clone(), most = 0;
  for (let i = 0; i < 600 * 60; i++) {
    when.pass(1 / 60);
    if (!daylight.step(1 / 60)) continue;
    assert.ok(!daylight.hurried);
    steps++;
    most = Math.max(most, last.distanceTo(light.skyHigh.value));
    last.copy(light.skyHigh.value);
  }
  assert.ok(!when.evening && light.other.value === 1 && steps > 60 && steps < 200, `${steps} steps of the light in ten minutes`);
  assert.ok(most < 1 / 255, `The sky jumps by ${most}`);
  when.rest();
  still("After ten minutes");
}

// By day it is brighter than in the evening and by night darker, in every season and weather.
const lum = (c) => 0.3 * c[0] + 0.6 * c[1] + 0.1 * c[2];
for (const d of [walk, day(1878, 12, 21), day(1880, 6, 21)]) assert.ok(lum(skyOf(d + 0.5).open) > lum(evening.openLight) && lum(skyOf(d + 1 / 24).open) < lum(evening.openLight));
for (let alt = -60; alt < 66; alt += 0.25) for (const after of [true, false]) for (const [name, v] of Object.entries(palette(alt, after))) assert.ok([v].flat().every(Number.isFinite), name);
assert.ok(awake(21) > 0.99 && awake(3) < 0.2 && awake(3) > 0);

// The iris stands open in the moonlight and closes when one zooms in on the moon.
{
  const full = day(1878, 9, 10) + 22 / 24, wide = 16 / 9, { aperture, opening } = iris.uniforms;
  when.to(full);
  for (let i = 0; i < 600; i++) daylight.step(1 / 60);
  const moonWay = light.moonWay.value.clone(), at = { yaw: Math.atan2(-moonWay.z, moonWay.x), pitch: Math.asin(moonWay.y) };
  // The camera as scene.js aims it.
  const seen = ({ yaw, pitch, zoom = 1 }, aspect = wide) => {
    const camera = new PerspectiveCamera(walkFov(aspect), aspect, 0.075, 1800);
    camera.zoom = zoom;
    camera.rotation.set(pitch, yaw - Math.PI / 2, 0, "YXZ");
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    return camera;
  };
  const place = (pose, aspect) => placed(seen(pose, aspect), moonWay);
  const look = (pose, frames = 600) => { let n = 0; while (n < frames && iris.step(1 / 60, seen(pose))) n++; return n; };
  const { across, up } = place({ ...at, zoom: 3 });
  near(Math.hypot(across, up), 0, 1e-6, "The moon in the middle");
  assert.ok(place({ yaw: at.yaw + 0.1, pitch: at.pitch }).across > 0.05 && place({ yaw: at.yaw, pitch: at.pitch + 0.1 }).up < -0.05 && !place({ yaw: at.yaw + Math.PI, pitch: 0 }));
  look({ ...at, zoom: 1 });
  assert.ok(aperture.value > 1.1 && opening.value > 0.9, `Wide in the moonlight ${aperture.value}, ${opening.value}`);
  const closing = look({ ...at, zoom: 5 });
  assert.ok(aperture.value < 0.6 && opening.value < 0.1, `Close to the moon ${aperture.value}, ${opening.value}`);
  const opens = look({ ...at, zoom: 1 });
  assert.ok(closing > 20 && opens > closing && opens < 240, `It closes in ${closing} frames and opens in ${opens}`);
  // Not for the moon behind a roof, nor for a dark house elsewhere.
  iris.seen = 0;
  assert.equal(look({ ...at, zoom: 5 }), 0);
  iris.seen = 1;
  assert.equal(look({ yaw: at.yaw + 1, pitch: 0, zoom: 5 }), 0);
  // It is the same on a phone that stands upright.
  for (const aspect of [0.46, 1, wide, 2.4]) assert.ok(filled(place({ ...at, zoom: 1 }, aspect)) < 0.05 && filled(place({ ...at, zoom: 5 }, aspect)) > 0.95, `Zoom in a window of ${aspect}`);
  // A photograph and the day have no part in it.
  iris.step(Infinity, seen({ ...at, zoom: 5 }), true);
  assert.ok(opening.value > 0.9);
  when.to(day(1878, 9, 10) + 0.5);
  for (let i = 0; i < 600; i++) daylight.step(1 / 60);
  assert.ok(!iris.step(1 / 60, seen({ ...at, zoom: 5 })) && aperture.value === 1 && opening.value === 0);
  assert.deepEqual(opened(0, 0, 0), { aperture: 1, opening: 0 });
  when.rest();
  still("After the moon");
}

// However fast one pulls the days past the needle, there are no more than three flashes in a
// second: rises and falls of a tenth of full white, see check-sun.mjs.
const screen = (v) => (v <= 0.0031 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
function shown() {
  const up = Math.max(0, light.beamWay.value.y), wall = Math.max(0, -light.beamWay.value.x), [open, beam] = [light.openLight.value.toArray(), light.beamLight.value.toArray()];
  return [lum(light.skyHigh.value.toArray()), lum(light.skyLow.value.toArray()), screen(0.45 * lum(open.map((v, i) => v + beam[i] * up))), screen(0.45 * lum(open.map((v, i) => 0.6 * v + beam[i] * wall)))];
}
let most = 0;
for (const pace of [0.3, 0.7, 1, 1.4, 1.8, 2.5, 3.2, 4, 5.5, 8, 13, 24, 31, 60]) {
  const SECONDS = 8, marks = shown().map((v) => ({ low: v, high: v, up: null, turns: 0 }));
  let at = walk;
  when.to(at);
  for (let i = 0; i < (SECONDS + 3) * 60; i++) {
    when.to((at += pace / 60));
    daylight.step(1 / 60);
    if (i < 180) { shown().forEach((v, k) => Object.assign(marks[k], { low: v, high: v })); continue; }
    shown().forEach((v, k) => {
      const m = marks[k];
      m.low = Math.min(m.low, v);
      m.high = Math.max(m.high, v);
      if (m.up !== true && v - m.low > 0.1) { m.up = true; m.turns++; m.high = v; }
      else if (m.up !== false && m.high - v > 0.1) { m.up = false; m.turns++; m.low = v; }
    });
  }
  const flashes = Math.max(...marks.map((m) => m.turns)) / 2 / SECONDS;
  most = Math.max(most, flashes);
  assert.ok(flashes <= 3, `${flashes} flashes a second at ${pace} days a second`);
}

// The town sounds as it did in its evening, and at midnight only the mill, the trains and dogs are left.
const heard = (hour) => [{ kind: "robin", key: "robin1" }, { key: "blow2" }, { key: "piano0" }, { key: "cup1" }, { key: "bark" }, { key: "main" }].map((s) => +stirring(s, hour, sunAt(walk, hour).alt)).join("");
assert.deepEqual([HOUR, 0, 5, 12].map(heard), ["111111", "000011", "100011", "111111"]);

// Every material that takes the light of the hour has its uniforms.
const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(`${dir}/${f.name}`) : f.name.endsWith(".js") ? [`${dir}/${f.name}`] : []));
for (const file of files("src")) {
  const text = readFileSync(file, "utf8");
  // The dusk and the air bring it along, see horizon.js.
  if (/import \{[^}]*\b(lightGLSL|dusk|air)\b[^}]*\} from/.test(text) && /new (T\.|THREE\.)?ShaderMaterial/.test(text)) assert.match(text, /\.\.\.(light|hours)\b/, `${file} uses the light of the hour without its uniforms`);
}
console.log(`Sun, moon and ${stars.length / 6} stars, the evening as painted, and at most ${most.toFixed(1)} flashes a second while the days run past`);
