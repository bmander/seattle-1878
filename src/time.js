// The date of the walk, in decimal years. Everything that changes with it asks
// here, and nothing else keeps a date of its own. The hour of the day lives here as well.
import { YEAR, hourOf, lightAt } from "./sun.js";
import { FIRE, FIRST, LAST, MAPPED, SUMMER, WALK } from "./years.js";
export { YEAR, FIRE, FIRST, LAST, MAPPED, SUMMER, WALK };

// Trains, ships, smoke and the sounds of the evening belong to the time around the walk.
export const evening = (year) => year >= 1877.5 && year < 1879.5;
// The last coal came over the lakes on 29 January 1878. On the next day the lake railway is closed, and its engine
// and its cars are gone. See docs/lake-line.md.
export const CLOSED = decimal("1878-01-30");
export const hauls = (year) => evening(year) && year < CLOSED;
// The Ant hauled on the lake railway from the day it opened until she was taken over the lakes to the new tracks at the
// mines. That was in October 1874, and the day is not known. Between her last day and the time around the walk no train
// is shown. Both are rounded as set() rounds a date, so that each is the first moment of its day.
export const OPENED = ["1872-03-22", "1874-10-01"].map((day) => Math.round(decimal(day) * 1e4) / 1e4);
export const opens = (year) => year >= OPENED[0] && year < OPENED[1];

// The dates that decide most lives, and the marks on the slider.
export const events = [
  { at: 1851.6, name: "Dzidzilalich", short: "1851", about: "The summer village of Dzidzilalich, August 1851" },
  { at: 1852.8, name: "First cabins", short: "1852", about: "The first cabins of the settlers, October 1852" },
  { at: 1856 + 25.5 / 366, day: true, name: "Battle of Seattle", short: "1856", about: "The Battle of Seattle, 26 January 1856" },
  { at: WALK, day: true, name: "The first scene", short: "1878", about: "1 May 1878, the evening of the first scene" },
  { at: 1884.6, name: "Map of 1884", short: "1884", about: "Sanborn map of August 1884" },
  { at: 1888.27, name: "Map of 1888", short: "1888", about: "Sanborn map of April 1888" },
  { at: FIRE, day: true, name: "Great Fire", short: "Fire", about: "The Great Fire of 6 June 1889" },
  { at: 1890.95, name: "Koch’s view", short: "Koch", about: "Augustus Koch’s view, about December 1890" },
  { at: MAPPED, name: "Map of 1893", short: "1893", about: "Sanborn map of 1893, the last source for the whole town" },
  { at: 1897 + 197.5 / 365, day: true, name: "Klondike gold", short: "1897", about: "The steamer Portland lands with gold from the Klondike, 17 July 1897" },
  { at: 1903.4, name: "Washington Hotel", short: "1903", about: "The Denny Hotel has opened at last, as the Washington, May 1903" },
];

export const within = (year) => Math.max(SUMMER, Math.min(LAST, year));
const known = Number.isFinite;

// First and last date of a life: the best estimates, else the middle of the
// bounds, else the one bound that is known. Without any it was always there.
// What was last seen at some date and has no known end stays, so that a street
// does not go empty on the day of the last map or view that shows it.
export function span(life) {
  const end = (best, [a, b] = [], open) => known(best) ? best
    : known(a) && known(b) ? (a + b) / 2 : known(a) ? a : known(b) ? b : open;
  const from = end(life?.start, life?.built ?? undefined, -Infinity);
  const to = known(life?.end) || known(life?.gone?.[1]) ? end(life.end, life.gone ?? undefined, Infinity) : Infinity;
  // What still stands on the last map has no end, unless it is known by when it was gone. The
  // records write 1893.6 or 1894 as the end of what nobody has followed any further.
  return [from <= SUMMER ? -Infinity : from, to >= MAPPED && !known(life?.gone?.[1]) ? Infinity : to];
}
// Gone on the very day that it ends, so that the fire leaves nothing standing.
export function alive(life, year) {
  const [start, end] = span(life);
  return start <= year && year < end;
}

// A trip through the years. The slider sets where it goes, and the date follows. It gathers
// speed and brakes by equal factors in equal times, so that near both ends one can tell the
// days apart. It arrives after sunset, in the evening of the walk. In days from FIRST on.
const RISE = 13, BRAKE = 9; // the factors, as exponents by the second
const SLOW = 0.55; // days a second, at the least
const daysTo = (year) => (year - FIRST) * YEAR;
// Days of the calendar since the first of the slider, and the date that stands for a day. The
// events keep their own date, so that whoever goes a day on and back is at the walk again.
// A date that is set is rounded to four places, and may lie a little before the day it means.
const start = Date.UTC(FIRST, 0, 1);
export const dayOf = (year) => Math.round((calendar(year + 6e-5) - start) / 864e5);
export function yearOf(day) {
  const event = events.find((e) => dayOf(e.at) === day);
  if (event) return event.at;
  const at = start + day * 864e5, y = new Date(at).getUTCFullYear(), first = Date.UTC(y, 0, 1);
  return y + ((at - first) / 864e5 + 0.5) / ((Date.UTC(y + 1, 0, 1) - first) / 864e5);
}
// The still evening in which the walk begins, just after sunset. What counts for the picture
// is how far the sun is down, see sun.js: at another date the clock shows another time.
export const HOUR = 0.83 * 24;
export const EVENING = Object.freeze(lightAt(dayOf(WALK), HOUR));
const arrival = (year, light) => Math.floor(daysTo(year) + 1e-6) + hourOf(dayOf(year), light) / 24;
export const dusk = (year) => arrival(year, EVENING);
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

// The day of the great fire is the only one on which the town changes by the hour. What burnt has
// an end that is good to the minute, see later/fire.mjs, and asks when.clock. Everything else asks
// when.now, which has only three dates on this day: before the alarm, during the fire, and FIRE
// itself late in the evening, when all that burnt is gone. So streets, cars and ships are not laid
// out again with every minute. Where on the ground the fire has passed already, burning.js knows.
const BURNT = dayOf(FIRE), DAYS = 365, whole = Math.floor(FIRE);
export const ALARM = 14.75, CALM = 1889.4275, ABLAZE = 1889.4291;
const DAWN = Math.floor((FIRE - whole) * DAYS), OVER = ((FIRE - whole) * DAYS - DAWN) * 24;
// The year of an hour on that day, and the hour of such a year or null.
export const yearAt = (hour) => whole + (DAWN + hour / 24) / DAYS;
export function hourAt(year) {
  const hour = ((year - whole) * DAYS - DAWN) * 24;
  return hour >= 0 && hour < 24 ? hour : null;
}
const datedAt = (hour) => hour < ALARM ? CALM : hour < OVER - 1e-6 ? ABLAZE : FIRE;

const listeners = new Set();
let keeper = null;
// light is how high the sun stands, before or after noon. A date that is set keeps it.
let now = WALK, goal = WALK, light = EVENING, hour = hourOf(dayOf(WALK), EVENING), glide = null;
let trip = { days: dusk(WALK), speed: 0 }, moves = 0, travels = 0, held = -Infinity;
let clock = WALK, moment = null; // the date to the minute, and that of a photograph of the fire
export const still = () => !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
const first = dayOf(SUMMER), last = dayOf(LAST);
const bars = (day) => day !== dayOf(goal) && !!keeper?.(day);
// Sets out for a day. The answer is false if somebody bars the way.
function leaves(day) {
  if (bars(day)) return false;
  if (day !== dayOf(goal)) travels++;
  return true;
}
function timed() {
  if (now !== goal || dayOf(goal) !== BURNT) return now;
  return moment ?? Math.min(FIRE, yearAt(Math.floor(hour * 60 + 1e-6) / 60));
}
function tell(year) {
  const before = clock, same = year === now;
  now = year;
  clock = timed();
  if (same && clock === before) return;
  for (const fn of listeners) fn(now);
}
// Sets a day and an hour in one number. Only this changes the light. With passes the time only goes by.
function aim(at, passes = false) {
  at = Math.max(first, Math.min(last + 1 - 1e-6, at));
  const day = Math.floor(at);
  hour = (at - day) * 24;
  light = lightAt(day, hour);
  if (day === BURNT) {
    if (!passes || day !== dayOf(goal)) moment = null;
    if (moment === null) goal = datedAt(hour);
  } else if (day !== dayOf(goal)) goal = Math.round(within(yearOf(day)) * 1e4) / 1e4;
}
// Goes there at once.
function turn(at, passes) {
  aim(at, passes);
  trip = { days: arrival(goal, light), speed: 0 };
  tell(goal);
}
export const when = {
  get now() { return now; },
  // The same to the minute on the day of the great fire. The buildings ask this one.
  get clock() { return clock; },
  // Where a trip through the years is heading.
  get goal() { return goal; },
  // The very time of a trip, in days from FIRST on, and how many of them go by in a second.
  get days() { return trip.days; },
  get speed() { return Math.abs(trip.speed); },
  // The day of the calendar with the hour as its fraction, and the hour by itself.
  get at() { return dayOf(goal) + hour / 24; },
  get hour() { return hour; },
  get evening() { return light.after && Math.abs(light.level - EVENING.level) < 1e-3; },
  // Whether the hours glide to where to() sent them.
  get gliding() { return !!glide; },
  // How often somebody has set the date or the hour. The time that passes does not count.
  get moves() { return moves; },
  // How often somebody has gone to another day. Days that pass, by the clock or over some work, do not count.
  get travels() { return travels; },
  // Goes to a date at once, or animated by a trip that step takes on. A trip under way
  // only gets a new goal. With reduced motion every date changes at once.
  // With passes the days go by over some work. Else it is a journey, and the answer is false if
  // somebody bars the way. On the day of the great fire the hour says what still stands. With exact
  // the date does, like that of a photograph, until somebody sets another hour.
  set(year, { animate = false, passes = false, exact = false } = {}) {
    if (!known(year)) return;
    if (!passes && !leaves(dayOf(within(year)))) return false;
    moves++;
    glide = null;
    goal = Math.round(within(year) * 1e4) / 1e4;
    hour = hourOf(dayOf(goal), light);
    moment = null;
    if (dayOf(goal) === BURNT) {
      if (exact) moment = year;
      else goal = datedAt(hour);
    }
    if (animate && !still()) return;
    trip = { days: arrival(goal, light), speed: 0 };
    tell(goal);
  },
  // Goes to a time like that of at: the whole part is the day, the rest its hour. With follows
  // only the goal goes there if it is some days away, and the date comes after it as on a trip.
  to(at, { animate = false, follows = false } = {}) {
    if (!known(at)) return;
    if (!leaves(Math.floor(Math.max(first, Math.min(last, at))))) return false;
    const from = this.at;
    moves++;
    glide = null;
    if (follows && !still() && (now !== goal || Math.abs(at - from) > 1.5)) return aim(at);
    if (!animate || still() || now !== goal || at === from) return turn(at);
    glide = { from, to: at, t: 0, long: Math.min(3.4, 0.8 + 1.7 * Math.abs(at - from)) };
  },
  // One who can keep the date where it is: keep(day) gets the day that somebody wants to go to, as
  // that of dayOf, says why it may not be, and answers whether that is so. The hours of a day are free, and so is
  // the time that passes. Whoever goes to a date and a place looks at the answer of set(), or asks barred() before.
  guard(keep) { keeper = keep; },
  barred: (year) => bars(dayOf(within(year))),
  // The still evening of the date.
  rest() {
    light = EVENING;
    this.set(goal);
  },
  // Lets so many seconds of the town go by. A glide or a trip under way ends later by as much.
  pass(seconds) {
    if (!(seconds > 0)) return;
    const days = seconds / 86400;
    if (glide) {
      glide.from += days;
      glide.to += days;
    } else if (now !== goal) aim(this.at + days, true);
    else turn(this.at + days, true);
  },
  // No trip goes back beyond this year for now, because the page still fetches what stood before.
  // It stands there and goes on later. -Infinity lets it pass.
  hold(year) {
    held = Number.isFinite(year) ? daysTo(year) : -Infinity;
  },
  // Takes a trip on by dt seconds.
  step(dt) {
    if (glide) {
      const { from, to, long } = glide, t = Math.min(1, (glide.t += dt) / long);
      turn(from + (to - from) * t * t * (3 - 2 * t));
      if (t === 1) glide = null;
      return;
    }
    const end = arrival(goal, light);
    if (now === goal && trip.days === end) return;
    const before = trip.days;
    trip = travel(trip, end, dt);
    if (trip.days < held && before >= held) trip = { days: held, speed: 0 };
    if (trip.days === end) return tell(goal);
    // The hour of the arrival is no part of a date, so on the way it must not carry the date past
    // the goal, nor back behind where it was. Else the fire would be over before one gets there.
    const year = within(FIRST + trip.days / YEAR);
    tell(end > trip.days ? Math.max(now, Math.min(year, goal - 1e-6)) : Math.min(now, Math.max(year, goal + 1e-6)));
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
const WEEK = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
// "Wed 1 May" of a day like that of when.at.
export function weekday(day) {
  const d = new Date(start + Math.floor(day) * 864e5);
  return `${WEEK[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}
// "Wed 1 May 1878", of the same.
export const fullday = (day) => `${weekday(day)} ${new Date(start + Math.floor(day) * 864e5).getUTCFullYear()}`;
// An hour that shadows tell, which is good to some ten minutes.
export const tens = (hour) => Math.round(hour * 6) / 6;
// "7:55 pm", of an hour.
export function oclock(hour) {
  const m = Math.floor((hour * 60 + 1e-6) % 1440), h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}
// "1889-06-06", which decimal reads.
export const iso = (year) => calendar(year + 1e-5).toISOString().slice(0, 10);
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
  if (b - a < 0.1) return day(best) === day(FIRE) ? day(best) : month(best);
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
  if (fine) {
    const at = b === FIRE && known(best) && best < FIRE - 1e-6 ? hourAt(best) : null;
    // To ten minutes, for no more is known of most of them.
    return b === FIRE ? "in the fire of 6 June 1889" + (at === null ? "" : `, about ${oclock(tens(at))}`) : "in " + month(b);
  }
  const year = (v) => Math.floor(v + 1e-9);
  const range = known(a) && known(b) ? (year(a) === year(b) ? "in " + year(a) : `between ${year(a)} and ${year(b)}`)
    : known(b) ? "by " + year(b) : known(a) ? "after " + year(a) : "";
  if (known(best)) return about(best) + (range && !range.startsWith("in ") ? `, ${range}` : "");
  return range || open;
}
export function lifeWords(life) {
  if (!life) return { built: "", gone: "" };
  const [last, after] = life.gone ?? [];
  const stays = !known(after) && !(known(life.end) && life.end !== MAPPED);
  return {
    // A record that follows a building of the 1878 model has the first year of that one.
    built: "Built " + (known(life.since) ? edge(life.since) : edge(life.start, life.built ?? undefined, "at an unknown date")),
    gone: !stays ? "Gone " + edge(life.end, life.gone ?? undefined, "")
      : last >= MAPPED ? "Still there in 1893" : known(last) ? `Still there in ${Math.floor(last + 1e-9)}, its end is not known` : "",
  };
}
// Both as one line, or nothing.
export function lifeLine(life) {
  const words = Object.values(lifeWords(life)).filter(Boolean).join(". ");
  return words && words + ".";
}
