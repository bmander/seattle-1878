import { SUMMER as FIRST, LAST, day, dayOf, events, month, when, within } from "./time.js";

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
// The fire has an hour as well, at which one comes, see events.
export function go(year) {
  const hour = event(year)?.at === year ? event(year).hour : undefined;
  return hour === undefined ? when.set(year, { animate: true }) : when.to(dayOf(year) + hour / 24, { follows: true });
}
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

// The rule of the years along the bottom of the walk. It runs under a needle in the middle, where
// the magnifier of ribbon.js lies on its upper edge. The hand that pulls it is there as well. It
// is where one wants to be. The date follows, and a gold line shows how far it has yet to go.
// The numbers stand below the glass, with their feet at foot.
export const RULE = { high: 56, band: 52, foot: 34, ink: "#2c1f12", wood: [[0.86, 0.72, 0.49], [0.8, 0.65, 0.42], [0.67, 0.52, 0.32]] };
// How long a notch is, by the pixels to the next one of its kind. The magnifier has the same.
export const notch = (apart) => 4 + 13 * Math.max(0, Math.min(1, Math.log(apart / 4) / 5));
export function timeline({ photos, cameras = {}, position }) {
  const $ = (id) => document.getElementById(id), { abs, ceil, max, min, round } = Math;
  const box = $("years"), rule = $("year"), pen = rule.getContext("2d");
  let near = "", taken = [], shown = when.goal, wide = 0, sharp = 1, pixels = 22, told = "";
  rule.setAttribute("aria-valuemin", FIRST);
  rule.setAttribute("aria-valuemax", LAST);

  function show() {
    const year = when.now, at = event(year), text = passing();
    rule.setAttribute("aria-valuenow", when.goal.toFixed(2));
    rule.setAttribute("aria-valuetext", at ? `${text}, ${at.name}` : text);
  }
  when.on(show);

  rule.onkeydown = (e) => {
    const months = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 60, PageDown: -60 }[e.key];
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") rule.blur();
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
    rule.width = round(wide * sharp);
    rule.height = round(RULE.high * sharp);
  }
  function paint() {
    const mid = wide / 2, x = (year) => mid + (year - shown) * pixels, from = x(FIRST), to = x(LAST), { high, band, foot } = RULE;
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.clearRect(0, 0, wide, high);
    // Boxwood, with the years cut into both edges.
    const wood = pen.createLinearGradient(0, 0, 0, band);
    RULE.wood.forEach((c, i) => wood.addColorStop(i / 2, `rgb(${c.map((v) => v * 255).join()})`));
    pen.fillStyle = wood;
    pen.fillRect(from, 0, to - from, band);
    pen.font = "11px ui, system-ui";
    pen.textAlign = "center";
    pen.fillStyle = RULE.ink;
    const parts = pixels > 18 ? 4 : 2, first = max(FIRST, shown - mid / pixels - 1), end = min(LAST, shown + mid / pixels + 1);
    for (let k = ceil(first * parts); k <= end * parts; k++) {
      const y = k / parts, long = notch(pixels * (y % 10 === 0 ? 10 : y % 5 === 0 ? 5 : y % 1 === 0 ? 1 : 1 / parts));
      pen.fillRect(x(y) - 0.5, 0, 1, long);
      pen.fillRect(x(y) - 0.5, band - long, 1, long);
      if (y % 5 === 0) pen.fillText(y, x(y), foot);
    }
    // Below the edge the photographs taken close to where one stands.
    for (const { best, range } of taken) {
      pen.fillStyle = "#ffe9c640";
      if (range) pen.fillRect(x(range[0]), band + 1, (range[1] - range[0]) * pixels, 1);
      pen.fillStyle = "#ffe9c6";
      pen.fillRect(x(best) - 0.5, band, 1, 3);
    }
    // What the date has yet to go.
    const now = x(when.now);
    if (abs(now - mid) > 1) {
      pen.fillStyle = "#ffd697";
      pen.fillRect(min(now, mid), band, abs(now - mid), 3);
      pen.beginPath();
      pen.moveTo(now, band - 4);
      pen.lineTo(now - 5, band + 4);
      pen.lineTo(now + 5, band + 4);
      pen.fill();
    }
    // The needle of the magnifier goes on at the edge, and leaves the numbers free.
    for (const [colour, w] of [["#0a101aa0", 4], ["#ffd697", 2]]) {
      pen.fillStyle = colour;
      pen.fillRect(mid - w / 2, foot + 3, w, band - foot - 3);
    }
  }

  return {
    // How many pixels a year takes.
    get pixels() { return pixels; },
    // The event that a year on the rule means, if there is one within so many pixels. The rule does
    // not show them, but whoever comes close arrives on its day and reads its name.
    beside: (year, far) => events.filter((e) => abs(e.at - year) * pixels < far).sort((a, b) => abs(a.at - year) - abs(b.at - year))[0],
    // [ and ] go back and on by a year, with shift by a month.
    key(e) {
      const way = { BracketLeft: -1, BracketRight: 1 }[e.code] ?? { "[": -1, "{": -1, "]": 1, "}": 1 }[e.key];
      if (!way) return false;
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
    // Every frame, with the year under the needle.
    run(year) {
      shown = year;
      measure();
      const key = [shown.toFixed(4), when.now === when.goal || when.now, wide].join();
      if (key === told || !wide) return;
      told = key;
      paint();
    },
    show,
  };
}
