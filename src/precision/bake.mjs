// Works out all that the page and `npm run precision` know of the precision of the scene: the map,
// the control points, the ratings of the photographs and where work would help the most.
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { fromScene, northUp } from "../coords.js";
import { boxOf, footprints } from "../footprints.js";
import { read } from "../later/ground/bake.js";
import { lives } from "../lives.js";
import { headOf } from "../repack.js";
import { whole } from "../spare.js";
import { views } from "../survey/controls.js";
import { pack, unpack } from "../survey/pointing.js";
import { placed } from "./cameras.mjs";
import { appraise, areaOf, inYear, measure, middle, viewError } from "./buildings.mjs";
import { CELL, GRID, YEARS, chart, districts } from "./map.mjs";
import { marked, tied } from "./network.mjs";
import { about, gains, rate } from "./ratings.mjs";
import { byteOf, classOf } from "./scale.js";

const open = (file) => { let data = readFileSync(file); while (data[0] === 31 && data[1] === 139) data = gunzipSync(data); return new Uint8Array(data); };
const head = (file) => headOf(open(file));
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

export function precision({ records, sightings, ground, parts }) {
  const city = JSON.parse(new TextDecoder().decode(open("public/coast/index.gz"))), maps = JSON.parse(readFileSync("public/coast/maps.json", "utf8"));
  lives.load(city);
  const sources = new Map(read("data/later/records").map((r) => [r.id, r]));
  const town = whole(footprints(city, records)), points = marked(views), ties = tied(maps), measured = measure(records, sources);
  const houses = appraise({ city, records, sources, town, points, ties, sheets: maps.sheets, measured, parts }), photos = rate({ views, houses, points, sightings, cameras: city.cameras });
  const planes = chart({
    city, houses, grounds: read("data/later/ground"), land: landOf(ground), relief: head("public/distance/shore.gz"), alki: head("public/distance/alki.gz"),
    beacon: head("public/distance/beacon.gz").bounds, sheets: maps.sheets, near: viewError(ties), measured, parts,
  });
  const summary = {
    years: YEARS.map((year) => {
      const all = houses.map((h) => ({ h, now: inYear(h, year, measured.turnover) })).filter(({ now }) => now?.there), own = all.filter(({ h }) => h.own);
      // One of the four classes each, by what is known of the building apart from its dates.
      const classes = [0, 0, 0, 0];
      for (const { h } of all) classes[classOf(h.error, h.own)]++;
      return { year, buildings: all.length, error: round(middle(all.map(({ now }) => now.metres))), own: own.length, classes };
    }),
    measured, control: points.filter((p) => p.error !== null).length, single: points.filter((p) => p.error === null).length,
  };
  return { summary, points, ties, photos, cameras: placed(views, points, measured.map.place), houses, planes, work: work({ houses, photos, points, near: districts(JSON.parse(readFileSync("data/later/districts.json", "utf8"))) }) };
}

const names = { "north-shore": "Fremont, Ballard and Latona", "south-central": "South of Jackson Street", central: "Central district", commercial: "Commercial and Front Street", university: "University Hill", beacon: "Beacon Hill", jackson: "Jackson Street", madison: "Madison Street", pike: "Pike Street", "denny-east": "East of Denny Hill" };
const title = (id) => names[id] ?? (id ? id.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : "Farther out");

// Where work would help the most. Each list says by itself what is to be done.
function work({ houses, photos, points, near }) {
  const areas = new Map();
  for (const h of houses) {
    const id = near(h.row.at), area = areas.get(id) ?? areas.set(id, { name: title(id), at: [], own: 0, parts: {}, errors: [] }).get(id);
    const { fit, look } = gains(h);
    area.own += h.own ? 1 : 0;
    area.errors.push(h.error);
    area.at.push(h.row.at);
    area.parts[h.weakest] = (area.parts[h.weakest] ?? 0) + fit;
    area.parts.look = (area.parts.look ?? 0) + look;
  }
  return {
    photos: photos.filter((p) => p.left > 0).sort((a, b) => b.left - a.left).map(({ letter, title: name, toDo, error, plain }) => ({ letter, name, buildings: toDo.length, plain, error: round(error) })),
    areas: [...areas.values()].map(({ name, at, own, parts, errors }) => ({
      name, buildings: at.length, own, error: round(middle(errors)), short: round(Object.values(parts).reduce((a, b) => a + b), 0), weakest: Object.entries(parts).sort((a, b) => b[1] - a[1])[0][0],
      at: [0, 1].map((k) => round(middle(at.map((p) => p[k])), 0)),
    })).sort((a, b) => b.short - a.short),
    // One more photograph would make these control points. Those that others stand close to matter less.
    points: points.filter((p) => p.error === null).map((p) => ({ id: p.id, name: p.name, photos: p.photos, alone: Math.min(...points.filter((o) => o.error !== null && o.error < 3).map((o) => Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1]))) })).sort((a, b) => b.alone - a.alone),
  };
}

// The file of the page: a line of JSON, then for each year five planes of bytes: the error, what
// weighs most in it, how many buildings stand there, how many particular things there are, and how
// many of the buildings have a look of their own.
const outline = (area) => area?.map((v) => round(v)) ?? null;
export const packed = ({ summary, points, ties, photos, cameras, planes, work: { photos: prints, areas } }) => pack({
  cell: CELL, ...GRID, years: YEARS, summary: { ...summary, measured: undefined },
  points: points.map((p) => [round(p.at[0], 1), round(p.at[1], 1), round(p.error), p.photos.join(" "), p.name, p.ids, outline(p.area)]),
  ties: ties.map((t) => [round(t.at[0], 0), round(t.at[1], 0), round(t.error, 1), t.map === "koch" ? 1 : 0]),
  photos: Object.fromEntries(photos.map((p) => { const { short, long } = about(p); return [p.letter, { short, long }]; })),
  cameras: Object.fromEntries([...cameras].map(([letter, found]) => [letter, found && { error: round(found.error), area: outline(found.area) }])),
  work: { photos: prints.slice(0, 8), areas: areas.slice(0, 6) },
}, ...planes);

// Every building for the map of all of them, in columns: where it is as a box, when it stood, its
// error as a byte of the meter, its details, those that are usual for its size, and its look.
export function listed({ houses }) {
  const boxes = houses.map(({ row }) => {
    const shape = row.shapes.reduce((a, b) => (areaOf(b) > areaOf(a) ? b : a)), edges = shape.map((p, i) => [shape[(i + 1) % shape.length][0] - p[0], shape[(i + 1) % shape.length][1] - p[1]]);
    const [u, v] = edges.reduce((a, b) => (Math.hypot(...b) > Math.hypot(...a) + 0.01 ? b : a)), turn = Math.atan2(v, u), c = Math.cos(turn), s = Math.sin(turn);
    const [l, d, r, t] = boxOf(shape.map(([x, y]) => [x * c + y * s, y * c - x * s])), [x, y] = [(l + r) / 2, (d + t) / 2];
    return [x * c - y * s, x * s + y * c, r - l, t - d].map((v) => round(v, 1)).concat(round(turn));
  });
  const column = (value) => houses.map(value), year = (v) => (Number.isFinite(v) ? round(v) : null);
  return {
    id: column((h) => h.row.id), name: column((h) => h.row.name), box: boxes, from: column((h) => year(h.row.from)), to: column((h) => year(h.row.to)),
    error: column((h) => byteOf(h.error)), detail: column((h) => h.detail), usual: column((h) => h.wanted), own: column((h) => +h.own),
  };
}

// The network for other programs.
export function geojson({ points, ties }) {
  const place = ([x, y, z = 0]) => { const { lat, lng, alt } = fromScene({ x, y: z, z: -y }); return [round(lng, 7), round(lat, 7), ...(z ? [round(alt)] : [])]; };
  const feature = (at, properties) => ({ type: "Feature", geometry: { type: "Point", coordinates: place(at) }, properties });
  return { type: "FeatureCollection", features: [
    ...points.map((p) => feature(p.at, { id: p.id, name: p.name, kind: p.error === null ? "single sighting" : "control point", error_m: round(p.error), across_m: round(p.across ?? null), from_model_m: round(p.off ?? null), photographs: p.photos })),
    ...ties.map((t) => feature(t.at, { kind: t.map === "koch" ? "tie of Koch’s view, 1890" : "tie of Glover’s view, 1878", error_m: round(t.error, 1) })),
  ] };
}
