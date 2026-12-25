// From a record to what a builder needs: the frame, the floor, the masses with their
// heights, and the parts that a record gives in few words.
import { chanceFrom } from "./build.js";
import { mass } from "./mass.js";
import { span } from "../time.js";

export const KINDS = "dwelling tenement boarding hotel store block warehouse shed stable barn mill factory church school public hospital depot power carbarn tank boathouse outhouse".split(" ");
export const ROOFS = "gable hip flat mansard lean cross pyramid monitor sawtooth barrel cone".split(" ");
export const WALLS = "frame brick stone iron log".split(" ");
export const STYLES = "romanesque italianate plain castiron".split(" ");
export const SIDES = ["front", "right", "back", "left"];

// Heights of the ground floor and of the others, metres.
const HIGH = {
  dwelling: [3.05, 2.85], tenement: [3.05, 2.9], boarding: [3.2, 2.95], hotel: [3.9, 3.2], store: [3.8, 3.1],
  block: [4.7, 3.85], warehouse: [4.2, 3.7], shed: [2.5, 2.4], stable: [3.3, 2.7], barn: [3.6, 2.9],
  mill: [4.6, 3.8], factory: [4.2, 3.7], church: [5.4, 3], school: [4.1, 3.9], public: [4.2, 3.9],
  hospital: [3.7, 3.5], depot: [4.3, 3.4], power: [6.2, 4.2], carbarn: [5.2, 4], tank: [4.4, 4], boathouse: [2.8, 2.6], outhouse: [2.05, 2],
};

const cached = new WeakMap();
// Middle, size and bearing of a building. An outline gives them when they are left out.
export function frame(r) {
  let q = cached.get(r);
  if (q) return q;
  let { at, size, turn = 0 } = r, ring = null;
  if (r.outline) {
    const p = [];
    for (let i = 0; i < r.outline.length; i += 2) p.push([r.outline[i], r.outline[i + 1]]);
    if (!at || !size) {
      // The first edge is the front.
      const a = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), c = Math.cos(a), s = Math.sin(a);
      const u = p.map(([x, y]) => x * c + y * s), v = p.map(([x, y]) => y * c - x * s);
      const [l, h, f, b] = [Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v)];
      const [m, n] = [(l + h) / 2, (f + b) / 2];
      at = [m * c - n * s, m * s + n * c];
      size = [h - l, b - f];
      turn = (a * 180) / Math.PI;
    }
    const t = (turn * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    ring = p.map(([x, y]) => [(x - at[0]) * c + (y - at[1]) * s, (y - at[1]) * c - (x - at[0]) * s]);
    // Four corners that are nearly those of the block say nothing new.
    const near = ([u, v]) => Math.abs(Math.abs(u) - size[0] / 2) < 0.6 && Math.abs(Math.abs(v) - size[1] / 2) < 0.6;
    if (ring.length === 4 && ring.every(near)) ring = null;
  }
  const t = (turn * Math.PI) / 180;
  q = { x: at[0], y: at[1], w: size[0], d: size[1], turn: t, c: Math.cos(t), s: Math.sin(t), ring };
  cached.set(r, q);
  return q;
}
export const lifeOf = (r) => span(r);
// The name of a building, or what it was.
const words = { block: "business block", public: "public building", power: "power house", carbarn: "car barn", outhouse: "privy", boathouse: "boat house", boarding: "boarding house" };
export const called = (r) => r.name || (words[r.kind] ?? r.kind).replace(/^./, (c) => c.toUpperCase());
// Whether that says more than what it was.
export const named = (r) => !!r.name && !/^(Dwelling|Cottage|Tenement|Shed|Stable|Shop|Store|Outbuilding|Building|House)\b/.test(r.name);

// Rectangles [u, v, w, d] and polygons that a building stands on.
export function footprint(r) {
  const q = frame(r), parts = [];
  if (q.ring) parts.push({ ring: q.ring });
  else if (r.kind === "tank" || r.roof === "cone") parts.push({ round: Math.min(q.w, q.d) / 2 });
  else parts.push({ rect: [0, 0, q.w, q.d] });
  for (const w of r.wings ?? []) parts.push({ rect: w.slice(0, 4) });
  return parts;
}

// The ground floor: near the highest ground under the house, but never far above its door.
export function floorOf(r, height) {
  if (Number.isFinite(r.floor)) return r.floor;
  const q = frame(r), place = (u, v) => height(q.x + u * q.c - v * q.s, q.y + u * q.s + v * q.c);
  const w = q.w / 2, d = q.d / 2, all = [], front = [];
  for (const [u, v] of [[-w, -d], [0, -d], [w, -d], [-w, 0], [0, 0], [w, 0], [-w, d], [0, d], [w, d]]) {
    const z = place(u, v);
    if (!Number.isFinite(z)) continue;
    all.push(z);
    if (v !== -d) continue;
    const step = place(u, v - 0.8);
    front.push(Number.isFinite(step) ? step : z);
  }
  if (r.piles) return Math.max(-51.35, ...all.map((z) => z + 0.4));
  if (!all.length) return -51.35;
  const top = Math.max(...all), door = front.length ? Math.max(...front) : top;
  const level = ["store", "block", "warehouse", "carbarn", "depot", "hotel"].includes(r.kind) || r.shop;
  const low = ["shed", "stable", "barn", "outhouse", "boathouse"].includes(r.kind);
  if (level) return door + 0.16;
  if (low) return Math.min(top + 0.12, door + 0.7);
  return Math.max(door + 0.45, Math.min(top + 0.35, door + (r.basement ? 2.6 : 1.9)));
}

// Ordinary houses of one size side by side were put up by one hand, and look alike.
export function twins(records) {
  const cells = new Map(), key = (x, y) => Math.floor(x / 16) * 100003 + Math.floor(y / 16);
  for (const r of records) {
    if (r.kind !== "dwelling" && r.kind !== "store") continue;
    const q = frame(r), k = key(q.x, q.y);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(r);
  }
  const seed = new Map();
  const find = (r) => {
    while (seed.has(r)) r = seed.get(r);
    return r;
  };
  for (const list of cells.values())
    for (const r of list) {
      const q = frame(r);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++)
          for (const o of cells.get(key(q.x + 16 * i, q.y + 16 * j)) ?? []) {
            if (o === r || o.kind !== r.kind || (o.storeys ?? 0) !== (r.storeys ?? 0) || (o.roof ?? "") !== (r.roof ?? "")) continue;
            const p = frame(o), dx = p.x - q.x, dy = p.y - q.y;
            if (dx * dx + dy * dy > 210 || Math.abs(p.w - q.w) > 0.45 || Math.abs(p.d - q.d) > 0.7) continue;
            if (Math.abs(dx * -q.s + dy * q.c) > 1.6 || Math.cos(p.turn - q.turn) < 0.95) continue;
            const [a, b] = [find(r), find(o)];
            if (a !== b) a.id < b.id ? seed.set(b, a) : seed.set(a, b);
          }
    }
  return (r) => find(r).id;
}

// Everything that a record leaves open, in one place.
export function plan(r, seed = r.id) {
  const q = frame(r), rand = chanceFrom(seed + "/plan"), kind = r.kind ?? "dwelling";
  const [first, each] = HIGH[kind] ?? HIGH.dwelling;
  const storeys = Math.max(1, r.storeys ?? DEFAULT[kind] ?? 1), whole = Math.max(1, Math.floor(storeys + 0.01)), half = storeys - whole > 0.2;
  const span = Math.min(q.w, q.d);
  // A big building has higher rooms.
  const big = ["dwelling", "shed"].includes(kind) ? Math.min(1.12, 0.94 + span / 90) : 1;
  const low = Math.max(first * big, 0), high = r.wall ?? low + (whole - 1) * each * big + (half ? 0.85 : 0);
  const roofs = { block: "flat", hotel: "flat", store: "gable", power: "monitor", tank: "cone", depot: "hip", public: "hip", hospital: "hip", school: "hip", carbarn: "gable" };
  let roof = r.roof ?? roofs[kind] ?? "gable";
  if (kind === "dwelling" && !r.roof && whole >= 2 && rand() < 0.3) roof = "hip";
  const steep = { dwelling: 0.46, tenement: 0.34, boarding: 0.36, church: 0.62, store: 0.36, school: 0.42, shed: 0.3, outhouse: 0.35, warehouse: 0.28, mill: 0.28, factory: 0.28, carbarn: 0.24, hotel: 0.3 }[kind] ?? 0.36;
  const rises = {
    gable: Math.min(7.5, span * steep), hip: Math.min(5.5, span * Math.min(0.36, steep)), cross: Math.min(6, span * steep), pyramid: span * 0.42, mansard: 3,
    lean: Math.min(1.8, q.d * 0.22), monitor: span * 0.2, sawtooth: 2.4, barrel: span * 0.22, cone: span * 0.36, flat: 0,
  };
  // The ridge of a half storey has to leave room to stand.
  const rise = r.rise ?? (half && roof === "gable" ? Math.max(rises.gable, 2.4) : rises[roof]);
  const main = { at: [0, 0], size: [q.w, q.d], high, storeys: whole, first: low, roof, rise, ridge: r.ridge, half, clip: roof === "gable" && r.clip ? Math.min(r.clip, rise * 0.8) : undefined };
  const wings = (r.wings ?? []).map(([u, v, w, d, n = 1, shape, ridge, wall, over], i) => {
    const s = Math.max(1, Math.floor((n || 1) + 0.01)), up = n - s > 0.2, small = Math.min(w, d);
    // The side on which it touches the main block.
    const gaps = { back: -q.d / 2 - (v + d / 2), front: v - d / 2 - q.d / 2, right: -q.w / 2 - (u + w / 2), left: u - w / 2 - q.w / 2 };
    const up1 = Object.entries(gaps).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))[0][0];
    const deep = up1 === "back" || up1 === "front" ? d : w;
    const kindOf = shape || (roof === "flat" && s >= whole - 1 ? "flat" : s < whole && (deep < 3.6 || s === 1 && deep < 4.6 && deep < 1.1 * (up1 === "back" || up1 === "front" ? w : d)) ? "lean" : roof === "hip" && s === whole ? "hip" : roof === "flat" ? "flat" : "gable");
    let h = Math.min(low + (s - 1) * each * big + (up ? 0.8 : 0), s < whole ? high - 0.5 : high) - (kindOf === "lean" ? 0.55 : s < whole ? 0.12 : 0) + (up && s === whole ? 0 : 0);
    if (s === whole && !up && half) h = Math.max(h, high - 0.85);
    h = wall ?? h;
    const riseOf = kindOf === "lean" ? Math.min(deep * 0.3, s < whole ? high - h - 0.15 : 1.2) : kindOf === "flat" ? 0 : Math.min(rise || 3, small * (kindOf === "hip" ? Math.min(0.36, steep) : steep));
    return { at: [u, v], size: [w, d], high: h, storeys: s, first: Math.min(low, h), roof: kindOf, ridge: ridge ?? (d >= w ? "in" : "across"), rise: Math.max(0.05, over ?? riseOf), up: up1, half: up, wing: i + 1 };
  });
  return { r, q, kind, rand, storeys, whole, half, low, each: each * big, high, roof, rise, main, wings, seed, party: new Set(r.party ?? []), shop: new Set(r.shop ?? []) };
}
const DEFAULT = { dwelling: 1.5, tenement: 2, boarding: 2, hotel: 3, store: 1, block: 3, warehouse: 1, school: 2, public: 2, hospital: 3, factory: 2, mill: 1 };

export const masses = (p, style) => [p.main, ...p.wings].map((m) => mass({ ...style, ...m }));
// Which way a side of a wing or a block looks when the porch of a record touches it.
export function openSides([u, v, w, d], blocks) {
  const l = u - w / 2, r = u + w / 2, f = v - d / 2, b = v + d / 2, open = {};
  const meets = (side) => {
    const e = 0.45, n = 5;
    let hit = 0;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const [x, y] = { front: [l + w * t, f - e], back: [l + w * t, b + e], left: [l - e, f + d * t], right: [r + e, f + d * t] }[side];
      if (blocks.some((m) => x > m.l - 0.02 && x < m.r + 0.02 && y > m.f - 0.02 && y < m.b + 0.02)) hit++;
    }
    return hit > n / 2;
  };
  for (const s of SIDES) open[s] = !meets(s);
  return open;
}
