import survey from "../../public/survey/controls.json" with { type: "json" };
import later from "../../data/later/photographs.json" with { type: "json" };
import corrections from "../../data/cameras.json" with { type: "json" };
import { fromScene } from "../coords.js";
import { projectPoint } from "./photoGeometry.js";

// The Viewfinder survey with the poses and points that building.py corrected
// while fitting houses to the photographs. See cameras.py for the record.
function turned(axes, [a, b, c]) {
  const angle = Math.hypot(a, b, c);
  if (!angle) return axes;
  const [x, y, z] = [a, b, c].map((v) => v / angle),
    s = Math.sin(angle),
    k = Math.cos(angle),
    t = 1 - k;
  const rows = [
    [t * x * x + k, t * x * y - s * z, t * x * z + s * y],
    [t * x * y + s * z, t * y * y + k, t * y * z - s * x],
    [t * x * z - s * y, t * y * z + s * x, t * z * z + k],
  ];
  return rows.map((row) => [0, 1, 2].map((i) => row.reduce((sum, v, j) => sum + v * axes[j][i], 0)));
}
function posed(q) {
  const c = corrections.cameras[q.letter];
  if (!c) return q;
  const cam = q.cam.map((v, i) => v + c.move[i]);
  const half = Math.atan(Math.tan((q.fov * Math.PI) / 360) / Math.exp(c.lens));
  const place = fromScene({ x: cam[0], y: cam[2], z: -cam[1] });
  return { ...q, ...place, cam, axes: turned(q.axes, c.turn), fov: (half * 360) / Math.PI };
}
// Where a camera sees a mark, and how far that is off in pixels at 900 wide. The build leaves both
// out of the page where they follow from the camera, see lean.mjs.
export function measured(q, m) {
  const fit = projectPoint(q, m.xyz);
  return { ...m, fit, err: 900 * Math.hypot(fit[0] - m.obs[0], (fit[1] - m.obs[1]) / q.aspect) };
}
export const whole = (q) => (q.marks.every((m) => m.fit) ? q : { ...q, marks: q.marks.map((m) => (m.fit ? m : measured(q, m))) });
const FITTED = " The buildings here have since been fitted to the photographs and the 1884 map, which moved this view or its marks.";
function corrected(q, said = FITTED) {
  const marks = q.marks.map((m) => (corrections.points[m.i] ? { ...m, xyz: corrections.points[m.i] } : m));
  if (!corrections.cameras[q.letter] && marks.every((m, i) => m === q.marks[i])) return q;
  // The stored errors, in pixels at 900 wide, belong to the old poses and places.
  const now = { ...posed(q) };
  now.marks = marks.map((m) => measured(now, m));
  now.rms = Math.sqrt(now.marks.reduce((sum, m) => sum + m.err ** 2, 0) / now.marks.length);
  now.notes += said;
  return now;
}
// The photographs that the walk of 1878 was measured from.
export const photos = survey.photos.map((q) => corrected(whole(q)));
// Those and the photographs of other years, which only serve as viewpoints.
// These cameras are inside a building of the model or right behind a wall of it. As many
// metres open in front of the lens, unless somebody turns that off. What stands farther
// away is up to the date alone. AB is in the cupola, G and R in upper rooms. AC, AL and AT
// were taken from the water tower at King Street, but their cameras are some metres off it,
// so that it would stand in the picture.
const near = { B: 40, G: 1.2, R: 6, AB: 6, AC: 11, AL: 8.5, AP: 36, AT: 5.5 };
for (const q of photos) if (near[q.letter]) q.near = near[q.letter];
// What moved the later views, by fit_valley.py, fit_docks.py and fit_judkins.py.
const DOCKS = " The sheds on the docks between Marion and Columbia Street, measured together with the map of 1888, have since moved this view 6 m to the west.";
const LATER = {
  BY: " Where the map of 1888 has the houses below the school has since moved this view 8 m north, into the opening of the tower.",
  CD: DOCKS,
  CF: DOCKS,
  CO: " The school of the Holy Names, the Pavilion and three houses on the map of 1884 have since turned this view by about one pixel. The tripod stays at the place of U.",
};
export const views = photos.concat(later.photos.map((q) => ({ ...(corrections.cameras[q.letter] ? corrected(q, LATER[q.letter]) : whole(q)), later: true })));
