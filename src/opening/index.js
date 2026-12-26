// What a visit with a link shows while the walk loads, ahead of the viewer. The town grows from
// the summer village of 1851 to the year of the link as fast as the files come in, and then the
// view of the link shows. A visit without one opens with the picture of src/entry/ instead.
import { FIRE, SUMMER as FIRST, LAST } from "../years.js";

const $ = (id) => document.getElementById(id);
const { kind, asks, downloads } = globalThis.arrival, { year: until } = asks;
const LOADED = 0.5; // the share of the bar for the downloads. The rest is for the building, which takes as long.
const FIRST_LOOK = 1500; // milliseconds that the walk waits at most for the first picture here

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

function opening() {
  const main = document.querySelector("main"), layer = $("opening"), rail = $("openingRail");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const size = () => {
    // The walk needs the graphics card as well.
    const k = Math.min(2, devicePixelRatio || 1, Math.sqrt(2.6e6 / (innerWidth * innerHeight)));
    return [innerWidth, innerHeight].map((v) => Math.max(1, Math.round(v * k)));
  };
  let post, worker = null, onPage = false, seen, reached = 0;
  const shown = new Promise((done) => (seen = done));
  setTimeout(seen, FIRST_LOOK);
  main.classList.add("opening");
  layer.hidden = false;
  $("openingMarks").innerHTML = [1860, 1870, 1878, 1884, 1893].map((y) => `<span class="y${y}" style="left:${place(y)}%">${y}</span>`).join("") + `<span class="fire" style="left:${place(FIRE)}%">Fire</span>`;

  function hear({ data }) {
    if (data.failed) return failed(data.failed);
    const { year, buildings, share } = data, [from, words] = EVENTS.findLast(([at]) => at <= year + 0.01);
    // With the second picture the first one has reached the screen.
    if (layer.classList.contains("drawn")) requestAnimationFrame(seen);
    layer.classList.add("drawn");
    $("openingYear").textContent = $("openingDate").textContent = Math.floor(year + 1e-6);
    $("openingCount").textContent = `${buildings.toLocaleString("en-US")} buildings`;
    $("openingEvent").textContent = year - from < 2.6 ? words : "";
    $("openingShare").textContent = `Loading, ${Math.min(99, Math.round(share * 100))}%`;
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
      return console.warn("No picture for the opening:", why);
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

  const resize = () => post({ size: size() });
  addEventListener("resize", resize);

  function report(share, next) {
    if (share < reached) return;
    reached = share;
    post({ share, next });
  }
  const take = downloads(asks, (share) => {
    report(LOADED * share, LOADED * Math.min(1, share + 0.03));
  });
  return {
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
    close() {
      removeEventListener("resize", resize);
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

if (kind === "opening") globalThis.overture = opening(); // The name opening is taken by the element.
