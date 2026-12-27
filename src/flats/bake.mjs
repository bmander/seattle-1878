// Works out the ground of bed.js on its grid and writes public/distance/flats.gz. It goes by the shores
// of the relief and of the town, so it has to run again when those move, after seattle/town.py:
//
//     node src/flats/bake.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import { bakeFirst } from "../first/bake.js";
import { surface, unpackFirst } from "../first/surface.js";
import { town1878 } from "../first/town1878.mjs";
import { lives } from "../lives.js";
import { LOWER } from "../mill.js";
import { SEA } from "../tide.js";
import { XS, YS, height, pack } from "./bed.js";

const CELL = 8, FAR = 1e8, west = XS[0], south = YS[0], wide = Math.ceil((XS.at(-1) - west) / CELL) + 2, high = Math.ceil((YS.at(-1) - south) / CELL) + 2;
const map = JSON.parse(readFileSync(new URL("../../data/tideflats.json", import.meta.url)));

// What lies within an odd number of rings.
function filled(rings) {
  const out = new Uint8Array(wide * high);
  for (let j = 0; j < high; j++) {
    const y = south + j * CELL, cuts = [];
    for (const ring of rings) ring.forEach(([a, b], k) => {
      const [c, d] = ring[(k + 1) % ring.length];
      if (b > y !== d > y) cuts.push(a + ((c - a) * (y - b)) / (d - b));
    });
    cuts.sort((a, b) => a - b);
    for (let n = 0; n + 1 < cuts.length; n += 2)
      for (let i = Math.max(0, Math.ceil((cuts[n] - west) / CELL)); i < wide && west + i * CELL < cuts[n + 1]; i++) out[j * wide + i] = 1;
  }
  return out;
}
// Metres to the nearest place that has it, by the parabolas of Felzenszwalb and Huttenlocher.
function away(from) {
  const f = Float64Array.from(from, (d) => (d ? 0 : FAR));
  pass(f, wide, high, 1, wide);
  pass(f, high, wide, wide, 1);
  return f.map((q) => Math.sqrt(q) * CELL);
}
function pass(f, n, rows, stride, step) {
  const g = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < n; i++) g[i] = f[r * step + i * stride];
    let k = 0;
    v[0] = 0, z[0] = -Infinity, z[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s;
      while ((s = (g[q] + q * q - g[v[k]] - v[k] * v[k]) / (2 * q - 2 * v[k])) <= z[k]) k--;
      v[++k] = q, z[k] = s, z[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++;
      f[r * step + q * stride] = (q - v[k]) ** 2 + g[v[k]];
    }
  }
}
// How far a place lies within a thing, negative outside. Its edge runs between two cells.
const depth = (inside) => { const out = away(inside), back = away(inside.map((d) => 1 - d)); return out.map((d, k) => (d ? CELL / 2 - d : back[k] - CELL / 2)); };

const { city, town } = town1878(LOWER, true), old = surface(unpackFirst(new Uint8Array(gunzipSync(bakeFirst(true)))));
const flats = filled(map.flats), river = filled(map.river), hills = new Uint8Array(wide * high), plain = new Uint8Array(wide * high), NONE = SEA + 3; // what the walk says of open water
lives.load(city);
// Without anything that was built, which is what stands in no year.
lives.during(-1e4, () => {
  for (let j = 0, k = 0; j < high; j++) for (let i = 0; i < wide; i++, k++) {
    const x = west + i * CELL, y = south + j * CELL, z = x > -900 ? town.height(x, y) : town.outland.height(x, y), before = old.height(x, y, 1851);
    hills[k] = +(Number.isFinite(z) && (x <= -900 || Math.abs(z - NONE) > 1e-3) && z > SEA && !(before < SEA));
    // Behind the flats all is land but the river.
    plain[k] = +(!hills[k] && !flats[k] && !river[k] && y < -2950 && x < -1000);
  }
});
const land = away(hills), low = depth(plain), channel = depth(filled(map.channels)), stream = depth(river);
const heights = new Float32Array(XS.length * YS.length), beach = new Float32Array(heights.length);
for (let j = 0, k = 0; j < YS.length; j++) for (let i = 0; i < XS.length; i++, k++) {
  const a = (XS[i] - west) / CELL, b = (YS[j] - south) / CELL, p = Math.floor(a), q = Math.floor(b), s = a - p, t = b - q, c = q * wide + p;
  const at = (g) => (g[c] * (1 - s) + g[c + 1] * s) * (1 - t) + (g[c + wide] * (1 - s) + g[c + wide + 1] * s) * t;
  const inner = at(low);
  [heights[k], beach[k]] = height(XS[i], YS[j], inner > 0 ? -inner : Math.min(at(land), -inner), at(channel), at(stream));
}
const file = gzipSync(pack(heights, beach), { level: 9 });
writeFileSync(new URL("../../public/distance/flats.gz", import.meta.url), file);
console.log(`${XS.length} by ${YS.length} places, ${file.length} bytes`);
