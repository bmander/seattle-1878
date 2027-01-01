// The light that the electric street lamps throw on the planks, the walls and whatever passes
// below them. All shaders share the lamps, in the coordinates of the scene, as they do the
// headlamp. The streets hang them up with their squares, see later/ground.js, and the first
// station says how bright they burn, see later/customers.js. Without any, nothing is reckoned.
//
// A lamp of 1886 gave its sixteen or thirty-two candles to a few metres of the street. Here it is as
// strong as it looked to eyes that knew only the dark. That is a guess.
import { Vector3 } from "three";

export const MOST = 8; // lamps that light at the same time, the nearest to the eye
export const REACH = 28; // metres that the light of one goes
// How bright the lamps burn against what they should.
export const STREET = { value: 1 };
export const streetLight = { bulbs: STREET, streetLamps: { value: Array.from({ length: MOST }, () => new Vector3()) }, streetLit: { value: 0 } };

// Those of each square: a place in the scene, and the years from and until which it hangs there.
const hung = new Map();
// from, to, look and life are rows of posts as in later/ground/mesh.js, and paint is that of a bulb.
export function hang(square, { count, lists: [from, to, , look, life] }, paint) {
  const lamps = hung.get(square) ?? [];
  for (let i = 0; i < count; i++) {
    if (look[4 * i] !== paint) continue;
    lamps.push({ at: new Vector3(to[3 * i], (from[3 * i + 2] + to[3 * i + 2]) / 2, -to[3 * i + 1]), start: life[2 * i], end: life[2 * i + 1] });
  }
  if (lamps.length) hung.set(square, lamps);
}
export const unhang = (square) => void hung.delete(square);
// Before each frame: which of them light at a date, for an eye at a place in the scene.
export function kindleLamps(year, eye) {
  let all = [...hung.values()].flat().filter(({ start, end }) => year >= start && year < end);
  if (all.length > MOST) all = all.map((lamp) => [lamp.at.distanceToSquared(eye), lamp]).sort(([a], [b]) => a - b).slice(0, MOST).map(([, lamp]) => lamp);
  all.forEach(({ at }, i) => streetLight.streetLamps.value[i].copy(at));
  streetLight.streetLit.value = all.length;
}

// Needs the lampLight of daylight.js.
export const streetGLSL = `
uniform float bulbs;
uniform vec3 streetLamps[${MOST}];
uniform int streetLit;
// The thread of a lamp turns yellow and then red with too few volts.
vec3 thread(){return bulbs*vec3(1.,min(1.,.35+.65*bulbs),min(1.,bulbs));}
// What they give a face at a place. Times its paint, that is what one sees of it.
vec3 streetLight(vec3 at,vec3 n){
 if(streetLit==0||bulbs*lampLight<=.002)return vec3(0.);
 float sum=0.;
 for(int i=0;i<${MOST};i++){
  if(i>=streetLit)break;
  vec3 d=streetLamps[i]-at;
  float r=dot(d,d);
  if(r>${REACH * REACH}.)continue;
  d*=inversesqrt(r+.001);
  // The tin shade over the lamp keeps its light from the upper floors, and is bright below itself.
  float open=mix(1.,smoothstep(.55,.3,-d.y),smoothstep(.1,.5,r)),face=dot(n,d);
  // Rough boards catch the light that skims along them.
  sum+=open*(.2*smoothstep(-.08,.25,face)+.8*max(0.,face))*30./(6.+r)*smoothstep(${REACH * REACH}.,120.,r);
 }
 return vec3(.5,.39,.25)*thread()*lampLight*min(sum,3.);
}
`;
