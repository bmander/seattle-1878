// All photographs of the town, a page of its own beside the walk, photographs.html: the contact
// sheet, the timeline and one building over the years. Each photograph opens in the walk.
// ?view=years or ?view=building opens another view, and ?site= chooses a building. The view of
// the walk that one came from stays in the fragment.
import { bytes } from "../bytes.js";
import { oneBuilding } from "./building.js";
import { h, walk } from "./parts.js";
import { sheet } from "./sheet.js";
import { timeline } from "./timeline.js";

const views = { sheet, years: timeline, building: oneBuilding }, names = { sheet: "Photographs", years: "Timeline", building: "One building" };
const stage = document.getElementById("stage"), tabs = document.querySelectorAll("#views a"), state = { view: "sheet", by: "", building: null };

const address = (to) => {
  const query = new URLSearchParams();
  if (to.view !== "sheet") query.set("view", to.view);
  if (to.building) query.set("site", to.building.id);
  if (to.by) query.set("by", to.by);
  return location.pathname + (query.size ? "?" + query : "") + location.hash;
};
function links() {
  document.getElementById("toWalk").href = "./" + location.hash;
  document.getElementById("toMap").href = walk({ map: 1 });
  for (const a of tabs) {
    a.href = address({ ...state, view: a.dataset.view });
    if (a.dataset.view === state.view) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  }
}

async function start() {
  const data = JSON.parse(new TextDecoder().decode(await bytes(stage.dataset.photographs))), known = new Map(data.buildings.map((b) => [b.id, b]));
  let shown = null, now = null;
  function read() {
    const query = new URLSearchParams(location.search);
    state.view = Object.hasOwn(views, query.get("view")) ? query.get("view") : "sheet";
    state.by = query.get("by") === "place" ? "place" : "";
    state.building = known.get(query.get("site")) ?? null;
  }
  function render(letter) {
    if (now !== state.view) {
      shown?.leave?.();
      shown = views[state.view]({ data, state, go });
      stage.replaceChildren(shown.node);
      now = state.view;
    }
    shown.draw();
    shown.settle(letter);
    links();
    document.title = (state.view === "building" ? state.building.name : names[state.view]) + " · Seattle Time Machine";
  }
  // Another view or building is a step that the browser can go back. A small change is not.
  function go(change, quiet) {
    Object.assign(state, change);
    if (state.view === "building") state.building ??= known.get(data.first[0]);
    history[quiet ? "replaceState" : "pushState"](null, "", address(state));
    render();
  }
  for (const a of tabs) a.onclick = (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (a.dataset.view !== state.view) go({ view: a.dataset.view });
  };
  addEventListener("popstate", (e) => {
    read();
    render(e.state?.print);
  });
  read();
  render(history.state?.print);
}
links();
start().catch((error) => {
  console.error(error);
  stage.replaceChildren(h("p", { className: "wait" }, "The photographs did not load. Reload the page to try again."));
});
