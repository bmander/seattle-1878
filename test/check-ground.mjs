// The ground after 1878 without a screen: what one stands on, how streets join, when
// things come and go, and how much there is to draw.
//
//     node test/check-ground.mjs          with data/later/ground
//     node test/check-ground.mjs sample   with src/later/ground/sample.json
//     node test/check-ground.mjs mixed    with the kinds of the sample that data/later/ground lacks
import assert from "node:assert/strict";
import fs from "node:fs";
import zlib from "node:zlib";
import { DEEP, dig, felled, lift, patch, patched, PATCH, TRENCH, trenched } from "../src/clearing.js";
import { base, SEA } from "../src/later/ground/base.js";
import { pack, strewn } from "../src/later/ground/bake.js";
import { span } from "../src/time.js";
import { holds, area, split, carve } from "../src/later/ground/clip.js";
import { lives as dated } from "../src/lives.js";
import { ENDS } from "../src/later/ground/living.js";
import { DUG, build, lives, squares } from "../src/later/ground/mesh.js";
import { unpack } from "../src/later/ground/pack.js";
import { FROM, M, SQUARE, parts, plan as draw } from "../src/later/ground/plan.js";
import { walk } from "../src/later/ground/walk.js";
import { whole as atOnce } from "../src/spare.js";
import { town1878 } from "./town1878.mjs";

// Convex pieces.
{
  const square = [0, 0, 1, 4, 0, 1, 4, 4, 1, 0, 4, 1], cut = [1, 1, 0, 3, 1, 0, 3, 3, 0, 1, 3, 0];
  const [out, inside] = carve(square, cut);
  assert.equal(area(inside), 4);
  assert.equal(out.reduce((s, p) => s + area(p), 0), 12);
  assert(split(square, 0, 0, 1, 0)[1] === null);
  const ell = [[0, 0], [6, 0], [6, 2], [2, 2], [2, 5], [0, 5]], pieces = parts(ell);
  assert(Math.abs(pieces.reduce((s, p) => s + area(p), 0) - 18) < 1e-9 && pieces.length <= 3, "An L in convex pieces");
}

const sample = process.argv[2];
const packed = new Uint8Array(zlib.gunzipSync(pack(".", sample)));
const { records, field, yards } = unpack(packed), { city, town } = town1878();
let begun = performance.now();
const ground = base(town, city), plan = draw(records, ground);
console.log(`${records.length} records${sample ? ` (${sample})` : ""}: ${plan.ways.length} streets with ${plan.corners.length} corners, ${plan.zones.length} pieces, planned in ${Math.round(performance.now() - begun)} ms, ${yards.length} plants and fences`);

const faults = new Map(), fault = (kind, what) => (faults.get(kind) ?? faults.set(kind, []).get(kind)).push(what);
let year = 1890.95;
const world = walk(town, plan, ground, () => year);

// Nothing of this is there on the day of the walk.
year = 1878.33;
for (const way of plan.ways) for (let s = 0; s < way.length; s += 60) {
  const [x, y] = way.at(s);
  assert.equal(world.height(x, y), town.height(x, y));
  assert.equal(world.valid(x, y), town.valid(x, y));
}
// The gulch lies open under the bridge of Jefferson until 1890. Then the council had it filled, and
// the streets go over it, with the lots a few metres lower.
if (!sample) {
  const bed = [[91, -627], [64, -648], [48, -668], [36, -683]], { filled } = city.place.gulch;
  assert.equal(records.find((r) => r.id === "Y-gulch-filled").start, filled);
  for (const [x, y] of bed) for (year of [1884, 1888.3, filled - 0.01]) assert.equal(world.height(x, y), town.height(x, y), `The gulch at ${x}, ${y} in ${year}`);
  for (year of [1888.3, filled - 0.01]) assert(Math.abs(world.height(34, -692.3) - (100 * 0.3048 - 55)) < 0.9 && world.height(34, -697) < -28, "The wooden bridge of 1888");
  for (year of [filled, 1892]) {
    assert.equal(world.surface(34, -692.3).zone.record.id, "R-jefferson-1");
    assert.equal(world.surface(72, -650).zone.record.id, "R-fifth-7");
    for (const [x, y] of bed.filter(([x]) => x !== 64)) {
      const low = world.height(34 + (x - 36), -692.3) - world.height(x, y);
      assert.equal(world.surface(x, y).zone.record.id, "Y-gulch-filled");
      assert(world.height(x, y) > town.height(x, y) + 9 && low > 2.5 && low < 8, `The fill at ${x}, ${y} lies ${low.toFixed(1)} m below Jefferson`);
    }
  }
}
// The hill below Front is drawn anew from the summer of 1878. The coal track goes on over it until the wharf is gone.
if (!sample) {
  const way = [[-309.3, 317.8], [-316, 322.2], [-325.6, 324.5], [-401.4, 295.8], [-439, 281.6], [-587, 289.3]];
  for (year of [1878.33, 1879.5, 1880.8]) dated.during(year, () => way.slice(1).forEach((at, i) =>
    assert(world.clear(...way[i], ...at), `The coal track breaks off before ${at} in ${year}`)));
  year = 1881.5;
  dated.during(year, () => assert(world.surface(-401.4, 295.8)?.zone.record.id === "Y-pike-hill" && world.height(-401.4, 295.8) < -40, "One walks on a track that is gone"));
}
// A record is there from its first day until its last.
for (const zone of plan.zones.filter((_, i) => i % 7 === 0)) {
  let x = 0, y = 0;
  for (let i = 0; i < zone.poly.length; i += 3) x += (3 * zone.poly[i]) / zone.poly.length, y += (3 * zone.poly[i + 1]) / zone.poly.length;
  const on = (t) => plan.index.at(x, y).some((z) => z === zone && z.start <= t && t < z.end && holds(z.poly, x, y));
  if (!holds(zone.poly, x, y)) continue; // a sliver
  assert(zone.start >= FROM && on(zone.start) && !on(zone.start - 0.01), zone.record.id + " begins");
  if (zone.end < 1893.5) assert(on(zone.end - 0.01) && !on(zone.end), zone.record.id + " ends");
}
// Paving takes the place of what was there on its day, at the same height, and no zone below it shows.
let bricked = 0;
for (const zone of plan.zones.filter((z) => z.laid)) {
  const x = [0, 3, 6, 9].reduce((n, i) => n + zone.poly[i] / 4, 0), y = [1, 4, 7, 10].reduce((n, i) => n + zone.poly[i] / 4, 0);
  const old = plan.top(x, y, zone.start - 0.02), now = plan.top(x, y, zone.start + 0.02), where = `${zone.record.id} at ${x.toFixed(0)}, ${y.toFixed(0)}`;
  assert(now.zone.mat === M.brick && old.zone.mat !== M.brick, where + " is paved on its day");
  assert(Math.abs(now.z - old.z) < 0.05, where + " keeps its height");
  for (const under of plan.index.at(x, y)) if (under.kind === "road" && !under.laid)
    assert(!plan.pieces(under).some((p) => p.start < zone.start + 0.02 && p.end > zone.start + 0.02 && holds(p.poly, x, y)), where + " covers the planks");
  bricked += area(zone.poly);
}
if (!sample) {
  // The city had 48,000 square yards of paving in 1900, which is 40,100 square metres. Not all of its streets are known.
  const by1900 = plan.zones.filter((z) => z.laid && z.start < 1900).reduce((n, z) => n + area(z.poly), 0);
  assert(by1900 > 0 && by1900 < 40100, `${by1900.toFixed(0)} square metres of brick by 1900 is more than the city had`);
  console.log(`${by1900.toFixed(0)} square metres of brick by 1900, ${bricked.toFixed(0)} by 1903`);
}
// A yard is level inside, joins the old ground at its rim, and goes with its record.
for (const { outer: [l, b, r, t], ring, record, start, end } of plan.terraces) {
  const [x, y] = [ring.reduce((n, p) => n + p[0], 0) / ring.length, ring.reduce((n, p) => n + p[1], 0) / ring.length], inner = holds(ring.flatMap(([u, v]) => [u, v, 0]), x, y);
  year = Math.min(start + 0.1, end - 0.01);
  // A walk may lie over it, so this is the height of the ground itself.
  if (inner && !record.spots) assert(Math.abs(plan.earth(x, y, year) - record.level) < 0.05, record.id + " is level");
  // One with spots keeps to its outline, part of which lies under the wharves.
  if (record.walled) assert(records.some((r) => r.kind === "wall" && r.start <= start), record.id + " has a wall");
  else if (record.spots) ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % ring.length];
    for (let k = 0; k < 40; k++) {
      const u = a + ((c - a) * k) / 40, v = b + ((d - b) * k) / 40, old = ground.ground(u, v), now = plan.earth(u, v, year);
      if (old !== null && now !== null && Math.abs(now - old) > 0.2) fault("bank", `${record.id} ${Math.abs(now - old).toFixed(2)} m at ${u.toFixed(0)}, ${v.toFixed(0)}`);
    }
  });
  // One without a bank ends at a wall.
  else if (record.bank !== 0) for (let k = 0; k <= 60; k++) for (const [u, v] of [[l + ((r - l) * k) / 60, b + 0.01], [l + ((r - l) * k) / 60, t - 0.01], [l + 0.01, b + ((t - b) * k) / 60], [r - 0.01, b + ((t - b) * k) / 60]]) {
    const step = Math.abs(world.height(u, v) - ground.ground(u, v));
    if (step > 0.2) fault("bank", `${record.id} ${step.toFixed(2)} m at ${u.toFixed(0)}, ${v.toFixed(0)}`);
  }
  year = end + 0.01;
  // Another yard may follow on the same ground, and then the land stays as it was.
  const heir = plan.terraces.find((next) => next.record !== record && next.start === end && next.covers(x, y));
  const after = inner && plan.earth(x, y, year), before = inner && plan.earth(x, y, end - 0.01);
  // This hill was washed away, most of all where FC looks through.
  if (record.id === "Y-bay-view-hill") assert(plan.earth(-1050, -3700, year) < plan.earth(-1050, -3700, end - 0.01) - 5 && after < before, "The giants washed the hill");
  else if (inner && heir) assert(Math.abs(after - before) < 0.3, `${record.id} hands on ${before.toFixed(2)} m as ${after.toFixed(2)} m`);
  else if (inner) assert.equal(world.height(x, y), town.height(x, y), record.id + " goes");
}
// A cut street holds its level. Its banks only take away, meet the old ground without a step, and
// nothing is dug before its first day.
if (!sample) assert(plan.cuts.length >= 6, "Streets are cut");
// Where a yard with spots was laid out before the street, its land is the ground that is cut.
const uncut = (x, y, t) => { const yard = plan.terraces.find((z) => z.inside && z.start <= t && t < z.end && z.covers(x, y)); return yard ? yard.z(x, y) : ground.ground(x, y); };
for (const way of plan.cuts) {
  const { start, half, lots, record, box: [west, south, east, north] } = way;
  let deep = 0;
  // Beyond these cells nothing takes the old ground away, and it would hang over the street.
  if (!sample) assert(west > TRENCH.x && south > TRENCH.y && east < TRENCH.x + TRENCH.wide * TRENCH.cell && north < TRENCH.y + TRENCH.high * TRENCH.cell, record.id + " is cut beyond the cells of the trenches");
  for (let s = 0; s <= way.length; s += 2) {
    const [x, y, u, v, i] = way.at(s), old = ground.ground(x, y);
    year = start + 0.05;
    const on = plan.top(x, y, year)?.zone;
    if (on?.record === record && on.kind === "road") {
      // Around a corner the street bends to meet the other one.
      const clear = plan.corners.every((c) => !(c.way === way && Math.abs(c.s - s) < 35) && !(c.other === way && Math.abs(c.t - s) < 35));
      const along = (s - way.arc[i]) / (way.arc[i + 1] - way.arc[i]), wanted = record.level[i] + (record.level[i + 1] - record.level[i]) * along, off = Math.abs(world.height(x, y) - wanted);
      if (clear && off > 0.15) fault("cut", `${record.id} ${off.toFixed(2)} m off its level at ${x.toFixed(0)}, ${y.toFixed(0)}`);
      deep = Math.max(deep, old - world.height(x, y));
    }
    assert.equal(plan.earth(x, y, 1878.42), old, record.id + " is not dug too soon");
    for (const hand of [1, -1]) for (let o = half, last = null; o < half + lots[hand > 0 ? 0 : 1] + 16; o += 0.5) {
      const a = x - v * hand * o, b = y + u * hand * o, was = uncut(a, b, year), now = plan.earth(a, b, year);
      if (was === null || now === null) break;
      if (now > was + 0.12) fault("cut", `${record.id} stands ${(now - was).toFixed(2)} m over its ground at ${a.toFixed(0)}, ${b.toFixed(0)}`);
      if (last !== null && now - last > 1.1 && now - last > was - uncut(a + v * hand * 0.5, b - u * hand * 0.5, year) + 0.6) fault("cut", `${record.id} has a step of ${(now - last).toFixed(2)} m at ${a.toFixed(0)}, ${b.toFixed(0)}`);
      last = now;
    }
  }
  console.log(`${record.id} is cut up to ${deep.toFixed(1)} m deep`);
}
// The crossings of the cut streets have the heights printed in 1893.
if (!sample) for (const [x, y, feet] of [[-82, -879, 47], [1, -930, 82], [82, -981, 126], [166.5, -925, 151]]) {
  year = 1892;
  assert(Math.abs(world.height(x, y) - (-55 + feet * 0.3048)) < 0.45, `${feet} feet at ${x}, ${y}: ${world.height(x, y)}`);
}
// A yard with measured spots passes through them where nothing is laid over it.
for (const { record, ring, start, end } of plan.terraces) {
  if (!record.spots) continue;
  const rim = (x, y) => Math.min(...ring.map(([a, b], i) => { const [c, d] = ring[(i + 1) % ring.length], t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2))); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); }));
  const within = (x, y) => ring.reduce((odd, [a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return b > y !== d > y && x < a + ((y - b) * (c - a)) / (d - b) ? !odd : odd; }, false);
  const inside = record.spots.filter(([x, y]) => within(x, y) && rim(x, y) > (record.walled ? 0 : record.fade) + 0.5), at = (when) => inside.map(([x, y, z]) => Math.abs(plan.earth(x, y, when) - z)).sort((a, b) => a - b);
  // One that ended before 1893 left its spots to the next yard, or has them in its own first days. One that came later has them then.
  const nine = (list) => list[Math.floor(list.length * 0.9)], own = end > 1893 ? null : at(start + 0.1), late = at(Math.max(1893, start + 0.1)), off = own && nine(own) < nine(late) ? own : late;
  // A small yard has few spots, but a good part of them must lie clear of its edge.
  assert(inside.length > Math.min(40, record.spots.length / 4) && off[Math.floor(off.length * 0.9)] < 0.5, `${record.id}: ${inside.length} spots, nine tenths within ${off[Math.floor(off.length * 0.9)]?.toFixed(2)} m`);
  console.log(`Verified ${inside.length} spots of ${record.id}, half within ${off[off.length >> 1].toFixed(2)} m and nine tenths within ${off[Math.floor(off.length * 0.9)].toFixed(2)} m.`);
}
// A stair leads from its one level to the other.
for (const record of records) if (record.stairs) {
  year = 1893.4;
  const [a, b] = record.line, [low, high] = record.level;
  for (const f of [0.05, 0.5, 0.95]) {
    const x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
    assert(Math.abs(world.height(x, y) - low - (high - low) * f) < 0.12, record.id + " climbs");
  }
}
// Fences, plants and bare ground of records are kept, and fences stand on the ground of their time.
{
  const fences = yards.filter(([kind]) => kind > 3 && kind < 10), folder = "data/later/ground/";
  const inside = (o, x, y) => o.reduce((odd, a, i) => {
    if (i % 2) return odd;
    const b = o[i + 1], c = o[(i + 2) % o.length], d = o[(i + 3) % o.length];
    return b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a ? !odd : odd;
  }, false);
  const written = sample ? [] : fs.readdirSync(folder).filter((f) => /^(yards.*|pike-hill)\.json$/.test(f)).flatMap((f) => JSON.parse(fs.readFileSync(folder + f))), wanted = written.filter((r) => r.kind === "fence");
  // What a rule strews is packed too, but for what would stand in a house or on a path.
  let loose = 0;
  for (const r of written) if (r.kind === "wild") {
    const all = strewn(r), [start] = span(r), rough = (...at) => at.map((v, i) => Math.round(v * (i < 3 ? [1, 4, 4][i] : 100))).join(), known = new Set(all.map(([kind, x, y, tall]) => rough(kind, x, y, tall)));
    const kept = yards.filter(([kind, x, y, tall, , from]) => Math.abs(from - start) < 0.01 && known.has(rough(kind, x, y, tall))).length;
    assert(kept > 0.5 * all.length && kept <= all.length, `${kept} of ${all.length} plants of ${r.id}`);
    assert(all.every(([, x, y]) => inside(r.outline, x, y)), "A plant outside of " + r.id);
    loose += kept;
  }
  // Every plant of a record, too, but for a few that would stand on the rails of their years.
  const planted = loose + written.reduce((n, r) => n + (r.at?.length ?? 0), 0), packed = yards.filter(([kind]) => kind > 9).length;
  if (!sample) assert(packed <= planted && packed > planted - 40, `${packed} of ${planted} plants are packed`);
  for (const r of written) if (r.kind === "bare") for (const [kind, x, y, , , start] of yards) assert(kind > 3 || start >= (r.end ?? Infinity) || !inside(r.outline, x, y), "A rule plants in " + r.id);
  if (!sample) assert.equal(fences.length, wanted.reduce((n, r) => n + r.line.length - 1, 0), "Every fence is packed");
  assert(!records.some((r) => ["fence", "plants", "bare", "wild"].includes(r.kind)), "Fences and plants stay out of the plan");
  // Every sort of plant and fence can be drawn, also those that no record uses yet.
  const each = [...squares(plan, { yards: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 20, 21, 22, 23].map((kind) => [kind, 100, 100, kind < 10 ? 110 : 9, kind < 10 ? 100 : 0, 1880, 1890]) }).values()].find((s) => s.yards.length);
  const { leaves, posts } = build(each, plan);
  assert(leaves.count >= 12 && posts.mid.count + posts.near.count > 5, "Plants of every sort");
  // No plant hangs over ground that was cut away. It ends with the cut, or goes on below if a photograph shows it later.
  let ended = 0, lowered = 0;
  for (const [kind, x, y, , , start, end, seen] of yards) {
    if (kind > 1 && kind < 10) continue;
    const all = lives(plan, x, y, start, end, seen), last = all.at(-1)?.[1] ?? end;
    if (last < end) ended++, assert(!(seen > last), "A photograph of " + seen + " shows the plant at " + [x, y]);
    if (all.length > 1) lowered++;
    for (const [from, to, z] of all) for (const day of [from, ...plan.changes(x, y, from, to)]) {
      const low = plan.earth(x, y, Math.max(day, FROM) + 0.01);
      assert(low === null || low > z - DUG - 1e-6, "A plant hangs in the air at " + [x, y, day]);
    }
  }
  console.log(`${ended} plants go with the ground that is cut under them, ${lowered} go on below`);
  for (const [, x, y, a, b, start] of fences) for (const [u, v] of [[x, y], [(x + a) / 2, (y + b) / 2], [a, b]]) {
    year = start + 0.02;
    if (Math.abs(plan.earth(u, v, year) - world.height(u, v)) > 0.1) fault("fence", `${u}, ${v}`);
  }
}
// Along every street without a step, across its corners and joints.
let walked = 0;
for (year of [1884.6, 1888.27, 1890.95]) {
  for (const way of plan.ways) {
    if (!(way.start <= year && year < way.end)) continue;
    let last = null;
    for (let s = 0.1; s < way.length; s += 0.4) {
      const [x, y] = way.at(s), found = world.surface(x, y), z = world.height(x, y);
      walked += 0.4;
      if (!found) fault("no surface", `${way.record.id} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
      else if (!Number.isFinite(z)) fault("no height", way.record.id);
      else if (last !== null && Math.abs(z - last) > 0.38) fault("step", `${way.record.id} ${Math.abs(z - last).toFixed(2)} m at ${x.toFixed(0)}, ${y.toFixed(0)} in ${year}`);
      last = z;
    }
  }
}
// Nobody walks under the land that is drawn. Old land is taken away for a street or a yard only where the
// trenches reach, and for a wharf nowhere. The peninsula at Jackson Street is land, and not the bay.
if (!sample) {
  for (const [x, y] of [[-522.4, -810.8], [-480, -780], [-560, -860]]) assert(ground.ground(x, y) > -52, `The peninsula is land at ${[x, y]}`);
  let banks = 0;
  for (year of [1882.6, 1885.6, 1888.6, 1891, 1893.2])
    for (let x = -800; x < -300; x += 4) for (let y = -1000; y < 500; y += 4) {
      const zone = world.surface(x, y)?.zone;
      if (!zone || (x > TRENCH.x && !(zone.kind === "deck" && zone.record.piles))) continue;
      const land = plan.earth(x, y, year);
      if (land === null) continue;
      banks++;
      if (world.height(x, y) < land - 0.15) fault("under the land", `${(land - world.height(x, y)).toFixed(2)} m at ${x}, ${y} in ${year} on ${zone.record.id}`);
    }
  console.log(`${banks} places by the shore where one stands on the land and not below it`);
}
// Off the end of a wharf there is only the bay.
year = 1890.95;
let ends = 0;
for (const zone of plan.zones.filter((z) => z.kind === "deck" && z.start <= year && year < z.end))
  for (let i = 0; i < zone.ring.length; i++) {
    const [a, b] = zone.ring[i], [c, d] = zone.ring[(i + 1) % zone.ring.length], l = Math.hypot(c - a, d - b);
    const x = (a + c) / 2 + ((d - b) / l) * 0.6, y = (b + d) / 2 - ((c - a) / l) * 0.6;
    if (world.surface(x, y) || ground.ground(x, y) !== null || town.valid(x, y)) continue;
    ends++;
    if (world.valid(x, y) || world.clear((a + c) / 2, (b + d) / 2, x, y)) fault("off a wharf", `${zone.record.id} at ${x.toFixed(0)}, ${y.toFixed(0)}`);
  }

// The faces that are drawn lie where one walks, and leave no holes.
const all = [...squares(plan, { yards }).values()], made = new Map(), sum = { faces: 0, beams: 0, posts: 0, wires: 0, leaves: 0 };
const cost = [];
begun = performance.now();
for (const square of all) {
  const t = performance.now(), m = build(square, plan);
  cost.push(performance.now() - t);
  made.set(square, m);
  // The first and last days of its things, and the triangles of each.
  Object.assign(m, { index: m.faces.index, tops: m.faces.tops / 3, lives: [[m.faces, 1], [m.beams.near, 12], [m.posts.near, 13], [m.beams.mid, 12], [m.posts.mid, 13], [m.leaves, 2]].map(([rows, each]) => [rows.lists.at(-1), each]) });
  sum.faces += m.index.length / 3, sum.beams += m.beams.near.count + m.beams.mid.count, sum.posts += m.posts.near.count + m.posts.mid.count, sum.wires += m.wires.count / 2, sum.leaves += m.leaves.count;
  for (const rows of [m.faces, m.beams.near, m.beams.mid, m.posts.near, m.posts.mid, m.wires, m.leaves]) for (const list of rows.lists) assert(list.every(Number.isFinite), "A number is missing in " + square.key);
}
const built = performance.now() - begun;
cost.sort((a, b) => a - b);
let looked = 0;
for (const t of [1886, 1890.95]) {
  for (const [square, m] of made) {
    const { index, lists: [spot, , look, life] } = m.faces, cells = new Map(), size = 4;
    for (let f = 0; f < index.length; f += 3) {
      const [i, j, k] = [index[f], index[f + 1], index[f + 2]];
      if (!(life[2 * i] <= t && t < life[2 * i + 1])) continue;
      const xs = [spot[3 * i], spot[3 * j], spot[3 * k]], ys = [spot[3 * i + 1], spot[3 * j + 1], spot[3 * k + 1]];
      if (Math.abs((xs[1] - xs[0]) * (ys[2] - ys[0]) - (ys[1] - ys[0]) * (xs[2] - xs[0])) < 1e-3) continue;
      for (let a = Math.floor(Math.min(...xs) / size); a <= Math.floor(Math.max(...xs) / size); a++)
        for (let b = Math.floor(Math.min(...ys) / size); b <= Math.floor(Math.max(...ys) / size); b++) {
          const key = a * 100003 + b;
          (cells.get(key) ?? cells.set(key, []).get(key)).push(f);
        }
    }
    let seed = 7;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let n = 0; n < 160; n++) {
      const x = (square.i + rand()) * SQUARE, y = (square.j + rand()) * SQUARE, found = plan.top(x, y, t);
      if (!found || found.zone.kind === "track") continue;
      looked++;
      const near = [];
      for (const f of cells.get(Math.floor(x / size) * 100003 + Math.floor(y / size)) ?? []) {
        const [i, j, k] = [3 * index[f], 3 * index[f + 1], 3 * index[f + 2]], a = spot[i], b = spot[i + 1], c = spot[j] - a, d = spot[j + 1] - b, e = spot[k] - a, g = spot[k + 1] - b, det = c * g - d * e;
        const p = ((x - a) * g - (y - b) * e) / det, q = (c * (y - b) - d * (x - a)) / det;
        if (p > -1e-4 && q > -1e-4 && p + q < 1.0001) near.push(spot[i + 2] + p * (spot[j + 2] - spot[i + 2]) + q * (spot[k + 2] - spot[i + 2]));
      }
      const off = Math.min(...near.map((z) => Math.abs(z - found.z)));
      if (!near.length) fault("hole", `${found.zone.record.id} ${found.zone.kind} at ${x.toFixed(1)}, ${y.toFixed(1)} in ${t}`);
      else if (off > 0.12) fault("drawn elsewhere", `${found.zone.record.id} ${found.zone.kind} ${off.toFixed(2)} m at ${x.toFixed(1)}, ${y.toFixed(1)}`);
    }
    void look;
  }
}

// Clearings.
for (const zone of plan.zones.filter((z) => z.kind === "road" && z.start > FROM + 0.1).slice(0, 400)) {
  const [x, y] = zone.origin;
  if (x < -2400 || x > 5900 || y < -4900 || y > 7900) continue;
  assert(felled(x, y, zone.start + 0.07, field) >= 0, "Trees stand in " + zone.record.id);
}
assert(felled(-20, 20, 1893, field) < 0, "The campus keeps its trees");
for (const [kind, x, y, , , start, end] of yards) {
  const found = plan.top(x, y, Math.min(end, Math.max(start, FROM)) - (end < start ? 0.01 : 0));
  if (kind < 2 && found && ["road", "walk"].includes(found.zone.kind)) fault("plant in a street", `${x}, ${y}`);
}

// What one eye can see at worst: the squares that a view 90 degrees wide touches, at the
// distances of ground.js. As living.js does, it counts only what stands at the date. The number
// changes only on a day on which something comes or goes, so each of these days is tried. What
// buildings hide is counted too, and so is all of a square that the view only touches.
const whole = performance.now(), days = [...new Set([...made.values()].flatMap((m) => m.lives.flatMap(([life]) => [...new Set(life)])))].sort((a, b) => a - b);
const place = new Map(days.map((day, i) => [day, i]));
// How many triangles there are on each of the days, of things that have `each` triangles.
function standing(things) {
  const count = new Int32Array(days.length);
  for (const [life, each, index, from = 0, to = index ? index.length / 3 : life.length / 2] of things)
    for (let n = from; n < to; n++) {
      const k = 2 * (index ? index[3 * n] : n);
      if (life[k] < life[k + 1]) count[place.get(life[k])] += each, count[place.get(life[k + 1])] -= each;
    }
  for (let i = 1; i < count.length; i++) count[i] += count[i - 1];
  return count;
}
for (const [square, { lives: [faces, near, nearPosts, mid, posts, leaves], index, tops }] of made) {
  const far = [...faces, index, 0, tops], middle = [far, [mid[0], 8], leaves], sides = [...faces, index, tops];
  // The upper end of a post and both ends of a timber are left out farther away than ENDS.
  square.drawn = [[ENDS, [far, mid, leaves, sides, posts, near, nearPosts]], [750, [...middle, sides, [posts[0], 10]]], [1150, middle], [1850, [far]]].map(([reach, things]) => [reach, standing(things)]);
}
let worst = 0, calls = 0, around = 0, on = 0;
const total = new Int32Array(days.length);
for (const eye of all) {
  const seen = all.map((s) => {
    const x = SQUARE * (s.i - eye.i), y = SQUARE * (s.j - eye.j), d = Math.hypot(Math.max(0, Math.abs(x) - SQUARE / 2), Math.max(0, Math.abs(y) - SQUARE / 2));
    const drawn = s.drawn.find(([reach]) => d < reach)?.[1];
    return drawn && { d, turn: Math.atan2(y, x), wide: Math.atan2(SQUARE * 0.71, Math.max(1, Math.hypot(x, y) - SQUARE / 2)), drawn, c: 1 + (d < 1150 ? 3 : 0) + (d < ENDS ? 3 : 0) };
  }).filter(Boolean);
  const most = (some) => {
    total.fill(0);
    for (const { drawn } of some) for (let i = 0; i < total.length; i++) total[i] += drawn[i];
    return total.reduce((best, n, i) => (n > total[best] ? i : best), 0);
  };
  around = Math.max(around, total[most(seen)]);
  for (let k = 0; k < 16; k++) {
    const some = seen.filter((s) => s.d < 1 || Math.abs(((s.turn - (k * Math.PI) / 8 + 5 * Math.PI) % (2 * Math.PI)) - Math.PI) < Math.PI / 4 + s.wide), i = most(some);
    if (total[i] > worst) worst = total[i], on = days[i], calls = some.reduce((sum, s) => sum + (s.drawn[i] ? s.c : 0), 0);
  }
}
console.log(`The view at each square on ${days.length} days in ${Math.round(performance.now() - whole)} ms`);
console.log(`${all.length} squares in ${Math.round(built)} ms, middle ${cost[cost.length >> 1].toFixed(1)} ms, slowest ${cost.at(-1).toFixed(0)} ms`);
console.log(`${sum.faces} faces, ${sum.beams} timbers, ${sum.posts} posts, ${sum.wires} pieces of wire, ${sum.leaves} plants. At most ${Math.round(worst / 1000)} thousand triangles stand in view, in ${calls} calls, in ${on.toFixed(2)}, and ${Math.round(around / 1000)} thousand all around`);
console.log(`Walked ${Math.round(walked / 1000)} km, looked for holes at ${looked} places and off ${ends} edges over the bay`);
for (const [kind, list] of faults) console.log(`${kind}: ${list.length}\n  ${[...new Set(list)].slice(0, +(process.env.SHOW ?? 6)).join("\n  ")}`);
// A round number with some room over what there is, not one measured on a graphics card.
assert(worst < 1e6, `Too much to draw: ${worst} triangles in ${on.toFixed(2)}`);
assert(!["no height", "off a wharf", "cut", "under the land"].some((k) => faults.has(k)));
const share = (kind) => (faults.get(kind)?.length ?? 0) / looked;
assert(share("hole") < 0.004 && share("drawn elsewhere") < 0.03, "Streets and faces do not agree");
assert((faults.get("step")?.length ?? 0) <= walked / 400, "Too many steps in the streets");
assert(SEA === -54.65);

// The later streets have their crossings and the later districts their names.
{
  const { crossings } = await import("../src/later/ground/names.js"), { nearestCorner, region } = await import("../src/placeName.js");
  const way = (name, line, start = 1880, end = Infinity) => ({ record: { kind: "street", name, line }, start, end });
  const met = crossings([way("First Street", [[0, 0], [100, 0]]), way("Oak Avenue", [[50, -50], [50, 50]]), way("Elm Street", [[90, 10], [90, 80]], 1890), way("Far Street", [[90, 40], [200, 40]], 1870, 1885)]);
  assert.deepEqual(met.map((c) => c.name).sort(), ["Elm & First", "Oak & First"]);
  assert.deepEqual(nearestCorner({ x: 88, y: 3 }, 1888, met), { way: "Near", name: "Oak & First" });
  assert.deepEqual(nearestCorner({ x: 88, y: 3 }, 1891, met), { way: "Near", name: "Elm & First" });
  assert.equal(nearestCorner({ x: 12140, y: 1241 }, 1891, met).name, "Pioneer Place");
  assert.equal(region({ x: 500, y: 7500 }, null, 1891), "Ballard");
  assert.equal(region({ x: 760, y: 1640 }, null, 1891), "Lake Union");
}

// The board fence of CK stands along the walk, with its top as measured.
{
  const fences = plan.others.filter((f) => f.record.kind === "board fence"), at = 1884.95;
  for (const { record, start, end } of fences.filter((f) => f.record.id.startsWith("F-second"))) {
    assert(start <= at && at < end, record.id + " stands in CK");
    record.line.forEach(([x, y], i) => {
      const found = plan.top(x, y, at), high = record.level[i] - found?.z;
      assert(found?.zone.kind === "walk" && high > 0.8 && high < 2.4, `${record.id} is ${high} m high at ${y}`);
    });
  }
  const made = new Map([...squares(plan).values()].filter((s) => s.fences.length).map((s) => [s, build(s, plan)]));
  assert(made.size && [...made.values()].every((m) => m.faces.count > 0), "The boards are drawn");
}

// The old ground lies until the square above it stands. It is what one sees and walks on.
{
  const [heights, days] = atOnce(plan.trenches(TRENCH));
  dig(heights, days);
  // No other ground lies over a street, neither the old one nor the bank of a yard: not before a
  // yard is laid out around it, nor before another street follows it.
  if (!sample) {
    const over = [];
    let asked = 0;
    for (const day of [1884.08, 1889.2, 1891]) for (const way of plan.ways) {
      if (way.surface === "path" || !(way.start <= day && day < way.end)) continue;
      for (let s = 2; s < way.length - 1; s += 4) for (const side of [-0.7, 0, 0.7]) {
        const [a, b, u, v] = way.at(s), x = a - v * side * way.half, y = b + u * side * way.half, top = plan.top(x, y, day), old = ground.ground(x, y);
        if (!top?.zone.way || x < TRENCH.x + 3 || y < TRENCH.y + 3 || x > TRENCH.x + TRENCH.wide * TRENCH.cell - 3 || y > TRENCH.y + TRENCH.high * TRENCH.cell - 3) continue;
        asked++;
        if (old !== null && old > top.z + 0.25 && !trenched(x, y, old, DEEP, day)) over.push(`the old ground on ${top.zone.record.id} at ${x.toFixed(0)}, ${y.toFixed(0)} in ${day}`);
        for (const z of plan.index.at(x, y)) if (["yard", "bank"].includes(z.kind) && z.start <= day && day < z.end && holds(z.poly, x, y) && z.z(x, y) > top.z + 0.25 && plan.pieces(z).some((p) => p.start <= day && day < p.end && holds(p.poly, x, y)))
          over.push(`${z.record.id} on ${top.zone.record.id} at ${x.toFixed(0)}, ${y.toFixed(0)} in ${day}`);
      }
    }
    console.log(`Of ${asked} places on streets ${over.length} have other ground above them${over.length ? ", as " + over.slice(0, 4).join("; ") : ""}`);
    assert(asked > 5000 && over.length < asked / 1000, "Ground lies over the streets");
    // Stewart Street was cut in 1883, and the terrace of the Hotel Denny came in 1890.
    assert(trenched(-162.2, 554.4, ground.ground(-162.2, 554.4), DEEP, 1884.08), "The hill of 1878 lies over Stewart Street");
  }
  const at = 1890.5, spots = [];
  for (let k = 0; k < TRENCH.wide * TRENCH.high && spots.length < 200; k += 911) {
    const x = TRENCH.x + ((k % TRENCH.wide) + 0.5) * TRENCH.cell, y = TRENCH.y + (Math.floor(k / TRENCH.wide) + 0.5) * TRENCH.cell, z = town.height(x, y), top = plan.top(x, y, at);
    if (top?.z > SEA && Number.isFinite(z) && trenched(x, y, z, 12, at)) spots.push([x, y, z, top.z]);
  }
  assert(spots.length > 50, `Only ${spots.length} places where a street is cut into old ground`);
  const grows = walk(town, plan, ground, () => at, patched);
  for (const [x, y, old, z] of spots) {
    const i = Math.floor(x / SQUARE), j = Math.floor(y / SQUARE);
    patch(i, j, false);
    assert(!trenched(x, y, old, 12, at) && grows.height(x, y) === old, `The old ground lies at ${x},${y} before the street`);
    patch(i, j, true);
    assert(trenched(x, y, old, 12, at) && grows.height(x, y) === z, `The street lies at ${x},${y}`);
  }
  assert.equal(PATCH.size, SQUARE);
  patch(99, 99, false);
  assert(patched(99.5 * SQUARE, 99.5 * SQUARE), "Far off nothing is cut, and nothing waits");
  patch(0, 0, false);
  lift();
  assert(patched(1, 1));
}
