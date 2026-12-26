// The first script of the page. Until the walk can draw its first picture it shows a photo of the
// view from Denny Hill, or for a visit with a link the plain sky of its hour, and how much of the walk has come.
// It starts the downloads, and keeps the keys and the hand that are down for the walk.
import { asked } from "../asked.js";
import { downloads } from "./downloads.js";
import { skyAt } from "./sky.js";

const $ = (id) => document.getElementById(id);
const main = document.querySelector("main"), layer = $("entry"), bar = $("load");
const query = new URLSearchParams(location.search), asks = asked(location);
const MOVES = ["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "shift"];
const megabytes = (n) => (n / 1e6).toFixed(1);

function entry() {
  const photo = $("entryPhoto"), keys = new Set();
  let waiting = true, bytes = [0, 1], built = 0, hand = null;
  main.classList.add("waiting");
  layer.hidden = bar.hidden = false;
  if (asks.linked) {
    photo.remove();
    layer.style.background = `linear-gradient(${skyAt(asks, SKIES).map((color) => `rgb(${color})`)})`;
  }
  else {
    // The page itself holds a small one, which is there at once.
    const sharp = new Image();
    sharp.fetchPriority = "high";
    sharp.src = PHOTO;
    sharp.decode().then(() => (photo.src = sharp.src), () => {});
  }

  // The bar goes by the bytes that the first picture needs, and once the walk shows by what is still to be built.
  function tell() {
    const [have, all] = bytes, there = have >= all, share = waiting ? have / all : built;
    bar.lastElementChild.textContent = !waiting ? "Building the town" : there ? "Starting the walk" : `${megabytes(have)} of ${megabytes(all)} MB`;
    bar.classList.toggle("busy", waiting ? there : !built);
    bar.style.setProperty("--share", share);
    bar.setAttribute("aria-valuenow", Math.round(100 * share));
  }
  const take = downloads(asks, (...now) => (bytes = now, tell()));
  tell();

  const listening = new AbortController(), listen = (event, fn) => addEventListener(event, fn, { signal: listening.signal });
  listen("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (MOVES.includes(key) && !e.metaKey && !e.altKey && !e.ctrlKey) keys.add(key);
  });
  listen("keyup", (e) => keys.delete(e.key.toLowerCase()));
  listen("blur", () => keys.clear());
  for (const event of ["pointerdown", "pointermove"]) listen(event, (e) => {
    if (e.isPrimary && e.buttons === 1) hand = e;
  });
  for (const event of ["pointerup", "pointercancel"]) listen(event, () => (hand = null));

  return {
    // Whether the walk begins on Denny Hill, and not where a link leads.
    street: !asks.linked,
    // A file that is on its way already, or will be.
    take,
    // The walk has drawn its first picture, on this canvas. What is held down counts from here on.
    shows(canvas, walking) {
      waiting = false;
      listening.abort();
      keys.forEach((key) => walking.add(key));
      main.classList.remove("waiting");
      layer.classList.add("over");
      setTimeout(() => layer.remove(), 1000);
      if (hand) {
        const { pointerId, pointerType, clientX, clientY } = hand;
        canvas.dispatchEvent(new PointerEvent("pointerdown", { pointerId, pointerType, clientX, clientY, isPrimary: true, buttons: 1 }));
      }
      tell();
    },
    // The share of the town around that stands. It never goes back.
    built(share) {
      built = Math.max(built, share, 0.01);
      tell();
    },
    done: () => bar.remove(),
    // The walk cannot start. The photo stays.
    fail() {
      listening.abort();
      bar.remove();
    },
  };
}

// The register used to be a part of the map.
if (query.get("map") === "register") location.replace("register.html" + (query.has("site") ? "?site=" + encodeURIComponent(query.get("site")) : ""));
else if (query.get("ui") !== "0" && query.get("intro") !== "0") globalThis.overture = entry();
