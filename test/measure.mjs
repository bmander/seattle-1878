// What a frame of the walk costs, and whether a change of the renderer shows in the picture.
//   node test/measure.mjs shoot <folder> [query ...]   counts and pictures of dist/ at a few places
//   node test/measure.mjs compare <before> <after>     differences between two such folders
// It needs Playwright with a Chromium, and is no part of npm test. The clock of the page stands
// still, so that two runs of one build give the same picture. The milliseconds of a renderer
// without a graphics card mean little: judge by the counts.
import { createReadStream, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { extname, join, normalize } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const [mode, first, ...rest] = process.argv.slice(2);
const places = ["stop=1", "stop=3", "stop=6", "stop=8", "stop=6&year=1890", "place=stable", "photo=K"];
const launch = () => chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const file = (query) => query.replace(/[^a-z0-9]+/gi, "-");

async function shoot(folder, queries) {
  mkdirSync(folder, { recursive: true });
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml" };
  const server = createServer((request, response) => {
    const path = join("dist", normalize(decodeURIComponent(new URL(request.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
    if (!existsSync(path)) return response.writeHead(404).end();
    response.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" });
    createReadStream(path).pipe(response);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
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
    await page.goto(`http://127.0.0.1:${server.address().port}/?debug=1&${list[0]}`);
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
  server.close();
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

if (mode === "shoot" && first) await shoot(first, rest.length ? rest : places);
else if (mode === "compare" && rest[0]) await compare(first, rest[0]);
else {
  console.error("node test/measure.mjs shoot <folder> [query ...] | compare <before> <after>");
  process.exitCode = 1;
}
