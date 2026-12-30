// Campus coordinates are in metres, with height along the third axis.
import { lives } from "./lives.js";

export const starts = [
  [-116, -13.08, -0.126, 0.331, "Front steps"],
  [-94.9, -43, 1.306, 0.278, "Side veranda"],
  [-38, 5, -0.13, 0.215, "University"],
];
export const buildings = [
  [-95.46, -21.56, -89.88, -15.29],
  [-89.88, -23.69, -84.45, -14.1],
  [-84.45, -23.69, -79.72, -14.9],
  [-79.72, -22.4, -73.47, -17.9],
  [-88.86, -25, -86.7, -23.69],
  [-7.45, -12.06, 7.76, 12.06],
  [-35, -68.7, -26.4, -58],
  [-64.4, -64.85, -57.25, -57.4],
  [-5.5, -84, 2.6, -73.8],
  [50.8, -30.9, 59.3, -14.3],
];
// The fifth names the thing of data/chronology/things.json that the fence goes with.
export const fences = [
  [-67, 9, -67, -45],
  [-67, 18, -67, 76],
  [-67, -45, -18, -45],
  [-12, -45, 99, -45, "fence:campus:seneca"],
  [-7, -53, -7, -76],
  [-7, -53, 17, -53],
  [-19, -53, -19, -95],
  [-19, -53, -28, -53],
  [-32, -53, -59, -53],
  [-63, -53, -69, -53],
  [-41, -53, -41, -83],
  [-10, 25, 17, 25],
  [24, 25, 33, 25],
  [52, 25, 86, 25],
  [34, -13, 34, -41, "fence:campus:paddock"],
  [34, -41, 77, -41, "fence:campus:paddock"],
  [34, -13, 46, -13, "fence:campus:paddock"],
  [63, -13, 77, -13, "fence:campus:paddock"],
  [17, -55, 17, -108],
];
const clamp = (a, b, c) => Math.min(c, Math.max(b, a));
const mix = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
const xmin = -133,
  xmax = 70,
  ymin = -73,
  ymax = 63;
export const bounds = [xmin, ymin, xmax, ymax];
export function makeTerrain(land, woods) {
  const { position, ink } = land.geometry.attributes;
  // Metres added to the older ground west of the university, and the heights of the
  // Horton yard with its steps, path and veranda, from campus.py.
  const { x: across, y: along, rows, yard } = land.userData.lift;
  const z = new Float32Array(201 * 252);
  for (let i = 0; i < position.count; i++) {
    if (ink.getX(i) !== 25) continue;
    const x = Math.round((position.getX(i) + 71) / 0.9);
    const y = Math.round(((111 - position.getZ(i)) * 251) / 226);
    z[y * 201 + x] = position.getY(i);
  }
  function hill(x, y) {
    let a = (x + 71) / 0.9,
      b = ((y + 111) * 251) / 226,
      i = Math.floor(a),
      j = Math.floor(b),
      k = j * 201 + i;
    a -= i;
    b -= j;
    return a > b
      ? z[k] * (1 - a) + z[k + 1] * (a - b) + z[k + 202] * b
      : z[k] * (1 - b) + z[k + 201] * (b - a) + z[k + 202] * a;
  }
  const [west, south] = [yard.x[0], yard.y[0]],
    [east, north] = [yard.x.at(-1), yard.y.at(-1)];
  function cell(a, v) {
    let i = 0;
    while (i < a.length - 2 && a[i + 1] < v) i++;
    return [i, clamp((v - a[i]) / (a[i + 1] - a[i]), 0, 1)];
  }
  function table(across, along, rows, x, y) {
    const [i, a] = cell(across, x),
      [j, b] = cell(along, y);
    return mix(mix(rows[j][i], rows[j][i + 1], a), mix(rows[j + 1][i], rows[j + 1][i + 1], a), b);
  }
  function height(x, y) {
    if (x >= -71) return older(x, y);
    // The first of the steps lies before the wall.
    for (const [a, b, c, d, from, to] of yard.flights)
      if (x >= a && x <= b && y >= c && y <= d) return mix(from, to, (x - a) / (b - a));
    if (x > west && x < east && y > south && y < north) return table(yard.x, yard.y, yard.rows, x, y);
    return older(x, y) + table(across, along, rows, x, y);
  }
  function older(x, y) {
    if (x >= -71) {
      const h = hill(x, y);
      // Five treads, measured out from the north wall of the cottage in AB.
      const along = y + 58.29826;
      if (Math.abs(x + 29.81225) < 0.625 && along >= 0 && along <= 1.565) {
        const step = clamp(Math.floor((along - 0.126) / 0.283), 0, 4);
        return -2.27125 - 0.209 * step;
      }
      if (x > -12.46 && x < -7.1 && Math.abs(y) < 5.76) return mix(h, 0.605, (x + 12.46) / 1.58);
      if (x > 7.46 && x < 9.05 && Math.abs(y) < 1.28) return mix(h, 0.605, (9.05 - x) / 1.22);
      return h;
    }
    const street = -19.81 - 0.031 * (y + 22),
      top = hill(-71, y);
    return x < -101 ? street : mix(street, top, (x + 101) / 30);
  }
  // Broad phase in 5 metre tiles. Expand obstacles by the walker's radius.
  const tile = (x, y) => Math.floor(x / 5) * 1000 + Math.floor(y / 5);
  const grid = new Map();
  function block(x, y, u, v, pad = 0.326, thing = null) {
    const a = Math.min(x, u) - pad,
      b = Math.min(y, v) - pad,
      c = Math.max(x, u) + pad,
      d = Math.max(y, v) + pad;
    for (let i = Math.floor(a / 5); i <= Math.floor(c / 5); i++)
      for (let j = Math.floor(b / 5); j <= Math.floor(d / 5); j++) {
        const id = i * 1000 + j;
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push([a, b, c, d, thing]);
      }
  }
  for (const [x, y, u, v, thing] of [...buildings, ...fences]) block(x, y, u, v, undefined, thing);
  // The Blender campus had a backdrop across Third. Keep a few groups
  // behind the property lines and plant them on the interpolated ground.
  woods = woods.filter(([kind]) => kind !== "Fir skyline");
  for (const [x, y, h, kind] of [
    [-128, 28, 9, "Fir"],
    [-131, 31, 12, "Fir"],
    [-130, 22, 6, "Alder"],
    [-96, 32, 6, "Alder"],
    [-93, 35, 8, "Alder"],
    [-99, 30, 5, "Alder"],
    [-78, 26, 12, "Fir"],
    [-81, 30, 10, "Fir"],
    [-77, 32, 8, "Alder"],
    [-75, 24, 6, "Alder"],
    [-87, 21, 4, "Alder"],
  ])
    woods.push([kind, x, y, height(x, y), h / (kind === "Fir" ? 20 : 10), Math.abs(x + y) % 6]);
  for (const [k, x, y, , s] of woods) if (k !== "Brush") block(x, y, x, y, 0.3 + 0.26 * s);
  for (const y of [-4.89, -1.785, 1.785, 4.89]) block(-9.82, y, -9.82, y, 0.76);
  // The veranda, its steps, and the walls of the Horton yard with the gate on Third.
  for (const y of [-15.69, -18.13, -20.57, -23.05]) block(-97.04, y, -97.04, y, 0.3);
  for (const x of [-94.72, -92.35]) block(x, -23.05, x, -23.05, 0.3);
  for (const y of [-18.13, -15.69]) block(-101.2, y, -97.2, y, 0.2);
  block(west, south, west + 0.36, -19.3);
  block(west, -16.7, west + 0.36, north);
  block(west, south, east + 0.4, south + 0.42);
  block(east, south, east + 0.4, 4);
  block(west, north, east, north);
  function valid(x, y, ever = false) {
    if (y >= 115 || x >= 109) return false;
    const list = grid.get(tile(x, y));
    if (list)
      for (const [a, b, c, d, thing] of list)
        if (x >= a && x <= c && y >= b && y <= d && (!thing || (!ever && lives.alive(lives.number(thing))))) return false;
    return true;
  }
  function clear(x, y, a, b) {
    let h = height(x, y);
    const steps = Math.ceil(Math.hypot(a - x, b - y) / 0.16);
    for (let i = 1; i <= steps; i++) {
      const u = mix(x, a, i / steps),
        v = mix(y, b, i / steps);
      if (!valid(u, v)) return false;
      const t = height(u, v);
      if (Math.abs(t - h) > 0.32) return false;
      h = t;
    }
    return true;
  }
  // Flood fill a half-metre lattice only for destinations outside direct sight.
  const stride = (xmax - xmin) * 2 + 1,
    count = stride * ((ymax - ymin) * 2 + 1);
  const pos = (i) => [xmin + (i % stride) * 0.5, ymin + Math.floor(i / stride) * 0.5];
  const index = (x, y) => Math.round((x - xmin) * 2) + stride * Math.round((y - ymin) * 2);
  let edges;
  function route(x, y, a, b) {
    if (clear(x, y, a, b)) return [[a, b]];
    if (!edges) {
      edges = new Uint8Array(count);
      for (let i = 0; i < count; i++) {
        const [u, v] = pos(i);
        // A fence that goes one day is looked at again in clear().
        if (valid(u, v, true)) edges[i] = 1;
      }
    }
    const src = index(x, y),
      parent = new Int32Array(count).fill(-1),
      queue = new Int32Array(count);
    let end = 0,
      best = -1,
      cost = Infinity;
    for (const off of [
      0,
      1,
      -1,
      stride,
      -stride,
      stride + 1,
      stride - 1,
      -stride + 1,
      -stride - 1,
    ]) {
      const n = src + off;
      if (edges[n] && clear(x, y, ...pos(n))) {
        parent[n] = n;
        queue[end++] = n;
        break;
      }
    }
    for (let i = 0; i < end; i++) {
      const k = queue[i],
        [u, v] = pos(k),
        dist = (a - u) ** 2 + (b - v) ** 2;
      if (dist < cost) {
        cost = dist;
        best = k;
        if (dist <= 0.125) break;
      }
      for (const d of [1, -1, stride, -stride]) {
        const n = k + d;
        if (!edges[n] || parent[n] !== -1) continue;
        const [tx, ty] = pos(n);
        if (Math.abs(u - tx) > 0.6 || !clear(u, v, tx, ty)) continue;
        parent[n] = k;
        queue[end++] = n;
      }
    }
    if (best < 0 || cost > 10) return [];
    const chain = [];
    for (let i = best; ; i = parent[i]) {
      chain.push(pos(i));
      if (parent[i] === i) break;
    }
    const result = [];
    while (chain.length) {
      let i = 0;
      while (i < chain.length && !clear(x, y, ...chain[i])) i++;
      if (i === chain.length) return [];
      [x, y] = chain[i];
      result.push([x, y]);
      chain.length = i;
    }
    return result;
  }
  return { valid, height, clear, route, woods };
}
