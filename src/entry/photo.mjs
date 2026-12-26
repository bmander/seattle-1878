// Takes the photo with which the page opens: the first view from the threshold, on the date and at
// the hour of the first visit, out of the walk in dist/. Run it after a change to that view, and
// build again. The build says when it may be time.
//   npm run build && node src/entry/photo.mjs && npm run build
// It writes photo.webp, small.webp for the page itself, and photo.json, which says what the photo
// shows. It takes a minute and needs Playwright with a Chromium.
//   node src/entry/photo.mjs <folder>   leaves the files in another folder, to look at them
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { context } from "esbuild";
import { threshold } from "../places.js";
import { START, START_HOUR } from "../years.js";
import { fromScene } from "../coords.js";
import { viewHash } from "../viewHash.js";
import { HIGH, WIDE } from "./size.js";
import { keyOf } from "./key.mjs";

const { chromium } = createRequire(import.meta.url)("playwright");
const folder = process.argv[2] ?? "src/entry";
// The processor draws without smooth edges. So every picture is drawn in tiles, twice as large
// as it will be. The rim of a tile is thrown away, for the shade in the corners of walls looks
// at its neighbours.
const TILE = 800, RIM = 40, SHARP = 2;
const [x, y] = threshold.at, spot = fromScene({ x, y: 0, z: -y }), [yaw, pitch] = threshold.look;

const site = await context({}), { port } = await site.serve({ servedir: "dist", host: "127.0.0.1" });
const browser = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: TILE, height: TILE }, reducedMotion: "reduce" });
page.on("pageerror", (error) => { throw error; });
// The loop of the walk draws nothing. It would only hold up the building of the town.
await page.addInitScript(() => {
  let study;
  Object.defineProperty(window, "study", { configurable: true, get: () => study, set(value) {
    study = value;
    const { viewer } = study, { draw } = viewer;
    viewer.draw = (pose, film, moving, flight, cameras) => viewer.aim(pose, flight, cameras);
    study.draw = draw;
  } });
});
await page.goto(`http://127.0.0.1:${port}/?debug=1&intro=0${viewHash({ x, y, yaw, pitch, zoom: 1 }, 1, START, START_HOUR)}`);
// All that stands at the date has to be there, the farthest house as well.
await page.waitForFunction(() => {
  const { later, streamer, burnt } = window.study ?? {};
  return later?.settled(Infinity) && burnt.settled && streamer.stats.count > 0 && !streamer.stats.waiting;
}, null, { timeout: 180000, polling: 200 });

await page.evaluate(({ TILE, RIM, hour }) => {
  const { viewer, pose, streamer, draw } = study, { camera } = viewer, first = { ...pose }, T = camera.constructor.prototype;
  const next = () => new Promise(requestAnimationFrame), PART = TILE - 2 * RIM;
  // The camera is set anew for every picture. This one has the last word.
  let lens = null;
  camera.updateProjectionMatrix = function () {
    if (lens) {
      const { wide, high, w, h, left, top } = lens;
      Object.assign(this, { zoom: 1, aspect: wide / high, fov: (360 / Math.PI) * Math.atan(high) });
      this.view = { enabled: true, fullWidth: w, fullHeight: h, offsetX: left - RIM, offsetY: top - RIM, width: TILE, height: TILE };
    }
    T.updateProjectionMatrix.call(this);
  };
  window.webp = (canvas, w, h, quality) => {
    const small = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = small.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(canvas, 0, 0, w, h);
    // The light and the colours of the film, as `finish` in shaders.js has them. Its noise is new
    // in every picture, and its dark corners go by the screen: #entry::after has those.
    const picture = g.getImageData(0, 0, w, h), { data } = picture;
    for (let i = 0; i < data.length; i += 4) {
      const col = [0.59, 0.47, 0.35].map((from, k) => data[i + k] / 255 + 0.22 * Math.max(data[i + k] / 255 - from, 0));
      const y = 0.299 * col[0] + 0.587 * col[1] + 0.114 * col[2], t = Math.min(1, Math.max(0, (y - 0.02) / 0.2)), dark = 0.024 * (1 - t * t * (3 - 2 * t));
      [-0.006, -0.004, 0.009].forEach((more, k) => (data[i + k] = 255 * (y + 0.94 * (col[k] - y) + more - dark)));
    }
    g.putImageData(picture, 0, 0);
    return small.toDataURL("image/webp", quality).split(",")[1];
  };
  // The first view, with half its sides at a distance of one.
  window.taken = async ({ wide, high, w, h }) => {
    const picture = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = picture.getContext("2d");
    Object.assign(pose, first);
    // What one turns to may still have to come.
    for (let calm = 0; calm < 3; await next()) {
      streamer.update(pose);
      viewer.aim(pose);
      calm = streamer.stats.waiting || !study.later.settled(Infinity) ? 0 : calm + 1;
    }
    const { now } = performance;
    performance.now = () => 1000; // Smoke and waves hold still from tile to tile.
    for (let top = 0; top < h; top += PART) for (let left = 0; left < w; left += PART) {
      lens = { wide, high, w, h, left, top };
      draw(pose, 0, false, null, null);
      g.drawImage(viewer.renderer.domElement, RIM, RIM, PART, PART, left, top, PART, PART);
      lens = null;
    }
    performance.now = now;
    return picture;
  };
  // The time has gone on meanwhile.
  study.when.to(Math.floor(study.when.at) + hour / 24);
  // No camera of a photographer stands in the picture.
  if (document.getElementById("photos").checked) document.getElementById("photos").click();
  study.cameras.draw(true);
}, { TILE, RIM, hour: START_HOUR });

mkdirSync(folder, { recursive: true });
const h = 1500, w = Math.round((h * WIDE) / HIGH);
const files = await page.evaluate(async ({ SHARP, w, h, wide, high }) => {
  const picture = await taken({ wide, high, w: SHARP * w, h: SHARP * h });
  return { photo: webp(picture, w, h, 0.8), small: webp(picture, Math.round((620 * w) / h), 620, 0.5) };
}, { SHARP, w, h, wide: WIDE, high: HIGH });
await browser.close();
await site.dispose();
for (const [name, data] of Object.entries(files)) {
  const bytes = Buffer.from(data, "base64");
  writeFileSync(join(folder, name + ".webp"), bytes);
  console.log(name.padEnd(6), bytes.length, "bytes");
}
writeFileSync(join(folder, "photo.json"), JSON.stringify({ key: keyOf(), at: threshold.at, look: threshold.look, year: START, hour: START_HOUR }, null, 1) + "\n");
