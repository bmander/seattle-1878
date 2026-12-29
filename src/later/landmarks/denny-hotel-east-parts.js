// Houses that a photograph shows from one or two sides, for the files denny-hotel-east-*.js beside this one.
//
// The plan, the heights and the wings are those of the record. The openings and chimneys were read in the
// scans by seattle/fits/fit_denny_hotel_east.py, which writes data/later/denny-hotel-east/<part>.json: for a
// side of a block [middle along the wall, sill, width, height, kind], in metres. A side without any is not
// in sight. It gets windows by the rule of the stock houses, and they are a guess.
import { mass } from "../mass.js";
import { masses } from "../plan.js";
import { porchesOf } from "../houses.js";
import { door, opening } from "./church-parts.js";

export const SHINGLE = "roof/shingle";
export const wallOf = (m, side) => ({ front: [[m.l, m.f], [m.r, m.f]], right: [[m.r, m.f], [m.r, m.b]], back: [[m.r, m.b], [m.l, m.b]], left: [[m.l, m.b], [m.l, m.f]] })[side];
export const long = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// One opening by its kind: a sash window of two lights, or
//   d door   g door with glass   x dark hole   s one pane   p two sashes side by side   q four panes   t three side by side   v louvres
export function hole(kit, [a, b], [x, y, w, h, kind = ""], look) {
  const { trim, lit = 0.25, hood = true, paint = "brown" } = look, ring = Math.min(0.13, w * 0.16);
  if (kind === "d" || kind === "g") return door(kit, a, b, { x, y, w, h: h - (h > 2.3 ? 0.35 : 0.02), light: h > 2.3 ? 0.35 : 0.02, trim, ring: 0.12, paint: kind === "g" ? "slate" : paint });
  if (kind === "x") {
    const p = kit.onWall(a, b);
    return void kit.plane([p(x - w / 2, y, 0.03), p(x + w / 2, y, 0.03), p(x + w / 2, y + h, 0.03), p(x - w / 2, y + h, 0.03)], "plain/black");
  }
  const bars = { s: [1, 1], p: [2, 2], q: [2, 2], t: [3, 2], v: [1, 6] }[kind] ?? [1, 2];
  opening(kit, a, b, { x, y, w, h, trim, ring, bars, lit: kind === "v" ? 0 : lit });
  kit.fine(() => {
    const p = kit.onWall(a, b), t = "plain/" + trim;
    if (kind === "p" || kind === "t") for (let i = 1, n = bars[0]; i < n; i++) kit.bar(p, x - w / 2 + (i * w) / n - 0.06, x - w / 2 + (i * w) / n + 0.06, y, y + h, 0.08, t);
    if (hood && h > 1.1) kit.bar(p, x - w / 2 - ring - 0.07, x + w / 2 + ring + 0.07, y + h + ring, y + h + ring + 0.09, 0.15, t);
  });
}
// A board along a wall.
export const course = (kit, wall, z, high, out, skin) => kit.fine(() => kit.bar(kit.onWall(...wall), 0, long(wall), z, z + high, out, skin));
// A chimney with a cap, from the roof up to z.
export function flue(kit, u, v, foot, z, wide = 0.55, skin = "brick/darkbrick") {
  const w = Math.max(0.42, Math.min(0.95, wide - 0.1));
  kit.chimney([u, v], foot, z, { wide: w, deep: Math.min(w, 0.6), skin });
}
// The wide windows of a shop under an awning, from x0 to x1 along a wall. z is the edge of the cloth at the wall.
export function shop(kit, wall, x0, x1, z, { trim = "white", cloth = "canvas/canvas", out = 1.9, drop = 1.1, doors = 1, tall = 2.5 } = {}) {
  const n = Math.max(1, Math.round((x1 - x0) / 2.2)), each = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * each;
    if (i === n >> 1 && doors) hole(kit, wall, [x, 0, Math.min(1.2, each - 0.3), tall, "g"], { trim });
    else hole(kit, wall, [x, 0.5, each - 0.35, tall - 0.5, "q"], { trim, lit: 0.4, hood: false });
  }
  if (cloth) {
    const p = kit.onWall(...wall);
    kit.plane([p(x0, z - drop, out), p(x1, z - drop, out), p(x1, z, 0.05), p(x0, z, 0.05)], cloth);
  }
}
// A lean roof on posts before a wall, open to the sides named. The floor is at `deck`.
export const porchOn = (kit, rect, open, more) => kit.veranda(rect, { open: Object.fromEntries(open.map((s) => [s, true])), skin: SHINGLE, foot: "boards", steps: open[0], ...more });

// The model of one house. `more` says what the numbers do not:
//   over     how far the roof stands out         skin, foot, on    roof, footing, boards
//   blank    sides in sight without an opening    hide             blocks to leave out of the walls, for draw()
//   belts    heights of boards round the walls in sight
//   porch    the style of the porches of the record, false for none
//   draw     (kit, h) adds more. h has the blocks, the record, trim, and wall(side, block)
export function measured(data, more = {}) {
  return (kit, record, plan) => {
    const trim = record.trim ?? "white", paint = record.paint ?? "white", { over = 0.4, foot = "boards", on = "clapboard", skin = SHINGLE, lit = 0.25, hood = true, belts = [], blank = [], porch = "plain", scales } = more;
    const seen = new Set([...Object.keys(data.sides), ...blank].map((s) => (s.includes(":") ? s : s + ":0")));
    const blocks = masses(plan, { trim, over, skin }).map((m, i) => (more.shape ? mass({ ...m, ...more.shape(m, i) }) : m));
    const plain = kit.facade({ on, paint, trim, bays: 0, corners: true, foot, belts: false, scales });
    const guess = (s) => ({ ...plain, storeys: s.mass.storeys, first: s.mass.first, bays: Math.max(1, Math.round(s.long / 3)), window: "cottage", lit: 0.3 });
    const wall = (side, k = 0) => wallOf(blocks[k], side);
    kit.body(blocks, { dress: (s) => (seen.has(s.side + ":" + blocks.indexOf(s.mass)) ? plain : guess(s)) });
    for (const [key, rows] of Object.entries(data.sides)) {
      const [side, k] = key.split(":");
      for (const row of rows) hole(kit, wall(side, +(k ?? 0)), row, { trim, lit, hood, paint: more.door });
    }
    for (const [u, v, z, wide] of data.smoke ?? []) flue(kit, u, v, Math.max(0.5, blocks[0].high * 0.8), z, wide, more.brick);
    for (const side of seen) {
      const [name, k] = side.split(":");
      if (blocks[k]) for (const z of belts) if (z < blocks[k].high) course(kit, wallOf(blocks[k], name), z - 0.08, 0.16, 0.06, "plain/" + trim);
    }
    if (porch) porchesOf(kit, plan, blocks, { trim, roof: skin, porchStyle: porch, under: foot }, null);
    more.draw?.(kit, { blocks, record, plan, trim, paint, plain, wall, t: "plain/" + trim, m: blocks[0] });
  };
}
