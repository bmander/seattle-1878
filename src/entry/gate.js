// The first script of the page. It tells how a visit opens: with the picture of the threshold
// ("entry"), or with the growing town if it has a link ("opening"). Whoever shows that asks here
// for the files of the walk.
import { asked } from "../asked.js";
import { downloads } from "../opening/downloads.js";

const query = new URLSearchParams(location.search), asks = asked(location);
const kind = query.get("ui") === "0" || query.get("intro") === "0" ? null : asks.linked ? "opening" : "entry";
globalThis.arrival = { kind, asks, downloads };
// The register used to be a part of the map.
if (query.get("map") === "register") location.replace("register.html" + (query.has("site") ? "?site=" + encodeURIComponent(query.get("site")) : ""));
else if (kind === "entry") {
  document.querySelector("main").classList.add("entry");
  // Ahead of everything else, even of the poster further down the page.
  globalThis.arrival.front = fetch(FRONT, { priority: "high" });
}
