// Packs data/later/ground and what the later buildings do to the land around them.
// build.mjs and check-ground.mjs call it, never the page.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { FIELD } from "../../clearing.js";
import { FIRST, span } from "../../time.js";
import { railway } from "../../rails/topology.js";
import { FROM, grid as squares } from "./plan.js";
import { YARD } from "./pack.js";

const CLEARED = 45; // metres around a building or a street
const SHOPS = new Set(["store", "block", "hotel", "warehouse", "factory"]);
const HOMES = new Set(["dwelling", "tenement", "boarding"]);
// The numbers that pack.js explains.
export const RECORDED = { pickets: 4, boards: 5, rails: 6, "low boards": 7, "low pickets": 8, hedge: 9 };
export const PLANTS = { tree: 10, shrub: 11, fir: 12, snag: 13, stump: 14, street: 15, stone: 16, mast: 17, grass: 20, fern: 21, bramble: 22, weeds: 23 };
const { floor, ceil, max, min, hypot, round, abs, cos, sin, PI } = Math;

export function read(folder) {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).filter((f) => f.endsWith(".json")).sort().flatMap((f) => {
    const data = JSON.parse(readFileSync(folder + "/" + f, "utf8"));
    const rows = Array.isArray(data) ? data : data.records ?? Object.entries(data).map(([id, r]) => ({ id, ...r }));
    // Tables beside the records have no kind.
    return rows.filter((r) => r?.kind && !r.x);
  });
}

// The rectangle of a building: middle, half sides and the direction of its front.
function plot(r) {
  if (r.outline) {
    const xs = r.outline.filter((_, i) => i % 2 === 0), ys = r.outline.filter((_, i) => i % 2);
    const [l, b, e, t] = [min(...xs), min(...ys), max(...xs), max(...ys)];
    return { x: (l + e) / 2, y: (b + t) / 2, w: (e - l) / 2, d: (t - b) / 2, c: 1, s: 0 };
  }
  if (!r.at || !r.size) return null;
  const a = ((r.turn ?? 0) * PI) / 180;
  return { x: r.at[0], y: r.at[1], w: r.size[0] / 2, d: r.size[1] / 2, c: cos(a), s: sin(a) };
}
// The baked town, whose trees have been placed one by one.
const inTown = (x, y) => x > -385 && x < 160 && y > -944 && y < 700;
const chance = (a, b, c = 0) => {
  const s = sin(a * 91.7 + b * 217.3 + c * 53.1) * 24634.6345;
  return s - floor(s);
};
function reach(x, y, [a, b], [c, d]) {
  const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
  return hypot(x - a - t * u, y - b - t * v);
}

// What a record of the kind "wild" strews over its outline: in `per` for each sort how many stand on
// 100 square metres, and from what height to what. They stand in clumps, and none of them is a
// plant that a picture shows.
export function strewn({ outline, per }) {
  const xs = outline.filter((_, i) => i % 2 === 0), ys = outline.filter((_, i) => i % 2), all = [];
  const [l, b, r, t] = [min(...xs), min(...ys), max(...xs), max(...ys)];
  for (const [sort, [many, from, to]] of Object.entries(per)) {
    const kind = PLANTS[sort], n = round(((r - l) * (t - b) * many) / 100), luck = (i, k) => chance(l + i * 0.7131, b + kind * 3.17, k);
    let middle;
    for (let i = 0; i < n; i++) {
      if (i % 7 === 0) middle = [l + (r - l) * luck(i, 1), b + (t - b) * luck(i, 2)];
      const turn = 2 * PI * luck(i, 3), far = 3.4 * luck(i, 4), x = middle[0] + cos(turn) * far, y = middle[1] + sin(turn) * far;
      if (within(outline, x, y)) all.push([kind, x, y, from + (to - from) * luck(i, 5) ** 1.5]);
    }
  }
  return all;
}

// The year of the last photograph among the sources of a record that falls in its life.
export function shown({ sources = [] }, [start, end], dates) {
  const days = sources.flatMap((s) => /^photographs?\b/.test(s) ? s.match(/\b[A-Z]{1,2}\b/g) ?? [] : []).map((letter) => dates[letter]?.best).filter((day) => day >= start && day <= end);
  return days.length ? max(...days) : null;
}

export function bake(records, buildings, dates = {}) {
  const { wide, high, cell, first, steps } = FIELD, n = wide * high, cleared = new Uint8Array(n).fill(255), roads = new Uint8Array(n).fill(255);
  const code = (year) => max(0, min(254, floor((year - first) * steps)));
  // A record at work before May 1878 is part of the land that the walk has already.
  const put = (map, l, b, r, t, when, near) => {
    for (let j = max(0, floor((b - FIELD.y) / cell)); j <= min(high - 1, floor((t - FIELD.y) / cell)); j++)
      for (let i = max(0, floor((l - FIELD.x) / cell)); i <= min(wide - 1, floor((r - FIELD.x) / cell)); i++) {
        const k = j * wide + i;
        if (map[k] > when && near(FIELD.x + (i + 0.5) * cell, FIELD.y + (j + 0.5) * cell)) map[k] = when;
      }
  };
  const line = (map, points, room, when, where = () => true) => points.slice(1).forEach((q, i) => {
    const p = points[i];
    put(map, min(p[0], q[0]) - room, min(p[1], q[1]) - room, max(p[0], q[0]) + room, max(p[1], q[1]) + room, when, (x, y) => where(x, y) && reach(x, y, p, q) < room);
  });
  const lots = [];
  for (const b of buildings) {
    const lot = plot(b), [start, end] = span(b);
    if (!lot) continue;
    lots.push(Object.assign(lot, { record: b, start, end }));
    if (start <= FROM) continue;
    const r = hypot(lot.w, lot.d) * 0.7 + (inTown(lot.x, lot.y) ? 3 : CLEARED);
    put(cleared, lot.x - r, lot.y - r, lot.x + r, lot.y + r, code(start), (x, y) => hypot(x - lot.x, y - lot.y) < r);
  }
  const streets = [];
  for (const r of records) {
    const [start, end] = span(r);
    if (r.kind === "cleared" && r.outline) {
      if (start <= FROM) continue;
      const ring = r.outline, xs = ring.filter((_, i) => i % 2 === 0), ys = ring.filter((_, i) => i % 2);
      put(cleared, min(...xs), min(...ys), max(...xs), max(...ys), code(start), (x, y) => (r.felled || !inTown(x, y)) && within(ring, x, y));
    } else if (r.spots || r.felled) {
      // The trees of 1878 stand on the old ground. Where a yard cuts deep they go.
      const ring = r.outline, xs = ring.filter((_, i) => i % 2 === 0), ys = ring.filter((_, i) => i % 2);
      put(cleared, min(...xs), min(...ys), max(...xs), max(...ys), code(start), (x, y) => within(ring, x, y));
    } else if (r.line && ["street", "rail"].includes(r.kind)) {
      if (r.kind === "street") streets.push({ r, start, end });
      if (start <= FROM) continue;
      const light = r.surface === "path" ? 12 : r.kind === "rail" ? 18 : CLEARED;
      const old = (x, y) => inTown(x, y);
      // Between the streets of 1878 the trees stand in yards, and only the roadway takes them.
      line(cleared, r.line, light + (r.width ?? 4) / 2, code(start), (x, y) => !old(x, y));
      line(cleared, r.line, (r.width ?? 4) / 2 + 1, code(start), old);
      // A track is narrower than a cell and shows from near only.
      if (r.surface !== "path") line(roads, r.line, max(5.1, (r.width ?? 4) / 2), code(start));
    }
  }

  // The graves lay on open ground long before the flat around them was logged. No stumps come
  // there, and its few trees stay.
  for (const { used, outline } of records) if (used) {
    const xs = used.filter((_, i) => i % 2 === 0), ys = used.filter((_, i) => i % 2);
    for (let j = floor((min(...ys) - FIELD.y) / cell); j <= (max(...ys) - FIELD.y) / cell; j++)
      for (let i = floor((min(...xs) - FIELD.x) / cell); i <= (max(...xs) - FIELD.x) / cell; i++) {
        // Not in the streets, which were cut through later.
        const x = FIELD.x + (i + 0.5) * cell, y = FIELD.y + (j + 0.5) * cell;
        if (within(used, x, y) && within(outline, x, y)) cleared[j * wide + i] = 255;
      }
  }

  // Streets with shops on them: from, to and the day of the third shop, in stretches of 80 m.
  const grid = new Map(), key = (x, y) => floor(x / 30) + "," + floor(y / 30);
  for (const lot of lots) {
    const r = hypot(lot.w, lot.d) + 3;
    for (let i = floor((lot.x - r) / 30); i <= floor((lot.x + r) / 30); i++)
      for (let j = floor((lot.y - r) / 30); j <= floor((lot.y + r) / 30); j++) (grid.get(i + "," + j) ?? grid.set(i + "," + j, []).get(i + "," + j)).push(lot);
  }
  for (const { r, start, end } of streets) {
    if (r.trade !== undefined || r.surface === "path") continue;
    const shops = [];
    let length = 0;
    r.line.slice(1).forEach((q, i) => {
      const p = r.line[i], l = hypot(q[0] - p[0], q[1] - p[1]);
      length += l;
      for (let s = 0; s <= l; s += 10) {
        const here = floor((length - l + s) / 80), x = p[0] + ((q[0] - p[0]) * s) / l, y = p[1] + ((q[1] - p[1]) * s) / l;
        for (const di of [-1, 0, 1]) for (const dj of [-1, 0, 1])
          for (const lot of grid.get(key(x + di * 30, y + dj * 30)) ?? [])
            if (SHOPS.has(lot.record.kind) && lot.end > start && lot.start < end && hypot(lot.x - x, lot.y - y) < (r.width ?? 10) / 2 + hypot(lot.w, lot.d)) (shops[here] ??= new Map()).set(lot, max(lot.start, start, FIRST));
      }
    });
    const trade = [];
    shops.forEach((found, k) => {
      const day = [...found.values()].sort((a, b) => a - b)[2];
      if (day !== undefined) trade.push([80 * k, 80 * (k + 1), round(day * 100) / 100]);
    });
    if (trade.length) r.trade = trade;
  }

  // Trees, shrubs and fences of the yards. Not in a street, not in a house of any year.
  const paths = new Map();
  for (const { r } of streets) r.line.slice(1).forEach((q, i) => {
    const p = r.line[i], w = (r.width ?? 10) / 2;
    for (let a = floor((min(p[0], q[0]) - w - 2) / 30); a <= floor((max(p[0], q[0]) + w + 2) / 30); a++)
      for (let b = floor((min(p[1], q[1]) - w - 2) / 30); b <= floor((max(p[1], q[1]) + w + 2) / 30); b++) {
        const k = a + "," + b;
        if (!paths.has(k)) paths.set(k, []);
        paths.get(k).push([p, q, w]);
      }
  });
  // When the first train comes by here, of those that run in these years. Cars need 1.7 m to each side.
  const rails = records.filter((r) => r.kind === "rail" && railway(r)).flatMap((r) => r.line.slice(1).map((q, i) => [r.line[i], q, ...span(r)]));
  const nearRails = squares(30);
  for (const rail of rails) { const [[a, b], [c, d]] = rail; nearRails.add(rail, [min(a, c) - 5, min(b, d) - 5, max(a, c) + 5, max(b, d) + 5]); }
  const train = (x, y, room, start, end) => min(Infinity, ...nearRails.at(x, y).filter(([p, q, from, to]) => from < end && to > start && reach(x, y, p, q) < 1.7 + room).map((rail) => rail[2]));
  const free = (x, y, room, start, end) => train(x, y, 1.2 + room, start, end) === Infinity && !(paths.get(key(x, y)) ?? []).some(([p, q, w]) => reach(x, y, p, q) < w + room) &&
    !(grid.get(key(x, y)) ?? []).some((o) => o.start < end && o.end > start && abs((x - o.x) * o.c + (y - o.y) * o.s) < o.w + room + 0.6 && abs((y - o.y) * o.c - (x - o.x) * o.s) < o.d + room + 1.6);
  const yards = [];
  // Fences and plants that a photograph shows. They stay out of the plan of streets.
  for (const r of records) {
    if (r.kind !== "fence" && r.kind !== "plants") continue;
    const [start, end] = span(r);
    if (r.kind === "fence") r.line.slice(1).forEach((q, i) => yards.push([RECORDED[r.style], ...r.line[i], ...q, start, end]));
    // What grew on the way of a railway was cut when the track was laid.
    else for (const [x, y, tall, wide = 0] of r.at) {
      const last = min(end, train(x, y, wide ? wide / 2 + 0.3 : r.sort === "stump" ? 0.5 : 0.5 * tall, start, end));
      if (last > start) yards.push([PLANTS[r.sort], x, y, tall, wide, start, last, shown(r, [start, last], dates)]);
    }
  }
  // Those of open ground leave room for the houses and the paths of their time.
  for (const r of records) if (r.kind === "wild") {
    const [start, end] = span(r);
    for (const [kind, x, y, tall] of strewn(r)) if (free(x, y, -0.2, start, end)) yards.push([kind, x, y, tall, 0, start, end, shown(r, [start, end], dates)]);
  }
  // Trees and shrubs that one shows, [x, y, height] each.
  for (const r of records) if (r.kind === "growth") {
    const [start, end] = span(r);
    for (const [x, y, high] of r.plants) yards.push([+(r.style !== "tree"), x, y, high, 0, start, end]);
  }
  // Where a photograph shows what grew, no rule adds to it, but for houses built after its end.
  const known = records.filter((r) => r.kind === "bare").map((r) => [r.outline, span(r)[1]]), quarter = (v) => round(v * 4) / 4, clearOf = (first) => (x, y) => !known.some(([ring, last]) => first < last && within(ring, quarter(x), quarter(y)));
  for (const { x, y, w, d, c, s, record, start, end } of lots) {
    if (/^(squatter|kikisoblu-)/.test(record.model)) continue; // bare earth
    const open = clearOf(start);
    if (!HOMES.has(record.kind) || record.piles || start <= FROM || !open(x, y)) continue;
    const at = (u, v) => [x + u * c - v * s, y + u * s + v * c], luck = (k) => chance(x, y, k);
    // Two or three things that grow, most of them behind the house.
    for (let k = 0; k < 4; k++) {
      if (luck(k) > [0.6, 0.45, 0.5, 0.3][k]) continue;
      const back = k !== 1, u = (luck(k + 10) - 0.5) * 2 * (w + 3), v = back ? d + 3 + 7 * luck(k + 20) : -d - 2.6 - luck(k + 20);
      const p = at(back && luck(k + 30) > 0.6 ? (u > 0 ? w + 2.6 : -w - 2.6) : u, back && luck(k + 30) > 0.6 ? (luck(k + 40) - 0.3) * d : v), tree = k < 1 || k === 3;
      if (open(...p) && free(...p, tree ? 0.9 : 0.2, start, end)) yards.push([+!tree, ...p, tree ? 3.2 + 3.6 * luck(k + 50) : 0.8 + 0.9 * luck(k + 50), 0, start + 0.1, end]);
    }
    // A fence before the garden with a gap for the gate, and down the sides.
    if (luck(60) > 0.5) continue;
    const front = -d - 2.4, side = w + 1.5, back = d + 6 + 4 * luck(61), kind = luck(62) < 0.72 ? 2 : 3;
    const runs = [[2, -side, front, -0.6, front], [2, 0.6, front, side, front]];
    if (luck(63) < 0.7) runs.push([kind, -side, front, -side, back]);
    if (luck(64) < 0.6) runs.push([kind, side, front, side, back]);
    if (luck(65) < 0.5) runs.push([3, -side, back, side, back]);
    for (const [k, a, b, e, f] of runs) {
      const p = at(a, b), q = at(e, f), m = max(2, ceil(hypot(e - a, f - b) / 1.2));
      let clear = open(...p) && open(...q);
      for (let i = 0; i <= m && clear; i++) clear = free(p[0] + ((q[0] - p[0]) * i) / m, p[1] + ((q[1] - p[1]) * i) / m, -0.35, start, end);
      if (clear) yards.push([k, ...p, ...q, start + 0.05, end]);
    }
  }

  const keep = "id kind name line width surface bare unpaved paved walks crossings level bank lots spots worn green above gravel fade walled step outline piles stairs trestle rail gauge apart built gone start end trade height high foot board gap arms ledge base band timber thick posts paint wires unwired current open bents braced wide third house at radius".split(" ");
  const short = (v) => (typeof v === "number" ? round(v * 100) / 100 : Array.isArray(v) ? v.map(short) : v);
  const slim = records.filter((r) => !["cleared", "fence", "growth", "plants", "bare", "wild"].includes(r.kind)).map((r) => Object.fromEntries(keep.filter((k) => r[k] != null).map((k) => [k, ["built", "gone", "start", "end"].includes(k) ? r[k] : short(r[k])])));
  const tail = Buffer.alloc(yards.length * YARD), whole = (v) => max(-32768, min(32767, round(v)));
  yards.forEach(([kind, x, y, a, b, start, end, seen], i) => {
    const o = i * YARD;
    tail.writeUInt8(kind, o), tail.writeUInt8(seen ? floor((seen - FIRST) * 4) : 0, o + 1);
    tail.writeInt16LE(whole(x * 4), o + 2), tail.writeInt16LE(whole(y * 4), o + 4);
    tail.writeInt16LE(whole(kind < 2 || kind > 9 ? a * 100 : a * 4), o + 6), tail.writeInt16LE(whole(kind === 13 || kind === 14 ? b * 100 : b * 4), o + 8);
    tail.writeUInt16LE(max(0, min(65534, round((start - FIRST) * 200))), o + 10);
    tail.writeUInt16LE(end === Infinity ? 65535 : max(0, min(65534, round((end - FIRST) * 200))), o + 12);
  });
  return Buffer.concat([Buffer.from(JSON.stringify({ records: slim, yards: yards.length }) + "\n"), cleared, roads, tail]);
}

function within(ring, x, y) {
  let odd = false;
  for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
    const a = ring[i], b = ring[i + 1], c = ring[j], d = ring[j + 1];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
}

// GROUND=sample takes the made-up ground of sample.json, GROUND=mixed only the kinds of it
// that nobody has surveyed. Both are for trying things out and never for a release.
export function pack(root = ".", how = process.env.GROUND) {
  let records = how === "sample" ? [] : read(root + "/data/later/ground");
  if (how) {
    const known = new Set(records.map((r) => r.kind + (r.kind === "rail" && ["cable", "electric"].includes(r.gauge) ? " in the street" : "")));
    records = records.concat(JSON.parse(readFileSync(new URL("./sample.json", import.meta.url), "utf8")).filter((r) => r.id !== "sa-railroad" || how === "sample")
      .filter((r) => !known.has(r.kind + (["cable", "electric"].includes(r.gauge) ? " in the street" : ""))));
  }
  const dates = JSON.parse(readFileSync(root + "/data/chronology/cameras.json", "utf8"));
  return gzipSync(bake(records, read(root + "/data/later/records"), dates), { level: 9 });
}
