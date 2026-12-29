// The file of the precision that the build makes, see bake.mjs. The page about the walk and the
// details of a photograph share it.
import { bytes } from "../bytes.js";
import { unpack } from "../survey/pointing.js";
import { words } from "./scale.js";

export function opened(data) {
  const { head, body } = unpack(data), n = head.wide * head.high, plane = (k) => body.subarray(k * n, (k + 1) * n);
  if (body.length !== 3 * n * head.years.length) throw Error("Truncated precision map");
  const points = head.points.map(([x, y, error, photos, name, ids]) => ({ at: [x, y], error, photos: photos.split(" "), name, ids }));
  return {
    ...head, points,
    planes: head.years.map((year, i) => ({ year, error: plane(3 * i), weakest: plane(3 * i + 1), count: plane(3 * i + 2) })),
    ties: head.ties.map(([x, y, error, koch]) => ({ at: [x, y], error, name: koch ? "A corner of Koch’s view of 1890" : "A corner of Glover’s view of 1878" })),
    pointOf: new Map(points.flatMap((p) => p.ids.map((id) => [id, p]))),
  };
}
let file = null;
export const loadPrecision = () => (file ??= bytes("survey/precision.gz").then(opened).catch((error) => { file = null; throw error; }));

// How well a control point is solved.
export function quality(point) {
  if (!point) return "Not a control point. Its place was not measured.";
  const { error, photos } = point;
  if (error === null) return `${photos.length > 1 ? `Photographs ${photos.join(" and ")} see it along almost the same line` : `Only photograph ${photos[0]} shows it`}. That gives a direction and no place, so it is no control point yet.`;
  return `Control point, good to ${words(error)}, from ${photos.length} photographs: ${photos.join(", ")}.`;
}
