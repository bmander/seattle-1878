// Convex polygons with a mark on each edge, cut by lines. A polygon is a flat
// list x, y, mark, x, y, mark, … counterclockwise. The mark belongs to the edge that
// starts at the point: 0 a seam, 1 an outer edge, 2 a kerb, 3 a cut along something else.
export const SEAM = 0, EDGE = 1, KERB = 2, CUT = 3;
const TINY = 1e-7;

// The two sides of a line through (a, b) in the direction (dx, dy): first what lies
// left of it, then what lies right. A side without area is null. The new edges get the
// marks left and right.
export function split(poly, a, b, dx, dy, left = SEAM, right = SEAM) {
  const n = poly.length, reach = Math.hypot(dx, dy) || 1;
  let most = -Infinity, least = Infinity;
  const side = [];
  for (let i = 0; i < n; i += 3) {
    let s = (dx * (poly[i + 1] - b) - dy * (poly[i] - a)) / reach;
    if (Math.abs(s) < TINY) s = 0;
    side.push(s);
    if (s > most) most = s;
    if (s < least) least = s;
  }
  if (least >= 0) return [poly, null];
  if (most <= 0) return [null, poly];
  const l = [], r = [];
  for (let i = 0, k = 0; i < n; i += 3, k++) {
    const j = i + 3 === n ? 0 : i + 3, p = side[k], q = side[j / 3], x = poly[i], y = poly[i + 1], mark = poly[i + 2];
    if (p > 0) l.push(x, y, mark);
    else if (p < 0) r.push(x, y, mark);
    else {
      // On the line: the edge that starts here goes along it, or into one of the halves.
      l.push(x, y, q > 0 ? mark : left);
      r.push(x, y, q < 0 ? mark : right);
    }
    if ((p > 0 && q < 0) || (p < 0 && q > 0)) {
      const t = p / (p - q), u = x + (poly[j] - x) * t, v = y + (poly[j + 1] - y) * t;
      l.push(u, v, p > 0 ? left : mark);
      r.push(u, v, p > 0 ? mark : right);
    }
  }
  return [l.length >= 9 ? l : null, r.length >= 9 ? r : null];
}

export function area(poly) {
  let sum = 0;
  for (let i = 0, n = poly.length; i < n; i += 3) {
    const j = i + 3 === n ? 0 : i + 3;
    sum += poly[i] * poly[j + 1] - poly[j] * poly[i + 1];
  }
  return sum / 2;
}

export function holds(poly, x, y, room = 1e-6) {
  for (let i = 0, n = poly.length; i < n; i += 3) {
    const j = i + 3 === n ? 0 : i + 3, dx = poly[j] - poly[i], dy = poly[j + 1] - poly[i + 1];
    if (dx * (y - poly[i + 1]) - dy * (x - poly[i]) < -room * (Math.abs(dx) + Math.abs(dy))) return false;
  }
  return true;
}

export function box(poly) {
  let l = Infinity, b = Infinity, r = -Infinity, t = -Infinity;
  for (let i = 0; i < poly.length; i += 3) {
    l = Math.min(l, poly[i]), r = Math.max(r, poly[i]);
    b = Math.min(b, poly[i + 1]), t = Math.max(t, poly[i + 1]);
  }
  return [l, b, r, t];
}

// The parts of poly outside the convex shape, and the part inside. The cut edges of
// the outer parts get the mark.
export function carve(poly, shape, mark = SEAM) {
  const outside = [];
  let rest = poly;
  for (let i = 0, n = shape.length; i < n && rest; i += 3) {
    const j = i + 3 === n ? 0 : i + 3;
    const [inner, outer] = split(rest, shape[i], shape[i + 1], shape[j] - shape[i], shape[j + 1] - shape[i + 1], SEAM, mark);
    if (outer) outside.push(outer);
    rest = inner;
  }
  return rest && area(rest) > 1e-4 ? [outside, rest] : [[poly], null];
}

// A list of polygons cut at each of the lines x = v (along 0) or y = v (along 1).
export function slice(polys, lines, along) {
  if (!lines.length) return polys;
  const out = [];
  for (const poly of polys) {
    let least = Infinity, most = -Infinity, rest = poly;
    for (let i = along; i < poly.length; i += 3) least = Math.min(least, poly[i]), most = Math.max(most, poly[i]);
    // The first line past the low end.
    let i = 0, j = lines.length;
    while (i < j) {
      const m = (i + j) >> 1;
      if (lines[m] <= least + 1e-6) i = m + 1;
      else j = m;
    }
    for (; i < lines.length && rest && lines[i] < most - 1e-6; i++) {
      const v = lines[i];
      // Left of a line upward is what lies below v in x. For y it is the right side.
      const [l, r] = along ? split(rest, 0, v, 1, 0) : split(rest, v, 0, 0, 1);
      const low = along ? r : l;
      if (low) out.push(low);
      rest = along ? l : r;
    }
    if (rest) out.push(rest);
  }
  return out;
}
