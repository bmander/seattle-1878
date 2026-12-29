// The town of one year on the map: ground or paper, wharves, streets, houses, names and the
// places where photographers stood.
import streets from "../../public/survey/streets.json" with { type: "json" };
import { boxOf, meets, stands, wharves } from "../footprints.js";
import { inside } from "../outskirts.js";
import { onPoint } from "../peninsula.js";
import { GROWN } from "../placeName.js";
import { prominent } from "../places.js";
import { TWICE } from "../precision/load.js";
import { spread } from "../precision/network.mjs";
import { colorOf } from "../precision/scale.js";
import { heading } from "../survey/photoGeometry.js";
import { places, waters } from "./names.js";
import { drawSheets, SEA } from "./sheets.js";

export const evidence = {
  control: ["#3fc9b3", "Placed from survey points"],
  estimate: ["#b79bff", "Estimated from photographs"],
  later: ["#a9b0b3", "Later town, from directories and maps"],
};
const GOLD = "#ffd697", INK = "#121924", TEAL = "#2fd0b8";
// Photographs so close on the screen share one number.
const TOGETHER = 34;

const ALWAYS = { from: -Infinity, to: Infinity };
const short = (name) => name.replace(/ (Street|Avenue)$/, "");

// `show` says what to show and what is chosen. See index.js.
export function townPainter({ city, town, plan, ground, show }) {
  const decks = wharves(city, plan).map((d) => ({ ...d, box: boxOf(d.shape) }));
  const old = city.roads.map(([a, b, half]) => ({ line: [a, b], width: 2 * half, box: boxOf([a, b]), ...ALWAYS }));
  const ways = (plan?.ways ?? []).filter((w) => w.record.kind === "street" && w.record.line?.length > 1)
    .map(({ record: r, start, end }) => ({ line: r.line, width: r.width ?? 12, name: r.name && short(r.name), from: start, to: end, box: boxOf(r.line) }));
  const rails = (plan?.tracks ?? []).filter((t) => t.record.line?.length > 1).map(({ record: r, start, end }) => ({ line: r.line, from: start, to: end, box: boxOf(r.line), id: r.id }))
    .filter((t, i, all) => t.id !== all[i - 1]?.id);
  const named = streets.roads.map((r) => ({ name: r.name, line: r.points, box: boxOf(r.points), ...ALWAYS }));
  const rights = [...streets.roads.flatMap((r) => r.edges), city.place.gulch.course, ...city.place.creek.lanes.map((lane) => lane.map((p) => onPoint(city.place, p)))];
  let groups = [], labels = [], taken = [];

  // A line through so many points. One more than it has closes a shape. This is view.px() for many.
  const trail = (g, view, line, points = line.length) => {
    const [x, y] = view.px([0, 0]), [a, b] = view.px([1, 0]), [c, d] = view.px([0, 1]), [ax, ay, bx, by] = [a - x, b - y, c - x, d - y];
    for (let i = 0; i < points; i++) {
      const p = line[i % line.length], u = x + p[0] * ax + p[1] * bx, v = y + p[0] * ay + p[1] * by;
      i ? g.lineTo(u, v) : g.moveTo(u, v);
    }
  };
  function fill(g, view, shapes, color) {
    g.beginPath();
    // closePath() takes Chrome half a second with all the houses of 1893 in one path.
    for (const shape of shapes) trail(g, view, shape, shape.length + 1);
    g.fillStyle = color;
    g.fill();
  }
  // Houses. From afar each is a dot, or it would be too small to see.
  function houses(g, view, rows, color) {
    if (view.scale > 0.3) return fill(g, view, rows.flatMap((r) => r.shapes), color);
    const size = Math.max(1.3, 7.5 * view.scale), large = [];
    g.fillStyle = color;
    for (const r of rows) {
      if ((r.box[2] - r.box[0]) * view.scale > 5) { large.push(...r.shapes); continue; }
      const [x, y] = view.px(r.at);
      g.fillRect(x - size / 2, y - size / 2, size, size);
    }
    fill(g, view, large, color);
  }
  function railways(g, view, list) {
    if (!list.length) return;
    g.beginPath();
    for (const { line } of list) trail(g, view, line);
    const near = view.scale > 0.45;
    g.lineJoin = "round";
    g.strokeStyle = near ? "#2b3036" : "#1d2329";
    g.lineWidth = near ? 3.4 : 1.4;
    g.stroke();
    if (!near) return;
    g.setLineDash([6, 6]);
    g.strokeStyle = "#a9a695";
    g.lineWidth = 1.6;
    g.stroke();
    g.setLineDash([]);
  }
  // The streets go on together, so that no corner is lighter than the street.
  const paving = document.createElement("canvas");
  function pave(g, view, list) {
    const { width, height } = g.canvas, p = paving.getContext("2d");
    if (paving.width !== width || paving.height !== height) Object.assign(paving, { width, height });
    p.setTransform(1, 0, 0, 1, 0, 0);
    p.clearRect(0, 0, width, height);
    p.scale(view.ratio, view.ratio);
    p.lineCap = "round";
    p.strokeStyle = "#fff";
    for (const way of list) {
      p.beginPath();
      trail(p, view, way.line);
      p.lineWidth = Math.max(1, way.width * view.scale * 0.8);
      p.stroke();
    }
    // Thin lines need more light than broad ones.
    g.globalAlpha = 0.13 + 0.13 * Math.max(0, Math.min(1, (0.6 - view.scale) / 0.5));
    g.drawImage(paving, 0, 0, view.wide, view.high);
    g.globalAlpha = 1;
  }
  function gather(view) {
    groups = [];
    if (!show.photos) return;
    for (const q of show.pool) {
      const [x, y] = view.px(q.cam), near = groups.find((s) => Math.hypot(s.at[0] - x, s.at[1] - y) < TOGETHER);
      near ? near.all.push(q) : groups.push({ at: [x, y], all: [q] });
    }
    for (const s of groups) s.at = [0, 1].map((k) => s.all.reduce((sum, q) => sum + view.px(q.cam)[k], 0) / s.all.length);
  }
  const font = "600 14px ui, sans-serif";
  // The waters and the country, before the buildings. A settlement has its name while houses stand there.
  const settled = ({ at: [x, y] }) => town().within([x - 450, y - 450, x + 450, y + 450], show.year).length > 3;
  function country(g, view) {
    taken = groups.map(({ at: [x, y] }) => [x - 15, y - 15, x + 15, y + 15]);
    if (!show.names) return;
    for (const [list, face, color, space] of [[waters, "italic 400 19px display, serif", "#a3bed2", "0.5px"], [places, "600 12px ui, sans-serif", "#efe6cf", "1.4px"]]) {
      g.font = face;
      g.fillStyle = color;
      if ("letterSpacing" in g) g.letterSpacing = space;
      for (const place of list) {
        const [x, y] = view.px(place.at), text = list === places ? place.name.toUpperCase() : place.name;
        if (view.scale < place.least || view.scale >= place.most || x < -90 || y < -20 || x > view.wide + 90 || y > view.high + 20) continue;
        if (list === places && (!stands(place, show.year) || (place.town && !settled(place)))) continue;
        const half = g.measureText(text).width / 2 + 5, box = [x - half, y - 12, x + half, y + 9];
        if (taken.some((b) => meets(b, box))) continue;
        taken.push(box);
        write(g, text, x, y + 5);
      }
      if ("letterSpacing" in g) g.letterSpacing = "0px";
    }
  }
  function name(g, view, rows) {
    labels = [];
    if (!show.names) return;
    g.font = font;
    // Others wait until they are wide enough on the screen.
    const wide = view.scale < 1.1 ? [] : rows.filter((r) => r.named && (r.box[2] - r.box[0]) * view.scale > 0.8 * g.measureText(r.name).width);
    const chosen = [show.site, ...(view.scale > 0.22 ? prominent : [])].map((id) => id && town().byId(id)).filter((r) => r && stands(r, show.year));
    for (const r of new Set([...chosen, ...wide])) {
      const [x, y] = view.px(r.at), w = g.measureText(r.name).width + 12, up = view.scale > 1 ? 33 : 25;
      if (x < 0 || y < 0 || x > view.wide || y > view.high) continue;
      for (const [l, t] of [[x - w / 2, y - up], [x - w / 2, y + up - 19], [x + 12, y - 10], [x - w - 12, y - 10], [x - w / 2, y - up - 18]]) {
        const box = [l, t, l + w, t + 19];
        if (taken.some((b) => meets(b, box))) continue;
        taken.push(box);
        labels.push({ text: r.name, box });
        break;
      }
    }
  }
  function nameStreets(g, view, box) {
    if (!show.names || view.scale < 0.35) return;
    g.font = "500 13px ui, sans-serif";
    g.fillStyle = show.paper ? "#fff7e9" : "#d8d3c6";
    const put = taken.map((b) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]), said = new Map();
    for (const way of show.year < GROWN || !ways.length ? named : ways) {
      if (!way.name || !meets(way.box, box) || !stands(way, show.year)) continue;
      const need = g.measureText(way.name).width + 16;
      let best = null, long = need;
      for (let i = 1; i < way.line.length; i++) {
        const a = view.px(way.line[i - 1]), b = view.px(way.line[i]), d = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (d < long) continue;
        // The middle of what shows of it.
        const inside = (t) => { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; return x > 20 && y > 20 && x < view.wide - 20 && y < view.high - 20; };
        const seen = Array.from({ length: 21 }, (_, k) => k / 20).filter(inside);
        if (!seen.length) continue;
        const t = seen[seen.length >> 1];
        long = d;
        best = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[1] - a[1], b[0] - a[0])];
      }
      if (!best || put.some((p) => Math.hypot(p[0] - best[0], p[1] - best[1]) < 46) || (said.get(way.name) ?? []).some((p) => Math.hypot(p[0] - best[0], p[1] - best[1]) < 420)) continue;
      put.push(best);
      said.set(way.name, [...(said.get(way.name) ?? []), best]);
      let turn = best[2];
      if (turn > 1.6) turn -= Math.PI;
      if (turn < -1.6) turn += Math.PI;
      g.save();
      g.translate(best[0], best[1]);
      g.rotate(turn);
      write(g, way.name, 0, 4);
      g.restore();
    }
  }
  function write(g, text, x, y) {
    g.lineWidth = 4;
    g.lineJoin = "round";
    g.strokeStyle = INK;
    g.strokeText(text, x, y);
    g.fillText(text, x, y);
  }
  function dot(g, [x, y], r, color, edge = INK) {
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = color;
    g.fill();
    g.strokeStyle = edge;
    g.lineWidth = 2;
    g.stroke();
  }
  function cone(g, view, q, bright) {
    const [x, y] = view.px(q.cam), r = bright ? 90 : 34, turn = view.angle(heading(q)), half = Math.min(1.45, (q.fov * Math.PI) / 360);
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, r, turn - half, turn + half);
    g.closePath();
    g.fillStyle = show.paper ? "#8a4e1540" : bright ? "#ffd69755" : "#ffd6972e";
    g.fill();
    g.strokeStyle = show.paper ? "#8a4e15" : bright ? GOLD : "#ffd69799";
    g.lineWidth = bright ? 1.5 : 1;
    g.stroke();
    dot(g, [x, y], bright ? 5.5 : 4.5, GOLD);
  }

  // Control points are triangles, as surveyors draw them, in the color of the meter. A mark that
  // only one side saw is a ring, for its place is not known.
  function control(g, view) {
    const r = Math.max(3.2, Math.min(6, 3 + 2 * view.scale)), rim = show.paper ? INK : "#fff7e9";
    // The best lie on top.
    for (const p of show.points) {
      const [x, y] = view.px(p.at);
      // The chosen one is a small dot, or it would hide its own outline.
      if (p === show.doubt?.point || x < -r || y < -r || x > view.wide + r || y > view.high + r) continue;
      g.beginPath();
      if (p.error === null) g.arc(x, y, 0.7 * r, 0, 7);
      else for (const [a, b] of [[0, -1.15], [1, 0.75], [-1, 0.75]]) g.lineTo(x + a * r, y + b * r);
      g.closePath();
      g.lineJoin = "round";
      g.strokeStyle = INK;
      g.lineWidth = 3.5;
      g.stroke();
      if (p.error !== null) (g.fillStyle = colorOf(p.error)), g.fill();
      g.strokeStyle = rim;
      g.lineWidth = p.error === null ? 1.3 : 0.8;
      g.stroke();
    }
  }
  function dashed(g) {
    g.setLineDash([6, 4]);
    for (const [color, width] of [[show.paper ? "#fff7e9" : INK, 3.5], [show.paper ? INK : "#fff7e9", 1.5]]) (g.strokeStyle = color), (g.lineWidth = width), g.stroke();
    g.setLineDash([]);
  }
  // Where the chosen point or camera may be: an ellipse, or all along the way that the only
  // photographs of a point look.
  function doubt(g, view, { at, error, area, point, sights }) {
    if (area) {
      const [long, short, turn] = area, [x, y] = view.px(at);
      g.beginPath();
      g.ellipse(x, y, TWICE * long * view.scale, TWICE * short * view.scale, view.angle(turn), 0, 2 * Math.PI);
      g.globalAlpha = 0.45;
      g.fillStyle = colorOf(error);
      g.fill();
      g.globalAlpha = 1;
      dashed(g);
    } else for (const q of sights ?? []) {
      const [x, y] = q.cam, way = Math.atan2(at[1] - y, at[0] - x), [left, ahead, right] = [-1, 0, 1].map((k) => {
        const a = way + k * TWICE * spread(q);
        return [x + 3000 * Math.cos(a), y + 3000 * Math.sin(a)];
      });
      fill(g, view, [[[x, y], left, right]], show.paper ? "#12192440" : "#fff7e955");
      g.beginPath();
      trail(g, view, [[x, y], ahead]);
      dashed(g);
    }
    if (point) dot(g, view.px(at), 3, area ? colorOf(error) : INK, show.paper || area ? INK : "#fff7e9");
  }

  function paint(g, view, now) {
    const { year, paper } = show, box = view.box();
    g.fillStyle = SEA;
    g.fillRect(0, 0, view.wide, view.high);
    ground()?.draw(g, view);
    if (!paper) {
      fill(g, view, decks.filter((d) => stands(d, year) && meets(d.box, box)).map((d) => d.shape), "#66655f");
      pave(g, view, [...old, ...ways].filter((way) => meets(way.box, box) && stands(way, year)));
      railways(g, view, rails.filter((way) => meets(way.box, box) && stands(way, year)));
    } else drawSheets(g, view, paper, view.again);
    if (show.rights) {
      g.beginPath();
      for (const line of rights) trail(g, view, line);
      g.strokeStyle = paper ? "#007867" : "#3fc9b3";
      g.lineWidth = 1.5;
      g.stroke();
    }
    const rows = town().within(box, year), built = rows.filter((r) => !r.ground);
    fill(g, view, rows.filter((r) => r.ground).flatMap((r) => r.shapes), paper ? "#29527230" : "#8fae8455");
    if (show.evidence) for (const stage of ["later", "estimate", "control"]) houses(g, view, built.filter((r) => r.stage === stage), evidence[stage][0] + (paper ? "b0" : ""));
    else houses(g, view, built, paper ? "#29527280" : "#d3cfc2");
    for (const [id, color] of [[show.lit, "#fff7e9"], [show.site, "#ffb43c"]]) {
      const r = id && town().byId(id);
      if (!r || !stands(r, year)) continue;
      fill(g, view, r.shapes, color);
      g.strokeStyle = "#1c1406";
      g.lineWidth = 1;
      g.stroke();
    }

    gather(view);
    g.textAlign = "center";
    country(g, view);
    name(g, view, rows);
    nameStreets(g, view, box);
    if (show.ray) {
      const { from, to, began } = show.ray, t = Math.max(0, Math.min(1, (now - began) / 420));
      const [a, b] = [view.px(from), view.px(to)], end = [0, 1].map((k) => a[k] + (b[k] - a[k]) * t);
      if (t < 1) view.draw();
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...end);
      g.strokeStyle = "#ffb43c";
      g.lineWidth = 2;
      g.stroke();
    }
    if (show.doubt) doubt(g, view, show.doubt);
    if (show.points) control(g, view);
    for (const { at, all } of groups) {
      const bright = all.includes(show.bright), one = all.length === 1;
      if (one || bright) cone(g, view, bright ? show.bright : all[0], bright);
      if (one) continue;
      dot(g, at, 14, bright ? "#fff7e9" : GOLD);
      g.fillStyle = "#1c2430";
      g.font = "700 13px ui, sans-serif";
      g.fillText(all.length, at[0], at[1] + 4.5);
    }
    if (show.photos && show.bright && !show.pool.includes(show.bright)) cone(g, view, show.bright, true);
    g.font = font;
    g.fillStyle = "#fff7e9";
    for (const { text, box: [l, t, r] } of labels) write(g, text, (l + r) / 2, t + 14);
    if (show.spot) dot(g, view.px(show.spot), 7, "#ffb43c", "#1c1406");
    if (show.here) {
      const at = view.px([show.here.x, show.here.y]);
      g.beginPath();
      g.moveTo(...at);
      g.arc(...at, 36, view.angle(show.here.yaw) - 0.55, view.angle(show.here.yaw) + 0.55);
      g.closePath();
      g.fillStyle = TEAL + "66";
      g.fill();
      dot(g, at, 7, TEAL, "#fff");
    }
  }
  const onDeck = (at) => decks.some((d) => stands(d, show.year) && inside(...at, d.shape));
  // What is at a place of the canvas: { photos }, { point } or { row }, always with `at` in the town.
  function find(view, p, reach = 0) {
    const at = view.world(p), far = ([x, y]) => Math.hypot(x - p[0], y - p[1]), group = groups.find((s) => far(s.at) < 16 + reach);
    // A dot or a number of photographs lies over the points, but not what is around it.
    if (show.points && !(group && far(group.at) < (group.all.length > 1 ? 14 : 6))) {
      let point = null, gap = 9 + reach;
      for (const one of show.points) { const d = far(view.px(one.at)); if (d <= gap) (point = one), (gap = d); }
      if (point) return { at, point };
    }
    if (group) return { at, photos: group.all };
    const row = town().at(...at, show.year);
    if (row || !reach) return { at, row };
    const near = town().within([at[0] - reach / view.scale, at[1] - reach / view.scale, at[0] + reach / view.scale, at[1] + reach / view.scale], show.year);
    return { at, row: near[0] };
  }
  return { paint, find, onDeck, rest: () => void (paving.width = 0) };
}
