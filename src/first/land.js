// The ground as it lay before Front Street was graded and the salt marsh filled, from the
// curves of data/first/ground.json. Every place has an old height, the height of 1878, and
// the years between which it went from the one to the other. No files and no drawing here.
export const SEA = -54.65;
// A raster of 2 m over the town along the shore, by its south-west corner.
export const PLAN = { x: -640, y: -1000, wide: 260, high: 690, cell: 2 };

const { max, min, hypot, abs, floor, cos, sin } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
// The streets south of Mill Street have a frame of their own: u east and v north.
const O = [-361.81, -586.67], C = 0.843391, S = 0.5373;
export const local = (x, y) => [(x - O[0]) * C - (y - O[1]) * S, (x - O[0]) * S + (y - O[1]) * C];
export const scene = (u, v) => [O[0] + u * C + v * S, O[1] - u * S + v * C];

function curve(rows) {
  const list = [...rows].sort((a, b) => a[0] - b[0]);
  return (at) => {
    if (at <= list[0][0]) return list[0][1];
    for (let i = 1; i < list.length; i++) if (at <= list[i][0]) {
      const [a, p] = list[i - 1], [b, q] = list[i];
      return mix(p, q, (at - a) / (b - a));
    }
    return list.at(-1)[1];
  };
}
function gap(x, y, [a, b], [c, d]) {
  const u = c - a, v = d - b, t = clamp(((x - a) * u + (y - b) * v) / (u * u + v * v || 1));
  return hypot(x - a - t * u, y - b - t * v);
}
// Metres from a ring, positive inside.
function within(x, y, ring) {
  let odd = false, near = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
    near = min(near, gap(x, y, ring[i], ring[j]));
  }
  return odd ? near : -near;
}
// A beach that rises gently and a steep bank behind it, in metres above the tide.
const bank = (inland) => inland < 0 ? 0.06 * inland : inland < 6 ? 0.13 * inland : inland < 8 ? 0.8 + 0.45 * (inland - 6) : 1.7 + 1.05 * (inland - 8);

// What lay on the point and the neck before the mill, in the frame of the streets. A crooked
// tide stream cut the point off at high water. Bagley has it cross First Avenue South by
// Washington Street, with muddy banks and salt grass. The sawdust of the mill filled it. Its
// course and its ford are guesses.
export const STREAM = [[50, -58], [38, -64], [27, -74], [14, -79], [2, -78], [-9, -85], [-19, -84], [-28, -77], [-44, -75]];
const FORD = [-3, -81.5];
// The row of summer houses above the beach, and the ways on foot that led from it: over the
// neck to the old house, to the lagoon, and up the hill toward Lake Washington.
export const ROW = [[-22, -100], [-24, -118], [-28.5, -138], [-34, -160], [-37.5, -178], [-45, -200], [-48, -216]];
// Before the long house the ground was open to the beach, and trodden.
export const FRONT = [[-21.5, -56], [-21.5, 7]];
export const WAYS = [[[-22, -100], [-3, -81.5], [2, -30], [6, -4]], [[-3, -81.5], [-13, -66], [-20, -58]], [[-30, -146], [0, -138], [36, -128]], [[6, -4], [60, 26], [170, 60]]];
// From when to when the sawdust came, and people wore the ground of the settlement bare.
export const SAWDUST = [1853.3, 1854.05], TRODDEN = [1852.3, 1854.2], LEFT = [1851.85, 1853.4];
const nearest = (u, v, line) => { let d = Infinity; for (let i = 1; i < line.length; i++) d = min(d, gap(u, v, line[i - 1], line[i])); return d; };
// Metres of fill that came by 1856 on ground of the height h, and the shares of trodden earth and of salt grass.
export function before(x, y, h) {
  const [u, v] = local(x, y);
  if (u < -70 || u > 175 || v < -235 || v > 65) return [0, 0, 0];
  const off = nearest(u, v, STREAM), ford = 1 - smooth(1.5, 5, hypot(u - FORD[0], v - FORD[1]));
  const bed = SEA - 0.35 + 0.53 * ford + max(0, off - 1.7) * 0.34, fill = off < 9 ? max(0, h - bed) : 0;
  const row = max(1 - smooth(4, 8.5, nearest(u, v, ROW)), 1 - smooth(2.5, 5, nearest(u, v, FRONT))), way = max(...WAYS.map((line) => 1 - smooth(0.5, 1.9, nearest(u, v, line))));
  return [fill, max(row, 0.9 * way), h > SEA - 0.6 ? 1 - smooth(5.5, 10, off) : 0];
}

// data is ground.json, later(x, y) the ground of 1878 or NaN where there is none, and houses
// lists what stood early as { x, y, w, d, turn, start }.
// How far a place has risen from the one ground to the other. It is there some time before
// the later ground takes over, for the edge between the two is ragged.
export const DONE = 0.45;
// Until when some of the older ground still shows. The sawdust came to Jackson Street in the spring of 1878.
export const OVER = 1878.3;
const SETTLED = 1852.3;
export function firstLand(data, later, houses = []) {
  const { front, cut, point, shore, marsh, spit, made } = data;
  const crest = curve(front.crest), depth = curve(cut.depth), along = curve(point.along);
  const tide = [...shore.north, ...shore.south.map(([u, v]) => scene(u, v)),
    ...[[268, -203], [290, -232], [330, -262], [600, -262]].map(([u, v]) => scene(u, v)), [900, -700], [900, 200], [-331, 200]];
  const edge = [...marsh.west, [330, -200], [330, 8]];
  // The lagoon with the flats before it down to Jackson Street, the year in which the sawdust came
  // to each line across it, and how long a place took to fill.
  const lagoon = [...marsh.west, [160, -224], [157, -250], [158, -300], [400, -300], [400, 8]];
  const arrives = curve(made.sawdust.map(([v, year]) => [v, year])), took = curve(made.sawdust.map(([v, , long]) => [v, long]));
  const ditch = made.washington;

  function north(x, y, h) {
    const [a, b, c, d] = cut.across, { y: at, half, deep, x: [west, east] } = cut.ravine;
    let off = depth(y) * smooth(a, b, x) * (1 - smooth(c, d, x));
    // The top of the cut falls no lower toward the hill than the hill itself.
    if (off > 0) off = min(off, max(0, later(d + 7, y) - h));
    const t = clamp(1 - abs(y - at) / half), s = clamp((east - x) / (east - west));
    return h + off - deep * t * t * (3 - 2 * t) * s * s * (3 - 2 * s) * smooth(a - 3, a + 3, x);
  }
  function pools(u, v) {
    let deep = 0;
    for (const [a, b, long, wide, turn] of marsh.pools) {
      const c = cos(turn), s = sin(turn), p = (u - a) * c + (v - b) * s, q = (v - b) * c - (u - a) * s;
      // Winding edges, as the plan draws them.
      const r = hypot(p / long, q / wide) + 0.16 * sin(p * 0.45 + b) * sin(q * 0.6 + a);
      deep = max(deep, 1 - smooth(0.75, 1.05, r));
    }
    return deep;
  }
  function south(u, v, h) {
    if (v < point.natural[1]) return h;
    const off = -within(u, v, edge), west = along(v) + max(0, u - 45) * 0.15;
    const slope = off < 0 ? 0 : off < 3 ? 0.03 * off : 0.09 + 0.18 * (off - 3);
    let z = marsh.level + 0.07 * sin(u * 0.31) * sin(v * 0.27) + slope;
    if (off < 0) z = mix(z, marsh.pool, pools(u, v));
    z = min(z, west);
    if (Number.isFinite(h)) {
      z = mix(z, h, smooth(...marsh.hill, h));
      z = mix(z, h, 1 - smooth(point.natural[1], point.natural[0], v));
      z = min(z, h);
    }
    return z;
  }
  // Washington Street was banked up across the hollow of the marsh by 1878.
  function hill(x, y) {
    const h = later(x, y), [u, v] = local(x, y);
    if (!(u > 165 && u < 350 && v < -97 && v > -137)) return h;
    const [a, b] = [-97, -137].map((q) => later(...scene(u, q)));
    return min(h, mix(h, mix(a, b, (-97 - v) / 40), smooth(165, 180, u) * (1 - smooth(330, 350, u))));
  }
  function old(x, y) {
    const h = hill(x, y), known = Number.isFinite(h), [u, v] = local(x, y);
    if (y > -205) return known ? north(x, y, h) : NaN;
    const inland = within(x, y, tide), beach = SEA + bank(inland);
    let z;
    if (y > -592) {
      // Toward the mill the bank falls to the low ground of the neck.
      z = min(crest(y), y < -470 ? along(v) + max(0, x + 331) * 0.4 + max(0, y + 545) * 0.2 : 0);
      if (known) z = mix(z, h, smooth(...front.lots, x));
    }
    if (y < -562) z = mix(south(u, v, h), z ?? 0, smooth(-592, -562, y));
    // The south end of the point has the bank of 1878.
    const whole = v < point.natural[0] ? 1 - smooth(point.natural[1], point.natural[0], v) : 0;
    z = whole && known ? mix(min(z, beach), h, whole) : min(z, beach);
    // The spit of sand before the marsh, and the way of the tide past its end.
    const top = spit.top - 1.6 * smooth(0.35, 1.25, gap(u, v, spit.from, spit.to) / spit.half);
    if (v < -190 && v > -225 && u > 170 && u < 290) z = max(z, known ? min(top, h) : top);
    const way = max(abs(u - marsh.outlet[0]) / 5, abs(v - marsh.outlet[1]) / 16);
    if (way < 1.4) z = min(z, mix(-55.3, z, smooth(0.5, 1.4, way)));
    for (const [a, b, r, top, fall] of data.yards.places) z = max(z, min(known ? h : beach, top - fall * max(0, hypot(x - a, y - b) - r)));
    if (y > -235 && known) z = mix(north(x, y, h), z, smooth(-205, -235, y));
    return z;
  }
  const near = houses.map((q) => ({ ...q, c: cos(q.turn ?? 0), s: sin(q.turn ?? 0), r: hypot(q.w, q.d) / 2 }));
  // From when to when the ground of a place changed.
  function years(x, y) {
    const known = Number.isFinite(later(x, y)), [u, v] = local(x, y), street = y > -592 && x > -331;
    let to, long;
    if (!known) return y > -575 ? [made.beach - 0.05, made.beach] : [made.wharves - 0.05, made.wharves];
    if (street) [to, long] = [mix(...made.front, clamp((y + 592) / 920)), made.grading];
    else {
      to = mix(made.neck, arrives(v), smooth(0, 8, within(u, v, lagoon)));
      const [a, b, c, d] = ditch.box, off = min(u - a, c - u, v - b, d - v);
      const dam = smooth(0, 10, off);
      to = mix(to, max(to, ditch.year), dam);
      long = mix(took(v), min(took(v), ditch.long), dam);
    }
    // The ground of a house was made for it, and the fill went on from there.
    for (const q of near) {
      const a = x - q.x, b = y - q.y;
      if (abs(a) > q.r + 60 || abs(b) > q.r + 60) continue;
      const p = abs(a * q.c + b * q.s) - q.w / 2, t = abs(b * q.c - a * q.s) - q.d / 2;
      const off = max(0, hypot(max(0, p), max(0, t)) - 1.5), when = q.start + off * (street ? 1.5 : q.start < 1860 ? made.first : made.spread);
      if (when < to) [to, long] = [when, street || q.start < 1860 ? 7 : min(made.house, took(v))];
    }
    // Nobody made ground here before the settlers came.
    return [min(to, max(SETTLED, to - long)), to];
  }
  // Shares of sawdust, marsh grass and trampled earth.
  function cover(x, y) {
    const [u, v] = local(x, y), off = within(u, v, edge);
    const dust = 1 - smooth(0.6, 1.1, hypot((u - 8) / 62, (v - 22) / 58));
    const h = later(x, y), hill = Number.isFinite(h) ? smooth(...marsh.hill, h) : 0;
    const reeds = v < -205 ? 0 : smooth(-2, 3, off) * (1 - hill);
    let path = 0;
    const walk = (a, b, wide) => (path = max(path, 1 - smooth(wide * 0.4, wide, gap(u, v, a, b))));
    walk([2, 40], [1, -290], 7);
    walk([5, -189], [115, -189], 6);
    walk([0, -262], [112, -262], 5);
    walk([5, 12], [60, 26], 6);
    walk([60, 26], [170, 60], 5);
    if (y > -600) path = max(path, 1 - smooth(1.2, 4.5, abs(x + 311 + 1.6 * sin(y * 0.05))));
    return [dust * (1 - reeds), reeds, path];
  }
  return { old, years, cover };
}
