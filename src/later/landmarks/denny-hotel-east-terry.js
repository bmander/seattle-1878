// The plank wall under the west edge of Terry, south of Pike, with READ THE PRESS in letters 3 m high, about 1892.
// Read in photograph CT by seattle/fits/fit_denny_hotel_east_terry.py, described in docs/research/denny-hotel-east.md.
import data from "../../../data/later/denny-hotel-east/terry.json" with { type: "json" };
import { register } from "./index.js";

register("hotel-east-press", (kit, record) => {
  const face = 0, middle = record.at[1], low = 0.8;
  const u = (y) => middle - y, z = (h) => h - record.floor;
  const wall = data.wall.map(([y, top, foot]) => [u(y), z(top), z(foot) - low]);
  const at = (x, k) => {
    const i = Math.max(1, wall.findIndex((p) => p[0] >= x)), [a, b] = [wall[i - 1], wall[i]], s = (x - a[0]) / (b[0] - a[0]);
    return a[k] + (b[k] - a[k]) * s;
  };
  const south = wall.at(-1)[0], end = u(data.letters.at(-1)[2]) + 0.9;
  const boards = (paint) => kit.facade({ on: "boards", paint, trim: paint, bays: 0, corners: false, lit: 0 });
  // A stretch of the wall, cut where its edges bend.
  const stretch = (from, to, out, skin, drop = 0) => {
    const cuts = [from, ...wall.map((p) => p[0]).filter((x) => x > from && x < to), to];
    for (let i = 1; i < cuts.length; i++) {
      const [a, b] = [cuts[i - 1], cuts[i]], v = face - out;
      kit.quad([a, v, at(a, 2)], [b, v, at(b, 2)], [b, v, at(b, 1) - drop], [a, v, at(a, 1) - drop], skin);
    }
  };
  stretch(wall[0][0], end, 0, boards("black"));
  // South of the letters light boards stand over a dark ground, one stretch to about 2.5 m.
  stretch(end, south, 0, boards("brown"));
  const light = boards("weathered"), n = Math.round((south - end) / 2.5), each = (south - end) / n;
  for (let i = 0; i < n; i++) stretch(end + i * each + 0.2, end + i * each + 1.5, 0.08, light, 0.35);
  // The edge of the roadway throws a shadow along the top.
  for (let i = 1; i < wall.length; i++) kit.beam([wall[i - 1][0], face - 0.05, wall[i - 1][1] - 0.02], [wall[i][0], face - 0.05, wall[i][1] - 0.02], 0.5, 0.25, "plain/brown");
  for (const [c, a, b, foot, high] of data.letters) kit.letters(c, [u(a), face], [u(b), face], z(foot), high, { ink: "white", board: "black", out: 0.06, fill: 1 });
});
