// The first thing on the page, ahead of the viewer. The town grows from the summer village of 1851 to the year of
// the walk as fast as the files come in, and then the camera goes down into the street, where
// the walk takes over from the same place. This script starts the downloads as well, so that
// they need not wait for the viewer. A link goes straight to its view as soon as that is there.
import { FIRE, SUMMER as FIRST, LAST, START, WALK } from "../years.js";

const $ = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search), hash = new URLSearchParams(location.hash.slice(1));
const linked = ["mill", "place", "stop", "photo", "site", "map", "spot", "engine", "car", "station", "year", "hour"].some((k) => query.has(k)) || hash.has("lat");
const LOADED = 0.5; // the share of the bar for the downloads. The rest is for the building, which takes as long.
const FIRST_LOOK = 1500; // milliseconds that the walk waits at most for the first picture here
const PATIENCE = 12000; // milliseconds after which the walk shows without the way down

const EVENTS = [
  [FIRST, "Dzidzilalich, a village on the point, and forest behind it"],
  [1852.3, "The first settlers put up cabins in the woods"],
  [1853.25, "Yesler’s sawmill starts to cut the forest"],
  [1856.07, "The Battle of Seattle"],
  [1861.6, "The Territorial University goes up on the hill"],
  [1865, "The Occidental Hotel opens"],
  [1872, "Coal cars run from Lake Union to a wharf at Pike Street"],
  [1876.8, "The coal wharf at King Street is built"],
  [1878.3, "E. S. Glover draws the town from the air"],
  [1884.7, "The first horsecars run"],
  [1887.2, "The town doubles in two years"],
  [FIRE, "6 June 1889: the Great Fire takes the business district"],
  [1890, "The town rebuilds in brick"],
];
const place = (year) => ((year - FIRST) / (LAST - FIRST)) * 100;

function year() {
  if (!linked) return START;
  const asked = +(hash.get("year") ?? query.get("year") ?? NaN);
  if (asked > FIRST && asked <= LAST) return asked;
  // Which day a photograph was taken is not known yet.
  return query.has("photo") ? START : WALK;
}

// The files of the walk with their sizes. The bar goes by bytes.
function downloads(until, tell) {
  const files = FILES.filter(([, , from, street, to]) => until >= from && !(until >= to) && !(street && linked)), whole = files.reduce((sum, [, size]) => sum + size, 0), held = new Map(), got = new Map();
  const note = (url, bytes) => {
    got.set(url, bytes);
    tell([...got.values()].reduce((sum, v) => sum + v, 0) / whole);
  };
  async function fetched(url, size) {
    const reply = await fetch(url, { priority: "low" }); // after the town and the viewer
    if (!reply.ok || !reply.body) throw Error(url + " missing");
    const reader = reply.body.getReader(), parts = [];
    let have = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value);
      have += value.length;
      // A server may send a file unpacked, and so longer than it is.
      note(url, Math.min(size, have));
    }
    const all = new Uint8Array(have);
    let at = 0;
    for (const part of parts) all.set(part, at), (at += part.length);
    note(url, size);
    return all;
  }
  function ahead(url, size, how) {
    const link = Object.assign(document.createElement("link"), { href: url, ...how });
    link.onload = () => note(url, size);
    document.head.append(link);
  }
  for (const [url, size] of files) {
    if (url.startsWith("viewer.js")) document.addEventListener("load", (e) => e.target.id === "viewer" && note(url, size), true); // Its element comes later.
    else if (url.endsWith(".jpg")) ahead(url, size, { rel: "preload", as: "image", crossOrigin: "anonymous" });
    else if (url.endsWith(".js")) {
      // The rest of the viewer. An older browser keeps the file until the walk asks for it.
      if (document.createElement("link").relList.supports("modulepreload")) ahead(url, size, { rel: "modulepreload" });
      else fetched(url, size).catch(() => {});
    } else {
      const file = fetched(url, size);
      // The walk asks for it again and finds out for itself.
      file.catch(() => held.delete(url));
      held.set(url, file);
    }
  }
  return (url) => {
    const file = held.get(url);
    held.delete(url);
    return file;
  };
}

function opening() {
  const main = document.querySelector("main"), layer = $("opening"), rail = $("openingRail"), until = year();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const size = () => {
    // The walk needs the graphics card as well.
    const k = Math.min(2, devicePixelRatio || 1, Math.sqrt(2.6e6 / (innerWidth * innerHeight)));
    return [innerWidth, innerHeight].map((v) => Math.max(1, Math.round(v * k)));
  };
  let post, worker = null, onPage = false, landed, seen, reached = 0;
  const down = new Promise((done) => (landed = done)), shown = new Promise((done) => (seen = done));
  setTimeout(seen, FIRST_LOOK);
  main.classList.add("opening");
  layer.hidden = false;
  $("openingMarks").innerHTML = [1860, 1870, 1878, 1884, 1893].map((y) => `<span class="y${y}" style="left:${place(y)}%">${y}</span>`).join("") + `<span class="fire" style="left:${place(FIRE)}%">Fire</span>`;

  function hear({ data }) {
    if (data.failed) return failed(data.failed);
    if (data.landed) return landed();
    const { year, buildings, share } = data, [from, words] = EVENTS.findLast(([at]) => at <= year + 0.01);
    // With the second picture the first one has reached the screen.
    if (layer.classList.contains("drawn")) requestAnimationFrame(seen);
    layer.classList.add("drawn");
    $("openingYear").textContent = $("openingDate").textContent = Math.floor(year + 1e-6);
    $("openingCount").textContent = `${buildings.toLocaleString("en-US")} buildings`;
    $("openingEvent").textContent = share < 1 && year - from < 2.6 ? words : "";
    $("openingShare").textContent = share < 1 ? `Loading, ${Math.min(99, Math.round(share * 100))}%` : "Ready";
    if (share === 1) layer.classList.add("ready");
    rail.style.setProperty("--at", place(year) + "%");
    rail.setAttribute("aria-valuenow", Math.round(share * 100));
  }
  const canvasFor = () => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    $("openingPoster").after(canvas);
    return canvas;
  };
  const town = fetch(TOWN, { priority: "high" }).then((reply) => reply.ok ? reply.arrayBuffer() : Promise.reject(TOWN + " missing"));
  const begin = (canvas, ...rest) => town.then((file) => post({ until, still, file, canvas, size: size() }, ...rest)).catch(failed);
  // Without a worker, on the page.
  function failed(why) {
    if (onPage) {
      seen();
      console.warn("No picture for the opening:", why);
      return landed();
    }
    onPage = true;
    worker?.terminate();
    worker = null;
    layer.querySelector("canvas")?.remove();
    const script = document.createElement("script");
    script.src = STAGE;
    script.onerror = () => failed(STAGE + " missing");
    const waiting = [];
    post = (message) => waiting.push(message);
    script.onload = () => {
      post = globalThis.openingStage((data) => hear({ data }));
      begin(canvasFor());
      post({ share: reached, next: reached });
      waiting.forEach(post);
    };
    document.head.append(script);
  }
  try {
    worker = new Worker(STAGE);
    worker.onmessage = hear;
    worker.onerror = (e) => failed(e.message);
    const canvas = canvasFor().transferControlToOffscreen();
    post = (...message) => worker?.postMessage(...message);
    begin(canvas, [canvas]);
  } catch (error) {
    failed(error);
  }

  const resize = () => post({ size: size() }), skip = (e) => {
    if (e.type === "pointerdown" || ["Escape", "Enter", " "].includes(e.key)) post({ skip: true });
  };
  addEventListener("resize", resize);
  addEventListener("keydown", skip);
  layer.addEventListener("pointerdown", skip);

  function report(share, next) {
    if (share < reached) return;
    reached = share;
    post({ share, next });
  }
  const take = downloads(until, (share) => {
    report(LOADED * share, LOADED * Math.min(1, share + 0.03));
  });
  return {
    // Whether the walk begins in the street, and not at the view of a link.
    street: !linked,
    // Once the first picture is there. The shaders of the walk would hold it up.
    shown,
    // A file that is on its way already.
    take,
    // How far the building of the walk has come, from 0 to 1, and in words what comes now.
    // Those stay on the screen, with something that turns, however long the page is busy.
    built(share, next, words) {
      if (words) $("openingWork").textContent = words;
      report(LOADED + (1 - LOADED) * share, LOADED + (1 - LOADED) * next);
    },
    // The way down to [place of the eye, yaw, pitch, field of view]. Done when the walk is to show.
    land(...street) {
      post({ street });
      setTimeout(landed, PATIENCE);
      return down;
    },
    close() {
      removeEventListener("resize", resize);
      removeEventListener("keydown", skip);
      main.classList.remove("opening");
      layer.classList.add("over");
      setTimeout(() => {
        worker?.terminate();
        post.quit?.();
        // Some listener may keep the layer, but not its picture.
        layer.replaceChildren();
        layer.remove();
        globalThis.overture = null;
      }, still ? 0 : 1200);
    },
  };
}

// The register used to be a part of the map.
if (query.get("map") === "register") location.replace("register.html" + (query.has("site") ? "?site=" + encodeURIComponent(query.get("site")) : ""));
else if (query.get("ui") !== "0" && query.get("intro") !== "0") globalThis.overture = opening(); // The name opening is taken by the element.
