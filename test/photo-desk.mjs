// Keeps the page of a photograph open and hands out pictures of the model, for
// seattle/tools/photo_desk.py. Run `npm run build` first.
//   node test/photo-desk.mjs          listens at 127.0.0.1:3111 and serves dist at 3110
//   DESK=3120 node test/photo-desk.mjs     at 3121 and 3120, for a second worktree. Set DESK for the Python as well
// After another build: curl 127.0.0.1:3111/reload
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readFile, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const port = Number(process.env.DESK ?? 3110);
const dist = fileURLToPath(new URL("../dist", import.meta.url));
const kinds = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml" };
createServer(async (ask, answer) => {
  const path = normalize(decodeURIComponent(new URL(ask.url, "http://x").pathname));
  try {
    const file = join(dist, path.endsWith("/") ? path + "index.html" : path), data = await readFile(file);
    answer.writeHead(200, { "content-type": kinds[extname(file)] ?? "application/octet-stream" }).end(data);
  } catch {
    answer.writeHead(404).end();
  }
}).listen(port, "127.0.0.1");

const browser = await chromium.launch({ handleSIGTERM: false, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
let page, letter;
async function open(next) {
  await page?.close();
  letter = next;
  // The page draws while it builds. A small one leaves more time for the building.
  page = await browser.newPage({ viewport: { width: 210, height: 96 } });
  page.on("pageerror", (e) => console.log("error", e.message));
  await page.goto(`http://127.0.0.1:${port}/?debug=1&intro=0&ccd=0&photo=${letter}`);
  await page.waitForFunction(() => window.study && study.viewer.later, null, { timeout: 120000, polling: 300 });
  // The later town is built in slices. A picture before the last one lacks houses.
  await page.evaluate(() => study.viewer.later.ready.then(() => {}));
  await page.addStyleTag({ content: "body>*:not(main):not(canvas), main>*:not(canvas){opacity:0!important}" });
  await page.evaluate(() => (window.shown = { ...study.pose.photo, crop: undefined, box: undefined }));
}
// crop is the left, the top and the scale of the piece, in parts of the whole picture.
async function shot(q) {
  const w = Math.min(1400, q.w ?? 1400), h = q.h ?? 641;
  await page.setViewportSize({ width: w, height: h });
  return page.evaluate(async ([q, w, h]) => {
    const { pose, when, viewer, streamer } = study, base = window.shown, [left, top, scale] = q.crop ?? [0, 0, 1];
    const photo = { ...base, near: q.near ?? base.near, crop: { left, top, scale }, box: { x: 0, y: 0, width: w, height: w / base.aspect, screenW: w, screenH: h } };
    Object.assign(pose, { x: photo.cam[0], y: photo.cam[1], z: photo.cam[2], photo });
    when.set(q.year);
    viewer.resize();
    viewer.draw(pose, 0, false, null, null);
    for (let i = 0, calm = 0; i < 400 && calm < 4; i++) {
      streamer.update(pose);
      // Each frame draws at most one more of the cars and ships, and some of what is only seen from near.
      viewer.draw(pose, 0, false, null, null);
      calm = streamer.stats.waiting > 0 || viewer.later.ground.waiting > 0 || !viewer.later.settled(Infinity) ? 0 : calm + 1;
      await new Promise((done) => setTimeout(done, 60));
    }
    // The fleet draws one new model for each frame. Here it draws them all at once.
    const { fleet } = viewer.later;
    for (let i = 0; i < 300 && fleet?.update(when.now, viewer.camera); i++);
    viewer.draw(pose, 0, false, null, null);
    return document.querySelector("canvas").toDataURL("image/png");
  }, [q, w, h]);
}
let turn = Promise.resolve();
createServer(async (ask, answer) => {
  let text = "";
  for await (const part of ask) text += part;
  turn = turn.then(async () => {
    try {
      if (ask.url === "/reload") return void (await open(letter ?? "BY"), answer.end("ok"));
      const q = JSON.parse(text);
      if ((q.letter ?? letter) !== letter) await open(q.letter);
      if (!page) await open("BY");
      if (q.eval) return void answer.end(JSON.stringify(await page.evaluate(q.eval)) ?? "null");
      await writeFile(q.out, Buffer.from((await shot(q)).split(",")[1], "base64"));
      answer.end("ok");
    } catch (e) {
      answer.writeHead(500).end(String(e.stack));
    }
  });
}).listen(port + 1, "127.0.0.1", () => console.log("The photo desk is open at 127.0.0.1:" + (port + 1)));
