import { SUMMER as FIRST, LAST, FIRE, day, events, month, still, when, within } from "./time.js";

const MONTH = 1 / 12;
// Above so many days a second nobody can read the months.
const BLUR = 1000;
const NEAR = 130;

export const event = (year) => events.find((e) => Math.abs(e.at - year) < 0.005);
// The walk and the fire have their day. The maps and Koch’s view are known to the month.
export const words = (year) => (event(year)?.day ? day(event(year).at) : month(year));
// The date of a trip under way, as closely as one can read it.
export const passing = () => when.speed > BLUR ? String(Math.floor(when.now + 1e-9)) : words(when.now);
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

// The tape of the years along the bottom of the walk. It runs under a needle in the middle, where
// the magnifier of ribbon.js lies on it. Pull it, flick it, turn the wheel over it or press a place.
// It is where one wants to be. The date follows, and a gold line shows how far it has yet to go.
export const TAPE = { high: 66, band: 44, ink: "#2c1f12", wood: [[0.86, 0.72, 0.49], [0.8, 0.65, 0.42], [0.67, 0.52, 0.32]] };
// How long the notch of a year is, in pixels.
const notch = (y) => (y % 10 === 0 ? 19 : y % 5 === 0 ? 15 : y % 1 === 0 ? 10 : 5);
// The names that show first where there is no room for all of them.
const FIRST_NAMES = ["Fire", "1878", "1851", "1903", "1893", "1884", "1897", "1856", "1888", "Koch", "1852"];
export function named(list, pixels, gap = 25) {
  const out = [];
  for (const e of [...list].sort((a, b) => FIRST_NAMES.indexOf(a.short) - FIRST_NAMES.indexOf(b.short)))
    if (out.every((o) => Math.abs(o.at - e.at) * pixels >= gap)) out.push(e);
  return out;
}

export function timeline({ photos, cameras = {}, position }) {
  const $ = (id) => document.getElementById(id), { abs, ceil, exp, floor, max, min, round } = Math;
  const box = $("years"), tape = $("year"), marks = $("events"), pen = tape.getContext("2d");
  const buttons = dots(marks, events, () => "50%");
  let near = "", taken = [], shown = when.goal, held = null, speed = 0, mine = 0, wide = 0, sharp = 1, pixels = 22, cover = 0, told = "";
  tape.setAttribute("aria-valuemin", FIRST);
  tape.setAttribute("aria-valuemax", LAST);

  function show() {
    const year = when.now, at = event(year), text = passing();
    tape.setAttribute("aria-valuenow", when.goal.toFixed(2));
    tape.setAttribute("aria-valuetext", at ? `${text}, ${at.name}` : text);
    events.forEach((e, i) => buttons[i].toggleAttribute("aria-current", e === at));
  }
  when.on(show);

  function stop() {
    speed = 0;
  }
  // Takes the tape to a year. It goes back if one cannot go there.
  function pull(year) {
    shown = within(year);
    if (go(shown) === false) {
      stop();
      shown = when.goal;
    }
    mine = when.moves;
  }
  // The event that a place on the tape means.
  const beside = (year, far) => events.filter((e) => abs(e.at - year) * pixels < far).sort((a, b) => abs(a.at - year) - abs(b.at - year))[0];
  // Close to an event the date falls into its place.
  function settle() {
    const by = beside(shown, 5);
    if (by && by.at !== when.goal) go(by.at);
    mine = when.moves;
  }

  box.onpointerdown = (e) => {
    if (held || e.button) return;
    stop();
    held = { id: e.pointerId, start: e.clientX, x: e.clientX, from: shown, moved: false, t: e.timeStamp };
  };
  box.onpointermove = (e) => {
    if (e.pointerId !== held?.id) return;
    const total = e.clientX - held.start;
    if (!held.moved) {
      if (abs(total) < 4) return;
      held.moved = true;
      // Only now, so that a press on a name still counts as one.
      box.setPointerCapture(e.pointerId);
      box.classList.add("held");
    }
    const dt = max(1, e.timeStamp - held.t) / 1000;
    speed += (-(e.clientX - held.x) / pixels / dt - speed) * (1 - exp(-dt / 0.05));
    held.x = e.clientX;
    held.t = e.timeStamp;
    pull(held.from - total / pixels);
  };
  const release = (e) => {
    if (e.pointerId !== held?.id) return;
    const { moved, t } = held;
    held = null;
    box.classList.remove("held");
    if (!moved || e.type === "pointercancel" || e.timeStamp - t > 90 || still()) stop();
    if (moved) {
      if (!speed) settle();
    } else if (e.type === "pointerup" && !e.target.closest("button")) {
      const r = box.getBoundingClientRect(), year = shown + (e.clientX - r.left - r.width / 2) / pixels;
      go((beside(year, 9) ?? { at: year }).at);
    }
    // Afterwards the arrow keys walk again. Whoever comes here by Tab moves the date with them.
    tape.blur();
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  box.addEventListener("wheel", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.ctrlKey) return;
    stop();
    const turn = abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY;
    pull(when.goal + max(-120, min(120, turn * (e.deltaMode ? 24 : 1))) / 4 / pixels);
  }, { passive: false });
  tape.onkeydown = (e) => {
    const months = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 60, PageDown: -60 }[e.key];
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") tape.blur();
    else if (months) go(step(when.goal, months * (e.shiftKey ? 12 : 1)));
    else if (e.key === "Home" || e.key === "End") go(e.key === "Home" ? FIRST : LAST);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  function measure() {
    const w = box.clientWidth, d = min(3, window.devicePixelRatio || 1);
    if (!w || (w === wide && d === sharp)) return;
    [wide, sharp, pixels, told] = [w, d, w < 420 ? 13 : 22, ""];
    cover = $("strip").offsetWidth / 2;
    tape.width = round(wide * sharp);
    tape.height = round(TAPE.high * sharp);
    const names = named(events, pixels);
    events.forEach((e, i) => buttons[i].classList.toggle("bare", !names.includes(e)));
  }
  function paint() {
    const mid = wide / 2, x = (year) => mid + (year - shown) * pixels, from = x(FIRST), to = x(LAST), { high, band } = TAPE;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.clearRect(0, 0, wide, high);
    // A boxwood rule. The years are cut into its upper edge, the longer the rounder.
    const wood = pen.createLinearGradient(0, 0, 0, band);
    TAPE.wood.forEach((c, i) => wood.addColorStop(i / 2, `rgb(${c.map((v) => v * 255).join()})`));
    pen.fillStyle = wood;
    pen.fillRect(from, 0, to - from, band);
    pen.font = "11px ui, system-ui";
    pen.textAlign = "center";
    pen.fillStyle = TAPE.ink;
    const parts = pixels > 18 ? 4 : 2, first = max(FIRST, shown - mid / pixels - 1), end = min(LAST, shown + mid / pixels + 1);
    for (let k = ceil(first * parts); k <= end * parts; k++) {
      const y = k / parts;
      pen.fillRect(x(y) - 0.5, 0, 1, notch(y));
      // No number is cut in two by the magnifier.
      if (y % 5 === 0 && abs(x(y) - mid) > cover + 17) pen.fillText(y, x(y), 30);
    }
    // On the lower edge the events, and in pencil the photographs taken close to where one stands.
    for (const { best, range } of taken) {
      pen.fillStyle = "#3a2a1a50";
      if (range) pen.fillRect(x(range[0]), band - 2, (range[1] - range[0]) * pixels, 2);
      pen.fillStyle = "#3a2a1ab0";
      pen.fillRect(x(best) - 0.5, band - 5, 1, 5);
    }
    for (const e of events) {
      pen.fillStyle = e.at === FIRE ? "#b3300c" : TAPE.ink;
      pen.fillRect(x(e.at) - 1, band - 9, 2, 9);
      // Below the wood, where the magnifier leaves them in sight.
      pen.fillStyle = e.at === FIRE ? "#ff9d6b" : "#c4ccd2";
      pen.fillRect(x(e.at) - 0.5, band + 1, 1, 5);
    }
    // What the date has yet to go.
    const now = x(when.now);
    if (abs(now - mid) > 1) {
      pen.fillStyle = "#ffd697";
      pen.fillRect(min(now, mid), band, abs(now - mid), 3);
      pen.beginPath();
      pen.moveTo(now, band - 1);
      pen.lineTo(now - 5, band + 7);
      pen.lineTo(now + 5, band + 7);
      pen.fill();
    }
    events.forEach((e, i) => {
      const at = x(e.at) - mid;
      buttons[i].style.transform = `translateX(calc(-50% + ${at.toFixed(1)}px))`;
      buttons[i].style.visibility = abs(at) > mid + 20 ? "hidden" : "";
    });
  }

  return {
    stop,
    // The year under the needle, and whether the tape lies still there.
    get shown() { return shown; },
    get rests() { return shown === when.goal; },
    get pixels() { return pixels; },
    get busy() { return !!(held?.moved || speed); },
    // [ and ] go back and on by a year, with shift by a month.
    key(e) {
      const way = { BracketLeft: -1, BracketRight: 1 }[e.code] ?? { "[": -1, "{": -1, "]": 1, "}": 1 }[e.key];
      if (!way) return false;
      stop();
      go(step(when.goal, way * (e.shiftKey ? 1 : 12)));
      return true;
    },
    // Finds the photographs taken close to where one stands.
    draw() {
      const { x, y } = position();
      const list = photos.filter(({ cam }) => Math.hypot(cam[0] - x, cam[1] - y) < NEAR && cam[2] !== undefined);
      const now = list.map((q) => q.letter).join();
      if (now === near) return;
      [near, told] = [now, ""];
      taken = list.flatMap(({ letter }) => {
        const shot = cameras[letter];
        if (!Number.isFinite(shot?.best)) return [];
        const [from, to] = (shot.taken ?? []).map((v) => within(v ?? shot.best));
        return [{ best: within(shot.best), range: to > from ? [from, to] : null }];
      });
    },
    // Every frame.
    run(dt) {
      // Somebody has moved the date by other means.
      if (speed && !held && mine !== when.moves) stop();
      if (!held && speed) {
        const year = shown + speed * min(dt, 0.1);
        speed *= exp(-min(dt, 0.1) / 0.42);
        if (abs(speed) * pixels < 12 || year <= FIRST || year >= LAST) stop();
        pull(year);
        if (!speed) settle();
      } else if (!held?.moved) {
        shown += (when.goal - shown) * (still() ? 1 : 1 - exp(-dt / 0.12));
        if (abs(when.goal - shown) * pixels < 0.1) shown = when.goal;
      }
      measure();
      const key = [shown, when.now === when.goal || when.now, wide].join();
      if (key === told || !wide) return;
      told = key;
      paint();
    },
    show,
  };
}
