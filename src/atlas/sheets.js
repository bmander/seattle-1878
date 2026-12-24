// What lies under the map: the ground, which mapGround.mjs has shaded in the build, and the
// Sanborn maps as Web Mercator tiles, turned to the street grid.
import { bytes } from "../city.js";
import { fromScene, toScene } from "../coords.js";

export const editions = [1884, 1888, 1893];
// The sheets reach over so many tiles at zoom 16. They come with the walk, as do the blocks
// along Commercial Street at zoom 17. Closer views are fetched from the archive.
const WEST = 10496, EAST = 10499, NORTH = 22886, SOUTH = 22890;
const LOCAL = { west: 20993, east: 20997, north: 45772, south: 45779 };
const ARCHIVE = "https://storage.googleapis.com/seatimemap/";
export const credits = { text: "Historical maps via bmander.com/seamap", url: "https://bmander.com/seamap" };

const scene = (z, x, y) => {
  const n = 2 ** z, lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  const p = toScene({ lat, lng: (x / n) * 360 - 180, alt: 0 });
  return [p.x, -p.z];
};
const tiles = new Map(), KEPT = 260;
function tile(url, loaded) {
  let image = tiles.get(url);
  if (image) tiles.delete(url);
  else {
    image = new Image();
    image.onload = loaded;
    image.src = url;
  }
  // The one that nobody has asked for the longest goes first.
  tiles.set(url, image);
  if (tiles.size > KEPT) tiles.delete(tiles.keys().next().value);
  return image.naturalWidth ? image : null;
}

// Draw one edition. `view` is a MapView, `loaded` hears of every tile that arrives.
export function drawSheets(g, view, year, loaded) {
  const box = view.box(), fine = view.scale * view.ratio, base = g.getTransform();
  function level(z, { west, east, north, south }, url) {
    for (let x = west; x < east; x++) for (let y = north; y < south; y++) {
      const a = scene(z, x, y), b = scene(z, x + 1, y), c = scene(z, x, y + 1), d = [b[0] + c[0] - a[0], b[1] + c[1] - a[1]];
      const xs = [a[0], b[0], c[0], d[0]], ys = [a[1], b[1], c[1], d[1]];
      if (Math.min(...xs) > box[2] || Math.max(...xs) < box[0] || Math.min(...ys) > box[3] || Math.max(...ys) < box[1]) continue;
      const image = tile(url(x, y), loaded);
      if (!image) continue;
      const [o, p, q] = [a, b, c].map((at) => view.px(at)), n = image.naturalWidth;
      g.setTransform(base);
      g.transform((p[0] - o[0]) / n, (p[1] - o[1]) / n, (q[0] - o[0]) / n, (q[1] - o[1]) / n, o[0], o[1]);
      // A hair over the edge, so that no line shows between turned tiles.
      const over = (0.6 * n) / Math.hypot(p[0] - o[0], p[1] - o[1]);
      g.drawImage(image, 0, 0, n + over, n + over);
    }
  }
  const all = { west: WEST, east: EAST, north: NORTH, south: SOUTH }, times = (k) => Object.fromEntries(Object.entries(all).map(([side, v]) => [side, v * k]));
  level(16, all, (x, y) => `survey/${year}/16/${x}/${y}.png`);
  if (fine > 1.3) level(17, LOCAL, (x, y) => `survey/${year}/17/${x}/${y}.png`);
  if (fine > 1.8) level(18, times(4), (x, y) => `${ARCHIVE}${year}/18/${x}/${y}.png`);
  if (fine > 4) level(19, times(8), (x, y) => `${ARCHIVE}${year}/19/${x}/${y}.png`);
  g.setTransform(base);
}

// ---- The ground
export const SEA = "#111d2c";
export async function loadGround() {
  const data = await bytes("survey/seen/ground.gz"), start = data.indexOf(10) + 1, parts = JSON.parse(new TextDecoder().decode(data.subarray(0, start)));
  let at = start;
  for (const part of parts) {
    const { wide, high } = part, tone = data.subarray(at, (at += wide * high)), canvas = document.createElement("canvas");
    canvas.width = wide;
    canvas.height = high;
    const g = canvas.getContext("2d"), image = g.createImageData(wide, high);
    for (let k = 0; k < tone.length; k++) image.data.set(tone[k] ? [tone[k] * 0.5, tone[k] * 0.57, tone[k] * 0.62, 255] : [17, 29, 44, 255], 4 * k);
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
export function mapBase(g, pose, refresh, year = 1884) {
  const size = 512, n = size * 2 ** 16;
  const px = (x, y) => {
    const { lat, lng } = fromScene({ x, y: 0, z: -y });
    return { x: ((lng + 180) / 360) * n, y: ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n };
  };
  const center = px(pose.x, pose.y), a = px(pose.x + 1, pose.y), b = px(pose.x, pose.y + 1), { width: w, height: h } = g.canvas;
  g.translate(w / 2, h / 2);
  for (let x = WEST; x < EAST; x++) for (let y = NORTH; y < SOUTH; y++) {
    const u = x * size - center.x, v = y * size - center.y;
    if (u > w / 2 || u + size < -w / 2 || v > h / 2 || v + size < -h / 2) continue;
    const image = tile(`survey/${year}/16/${x}/${y}.png`, refresh);
    if (image) g.drawImage(image, u, v, size, size);
  }
  g.fillStyle = "#081d2c73";
  g.fillRect(-w / 2, -h / 2, w, h);
  g.transform(a.x - center.x, a.y - center.y, center.x - b.x, center.y - b.y, 0, 0);
  g.translate(-pose.x, pose.y);
}
