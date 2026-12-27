// Churches, schools, public buildings and hospitals.
import { edgesOf } from "./blocks.js";
import { masses } from "./plan.js";
import { chimneys, extras, porchesOf, scheme, wallKind } from "./houses.js";

export function church(kit, p) {
  const { r, q, rand } = p, brick = ["brick", "stone"].includes(r.walls), paint = r.paint ?? (r.walls === "stone" ? kit.pick(["sandstone", "granite"]) : brick ? "brick" : kit.pick(["white", "white", "cream", "grey", "tan"])), trim = r.trim ?? (r.walls === "stone" ? "tan" : brick ? "sandstone" : "white");
  const f = kit.facade({ on: r.walls === "stone" ? "rustic" : wallKind(r), paint, trim, corners: !brick, window: "lancet", foot: "stone", lit: 0.55, scales: !brick && rand() < 0.6 });
  if (!r.roof) Object.assign(p.main, { roof: "gable", ridge: r.ridge ?? "in", rise: r.rise ?? Math.min(8.5, q.w * 0.62) });
  const blocks = masses(p, { skin: "roof/shingle", trim, over: 0.4 }), m = blocks[0], front = m.ridge === "in";
  const wide = Math.min(4.4, Math.max(2.6, q.w * 0.3)), tall = m.high + m.rise * 0.55;
  // One tower at a corner or in the middle of the front, unless the record knows better.
  const towers = r.towers ?? [{ at: [rand() < 0.35 ? 0 : (rand() < 0.5 ? -1 : 1) * (q.w / 2 - wide * 0.32), m.f + wide * 0.18], wide, sides: 4, high: tall, roof: "spire", rise: q.w * (0.75 + 0.6 * rand()) }];
  kit.body(blocks, { dress: (s) => {
    const n = s.long < 2.6 ? 0 : Math.max(1, Math.round(s.long / (s.side === "front" ? 3.4 : 3.1)));
    return { ...f, storeys: s.mass.storeys, first: s.mass.first, bays: s.main && front ? 3 : n, ground: s.main && r.towers?.length === 0 ? "door" : "same", door: 1, attic: 0, window: s.mass.high < 4.2 ? "tall" : "lancet" };
  } });
  const spired = [];
  for (const t of towers) {
    const w = t.wide ?? wide, n = t.sides ?? 4, open = Math.min(3, t.high * 0.24);
    kit.turret({ at: t.at, wide: w, sides: n, high: t.high - open, roof: "none", facade: { ...f, scales: false, bays: 1, storeys: 2, first: Math.min(4.6, t.high * 0.4), window: "lancet", top: brick ? "round" : "tall", belts: true, ground: Math.abs(t.at[1] - m.f) < w ? "door" : "same", door: 0 }, face: (i) => ({ ...f, scales: false, bays: 1, storeys: 2, first: Math.min(4.6, t.high * 0.4), top: "tall", belts: true, ground: i === 0 ? "door" : "blank", door: i === 0 ? 0 : 1 }) });
    kit.belfry({ at: t.at, wide: w * 0.96, sides: n, from: t.high - open, high: open, skin: r.walls === "stone" ? "ashlar/" + paint : brick ? "brick/" + paint : paint, roof: t.roof === "dome" ? "dome" : "spire", rise: t.rise ?? w * 2, roofing: "roof/shingle", posts: 2, finial: 1.4 });
    if (n === 4) kit.fine(() => {
      for (const u of [-1, 1]) for (const v of [-1, 1]) kit.spire([t.at[0] + u * w * 0.47, t.at[1] + v * w * 0.47], 0.18, t.high, 1.3, { sides: 4, over: 0.05, bell: 0, finial: 0.4, trim });
    });
    spired.push(t);
  }
  if (!r.towers || spired.some((t) => Math.abs(t.at[1] - m.f) < 4)) {
    const t = towers[0], w = t.wide ?? wide;
    kit.steps([t.at[0], Math.min(m.f, t.at[1] - w / 2)], [0, -1], { wide: Math.min(3, w), skin: "plank" });
  } else kit.steps([0, m.f], [0, -1], { wide: 2.4, skin: "plank" });
  extras(kit, { ...p, r: { ...r, towers: [] } }, blocks, { trim, facade: f, roof: "roof/shingle" });
  porchesOf(kit, p, blocks, { trim, facade: f, roof: "roof/shingle", porch: r.porch ?? "none", porchStyle: "plain" }, null);
  if (front) kit.fine(() => kit.lathe([0, m.f - 0.02], [[0.01, 0], [0.01, 0.01]], { sides: 3, skin: "white" }));
  chimneys(kit, p, blocks, r.chimneys ?? 1);
}

// Schools, court houses, hospitals and halls: high rooms under a big roof, a middle that
// comes forward, and a belfry over it.
export function school(kit, p) {
  const { r, q, rand, kind } = p, brick = ["brick", "stone"].includes(r.walls), { paint, trim } = brick ? { paint: r.paint ?? (r.walls === "stone" ? "sandstone" : "brick"), trim: r.trim ?? "sandstone" } : scheme(p, kind === "hospital" ? "old" : "queen");
  const f = kit.facade({ on: wallKind(r), paint, trim, corners: !brick, window: brick ? "lintelpair" : kind === "school" ? "schoolpair" : "tall", top: brick ? "round" : undefined, foot: brick ? "stone" : "brick", lit: kind === "hospital" ? 0.5 : 0.16, belts: true, piers: brick });
  const small = q.w * q.d < 140;
  if (small && !r.roof) Object.assign(p.main, { roof: "gable", ridge: r.ridge });
  const blocks = masses(p, { skin: "roof/shingle", trim, over: 0.6 }), m = blocks[0], n = Math.max(1, Math.round(q.w / 4.4));
  if (m.roof === "hip" && Math.min(q.w, q.d) > 15) m.deck = 0.35;
  // The middle of the front stands forward under a gable of its own.
  const middle = !small && !r.wings?.length && !r.towers && q.w > 15 && m.roof !== "flat", w = Math.min(8, q.w * 0.32);
  if (middle) blocks.push(...masses({ main: { at: [0, m.f - 0.9], size: [w, 2.2], high: m.high, storeys: p.whole, first: p.low, roof: "gable", ridge: "in", rise: w * 0.42, wing: 0.5 }, wings: [] }, { skin: "roof/shingle", trim, over: 0.45 }));
  const look = { trim, facade: f, roof: "roof/shingle", porch: r.porch ?? (small ? "door" : "none"), porchStyle: brick ? "plain" : "stick", deep: 2.2 };
  let door = 0;
  kit.body(blocks, { dress: (s) => {
    const bays = s.long < 2.4 ? 0 : Math.max(1, Math.round(s.long / (f.window === "schoolpair" || brick ? 3.6 : 2.7)));
    const g = { ...f, storeys: s.mass.storeys, first: s.mass.first, bays };
    if (s.mass.wing === 0.5) return s.side === "front" ? { ...g, bays: 3, window: brick ? "lintel" : "school", ground: "door", door: 1, attic: brick ? 0 : 3, scales: !brick } : { ...g, bays: 0 };
    if (p.party.has(s.side) && !s.mass.wing) return { ...g, bays: 0 };
    if (s.main && !middle) return { ...g, bays: Math.max(1, bays | 1), ground: "door", door: Math.max(1, bays | 1) >> 1, attic: small ? 1 : 0 };
    return g;
  } });
  const y = middle ? m.f - 2 : m.f;
  if (!porchesOf(kit, p, blocks, look, middle ? null : door)) {
    kit.steps([0, y], [0, -1], { wide: 3, skin: "plank", rails: trim });
  }
  // The belfry stands on the ridge, or the record has towers.
  if ((kind === "school" || kind === "public") && !r.towers && ["gable", "hip", "cross"].includes(m.roof)) {
    const wide = small ? 1.7 : 3, z = m.high + m.rise * (m.deck ? 1 - m.deck : 1), at = [0, small ? m.f + wide * 0.9 : (m.f + m.b) / 2];
    const from = z - (small ? 0.7 : 0.4);
    kit.box([at[0] - wide / 2, at[1] - wide / 2, from - 0.8], [at[0] + wide / 2, at[1] + wide / 2, from + 0.5], (brick ? "clapboard/" + trim : "clapboard/" + paint), { top: false });
    kit.belfry({ at, wide, from: from + 0.5, high: small ? 1.8 : 3, skin: trim, rise: wide * (small ? 1.2 : 1.35), posts: small ? 2 : 3 });
  }
  extras(kit, p, blocks, look);
  chimneys(kit, p, blocks, small ? 1 : 4);
  if (r.sign) kit.sign(r.sign, [-w / 2, y], [w / 2, y], p.low - 0.4, 0.55, { board: "cream", ink: "black" });
  void n, edgesOf, rand;
}
