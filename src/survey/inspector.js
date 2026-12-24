import { Vector3 } from "three";
import { sites } from "./fitGeometry.js";
import { evidence, seenIn } from "./buildings.js";
import { el, researchPanel, sourceLink, dates } from "./researchPanel.js";
import { FIRST, LAST, lifeWords, span } from "../time.js";

// When it stood, in words. Each end is a button that takes the walk there.
// A record of the later town carries its dates itself.
const lifeOf = (site) => site.later?.why || site.later?.built ? site.later : site.life;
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
    box.append(/^https?:/.test(source) ? sourceLink(new URL(source).hostname.replace("www.", ""), source) : el("small", "", source));
  return box;
}

// So many of the photographs found by the model show at first.
const FEW = 12;

export function buildingInspector(camera, openPhoto, goTo) {
  const panel = document.getElementById("building");
  const markers = document.getElementById("buildingPins");
  const main = panel.closest("main");
  let pins = [];
  let chooseSide = false;
  const screen = new Vector3();
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    panel.classList.remove("reading");
    delete panel.dataset.site;
    main.classList.remove("hasBuilding");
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

  function show(site, clickX) {
    close();
    if (!site) return;
    const known = evidence(site), { points, references } = known, seen = seenIn(site, known);
    panel.hidden = false;
    panel.dataset.site = site.id;
    panel.classList.toggle("onLeft", clickX > innerWidth * 0.5);
    main.classList.add("hasBuilding");
    const heading = el("div", "buildingTitle");
    const dismiss = el("button", "dismiss", "×");
    dismiss.setAttribute("aria-label", "Close building details");
    dismiss.onclick = close;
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
    if (life) heading.append(years(life, goTo));
    const body = el("div", "buildingBody");
    body.id = "siteCameras";
    body.tabIndex = 0;
    const research = researchPanel(site, points, references, (i, id) => openPhoto(i, id, site));
    if (life) research.append(reasons(life));
    const tabs = el("div", "buildingTabs");
    const read = el("button", "", "Research");
    const survey = el("button", "", points.length ? "Points & photos" : "Reference photos" + (references.length + seen.length ? " · " + (references.length + seen.length) : ""));
    read.setAttribute("aria-controls",research.id);
    survey.setAttribute("aria-controls",body.id);
    function switchPage(measurements) {
      research.hidden = measurements;
      body.hidden = !measurements;
      survey.setAttribute("aria-pressed",measurements);
      read.setAttribute("aria-pressed",!measurements);
    }
    read.onclick = () => switchPage(false);
    survey.onclick = () => switchPage(true);
    tabs.append(read,survey);
    panel.append(heading,tabs,research,body);
    switchPage(false);
    const list = el("div", "pointList");
    const shots = el("div", "cameraList");
    const label = el("h3", "");
    const choices = [];
    const local = points[0]?.local;

    function cameraRow({ i, photo, mark, guide, on, share }, point) {
      const button = el("button", "cameraRow");
      const image = el("img", "");
      image.alt = "";
      image.decoding = "async";
      image.loading = "lazy";
      image.src = "survey/thumb/" + photo.letter + ".jpg";
      const caption = el("span", "", photo.title);
      const letter = el("strong", "", photo.letter);
      const info = photo.letter + " · " + photo.title;
      button.title = mark ? info + " · " + mark.err.toFixed(1) + " px reprojection error" : info;
      button.setAttribute("aria-label", info + (point ? " · " + point.feature : ""));
      button.dataset.camera = photo.letter;
      button.append(image, letter, caption);
      button.onclick = () => openPhoto(i, mark?.id ?? guide, site);
      const how = on ? "  ·  taken from here" : share < 0.4 ? "  ·  mostly hidden" : "";
      caption.append(el("small","",dates(photo) + how));
      const row = el("div","studyCamera");
      row.append(button);
      if (photo.source) {
        const link = sourceLink("↗",photo.source);
        link.title = "Original source · " + info;
        link.setAttribute("aria-label",link.title);
        row.append(link);
      }
      return row;
    }
    function cameras(rows, point) {
      label.textContent = point ? "Observed in " + rows.length + (rows.length === 1 ? " photograph" : " photographs")
        : "Reference photographs";
      shots.replaceChildren(...rows.map((row) => cameraRow(row, point)));
    }
    function select(point) {
      for (const [p, button] of choices) button.setAttribute("aria-pressed", p === point);
      for (const pin of pins) pin.node.classList.toggle("selected", pin.point === point);
      if (!body.hidden) body.scrollTop = 0;
      cameras(point.views, point);
    }

    if (points.length) {
      const count = el("h3", "", (local ? "Local fit points" : "Control points") + " · " + points.length);
      if (site.id === "S380") body.append(el("p","studySummary",
        "Pin 112 marks the likely later ridge out on the wharf. The walk places the 1878 mill closer to the bank."));
      body.append(count, list, label, shots);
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
          switchPage(true);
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
    } else {
      if (references.length) {
        body.append(label, shots);
        cameras(references);
      } else if (!seen.length) body.append(el("p", "noPoints", "No photograph of the walk is known to show this building."));
    }
    if (points.length && references.length) {
      const more = el("div", "otherViews");
      more.append(el("h3", "", "Other references"));
      for (const { i, photo, guide } of references) {
        const b = el("button", "", photo.letter);
        b.title = photo.title;
        b.onclick = () => openPhoto(i, guide, site);
        more.append(b);
      }
      body.append(more);
    }

    // The photographs that nobody listed, the best view first.
    if (seen.length) {
      const list = el("div", "cameraList"), more = seen.slice(FEW);
      list.append(...seen.slice(0, FEW).map((row) => cameraRow(row)));
      body.append(el("h3", "", (points.length || references.length ? "Also in view of " : "In view of ") + seen.length + (seen.length === 1 ? " photograph" : " photographs")), list,
        el("p", "buildingNotes", "Worked out from the cameras and the model at the date of each photograph, the best view first. Trees are not counted, and a camera or a building can be a little off."));
      if (more.length) {
        const all = el("button", "moreCameras", "Show " + more.length + " more");
        all.onclick = () => {
          all.remove();
          list.append(...more.map((row) => cameraRow(row)));
        };
        list.after(all);
      }
    }

    if (sites[site.id]) {
      const fit = el("a", "buildingFit", "Fit building to photographs →");
      fit.href = "fit.html?site=" + site.id;
      panel.append(fit);
    }
  }
  return { show, close, draw };
}
