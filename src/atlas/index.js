// The map: one search box, photographs in groups, and the rest under Layers. It keeps the
// date of the walk, and whatever one picks says what it is and takes one there.
import corners from "../../public/survey/corners.json" with { type: "json" };
import { during } from "../approach.js";
import { boxOf, stands } from "../footprints.js";
import { make } from "../machinery/hands.js";
import { findPlace, landmarks, placeNames } from "../places.js";
import { evidence as found } from "../survey/buildings.js";
import { lifeOf, sightThumb } from "../survey/inspector.js";
import { heading } from "../survey/photoGeometry.js";
import { dates, researchPanel } from "../survey/researchPanel.js";
import { credits, editions } from "../survey/sanborn.js";
import { listed } from "../survey/sightedBy.js";
import { sightingsOf } from "../survey/sightings.js";
import { SUMMER as FIRST, LAST, WALK, lifeWords } from "../time.js";
import { loadGround } from "./sheets.js";
import { evidence, townPainter } from "./town.js";
import { MapView } from "./view.js";

const $ = (id) => document.getElementById(id);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
function h(tag, more = {}, ...inside) {
  const node = make(tag, more, ...inside.flat().filter(Boolean));
  for (const [k, v] of Object.entries(more)) if (k.startsWith("aria-")) node.setAttribute(k, v);
  return node;
}
const plain = (text) => text.toLowerCase().replaceAll("&", "and").replaceAll("’", "'");
// The town from Denny Hill to the end of the peninsula.
const TOWN = [-560, -930, 120, 620];

// `town()` gives the footprints and `plan()` the streets and wharves after 1878, null until they
// are there. `site(id)` gives a building as the inspector knows it, `corner(at, year)` the words
// for a place. The rest takes one there: photo(i, mark, site), stand(place, year), visit(key, year),
// go(site, year), step(at, yaw, year) and date(year), which hears of a new date when the map closes.
export function townMap({ city, photos, town, plan, site: siteOf, corner, photo, stand, visit, go, step, date }) {
  const dialog = $("atlas"), panel = $("mapFound"), seek = $("seek"), hits = $("seekHits"), tip = $("mapTip"), layers = $("mapLayers"), slider = $("mapYear");
  let ground = null, painter, keys, began, ending = null;
  // What to show and what is chosen, for the painter.
  const show = { photos: true, names: true, evidence: false, rights: false, paper: null, year: WALK, pool: photos, site: null, lit: null, bright: null, spot: null, here: null, ray: null };
  const view = new MapView($("plan"), { paint: (g, v, now) => painter.paint(g, v, now), hover, pick });
  renew();
  loadGround().then((g) => { ground = g; view.draw(); }, (error) => console.error(error));

  function renew() {
    painter = townPainter({ city, town, plan: plan(), ground: () => ground, show });
    keys = null;
  }
  const wide = () => dialog.clientWidth > 820;
  // What the panel and the controls cover.
  const margins = () => {
    const open = !panel.hidden;
    return wide() ? [40, 90, open ? panel.offsetWidth + 40 : 40, 90] : [24, 80, 24, open ? panel.offsetHeight + 24 : 150];
  };
  const bring = ([x, y]) => view.fly(view.frame([x, y, x, y], margins(), Math.max(view.scale, 1.1)));
  function year(value) {
    show.year = value;
    slider.value = value;
    $("mapDate").textContent = Math.floor(value + 1e-6);
    view.draw();
  }

  // ---- the panel
  function clear() {
    Object.assign(show, { site: null, spot: null, ray: null, bright: null, pool: photos });
  }
  function open(name, ...inside) {
    const title = h("h2", { id: "foundName", tabIndex: -1 }, name), x = h("button", { className: "x", onclick: close, "aria-label": "Close" }, "×");
    panel.replaceChildren(x, title, ...inside.flat().filter(Boolean));
    panel.hidden = false;
    dialog.classList.add("has");
    panel.scrollTop = 0;
    if (!dialog.contains(document.activeElement)) title.focus({ preventScroll: true });
    view.draw();
  }
  function close() {
    clear();
    panel.hidden = true;
    panel.replaceChildren();
    dialog.classList.remove("has");
    view.draw();
  }
  const row = (...buttons) => h("div", { className: "deeds" }, buttons);
  const button = (text, onclick, main) => h("button", { className: main ? "main" : "", onclick }, text);
  // Leave the map with something to do in the walk. It hears of the date if that has changed.
  function leave(act) {
    ending = act;
    dialog.close();
  }
  function shot(q, box, onclick) {
    const node = h("button", { className: "shot", onclick }, sightThumb(q, box && { box, lines: [] }), h("b", {}, dates(q)), h("small", {}, q.title));
    node.onpointerenter = node.onfocus = () => { show.bright = q; view.draw(); };
    return node;
  }
  function building(id, from) {
    const place = town().byId(id), site = siteOf(id);
    if (!place || !site) return;
    clear();
    if (!stands(place, show.year)) year(during(place, show.year));
    show.site = id;
    const life = lifeOf(site), words = life ? Object.values(lifeWords(life)).filter(Boolean).join(". ") : "";
    const boxes = new Map(sightingsOf(id).map((s) => [s.i, s.box])), all = [...listed(site).keys()].sort((a, b) => photos[a].when.best - photos[b].when.best);
    if (all.length) show.pool = all.map((i) => photos[i]);
    const { points, references } = found(site), more = all.slice(6), thumb = (i) => shot(photos[i], boxes.get(i), () => leave(() => photo(i, null, site)));
    const shots = h("div", { className: "shots" }, all.slice(0, 6).map(thumb));
    const rest = more.length > 0 && button(`Show ${more.length} more`, () => {
      rest.remove();
      shots.append(...more.map(thumb));
    });
    const read = researchPanel(site, points, references, (i, mark) => leave(() => photo(i, mark, site)));
    read.removeAttribute("id");
    open(site.name, words && h("p", { className: "life" }, words + "."), row(button("Go to this building", () => { const then = show.year; leave(() => go(site, then)); }, true)),
      all.length > 0 && [h("h3", {}, all.length === 1 ? "Clearly seen in one photograph" : `Clearly seen in ${all.length} photographs`), shots, rest], read);
    if (!from) return bring(place.at);
    // Come from a photograph: the camera, the building and the line between them.
    show.bright = from;
    const [x, y] = from.cam, [a, b] = place.at;
    view.jump(view.frame([Math.min(x, a) - 25, Math.min(y, b) - 25, Math.max(x, a) + 25, Math.max(y, b) + 25], margins()));
    show.ray = { from: [x, y], to: [a, b], began: calm.matches ? -Infinity : performance.now() };
    view.draw();
  }
  function print(q) {
    const i = photos.indexOf(q), enter = () => leave(() => photo(i, null, null)), image = h("img", { src: `survey/thumb/${q.letter}.jpg`, alt: "" });
    clear();
    show.bright = q;
    image.onload = () => { image.onload = null; image.src = `survey/${q.j}.jpg`; };
    open(q.title, h("p", { className: "life" }, `${dates(q)}. ${corner(q.cam, q.when.best)}.`), h("button", { className: "big", onclick: enter, "aria-label": "Open the photograph" }, image),
      row(button("Open the photograph", enter, true), button("Stand here", () => leave(() => step(q.cam, heading(q), q.when.best)))), h("p", {}, q.notes));
  }
  function several(all) {
    clear();
    const box = boxOf(all.map((q) => q.cam));
    open(`${all.length} photographs`, h("p", { className: "life" }, "Taken close together."),
      Math.max(box[2] - box[0], box[3] - box[1]) > 6 && row(button("Come closer", () => { const to = view.frame(box, [110, 130, margins()[2] + 60, margins()[3] + 60], 5.5); view.fly({ ...to, scale: Math.max(to.scale, view.scale * 1.4) }); })),
      h("div", { className: "shots" }, [...all].sort((a, b) => a.when.best - b.when.best).map((q) => shot(q, null, () => print(q)))));
  }
  function spot(at, name, act) {
    clear();
    show.spot = at;
    open(name, row(button("Go here", () => leave(act), true)));
  }

  // ---- pointing at the map
  function hover(p) {
    const hit = p && painter.find(view, p), one = hit?.photos?.length === 1 && hit.photos[0], id = hit?.row?.id ?? null;
    const text = one ? `${one.title}, ${dates(one)}` : hit?.photos ? `${hit.photos.length} photographs` : hit?.row?.name ?? "";
    tip.hidden = !text;
    view.canvas.classList.toggle("over", !!text);
    if (text) {
      tip.textContent = text;
      const half = tip.offsetWidth / 2 + 8;
      tip.style.left = Math.max(half, Math.min(view.wide - half, p[0])) + "px";
      tip.style.top = Math.max(44, p[1] - 14) + "px";
    }
    if (show.lit !== id) (show.lit = id), view.draw();
  }
  function pick(p, touch) {
    hits.hidden = true;
    hover(null);
    const hit = painter.find(view, p, touch ? 10 : 0);
    if (hit.photos) return hit.photos.length === 1 ? print(hit.photos[0]) : several(hit.photos);
    if (hit.row) return building(hit.row.id);
    if (!painter.onDeck(hit.at) && (!ground || ground.water(...hit.at))) return close();
    spot(hit.at, corner(hit.at, show.year), () => step(hit.at, null, show.year));
  }

  // ---- the search box
  const places = placeNames.map(([key, name]) => ({ name, kind: "Place", at: findPlace(key, city).at, act: (year) => visit(key, year) }));
  const stops = landmarks.map((place, i) => ({ name: place.name, kind: "On foot, stop " + (i + 1), at: place.at, act: (year) => stand(place, year) }));
  const starts = (place) => ({ name: place.name, kind: place.kind, run() { spot(place.at, place.name, place.act); bring(place.at); } });
  function matches(q) {
    const has = (text) => plain(text).includes(q);
    keys ??= town().rows.map(({ id, name, named }) => ({ id, name, plain: plain(name), code: plain(id), named }));
    const houses = keys.filter((r) => (r.named && r.plain.includes(q)) || r.code === q)
      .map((r) => ({ ...r, first: r.plain.startsWith(q), seen: sightingsOf(r.id).length }))
      .sort((a, b) => b.first - a.first || b.seen - a.seen || a.name.localeCompare(b.name));
    return [
      ...houses.slice(0, 14).map((r) => ({ name: r.name, kind: "Building", run: () => building(r.id) })),
      ...[...stops, ...places].filter((p) => has(p.name)).slice(0, 8).map(starts),
      ...corners.filter((c) => has(c.name)).slice(0, 6).map((c) => starts({ name: c.name.replace("&", "and"), kind: "Corner", at: c.at, act: () => step(c.at, null, show.year) })),
      ...photos.filter((q) => has(q.title)).slice(0, 5).map((q) => ({ name: q.title, kind: "Photograph", run() { print(q); bring(q.cam); } })),
    ];
  }
  function list() {
    const q = plain(seek.value.trim()), rows = q.length < 2 ? null : matches(q);
    const line = (r) => h("button", { onclick() { hits.hidden = true; seek.value = ""; seek.blur(); r.run(); } }, r.name, h("small", {}, r.kind));
    hits.replaceChildren(...(rows ? rows.length ? rows.map(line) : [h("p", {}, "Nothing of that name on the map.")]
      : [h("p", {}, "Good places to start"), ...stops.map(starts).map(line), h("p", {}, "All over town"), ...places.map(starts).map(line)]));
    hits.scrollTop = 0;
    hits.hidden = false;
  }
  seek.onfocus = seek.oninput = list;
  seek.onkeydown = (e) => {
    if (e.key === "Enter") hits.querySelector("button")?.click();
    if (e.key === "ArrowDown") hits.querySelector("button")?.focus(), e.preventDefault();
  };
  hits.onkeydown = (e) => {
    const to = { ArrowDown: "nextElementSibling", ArrowUp: "previousElementSibling" }[e.key];
    if (!to) return;
    e.preventDefault();
    let next = document.activeElement[to];
    while (next && next.tagName !== "BUTTON") next = next[to];
    (next ?? (e.key === "ArrowUp" ? seek : document.activeElement)).focus();
  };

  // ---- layers
  function toggle(on) {
    layers.hidden = !on;
    $("layersButton").setAttribute("aria-expanded", on);
  }
  $("layersButton").onclick = () => toggle(layers.hidden);
  for (const [id, key] of [["showPhotos", "photos"], ["showNames", "names"], ["showRights", "rights"], ["showEvidence", "evidence"]])
    $(id).onchange = () => { show[key] = $(id).checked; $("evidenceKey").hidden = !show.evidence; view.draw(); };
  $("evidenceKey").prepend(...Object.values(evidence).map(([color, words]) => { const i = h("i"); i.style.background = color; return h("span", {}, i, words); }));
  $("papers").append(...[null, ...editions].map((edition) => {
    const input = h("input", { type: "radio", name: "paper", id: "paper" + (edition ?? "None"), checked: !edition });
    input.onchange = () => { show.paper = edition; $("mapCredits").hidden = !edition; view.draw(); };
    return h("label", {}, input, edition ? "Sanborn " + edition : "None");
  }));
  $("mapCredits").replaceChildren(h("a", { href: credits.url, target: "_blank", rel: "noopener" }, credits.text));

  // ---- the date and the view
  slider.min = FIRST;
  slider.max = LAST;
  slider.oninput = () => {
    year(+slider.value);
    const chosen = show.site && town().byId(show.site);
    if (chosen && !stands(chosen, show.year)) close();
  };
  const whole = () => view.frame(TOWN, margins());
  $("mapHere").onclick = () => bring([show.here.x, show.here.y]);
  $("mapWhole").onclick = () => view.fly(whole());
  $("mapIn").onclick = () => view.fly({ scale: view.scale * 1.6 });
  $("mapOut").onclick = () => view.fly({ scale: view.scale / 1.6 });
  $("mapClose").onclick = () => dialog.close();
  dialog.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#seekBox")) hits.hidden = true;
    if (!e.target.closest("#mapCorner")) toggle(false);
  });
  // The arrow keys move the map, + and − zoom it.
  dialog.addEventListener("keydown", (e) => {
    if (e.target.closest("input, button, a, summary, #mapFound") || e.ctrlKey || e.metaKey || e.altKey) return;
    const [x, y] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key] ?? [0, 0], step = 120 / view.scale;
    if (x || y) view.fly({ x: view.x + x * step, y: view.y + y * step });
    else if (e.key === "+" || e.key === "=") $("mapIn").click();
    else if (e.key === "-") $("mapOut").click();
    else return;
    e.preventDefault();
  });
  // Escape puts away one thing after another before it closes the map.
  dialog.addEventListener("cancel", (e) => {
    if (hits.hidden && layers.hidden && panel.hidden) return;
    e.preventDefault();
    if (!hits.hidden) (hits.hidden = true), seek.blur();
    else if (!layers.hidden) toggle(false);
    else close();
  });
  dialog.addEventListener("close", () => {
    const act = ending, year = show.year === began ? null : show.year;
    ending = null;
    tip.hidden = hits.hidden = true;
    toggle(false);
    view.stop();
    // Two pictures as large as the window would stay in memory.
    view.canvas.width = 0;
    painter.rest();
    if (year) date(year);
    act?.(year);
  });

  return {
    // `here` is where one stands, `site` the id of a building to show, and `from` the photograph it was seen in.
    open({ here, year: now, site, from }) {
      const first = !show.here;
      if (!dialog.open) dialog.showModal();
      view.measure();
      close();
      show.here = here;
      year(now);
      if (first) {
        view.jump(whole());
        const [x, y] = view.px([here.x, here.y]);
        if (x < 0 || y < 0 || x > view.wide || y > view.high) view.jump({ x: here.x, y: here.y, scale: 0.6 });
      }
      if (site) building(site, from);
      // A date that only the building asked for is not taken along.
      began = show.year;
      view.canvas.focus({ preventScroll: true });
    },
    // A link to a building of the later town, which was not there when the map opened.
    find(id) {
      if (!dialog.open || show.site || !panel.hidden) return;
      building(id);
      if (show.site) began = show.year;
    },
    // The later town has arrived.
    grown() {
      renew();
      view.draw();
    },
  };
}
