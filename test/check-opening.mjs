// The opening: its model unpacks and grows, its files are all there, and its camera ends just
// where the walk begins.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { EXTRAS, FIRST_FILES, GONE_FILE, LATER_FILES, PICTURES } from "../src/files.js";
import { threshold } from "../src/places.js";
import { FIRE, SUMMER as FIRST, GROWN, LAST, REBUILT, START } from "../src/years.js";
import { tick, TICKS } from "../src/opening/grids.js";
import { unpack } from "../src/opening/town.js";
import { above, down, facing, matrix, poster, POSTER } from "../src/opening/views.js";

const packed = readFileSync("dist/opening/town.gz");
assert(packed.length < 200e3, `The model of the opening is small enough to come first: ${packed.length} bytes`);
const { count } = await unpack(new Uint8Array(packed).buffer);
const at = (year) => count(tick(year));
assert(Math.abs(tick(LAST) - TICKS - 1) < 1e-9);
assert(at(FIRST) > 0 && at(FIRST) < 40, `Houses in the first year: ${at(FIRST)}`);
assert(at(1878.33) > 700 && at(1878.33) < 2000, `Buildings of 1878: ${at(1878.33)}`);
// The town grows so fast that two months later there are more than before.
const burnt = Math.round(tick(FIRE));
assert(count(burnt) < count(burnt - 1) - 100, "The fire takes buildings");
assert(at(GROWN) > 9000, `Buildings at the end: ${at(GROWN)}`);

// The file list within the page. Its sizes make the bar.
const html = readFileSync("dist/index.html", "utf8");
assert(!html.includes("/*OPENING*/") && !html.includes("/*APP*/"));
const rows = [...html.matchAll(/\["([\w./-]+?)(?:\?v=\w+)?",(\d+),([\d.]+)(?:,(1|0))?(?:,([\d.]+))?\]/g)];
const names = rows.map(([, file]) => file), tiles = rows.filter((row) => row[4] === "1" && row[1].startsWith("coast/")).length, streets = rows.filter((row) => row[1].startsWith("later/streets/"));
const gone = rows.find((row) => row[1] === GONE_FILE);
assert(gone[4] === "0" && +gone[5] === REBUILT && REBUILT < GROWN && REBUILT > START, "The town that is gone comes for earlier years only");
assert(rows.some((row) => row[4] === "1" && row[1].startsWith("coast/") && +row[5] < GROWN), "So do some tiles");
for (const file of ["viewer.js", ...FIRST_FILES, ...PICTURES, ...EXTRAS, ...LATER_FILES]) assert(names.includes(file), "The opening fetches " + file);
assert(tiles > 10 && tiles < 60, `Tiles around the first view: ${tiles}`);
assert(streets.length > 8 && streets.length < 25 && streets.every((row) => row[4] === "1" && +row[3] > 1878), `Squares of streets around the first view, for a later year only: ${streets.length}`);
assert.equal(new Set(names).size, names.length, "Each file is listed once");
// The viewer comes in pieces. The page asks at once for those that it starts with, and with the
// years for those of the mill and of the later town. Nobody waits for the insides of the others.
const zipped = (file) => gzipSync(readFileSync("dist/" + file)).length, first = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(([, file]) => file);
const code = (file) => readFileSync("dist/" + file, "utf8"), pieces = readdirSync("dist/code").map((file) => "code/" + file);
const asks = (file) => [...code(file).matchAll(/\b(?:from|import)\s*"\.\/([^"]+)"/g)].map(([, name]) => (name.startsWith("code/") ? name : "code/" + name));
for (const file of ["viewer.js", ...first]) for (const piece of asks(file)) assert(first.includes(piece), `The page asks for ${piece} at once`);
const listed = rows.filter((row) => row[1].startsWith("code/")), mill = listed.filter((row) => +row[3] < 1878), town = listed.filter((row) => !row[5]);
for (const some of [mill, town]) for (const [, file] of some) for (const piece of asks(file)) assert([...first, ...some.map((row) => row[1])].includes(piece), `${file} finds ${piece} there`);
assert(pieces.every((file) => !/["/]viewer\.js/.test(code(file))), "No piece starts a second viewer");
assert(!listed.some((row) => first.includes(row[1])));
for (const inside of ["tending", "operating", "visiting"]) assert(pieces.some((file) => file.includes(inside)) && !names.some((name) => name.includes(inside)) && !first.some((name) => name.includes(inside)), inside + " comes when somebody is near");
assert(+rows.find((row) => row[1] === "viewer.js")[2] < 800e3, "The viewer starts with less than half of its code");
for (const [, file, size] of rows) {
  assert(existsSync("dist/" + file), file + " is there");
  const real = file === "viewer.js" ? [file, ...first].reduce((sum, f) => sum + zipped(f), 0) : file.startsWith("code/") ? zipped(file) : statSync("dist/" + file).size;
  assert.equal(+size, real, "The size of " + file);
}
assert(html.indexOf('id="opening"') < html.indexOf('<script id="viewer"'), "The opening comes before the viewer");
assert(html.indexOf("globalThis.overture=") < html.indexOf('class="hud"'), "A slow page shows the opening before the controls of the walk");

// Something says that the walk is still coming, and turns without the page: only what the
// compositor moves by itself goes on while the walk is built.
assert(html.includes('id="openingWork"'), "The opening says what is being made");
assert.match(html, /@keyframes openingTurn \{\s*to \{\s*transform: rotate\(1turn\);\s*\}\s*\}/);

// The first picture is within the page, and style.css lays it where the canvas draws the same.
const inline = html.match(/id="openingPoster" src="data:image\/webp;base64,([^"]+)"/);
assert(inline, "The first picture is in the page");
assert(inline[1].length < 48e3, `It is small enough to wait for: ${inline[1].length} characters`);
{
  const css = readFileSync("src/style.css", "utf8"), styles = [...css.matchAll(/#openingPoster \{([^}]+)\}/g)].map(([, body]) => body);
  const percent = (body, name) => +body.match(new RegExp(`\\b${name}: (-?[\\d.]+)`))[1] / 100;
  for (const [[w, h], body] of [[[1280, 800], styles[0]], [[390, 844], styles[1]]]) {
    const [left, right, bottom, top] = above(w, h, 0).edges, { edges: [west, east, south, north] } = poster();
    const tall = top - bottom, near = (a, b) => assert(Math.abs(a - b) < 2e-4, `${w} × ${h}: ${a} is not ${b}`);
    near(percent(body, "height"), (north - south) / tall);
    near(percent(body, "top"), (top - north) / tall);
    assert(west <= left && east >= right, "It fills the screen");
  }
  assert(POSTER.side > 21 / 9, "Also a very wide one");
}

// Where a point of the map is on the screen, from -1 to 1.
const project = (view, [x, y, z]) => {
  const m = matrix(view), at = (r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r];
  return [at(0) / at(3), at(1) / at(3)];
};
const [x, y] = threshold.at, [yaw, pitch] = threshold.look, eye = [x, y, -50];
for (const [w, h] of [[1280, 800], [390, 844]]) {
  const street = facing(eye, yaw, pitch, 60), end = down(w, h, street, 1), close = (a, b) => a.forEach((v, i) => assert(Math.abs(v - b[i]) < 1e-3, `${a} is not ${b}`));
  close(end.cam, eye);
  // Straight ahead is the middle, and the field of view is that of the walk.
  close(project(end, eye.map((v, i) => v + 50 * street.axes[2][i])), [0, 0]);
  const up = Math.tan(Math.PI / 6);
  close(project(end, eye.map((v, i) => v + 50 * (street.axes[2][i] + up * street.axes[1][i]))), [0, 1]);
  // No jump at the start of the way down, and always above the ground on it.
  close([...matrix(down(w, h, street, 0))].map((v) => v / 1000), [...matrix(above(w, h, 1))].map((v) => v / 1000));
  for (let t = 0; t <= 1; t += 0.01) assert(down(w, h, street, t).cam[2] >= eye[2] - 1e-6);
}
console.log(`The opening grows from ${at(FIRST)} to ${at(START)} buildings in ${packed.length} bytes and lands where the walk begins.`);
