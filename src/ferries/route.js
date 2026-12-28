// Where a ferry is at a date and an hour. Nothing here moves by itself: the hour alone says it,
// so whoever slides the hours sees the boats go to and fro. No drawing, so that check-ferries.mjs
// can ask the same questions.
import { alive } from "../time.js";

const { abs, atan2, ceil, cos, hypot, max, min, PI, sin, sqrt } = Math;
const STEP = 6; // metres between the points of a smoothed way
const BOW = 9; // metres before and behind a boat between which it takes its heading
const TURN = 0.05; // radians a second that a boat turns at most
const ASTERN = 2.6; // metres a second
const mix = (a, b, k) => a + (b - a) * k;

// A smooth line through some points, with the distance along it.
export function smooth(points) {
  const n = points.length, line = [points[0]];
  const past = (a, b) => a.map((v, i) => 2 * v - b[i]);
  const all = [past(points[0], points[1]), ...points, past(points[n - 1], points[n - 2])];
  const gap = (a, b) => sqrt(hypot(a[0] - b[0], a[1] - b[1])) || 1e-6;
  for (let i = 1; i < n; i++) {
    const [p0, p1, p2, p3] = all.slice(i - 1, i + 3), t1 = gap(p0, p1), t2 = t1 + gap(p1, p2), t3 = t2 + gap(p2, p3);
    const m = ceil(hypot(p2[0] - p1[0], p2[1] - p1[1]) / STEP);
    for (let j = 1; j <= m; j++) {
      const t = mix(t1, t2, j / m), at = (a, b, ta, tb) => a.map((v, k) => (v * (tb - t) + b[k] * (t - ta)) / (tb - ta));
      const a = at(p0, p1, 0, t1), b = at(p1, p2, t1, t2), c = at(p2, p3, t2, t3);
      line.push(at(at(a, b, 0, t2), at(b, c, t1, t3), t1, t2));
    }
  }
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const long = far.at(-1);
  const point = (s) => {
    let a = 0, b = line.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (far[m] <= s) a = m; else b = m; }
    // Past an end it runs straight on.
    const k = (s - far[a]) / (far[b] - far[a]);
    return [mix(line[a][0], line[b][0], k), mix(line[a][1], line[b][1], k)];
  };
  return {
    long, point,
    turn(s) { const a = point(s - BOW), b = point(s + BOW); return atan2(b[1] - a[1], b[0] - a[0]); },
  };
}

// The time at each point of a way that a boat runs from rest to rest. It gathers way and slows down
// with an even pull, and goes round a bend no faster than it can turn.
function paced(way, fast, pull) {
  const n = max(4, ceil(way.long / STEP)), d = way.long / n;
  const v = Array.from({ length: n + 1 }, (_, i) => {
    const bend = way.turn(min(way.long, i * d + d)) - way.turn(max(0, i * d - d));
    return min(fast, (TURN * 2 * d) / max(1e-6, abs(atan2(sin(bend), cos(bend)))));
  });
  v[0] = v[n] = 0;
  for (let i = 1; i <= n; i++) v[i] = min(v[i], sqrt(v[i - 1] ** 2 + 2 * pull * d));
  for (let i = n - 1; i >= 0; i--) v[i] = min(v[i], sqrt(v[i + 1] ** 2 + 2 * pull * d));
  const time = [0];
  for (let i = 1; i <= n; i++) time.push(time[i - 1] + (2 * d) / (v[i - 1] + v[i]));
  return { v, time, d, lasts: time[n] };
}
function along({ v, time, d }, t) {
  if (t >= time.at(-1)) return [d * (v.length - 1), 0];
  let i = 0, b = v.length - 1;
  while (b - i > 1) { const m = (i + b) >> 1; if (time[m] <= t) i = m; else b = m; }
  const u = t - time[i], pull = (v[i + 1] - v[i]) / (time[i + 1] - time[i]);
  return [i * d + v[i] * u + (pull * u * u) / 2, v[i] + pull * u];
}

// A crossing: one or more legs, those astern slow unless the boat has two bows. Its speed is the
// one that brings it over in its time.
function crossing(legs, minutes, pull) {
  const ways = legs.map(({ line, astern = false }) => ({ ...smooth(line), astern }));
  const pace = (fast) => ways.map((w) => paced(w, w.astern && ways.length > 1 ? min(fast, ASTERN) : fast, pull));
  const time = (paces) => paces.reduce((sum, p) => sum + p.lasts, 0);
  let low = 0.5, high = 20;
  for (let i = 0; i < 24; i++) { const mid = (low + high) / 2; if (time(pace(mid)) > minutes * 60) low = mid; else high = mid; }
  const paces = pace(high);
  return {
    fast: high, seconds: time(paces), long: ways.reduce((sum, w) => sum + w.long, 0),
    // After so many seconds.
    at(seconds) {
      let t = seconds, i = 0, gone = 0;
      while (i < ways.length - 1 && t > paces[i].lasts) { t -= paces[i].lasts; gone += ways[i++].long; }
      const w = ways[i], [s, v] = along(paces[i], t), [x, y] = w.point(s), sign = w.astern ? -1 : 1;
      return { x, y, yaw: w.turn(s) + (w.astern ? PI : 0), speed: sign * v, run: sign * s, gone: gone + s };
    },
  };
}

// One boat of data/later/ferries.json. over is the way from Seattle and back the way home to it. A
// double-ended ferry never turns: "astern" says that she goes back as she came.
export function ferry(record) {
  const { every, trips, first, minutes, home = "west", pull = 0.15 } = record.timetable;
  const routes = record.routes.map(({ until = Infinity, over, back }) => ({
    until,
    over: crossing(over, minutes, pull),
    back: crossing(back === "astern" ? over.map(({ line }) => ({ line: [...line].reverse(), astern: true })).reverse() : back, minutes, pull),
  }));
  const [out, home2] = home === "west" ? ["back", "over"] : ["over", "back"];
  // All crossings of a day: the hour, and which way.
  const day = Array.from({ length: trips }, (_, i) => [
    { hour: first + (i * every) / 60, way: out }, { hour: first + ((i + 0.5) * every) / 60, way: home2 },
  ]).flat();
  return {
    record, day, routes, minutes,
    route: (year) => routes.find((r) => year < r.until) ?? routes.at(-1),
    // Where the middle of the boat is, its heading, its speed in metres a second and the metres run,
    // both less than nothing astern, and gone, all metres of the day. null while it does not serve the line.
    at(year, hour) {
      if (!alive(record, year)) return null;
      const route = this.route(year);
      let last = null, gone = 0;
      for (const trip of day) if (trip.hour <= hour) { gone += last ? route[last.way].long : 0; last = trip; }
      // Before the first crossing it lies where the last one of the evening ended.
      const at = last ? route[last.way].at((hour - last.hour) * 3600) : route[home2].at(Infinity);
      at.gone = last ? gone + at.gone : 0;
      return at;
    },
  };
}
// The stern of a boat, where its model begins, from its middle.
export const stern = ({ x, y, yaw }, long) => [x - (cos(yaw) * long) / 2, y - (sin(yaw) * long) / 2];
