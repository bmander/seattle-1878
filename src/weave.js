// A surface in few bytes. Its triangles come in the order in which they grow out of the first
// one: always beyond the oldest open edge. Then one step of five says all about a triangle, and
// the corners have their numbers in the order in which they turn up. The build does this for the
// ground of Beacon Hill, whose triangles share their edges and all turn the same way.
const NONE = 0, NEW = 1, BACK = 2, ON = 3, FAR = 4; // beyond an edge: nothing, a new corner, that of the edge before or after it, or any other

// Walks over the surface. ask(a, b, back, on, across) gives [step, corner] for what lies beyond the
// edge from a to b, whose triangle has its third corner across, and start() the corners of the next triangle to begin with, or null.
function grow(ask, start, face) {
  // Open edges as numbers: their two corners and their neighbours around the hole.
  const from = [], to = [], across = [], before = [], after = [], open = [];
  const edge = (a, b, c) => (from.push(a), to.push(b), across.push(c), before.push(0), after.push(0), open.push(1), from.length - 1);
  const link = (e, f) => ((after[e] = f), (before[f] = e));
  let next = 0;
  for (let first; (first = start()); ) {
    const [a, b, c] = first, round = [edge(b, a, c), edge(a, c, b), edge(c, b, a)];
    face(a, b, c);
    link(round[0], round[1]), link(round[1], round[2]), link(round[2], round[0]);
    for (; next < from.length; next++) {
      if (!open[next]) continue;
      const a = from[next], b = to[next], p = before[next], n = after[next], [step, v] = ask(a, b, from[p], to[n], across[next]);
      if (step === NONE) continue;
      open[next] = 0;
      face(a, b, v);
      const one = step === BACK ? null : edge(a, v, b), two = step === ON ? null : edge(v, b, a);
      // The triangle closes the edge before or after this one, or puts two in the place of one.
      const west = step === BACK ? before[p] : p, east = step === ON ? after[n] : n;
      if (step === BACK) open[p] = 0;
      if (step === ON) open[n] = 0;
      if (one !== null && two !== null) link(one, two);
      link(west, one ?? two), link(two ?? one, east);
    }
  }
}

// The corners of the triangles as [a, b, c, a, b, c, ...]. Gives the steps, the numbers that they
// need besides, and the old number of each corner in its new order.
export function weave(index) {
  const n = index.length / 3, beyond = new Map(), key = (a, b) => a * 2 ** 26 + b, done = new Uint8Array(n), steps = [], numbers = [], order = [], place = new Map();
  for (let i = 0; i < 3 * n; i++) {
    const k = key(index[i], index[i % 3 === 2 ? i - 2 : i + 1]);
    if (beyond.has(k)) throw Error("Two triangles have one edge");
    beyond.set(k, i);
  }
  const known = (v) => place.has(v) || (place.set(v, order.length), order.push(v), false), named = (v) => (known(v) ? numbers.push(place.get(v) + 1) : numbers.push(0));
  let at = 0;
  grow((a, b, back, on) => {
    const i = beyond.get(key(a, b)), t = i === undefined ? -1 : Math.floor(i / 3);
    if (t < 0 || done[t]) return steps.push(NONE), [NONE];
    done[t] = 1;
    const v = index[3 * t + ((i + 2) % 3)], step = v === back ? BACK : v === on ? ON : known(v) ? FAR : NEW;
    if (step === FAR) numbers.push(place.get(v));
    steps.push(step);
    return [step, v];
  }, () => {
    while (at < n && done[at]) at++;
    if (at === n) return null;
    done[at] = 1;
    const first = [...index.slice(3 * at, 3 * at + 3)];
    first.forEach(named);
    return first;
  }, () => {});
  return { steps, numbers, order };
}
// The triangles again, with the new numbers of their corners, and the three corners beside each of
// those that lies beyond an edge: the two of the edge and the one across.
export function unweave(steps, numbers, triangles, many) {
  const index = new Uint32Array(3 * triangles), beside = new Int32Array(3 * many).fill(-1);
  let corners = 0, step = 0, number = 0, at = 0;
  grow((a, b, back, on, across) => {
    const s = steps[step++];
    if (s === NEW) beside[3 * corners] = a, beside[3 * corners + 1] = b, beside[3 * corners + 2] = across;
    return [s, s === NEW ? corners++ : s === BACK ? back : s === ON ? on : s === FAR ? numbers[number++] : 0];
  }, () => at === index.length ? null : [0, 1, 2].map(() => (numbers[number++] || ++corners) - 1), (a, b, c) => {
    index[at++] = a, index[at++] = b, index[at++] = c;
  });
  return { index, beside };
}
