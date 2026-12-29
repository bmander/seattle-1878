// The quality of the model, in the dialog about the walk: for a year a map of its fit, one of its
// detail and one of every building by both, with the control points, and where work would help the
// most. All of it comes from the build, see bake.mjs.
import { places, waters } from "../atlas/names.js";
import { loadGround, SEA } from "../atlas/sheets.js";
import { MapView } from "../atlas/view.js";
import { h } from "../dom.js";
import { loadHouses, loadPrecision, quality } from "./load.js";
import { stands } from "../footprints.js";
import { BANDS, CLASSES, EXACT, MANY, NONE, PARTS, bandOf, colorOf, manyBand, manyOf, metresOf, words } from "./scale.js";

const TOWN = [[-620, 1500], [300, 1700], [2000, 500], [1500, -1900], [-900, -1500]];
const REGION = [[-7300, 300], [-1500, 7600], [6500, 6500], [6500, -3500], [-1500, -5000]];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const plain = (n) => n.toLocaleString("en");
const whole = (year) => String(Math.floor(year));

// The three maps, as [name, what it shows].
const VIEWS = {
  both: ["Both", "Every building by both questions at once: is it where it should be, and does it look like itself? The goal is a town in white."],
  fit: ["Fit", "How far off the scene may be, in metres, by what each building, street and hill rests on."],
  detail: ["Detail", "How many things in each square of 100 m were made for that place: parts of a model, what a record says of a house, a tree or a fence that a photograph shows. What a rule adds does not count."],
};

// `go(at, year)` takes one to a place, `before(id, year)` to a building, and
// `photo(letter)` opens a photograph.
export async function precisionPanel(root, { go, before, photo }) {
  const [data, ground, every] = await Promise.all([loadPrecision(), loadGround(), loadHouses()]);
  const { cell, x, y, wide, high, years, planes, summary, points, ties, work } = data;
  const solved = points.filter((p) => p.error !== null), single = points.filter((p) => p.error === null);
  const images = new Map();
  let year = 0, chosen = null, over = null, shown = "both";

  const colors = {
    fit: Array.from({ length: NONE }, (_, byte) => rgb(colorOf(metresOf(byte)))),
    detail: Array.from({ length: NONE }, (_, byte) => rgb(MANY[manyBand(manyOf(byte))][1])),
  };
  // The squares of a year, one pixel for each.
  function image(i) {
    const key = shown + i;
    if (images.has(key)) return images.get(key);
    const canvas = h("canvas", { width: wide, height: high }), g = canvas.getContext("2d"), picture = g.createImageData(wide, high), values = shown === "fit" ? planes[i].error : planes[i].detail;
    for (let k = 0; k < values.length; k++) {
      if (values[k] === NONE) continue;
      // The first row of the picture is the last of the plane.
      const to = 4 * ((high - 1 - Math.floor(k / wide)) * wide + (k % wide));
      picture.data.set(colors[shown][values[k]], to);
      picture.data[to + 3] = 255;
    }
    g.putImageData(picture, 0, 0);
    images.set(key, canvas);
    return canvas;
  }
  const squareAt = ([a, b]) => {
    const i = Math.floor((a - x) / cell), j = Math.floor((b - y) / cell);
    return i < 0 || j < 0 || i >= wide || j >= high ? null : { k: j * wide + i, at: [x + (i + 0.5) * cell, y + (j + 0.5) * cell] };
  };

  const canvas = h("canvas", { role: "img", "aria-label": "Map of the quality of the model. The figures below it say the same in words." });
  const slider = h("input", { type: "range", min: 0, max: years.length - 1, step: 1, "aria-label": "Year of the map", oninput: () => turn(+slider.value) });
  const label = h("output"), line = h("p", { className: "line" }), read = h("p", { className: "read", role: "status" });
  const marks = h("input", { type: "checkbox", onchange: () => view.draw() });
  const button = (text, name, onclick) => h("button", { type: "button", title: name, "aria-label": name, onclick }, text);
  const zoom = (by) => { view.stop(); view.scale = view.within(view.scale * by); view.draw(); };
  const tools = h("div", { className: "tools" }, button("+", "Closer", () => zoom(1.6)), button("−", "Farther", () => zoom(1 / 1.6)), button("Region", "Show the whole region", () => view.fly(frame(REGION))), button("Town", "Show the town", () => view.fly(frame(TOWN))));
  const box = h("div", { className: "plan" }, canvas, tools);
  // The wheel scrolls the page about the walk, and zooms the map with Ctrl or a pinch of the pad.
  box.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true });

  const legend = h("ul"), about = h("p", { className: "about" });
  const tabs = h("div", { className: "views", role: "group", "aria-label": "Map of" }, Object.entries(VIEWS).map(([key, [name]]) => h("button", { type: "button", "data-view": key, onclick: () => look(key) }, name)));
  function look(key) {
    shown = key;
    chosen = null;
    // The network says how good the fit is, and its colors are those of the fit.
    control.hidden = key !== "fit";
    for (const b of tabs.children) b.setAttribute("aria-pressed", b.dataset.view === key);
    about.textContent = VIEWS[key][1];
    turn(year);
  }
  // The four classes with how many buildings of the year are in each, the goal first.
  function explain() {
    legend.className = "bands " + shown;
    const item = (color, ...text) => h("li", {}, h("i", { style: "background:" + color }), text);
    legend.replaceChildren(...(shown === "both" ? CLASSES.map(([color, text], i) => item(color, text, h("b", {}, plain(summary.years[year].classes[i])))).reverse()
      : (shown === "fit" ? BANDS : MANY).map(([, color, text]) => item(color, text))));
  }
  const errors = solved.map((p) => p.error).sort((a, b) => a - b);
  const jobs = (name, why, items) => h("div", {}, h("h4", {}, name), h("p", {}, why), h("ol", {}, items));
  const control = h("div", {}, h("label", { className: "marks" }, marks, " Control points"),
    h("p", { className: "small" }, `${plain(solved.length)} features are solved from two photographs or more, half of them to ${words(errors[errors.length >> 1])} or better. They are the filled dots. The rings are ${plain(single.length)} marks still seen from one side only, and the small squares are corners that tie the old views to the ground.`));
  root.replaceChildren(
    tabs, about,
    h("div", { className: "when" }, label, slider), box, legend, read, line,
    control,
    h("div", { className: "jobs" },
      jobs("Photographs to work from", "They could tell the most of what is stock or uncertain.", work.photos.slice(0, 5).map((p) => h("li", {}, h("button", { type: "button", className: "link", onclick: () => photo(p.letter) }, p.name), h("small", {}, `${p.buildings} buildings to work on, ${p.plain} of them stock`)))),
      jobs("Parts of town to work on", "The most buildings with the most to gain.", work.areas.slice(0, 5).map((a) => h("li", {}, h("button", { type: "button", className: "link", onclick: () => go(a.at, years.at(-1)) }, a.name), h("small", {}, `${plain(a.buildings)} buildings, ${plain(a.own)} with a look of ${a.own === 1 ? "its" : "their"} own`))))),
    h("p", { className: "small" }, h("a", { href: "https://github.com/bmander/seattle-1878/blob/main/docs/precision.md", target: "_blank", rel: "noopener" }, "How it is worked out"), " · ", h("a", { href: "survey/control-points.geojson", download: "control-points.geojson" }, "Control points as GeoJSON"), " · ", h("a", { href: "photographs.html?by=precision" }, "Photographs by precision"), " · Worked out in each build, not scored by hand."),
  );

  // What the chosen square or point is.
  function tell() {
    if (!chosen) return read.replaceChildren(shown === "both" ? "Choose a building to see what is known of it." : "Choose a place on the map to see what is known of it.");
    if (chosen.house) {
      const { house } = chosen;
      return read.replaceChildren(h("b", {}, house.name), ` · right to about ${words(house.metres)} · ${house.detail} ${house.detail === 1 ? "detail" : "details"} of its own, where a hand-made model of its size has ${house.usual}. `, h("button", { type: "button", className: "link", onclick: () => before(house, years[year]) }, "Go there"));
    }
    if (chosen.point) return read.replaceChildren(h("b", {}, chosen.point.name), ". ", chosen.point.ids ? quality(chosen.point) : `It misses by ${words(chosen.point.error)} when the other corners place it.`);
    const { k, at } = chosen, { error, weakest, count, detail, own } = planes[year];
    const there = () => h("button", { type: "button", className: "link", onclick: () => go(at, years[year]) }, "Go there");
    if (shown === "detail" && detail[k] !== NONE) {
      const n = Math.round(manyOf(detail[k])), all = count[k];
      return read.replaceChildren(h("b", {}, n ? `About ${plain(+n.toPrecision(2))} ${n === 1 ? "thing" : "things"} made for this place` : "Nothing made for this place"), all ? ` · ${own[k] || "none"} of ${all} ${all === 1 ? "building" : "buildings"} with a look of ${all === 1 || own[k] === 1 ? "its" : "their"} own. ` : " · no buildings. ", there());
    }
    if (error[k] === NONE) return read.replaceChildren("Water.");
    const n = count[k], [name, about] = PARTS[weakest[k]];
    read.replaceChildren(h("b", {}, `Right to about ${words(metresOf(error[k]))}`), n ? ` · ${n} ${n === 1 ? "building" : "buildings"}` : " · no buildings",
      ` · least known: ${name === "ground" || name === "street" || n ? about : PARTS.find(([part]) => part === "ground")[1]}. `, there());
  }
  function turn(i) {
    year = i;
    slider.value = i;
    const { buildings, error, own, classes } = summary.years[i];
    label.textContent = whole(years[i]);
    slider.setAttribute("aria-valuetext", whole(years[i]));
    line.textContent = `In ${whole(years[i])}, ` + {
      both: `${plain(classes[3])} of the ${plain(buildings)} buildings are right to ${EXACT}\u00a0m and look like themselves.`,
      fit: `half of the ${plain(buildings)} buildings are right to ${words(error)} or better.`,
      detail: `${plain(own)} of the ${plain(buildings)} buildings have a look of their own. The others are stock, or little more.`,
    }[shown];
    explain();
    tell();
    view.draw();
  }

  const nearest = (p) => {
    if (!marks.checked || shown !== "fit") return null;
    let best = null, gap = 10;
    for (const q of [...points, ...ties]) {
      // A tie is only meant if no point lies close.
      if (best?.ids && !q.ids) break; const [a, b] = view.px(q.at), far = Math.hypot(a - p[0], b - p[1]); if (far < gap) (best = q), (gap = far); }
    return best;
  };
  const name = (g, text, a, b) => { g.strokeText(text, a, b); g.fillText(text, a, b); };
  function paint(g) {
    g.fillStyle = SEA;
    g.fillRect(0, 0, view.wide, view.high);
    ground.draw(g, view);
    const base = g.getTransform(), [o, p, q] = [[x, y + high * cell], [x + wide * cell, y + high * cell], [x, y]].map((at) => view.px(at));
    if (shown === "both") houses(g);
    else {
      g.save();
      g.imageSmoothingEnabled = false;
      g.setTransform(base);
      g.transform((p[0] - o[0]) / wide, (p[1] - o[1]) / wide, (q[0] - o[0]) / high, (q[1] - o[1]) / high, o[0], o[1]);
      g.drawImage(image(year), 0, 0);
      g.restore();
      g.setTransform(base);
    }
    if (chosen?.at) outline(g, chosen.at, "#fff", 2);
    if (shown !== "both" && over?.at && over.k !== chosen?.k) outline(g, over.at, "#ffffffb0", 1);
    g.font = "12px ui, sans-serif";
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = 3;
    for (const place of [...places, ...waters]) {
      // The name of the town would lie on its middle.
      if (place.name === "Seattle" && view.scale > 0.06) continue;
      if (view.scale < place.least || view.scale >= place.most || place.from > years[year]) continue;
      const [a, b] = view.px(place.at);
      g.strokeStyle = "#0b131dd0";
      g.fillStyle = "#f7f1e5";
      name(g, place.name, a, b);
    }
    if (marks.checked && shown === "fit") network(g);
  }
  // The buildings of the year, as boxes from near and as dots from afar, all of one
  // size at least, on a darker ground.
  function houses(g) {
    const [west, south, east, north] = view.box(), near = view.scale > 0.35, lone = chosen?.house;
    g.fillStyle = "#0b131da8";
    g.fillRect(0, 0, view.wide, view.high);
    for (const one of every) {
      const [x, y] = one.at;
      if (!stands(one, years[year]) || x < west - 40 || x > east + 40 || y < south - 40 || y > north + 40) continue;
      g.fillStyle = CLASSES[one.kind][0];
      if (near) {
        g.beginPath();
        for (const p of one.shape) g.lineTo(...view.px(p));
        g.fill();
      } else {
        const [a, b] = view.px(one.at), r = Math.max(0.9, 0.35 * view.scale * Math.min(one.wide, one.deep));
        g.fillRect(a - r, b - r, 2 * r, 2 * r);
      }
    }
    if (!lone || !stands(lone, years[year])) return;
    g.beginPath();
    g.arc(...view.px(lone.at), Math.max(8, 0.7 * Math.hypot(lone.wide, lone.deep) * view.scale), 0, 7);
    for (const [color, width] of [["#0b131d", 4], ["#fff", 2]]) (g.strokeStyle = color), (g.lineWidth = width), g.stroke();
  }
  // The building closest to a place on the canvas.
  function houseAt(p) {
    let best = null, gap = 12;
    for (const one of every) {
      if (!stands(one, years[year])) continue;
      const [a, b] = view.px(one.at), far = Math.max(0, Math.hypot(a - p[0], b - p[1]) - 0.4 * view.scale * Math.min(one.wide, one.deep));
      // Of two as close the later one, which lies on top.
      if (far <= gap) (best = one), (gap = far);
    }
    return best;
  }
  function outline(g, [a, b], color, width) {
    const r = cell / 2;
    g.beginPath();
    for (const at of [[a - r, b - r], [a + r, b - r], [a + r, b + r], [a - r, b + r]]) g.lineTo(...view.px(at));
    g.closePath();
    g.strokeStyle = "#0b131d";
    g.lineWidth = width + 2;
    g.stroke();
    g.strokeStyle = color;
    g.lineWidth = width;
    g.stroke();
  }
  function network(g) {
    const inView = ([a, b]) => a > -8 && b > -8 && a < view.wide + 8 && b < view.high + 8;
    // The solved ones last, so that they lie on top.
    for (const p of [...ties, ...single, ...solved]) {
      const at = view.px(p.at);
      if (!inView(at)) continue;
      const r = p === chosen?.point ? 7 : p.ids ? 4 : 2.5;
      g.beginPath();
      if (p.ids) g.arc(...at, r, 0, 7);
      else g.rect(at[0] - r, at[1] - r, 2 * r, 2 * r);
      g.lineWidth = p.error === null ? 3.5 : p.ids ? 2 : 1;
      g.strokeStyle = "#0b131d";
      g.stroke();
      if (p.error === null) (g.lineWidth = 1.5), (g.strokeStyle = "#f7f1e5"), g.stroke();
      else (g.fillStyle = BANDS[bandOf(p.error)][1]), g.fill();
    }
  }
  const view = new MapView(canvas, {
    paint,
    hover(p) {
      const next = p && squareAt(view.world(p)), point = p && nearest(p);
      canvas.title = point ? point.name : shown === "both" ? (p && houseAt(p)?.name) || "" : shown === "detail" ? next && planes[year].detail[next.k] !== NONE ? `About ${plain(Math.round(manyOf(planes[year].detail[next.k])))} things made for this place` : "" : next && planes[year].error[next.k] !== NONE ? `Right to about ${words(metresOf(planes[year].error[next.k]))}` : "";
      if (next?.k === over?.k) return;
      over = next;
      view.draw();
    },
    pick(p) {
      const point = nearest(p);
      const house = !point && shown === "both" ? houseAt(p) : null;
      chosen = point ? { point } : shown === "both" ? house && { house } : squareAt(view.world(p));
      tell();
      view.draw();
    },
  });
  const frame = (places) => view.frame(places, [10, 10, 10, 10]);
  let framed = false;
  look("both");
  return {
    // The year of the walk, or the nearest that the map has.
    show(now) {
      turn(years.reduce((best, v, i) => (Math.abs(v - now) < Math.abs(years[best] - now) ? i : best), 0));
      if (framed) return;
      framed = true;
      view.measure();
      view.jump(frame(TOWN));
    },
  };
}
