// The low brown houses on Fifth that McDonald's view past the Denny Hotel (BG) shows behind bushes, about 1892.
// Read by seattle/fits/fit_denny_hotel_east.py, described in docs/research/denny-hotel-east.md.
import data from "../../../data/later/denny-hotel-east/bg.json" with { type: "json" };
import { register } from "./index.js";
import { measured } from "./denny-hotel-east-parts.js";

const HIDDEN = { on: "boards", hood: false, porch: false, blank: ["front", "left"] };
register("hotel-east-de0365", measured(data.DE0365, HIDDEN));
register("hotel-east-de0369", measured(data.DE0369, HIDDEN));
