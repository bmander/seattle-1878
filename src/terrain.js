// Campus coordinates are in metres, with height along the third axis.
export const starts = [
  [-116, -13.08, -0.126, 0.331, "Front steps"],
  [-94.9, -43, 1.306, 0.278, "Side veranda"],
  [-38, 5, -0.13, 0.215, "University"],
];
export const buildings = [
  [-95.8, -21.94, -88.5, -13.64],
  [-89.1, -24.34, -83.25, -12.5],
  [-83.6, -25.36, -78.46, -13.38],
  [-78.7, -24.93, -75.9, -15.94],
  [-87.6, -25.8, -84.6, -24.18],
  [-7.45, -12.06, 7.76, 12.06],
  [-35, -68.7, -26.4, -58],
  [-64.4, -64.85, -57.25, -57.4],
  [-5.5, -84, 2.6, -73.8],
  [-55.54, 81.07, -46.22, 93.07],
  [45.5, 42.9, 54.1, 57.1],
  [50.8, -30.9, 59.3, -14.3],
];
export const fences = [
  [-67, 9, -67, -45],
  [-67, 18, -67, 76],
  [-67, -45, -18, -45],
  [-12, -45, 99, -45],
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
  [34, -13, 34, -41],
  [34, -41, 77, -41],
  [34, -13, 46, -13],
  [63, -13, 77, -13],
  [17, -55, 17, -108],
];
const trees = [
  [-102, -3.9],
  [-103.2, -23.65],
  [-87, -2],
  [-77, -5],
  [-101.3, -36],
  [-80, -34.3],
  [-74, -25],
  [-107, 12],
  [-100, 14],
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
  // Metres added to the older ground west of the university, from campus.py.
  const { x: across, y: along, rows, terrace } = land.userData.lift;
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
  const [first, whole, last, end] = terrace.x,
    [low, high] = terrace.y;
  function cell(a, v) {
    let i = 0;
    while (i < a.length - 2 && a[i + 1] < v) i++;
    return [i, clamp((v - a[i]) / (a[i + 1] - a[i]), 0, 1)];
  }
  function table(x, y) {
    const [i, a] = cell(across, x),
      [j, b] = cell(along, y);
    return mix(mix(rows[j][i], rows[j][i + 1], a), mix(rows[j + 1][i], rows[j + 1][i + 1], a), b);
  }
  function lift(x, y) {
    if (x <= first || y <= low || y >= high) return table(x, y);
    if (x < whole) return mix(table(first, y), terrace.lift, (x - first) / (whole - first));
    const { x: steps, y: ease } = terrace.bank,
      [i, a] = cell(steps.map((q) => q[0]), x);
    return (
      terrace.lift * clamp((end - x) / (end - last), 0, 1) +
      mix(steps[i][1], steps[i + 1][1], a) * clamp((y - ease[0]) / (ease[1] - ease[0]), 0, 1)
    );
  }
  function height(x, y) {
    return x < -71 ? older(x, y) + lift(x, y) : older(x, y);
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
    if (Math.abs(y + 15.14) < 1.38 && x >= -103.63 && x <= -95.65) {
      if (x < -101.0) return mix(street, -18.21, (x + 103.63) / 2.63);
      return mix(-18.21, -15.71, (x + 101) / 4.31);
    }
    if (x < -101) return street;
    if (y <= -34.5 || y >= 7) return mix(street + 0.04, top, (x + 101) / 30);
    if (x >= -96.64 && x <= -89 && y >= -23.24 && y <= -12.95) return -15.71;
    return mix(mix(-18.33, -17.49, (x + 101) / 5), top, (x + 77) / 6);
  }
  // Broad phase in 5 metre tiles. Expand obstacles by the walker's radius.
  const tile = (x, y) => Math.floor(x / 5) * 1000 + Math.floor(y / 5);
  const grid = new Map();
  function block(x, y, u, v, pad = 0.326) {
    const a = Math.min(x, u) - pad,
      b = Math.min(y, v) - pad,
      c = Math.max(x, u) + pad,
      d = Math.max(y, v) + pad;
    for (let i = Math.floor(a / 5); i <= Math.floor(c / 5); i++)
      for (let j = Math.floor(b / 5); j <= Math.floor(d / 5); j++) {
        const id = i * 1000 + j;
        if (!grid.has(id)) grid.set(id, []);
        grid.get(id).push([a, b, c, d]);
      }
  }
  for (const b of [...buildings, ...fences]) block(...b);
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
  for (const [x, y] of trees) block(x, y, x, y, 0.48);
  for (const y of [-4.89, -1.785, 1.785, 4.89]) block(-9.82, y, -9.82, y, 0.76);
  for (const y of [-12.98, -16.37, -19.75, -23.14]) block(-96.55, y, -96.55, y, 0.35);
  for (const x of [-94.03, -91.51, -89]) block(x, -23.14, x, -23.14, 0.35);
  for (const y of [-16.51, -13.77]) block(-103.6, y, -96.72, y, 0.29);
  block(-101.06, -34.3, -101.06, -16.57);
  block(-101.06, -13.72, -101.06, 6);
  block(-101, -34.5, -94.34, -34.5);
  block(-91.34, -34.5, -71.6, -34.5);
  block(-101, 6.5, -71.6, 6.5);
  function valid(x, y) {
    if (y >= 115 || x > 70) return false;
    const list = grid.get(tile(x, y));
    if (list)
      for (const [a, b, c, d] of list) if (x >= a && x <= c && y >= b && y <= d) return false;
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
        if (valid(u, v)) edges[i] = 1;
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
