// The height of the old ground at the places that come in as JSON, null over water. For lay_rails.py.
//   echo "[[0, 0]]" | node seattle/tools/ground_heights.mjs
import { readFileSync } from "node:fs";
import { base } from "../../src/later/ground/base.js";
import { town1878 } from "../../test/town1878.mjs";

const { city, town } = town1878(), ground = base(town, city);
console.log(JSON.stringify(JSON.parse(readFileSync(0, "utf8")).map(([x, y]) => ground.ground(x, y))));
