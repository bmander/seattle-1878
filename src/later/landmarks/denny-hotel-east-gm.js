// The houses about Fourth, Pike and Pine that Haynes's view from beside the place of the Denny Hotel (GM) shows, about 1890.
// Read by seattle/fits/fit_denny_hotel_east.py, described in docs/research/denny-hotel-east.md.
import data from "../../../data/later/denny-hotel-east/gm.json" with { type: "json" };
import { register } from "./index.js";
import { SHINGLE, course, long, measured, shop } from "./denny-hotel-east-parts.js";

// A board under the cornice of a flat roof.
const crown = (kit, { wall, m, t }) => { for (const s of ["front", "left", "back", "right"]) course(kit, wall(s), m.high - 0.35, 0.35, 0.18, t); };
// The white posts and rails of the galleries on Fourth, and the two small gables over them.
function gables(kit, { m, t }) {
  const edge = kit.onWall([m.l + 0.1, m.f - 2.2], [m.r - 0.1, m.f - 2.2]), wide = m.r - m.l - 0.2;
  for (const x of [0.02, 0.2, 0.4, 0.6, 0.8, 0.98]) kit.bar(edge, x * wide - 0.09, x * wide + 0.09, 0, m.high, 0.18, t);
  kit.bar(edge, 0, wide, m.high * 0.5 + 0.75, m.high * 0.5 + 0.9, 0.1, t);
  for (const at of [0.21, 0.79]) {
    const x = m.l + (m.r - m.l) * at, w = 2.1, f = m.f - 2.45, z = m.high - 0.15, top = z + 2.1;
    kit.plane([[x - w, f, z], [x + w, f, z], [x, f, top]], t);
    kit.plane([[x, f - 0.25, top + 0.12], [x, m.f + 1.6, top + 0.12], [x - w - 0.3, m.f + 1.6, z - 0.12], [x - w - 0.3, f - 0.25, z - 0.12]], SHINGLE);
    kit.plane([[x, m.f + 1.6, top + 0.12], [x, f - 0.25, top + 0.12], [x + w + 0.3, f - 0.25, z - 0.12], [x + w + 0.3, m.f + 1.6, z - 0.12]], SHINGLE);
  }
}

register("hotel-east-pk0534", measured(data.PK0534, { draw: gables }));
register("hotel-east-pk0235", measured(data.PK0235));
register("hotel-east-pk0241", measured(data.PK0241));
register("hotel-east-pk0250", measured(data.PK0250));
register("hotel-east-pk0224", measured(data.PK0224));
register("hotel-east-pk0309", measured(data.PK0309));
register("hotel-east-pk0311", measured(data.PK0311));
register("hotel-east-pk0314", measured(data.PK0314));
register("hotel-east-pk0536", measured(data.PK0536));
register("hotel-east-vf0002", measured(data.VF0002, { on: "boards", over: 0.25 }));
register("hotel-east-de0662", measured(data.DE0662));
register("hotel-east-de0664", measured(data.DE0664));
register("hotel-east-de0787", measured(data.DE0787, { over: 0.1, porch: "stick", draw: crown }));
// The stores on Pike. The shops of 401 stand under an awning.
register("hotel-east-un0836", measured(data.UN0836, { over: 0.1, draw(kit, h) { crown(kit, h); shop(kit, h.wall("front"), 0.35, long(h.wall("front")) - 0.35, 2.2, { tall: 2.05, drop: 0.5, out: 1.6 }); } }));
register("hotel-east-un0034", measured(data.UN0034, { over: 0.1, blank: ["front"], draw: crown }));
register("hotel-east-un0050", measured(data.UN0050, { over: 0.1, draw: crown }));
register("hotel-east-un0037", measured(data.UN0037, { over: 0.1, draw: crown }));
register("hotel-east-un0038", measured(data.UN0038, { over: 0.1, draw: crown }));
register("hotel-east-un0043", measured(data.UN0043));
register("hotel-east-un0081", measured(data.UN0081));
register("hotel-east-un0226", measured(data.UN0226));
register("hotel-east-un0232", measured(data.UN0232));
register("hotel-east-un0056", measured(data.UN0056));
register("hotel-east-un0062", measured(data.UN0062));
register("hotel-east-pk0306", measured(data.PK0306));
