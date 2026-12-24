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

// A trip through the years. The slider sets where it goes, and the date follows. It gathers
// speed and brakes by equal factors in equal times, so that near both ends one can tell the
// days apart. It arrives after sunset, in the evening of the walk. In days from FIRST on.
export const YEAR = 365.2425;
const RISE = 13, BRAKE = 9; // the factors, as exponents by the second
const SLOW = 0.55; // days a second, at the least
const daysTo = (year) => (year - FIRST) * YEAR, dusk = (year) => Math.floor(daysTo(year) + 1e-6) + 0.83;
export function travel({ days, speed }, goal, dt) {
  const steps = Math.ceil(dt / 0.004), h = dt / steps;
  for (let i = 0; i < steps && days !== goal; i++) {
    const left = goal - days, way = Math.sign(left), far = Math.abs(left);
    if (speed * way < 0) {
      // Slow down before turning round.
      speed *= Math.exp(-2 * RISE * h);
      if (Math.abs(speed) < 3) speed = 0;
    } else {
      // The last day takes its time.
      const brake = far * BRAKE * (0.4 + 0.6 * Math.min(1, far / 2));
      speed = way * Math.max(SLOW, Math.min(brake, (Math.abs(speed) + 0.25) * Math.exp(RISE * h)));
    }
    if (speed * way * h >= far) return { days: goal, speed: 0 };
    days += speed * h;
  }
  return { days, speed };
}

const listeners = new Set();
let now = WALK, goal = WALK, turn = 0, trip = { days: dusk(WALK), speed: 0 }, moving = false, jumps = 0;
function tell(year) {
  if (year === now) return;
  now = year;
  for (const fn of listeners) fn(now);
}
export const when = {
  get now() { return now; },
  // Where a trip through the years is heading.
  get goal() { return goal; },
  // The very time of a trip, in days from FIRST on, and how many of them go by in a second.
  get days() { return trip.days; },
  get speed() { return Math.abs(trip.speed); },
  // Counts the dates that were set at once.
  get jumps() { return jumps; },
  set(year, { animate = false } = {}) {
    if (!known(year)) return;
    goal = Math.round(within(year) * 1e4) / 1e4;
    if (!animate || typeof requestAnimationFrame === "undefined") {
      if (!moving && now === goal) return;
      turn++;
      jumps++;
      moving = false;
      trip = { days: dusk(goal), speed: 0 };
      return tell(goal);
    }
    // A trip under way only gets a new goal.
    if (moving || now === goal) return;
    moving = true;
    const mine = ++turn;
    let last;
    const step = (t) => {
      if (mine !== turn) return;
      const end = dusk(goal);
      trip = travel(trip, end, Math.max(0.001, Math.min(0.1, (t - (last ?? t - 16)) / 1000)));
      last = t;
      moving = trip.days !== end;
      if (moving) requestAnimationFrame(step);
      tell(moving ? within(FIRST + trip.days / YEAR) : goal);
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
