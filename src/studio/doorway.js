// The front door of the Felker House, while the gallery of Sammis lies behind it. The house is
// part of the mesh of the town, where the door is shut in all other years. Here is the piece
// that the shaders of the town leave out, and that hidden.js and hop.js must know as well.
import { angle, DECK, face, FLOOR, gate, inside, outside, stands } from "./studioPlan.js";
import { when } from "../time.js";

export const doorway = { gateOpen: { value: stands(when.now) } };
when.on((year) => (doorway.gateOpen.value = stands(year)));

const [x, y] = outside(gate.x, face), [low, high] = [FLOOR + gate.low, DECK + 0.04 + gate.high];
const IN = 0.1, OUT = 0.33, f = (v) => v.toFixed(4);
// Whether a point of the town, as x, y and height, lies in the open doorway.
export function ajar(X, Y, Z) {
  if (!doorway.gateOpen.value || Z < low || Z > high) return false;
  const [a, b] = inside(X, Y);
  return Math.abs(a - gate.x) < gate.half && b > face - IN && b < face + OUT;
}
// Whether a flat panel of the town, by its corners in the axes of three, has the door in it.
export function gated(at) {
  const across = [], up = [];
  for (let i = 0; i < 12; i += 3) {
    const [a, b] = inside(at[i], -at[i + 2]);
    if (Math.abs(b - face) > 0.35) return false;
    across.push(a), up.push(at[i + 1]);
  }
  return Math.min(...across) < gate.x + gate.half && Math.max(...across) > gate.x - gate.half && Math.min(...up) < high && Math.max(...up) > low;
}
export const ajarGLSL = `
uniform bool gateOpen;
bool ajar(vec3 p){
 if(!gateOpen||p.z<${f(low)}||p.z>${f(high)})return false;
 vec2 a=p.xy-vec2(${f(x)},${f(y)});
 a=vec2(a.x*${f(Math.cos(angle))}+a.y*(${f(Math.sin(angle))}),a.y*${f(Math.cos(angle))}-a.x*(${f(Math.sin(angle))}));
 return abs(a.x)<${f(gate.half)}&&a.y>-${f(IN)}&&a.y<${f(OUT)};
}
`;
