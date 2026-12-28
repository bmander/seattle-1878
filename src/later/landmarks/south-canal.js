// The trestle of the South Canal of Eugene Semple, 1901, from ES, ET and EU.
//
// It carried the earth that was washed out of Beacon Hill. A flume of planks runs along the top of
// the bents, and a deck for the workmen some three metres below it. It comes down from the hill over
// Grant Street, turns north along the flats and bends back to the street. seattle/fits/fit_south_flats.py
// has the cameras, and docs/research/south-flats.md the numbers. The line is good to some 15 m and the
// heights to 3 m. Guesses: the width, the braces and how the flume turns its corners.
import { register } from "./index.js";

const HILL = [[-1157, -3683, -36.0], [-1174, -3655.5, -37.2]];
const OVER = [[-1174, -3655.5, -37.2], [-1183, -3641, -37.6]];
const FLATS = [[-1183, -3641, -37.6], [-1193, -3624, -37.6], [-1193, -3602, -37.0], [-1171, -3528, -39.0], [-1104, -3425, -43.0], [-1097, -3372, -44.5], [-1028, -3337, -45.7], [-979, -3320.5, -49.6]];

register("south-canal-trestle", (kit, record) => {
  const [x, y] = record.at, wood = "timber/weathered", board = "boards/weathered";
  const local = (line, down = 0) => line.map(([a, b, z]) => [a - x, b - y, z - record.floor - down]);
  const flume = (line) => {
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), s = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      for (const o of [-1.05, 1.05]) kit.beam([p[0] + s[0] * o, p[1] + s[1] * o, p[2] + 0.1], [q[0] + s[0] * o, q[1] + s[1] * o, q[2] + 0.1], 0.12, 1.2, board);
    }
  };
  for (const [line, every] of [[HILL, 4.9], [FLATS, 4.9], [OVER, 60]]) {
    kit.trestle(local(line, 0.6), { wide: 2.6, every, skin: "timber/pile", deck: "deck/plank" });
    flume(local(line));
  }
  // The lower deck, on the long stretch only.
  const low = local(FLATS.slice(2, 7), 3.8);
  for (let i = 1; i < low.length; i++) kit.beam([...low[i - 1]], [...low[i]], 3.4, 0.16, "deck/plank");
  // Two struts carry the span over the street.
  const [p, q] = local(OVER, 1.1), m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
  for (const end of [p, q]) kit.beam([end[0], end[1], end[2] - 5], m, 0.3, 0.3, wood, { ends: false });
});
