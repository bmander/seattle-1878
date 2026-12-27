// Where a thing of the fleet stands: from its record to a frame in the scene.
// No drawing here, so that check-fleet.mjs can ask the same questions.
import { SEA as TIDE } from "../../tide.js";
export { TIDE };
// Level of the lakes above high tide. Their water bends with the earth, as the hills do. The sheet of the sea is flat.
const LAKES = { union: 3.4, washington: 6.1 };
const { atan2, cos, hypot, PI, sin } = Math;
export const waterAt = (x, y, lake) => (lake in LAKES ? TIDE + LAKES[lake] - (x * x + y * y) / 14700000 : TIDE);

// A line of points with the distance along it.
export function along(line) {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  return {
    long: far.at(-1),
    // Past an end it runs straight on.
    at(s) {
      let i = 1;
      while (i < line.length - 1 && far[i] < s) i++;
      const k = (s - far[i - 1]) / (far[i] - far[i - 1] || 1), [p, q] = [line[i - 1], line[i]];
      return p.map((v, n) => v + (q[n] - v) * k);
    },
  };
}
// Middle and heading of each car of a train. Records give the front of the train
// as metres along the line, and the cars from the front back. level is the top of
// the rail, one height or one at each point, and rise what a car climbs on it.
export function setOut(record, measures) {
  const { level } = record, line = along(record.line.map(([x, y], i) => [x, y, Array.isArray(level) ? level[i] : level])), out = [];
  let s = record.front ?? line.long;
  for (const name of record.cars) {
    const { long, base, gap = 0.7 } = measures(name), mid = s - long / 2, a = line.at(mid + base / 2), c = line.at(mid - base / 2);
    out.push({ name, long, base, level: (a[2] + c[2]) / 2, rise: a[2] - c[2], at: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], turn: atan2(a[1] - c[1], a[0] - c[0]) });
    s -= long + gap;
  }
  return out;
}
// The corners of the ground that a vessel or a vehicle covers.
export function foot([x, y], turn, long, beam, more = 0) {
  const c = cos(turn), d = sin(turn), h = long / 2 + more, w = beam / 2 + more;
  return [[-h, -w], [h, -w], [h, w], [-h, w]].map(([s, l]) => [x + s * c - l * d, y + s * d + l * c]);
}
export const radians = (turn = 0) => (turn * PI) / 180;
