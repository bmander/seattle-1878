// What the page shows until the walk draws: a photograph that is small enough to come first, fits
// on every screen and lies as the lens of the walk sees it, and a ring that knows all files and what comes after them.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { again } from "../src/entry/again.js";
import { downloads } from "../src/entry/downloads.js";
import { HIGH, LETTER, WIDE } from "../src/entry/size.js";
import { skyAt } from "../src/entry/sky.js";
import { STAGES, stages } from "../src/entry/stages.js";
import { skies } from "../src/entry/skies.mjs";
import { asked } from "../src/asked.js";
import { FIRST_FILES, GONE_FILE, LATER_FILES, MOON, PICTURES, STARS, WEATHER } from "../src/files.js";
import { dragged, easedZoom, pictureSize, walkFov, wheeled, zoomed } from "../src/lens.js";
import { threshold } from "../src/places.js";
import { GROWN, REBUILT, START, START_HOUR } from "../src/years.js";
import { whole } from "../src/survey/controls.js";
import { models, namesIn } from "../src/later/bundle.mjs";
import { laterMarks, lean } from "../src/survey/lean.mjs";
import { fill } from "../src/survey/marks.js";
import { views } from "../src/survey/controls.js";

const html = readFileSync("dist/index.html", "utf8"), read = (file) => JSON.parse(readFileSync(file, "utf8"));
// The walk begins at the camera of the photograph and on its date, or the town would jump.
{
  const { cam, axes: [, , [x, y, z]], fov, aspect } = read("data/later/photographs.json").photos.find((q) => q.letter === LETTER), wide = Math.tan((fov * Math.PI) / 360);
  const near = (a, b, by) => assert(Math.abs(a - b) < by, `${a} is not ${b}`);
  threshold.at.forEach((v, i) => near(v, cam[i], 0.01));
  [Math.atan2(y, x), Math.asin(z)].forEach((v, i) => near(threshold.look[i], v, 1e-4));
  near(WIDE, wide, 1e-4);
  near(HIGH, wide / aspect, 1e-4);
  assert.equal(threshold.photo, LETTER);
  assert.equal(START, read("data/chronology/cameras.json")[LETTER].best);
  assert(START_HOUR > 9 && START_HOUR < 15, "In daylight, as the photograph");
}

// What comes first is small, and in its order.
const at = (text) => {
  assert(html.includes(text), text);
  return html.indexOf(text);
};
for (const slot of ["ENTRY", "ENTRYPHOTO", "LOGO", "APP"]) assert(!html.includes(`/*${slot}*/`), slot);
const inline = html.match(/id="entryPhoto" src="data:image\/jpeg;base64,([^"]+)"/);
assert(inline[1].length < 48e3, `The photo in the page is small enough to wait for: ${inline[1].length} characters`);
assert(statSync("dist/entry/photo.jpg").size < 250e3);
assert.match(html, /entry\/photo\.jpg\?v=\w+/);
assert(at('id="entryPhoto"') < at('id="load"') && at('id="load"') < at("globalThis.overture=") && at("globalThis.overture=") < at('class="hud"') && at('class="hud"') < at('<script id="viewer"'), "The photo and the ring come before the walk");
assert(at('id="entryLogo" src="data:image/svg+xml;base64,') < at('id="load"'), "The logo is in the page itself");
// Only what the compositor moves by itself goes on while the page is busy.
assert.match(html, /@keyframes loadBusy \{\s*from \{\s*transform: [^;]+;\s*\}\s*to \{\s*transform: [^;]+;\s*\}\s*\}/);

// The photo fits on every screen, and lies where the first view has it. stand() in main.js sets its lens.
const css = readFileSync("src/style.css", "utf8").replace(/\/\*[\s\S]*?\*\//g, ""), rules = [...css.matchAll(/#entryPhoto \{([^}]+)\}/g)].map(([, body]) => body);
const value = (body, name) => +(body.match(new RegExp(`\\b${name}: ([\\d.]+)%`))?.[1] ?? NaN) / 100;
for (const [w, h] of [[1280, 800], [3440, 1440], [5120, 1440], [1000, 1000], [820, 1180], [390, 844], [360, 800], [320, 900]]) {
  const { least, tangent } = threshold.lens, wide = Math.max(Math.tan((least * Math.PI) / 360), (tangent * w) / h), high = (wide * h) / w, body = rules[w / h > 1.0154 ? 0 : 1];
  const zoom = Math.tan((walkFov(w / h) * Math.PI) / 360) / high;
  assert(zoomed(zoom) === zoom, `${w} × ${h}: the walk can zoom to ${zoom}`);
  assert(WIDE <= wide && HIGH <= high, `${w} × ${h} holds all of it`);
  const share = body === rules[1] ? [value(body, "width"), WIDE / wide] : [value(body, "height"), HIGH / high];
  assert(Math.abs(share[0] / share[1] - 1) < 2e-3, `${w} × ${h}: ${share}`);
}

assert.match(html, /<script id="viewer"[^>]* data-crew="crew\.js\?v=\w+"/, "The viewer knows where its workers are");
assert.match(html, /\.waiting #world\s*\{\s*visibility:\s*hidden/, "The page does not wait for a canvas that nobody sees");

// The file list within the page. Its sizes make the first part of the ring.
const lists = JSON.parse(html.match(/\{first:(\[\[.*?\]\]),rest:(\[\[.*?\]\])\}/).slice(1).map((list) => list.replaceAll(/([[,])\./g, "$10.")).reduce((a, b) => `[${a},${b}]`));
const [first, rest] = lists.map((rows) => rows.map(([url, ...row]) => [url.split("?")[0], ...row])), rows = first.concat(rest), names = rows.map(([file]) => file);
const tiles = rest.filter(([file]) => /^coast\/.*_[12]\.bin$/.test(file)), streets = rest.filter(([file]) => file.startsWith("later/streets/")), gone = rest.find(([file]) => file === GONE_FILE);
for (const file of ["viewer.js", ...FIRST_FILES, ...PICTURES, WEATHER]) assert(first.some(([name]) => name === file), "The first picture waits for " + file);
for (const file of [GONE_FILE, STARS, MOON, ...LATER_FILES]) assert(rest.some(([name]) => name === file), file + " comes after the first picture");
assert(gone[3] === 0 && gone[4] === REBUILT && REBUILT < GROWN && REBUILT > START, "The town that is gone comes for earlier years only");
assert(tiles.some((row) => row[4] < GROWN), "So do some tiles");
assert(tiles.length > 10 && tiles.length < 60 && tiles.every((row) => row[3] === 1), `Tiles around the first view: ${tiles.length}`);
assert(streets.length > 8 && streets.length < 25 && streets.every((row) => row[3] === 1 && row[2] > 1878), `Squares of streets around the first view, for a later year only: ${streets.length}`);
assert.equal(new Set(names).size, names.length, "Each file is listed once");
// The viewer comes in pieces. The page asks at once for those that it starts with, and with the
// years for those of the later town. Nobody waits for the insides of the houses, for the mill or
// for the cabs of the engines.
const zipped = (file) => gzipSync(readFileSync("dist/" + file)).length, start = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map(([, file]) => file);
const code = (file) => readFileSync("dist/" + file, "utf8"), pieces = readdirSync("dist/code").map((file) => "code/" + file);
const asks = (file) => [...code(file).matchAll(/\b(?:from|import)\s*"\.\/([^"]+)"/g)].map(([, name]) => (name.startsWith("code/") ? name : "code/" + name));
for (const file of ["viewer.js", ...start]) for (const piece of asks(file)) assert(start.includes(piece), `The page asks for ${piece} at once`);
const listed = rows.filter(([file]) => file.startsWith("code/")), town = listed.map(([name]) => name);
assert(listed.length && listed.every((row) => row[2] > 1878 && !row[4]), "A visit of 1878 waits for no piece but those that it starts with");
for (const file of town) for (const piece of asks(file)) assert([...start, ...town].includes(piece), `${file} finds ${piece} there`);
assert(pieces.every((file) => !/["/]viewer\.js/.test(code(file))), "No piece starts a second viewer");
assert(!listed.some(([file]) => start.includes(file)));
for (const inside of ["tending", "operating", "messenger", "visiting", "order", "millModel", "engineModel"]) assert(pieces.some((file) => file.includes(inside)) && !names.some((name) => name.includes(inside)) && !start.some((name) => name.includes(inside)), inside + " comes when somebody is near");
assert(first.find(([file]) => file === "viewer.js")[1] < 800e3, "The viewer starts with less than half of its code");
// What draws the later houses comes with the first order for houses. The page has the same job for
// itself, where no worker starts, and nothing else leads there. Each file of models is a piece that
// comes for its own houses only.
{
  const later = (file) => [...code(file).matchAll(/\bimport\("\.\/([^"]+)"\)/g)].map(([, name]) => (name.startsWith("code/") ? name : "code/" + name));
  const list = pieces.filter((file) => code(file).includes("Two landmarks are called")), named = models().filter((file) => namesIn(file).length);
  assert(list.length === 1, "The list of the models is in one piece: " + list);
  const own = new Map(named.map((file) => [file, later(list[0]).find((piece) => piece.replace(/^code\/(.*)-\w{8}\.js$/, "$1.js") === file)]));
  for (const [file, piece] of own) assert(piece, file + " is a piece of its own");
  const apart = new Set(own.values()), rest = ["viewer.js", "crew.js", ...pieces].filter((file) => !apart.has(file));
  assert(apart.size === named.length && later(list[0]).every((file) => apart.has(file)), "Nothing else is listed with the models");
  for (const file of rest) for (const piece of asks(file)) assert(!apart.has(piece), `${file} starts without the models in ${piece}`);
  // A file of models may take another for its parts, but never the most of them.
  const along = (file, all = new Set()) => (asks(file).forEach((piece) => all.has(piece) || (all.add(piece), along(piece, all))), all);
  for (const piece of apart) assert([...along(piece)].filter((file) => apart.has(file)).length <= 3, piece + " brings few others");
  for (const piece of apart) assert(zipped(piece) < 80e3, `${piece} is small: ${zipped(piece)} bytes`);
  const draws = pieces.filter((file) => /^code\/town-/.test(file) && asks(file).includes(list[0])), job = rest.filter((file) => later(file).some((piece) => draws.includes(piece)));
  assert(draws.length === 1 && job.length === 1 && /^code\/later-/.test(job[0]), "Only the job of the crew asks for what draws the houses: " + job);
  assert(![...start, ...names].some((file) => [list[0], draws[0], job[0]].includes(file) || apart.has(file)), "The page fetches nothing of it ahead");
}
// The page works out itself where a camera sees its marks. See src/survey/lean.mjs.
for (const q of JSON.parse(readFileSync("data/later/photographs.json", "utf8")).photos) {
  const got = whole(JSON.parse(JSON.stringify(lean(q))));
  got.marks.forEach((m, i) => assert(Math.hypot(m.fit[0] - q.marks[i].fit[0], m.fit[1] - q.marks[i].fit[1]) < 5e-5 && Math.abs(m.err - q.marks[i].err) < 0.05, `The page finds mark ${m.i} of ${q.letter} where it is`));
}
// The marks of the later photographs come in a file of their own, and are then the same as in the records.
{
  const file = JSON.parse(gunzipSync(readFileSync("dist/survey/marks.gz"))), later = views.filter((q) => q.later), bare = later.map((q) => ({ ...q, marks: [], rms: NaN }));
  assert.deepEqual(file, JSON.parse(JSON.stringify(laterMarks(views))), "The build has written the marks as they are now");
  fill(file, bare);
  bare.forEach((q, i) => {
    assert(q.rms === later[i].rms && q.marks.length === later[i].marks.length, q.letter + " gets its marks");
    q.marks.forEach((m, k) => assert(m.id === later[i].marks[k].id && Math.hypot(m.fit[0] - later[i].marks[k].fit[0], m.fit[1] - later[i].marks[k].fit[1]) < 5e-5, m.id));
  });
  const early = new Set(views.filter((q) => !q.later).flatMap((q) => q.marks.map((m) => m.id))), only = later.flatMap((q) => q.marks).filter((m) => m.id.length > 6 && !early.has(m.id));
  const text = ["viewer.js", ...start].map(code).join("");
  assert(only.length > 100 && !only.some((m) => text.includes(`"${m.id}"`)), "The viewer starts without them");
}
for (const [file, size] of rows) {
  assert(existsSync("dist/" + file), file + " is there");
  const real = file === "viewer.js" ? [file, ...start].reduce((sum, f) => sum + zipped(f), 0) : file.startsWith("code/") ? zipped(file) : statSync("dist/" + file).size;
  assert.equal(size, real, "The size of " + file);
}

// The downloads: what the first picture needs comes first, a visit of another year gets other
// files, and the ring counts just the bytes that the first picture needs.
{
  const asked = [], open = new Map(), told = [];
  globalThis.FILES = { first: [["a.gz", 4, 1851], ["old.gz", 9, 1851, 0, 1880]], rest: [["b.gz", 6, 1879], ["here.gz", 5, 1851, 1]] };
  globalThis.fetch = (url) => (asked.push(url), new Promise((done) => open.set(url, (n) => done(new Response(new Uint8Array(n))))));
  const turn = () => new Promise((done) => setTimeout(done, 5));
  const take = downloads({ linked: true, year: 1886 }, (...now) => told.push(now));
  await turn();
  assert.deepEqual(asked, ["a.gz"]);
  open.get("a.gz")(4);
  await turn();
  assert.deepEqual(asked, ["a.gz", "b.gz"], "The rest follows");
  assert.deepEqual(told.at(-1), [4, 4], "All is there, for the rest is not needed yet");
  const said = told.length;
  open.get("b.gz")(20); // A server has unpacked it.
  assert.equal((await take("b.gz")).length, 20);
  assert.equal(told.length, said, "And it says nothing of the rest");
  assert.equal(take("b.gz"), undefined, "Each is given away once");
  assert.equal(take("old.gz"), undefined);
}

// The ring. When all files are there most of the work is still to come, and it says so. It never
// goes back, and it is full for nobody: it goes when the walk answers.
{
  const told = [], ring = stages((...now) => told.push(now)), last = () => told.at(-1);
  const now = { raised: true, grown: false, furnished: false, ready: false, left: 0 };
  ring.doing("files", 0.5, "Downloading 2.0 of 4.0 MB");
  assert.equal(last()[1], "Downloading 2.0 of 4.0 MB");
  ring.doing("unpack");
  assert(last()[0] > 0 && last()[0] < 0.3, `All files are there at ${last()[0]}`);
  assert.equal(last()[1], STAGES.unpack[1], "Each stage has words of its own");
  ring.doing("houses");
  ring.says("Readying the engines");
  assert.equal(last()[1], "Readying the engines", "A link has something else made");
  ring.card(9);
  ring.card(3);
  assert.equal(last()[1], STAGES.card[1], "and the next stage has its own words again");
  const had = last()[0], said = told.length;
  ring.card(8); // More shaders have come.
  ring.doing("houses", 1);
  assert.equal(told.length, said, "Neither the ring nor the stages go back, and nothing is told twice");
  ring.town(now);
  ring.says("Planning the town of 1885");
  ring.town({ ...now, grown: true, left: 40 });
  assert.equal(last()[1], "Streets and houses, 40 to go");
  ring.town({ ...now, grown: true, left: 10 });
  assert(last()[0] > had);
  ring.town({ ...now, grown: true });
  assert.equal(last()[1], "Planning the town of 1885", "What else goes on is told once no piece is left");
  ring.says("card");
  assert.equal(last()[1], STAGES.card[1]);
  ring.town({ ...now, grown: true, furnished: true, ready: true });
  const [stands] = last();
  ring.doing("rest");
  assert(Math.abs(stands - last()[0]) < 1e-9 && stands < 1, "The parts of the town are the whole of its stage");
  const share = told.map(([now]) => now);
  assert.deepEqual(share, share.toSorted((a, b) => a - b));
}

// The ring comes back for what is loaded later on, but not for the tiles of somebody on foot.
{
  let now = 0, words = null, share = 0, state;
  const shares = [], ring = again({ show: (part, text) => (shares.push(share = part), (words = text)), hide: () => (words = null), missing: () => state });
  const run = (ms, pieces, { small = false, card = 0, barred = false, gap = 16 } = {}) => {
    state = { pieces, small, card, barred };
    for (const end = now + ms; now < end;) ring.step(now += gap, gap);
    return words;
  };
  assert.equal(run(5000, 2), null, "A walk goes on without it");
  run(500, 0);
  assert.equal(run(400, 30), null, "What is there at once needs no word");
  run(500, 0);
  assert.equal(run(900, 30), "Streets and houses, 30 to go", "A leap brings it back");
  run(200, 10);
  assert(share > 0.6);
  const had = share;
  run(200, 60);
  assert.equal(share, had, "It does not go back when more turns up");
  assert.equal(run(2000, 0, { card: 3 }), STAGES.card[1], "It stays for the graphics card");
  assert.equal(run(200, 0, { small: true }), STAGES.rest[1], "and for the ships and cars");
  assert.equal(run(200, 0), STAGES.rest[1]);
  assert.equal(run(400, 0), null, "and goes once all is there");
  assert(!ring.shown);
  shares.length = 0;
  run(300, 2);
  assert.equal(run(900, 2, { gap: 300 }), "Streets and houses, 2 to go", "It comes for a single tile where the page stands still");
  assert(shares[0] < 0.1, "Each time it begins anew");
  assert.equal(run(1500, 0), null);
  assert.equal(run(3000, 0, { card: 5, gap: 300 }), null, "Shaders alone do not bring it");
  assert.equal(run(900, 0, { barred: true }), "Raising the houses of earlier years", "Whoever is held at the door of an earlier year hears why");
  assert.equal(run(1500, 0), null);
}

// The plain sky of a link is that of its hour.
{
  const table = skies(), light = (search, hash = "") => skyAt(asked({ search, hash }), table)[1].reduce((a, b) => a + b);
  assert(light("?place=stable&hour=12") > light("?place=stable") && light("?place=stable") > light("?place=stable&hour=1"));
  assert.equal(light("?place=stable&year=1893"), light("?place=stable"), "Without an hour it is always evening");
  assert.equal(light("", "#lat=47.6&lng=-122.3&hour=1"), light("?place=stable&hour=1"));
  for (const hour of [0, 3, 6, 9, 12, 15, 18, 21, 23.99]) for (const year of [1851, 1878.33, 1893.5, 1903.5]) for (const v of skyAt({ year, hour }, table).flat()) assert(v >= 0 && v <= 255);
}

// The lens and the hand of the walk.
assert.equal(walkFov(16 / 9), 57);
assert.equal(walkFov(0.3), 101);
assert.deepEqual([zoomed(0.1), zoomed(9), zoomed(1 + 1e-9)], [0.65, 5, 1]);
assert(wheeled(1, { deltaMode: 0, deltaY: -100 }, 700) > 1 && wheeled(1, { deltaMode: 1, deltaY: 3 }, 700) < 1);
assert.equal(easedZoom(1, 2, 0.2), 2);
assert(easedZoom(1, 2, 0.02) > 1 && easedZoom(1, 2, 0.02) < 2);
assert.deepEqual(dragged({ yaw: 0, pitch: 0, zoom: 1 }, 0, 1e4, 700), [0, 1.32]);
assert.deepEqual(pictureSize(1280, 720, 1), [1280, 720]);
const sum = (list) => (list.reduce((all, [, size]) => all + size, 0) / 1e6).toFixed(1);
console.log(`The photo comes with ${inline[1].length} characters in the page. The first picture needs ${sum(first)} MB, all files together ${sum(rows)} MB.`);
