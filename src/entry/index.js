// The first script of the page. Until the walk can draw its first picture it shows the photograph
// from whose camera the walk begins, or for a visit with a link the plain sky of its hour, and how much of the walk has come.
// It starts the downloads, and keeps the keys and the hand that are down for the walk.
import { asked } from "../asked.js";
import { MOVES } from "../lens.js";
import { downloads } from "./downloads.js";
import { skyAt } from "./sky.js";
import { stages } from "./stages.js";

const $ = (id) => document.getElementById(id);
const main = document.querySelector("main"), layer = $("entry"), ring = $("load");
const query = new URLSearchParams(location.search), asks = asked(location);
const megabytes = (n) => (n / 1e6).toFixed(1);

function entry() {
  const photo = $("entryPhoto"), keys = new Set();
  let hand = null;
  main.classList.add("waiting");
  layer.hidden = ring.hidden = false;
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

  // One ring from the first byte until the walk answers at once, with what goes on beside it.
  const tell = (share, text) => {
    ring.lastElementChild.textContent = text;
    ring.style.setProperty("--share", share);
    ring.setAttribute("aria-valuenow", Math.round(100 * share));
    ring.setAttribute("aria-valuetext", text);
  };
  const progress = stages(tell);
  const take = downloads(asks, (have, all) => {
    if (have < all) progress.doing("files", have / all, `Downloading ${megabytes(have)} of ${megabytes(all)} MB`);
    else progress.doing("unpack");
  });

  const listening = new AbortController(), listen = (event, fn) => addEventListener(event, fn, { signal: listening.signal });
  listen("keydown", (e) => {
    const key = e.key.toLowerCase();
    if (MOVES.has(key) && !e.metaKey && !e.altKey && !e.ctrlKey) keys.add(key);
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
      listening.abort();
      keys.forEach((key) => walking.add(key));
      main.classList.remove("waiting");
      layer.classList.add("over");
      setTimeout(() => layer.remove(), 1500);
      if (hand) {
        const { pointerId, pointerType, clientX, clientY } = hand;
        canvas.dispatchEvent(new PointerEvent("pointerdown", { pointerId, pointerType, clientX, clientY, isPrimary: true, buttons: 1 }));
      }
    },
    // What the walk is at, see stages.js.
    ...progress,
    done: () => void (ring.hidden = true),
    // The ring once more, for what is loaded later on, see again.js.
    again(share, text) {
      tell(share, text);
      ring.hidden = false;
    },
    // The walk cannot start. The photo stays.
    fail() {
      listening.abort();
      ring.remove();
    },
  };
}

// The register used to be a part of the map.
if (query.get("map") === "register") location.replace("register.html" + (query.has("site") ? "?site=" + encodeURIComponent(query.get("site")) : ""));
else if (query.get("ui") !== "0" && query.get("intro") !== "0") globalThis.overture = entry();
