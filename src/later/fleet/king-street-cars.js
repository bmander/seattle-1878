// The freight cars that stand on the wharf before King Street in photograph CC, winter of
// 1887 to 1888. The words, the numbers, the doors and the place of all of these on the side
// are read there; the far side is drawn as the near one, with its door shut. s runs to the
// front of the train, which is the end on the right of who looks at the open doors.
import { both, toned } from "./kit.js";

const pair = (a, b) => (a < b ? [a, b] : [b, a]);
const SLANT = 0.72;

function side(b, o, fine, way, tone) {
  // One side of the car. x runs to the right of who looks at it.
  const h = o.long / 2, w = o.wide / 2, z = o.floor, top = z + o.high, near = way < 0, s = (x0, x1) => pair(-way * x0, -way * x1), l = (from, to) => pair(way * (w + from), way * (w + to));
  const open = near && o.door === "open", d0 = -0.85, d1 = 0.85;
  if (!o.stock) {
    toned(b, tone, () => {
      b.along = "z";
      for (const [x0, x1] of [[-h, d0], [d1, h]]) b.box(o.paint, s(x0, x1), l(-0.06, 0), [z, top]);
      // An open door is pushed along to the right.
      if (!open) b.box(o.paint, s(d0, d1), l(0, 0.05), [z + 0.04, top - 0.08]);
      if (fine) for (let x = -h + 0.3; x < h; x += 0.3) if (Math.abs(x) > 0.9) toned(b, tone * 0.76, () => b.box(o.paint, s(x, x + 0.02), l(0, 0.004), [z, top - 0.02]));
      b.along = null;
    });
  } else {
    b.box("black", s(-h, h), l(-0.2, -0.16), [z, top]);
    toned(b, tone * 1.15, () => {
      // Boards with gaps above and below a broad one, on posts and braces.
      const slats = [[0, 0.2], [0.3, 0.42], [0.52, 0.64], [0.74, 0.86], [0.96, 1.08], [1.2, 1.56], [1.62, 1.76], [1.84, 1.94], [1.99, o.high]];
      for (const [x0, x1] of [[-h, d0], [d1, h]]) {
        for (const [y0, y1] of slats) b.box(o.paint, s(x0, x1), l(-0.05, 0), [z + y0, z + y1]);
        for (const x of fine ? [x0 + 0.06, x0 + (x1 - x0) * 0.33, x0 + (x1 - x0) * 0.67, x1 - 0.06] : [x0 + 0.06, x1 - 0.06]) b.box(o.paint, s(x - 0.05, x + 0.05), l(0, 0.05), [z, top]);
        if (fine) for (const [p, q] of [[x0 + 0.1, x0 + (x1 - x0) * 0.4], [x0 + (x1 - x0) * 0.72, x0 + (x1 - x0) * 0.42], [x1 - 0.1, x1 - (x1 - x0) * 0.3]]) b.rod("board", [-way * p, way * (w + 0.05), top - 0.1], [-way * q, way * (w + 0.05), z + 0.1], 0.04, 0.04, 4);
      }
      if (!open) for (const [y0, y1] of slats) b.box(o.paint, s(d0, d1), l(0, 0.05), [z + y0, z + y1]);
    });
  }
  b.box("iron", s(d0 - 0.1, d1 + 1.7), l(0, 0.05), [top - 0.07, top - 0.03]);
  if (open) {
    // The dark inside, seen through the open door, with some of its load.
    b.box("black", s(d0, d1), l(-1.3, -1.26), [z, top]);
    b.box("board", s(d0, d1), l(-1.3, 0), [z, z + 0.06]);
    if (!o.stock) toned(b, tone, () => b.box(o.paint, s(d0, d0 + 0.5), l(-0.05, 0), [top - 0.28, top]));
    for (const x of [d0, d1]) b.box("black", s(x - 0.02, x + 0.02), l(-1.3, -0.07), [z, top]);
    if (o.load && fine) for (const [x0, x1, y0, y1, skin] of [[-0.8, -0.35, 0.06, 1.0, "white"], [-0.3, 0.28, 0.06, 0.72, "board"], [-0.42, 0.02, 1.02, 1.5, "board"], [0.04, 0.42, 0.74, 1.62, "white"]]) b.box(skin, s(x0, x1), l(-0.6, -0.08), [z + y0, z + y1]);
  }
  // The irons to climb by, at the right end.
  if (fine) for (let i = 0; i < 5; i++) b.box("iron", s(h - 0.62, h - 0.06), l(0.03, 0.055), [z + 0.22 + i * 0.36, z + 0.245 + i * 0.36]);
}
function written(o, way, sign) {
  const w = o.wide / 2 + 0.02, z = o.floor, ink = o.ink, put = (text, x, y, wide, high, more = {}) => sign?.({ text, at: [-way * x, way * (w + (more.out ?? 0)), z + y], side: way, wide, high, ink, ...more });
  if (o.stock) {
    put("NORTHERN  PACIFIC", -2.8, 1.72, 3.2, 0.4, { out: 0.05 });
    if (o.number) put(o.number, -3.0, 1.1, 1.3, 0.24, { out: 0.05 });
  } else {
    // The name in a bow over the number.
    put("NORTHERN PACIFIC", o.nameAt ?? -2.85, 1.1, 3.1, 1.15, { bow: 0.25 });
    if (o.number) put(o.number, (o.nameAt ?? -2.85) + 0.05, 0.8, o.number.length > 4 ? 1.75 : 1.5, 0.52);
  }
  // The kind of freight, painted uphill.
  if (o.freight) o.freight.split("|").forEach((words, i, all) => { const k = (i - (all.length - 1) / 2) * 0.3; put(words, 3.35 + k * Math.sin(SLANT), 1.05 - k * Math.cos(SLANT), all.length > 1 ? 2.1 : 2.65, 0.36, { tilt: SLANT }); });
  if (o.weight) put(o.weight, 3.3, 0.3, 1.1, 0.32);
}
export function wharfCar(under) {
  return (b, o, fine, sign) => {
    const h = o.long / 2, w = o.wide / 2, z = o.floor, top = z + o.high, tone = o.tone ?? 1;
    under(b, { ...o, shaft: o.high + 0.55 }, fine);
    for (const way of both) {
      side(b, o, fine, way, tone);
      toned(b, tone * 0.9, () => { b.along = "z"; b.box(o.paint, pair(way * (h - 0.05), way * h), [-w, w], [z, top]); b.cut(o.paint, "s", pair(way * h, way * (h - 0.04)), [[-w, top], [w, top], [0, top + 0.32]]); b.along = null; });
      b.surface("roof", [[way * (w + 0.12), top - 0.03], [0, top + 0.35]].map(([l, y]) => [-h - 0.1, h + 0.1].map((s) => [s, l, y])));
      written(o, way, sign);
      if (o.herald) b.turned("white", [-way * 2.05, way * w, z + 1.32], [-way * 2.05, way * (w + 0.025), z + 1.32], [[0, 0.32], [1, 0.32], [1, 0]], fine ? 18 : 8);
    }
    b.box("board", [-h - 0.12, h + 0.12], [-0.23, 0.23], [top + 0.4, top + 0.43]);
  };
}
const base = { gauge: "standard", long: 10.3, base: 6.9, wide: 2.65, beam: 2.65, floor: 1.15, high: 2.1, paint: "claret", ink: "#e4dfd0", gap: 0.75, look: "photograph CC" };
const express = "AIR BRAKE|EXPRESS FREIGHT", goods = "AIR BRAKE MERCHANDISE";
export const wharfCars = (under) => Object.fromEntries(Object.entries({
  "np-8665": { long: 10.4, gap: 1.5, number: "8665", freight: goods },
  "np-7088": { long: 9.1, base: 5.9, gap: 0.9, number: "7088", door: "open", tone: 1.1 },
  "np-11996": { long: 10.5, gap: 0.7, number: "11996", door: "open", freight: express, weight: "CAPT|WT" },
  "np-stock": { stock: true, door: "open", tone: 0.95, long: 9.4, base: 6.2, gap: 0.7 },
  "np-8486": { long: 10.7, number: "8486", herald: true, freight: "MERCHANDISE", weight: "CAPT|WT" },
  "np-8483": { number: "8483", door: "open", load: true, freight: goods },
  // Of these the end or the number is out of the picture.
  "np-express": { door: "open", freight: express },
  "np-goods": { door: "open", freight: goods, weight: "CAPT|WT", tone: 0.95 },
  "np-plain": { tone: 1.05 },
}).map(([name, more]) => [name, { ...base, draw: wharfCar(under), ...more }]));
