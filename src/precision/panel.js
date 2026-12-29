// The precision of the scene, in the dialog about the walk: a map of it for a year, with the control
// points, and where work would help the most. All of it comes from the build, see bake.mjs.
import { places, waters } from "../atlas/names.js";
import { loadGround, SEA } from "../atlas/sheets.js";
import { MapView } from "../atlas/view.js";
import { h } from "../dom.js";
import { loadPrecision, quality } from "./load.js";
import { BANDS, NONE, PARTS, bandOf, colorOf, metresOf, words } from "./scale.js";

const TOWN = [[-620, 1500], [300, 1700], [2000, 500], [1500, -1900], [-900, -1500]];
const REGION = [[-7300, 300], [-1500, 7600], [6500, 6500], [6500, -3500], [-1500, -5000]];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const plain = (n) => n.toLocaleString("en");
const whole = (year) => String(Math.floor(year));

// `go(at, year)` takes one to a place, `photo(letter)` opens a photograph.
export async function precisionPanel(root, { go, photo }) {
  const [data, ground] = await Promise.all([loadPrecision(), loadGround()]);
  const { cell, x, y, wide, high, years, planes, summary, points, ties, work } = data;
  const solved = points.filter((p) => p.error !== null), single = points.filter((p) => p.error === null);
  const images = new Map();
  let year = 0, chosen = null, over = null;

  // The squares of a year, one pixel for each.
  function image(i) {
    if (images.has(i)) return images.get(i);
    const canvas = h("canvas", { width: wide, height: high }), g = canvas.getContext("2d"), picture = g.createImageData(wide, high), { error } = planes[i];
    const colors = Array.from({ length: NONE }, (_, byte) => rgb(colorOf(metresOf(byte))));
    for (let k = 0; k < error.length; k++) {
      if (error[k] === NONE) continue;
      // The first row of the picture is the last of the plane.
      const to = 4 * ((high - 1 - Math.floor(k / wide)) * wide + (k % wide));
      picture.data.set(colors[error[k]], to);
      picture.data[to + 3] = 255;
    }
    g.putImageData(picture, 0, 0);
    images.set(i, canvas);
    return canvas;
  }
  const squareAt = ([a, b]) => {
    const i = Math.floor((a - x) / cell), j = Math.floor((b - y) / cell);
    return i < 0 || j < 0 || i >= wide || j >= high ? null : { k: j * wide + i, at: [x + (i + 0.5) * cell, y + (j + 0.5) * cell] };
  };

  const canvas = h("canvas", { role: "img", "aria-label": "Map of the precision of the scene. The figures below it say the same in words." });
  const slider = h("input", { type: "range", min: 0, max: years.length - 1, step: 1, "aria-label": "Year of the map", oninput: () => turn(+slider.value) });
  const label = h("output"), line = h("p", { className: "line" }), read = h("p", { className: "read", role: "status" });
  const marks = h("input", { type: "checkbox", onchange: () => view.draw() });
  const button = (text, name, onclick) => h("button", { type: "button", title: name, "aria-label": name, onclick }, text);
  const zoom = (by) => { view.stop(); view.scale = view.within(view.scale * by); view.draw(); };
  const tools = h("div", { className: "tools" }, button("+", "Closer", () => zoom(1.6)), button("−", "Farther", () => zoom(1 / 1.6)), button("Region", "Show the whole region", () => view.fly(frame(REGION))), button("Town", "Show the town", () => view.fly(frame(TOWN))));
  const box = h("div", { className: "plan" }, canvas, tools);
  // The wheel scrolls the page about the walk, and zooms the map with Ctrl or a pinch of the pad.
  box.addEventListener("wheel", (e) => { if (!e.ctrlKey && !e.metaKey) e.stopPropagation(); }, { capture: true });

  const legend = h("ul", { className: "bands" }, BANDS.map(([, color, text]) => h("li", {}, h("i", { style: "background:" + color }), text)));
  const errors = solved.map((p) => p.error).sort((a, b) => a - b);
  const jobs = (name, why, items) => h("div", {}, h("h4", {}, name), h("p", {}, why), h("ol", {}, items));
  root.replaceChildren(
    h("p", {}, "The map shows how far off the scene may be, in metres. The build works it out from what each building, street and hill rests on. Nobody scores it by hand."),
    h("div", { className: "when" }, label, slider), box, legend, read, line,
    h("label", { className: "marks" }, marks, " Control points"),
    h("p", { className: "small" }, `${plain(solved.length)} features are solved from two photographs or more, half of them to ${words(errors[errors.length >> 1])} or better. They are the filled dots. The rings are ${plain(single.length)} marks still seen from one side only, and the small squares are corners that tie the old views to the ground.`),
    h("div", { className: "jobs" },
      jobs("Photographs to work from", "They show the most that is still drawn by rule.", work.photos.slice(0, 5).map((p) => h("li", {}, h("button", { type: "button", className: "link", onclick: () => photo(p.letter) }, p.name), h("small", {}, `${p.buildings} buildings to fit`)))),
      jobs("Parts of town to work on", "The most buildings with the most to gain.", work.areas.slice(0, 5).map((a) => h("li", {}, h("button", { type: "button", className: "link", onclick: () => go(a.at, years.at(-1)) }, a.name), h("small", {}, `${plain(a.buildings)} buildings · least known: ${PARTS.find(([part]) => part === a.weakest)[2]}`))))),
    h("p", { className: "small" }, h("a", { href: "https://github.com/bmander/seattle-1878/blob/main/docs/precision.md", target: "_blank", rel: "noopener" }, "How it is worked out"), " · ", h("a", { href: "survey/control-points.geojson", download: "control-points.geojson" }, "Control points as GeoJSON"), " · ", h("a", { href: "photographs.html?by=precision" }, "Photographs by precision")),
  );

  // What the chosen square or point is.
  function tell() {
    if (!chosen) return read.replaceChildren("Choose a place on the map to see what is known of it.");
    if (chosen.point) return read.replaceChildren(h("b", {}, chosen.point.name), ". ", chosen.point.ids ? quality(chosen.point) : `It misses by ${words(chosen.point.error)} when the other corners place it.`);
    const { k, at } = chosen, { error, weakest, count } = planes[year];
    if (error[k] === NONE) return read.replaceChildren("Water.");
    const n = count[k], [name, about] = PARTS[weakest[k]];
    read.replaceChildren(h("b", {}, `Right to about ${words(metresOf(error[k]))}`), n ? ` · ${n} ${n === 1 ? "building" : "buildings"}` : " · no buildings",
      ` · least known: ${name === "ground" || name === "street" || n ? about : PARTS[5][1]}. `, h("button", { type: "button", className: "link", onclick: () => go(at, years[year]) }, "Go there"));
  }
  function turn(i) {
    year = i;
    slider.value = i;
    const { buildings, error } = summary.years[i];
    label.textContent = whole(years[i]);
    slider.setAttribute("aria-valuetext", whole(years[i]));
    line.textContent = `In ${whole(years[i])} half of the ${plain(buildings)} buildings are right to ${words(error)} or better.`;
    tell();
    view.draw();
  }

  const nearest = (p) => {
    if (!marks.checked) return null;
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
    g.save();
    g.imageSmoothingEnabled = false;
    g.setTransform(base);
    g.transform((p[0] - o[0]) / wide, (p[1] - o[1]) / wide, (q[0] - o[0]) / high, (q[1] - o[1]) / high, o[0], o[1]);
    g.drawImage(image(year), 0, 0);
    g.restore();
    g.setTransform(base);
    if (chosen?.at) outline(g, chosen.at, "#fff", 2);
    if (over?.at && over.k !== chosen?.k) outline(g, over.at, "#ffffffb0", 1);
    g.font = "12px ui, sans-serif";
    g.textAlign = "center";
    g.lineJoin = "round";
    g.lineWidth = 3;
    for (const place of [...places, ...waters]) {
      if (view.scale < place.least || view.scale >= place.most || place.from > years[year]) continue;
      const [a, b] = view.px(place.at);
      g.strokeStyle = "#0b131dd0";
      g.fillStyle = "#f7f1e5";
      name(g, place.name, a, b);
    }
    if (marks.checked) network(g);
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
      canvas.title = point ? point.name : next && planes[year].error[next.k] !== NONE ? `Right to about ${words(metresOf(planes[year].error[next.k]))}` : "";
      if (next?.k === over?.k) return;
      over = next;
      view.draw();
    },
    pick(p) {
      const point = nearest(p);
      chosen = point ? { point } : squareAt(view.world(p));
      tell();
      view.draw();
    },
  });
  const frame = (places) => view.frame(places, [10, 10, 10, 10]);
  let framed = false;
  turn(0);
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
