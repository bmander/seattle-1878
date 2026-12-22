// The ground beyond the grid of the town: the relief of shore.gz and the slope
// of beacon.gz, as horizon.js and beacon.js draw them, and how far one may walk.
const SEA = -54.65, bend = 14700000;

// Heights of a relief file, by rows from the south. Cells that are not drawn
// are far below the ground.
export function unpackRelief(data) {
  const nl = data.indexOf(10);
  const { x, y, step } = JSON.parse(new TextDecoder().decode(data.subarray(0, nl)));
  const n = x.length * y.length, offset = nl + 1;
  if (data.length !== offset + 2 * n) throw Error("Truncated relief");
  const h = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const q = ((data[offset + i] | (data[offset + n + i] << 8)) << 16) >> 16;
    h[i] = q === -32768 ? -10000 : q * step;
  }
  return { x, y, h };
}

function bin(a, v) {
  let i = 0, j = a.length - 1;
  while (j - i > 1) {
    const m = (i + j) >> 1;
    if (a[m] <= v) i = m;
    else j = m;
  }
  return i;
}

// Height on a mesh, from its triangles sorted into squares.
function onMesh({ position, index, count }, [west, east, south, north]) {
  const size = 8, wide = Math.ceil((east - west) / size), high = Math.ceil((north - south) / size);
  const corner = (k) => [position[3 * k], -position[3 * k + 2], position[3 * k + 1]];
  const squares = Array.from({ length: wide * high }, () => []);
  for (let f = 0; f < count; f++) {
    const p = [0, 1, 2].map((i) => corner(index[3 * f + i]));
    const [i, k] = [0, 1].map((a) => Math.max(0, Math.floor((Math.min(...p.map((q) => q[a])) - [west, south][a]) / size)));
    const [j, l] = [0, 1].map((a) => Math.min([wide, high][a] - 1, Math.floor((Math.max(...p.map((q) => q[a])) - [west, south][a]) / size)));
    for (let a = i; a <= j; a++) for (let b = k; b <= l; b++) squares[b * wide + a].push(f);
  }
  return (x, y) => {
    const list = squares[Math.floor((y - south) / size) * wide + Math.floor((x - west) / size)];
    let top = null;
    for (const f of list ?? []) {
      const [[a, b, z0], [c, d, z1], [u, v, z2]] = [0, 1, 2].map((i) => corner(index[3 * f + i]));
      const area = (c - a) * (v - b) - (d - b) * (u - a);
      if (!area) continue;
      const s = ((x - a) * (v - b) - (y - b) * (u - a)) / area, t = ((c - a) * (y - b) - (d - b) * (x - a)) / area;
      if (s < -1e-6 || t < -1e-6 || s + t > 1 + 1e-6) continue;
      const z = z0 + s * (z1 - z0) + t * (z2 - z0);
      if (top === null || z > top) top = z;
    }
    return top;
  };
}

// Squares of 20 m within reach of a building or a street.
function near(places, reach) {
  const size = 20, r = Math.ceil(reach / size), key = (i, j) => i * 100000 + j, seen = new Set(), within = new Set();
  for (const [x, y] of places) {
    const i = Math.floor(x / size), j = Math.floor(y / size);
    if (seen.has(key(i, j))) continue;
    seen.add(key(i, j));
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) if (a * a + b * b <= r * r) within.add(key(i + a, j + b));
  }
  return (x, y) => within.has(key(Math.floor(x / size), Math.floor(y / size)));
}

export function outland({ x: xs, y: ys, h }, slope, city) {
  const south = onMesh(slope, slope.bounds);
  const [west, east, low, high] = [city.xs[0], city.xs.at(-1), city.ys[0], city.ys.at(-1)];
  const places = city.inventory.filter((s) => s.parts).flatMap((s) => s.parts);
  for (const { points } of city.outskirts.roads)
    points.slice(1).forEach(([x, y], i) => {
      const [a, b] = points[i], n = Math.ceil(Math.hypot(x - a, y - b) / 20);
      for (let k = 0; k <= n; k++) places.push([a + ((x - a) * k) / n, b + ((y - b) * k) / n]);
    });
  return {
    // Where the walk leaves the town's own surfaces. The wharves keep theirs.
    beyond: (x, y) => x > east || y > high || y < low || (x < west && y > 304),
    within: near(places, 150),
    height(x, y) {
      const [l, r, s, n] = slope.bounds;
      if (x > l && x <= r && y > s && y <= n) return south(x, y);
      const i = bin(xs, x), j = bin(ys, y), w = xs.length, k = j * w + i;
      const z = (k, i, j) => Math.max(-8, h[k]) + SEA - (xs[i] ** 2 + ys[j] ** 2) / bend;
      if (Math.min(h[k], h[k + 1], h[k + w], h[k + w + 1]) < -500) return null;
      const a = (x - xs[i]) / (xs[i + 1] - xs[i]), b = (y - ys[j]) / (ys[j + 1] - ys[j]);
      return z(k, i, j) * (1 - Math.max(a, b)) + z(k + w + 1, i + 1, j + 1) * Math.min(a, b) +
        z(k + 1, i + 1, j) * Math.max(0, a - b) + z(k + w, i, j + 1) * Math.max(0, b - a);
    },
  };
}
