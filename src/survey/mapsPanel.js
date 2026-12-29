// The page of a building with the old maps and views that show its ground, each with the building
// marked on it. Nothing is loaded before somebody looks, and no map before it comes into sight.
import { drawSheets } from "../atlas/sheets.js";
import { bytes } from "../bytes.js";
import { gridBearing } from "../coords.js";
import { OLD_MAPS } from "../files.js";
import { clamp } from "../maths.js";
import { LAST } from "../time.js";
import { cut, mapsOf } from "./oldMaps.js";
import { el, sourceLink } from "./researchPanel.js";
import { credits, harris } from "./sanborn.js";

let data;
const load = () => (data ??= bytes(OLD_MAPS).then((a) => JSON.parse(new TextDecoder().decode(a)), (error) => { data = null; throw error; }));

const ASPECT = 1.6, LOST = "This map did not load. It comes from an archive on the network.";
// A plan with north up, which is how it can be read, `across` metres wide around a place.
const bearing = (gridBearing * Math.PI) / 180, [c, s] = [Math.sin(bearing), Math.cos(bearing)];
function northUp([x, y], across, wide, high, ratio) {
  const scale = wide / across;
  return {
    wide, high, scale, ratio,
    px: ([a, b]) => [wide / 2 + ((a - x) * c - (b - y) * s) * scale, high / 2 - ((a - x) * s + (b - y) * c) * scale],
    world([a, b]) {
      const east = (a - wide / 2) / scale, north = (high / 2 - b) / scale;
      return [x + east * c + north * s, y + north * c - east * s];
    },
  };
}

// Both put the picture of a map into its button and return what draws it, closer or wider. The
// button has the class "lost" while there is none.
function plan(button, { map }, row) {
  const canvas = el("canvas", ""), [l, b, r, t] = row.box, near = clamp(Math.max(r - l, t - b) * 2.6, map.across ?? 85, 420);
  let across = near, due = null;
  button.prepend(canvas);
  function draw() {
    due = null;
    const wide = canvas.clientWidth, high = canvas.clientHeight, ratio = Math.min(2, devicePixelRatio || 1);
    if (!wide || !high) return;
    canvas.width = Math.round(wide * ratio);
    canvas.height = Math.round(high * ratio);
    const g = canvas.getContext("2d"), view = northUp(row.at, across, wide, high, ratio);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const { drawn, coming } = drawSheets(g, view, map.id, again, true);
    button.classList.toggle("lost", !drawn && !coming);
    if (!drawn) return;
    g.beginPath();
    for (const shape of row.shapes) {
      shape.forEach((p, i) => g[i ? "lineTo" : "moveTo"](...view.px(p)));
      g.closePath();
    }
    g.lineJoin = "round";
    for (const [width, colour] of [[5, "#101720d9"], [2, "#ffd697"]]) {
      g.lineWidth = width;
      g.strokeStyle = colour;
      g.stroke();
    }
  }
  // Several tiles in one moment make one picture. A map that is no longer there draws nothing.
  const again = () => { due ??= requestAnimationFrame(draw); };
  new ResizeObserver(again).observe(canvas);
  return (wider) => {
    across = near * (wider ? 3 : 1);
    again();
  };
}
function drawing(button, found) {
  const { map, known } = found, image = el("img", ""), ring = el("i", known ? "" : "about");
  image.alt = "";
  image.onload = image.onerror = ({ type }) => {
    button.classList.toggle("lost", type === "error");
    ring.hidden = false;
  };
  button.prepend(image, ring);
  return (wider) => {
    const { box, ring: [x, y, radius] } = cut(found, ASPECT, wider);
    // It waits for the picture that it belongs to.
    ring.hidden = true;
    image.src = `${map.scan}/${box}/${Math.min(box[2], 900)},/0/default.jpg`;
    ring.style.left = 100 * x + "%";
    ring.style.top = 100 * y + "%";
    ring.style.width = 200 * radius + "%";
  };
}

function sheet(found, row, sight) {
  const { map, when, known } = found, card = el("figure", "oldMap"), button = el("button", "studyPhoto mapSheet"), zoom = el("b", "");
  const name = `${map.name} · ${map.date}`;
  let wider = false, draw = null;
  function show() {
    zoom.textContent = wider ? "Closer" : "Wider";
    button.classList.toggle("wider", wider);
    button.setAttribute("aria-label", `${name}, show ${wider ? "less" : "more"} of it`);
    draw?.(wider);
  }
  button.append(el("em", "", LOST), zoom);
  button.onclick = () => {
    wider = !wider;
    show();
  };
  show();
  sight(button, () => {
    draw = (map.view ? drawing : plan)(button, found, row);
    draw(wider);
  });
  const link = sourceLink("↗", map.source);
  link.title = "Source · " + name;
  link.setAttribute("aria-label", link.title);
  const words = map.view && !known ? "About here, going by the street corners."
    : when === "own" && map.at > LAST ? "Drawn after the last year of the timeline." : map.note ?? "";
  const caption = el("figcaption", "", name);
  if (words) caption.append(el("small", "", words));
  card.append(button, caption, link);
  return card;
}

const GROUPS = [["own", ""], ["after", "After it was gone"], ["before", "Before it was built"]];
// `row` is the footprint of the building. look() fills the page, once somebody has chosen it.
export function mapsPanel(row) {
  const page = el("div", "buildingBody mapsBody");
  page.id = "siteMaps";
  page.tabIndex = 0;
  let asked = false;
  async function look() {
    if (asked) return;
    asked = true;
    page.replaceChildren(el("p", "noPoints", "Looking through the maps…"));
    let list;
    try {
      list = mapsOf(row, await load());
    } catch (error) {
      console.error(error);
      const retry = el("button", "", "Try again");
      retry.onclick = () => { asked = false; look(); };
      return page.replaceChildren(el("p", "noPoints", "The maps did not load."), retry);
    }
    const start = new Map(), seen = new IntersectionObserver((all) => {
      for (const { isIntersecting, target } of all) if (isIntersecting) {
        seen.unobserve(target);
        start.get(target)();
      }
    }, { root: page, rootMargin: "200px" });
    const sight = (node, begin) => { start.set(node, begin); seen.observe(node); };
    page.replaceChildren();
    for (const [key, title] of GROUPS) {
      const some = list.filter((found) => found.when === key);
      if (some.length && title) page.append(el("h3", "", title));
      page.append(...some.map((found) => sheet(found, row, sight)));
    }
    if (!list.length) return page.append(el("p", "noPoints", "None of the old maps reaches this place."));
    const notes = el("p", "buildingNotes", "The outline is where the model puts the building. The views by Glover and Koch are in the Library of Congress, the print of Harris’s map is in the ");
    notes.append(sourceLink("Seattle Public Library", harris.url), ", and the other plans come from ", sourceLink("bmander.com/seamap", credits.url), ".");
    page.append(notes);
  }
  return { page, look };
}
