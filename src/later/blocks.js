// Business: stores with false fronts, blocks of brick, brick hotels and warehouses.
import { corners, grow } from "./build.js";
import { SIDES, masses } from "./plan.js";
import { chimneys, extras, mansardWindows, porchesOf, scheme, wallKind } from "./houses.js";

const SHOPFRONT = ["bottle", "maroon", "cream", "brown", "slate", "olive", "white"];
// The side of the building that an edge of its outline belongs to.
export function sideOf(a, b) {
  const u = b[1] - a[1], v = a[0] - b[0];
  return Math.abs(u) > Math.abs(v) ? (u > 0 ? "right" : "left") : v > 0 ? "back" : "front";
}
export const edgesOf = (path) => path.map((a, i) => {
  const b = path[(i + 1) % path.length];
  return { a, b, i, side: sideOf(a, b), long: Math.hypot(b[0] - a[0], b[1] - a[1]) };
});
// Runs of edges that follow each other, as open paths, or the whole ring.
export function runs(path, wanted) {
  const n = path.length, on = edgesOf(path).map(wanted);
  if (on.every(Boolean)) return [{ path, closed: true }];
  const found = [];
  for (let i = 0; i < n; i++) {
    if (!on[i] || on[(i + n - 1) % n]) continue;
    const line = [path[i]];
    let j = i;
    while (on[j % n]) line.push(path[++j % n]);
    found.push({ path: line, closed: false });
  }
  return found;
}
const named = (r) => r.sign ?? (/\b(Block|Building|Hotel|House|Bank|Hall)$/.test(r.name ?? "") && !/^(Dwelling|Boarding|Lodging)/.test(r.name) ? r.name : null);

// A store of wood whose front rises over the gable behind it.
export function store(kit, p) {
  const { r, q, rand } = p, { paint, trim } = scheme(p, "plain"), front = r.shop ? p.shop : new Set(["front"]);
  if (r.walls === "brick" || r.walls === "stone" || q.ring) return block(kit, p);
  const look = { trim, roof: rand() < 0.15 ? "tinroof/tin" : "roof/shingle", porch: "none", porchStyle: "plain", rails: false, deep: 2.4 };
  const f = (look.facade = kit.facade({ on: wallKind(r), paint, trim, corners: true, window: rand() < 0.5 ? "sash" : "tall", foot: "boards", lit: 0.55, storeys: p.whole, first: p.low }));
  const iron = rand() < 0.5 ? trim : kit.pick(SHOPFRONT);
  p.main.flush = "front";
  const blocks = masses(p, { skin: look.roof, trim, over: 0.22 }), m = blocks[0];
  const tall = m.high + Math.max(0.9, Math.min(3, (m.roof === "gable" && m.ridge === "in" ? m.rise * 0.92 : 1.1)));
  const wide = q.w, n = Math.max(1, Math.round(wide / 2.6));
  kit.body(blocks, { dress: (s) => {
    if (s.mass === m && s.side === "front") return null;
    const bays = p.party.has(s.side) && !s.mass.wing ? 0 : Math.round(s.long / (s.side === "back" ? 3.4 : 4.6));
    const g = { ...f, storeys: s.mass.storeys, first: s.mass.first, bays };
    if (front.has(s.side) && !s.mass.wing && !s.base) return { ...g, ground: "shop", trim: iron, first: p.low };
    return s.side === "back" && bays ? { ...g, ground: "door", door: 0 } : g;
  } });
  const a = [m.l, m.f - 0.03], b = [m.r, m.f - 0.03], shape = rand();
  // A plain board front, one with a raised middle, or one with a small gable.
  const top = shape < 0.6 || wide < 5 ? [[wide, tall], [0, tall]]
    : shape < 0.85 ? [[wide, tall - 0.6], [wide * 0.72, tall - 0.6], [wide * 0.72, tall], [wide * 0.28, tall], [wide * 0.28, tall - 0.6], [0, tall - 0.6]]
      : [[wide, tall - 0.5], [wide * 0.5, tall + 0.35], [0, tall - 0.5]];
  const shop = r.shop && !front.has("front") ? { ground: "door", door: 0 } : { ground: "shop", door: wide < 7 ? 0 : 0, trim: iron };
  kit.wall(a, b, m.high, { ...f, bays: p.whole > 1 ? n : 0, ...shop }, { top });
  const flat = top.filter((_, i) => i < top.length);
  if (top.length === 2) kit.cornice([a, b], tall - 0.55, { high: 0.6, out: 0.38, skin: trim, closed: false, every: 0.7 });
  else kit.fine(() => {
    const w = kit.onWall(a, b);
    for (let i = 1; i < flat.length; i++) {
      const [x1, z1] = flat[i - 1], [x0, z0] = flat[i];
      if (x1 - x0 < 0.05) continue;
      kit.quad(w(x0, z0 - 0.3, 0.22), w(x1, z1 - 0.3, 0.22), w(x1, z1 + 0.04, 0.22), w(x0, z0 + 0.04, 0.22), "plain/" + trim);
      kit.quad(w(x0, z0 + 0.04, 0.22), w(x1, z1 + 0.04, 0.22), w(x1, z1 + 0.04, -0.1), w(x0, z0 + 0.04, -0.1), "plain/" + trim);
      kit.quad(w(x0, z0 - 0.3, 0), w(x1, z1 - 0.3, 0), w(x1, z1 - 0.3, 0.22), w(x0, z0 - 0.3, 0.22), "plain/" + trim);
    }
  });
  const text = named(r);
  if (text && p.whole === 1) kit.sign(text, [m.l + wide * 0.1, m.f - 0.03], [m.r - wide * 0.1, m.f - 0.03], p.low + 0.15, Math.min(0.75, tall - p.low - 0.9), { board: "cream", ink: "black" });
  else if (text) kit.sign(text, [m.l + wide * 0.08, m.f - 0.03], [m.r - wide * 0.08, m.f - 0.03], p.low - 0.55, 0.55, { board: "black", ink: "gold" });
  if (r.porch || r.porches) porchesOf(kit, p, blocks, look, null);
  else if (rand() < 0.45) awnings(kit, a, b, p.low - 0.55, rand);
  else if (rand() < 0.35) canopy(kit, a, b, p.low - 0.5, trim);
  extras(kit, p, blocks, look);
  chimneys(kit, p, blocks, 1);
}
// Canvas over the shop windows, down over some and rolled up over others.
export function awnings(kit, a, b, z, rand) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.floor(l / 4.6 + 0.5)), p = kit.onWall(a, b), c = l / n;
  const down = Array.from({ length: n }, () => rand() < 0.4);
  kit.fine(() => {
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [i * c + 0.25, (i + 1) * c - 0.25];
      if (!down[i]) {
        kit.beam(p(x0, z, 0.16), p(x1, z, 0.16), 0.14, 0.14, "canvas/canvas");
        continue;
      }
      kit.quad(p(x0, z - 0.95, 1.9), p(x1, z - 0.95, 1.9), p(x1, z, 0.1), p(x0, z, 0.1), "canvas/canvas");
      kit.quad(p(x0, z - 1.2, 1.9), p(x1, z - 1.2, 1.9), p(x1, z - 0.95, 1.9), p(x0, z - 0.95, 1.9), "canvas/canvas");
      for (const x of [x0, x1]) kit.beam(p(x, z - 1, 0.05), p(x, z - 0.97, 1.88), 0.03, 0.03, "plain/iron", { ends: false });
    }
  });
}
// A wooden roof over the sidewalk on posts at the kerb.
export function canopy(kit, a, b, z, trim, deep = 3) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
  kit.quad(p(0, z - 0.35, deep), p(l, z - 0.35, deep), p(l, z, 0), p(0, z, 0), "deck/weathered");
  kit.quad(p(0, z - 0.6, deep), p(l, z - 0.6, deep), p(l, z - 0.32, deep), p(0, z - 0.32, deep), "plain/" + trim);
  kit.fine(() => {
    const n = Math.max(1, Math.round(l / 3));
    for (let i = 0; i <= n; i++) {
      const x = Math.min(l - 0.1, Math.max(0.1, (i * l) / n)), at = p(x, 0, deep - 0.15);
      kit.post(at, Math.min(-0.1, kit.ground(at[0], at[1])) - 0.1, z - 0.4, 0.14, trim);
      for (const s of [-0.6, 0.6]) if (x + s > 0 && x + s < l) kit.beam(p(x, z - 1.15, deep - 0.15), p(x + s, z - 0.5, deep - 0.15), 0.07, 0.08, "plain/" + trim, { ends: false });
    }
  });
}

// A business block: two to six floors of brick or stone, or of wood before the fire.
export function block(kit, p) {
  const { r, q, rand } = p, start = r.start ?? r.built?.[1] ?? 1890, after = start > 1889.43;
  const wood = r.walls === "frame" || (!r.walls && !after && p.whole < 3 && r.kind !== "warehouse");
  const style = r.style ?? (wood ? "italianate" : after ? (rand() < 0.5 ? "romanesque" : rand() < 0.5 ? "plain" : "italianate") : rand() < 0.7 ? "italianate" : "plain");
  const stone = r.walls === "stone", iron = style === "castiron" || r.walls === "iron";
  const paint = r.paint ?? (wood ? kit.pick(["cream", "white", "tan", "grey"]) : stone ? kit.pick(["sandstone", "granite"]) : iron ? "cream" : kit.pick(["brick", "brick", "pinkbrick", "darkbrick", "brick"]));
  const trim = r.trim ?? (wood ? "white" : style === "romanesque" ? kit.pick(["sandstone", "granite", "sandstone"]) : style === "italianate" ? kit.pick(["cream", "sandstone", "white"]) : kit.pick(["sandstone", "granite", paint]));
  const on = wood ? "clapboard" : stone ? "rustic" : iron && !wood ? "castiron" : "brick";
  const window = { romanesque: ["lintelpair", "lintel", "triple", "lintelpair"], italianate: ["brick", "brickpair", "tall"], castiron: ["triple", "pair"], plain: ["brick", "lintel", "brick"] }[style];
  const look = {}, group = window[Math.floor(rand() * (wood ? 1 : window.length))];
  const style1 = wood ? "tall" : group === "tall" ? "brick" : group;
  const each = { lintelpair: 3.7, brickpair: 3.5, triple: 4.4, pair: 3.2 }[style1] ?? 2.35;
  const arcade = style === "romanesque" && !r.shop && rand() < 0.3;
  const street = kit.facade({
    on, paint, trim, window: style1, top: style === "romanesque" ? (each > 3 ? "roundpair" : "round") : style1, belts: style !== "plain", piers: !wood && style !== "plain",
    storeys: p.whole, first: p.low, foot: "wall", lit: 0.34, corners: wood, ground: arcade ? "arcade" : "shop",
  });
  // The other walls are common brick, with arched windows where there is light.
  const plain = kit.facade({ on: wood ? "clapboard" : "brick", paint: wood ? paint : stone || iron ? "brick" : paint, trim: wood ? trim : paint, window: wood ? "sash" : "brick", storeys: p.whole, first: p.low, foot: wood ? "boards" : "wall", lit: 0.26, corners: wood });
  const parapet = wood ? 0.9 : 1.05, ring = q.ring ?? corners([-q.w / 2, -q.d / 2, q.w / 2, q.d / 2]);
  const facing = (s) => s === "front" || p.shop.has(s);
  const edges = edgesOf(ring), high = p.high, z = high;
  Object.assign(look, { trim, roof: "tarroof/tar", facade: { ...plain, ground: "same" }, porch: "none", porchStyle: "plain" });
  const seenFront = [];
  const dressed = (side, long, m) => {
    const lit = facing(side) && !m?.wing;
    if (p.party.has(side)) return { ...plain, bays: 0 };
    const n = Math.round(long / (lit ? each : 4.2));
    if (!lit) return { ...plain, storeys: m?.storeys ?? p.whole, bays: long < 2 ? 0 : n };
    return { ...street, bays: Math.max(1, n), door: arcade ? 15 : Math.floor(Math.floor(long / 4.6 + 0.5) / 2) };
  };
  if (q.ring) {
    for (const e of edges) {
      const f = dressed(e.side, e.long);
      kit.wall(e.a, e.b, high, f, { top: [[e.long, high + parapet], [0, high + parapet]] });
      if (facing(e.side) && !p.party.has(e.side) && e.long > 3) seenFront.push(e);
    }
    kit.flat(ring, z + 0.05, "tarroof/tar");
  } else {
    const blocks = masses(p, { skin: p.roof === "flat" ? "tarroof/tar" : "roof/shingle", trim: wood ? trim : paint, parapet, over: 0.3 });
    look.blocks = blocks;
    kit.body(blocks, { dress: (s) => dressed(s.side, s.long, s.mass) });
    mansardWindows(kit, blocks[0], plain, p.party);
    for (const e of edges) if (facing(e.side) && !p.party.has(e.side)) seenFront.push(e);
  }
  const crown = { romanesque: "corbel", italianate: "bracket", castiron: "bracket", plain: "corbel" }[style], metal = style === "plain" || style === "romanesque" ? (on === "brick" ? "brick/" + paint : "ashlar/" + paint) : "plain/" + trim;
  if (p.roof === "flat" || p.roof === "mansard")
    for (const run of runs(ring, (e) => facing(e.side) && !p.party.has(e.side)))
      kit.cornice(run.path, high + (style === "romanesque" ? 0.05 : -0.1), { high: style === "italianate" || style === "castiron" ? 1.05 : 0.75, out: style === "italianate" || style === "castiron" ? 0.75 : 0.32, skin: metal, style: crown, closed: run.closed, every: 0.95 });
  // The back of the parapet and its coping.
  if (p.roof === "flat") kit.fine(() => kit.band(ring, z + parapet - 0.02, z + parapet + 0.1, 0.06, wood ? "plain/" + trim : "ashlar/" + (paint === trim ? "sandstone" : trim)));
  const front = seenFront.find((e) => e.i === 0) ?? edges[0], text = named(r);
  // A raised middle to the parapet, with the name when there is one. `raised` 0 in the record
  // is for a front that a photograph shows with a level top.
  if (p.roof === "flat" && front.long > 7 && (text || rand() < 0.4) && r.raised !== 0) {
    const s = Math.min(0.5, 5.5 / front.long), a = [front.a[0] + (front.b[0] - front.a[0]) * (0.5 - s / 2), front.a[1] + (front.b[1] - front.a[1]) * (0.5 - s / 2)], b = [front.a[0] + (front.b[0] - front.a[0]) * (0.5 + s / 2), front.a[1] + (front.b[1] - front.a[1]) * (0.5 + s / 2)];
    const w = Math.hypot(b[0] - a[0], b[1] - a[1]), at = kit.onWall(a, b, z + parapet), mat = on + "/" + paint, tall = 0.95;
    kit.quad(at(0, 0, 0.05), at(w, 0, 0.05), at(w, tall, 0.05), at(0, tall, 0.05), mat);
    kit.quad(at(w, 0, -0.3), at(0, 0, -0.3), at(0, tall, -0.3), at(w, tall, -0.3), mat);
    kit.quad(at(0, tall, 0.05), at(w, tall, 0.05), at(w, tall, -0.3), at(0, tall, -0.3), "plain/" + trim);
    kit.pediment(a, b, z + parapet + tall, 0.8, { out: 0.2, skin: wood ? trim : mat, trim, curved: style === "romanesque" });
    if (text) kit.letters(text, a, b, z + parapet + 0.2, 0.6, { board: trim, ink: "black", out: 0.1 });
  }
  if (text && !arcade && r.sign) kit.sign(text, ...inset(front, 0.12), p.low - 0.56, 0.5, {});
  // Oriels over the shops, two or three floors high.
  const oriels = r.bays ?? (!r.outline && p.whole > 2 && front.long > 9 && style !== "castiron" && rand() < 0.25 ? [["front", 0.22, p.whole - 1], ["front", 0.78, p.whole - 1]] : []);
  const sheet = wood ? paint : kit.pick([trim, "maroon", "tan", "bottle", "brown"]);
  for (const [side, t, n = 1] of oriels) {
    const e = edges.find((e) => e.side === side);
    if (!e) continue;
    const at = [e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t], k = Math.min(n, Math.max(1, p.whole - 1));
    const h = Math.min(high - p.low - 0.2, k * ((high - p.low) / Math.max(1, p.whole - 1)) - 0.2);
    if (p.whole > 1) kit.bay(at, side, { from: p.low + 0.15, high: h, storeys: k, wide: 2.9, out: 0.8, facade: { ...street, on: wood ? "clapboard" : "plain", paint: sheet, trim: wood ? trim : sheet, window: "sash", top: "sash", first: h / k, lit: 0.4 }, trim, skin: "tinroof/tin", rise: 0.4 });
  }
  extras(kit, { ...p, r: { ...r, bays: [] } }, look.blocks ?? masses(p, { parapet }), { ...look, facade: { ...street, ground: "same" }, roof: "slateroof/slateroof" });
  const list = seenFront.length ? seenFront : [front];
  if (!arcade) for (const e of list) if (rand() < 0.75 && r.porch !== "none") awnings(kit, e.a, e.b, p.low - 0.66, rand);
  rooftop(kit, p, ring, z);
  if (r.porches) porchesOf(kit, p, look.blocks ?? masses(p, {}), look, null);
}
function inset({ a, b }, t) {
  const at = (s) => [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s];
  return [at(t), at(1 - t)];
}
// Chimneys along the walls, skylights, and the hut over the stairs.
export function rooftop(kit, p, ring, z) {
  const { r, q, rand } = p, inner = grow(ring, -0.6), edges = edgesOf(inner).filter((e) => e.side !== "front" && e.long > 4);
  if (Array.isArray(r.chimneys)) for (const [u, v, h] of r.chimneys) kit.chimney([u, v], z, z + 1 + (h ?? 1.2));
  else {
    const n = r.chimneys ?? Math.min(5, Math.max(1, Math.round((q.w * q.d) / 130)));
    for (let i = 0; i < n && edges.length; i++) {
      const e = edges[i % edges.length], t = 0.2 + 0.6 * rand();
      kit.chimney([e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t], z, z + 2.1 + rand(), { wide: 0.65, deep: 0.95 });
    }
  }
  if (q.w < 7 || q.d < 9) return;
  const m = Math.min(4, Math.floor((q.w * q.d) / 220) + 1);
  for (let i = 0; i < m; i++) {
    const u = (rand() - 0.5) * q.w * 0.5, v = (rand() - 0.5) * q.d * 0.55, w = 0.8 + rand() * 0.7, d = 1.2 + rand();
    if (i) kit.gable([u - w, v - d, u + w, v + d], z + 0.55, 0.5, { along: "v", over: 0.05, skin: "glass/slate", trim: "tin", deep: 0.05 });
    kit.box([u - w, v - d, z], [u + w, v + d, i ? z + 0.55 : z + 2.2], "boards/weathered");
  }
}

export function warehouse(kit, p) {
  const { r, q, rand } = p, brick = r.walls === "brick" || r.walls === "stone", iron = r.walls === "iron";
  if (brick && p.roof === "flat") return depotOfGoods(kit, p);
  const paint = r.paint ?? (brick ? kit.pick(["brick", "darkbrick"]) : iron ? "tin" : kit.pick(["weathered", "barn", "weathered", "brown", "white", "grey"])), trim = r.trim ?? (brick ? paint : paint === "white" ? "white" : "weathered");
  const f = kit.facade({ on: brick ? "brick" : iron ? "corrugated" : "boards", paint, trim, window: brick ? "shutter" : "barn", foot: r.piles ? "posts" : "boards", lit: 0.05 });
  const long = Math.max(q.w, q.d), look = { trim, roof: iron ? "tinroof/tin" : rand() < 0.3 ? "tarroof/tar" : "roof/shingle", facade: f, porch: "none", porchStyle: "plain" };
  if (!r.roof && q.w * q.d > 900) p.main.roof = rand() < 0.5 ? "monitor" : "gable";
  const blocks = masses(p, { skin: look.roof, trim, over: 0.3, lantern: { on: f.on, paint } });
  kit.body(blocks, { dress: (s) => {
    const n = Math.max(1, Math.round(s.long / (s.long > 24 ? 6.5 : 5)));
    if (p.party.has(s.side) && !s.mass.wing) return { ...f, bays: 0 };
    const doors = s.side === "front" || (s.side === "back" && r.piles) || s.long === long;
    const top = s.mass.storeys > 1 && s.side === "front" ? "loft" : f.window;
    return { ...f, storeys: s.mass.storeys, first: s.mass.first, bays: s.long < 2.4 ? 0 : n, top, ground: doors && s.long > 4 ? "wagon" : "same", attic: s.long < 30 && !s.mass.wing && s.mass.rise > 2.4 && p.whole < 3 ? 1 : 0 };
  } });
  const text = named(r);
  if (text) kit.sign(text, [-q.w * 0.42, -q.d / 2], [q.w * 0.42, -q.d / 2], Math.min(p.high - 0.95, p.low - 0.1), 0.8, { board: paint === "white" ? "white" : "cream", ink: "black", out: 0.06, font: 1 });
  porchesOf(kit, p, blocks, look, null);
  extras(kit, p, blocks, look);
}
function depotOfGoods(kit, p) {
  const { r, q, rand } = p, paint = r.paint ?? kit.pick(["brick", "darkbrick", "brick"]), trim = r.trim ?? kit.pick(["sandstone", "granite", paint]);
  const f = kit.facade({ on: r.walls === "stone" ? "ashlar" : "brick", paint, trim, window: rand() < 0.6 ? "shutter" : "brick", storeys: p.whole, first: p.low, foot: "stone", lit: 0.08, piers: true, belts: rand() < 0.4 });
  const ring = q.ring ?? corners([-q.w / 2, -q.d / 2, q.w / 2, q.d / 2]), facing = (s) => s === "front" || p.shop.has(s);
  const blocks = masses(p, { parapet: 0.9, trim: paint, skin: "tarroof/tar" });
  const dress = (side, long, m) => p.party.has(side) && !m?.wing ? { ...f, bays: 0 } : { ...f, storeys: m?.storeys ?? p.whole, bays: long < 2.5 ? 0 : Math.max(1, Math.round(long / 3.9)), ground: facing(side) ? (p.shop.has(side) ? "shop" : "wagon") : "same", door: 0, piers: facing(side) };
  if (q.ring) {
    for (const e of edgesOf(ring)) kit.wall(e.a, e.b, p.high, dress(e.side, e.long), { top: [[e.long, p.high + 0.9], [0, p.high + 0.9]] });
    kit.flat(ring, p.high + 0.05, "tarroof/tar");
  } else kit.body(blocks, { dress: (s) => dress(s.side, s.long, s.mass) });
  for (const run of runs(ring, (e) => facing(e.side) && !p.party.has(e.side))) kit.cornice(run.path, p.high - 0.05, { high: 0.7, out: 0.28, skin: (f.on + "/") + paint, style: "corbel", closed: run.closed });
  const text = named(r), e = edgesOf(ring)[0];
  if (text) kit.letters(text, ...inset(e, 0.06), p.whole > 1 ? p.low + 0.02 : p.high - 0.9, 0.8, { board: "cream", ink: "black", out: 0.06, font: 1 });
  rooftop(kit, p, ring, p.high);
}
