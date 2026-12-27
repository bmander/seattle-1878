import { SUMMER as FIRST, LAST, MAPPED, day, events, month, when, within } from "./time.js";

const SPAN = LAST - FIRST, MONTH = 1 / 12;
// Above so many days a second nobody can read the months.
const BLUR = 1000;
const NEAR = 130;

const place = (year) => ((year - FIRST) / SPAN) * 100 + "%";
const event = (year) => events.find((e) => Math.abs(e.at - year) < 0.005);
// The walk and the fire have their day. The maps and Koch’s view are known to the month.
export const words = (year) => (event(year)?.day ? day(event(year).at) : month(year));
// The next date of a step. Whole years stop at the events between them no more
// than a clock does, but a step that ends beside one keeps to the months.
export const step = (year, months) => within(year + months * MONTH);

// Every line of dates sends the date on a trip, see time.js. It is under way for a second or so.
export const go = (year) => when.set(year, { animate: true });
// Under such a line, a dot for each date worth a jump.
export const dots = (marks, list, place) => list.map((e) => {
  const b = document.createElement("button");
  b.style.left = place(e.at);
  b.title = e.about;
  b.setAttribute("aria-label", e.about);
  b.dataset.event = e.short.toLowerCase();
  b.append(Object.assign(document.createElement("span"), { textContent: e.short }));
  b.onclick = () => {
    go(e.at);
    b.blur();
  };
  marks.append(b);
  return b;
});

// The slider along the bottom of the walk. Its knob is where one wants to be. The gold line
// before it ends at the date itself, which follows.
export function timeline({ photos, cameras = {}, position }) {
  const $ = (id) => document.getElementById(id);
  const slider = $("year"), date = $("date");
  let near = "";
  slider.min = FIRST;
  slider.max = LAST;

  const marks = $("events");
  for (const decade of [1860, 1870]) {
    const mark = document.createElement("span");
    mark.className = "decade";
    mark.style.left = place(decade);
    mark.textContent = decade;
    marks.append(mark);
  }
  const buttons = dots(marks, events, place);

  function show() {
    const year = when.now, at = event(year), whole = String(Math.floor(year + 1e-9)), text = when.speed > BLUR ? whole : words(year);
    if (document.activeElement !== slider || +slider.value !== when.goal) slider.value = when.goal;
    slider.style.setProperty("--at", place(year));
    slider.setAttribute("aria-valuetext", at ? `${text}, ${at.name}` : text);
    date.firstChild.textContent = text;
    date.lastChild.textContent = at ? at.name : year > MAPPED ? "Mostly the town of 1893" : "";
    $("thisYear").textContent = whole;
    events.forEach((e, i) => buttons[i].toggleAttribute("aria-current", e === at));
  }
  when.on(show);

  // Dragging sets where the date goes. A date close to an event falls into place there.
  slider.oninput = () => {
    const width = slider.clientWidth || 600, year = +slider.value;
    const by = events.find((e) => Math.abs(e.at - year) * width < 5 * SPAN);
    // The knob goes back if one cannot go there.
    if (go(by ? by.at : year) === false) slider.value = when.goal;
  };
  // Afterwards the arrow keys walk again. Whoever comes here by Tab moves the date with them.
  slider.onpointerup = slider.onpointercancel = () => slider.blur();
  slider.onkeydown = (e) => {
    const months = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 60, PageDown: -60 }[e.key];
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") slider.blur();
    else if (months) go(step(when.goal, months * (e.shiftKey ? 12 : 1)));
    else if (e.key === "Home" || e.key === "End") go(e.key === "Home" ? FIRST : LAST);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return {
    // [ and ] go back and on by a year, with shift by a month.
    key(e) {
      const way = { BracketLeft: -1, BracketRight: 1 }[e.code] ?? { "[": -1, "{": -1, "]": 1, "}": 1 }[e.key];
      if (!way) return false;
      go(step(when.goal, way * (e.shiftKey ? 1 : 12)));
      return true;
    },
    // Marks above the line for the photographs taken close to where one stands.
    draw() {
      const { x, y } = position();
      const list = photos.filter(({ cam }) => Math.hypot(cam[0] - x, cam[1] - y) < NEAR && cam[2] !== undefined);
      const now = list.map((q) => q.letter).join();
      if (now === near) return;
      near = now;
      $("taken").replaceChildren(...list.flatMap(({ letter }) => {
        const shot = cameras[letter];
        if (!Number.isFinite(shot?.best)) return [];
        const [from, to] = (shot.taken ?? []).map((v) => within(v ?? shot.best)), nodes = [];
        const tick = (cls, left, width) => {
          const node = document.createElement("i");
          node.className = cls;
          node.style.left = left;
          if (width) node.style.width = width;
          nodes.push(node);
        };
        if (to > from) tick("range", place(from), ((to - from) / SPAN) * 100 + "%");
        tick("best", place(within(shot.best)));
        return nodes;
      }));
    },
    show,
  };
}
