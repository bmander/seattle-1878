// What the service worker keeps and what it answers. A file is kept under its path and its hash,
// so releases share what did not change. Each open page belongs to a release, whose list says
// which hash each path has and what the walk cannot start without, and gets the files of that
// release or none.
//
// The notes tell the newest release, the last one whose walk has shown, the release of each
// page, and the size and last use of each file. The browser stops a worker whenever it likes, so
// they are kept as well.
import { hashOf } from "./hash.js";
import { listOf, releaseIn, storeOf } from "./settings.js";

const ASK = 10000; // milliseconds for which the answer about the newest release holds for a file
const AGAIN = 60000; // milliseconds in which a page that lacked something comes from the network alone
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

export function keeper({ caches, clients, fetch, scope, wait, longer, space, away, pause = 1000, now = Date.now }) {
  const root = new URL(scope).pathname, url = (path) => new URL("kept/" + path, scope).href;
  const lists = new Map(), refused = new Set();
  let store = null, noted = null, saving = null, tidying = Promise.resolve(), full = false;
  let asked = -Infinity, asking = null, turns = 0, answered = 0;

  const open = () => store ??= caches.open(storeOf(scope)).catch((error) => { store = null; throw error; });
  const kept = async (path) => (await open()).match(url(path));
  const put = async (path, body, headers) => (await open()).put(url(path), new Response(body, { headers }));
  const notes = () => noted ??= kept("notes").then((r) => r?.json()).catch(() => null)
    .then((old) => old ?? { newest: null, shown: null, behind: false, again: 0, pages: {}, files: {} });
  const write = async () => {
    saving = null;
    await put("notes", JSON.stringify(await notes())).catch(() => {});
  };
  // Many files come at once, and one note does for them.
  const soon = () => saving ??= sleep(pause).then(write);

  // The hashes of a release by path, or null if the server has another one by now.
  function list(release) {
    if (!lists.has(release)) lists.set(release, (async () => {
      const old = await kept("list/" + release).catch(() => null);
      if (old) return old.json();
      const reply = await fetch(new URL(listOf(release), scope).href);
      if (!reply.ok) return null;
      const text = await reply.text();
      await put("list/" + release, text).catch(() => {});
      return JSON.parse(text);
    })().catch(() => {
      lists.delete(release);
      return null;
    }));
    return lists.get(release);
  }
  const index = (release) => kept("index/" + release).then((r) => r?.text() ?? null);

  // The page as the server has it now, and its release. A newer one is kept for the next visit.
  // The browser's own store lets one request for an address wait for the other, and a visit cannot
  // wait for an earlier question. So each goes past it, and names the page that is here itself:
  // if the server has the same, it answers without content.
  function newest() {
    asked = now();
    const turn = ++turns;
    asking = (async () => {
      const all = await notes(), old = all.newest && await kept("index/" + all.newest).catch(() => null), tag = old?.headers.get("etag");
      const reply = await fetch(scope, { cache: "no-store", headers: tag ? { "if-none-match": tag } : {} }), same = tag && reply.status === 304;
      if (!same && !reply.ok) throw Error("No page");
      const text = await (same ? old : reply).text(), release = releaseIn(text);
      // An answer that was overtaken by a later one is not the newest any more.
      const last = turn > answered;
      if (last) answered = turn;
      return { text, release, adopted: last && release && adopt(release, text, reply.headers.get("etag") ?? tag).catch(() => {}) };
    })();
    asking.catch(() => { asked = -Infinity; });
    return asking;
  }
  async function adopt(release, text, tag) {
    const all = await notes();
    if (all.newest === release) return;
    await put("index/" + release, text, tag ? { etag: tag } : {});
    if (!await list(release) || !await kept("list/" + release)) return;
    all.newest = release;
    refused.clear(); // It may be an earlier one that has come back.
    await write();
  }

  // The walk itself. The network tells the newest release. If it takes too long, the page of the
  // last walk comes from here. Of a newer release only the page is here, and its files may be gone
  // from the server by now, so that one never does while there is another. Who has had an old page
  // once already waits some seconds longer, and the time after that for as long as it takes. So
  // nobody stays on an old release for good, however slow the line.
  async function visit(event) {
    const fresh = newest().catch(() => null), all = await notes(), late = "late";
    const walked = all.shown && await index(all.shown), within = (ms) => Promise.race([fresh, sleep(ms).then(() => late)]);
    let got = walked && !(now() - all.again < AGAIN) ? await within(wait) : await fresh;
    if (got === late && all.shown !== all.newest) got = all.behind ? await fresh : await within(longer);
    all.behind = got === late && all.shown !== all.newest;
    let release = got?.release, text = got?.text;
    if (!got || got === late) {
      release = walked ? all.shown : all.newest;
      text = walked || release && await index(release);
      if (!text) throw Error("Nothing kept");
    }
    if (release && event.resultingClientId) all.pages[event.resultingClientId] = [release, 0];
    event.waitUntil(write().then(() => fresh).then((g) => g?.adopted).then(tidy));
    return new Response(text, { headers: { "content-type": "text/html; charset=utf-8" } });
  }

  // A thread is noted when its script is fetched. One that began before the worker, or whose
  // script is no file, cannot say whose it is, but there is no doubt while the open pages are all
  // of one release. Later its files would come from the network.
  const only = (pages) => {
    const all = new Set(pages.map(([of]) => of));
    return all.size === 1 ? [...all][0] : null;
  };
  function adoptThread(id, pages) {
    const release = only(Object.values(pages));
    if (release) pages[id] = [release, 0, "early"];
  }
  async function releaseOf({ clientId, resultingClientId, request }) {
    const { pages } = await notes();
    // Chromium gives no name with what a thread asks for that began before the worker.
    if (!clientId) return only(Object.values(pages).filter(([, , early]) => early));
    // Other pages of the site have no release here.
    if (!pages[clientId] && (await clients.get(clientId))?.type === "worker") adoptThread(clientId, pages);
    const release = pages[clientId]?.[0];
    if (release && request.destination === "worker" && resultingClientId) pages[resultingClientId] = [release, 0];
    return release;
  }
  const pathOf = (address) => {
    const { origin, pathname } = new URL(address);
    return origin === new URL(scope).origin && pathname.startsWith(root) ? decodeURI(pathname.slice(root.length)) : null;
  };
  const headersOf = (reply, data) => ({ "content-type": reply.headers.get("content-type") ?? "application/octet-stream", "content-length": String(data.byteLength) });

  async function file(event) {
    const { request } = event, release = await releaseOf(event), { files, needs } = release && await list(release) || {}, path = pathOf(request.url);
    if (!files || !Object.hasOwn(files, path)) return fetch(request);
    const hash = files[path], key = path + "?" + hash, all = await notes(), old = await kept("file/" + key);
    if (old) {
      all.files[key] = [all.files[key]?.[0] ?? +old.headers.get("content-length"), now()];
      event.waitUntil(soon());
      return old;
    }
    const gone = () => {
      if (needs.includes(path)) event.waitUntil(anew(event.clientId));
      return new Response(null, { status: 404, statusText: "Of another release" });
    };
    // Whether the server has another release by now. Without an answer nobody knows. That it has
    // this one still counts only if it was asked after the file.
    const from = now(), moved = async () => {
      const before = asked, ask = () => newest().catch(() => null);
      let answer = now() - asked < ASK ? await asking.catch(() => null) : await ask();
      if (answer?.release === release && before <= from) answer = await ask();
      if (answer?.adopted) event.waitUntil(answer.adopted);
      if (answer?.release === release) return false;
      if (answer) refused.add(key);
      return true;
    };
    if (refused.has(key)) return gone();
    let reply = await fetch(request);
    // Pieces of the viewer have another name in each release.
    if (!reply.ok) return reply.status === 404 && await moved() ? gone() : reply;
    let data = await reply.arrayBuffer();
    if (await hashOf(data) !== hash) {
      // The browser may still hold the file of the release before.
      reply = await fetch(request.url, { cache: "no-cache", signal: request.signal });
      if (!reply.ok) return reply.status === 404 && await moved() ? gone() : reply;
      data = await reply.arrayBuffer();
      if (await hashOf(data) !== hash) {
        // Some servers unpack files on the way. Those are right, but are not kept.
        return await moved() ? gone() : new Response(data, { headers: headersOf(reply, data) });
      }
    }
    const headers = headersOf(reply, data);
    event.waitUntil(keep(key, data.slice(), headers));
    return new Response(data, { headers });
  }
  // The walk cannot start with what this page has. It is told to load itself anew.
  async function anew(id) {
    const page = await clients.get(id);
    if (page?.type !== "window") return;
    (await notes()).again = now();
    await write();
    page.postMessage({ again: true });
  }
  async function keep(key, data, headers) {
    if (full) return;
    const { files } = await notes();
    try {
      await put("file/" + key, data, headers);
    } catch {
      // The disk is full. What is here stays good.
      full = true;
      return;
    }
    files[key] = [data.byteLength, now()];
    if (held(files) > space) await tidy();
    await soon();
  }
  const held = (files) => Object.values(files).reduce((sum, [bytes]) => sum + bytes, 0);

  const taking = new Map(); // the files on their way from there, each with the promise of its message
  // A page whose walk shows tells its release and what it has fetched. The browser still has
  // those files, so they are taken from there, and what it has dropped is left.
  async function told(client, { release, files, page }) {
    const { files: here, crew = [] } = await list(release) ?? {};
    if (!here) return;
    // The page does not know which pieces its crew has fetched. They have no version in their address.
    files = files.concat(crew.map((path) => new URL(path, scope).href));
    // A page that came from here needs no question whether it is the newest.
    const all = await notes(), ours = client.id in all.pages;
    all.pages[client.id] = [release, 0];
    const held = (address) => fetch(address, { cache: "only-if-cached", mode: "same-origin" });
    if (!all.newest) {
      const reply = await held(page).catch(() => null), text = reply?.ok ? await reply.text().catch(() => "") : "";
      if (releaseIn(text) === release) await adopt(release, text, reply.headers.get("etag")).catch(() => {});
    }
    if (!ours && all.newest !== release) await newest().then((g) => g.adopted).catch(() => {});
    await write();
    // From here on the files of the page come through the worker.
    await clients.claim();
    for (const { id, type } of await clients.matchAll({ type: "all", includeUncontrolled: true })) if (type === "worker" && !all.pages[id]) adoptThread(id, all.pages);
    const paths = [...new Set(files.map(pathOf))].filter((path) => path !== null && Object.hasOwn(here, path));
    const keyOf = (address) => pathOf(address) + "?" + here[pathOf(address)];
    // The page tells it again once the worker has claimed it. What is on its way is not taken twice,
    // but waited for: a release has only been shown here once its files are kept.
    const lacks = files.filter((address) => paths.includes(pathOf(address)) && !all.files[keyOf(address)]), others = new Set(lacks.map((address) => taking.get(keyOf(address))));
    const wanted = lacks.filter((address) => !taking.has(keyOf(address))), mine = wanted.map(keyOf), work = Promise.all(Array.from({ length: 4 }, async () => {
      while (wanted.length) {
        const address = wanted.shift(), path = pathOf(address), reply = await held(address).catch(() => null);
        if (!reply?.ok) continue;
        const data = await reply.arrayBuffer().catch(() => null);
        if (data && await hashOf(data) === here[path]) await keep(keyOf(address), data, headersOf(reply, data));
      }
    })).finally(() => mine.forEach((key) => taking.delete(key)));
    for (const key of mine) taking.set(key, work);
    await Promise.all([work, ...others]);
    if (all.newest === release) all.shown = release;
    await tidy();
  }

  // Leaves the releases that somebody still needs, and of their files no more than there is
  // space for. The oldest go first.
  const tidy = () => tidying = tidying.then(clean).catch(() => {});
  async function clean() {
    const all = await notes(), cache = await open(), { pages, files } = all;
    const around = new Set((await clients.matchAll({ type: "all", includeUncontrolled: true })).map(({ id }) => id));
    for (const [id, page] of Object.entries(pages)) {
      page[1] = around.has(id) ? 0 : page[1] || now();
      if (page[1] && now() - page[1] > away) delete pages[id];
    }
    const live = new Set([all.newest, all.shown, ...Object.values(pages).map(([release]) => release)].filter(Boolean));
    const known = await Promise.all([...live].map(list)), needed = new Set(known.flatMap((l) => Object.entries(l?.files ?? {}).map(([path, hash]) => path + "?" + hash)));
    const there = new Set();
    for (const request of await cache.keys()) {
      const [, kind, name] = request.url.slice(url("").length).match(/^(\w+)\/(.*)$/) ?? [];
      if (kind === "file") {
        const key = decodeURI(name);
        if (needed.has(key) || known.includes(null)) {
          there.add(key);
          // The worker was stopped before it could note this one.
          files[key] ??= [+(await cache.match(request))?.headers.get("content-length"), now()];
        } else await cache.delete(request);
      } else if (kind && !live.has(name)) {
        lists.delete(name);
        await cache.delete(request);
      }
    }
    for (const key of Object.keys(files)) if (!there.has(key) && !await cache.match(url("file/" + key))) delete files[key];
    let sum = held(files);
    for (const [key, [bytes]] of Object.entries(files).sort(([, a], [, b]) => a[1] - b[1])) {
      if (sum <= space) break;
      await cache.delete(url("file/" + key));
      delete files[key];
      sum -= bytes;
    }
    await write();
  }

  // The answer to a request, or null for one that is none of our business.
  function answer(event) {
    const { request } = event, path = request.method === "GET" && !request.headers.has("range") ? pathOf(request.url) : null;
    if (path === null) return null;
    if (request.mode === "navigate") return path === "" || path === "index.html" ? visit(event).catch(() => fetch(request)) : null;
    return file(event).catch(() => fetch(request));
  }
  return { answer, told, tidy };
}
