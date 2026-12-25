// The two block houses of Seattle. PCAD tells of the south one: two floors of half-squared
// logs, the upper one standing out over the lower, with openings for rifles, under a gable
// roof. No size is known, and no photograph. The north one is drawn alike.
import { register } from "./index.js";

const rect = (w, d) => [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];

register("blockhouse", (kit, record, { q: { w, d } }) => {
  const out = 0.55, low = 2.5, high = 4.75, rise = 1.9, lower = rect(w - 2 * out, d - 2 * out), upper = rect(w, d);
  const log = kit.facade({ on: "log", paint: "weathered", trim: "weathered", bays: 0, foot: "boards", lit: 0 });
  lower.forEach((a, i) => kit.wall(a, lower[(i + 1) % 4], low, log));
  upper.forEach((a, i) => kit.wall(a, upper[(i + 1) % 4], high - low, log, { from: low, gable: i % 2 ? 0 : rise }));
  // The floor of the upper storey from below, and the roof.
  kit.plane([...upper].reverse().map(([u, v]) => [u, v, low]), "timber/weathered");
  kit.gable([-w / 2, -d / 2, w / 2, d / 2], high, rise, { along: "v", over: 0.4, skin: "boards/grey", trim: "weathered" });
  kit.solid(-w / 2 + out, -d / 2 + out, w / 2 - out, d / 2 - out);
  kit.fine(() => {
    upper.forEach((a, i) => {
      const b = upper[(i + 1) % 4], long = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b);
      kit.bar(p, -0.08, long + 0.08, low - 0.02, low + 0.26, 0.09, "timber/weathered");
      for (let x = 1.1; x < long - 0.6; x += (long - 2.2) / 3 - 1e-6) kit.bar(p, x - 0.2, x + 0.2, low + 1.1, low + 1.28, 0.02, "plain/black", { ends: false, top: false, under: false });
    });
    const p = kit.onWall(lower[0], lower[1]), m = (w - 2 * out) / 2;
    kit.bar(p, m - 0.55, m + 0.55, -0.3, 1.95, 0.05, "timber/plank");
    kit.bar(p, m - 0.55, m + 0.55, 0.5, 0.62, 0.1, "timber/weathered");
    kit.bar(p, m - 0.55, m + 0.55, 1.45, 1.57, 0.1, "timber/weathered");
  });
});
