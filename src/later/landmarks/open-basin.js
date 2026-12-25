// An open basin of boards on the ground, for the old reservoirs on James Street. The map of
// 1893 draws them as rectangles with walls ten feet high and calls them old and empty.
import { register } from "./index.js";

register("open-basin", (kit, record, plan) => {
  const { w, d } = plan.q, high = record.wall ?? 3, thick = 0.3, u = w / 2, v = d / 2, skin = "boards/" + (record.paint ?? "weathered");
  const foot = Math.min(-0.2, ...[[-u, -v], [u, -v], [u, v], [-u, v]].map((p) => kit.ground(...p) - 0.3));
  for (const box of [[-u, -v, u, thick - v], [-u, v - thick, u, v], [-u, thick - v, thick - u, v - thick], [u - thick, thick - v, u, v - thick]])
    kit.box([box[0], box[1], foot], [box[2], box[3], high], skin);
  kit.flat([[-u, -v], [u, -v], [u, v], [-u, v]], 0.05, "deck/pile");
  // Posts outside hold the boards against the water.
  kit.fine(() => {
    for (const [l, at] of [[w, (s, o) => [s, o * (v + 0.1)]], [d, (s, o) => [o * (u + 0.1), s]]]) {
      const n = Math.max(1, Math.round(l / 1.9));
      for (const o of [-1, 1]) for (let i = 0; i <= n; i++) {
        const p = at(l * (i / n - 0.5), o);
        kit.beam([...p, foot], [...p, high - 0.1], 0.2, 0.2, "timber/pile", { ends: false });
      }
    }
  });
});
