// Tests of the yard at King Street in 1878 as railways.py gives it to src/rails/: that its tracks meet
// exactly, lie on the rails that are drawn and have nothing standing on them. check-king-street.mjs drives there.
import assert from "node:assert/strict";
import * as t from "three";
import { Line } from "../src/engines/rails.js";
import { engines } from "../src/engines/engines.js";
import { beacon } from "../src/beacon.js";
import { lives } from "../src/lives.js";
import { check, finish, near } from "./kit/check.mjs";
import "./kit/page.mjs";
import { json, meshes, read } from "./kit/files.mjs";

const { abs, max, min, hypot, sin, cos, PI } = Math;
const city = json("public/coast/index.gz"), { railways, tracks1878, tables1878, cars1878 } = city.place;
const spec = Object.fromEntries(engines.map((e) => [e.key, e])), lineOf = (e) => new Line(railways[e.line]);
const trainLength = (e) => e.length + e.cars.count * (e.cars.length + e.cars.gap);
// Metres east of Commercial and north of Mill, as in the Python, to metres of the world.
const district = (u, v, { origin: [x, y], angle } = city.place) => [x + cos(angle) * u - sin(angle) * v, y + sin(angle) * u + cos(angle) * v, 0];

// Dark iron near some lines. The last argument tells whose iron counts. Gives a function for the heights of it over a place.
function laid(lines, whose = () => true) {
  const cell = (x, y) => Math.floor(x / 4) * 100003 + Math.floor(y / 4), cells = new Map();
  for (const line of lines)
    for (let s = 0; s < line.length; s += 2) {
      const [x, y] = line.at(s);
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) cells.set(cell(x + i, y + j), []);
    }
  function put(position, index, iron, from = 0, to = index.length) {
    for (let i = from; i < to; i += 3) {
      if (!iron(index[i])) continue;
      const tri = [0, 1, 2].map((k) => index[i + k] * 3).map((k) => [position[k], -position[k + 2], position[k + 1]]);
      const span = [0, 1].map((k) => [min(...tri.map((p) => p[k])), max(...tri.map((p) => p[k]))].map((v) => Math.floor(v / 4)));
      for (let u = span[0][0]; u <= span[0][1]; u++)
        for (let v = span[1][0]; v <= span[1][1]; v++) cells.get(cell(u * 4, v * 4))?.push(tri);
    }
  }
  const [town] = meshes("public/coast/base.bin"), flats = new t.Scene();
  for (const { geometry: { attributes: { position, ink, owner }, index } } of town.children)
    put(position.array, index.array, (i) => [5, 14].includes(ink.getX(i) % 64) && whose(owner?.getX(i) ?? 0));
  beacon(read("public/distance/beacon.gz"), flats, "");
  const { attributes: { position, kind }, index, groups } = flats.children[0].geometry;
  put(position.array, index.array, (i) => abs(kind.getX(i) - 5) < 0.1, groups[1].start, groups[1].start + groups[1].count);
  // Height of the iron over a place.
  return function* iron(x, y) {
    for (const [a, b, c] of cells.get(cell(x, y)) ?? []) {
      const u = b[0] - a[0], v = b[1] - a[1], w = c[0] - a[0], h = c[1] - a[1], d = u * h - v * w;
      if (abs(d) < 1e-9) continue;
      const i = ((x - a[0]) * h - (y - a[1]) * w) / d, j = ((y - a[1]) * u - (x - a[0]) * v) / d;
      if (i >= 0 && j >= 0 && i + j <= 1) yield a[2] + i * (b[2] - a[2]) + j * (c[2] - a[2]);
    }
  };
}

const track = Object.fromEntries((tracks1878 ?? []).map((t) => [t.id, new Line(t.points)]));
const GAUGE = 0.914 / 2, gapTo = (line, [x, y]) => {
  let best = Infinity, at = 0;
  for (let i = 1; i < line.points.length; i++) {
    const [a, b] = [line.points[i - 1], line.points[i]], u = b[0] - a[0], v = b[1] - a[1], k = max(0, min(1, ((x - a[0]) * u + (y - a[1]) * v) / (u * u + v * v)));
    const off = hypot(x - a[0] - u * k, y - a[1] - v * k);
    if (off < best) [best, at] = [off, line.arc[i - 1] + hypot(u, v) * k];
  }
  return { off: best, at };
};
// Which end of a track lies on which other track, and to which side of that place it goes on, seen along the other.
const points1878 = [
  ["siding", 0, "mines", -1], ["through", 0, "mines", 1], ["pier", 0, "mines", -1], ["ladder", 0, "siding", -1], ["ladder", 1, "mines", -1],
  ["link", 0, "through", 1], ["link", 1, "north", -1], ["table", 0, "through", 1], ["low-north", 0, "low", 1], ["low-south", 0, "low", 1],
];

await check("the tracks of 1878 are smooth and meet exactly", () => {
  assert.deepEqual(Object.keys(track).sort(), [...new Set(["mines", "table", ...points1878.map(([id]) => id), "north", "low"])].sort());
  assert.deepEqual(tracks1878.find((t) => t.id === "mines").points, railways.mines, "the main line is that of the Denny");
  assert(tracks1878.every((t) => t.gauge === "narrow" && t.name));
  for (const [id, { points, arc, length }] of Object.entries(track)) {
    for (let i = 1; i < points.length; i++) assert(arc[i] - arc[i - 1] > 0.8 && arc[i] - arc[i - 1] < 10, id + " has its points at even distances");
    if (id === "mines") continue; // check-engines.mjs has looked at it
    const line = track[id];
    for (let i = 1; i < points.length - 1; i++) {
      const [a, b, c] = [points[i - 1], points[i], points[i + 1]], p = [b[0] - a[0], b[1] - a[1]], q = [c[0] - b[0], c[1] - b[1]];
      const bend = abs(Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]));
      assert(bend < 0.1, `${id} turns ${(bend * 57.3).toFixed(1)}° at ${arc[i].toFixed(0)} m`);
    }
    for (let s = 6; s < length - 6; s++) assert(abs(line.curve(s)) < 1 / 28 && abs(line.grade(s)) < 0.045, `${id} at ${s} m: radius ${1 / line.curve(s)}, grade ${line.grade(s)}`);
  }
  // The points of a switch, where the branch goes and how sharply it leaves.
  const toes = [];
  for (const [id, end, on, side] of points1878) {
    const branch = track[id], main = track[on], tip = branch.at(end ? branch.length : 0).slice(), { off, at } = gapTo(main, tip);
    assert(off < 0.002, `${id} begins ${off} m beside ${on}`);
    near(main.at(at)[2], tip[2], 0.002, `${id} and ${on} at one height`);
    const way = branch.heading(end ? branch.length - 0.5 : 0.5, 0.4) + (end ? PI : 0), turn = way - main.heading(at + side * 0.5, 0.4) - (side < 0 ? PI : 0);
    // The two that were drawn before leave at a sharper angle than ours.
    assert(cos(turn) > cos(["siding", "pier"].includes(id) ? 0.19 : 0.14), `${id} leaves ${on} by ${(Math.acos(cos(turn)) * 57.3).toFixed(1)}°`);
    for (const [other, where, to] of toes) if (other === on) assert(abs(where - at) > (to === side ? 12 : 10), `two switches on ${on} at ${at.toFixed(0)} m`);
    toes.push([on, at, side]);
  }
  // The way to the low deck goes on from the north track.
  const [a, b] = [track.north.at(0).slice(), track.low.at(0).slice()];
  assert(hypot(...a.map((v, k) => v - b[k])) < 0.002, "the north track and the low one meet");
  near(cos(track.north.heading(0.5, 0.4) - track.low.heading(0.5, 0.4)), -1, 0.002, "and run on in one direction");
  for (const table of tables1878) {
    const [x, y, z] = track.table.at(track.table.length), a = track.table.heading(track.table.length - 1, 0.5);
    near(hypot(x - table.at[0], y - table.at[1]), table.r, 0.005, "the track ends at the rim");
    near(z, table.level, 0.002, "at the height of the table");
    assert(cos(a - Math.atan2(table.at[1] - y, table.at[0] - x)) > cos(0.01), "and points at the middle");
    assert(2 * table.r > spec.denny.length + 1, "the Denny has room on it");
    for (const [id, line] of Object.entries(track)) if (id !== "table") assert(gapTo(line, table.at).off > table.r + 2.5, id + " keeps clear of the table");
  }
});

await check("there is room to work in the yard of 1878", () => {
  const each = spec.denny.cars.length + spec.denny.cars.gap;
  // The siding, the ladder and the main line make a run-round. Cars stand where both are well away.
  let run = 0, clear = 0;
  for (let s = 0; s < track.siding.length; s += 0.5) {
    const p = track.siding.at(s);
    run = gapTo(track.ladder, p).off > 3.3 && gapTo(track.mines, p).off > 3.3 && s < gapTo(track.siding, track.ladder.at(0)).at ? run + 0.5 : 0;
    clear = max(clear, run);
  }
  assert(clear > 5 * each, `${clear} m of the siding are clear`);
  const toe = gapTo(track.siding, track.ladder.at(0)).at;
  assert(track.siding.length - toe > spec.denny.length + 7, "the Denny gets behind the switch");
  // No car stands in the way of another, of the two trains or of a switch.
  const seattle = lineOf(spec.seattle), taken = [];
  for (const [line, e] of [[track.mines, spec.denny], [seattle, spec.seattle]]) for (let s = e.front; s > e.front - trainLength(e); s--) taken.push(line.at(s).slice());
  assert(cars1878.length >= 6 && cars1878.length <= 10 && cars1878.some((c) => c.load) && cars1878.some((c) => !c.load && c.kind === "coal"));
  // At their east end the through track and the north track draw together, as AS has them. Whatever stands on one shuts the other.
  const close = new Set(["through", "north"]);
  assert(cars1878.every((c) => c.track !== "siding" && c.track !== "mines"), "the siding is free for the passenger train");
  for (const [i, car] of cars1878.entries()) {
    const line = track[car.track], [x, y, z] = line.at(car.at);
    assert(["coal", "flat"].includes(car.kind) && car.at > 3 && car.at < line.length - 3);
    assert(taken.every((p) => hypot(p[0] - x, p[1] - y) > 4 || abs(p[2] - z) > 4), "a car in a train");
    for (const other of cars1878.slice(i + 1)) if (other.track === car.track) assert(abs(other.at - car.at) > each - 0.001, "two cars in one place");
    for (const d of [-1.85, 0, 1.85]) for (const [id, on] of Object.entries(track))
      if (id !== car.track && !close.has(car.track) && !close.has(id)) assert(gapTo(on, line.at(car.at + d)).off > 2.7, `a car on ${car.track} fouls ${id}`);
  }
});

// Whatever rail of the first yard one sees in 1878 is in the list, and the other way round.
await check("the tracks of 1878 lie on the rails that are drawn", () => {
  lives.load(city);
  const alive = Array.from(city.owners, (_, i) => lives.alive(i, 1878.33)), iron = laid(Object.values(track), (i) => alive[i]), wrong = new Set();
  for (const [id, line] of Object.entries(track)) for (let s = 0.5; s < line.length - 0.5; s += 1) {
    if (id === "mines" && s > 495) break; // beacon.py draws the trestle, and check-engines.mjs follows it
    // Where the high track comes down into the yard the line of the Denny cuts a corner, 8 cm beside the rails that are drawn.
    if (id === "mines" && s > 325 && s < 332) continue;
    const [x, y, z] = line.at(s), a = line.heading(s, 0.3);
    // The iron is 12 cm wide at its foot, so its middle lies within 5 cm of here.
    for (const side of [-1, 1]) if (![...iron(x - sin(a) * GAUGE * side, y + cos(a) * GAUGE * side)].some((h) => abs(h - z) < 0.05)) wrong.add(`${id} at ${Math.round(s / 5) * 5} m`);
  }
  assert(!wrong.size, "no rails under " + [...wrong].join(", "));
  const { owners } = city, ours = new Set(["rails:king", "rails:king-lead", "rails:yard"]), [town] = meshes("public/coast/base.bin"), bare = new Map();
  const ramp = new Line([[-9.3, -370.46], [13, -370.1], [55, -369.1], [90.2, -367.9]].map(([u, v]) => district(u, v)));
  let seen = 0;
  for (const { geometry: { attributes: { position, ink, owner }, index } } of town.children)
    for (let i = 0; i < index.count; i += 3) {
      const k = index.getX(i), id = owners[owner?.getX(k) ?? 0];
      if (!ours.has(id) || ink.getX(k) % 64 !== 14) continue;
      const [x, y] = [0, 1, 2].map((j) => index.getX(i + j)).reduce(([u, v], j) => [u + position.getX(j) / 3, v - position.getZ(j) / 3], [0, 0]);
      const off = min(...Object.values(track).map((line) => abs(gapTo(line, [x, y]).off - GAUGE))), on = gapTo(track.mines, [x, y]);
      seen++;
      // The raised coal track of AS is no part of the list. No source tells whether it stood in 1878, nor how it met the others.
      if (gapTo(ramp, [x, y]).off < 0.6) continue;
      // Two places are older than the list and no nearer to it: the corner above, and the last metres of the
      // lead, which run some 20 cm beside the line of the Denny before the trestle begins.
      const slack = on.off > 1 ? 0 : on.at > 322 && on.at < 335 ? 0.05 : on.at > 485 ? 0.15 : 0;
      if (off > 0.05 + 0.034 + slack) bare.set(`${id} at ${x.toFixed(0)}, ${y.toFixed(0)}`, off);
    }
  assert(seen > 5000, "rails are drawn");
  assert(!bare.size, "rails of no track: " + [...bare].slice(0, 9).map(([k, v]) => `${k} (${v.toFixed(2)} m)`).join("; "));
});

// The loading gauge: nothing of 1878 stands within 1.4 m of the middle of a track, up to 4.3 m over the rail.
await check("nothing stands on the tracks of 1878", () => {
  lives.load(city);
  const alive = Array.from(city.owners, (_, i) => lives.alive(i, 1878.33)), cells = new Map(), wrong = new Map(), HALF = 1.4, HIGH = 4.3;
  const key = (x, y) => Math.floor(x / 3) * 100003 + Math.floor(y / 3);
  for (const [id, line] of Object.entries(track)) {
    const to = id === "mines" ? 540 : line.length;
    for (let s = 1; s < to - 1; s += 0.5) {
      const [x, y, z] = line.at(s), a = line.heading(s, 1), spot = { id, s, x, y, z, c: cos(a), d: sin(a) };
      for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) {
        const k = key(x + i * 3, y + j * 3);
        cells.get(k)?.push(spot) ?? cells.set(k, [spot]);
      }
    }
  }
  const all = [...cells.values()].flat(), box = [min, max].flatMap((f) => ["x", "y"].map((k) => all.reduce((v, p) => f(v, p[k]), f === min ? Infinity : -Infinity)));
  const files = ["base", ...city.tiles.filter((k) => { const [x, y] = k.split("_").map((v) => v * 64); return x < box[2] + 3 && x + 64 > box[0] - 3 && y < box[3] + 3 && y + 64 > box[1] - 3; })];
  for (const file of files) for (const { geometry: { attributes: { position: { array: p }, owner }, index: { array: tri } } } of meshes(`public/coast/${file}.bin`)[0].children)
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, c] = [tri[i] * 3, tri[i + 1] * 3, tri[i + 2] * 3], who = owner?.array[tri[i]] ?? 0;
      if (!alive[who]) continue;
      const span = [0, 2].map((k) => [min(p[a + k], p[b + k], p[c + k]), max(p[a + k], p[b + k], p[c + k])]);
      if (span[0][1] < box[0] - 3 || span[0][0] > box[2] + 3 || -span[1][0] < box[1] - 3 || -span[1][1] > box[3] + 3 || max(p[a + 1], p[b + 1], p[c + 1]) < -51) continue;
      const long = max(hypot(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]), hypot(p[a] - p[c], p[a + 1] - p[c + 1], p[a + 2] - p[c + 2]), hypot(p[b] - p[c], p[b + 1] - p[c + 1], p[b + 2] - p[c + 2]));
      if (long > 300) continue;
      const n = Math.ceil(long / 0.4) + 1;
      for (let j = 0; j <= n; j++) for (let k = 0; k <= n - j; k++) {
        const f = j / n, g = k / n, e = 1 - f - g, x = p[a] * e + p[b] * f + p[c] * g, y = -(p[a + 2] * e + p[b + 2] * f + p[c + 2] * g), z = p[a + 1] * e + p[b + 1] * f + p[c + 1] * g;
        for (const q of cells.get(key(x, y)) ?? []) {
          const u = (x - q.x) * q.c + (y - q.y) * q.d, l = (y - q.y) * q.c - (x - q.x) * q.d, h = z - q.z;
          if (abs(u) < 0.3 && abs(l) < HALF && h > 0.2 && h < HIGH) wrong.set(`${city.owners[who]} on ${q.id}`, `${h.toFixed(1)} m over the rail and ${l.toFixed(1)} m left at ${q.s.toFixed(0)} m`);
        }
      }
    }
  assert(!wrong.size, [...wrong].map((w) => w.join(": ")).join("; "));
});

finish("The yard at King Street");
