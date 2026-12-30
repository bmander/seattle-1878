// The tracks after 1878 as a network, without a screen: that what belongs to one road hangs together at
// every date from 1879.9 on, and that a train could run on it. It asks src/rails/topology.js how the
// tracks lie to one another, and the rest is plain geometry.
//   node test/check-railways.mjs [word of a check] [-v]
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { arcs, endOf, fits, joined, lying, nearest, pieces } from "../src/rails/topology.js";
import { alive, FIRE, span } from "../src/time.js";
import { check, finish, log } from "./kit/check.mjs";

const read = (path) => JSON.parse(readFileSync(new URL("../" + path, import.meta.url)));
const records = read("data/later/ground/railways.json"), { fleet } = read("data/later/fleet.json");
const FROM = 1879.9, TO = 1903.99, AGAIN = 1889.6; // when the first tracks lay again after the fire
const { abs, hypot, max, min, PI } = Math, degrees = (a) => (a * 180) / PI;

// What may stand alone, and why. Everything else of one gauge is one piece.
const ALONE = {
  VY0102: "two rails in the cut of Third Avenue in a photograph of 1903, for the wagons that carried the earth away",
  "T-horn-1884-n": "the map of 1884 has this end of the Ram's Horn by itself, and the ground between is still a blacksmith's",
};
// Steeper than an engine likes, but known or measured.
const STEEP = {
  "T-coal-n-1888": "the way up to the coal bunkers", "T-coal-s-1888": "the way up to the coal bunkers", "T-coal-incline": "the way down from the coal bunkers",
  "T-bay-view-siding": "its height is measured in a photograph", "T-np-hill-2": "its height at the brewery is measured in a photograph", VY0102: "for wagons in the cut",
};
const BEND = 5.2, SHARPEST = { narrow: 30, standard: 45 }, GRADE = 0.045, APART = { narrow: 3.3, standard: 3.9 };

const rails = records.filter((r) => r.kind === "rail"), tables = records.filter((r) => r.kind === "turntable");
const points = (r) => r.line.map(([x, y], i) => [x, y, (Array.isArray(r.level) ? r.level[i] : r.level) ?? NaN]);
const tracks = new Map(rails.map((r) => [r.id, { id: r.id, name: r.name, gauge: r.gauge, third: r.third, points: points(r), far: arcs(points(r)), rec: r }]));
const changes = [...new Set([FROM, ...[...rails, ...tables].flatMap(span).filter((d) => d > FROM && d < TO), TO])].sort((a, b) => a - b);
const dates = changes.slice(1).map((d, i) => (changes[i] + d) / 2);
const at = dates.map((date) => {
  const now = lying(records, date), list = now.filter((r) => r.kind === "rail").map((r) => tracks.get(r.id)), discs = now.filter((r) => r.kind === "turntable").map((r) => ({ ...r, r: r.radius }));
  return { date, list, discs, net: joined(list, discs) };
});
const say = (faults) => assert.equal([...new Set(faults)].join("\n"), "");
const along = (t, s) => {
  let i = 1;
  while (i < t.far.length - 1 && t.far[i] < s) i++;
  const [a, b] = [t.points[i - 1], t.points[i]], l = t.far[i] - t.far[i - 1], k = max(0, min(1, (s - t.far[i - 1]) / l));
  return { p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
};

await check("records", () => {
  const faults = [], ids = new Set(records.map((r) => r.id));
  if (ids.size < records.length) faults.push("an id is used twice");
  for (const r of records) {
    const [from, to] = span(r);
    if (!r.why || !(r.sources?.length || r.guessed)) faults.push(r.id + " has no reason, or neither a source nor a guess");
    if (!(from < to)) faults.push(r.id + " is gone before it was laid");
    if (r.kind === "rail" && Array.isArray(r.level) && r.level.length !== r.line.length) faults.push(r.id + " has more or fewer heights than points");
    if (r.kind === "turntable" && !(r.at?.length === 2 && r.radius > 5 && Number.isFinite(r.level) && r.gauge)) faults.push(r.id + " lacks its place, radius, level or gauge");
  }
  say(faults);
});

// Each road is one piece between any two changes.
await check("one piece", () => {
  const faults = [];
  for (const { date, list, net } of at) {
    const parts = pieces(list, net).map((part) => part.map((i) => list[i].id)).filter((part) => !part.every((id) => ALONE[id]));
    log(date.toFixed(2), list.length, "tracks,", net.joints.length, "joints,", net.switches.length, "switches,", net.spokes.length, "spokes,", parts.length, "pieces");
    // In the summer of 1889 the burned front parts the Lake Shore road from the one from the south.
    const most = date > FIRE && date < AGAIN ? { narrow: 1, standard: 2 } : { narrow: 1, standard: 1 };
    for (const gauge in most) {
      const those = parts.filter((part) => part.some((id) => tracks.get(id).gauge === gauge && !(gauge === "narrow" && tracks.get(id).third)));
      if (those.length > most[gauge]) faults.push(`${date.toFixed(2)}: the ${gauge} tracks lie in ${those.length} pieces: ${those.slice(1).map((part) => part.slice(0, 5).join(" ")).join(" | ")}`);
    }
  }
  say(faults);
});

// An end that lies at nothing is a bumper. One that nearly reaches a track was meant to.
await check("ends", () => {
  const faults = [];
  for (const { date, list, net } of at) for (const [t, e] of net.loose) {
    const { p, out } = endOf(list[t].points, e);
    for (const other of list) if (other !== list[t] && fits(other, list[t])) {
      const near = nearest(other.points, p, other.far);
      if (near.off < 3 && abs(near.dir[0] * out[0] + near.dir[1] * out[1]) > 0.9 && !(abs(near.z - p[2]) > 1.5)) faults.push(`${date.toFixed(2)}: ${list[t].id} ends ${near.off.toFixed(2)} m beside ${other.id} at ${p.slice(0, 2)}`);
    }
  }
  say(faults);
});

await check("joints and switches", () => {
  const faults = [];
  for (const { date, list, net } of at) {
    const bend = (a, b) => degrees(Math.acos(max(-1, min(1, a[0] * b[0] + a[1] * b[1]))));
    for (const { a, b } of net.joints) {
      const p = endOf(list[a[0]].points, a[1]).out, q = endOf(list[b[0]].points, b[1]).out, turn = 180 - bend(p, q);
      if (turn > BEND) faults.push(`${list[a[0]].id} and ${list[b[0]].id} meet at ${turn.toFixed(1)} degrees`);
    }
    const mains = new Map();
    for (const s of net.switches) {
      const main = list[s.track], { out } = endOf(list[s.branch].points, s.end), near = nearest(main.points, s.point, main.far), turn = bend([-out[0], -out[1]], [near.dir[0] * s.way, near.dir[1] * s.way]);
      if (turn > 8) faults.push(`${list[s.branch].id} leaves ${main.id} at ${turn.toFixed(1)} degrees`);
      (mains.get(s.track) ?? mains.set(s.track, []).get(s.track)).push(s);
    }
    for (const [t, set] of mains) {
      set.sort((a, b) => a.at - b.at || a.way - b.way);
      for (let i = 1; i < set.length; i++) {
        const [a, b] = [set[i - 1], set[i]], room = b.at - a.at, back = a.way < 0 && b.way > 0; // back to back the blades point apart
        if (room < 12 && !back) faults.push(`${date.toFixed(2)}: ${list[a.branch].id} and ${list[b.branch].id} leave ${list[t].id} only ${room.toFixed(1)} m from one another`);
      }
    }
  }
  say(faults);
});

await check("curves", () => {
  const faults = [];
  for (const { id, gauge, points: p, far } of tracks.values()) {
    if (ALONE[id]) continue;
    for (let i = 1; i < p.length - 1; i++) {
      const a = Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]), b = Math.atan2(p[i + 1][1] - p[i][1], p[i + 1][0] - p[i][0]), turn = abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))), long = (far[i + 1] - far[i - 1]) / 2;
      if (degrees(turn) > BEND) faults.push(`${id} has a corner of ${degrees(turn).toFixed(1)} degrees at ${p[i].slice(0, 2)}`);
      // Points are kept to the centimetre, which makes the radius of a short piece uncertain.
      else if (long / max(1e-6, turn - 0.012 / min(far[i + 1] - far[i], far[i] - far[i - 1])) < SHARPEST[gauge] * 0.93) faults.push(`${id} has a radius of ${(long / turn).toFixed(0)} m at ${p[i].slice(0, 2)}`);
    }
  }
  say(faults);
});

await check("grades", () => {
  const faults = [];
  for (const { id, points: p, far } of tracks.values()) if (!STEEP[id]) for (let i = 1; i < p.length; i++) {
    const grade = abs(p[i][2] - p[i - 1][2]) / (far[i] - far[i - 1]);
    if (grade > GRADE) faults.push(`${id} climbs ${(100 * grade).toFixed(1)} % at ${p[i].slice(0, 2)}`);
  }
  for (const { list, net } of at) for (const { a, b } of net.joints) {
    const step = abs(endOf(list[a[0]].points, a[1]).p[2] - endOf(list[b[0]].points, b[1]).p[2]);
    if (step > 0.05) faults.push(`a step of ${step.toFixed(2)} m between ${list[a[0]].id} and ${list[b[0]].id}`);
  }
  say(faults);
});

await check("turntables", () => {
  const faults = [], used = new Set(), housed = new Set();
  for (const { date, list, discs, net } of at) discs.forEach((disc, n) => {
    const spokes = net.spokes.filter((s) => s.table === n), own = new Set(spokes.map((s) => s.track));
    if (spokes.length < 2) faults.push(`${date.toFixed(2)}: ${disc.id} has ${spokes.length} tracks`);
    used.add(disc.id);
    for (const s of spokes) if (list[s.track].rec.house) housed.add(disc.id);
    list.forEach((track, t) => {
      const near = nearest(track.points, disc.at, track.far);
      if (near.off < disc.r + (own.has(t) ? -0.31 : 1.6) && !(abs(near.z - disc.level) > 4)) faults.push(`${date.toFixed(2)}: ${track.id} lies ${near.off.toFixed(1)} m from the middle of ${disc.id}`);
    });
  });
  for (const { id } of tables) {
    if (!used.has(id)) faults.push(id + " lies at no date");
    if (!housed.has(id)) faults.push(id + " has no track into a house");
  }
  say(faults);
});

// Two tracks beside one another have room for the cars on both, but for the first metres from the
// points, and where they cross.
const FORK = 32;
await check("room", () => {
  const faults = new Map(), pairs = new Map();
  const box = (t) => t.box ??= [min(...t.points.map((p) => p[0])), min(...t.points.map((p) => p[1])), max(...t.points.map((p) => p[0])), max(...t.points.map((p) => p[1]))];
  // The stretches of a that lie too near b: the places every three metres, and whether the two cross there.
  function tight(a, b) {
    const found = [], wide = (APART[a.gauge] + APART[b.gauge]) / 2 - 0.05, long = a.far.at(-1), p = box(a), q = box(b);
    if (p[0] > q[2] + 5 || q[0] > p[2] + 5 || p[1] > q[3] + 5 || q[1] > p[3] + 5) return found;
    let run = null;
    for (let s = 0, n = Math.ceil(long / 3); s <= n; s++) {
      const { p: at, dir } = along(a, (s * long) / n), near = nearest(b.points, at, b.far);
      if (near.off >= wide || abs(near.z - at[2]) > 3.5) { run = null; continue; }
      if (!run) found.push(run = { at: [], cross: false });
      run.at.push([at[0], at[1], near.off]);
      if (near.off < 1.6 || abs(dir[0] * near.dir[0] + dir[1] * near.dir[1]) < 0.85) run.cross = true;
    }
    return found.filter((r) => !r.cross);
  }
  for (const { date, list, net } of at) {
    // Where trains part or meet: points, joints and the rims of turntables.
    const forks = [...net.switches.map((s) => s.point), ...net.joints.map(({ a }) => endOf(list[a[0]].points, a[1]).p), ...net.spokes.map((s) => endOf(list[s.track].points, s.end).p)];
    for (const a of list) for (const b of list) if (a !== b && !ALONE[a.id] && !ALONE[b.id]) {
      const key = a.id + " and " + b.id;
      if (!pairs.has(key)) pairs.set(key, tight(a, b));
      for (const { at: places } of pairs.get(key)) for (const [x, y, off] of places) if (off < (faults.get(key)?.off ?? 9) && !forks.some(([u, v]) => hypot(u - x, v - y) < FORK)) faults.set(key, { off, words: `${key} lie ${off.toFixed(2)} m apart at ${x.toFixed(0)}, ${y.toFixed(0)} in ${date.toFixed(1)}` });
    }
  }
  say([...faults.values()].map((f) => f.words));
});

// A track into a house ends in it, and the trains on record stand on their tracks.
await check("houses and trains", () => {
  const faults = [];
  for (const { id, rec, points: p } of tracks.values()) if (rec.house) {
    const loose = at.filter(({ list }) => list.includes(tracks.get(id))).every(({ list, net }) => net.loose.some(([t]) => list[t].id === id));
    if (!loose) faults.push(`${id} runs through ${rec.house}`);
    if (p.length < 2) faults.push(id);
  }
  for (const r of fleet) if (r.rail) {
    const track = tracks.get(r.rail);
    if (!track) { faults.push(`${r.id} stands on ${r.rail}, which is not there`); continue; }
    for (const [x, y] of r.line) if (nearest(track.points, [x, y], track.far).off > 0.2) { faults.push(`${r.id} leaves ${r.rail} at ${x}, ${y}`); break; }
    const [from, to] = span(r), days = dates.filter((d) => d > from && d < to);
    if (days.some((d) => !alive(track.rec, d))) faults.push(`${r.id} stands there when ${r.rail} does not`);
  }
  say(faults);
});

finish(`${rails.length} tracks and ${tables.length} turntables in ${dates.length} periods`);
