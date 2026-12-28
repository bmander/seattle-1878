// How many textures the shaders of the town ask for. A graphics card must give 16 to the shader of the
// corners and 16 to that of the picture, but with 17 in both together some phones draw nothing at all.
import assert from "node:assert/strict";
import { cast, fragment, solid, vertex } from "../src/shaders.js";

const MOST = 16;
const asked = (text) => [...text.replace(/\/\/.*/g, "").matchAll(/uniform\s+(?:(?:highp|mediump|lowp)\s+)?\w*sampler\w+\s+([^;]+);/g)].flatMap(([, names]) => names.split(",").map((name) => name.trim()));
assert.deepEqual(asked("uniform sampler2D a,b;// uniform sampler2D c;\nuniform highp sampler2DArray d;"), ["a", "b", "d"]);
for (const [name, text] of Object.entries({ fragment, solid, cast })) {
  const all = new Set([...asked(vertex), ...asked(text)]);
  assert.ok(all.size > 3 && all.size <= MOST, `${name} and vertex ask for ${all.size} textures, and ${MOST} are the most: ${[...all].join(", ")}`);
  console.log(`${name}: ${all.size} textures of at most ${MOST}`);
}
