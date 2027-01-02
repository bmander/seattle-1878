import { f, light as burn, painted, pours, v3 } from "../machinery/lamplit.js";
import { boiler, door, house, lanterns, open, roofAt } from "./firstPlan.js";
// The light in the first mill: the day, which comes in from the south side and from the bay, four
// lanterns, and the fire behind its door. See machinery/lamplit.js.
const S = open.head - open.sill, wide = open.bays.map(([a, b]) => b - a);
const openings = [
  ...open.bays.map(([a, b], i) => ({ at: [(a + b) / 2, house.half, (open.sill + open.head) / 2], way: [0, -1], area: wide[i] * S })),
  { at: [house.long, (open.bay[0] + open.bay[1]) / 2, open.high / 2], way: [-1, 0], area: (open.bay[1] - open.bay[0]) * open.high },
  { at: [-house.long, 0, door.high / 2], way: [1, 0], area: 2 * door.half * door.high },
];
const FIRE = [boiler.s[0] - 0.3, boiler.at, boiler.door.z + 0.1], lights = lanterns.map(([s, l, z]) => [s, l, z, 0.75]);
const paint = painted({
  lanterns: lights, outside: `.35*step(${f(-house.long - 4)},p.x)*step(p.x,${f(house.long + 4)})`, carry: 130, tint: [1, 0.57, 0.24], dust: 0.5, bounce: 1.1,
  shade: { from: [-9.9, -4.2, -0.1], cell: [0.17, 0.17, 0.17], count: [117, 50, 36], reach: 62, lamps: lights },
  inside: ` return p.x>${f(-house.long - 0.02)}&&p.x<${f(house.long + 0.02)}&&abs(p.z)<${f(house.half + 0.02)}&&p.y>-.3&&p.y<${f(roofAt(0, -0.05))}-abs(p.z)*${f(house.rise / house.half)}?1.:0.;`,
  more: "uniform float fire;",
  evening: ` float sum=0.;
 ${pours(openings)}
 return vec3(.115,.132,.19)*skyShare()*sum;`,
  fire: ` {vec3 a=${v3(FIRE)}-p;float q=dot(a,a);a/=sqrt(q);
 float hot=fire*glow*2.4*smoothstep(.45,-.3,p.x-(${f(boiler.s[0])}))*in_;
 col+=vec3(1.,.36,.08)*hot/(.3+q)*(paint.rgb*max(0.,dot(d,a)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(a+w),d)),18.));}`,
  // Sawdust lies where the boots do not go, oil by the engine, and ashes before the fire.
  swept: ` float round_=exp(-1.3*pow(p.z-.2,2.))*smoothstep(-2.5,-5.,p.x)+exp(-5.*pow(p.z-2.05,2.))*step(p.x,2.)+exp(-3.*pow(p.z+2.3,2.))*.6;
 float dusty=smoothstep(3.6,.3,length(vec2((p.x+.4)*.6,p.z+.5)))*step(p.y,.05),oily=smoothstep(1.3,.2,length(vec2((p.x+1.8)*.6,p.z-1.3)))*step(p.y,.05),ashy=smoothstep(1.6,.3,length(vec2(p.x+7.,p.z-3.2)))*step(p.y,.05);
 paint.rgb=mix(paint.rgb,vec3(.46,.32,.17)*(.7+.5*grains),dusty*.75*smoothstep(.2,.6,grains+.3*dusty));
 paint.rgb*=1.-.45*oily*(.4+.6*grains)-.5*ashy*(.4+.6*grains);paint.a+=.2*oily;`,
});
export const { castShade } = paint;
export const firstMaterial = (uniforms, map = null, inside = 1, glass = false) => paint.material(uniforms, glass, map);
export const firstUniforms = () => ({ ...paint.uniforms(), fire: { value: 0.2 } });
export function firstLamps(uniforms, matrixWorld, time, fire) {
  burn(uniforms, matrixWorld, time);
  uniforms.fire.value = fire;
}

