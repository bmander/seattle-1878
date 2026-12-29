// Works out all that the page and `npm run precision` know of the precision of the scene: the map,
// the control points, the ratings of the photographs and where work would help the most.
import { readFileSync, readdirSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fromScene, northUp } from "../coords.js";
import { footprints } from "../footprints.js";
import { read } from "../later/ground/bake.js";
import { lives } from "../lives.js";
import { whole } from "../spare.js";
import { views } from "../survey/controls.js";
import { pack, unpack } from "../survey/pointing.js";
import { appraise, inYear, measure, middle, viewError } from "./buildings.mjs";
import { CELL, GRID, YEARS, chart, districts } from "./map.mjs";
import { marked, tied } from "./network.mjs";
import { FITTED, about, rate } from "./ratings.mjs";
import { partNames } from "./scale.js";

const open = (file) => { let data = readFileSync(file); while (data[0] === 31 && data[1] === 139) data = gunzipSync(data); return new Uint8Array(data); };
const head = (file) => { const data = open(file); return JSON.parse(new TextDecoder().decode(data.subarray(0, data.indexOf(10)))); };
const round = (v, digits = 2) => (v === null ? null : +v.toFixed(digits));

// Whether a place is land, from the ground of the map, see mapGround.mjs.
function landOf(file) {
  const { head: parts, body } = unpack(open(file));
  let at = 0;
  for (const part of parts) (part.cover = body.subarray(at, at + part.wide * part.high)), (at += 3 * part.wide * part.high);
  return (x, y) => {
    const [east, north] = northUp([x, y]);
    for (const { cover, x: west, y: south, wide, high, step } of [...parts].reverse()) {
      const i = Math.floor((east - west) / step), j = Math.floor((south + high * step - north) / step);
      if (i >= 0 && j >= 0 && i < wide && j < high) return cover[j * wide + i] > 127;
    }
    return false;
  };
}

export function precision({ records, sightings, ground }) {
  const city = JSON.parse(new TextDecoder().decode(open("public/coast/index.gz"))), maps = JSON.parse(readFileSync("public/coast/maps.json", "utf8"));
  lives.load(city);
  const sources = new Map(readdirSync("data/later/records").filter((f) => f.endsWith(".json")).flatMap((f) => JSON.parse(readFileSync("data/later/records/" + f, "utf8"))).map((r) => [r.id, r]));
  const town = whole(footprints(city, records)), points = marked(views), ties = tied(maps), measured = measure(records, sources);
  const houses = appraise({ city, records, sources, town, points, ties, sheets: maps.sheets, measured }), photos = rate({ views, houses, points, sightings, cameras: city.cameras });
  const planes = chart({
    city, houses, grounds: read("data/later/ground"), land: landOf(ground), relief: head("public/distance/shore.gz"), alki: head("public/distance/alki.gz"),
    beacon: head("public/distance/beacon.gz").bounds, sheets: maps.sheets, near: viewError(ties), measured,
  });
  const summary = {
    years: YEARS.map((year) => { const all = houses.map((h) => inYear(h, year, measured.turnover)).filter((h) => h?.there); return { year, buildings: all.length, error: round(middle(all.map((h) => h.metres))) }; }),
    measured, control: points.filter((p) => p.error !== null).length, single: points.filter((p) => p.error === null).length,
  };
  return { summary, points, ties, photos, houses, planes, work: work({ houses, photos, points, measured, near: districts(JSON.parse(readFileSync("data/later/districts.json", "utf8"))) }) };
}

const names = { "north-shore": "Fremont, Ballard and Latona", "south-central": "South of Jackson Street", central: "Central district", commercial: "Commercial and Front Street", university: "University Hill", beacon: "Beacon Hill", jackson: "Jackson Street", madison: "Madison Street", pike: "Pike Street", "denny-east": "East of Denny Hill" };
const title = (id) => names[id] ?? (id ? id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Farther out");

// Where work would help the most. Each list says by itself what is to be done.
function work({ houses, photos, points, measured, near }) {
  const areas = new Map();
  for (const h of houses) {
    const id = near(h.row.at), area = areas.get(id) ?? areas.set(id, { name: title(id), at: [], houses: 0, short: 0, parts: {}, errors: [] }).get(id);
    const gain = Math.log10(h.error / FITTED);
    if (gain <= 0) continue;
    area.houses++;
    area.short += gain;
    area.errors.push(h.error);
    area.at.push(h.row.at);
    area.parts[h.weakest] = (area.parts[h.weakest] ?? 0) + gain;
  }
  return {
    photos: photos.filter((p) => p.left > 0).sort((a, b) => b.left - a.left).map(({ letter, title: name, toDo, error }) => ({ letter, name, buildings: toDo.length, error: round(error) })),
    areas: [...areas.values()].map(({ name, at, houses: n, short, parts, errors }) => ({
      name, buildings: n, error: round(middle(errors)), short: round(short, 0), weakest: Object.entries(parts).sort((a, b) => b[1] - a[1])[0][0],
      at: [0, 1].map((k) => round(middle(at.map((p) => p[k])), 0)),
    })).sort((a, b) => b.short - a.short),
    // One more photograph would make these control points. Those that others stand close to matter less.
    points: points.filter((p) => p.error === null).map((p) => ({ id: p.id, name: p.name, photos: p.photos, alone: Math.min(...points.filter((o) => o.error !== null && o.error < 3).map((o) => Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]))) })).sort((a, b) => b.alone - a.alone),
  };
}

// The file of the page: a line of JSON, then for each year three planes of bytes, the error, what
// weighs most in it and how many buildings stand there.
export const packed = ({ summary, points, ties, photos, planes, work: { photos: prints, areas } }) => pack({
  cell: CELL, ...GRID, years: YEARS, parts: partNames, summary: { ...summary, measured: undefined },
  points: points.map((p) => [round(p.at[0], 1), round(p.at[1], 1), round(p.error), p.photos.join(" "), p.name, p.ids]),
  ties: ties.map((t) => [round(t.at[0], 0), round(t.at[1], 0), round(t.error, 1), t.map === "koch" ? 1 : 0]),
  photos: Object.fromEntries(photos.map((p) => [p.letter, { error: round(p.error), ...about(p) }])),
  work: { photos: prints.slice(0, 8), areas: areas.slice(0, 6) },
}, ...planes);

// The network for other programs.
export function geojson({ points, ties }) {
  const place = ([x, y, z = 0]) => { const { lat, lng, alt } = fromScene({ x, y: z, z: -y }); return [round(lng, 7), round(lat, 7), ...(z ? [round(alt)] : [])]; };
  const feature = (at, properties) => ({ type: "Feature", geometry: { type: "Point", coordinates: place(at) }, properties });
  return { type: "FeatureCollection", features: [
    ...points.map((p) => feature(p.at, { id: p.id, name: p.name, kind: p.error === null ? "single sighting" : "control point", error_m: round(p.error), across_m: round(p.across ?? null), from_model_m: round(p.off ?? null), photographs: p.photos })),
    ...ties.map((t) => feature(t.at, { kind: t.map === "koch" ? "tie of Koch’s view, 1890" : "tie of Glover’s view, 1878", error_m: round(t.error, 1) })),
  ] };
}
