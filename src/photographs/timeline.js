// The timeline: every photograph in the year in which it was most likely taken. The strip below
// has them all over the growing town, with a window at the years in sight that one can drag.
import { h, svg } from "../dom.js";
import { FIRE, MAPPED, WALK } from "../years.js";
import { shot } from "./parts.js";
import { FROM, LAST_PRINT, TO, share } from "./years.js";

const marks = [[WALK, "First scene"], [FIRE, "Great Fire"]];
const HEIGHT = 132, BASE = 104, SIDE = 20; // of the strip, in pixels
const still = matchMedia("(hover: none)");

export function timeline({ data, state }) {
  const years = h("div", { className: "years", tabIndex: 0, role: "group", "aria-label": "Photographs by year" });
  const told = h("div", { className: "told" }), strip = h("div", { className: "strip" }), nodes = new Map();
  const byYear = Array.from({ length: TO - FROM }, (_, i) => data.photos.filter((p) => Math.floor(p.best) === FROM + i).sort((a, b) => a.best - b.best));
  // The window lies over the years in sight, and `known` over those of the photograph. x gives the place of a year.
  const pane = svg("rect", { y: 6, height: HEIGHT - 12, rx: 5, class: "window" }), known = svg("g");
  let lit = null, high = 0, x = null;
  const column = (year) => years.children[Math.floor(year) - FROM];

  function show(photo) {
    if (photo === lit) return;
    nodes.get(lit)?.classList.remove("on");
    nodes.get(photo)?.classList.add("on");
    lit = photo;
    told.replaceChildren(h("b", {}, photo.title.includes(photo.date) ? photo.title : `${photo.title}, ${photo.date}`), h("span", {}, photo.why));
    told.scrollTop = 0;
    point();
  }
  // As many rows as there is room for.
  function lay() {
    const room = years.clientHeight - 62, lanes = Math.max(1, Math.min(4, Math.floor(room / 150))), tall = Math.floor(room / lanes) - 12;
    high = years.clientHeight;
    years.replaceChildren(...byYear.map((list, i) => {
      const node = h("section", { className: list.length ? "year" : "year empty" }, h("h2", {}, list.length ? [FROM + i, h("small", {}, list.length)] : "’" + String(FROM + i).slice(2)));
      if (list.length) node.append(h("div", { style: `grid-template-rows:repeat(${lanes},${tall}px)` }, list.map((photo) => {
        const picture = shot(photo);
        picture.style.width = Math.round(Math.max(90, Math.min(300, (tall - 44) * photo.aspect))) + "px";
        picture.onpointerenter = (e) => e.pointerType === "mouse" && show(photo);
        picture.onfocus = () => show(photo);
        picture.classList.toggle("on", photo === lit);
        nodes.set(photo, picture);
        return picture;
      })));
      return node;
    }));
  }
  const left = (node) => node.getBoundingClientRect().left - years.getBoundingClientRect().left + years.scrollLeft;
  // The years at both edges of what one sees.
  function sight() {
    const l = years.scrollLeft, r = l + years.clientWidth;
    let from = FROM, to = TO;
    for (const [i, node] of [...years.children].entries()) {
      const year = FROM + i, at = left(node), wide = node.offsetWidth;
      if (at <= l && l < at + wide) from = year + (l - at) / wide;
      if (at <= r && r < at + wide) to = year + (r - at) / wide;
    }
    return [from, to];
  }
  function slide() {
    const [a, b] = sight();
    pane.setAttribute("x", x(a));
    pane.setAttribute("width", Math.max(8, x(b) - x(a)));
  }
  // The years in which the photograph can have been taken.
  function point() {
    if (!lit || !x) return;
    const from = x(lit.taken?.[0]), to = x(lit.taken?.[1], LAST_PRINT);
    known.replaceChildren(svg("rect", { x: from, y: BASE - 12, width: Math.max(4, to - from), height: 12, rx: 3, class: "span" }), svg("circle", { cx: x(lit.best), cy: BASE - 6, r: 6, class: "best" }));
  }
  function draw() {
    const wide = strip.clientWidth;
    x = (year, open) => SIDE + share(year, open) * (wide - 2 * SIDE);
    const { growth } = data, most = Math.max(...growth), up = (n) => BASE - 64 * Math.sqrt(n / most), count = (year) => growth[2 * (year - FROM)];
    const line = (year, y, more) => svg("line", { x1: x(year), x2: x(year), y1: y, y2: BASE, ...more });
    const kids = [
      pane,
      svg("path", { d: `M${x(FROM)} ${BASE}${growth.filter((_, i) => FROM + i / 2 <= MAPPED).map((n, i) => `L${x(FROM + i / 2).toFixed(1)} ${up(n).toFixed(1)}`).join("")}V${BASE}Z`, class: "town" }),
      ...data.photos.map((p) => line(p.best, BASE - 9, { class: "tick" })),
    ];
    for (let year = 1860; year <= 1900; year += wide < 600 ? 10 : 5) kids.push(svg("text", { x: x(year), y: 123, "text-anchor": "middle" }, String(year)));
    for (const [year, name] of marks) kids.push(line(year, 24, { class: "event" }), svg("text", { x: x(year) - 6, y: 32, "text-anchor": "end", class: "event" }, name));
    if (wide > 700) for (const year of [1870, 1884]) kids.push(svg("text", { x: x(year), y: up(count(year)) - 8, "text-anchor": "middle" }, count(year).toLocaleString("en-US") + " buildings in the model"));
    slide();
    point();
    strip.replaceChildren(svg("svg", { role: "img", "aria-label": "How the town grew, and when the photographs were taken" }, ...kids, known));
  }
  // The strip moves the years.
  function jump(e) {
    const box = strip.getBoundingClientRect(), at = Math.max(0, Math.min(0.9999, (e.clientX - box.x - SIDE) / (box.width - 2 * SIDE)));
    const year = FROM + at * (TO - FROM), node = column(year);
    years.scrollLeft = left(node) + (year % 1) * node.offsetWidth - years.clientWidth / 2;
  }
  strip.onpointerdown = (e) => {
    strip.setPointerCapture(e.pointerId);
    strip.onpointermove = jump;
    jump(e);
  };
  strip.onpointerup = strip.onpointercancel = () => (strip.onpointermove = null);
  // A finger cannot point at a photograph without opening it, so the one in the middle counts.
  function middle() {
    const box = years.getBoundingClientRect(), x = box.x + box.width / 2;
    let least = Infinity, best = null;
    for (const [photo, node] of nodes) {
      const at = node.getBoundingClientRect(), far = Math.abs(at.x + at.width / 2 - x);
      if (far < least) (least = far), (best = photo);
    }
    if (best) show(best);
  }
  years.onscroll = () => {
    if (still.matches) middle();
    slide();
  };
  years.onwheel = (e) => {
    if (e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    years.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1);
    e.preventDefault();
  };
  const watch = new ResizeObserver(() => {
    if (Math.abs(years.clientHeight - high) > 30) {
      const from = years.scrollLeft;
      lay();
      years.scrollLeft = from;
    }
    draw();
  });
  watch.observe(years);
  watch.observe(strip);

  return {
    node: h("div", { className: "column" }, years, told, strip),
    draw: lay,
    // Begin with the photograph that one left by, else at the walk.
    settle(letter) {
      const photo = data.photos.find((p) => p.letter === (letter ?? "F")), node = nodes.get(photo);
      show(photo);
      years.scrollLeft = letter ? left(node) + node.offsetWidth / 2 - years.clientWidth / 2 : left(column(1877)) - SIDE;
      draw();
    },
    leave: () => watch.disconnect(),
  };
}
