// Takes the picture with which the page opens: all that one sees from the threshold, on the date
// and at the hour of the first visit, out of the walk in dist/. Run it after a change to that
// view, and build again. The build says when it may be time.
//   npm run build && node src/entry/picture.mjs && npm run build
// It writes the faces of faces.js, the poster within the page and picture.json, with what the
// controls say there. It takes a minute or two and needs Playwright with a Chromium.
//   node src/entry/picture.mjs <folder>   leaves the files in another folder, to look at them
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { context } from "esbuild";
import { threshold } from "../places.js";
import { START, START_HOUR } from "../years.js";
import { fromScene } from "../coords.js";
import { viewHash } from "../viewHash.js";
import { FACES, POSTER, REACH, SMALL } from "./faces.js";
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
  const jpeg = (canvas, w, h, quality) => {
    const small = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = small.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(canvas, 0, 0, w, h);
    return small.toDataURL("image/webp", quality).split(",")[1];
  };
  // A picture that way, with half its sides at a distance of one.
  window.taken = async ({ yaw, pitch, wide, high, w, h }) => {
    const picture = Object.assign(document.createElement("canvas"), { width: w, height: h }), g = picture.getContext("2d");
    Object.assign(pose, first, { yaw, pitch });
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
  window.jpeg = jpeg;
  // The time has gone on meanwhile.
  study.when.to(Math.floor(study.when.at) + hour / 24);
  // No camera of a photographer stands in the picture.
  if (document.getElementById("photos").checked) document.getElementById("photos").click();
  study.cameras.draw(true);
  window.row = document.createElement("canvas");
}, { TILE, RIM, hour: START_HOUR });

mkdirSync(folder, { recursive: true });
const keep = (name, data) => {
  const bytes = Buffer.from(data, "base64");
  writeFileSync(join(folder, name), bytes);
  console.log(name.padEnd(12), bytes.length, "bytes");
};
// The way to a face: yaw and pitch.
const turned = ([right, up, ahead]) => up ? [yaw, (up * Math.PI) / 2] : [yaw - Math.atan2(right, ahead), 0];
for (const [i, { name, ahead, size, quality }] of FACES.entries()) {
  const [yaw, pitch] = turned(ahead);
  keep(name + ".webp", await page.evaluate(async ({ yaw, pitch, side, size, quality, reach, i, small, count }) => {
    const picture = await taken({ yaw, pitch, wide: reach, high: reach, w: side, h: side });
    if (!i) Object.assign(row, { width: small * count, height: small });
    const g = row.getContext("2d");
    g.imageSmoothingQuality = "high";
    g.drawImage(picture, i * small, 0, small, small);
    return jpeg(picture, size, size, quality);
  }, { yaw, pitch, side: size * SHARP, size, quality, reach: REACH, i, small: SMALL, count: FACES.length }));
}
keep("small.webp", await page.evaluate(() => row.toDataURL("image/webp", 0.6).split(",")[1]));
{
  const h = 620, w = Math.round((h * POSTER.wide) / POSTER.high);
  keep("poster.webp", await page.evaluate(async ({ w, h, ...view }) => jpeg(await taken({ ...view, w: 2 * w, h: 2 * h }), w, h, 0.5), { yaw, pitch, ...POSTER, w, h }));
}
// What the controls say there. The strip of the hours is as wide as it can get.
await page.setViewportSize({ width: 1000, height: 700 });
await page.waitForTimeout(500);
const says = await page.evaluate(async (hour) => {
  study.when.to(Math.floor(study.when.at) + hour / 24);
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
  const $ = (id) => document.getElementById(id), html = (id) => $(id).innerHTML, strip = $("strip");
  return {
    title: document.querySelector("header h1").textContent,
    html: Object.fromEntries(["corner", "thisYear", "weather", "clock", "date", "taken", "events"].map((id) => [id, html(id)])),
    weather: $("weather").title,
    year: +$("year").value, at: $("year").style.getPropertyValue("--at"),
    rest: !$("rest").hidden,
    strip: strip.toDataURL("image/webp", 0.8),
  };
}, START_HOUR);
await browser.close();
await site.dispose();
writeFileSync(join(folder, "picture.json"), JSON.stringify({ key: keyOf(), at: threshold.at, spot: [spot.lat, spot.lng], look: threshold.look, year: START, hour: START_HOUR, says }, null, 1) + "\n");
