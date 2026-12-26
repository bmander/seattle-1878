import * as T from "three";
import { whole } from "./spare.js";
import survey from "../public/survey/streets.json" with { type: "json" };

// The beaten track wanders within the right of way. Second is traced from V,
// which looks down on it from Denny Hill in 1877-81.
const worn = {
  Second: [[-208.94, 534.63], [-208.8, 440.85], [-208.3, 357], [-207.9, 345], [-207.4, 340], [-208.1, 335],
    [-208.4, 322], [-208.6, 308], [-210, 296], [-211.6, 284], [-212.4, 274], [-212.1, 264], [-211.7, 254], [-210.8, 184.34],
    ...survey.roads.find((r) => r.name === "Second").axis.slice(4)],
};
// The strips of roads.js, by street. The others have the earth of Cherry.
const EARTH = { Front: 2, Mill: 4, Commercial: 4, Washington: 4, "South Second": 5 };

// Local metres. Keep the two street directions separate at junctions.
// Each pair stores distance to the axis and the estimated width of wear.
// Half-metre samples are interpolated on the GPU independently of hill triangles.
export const streetField = () => whole(streets());
// The same in steps, see spare.js.
export function* streets() {
  const w = 1120,
    h = 2880,
    data = new Uint8Array(w * h * 4);
  for (let i = 0; i < data.length; i += 4) data[i] = data[i + 2] = 255;
  // The nearest stretch of street in each direction, on a grid of one metre,
  // with the line of every stretch: a point, its bearing, the metres from the
  // start of the street, and the earth.
  const lanes = new Uint8Array((w * h) / 2).fill(255), stretches = [];
  // The service lane on the 1884 plan has lighter wear and no public
  // street reservation. End its track in the adjoining cartways.
  const alley = { name: "Block 28 alley", axis: [[-270.7,-505],[-270.7,-597]] };
  for (const { name, axis: middle } of [...survey.roads,alley]) {
    const axis = worn[name] ?? middle;
    // Mill is measured from Commercial, like the grid south of it.
    let metres = name === "Mill" ? -axis.slice(1, 4).reduce((d, p, i) => d + Math.hypot(p[0] - axis[i][0], p[1] - axis[i][1]), 0) : 0;
    yield;
    for (let k = 1; k < axis.length; k++) {
      const [x, y] = axis[k - 1],
        [u, v] = axis[k],
        dx = u - x,
        dy = v - y;
      const length = Math.hypot(dx, dy), stretch = stretches.length / 8;
      stretches.push(x, y, dx / length, dy / length, metres, EARTH[name] ?? 3, 0, 0);
      metres += length;
      const north = Math.abs(dy) > Math.abs(dx),
        channel = north ? 0 : 2;
      const imin = Math.max(0, Math.floor((Math.min(x, u) + 400 - 13) * 2)),
        imax = Math.min(w - 1, Math.ceil((Math.max(x, u) + 400 + 13) * 2));
      const jmin = Math.max(0, Math.floor((Math.min(y, v) + 760 - 13) * 2)),
        jmax = Math.min(h - 1, Math.ceil((Math.max(y, v) + 760 + 13) * 2));
      for (let j = jmin; j <= jmax; j++)
        for (let i = imin; i <= imax; i++) {
          const X = i * 0.5 - 400,
            Y = j * 0.5 - 760,
            a = X - x,
            b = Y - y;
          const t = Math.min(1, Math.max(0, (a * dx + b * dy) / (dx * dx + dy * dy)));
          const d = Math.sqrt((a - dx * t) ** 2 + (b - dy * t) ** 2);
          const idx = (j * w + i) * 4 + channel;
          if (d * 20 >= data[idx]) continue;
          if (!(i % 2 || j % 2)) lanes[(j * w) / 2 + i + channel / 2] = stretch;
          const shore = T.MathUtils.smoothstep(-X, 135, 319);
          const lower = T.MathUtils.smoothstep(-Y, 80, 510);
          let wear = 1.58 + 1.65 * shore * lower + 0.6 * lower;
          if (name === alley.name) wear = 1.32;
          if (name === "Front") wear = 2.3 + 5 * T.MathUtils.smoothstep(-Y, 60, 235); // A and G show bare earth from walk to wall
          if (name === "Cherry") wear = 1.82 + 3.04 * shore;
          if (name === "Mill") wear = 5.62;
          if (name === "Pike") wear = 2.55;
          if (name === "Second" || name === "Third") wear += 0.46;
          if (name === "Stewart" || name === "Pine" || name === "Fifth") wear = 1.12;
          data[idx] = Math.round(20 * d);
          data[idx + 1] = Math.round(32 * wear);
        }
    }
  }
  const texture = new T.DataTexture(data, w, h);
  texture.magFilter = texture.minFilter = T.LinearFilter;
  texture.needsUpdate = true;
  const nearest = new T.DataTexture(lanes, w / 2, h / 2, T.RGFormat);
  const lines = new T.DataTexture(new Float32Array(stretches), 2, stretches.length / 8, T.RGBAFormat, T.FloatType);
  nearest.needsUpdate = lines.needsUpdate = true;
  return { streetField: texture, lanes: nearest, stretches: lines };
}
