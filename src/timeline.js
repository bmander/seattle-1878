import { FIRST, LAST, day, events, month, when, within } from "./time.js";

const SPAN = LAST - FIRST, MONTH = 1 / 12;
// The years run past at this pace. The first and last take a little longer to read.
const PACE = 1.25;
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

// Whether a control of the time is out of reach, and with it all that it had set going.
export const away = (box) => !!(box.closest("[hidden]") || document.querySelector("main.photo, main.aboard"));

// The slider along the bottom of the walk. Its knob is where one wants to be. The gold line
// before it ends at the date itself, which follows.
export function timeline({ photos, cameras = {}, position }) {
  const $ = (id) => document.getElementById(id);
  const box = $("timeline"), slider = $("year"), play = $("play"), date = $("date");
  let running = false, near = "";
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
  const buttons = events.map((e) => {
    const b = document.createElement("button");
    b.style.left = place(e.at);
    b.title = e.about;
    b.setAttribute("aria-label", e.about);
    b.dataset.event = e.short.toLowerCase();
    b.append(Object.assign(document.createElement("span"), { textContent: e.short }));
    b.onclick = () => {
      stop();
      go(e.at);
      b.blur();
    };
    marks.append(b);
    return b;
  });

  const go = (year) => when.set(year, { animate: true });
  function stop() {
    if (!running) return;
    running = false;
    show();
  }
  function show() {
    const year = when.now, at = event(year), whole = String(Math.floor(year + 1e-9)), text = when.speed > BLUR ? whole : words(year);
    if (document.activeElement !== slider || +slider.value !== when.goal) slider.value = when.goal;
    slider.style.setProperty("--at", place(year));
    slider.setAttribute("aria-valuetext", at ? `${text}, ${at.name}` : text);
    date.firstChild.textContent = text;
    date.lastChild.textContent = at ? at.name : "";
    $("thisYear").textContent = whole;
    events.forEach((e, i) => buttons[i].toggleAttribute("aria-current", e === at));
    play.classList.toggle("running", running);
    play.setAttribute("aria-label", running ? "Stop the years" : "Run the years");
    play.title = play.getAttribute("aria-label");
  }
  when.on(show);

  // Dragging sets where the date goes. A date close to an event falls into place there.
  slider.oninput = () => {
    stop();
    const width = slider.clientWidth || 600, year = +slider.value;
    const by = events.find((e) => Math.abs(e.at - year) * width < 5 * SPAN);
    go(by ? by.at : year);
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
    stop();
    e.preventDefault();
    e.stopPropagation();
  };
  play.onclick = () => {
    running = !running;
    if (running && when.now >= LAST) when.set(FIRST);
    show();
    play.blur();
  };

  return {
    stop,
    // [ and ] go back and on by a year, with shift by a month.
    key(e) {
      const way = { BracketLeft: -1, BracketRight: 1 }[e.code] ?? { "[": -1, "{": -1, "]": 1, "}": 1 }[e.key];
      if (!way) return false;
      stop();
      go(step(when.goal, way * (e.shiftKey ? 1 : 12)));
      return true;
    },
    run(dt) {
      if (!running) return;
      if (away(box)) return stop();
      go(when.goal + PACE * Math.min(dt, 0.2));
      if (when.goal >= LAST) stop();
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
