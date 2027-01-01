// Finds out for build.mjs what the houses with a model are from afar, for rough.js: the plain house of
// the record where that looks much like the model, else as few of the model's own faces as will do.
import { deflateRawSync } from "node:zlib";
import { grounds } from "./ground/squares.mjs";
import { survey } from "./layout.js";
import { Kit, Sink, raise } from "./town.js";
import { THIN, common, kindOf, pack, paintOf, plain, thin } from "./rough.js";

// What counts as alike: of the two outlines, seen from the front, from the side and from above, this
// share is common to both, or no more square metres than these belong to one alone. And in no place a whole
// square of so many metres is wrong, or a spire might float in the air and a hotel lose its turrets.
const ALIKE = 0.75, FEW = 30, GAP = 3;
// A shape of more triangles than this is longer than the code of its model, which is taken instead.
const LONG = 1500;
// What may be left out of a model, from much to little.
const STEPS = [THIN, [0.6, 0.3], [0.25, 0.1], [0, 0]], ROW = 8192;

// The three outlines of what lies in the sink, in squares of a metre. What is under the floor does not count.
export function outlines({ position: p, index, indices }, { q, floor }) {
  const views = [new Set(), new Set(), new Set()], spot = (i) => {
    const x = p[3 * i] - q.x, y = -p[3 * i + 2] - q.y;
    return [x * q.c + y * q.s, y * q.c - x * q.s, p[3 * i + 1] - floor];
  };
  for (let i = 0; i < indices; i += 3) {
    const corners = [0, 1, 2].map((k) => spot(index[i + k]));
    [[0, 2], [1, 2], [0, 1]].forEach(([h, v], n) => {
      const [[a, b], [c, d], [e, f]] = corners.map((at) => [at[h], at[v]]), whole = (c - a) * (f - b) - (e - a) * (d - b);
      if (Math.abs(whole) < 1e-6) return;
      const [left, right] = [Math.floor(Math.min(a, c, e)), Math.ceil(Math.max(a, c, e))], [low, high] = [Math.floor(Math.min(b, d, f)), Math.ceil(Math.max(b, d, f))];
      for (let x = left; x < right; x++) for (let y = n < 2 ? Math.max(0, low) : low; y < high; y++) {
        const X = x + 0.5, Y = y + 0.5, one = ((c - X) * (f - Y) - (e - X) * (d - Y)) / whole, two = ((e - X) * (b - Y) - (a - X) * (f - Y)) / whole;
        if (one >= 0 && two >= 0 && one + two <= 1) views[n].add(x * ROW + y);
      }
    });
  }
  return views;
}
const whole = (cells, size) => cells.values().some((cell) => {
  for (let i = 0; i < size * size; i++) if (!cells.has(cell + Math.floor(i / size) * ROW + (i % size))) return false;
  return true;
});
export const alike = (own, other, { share = ALIKE, few = FEW, gap = GAP } = {}) => own.every((cells, i) => {
  const wrong = cells.symmetricDifference(other[i]), all = cells.union(other[i]).size;
  return (wrong.size <= (1 - share) * all || wrong.size <= few) && !whole(wrong, gap);
});

// The paint that most of the walls and most of the roofs have.
function paints({ position: p, look, index, indices }) {
  const sums = { wall: new Map(), roof: new Map() };
  for (let i = 0; i < indices; i += 3) {
    const kind = kindOf(look[index[i]]);
    if (!kind) continue;
    const [a, b, c] = [0, 1, 2].map((k) => index[i + k] * 3), [u, v] = [b, c].map((to) => [0, 1, 2].map((k) => p[to + k] - p[a + k]));
    const paint = paintOf(look[a / 3]), area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    sums[kind].set(paint, (sums[kind].get(paint) ?? 0) + area);
  }
  const most = (sum) => [...sum].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return { wall: most(sums.wall), roof: most(sums.roof) };
}
// What lies in the sink, from the middle of the house and its floor, as rough.js keeps it. The corners come
// in the order in which the index asks for them.
function shapeOf({ position: p, face, look, bays, rest, life, index, indices }, { q, floor }, own) {
  const order = new Map(), places = Array.from(index.subarray(0, indices), (i) => order.get(i) ?? (order.set(i, order.size), order.size - 1)), from = [...order.keys()], middle = [q.x, floor, -q.y];
  const list = (of) => from.map((i) => of[i]);
  return {
    spot: from.flatMap((i) => middle.map((m, k) => Math.round((p[3 * i + k] - m) * 10))), face: from.flatMap((i) => [0, 1, 2, 3].map((k) => Math.round(face[4 * i + k] / 20))),
    look: list(look).map(common), bays: list(bays), rest: list(rest), life: list(life).map((v) => (v === own ? 0 : v)), index: places,
  };
}
const near = (v, to) => Math.round(v * to) / to;

// What pack() takes, for all records with a model. height is as for survey().
export function far(records, height) {
  const kit = new Kit(new Sink(1 << 15)), { sink } = kit, drawn = (draw) => (sink.reset(), draw(), sink);
  // The seeds go by all records.
  return survey(records, height).filter((e) => e.r.model).map((e) => {
    const own = outlines(drawn(() => raise(kit, e, false)), e), { x, y } = e.q, solids = kit.solids.map((box) => box.map((v) => near(v, 100)));
    const house = { id: e.r.id, ...paints(sink), solids, smokes: kit.smokes.map(([a, b, z, ...rest]) => [near(a - x, 100), near(b - y, 100), near(z - e.floor, 100), ...rest]), shape: null, model: null };
    // One that changed with the years does so from afar as well.
    const changes = sink.life.subarray(0, sink.count).some((v) => v !== kit.life);
    if (!changes && alike(own, outlines(drawn(() => (plain(kit, e, house), thin(sink, 0, 0))), e))) return house;
    for (const step of STEPS) {
      drawn(() => (raise(kit, e, false), thin(sink, 0, 0, step)));
      if (alike(own, outlines(sink, e))) break;
    }
    return sink.indices > 3 * LONG ? { ...house, model: e.r.model } : { ...house, shape: shapeOf(sink, e, kit.life) };
  });
}
export const packed = (data) => deflateRawSync(data, { level: 6 }).length;
// The file later/far.gz, unzipped. ground, first and measures are the files later/ground.gz, first/land.gz and later/known.gz.
export const file = (records, ground, first, measures) => pack(far(records, grounds(ground, first, measures).height), packed);
