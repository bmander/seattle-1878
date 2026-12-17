import streets from "../public/survey/streets.json" with { type: "json" };
function distances(points) {
  const path = points.map((p) => p.slice());
  let d = 0;
  path.forEach((p, i) => {
    if (i) d += Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]);
    p[2] = d;
  });
  return path;
}
export const path = distances(streets.path);
export const cherry = distances(streets.roads.find((r) => r.name === "Cherry").points.slice(0, 4));
export const total = path.at(-1)[2];
export const stops = [
  [0, "Territorial University", -0.13, 0.215],
  [101, "Dexter Horton Home", -0.37, 0.32],
  [242, "Public School", -0.695, 0.246],
  [414, "Brown Church", 2.31, 0.176],
  [635, "Front Street", -1.57, 0.03],
  [755, "Front Street shops", -1.39, 0.055],
  [903, "Pioneer Place", 2.35, 0.1],
  [total, "Yesler’s Mill", 2.1, 0.247],
];
export const clamp = (a, min = 0, max = 1) => Math.max(min, Math.min(max, a));
export const delta = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function point(s, points = path) {
  s = clamp(s, 0, points.at(-1)[2]);
  let j = 1;
  while (points[j][2] < s) j++;
  const [x, y, u] = points[j - 1],
    [a, b, v] = points[j],
    f = (s - u) / (v - u);
  return [x + f * (a - x), y + f * (b - y)];
}
export function focus(s) {
  const [x, y] = point(s - 6),
    [a, b] = point(s + 11);
  let yaw = Math.atan2(b - y, a - x),
    pitch = -0.035;
  for (let [d, , az, el] of stops) {
    let k = clamp(1 - Math.abs(d - s) / (d === 0 ? 7 : d === total ? 16 : 14));
    k = k * k * (3 - 2 * k);
    yaw += k * delta(az - yaw);
    pitch += k * (el - pitch);
  }
  return [yaw, pitch];
}

// Look far enough ahead that both the grade and cross streets are visible.
// The gabled shop row, the bay and the cupola sit on alternating sides.
export function cherryFocus(s, down) {
  const d = cherry.at(-1)[2],
    at = down ? d - s : s;
  const [x, y] = point(at - 4, cherry),
    [a, b] = point(at + 4, cherry);
  const aim = down
    ? [
        [0, 0.0, -0.07],
        [57, 0.1, -0.055],
        [123, -0.06, -0.1],
        [185, 0.17, -0.084],
        [245, -0.06, -0.165],
        [d, 0, -0.11],
      ]
    : [
        [0, 0, 0.094],
        [29, 0.03, 0.096],
        [47, 0.34, 0.13],
        [69, 0.33, 0.13],
        [94, -0.065, 0.105],
        [113, -0.46, 0.12],
        [140, -0.21, 0.15],
        [174, 0.085, 0.182],
        [205, 0.31, 0.17],
        [223, 0.68, 0.2],
        [242, 0.22, 0.19],
        [266, 0.35, 0.18],
        [283, -0.13, 0.18],
        [d, -0.92, 0.18],
      ];
  const i = aim.findIndex(([p], i) => i > 0 && at <= p);
  const [start, yaw, pitch] = aim[i - 1],
    [end, az, el] = aim[i];
  let k = clamp((at - start) / (end - start));
  k = k * k * (3 - 2 * k);
  return [
    Math.atan2(b - y, a - x) + (down ? Math.PI : 0) + yaw + k * (az - yaw),
    pitch + k * (el - pitch),
  ];
}

export const denny = distances(streets.denny);
// Look out from the Judkins position, then toward the hipped roofs
// and the view down Second. Smooth changes at Pike and the campus.
export function dennyFocus(s, back = false) {
  const d = denny.at(-1)[2],
    m = back ? d - s : s;
  const [x, y] = point(m - 10, denny),
    [u, v] = point(m + 13, denny);
  let yaw = Math.atan2(v - y, u - x) + (back ? Math.PI : 0);
  let pitch = back ? 0.08 : -0.062;
  const keys = back
    ? [
        [0, 1.05, 0.02, 30],
        [192, 1.72, 0.06, 42],
        [288, 1.75, 0.128, 30],
        [505, 1.69, 0.042, 52],
        [675, 1.56, 0.06, 19],
      ]
    : [
        [0, -1.465, -0.091, 29],
        [34, -1.76, -0.238, 21],
        [69, -1.494, -0.187, 30],
        [114, -1.45, -0.132, 40],
        [165, -1.27, -0.106, 43],
        [242, -1.89, -0.08, 30],
        [267, -2.24, 0.032, 16],
        [304, -0.42, 0.04, 23],
        [347, -0.44, 0.068, 24],
        [412, -1.35, 0.042, 38],
        [481, -1.15, 0.067, 37],
        [582, -0.94, 0.11, 50],
        [650, -1.26, 0.148, 29],
        [710, -0.22, 0.32, 26],
        [d, -0.13, 0.215, 23],
      ];
  for (const [at, az, el, r] of keys) {
    let k = clamp(1 - Math.abs(m - at) / r);
    k = k * k * (3 - 2 * k);
    yaw += k * delta(az - yaw);
    pitch += k * (el - pitch);
  }
  return [yaw, pitch];
}

// Eye-level starts. The distance along the southbound guide gives the
// unobstructed point to walk back to when resuming the tour.
const bluffApproach = [[-211,185],[-305,188],[-310,179],[-312,154]];
const senecaApproach = [...bluffApproach,[-313,54],[-314,-37],[-325,-37],[-369,-37]];
export const residences = new Map([
  ["seneca", [-371,-36,1.885,.135,507.47,"B","Seneca Street landing",senecaApproach]],
  ["northwharf", [-404,-113,.875,.073,507.47,"AY","North wharf warehouse",
    [...senecaApproach,[-371,-81],[-371,-113]]]],
  ["bluff", [-320.8,154,3.55,-.267,507.47,"AY","Front Street bluff",bluffApproach]],
  ["strand", [-400,122,-1.59,-.045,507.47,"AC","Beach below Front Street",
    [...bluffApproach,[-325,154],[-333,154],[-345,141],[-351,140],[-363,150],[-379,137],[-391,139],[-399,144],[-399,130]]]],
  ["arthur", [-310.75, 141.2, .335, .244, 507.47, "AR", "A. A. Denny residence", [[-211,185],[-305,188],[-310,179]]]],
  ["union", [-65.8, 184.6, 0.893, 0.117, 507.47, "X", "Union Street"]],
  ["cottages", [-52.62, 223, -1.54, 0.12, 507.47, "Y", "Cottage yards", [[-52.51, 185]]]],
  ["savery", [-215.5, 314, 2.175, 0.315, 282.4, "AA", "Savery residence"]],
  ["pike", [-204.5, 311, -0.786, 0.16, 291.4, "V", "Pike Street cottage"]],
  ["gable", [-126, 312, -2.11, 0.195, 369.7, "X", "Pike & Third"]],
  ["third", [-111, 167, -0.67, 0.197, 525, "X", "Third Avenue"]],
  ["lowersecond", [-212.7, 121, -0.705, 0.118, 282.4, "V", "Second below Union"]],
  ["second", [-210, 278, -0.4, 0.16, 282.4, "Z", "Second Avenue"]],
  ["doublehouse", [-302.4,531.5,.375,.293,62.05,"G","Front Street double house",[[-287,515],[-301,514]]]],
  ["stewart", [-243.7,524.1,1.009,.34,62.05,"G","Second and Stewart"]],
  ["stewartrow", [-290,515,.56,.25,62.05,"AY","Stewart Street uphill"]],
  ["hip", [-211, 492, -0.73, 0.19, 104.7, "Z", "Denny Hill"]],
]);

export function wharfPath(city) {
  return distances(city.waterfront.route);
}
export function wharfFocus(points, s, back) {
  const d = back ? points.at(-1)[2] - s : s;
  const [x, y] = point(d - 9, points),
    [a, b] = point(d + 10, points);
  let yaw = Math.atan2(b - y, a - x) + (back ? Math.PI : 0),
    pitch = -0.045;
  // Track the sawing floor, then turn out to the berth and back to the head.
  const glances = back
    ? [
        [149, 34, -1.46, 0.21],
        [37, 32, 0.02, 0.11],
        [0, 18, -0.48, 0.01],
      ]
    : [
        [0, 22, 2.1, 0.215],
        [34, 24, 2.02, 0.21],
        [65, 18, 2.16, 0.055],
        [121, 38, 3.32, 0.24],
        [149, 24, 3.94, 0.17],
        [184, 29, 2.01, 0.04],
        [232, 24, 2.29, 0.14],
        [points.at(-1)[2], 18, 2.25, -0.061],
      ];
  for (const [where, width, az, el] of glances) {
    let f = clamp(1 - Math.abs(d - where) / width);
    f *= f * (3 - 2 * f);
    yaw += f * delta(az - yaw);
    pitch += f * (el - pitch);
  }
  return [yaw, pitch];
}
// Two continuous block faces, laid out from the generated plank centres.
export function boardwalkPath(city) {
  return distances(city.boardwalk);
}
export function boardwalkFocus(points, s, back = false) {
  const m = back ? points.at(-1)[2] - s : s;
  const [x, y] = point(m - 4, points),
    [a, b] = point(m + 6, points);
  const yaw = Math.atan2(b - y, a - x) + (back ? Math.PI : 0);
  // Glance across the road at the intersection, then face down Third.
  const look = clamp(1 - Math.abs(m - 58) / 18);
  return [yaw + (back ? -0.36 : 0.29) * look, -0.125 + 0.13 * look];
}
