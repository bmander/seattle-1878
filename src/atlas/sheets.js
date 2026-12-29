// What lies under the map: the ground, which mapGround.mjs has shaded in the build, and the
// Sanborn maps as Web Mercator tiles, turned to the street grid. harris.js draws the map of 1875.
import { bytes } from "../bytes.js";
import { gridUp, mercator, northUp, toScene } from "../coords.js";
import { boxOf } from "../footprints.js";
import { ALL, ARCHIVE, LOCAL, editions } from "../survey/sanborn.js";
import { unpack } from "../survey/pointing.js";
import { drawHarris } from "./harris.js";

const scene = (z, x, y) => {
  const n = 2 ** z, lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  const p = toScene({ lat, lng: (x / n) * 360 - 180, alt: 0 });
  return [p.x, -p.z];
};
const tiles = new Map(), KEPT = 260, AGAIN = 5000;
// `loaded` hears once when the tile is there or has failed. Several may wait for one tile. One that
// has failed is asked for again after so many milliseconds, when somebody next looks.
function tile(url, loaded) {
  let image = tiles.get(url);
  tiles.delete(url);
  if (!image || image.failed < performance.now() - AGAIN) {
    image = new Image();
    image.waiting = new Set();
    const settle = (failed) => {
      const { waiting } = image;
      Object.assign(image, { waiting: null, failed });
      for (const hear of waiting) hear();
    };
    image.onload = () => settle(Infinity);
    image.onerror = () => settle(performance.now());
    image.src = url;
  }
  image.waiting?.add(loaded);
  // The one that nobody has asked for the longest goes first.
  tiles.set(url, image);
  if (tiles.size > KEPT) tiles.delete(tiles.keys().next().value);
  return image;
}

// What comes with the walk, by zoom.
const HELD = { 16: ALL, 17: LOCAL };
const inside = ({ west, east, north, south }, x, y, k = 1) => x >= west * k && x < east * k && y >= north * k && y < south * k;
// The zooms to draw, each over the one before. The map takes one after another as it comes closer.
// A single plan takes the one that is as fine as the page shows it, on any screen.
const onMap = ({ scale, ratio }) => [16, 17, 18, 19].filter((z, i) => scale * ratio > [0, 1.3, 1.8, 4][i]);
const alone = ({ scale }) => [16, 17, 18, 19].filter((z, i) => scale > [0, 1.1, 2.2, 4.5][i]);

// Draw one edition. `view` is a MapView or another with its px(), world(), size, scale and ratio.
// `loaded` hears of every tile that arrives. It has to be the same function in every picture, or it
// hears of one tile many times. The map keeps to the town that comes with the walk. A `single` plan
// may lie anywhere, and fetches only its finest zoom. Says how many tiles were drawn and how many
// are still to come. "harris" is one sheet, drawn as lines.
export function drawSheets(g, view, year, loaded, single = false) {
  if (year === "harris") return drawHarris(g, view, loaded);
  const { wide, high } = view, base = g.getTransform(), count = { drawn: 0, coming: 0 }, held = editions.includes(+year);
  const ground = [[0, 0], [wide, 0], [wide, high], [0, high]].map((p) => view.world(p)), zooms = single ? alone(view) : onMap(view);
  for (const z of zooms) {
    const [west, north, east, south] = boxOf(ground.map((p) => mercator(p, 2 ** z))).map(Math.floor);
    for (let x = west; x <= east; x++) for (let y = north; y <= south; y++) {
      const ours = held && HELD[z] && inside(HELD[z], x, y);
      if (!ours && !(single ? z === zooms.at(-1) : z > 17 && inside(ALL, x, y, 2 ** (z - 16)))) continue;
      const [o, p, q] = [scene(z, x, y), scene(z, x + 1, y), scene(z, x, y + 1)].map((at) => view.px(at));
      const [left, top, right, foot] = boxOf([o, p, q, [p[0] + q[0] - o[0], p[1] + q[1] - o[1]]]);
      if (left > wide || right < 0 || top > high || foot < 0) continue;
      const image = tile(`${ours ? "survey/" : ARCHIVE}${year}/${z}/${x}/${y}.png`, loaded), n = image.naturalWidth;
      if (image.waiting) count.coming++;
      if (image.waiting || !n) continue;
      count.drawn++;
      g.setTransform(base);
      g.transform((p[0] - o[0]) / n, (p[1] - o[1]) / n, (q[0] - o[0]) / n, (q[1] - o[1]) / n, o[0], o[1]);
      // A hair over the edge, so that no line shows between turned tiles.
      const over = (0.6 * n) / Math.hypot(p[0] - o[0], p[1] - o[1]);
      g.drawImage(image, 0, 0, n + over, n + over);
    }
  }
  g.setTransform(base);
  return count;
}

// ---- The ground
const DEEP = [16, 28, 43], SHORE = [44, 72, 92], FLATS = [71, 76, 71];
// Land by its height in metres. It is greener below and paler on the hills.
const HEIGHTS = [[0, 70, 82, 72], [45, 88, 97, 80], [110, 116, 116, 95], [240, 142, 137, 116]];
export const SEA = `rgb(${DEEP})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function landAt(metres) {
  const i = Math.max(1, HEIGHTS.findIndex(([h]) => h >= metres)), [[a, ...low], [b, ...high]] = [HEIGHTS[i - 1], HEIGHTS[i]];
  return mix(low, high, (metres - a) / (b - a));
}
// The map and the dialog about the walk share it.
let ground = null;
export const loadGround = () => (ground ??= shaded().catch((error) => { ground = null; throw error; }));
async function shaded() {
  const { head: parts, body } = unpack(await bytes("survey/seen/ground.gz"));
  // What mapGround.mjs means by the last byte of a square: for land its height, for water the flats
  // in the upper half and the nearness of the shore in the lower.
  const lands = Array.from({ length: 256 }, (_, k) => landAt(Math.min(k, 240))), waters = Array.from({ length: 256 }, (_, k) => mix(mix(DEEP, SHORE, (k & 15) / 15), FLATS, (k >> 4) / 15));
  let at = 0;
  for (const part of parts) {
    const { wide, high, step, fade = 0 } = part, n = wide * high, [cover, light, kind] = [0, 1, 2].map((k) => body.subarray(at + k * n, at + (k + 1) * n)), canvas = document.createElement("canvas");
    at += 3 * n;
    canvas.width = wide;
    canvas.height = high;
    const g = canvas.getContext("2d"), image = g.createImageData(wide, high), { data } = image;
    for (let k = 0, i = 0; k < n; k++, i += 4) {
      const share = cover[k] / 255, lit = 0.3 + (0.7 * light[k]) / 160, land = lands[share === 1 ? kind[k] : 0], water = share < 1 ? waters[kind[k]] : DEEP;
      for (let c = 0; c < 3; c++) data[i + c] = share * lit * land[c] + (1 - share) * water[c];
      const x = k % wide, y = (k - x) / wide, rim = Math.min(x, y, wide - 1 - x, high - 1 - y) * step;
      data[i + 3] = rim < fade ? (255 * rim) / fade : 255;
    }
    g.putImageData(image, 0, 0);
    Object.assign(part, { cover, canvas });
  }
  return {
    draw(g, view) {
      g.imageSmoothingEnabled = true;
      g.imageSmoothingQuality = "medium";
      for (const { canvas, x, y, wide, high, step } of parts) {
        const [a, b] = view.px(gridUp([x, y + high * step])), k = step * view.scale;
        if (a < view.wide && b < view.high && a + wide * k > 0 && b + high * k > 0) g.drawImage(canvas, a, b, wide * k, high * k);
      }
    },
    water(px, py) {
      const [east, north] = northUp([px, py]);
      for (const { cover, x, y, wide, high, step } of [...parts].reverse()) {
        const i = Math.floor((east - x) / step), j = Math.floor((y + high * step - north) / step);
        if (i >= 0 && j >= 0 && i < wide && j < high) return cover[j * wide + i] < 128;
      }
      return true;
    },
  };
}

// ---- The small map of the loaded tiles, with north up. See monitor.js.
export function mapBase(g, pose, refresh) {
  const size = 512, n = size * 2 ** 16;
  const [center, a, b] = [[0, 0], [1, 0], [0, 1]].map(([i, j]) => mercator([pose.x + i, pose.y + j], n)), { width: w, height: h } = g.canvas;
  g.translate(w / 2, h / 2);
  for (let x = ALL.west; x < ALL.east; x++) for (let y = ALL.north; y < ALL.south; y++) {
    const u = x * size - center[0], v = y * size - center[1];
    if (u > w / 2 || u + size < -w / 2 || v > h / 2 || v + size < -h / 2) continue;
    const image = tile(`survey/1884/16/${x}/${y}.png`, refresh);
    if (image.naturalWidth) g.drawImage(image, u, v, size, size);
  }
  g.fillStyle = "#081d2c73";
  g.fillRect(-w / 2, -h / 2, w, h);
  g.transform(a[0] - center[0], a[1] - center[1], center[0] - b[0], center[1] - b[1], 0, 0);
  g.translate(-pose.x, pose.y);
}
