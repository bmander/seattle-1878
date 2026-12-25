// The weather over the town at every hour, by python3 -m seattle.tools.weather: from the
// diaries of Olympia and Esquimalt, a reanalysis of old barometers and the hours of later days
// that were like them. Everything that asks about cloud, rain or warmth asks here.
import { clamp } from "./maths.js";

const { floor, max, min } = Math;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const LATE = 2.334 / 15; // hours of the sun behind the clock of the file
const FORCE = [0, 0.09, 0.2, 0.42, 0.72, 1]; // of the rain, by the numbers of the file
let book = null;

// Without the file every day is clear, and nobody knows how warm.
export function weather(bytes) {
  if (!bytes) return (book = null);
  // Of 48 bytes for each day, three tables have eight and the last one has 24.
  const days = bytes.length / 48, eight = 8 * days, table = (k) => bytes.subarray(k * eight, (k + 1) * eight);
  const summed = (steps) => { let v = 0; return Uint8Array.from(steps, (s) => (v += s)); };
  book = { cloud: table(0), warm: summed(table(1)), lies: table(2), falls: bytes.subarray(3 * eight), days };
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
const dry = (code) => FORCE[code & 7], flakes = (code) => (code & 8 ? FORCE[code & 7] : 0), foggy = (code) => +(code > 15);
// All that is known of an hour, in days like those of when.at. Shares from 0 to 1: cloud, how
// hard it rains or snows and how much of that is snow, fog, how wet the ground still is and how
// much of it lies under snow. Degrees Celsius.
export function weatherAt(at) {
  if (!book) return { cloud: 0, rain: 0, snow: 0, fog: 0, wet: 0, lies: 0, warm: null };
  const { falls } = book, rain = between(falls, at, 1, dry), white = between(falls, at, 1, flakes);
  let wet = 0;
  for (let h = 0; h < 5; h++) wet = max(wet, min(1, 5 * (h ? between(falls, at - h / 24, 1, dry) - between(falls, at - h / 24, 1, flakes) : rain - white)) * (1 - h / 5));
  return {
    cloud: cloud(floor(at), at - floor(at)), rain, snow: rain > 0 ? white / rain : 0, fog: between(falls, at, 1, foggy), wet,
    // Ten millimetres of water make about ten centimetres of snow.
    lies: 1 - Math.exp(-between(book.lies, at, 3) / 7),
    warm: between(book.warm, at, 3) / 4 - 25,
  };
}
// How far the clouds close the sky. Up to three quarters of it they leave gaps.
export const closed = (cover) => smooth(0.74, 0.98, cover);
// Whether nothing is in the way of a sky as it was painted.
export const fair = (w) => !closed(w.cloud) && !w.rain && !w.fog && !w.wet && w.lies < 0.01;

export function inWords({ cloud, rain, snow, fog }) {
  if (rain > 0.04) {
    const hard = rain > 0.85 ? 3 : rain > 0.57 ? 2 : rain > 0.3 ? 1 : 0;
    return snow > 0.5 ? ["Light snow", "Light snow", "Snow", "Heavy snow"][hard] : ["Drizzle", "Light rain", "Rain", "Heavy rain"][hard];
  }
  if (fog > 0.5) return "Fog";
  return cloud < 0.15 ? "Clear" : cloud < 0.4 ? "Fair" : cloud < 0.72 ? "Partly cloudy" : cloud < 0.93 ? "Cloudy" : "Overcast";
}
// What the numbers of a day rest on. The first diary of Olympia is of 1 July 1877.
const since = (y, m) => (Date.UTC(y, m, 1) - Date.UTC(1859, 0, 1)) / 864e5;
const OLYMPIA = since(1877, 6), ESQUIMALT = since(1872, 0);
export const source = (at) => at >= OLYMPIA ? "Worked out from the weather diary of Olympia"
  : at >= ESQUIMALT ? "Worked out from the weather diary of Esquimalt, across the strait"
  : "Worked out from old barometer readings, before any diary";
