// What lies under the map: the ground, which mapGround.mjs has shaded in the build, and the
// Sanborn maps as Web Mercator tiles, turned to the street grid.
import { bytes } from "../bytes.js";
import { fromScene, toScene } from "../coords.js";
import { ALL, ARCHIVE, LOCAL } from "../survey/sanborn.js";
import { bundled } from "../survey/oldMaps.js";
import { unpack } from "../survey/pointing.js";

const scene = (z, x, y) => {
  const n = 2 ** z, lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI;
  const p = toScene({ lat, lng: (x / n) * 360 - 180, alt: 0 });
  return [p.x, -p.z];
};
// The tiles of a zoom that a box of the scene touches.
function touched(z, [l, b, r, t]) {
  const n = 2 ** z, at = [[l, b], [r, b], [r, t], [l, t]].map(([x, y]) => {
    const { lat, lng } = fromScene({ x, y: 0, z: -y });
    return [((lng + 180) / 360) * n, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n];
  });
  const [xs, ys] = [0, 1].map((k) => at.map((p) => p[k]));
  return { west: Math.floor(Math.min(...xs)), east: Math.ceil(Math.max(...xs)), north: Math.floor(Math.min(...ys)), south: Math.ceil(Math.max(...ys)) };
}
const tiles = new Map(), KEPT = 260;
// `loaded` hears once when the tile is there or has failed. Several may wait for one tile.
function tile(url, loaded) {
  let image = tiles.get(url);
  if (image) tiles.delete(url);
  else {
    image = new Image();
    image.src = url;
  }
  if (!image.complete) for (const event of ["load", "error"]) image.addEventListener(event, loaded, { once: true });
  // The one that nobody has asked for the longest goes first.
  tiles.set(url, image);
  if (tiles.size > KEPT) tiles.delete(tiles.keys().next().value);
  return image.naturalWidth ? image : null;
}

// Draw one edition. `view` is a MapView or another with its px(), box(), scale and ratio. `loaded`
// hears of every tile that arrives. It has to be the same function in every picture, or it hears of
// one tile many times. `far` draws the edition also beyond the town that comes with the walk.
// Says how many tiles were drawn and how many are still to come.
export function drawSheets(g, view, year, loaded, far = false) {
  const box = view.box(), fine = view.scale * view.ratio, base = g.getTransform(), count = { drawn: 0, coming: 0 };
  function level(z, limits, root) {
    const near = touched(z, box), within = (side, choose) => (limits ? choose(near[side], limits[side]) : near[side]);
    const west = within("west", Math.max), east = within("east", Math.min), north = within("north", Math.max), south = within("south", Math.min);
    for (let x = west; x < east; x++) for (let y = north; y < south; y++) {
      const a = scene(z, x, y), b = scene(z, x + 1, y), c = scene(z, x, y + 1), d = [b[0] + c[0] - a[0], b[1] + c[1] - a[1]];
      const xs = [a[0], b[0], c[0], d[0]], ys = [a[1], b[1], c[1], d[1]];
      if (Math.min(...xs) > box[2] || Math.max(...xs) < box[0] || Math.min(...ys) > box[3] || Math.max(...ys) < box[1]) continue;
      const url = `${root}${year}/${z}/${x}/${y}.png`, image = tile(url, loaded);
      if (!image) {
        if (!tiles.get(url).complete) count.coming++;
        continue;
      }
      count.drawn++;
      const [o, p, q] = [a, b, c].map((at) => view.px(at)), n = image.naturalWidth;
      g.setTransform(base);
      g.transform((p[0] - o[0]) / n, (p[1] - o[1]) / n, (q[0] - o[0]) / n, (q[1] - o[1]) / n, o[0], o[1]);
      // A hair over the edge, so that no line shows between turned tiles.
      const over = (0.6 * n) / Math.hypot(p[0] - o[0], p[1] - o[1]);
      g.drawImage(image, 0, 0, n + over, n + over);
    }
  }
  const times = (k) => ({ west: ALL.west * k, east: ALL.east * k, north: ALL.north * k, south: ALL.south * k });
  const { west, east, north, south } = touched(16, box);
  // Where the walk has no overview of its own the archive gives it.
  if (far && !(bundled(year) && west >= ALL.west && east <= ALL.east && north >= ALL.north && south <= ALL.south)) level(16, null, ARCHIVE);
  if (bundled(year)) {
    level(16, ALL, "survey/");
    if (fine > 1.3) level(17, LOCAL, "survey/");
  }
  if (fine > 1.8) level(18, far ? null : times(4), ARCHIVE);
  if (fine > (far ? 5.5 : 4)) level(19, far ? null : times(8), ARCHIVE);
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
  const px = (x, y) => {
    const { lat, lng } = fromScene({ x, y: 0, z: -y });
    return { x: ((lng + 180) / 360) * n, y: ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n };
  };
  const center = px(pose.x, pose.y), a = px(pose.x + 1, pose.y), b = px(pose.x, pose.y + 1), { width: w, height: h } = g.canvas;
  g.translate(w / 2, h / 2);
  for (let x = ALL.west; x < ALL.east; x++) for (let y = ALL.north; y < ALL.south; y++) {
    const u = x * size - center.x, v = y * size - center.y;
    if (u > w / 2 || u + size < -w / 2 || v > h / 2 || v + size < -h / 2) continue;
    const image = tile(`survey/1884/16/${x}/${y}.png`, refresh);
    if (image) g.drawImage(image, u, v, size, size);
  }
  g.fillStyle = "#081d2c73";
  g.fillRect(-w / 2, -h / 2, w, h);
  g.transform(a.x - center.x, a.y - center.y, center.x - b.x, center.y - b.y, 0, 0);
  g.translate(-pose.x, pose.y);
}
