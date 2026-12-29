// What people wrote down about the weather of a day, as the archive of NOAA has it, and what the
// weather of the walk rests on that day. The file is by python3 -m seattle.tools.weather diaries.
import { dayOf, decimal, fullday } from "./time.js";
import { inWords, lender, weatherAt } from "./weather.js";

export const PLACES = { Seattle: "in the town", Olympia: "45 miles south", Esquimalt: "75 miles NW" };
const minus = (text) => text.replace("-", "−");
// The observers wrote whole degrees Fahrenheit and hundredths of an inch. The archive has turned them into tenths of a
// degree Celsius and of a millimetre, and into whole millimetres of snow.
const degrees = (v) => [minus(`${Math.round(v * 0.18 + 32)} °F`), minus(`${(v / 10).toFixed(1)} °C`)];
const inches = (mm, places) => (mm ? [`${(mm / 25.4).toFixed(places)} in`, `${mm} mm`] : ["None", ""]);
const ROWS = [
  ["TMAX", "Highest", degrees], ["TMIN", "Lowest", degrees], ["TOBS", "When read", degrees],
  ["PRCP", "Rain and melted snow", (v) => inches(v / 10, 2)], ["SNOW", "Snow that fell", (v) => inches(v, 1)], ["SNWD", "Snow on the ground", (v) => inches(v, 1)],
];
const SEEN = { WT01: "Fog", WT08: "Smoke or haze", WT16: "Rain", WT18: "Snow" };

const entry = (book, place, what, day) => book[place]?.[what]?.[day - book[place].from] ?? null;
// The table of a day: the places with an entry, and rows with a cell for each of them. A cell is the
// number as it was written, the number of the archive and whether the archive doubts it, or null. Null if nobody wrote.
export function written(book, at) {
  const day = Math.floor(at), all = [...ROWS.map(([what]) => what), ...Object.keys(SEEN)];
  const places = Object.keys(book).filter((place) => all.some((what) => entry(book, place, what, day) !== null));
  if (!places.length) return null;
  const rows = ROWS.map(([what, name, words]) => ({
    name, cells: places.map((place) => {
      const e = entry(book, place, what, day);
      if (e === null) return null;
      const [value, measured, failed] = [e].flat(), [text, more] = measured === "T" ? ["Trace", ""] : measured === "P" ? ["Left blank", "taken as none"] : words(value);
      return { text, more, doubted: !!failed };
    }),
  }));
  rows.push({ name: "Seen", cells: places.map((place) => {
    const seen = Object.keys(SEEN).filter((what) => entry(book, place, what, day) !== null).map((what) => SEEN[what]);
    return seen.length ? { text: seen.join(", "), more: "", doubted: false } : null;
  }) });
  return { places, rows: rows.filter(({ cells }) => cells.some(Boolean)) };
}

// Which diary the tool went by for the rain and for the warmth of a day with weather of its own. It leaves
// out what the archive doubts. See past() and warmth() in weather.py.
export function basis(book, at) {
  const day = Math.floor(at), good = (place, ...list) => list.every((what) => { const e = entry(book, place, what, day); return e !== null && ![e].flat()[2]; });
  return {
    hours: ["Seattle", "Olympia", "Esquimalt"].find((place) => good(place, "PRCP")) ?? null,
    warmth: good("Seattle", "TMAX", "TMIN") ? "Seattle" : good("Olympia", "TMAX", "TMIN") ? "Olympia" : good("Esquimalt", "TMIN") ? "Esquimalt" : null,
  };
}
const WALK = dayOf(decimal("1878-05-01")), EVE = dayOf(decimal("1856-01-25"));
// How the weather of the walk came about on a day that has its own.
export function reasons(book, at) {
  const day = Math.floor(at), { hours, warmth } = basis(book, day), air = "a modern reanalysis of old barometer readings";
  const from = (place) => (place ? `the diary of ${place} and ${air}` : air);
  return [
    `Clouds, rain and fog are the hours of the most similar day at the Seattle airport from 1948 to 1978, found by ${from(hours)}.`,
    hours === "Seattle" ? "A day with rain in the record has the hours of one with rain, and a dry day those of a dry one." : "",
    warmth === "Seattle" ? "The highest and lowest temperature are those of the record." : `How warm and how cold it became is reckoned from ${warmth === hours ? "the same" : from(warmth)}.`,
    day === WALK ? "Of the similar days, one was taken with gaps in the evening clouds, as the scene was painted." : "",
    day === EVE || day === EVE + 1 ? "One was taken that fits the account of T. S. Phelps, who was at the Battle of Seattle: the night of January 25 set in overcast and misty, and they fought beneath an overcast sky." : "",
  ].filter(Boolean).join(" ");
}

// The weather of the walk at an hour: a heading, and what else there is to say of it. All of it is inferred.
export function inferred(at) {
  const w = weatherAt(at), share = (v) => `${Math.round(100 * v)}%`, lies = w.lies > 0.01;
  return {
    heading: minus(`${Math.round(w.warm * 1.8 + 32)} °F, `) + inWords(w).toLowerCase() + (lies && !w.snow ? ", snow on the ground" : ""),
    more: minus(`At this hour the scene has ${w.warm.toFixed(1)} °C, clouds over ${share(w.cloud)} of the sky and ${lies ? `snow on ${share(w.lies)} of` : "no snow on"} the ground.`),
  };
}
// What that rests on, in a few words.
export function origin(book, at) {
  const day = Math.floor(at), other = lender(day), { hours, warmth } = basis(book, day), place = hours ?? warmth;
  return other !== null ? `from ${date(other)}, twelve years later`
    : place ? `from the day’s record at ${place}` : "from old barometer readings";
}
// A date without the day of the week.
export const date = (at) => fullday(at).replace(/^\S+ /, "");
