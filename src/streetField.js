import * as T from "three";
import survey from "../public/survey/streets.json" with { type: "json" };

// Local metres. Keep the two street directions separate at junctions.
// Each pair stores distance to the axis and the estimated width of wear.
// Half-metre samples are interpolated on the GPU independently of hill triangles.
export function streetField() {
  const w = 1120,
    h = 2880,
    data = new Uint8Array(w * h * 4);
  for (let i = 0; i < data.length; i += 4) data[i] = data[i + 2] = 255;
  // The service lane on the 1884 plan has lighter wear and no public
  // street reservation. End its track in the adjoining cartways.
  const alley = { name: "Block 28 alley", axis: [[-270.7,-505],[-270.7,-597]] };
  for (const { name, axis } of [...survey.roads,alley]) {
    for (let k = 1; k < axis.length; k++) {
      const [x, y] = axis[k - 1],
        [u, v] = axis[k],
        dx = u - x,
        dy = v - y;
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
  return texture;
}
