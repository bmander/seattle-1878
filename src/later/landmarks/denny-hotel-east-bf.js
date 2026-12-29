// The houses that McDonald's view north from First Hill (BF) shows between Howell, Stewart and Lake Union, about 1892.
// Read by seattle/fits/fit_denny_hotel_east.py, described in docs/research/denny-hotel-east.md.
import data from "../../../data/later/denny-hotel-east/bf.json" with { type: "json" };
import { register } from "./index.js";
import { course, long, measured, shop } from "./denny-hotel-east-parts.js";

const MORE = {
  // The store has a cornice on both streets, a white front and two light awnings at the corner.
  DE0480: {
    over: 0, foot: "boards",
    draw(kit, { wall, m, t }) {
      const front = wall("front"), left = wall("left"), end = long(left);
      for (const w of [front, left]) { course(kit, w, m.high - 0.35, 0.35, 0.35, t); course(kit, w, m.high - 0.75, 0.12, 0.12, t); }
      course(kit, front, 4.05, 0.3, 0.2, "plain/brown");
      shop(kit, front, 0.3, long(front) - 0.3, 4.0, { tall: 2.9, drop: 1.4 });
      shop(kit, left, end - 3.2, end - 0.3, 4.0, { tall: 2.9, drop: 1.4 });
    },
  },
  // Two shops under one tall white cornice.
  DE0342: {
    over: 0, hood: false,
    draw(kit, { wall, m, t }) {
      const front = wall("front");
      course(kit, front, m.high - 0.5, 0.5, 0.45, t);
      course(kit, front, m.high - 1.05, 0.14, 0.12, t);
      course(kit, front, 4.45, 0.22, 0.16, t);
    },
  },
  DE0346: { over: 0, draw(kit, { wall, m, t }) { for (const s of ["front", "left"]) { course(kit, wall(s), m.high - 0.9, 0.9, 0.4, t); course(kit, wall(s), m.high - 3.1, 0.3, 0.3, t); } } },
  // The church stands on boards, with corner boards on the tower and louvres in the belfry.
  DE0180: { over: 0.35, belts: [], brick: "brick/brick", draw(kit, { wall, t }) { for (const s of ["front", "left", "right", "back"]) course(kit, wall(s, 1), 5.4, 0.2, 0.12, t); } },
  // A white cone stands on the round corner behind the wide low roof.
  DE0344: {
    over: 0.6, skin: "roof/shingle",
    draw(kit, { record, plain, trim }) {
      const { at, wide, high, rise } = record.towers[0];
      kit.turret({ at, wide, sides: 24, high, roof: "cone", rise, skin: "plain/white", trim, facade: { ...plain, storeys: 2, bays: 6, window: "cottage" } });
    },
  },
  DE0348: { scales: true },
  DE0190: { over: 0.6, belts: [4.4], brick: "brick/brick" },
};
register("hotel-east-de0178", measured(data.DE0178, MORE.DE0178));
register("hotel-east-de0180", measured(data.DE0180, MORE.DE0180));
register("hotel-east-de0182", measured(data.DE0182, MORE.DE0182));
register("hotel-east-de0190", measured(data.DE0190, MORE.DE0190));
register("hotel-east-de0300", measured(data.DE0300, MORE.DE0300));
register("hotel-east-de0313", measured(data.DE0313, MORE.DE0313));
register("hotel-east-de0335", measured(data.DE0335, MORE.DE0335));
register("hotel-east-de0342", measured(data.DE0342, MORE.DE0342));
register("hotel-east-de0344", measured(data.DE0344, MORE.DE0344));
register("hotel-east-de0346", measured(data.DE0346, MORE.DE0346));
register("hotel-east-de0348", measured(data.DE0348, MORE.DE0348));
register("hotel-east-de0461", measured(data.DE0461, MORE.DE0461));
register("hotel-east-de0462", measured(data.DE0462, MORE.DE0462));
register("hotel-east-de0468", measured(data.DE0468, MORE.DE0468));
register("hotel-east-de0475", measured(data.DE0475, MORE.DE0475));
register("hotel-east-de0476", measured(data.DE0476, MORE.DE0476));
register("hotel-east-de0480", measured(data.DE0480, MORE.DE0480));
register("hotel-east-de0487", measured(data.DE0487, MORE.DE0487));
register("hotel-east-de0488", measured(data.DE0488, MORE.DE0488));
register("hotel-east-de0489", measured(data.DE0489, MORE.DE0489));
register("hotel-east-de0490", measured(data.DE0490, MORE.DE0490));
register("hotel-east-de0491", measured(data.DE0491, MORE.DE0491));
register("hotel-east-de0592", measured(data.DE0592, MORE.DE0592));
register("hotel-east-de0629", measured(data.DE0629, MORE.DE0629));
register("hotel-east-de0633", measured(data.DE0633, MORE.DE0633));
register("hotel-east-de0743", measured(data.DE0743, MORE.DE0743));
register("hotel-east-de0744", measured(data.DE0744, MORE.DE0744));
register("hotel-east-de0748", measured(data.DE0748, MORE.DE0748));
register("hotel-east-de0762", measured(data.DE0762, MORE.DE0762));
register("hotel-east-de0765", measured(data.DE0765, MORE.DE0765));
register("hotel-east-un0156", measured(data.UN0156, MORE.UN0156));
register("hotel-east-un0157", measured(data.UN0157, MORE.UN0157));
register("hotel-east-un0158", measured(data.UN0158, MORE.UN0158));
