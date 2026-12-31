// What does not stand at the date never goes to the graphics card. Here faces and other
// things of a date are sorted, so that those that stand come first, each in its old order.
import { passing } from "./passing.js";
import { when } from "./time.js";

export const EVER = 1e9;
const NONE = { alive: 0, far: 0 };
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

// Rows of `size` numbers in another order, or some of them.
export function rows(array, size, order) {
  const list = new array.constructor(size * order.length);
  for (let i = 0, at = 0; i < order.length; i++) for (let k = size * order[i], end = k + size; k < end;) list[at++] = array[k++];
  return list;
}

// How many of these things are drawn. Sorts only when the date has passed a first or last
// year of them, and never before the first. The answer has the number `alive`, and what
// else `sort` gives. For one that is not sorted yet all are drawn.
export function dated(days, sort, all) {
  let first = Infinity, now = null;
  for (let i = 0; i < days.length; i += 2) first = Math.min(first, days[i]);
  return (year) => {
    if (year < first) return NONE;
    if (!now || (!(year >= now.from && year < now.to) && !gliding())) now = sort(year);
    return year >= now.from && year < now.to ? now : all;
  };
}
// The faces of a geometry that has the days of each corner. The answer is how many are
// drawn. The first `tops` faces can be drawn without the rest. The first order of the index stays,
// for whoever has asked for its array before, and the sorted one is there only on its way to the card.
export function faces(geometry, tops = Infinity) {
  const { index, attributes: { life } } = geometry, whole = index.array, all = index.count / 3;
  let last = null;
  const sorted = (year) => {
    const now = sift(all, life.array, (i) => whole[3 * i], (last = year)), list = rows(whole, 3, now.order);
    now.far = 0;
    for (let i = 0; i < now.alive; i++) now.far += now.order[i] < tops;
    now.order = null;
    return { now, list };
  };
  passing(index, () => (last === null ? whole : sorted(last).list));
  const count = dated(life.array, (year) => {
    const { now, list } = sorted(year);
    index.array = list;
    index.needsUpdate = true;
    return now;
  }, { alive: all, far: all });
  return (year, sides = true) => {
    const { alive, far } = count(year), n = sides ? alive : far;
    geometry.setDrawRange(0, 3 * n);
    return n;
  };
}
