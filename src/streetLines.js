import streets from "../public/survey/streets.json" with { type: "json" };

// The streets one can follow on foot, as lines of points with the metres
// from the start of the line as a third coordinate.
function distances(points) {
  const path = points.map((p) => p.slice());
  let d = 0;
  path.forEach((p, i) => {
    if (i) d += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]);
    p[2] = d;
  });
  return path;
}
// From the university down to Front Street and south to the mill.
export const path = distances(streets.path);
export const total = path.at(-1)[2];
// Cherry Street from Front up to Fourth.
export const cherry = distances(streets.roads.find((r) => r.name === "Cherry").points.slice(0, 4));
// From Denny Hill south to the university.
export const denny = distances(streets.denny);
// From the mill to the end of Yesler’s wharf.
export function wharfPath(city) {
  return distances(city.waterfront.route);
}
// Two continuous block faces, laid out from the generated plank centres.
export function boardwalkPath(city) {
  return distances(city.boardwalk);
}
export function point(s, points = path) {
  s = Math.max(0, Math.min(points.at(-1)[2], s));
  let j = 1;
  while (points[j][2] < s) j++;
  const [x, y, u] = points[j - 1],
    [a, b, v] = points[j],
    f = (s - u) / (v - u);
  return [x + f * (a - x), y + f * (b - y)];
}
