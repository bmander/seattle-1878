// Work: mills, factories, sheds, stables, car barns, power houses, depots, tanks, boat
// houses and privies.
import { corners } from "./build.js";
import { masses } from "./plan.js";
import { edgesOf } from "./blocks.js";
import { chimneys, extras, porchesOf, wallKind } from "./houses.js";

const rough = (p, list) => p.r.paint ?? list[Math.floor(p.rand() * list.length)];
const skinOf = (r) => ({ brick: "brick", stone: "ashlar", iron: "corrugated", log: "log" })[r.walls] ?? "boards";
function stacks(kit, p) {
  for (const [u, v, wide = 1.2, high = 14, on = "brick"] of p.r.stack ?? []) kit.stack([u, v], Math.min(0, kit.ground(u, v)) - 0.3, high, { wide, skin: on });
}
function base(kit, p, f, look, dress) {
  const blocks = masses(p, { skin: look.roof, trim: f.trim, over: look.over ?? 0.25, lantern: { on: f.on === "brick" ? "boards" : f.on, paint: f.on === "brick" ? "weathered" : f.paint } });
  if (p.q.ring) {
    // A shed that follows its lot has a low roof.
    for (const e of edgesOf(p.q.ring)) kit.wall(e.a, e.b, p.high, { ...f, storeys: p.whole, first: p.low, ...dress({ side: e.side, long: e.long, mass: blocks[0], main: e.i === 0 }) });
    kit.flat(p.q.ring, p.high + 0.05, "tarroof/tar");
    kit.eaves(p.q.ring, p.high + 0.12, { trim: f.trim, deep: 0.25, over: 0 });
  } else kit.body(blocks, { dress: (s) => ({ ...f, storeys: s.mass.storeys, first: s.mass.first, ...dress(s) }) });
  extras(kit, p, blocks, { trim: f.trim, facade: f, roof: look.roof });
  porchesOf(kit, p, blocks, { trim: f.trim, facade: f, roof: look.roof, porch: p.r.porch ?? "none", porchStyle: "plain", rails: false, under: "posts" }, null);
  stacks(kit, p);
  return blocks;
}

// About a third of all records. Few triangles, but no two quite alike.
export function shed(kit, p) {
  const { r, q, rand } = p, small = q.w * q.d < 60, paint = rough(p, ["weathered", "weathered", "weathered", "brown", "barn", "white", "grey"]);
  const f = kit.facade({ on: skinOf(r) === "boards" && rand() < 0.2 ? "clapboard" : skinOf(r), paint, trim: paint === "white" ? "white" : "weathered", window: rand() < 0.5 ? "slit" : "barn", foot: "boards", lit: 0.03 });
  if (!r.roof && small && rand() < 0.5) Object.assign(p.main, { roof: "lean", rise: Math.min(0.9, q.d * 0.2), up: "front", high: p.high - 0.3 });
  const wagon = !small && q.w > 4 && rand() < 0.6;
  base(kit, p, f, { roof: rand() < 0.12 ? "tarroof/tar" : "roof/shingle", over: 0.16 }, (s) => {
    const n = s.long < 2.4 ? 1 : Math.max(1, Math.round(s.long / 4));
    if (s.main) return { bays: wagon ? Math.max(1, Math.round(s.long / 5)) : n, ground: wagon ? "wagon" : "door", door: 0, window: s.long > 3 ? f.window : "none", top: "none" };
    return { bays: s.long > 3.4 && rand() < 0.5 ? n : 0 };
  });
}
export function outhouse(kit, p) {
  const f = kit.facade({ on: "boards", paint: rough(p, ["weathered", "weathered", "grey"]), trim: "weathered", window: "none", foot: "wall", lit: 0 });
  Object.assign(p.main, p.r.roof ? {} : p.rand() < 0.5 ? { roof: "lean", rise: 0.35, up: "front" } : { rise: p.q.w * 0.35 });
  base(kit, p, f, { roof: "roof/shingle", over: 0.12 }, (s) => (s.main ? { bays: 1, ground: "door", door: 0 } : { bays: 0 }));
}
export function stable(kit, p) {
  const { r, q, rand } = p, barn = p.kind === "barn", paint = rough(p, ["barn", "weathered", "white", "brown", "weathered", "grey"]);
  const f = kit.facade({ on: skinOf(r) === "boards" && rand() < 0.4 ? "clapboard" : skinOf(r), paint, trim: paint === "weathered" ? "weathered" : "white", corners: paint !== "weathered", window: "barn", foot: "boards", lit: 0.12 });
  if (!r.storeys && q.w * q.d > 60) Object.assign(p.main, { storeys: 2, high: p.low + 2, first: p.low });
  const blocks = base(kit, p, f, { roof: "roof/shingle", over: 0.35 }, (s) => {
    const n = Math.max(1, Math.round(s.long / (s.main ? 4.2 : 3.3)));
    if (p.party.has(s.side) && !s.mass.wing) return { bays: 0 };
    return s.main ? { bays: n, ground: "wagon", top: s.mass.storeys > 1 ? "loft" : "barn", attic: s.mass.storeys < 2 && s.mass.rise > 2.2 ? 1 : 0 } : { bays: s.long < 3 ? 0 : n };
  });
  const m = blocks[0];
  if ((barn || rand() < 0.4) && m.roof === "gable" && m.rise > 1.6 && q.d > 9) {
    // A louvred ventilator on the ridge.
    const at = [(m.l + m.r) / 2, (m.f + m.b) / 2], z = m.high + m.rise - 0.35;
    kit.box([at[0] - 0.55, at[1] - 0.55, z], [at[0] + 0.55, at[1] + 0.55, z + 1.25], "boards/" + f.trim, { top: false });
    kit.pyramid(at, 1.1, z + 1.25, 0.75, { over: 0.2, trim: f.trim, deep: 0.08 });
    kit.finial(at, z + 2, 0.8, "iron");
  }
}
export function mill(kit, p) {
  const { r, q, rand } = p, factory = p.kind === "factory", brick = r.walls === "brick" || r.walls === "stone";
  const paint = rough(p, brick ? ["brick", "darkbrick"] : factory ? ["weathered", "white", "barn", "grey", "cream"] : ["weathered", "weathered", "barn"]);
  const f = kit.facade({ on: skinOf(r), paint, trim: brick ? "sandstone" : paint === "weathered" ? "weathered" : "white", window: brick ? "brick" : "mill", foot: r.piles ? "posts" : "boards", lit: factory ? 0.3 : 0.16, piers: brick });
  if (!r.roof && !factory && q.w * q.d > 300) p.main.roof = "monitor";
  if (p.main.roof === "monitor") p.main.rise = Math.min(4, p.main.rise);
  const blocks = base(kit, p, f, { roof: rand() < 0.3 ? "tarroof/tar" : "roof/shingle", over: 0.35 }, (s) => {
    const n = Math.max(1, Math.round(s.long / 3.4));
    if (p.party.has(s.side) && !s.mass.wing) return { bays: 0 };
    return { bays: s.long < 2.4 ? 0 : s.main || (!factory && s.side === "back") ? Math.max(1, Math.round(s.long / 4.6)) : n, ground: s.main || (!factory && s.side === "back" && !s.base) ? "wagon" : "same", attic: s.mass.rise > 2.6 && s.long < 26 ? 1 : 0 };
  });
  if (!r.stack && !factory && q.w * q.d > 200) kit.stack([q.w / 2 + 1.4, q.d * 0.2], kit.ground(q.w / 2 + 1.4, q.d * 0.2) - 0.3, p.high + 11, { wide: 1.1, skin: "iron" });
  if (factory && brick) chimneys(kit, p, blocks, 1);
  if (r.sign) kit.letters(r.sign, [-q.w * 0.45, -q.d / 2], [q.w * 0.45, -q.d / 2], p.low - 0.2, 0.9, { board: "white", ink: "black", font: 1, out: 0.05 });
}
export function power(kit, p) {
  const { r, q } = p, wood = r.walls === "frame", paint = rough(p, wood ? ["barn", "grey", "weathered"] : ["brick", "darkbrick"]);
  const f = kit.facade({ on: wood ? "clapboard" : skinOf({ walls: r.walls ?? "brick" }), paint, trim: wood ? "white" : "sandstone", window: wood ? "school" : "arch", foot: "stone", lit: 0.6, piers: !wood, corners: wood });
  if (p.main.roof === "monitor") p.main.rise = Math.min(3, q.w * 0.16);
  base(kit, p, f, { roof: "tinroof/tin", over: 0.3 }, (s) => ({ bays: s.long < 3 ? 0 : Math.max(1, Math.round(s.long / 4)), ground: s.main ? "wagon" : "same" }));
  if (!r.stack) kit.stack([q.w * 0.3, q.d / 2 + 1.8], kit.ground(q.w * 0.3, q.d / 2 + 1.8) - 0.3, 24, { wide: 2.4, skin: "brick" });
}
export function carbarn(kit, p) {
  const { r, q, rand } = p, brick = r.walls === "brick", paint = rough(p, brick ? ["brick"] : ["barn", "cream", "grey", "weathered"]);
  const f = kit.facade({ on: skinOf(r) === "boards" ? "clapboard" : skinOf(r), paint, trim: brick ? "sandstone" : "white", window: brick ? "brick" : "mill", foot: "boards", lit: 0.2, corners: !brick });
  p.main.flush = "front";
  const blocks = masses(p, { skin: "tarroof/tar", trim: f.trim, over: 0.25 }), m = blocks[0], n = Math.max(1, Math.round(q.w / 3.9)), high = m.high + (m.roof === "flat" ? 0.4 : m.rise * 0.7);
  kit.body(blocks, { dress: (s) => (s.main && s.mass === m ? null : { ...f, storeys: s.mass.storeys, first: s.mass.first, bays: Math.round(s.long / 4.5) }) });
  const a = [m.l, m.f - 0.03], b = [m.r, m.f - 0.03];
  kit.wall(a, b, m.high, { ...f, storeys: p.whole, first: p.low, bays: n, ground: "wagon" }, { top: [[q.w, high], [q.w * 0.7, high], [q.w * 0.7, high + 0.9], [q.w * 0.3, high + 0.9], [q.w * 0.3, high], [0, high]].filter(Boolean) });
  if (r.sign) kit.sign(r.sign, [m.l + q.w * 0.1, m.f - 0.03], [m.r - q.w * 0.1, m.f - 0.03], high - 0.9, 0.7, { board: "cream", ink: "black" });
  stacks(kit, p);
  if (rand() < 0.5) chimneys(kit, p, blocks, 1);
}
// A station: wide eaves on brackets all round, and a platform before it.
export function depot(kit, p) {
  const { r, q } = p, paint = rough(p, ["buff", "cream", "sage", "tan", "barn"]), trim = r.trim ?? "brown";
  const f = kit.facade({ on: r.walls && r.walls !== "frame" ? wallKind(r) : "clapboard", paint, trim, window: "tall", foot: "boards", lit: 0.6, corners: true, belts: p.whole > 1 });
  const over = Math.min(2, q.d * 0.18), blocks = masses(p, { skin: "roof/shingle", trim, over });
  blocks.forEach((m) => (m.rise = Math.max(m.rise, 2)));
  kit.body(blocks, { dress: (s) => ({ ...f, storeys: s.mass.storeys, first: s.mass.first, bays: Math.max(1, Math.round(s.long / 3)), ground: s.main ? "door" : "same", door: Math.max(1, Math.round(s.long / 3)) >> 1 }) });
  const m = blocks[0];
  kit.fine(() => {
    for (const e of edgesOf(corners([m.l, m.f, m.r, m.b]))) {
      const at = kit.onWall(e.a, e.b), n = Math.max(1, Math.round(e.long / 3)), drop = (over * m.rise) / (Math.min(m.r - m.l, m.b - m.f) / 2);
      if (m.roof !== "hip") continue;
      for (let i = 0; i <= n; i++) kit.beam(at(Math.min(e.long - 0.1, Math.max(0.1, (i * e.long) / n)), m.high - 1.3, 0), at(Math.min(e.long - 0.1, Math.max(0.1, (i * e.long) / n)), m.high - drop - 0.15, over * 0.85), 0.1, 0.12, "plain/" + trim, { ends: false });
    }
  });
  if (!r.piles) {
    const deck = [m.l - 1.5, m.f - 3.2, m.r + 1.5, m.f];
    kit.box([deck[0], deck[1], Math.min(-0.3, kit.ground(0, deck[1])) - 0.2], [deck[2], deck[3], -0.08], "deck/plank");
  }
  if (r.sign) kit.sign(r.sign, [-q.w * 0.25, m.f], [q.w * 0.25, m.f], p.low - 0.95, 0.6, { board: "white", ink: "black" });
  porchesOf(kit, p, blocks, { trim, facade: f, roof: "roof/shingle", porch: "none", porchStyle: "plain", rails: false }, null);
  extras(kit, p, blocks, { trim, facade: f, roof: "roof/shingle" });
  chimneys(kit, p, blocks, 2);
}
export function tank(kit, p) {
  const { r, q } = p, round = r.roof !== "gable" && r.roof !== "hip", radius = Math.min(q.w, q.d) / 2, high = r.wall ?? (radius > 4 ? 7 : 4), leg = r.piles || radius > 3.5 ? 0 : 4.5;
  if (!round) return shed(kit, p);
  const iron = r.walls === "iron" || r.walls === "brick", skin = iron ? "tinroof/iron" : "boards/" + rough(p, ["weathered", "barn"]);
  const low = leg || Math.min(-0.1, kit.ground(0, 0) - 0.3);
  kit.cylinder([0, 0], low, leg + high, radius, radius * 0.96, { sides: 18, skin, cap: false });
  if (leg) {
    kit.flat(Array.from({ length: 8 }, (_, i) => [radius * 1.1 * Math.cos(i * 0.785), radius * 1.1 * Math.sin(i * 0.785)]), leg - 0.05, "deck/pile");
    const s = radius * 0.72;
    for (const [u, v] of corners([-s, -s, s, s])) kit.beam([u, v, leg - 0.1], [u * 1.25, v * 1.25, kit.ground(u, v) - 0.3], 0.26, 0.26, "timber/pile", { ends: false });
    kit.fine(() => corners([-s, -s, s, s]).forEach((a, i, all) => {
      const b = all[(i + 1) % 4], z = kit.ground(...a);
      kit.beam([...a, leg - 0.3], [b[0] * 1.2, b[1] * 1.2, z + 0.4], 0.06, 0.16, "timber/pile", { ends: false });
      kit.beam([...b, leg - 0.3], [a[0] * 1.2, a[1] * 1.2, z + 0.4], 0.06, 0.16, "timber/pile", { ends: false });
    }));
  }
  if (!iron) kit.fine(() => {
    for (let i = 0; i < 6; i++) {
      const z = low + ((leg + high - low) * (i + 0.5)) / 6;
      kit.lathe([0, 0], [[radius + 0.02, z - 0.05], [radius + 0.02, z + 0.05]], { sides: 18, skin: "plain/iron" });
    }
  });
  kit.spire([0, 0], radius, leg + high, radius * (r.rise ? r.rise / radius : 0.45), { sides: 18, over: 0.2, bell: 0, skin: iron ? "tinroof/iron" : "roof/shingle", trim: "weathered", finial: 0.5 });
  stacks(kit, p);
}
export function boathouse(kit, p) {
  const f = kit.facade({ on: "boards", paint: rough(p, ["white", "weathered", "grey", "barn"]), trim: "white", corners: true, window: "cottage", foot: "posts", lit: 0.2 });
  const blocks = base(kit, p, f, { roof: "roof/shingle", over: 0.3 }, (s) => ({ bays: Math.max(1, Math.round(s.long / (s.main ? 4 : 3.4))), ground: s.main ? "wagon" : "same", attic: s.main && s.mass.rise > 1.8 ? 1 : 0 })), m = blocks[0];
  const g = kit.ground(0, m.f - 4);
  kit.fine(() => kit.quad([m.l + 0.5, m.f - 4.5, g - 0.1], [m.r - 0.5, m.f - 4.5, g - 0.1], [m.r - 0.5, m.f, -0.1], [m.l + 0.5, m.f, -0.1], "deck/plank"));
}
