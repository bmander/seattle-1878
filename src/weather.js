// The weather over the town at every hour, by python3 -m seattle.tools.weather: from the
// diaries of Olympia and Esquimalt, a reanalysis of old barometers and the hours of later days
// that were like them. Everything that asks about cloud, rain or warmth asks here.
import { clamp, smooth } from "./maths.js";
import { FIRST, dayOf, decimal } from "./time.js";

const { floor, max, min } = Math;
const LATE = 2.334 / 15; // hours of the sun behind the clock of the file
const FORCE = [0, 0.09, 0.2, 0.42, 0.72, 1]; // of the rain, by the numbers of the file
let book = null;

// Without the file every day is clear, and nobody knows how warm.
export function weather(bytes) {
  if (!bytes) return (book = null);
  // Of 48 bytes for each day, three tables have eight and the last one has 24.
  const eight = bytes.length / 6, table = (k) => bytes.subarray(k * eight, (k + 1) * eight);
  const warm = table(1).slice();
  for (let i = 1; i < eight; i++) warm[i] += warm[i - 1];
  book = { cloud: table(0), warm, lies: table(2), falls: bytes.subarray(3 * eight) };
}
// Between the middles of two entries that have so many hours each.
function between(list, at, long, of = (v) => v) {
  const t = (at * 24 + LATE) / long - 0.5, i = clamp(floor(t), 0, list.length - 2), f = clamp(t - i);
  return of(list[i]) * (1 - f) + of(list[i + 1]) * f;
}
// The share of the sky under cloud on a day, at a share of its hours.
export function cloud(day, u) {
  return book ? between(book.cloud, day + u, 3) / 100 : 0;
}
// How hard it rains or snows then.
export function rain(day, u) {
  return book ? between(book.falls, day + u, 1, dry) : 0;
}
const dry = (code) => FORCE[code & 7], flakes = (code) => (code & 8 ? FORCE[code & 7] : 0), drops = (code) => (code & 8 ? 0 : FORCE[code & 7]), foggy = (code) => +(code > 15);
export const CLEAR = { cloud: 0, rain: 0, snow: 0, fog: 0, wet: 0, lies: 0, warm: null };
// All that is known of an hour, in days like those of when.at. Shares from 0 to 1: cloud, how
// hard it rains or snows and how much of that is snow, fog, how wet the ground still is and how
// much of it lies under snow. Degrees Celsius.
export function weatherAt(at) {
  if (!book) return CLEAR;
  const { falls } = book, rain = between(falls, at, 1, dry);
  let wet = 0;
  for (let h = 0; h < 5; h++) wet = max(wet, min(1, 5 * between(falls, at - h / 24, 1, drops)) * (1 - h / 5));
  return {
    cloud: cloud(at, 0), rain, snow: rain > 0 ? between(falls, at, 1, flakes) / rain : 0, fog: between(falls, at, 1, foggy), wet,
    // Ten millimetres of water make about ten centimetres of snow.
    lies: 1 - Math.exp(-between(book.lies, at, 3) / 7),
    warm: between(book.warm, at, 3) / 4 - 25,
  };
}
// How far the clouds close the sky. Up to three quarters of it they leave gaps.
export const closed = (cover) => smooth(0.74, 0.98, cover);
// Whether nothing is in the way of a sky as it was painted.
export const fair = (w) => !closed(w.cloud) && !w.rain && !w.fog && !w.wet && w.lies < 0.01;

// The one thing to say about an hour, for the word and the drawing.
export const kind = ({ cloud, rain, snow, fog }) => rain > 0.04 ? (snow > 0.5 ? "snow" : "rain") : fog > 0.5 ? "fog" : cloud < 0.4 ? "clear" : cloud < 0.72 ? "some" : "cloud";
export function inWords(w) {
  const { cloud, rain } = w, hard = rain > 0.85 ? 3 : rain > 0.57 ? 2 : rain > 0.3 ? 1 : 0;
  return {
    snow: ["Light snow", "Light snow", "Snow", "Heavy snow"][hard], rain: ["Drizzle", "Light rain", "Rain", "Heavy rain"][hard], fog: "Fog",
    clear: cloud < 0.15 ? "Clear" : "Fair", some: "Partly cloudy", cloud: cloud < 0.93 ? "Cloudy" : "Overcast",
  }[kind(w)];
}
// What the numbers of a day rest on. The first diary of Olympia is of 1 July 1877.
const LENT = dayOf(1856), LOANED = dayOf(1894), TWELVE = 12, OLYMPIA = dayOf(decimal("1877-07-01")), ESQUIMALT = dayOf(decimal("1872-01-01"));
// The day whose weather another one has, whole: twelve years later for those before 1856, and as
// many earlier from 1894 on. Null for a day that has its own. See lent() and loaned() in weather.py.
export function lender(at) {
  if (at >= LENT && at < LOANED) return null;
  const from = Date.UTC(FIRST, 0, 1), d = new Date(from + Math.floor(at) * 864e5);
  return (Date.UTC(d.getUTCFullYear() + (at < LENT ? TWELVE : -TWELVE), d.getUTCMonth(), d.getUTCDate()) - from) / 864e5;
}
export const source = (at) => at >= LOANED ? "Borrowed from twelve years earlier. Nothing is worked out for the years after 1893"
  : at >= OLYMPIA ? "Worked out from the weather diary of Olympia"
  : at >= ESQUIMALT ? "Worked out from the weather diary of Esquimalt, across the strait"
  : at >= LENT ? "Worked out from old barometer readings, before any diary"
  : "Borrowed from twelve years later. Nothing is worked out for the years before 1856";
