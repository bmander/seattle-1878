// Houses of wood that people lived in: cottages, houses, tenements, boarding houses and
// wooden hotels.
import { corners } from "./build.js";
import { SIDES, masses, openSides } from "./plan.js";
import { roofAt } from "./mass.js";

// Wall, trim, and a third colour for shingles and porches.
const SCHEMES = {
  plain: [["white", "white"], ["white", "white"], ["cream", "white"], ["grey", "white"], ["weathered", "weathered"], ["buff", "white"], ["tan", "cream"], ["brown", "cream"]],
  queen: [["sage", "cream"], ["olive", "buff"], ["buff", "brown"], ["tan", "cream"], ["slate", "white"], ["barn", "cream"], ["cream", "olive"], ["grey", "white"], ["brown", "buff"], ["white", "white"]],
  stick: [["cream", "brown"], ["tan", "barn"], ["sage", "white"], ["buff", "olive"], ["white", "sage"], ["grey", "cream"], ["slate", "cream"]],
  old: [["white", "white"], ["white", "white"], ["cream", "white"], ["grey", "white"], ["white", "sage"]],
};
const WINDOW = { plain: ["sash", "cottage", "sash", "old"], queen: ["queen", "sash", "pair", "queen"], stick: ["sash", "pair", "sash"], old: ["tall", "tall", "old"] };

export function scheme(p, manner) {
  const [paint, trim] = SCHEMES[manner][Math.floor(p.rand() * SCHEMES[manner].length)];
  return { paint: p.r.paint ?? paint, trim: p.r.trim ?? (p.r.paint === "white" ? "white" : trim) };
}
const wallOn = { frame: "clapboard", brick: "brick", stone: "ashlar", iron: "corrugated", log: "log" };
export const wallKind = (r) => wallOn[r.walls ?? "frame"];
const roofing = (p) => (p.rand() < 0.08 ? "tinroof/tin" : "roof/shingle");

// Windows side by side in a stretch of wall. every is the room that each asks for.
const across = (long, every) => (long < 1.5 ? 0 : Math.max(1, Math.round(long / every)));

export function chimneys(kit, p, blocks, fallback) {
  const n = p.r.chimneys ?? fallback, main = blocks[0];
  const list = Array.isArray(n) ? n : Array.from({ length: n }, (_, i) => {
    const t = (i + 0.5) / n + (p.rand() - 0.5) * 0.24, off = (p.rand() < 0.5 ? -1 : 1) * p.rand() * 0.16;
    const along = main.ridge === "in";
    return along ? [main.l + (main.r - main.l) * (0.5 + off), main.f + (main.b - main.f) * t] : [main.l + (main.r - main.l) * t, main.f + (main.b - main.f) * (0.5 + off)];
  });
  for (const [u, v, over] of list) {
    const m = blocks.find((m) => u >= m.l && u <= m.r && v >= m.f && v <= m.b) ?? main;
    const ridge = m.high + (m.roof === "flat" ? 0 : m.rise), here = roofAt(m, u, v);
    kit.chimney([u, v], here - 0.5, ridge + (over ?? 0.75 + 0.3 * p.rand()), { wide: 0.6, deep: p.rand() < 0.3 ? 0.95 : 0.6, skin: "brick/" + (p.rand() < 0.5 ? "brick" : "darkbrick"), pots: p.whole > 1 && p.rand() < 0.2 ? 2 : 0 });
  }
}

// Towers, bays and porches that a record names. Shared by all kinds.
export function extras(kit, p, blocks, look) {
  const { r, main } = p, box = blocks[0];
  for (const t of r.towers ?? []) {
    const n = t.sides ?? 8, sides = n >= 24 ? 24 : n, storeys = Math.max(1, Math.round(t.high / p.each)), wide = t.wide ?? 3;
    const [u, v] = t.at, inside = roofAt(box, u, v), within = u - wide / 2 > box.l && u + wide / 2 < box.r && v - wide / 2 > box.f && v + wide / 2 < box.b;
    // A tower in the middle of a roof begins there.
    const from = within ? Math.max(0, inside - 0.8) : 0, high = Math.max(1, t.high - from);
    kit.turret({
      at: t.at, wide, sides, from, high, foot: from ? 0 : undefined, roof: { gable: "spire", hip: "spire", pyramid: "spire", cone: "spire", dome: "dome", mansard: "mansard", flat: "flat" }[t.roof] ?? "spire",
      rise: t.rise ?? wide * (t.roof === "hip" ? 0.6 : 1.3), skin: look.roof,
      facade: { ...look.facade, storeys: from ? 1 : storeys, first: from ? high : Math.min(p.low, high), bays: sides >= 24 ? 6 : Math.max(1, Math.round((wide * Math.tan(Math.PI / sides)) / 1.7)), corners: sides === 4, ground: "same", attic: 0, belts: true, porch: false },
    });
  }
  const bays = r.bays ?? look.bays ?? [];
  for (const [side, at, n = 1] of bays) {
    const long = side === "front" || side === "back" ? p.q.w : p.q.d, wide = Math.min(2.7, long * 0.45), h = n >= p.whole ? main.high : Math.min(main.high, p.low + (n - 1) * p.each);
    const x = Math.max(wide / 2 + 0.2, Math.min(long - wide / 2 - 0.2, at * long));
    const spot = { front: [box.l + x, box.f], right: [box.r, box.f + x], back: [box.r - x, box.b], left: [box.l, box.b - x] }[side];
    kit.bay(spot, side, { wide, out: 0.75, high: h - (n >= p.whole ? 0.02 : 0.15), storeys: Math.min(n, p.whole), facade: { ...look.facade, first: Math.min(p.low, h), ground: "same", porch: false }, skin: look.roof, trim: look.trim, rise: 0.55, roof: n >= p.whole && main.roof !== "hip" && (side === "front") === (box.ridge === "in") ? "hip" : "hip" });
  }
}

export function porchesOf(kit, p, blocks, look, door) {
  const { r } = p, box = blocks[0], given = r.porches?.filter(([, , w, d]) => w > 0.7 && d > 0.7);
  const rows = [];
  if (given?.length) for (const [u, v, w, d, n = 1] of given) rows.push([u, v, w, d, n]);
  else {
    const kind = r.porch ?? look.porch, front = box.f, n = r.balcony ? 2 : 1, deep = look.deep ?? 1.9;
    if (kind === "full") rows.push([0, front - deep / 2, p.q.w - 0.1, deep, n]);
    if (kind === "door" && door !== null) rows.push([door, front - 0.75, Math.min(2.3, p.q.w - 0.2), 1.5, n]);
    if (kind === "wrap") {
      rows.push([0, front - deep / 2, p.q.w - 0.1, deep, n]);
      rows.push([box.r + deep / 2 - 0.05, front + p.q.d * 0.22 - deep / 2, deep, p.q.d * 0.44 + deep, n]);
    }
  }
  const solid = [...blocks], porches = rows.map(([u, v, w, d, n]) => ({ l: u - w / 2, r: u + w / 2, f: v - d / 2, b: v + d / 2, row: [u, v, w, d], n }));
  let stepped = false;
  porches.forEach((q, i) => {
    const open = openSides(q.row, [...solid, ...porches.filter((o) => o !== q)]);
    if (!SIDES.some((s) => open[s])) return;
    // The way down is on the front, else where the ground is nearest.
    const way = open.front ? "front" : SIDES.filter((s) => open[s]).sort((a, b) => (a === "back") - (b === "back"))[0];
    const under = blocks.find((m) => q.r > m.l - 0.3 && q.l < m.r + 0.3 && q.b > m.f - 0.3 && q.f < m.b + 0.3) ?? box;
    const n = Math.max(1, Math.min(q.n || 1, under.storeys)), eave = Math.min(2.75, under.high - 0.35, p.low - 0.32);
    kit.veranda([q.l, q.f, q.r, q.b], {
      open, storeys: n, each: p.each, eave, rise: Math.max(0.12, Math.min(0.75, Math.min(q.row[2], q.row[3]) * 0.3, under.high - (n - 1) * p.each - eave - 0.12)),
      trim: look.trim, skin: look.roof, style: q.row[2] * q.row[3] < 1.6 ? "bare" : look.porchStyle, steps: way, gap: way === "front" && !stepped && door !== null ? door : undefined,
      foot: look.under ?? "lattice", rails: look.rails ?? true,
    });
    if (way === "front") stepped = true;
  });
  return rows.length > 0 && porches.some((q) => door !== null && q.l < door && q.r > door && Math.abs(q.b - box.f) < 0.7);
}

// How a stretch of the wall of a house is dressed.
function dresser(p, look, blocks) {
  return (s) => {
    const m = s.mass, half = m.half, whole = s.x0 === 0 && s.x1 === s.wide, end = m.ridge === "in" ? s.side === "front" || s.side === "back" : s.side === "left" || s.side === "right";
    const every = { front: look.every, back: look.every * 1.25, left: look.every * 1.45, right: look.every * 1.45 }[s.side];
    let bays = across(s.long, every);
    if (!m.wing && p.party.has(s.side)) bays = 0;
    const gabled = whole && end && (m.roof === "gable" || m.roof === "cross");
    const attic = !bays || !gabled ? 0 : half ? Math.min(3, Math.max(1, Math.round((m.rise * 1.1) / 1.7))) : m.rise > 2.5 && look.attic ? 1 : 0;
    const f = { ...look.facade, storeys: m.storeys, first: m.first, bays, attic: s.long < 4 ? Math.min(1, attic) : attic, scales: look.scales && gabled };
    if (s.main) {
      look.long = s.long;
      f.ground = "door";
      f.door = look.doorAt = bays < 2 ? 0 : look.doorSide ? bays - 1 : bays > 2 && look.central ? bays >> 1 : 0;
      // One bay holds the door and a window beside it.
      if (bays === 1 && s.long > 3) f.bays = 2, (f.door = look.doorAt = look.doorSide ? 1 : 0);
      if (!f.bays) f.bays = 1;
      look.door = s.mass.l + s.x0 + ((f.door + 0.5) * s.long) / f.bays;
    } else if (s.side === "back" && !s.base && !look.rear && s.long > 2.6) {
      look.rear = s;
      f.ground = "door";
      f.door = Math.max(0, f.bays - 1);
      if (!f.bays) f.bays = 1;
    }
    return f;
  };
}

export function dwelling(kit, p) {
  const { r, q, rand } = p, late = (r.start ?? r.built?.[1] ?? 1888) > 1886, area = q.w * q.d;
  const large = p.whole >= 2 || area > 95;
  const manner = !late ? (rand() < 0.75 ? "old" : "plain") : large ? (rand() < 0.55 ? "queen" : rand() < 0.6 ? "stick" : "plain") : rand() < 0.6 ? "plain" : rand() < 0.6 ? "stick" : "queen";
  const { paint, trim } = scheme(p, manner), look = {
    trim, roof: roofing(p), every: p.whole > 1 ? 2.7 : 2.9, attic: rand() < 0.7, scales: manner === "queen" || (manner === "stick" && rand() < 0.4),
    porchStyle: manner === "queen" ? "queen" : manner === "stick" ? "stick" : "plain", doorSide: rand() < 0.5, central: rand() < 0.4, deep: large ? 2.1 : 1.6,
    porch: rand() < (large ? 0.6 : 0.42) ? "full" : "door",
  };
  if (r.door) look.doorSide = r.door === "right", look.central = false;
  if (r.porch === undefined && large && manner === "queen" && rand() < 0.12) look.porch = "wrap";
  look.facade = kit.facade({
    on: wallKind(r), paint, trim, corners: !r.walls || r.walls === "frame", window: r.walls === "brick" ? "brick" : WINDOW[manner][Math.floor(rand() * WINDOW[manner].length)],
    foot: r.basement ? "basement" : area > 85 ? "brick" : rand() < 0.6 ? "boards" : "posts", lit: 0.42, shingled: manner === "queen" && p.whole > 1 && rand() < 0.45, belts: p.whole > 1 && manner !== "plain" && manner !== "old",
  });
  const verge = manner === "stick" && rand() < 0.6 ? "fringe" : undefined;
  if (p.roof === "hip" && manner === "old") p.main.deck = 0.35;
  const blocks = masses(p, { skin: look.roof, trim, over: manner === "old" ? 0.5 : 0.36, verge });
  // Without wings in the record the front of a larger house still had some life in it.
  if (!r.bays && late && !p.party.has("front") && large && !p.wings.some((w) => w.at[1] < -q.d / 2) && q.w > 5.6 && rand() < 0.6) {
    const side = look.doorSide ? 0.27 : 0.73;
    look.bays = [["front", side, rand() < 0.5 ? 1 : p.whole]];
    look.central = false;
    if (look.porch !== "door" && !r.porches) look.porch = "door";
  }
  const dress = dresser(p, look, blocks), parts = [];
  // The porch shades the wall behind it, so it has to be known before the walls.
  const shaded = (r.porches?.length ?? 0) > 0 || (r.porch ?? look.porch) === "full" || (r.porch ?? look.porch) === "wrap";
  kit.body(blocks, { dress: (s) => {
    const f = dress(s);
    if (s.main && shaded) f.porch = !r.porches || r.porches.some(([u, v, w]) => v < -q.d / 2 && w > s.long * 0.6);
    parts.push(s);
    return f;
  } });
  const door = look.door ?? null;
  const covered = (r.porch ?? look.porch) === "none" && !r.porches ? false : porchesOf(kit, p, blocks, look, door);
  if (!covered && door !== null) stoop(kit, blocks[0], door, trim, r.steps === "aside");
  if (look.rear) {
    const s = look.rear, f = s.x1 - s.x0, x = s.x1 - (0.5 * f) / Math.max(1, across(f, look.every * 1.25)), u = s.mass.r - x;
    kit.steps([u, s.mass.b + 0.02], [0, 1], { wide: 1.1, skin: "plank" });
  }
  extras(kit, p, blocks, look);
  mansardWindows(kit, blocks[0], look.facade, p.party);
  dormers(kit, p, blocks, look, large && rand() < 0.35);
  chimneys(kit, p, blocks, area > 110 ? 2 : 1);
  if (manner === "queen" && blocks[0].roof === "gable" && !blocks[0].clip) kit.fine(() => crest(kit, blocks[0], trim));
}
// Windows in the steep slope of a mansard.
export function mansardWindows(kit, m, facade, hidden = new Set()) {
  if (m.roof !== "mansard") return;
  const inset = Math.min(1, m.rise * 0.32), up = 0.55, f = { ...facade, bays: 1, storeys: 1, window: "sash", top: "sash", ground: "same", attic: 0, porch: false, shingled: false, belts: false, scales: false, piers: false, corners: true, on: "clapboard", paint: facade.trim };
  for (const e of [["front", m.r - m.l], ["right", m.b - m.f], ["back", m.r - m.l], ["left", m.b - m.f]]) {
    const [side, long] = e, n = hidden.has(side) ? 0 : Math.max(1, Math.round((long - 1.5) / 3.1)), back = (up / m.rise) * inset;
    for (let i = 0; i < n; i++) {
      const x = 0.75 + ((long - 1.5) * (i + 0.5)) / n;
      const at = { front: [m.l + x, m.f + back - 0.1], right: [m.r - back + 0.1, m.f + x], back: [m.r - x, m.b - back + 0.1], left: [m.l + back - 0.1, m.b - x] }[side];
      kit.dormer(at, side, { z: m.high + up, wide: 1.25, high: Math.min(1.7, m.rise - up - 0.6), rise: 0.42, deep: inset + 0.2, facade: { ...f, first: 0 }, skin: "tinroof/tin" });
    }
  }
}
function crest(kit, m, trim) {
  const z = m.high + m.rise, u = (m.l + m.r) / 2, v = (m.f + m.b) / 2;
  for (const at of m.ridge === "in" ? [[u, m.f - 0.3], [u, m.b + 0.3]] : [[m.l - 0.3, v], [m.r + 0.3, v]]) kit.finial(at, z, 0.7, trim);
}
// Above a cut street the steps go down beside the door, to the side where the land is lower.
export function stoop(kit, box, door, trim, aside = false) {
  const g = kit.ground(door, box.f - 1.2);
  if (g > -0.25) return;
  kit.fine(() => {
    kit.box([door - 0.8, box.f - 1.1, Math.max(g - 0.2, -0.24)], [door + 0.8, box.f, -0.06], "deck/plank");
    for (const u of [door - 0.74, door + 0.74]) kit.post([u, box.f - 1.04], g - 0.2, g < -0.9 ? 0.85 : -0.1, 0.1, trim);
    // A hood on brackets over the door.
    kit.quad([door - 0.85, box.f - 0.8, 2.72], [door + 0.85, box.f - 0.8, 2.72], [door + 0.85, box.f, 3.02], [door - 0.85, box.f, 3.02], "roof/shingle");
    kit.quad([door - 0.85, box.f - 0.8, 2.62], [door + 0.85, box.f - 0.8, 2.62], [door + 0.85, box.f - 0.8, 2.73], [door - 0.85, box.f - 0.8, 2.73], "plain/" + trim);
    for (const u of [door - 0.72, door + 0.72]) kit.beam([u, box.f, 2.2], [u, box.f - 0.7, 2.68], 0.07, 0.08, "plain/" + trim, { ends: false });
  });
  const hand = kit.ground(door - 2.5, box.f - 0.6) < kit.ground(door + 2.5, box.f - 0.6) ? -1 : 1;
  if (aside) kit.steps([door + hand * 0.8, box.f - 0.55], [hand, 0], { wide: 1.1, top: -0.06, skin: "plank" });
  else kit.steps([door, box.f - 1.1], [0, -1], { wide: 1.4, top: -0.06, skin: "plank" });
}
function dormers(kit, p, blocks, look, more) {
  const m = blocks[0];
  if (m.roof !== "gable" && m.roof !== "hip") return;
  const long = m.ridge === "in" ? ["left", "right"] : ["front", "back"];
  if (!(p.half && m.roof === "hip") && !(p.half && more) && !(p.whole > 1 && more && m.roof === "hip")) return;
  const wide = 1.6, high = 1.35, rise = 0.85, f = { ...look.facade, bays: 1, storeys: 1, window: "cottage", ground: "same", attic: 0, porch: false, shingled: false, belts: false, scales: false };
  const half = Math.min(m.r - m.l, m.b - m.f) / 2, up = Math.min(0.75, m.rise * 0.22);
  for (const side of m.roof === "hip" ? ["front"] : long) {
    const run = (up / m.rise) * half, reach = ((high + rise) / m.rise) * half;
    const at = { front: [(m.l + m.r) / 2, m.f + run], back: [(m.l + m.r) / 2, m.b - run], left: [m.l + run, (m.f + m.b) / 2], right: [m.r - run, (m.f + m.b) / 2] }[side];
    if (m.rise < 2) continue;
    kit.dormer(at, side, { z: m.high + up, wide, high: Math.min(high, m.rise - up - rise * 0.6), rise, deep: Math.min(half, reach), facade: f, skin: look.roof });
  }
}

// Two or three floors of rooms, long and plain, with galleries on the front or stairs outside.
export function tenement(kit, p) {
  const { r, q, rand, kind } = p;
  const { paint, trim } = scheme(p, "plain"), shop = p.shop.size > 0;
  const grand = kind === "hotel" || (kind === "boarding" && rand() < 0.3);
  const look = { trim, roof: roofing(p), every: 2.5, attic: true, porchStyle: grand ? "stick" : "plain", porch: grand ? "full" : kind === "boarding" ? "full" : rand() < 0.4 ? "full" : "door", deep: 2, central: true };
  if (r.balcony === undefined && !r.porches && look.porch === "full" && p.whole > 1 && rand() < 0.55) p.r = { ...r, balcony: true };
  look.facade = kit.facade({ on: wallKind(r), paint, trim, corners: wallKind(r) === "clapboard", window: rand() < 0.6 ? "sash" : "cottage", foot: r.basement ? "basement" : rand() < 0.5 ? "boards" : "posts", lit: 0.5, belts: grand });
  const blocks = masses(p, { skin: p.roof === "flat" ? "tarroof/tar" : look.roof, trim, over: 0.3, parapet: p.roof === "flat" ? 0.5 : 0 });
  const dress = dresser(p, look, blocks);
  kit.body(blocks, { dress: (s) => {
    const f = dress(s);
    if (shop && !s.mass.wing && p.shop.has(s.side) && !s.base) Object.assign(f, { ground: "shop", door: 0, first: p.low });
    if (s.main && look.porch === "full" && !shop) f.porch = true;
    return f;
  } });
  if (p.roof === "flat") kit.cornice([[blocks[0].l, blocks[0].f], [blocks[0].r, blocks[0].f]], p.high - 0.1, { high: 0.6, out: 0.4, skin: trim, closed: false, every: 0.8 });
  const door = shop ? null : look.door ?? null;
  if (!shop && !porchesOf(kit, p, blocks, look, door) && door !== null) stoop(kit, blocks[0], door, trim);
  if (p.whole > 1 && !r.porches && !p.party.has("back")) backStairs(kit, p, blocks[0], look);
  extras(kit, p, blocks, look);
  mansardWindows(kit, blocks[0], look.facade, p.party);
  chimneys(kit, p, blocks, Math.max(1, Math.min(4, Math.round((q.w * q.d) / 120))));
  if (r.sign && !shop) kit.sign(r.sign, [-q.w * 0.42, -q.d / 2], [q.w * 0.42, -q.d / 2], p.low - 0.2, 0.7, { board: "cream", ink: "black" });
}
// Galleries across the back with the stairs between them.
function backStairs(kit, p, m, look) {
  if (p.wings.some((w) => w.at[1] > 0) || p.q.w < 5) return;
  const w = Math.min(p.q.w - 0.4, 7), l = m.r - w, trim = "weathered";
  kit.veranda([l, m.b, m.r, m.b + 1.6], { open: { back: true, left: true, right: true }, storeys: p.whole, each: p.each, eave: 2.4, rise: 0.35, trim, skin: look.roof, steps: "back", foot: "posts", gap: m.r - 1.2, style: "plain" });
  kit.fine(() => {
    for (let k = 0; k < p.whole - 1; k++) {
      const z = k * p.each, a = [l + 0.6 + (k % 2) * (w - 1.6), m.b + 0.45], b = [l + 0.6 + (1 - (k % 2)) * (w - 1.6), m.b + 0.45];
      for (const v of [0, 0.8]) kit.beam([a[0], a[1] + v, z], [b[0], b[1] + v, z + p.each - 0.1], 0.06, 0.24, "timber/weathered", { ends: false });
      for (let i = 1; i < 15; i++) {
        const t = i / 15, u = a[0] + (b[0] - a[0]) * t;
        kit.quad([u - 0.14, a[1], z + p.each * t], [u + 0.14, a[1], z + p.each * t], [u + 0.14, a[1] + 0.8, z + p.each * t], [u - 0.14, a[1] + 0.8, z + p.each * t], "deck/plank");
      }
    }
  });
}
export { corners };
