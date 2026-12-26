// What a second visit fetches, and what becomes of the visitors at a release, in a browser.
//   node test/offline.mjs [word of a scene ...] [--next=<folder>]
// It needs Playwright with a Chromium and the files of npm run build, and is no part of npm test.
// The server answers as GitHub Pages does. The next release is dist/ with a few files changed, or
// the build in another folder. Every scene has a server and a browser of its own.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { offline } from "../src/offline/bake.mjs";
import { releaseIn } from "../src/offline/settings.js";

const { chromium } = createRequire(import.meta.url)("playwright");
const words = process.argv.slice(2).filter((a) => !a.startsWith("--")), other = process.argv.find((a) => a.startsWith("--next="))?.slice(7);
const work = mkdtempSync(join(tmpdir(), "offline-")), AWAY = 1500, CHANGED = "distance/clouds.jpg";
const TYPES = { html: "text/html; charset=utf-8", js: "application/javascript; charset=utf-8", json: "application/json; charset=utf-8", gz: "application/gzip", jpg: "image/jpeg", woff2: "font/woff2", mp3: "audio/mpeg" };
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
async function so(test, what, most = 60000) {
  for (const end = Date.now() + most; Date.now() < end; await wait(100)) if (await test()) return;
  throw Error("Never: " + what);
}

// This build, the next one, one more with another viewer, and the one that takes the worker away.
const releases = {};
for (const name of ["one", "two", "three", "none"]) {
  const dir = releases[name] = join(work, name) + "/";
  cpSync(name === "two" && other || "dist", dir, { recursive: true, filter: (f) => !/dist.(books|survey.(details|thumb|sheet|houses|print))/.test(f) });
  if (name === "three") writeFileSync(dir + "viewer.js", readFileSync(dir + "viewer.js", "utf8") + "\n// The one after it\n");
  if (name === "two" && !other) {
    // The same picture with another byte at its end, a new viewer and a piece with a new name.
    writeFileSync(dir + CHANGED, Buffer.concat([readFileSync(dir + CHANGED), Buffer.from([0])]));
    writeFileSync(dir + "viewer.js", readFileSync(dir + "viewer.js", "utf8") + "\n// The next release\n");
    writeFileSync(dir + "index.html", readFileSync(dir + "index.html", "utf8").replaceAll(/(viewer|crew)\.js\?v=\w+/g, "$1.js?v=next"));
    writeFileSync(dir + "crew.js", readFileSync(dir + "crew.js", "utf8") + '\nif (name === "asked") postMessage({ of: "two" });\n');
    renameSync(dir + "licenses.txt", dir + "licences.txt");
  }
  // A thread with a piece at its start and one that it asks for later, each with the name of its release.
  for (const piece of ["first", "second"]) writeFileSync(dir + piece + "Piece.js", `export const of = "${name}";`);
  writeFileSync(dir + "thread.js", `import { of } from "./firstPiece.js";
    onmessage = async ({ data }) => postMessage([of, (await import("./secondPiece.js")).of, (await (await fetch(data)).arrayBuffer()).byteLength]);`);
  await offline(dir, { keep: name !== "none", most: { away: AWAY } });
}
const release = (name) => releaseIn(readFileSync(releases[name] + "index.html", "utf8"));

async function site(host = "127.0.0.1") {
  const it = { serves: "one", hold: 0, broken: false, seen: [] };
  const server = createServer(async (request, reply) => {
    const path = decodeURI(new URL(request.url, "http://x").pathname).slice(1) || "index.html", file = releases[it.serves] + path, page = path === "index.html";
    if (page && it.hold) await wait(it.hold);
    if (page && it.broken) {
      it.seen.push([path, 500, 0]);
      return reply.writeHead(500).end();
    }
    let data, tag;
    try {
      data = readFileSync(file);
      // GitHub gives every file a new time with each release.
      tag = `"${it.serves}-${statSync(file).size}"`;
    } catch {
      it.seen.push([path, 404, 0]);
      return reply.writeHead(404).end();
    }
    const headers = { "cache-control": "max-age=600", etag: tag, "content-type": TYPES[path.split(".").at(-1)] ?? "application/octet-stream" };
    if (request.headers["if-none-match"] === tag) {
      it.seen.push([path, 304, 0]);
      return reply.writeHead(304, headers).end();
    }
    if (/\.(html|js|json)$/.test(path)) [data, headers["content-encoding"]] = [gzipSync(data), "gzip"];
    it.seen.push([path, 200, data.length]);
    reply.writeHead(200, { ...headers, "content-length": data.length }).end(data);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  it.address = `http://${host}:${server.address().port}/`;
  // What was asked for since the last time.
  it.count = () => {
    const seen = it.seen.splice(0);
    return { seen, names: seen.map(([path]) => path), requests: seen.length, bytes: seen.reduce((sum, [, , n]) => sum + n, 0) };
  };
  it.close = () => new Promise((done) => (server.close(done), server.closeAllConnections()));
  return it;
}
const told = ({ requests, bytes }) => `${requests} requests, ${(bytes / 1e6).toFixed(2)} MB`;

// To draw the walk without a graphics card takes half a minute for each visit. Where only the files
// count it goes without: the opening still fetches them all, and the walk says that it cannot start.
async function browse({ host, draws = false } = {}) {
  const browser = await chromium.launch({ args: [...draws ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] : ["--disable-gpu", "--disable-software-rasterizer", "--disable-3d-apis"], "--host-resolver-rules=MAP seattle.test 127.0.0.1"] });
  const at = await site(host), context = await browser.newContext({ viewport: { width: 480, height: 270 } }), errors = [];
  // A visit until the walk shows. It counts as kept when the worker has all.
  const visit = async ({ kept = true, early = false } = {}) => {
    const page = await context.newPage(), from = Date.now();
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => m.type() === "error" && (draws || !/WebGL/.test(m.text())) && errors.push(m.text() + " " + m.location().url));
    // A thread that starts with the page, before there is a worker, and stays.
    if (early) await page.addInitScript(() => addEventListener("DOMContentLoaded", () => { window.early = new Worker("thread.js", { type: "module" }); }));
    await page.goto(at.address, { waitUntil: "commit" });
    page.first = Date.now() - from;
    await page.waitForFunction(() => document.readyState === "complete" && !document.querySelector("main:is(.opening, .entry)"), null, { timeout: 90000, polling: 100 });
    assert.equal(await page.evaluate(() => document.getElementById("loading").hidden), draws);
    page.walk = Date.now() - from;
    if (kept) await settled();
    return page;
  };
  // The worker itself is asked, for the page has much to do.
  const notes = async () => {
    const worker = context.serviceWorkers().at(-1);
    return await worker?.evaluate(async () => {
      for (const name of await caches.keys()) return (await (await caches.open(name)).match(new URL("kept/notes", registration.scope)))?.json();
    }).catch(() => null);
  };
  const settled = async () => {
    let before = "";
    await so(async () => {
      const all = await notes(), text = all && JSON.stringify([all.shown, Object.keys(all.files).length]), same = text && all.shown && text === before;
      before = text;
      await wait(1000);
      return same;
    }, "the worker has the files");
  };
  const of = (page) => page.evaluate(() => document.querySelector('meta[name="release"]')?.content ?? null);
  const get = (page, path) => page.evaluate(async (path) => {
    const reply = await fetch(path);
    return [reply.status, (await reply.arrayBuffer()).byteLength];
  }, path);
  return { at, context, errors, visit, notes, of, get, close: async () => { await browser.close(); await at.close(); } };
}
const size = (name, path) => statSync(releases[name] + path).size;

const scenes = {
  async again() {
    const { at, errors, visit, notes, get, close } = await browse({ draws: true });
    let page = await visit();
    const first = at.count(), twice = first.names.filter((path, i) => first.names.indexOf(path) !== i);
    console.log(`first visit: ${told(first)}`);
    assert(first.names.includes("crew.js"), "The walk has its crew");
    assert.deepEqual(twice.filter((path) => path !== "index.html"), [], "Nothing comes twice");
    const { files } = await notes(), lacks = first.seen.filter(([path, status]) => status === 200 && /^(code\/|crew|viewer)/.test(path) && !Object.keys(files).some((key) => key.startsWith(path + "?")));
    assert.deepEqual(lacks, [], "All code is kept, also what only the crew has asked for");
    const sent = first.seen.filter(([path, status]) => status === 200 && !/^offline|^index\.html$|\.html$/.test(path)).map(([path]) => path), kept = new Set(Object.keys(files).map((key) => key.split("?")[0]));
    console.log(`  kept ${kept.size} files, ${(Object.values(files).reduce((s, [n]) => s + n, 0) / 1e6).toFixed(1)} MB; not kept: ${sent.filter((path) => !kept.has(path)).join(", ") || "none"}`);
    await page.close();

    at.count();
    page = await visit();
    const second = at.count();
    console.log(`second visit: ${told(second)} (${second.seen.map(([path, status]) => path + " " + status).join(", ")}), page after ${page.first} ms, walk after ${(page.walk / 1000).toFixed(0)} s`);
    assert(second.bytes < 1e4, "A second visit takes hardly anything from the network");
    const start = await get(page, "sound/birds.mp3").then(() => page.evaluate(async () => {
      const reply = await fetch("sound/birds.mp3", { headers: { range: "bytes=0-9" } });
      return reply.ok;
    }));
    assert(start, "A request for a part goes to the server");
    assert.deepEqual(errors, []);
    await close();
  },
  async without() {
    const { at, errors, visit, of, close } = await browse({ draws: true });
    await (await visit()).close();
    await at.close();
    const page = await visit({ kept: false });
    assert.equal(await of(page), release("one"));
    console.log(`without a network: the walk shows, page after ${page.first} ms`);
    // The browser itself complains of what it cannot fetch then.
    errors.splice(0, Infinity, ...errors.filter((e) => !/ERR_CONNECTION_REFUSED|Failed to fetch/.test(e)));
    assert.deepEqual(errors, []);
    await close();
  },
  async release() {
    const { at, errors, visit, of, close } = await browse();
    await (await visit()).close();
    at.serves = "two";
    at.count();
    let page = await visit();
    const next = at.count();
    assert.equal(await of(page), release("two"), "The visit after a release has the new one");
    console.log(`first visit after a release: ${told(next)} (${next.names.join(", ").slice(0, 400)})`);
    if (!other) {
      assert(next.names.includes(CHANGED) && next.names.includes("viewer.js"), "What changed comes anew");
      console.log("  the crew of the new release: " + (next.names.includes("crew.js") ? "fetched" : "not asked for"));
      assert(!next.names.some((path) => /^(coast|code|first)\//.test(path)), "What did not change does not");
    }
    await page.close();
    // The network takes too long: the page of before shows, and the next visit has the new one.
    at.serves = "one";
    at.hold = 3000;
    page = await visit();
    assert(page.first < 2500, `A slow network does not hold up the page: ${page.first} ms`);
    assert.equal(await of(page), release("two"));
    console.log(`with a slow network: page after ${page.first} ms`);
    await wait(3000);
    await page.close();
    page = await visit();
    assert.equal(await of(page), release("one"), "And nobody stays longer than one visit");
    assert.deepEqual(errors, []);
    await close();
  },
  // The second release is seen on a slow line, but never walked in, and then comes a third.
  async slow() {
    const { at, errors, visit, of, close } = await browse();
    await (await visit()).close();
    at.hold = 3000;
    at.serves = "two";
    let page = await visit();
    assert.equal(await of(page), release("one"));
    await so(() => page.evaluate(async (path) => (await (await caches.open((await caches.keys())[0])).match(new URL(path, location))) !== undefined, "kept/index/" + release("two")), "the second page is here");
    await page.close();
    at.serves = "three";
    page = await visit();
    assert.equal(await of(page), release("three"), "The walk starts, with the third");
    assert.deepEqual(errors, []);
    console.log(`three releases on a slow line: the walk starts, page after ${page.first} ms`);
    await close();
  },
  // Whatever the cause: the page of a release that has no viewer any more.
  async lost() {
    const { at, context, errors, visit, of, close } = await browse();
    await (await visit()).close();
    await context.serviceWorkers().at(-1).evaluate(async () => {
      const store = await caches.open((await caches.keys())[0]);
      for (const request of await store.keys()) if (request.url.includes("kept/file/viewer.js")) await store.delete(request);
    });
    // The server cannot say what it has: the page loads itself anew once, and then stays as it is.
    at.serves = "three";
    at.broken = true;
    at.count();
    const page = await context.newPage();
    // The browser has a store of its own beside that of the worker.
    await (await context.newCDPSession(page)).send("Network.clearBrowserCache");
    let loads = 0;
    page.on("domcontentloaded", () => loads++);
    await page.goto(at.address, { waitUntil: "commit" });
    await wait(8000);
    assert.equal(loads, 2, "Once anew, and no more");
    await page.close();
    // It can, but late.
    at.broken = false;
    at.hold = 6000;
    const next = await visit();
    assert.equal(await of(next), release("three"), "The page has loaded itself anew from the network");
    assert.deepEqual(errors.filter((e) => !/404/.test(e)), []);
    console.log("a page without its viewer loads itself anew, once");
    await close();
  },
  async open() {
    const { at, errors, visit, notes, of, get, close } = await browse();
    const old = await visit({ early: true }), tile = JSON.parse(readFileSync(releases.one + "offline/" + release("one") + ".json")).files, held = await notes();
    // One that this page has not fetched yet, and that the next release changes.
    const unseen = Object.keys(tile).find((path) => /^coast\/.*_2\.bin$/.test(path) && !held.files[path + "?" + tile[path]]);
    const pieces = ["thread.js", "firstPiece.js", "secondPiece.js"];
    if (!other) {
      writeFileSync(releases.two + unseen, gzipSync(gunzipSync(readFileSync(releases.two + unseen)), { level: 1 }));
      await offline(releases.two, { keep: true, most: { away: AWAY } });
    }
    // What the page asks its thread for has to be here before the release.
    for (const path of pieces) await get(old, path);
    at.serves = "two";
    const page = await visit();
    assert.equal(await of(page), release("two"));
    if (!other) {
      assert.deepEqual(await get(old, CHANGED), [200, size("one", CHANGED)], "The open page keeps the files of its release");
      assert.deepEqual(await get(page, CHANGED), [200, size("two", CHANGED)], "The new page has those of the next");
      const ask = (page, early = false) => page.evaluate(([path, early]) => new Promise((done) => {
        const worker = early ? window.early : new Worker("thread.js", { type: "module" });
        worker.onerror = () => done("did not start");
        worker.onmessage = ({ data }) => done(data);
        worker.postMessage(path);
      }), [CHANGED, early]);
      assert.deepEqual(await ask(old), ["one", "one", size("one", CHANGED)], "So does a thread of it, with its pieces");
      assert.deepEqual(await ask(old, true), ["one", "one", size("one", CHANGED)], "And one that is older than the service worker");
      assert.deepEqual(await ask(page), ["two", "two", size("two", CHANGED)], "And one of the new page");
      // The real crew of each page, which says that it is ready, and in the next release also whose it is.
      const crew = (page) => page.evaluate(() => new Promise((done) => {
        const worker = new Worker(document.getElementById("viewer").dataset.crew, { type: "module", name: "asked" }), heard = [];
        worker.onmessage = ({ data }) => heard.push(Object.keys(data)[0]);
        worker.onerror = () => done("did not start");
        setTimeout(() => { worker.terminate(); done(heard.sort()); }, 2500);
      }));
      assert.deepEqual([await crew(old), await crew(page)], [["ready"], ["of", "ready"]], "Each page has the crew of its release");
      assert.equal((await get(old, unseen))[0], 404, "The open page gets no file of the next release");
      assert.deepEqual(await get(page, unseen), [200, size("two", unseen)]);
    }
    const mine = CHANGED + "?" + tile[CHANGED];
    assert((await notes()).files[mine], "What the open page has stays");
    await old.close();
    await page.close();
    await (await visit()).close();
    await wait(AWAY);
    const last = await visit();
    if (!other) assert(!(await notes()).files[mine], "And goes after it");
    console.log("a page open across a release keeps its files, and they go after it");
    assert.deepEqual(errors.filter((e) => !(e.includes("404") && e.includes(unseen))), []);
    await close();
  },
  async out() {
    const { at, errors, visit, of, close } = await browse();
    await (await visit()).close();
    at.serves = "none";
    let page = await visit({ kept: false });
    assert.equal(await of(page), null);
    const left = () => page.evaluate(async () => [(await navigator.serviceWorker.getRegistrations()).length, (await caches.keys()).length]);
    await so(async () => (await left())[1] === 0, "the stores are gone");
    await page.close();
    page = await visit({ kept: false });
    assert.deepEqual(await left(), [0, 0], "Nothing is left in the browser");
    assert.deepEqual(errors, []);
    console.log("the way out: one visit, and the browser has neither worker nor files");
    await close();
  },
  async plain() {
    const { errors, visit, close } = await browse({ host: "seattle.test" });
    const page = await visit({ kept: false });
    await wait(3500);
    assert.deepEqual(await page.evaluate(() => [isSecureContext, "serviceWorker" in navigator]), [false, false]);
    assert.deepEqual(errors, []);
    console.log("on plain http nothing is started, and nothing complains");
    await close();
  },
};

const chosen = Object.keys(scenes).filter((name) => !words.length || words.includes(name));
let failed = 0;
for (const name of chosen) {
  const from = Date.now();
  await scenes[name]().catch((e) => { failed++; console.error(`FAILED ${name}:`, e); });
  console.log(`${name}: ${((Date.now() - from) / 1000).toFixed(0)} s\n`);
}
rmSync(work, { recursive: true, force: true });
console.log(failed ? `${failed} of ${chosen.length} scenes failed` : `All ${chosen.length} scenes are as they should be.`);
process.exit(failed ? 1 : 0);
