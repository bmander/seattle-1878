// The ferries to West Seattle: that they keep their timetable, lie still at their berths, keep clear
// of the ships, the wharves, the shore and each other, and have water under them.
//   node test/check-ferries.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ferry } from "../src/ferries/route.js";
import { model, models } from "../src/later/fleet/models.js";
import { foot, radians } from "../src/later/fleet/place.js";
import { dayOf, FIRE, LAST, span, WALK } from "../src/time.js";
import { SEA, table } from "../src/tide.js";
import { check, finish } from "./kit/check.mjs";
import { world } from "./kit/town.mjs";

const read = (path) => JSON.parse(readFileSync(new URL("../data/later/" + path, import.meta.url)));
const { ferries } = read("ferries.json"), { fleet } = read("fleet.json"), decks = read("ground/waterfront.json").filter((q) => q.outline);
const boats = ferries.map((record) => ({ record, id: record.id, spec: model(record.model).spec, sail: ferry(record), life: span(record) }));
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);
const { abs, atan2, cos, hypot, max, min, PI, sin } = Math;
const bent = (a, b) => abs(atan2(sin(a - b), cos(a - b)));

const inside = ([x, y], ring) => ring.reduce((odd, [a, b], i) => { const [c, d] = ring[(i + 1) % ring.length]; return b > y !== d > y && x < a + ((y - b) / (d - b)) * (c - a) ? !odd : odd; }, false);
// Metres between two outlines, 0 if they meet.
function apart(p, q) {
  if (inside(p[0], q) || inside(q[0], p)) return 0;
  const near = ([x, y], [a, b], [c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2 || 1, k = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / l)); return hypot(a + k * (c - a) - x, b + k * (d - b) - y); };
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  let least = Infinity;
  p.forEach((a, i) => q.forEach((c, j) => {
    const b = p[(i + 1) % p.length], d = q[(j + 1) % q.length];
    if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) least = 0;
    least = min(least, near(a, c, d), near(b, c, d), near(c, a, b), near(d, a, b));
  }));
  return least;
}
// A hull is no box: its bow is a point.
function hull({ spec }, { x, y, yaw }) {
  const wide = spec.beam / 2 + (spec.guard ?? 0), h = spec.long / 2 + (spec.over ?? 0), back = spec.wheel?.stern ? 2 * spec.wheel.r + 1 : 0, two = spec.over ? 0.55 : 0.1;
  const c = cos(yaw), d = sin(yaw);
  return [[-h - back, -wide * (spec.over ? two : 0.9)], [-h * 0.55, -wide], [h * 0.45, -wide], [h, -wide * two], [h, wide * two], [h * 0.45, wide], [-h * 0.55, wide], [-h - back, wide * (spec.over ? two : 0.9)]].map(([s, l]) => [x + s * c - l * d, y + s * d + l * c]);
}
const MIN = 1 / 60;
// The dates on which a boat, or its route, or what lies in its way is another one.
const dates = ({ life: [a, b], record }) => {
  const all = [a, ...record.routes.map((r) => r.until ?? 0), ...[...fleet, ...decks].flatMap((r) => span(r))].filter((t) => t >= a && t < min(b, LAST));
  return [...new Set(all)].map((t) => t + 1e-4).filter((t) => t < min(b, LAST));
};

await check("the records of the ferries", () => {
  assert.equal(new Set(ferries.map((r) => r.id)).size, ferries.length);
  for (const { id, record: r, spec, life: [a, b] } of boats) {
    assert(models.includes(r.model) && spec.floats && spec.look && spec.draft > 0, id + " has no model");
    assert(a >= r.built[0] && a <= r.built[1] && b >= r.gone[0] && b <= r.gone[1] || b >= LAST, id + " lives outside its bounds");
    assert(a < b && !(a <= WALK && WALK < b), id + " has no life, or runs in the walk of 1878");
    assert(r.why && r.guessed && r.sources.length && ["place", "shape", "date"].every((k) => r.evidence[k]), id + " does not say what is known");
    for (const { model: name } of r.landing ?? []) assert(models.includes(name));
  }
  assert(boats.some(({ record }) => record.model === "city-of-seattle" && record.start < FIRE));
});

await check("the timetables", () => {
  for (const { id, sail, record: { timetable: t, routes }, life: [a] } of boats) {
    const year = a + 1e-4, { over, back } = sail.route(year);
    assert.equal(sail.day.length, 2 * t.trips);
    // A boat has come before it leaves, and all is over by the night.
    for (const [i, { hour }] of sail.day.entries()) assert(hour + t.minutes * MIN < (sail.day[i + 1]?.hour ?? 23), id + " leaves before it has come");
    for (const way of routes.length ? sail.routes.flatMap((r) => [r.over, r.back]) : []) {
      assert(abs(way.seconds - t.minutes * 60) < 1, `${id} takes ${way.seconds} s`);
      // Fifteen knots were a good speed for any of them, and the ferry was built for sixteen.
      assert(way.fast > 3 && way.fast < 8.4, `${id} would need ${way.fast} m/s`);
    }
    // It comes to rest where it starts from, and lies as it leaves.
    for (const [p, q] of [[over.at(Infinity), back.at(0)], [back.at(Infinity), over.at(0)]]) {
      assert(hypot(p.x - q.x, p.y - q.y) < 0.2 && bent(p.yaw, q.yaw) < 0.12, `${id} jumps at its berth by ${hypot(p.x - q.x, p.y - q.y).toFixed(2)} m and ${bent(p.yaw, q.yaw).toFixed(2)}`);
      assert(!p.speed && !q.speed);
    }
    // It lies at the same berth at midnight as in the evening, and never jumps or spins.
    let last = null;
    for (let s = 0; s <= 24 * 3600; s += 2) {
      const at = sail.at(year, s / 3600);
      if (last) {
        assert(hypot(at.x - last.x, at.y - last.y) < 18, `${id} jumps at ${s / 3600}`);
        // 3.5 degrees a second would be a tight turn for a small steamer.
        assert(bent(at.yaw, last.yaw) < 0.13, `${id} spins at ${(s / 3600).toFixed(3)}, ${(bent(at.yaw, last.yaw) * 90 / PI).toFixed(1)} degrees a second`);
      }
      last = at;
    }
    assert.equal(sail.at(a - 0.01, 12), null);
  }
  const city = boats.find((b) => b.id === "F-city").sail, leaves = city.day.filter((t) => t.way === "over").map((t) => t.hour);
  assert(leaves.length === 10 && abs(leaves.at(-1) - 19) < 0.01, "the last ferry from Seattle leaves at seven");
});

await check("clear water for the ferries", () => {
  for (const boat of boats) for (const year of dates(boat)) {
    const { over, back } = boat.sail.route(year), here = (r) => { const [a, b] = span(r); return a <= year && year < b; };
    const ships = fleet.filter((r) => here(r) && r.at && !r.lake && model(r.model, r.spec).spec.floats && r.model !== "boats").map((r) => { const { spec } = model(r.model, r.spec); return [r.id, foot(r.at, radians(r.turn), spec.long, spec.beam + 2 * (spec.guard ?? 0))]; });
    const wharves = decks.filter(here).map((d) => [d.id, pairs(d.outline)]);
    for (const way of [over, back]) for (let s = 0; s <= way.seconds; s += 3) {
      const at = way.at(s), ring = hull(boat, at), dead = !at.speed || s > way.seconds - 60 || s < 60;
      const by = (list, room) => { for (const [id, other] of list) if (hypot(other[0][0] - at.x, other[0][1] - at.y) < 400) { const m = apart(ring, other); assert(m > room, `${boat.id} comes within ${m.toFixed(1)} m of ${id} in ${year.toFixed(2)}, ${s} s ${way === over ? "from" : "to"} Seattle, at ${at.x | 0}, ${at.y | 0}`); } };
      by(ships, dead ? 2 : 6);
      by(wharves, 0.25);
    }
  }
});

await check("the ferries and each other", () => {
  let least = Infinity;
  for (const [i, a] of boats.entries()) for (const b of boats.slice(i + 1)) {
    const year = max(a.life[0], b.life[0]) + 1e-4;
    if (year >= min(a.life[1], b.life[1])) continue;
    for (let hour = 5; hour < 22; hour += 5 / 3600) {
      const p = a.sail.at(year, hour), q = b.sail.at(year, hour);
      if (hypot(p.x - q.x, p.y - q.y) > 60) continue;
      const m = apart(hull(a, p), hull(b, q));
      least = min(least, m);
      assert(m > 3.5, `${a.id} comes within ${m.toFixed(1)} m of ${b.id} at ${hour.toFixed(3)}, at ${p.x | 0}, ${p.y | 0}`);
    }
  }
  console.log(`  never nearer to each other than ${least.toFixed(0)} m`);
});

await check("water under the ferries", () => {
  // The lowest water of a year in their time.
  let low = 0;
  for (let day = dayOf(1890); day < dayOf(1891); day += 1) for (const { z } of table(day)) low = min(low, z);
  for (const boat of boats) for (const { over, back } of boat.sail.routes) for (const way of [over, back]) for (let s = 0; s <= way.seconds; s += 4) {
    const at = way.at(s), deep = SEA + low - (world.outland.bed(at.x, at.y) ?? -99);
    assert(deep > boat.spec.draft, `${boat.id} has ${deep.toFixed(1)} m of water at ${at.x | 0}, ${at.y | 0}, ${low.toFixed(1)} m below high tide`);
  }
});
finish("Ferries");
