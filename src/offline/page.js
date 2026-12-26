// The last script of the page. Once the walk shows it starts the service worker and tells it what
// the page has fetched. Without one, as on plain http or in some private windows, nothing happens.
import { WORKER } from "./settings.js";

const REST = 2000; // milliseconds after which the first rush of the walk is over
const main = document.querySelector("main");
let workers = null;
try {
  workers = globalThis.isSecureContext && navigator.serviceWorker;
} catch {
  // Some browsers do not even let one ask.
}

// The picture of the entry and the opening each hold a class until the walk shows.
const covered = () => ["entry", "opening"].some((cover) => main.classList.contains(cover));
const shows = () => new Promise((done) => {
  const look = () => !covered() && (watch.disconnect(), done()), watch = new MutationObserver(look);
  watch.observe(main, { attributes: true, attributeFilter: ["class"] });
  look();
});
// The server has a newer release, and the walk lacks something of this one that it cannot start
// without. The page loads itself anew, but only once until a walk has started in this tab.
const ONCE = "walk-again";
let lost = false, started = false;
function again() {
  if (lost || started) return;
  lost = true;
  try {
    if (sessionStorage.getItem(ONCE)) return;
    sessionStorage.setItem(ONCE, "1");
    location.reload();
  } catch {
    // Without a note there could be no end to it.
  }
}
async function start() {
  await shows();
  await new Promise((done) => setTimeout(done, REST));
  if (lost) return;
  started = true;
  try {
    sessionStorage.removeItem(ONCE);
  } catch {}
  await workers.register(WORKER);
  const { active } = await workers.ready, [{ name: page }] = performance.getEntriesByType("navigation");
  const tell = (worker) => worker?.postMessage({ release: RELEASE, page, files: performance.getEntriesByType("resource").map(({ name }) => name) });
  // Again when the worker takes over the page, for what came in between, and when the page comes
  // back with the back button.
  workers.addEventListener("controllerchange", () => tell(workers.controller));
  addEventListener("pageshow", ({ persisted }) => persisted && tell(workers.controller));
  tell(active);
}
if (workers) {
  // The browser would forget all after the first 250 files.
  performance.setResourceTimingBufferSize(3000);
  workers.addEventListener("message", ({ data }) => data?.again && again());
  addEventListener("load", () => start().catch(() => {}));
}
