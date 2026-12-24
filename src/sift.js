// What does not stand at the date never goes to the graphics card. Here faces and other
// things of a date are sorted, so that those that stand come first, each in its old order.
import { when } from "./time.js";

const EVER = 1e9;
// While the years glide past, all is drawn that is there, and the shader chooses.
export const gliding = () => when.now !== when.goal;

// Sorts things into those that stand in a year and the others, each in their order.
// Thing i has its first and last year at days[2 * at(i)]. The answer holds from the
// year `from` to before `to`.
export function sift(count, days, at, year) {
  const order = new Uint32Array(count);
  let alive = 0, rest = count, from = -EVER, to = EVER;
  for (let i = 0; i < count; i++) {
    const k = 2 * at(i), a = days[k], b = days[k + 1];
    if (a <= year) from = Math.max(from, a);
    else to = Math.min(to, a);
    if (b <= year) from = Math.max(from, b);
    else to = Math.min(to, b);
    if (year >= a && year < b) order[alive++] = i;
    else order[--rest] = i;
  }
  order.subarray(alive).reverse();
  return { order, alive, from, to };
}

// Keeps the count of what stands. Sorts only when the date has passed a first or last
// year of these things, and never before the first of them.
export function dated(days, sort) {
  let first = Infinity, now = null;
  for (let i = 0; i < days.length; i += 2) first = Math.min(first, days[i]);
  return (year) => {
    if (year < first) return 0;
    if (!now || (!(year >= now.from && year < now.to) && !gliding())) now = sort(year);
    return year >= now.from && year < now.to ? now : null;
  };
}
// The faces of a geometry that has the days of each corner. The answer is how many are
// drawn. The first `tops` faces can be drawn without the rest. Who has a copy of the index
// in its first order gives it as `whole`.
export function faces(geometry, tops = Infinity, whole = null) {
  const { index, attributes: { life } } = geometry, all = index.count / 3;
  const count = dated(life.array, (year) => {
    whole ??= index.array.slice();
    const now = sift(all, life.array, (i) => whole[3 * i], year);
    now.far = 0;
    for (let i = 0; i < all; i++) {
      const f = now.order[i];
      for (let k = 0; k < 3; k++) index.array[3 * i + k] = whole[3 * f + k];
      now.far += i < now.alive && f < tops;
    }
    index.needsUpdate = true;
    return now;
  });
  return (year, whole = true) => {
    const now = count(year), n = now === 0 ? 0 : !now ? all : whole ? now.alive : now.far;
    geometry.setDrawRange(0, 3 * n);
    return n;
  };
}
