// How precisely each building is known: its place, its size and its height, each in metres, and
// whether it stood in a year. What it rests on comes from its record, and how good
// that is from data/precision.json and from what measure() finds in the records.
import { readFileSync, readdirSync } from "node:fs";
import { boxOf, sites1878, stands } from "../footprints.js";
import { detailOf, evidenceOf, usual } from "./detail.mjs";
import { frame, plan } from "../later/plan.js";
import { covered, oldMaps } from "../survey/oldMaps.js";
import { editions } from "../survey/sanborn.js";
import { span } from "../time.js";
import { FIRE, MAPPED, SUMMER } from "../years.js";

const { abs, hypot, max, min } = Math;
const known = Number.isFinite;
const json = (file) => JSON.parse(readFileSync(file, "utf8"));
export const rules = json("data/precision.json");
export const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const photograph = (word) => ["photograph", "photo", "view"].includes(word);
const SECOND = oldMaps.find((m) => m.id === "1888").at;
// Whether an insurance map shows a place, of all of them or of those that `when` allows.
export const surveyed = (sheets, at, when = () => true) => editions.some((year) => when(year) && covered(sheets, year, at));
// Whether a place is in a box or within a metre of it.
export const onto = ([l, b, r, t], [x, y]) => x > l - 1 && x < r + 1 && y > b - 1 && y < t + 1;

export const areaOf = (shape) => abs(shape.reduce((sum, [x, y], i) => { const [a, b] = shape[(i + 1) % shape.length]; return sum + x * b - a * y; }, 0)) / 2;

// What the records say about the rules and the maps that they use: how far the rule for heights
// misses the ridges that photographs give, how far the insurance maps are from buildings placed by
// photographs, and how fast houses went between the maps of 1888 and 1893 outside the fire.
export function measure(records, sources) {
  const ridges = [], off = [], wide = [];
  const traced = Object.fromEntries([1888, 1893].map((year) => [year, json(`data/later/traced/${year}.json`).map(([, , p]) => {
    const [l, b, r, t] = boxOf(Array.from({ length: p.length / 2 }, (_, i) => [p[2 * i], p[2 * i + 1]]));
    return { x: (l + r) / 2, y: (b + t) / 2, w: r - l, d: t - b };
  })]));
  for (const r of records) {
    const source = sources.get(r.id), evidence = evidenceOf(source), { maps = [] } = source;
    if (photograph(evidence.shape) && r.wall && r.rise) {
      const rule = plan({ ...r, wall: undefined, rise: undefined });
      ridges.push(abs(rule.high + rule.rise - r.wall - r.rise));
    }
    if (!photograph(evidence.place)) continue;
    const q = frame(r), c = abs(q.c), s = abs(q.s), w = q.w * c + q.d * s, d = q.w * s + q.d * c;
    // Most records know their own outline. The nearest one of about the same size stands in for the others.
    const like = (t) => abs(t.w - w) < 0.35 * w && abs(t.d - d) < 0.35 * d, own = source.trace && traced[source.trace[0]]?.[source.trace[1]];
    const same = own ? [own].filter(like) : maps.flatMap((year) => traced[year] ?? []).filter((t) => like(t) && hypot(t.x - q.x, t.y - q.y) < 15);
    const best = same.sort((a, b) => hypot(a.x - q.x, a.y - q.y) - hypot(b.x - q.x, b.y - q.y))[0];
    if (best) off.push(hypot(best.x - q.x, best.y - q.y)), wide.push(hypot(best.w - w, best.d - d) / Math.SQRT2);
  }
  // By the ground they covered, so that sheds count for little.
  let stood = 0, went = 0;
  for (const r of records) {
    const [, built] = r.built ?? [], [last, gone] = r.gone ?? [];
    if (!known(built) || built > SECOND || !(last >= SECOND) || gone === FIRE) continue;
    const { w, d } = frame(r);
    stood += w * d;
    if (known(gone) && gone <= MAPPED) went += w * d;
  }
  return { ridge: middle(ridges), map: { place: middle(off), size: middle(wide) }, turnover: -Math.log(1 - went / stood) / (MAPPED - SECOND), from: { ridge: ridges.length, map: off.length } };
}

// The error of a view at a place: the middle one of its five nearest corners.
export function viewError(ties) {
  const of = Object.groupBy(ties, (t) => t.map);
  return ([x, y], map) => {
    // Asked for every few metres of street, so nothing is sorted but the five.
    const best = [];
    for (const { at, error } of of[map]) {
      const far = (at[0] - x) ** 2 + (at[1] - y) ** 2;
      if (best.length === 5 && far >= best[4][0]) continue;
      best.splice(best.findLastIndex(([d]) => d <= far) + 1, 0, [far, error]);
      best.length = min(best.length, 5);
    }
    return middle(best.map(([, error]) => error));
  };
}

// How likely the scene is wrong about a building in a year: that it shows one that was not there,
// or leaves one out. Between two bounds each day is as likely as another, and what nobody has
// followed after a date goes as fast as others went, see measure().
export function doubt(life, year, turnover, [from, to] = span(life)) {
  const [a, b] = life?.built ?? [], [c, d] = life?.gone ?? [];
  const last = known(b) ? b : from, first = known(a) ? a : min(last, from, 1852.8);
  const built = year >= last ? 1 : year <= first ? 0 : (year - first) / (last - first);
  const gone = !known(c) || year <= c ? 0 : known(d) ? min(1, d > c ? (year - c) / (d - c) : 1) : 1 - Math.exp(-turnover * (year - c));
  const there = built * (1 - gone);
  return from <= year && year < to ? 1 - there : there;
}

// The error of a building in a year, with the chance that it did not stand there or did unseen. Then
// the error is the house itself. Null if the scene is right to leave it out. `late` says that the
// dates weigh more than the rest.
export function inYear({ row, life, error, area }, year, turnover) {
  const there = stands(row, year), wrong = year < SUMMER + 1 && there ? 0 : doubt(life, year, turnover, [row.from, row.to]);
  if (!there) return wrong < 0.05 ? null : { there, share: wrong, metres: Math.sqrt(area), late: true };
  return { there, share: 1, metres: Math.sqrt((1 - wrong) * error ** 2 + wrong * area), late: wrong * area > (1 - wrong) * error ** 2 };
}

// Every building with the error of each of its parts. `town` is that of footprints.js, `sources`
// the records as they are in data/, by id, `points` the network and `parts` what parts.mjs counts.
export function appraise({ city, records, sources, town, points, ties, sheets, measured, parts: made }) {
  const houses = Object.assign({}, ...readdirSync("data/houses").filter((f) => f.endsWith(".json")).map((f) => json("data/houses/" + f)));
  const files = (id) => { try { return json(`data/buildings/${id}.json`); } catch { return null; } };
  const near = viewError(ties), value = ([metres]) => metres, { photograph: seen, guess } = rules, users = new Map();
  for (const { model } of records) if (model) users.set(model, (users.get(model) ?? 0) + 1);
  const control = points.filter((p) => p.error !== null);
  function parts({ evidence: e, at, view, measuredHeight, mapped }) {
    const map = mapped ? measured.map.place : value(rules.unsurveyed);
    return {
      place: photograph(e.place) ? value(seen.place) : e.place === "map" ? map : e.place === "print" ? near(at, view) : value(guess.place),
      size: photograph(e.size) ? value(seen.size) : e.size === "map" && mapped ? measured.map.size : value(guess.size),
      height: photograph(e.shape) && measuredHeight ? value(seen.height) : photograph(e.shape) || (mapped && e.place === "map") ? measured.ridge : value(guess.height),
    };
  }
  const rows = [];
  function add(id, life, facts, detail, own) {
    const row = town.byId(id);
    if (!row || row.ground) return;
    const mapped = surveyed(sheets, row.at, (year) => row.from <= year + 1 && row.to > year);
    const errors = parts({ ...facts, at: row.at, mapped });
    // A solved point on the building fixes its place, if the building stood when it was photographed.
    // What stood on the lot before or after has points of its own.
    const on = control.filter(({ at, photos }) => onto(row.box, at) && photos.some((q) => stands(row, city.cameras[q].best)));
    if (on.length) errors.place = min(errors.place, ...on.map((p) => p.error));
    const error = hypot(...Object.values(errors)), [weakest] = Object.entries(errors).sort((x, y) => y[1] - x[1])[0];
    rows.push({ row, life, error, weakest, detail, model: own, area: max(1, row.shapes.reduce((sum, s) => sum + areaOf(s), 0)) });
  }
  for (const s of sites1878(city)) {
    const house = houses[s.id];
    if (house) {
      add(s.id, s.life, { evidence: house.evidence, view: "glover", measuredHeight: known(house.wall) }, detailOf(house), false);
      continue;
    }
    // The register: a "control" stands on points of the survey, an "estimate" is drawn after
    // photographs with a distance that somebody assumed.
    const file = files(s.id), firm = !!file || s.stage === "control";
    add(s.id, s.life, { evidence: { place: firm ? "photograph" : "map", size: firm ? "photograph" : "map", shape: "photograph" }, view: "glover", measuredHeight: firm }, made.buildings[s.id] ?? 0, true);
  }
  for (const r of records) {
    const source = sources.get(r.id), evidence = evidenceOf(source);
    add(r.id, r, { evidence, view: "koch", measuredHeight: known(r.wall) || !!r.model }, detailOf(source, made.buildings[r.id] ?? 0, users.get(r.model)), !!r.model && users.get(r.model) === 1 && photograph(evidence.shape));
  }
  // What a building of its size has where somebody made a model of it. With half as much it has a
  // look of its own, and with less it is a stock house.
  const wanted = usual(rows.filter((h) => h.model).map((h) => [h.area, h.detail]));
  for (const h of rows) (h.wanted = wanted(h.area)), (h.own = h.detail >= h.wanted / 2);
  return rows;
}
