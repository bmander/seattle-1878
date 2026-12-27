// The year in which the page opens, and the hour if there is one, as its address says, before anything is there. The entry
// and the walk go by it to fetch what that year needs.
import { FIRST, GROWN, LAST, START, START_HOUR, WALK } from "./years.js";

export function asked({ search, hash }) {
  const query = new URLSearchParams(search), spot = new URLSearchParams(hash.slice(1));
  const linked = ["mill", "place", "stop", "photo", "site", "map", "spot", "engine", "car", "station", "year", "hour"].some((k) => query.has(k)) || spot.has("lat");
  if (!linked) return { linked, year: START, hour: START_HOUR };
  const at = +(spot.get("hour") ?? query.get("hour") ?? NaN), hour = at >= 0 && at < 24 ? at : null;
  const year = +(spot.get("year") ?? query.get("year") ?? NaN);
  if (year > FIRST && year <= LAST) return { linked, year, hour };
  // Which day a photograph was taken is not known yet.
  return { linked, year: query.has("photo") ? GROWN : WALK, hour };
}
