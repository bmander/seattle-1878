// Dzidzilalich: the long house on the point, the summer houses of mats, and the sheds for fish.
//
// The long house. B. F. Shaw was in it late in the summer of 1850: "a long, low shed of a house
// ... built of split cedar boards and was about 200 feet long, by 40 feet wide", on the high
// ground above the beach. "Long rows of bunks, which lined each side of the building, and a large
// space was left open in the middle, in which fires were built by the different families for
// cooking", and a raised platform with clean mats. All else follows the shed houses of Waterman
// and Greiner, Indian houses of Puget Sound (1921), pages 14 to 39: the long side to the water,
// the roof with one slope to the rear, uprights like heavy planks 12 to 14 feet apart, rafters
// of whole logs, planks on the roof in two layers like tiles, upright boards of 12 to 14 inches
// with battens, held by long strips outside, a back door, a hallway behind each front door, mats
// on the walls, a shelf of poles above the beds, and racks for salmon above the fires.
//
// The mat houses. Haeberlin and Gunther, The Indians of Puget Sound (1930), pages 18 and 19:
// four forked posts, poles laid on them, a gabled roof or a lean-to, cattail mats in tiers that
// overlap, on the roof and three sides, the front open and the fire outside before it. A wall mat
// is 2 feet 9 by 4 feet 9 inches, a sleeping mat 3 feet 9 by 6 feet 1½, by Waterman and Greiner.
//
// Nobody drew or measured these very houses. Where doors, fires and beds were is a guess. No
// carving is shown, for nobody tells of any here, and the figures on house posts belonged to
// persons. The ceremonies that Shaw saw are not shown either.
import { register } from "./index.js";

const mat = "mat/cattail", dim = "mat/plank", pole = "timber/weathered", dark = "plain/black", stick = "timber/plank", cedar = "boards/weathered";

// Seen from both sides.
const sheet = (kit, q, skin = mat, inside = dim) => { kit.plane(q, skin); kit.plane([...q].reverse(), inside); };
const between = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
const FOOT = 0.3048, TIER = 2.75 * FOOT - 0.1; // what shows of a wall mat, 2 feet 9 inches high
// A cover in tiers of mats from the bottom up. Each hangs over the one below, a little farther out.
function tiers(kit, [a, b, c, d], out) {
  const n = Math.max(1, Math.round(Math.hypot(...a.map((x, i) => d[i] - x)) / TIER));
  for (let i = 0; i < n; i++) {
    const low = Math.max(0, i / n - 0.05), high = (i + 1) / n, o = out.map((x) => x * (0.03 + 0.03 * i));
    sheet(kit, [between(a, d, low), between(b, c, low), between(b, c, high), between(a, d, high)].map((p) => p.map((x, k) => x + o[k])));
  }
}
// Stones around ashes, charred ends, and some embers.
function hearth(kit, [u, v], r = 0.5) {
  const z = (x, y) => kit.ground(x, y);
  kit.cylinder([u, v], z(u, v) - 0.1, z(u, v) + 0.035, r * 0.95, r * 0.8, { sides: 9, skin: "coal/grey" });
  kit.fine(() => {
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * Math.PI) / 9 + kit.between(-0.1, 0.1), p = [u + r * Math.cos(a), v + r * Math.sin(a)], s = kit.between(0.09, 0.15);
      kit.lathe(p, [[s, z(...p) - 0.08], [s * 1.05, z(...p) + s * 0.5], [s * 0.6, z(...p) + s], [0, z(...p) + s * 1.1]], { sides: 6, skin: "plain/granite" });
    }
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 + kit.between(-0.3, 0.3), g = z(u, v);
      kit.beam([u + 0.06 * Math.cos(a), v + 0.06 * Math.sin(a), g + 0.14], [u + r * 1.15 * Math.cos(a), v + r * 1.15 * Math.sin(a), g + 0.06], 0.07, 0.07, i % 2 ? dark : stick);
    }
    // Low flames of bark, which "made little smoke", by Waterman and Greiner page 36.
    for (let i = 0; i < 5; i++) {
      const a = i * 1.3, w = kit.between(0.05, 0.09), h = kit.between(0.16, 0.36), q = [u + 0.1 * Math.cos(a * 2), v + 0.1 * Math.sin(a * 2)], z0 = z(u, v) + 0.08;
      sheet(kit, [[q[0] - w * Math.cos(a), q[1] - w * Math.sin(a), z0], [q[0] + w * Math.cos(a), q[1] + w * Math.sin(a), z0], [q[0] + 0.02, q[1], z0 + h]], "lamp/barn", "lamp/barn");
    }
    for (let i = 0; i < 6; i++) { const a = i * 1.05, q = [u + 0.13 * Math.cos(a), v + 0.13 * Math.sin(a)]; kit.box([q[0] - 0.025, q[1] - 0.02, z(u, v) + 0.03], [q[0] + 0.03, q[1] + 0.025, z(u, v) + 0.065], "lamp/barn"); }
  });
}
// Half a salmon, spread with small cross sticks in a split stake that leans to the fire.
function roasting(kit, [u, v], n, r = 0.78) {
  for (let i = 0; i < n; i++) {
    const a = -2.6 + (i * 2.1) / Math.max(1, n - 1), c = Math.cos(a), s = Math.sin(a), g = kit.ground(u + r * c, v + r * s);
    const at = (k, x = 0) => [u + (r - 0.3 * k) * c - x * s, v + (r - 0.3 * k) * s + x * c, g + 0.95 * k];
    kit.beam(at(-0.1), at(1), 0.028, 0.028, stick);
    sheet(kit, [at(0.42, -0.05), at(0.42, 0.05), at(0.6, 0.12), at(0.86, 0.1), at(0.93, 0), at(0.86, -0.1), at(0.6, -0.12)], "plain/pinkbrick", "plain/terracotta");
    for (const k of [0.52, 0.67, 0.82]) kit.beam(at(k, -0.16), at(k, 0.16), 0.012, 0.012, stick);
  }
}
const basket = (kit, [u, v], r, high) => {
  const z = kit.ground(u, v);
  kit.lathe([u, v], [[r * 0.72, z], [r, z + high], [r * 0.93, z + high], [r * 0.7, z + 0.05], [0, z + 0.05]], { sides: 10, skin: kit.pick(["mat/tan", "mat/brown", "mat/cattail"]) });
};
// A sleeping mat of 3 feet 9 by 6 feet 1½ inches, of two layers of rushes. The head is at the back.
function bed(kit, [u, v], z, way = 1) {
  const a = 1.875 * FOOT, b = 3.06 * FOOT;
  kit.box([u - a, v - b, z - 0.06], [u + a, v + b, z], kit.pick([mat, "mat/tan", mat]));
  const y = v + way * (b - 0.14);
  kit.beam([u - a + 0.05, y, z + 0.08], [u + a - 0.05, y, z + 0.08], 0.2, 0.16, kit.pick([mat, "mat/tan", "plain/cream", "plain/slate"]));
}
// Clams roasted as Haeberlin and Gunther tell on pages 23 and 24: two forked sticks about six
// feet apart, a stick laid on them, seven large clams to each slanting stick, whose foot rests on
// a board, and a fire below with a log on each side.
function clams(kit, [u, v]) {
  const g = kit.ground(u, v), h = 0.62;
  for (const s of [-1, 1]) kit.beam([u + s * 0.91, v, g - 0.15], [u + s * 0.91, v, g + h + 0.06], 0.045, 0.045, stick), kit.beam([u - 0.8, v + 0.2 + s * 0.24, g + 0.07], [u + 0.8, v + 0.2 + s * 0.24, g + 0.07], 0.16, 0.16, s > 0 ? dark : pole);
  kit.beam([u - 1, v, g + h], [u + 1, v, g + h], 0.04, 0.04, stick);
  kit.beam([u - 0.9, v + 0.72, g + 0.03], [u + 0.9, v + 0.72, g + 0.03], 0.2, 0.04, stick);
  for (let x = -0.72; x <= 0.73; x += 0.24) {
    kit.beam([u + x, v + 0.7, g + 0.05], [u + x, v - 0.12, g + h + 0.12], 0.014, 0.014, stick);
    for (let i = 0; i < 7; i++) { const k = 0.16 + i * 0.1, y = v + 0.7 - 0.82 * k, z = g + 0.05 + (h + 0.07) * k; kit.box([u + x - 0.035, y - 0.025, z - 0.025], [u + x + 0.035, y + 0.025, z + 0.035], kit.pick(["plain/tan", "plain/cream"])); }
  }
}
// A box of cedar with its lid. The four sides were one board, bent at the corners and pegged.
const chest = (kit, [u, v], z, s = 0.42) => { kit.box([u - s / 2, v - s / 2, z], [u + s / 2, v + s / 2, z + s * 0.8], "plain/tan"), kit.box([u - s / 2 - 0.02, v - s / 2 - 0.02, z + s * 0.8], [u + s / 2 + 0.02, v + s / 2 + 0.02, z + s * 0.8 + 0.035], stick); };
// Salmon by the tail on sticks, the sticks across a pair of poles.
function salmon(kit, [u, v], z, wide) {
  kit.beam([u, v - wide / 2 - 0.06, z], [u, v + wide / 2 + 0.06, z], 0.022, 0.022, stick);
  for (const s of [-0.24, 0.24]) {
    if (kit.chance(0.18)) continue;
    const y = v + s * wide, l = kit.between(0.5, 0.68), k = (h, w) => [u, y + w, z - h * l];
    sheet(kit, [k(1, -0.03), k(1, 0.03), k(0.8, 0.09), k(0.3, 0.075), k(0.08, 0.025), k(0, 0.04), k(0, -0.04), k(0.08, -0.025), k(0.3, -0.075), k(0.8, -0.09)], kit.chance(0.5) ? "plain/terracotta" : "plain/pinkbrick", "plain/barn");
  }
}
// A post with a fork, in which a pole lies.
function fork(kit, [u, v], high, thick = 0.1) {
  const g = kit.ground(u, v);
  kit.beam([u, v, g - 0.3], [u, v, high - 0.12], thick, thick, pole);
  kit.fine(() => { for (const s of [-1, 1]) kit.beam([u, v, high - 0.15], [u + s * 0.1, v, high + 0.1], thick * 0.6, thick * 0.6, pole); });
}

// One room of w by d under mats. The record's roof is a gable, with the ridge along the front,
// or a lean-to that is highest in front. A house over 6 m holds more than one family and fire.
register("mat-house", (kit, record, { q: { w, d } }) => {
  const u = w / 2, v = d / 2, lean = record.roof === "lean", g = (x, y) => kit.ground(x, y), base = (g(-u, -v) + g(u, -v) + g(-u, v) + g(u, v)) / 4;
  const front = base + (lean ? 2.25 : 1.85), back = base + (lean ? 1.3 : 1.75), ridge = base + 1.85 + Math.min(1.15, d * 0.27), over = 0.35;
  const bays = Math.max(1, Math.round(w / 3.4)), p = (x, y, z) => [x, y, z];
  // Posts and poles.
  for (let i = 0; i <= bays; i++) {
    const x = -u + 0.12 + (i * (w - 0.24)) / bays;
    fork(kit, [x, -v + 0.1], front), fork(kit, [x, v - 0.1], back);
    if (!lean) kit.fine(() => { if (i % bays === 0) fork(kit, [x, 0], ridge, 0.09); });
  }
  const run = (y, z) => kit.beam([-u - 0.3, y, z], [u + 0.3, y, z], 0.08, 0.08, pole);
  run(-v + 0.1, front), run(v - 0.1, back);
  if (!lean) run(0, ridge);
  // The roof in tiers, over rafters.
  const fz = front + 0.05, bz = back + 0.05, e = u + 0.22;
  const slope = (y0, z0, y1, z1) => {
    const l = Math.hypot(y1 - y0, z1 - z0), up = [0, ((z0 - z1) / l) * Math.sign(y1 - y0), Math.abs(y1 - y0) / l], way = Math.sign(y1 - y0);
    tiers(kit, way > 0 ? [p(-e, y0, z0), p(e, y0, z0), p(e, y1, z1), p(-e, y1, z1)] : [p(e, y0, z0), p(-e, y0, z0), p(-e, y1, z1), p(e, y1, z1)], up);
    kit.fine(() => { for (let x = -u + 0.1; x <= u; x += 0.85) kit.beam([x, y0, z0 - 0.04], [x, y1, z1 - 0.04], 0.045, 0.045, pole, { ends: false }); });
  };
  if (lean) {
    const k = (fz - bz) / d;
    slope(v + over, bz - over * k, -v - over, fz + over * k);
  } else {
    const k = (ridge + 0.05 - fz) / v, m = (ridge + 0.05 - bz) / v;
    slope(-v - over, fz - over * k, 0, ridge + 0.05), slope(v + over, bz - over * m, 0, ridge + 0.05);
  }
  // The back and the two sides, hung from the poles.
  const side = (a, b, za, zb) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0];
    tiers(kit, [p(...a, g(...a) - 0.04), p(...b, g(...b) - 0.04), p(...b, zb), p(...a, za)], out);
  };
  side([u, -v + 0.25], [u, v], front - 0.05, back), side([u, v], [-u, v], back, back), side([-u, v], [-u, -v + 0.25], back, front - 0.05);
  if (!lean) for (const s of [-1, 1]) sheet(kit, s > 0 ? [p(u, -v, front), p(u, v, back), p(u, 0, ridge)] : [p(-u, v, back), p(-u, -v, front), p(-u, 0, ridge)]);
  kit.solid(-u, v - 0.08, u, v + 0.08);
  for (const s of [-1, 1]) kit.solid(s * u - 0.05, -v + 0.25, s * u + 0.05, v);
  const fires = w > 6 ? 2 : 1;
  for (let i = 0; i < fires; i++) {
    const at = [fires > 1 ? (i - 0.5) * w * 0.52 : kit.between(-0.4, 0.4), -v - 1.55];
    hearth(kit, at);
    kit.solid(at[0] - 0.3, at[1] - 0.3, at[0] + 0.3, at[1] + 0.3), kit.smoke(at[0], at[1], g(...at) + 0.3, kit.between(0.2, 0.32));
    if (i === 0 && kit.chance(0.4)) kit.fine(() => clams(kit, [at[0] + (at[0] > 0 ? -1.9 : 1.9), at[1] + 0.1]));
    kit.fine(() => { if (kit.chance(0.75)) roasting(kit, at, 2 + Math.floor(kit.rand() * 4)); });
  }
  kit.fine(() => {
    // Sleeping mats side by side, with a rolled one or a blanket for the head.
    for (let x = -u + 0.75; x < u - 0.6; x += 1.32) bed(kit, [x, v - 1.05], Math.max(g(x, v - 1.05), g(x, v)) + 0.09);
    for (let i = 0, n = 2 + Math.floor(kit.rand() * 3); i < n; i++) basket(kit, [kit.between(-u + 0.4, u - 0.4), -v + kit.between(0.25, 0.7)], kit.between(0.16, 0.27), kit.between(0.2, 0.42));
    // Poles laid over the mats, against the wind.
    for (const s of [-1, 1]) {
      const x = s * u * kit.between(0.35, 0.75);
      if (lean) kit.beam([x, v + over, bz - 0.02], [x + 0.2, -v - over, fz + 0.27], 0.05, 0.05, pole);
      else for (const [y, z] of [[-v - over, fz], [v + over, bz]]) kit.beam([x, y, z - 0.02], [x + 0.1, 0, ridge + 0.24], 0.05, 0.05, pole);
    }
  });
});

// A little shed for smoking salmon, "a simple lean-to" by Haeberlin and Gunther, page 22.
register("fish-rack", (kit, record, { q: { w, d } }) => {
  const u = w / 2, v = d / 2, base = (kit.ground(-u, 0) + kit.ground(u, 0)) / 2, high = base + 2.05, n = Math.max(1, Math.round(w / 2.6));
  for (let i = 0; i <= n; i++) for (const y of [-v, v]) fork(kit, [-u + (i * w) / n, y], high, 0.09);
  for (const z of [high, high - 0.85]) for (const y of [-v, v]) kit.beam([-u - 0.3, y, z], [u + 0.3, y, z], 0.07, 0.07, pole);
  // A few mats over it keep off the rain.
  const e = u + 0.25;
  tiers(kit, [[-e, -v - 0.45, high + 0.12], [e, -v - 0.45, high + 0.12], [e, v + 0.45, high + 0.42], [-e, v + 0.45, high + 0.42]], [0, 0, 1]);
  hearth(kit, [0, 0], 0.42), kit.smoke(0, 0, high + 0.3, 0.2);
  for (const z of [high - 0.02, high - 0.87]) for (let x = -u + 0.35; x < u - 0.2; x += 0.42) {
    kit.fine(() => kit.beam([x, -v - 0.12, z + 0.06], [x, v + 0.12, z + 0.06], 0.035, 0.035, pole));
    for (let y = -v + 0.2; y < v; y += 0.34) {
      if (kit.chance(0.22)) continue;
      const l = kit.between(0.42, 0.62), t = 0.1;
      sheet(kit, [[x, y - t * 0.7, z + 0.04 - l], [x, y + t * 0.7, z + 0.04 - l], [x, y + t, z + 0.04], [x, y - t, z + 0.04]], kit.chance(0.5) ? "plain/terracotta" : "plain/pinkbrick", "plain/barn");
    }
  }
});


const BOARD = 13 * 0.0254, BENT = 13 * FOOT, LOG = 17 * 0.0254; // boards 12 to 14 inches wide, bents 12 to 14 feet, rafters 17 inches at the butt
// empty is the house after its people had gone, with part of its planks carried off.
function longHouse(kit, w, d, empty) {
  const u = w / 2, v = d / 2, g = (x, y) => kit.ground(x, y), n = Math.round((w - 0.6) / BENT), bent = (w - 0.6) / n, post = (i) => -u + 0.3 + i * bent;
  const base = Math.max(g(-u, -v), g(0, -v), g(u, -v), g(0, v)), front = base + 3.3, back = base + 2.35, top = (y) => front + ((back - front) * (y + v)) / d;
  const third = Math.max(1, Math.round(n / 6)), doors = [third, (n - 1) >> 1, n - 1 - third].map((i) => post(i + 0.5)), rear = post(((n - 1) >> 1) + 1.5), gap = 0.62;
  const fires = Array.from({ length: n - 1 }, (_, i) => i + 1).filter((i) => i % 2 && doors.every((x) => Math.abs(post(i) - x) > 1)).map(post);
  const logs = "timber/weathered", boards = "boards/weathered", roof = "deck/grey", under = "deck/pile";
  // The bents: an upright like a heavy plank before and behind, and a rafter that reaches past both.
  for (let i = 0; i <= n; i++) {
    const x = post(i), down = empty && (i === 4 || i === n - 2);
    for (const y of [-v + 0.35, v - 0.35]) kit.beam([x, y, g(x, y) - 0.3], [x, y, top(y) - LOG - 0.1], 0.9, 0.2, logs);
    kit.beam([x, -v - 0.45, top(-v - 0.45) - LOG / 2 - 0.1], down ? [x + 0.6, v * 0.55, g(x, v * 0.55) + 0.25] : [x, v + 0.4, top(v + 0.4) - LOG / 2 - 0.1], LOG, LOG * 0.92, logs);
  }
  const purlins = [-v + 0.1, -v / 3, v / 3, v - 0.1];
  purlins.forEach((y, k) => { if (!(empty && k === 2)) kit.beam([-u - 0.2, y, top(y) - 0.05], [u + 0.2, y, top(y) - 0.05], k ? 0.16 : 0.26, k ? 0.12 : 0.16, logs); });

  // The roof lies along the slope. Over each fire a plank is pushed aside for the smoke.
  const y0 = -v - 0.55, y1 = v + 0.5, piece = (a, b, p, q, up = 0.03) => sheet(kit, [[a, p, top(p) + up], [b, p, top(p) + up], [b, q, top(q) + up], [a, q, top(q) + up]], roof, under);
  let from = -u - 0.35;
  if (!empty) for (const x of [...fires, Infinity]) {
    if (x === Infinity) { piece(from, u + 0.35, y0, y1); break; }
    piece(from, x - 0.3, y0, y1), piece(x - 0.3, x + 0.3, y0, -1.3), piece(x - 0.3, x + 0.3, 1.3, y1), (from = x + 0.3);
  } else for (let x = from; x < u + 0.3; x += 0.6) {
    // The planks of the north end were the first to go.
    if (kit.chance(0.24 + 0.55 * Math.max(0, (x + u) / w - 0.35))) continue;
    const s = kit.between(-0.1, 0.1), z = kit.between(0.02, 0.08);
    sheet(kit, [[x, y0, top(y0) + z], [x + 0.58, y0, top(y0) + z], [x + 0.58 + s, y1, top(y1) + z], [x + s, y1, top(y1) + z]], roof, under);
  }
  if (!empty) kit.fine(() => {
    // The upper layer: a shallow plank over each joint of the lower.
    for (let x = -u - 0.05; x < u + 0.3; x += 0.6) {
      const open = fires.some((f) => Math.abs(f - x) < 0.45), z = 0.075;
      for (const [p, q] of open ? [[y0 - 0.05, -1.35], [1.35, y1 + 0.05]] : [[y0 - 0.05, y1 + 0.05]]) kit.beam([x, p, top(p) + z], [x + kit.between(-0.03, 0.03), q, top(q) + z], 0.34, 0.05, roof);
      if (kit.chance(0.3)) { const y = kit.between(-v, v), r = kit.between(0.1, 0.17); kit.lathe([x, y], [[r, top(y) + 0.08], [r * 1.05, top(y) + 0.14], [0, top(y) + 0.21]], { sides: 6, skin: "plain/granite" }); }
    }
    for (const x of fires) kit.beam([x + 0.75, -1.4, top(-1.4) + 0.14], [x + 0.62, 1.5, top(1.5) + 0.16], 0.55, 0.05, roof), kit.beam([x + 0.4, 0.2, top(0) - 0.05], [x + 0.46, 0.2, top(0) + 0.3], 0.03, 0.03, stick);
  });

  // Boards upright, close together, under the edge of the roof.
  const wall = (a, b, holes = []) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [e[1], -e[0]], at = (x, o = 0) => [a[0] + e[0] * x + out[0] * o, a[1] + e[1] * x + out[1] * o];
    const high = (p) => top(p[1]) - 0.06, strips = [], spans = [];
    let x0 = 0;
    for (const h of [...holes].sort((p, q) => p - q)) spans.push([x0, h - gap]), (x0 = h + gap);
    spans.push([x0, l]);
    for (const [p, q] of spans) {
      if (!empty) strips.push([p, q]);
      else for (let x = p; x < q - 0.1; x += BOARD * 2) if (!kit.chance(0.2 + 0.25 * Math.max(0, (at(x)[0] + u) / w - 0.4))) strips.push([x, Math.min(q, x + BOARD * 2 - 0.02), kit.between(-0.12, 0)]);
      const s = at(p), t = at(q);
      kit.solid(Math.min(s[0], t[0]) - 0.04, Math.min(s[1], t[1]) - 0.04, Math.max(s[0], t[0]) + 0.04, Math.max(s[1], t[1]) + 0.04);
    }
    for (const [p, q, off = 0] of strips) sheet(kit, [[...at(p), g(...at(p)) - 0.15], [...at(q), g(...at(q)) - 0.15], [...at(q), high(at(q)) + off], [...at(p), high(at(p)) + off]], boards, "boards/pile");
    // Over each door a lintel, and boards that stand in its groove.
    for (const h of holes) {
      const p = at(h - gap), q = at(h + gap), z = g(...at(h)) + 1.85;
      sheet(kit, [[...p, z], [...q, z], [...q, high(q)], [...p, high(p)]], boards, "boards/pile");
      kit.beam([...at(h - gap - 0.14), z], [...at(h + gap + 0.14), z], 0.16, 0.18, logs);
      for (const s of [-1, 1]) { const o = at(h + s * (gap + 0.05)); kit.beam([...o, g(...o) - 0.2], [...o, z], 0.14, 0.14, logs); }
    }
    kit.fine(() => {
      for (const [p, q, off = 0] of strips) for (let x = p + BOARD; x < q - 0.05; x += BOARD) {
        if (kit.chance(empty ? 0.6 : 0.12)) continue;
        const o = at(x, 0.025), r = kit.between(-0.18, 0) + off;
        kit.beam([...o, g(...o) - 0.05], [...o, high(o) + r], e[0] ? 0.11 : 0.03, e[0] ? 0.03 : 0.11, boards);
      }
      for (const [p, q] of spans) for (const k of [0.16, 0.86]) {
        const s = at(p, 0.075), t = at(q, 0.075), z = (o) => g(...o) + (high(o) - g(...o)) * k;
        if (empty && k < 0.5) continue;
        kit.beam([...s, z(s)], [...t, z(t)], 0.05, 0.12, pole);
      }
    });
  };
  const turned = (list) => list.map((x) => x + u);
  wall([-u, -v], [u, -v], turned(doors)), wall([u, -v], [u, v]), wall([u, v], [-u, v], [u - rear]), wall([-u, v], [-u, -v]);

  // Earth trodden hard, as uneven as the ground.
  for (let i = -1; i <= n; i++) for (let k = 0; k < 4; k++) {
    const [a, b] = [i < 0 ? -u : post(i), i < n ? post(i + 1) : u], [p, q] = [-v + (k * d) / 4, -v + ((k + 1) * d) / 4];
    kit.plane([[a, p], [b, p], [b, q], [a, q]].map((o) => [...o, g(...o) + 0.03]), "plain/pile");
  }
  // Beds along both sides, 4 feet wide and 2½ from the ground, with a bench of one foot before them.
  const deep = 4 * FOOT, up = 2.5 * FOOT, step = 0.5;
  for (const side of [-1, 1]) {
    const holes = side < 0 ? doors : [rear], ends = [-u + 0.15, ...holes.flatMap((x) => [x - gap - 0.12, x + gap + 0.12]), u - 0.15];
    for (let i = 0; i < ends.length; i += 2) {
      const [a, b] = [ends[i], ends[i + 1]], y = side * (v - 0.12), m = side * (v - 0.12 - deep), o = side * (v - 0.12 - deep - step), z = base;
      const lo = Math.min(y, m), hi = Math.max(y, m), l0 = Math.min(m, o), h0 = Math.max(m, o);
      if (empty && (i / 2 + (side > 0)) % 2) continue;
      kit.box([a, lo, z + up - 0.07], [b, hi, z + up], stick, { under: true }), kit.box([a, l0, z + 0.24], [b, h0, z + 0.3], stick, { under: true });
      kit.solid(a, Math.min(y, o), b, Math.max(y, o));
      if (empty) continue;
      // The hallway: a board wall on each side of the door.
      for (const [x, yes] of [[a, i > 0], [b, i < ends.length - 2]]) if (yes) sheet(kit, [[x, y, z - 0.1], [x, o, z - 0.1], [x, o, z + 1.95], [x, y, z + 1.95]], boards, "boards/pile");
      kit.fine(() => {
        for (let x = a + 0.3; x < b; x += 2) kit.beam([x, m, z - 0.05], [x, m, z + up - 0.07], 0.09, 0.09, pole);
        // Mats on the wall, two high and end to end, up to two feet from the eaves.
        const h = 2.75 * FOOT, long = 4.75 * FOOT;
        for (let x = a + 0.04; x < b - 0.3; x += long) for (const k of [0, 1]) {
          const c = Math.min(b - 0.04, x + long - 0.015), q = side * (v - 0.07 - 0.015 * k), s = z + up + 0.02 + k * (h - 0.08);
          if (s + h > top(q) - 0.2 || kit.chance(0.06)) continue;
          sheet(kit, [[x, q, s], [c, q, s], [c, q, s + h], [x, q, s + h]], kit.pick([mat, mat, "mat/tan"]), mat);
        }
        // Beds side by side, the sleepers with their sides to the fire, and what lies on the shelf.
        for (let x = a + 1; x < b - 0.9; x += 2.05) {
          const mid = (y + m) / 2;
          kit.box([x - 0.93, mid - 0.56, z + up], [x + 0.93, mid + 0.56, z + up + 0.05], kit.pick([mat, "mat/tan"]));
          if (kit.chance(0.7)) kit.beam([x - 0.78, mid - 0.45, z + up + 0.13], [x - 0.78, mid + 0.45, z + up + 0.13], 0.2, 0.16, kit.pick([mat, "plain/cream", "plain/slate", "mat/tan"]));
          if (kit.chance(0.35)) kit.box([x - 0.35, mid - 0.4, z + up + 0.05], [x + 0.85, mid + 0.4, z + up + 0.09], kit.pick(["plain/cream", "plain/slate", "plain/barn"]));
          if (kit.chance(0.45)) chest(kit, [x + 0.2, (m + y) / 2], z + 0.02, 0.42);
        }
        const s0 = side * (v - 0.2), s1 = side * (v - 0.2 - 3 * FOOT), high = side < 0 ? z + 2.3 : z + 1.75;
        for (let k = 0; k <= 5; k++) { const q = s0 + ((s1 - s0) * k) / 5; kit.beam([a, q, high], [b, q, high], 0.05, 0.05, pole); }
        for (let x = a + 0.5; x < b; x += 2.4) kit.beam([x, s1, high], [x, s1, top(s1) - 0.1], 0.025, 0.025, stick);
        for (let x = a + 0.4; x < b - 0.3; x += kit.between(0.5, 1.1)) {
          const q = (s0 + s1) / 2 + kit.between(-0.15, 0.15), r = kit.between(0.14, 0.24), t = high + 0.03;
          if (top(q) - t < 0.5) { if (kit.chance(0.6)) kit.beam([x - 0.3, q, t + 0.08], [x + 0.3, q, t + 0.08], 0.17, 0.15, kit.pick([mat, "mat/tan"])); continue; }
          if (kit.chance(0.6)) kit.lathe([x, q], [[r * 0.75, t], [r, t + r * 1.4], [r * 0.92, t + r * 1.4], [0, t + r * 1.15]], { sides: 9, skin: kit.pick(["mat/tan", "mat/brown", mat]) });
          else chest(kit, [x, q], t, 0.34);
        }
      });
    }
  }
  // A platform in the middle of the house, covered with clean mats, where the guests sat.
  if (!empty) {
    const a = post(((n - 1) >> 1)) - 1.2, y = v - 0.12 - deep - step;
    kit.box([a - 2.6, y - 1.3, base - 0.05], [a + 0.6, y, base + 0.42], stick), kit.solid(a - 2.6, y - 1.3, a + 0.6, y);
    kit.fine(() => { for (let x = a - 2.55; x < a + 0.3; x += 1.05) kit.box([x, y - 1.25, base + 0.42], [x + 1.02, y - 0.05, base + 0.46], x > a - 1.5 ? mat : "mat/tan"); });
  }
  // A fire for every two or three families, and the rack over it.
  for (const x of fires) {
    if (empty) { kit.fine(() => kit.cylinder([x, 0], g(x, 0) - 0.1, g(x, 0) + 0.04, 0.6, 0.4, { sides: 9, skin: "coal/grey" })); continue; }
    hearth(kit, [x, 0], 0.55), kit.solid(x - 0.35, -0.35, x + 0.35, 0.35), kit.smoke(x, 0, top(0) + 0.05, kit.between(0.28, 0.42));
    kit.beam([x - 0.8, 0.5, g(x, 0.5) + 0.12], [x + 0.8, 0.5, g(x, 0.5) + 0.12], 0.24, 0.24, dark);
    kit.fine(() => {
      const z = base + 2.28, inch = 16 * 0.0254;
      for (const s of [-1.75, 1.75]) kit.beam([x + s, -v + 0.4, z - 0.04], [x + s, v - 0.4, z - 0.04], 0.07, 0.07, pole);
      for (let k = -3; k <= 3; k++) kit.beam([x - 1.95, k * inch, z], [x + 1.95, k * inch, z], 0.045, 0.045, pole);
      for (let k = -3; k < 3; k++) for (let s = -1.6; s <= 1.6; s += 0.32) if (kit.chance(0.72)) salmon(kit, [x + s, (k + 0.5) * inch], z + 0.03, inch);
      // The strip below it with what is to be eaten next, and a towel of shredded bark.
      kit.beam([x - 0.9, 0.9, z - 0.75], [x + 0.9, 0.9, z - 0.75], 0.05, 0.02, stick);
      for (const s of [-0.85, 0.85]) kit.beam([x + s, 0.9, z - 0.75], [x + s, 0.9, z], 0.012, 0.012, stick);
      sheet(kit, [[x - 0.5, 0.9, z - 1.15], [x - 0.36, 0.9, z - 1.15], [x - 0.38, 0.9, z - 0.74], [x - 0.48, 0.9, z - 0.74]], "mat/brown", "mat/brown");
      roasting(kit, [x, 0], 3);
      basket(kit, [x + 1.1, 0.35], 0.2, 0.28), basket(kit, [x - 1.05, -0.4], 0.17, 0.22);
      // Mats to sit on.
      for (const s of [-1, 1]) for (const y of [-1.5, 1.5]) kit.box([x + s * 0.8 - 0.6, y - 0.35, g(x, y) + 0.03], [x + s * 0.8 + 0.6, y + 0.35, g(x, y) + 0.055], kit.pick([mat, "mat/tan"]));
    });
  }
  // A mat of cedar bark hangs in each door, drawn to one side.
  if (!empty) kit.fine(() => {
    for (const x of doors) { const z = g(x, -v); sheet(kit, [[x - gap, -v - 0.06, z + 0.12], [x - gap + 0.42, -v - 0.1, z + 0.1], [x - gap + 0.5, -v - 0.06, z + 1.84], [x - gap, -v - 0.06, z + 1.84]], "mat/brown", "mat/brown"); }
    // Along the front: canoe paddles, firewood of bark, mats laid out to dry, baskets.
    for (const x of [-u * 0.86, -u * 0.38, u * 0.22, u * 0.84]) {
      for (let i = 0; i < 5; i++) { const q = x + i * 0.2, z = g(q, -v - 0.3); kit.beam([q, -v - 0.42, z], [q + 0.05, -v - 0.13, z + 1.25], 0.03, 0.03, "plain/barn"), kit.beam([q + 0.05, -v - 0.13, z + 1.25], [q + 0.07, -v - 0.1, z + 1.65], 0.1, 0.02, "plain/barn"); }
      for (let i = 0; i < 9; i++) { const q = x + 1.6 + (i % 5) * 0.24, z = g(q, -v - 0.5) + 0.05 + 0.09 * Math.floor(i / 5); kit.beam([q, -v - 0.9, z], [q + 0.06, -v - 0.15, z + 0.02], 0.2, 0.06, "timber/pile"); }
      const z = g(x - 1.4, -v - 1.6) + 0.04;
      kit.box([x - 2.1, -v - 2, z - 0.02], [x - 0.65, -v - 1.16, z], mat), basket(kit, [x - 0.3, -v - 0.5], 0.23, 0.34);
    }
  });
  if (empty) kit.fine(() => {
    for (let i = 0; i < 26; i++) {
      const a = kit.between(0, 3.1), x = kit.between(-u, u) * 0.93, y = kit.between(-v, v) * 0.6, l = kit.between(0.6, 1.9), p = [x - l * Math.cos(a), y - l * Math.sin(a)], q = [x + l * Math.cos(a), y + l * Math.sin(a)];
      kit.beam([...p, g(...p) + 0.08], [...q, g(...q) + kit.between(0.06, 0.35)], 0.4, 0.05, cedar);
    }
  });
}
register("long-house", (kit, record, { q: { w, d } }) => longHouse(kit, w, d, false));
register("long-house-left", (kit, record, { q: { w, d } }) => longHouse(kit, w, d, true));

// Salmon in brine, in barrels made on the spot.
register("salmon-barrels", (kit, record, { q: { w, d } }) => {
  const r = 0.27, h = 0.78;
  for (let i = 0, x = -w / 2 + 0.3; x < w / 2 - 0.2; x += 0.58) for (let y = -d / 2 + 0.3; y < d / 2 - 0.2; y += 0.58, i++) {
    if (kit.chance(0.12)) continue;
    const z = kit.ground(x, y), p = [x + kit.between(-0.03, 0.03), y + kit.between(-0.03, 0.03)];
    kit.lathe(p, [[r * 0.86, z], [r, z + h * 0.35], [r, z + h * 0.65], [r * 0.86, z + h], [0, z + h - 0.02]], { sides: 9, skin: kit.pick(["boards/tan", "timber/plank"]) });
    kit.fine(() => { for (const k of [0.16, 0.76]) kit.cylinder(p, z + h * k, z + h * k + 0.06, r * 1.01, r * 1.01, { sides: 9, skin: "timber/pile", cap: false }); });
  }
});
