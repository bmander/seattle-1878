// The life of a later house as its corners keep it: two whole numbers of 16 bits, in thousandths
// of a year from 1850 on. That is nine hours, and the great fire went from house to house in
// minutes. So the day of the fire has STEPS numbers for itself, two minutes each, and all that comes
// later moves up by as much. The ground has numbers of its own, see ground/compact.js.
import { FIRE } from "../years.js";

const EPOCH = 1850, END = 65535, FROM = 1889.427, STEPS = 700;
const at = (year) => (year - EPOCH) * 1000, MORE = STEPS - at(FIRE) + at(FROM);
export function houseDay(year) {
  if (year <= FROM) return Math.max(0, at(year));
  if (year < FIRE) return at(FROM) + ((year - FROM) / (FIRE - FROM)) * STEPS;
  return Math.min(END, at(year) + MORE);
}
export const packLife = (year) => Math.round(houseDay(year));
export function yearOfDay(v) {
  const first = at(FROM), last = first + STEPS;
  if (v >= 65000) return Infinity;
  return EPOCH + (v <= first ? v : v < last ? first + ((v - first) / STEPS) * at(FIRE - FROM + EPOCH) : v - MORE) / 1000;
}
