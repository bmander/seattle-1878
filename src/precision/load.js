// The file of the precision that the build makes, see bake.mjs. The page about the walk and the
// details of a photograph share it.
import { bytes } from "../bytes.js";
import { unpack } from "../survey/pointing.js";
import { classOf, metresOf, words } from "./scale.js";

export function opened(data) {
  const { head, body } = unpack(data), n = head.wide * head.high, plane = (k) => body.subarray(k * n, (k + 1) * n);
  if (body.length !== 5 * n * head.years.length) throw Error("Truncated precision map");
  const points = head.points.map(([x, y, error, photos, name, ids, area]) => ({ at: [x, y], error, photos: photos.split(" "), name, ids, area }));
  return {
    ...head, points,
    planes: head.years.map((year, i) => ({ year, error: plane(5 * i), weakest: plane(5 * i + 1), count: plane(5 * i + 2), detail: plane(5 * i + 3), own: plane(5 * i + 4) })),
    ties: head.ties.map(([x, y, error, koch]) => ({ at: [x, y], error, name: koch ? "A corner of Koch’s view of 1890" : "A corner of Glover’s view of 1878" })),
    pointOf: new Map(points.flatMap((p) => p.ids.map((id) => [id, p]))),
  };
}
let file = null;
export const loadPrecision = () => (file ??= bytes("survey/precision.gz").then(opened).catch((error) => { file = null; throw error; }));

// Every building with its box as four corners. They come well mixed, so that where dots hide each
// other on the map no kind of building looks more common than it is. Only the map asks for them.
export function housed({ id, name, box, from, to, error, detail, usual, own }) {
  const mixed = id.map((_, i) => i).sort((a, b) => ((a * 7919) % id.length) - ((b * 7919) % id.length));
  return mixed.map((i) => {
    const [x, y, wide, deep, turn] = box[i], c = Math.cos(turn), s = Math.sin(turn), metres = metresOf(error[i]);
    const shape = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + (a * wide * c - b * deep * s) / 2, y + (a * wide * s + b * deep * c) / 2]);
    return { id: id[i], name: name[i], at: [x, y], shape, wide, deep, from: from[i] ?? -Infinity, to: to[i] ?? Infinity, metres, detail: detail[i], usual: usual[i], kind: classOf(metres, own[i]) };
  });
}
export const loadHouses = async () => housed(JSON.parse(new TextDecoder().decode(await bytes("survey/quality.gz"))));

// How well a control point is solved.
export function quality(point) {
  if (!point) return "Not a control point. Its place was not measured.";
  const { error, photos } = point;
  if (error === null) return `${photos.length > 1 ? `Photographs ${photos.join(" and ")} see it along almost the same line` : `Only photograph ${photos[0]} shows it`}. That gives a direction and no place, so it is no control point yet.`;
  return `Control point, good to ${words(error)}, from ${photos.length} photographs: ${photos.join(", ")}.`;
}

// The outline that the map draws goes to twice the standard error each way. If the errors are as
// they seem, a place lies in such an ellipse 86 times in 100.
export const TWICE = 2;
export const across = ([long, short]) => `${words(2 * TWICE * long)} by ${words(2 * TWICE * short)}`;
