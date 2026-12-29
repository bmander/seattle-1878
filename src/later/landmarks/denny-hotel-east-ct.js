// The houses that McDonald's view from the corner of the Denny Hotel (CT) shows between Fifth and Ninth, about 1892.
// Read by seattle/fits/fit_denny_hotel_east.py, described in docs/research/denny-hotel-east.md.
import data from "../../../data/later/denny-hotel-east/ct.json" with { type: "json" };
import { register } from "./index.js";
import { course, measured } from "./denny-hotel-east-parts.js";

const MORE = {
  // The barn is boarded upright, with light boards at its corners.
  DE0671: { on: "boards", over: 0.5, hood: false },
  DE0667: { on: "boards", door: "black" },
  // The gallery behind has white gutters, posts and rails on two floors.
  DE0668: { over: 0.1, on: "boards", foot: "posts" },
  DE0673: { over: 0.1, on: "boards", foot: "posts" },
  // A plain box with a board at the top of its walls.
  DE0677: { over: 0, draw(kit, { wall, m, t }) { for (const s of ["front", "left", "back", "right"]) course(kit, wall(s), m.high - 0.25, 0.25, 0.12, t); } },
  DE0685: { over: 0, draw(kit, { wall, m, t }) { for (const s of ["front", "left", "back", "right"]) course(kit, wall(s), m.high - 0.3, 0.3, 0.15, t); } },
  DE0823: { door: "black" },
  // The laundry shows only its long roof and a dark wall under it.
  DE0859: { on: "boards", over: 0.3 },
  // A long shed with a light roof and white doors.
  UN0315: { on: "boards", over: 0.3 },
  DE0714: { porch: "stick" },
  DE0826: { porch: "stick" },
  DE0730: { porch: "stick" },
  // A long white wall without a window that can be told.
  DE0772: { blank: ["back"] },
};
register("hotel-east-de0550", measured(data.DE0550, MORE.DE0550));
register("hotel-east-de0551", measured(data.DE0551, MORE.DE0551));
register("hotel-east-de0575", measured(data.DE0575, MORE.DE0575));
register("hotel-east-de0576", measured(data.DE0576, MORE.DE0576));
register("hotel-east-de0579", measured(data.DE0579, MORE.DE0579));
register("hotel-east-de0659", measured(data.DE0659, MORE.DE0659));
register("hotel-east-de0666", measured(data.DE0666, MORE.DE0666));
register("hotel-east-de0667", measured(data.DE0667, MORE.DE0667));
register("hotel-east-de0668", measured(data.DE0668, MORE.DE0668));
register("hotel-east-de0671", measured(data.DE0671, MORE.DE0671));
register("hotel-east-de0673", measured(data.DE0673, MORE.DE0673));
register("hotel-east-de0677", measured(data.DE0677, MORE.DE0677));
register("hotel-east-de0685", measured(data.DE0685, MORE.DE0685));
register("hotel-east-de0699", measured(data.DE0699, MORE.DE0699));
register("hotel-east-de0710", measured(data.DE0710, MORE.DE0710));
register("hotel-east-de0714", measured(data.DE0714, MORE.DE0714));
register("hotel-east-de0716", measured(data.DE0716, MORE.DE0716));
register("hotel-east-de0717", measured(data.DE0717, MORE.DE0717));
register("hotel-east-de0725", measured(data.DE0725, MORE.DE0725));
register("hotel-east-de0730", measured(data.DE0730, MORE.DE0730));
register("hotel-east-de0737", measured(data.DE0737, MORE.DE0737));
register("hotel-east-de0766", measured(data.DE0766, MORE.DE0766));
register("hotel-east-de0804", measured(data.DE0804, MORE.DE0804));
register("hotel-east-de0823", measured(data.DE0823, MORE.DE0823));
register("hotel-east-de0826", measured(data.DE0826, MORE.DE0826));
register("hotel-east-de0836", measured(data.DE0836, MORE.DE0836));
register("hotel-east-de0859", measured(data.DE0859, MORE.DE0859));
register("hotel-east-un0315", measured(data.UN0315, MORE.UN0315));
register("hotel-east-un0316", measured(data.UN0316, MORE.UN0316));
register("hotel-east-un0435", measured(data.UN0435, MORE.UN0435));
register("hotel-east-un0628", measured(data.UN0628, MORE.UN0628));
register("hotel-east-un0653", measured(data.UN0653, MORE.UN0653));
register("hotel-east-de0769", measured(data.DE0769, MORE.DE0769));
register("hotel-east-de0770", measured(data.DE0770, MORE.DE0770));
register("hotel-east-de0772", measured(data.DE0772, MORE.DE0772));
