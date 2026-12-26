// One building over the years: when it stood, what is known of it, and each photograph that
// shows it, cut to the building and in order.
import { finder, h, leaving, metres, opens, small, svg, walk } from "./parts.js";
import { LAST_PRINT, share } from "./years.js";

// The size of a small picture in survey/sheet/, see seattle/tools/contact_sheet.py.
const WIDE = 960, HIGH = 400;
// Where the whole photograph lies behind a frame of w × k pixels that shows a building: its size
// and its corner. The building takes up most of the frame, but nothing is blown up without end.
export function cut([l, t, r, b], aspect, w, k, most = 1800) {
  const fit = Math.min((0.6 * w) / (r - l), (0.6 * k * aspect) / (b - t)), wide = Math.max(w, k * aspect, Math.min(most, fit)), high = wide / aspect;
  const place = (middle, size, frame) => Math.max(frame - size, Math.min(0, frame / 2 - middle * size));
  return { wide, high, x: place((l + r) / 2, wide, w), y: place((t + b) / 2, high, k) };
}
// Distant ones are left out at first: narrower than 60 pixels where the photograph fills a window.
export const near = ({ box, photo }) => Math.min(1700, 1500 * photo.aspect) * (box[2] - box[0]) > 60;

export function oneBuilding({ data, state, go }) {
  const find = finder(data, "Find a building", (b) => b && go({ building: b })), chips = h("div", { className: "chips" }), body = h("div", { className: "body" });
  const first = data.first.map((id) => data.buildings.find((b) => b.id === id));
  let all = false, watch = null;

  function crop({ photo, box }, building) {
    const w = 300, k = 230, { wide, high, x, y } = cut(box, photo.aspect, w, k), far = Math.hypot(building.at[0] - photo.cam[0], building.at[1] - photo.cam[1]);
    const style = `width:${wide}px;height:${high}px;left:${x}px;top:${y}px`, image = (src) => h("img", { loading: "lazy", decoding: "async", alt: "", style, src });
    // The scan itself comes over the small picture where that would be blurred.
    const sharp = Math.min(WIDE, HIGH * photo.aspect) >= wide * Math.min(1.4, devicePixelRatio);
    return h("a", { className: "crop", href: opens(photo, building), title: photo.title, "data-print": photo.letter, onclick: () => leaving(photo) },
      h("span", { style: `width:${w}px;height:${k}px` }, image(small(photo)), !sharp && image(`survey/${photo.j}.jpg`)), h("b", {}, photo.date), h("small", {}, `${photo.title}, ${metres(far)} away`));
  }
  function lifebar(building, views) {
    const bar = svg("svg", { class: "lifebar", role: "img", "aria-label": "Years of the building and of its photographs" });
    const draw = () => {
      const wide = bar.clientWidth, x = (year, open) => 14 + share(year, open) * (wide - 28), from = x(building.from);
      bar.replaceChildren(svg("line", { x1: 14, x2: wide - 14, y1: 34, y2: 34, class: "axis" }), svg("rect", { x: from, y: 25, width: Math.max(3, x(building.to, LAST_PRINT) - from), height: 18, rx: 3, class: "town" }),
        ...views.map(({ photo }) => svg("line", { x1: x(photo.best), x2: x(photo.best), y1: 20, y2: 48, class: "tick" })),
        ...[1860, 1870, 1880, 1890].map((year) => svg("text", { x: x(year), y: 68, "text-anchor": "middle" }, String(year))));
    };
    watch?.disconnect();
    watch = new ResizeObserver(draw);
    watch.observe(bar);
    return bar;
  }
  function draw() {
    const building = (state.building ??= first[0]);
    find.set(null);
    chips.replaceChildren(...first.map((b) => h("button", { className: "pill", "aria-pressed": String(b === building), onclick: () => go({ building: b }) }, b.name)));
    const views = building.seen.map(([i, ...box]) => ({ photo: data.photos[i], box: box.map((v) => v / 1000) })).sort((a, b) => a.photo.best - b.photo.best);
    const close = views.filter(near), few = close.length > 1 && close.length < views.length;
    const row = h("div", { className: "crops", tabIndex: 0, role: "group", "aria-label": "Its photographs in order" }), rest = views.length - close.length;
    const more = few && h("button", { className: "pill", onclick() { all = !all; fill(); } });
    function fill() {
      row.replaceChildren(...(few && !all ? close : views).map((v) => crop(v, building)));
      if (more) more.textContent = all ? "Hide distant glimpses" : `Add ${rest} distant ${rest === 1 ? "glimpse" : "glimpses"}`;
    }
    fill();
    body.replaceChildren(
      h("div", { className: "lead" },
        h("div", {}, h("h2", {}, building.name), h("p", { className: "life" }, building.life), lifebar(building, views)),
        h("div", {}, h("p", {}, building.text || "Nobody has written about this one yet."),
          building.why && h("details", {}, h("summary", {}, "How the dates are known"), h("p", {}, building.why)),
          h("div", { className: "deeds" }, h("a", { className: "pill main", href: walk({ map: building.id }) }, "Show on the map"), h("button", { className: "pill", onclick: () => go({ view: "sheet" }) }, "Find it on the contact sheet")))),
      row, more || "");
  }
  return {
    node: h("div", { className: "biography" }, h("div", { className: "bar" }, find.node, chips), body),
    draw,
    settle(letter) {
      const node = letter && body.querySelector(`[data-print="${letter}"]`);
      if (node) node.scrollIntoView({ block: "nearest", inline: "center" });
      chips.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
    },
    leave: () => watch?.disconnect(),
  };
}
