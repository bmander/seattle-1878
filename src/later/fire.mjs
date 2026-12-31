// When each building went in the great fire of 6 June 1889. The build asks here and writes the
// time into the records and into the town of 1878, so the page knows only the ends of their lives.
// data/later/fire.json has the hours at which the fire is known to have been at a place.
import { readFileSync } from "node:fs";
import { reaching } from "../burning.js";
import { within } from "../outskirts.js";
import { FIRE, span, yearAt } from "../time.js";

const { hypot, max, min, round } = Math;
export const fire = JSON.parse(readFileSync("data/later/fire.json", "utf8"));
const pairs = (list) => list.flatMap((_, i) => (i % 2 ? [] : [[list[i], list[i + 1]]]));
const ring = pairs(fire.outline.flat());
export const burnt = within(ring);

// Between the places the hour is as smooth as it can be and still right at each of them. Every
// place weighs with its distance, and the weights of all add up to nothing, so that far away the
// hour tends to a mean one. Gauss finds the weights.
const reached = fire.reached, hours = reached.map((q) => q.hour), first = min(...hours), last = max(...hours);
const weights = (() => {
  const n = reached.length, rows = reached.map(({ at: [x, y], hour }) => [...reached.map(({ at: [u, v] }) => hypot(x - u, y - v)), 1, hour]);
  rows.push([...reached.map(() => 1), 0, 0]);
  for (let i = 0; i <= n; i++) {
    let best = i;
    for (let j = i + 1; j <= n; j++) if (Math.abs(rows[j][i]) > Math.abs(rows[best][i])) best = j;
    [rows[i], rows[best]] = [rows[best], rows[i]];
    for (let j = 0; j <= n; j++) if (j !== i) {
      const share = rows[j][i] / rows[i][i];
      if (share) for (let k = i; k <= n + 1; k++) rows[j][k] -= share * rows[i][k];
    }
  }
  return rows.map((row, i) => row[n + 1] / row[i]);
})();
// What the page needs to know the hours of the ground, see burning.js. The outline is for buildings. On the
// water and in the yard of the railways everything of that date burnt, also what lay a little outside of it.
export const front = {
  reached: reached.map(({ at }, i) => [...at, weights[i]]), mean: weights.at(-1), first, last, after: fire.falls.ground, ring, more: [[-930, -1260, -540, 60], [-560, -1300, -290, -1040]],
};
export const caught = reaching(front);
// Brick stood longer than wood.
export const falls = (x, y, walls) => caught(x, y) + (/brick|stone/.test(walls) ? fire.falls.brick : fire.falls.frame);

// The middle of what a record covers.
export function middle({ at, outline }) {
  if (at) return at;
  const points = pairs(outline);
  let area = 0, x = 0, y = 0;
  points.forEach(([a, b], i) => {
    const [c, d] = points[(i + 1) % points.length], w = a * d - b * c;
    area += w, x += (a + c) * w, y += (b + d) * w;
  });
  return [x / (3 * area), y / (3 * area)];
}
// As a year with five places, which is five minutes: more is not known, and the index of the town
// packs no longer numbers, see tables.js.
const year = (hour) => round(yearAt(hour) * 1e5) / 1e5;

// What ends in the fire ends in its hour. A ruin, which was built on that day by its bounds, begins
// with the last of the buildings on its ground, or else at the hour of the place.
export function burn(records) {
  const gone = [];
  for (const r of records) {
    const [from, to] = span(r), at = middle(r);
    if (from !== FIRE && to === FIRE && burnt(...at)) r.end = year(falls(...at, r.walls)), gone.push([...at, r.end]);
  }
  for (const r of records) if (span(r)[0] === FIRE && r.built?.[0] === FIRE && r.built[1] === FIRE && burnt(...middle(r))) {
    const at = middle(r), over = r.outline ? within(pairs(r.outline)) : () => false;
    const were = gone.filter(([x, y]) => over(x, y) || hypot(x - at[0], y - at[1]) < 12).map(([, , end]) => end);
    r.start = were.length ? max(...were) : year(falls(...at));
  }
  return records;
}
// The same for the buildings, fences, walks and trees of the town of 1878, before lives.load(). The
// hours for the ground go along.
export function burnTown(city) {
  for (const { life, parts } of [...city.inventory, ...city.place.millPhases.early]) {
    if (!life || !parts?.length || span(life)[1] !== FIRE) continue;
    const at = [0, 1].map((k) => parts.reduce((sum, part) => sum + part[k], 0) / parts.length);
    if (burnt(...at)) life.end = year(falls(...at));
  }
  for (const [id, thing] of Object.entries(city.things ?? {})) {
    if (/^((yard|fence|tree|walk|lamp|poles)@|cover:)/.test(id) && thing.at && thing.life?.[1] === FIRE && burnt(...thing.at)) thing.life = [thing.life[0], year(falls(...thing.at))];
  }
  city.fire = front;
  return city;
}
