// The date of the walk, in decimal years. Everything that changes with it asks
// here, and nothing else keeps a date of its own.
export const FIRST = 1859, LAST = 1893.5, WALK = 1878.33, FIRE = 1889.43;

// Trains, ships, smoke and the sounds of the evening belong to the time around the walk.
export const evening = (year) => year >= 1877.5 && year < 1879.5;

// The dates that decide most lives, and the marks on the slider.
export const events = [
  { at: WALK, day: true, name: "The walk", short: "1878", about: "1 May 1878, the evening of the walk" },
  { at: 1884.6, name: "Map of 1884", short: "1884", about: "Sanborn map of August 1884" },
  { at: 1888.27, name: "Map of 1888", short: "1888", about: "Sanborn map of April 1888" },
  { at: FIRE, day: true, name: "Great Fire", short: "Fire", about: "The Great Fire of 6 June 1889" },
  { at: 1890.95, name: "Koch’s view", short: "Koch", about: "Augustus Koch’s view, about December 1890" },
  { at: LAST, name: "Map of 1893", short: "1893", about: "Sanborn map of 1893" },
];

export const within = (year) => Math.max(FIRST, Math.min(LAST, year));
const known = Number.isFinite;

// First and last date of a life: the best estimates, else the middle of the
// bounds, else the one bound that is known. Without any it was always there.
export function span(life) {
  const end = (best, [a, b] = [], open) => known(best) ? best
    : known(a) && known(b) ? (a + b) / 2 : known(a) ? a : known(b) ? b : open;
  const from = end(life?.start, life?.built ?? undefined, -Infinity), to = end(life?.end, life?.gone ?? undefined, Infinity);
  // What still stands on the last map has no end within reach of the slider.
  return [from <= FIRST ? -Infinity : from, to >= LAST ? Infinity : to];
}
// Gone on the very day that it ends, so that the fire leaves nothing standing.
export function alive(life, year) {
  const [start, end] = span(life);
  return start <= year && year < end;
}

const listeners = new Set();
let now = WALK, goal = WALK, turn = 0;
function tell(year) {
  if (year === now) return;
  now = year;
  for (const fn of listeners) fn(now);
}
export const when = {
  get now() { return now; },
  // Where a glide through the years is heading.
  get goal() { return goal; },
  set(year, { animate = false } = {}) {
    if (!known(year)) return;
    goal = Math.round(within(year) * 1e4) / 1e4;
    const mine = ++turn, from = now, to = goal;
    if (!animate || from === to || typeof requestAnimationFrame === "undefined") return tell(to);
    const long = 350 + Math.min(850, 90 * Math.abs(to - from));
    let begun;
    const step = (t) => {
      if (mine !== turn) return;
      begun ??= t;
      const s = Math.min(1, (t - begun) / long);
      tell(s === 1 ? to : from + (to - from) * s * s * (3 - 2 * s));
      if (s < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },
  // Calls fn with the date after each change. Returns a function that stops it.
  on(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};

const MONTHS = "January February March April May June July August September October November December".split(" ");
function calendar(year) {
  const whole = Math.floor(year + 1e-9), first = Date.UTC(whole, 0, 1);
  const days = (Date.UTC(whole + 1, 0, 1) - first) / 864e5;
  return new Date(first + Math.floor((year - whole) * days + 1e-6) * 864e5);
}
// "6 June 1889", "June 1889" and "about 1884".
export function day(year) {
  const d = calendar(year);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
export function month(year) {
  const d = calendar(year);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
// When a photograph was taken, as closely as its bounds allow: "September 1881", "1878" or "1870–1872".
export function taken({ taken: [a, b] = [], best }) {
  if (!known(a)) return known(b) ? "By " + Math.floor(b - 0.005) : "Undated";
  if (!known(b)) return Math.floor(a) + " or later";
  if (b - a < 0.1) return best === FIRE ? day(best) : month(best);
  const from = Math.floor(a + 1e-9), to = Math.floor(b - 0.005);
  return from === to ? String(from) : `${from}–${to}`;
}
export const about = (year) => "about " + Math.floor(year + 1e-9);
// Decimal year of a date like 1878-05-01.
export function decimal(text) {
  const [y, m = 1, d = 1] = text.split("-").map(Number);
  const first = Date.UTC(y, 0, 1), last = Date.UTC(y + 1, 0, 1);
  return y + (Date.UTC(y, m - 1, d) - first) / (last - first);
}

// One end of a life in words. A date is given as closely as it is known.
function edge(best, [a, b] = [], open) {
  const fine = known(a) && known(b) && b - a < 0.05;
  if (fine) return b === FIRE ? "in the fire of 6 June 1889" : "in " + month(b);
  const year = (v) => Math.floor(v + 1e-9);
  const range = known(a) && known(b) ? (year(a) === year(b) ? "in " + year(a) : `between ${year(a)} and ${year(b)}`)
    : known(b) ? "by " + year(b) : known(a) ? "after " + year(a) : "";
  if (known(best)) return about(best) + (range && !range.startsWith("in ") ? `, ${range}` : "");
  return range || open;
}
export function lifeWords(life) {
  if (!life) return { built: "", gone: "" };
  const [last, after] = life.gone ?? [];
  const stays = !known(after) && !(known(life.end) && life.end !== LAST);
  return {
    // A record that follows a building of the 1878 model has the first year of that one.
    built: "Built " + (known(life.since) ? edge(life.since) : edge(life.start, life.built ?? undefined, "at an unknown date")),
    gone: !stays ? "Gone " + edge(life.end, life.gone ?? undefined, "")
      : last >= LAST ? "Still there in 1893" : known(last) ? `Still there in ${Math.floor(last + 1e-9)}, its end is not known` : "",
  };
}
