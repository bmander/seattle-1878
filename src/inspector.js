import { Vector3 } from "three";
import { sites } from "./fitGeometry.js";
import { evidence } from "./buildings.js";

function el(tag, className, text = "") {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  return node;
}

export function buildingInspector(camera, openPhoto) {
  const panel = document.getElementById("building");
  const markers = document.getElementById("buildingPins");
  const main = panel.closest("main");
  let pins = [];
  const screen = new Vector3();
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    delete panel.dataset.site;
    main.classList.remove("hasBuilding");
    pins = [];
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
      node.style.left = (1 + p.x) * 50 + "%";
      node.style.top = (1 - p.y) * 50 + "%";
    }
  }

  function show(site, clickX) {
    close();
    if (!site) return;
    const { points, references } = evidence(site);
    panel.hidden = false;
    panel.dataset.site = site.id;
    panel.classList.toggle("onLeft", clickX > innerWidth * 0.6);
    main.classList.add("hasBuilding");
    const heading = el("div", "buildingTitle");
    const dismiss = el("button", "dismiss", "×");
    dismiss.setAttribute("aria-label", "Close building details");
    dismiss.onclick = close;
    const title = el("h2", "", site.name);
    title.id = "buildingName";
    heading.append(dismiss, el("small", "", site.district + "  ·  " + site.id), title);
    const body = el("div", "buildingBody");
    panel.append(heading, body);
    const list = el("div", "pointList");
    const shots = el("div", "cameraList");
    const label = el("h3", "");
    const choices = [];
    const local = points[0]?.local;

    function cameras(rows, point) {
      label.textContent = point ? "Observed in " + rows.length + (rows.length === 1 ? " photograph" : " photographs")
        : "Reference photographs";
      shots.replaceChildren();
      for (const { i, photo, mark, guide } of rows) {
        const button = el("button", "cameraRow");
        const image = el("img", "");
        image.alt = "";
        image.decoding = "async";
        image.src = "survey/thumb/" + photo.letter + ".jpg";
        const caption = el("span", "", photo.title);
        const letter = el("strong", "", photo.letter);
        const info = photo.letter + " · " + photo.title;
        button.title = mark ? info + " · " + mark.err.toFixed(1) + " px reprojection error" : info;
        button.setAttribute("aria-label", info + (point ? " · " + point.feature : ""));
        button.dataset.camera = photo.letter;
        button.append(image, letter, caption);
        button.onclick = () => openPhoto(i, mark?.id ?? guide);
        shots.append(button);
      }
    }
    function select(point) {
      for (const [p, button] of choices) button.setAttribute("aria-pressed", p === point);
      for (const pin of pins) pin.node.classList.toggle("selected", pin.point === point);
      body.scrollTop = 0;
      cameras(point.views, point);
    }

    if (points.length) {
      const count = el("h3", "", (local ? "Local fit points" : "Control points") + " · " + points.length);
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
          select(point);
          choice.scrollIntoView({ block: "nearest" });
        };
        pins.push({ node, xyz, point });
        markers.append(node);
      }
      select(points[0]);
      draw();
    } else {
      body.append(el("p", "noPoints", "No control points attached to this building."));
      if (references.length) {
        body.append(label, shots);
        cameras(references);
      }
    }
    if (points.length && references.length) {
      const more = el("div", "otherViews");
      more.append(el("h3", "", "Other references"));
      for (const { i, photo, guide } of references) {
        const b = el("button", "", photo.letter);
        b.title = photo.title;
        b.onclick = () => openPhoto(i, guide);
        more.append(b);
      }
      body.append(more);
    }
    if (site.notes) body.append(el("p", "buildingNotes", site.notes));
    if (sites[site.id]) {
      const fit = el("a", "buildingFit", "Fit building to photographs →");
      fit.href = "fit.html?site=" + site.id;
      panel.append(fit);
    }
  }
  return { show, close, draw };
}
