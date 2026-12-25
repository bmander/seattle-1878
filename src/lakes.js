import * as T from "three";
import { within } from "./outskirts.js";

// The lakes behind the town, from grades.json. farfield.py lays the ground
// under the water inside each shore and over it outside.
export function lakeAt(waters = []) {
  const near = waters.map((water) => {
    const xs = water.shore.map((p) => p[0]), ys = water.shore.map((p) => p[1]);
    return [water, Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), within(water.shore)];
  });
  return (x, y) =>
    near.find(([, l, r, b, t, within]) => x >= l && x <= r && y >= b && y <= t && within(x, y))?.[0] ?? null;
}

// The water lies over every square of the relief that has a corner in the lake.
// The bank rises through it at the shore.
export function lakes(waters, { x: xs, y: ys }, material) {
  const at = lakeAt(waters), sheets = [];
  for (const water of waters) {
    const pos = [], index = [], seen = new Map();
    const span = (axis, k) => {
      const v = water.shore.map((p) => p[k]), low = Math.min(...v), high = Math.max(...v);
      return [Math.max(1, axis.findIndex((a) => a >= low)), Math.min(axis.length - 1, axis.findLastIndex((a) => a <= high) + 1)];
    };
    const [i0, i1] = span(xs, 0), [j0, j1] = span(ys, 1);
    const corner = (i, j) => {
      const key = j * xs.length + i;
      if (!seen.has(key)) {
        seen.set(key, pos.length / 3);
        const x = xs[i], y = ys[j];
        pos.push(x, water.level - 54.65 - (x * x + y * y) / 14700000, -y);
      }
      return seen.get(key);
    };
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        if (![[i - 1, j - 1], [i, j - 1], [i - 1, j], [i, j]].some(([a, b]) => at(xs[a], ys[b]) === water)) continue;
        const a = corner(i - 1, j - 1), b = corner(i, j - 1), c = corner(i, j), d = corner(i - 1, j);
        index.push(a, b, c, a, c, d);
      }
    const shape = new T.BufferGeometry();
    shape.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    shape.setIndex(index);
    const sheet = new T.Mesh(shape, material);
    sheet.name = water.name;
    sheets.push(sheet);
  }
  return sheets;
}
