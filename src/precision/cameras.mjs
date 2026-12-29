// How well the place of each camera is known: from the marks of its photograph alone, with the
// turn and the lens of the camera left free. network.mjs asks the same of the points and takes the
// cameras as they are. Here the points may be off, by what the other photographs say of them.
import { area, inverse, largest, spread, times, told } from "./network.mjs";

const FREE = 7; // the place, the turn and the lens of a camera
// The middle of the distances in a plan for a standard error of one in x and in y.
const MIDDLE = Math.sqrt(2 * Math.log(2));
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);

// The inverse of a square matrix, or null.
function inverted(matrix) {
  const n = matrix.length, rows = matrix.map((row, i) => [...row, ...row.map((_, j) => +(i === j))]);
  for (let i = 0; i < n; i++) {
    let best = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(rows[k][i]) > Math.abs(rows[best][i])) best = k;
    [rows[i], rows[best]] = [rows[best], rows[i]];
    const by = rows[i][i];
    if (!by) return null;
    rows[i] = rows[i].map((v) => v / by);
    for (let k = 0; k < n; k++) if (k !== i) { const f = rows[k][i]; rows[k] = rows[k].map((v, j) => v - f * rows[i][j]); }
  }
  return rows.map((row) => row.slice(n));
}

// What the marks { xyz, rays } of a photograph say of the place of its camera, as the inverse of a
// covariance. `rays` are the sights of the same feature from elsewhere, and `loose` is how far off
// in x, y and z a feature may be that only the model places. Null if they cannot tell.
export function tells(q, marks, loose) {
  const n = marks.length;
  if (2 * n <= FREE) return null;
  // A camera that is fitted to few marks passes closer to them than it is right.
  const miss = spread({ ...q, rms: (q.rms ?? 1) * Math.sqrt((2 * n) / (2 * n - FREE)) }), sum = Array.from({ length: FREE }, () => Array(FREE).fill(0));
  for (const { xyz, rays } of marks) {
    const [a, b, far] = q.axes.map((axis) => dot(axis, xyz.map((v, i) => v - q.cam[i])));
    if (far <= 0.05) continue;
    // How the mark goes, on a plane at a distance of one, with the feature in the axes of the camera.
    const x = a / far, y = b / far, plane = [[1 / far, 0, -x / far], [0, 1 / far, -y / far]];
    const known = Array(6).fill(0);
    for (const v of [[1 / loose ** 2, 0, 0, 1 / loose ** 2, 0, 1 / loose ** 2], ...rays.map((ray) => told(ray, xyz))]) v.forEach((w, i) => (known[i] += w));
    const place = plane.map((row) => [0, 1, 2].map((k) => row.reduce((s, v, i) => s + v * q.axes[i][k], 0))), off = inverse(known);
    const [[p, r], [, s]] = place.map((one, i) => place.map((other, j) => dot(one, times(off, other)) + (i === j ? miss ** 2 : 0))), det = p * s - r * r;
    const rows = place.map((row, i) => [...row.map((v) => -v), ...[[0, -far, b], [far, 0, -a], [-b, a, 0]].map((turned) => dot(plane[i], turned)), [x, y][i]]);
    for (let i = 0; i < FREE; i++) for (let j = 0; j < FREE; j++)
      sum[i][j] += (rows[0][i] * (s * rows[0][j] - r * rows[1][j]) + rows[1][i] * (p * rows[1][j] - r * rows[0][j])) / det;
  }
  const all = inverted(sum), place = all && inverse([all[0][0], all[0][1], all[0][2], all[1][1], all[1][2], all[2][2]]);
  return place?.every(Number.isFinite) ? place : null;
}

// For each letter { error, area } as the points of the network have them, or null where the marks
// leave the camera free. Photographs from one spot share what they know. `mapped` is the middle
// distance by which the maps misplace a building, for what only the model places.
export function placed(views, points, mapped) {
  const byLetter = new Map(views.map((q) => [q.letter, q])), spots = new Map(), pointOf = new Map(points.flatMap((p) => p.ids.map((id) => [id, p])));
  for (const q of views) {
    const key = q.cam.join(), marks = (q.marks ?? []).filter((m) => m.xyz).map(({ id, xyz }) => {
      const { ids, photos } = pointOf.get(id);
      const others = photos.map((letter) => byLetter.get(letter)).filter((other) => other.cam.join() !== key);
      return { xyz, rays: others.map((other) => ({ q: other, obs: other.marks.find((m) => ids.includes(m.id)).obs })) };
    });
    if (!spots.has(key)) spots.set(key, { letters: [], known: null });
    const spot = spots.get(key), found = tells(q, marks, mapped / MIDDLE);
    spot.letters.push(q.letter);
    if (found) spot.known = spot.known ? spot.known.map((v, i) => v + found[i]) : found;
  }
  return new Map([...spots.values()].flatMap(({ letters, known }) => {
    const covariance = known && inverse(known), error = known && Math.sqrt(largest(covariance));
    return letters.map((letter) => [letter, error < 1000 && known ? { error, area: area(covariance) } : null]);
  }));
}
