// What the service worker keeps and answers, with stores and a server made of maps. The same in
// a browser is in offline.mjs.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { FIRST_FILES, GONE_FILE, LATER_FILES, MOON, PICTURES, STARS, WEATHER } from "../src/files.js";
import { hashOf } from "../src/offline/hash.js";
import { keeper } from "../src/offline/keeper.js";
import { KEEP, listOf, MOST, ours, releaseIn, storeOf } from "../src/offline/settings.js";
import { check, finish } from "./kit/check.mjs";

const scope = "https://town.test/walk/", bytes = (text) => new TextEncoder().encode(text);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// A browser and a server. files is what the server has, http what the browser still holds.
function world({ space = 1e6, away = 1000, longer = 400 } = {}) {
  const stores = new Map(), it = { time: 1e6, files: {}, http: new Map(), asked: [], taken: [], open: [], down: false, slow: 0, full: false, claimed: 0, unchanged: 0, lane: null, stores }, tagged = (data) => ({ headers: { etag: `"${encodeURI(data)}"` } });
  class Store {
    all = new Map();
    async match(what) { return this.all.get(what.url ?? what)?.clone(); }
    async put(url, reply) {
      if (it.full) throw new DOMException("full", "QuotaExceededError");
      this.all.set(url, reply);
    }
    async delete(what) { return this.all.delete(what.url ?? what); }
    async keys() { return [...this.all.keys()].map((url) => ({ url })); }
  }
  const caches = { open: async (name) => stores.get(name) ?? stores.set(name, new Store()).get(name) };
  const clients = { matchAll: async () => it.open, get: async (id) => it.open.find((c) => c.id === id), claim: async () => { it.claimed++; } };
  async function fetch(what, { cache, headers = {} } = {}) {
    const url = (what.url ?? what).split("#")[0], path = url.slice(scope.length).split("?")[0] || "index.html", old = it.http.get(url);
    if (cache === "only-if-cached") it.taken.push(path);
    if (cache === "only-if-cached") return old !== undefined ? new Response(old, tagged(old)) : Promise.reject(TypeError("not here"));
    if (old !== undefined && !["no-cache", "no-store"].includes(cache)) return new Response(old);
    it.asked.push(path);
    const data = it.files[path];
    // One request for an address waits for the other, unless it goes past the browser's store.
    if (it.slow && path === "index.html") {
      const before = cache === "no-store" ? null : it.lane;
      const turn = (async () => { await before; await wait(it.slow); })();
      if (cache !== "no-store") it.lane = turn;
      await turn;
    }
    if (it.down) throw TypeError("Failed to fetch");
    if (data === undefined) return new Response(null, { status: 404 });
    if (headers["if-none-match"] === tagged(data).headers.etag) {
      it.unchanged++;
      return new Response(null, { status: 304 });
    }
    if (cache !== "no-store") it.http.set(url, data);
    return new Response(data, tagged(data));
  }
  // A release with these files. The browser's own copies stay for ten minutes.
  it.publish = async (files) => {
    const list = JSON.stringify({ needs: ["viewer.js"], crew: ["piece.js"].filter((path) => files[path]), files: Object.fromEntries(await Promise.all(Object.entries(files).map(async ([path, text]) => [path, await hashOf(bytes(text))])))});
    const release = await hashOf(bytes(list));
    it.files = { ...files, [listOf(release)]: list, "index.html": `<head><meta name="release" content="${release}">`, "scan.jpg": "scan" };
    return release;
  };
  it.start = () => { it.keeper = keeper({ caches, clients, fetch, scope, wait: 40, longer, space, away, pause: 5, now: () => it.time }); };
  it.start();
  async function send(request, ids) {
    const held = [], reply = it.keeper.answer({ request: { method: "GET", headers: new Headers(), ...request }, waitUntil: (p) => held.push(p), ...ids });
    if (!reply) return null;
    const answer = await reply;
    it.rest = async () => { for (let i = 0; i < held.length; i++) await held[i]; };
    return answer;
  }
  it.told = []; // the pages that were told to load themselves anew
  it.window = (id) => it.open.push({ id, type: "window", postMessage: ({ again }) => again && it.told.push(id) });
  // The page, by the name of its client, and a file for it.
  it.visit = async (id, query = "") => {
    it.window(id);
    const reply = await send({ url: scope + query, mode: "navigate" }, { clientId: "", resultingClientId: id });
    return releaseIn(await reply.text());
  };
  it.get = async (id, url, more = {}) => send({ url: scope + url, mode: "cors", destination: "", ...more }, { clientId: id, resultingClientId: more.child });
  it.text = async (...what) => { const r = await it.get(...what); return r.ok ? r.text() : r.status; };
  it.close = (id) => { it.open = it.open.filter((c) => c.id !== id); };
  it.keys = () => [...stores.values()].flatMap((s) => [...s.all.keys()]).map((u) => u.slice((scope + "kept/").length));
  // A first visit: the page came without the worker, and tells what it has.
  it.first = async (id, release, files, query = "") => {
    it.window(id);
    for (const url of ["" + query, ...files]) await fetch(scope + url);
    it.asked.length = 0;
    await it.keeper.told({ id }, { release, page: scope + query, files: [...files.map((f) => scope + f), "https://elsewhere.test/a.js"] });
  };
  return it;
}
const ONE = { "viewer.js": "one", "a.bin": "a", "b.bin": "b" }, TWO = { "viewer.js": "two", "a.bin": "a", "b.bin": "B", "c.bin": "c" };

await check("the first visit gives what it has", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, ["viewer.js?v=1", "a.bin", "scan.jpg"], "?place=x");
  assert.deepEqual(w.asked, [listOf(one)], "Only the list comes from the server");
  assert.equal(w.claimed, 1);
  assert.equal(w.keys().filter((k) => k.startsWith("file/")).length, 2);
  w.http.clear();
  w.asked.length = 0;
  w.start(); // the browser has stopped the worker meanwhile
  assert.equal(await w.visit("q"), one);
  assert.equal(await w.text("q", "viewer.js?v=1"), "one");
  assert.equal(await w.text("q", "a.bin"), "a");
  assert.deepEqual(w.asked, ["index.html"], "The second visit asks for the page alone");
  assert.equal(w.unchanged, 1, "And the server need not send it");
  assert.equal(await w.text("q", "b.bin"), "b");
  await w.rest();
  w.http.clear();
  assert.equal(await w.text("q", "b.bin"), "b");
  assert.deepEqual(w.asked, ["index.html", "b.bin"], "What is new comes once");
});
await check("a page that tells it twice", async () => {
  const w = world(), one = await w.publish(ONE), files = ["viewer.js?v=1", "a.bin", "b.bin"].map((f) => scope + f);
  w.window("p");
  for (const url of [scope, ...files]) w.http.set(url, w.files[url.slice(scope.length).split("?")[0] || "index.html"]);
  const [, second] = [0, 1].map(() => w.keeper.told({ id: "p" }, { release: one, page: scope, files }));
  await second;
  assert.equal(w.keys().filter((k) => k.startsWith("file/")).length, 3, "The second is not done before all files are kept");
  assert.deepEqual(w.taken.filter((path) => path !== "index.html").sort(), ["a.bin", "b.bin", "viewer.js"], "And each is taken once");
});
await check("a release", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, ["viewer.js", "a.bin"]);
  w.close("p");
  const two = await w.publish(TWO);
  w.asked.length = 0;
  assert.equal(await w.visit("q"), two, "The next visit has it");
  // The browser still holds viewer.js of the release before, which must not get in.
  assert.equal(await w.text("q", "viewer.js"), "two");
  assert.equal(await w.text("q", "a.bin"), "a");
  assert(!w.asked.includes("a.bin"), "An unchanged file is not fetched again");
});
await check("an open page across a release", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, ["viewer.js", "a.bin"]);
  const two = await w.publish(TWO);
  w.http.clear();
  assert.equal(await w.visit("q"), two);
  await w.rest();
  assert.equal(await w.text("p", "viewer.js"), "one");
  assert.equal(await w.text("p", "b.bin"), 404, "No file of the other release");
  const asked = w.asked.length;
  assert.equal(await w.text("p", "b.bin"), 404);
  assert.equal(w.asked.length, asked, "And nobody asks again");
  assert.equal(await w.text("q", "viewer.js"), "two");
  await w.rest();
  await w.keeper.told({ id: "q" }, { release: two, page: scope, files: [] });
  assert(w.keys().includes("index/" + one));
  w.close("p");
  await w.keeper.tidy();
  assert.equal(await w.text("p", "viewer.js"), "one", "A page that is gone may come back for a while");
  w.time += 2000;
  await w.keeper.tidy();
  assert(!w.keys().some((k) => k.includes(one)), "Then its release goes");
  assert.equal(w.keys().filter((k) => k.startsWith("file/viewer.js")).length, 1);
});
await check("a release that is taken back", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, ["viewer.js", "a.bin"]);
  w.close("p");
  const two = await w.publish(TWO);
  assert.equal(await w.visit("q"), two);
  await w.keeper.told({ id: "q" }, { release: two, page: scope, files: [] });
  w.time += 2000;
  await w.keeper.tidy();
  assert(!w.keys().includes("list/" + one));
  await w.publish(ONE);
  w.slow = 150;
  assert.equal(await w.visit("r"), two);
  await w.rest();
  assert.equal(await w.visit("s"), one);
  assert.equal(await w.text("s", "viewer.js"), "one");
});
await check("a slow network, and none", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, ["viewer.js"]);
  const two = await w.publish(TWO);
  w.slow = 150;
  assert.equal(await w.visit("q"), one, "The page of before, when the network is late");
  await w.rest();
  assert.equal(await w.visit("r"), two, "but only once");
  w.down = true;
  w.slow = 0;
  assert.equal(await w.visit("s"), one, "Without a network the one whose files are here");
  assert.equal(await w.text("s", "viewer.js"), "one");
  await assert.rejects(w.get("s", "a.bin"), TypeError, "And a file that is not here fails as ever");
});
await check("three releases on a slow line", async () => {
  const w = world({ longer: 60 }), one = await w.publish(ONE);
  await w.first("p", one, ["viewer.js", "a.bin"]);
  w.close("p");
  w.slow = 150;
  const two = await w.publish(TWO);
  assert.equal(await w.visit("q"), one);
  await w.rest();
  assert(w.keys().includes("index/" + two), "The page of the second is here, but none of its files");
  const three = await w.publish({ ...TWO, "viewer.js": "three" });
  assert.equal(await w.visit("r"), one, "So the one that has been walked in shows");
  assert.equal(await w.text("r", "viewer.js"), "one");
  await w.rest();
  assert.equal(await w.visit("s"), three, "But not for good, however slow the line is");
  assert.equal(await w.text("s", "viewer.js"), "three");
  // With some seconds more the newest comes at once.
  const v = world(), first = await v.publish(ONE);
  await v.first("p", first, ["viewer.js"]);
  v.slow = 150;
  await v.publish(TWO);
  assert.equal(await v.visit("q"), first);
  await v.rest();
  const last = await v.publish({ ...TWO, "viewer.js": "three" });
  assert.equal(await v.visit("r"), last);
  assert.equal(await v.text("r", "viewer.js"), "three");
  assert.deepEqual([...w.told, ...v.told], []);
});
await check("a release while a page loads", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, []);
  assert.equal(await w.visit("q"), one);
  await w.publish(TWO);
  assert.equal(await w.text("q", "b.bin"), 404, "What the server said a moment ago does not count");
});
await check("a visit beside earlier questions", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, ["viewer.js"]);
  w.slow = 150;
  const two = await w.publish(TWO);
  assert.equal(await w.visit("q"), one);
  await w.rest();
  w.asked.length = 0;
  await w.keeper.told({ id: "q" }, { release: one, page: scope, files: [] });
  assert.deepEqual(w.asked, [], "The worker knows the page that it gave");
  // A file of another page asks as well, and a third release comes before the next visit.
  w.http.clear();
  w.time += 20000;
  const file = w.text("q", "b.bin");
  await wait(20);
  const three = await w.publish({ ...TWO, "viewer.js": "three", "b.bin": "b" }), from = performance.now();
  assert.equal(await w.visit("r"), three, "The visit asks for itself");
  assert(performance.now() - from < 240, "And does not wait for the question before");
  assert.equal(await file, 404);
  await w.rest();
  w.slow = 0;
  assert.equal(await w.visit("s"), three);
  // An answer that comes after a later one does not count.
  const v = world(), first = await v.publish(ONE);
  await v.first("p", first, ["viewer.js"]);
  const second = await v.publish(TWO);
  v.slow = 300;
  const early = v.visit("q");
  await wait(20);
  const last = await v.publish({ ...TWO, "viewer.js": "three" });
  v.slow = 0;
  assert.equal(await v.visit("r"), last);
  await v.rest();
  await early;
  await wait(400);
  assert(v.keys().includes("index/" + last) && !v.keys().includes("index/" + second));
  v.down = true;
  await v.keeper.told({ id: "r" }, { release: last, page: scope, files: [] });
  assert.equal(await v.visit("s"), last);
});
await check("a page that cannot start", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, ["a.bin"]);
  w.slow = 150;
  const two = await w.publish(TWO);
  assert.equal(await w.visit("q"), one);
  assert.equal(await w.text("q", "b.bin"), 404);
  await w.rest();
  assert.deepEqual(w.told, [], "It can do without a tile");
  w.http.clear();
  assert.equal(await w.text("q", "viewer.js"), 404);
  await w.rest();
  assert.deepEqual(w.told, ["q"], "But not without the viewer");
  w.start();
  assert.equal(await w.visit("q2"), two, "The page that comes then is from the network");
  // A piece whose name the next release does not have.
  const v = world(), first = await v.publish(ONE);
  await v.first("p", first, []);
  await v.publish({ "other.js": "x" });
  assert.equal(await v.text("p", "viewer.js"), 404);
  await v.rest();
  assert.deepEqual(v.told, ["p"]);
});
await check("no more than there is space for", async () => {
  const w = world({ space: 25 }), files = Object.fromEntries("abcd".split("").map((n) => [n, n.repeat(10)])), one = await w.publish(files);
  await w.first("p", one, []);
  for (const name of "abacad") {
    w.time++;
    assert.equal(await w.text("p", name), files[name]);
    await w.rest();
  }
  assert.deepEqual(w.keys().filter((k) => k.startsWith("file/")).map((k) => k[5]).sort(), ["a", "d"], "The longest unused went first");
});
await check("a full disk, and none at all", async () => {
  const w = world(), one = await w.publish(ONE);
  w.full = true;
  await w.first("p", one, ["viewer.js"]);
  assert.equal(await w.text("p", "a.bin"), "a");
  assert.equal(await w.visit("q"), one);
  assert.equal(await w.text("q", "viewer.js"), "one");
  const broken = world();
  await broken.publish(ONE);
  const { answer } = keeper({ caches: { open: () => Promise.reject(Error("no")) }, clients: {}, fetch: async () => new Response("net"), scope, wait: 40, space: 1, away: 1 });
  const reply = await answer({ request: { method: "GET", headers: new Headers(), mode: "cors", url: scope + "a.bin" }, clientId: "x", waitUntil() {} });
  assert.equal(await reply.text(), "net");
});
await check("what is none of its business", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, []);
  assert.equal(await w.get("p", "a.bin", { headers: new Headers({ range: "bytes=0-1" }) }), null);
  assert.equal(await w.get("p", "a.bin", { method: "POST" }), null);
  assert.equal(await w.get("p", "register.html", { mode: "navigate" }), null);
  assert.equal(await w.get("p", "../elsewhere.js"), null);
  assert.equal(await w.text("p", "scan.jpg"), "scan");
  w.open.push({ id: "register", type: "window" });
  assert.equal(await w.text("register", "b.bin"), "b");
  await w.rest();
  assert(!w.keys().some((k) => k.startsWith("file/")), "Neither scans nor the files of other pages are kept");
});
await check("a piece that only the crew has asked for", async () => {
  const w = world(), one = await w.publish({ ...ONE, "piece.js": "piece" });
  w.http.set(scope + "piece.js", "piece");
  await w.first("p", one, ["viewer.js"]);
  assert(w.keys().some((k) => k.startsWith("file/piece.js")));
  assert.deepEqual(w.asked, [listOf(one)]);
});
await check("the threads of a page", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, ["viewer.js"]);
  w.http.clear();
  assert.equal(await w.text("p", "viewer.js", { destination: "worker", child: "t" }), "one");
  await w.publish(TWO);
  assert.equal(await w.text("t", "b.bin"), 404, "A thread belongs to the release of its page");
  w.open.push({ id: "u", type: "worker" });
  assert.equal(await w.text("u", "viewer.js"), "one", "Also one that did not say whose it is");
  // One that began before the worker, with a page of the next release beside it.
  const v = world(), first = await v.publish(ONE);
  v.open.push({ id: "early", type: "worker" });
  await v.first("p", first, ["viewer.js"]);
  await v.publish(TWO);
  await v.visit("q");
  assert.equal(await v.text("early", "viewer.js"), "one", "It keeps the release of its page");
  assert.equal(await v.text("", "viewer.js"), "one", "Also where the browser does not say who asks");
});
await check("a server that unpacks files on the way", async () => {
  const w = world(), one = await w.publish(ONE);
  await w.first("p", one, []);
  w.files["a.bin"] = "unpacked";
  assert.equal(await w.text("p", "a.bin"), "unpacked");
  await w.rest();
  assert(!w.keys().some((k) => k.startsWith("file/")));
});
await check("the stores of other sites stay", () => {
  assert(ours(storeOf(scope), scope) && ours(storeOf(scope, 0), scope));
  assert(!ours(storeOf("https://town.test/other/"), scope) && !ours("something", scope));
});

// The build.
await check("the list of the release", async () => {
  const html = readFileSync("dist/index.html", "utf8"), release = releaseIn(html);
  assert(existsSync("dist/offline.js"));
  if (!KEEP) return assert.equal(release, null);
  assert.deepEqual(readdirSync("dist/offline"), [release + ".json"]);
  const { files, needs, crew } = JSON.parse(readFileSync("dist/" + listOf(release)));
  for (const [path, hash] of Object.entries(files)) assert.equal(await hashOf(readFileSync("dist/" + path)), hash, path);
  const code = readdirSync("dist/code").map((f) => "code/" + f), tiles = readdirSync("dist/coast").map((f) => "coast/" + f);
  for (const path of ["viewer.js", "entry/photo.jpg", "serif.woff2", ...code, ...tiles, ...FIRST_FILES, GONE_FILE, ...PICTURES, WEATHER, STARS, MOON, ...LATER_FILES]) assert(Object.hasOwn(files, path), path + " is in the list");
  assert(!Object.keys(files).some((path) => /^books|^survey\/(thumb|details)|\.html$/.test(path)), "Scans and pages are not");
  for (const path of ["gallery.js", "register.js", "fit.js"]) assert(!Object.hasOwn(files, path), path + " is of another page");
  const first = [...html.matchAll(/modulepreload" href="([^"]+)"/g)].map(([, file]) => file);
  assert.deepEqual(needs.toSorted(), ["viewer.js", ...first, ...FIRST_FILES].toSorted(), "Without these the walk cannot start");
  // The crew comes from its script to its pieces.
  assert(crew.some((path) => /^code\/later-/.test(path)) && crew.every((path) => Object.hasOwn(files, path)), "The pieces of the crew: " + crew);
  const whole = Object.keys(files).reduce((sum, path) => sum + statSync("dist/" + path).size, 0);
  assert(whole < MOST.space, `All of a release has room: ${whole} bytes`);
  // page.js waits by this class until the town stands.
  assert.match(html, /<main[^>]*class="building"/);
  assert(readFileSync("src/main.js", "utf8").includes('classList.remove("building")'));
  assert(readFileSync("src/offline/page.js", "utf8").includes('"building"'));
});
finish("Offline");
