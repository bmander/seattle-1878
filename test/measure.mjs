// What a frame of the walk costs, and whether a change of the renderer shows in the picture.
//   node test/measure.mjs shoot <folder> [query ...]   counts and pictures of dist/ at a few places
//   node test/measure.mjs compare <before> <after>     differences between two such folders
//   node test/measure.mjs cost [stop=n[&year=n] ...]   what a picture costs the page, and the memory of the town
//   node test/measure.mjs load [query ...]             how long dist/ takes until the walk shows and stands
// It needs Playwright with a Chromium, and is no part of npm test. The clock of the page stands
// still, so that two runs of one build give the same picture. The milliseconds of a renderer
// without a graphics card mean little: judge by the counts. The clock runs for load alone. Its
// files come at once, so what it tells is the work of the page, and of the crew by the kind of order.
// The milliseconds of cost are those of the page alone and not of the renderer. Compare them and
// those of load on one computer only, with nothing else going on.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { context } from "esbuild";

const { chromium } = createRequire(import.meta.url)("playwright");
const [mode, first, ...rest] = process.argv.slice(2);
// Another build than that in dist/, to compare the two: DIST=/tmp/before node test/measure.mjs cost
const folderOf = process.env.DIST ?? "dist";
const places = ["stop=1", "stop=3", "stop=6", "stop=8", "stop=6&year=1890", "place=stable", "photo=K"];
const launch = () => chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const file = (query) => query.replace(/[^a-z0-9]+/gi, "-");

// The clock of the page stands still, and the loop of the walk draws nothing. Only study.draw does.
// realNow() still tells the time.
const frozen = (page) => page.addInitScript(() => {
  const next = window.requestAnimationFrame.bind(window);
  window.realNow = performance.now.bind(performance);
  performance.now = () => 1000;
  window.requestAnimationFrame = (fn) => next(() => fn(1000));
  let study;
  Object.defineProperty(window, "study", { configurable: true, get: () => study, set(value) {
    study = value;
    const { viewer } = study, { draw } = viewer;
    viewer.draw = () => {};
    study.draw = (...how) => draw(...how);
  } });
});
const standAt = (page, query) => page.evaluate(([stop, year]) => {
  study.when.set(year ?? 1878.33);
  study.stand(study.landmarks[stop - 1]);
}, query.match(/\d+/g).map(Number));

async function shoot(folder, queries) {
  mkdirSync(folder, { recursive: true });
  const site = await context({}), { port } = await site.serve({ servedir: folderOf, host: "127.0.0.1" });
  const browser = await launch(), rows = {};
  // The processor takes twenty seconds to compile the shaders of a page. So the stops share one.
  const stops = queries.filter((q) => /^stop=\d+(&year=\d+)?$/.test(q)), pages = [stops, ...queries.filter((q) => !stops.includes(q)).map((q) => [q])].filter((p) => p.length);
  async function run(list) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, reducedMotion: "reduce" });
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && errors.push(m.text()));
    await frozen(page);
    await page.goto(`http://127.0.0.1:${port}/?debug=1&intro=0&${list[0]}`);
    await page.waitForFunction(() => window.study?.viewer.later, null, { timeout: 60000, polling: 100 });
    for (const [i, query] of list.entries()) {
      if (i) await standAt(page, query);
      await page.waitForTimeout(400);
      const ready = await page.waitForFunction(() => study.streamer.stats.count > 0 && !study.streamer.stats.waiting, null, { timeout: 15000, polling: 100 }).then(() => true, () => false);
      // The mill grows by one part with every frame near it.
      await page.evaluate(() => new Promise((done) => { let n = 30; const wait = () => (n-- ? requestAnimationFrame(wait) : done()); wait(); }));
      const { picture, ...row } = await page.evaluate(() => {
        const { viewer: v, pose, cameras } = study, R = v.renderer, render = R.render, passes = [];
        R.info.autoReset = false;
        R.info.reset();
        // The landscape is drawn in the middle of the town, see src/townFirst.js. Each pass counts its own.
        let inner = { calls: 0, triangles: 0 };
        R.render = (scene, camera) => {
          const { calls: c, triangles: d } = R.info.render, outer = inner;
          inner = { calls: 0, triangles: 0 };
          render.call(R, scene, camera);
          const all = { calls: R.info.render.calls - c, triangles: R.info.render.triangles - d }, t = R.getRenderTarget();
          const calls = all.calls - inner.calls, triangles = all.triangles - inner.triangles;
          inner = { calls: outer.calls + all.calls, triangles: outer.triangles + all.triangles };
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

async function cost(queries) {
  const site = await context({}), { port } = await site.serve({ servedir: folderOf, host: "127.0.0.1" });
  // A small picture, for the page has the same work with it and the renderer much less.
  const browser = await launch(), page = await browser.newPage({ viewport: { width: 480, height: 270 }, reducedMotion: "reduce" }), tools = await page.context().newCDPSession(page);
  page.on("pageerror", (e) => console.error(e.message));
  // What the graphics card holds of corners and of the order in which they are drawn.
  await page.addInitScript(() => {
    const card = (window.card = { corners: 0, index: 0 }), sizes = new WeakMap(), P = WebGL2RenderingContext.prototype, { bufferData, deleteBuffer } = P;
    P.bufferData = function (target, data, ...how) {
      const index = target === this.ELEMENT_ARRAY_BUFFER, buffer = this.getParameter(index ? this.ELEMENT_ARRAY_BUFFER_BINDING : this.ARRAY_BUFFER_BINDING);
      if (buffer && (index || target === this.ARRAY_BUFFER)) sizes.set(buffer, [index ? "index" : "corners", data.byteLength ?? data]), (card[index ? "index" : "corners"] += data.byteLength ?? data);
      return bufferData.call(this, target, data, ...how);
    };
    P.deleteBuffer = function (buffer) {
      const [kind, size] = sizes.get(buffer) ?? [];
      if (kind) sizes.delete(buffer), (card[kind] -= size);
      return deleteBuffer.call(this, buffer);
    };
  });
  await frozen(page);
  await page.goto(`http://127.0.0.1:${port}/?debug=1&intro=0&${queries[0]}`);
  await page.waitForFunction(() => window.study?.viewer.later, null, { timeout: 60000, polling: 100 });
  for (const query of queries) {
    await standAt(page, query);
    await page.waitForTimeout(400);
    await page.waitForFunction(() => !study.streamer.stats.waiting && (study.when.now < 1879 || !study.later.left(400)), null, { timeout: 15000, polling: 100 }).catch(() => console.warn("NOT SETTLED"));
    const row = await page.evaluate(() => {
      const { viewer: v, pose, cameras } = study, gl = v.renderer.getContext(), one = new Uint8Array(4), FRAMES = 40;
      const turn = () => Array.from({ length: FRAMES }, (_, i) => {
        const from = realNow();
        study.draw({ ...pose, yaw: pose.yaw + 0.004 * i }, 0, true, null, cameras);
        const took = realNow() - from;
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, one); // The renderer finishes, and does not get in the way of the next.
        return took;
      }).sort((a, b) => a - b);
      turn(); // What has to be made once is made now.
      const times = turn();
      let objects = 0, moving = 0;
      const seen = new Set(), bytes = {};
      for (const world of [v.scene, v.far]) world.traverse((m) => {
        objects++;
        moving += m.matrixAutoUpdate;
        for (const [name, a] of m.geometry ? [...Object.entries(m.geometry.attributes), ["index", m.geometry.index]] : []) {
          // Some are held only on their way to the card, see src/passing.js.
          const list = a?.data ?? a, array = list && "held" in list ? list.held : list?.array;
          if (!array || seen.has(array.buffer)) continue;
          seen.add(array.buffer);
          bytes[name] = (bytes[name] ?? 0) + array.buffer.byteLength;
        }
      });
      return { card, middle: times[FRAMES >> 1], slow: times[Math.floor(FRAMES * 0.95)], objects, moving, bytes };
    });
    await tools.send("HeapProfiler.collectGarbage");
    const { usedSize, backingStorageSize } = await tools.send("Runtime.getHeapUsage"), mega = (n) => (n / 1e6).toFixed(0) + " MB";
    const { position = 0, index = 0 } = row.bytes, all = Object.values(row.bytes).reduce((a, b) => a + b, 0);
    console.log(query.padEnd(16), `${row.middle.toFixed(1)} ms for a picture (slow ones ${row.slow.toFixed(1)}), ${row.objects} objects, of which ${row.moving} ask for their place each time,`,
      `corners ${mega(all)} (positions ${mega(position)}, index ${mega(index)}), on the card ${mega(row.card.corners)} and index ${mega(row.card.index)}, page ${mega(usedSize)} and ${mega(backingStorageSize)} of arrays`);
  }
  await browser.close();
  await site.dispose();
}

// The first view, a scene of 1878 and one of a later year.
const scenes = ["", "place=stable", "place=stable&year=1893"];
const NEAR = 150; // metres
async function load(queries) {
  const site = await context({}), { port } = await site.serve({ servedir: folderOf, host: "127.0.0.1" });
  const browser = await launch();
  // One after another, since each needs all processors.
  for (const query of queries) {
    const page = await browser.newPage({ viewport: { width: 800, height: 450 } }), files = new Set(), errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => r.ok() && files.add(new URL(r.url()).pathname.slice(1) || "index.html"));
    // The time from when a worker is free for an order until its answer, by the kind of order.
    await page.addInitScript(() => {
      const crew = (window.crewed = {}), Port = window.Worker;
      window.Worker = class extends Port {
        orders = new Map();
        free = 0;
        constructor(...how) {
          super(...how);
          this.addEventListener("message", ({ data: { id } }) => {
            const { name, at } = this.orders.get(id) ?? {}, now = performance.now();
            if (!name) return;
            const row = (crew[name] ??= [0, 0]);
            row[0]++;
            row[1] += now - Math.max(at, this.free);
            this.free = now;
            this.orders.delete(id);
          });
        }
        postMessage(message, transfer) {
          if (message.name) this.orders.set(message.id, { name: message.name, at: performance.now() });
          super.postMessage(message, transfer);
        }
      };
    });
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
    const size = (f) => (/\.(js|html|json|css)$/.test(f) ? gzipSync(readFileSync(folderOf + "/" + f)) : readFileSync(folderOf + "/" + f)).length;
    const bytes = [...files].filter((f) => existsSync(folderOf + "/" + f)).reduce((sum, f) => sum + size(f), 0);
    const { walk, near, all, pauses, paint, crewed } = await page.evaluate(() => ({ ...window.loading, crewed, paint: performance.getEntriesByName("first-contentful-paint")[0]?.startTime }));
    const seconds = (ms) => (ms / 1000).toFixed(1) + " s", after = pauses.filter(([start]) => start >= walk).map(([, ms]) => ms);
    console.log(`?${query}`.padEnd(26), `${query ? "ring" : "photo"} after ${seconds(paint ?? NaN)}, first live picture after ${seconds(walk ?? NaN)}, all within ${NEAR} m after ${seconds(near ?? NaN)}, all in view and at rest after ${seconds(all ?? NaN)}, ${(bytes / 1e6).toFixed(1)} MB by then,`,
      `pauses in the walk: ${seconds(after.reduce((sum, ms) => sum + ms, 0))}, longest ${seconds(Math.max(0, ...after))}`, errors.length ? errors : "");
    console.log("  crew:", Object.entries(crewed).sort((a, b) => b[1][1] - a[1][1]).map(([name, [n, ms]]) => `${name} ${n} in ${seconds(ms)}`).join(", ") || "nothing");
    await page.close();
  }
  await browser.close();
  await site.dispose();
}

if (mode === "shoot" && first) await shoot(first, rest.length ? rest : places);
else if (mode === "compare" && rest[0]) await compare(first, rest[0]);
else if (mode === "cost") await cost(process.argv.length > 3 ? process.argv.slice(3) : ["stop=1", "stop=8", "stop=6&year=1893"]);
else if (mode === "load") await load(process.argv.length > 3 ? process.argv.slice(3) : scenes);
else {
  console.error("node test/measure.mjs shoot <folder> [query ...] | compare <before> <after> | cost [stop=n[&year=n] ...] | load [query ...]");
  process.exitCode = 1;
}
