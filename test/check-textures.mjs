// How many textures the shaders of the town ask for. The standard promises 16 to the shader of the
// picture, but Chrome on a phone with a PowerVR C-Series told of 13. A shader that asks for more does
// not link there, and then the ground, the houses and the shrubs of 1878 are not drawn, without a word.
import assert from "node:assert/strict";
import { cast, fragment, solid, vertex } from "../src/shaders.js";

const MOST = 13;
const asked = (text) => new Set([...text.replace(/\/\/.*/g, "").matchAll(/uniform\s+(?:(?:highp|mediump|lowp)\s+)?\w*sampler\w+\s+([^;]+);/g)].flatMap(([, names]) => names.split(",").map((name) => name.trim())));
assert.deepEqual([...asked("uniform sampler2D a,b;// uniform sampler2D c;\nuniform highp sampler2DArray d;")], ["a", "b", "d"]);
for (const [name, text] of Object.entries({ vertex, fragment, solid, cast })) {
  const all = asked(text);
  assert.ok(all.size > 0 && all.size <= MOST, `${name} asks for ${all.size} textures, and ${MOST} are the most: ${[...all].join(", ")}`);
  console.log(`${name}: ${all.size} textures of at most ${MOST}`);
}
