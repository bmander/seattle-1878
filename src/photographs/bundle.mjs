// What photographs.html knows, put together by the build: every photograph with its date, every
// building with a name that one of them shows, and how the town grew behind them.
import { footprints, sites1878, stands } from "../footprints.js";
import { lives } from "../lives.js";
import { prominent } from "../places.js";
import { whole } from "../spare.js";
import { evidence } from "../survey/buildings.js";
import { views } from "../survey/controls.js";
import { researchFor } from "../survey/research.js";
import { lifeWords, taken } from "../time.js";
import { FROM, LAST_PRINT, TO } from "./years.js";
import { takenFrom } from "./where.js";

const finite = (year) => (Number.isFinite(year) ? +year.toFixed(2) : null);

export function photographs({ city, records, sightings }) {
  lives.load(city);
  const town = whole(footprints(city, records)), sites = new Map(sites1878(city).map((s) => [s.id, s])), later = new Map(records.map((r) => [r.id, r]));
  const photos = views.map((q) => {
    const when = city.cameras[q.letter];
    return {
      letter: q.letter, j: q.j, title: q.title, date: taken(when), best: when.best, taken: when.taken, why: when.why,
      aspect: +q.aspect.toFixed(4), cam: q.cam.slice(0, 2).map(Math.round), place: takenFrom(q.cam),
    };
  });
  const index = new Map(photos.map((p, i) => [p.letter, i])), buildings = [];
  for (const [id, rows] of Object.entries(sightings.sites)) {
    // The second number is how much of it nothing hides. It is 0 where the camera stood on the building.
    const seen = rows.filter(([, share]) => share).map(([k, , ...box]) => [index.get(sightings.photos[k]), ...box]);
    const row = town.byId(id);
    if (!seen.length || !row?.named) continue;
    const site = sites.get(id), record = later.get(id), life = site ? site.life : record, { built, gone } = lifeWords(life);
    buildings.push({
      id, name: row.name, at: row.at.map(Math.round), from: finite(row.from), to: finite(row.to),
      life: [built, gone].filter(Boolean).join(". ") + ".",
      text: site ? researchFor(site, evidence(site).points).summary : record.about, why: life?.why, seen,
    });
  }
  const known = new Map(buildings.map((b) => [b.id, b]));
  return {
    photos, buildings,
    // Where to begin: the buildings whose names the map shows from afar, if enough photographs have them.
    first: prominent.filter((id) => known.get(id)?.seen.length > 4).slice(0, 10),
    // How many buildings stood, for every half year.
    growth: Array.from({ length: 2 * (TO - FROM) + 1 }, (_, i) => {
      const year = Math.min(LAST_PRINT, FROM + i / 2);
      return town.rows.filter((r) => stands(r, year)).length;
    }),
  };
}
