// The hours of the photographs that data/chronology has from their shadows: that the sun of the
// scene is up then, and that it stands where the marks in the scans say.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { views } from "../src/survey/controls.js";
import { centre } from "../src/survey/photoGeometry.js";
import { sunAt } from "../src/sun.js";
import { dayOf, hourTaken } from "../src/time.js";

const read = (name) => JSON.parse(readFileSync(new URL(`../data/chronology/${name}.json`, import.meta.url)));
const cameras = read("cameras"), marks = read("shadows"), GRID = (57.5 * Math.PI) / 180;
const timed = Object.entries(cameras).filter(([, row]) => row.hour !== undefined || row.hours);
assert.ok(timed.length >= 12);
const town = JSON.parse(gunzipSync(readFileSync(new URL("../public/coast/index.gz", import.meta.url)))).cameras;
for (const [letter, { best, hour, hours }] of timed) {
  assert.ok(hours[0] <= hour && hour <= hours[1], letter + " has an hour outside its range");
  assert.equal(town[letter].hour, hour, letter + " has another hour in the town that the page gets");
  assert.ok(sunAt(dayOf(best), hour).alt > 2, letter + " has an hour without sun");
}
// The width and the height of a scan, from its JPEG.
function size(j) {
  const file = readFileSync(new URL(`../public/survey/${j}.jpg`, import.meta.url));
  for (let i = 2; ; i += 2 + file.readUInt16BE(i + 2)) if ([0xc0, 0xc1, 0xc2].includes(file[i + 1])) return [file.readUInt16BE(i + 7), file.readUInt16BE(i + 5)];
}
// A point, its shadow and the sun are on one line. So in the picture the shadow lies on the way from
// the point to the place opposite to the sun, whatever the ground is like.
let worst = 0;
for (const [letter, row] of Object.entries(marks)) {
  const { best, hour } = cameras[letter], q = views.find((v) => v.letter === letter), [w, h] = size(q.j), mid = centre(q);
  assert.ok(hour, letter + " has marks and no hour");
  const { alt, az } = sunAt(dayOf(best), hour), t = az * (Math.PI / 180) - GRID, a = alt * (Math.PI / 180);
  const away = [-Math.cos(t) * Math.cos(a), Math.sin(t) * Math.cos(a), -Math.sin(a)];
  const [x, y, z] = q.axes.map((axis) => axis.reduce((sum, v, i) => sum + v * away[i], 0)), f = 0.5 / Math.tan((q.fov * Math.PI) / 360);
  const to = [w * (mid[0] + (f * x) / z), h * (mid[1] - (f * q.aspect * y) / z)];
  const pairs = [...(row.pairs ?? []), ...(row.posts ?? []).map(([top, , end, what]) => [top, end, what])];
  for (const [point, shadow, what] of pairs) {
    const line = to.map((v, i) => (z > 0 ? 1 : -1) * (v - point[i])), long = Math.hypot(...line), d = shadow.map((v, i) => v - point[i]);
    const off = Math.abs(line[0] * d[1] - line[1] * d[0]) / long / Math.hypot(...d) * (180 / Math.PI);
    assert.ok(line[0] * d[0] + line[1] * d[1] > 0, `${letter}: ${what} throws its shadow to the sun`);
    worst = Math.max(worst, off);
    assert.ok(off < 12, `${letter}: the shadow of ${what} points ${off.toFixed(1)} degrees away from the sun of ${hour} h`);
  }
}
assert.equal(hourTaken({ hour: 17.3 }), "about 5:15 pm");
assert.equal(hourTaken({}), "");
console.log(`${timed.length} photographs have an hour. ${Object.keys(marks).length} have their shadows marked, which point away from the sun to ${worst.toFixed(1)} degrees.`);
