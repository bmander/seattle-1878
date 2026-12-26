// What a frame of the walk costs, and whether a change of the renderer shows in the picture.
//   node test/measure.mjs shoot <folder> [query ...]   counts and pictures of dist/ at a few places
//   node test/measure.mjs compare <before> <after>     differences between two such folders
//   node test/measure.mjs load [query ...]             how long dist/ takes until the walk shows and stands
//   node test/measure.mjs entry [folder]               whether the photo of the entry is still the walk
// It needs Playwright with a Chromium, and is no part of npm test. The clock of the page stands
// still, so that two runs of one build give the same picture. The milliseconds of a renderer
// without a graphics card mean little: judge by the counts. The clock runs for load alone. Its
// files come at once, so what it tells is the work of the page. Compare it on one computer only,
// with nothing else going on.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { context } from "esbuild";

const { chromium } = createRequire(import.meta.url)("playwright");
const [mode, first, ...rest] = process.argv.slice(2);
const places = ["stop=1", "stop=3", "stop=6", "stop=8", "stop=6&year=1890", "place=stable", "photo=K"];
const launch = () => chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const file = (query) => query.replace(/[^a-z0-9]+/gi, "-");

async function shoot(folder, queries) {
  mkdirSync(folder, { recursive: true });
  const site = await context({}), { port } = await site.serve({ servedir: "dist", host: "127.0.0.1" });
  const browser = await launch(), rows = {};
  // The processor takes twenty seconds to compile the shaders of a page. So the stops share one.
  const stops = queries.filter((q) => /^stop=\d+(&year=\d+)?$/.test(q)), pages = [stops, ...queries.filter((q) => !stops.includes(q)).map((q) => [q])].filter((p) => p.length);
  async function run(list) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, reducedMotion: "reduce" });
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
    await page.addInitScript(() => {
      const next = window.requestAnimationFrame.bind(window);
      performance.now = () => 1000;
      window.requestAnimationFrame = (fn) => next(() => fn(1000));
      // The loop of the walk draws nothing. Only study.draw below does.
      let study;
      Object.defineProperty(window, "study", { configurable: true, get: () => study, set(value) {
        study = value;
        const { viewer } = study, { draw } = viewer;
        viewer.draw = () => {};
        study.draw = (...how) => draw(...how);
      } });
    });
    await page.goto(`http://127.0.0.1:${port}/?debug=1&intro=0&${list[0]}`);
    await page.waitForFunction(() => window.study?.viewer.later, null, { timeout: 60000, polling: 100 });
    for (const [i, query] of list.entries()) {
      if (i) await page.evaluate(([stop, year]) => {
        study.when.set(year ?? 1878.33);
        study.stand(study.landmarks[stop - 1]);
      }, query.match(/\d+/g).map(Number));
      await page.waitForTimeout(400);
      const ready = await page.waitForFunction(() => study.streamer.stats.count > 0 && !study.streamer.stats.waiting, null, { timeout: 15000, polling: 100 }).then(() => true, () => false);
      // The mill grows by one part with every frame near it.
      await page.evaluate(() => new Promise((done) => { let n = 30; const wait = () => (n-- ? requestAnimationFrame(wait) : done()); wait(); }));
      const { picture, ...row } = await page.evaluate(() => {
        const { viewer: v, pose, cameras } = study, R = v.renderer, render = R.render, passes = [];
        R.info.autoReset = false;
        R.render = (scene, camera) => {
          R.info.reset();
          render.call(R, scene, camera);
          const { calls, triangles } = R.info.render, t = R.getRenderTarget();
          passes.push({ scene: scene === v.scene ? "town" : scene === v.far ? "far" : "other", calls, triangles, size: t ? `${t.width}x${t.height}` : "canvas" });
        };
        study.draw(pose, 0, false, null, cameras);
        const picture = R.domElement.toDataURL("image/png");
        R.render = render;
        R.info.autoReset = true;
        const sum = (key) => passes.reduce((n, p) => n + p[key], 0), { x, y, z, yaw, pitch } = pose;
        return { picture, triangles: sum("triangles"), calls: sum("calls"), passes, pose: { x, y, z, yaw, pitch }, tiles: study.streamer.stats.count };
      });
      writeFileSync(join(folder, file(query) + ".png"), Buffer.from(picture.split(",")[1], "base64"));
      rows[query] = { ready, errors, ...row };
      console.log(query, ready ? "" : "NOT SETTLED", `${row.triangles} triangles, ${row.calls} calls`, errors.length ? errors : "");
      errors = [];
    }
    await page.close();
  }
  await Promise.all(pages.map(run));
  await browser.close();
  await site.dispose();
  writeFileSync(join(folder, "counts.json"), JSON.stringify(Object.fromEntries(queries.map((q) => [q, rows[q]])), null, 1));
}

async function compare(before, after) {
  const read = (folder) => JSON.parse(readFileSync(join(folder, "counts.json"), "utf8")), [a, b] = [read(before), read(after)];
  const browser = await launch(), page = await browser.newPage();
  for (const query of Object.keys(a).filter((q) => b[q])) {
    const urls = [before, after].map((folder) => "data:image/png;base64," + readFileSync(join(folder, file(query) + ".png")).toString("base64"));
    const d = await page.evaluate(async (urls) => {
      const [p, q] = await Promise.all(urls.map(async (url) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const c = new OffscreenCanvas(image.width, image.height).getContext("2d");
        c.drawImage(image, 0, 0);
        return c.getImageData(0, 0, image.width, image.height);
      }));
      if (p.width !== q.width || p.height !== q.height) return null;
      let changed = 0, strong = 0, most = 0;
      for (let i = 0; i < p.data.length; i += 4) {
        const by = Math.max(...[0, 1, 2].map((k) => Math.abs(p.data[i + k] - q.data[i + k])));
        changed += by > 0;
        strong += by > 8;
        most = Math.max(most, by);
      }
      return { changed, strong, most, all: p.data.length / 4 };
    }, urls);
    const part = (n) => ((100 * n) / d.all).toFixed(3) + "%";
    console.log(query, `triangles ${a[query].triangles} -> ${b[query].triangles}, calls ${a[query].calls} -> ${b[query].calls},`,
      d ? `pixels changed ${part(d.changed)}, by more than 8: ${part(d.strong)}, most ${d.most}` : "pictures of two sizes");
  }
  await browser.close();
}

// The first view, a scene of 1878 and one of a later year.
const scenes = ["", "place=stable", "place=stable&year=1893"];
const NEAR = 150; // metres
async function load(queries) {
  const site = await context({}), { port } = await site.serve({ servedir: "dist", host: "127.0.0.1" });
  const browser = await launch();
  // One after another, since each needs all processors.
  for (const query of queries) {
    const page = await browser.newPage({ viewport: { width: 800, height: 450 } }), files = new Set(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => r.ok() && files.add(new URL(r.url()).pathname.slice(1) || "index.html"));
    await page.addInitScript((NEAR) => {
      const times = (window.loading = { walk: null, near: null, all: null, pauses: [] });
      new PerformanceObserver((list) => list.getEntries().forEach((e) => times.pauses.push([e.startTime, e.duration]))).observe({ entryTypes: ["longtask"] });
      document.addEventListener("DOMContentLoaded", () => {
        const main = document.querySelector("main"), has = (name) => main.classList.contains(name);
        const look = () => {
          if (!has("waiting")) times.walk ??= performance.now();
          if (!has("building")) times.all ??= performance.now();
        };
        new MutationObserver(look).observe(main, { attributes: true, attributeFilter: ["class"] });
        const quit = setInterval(() => {
          const { streamer, later, when } = window.study ?? {};
          if (times.walk === null || !streamer?.stats.count || streamer.stats.waiting || when.goal > 1879 && later?.left(NEAR) !== 0) return;
          times.near = performance.now();
          clearInterval(quit);
        }, 100);
      });
    }, NEAR);
    await page.goto(`http://127.0.0.1:${port}/?debug=1&${query}`, { waitUntil: "commit" });
    await page.waitForFunction(() => window.loading?.all && window.loading.near, null, { timeout: 120000, polling: 200 }).catch(() => {});
    // Servers pack scripts and pages on the way.
    const size = (f) => (/\.(js|html|json|css)$/.test(f) ? gzipSync(readFileSync("dist/" + f)) : readFileSync("dist/" + f)).length;
    const bytes = [...files].filter((f) => existsSync("dist/" + f)).reduce((sum, f) => sum + size(f), 0);
    const { walk, near, all, pauses, paint } = await page.evaluate(() => ({ ...window.loading, paint: performance.getEntriesByName("first-contentful-paint")[0]?.startTime }));
    const seconds = (ms) => (ms / 1000).toFixed(1) + " s", after = pauses.filter(([start]) => start >= walk).map(([, ms]) => ms);
    console.log(`?${query}`.padEnd(26), `${query ? "bar" : "photo"} after ${seconds(paint ?? NaN)}, first live picture after ${seconds(walk ?? NaN)}, all within ${NEAR} m after ${seconds(near ?? NaN)}, all in view after ${seconds(all ?? NaN)}, ${(bytes / 1e6).toFixed(1)} MB by then,`,
      `pauses in the walk: ${seconds(after.reduce((sum, ms) => sum + ms, 0))}, longest ${seconds(Math.max(0, ...after))}`, errors.length ? errors : "");
    await page.close();
  }
  await browser.close();
  await site.dispose();
}

// The photo of the entry, src/entry/, beside the walk where that has all, with the light of its
// film. The controls and the shade behind them are left out. Edges are smooth in the one and not in the other without a
// graphics card, so squares of 8 pixels are compared.
const SCREENS = [["wide", 1280, 720], ["very wide", 1920, 540], ["square", 800, 800], ["phone", 390, 844], ["narrow", 360, 860]];
const MEAN = 3, FAR = 24, SHARE = 0.01; // of 255: the mean difference, and that which only this share of the squares may pass
async function agree(folder) {
  if (folder) mkdirSync(folder, { recursive: true });
  const site = await context({}), { port } = await site.serve({ servedir: "dist", host: "127.0.0.1" }), browser = await launch();
  // Without its viewer the page stays with the photo.
  const entry = await browser.newPage(), walk = await browser.newPage({ reducedMotion: "reduce" });
  await entry.route("**/viewer.js*", (route) => route.abort());
  await walk.addInitScript(() => {
    let study;
    Object.defineProperty(window, "study", { configurable: true, get: () => study, set(value) {
      study = value;
      const { viewer } = study, { draw } = viewer;
      viewer.draw = (pose, film, moving, flight, cameras) => viewer.aim(pose, flight, cameras);
      study.draw = draw;
    } });
  });
  await entry.goto(`http://127.0.0.1:${port}/`);
  await entry.waitForFunction(() => document.getElementById("entryPhoto").src.includes("photo.webp"));
  await entry.addStyleTag({ content: "#load { display: none } #entry { --shade: linear-gradient(#0000, #0000) }" });
  await walk.goto(`http://127.0.0.1:${port}/?debug=1`);
  await walk.waitForFunction(() => window.study?.later?.settled(Infinity) && !study.streamer.stats.waiting, null, { timeout: 90000, polling: 200 });
  for (const [name, width, height] of SCREENS) {
    for (const page of [entry, walk]) await page.setViewportSize({ width, height });
    await entry.waitForTimeout(300);
    const a = (await entry.screenshot()).toString("base64");
    const b = await walk.evaluate(async () => {
      const { viewer, pose, streamer } = study;
      // The photo is without the frames of the photographers, which show where one may click.
      document.getElementById("photos").checked = false;
      study.cameras.draw(true);
      for (let calm = 0; calm < 3; await new Promise(requestAnimationFrame)) calm = (streamer.update(pose), viewer.aim(pose), streamer.stats.waiting) ? 0 : calm + 1;
      viewer.resize();
      study.draw(pose, 1, false, null, null);
      return viewer.renderer.domElement.toDataURL("image/png").split(",")[1];
    });
    if (folder) for (const [data, kind] of [[a, "photo"], [b, "walk"]]) writeFileSync(join(folder, `${file(name)}-${kind}.png`), Buffer.from(data, "base64"));
    const { mean, far } = await entry.evaluate(async ({ pictures, w, h, FAR }) => {
      const [p, q] = await Promise.all(pictures.map(async (data) => {
        const image = new Image();
        image.src = "data:image/png;base64," + data;
        await image.decode();
        const g = Object.assign(document.createElement("canvas"), { width: w * 8, height: h * 8 }).getContext("2d");
        g.drawImage(image, 0, 0, w * 8, h * 8);
        const { data: d } = g.getImageData(0, 0, w * 8, h * 8), sums = new Float32Array(3 * w * h);
        for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sums[3 * ((i / 4 % (w * 8) >> 3) + w * ((i / 4 / (w * 8) | 0) >> 3)) + k] += d[i + k] / 64;
        return sums;
      }));
      let mean = 0, far = 0;
      for (let i = 0; i < p.length; i += 3) {
        const by = [0, 1, 2].map((k) => Math.abs(p[i + k] - q[i + k]));
        mean += (by[0] + by[1] + by[2]) / p.length;
        far += Math.max(...by) > FAR;
      }
      return { mean, far: far / (w * h) };
    }, { pictures: [a, b], w: width >> 3, h: height >> 3, FAR });
    const good = mean < MEAN && far < SHARE;
    if (!good) process.exitCode = 1;
    console.log(name.padEnd(14), `mean difference ${mean.toFixed(2)} of 255, squares that differ by more than ${FAR}: ${(100 * far).toFixed(2)}%`, good ? "" : "TOO MUCH. If the town has changed, run node src/entry/photo.mjs");
  }
  await browser.close();
  await site.dispose();
}

if (mode === "shoot" && first) await shoot(first, rest.length ? rest : places);
else if (mode === "compare" && rest[0]) await compare(first, rest[0]);
else if (mode === "load") await load(process.argv.length > 3 ? process.argv.slice(3) : scenes);
else if (mode === "entry") await agree(first);
else {
  console.error("node test/measure.mjs shoot <folder> [query ...] | compare <before> <after> | load [query ...] | entry [folder]");
  process.exitCode = 1;
}
