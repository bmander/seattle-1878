// What the wood is good for. Many sizes are wanted at once, and a log is cut for whatever it
// yields best: the sawyer chooses the thickness of every cut, the edgerman rips a wide board
// into several, and the tally man counts each piece to the order that it fits. What fits
// none goes into the stock of the yard. No drawing here, and nothing is moved.
import { widths } from "./millControls.js";
import { foot, inch } from "./millPlan.js";
import { KERF, THIN } from "./sawing.js";
const { abs, floor, hypot, max, min, sqrt } = Math;

const RIPS = 6.2; // inches, the thickest that the edger takes
export const SIDE = [1, 1.5, 2, 3, 4]; // what boards come off a log in, beside the heavy timbers
const NARROW = 4; // inches, and no narrower for the stock
const like = (thick, q) => abs(thick - q.thick) < 0.3;
// What a foot of board for the stock is worth, against one that is ordered. Nobody asks for odd sizes.
const stock = (thick) => (like(thick, { thick: 1.5 }) ? 0.15 : 0.3);

// The piece that a finished size counts for.
export const same = (size, q, strict) => !size.wany && size.thick === q.thick && size.wide === q.wide && size.long === q.long && (strict ? !!q.dressed === !!size.dressed : !q.dressed || size.dressed);

// The widest size that is still wanted and lies in a board of so many inches and feet. left
// says how many pieces of each order are still to be sawn. exact is for a board that has its
// width already.
export function suits(left, thick, room, feet, exact = false) {
  let best = null;
  for (const [q, n] of left) {
    if (n <= 0 || !like(thick, q) || q.wide > room || q.long > feet) continue;
    if ((exact || thick > RIPS) && room >= q.wide + 1) continue;
    if (!best || q.wide > best.wide || (q.wide === best.wide && q.long > best.long)) best = q;
  }
  return best;
}
// Takes the pieces of such a board off what is left to saw.
function count(left, q, feet) {
  const n = min(left.get(q), floor(feet / q.long));
  left.set(q, left.get(q) - n);
  return n;
}
export const claim = (left, thick, wide, feet) => { const q = suits(left, thick, wide, feet, true); if (q) count(left, q, feet); return q; };

// A sawn face, in inches, as it counts for a piece so thick. A heavy timber may keep a little bark.
export const clean = (thick, room) => room + (thick > RIPS ? 0.75 : 0.1);

// Into what widths a board is ripped, one after the other, and what that is worth. Every
// width that is found is taken off left.
export function rip(left, thick, room, feet) {
  const cuts = [];
  let worth = 0;
  while (room >= widths[0]) {
    const q = suits(left, thick, room, feet);
    const wide = q?.wide ?? (thick > RIPS ? floor(room) : widths.findLast((w) => w <= room));
    if (!q && wide < NARROW) break;
    const n = q ? count(left, q, feet) : 0, all = (thick * wide * feet) / 12, sold = q ? (n * q.thick * q.wide * q.long) / 12 : 0;
    worth += sold * (q?.weight ?? 1) + (all - sold) * stock(thick);
    cuts.push({ q, wide });
    room -= wide + THIN / inch;
  }
  return { cuts, worth };
}

// The best row of boards from one place in a log outward. face(x) is how many inches a sawn
// face at x is wide without bark, thicks what may be cut, end where the row has to end. Without
// an end it stops wherever a slab is best, short of most. The list runs from the inside out.
export function row(left, feet, from, { face, thicks = SIDE, end = null, most = Infinity }) {
  const known = new Map(), faces = new Map(), at = (x) => { const k = Math.round(x * 1e4); if (!faces.has(k)) faces.set(k, face(x)); return faces.get(k); };
  const worths = new Map();
  const worth = (thick, bare) => { const room = clean(thick, bare), k = thick * 1000 + floor(room * 4 + 0.05); if (!worths.has(k)) worths.set(k, rip(new Map(left), thick, floor(room * 4 + 0.05) / 4, feet).worth); return worths.get(k); };
  const best = (x) => {
    const k = Math.round(x * 1e4);
    if (known.has(k)) return known.get(k);
    let it = end === null ? { value: 0 } : abs(x - end) < 0.0025 ? { value: 0 } : null;
    known.set(k, it);
    if (!(end !== null && it)) for (const thick of thicks) {
      const nx = x + KERF + thick * inch;
      if (nx > (end ?? most) + 0.0025) continue;
      const value = worth(thick, min(at(x + KERF), at(nx)));
      if (end === null && !value) continue;
      const rest = best(nx);
      if (rest && (!it || rest.value + value > it.value + 1e-9)) it = { value: rest.value + value, thick, next: nx };
    }
    known.set(k, it);
    return it;
  };
  if (!best(from)) return null;
  const boards = [];
  for (let x = from, it = best(x); it.next; it = best(x)) {
    boards.push({ thick: it.thick, room: min(at(x + KERF), at(it.next)) });
    x = it.next;
  }
  return { boards, value: best(from).value };
}

// How to open a log of this radius: straight through into planks for the edger, or first
// round a cant that is as thick as some order is wide. It is tried out on a round log for each
// order, and the one that brings the most is taken.
export function choose(left, r, feet) {
  const chord = (x) => (abs(x) < r ? (2 * sqrt(r * r - x * x)) / inch : 0), most = r - KERF - 0.035;
  const price = (rows) => { const now = new Map(left); let sum = 0; for (const { thick, room } of rows.flat()) sum += rip(now, thick, clean(thick, room), feet).worth; return sum; };
  const side = (from, face) => row(left, feet, from, { face, most }).boards;
  const planks = side(0.02, chord);
  let best = { cant: false, thick: 2, wide: 0, value: price([planks, planks]) };
  const tried = new Set();
  for (const [q, n] of left) {
    const W = q.wide * inch, T = q.thick * inch, key = `${q.thick}x${q.wide}`;
    if (n <= 0 || tried.has(key) || q.long > feet || q.wide < 6 || r < W / 2 + 0.03 || (q.thick > 4 && hypot(W, T) / 2 > r)) continue;
    tried.add(key);
    const narrow = (x) => min(q.wide, chord(x)), slabs = side(W / 2, chord), heavy = q.thick > 4;
    const slices = side(heavy ? T / 2 : 0.02, narrow), value = 1.04 * price([heavy ? [{ thick: q.thick, room: q.wide }] : [], slices, slices, slabs, slabs]);
    if (value > best.value) best = { cant: true, thick: q.thick, wide: q.wide, value };
  }
  return best;
}
export const wantedThick = (left) => [...new Set([...left].filter(([, n]) => n > 0).map(([q]) => q.thick))].sort((a, b) => a - b);
export const standard = (wide) => widths.some((w) => abs(w - wide) < 0.2);
export const forStock = (room) => max(0, room) >= NARROW;
