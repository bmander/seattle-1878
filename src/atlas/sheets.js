// What lies under the map: the ground, which mapGround.mjs has shaded in the build, and the
// Sanborn maps as Web Mercator tiles, turned to the street grid.
import { bytes } from "../bytes.js";
import { mercator, toScene } from "../coords.js";
import { boxOf } from "../footprints.js";
import { ALL, ARCHIVE, LOCAL, editions } from "../survey/sanborn.js";
import { unpack } from "../survey/pointing.js";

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
// are still to come.
export function drawSheets(g, view, year, loaded, single = false) {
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
export const SEA = "#111d2c";
export async function loadGround() {
  const { head: parts, body } = unpack(await bytes("survey/seen/ground.gz"));
  // The colour of every tone as four bytes, to write them all at once.
  const colours = Uint8ClampedArray.from({ length: 1024 }, (_, i) => [17, 29, 44, 255][i % 4]);
  for (let t = 1; t < 256; t++) colours.set([t * 0.5, t * 0.57, t * 0.62, 255], 4 * t);
  const ink = new Uint32Array(colours.buffer);
  let at = 0;
  for (const part of parts) {
    const { wide, high } = part, tone = body.subarray(at, (at += wide * high)), canvas = document.createElement("canvas");
    canvas.width = wide;
    canvas.height = high;
    const g = canvas.getContext("2d"), image = g.createImageData(wide, high), dots = new Uint32Array(image.data.buffer);
    for (let k = 0; k < tone.length; k++) dots[k] = ink[tone[k]];
    g.putImageData(image, 0, 0);
    Object.assign(part, { tone, canvas });
  }
  return {
    draw(g, view) {
      g.imageSmoothingEnabled = true;
      for (const { canvas, x, y, wide, high, step } of parts) {
        const [a, b] = view.px([x, y + high * step]);
        g.drawImage(canvas, a, b, wide * step * view.scale, high * step * view.scale);
      }
    },
    water(px, py) {
      for (const { tone, x, y, wide, high, step } of [...parts].reverse()) {
        const i = Math.floor((px - x) / step), j = Math.floor((y + high * step - py) / step);
        if (i >= 0 && j >= 0 && i < wide && j < high) return !tone[j * wide + i];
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
