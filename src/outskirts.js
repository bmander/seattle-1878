import * as T from "three";

// Streets, clearings and yards beyond the surveyed streets, from glover.py.
// A mask over the ground, red for wagon tracks and worn earth, green for
// cleared land and blue for brush, burnt and logged ground.
const [left, bottom, wide, high] = [-1400, -1000, 2400, 2800], scale = 0.75;
export const bounds = new T.Vector4(left, bottom, wide, high);

// How far a place lies from a line between two points, and whether it lies in a ring.
export function gap(x, y, [a, b], [c, d]) {
  const u = c - a, v = d - b;
  const t = Math.min(1, Math.max(0, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1)));
  return Math.hypot(x - a - t * u, y - b - t * v);
}
export function inside(x, y, ring) {
  let odd = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
  }
  return odd;
}

// The same test for many places in one ring. Only the edges beside a place are looked at.
const BAND = 16; // metres
export function within(ring) {
  const bands = new Map();
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i], [c, d] = ring[j];
    if (b === d) continue;
    for (let k = Math.floor(Math.min(b, d) / BAND); k <= Math.floor(Math.max(b, d) / BAND); k++) {
      if (!bands.has(k)) bands.set(k, []);
      bands.get(k).push(a, b, c, d);
    }
  }
  return (x, y) => {
    const edges = bands.get(Math.floor(y / BAND));
    let odd = false;
    if (edges) for (let i = 0; i < edges.length; i += 4) {
      const a = edges[i], b = edges[i + 1], c = edges[i + 2], d = edges[i + 3];
      if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) odd = !odd;
    }
    return odd;
  };
}
// Things by the squares of the map that they reach into, each as [thing, west, east, south,
// north]. Gives those that may reach a place.
const SQUARE = 32, NONE = []; // metres
function sorted(things) {
  const squares = new Map(), at = (v) => Math.floor(v / SQUARE), key = (i, j) => i * 1e5 + j;
  for (const [thing, west, east, south, north] of things)
    for (let i = at(west); i <= at(east); i++) for (let j = at(south); j <= at(north); j++) {
      const k = key(i, j);
      if (!squares.has(k)) squares.set(k, []);
      squares.get(k).push(thing);
    }
  return (x, y) => squares.get(key(at(x), at(y))) ?? NONE;
}

// The trees of the old campus model without those where a house or a track is by now.
export function standing(woods, { inventory, outskirts, roads }) {
  const lots = inventory.filter((s) => s.record && s.parts).flatMap((s) => s.parts);
  const ways = outskirts.roads.flatMap((r) => r.points.slice(1).map((q, i) => [r.points[i], q, r.width / 2 + 0.5]))
    .concat(roads.map(([a, b]) => [a, b, 4]));
  return woods.filter(([, x, y]) => !ways.some(([p, q, w]) => gap(x, y, p, q) < w) && !lots.some(([a, b, w, d, turn = 0]) => {
    const c = Math.cos(turn), s = Math.sin(turn);
    return Math.abs((x - a) * c + (y - b) * s) < w / 2 + 0.5 && Math.abs((y - b) * c - (x - a) * s) < d / 2 + 0.5;
  }));
}

// How freely the forest may grow: 0 on tracks and around houses, a few
// survivors in cleared land, 1 beyond.
export function growth({ roads, cleared }, parts) {
  // The relief asks for some hundred thousand trees.
  const lots = sorted(parts.map((part) => {
    const [a, b, w, d] = part, u = w / 2 + 12, v = d / 2 + 12;
    return [part, a - u, a + u, b - v, b + v];
  }));
  const ways = sorted(roads.flatMap((r) => r.points.slice(1).map((q, i) => {
    const p = r.points[i];
    return [[p, q], Math.min(p[0], q[0]) - 9, Math.max(p[0], q[0]) + 9, Math.min(p[1], q[1]) - 9, Math.max(p[1], q[1]) + 9];
  })));
  const open = cleared.map(within);
  return (x, y) => {
    if (lots(x, y).some(([a, b, w, d]) => Math.abs(a - x) < w / 2 + 12 && Math.abs(b - y) < d / 2 + 12)) return 0;
    if (ways(x, y).some(([p, q]) => gap(x, y, p, q) < 9)) return 0;
    return open.some((within) => within(x, y)) ? 0.1 : 1;
  };
}

export function mask({ roads, cleared, worn, rough }, parts) {
  const canvas = document.createElement("canvas");
  canvas.width = wide * scale;
  canvas.height = high * scale;
  const g = canvas.getContext("2d");
  g.fillStyle = "black";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.setTransform(scale, 0, 0, scale, -left * scale, -bottom * scale);
  g.globalCompositeOperation = "lighter";
  g.lineCap = g.lineJoin = "round";
  function trace(points) {
    g.beginPath();
    for (const p of points) g.lineTo(...p);
  }
  // The edge of the woods is ragged and soft.
  g.globalCompositeOperation = "lighten";
  g.fillStyle = "rgb(0,190,0)";
  for (const ring of cleared) {
    trace([...ring, ring[0]]);
    for (const [w, c] of [[70, 25], [56, 50], [42, 80], [28, 112], [14, 150]]) {
      g.strokeStyle = `rgb(0,${c},0)`;
      g.lineWidth = w;
      g.stroke();
    }
    g.fill();
  }
  g.globalCompositeOperation = "lighter";
  // Yards end softly. The filter would be ignored in some browsers.
  g.fillStyle = "rgb(0,34,0)";
  for (const [x, y, w, d] of parts)
    for (const r of [4, 7, 10, 14]) {
      g.beginPath();
      g.ellipse(x, y, w / 2 + r, d / 2 + r, 0, 0, 7);
      g.fill();
    }
  g.globalCompositeOperation = "lighten";
  for (const { points, width } of roads)
    for (const [w, c] of [[1.9, 90], [1.4, 160], [0.9, 255]]) {
      trace(points);
      g.strokeStyle = `rgb(${c},0,0)`;
      g.lineWidth = width * w;
      g.stroke();
    }
  // Earth worn bare, from yards.py, fades out like the tracks.
  for (const { points, width, wear } of worn)
    for (const [w, c] of [[1.3, 0.45], [1.1, 0.75], [0.85, 1]]) {
      trace(points);
      g.strokeStyle = `rgb(${Math.round(wear * c)},0,0)`;
      g.lineWidth = width * w;
      g.stroke();
    }
  // Brush, burnt and logged ground is darker, with a soft edge.
  for (const { ring, dark } of rough) {
    trace([...ring, ring[0]]);
    for (const [w, c] of [[18, 0.3], [11, 0.55], [5, 0.8], [0.1, 1]]) {
      g.strokeStyle = g.fillStyle = `rgb(0,0,${Math.round(dark * c)})`;
      g.lineWidth = w;
      g.stroke();
    }
    g.fill();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.flipY = false;
  texture.colorSpace = T.NoColorSpace;
  return texture;
}
