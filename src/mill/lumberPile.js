import { DECK, foot, inch } from "./millPlan.js";
// How the lumber of a bill lies on the wharf, in the frame of the mill. Every size has its
// place in one of seven stacks, because a carpenter asks for joists and not for whatever
// comes first. A lot goes on top of what is there already. Sticks lie between the courses.
// Everything is worked out here without a picture, and wharfPile.js draws it.
const { floor, hypot, max, min } = Math;

// The open deck beside the wide east door. Two rows of stacks with a lane between them, for a
// wagon to stand in. All ends that face the lane are even. at is that end and the middle of
// the stack, way where the stack runs from there.
const WEST = 70.2, EAST = 72.8, WIDE = 48 * inch;
export const LANE = [WEST, EAST];
export const stacks = [
  // The longest lie farther back, so that a team can swing round them out of the lane.
  { name: "timbers", at: [EAST + 0.85, 14.2], way: 1, takes: (q) => q.thick > 2 },
  { name: "joists", at: [EAST, 7.9], way: 1, takes: (q) => q.thick === 2 && q.wide > 6 },
  { name: "studs", at: [WEST, 7.9], way: -1, takes: (q) => q.thick === 2 && q.wide < 6 },
  { name: "rafters", at: [EAST, 10], way: 1, takes: (q) => q.thick === 2 },
  { name: "rough boards", at: [WEST, 10], way: -1, takes: (q) => !q.dressed },
  { name: "planed boards", at: [WEST, 12.1], way: -1, takes: (q) => q.dressed },
  { name: "planed boards", at: [EAST, 12.1], way: 1, takes: (q) => q.dressed },
];
const HIGH = 1.55; // a stack of its own kind beside it takes what goes above this
const BEARER = 4 * inch, STICK = inch, EVERY = 4; // courses from one row of sticks to the next
// The planer takes an eighth of an inch from each face.
const size = (q) => [q.thick * inch, q.wide * inch].map((d) => d - (q.dressed ? inch / 8 : 0));

// The lots one after the other, each with its pieces and sticks as { stack, box: [s0, s1, l0,
// l1, z0, z1] } in the order in which they are laid. Other places than the wharf may be given,
// each on the height z, across for a stack that runs along l. count says how much of a lot is there.
export function lay(lines, stacked, { count = (i) => lines[i].lot, places = stacks } = {}) {
  const tops = places.map(({ z = DECK }) => ({ from: z, z, long: 0 })), laid = [];
  const put = ({ across }, [a0, a1, c0, c1, z0, z1]) => (across ? [c0, c1, a0, a1, z0, z1] : [a0, a1, c0, c1, z0, z1]);
  for (const i of stacked) {
    const q = lines[i], [thick, wide] = size(q), long = q.long * foot, across = max(1, floor((WIDE + 0.01) / (q.wide * inch)));
    const open = places.flatMap((stack, k) => (stack.takes(q) ? [k] : [])), first = places[open[0]].name;
    const mine = open.filter((k) => places[k].name === first), lot = { line: i, items: [] };
    let left = count(i), k = mine[0], row = 0;
    const sticks = (deep) => {
      const { at: [s, l], way, foot: low = 0 } = places[k], top = tops[k], reach = top.long ? min(top.long, long) : long;
      for (const part of [0.07, 0.5, 0.93]) {
        const x = s + way * reach * part;
        lot.items.push({ stack: k, stick: true, box: put(places[k], [x - deep / 2, x + deep / 2, l - WIDE / 2 - 0.02, l + WIDE / 2 + 0.02, top.z - (top.z === top.from ? low : 0), top.z + deep]) });
      }
      top.z += deep;
    };
    while (left) {
      const next = mine.find((j) => tops[j].z - tops[j].from < HIGH) ?? mine.at(-1);
      if (!row || next !== k) [k, row] = [next, 0];
      const { at: [s, l], way } = places[k], top = tops[k], n = min(left, across);
      if (row % EVERY === 0) sticks(top.z === top.from ? BEARER : STICK);
      // A course that is not full is spread out, so that the next one lies level on it.
      const step = n > 1 ? (WIDE - wide) / (n - 1) : 0, from = n > 1 ? l - WIDE / 2 : l - wide / 2;
      for (let j = 0; j < n; j++) lot.items.push({ stack: k, box: put(places[k], [min(s, s + way * long), max(s, s + way * long), from + j * step, from + j * step + wide, top.z, top.z + thick]) });
      top.z += thick;
      top.long = long;
      left -= n;
      row++;
    }
    if (lot.items.length) laid.push(lot);
  }
  return laid;
}
// The room that each stack takes up on the deck, for whoever walks there.
export function footprints(laid) {
  const boxes = new Map();
  for (const { items } of laid) for (const { stack, box: [s0, s1, l0, l1] } of items) {
    const b = boxes.get(stack) ?? [Infinity, -Infinity, Infinity, -Infinity];
    boxes.set(stack, [min(b[0], s0), max(b[1], s1), min(b[2], l0), max(b[3], l1)]);
  }
  return [...boxes.values()];
}
// How far a point is from such a box, and whether boxes stop somebody on the way to a point.
// Whoever stands in one already, because it has just come, may walk off.
export const beside = (s, l, [s0, s1, l0, l1]) => hypot(max(0, s0 - s, s - s1), max(0, l0 - l, l - l1));
export const blocks = (boxes, to, from) => boxes.some((box) => beside(...to, box) < 0.29 && beside(...from, box) >= 0.29);
