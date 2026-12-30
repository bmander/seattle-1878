// What the shaders ask of the graphics card. A card that has less does not take the shader, and then
// all that it draws is missing, without a word.
//
// Textures: the standard promises 16 to the shader of the picture, but Chrome on a phone with a PowerVR
// C-Series told of 13. The ground, the houses and the shrubs of 1878 were gone there with the 14th.
//
// Constants and uniforms: the standard promises 224 vectors to the shader of the picture for both together.
// The later houses had tables of 175 in theirs, which grew with every new window. After the B. F. Day School
// brought four, it was missing on the same phone. That this was the cause is likely, but not confirmed there:
// ?debug=shaders tells, see src/refusals.js. Tables belong in a texture.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { facade, unseen } from "../src/later/facade.js";
import { materials } from "../src/later/ground/shader.js";
import { why } from "../src/refusals.js";
import { cast, fragment, solid, vertex } from "../src/shaders.js";

const TEXTURES = 13, VECTORS = 128; // Plain numbers in a shader may count as constants too, so far from 224.
const ROWS = { mat2: 2, mat3: 3, mat4: 4 }, bare = (text) => text.replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
const uniforms = (text) => [...bare(text).matchAll(/uniform\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+([^;]+);/g)].flatMap(([, type, names]) => names.split(",").map((name) => [type, ...name.trim().split(/[[\]]/)]));
const textures = (text) => new Set(uniforms(text).filter(([type]) => type.includes("sampler")).map(([, name]) => name));
const vectors = (text) => new Map(uniforms(text).filter(([type]) => !type.includes("sampler")).map(([type, name, many = 1]) => [name, (ROWS[type] ?? 1) * many])).values().reduce((sum, n) => sum + n, 0);
// A table of constants, or a list written out without a name, also one whose type or length is filled in by the code around it.
const TABLE = /\bconst\s+(?:(?:highp|mediump|lowp)\s+)?(?:float|u?int|bool|[iub]?vec|mat)(?:[2-4]|\$\{[^}]*\})?\s*(?:\w|\$\{[^}]*\})*\s*\[|\b(?:float|u?int|bool|[iub]?vec[2-4]|mat[2-4])\s*\[\s*(?:\d+|\$\{[^}]*\})?\s*\]\s*\(/;

assert.deepEqual([...textures("uniform sampler2D a,b;// uniform sampler2D c;\nuniform highp sampler2DArray d;uniform vec3 e;")], ["a", "b", "d"]);
assert.equal(vectors("uniform mat4 a;uniform highp vec3 b[48],c;uniform sampler2D d;uniform mat4 a;"), 53);
for (const text of ["const vec4 WINA[43]=", "const float a[3]=", "vec2 a[4]=vec2[4](", "float[](1.,2.)", "const vec${rows[0].length} ${name}[${rows.length}]="]) assert.match(text, TABLE);
for (const text of ["const float a=b[2];", "const vec4 AWAY=vec4(2.);", "const [a, b] = c;"]) assert.doesNotMatch(text, TABLE);

const of = (name, { vertexShader, fragmentShader }) => ({ [name + ", corners"]: vertexShader, [name]: fragmentShader });
const shaders = { "Town, corners": vertex, "Town": fragment, "Town, depths": solid, "Town, shadows": cast, ...of("Later houses", facade()), ...of("Later depths", unseen({})) };
for (const [name, look] of Object.entries(materials({}))) Object.assign(shaders, of("Later " + name, look));
for (const [name, text] of Object.entries(shaders)) {
  const all = textures(text), rows = vectors(text);
  assert.ok(all.size <= TEXTURES, `${name} asks for ${all.size} textures, and ${TEXTURES} are the most: ${[...all].join(", ")}`);
  assert.ok(rows <= VECTORS, `${name} asks for ${rows} vectors of uniforms, and ${VECTORS} are the most`);
  assert.doesNotMatch(bare(text), TABLE, `${name} has a table of constants. Put it into a texture, as in src/later/facade.js`);
  console.log(`${name}: ${all.size} textures of at most ${TEXTURES}, ${rows} vectors of at most ${VECTORS}`);
}
// All others, too, have no such table.
for (const file of readdirSync("src", { recursive: true })) if (/\.m?js$/.test(file)) assert.doesNotMatch(bare(readFileSync("src/" + file, "utf8")), TABLE, `src/${file} has a table of constants in a shader`);

// The table of the houses says what styles.js does, at the places that the shader reads.
{
  const { PAINTS, WINDOWS } = await import("../src/later/styles.js"), { data, width, height } = facade().uniforms.vocabulary.value.image;
  const at = (i, row, n) => [...data.subarray(4 * (row * width + i), 4 * (row * width + i) + n)], near = (list) => list.map(Math.fround);
  assert.equal(height, 4);
  Object.values(PAINTS).forEach((paint, i) => assert.deepEqual(at(i, 0, 3), near(paint)));
  Object.values(WINDOWS).forEach((q, i) => {
    assert.deepEqual(at(i, 1, 4), near([q.w, q.h, q.sill, q.head]));
    assert.deepEqual(at(i, 2, 4), near([q.group, q.gap, q.casing, q.deep]));
    assert.deepEqual(at(i, 3, 4), near([q.across, q.up, q.hood, q.kind]));
  });
}

// A program that was not taken has a reason, and one that was has none. Nor has any on a card that is lost.
{
  // And none that is gone already. The browser throws if it is asked for one.
  assert.equal(why({ isContextLost: () => false, getProgramParameter() { throw TypeError(); } }, {}), null);
  const gl = (linked, lost, text) => ({ isContextLost: () => lost, getProgramParameter: () => linked, getProgramInfoLog: () => text, getShaderInfoLog: () => "" });
  assert.equal(why(gl(true, false, "a warning"), { program: 1 }), null);
  assert.equal(why(gl(false, true, ""), { program: 1 }), null);
  assert.equal(why(gl(false, false, " too many \n"), { program: 1 }), "too many");
  assert.ok(why(gl(false, false, ""), { program: 1 }));
}
