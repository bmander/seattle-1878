import * as T from "three";
import { f, light as burn, painted, pours, v3 } from "../machinery/lamplit.js";
import { boiler, bulbs, door, house, lanterns, roofAt, windows } from "./lightPlan.js";
// The light in the first station: eleven lamps on the current of its own dynamos, which sink with it
// and turn red, two oil lanterns, the fire behind its door, the flash of a switch, and the evening in
// the door and the windows. See machinery/lamplit.js.
const { max, min } = Math;
// The bulbs hang close together, so that a few lights do for all of them: [s, l, z, strength, the first lantern after them].
export const lights = [[-5.3, 0, 2.5, 0.75], [-2.4, -2.5, 2.55, 0.85], [-0.4, 1.0, 2.5, 0.75], [1.5, -0.9, 2.45, 0.85], [3.6, 1.1, 2.5, 0.8], [5.9, 1.2, 2.55, 0.45], ...lanterns.map(([s, l, z]) => [s, l, z, 0.8])];
const CURRENT = lights.length - lanterns.length;
const openings = [
  { at: [-house.long, 0, door.high / 2], way: [1, 0], area: 2 * door.half * door.high },
  ...[-1, 1].flatMap((side) => windows.s.map((s) => ({ at: [s, side * house.half, (windows.sill + windows.head) / 2], way: [0, -side], area: windows.wide * (windows.head - windows.sill) * 1.5 }))),
];
const FIRE = [boiler.s[0] - 0.3, boiler.at, boiler.door.z + 0.1];
const paint = painted({
  lanterns: lights, outside: `.5*step(p.x,${f(-house.long + 2)})*step(abs(p.z),2.6)`, carry: 160, tint: [1, 0.6, 0.27], dust: 0.4, bounce: 1.25,
  shade: { from: [-7.1, -3.6, -0.1], cell: [0.12, 0.12, 0.12], count: [119, 61, 52], reach: 62, lamps: lights },
  inside: ` return p.x>${f(-house.long - 0.02)}&&p.x<${f(house.long + 0.02)}&&abs(p.z)<${f(house.half + 0.02)}&&p.y>-.2&&p.y<${f(roofAt(0, -0.05))}-abs(p.z)*${f(house.rise / house.half)}?1.:0.;`,
  more: "uniform vec4 filament;uniform float fire;uniform vec4 arc;",
  lights: `(i<${CURRENT}?filament.w:1.)`, hue: `(i<${CURRENT}?filament.rgb:vec3(1.,.86,.72))`,
  evening: ` float sum=0.;
 ${pours(openings)}
 return vec3(.115,.132,.19)*skyShare()*sum;`,
  fire: ` {vec3 a=${v3(FIRE)}-p;float q=dot(a,a);a/=sqrt(q);
 // The fire shines out of its door, not back into the bricks.
 float hot=fire*glow*2.4*smoothstep(.45,-.3,p.x-${f(boiler.s[0])})*in_;
 col+=vec3(1.,.33,.07)*hot/(.3+q)*(paint.rgb*max(0.,dot(d,a)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(a+w),d)),18.));}
 if(arc.w>.001){vec3 a=arc.xyz-p;float q=dot(a,a);a/=sqrt(q);col+=vec3(.62,.78,1.25)*arc.w*3./(.25+q)*in_*(paint.rgb*max(0.,dot(d,a)*.8+.2)+paint.a*.3);}`,
  // The way from the door to the board and to the boiler is swept by boots. By the engine lies oil.
  swept: ` float round_=exp(-1.4*pow(p.z-(2.1-1.4*smoothstep(-4.,-6.5,p.x)),2.));
 float coaly=smoothstep(2.6,.4,length(vec2(p.x-.6,p.z-2.6)))*step(p.y,.05),oily=smoothstep(1.5,.2,length(vec2((p.x-1.9)*.6,p.z+1.2)))*step(p.y,.05);
 paint.rgb*=1.-.6*coaly*(.5+.5*grains)-.45*oily*(.4+.6*grains);paint.a+=.2*oily;`,
});
export const { castShade } = paint;
export const lightMaterial = (uniforms, map = null, inside = 1, glass = false) => paint.material(uniforms, glass, map);
export const lightUniforms = () => ({ ...paint.uniforms(), filament: { value: new T.Vector4(1, 1, 1, 1) }, fire: { value: 0.2 }, arc: { value: new T.Vector4() } });
// What colour a thread of carbon has at a share of the right light.
export const threads = (bright, to = new T.Vector3()) => { const c = min(1, max(0, bright)); return to.set(1, 0.3 + 0.7 * c ** 0.45, 0.05 + 0.95 * c ** 0.7); };
const tone = new T.Vector3();
export function lightLamps(uniforms, matrixWorld, time, bright, fire, flash) {
  burn(uniforms, matrixWorld, time);
  threads(bright, tone);
  uniforms.filament.value.set(tone.x, tone.y, tone.z, bright * 1.15);
  uniforms.fire.value = fire;
  if (flash) uniforms.arc.value.set(flash.at[0], flash.at[2], -flash.at[1], flash.power); else uniforms.arc.value.w = 0;
}
export { bulbs };
