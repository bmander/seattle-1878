// One step on foot: ahead, along what stands in the way, or over the edge of a street.
//
// The later streets are levelled across the slopes of the town, up to 2.4 m into them or above
// them, and nobody knows what their edges looked like. They are drawn upright, and from above one
// does not see them at all. So nobody has to look for a way around: one climbs up or lets oneself down.
const { abs, cos, sin, hypot, ceil } = Math;

// Metres that one climbs at most. Higher ones are bluffs.
export const TALL = 5;
const REACH = 0.6; // metres to look ahead for the ground beyond an edge
const PACE = 0.14; // the longest step that is tried at once
const TURNED = 0.6; // an edge ahead is one that lies ahead this far to both sides as well

// Earth that was graded for a street. Not what stands on posts, and no yard that a wall holds.
const street = (zone) => !!zone && ["road", "walk", "cross", "bank"].includes(zone.kind) && !zone.record.trestle;
const barred = (zone) => !!zone && !street(zone) && !(zone.kind === "yard" && !zone.record.walled && zone.record.bank !== 0);

// Where one stands after climbing over the edge of a street ahead, as [x, y], or null.
// (u, v) is the way one goes, one metre long.
export function over(terrain, x, y, u, v) {
  const { surface, earth } = terrain;
  if (!surface) return null;
  // The floors of a house have stairs.
  const outdoors = (a, b) => terrain.height(a, b) === earth(a, b), zone = (a, b) => surface(a, b)?.zone;
  const from = terrain.height(x, y), here = zone(x, y);
  if (!Number.isFinite(from) || barred(here) || !outdoors(x, y)) return null;
  for (let d = 0.05; d <= REACH; d += 0.05) {
    const a = x + u * d, b = y + v * d;
    if (!terrain.valid(a, b)) return null;
    const there = zone(a, b), high = terrain.height(a, b);
    if (barred(there) || !outdoors(a, b) || !(abs(high - from) <= TALL)) return null;
    if (terrain.clear(x, y, a, b)) continue;
    if (!street(here) && !street(there)) return null;
    // A little farther on, off the very edge.
    const [p, q] = [a + u * 0.25, b + v * 0.25];
    return terrain.clear(a, b, p, q) ? [p, q] : [a, b];
  }
  return null;
}

// A step of (dx, dy) from (x, y). Gives { at, climb }, where one comes to and how many metres one
// has climbed over an edge, or null if there is no way on.
export function step(terrain, x, y, dx, dy) {
  // A new date can raise a house around the walker, who may then walk out of it.
  const inside = !terrain.valid(x, y);
  const goes = ([a, b]) => (a !== x || b !== y) && (terrain.clear(x, y, a, b) || (inside && Number.isFinite(terrain.height(a, b))));
  const ahead = [x + dx, y + dy], along = [[x + dx, y], [x, y + dy]];
  if (goes(ahead)) return { at: ahead, climb: 0 };
  const far = hypot(dx, dy), u = dx / far, v = dy / far, top = !inside && far ? over(terrain, x, y, u, v) : null;
  const beside = along.find(goes);
  // Who goes along an edge goes on along it.
  if (top && (!beside || [TURNED, -TURNED].every((t) => over(terrain, x, y, u * cos(t) - v * sin(t), u * sin(t) + v * cos(t)))))
    return { at: top, climb: terrain.height(...top) - terrain.height(x, y) };
  return beside ? { at: beside, climb: 0 } : null;
}

// The way of (dx, dy) in such steps. It ends at an edge that was climbed, for that takes a moment.
export function stride(terrain, x, y, dx, dy) {
  const n = ceil(hypot(dx, dy) / PACE);
  let at = [x, y];
  for (let i = 0; i < n; i++) {
    const next = step(terrain, ...at, dx / n, dy / n);
    if (!next) break;
    at = next.at;
    if (next.climb) return next;
  }
  return { at, climb: 0 };
}
