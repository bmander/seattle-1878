// The control points: every feature that somebody marked in a photograph, solved again from its
// lines of sight, and the corners that tie the views of Glover and Koch to the ground. Each has
// the error of its solution in metres.
//
// The cameras are taken as they are. Each line of sight is as good as the marks of its photograph
// fit on the whole, and the error is that of the worst direction, mostly the one toward the
// cameras. One line of sight gives a direction and no place. Such a point has no error but null,
// and its place comes from the model, so that it cannot tell whether the model is right.
import { projectPoint } from "../survey/photoGeometry.js";
import { pointAt } from "../survey/pointing.js";

const WIDTH = 900; // the pixels in which the errors of marks are given
const LEAST = 1; // pixels, for nobody marks a scan closer
const SAME = 0.02; // metres between two marks of one feature under two names

// How far off a mark is on the whole, as an angle for each unit of the picture's plane.
const lens = (q) => 0.5 / Math.tan((q.fov * Math.PI) / 360);
export const spread = (q) => Math.max(LEAST, q.rms ?? LEAST) / WIDTH / lens(q);
// How far an error of measurement goes in the plan, from the covariance [xx, xy, xz, yy, yz, zz] of a
// place: the longest and the shortest standard error in metres, and the direction of the longest as
// an angle from the x axis.
export function area([xx, xy, , yy]) {
  const mean = (xx + yy) / 2, half = Math.hypot((xx - yy) / 2, xy);
  return [Math.sqrt(mean + half), Math.sqrt(Math.max(0, mean - half)), Math.atan2(2 * xy, xx - yy) / 2];
}
function sight(q, [u, v]) {
  const ray = pointAt(q, u, v, 1).map((c, i) => c - q.cam[i]), long = Math.hypot(...ray);
  return ray.map((c) => c / long);
}

export function inverse([a, b, c, d, e, f]) {
  // Of a symmetric matrix [xx, xy, xz, yy, yz, zz].
  const A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, det = a * A + b * B + c * C;
  return [A, B, C, a * f - c * c, b * c - a * e, a * d - b * b].map((v) => v / det);
}
export const times = ([a, b, c, d, e, f], [x, y, z]) => [a * x + b * y + c * z, b * x + d * y + e * z, c * x + e * y + f * z];
// The largest value that a symmetric matrix stretches by.
export function largest(m) {
  let v = [1, 0.7, 0.4], long = 0;
  for (let i = 0; i < 60; i++) {
    v = times(m, v);
    long = Math.hypot(...v);
    v = v.map((x) => x / long);
  }
  return long;
}

// What a line of sight { q, obs } says of a place about there, as the inverse of a covariance: all
// but how far along the line it is. The farther the camera, the less it says.
export function told({ q, obs }, at) {
  const r = sight(q, obs), far = Math.max(1, Math.hypot(...at.map((v, i) => v - q.cam[i]))), w = 1 / (far * spread(q)) ** 2;
  return [1 - r[0] * r[0], -r[0] * r[1], -r[0] * r[2], 1 - r[1] * r[1], -r[1] * r[2], 1 - r[2] * r[2]].map((v) => v * w);
}

// Where lines of sight { q, obs } cross, and how well. Null if they hardly cross.
export function solve(rays, near) {
  let at = near, result = null;
  // The farther a camera is, the less its line counts, so the place is needed for itself.
  for (let round = 0; round < 4; round++) {
    const m = [0, 0, 0, 0, 0, 0], b = [0, 0, 0], lines = [];
    for (const ray of rays) {
      const p = told(ray, at), { cam } = ray.q;
      p.forEach((v, i) => (m[i] += v));
      times(p, cam).forEach((v, i) => (b[i] += v));
      lines.push([p, cam]);
    }
    const turned = inverse(m), next = times(turned, b);
    if (!next.every(Number.isFinite)) return null;
    // Lines that pass each other farther than their errors allow make the point worse.
    const chi = lines.reduce((sum, [p, cam]) => { const d = next.map((v, i) => v - cam[i]); return sum + times(p, d).reduce((s, v, i) => s + v * d[i], 0); }, 0);
    const free = 2 * rays.length - 3, covariance = turned.map((v) => v * Math.max(1, chi / free));
    result = { at: next, error: Math.sqrt(largest(covariance)), area: area(covariance) };
    at = next;
  }
  return result;
}

// The points that `views` of controls.js have marks of.
export function marked(views) {
  const byId = new Map(), cells = new Map(), points = [];
  const cell = (p) => p.map((v) => Math.round(v)).join();
  for (const q of views) for (const m of q.marks ?? []) {
    if (!m.xyz) continue;
    let point = byId.get(m.id);
    if (!point) {
      // The later fits name a feature anew in each photograph, but give it one and the same place.
      point = cells.get(cell(m.xyz))?.find((p) => Math.hypot(...p.stored.map((v, i) => v - m.xyz[i])) < SAME && !p.sights.some((s) => s.q === q));
      if (!point) {
        point = { id: m.id, ids: [], name: m.name, stored: m.xyz, sights: [] };
        points.push(point);
        if (!cells.has(cell(m.xyz))) cells.set(cell(m.xyz), []);
        cells.get(cell(m.xyz)).push(point);
      }
      byId.set(m.id, point);
      point.ids.push(m.id);
    }
    if (!point.sights.some((s) => s.q === q)) point.sights.push({ q, obs: m.obs });
  }
  return points.map(({ id, ids, name, stored, sights }) => {
    // Photographs from one spot see along the same line, and their lines cross in the camera.
    const spots = new Set(sights.map((s) => s.q.cam.join())), found = spots.size > 1 ? solve(sights, stored) : null, letters = sights.map((s) => s.q.letter);
    if (!found || found.error > 1000) return { id, ids, name, at: stored, photos: letters, error: null, across: Math.min(...sights.map(({ q }) => spread(q) * Math.hypot(...stored.map((v, i) => v - q.cam[i])))) };
    return { id, ids, name, at: found.at, photos: letters, error: found.error, area: found.area, off: Math.hypot(...found.at.map((v, i) => v - stored[i])), sights };
  });
}

// How far in pixels the others put a point from its mark in each photograph, and how far that
// photograph's marks are off on the whole. It tells whether the errors above can be believed.
export function leftOut(points) {
  const all = [];
  for (const p of points) if (p.sights?.length > 2) for (const one of p.sights) {
    const found = solve(p.sights.filter((s) => s !== one), p.at);
    if (!found || found.error > 5) continue;
    const { q, obs } = one, shown = projectPoint(q, found.at), far = Math.hypot(...found.at.map((v, i) => v - q.cam[i]));
    if (shown) all.push({ miss: WIDTH * Math.hypot(shown[0] - obs[0], (shown[1] - obs[1]) / q.aspect), expected: WIDTH * lens(q) * Math.hypot(spread(q), found.error / far) });
  }
  return all;
}

// The corners that tie the views of 1878 and 1890, from placed.py.
export const tied = (maps) => ["glover", "koch"].flatMap((map) => {
  const { at: corners, missed } = maps[map];
  if (missed?.length !== corners.length) throw Error("public/coast/maps.json is older than seattle/maps/placed.py. Run python3 -m seattle.maps.placed.");
  return corners.map((at, i) => ({ map, at, error: missed[i] }));
});
