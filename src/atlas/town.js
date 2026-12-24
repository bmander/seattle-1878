// The town of one year on the map: ground or paper, wharves, streets, houses, names and the
// places where photographers stood.
import streets from "../../public/survey/streets.json" with { type: "json" };
import { inside, stands, wharves } from "../footprints.js";
import { onPoint } from "../peninsula.js";
import { drawSheets, SEA } from "./sheets.js";

export const evidence = {
  control: ["#3fc9b3", "Placed from survey points"],
  estimate: ["#b79bff", "Estimated from photographs"],
  later: ["#a9b0b3", "Later town, from directories and maps"],
};
const GOLD = "#ffd697", INK = "#121924", TEAL = "#2fd0b8";
// These carry their names from afar, the first of them first. Others wait until they are wide
// enough on the screen.
const NAMED = ["S370", "S099", "S141", "S202", "S000", "S260", "S012", "S002", "S063", "S218", "LC0004", "S371", "S219", "R267", "S127", "S398", "LC0003", "LH0007", "S139", "S441", "S217"];
// Photographs so close on the screen share one number.
const TOGETHER = 34;

const later = 1884.6; // from then on the later streets have names of their own
const boxOf = (line) => [Math.min(...line.map((p) => p[0])), Math.min(...line.map((p) => p[1])), Math.max(...line.map((p) => p[0])), Math.max(...line.map((p) => p[1]))];
const meets = (a, b) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1];
const short = (name) => name.replace(/ (Street|Avenue)$/, "");

export function townPainter({ city, town, plan, photos, ground }) {
  const decks = wharves(city, plan).map((d) => ({ ...d, box: boxOf(d.shape) }));
  const old = city.roads.map(([a, b, half]) => ({ line: [a, b], width: 2 * half, box: boxOf([a, b]) }));
  const ways = (plan?.ways ?? []).filter((w) => w.record.kind === "street" && w.record.line?.length > 1)
    .map(({ record: r, start, end }) => ({ line: r.line, width: r.width ?? 12, name: r.name && short(r.name), from: start, to: end, box: boxOf(r.line) }));
  const named = streets.roads.map((r) => ({ name: r.name, line: r.points, box: boxOf(r.points) }));
  const rights = [...streets.roads.flatMap((r) => r.edges), city.place.gulch.course, ...city.place.creek.lanes.map((lane) => lane.map((p) => onPoint(city.place, p)))];
  // What to show and what is chosen. The panel sets these.
  const show = { photos: true, names: true, evidence: false, rights: false, paper: null, year: 1878.33, pool: photos, site: null, lit: null, bright: null, spot: null, here: null, ray: null };
  let groups = [], labels = [];

  const trail = (g, view, line) => line.forEach((p, i) => { const [x, y] = view.px(p); i ? g.lineTo(x, y) : g.moveTo(x, y); });
  function fill(g, view, shapes, color) {
    g.beginPath();
    for (const shape of shapes) trail(g, view, shape), g.closePath();
    g.fillStyle = color;
    g.fill();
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
    g.globalAlpha = 0.09;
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
  function name(g, view, rows) {
    labels = [];
    if (!show.names) return;
    g.font = font;
    const taken = groups.map(({ at: [x, y] }) => [x - 15, y - 15, x + 15, y + 15]), bay = view.px([-790, -120]);
    taken.push([bay[0] - 62, bay[1] - 18, bay[0] + 62, bay[1] + 10]);
    const wide = view.scale < 1.1 ? [] : rows.filter((r) => r.named && (r.box[2] - r.box[0]) * view.scale > 0.8 * g.measureText(r.name).width);
    const chosen = [show.site, ...NAMED].map((id) => id && town().byId(id)).filter((r) => r && stands(r, show.year));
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
    const put = [...labels.map(({ box: b }) => [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]), ...groups.map((s) => s.at)], said = new Map();
    for (const way of show.year < later || !ways.length ? named : ways) {
      if (!way.name || !meets(way.box, box) || (way.from !== undefined && !stands(way, show.year))) continue;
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
    const [x, y] = view.px(q.cam), r = bright ? 90 : 34, turn = Math.atan2(-q.axes[2][1], q.axes[2][0]), half = Math.min(1.45, (q.fov * Math.PI) / 360);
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

  function paint(g, view) {
    const { year, paper } = show, box = view.box();
    g.fillStyle = SEA;
    g.fillRect(0, 0, view.wide, view.high);
    ground()?.draw(g, view);
    if (!paper) {
      fill(g, view, decks.filter((d) => stands(d, year) && meets(d.box, box)).map((d) => d.shape), "#66655f");
      pave(g, view, [...old, ...ways].filter((way) => meets(way.box, box) && (way.from === undefined || stands(way, year))));
    } else drawSheets(g, view, paper, () => view.draw());
    if (show.rights) {
      g.beginPath();
      for (const line of rights) trail(g, view, line);
      g.strokeStyle = paper ? "#007867" : "#3fc9b3";
      g.lineWidth = 1.5;
      g.stroke();
    }
    const rows = town().within(box, year), shapes = (list) => list.flatMap((r) => r.shapes);
    if (show.evidence) for (const stage of ["later", "estimate", "control"]) fill(g, view, shapes(rows.filter((r) => (evidence[r.stage] ? r.stage : "estimate") === stage)), evidence[stage][0] + (paper ? "b0" : ""));
    else fill(g, view, shapes(rows), paper ? "#29527280" : "#b9bdbb");
    for (const [id, color] of [[show.lit, "#fff7e9"], [show.site, "#ffb43c"]]) {
      const r = id && town().byId(id);
      if (!r || !stands(r, year)) continue;
      fill(g, view, r.shapes, color);
      g.strokeStyle = "#1c1406";
      g.lineWidth = 1;
      g.stroke();
    }

    gather(view);
    name(g, view, rows);
    g.textAlign = "center";
    nameStreets(g, view, box);
    if (show.names) {
      g.fillStyle = "#9fb4c9";
      g.font = "italic 400 21px display, serif";
      write(g, "Elliott Bay", ...view.px([-790, -120]));
    }
    if (show.ray) {
      const [a, b] = [view.px(show.ray.from), view.px(show.ray.to)], end = [0, 1].map((k) => a[k] + (b[k] - a[k]) * show.ray.t);
      g.beginPath();
      g.moveTo(...a);
      g.lineTo(...end);
      g.strokeStyle = "#ffb43c";
      g.lineWidth = 2;
      g.stroke();
    }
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
      g.arc(...at, 36, -show.here.yaw - 0.55, -show.here.yaw + 0.55);
      g.closePath();
      g.fillStyle = TEAL + "66";
      g.fill();
      dot(g, at, 7, TEAL, "#fff");
    }
  }
  const onDeck = (at) => decks.some((d) => stands(d, show.year) && inside(d.shape, ...at));
  // What is at a place of the canvas: { photos } or { row }, always with `at` in the town.
  function find(view, p, reach = 0) {
    const at = view.world(p), group = groups.find((s) => Math.hypot(s.at[0] - p[0], s.at[1] - p[1]) < 16 + reach);
    if (group) return { at, photos: group.all };
    const row = town().at(...at, show.year);
    if (row || !reach) return { at, row };
    const near = town().within([at[0] - reach / view.scale, at[1] - reach / view.scale, at[0] + reach / view.scale, at[1] + reach / view.scale], show.year);
    return { at, row: near[0] };
  }
  return { show, paint, find, onDeck };
}
