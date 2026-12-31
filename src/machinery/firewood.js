import * as T from "three";
import { carryIn } from "./grasp.js";
import { chance } from "../maths.js";
import { glowMaterial, shop } from "./workshop.js";
// What a fire begins with, wherever there is one to light: split wood and a match, as one carries them in the
// hand. Points are ahead, to the left and up from the eye. The tin with the matches has a place of its own.
const at = (draw) => { const b = shop([0, 0, 0]); b.open = 7; b.shade = 0.9; draw(b); return b; };
export const armful = () => at((b) => { for (let i = 0; i < 6; i++) { b.shade = 0.8 + 0.4 * chance(i, 3); const s = 0.52 + 0.075 * (i % 3) + 0.03 * (i > 2), z = -0.36 + 0.07 * (i > 2); b.rod(i % 4 ? "split" : "bark", [s, 0.2 + 0.03 * chance(i, 1), z], [s + 0.02, -0.24, z + 0.01], 0.036, 0.034, 6); } });
export const match = () => at((b) => { b.rod("ash", [0.42, -0.16, -0.2], [0.5, -0.11, -0.14], 0.0035, 0.003, 5); });
export const FLAME = [0.502, -0.109, -0.128];
// It burns at its tip.
export function matchFlame() {
  const wick = shop();
  wick.turned("white", FLAME, [FLAME[0], FLAME[1], FLAME[2] + 0.035], [[0, 0.002], [0.3, 0.007], [0.7, 0.004], [1, 0.0005]], 8);
  const flame = wick.mesh(glowMaterial([1.0, 0.62, 0.22], 2.4));
  flame.geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(flame.geometry.attributes.position.count * 2).fill(0.5), 2));
  return flame;
}
// Upright, with the lid off and four of them looking out.
export function tin(b, [a, l, z]) {
  b.block("red", [a - 0.045, a + 0.045], [l - 0.028, l + 0.028], [z, z + 0.045], 0.004).box("cream", [a - 0.03, a + 0.03], [l - 0.0285, l - 0.028], [z + 0.01, z + 0.036]);
  for (let i = 0; i < 4; i++) b.rod("ash", [a - 0.025 + 0.016 * i, l + 0.01, z + 0.03], [a - 0.03 + 0.02 * i, l + 0.006 * i, z + 0.075], 0.0022, 0.0022, 4).ball("red", [a - 0.03 + 0.02 * i, l + 0.006 * i, z + 0.076], 0.004, 5);
  return b;
}
// Both of them in the hands of somebody in a cab. show(what, eye, yaw, pitch) with "fuel", "match" or null.
export function handful(scene, metal) {
  const hold = new T.Group(), hands = { fuel: armful().mesh(metal, "fuel"), match: match().mesh(metal, "match") }, flame = matchFlame();
  hold.name = "hands";
  hold.rotation.order = "YZX";
  hands.match.add(flame);
  hold.add(...Object.values(hands));
  for (const id in hands) hands[id].visible = false;
  scene.add(hold);
  return { show: (what, eye, yaw, pitch, clock) => { flame.material.uniforms.time.value = clock; carryIn({ homes: {}, hands, hold }, what, eye, yaw, pitch); } };
}
