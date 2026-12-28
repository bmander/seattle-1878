import { Vector3 } from "three";
import { sites } from "./fitGeometry.js";
import { evidence } from "./buildings.js";
import { metres } from "../maths.js";
import { sourceName } from "./sources.js";
import { chapter, el, researchPanel, sourceLink, dates } from "./researchPanel.js";
import { pathOf } from "./silhouette.js";
import { distanceTo } from "./sightedBy.js";
import { mapsPanel } from "./mapsPanel.js";
import { SUMMER as FIRST, LAST, lifeWords, span } from "../time.js";

// When it stood, in words. Each end is a button that takes the walk there.
// A record of the later town carries its dates itself.
export const lifeOf = (site) => site.later?.why || site.later?.built ? site.later : site.life;
function years(life, goTo) {
  const row = el("div", "lifeEnds"), { built, gone } = lifeWords(life), [start, end] = span(life);
  const add = (text, year, hint) => {
    if (!text) return;
    const reached = goTo && year > FIRST && year < LAST, node = el(reached ? "button" : "span", "", text);
    if (reached) {
      node.title = hint;
      node.onclick = () => goTo(year);
    }
    row.append(node);
  };
  add(built, (life.since ?? start) + 0.01, "See it in its first year");
  add(gone, end - 0.01, "See it in its last days");
  return row;
}
function reasons(life) {
  const box = el("details", "lifeWhy"), all = [].concat(life.guess ?? life.guessed ?? []), guessed = all.filter((key) => key === "start" || key === "end");
  box.append(el("summary", "", "How the dates are known"), el("p", "", life.why ?? ""));
  if (guessed.length && !/guess/i.test(life.why ?? ""))
    box.append(el("p", "", (guessed.length > 1 ? "Both years are guesses" : `The year of its ${guessed[0]} is a guess`) + " within these bounds."));
  const other = all.filter((text) => !guessed.includes(text));
  if (other.length) box.append(el("p", "", `Guesses: ${other.join(", ").replace(/\.$/, "").replace(/^./, (c) => c.toLowerCase())}.`));
  for (const { from, what } of life.then ?? []) box.append(el("p", "", `${Math.floor(from)}: ${what}.`));
  for (const source of life.sources ?? [])
    box.append(/^https?:/.test(source) ? sourceLink(sourceName(source), source) : el("small", "", source));
  // The village before the town has a chapter that gives the page for each detail.
  if (/^(AK|V-(exact|leonesa|canoe-alki))/.test(life.id)) box.append(chapter("alki"));
  if (/^(DZ|V-canoe)/.test(life.id)) box.append(chapter("dzidzilalich"));
  if (life.id === "CM0001") box.append(chapter("seattle-cemetery"));
  return box;
}

// So many photographs of a group show at first.
const FEW = 12;
const GROUPS = [
  ["clear", "In clear view"],
  ["hidden", "Facing it, but hidden or hard to make out"],
  ["before", "Before it was built"],
  ["after", "After it was gone"],
];

// A small print with the outline of the building, or a ring around one that would be a speck.
const SVG = "http://www.w3.org/2000/svg";
export function sightThumb(photo, outline) {
  const thumb = el("span", "sightThumb"), frame = el("span", ""), image = el("img", "");
  frame.style.aspectRatio = photo.aspect;
  frame.style.width = Math.min(100, photo.aspect * 66) + "%";
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  image.src = "survey/thumb/" + photo.letter + ".jpg";
  frame.append(image);
  thumb.append(frame);
  if (!outline) return thumb;
  const [l, t, r, b] = outline.box;
  if (Math.max(r - l, (b - t) / photo.aspect) < 0.07) {
    const ring = el("i", "");
    ring.style.left = 50 * (l + r) + "%";
    ring.style.top = 50 * (t + b) + "%";
    frame.append(ring);
    return thumb;
  }
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 100 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  const d = pathOf(outline.lines, 100);
  for (let k = 0; k < 2; k++) {
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", d);
    svg.append(path);
  }
  frame.append(svg);
  return thumb;
}

// `goTo(year, site)` takes the walk to a date, `actions.go(site)` before the building,
// `actions.map(site)` shows it on the map, `actions.model(on)` in place of its photograph, and
// `actions.dismiss()` hears that the reader has closed the panel. `actions.print(site)` gives the
// footprint of a building, a row of footprints.js, or nothing.
export function buildingInspector(camera, openPhoto, goTo, sightedBy, actions) {
  const panel = document.getElementById("building");
  const markers = document.getElementById("buildingPins");
  const main = panel.closest("main");
  let pins = [];
  let chooseSide = false;
  let site = null, beside = null, far, model;
  const screen = new Vector3();
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    site = beside = null;
    panel.classList.remove("reading");
    delete panel.dataset.site;
    main.classList.remove("hasBuilding", "asking");
    pins = [];
    chooseSide = false;
    markers.replaceChildren();
    panel.replaceChildren();
  }

  // These are solved positions, even in a locally adjusted model. Update
  // only on camera redraws. No scene geometry, raycasts or tile references.
  function draw() {
    for (const { node, xyz } of pins) {
      const p = screen.set(xyz[0], xyz[2], -xyz[1]).project(camera);
      node.hidden = Math.max(Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)) > 1;
      if (node.hidden) continue;
      if (chooseSide) {
        panel.classList.toggle("onLeft", p.x > 0);
        chooseSide = false;
      }
      node.style.left = (1 + p.x) * 50 + "%";
      node.style.top = (1 - p.y) * 50 + "%";
    }
  }

  // Beside a photograph the panel stands at its edge, says how far the building is from the
  // camera and marks the photograph in its lists. `view` is { i, photo, far }, or null in the walk.
  function dock(view) {
    beside = view;
    main.classList.toggle("asking", !!view);
    if (!site) return;
    const away = view && (view.far ?? distanceTo(site, view.photo));
    far.textContent = away ? metres(away) + " from the camera" : "";
    model.hidden = !view;
    model.setAttribute("aria-pressed", "false");
    mark();
  }
  // Another photograph is open, or the walk again. There is room for the panel beside a
  // photograph on a wide screen.
  function follow(next, view) {
    if (!next) return void (beside && close());
    if (view && !beside && innerWidth <= 900) return;
    if (site === next) dock(view);
    else show(next, 0, view);
  }
  const mark = () => {
    for (const row of panel.querySelectorAll("[data-camera]")) row.toggleAttribute("aria-current", row.dataset.camera === beside?.photo.letter);
  };
  function deeds() {
    const row = el("div", "buildingDeeds"), go = el("button", "", "Go to this building"), map = el("button", "", "Show on the map");
    go.onclick = () => actions.go(site);
    map.onclick = () => actions.map(site);
    model = el("button", "", "Show the model here");
    model.onclick = () => {
      const on = model.getAttribute("aria-pressed") !== "true";
      model.setAttribute("aria-pressed", on);
      actions.model(on);
    };
    row.append(go, map, model);
    return row;
  }

  function show(next, clickX, view = null) {
    close();
    if (!next) return;
    site = next;
    const { points, references } = evidence(site);
    panel.hidden = false;
    panel.dataset.site = site.id;
    panel.classList.toggle("onLeft", clickX > innerWidth * 0.5);
    main.classList.add("hasBuilding");
    const heading = el("div", "buildingTitle");
    const dismiss = el("button", "dismiss", "×");
    dismiss.setAttribute("aria-label", "Close building details");
    dismiss.onclick = () => {
      close();
      actions.dismiss();
    };
    const expand = el("button", "readSize");
    function resize(large) {
      panel.classList.toggle("reading", large);
      expand.title = large ? "Restore panel size" : "Enlarge reading panel";
      expand.setAttribute("aria-label",expand.title);
    }
    resize(false);
    expand.onclick = () => resize(!panel.classList.contains("reading"));
    const title = el("h2", "", site.name);
    title.id = "buildingName";
    heading.append(dismiss, expand, el("small", "", site.district + "  ·  " + site.id), title);
    const life = lifeOf(site);
    if (life) heading.append(years(life, (year) => goTo(year, next)));
    heading.append(far = el("p", "buildingFar"), deeds());
    const body = el("div", "buildingBody");
    body.id = "sitePoints";
    body.tabIndex = 0;
    const sights = el("div", "buildingBody");
    sights.id = "siteCameras";
    sights.tabIndex = 0;
    const research = researchPanel(site, points, references, (i, id) => openPhoto(i, id, site));
    if (life) research.append(reasons(life));
    const print = actions.print(site), maps = print && mapsPanel(print);
    const tabs = el("div", "buildingTabs");
    const read = el("button", "", "Research");
    const survey = el("button", "", "Points");
    const seen = el("button", "", "Sighted by");
    // Each with what fills it once somebody chooses it.
    const pages = [[read, research], [seen, sights, look], ...(maps ? [[el("button", "", "Maps"), maps.page, maps.look]] : []), ...(points.length ? [[survey, body]] : [])];
    function switchPage(chosen) {
      for (const [tab, page] of pages) {
        page.hidden = page !== chosen;
        tab.setAttribute("aria-pressed", page === chosen);
      }
    }
    panel.append(heading, tabs);
    for (const [tab, page, fill] of pages) {
      tab.setAttribute("aria-controls", page.id);
      tab.onclick = () => {
        fill?.();
        switchPage(page);
      };
      tabs.append(tab);
      panel.append(page);
    }
    switchPage(research);
    dock(view);
    const list = el("div", "pointList");
    const shots = el("div", "cameraList");
    const label = el("h3", "");
    const choices = [];
    const local = points[0]?.local;

    function original(photo) {
      if (!photo.source) return [];
      const link = sourceLink("↗",photo.source);
      link.title = "Original source · " + photo.letter + " · " + photo.title;
      link.setAttribute("aria-label",link.title);
      return [link];
    }
    function cameraRow({ i, photo, mark }, point) {
      const button = el("button", "cameraRow");
      const image = el("img", "");
      image.alt = "";
      image.decoding = "async";
      image.loading = "lazy";
      image.src = "survey/thumb/" + photo.letter + ".jpg";
      const caption = el("span", "", photo.title);
      const letter = el("strong", "", photo.letter);
      const info = photo.letter + " · " + photo.title;
      button.title = info + " · " + mark.err.toFixed(1) + " px reprojection error";
      button.setAttribute("aria-label", info + " · " + point.feature);
      button.dataset.camera = photo.letter;
      button.append(image, letter, caption);
      button.onclick = () => openPhoto(i, mark.id, site);
      caption.append(el("small","",dates(photo)));
      const row = el("div","studyCamera");
      row.append(button);
      row.append(...original(photo));
      return row;
    }
    function cameras(rows, point) {
      label.textContent = "Observed in " + rows.length + (rows.length === 1 ? " photograph" : " photographs");
      shots.replaceChildren(...rows.map((row) => cameraRow(row, point)));
    }
    function select(point) {
      for (const [p, button] of choices) button.setAttribute("aria-pressed", p === point);
      for (const pin of pins) pin.node.classList.toggle("selected", pin.point === point);
      if (!body.hidden) body.scrollTop = 0;
      cameras(point.views, point);
    }

    if (points.length) {
      const amount = el("h3", "", (local ? "Local fit points" : "Control points") + " · " + points.length);
      if (site.id === "S380") body.append(el("p","studySummary",
        "Pin 112 marks the likely later ridge out on the wharf. The scene places the 1878 mill closer to the bank."));
      body.append(amount, list, label, shots);
      if (local) list.classList.add("many");
      for (const [i, point] of points.entries()) {
        const number = point.local ? i + 1 : point.i;
        const choice = el("button", "pointChoice");
        choice.dataset.control = point.id;
        choice.title = point.feature + " · " + point.id;
        choice.append(el("b", "", number), el("span", "", point.feature),
          el("small", "", point.views.length + (point.views.length === 1 ? " view" : " views")));
        choice.onclick = () => select(point);
        list.append(choice);
        choices.push([point, choice]);
        const xyz = point.views[0]?.mark.xyz;
        if (!xyz) continue;
        const node = el("button", "buildingPin");
        node.append(el("span", "", number));
        if (point.local) node.classList.add("local");
        node.title = point.feature;
        node.setAttribute("aria-label", "Select " + point.feature);
        node.onclick = () => {
          switchPage(body);
          select(point);
          choice.scrollIntoView({ block: "nearest" });
        };
        pins.push({ node, xyz, point });
        markers.append(node);
      }
      select(points[0]);
      draw();
      // On direct links the camera is first updated in the next render.
      chooseSide = clickX == null;
    }

    // The photographs that face it, with its outline on each.
    function sightRow({ i, photo, outline, distance, guide, on, share }) {
      const button = el("button", "sightRow"), info = photo.letter + " · " + photo.title;
      button.dataset.camera = photo.letter;
      button.title = info;
      button.onclick = () => openPhoto(i, guide, site);
      const caption = el("span", "", photo.title), how = on ? "taken from here" : distance ? metres(distance) + " away" : "";
      caption.append(el("small", "", [dates(photo), how, !on && share < 0.4 && "mostly hidden", !outline && "outside the frame"].filter(Boolean).join("  ·  ")));
      button.append(sightThumb(photo, outline), el("strong", "", photo.letter), caption);
      const row = el("div", "studyCamera");
      row.append(button, ...original(photo));
      return row;
    }
    function sightGroup(title, rows) {
      const list = el("div", "cameraList"), more = rows.slice(FEW), parts = [el("h3", "", title + " · " + rows.length), list];
      list.append(...rows.slice(0, FEW).map(sightRow));
      if (more.length) {
        const all = el("button", "moreCameras", "Show " + more.length + " more");
        all.onclick = () => {
          all.remove();
          list.append(...more.map(sightRow));
          mark();
        };
        parts.push(all);
      }
      return parts;
    }
    // The first outline of a visit takes a moment, so the panel does not wait for them.
    let looked = false;
    async function look() {
      if (looked || !panel.contains(sights)) return;
      looked = true;
      // The walls of a building that is gone may still have to come.
      const sighted = await sightedBy(site);
      if (!panel.contains(sights)) return;
      // Only its own years count.
      const count = sighted.clear.length + sighted.hidden.length;
      if (count) seen.textContent += " · " + count;
      const groups = GROUPS.map(([key, title]) => [key, title, sighted[key]]).filter(([, , rows]) => rows.length);
      const own = groups.filter(([key]) => key === "clear" || key === "hidden"), others = groups.filter((g) => !own.includes(g));
      for (const [, title, rows] of own) sights.append(...sightGroup(title, rows));
      if (!own.length) sights.append(el("p", "noPoints", others.length ? "No photograph of its own years faces this building." : "No photograph of the scene faces this building."));
      if (others.length) {
        const box = el("details", "otherYears"), number = others.reduce((sum, [, , rows]) => sum + rows.length, 0);
        box.append(el("summary", "", number + (number === 1 ? " photograph" : " photographs") + " of other years"));
        // Nothing is made or loaded for them until somebody looks.
        const fill = () => { if (box.childElementCount === 1) for (const [, title, rows] of others) box.append(...sightGroup(title, rows)), mark(); };
        box.ontoggle = fill;
        if (!own.length) fill(), (box.open = true);
        sights.append(box);
      }
      if (groups.length) sights.append(el("p", "buildingNotes", "The outline is where the model puts the building. What is in clear view is worked out from the town of the day, without its trees, or was found on the print."));
      mark();
    }
    requestAnimationFrame(() => setTimeout(look));

    if (sites[site.id]) {
      const fit = el("a", "buildingFit", "Fit building to photographs →");
      fit.href = "fit.html?site=" + site.id;
      panel.append(fit);
    }
  }
  return { show, close, draw, follow, get site() { return site; } };
}
