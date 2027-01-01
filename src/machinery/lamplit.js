import * as T from "three";
import { beam } from "../headlamp.js";
import { dusk } from "../horizon.js";
import { shadows } from "./shade.js";
import { engineMaterial } from "./workshop.js";
// The light in a house that has no gas and no current: the sky in its windows at the hour of the
// day, and oil lamps, which are stronger than any was, so that one sees the rooms. The way of
// power/powerPaint.js. The Hotel Denny and the Stetson and Post Block are lit by it.
const { sin } = Math;
export const f = (x) => x.toFixed(3);
export const LANTERN = 3.1;
export const v3 = (a) => `vec3(${f(a[0])},${f(a[2])},${f(-a[1])})`;
export const pours = (list) => list.map(({ at, way, area }) => `sum+=pour(p,d,${v3(at)},${v3([...way, 0])},${f(area)},wrap);`).join("\n ");

// inside: GLSL that tells whether p is within the walls. evening: what the windows give at p
// toward d. swept: how clean the floor is there. outside: what the lanterns give beyond the walls.
// lights: the share of lamp i, at the place l, that comes to p, where floors part them, and
// more: what GLSL it needs for that. made: GLSL
// for void made(paint, n, p, d, q, kind), which draws what the surfaces are made of. tint: the
// colour of the flames, and hue GLSL for what lamp i has instead of it, as a factor. dust: how much of it lies about. A material with a map is lettering or a picture.
export function painted({ shade, lanterns, inside, evening, swept, outside, fire = "", lights = "1.", more = "", made = "", tint = [1, 0.53, 0.2], hue = "vec3(1.)", dust = 1, bounce = 1, carry = 200 }) {
  const { shadeVolume, shadeGlsl, castShade } = shadows(shade), N = lanterns.length;
  const glsl = `
uniform mat4 hall;
uniform float flicker,glow;
${shadeGlsl}
${beam}
${dusk}
// 1 within the walls. p is x, z, -y.
float within(vec3 p){
${inside}
}
${more}
// The evening through one opening: its middle, the way inward and its area.
float pour(vec3 p,vec3 d,vec3 o,vec3 way,float area,float wrap){
 vec3 a=o-p;float r=dot(a,a);a/=sqrt(r);
 return area*clamp(-dot(a,way)*1.1-.04,0.,1.)*max(0.,dot(d,a)*(1.-wrap)+wrap)/(3.1416*r+area*.8);
}
vec3 evening(vec3 p,vec3 d,float wrap){
${evening}
}
vec4 flame(int i){
 ${lanterns.map(([x, y, z, p], i) => `${i < N - 1 ? `if(i==${i})` : ""}return vec4(${v3([x, y, z])},${f(p * LANTERN)});`).join("\n ")}
}
vec3 light(vec4 paint,vec3 at,vec3 n,float open){
 vec3 v=normalize(cameraPosition-at);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n,w=mat3(hall)*v,r=reflect(-w,d);
 float in_=within(p+d*vec3(.2,.1,.2));
 vec2 shadow=shade(p+d*.1,d);
 open*=mix(1.,.3+.7*shadow.y,in_);
 float sky=clamp(.50+.46*n.y-.08*n.x+.05*n.z,.09,1.);
 vec3 col=paint.rgb*(outside(at,n,sky)*open*open*(1.-in_)+(9.5*evening(p,d,.22)+vec3(.0085,.0092,.0115)*skyShare()*(1.2+.5*d.y))*open*in_);
 vec3 mirror=mirrored(r)*(1.-in_)+(2.2*evening(p,r,.05)+.003)*in_;
 col+=mirror*open*paint.a*(.16+.84*edge)*mix(vec3(1.),paint.rgb*2.4,.6);
 float lit=0.,gloss=mix(9.,95.,paint.a*paint.a),spark=.1+.95*paint.a*paint.a,most=.35+.65*open;
 vec3 sum=vec3(0.),gleam=vec3(0.);
 for(int i=0;i<${N};i++){
  vec4 l=flame(i);
  vec3 a=l.xyz-p;float q=dot(a,a);
  if(q>${f(carry)})continue;
  a/=sqrt(q);
  // Its own foot and its cover shade the flame below and above.
  float power=l.w*flicker*(.3+.7*smoothstep(.98,.8,abs(a.y)))*smoothstep(${f(carry)},${f(carry * 0.45)},q)*mix(1.,shadow.x,smoothstep(.02,.3,q));
  // What stands outside is lit through the panes alone.
  power*=mix(${outside},1.,in_)*(${lights});
  vec3 tint=vec3(${tint.map(f)})*${hue}*power/(.5+q);
  lit+=power/(5.+q);
  sum+=tint*max(0.,dot(d,a)*.8+.2);
  gleam+=tint*pow(max(0.,dot(normalize(a+w),d)),gloss);
 }
${fire}
 vec3 tint=mix(vec3(1.),paint.rgb*1.6,.55);
 col+=paint.rgb*sum*most+paint.a*spark*gleam*tint;
 // What the pale walls and ceilings throw back.
 col+=paint.rgb*vec3(1.,.6,.3)*min(1.2,lit)*${f(0.2 * bounce)}*in_*(.85+.15*d.y)*(.3+.7*shadow.y);
 if(headlight.w>0.)col+=beam(at,n)*(paint.rgb+paint.a*.35*pow(max(0.,dot(normalize(normalize(headlight.xyz-at)+v),n)),24.))*mix(1.,.2,in_);
 return col*mix(1.,1.4,in_);
}
vec3 glint(vec3 at,vec3 n){
 vec3 v=normalize(cameraPosition-at);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n,w=mat3(hall)*v,r=reflect(-w,d);
 float in_=within(p+d*.25);
 vec3 shine=(mirrored(r)*(1.-in_)+2.*evening(p,r,.05)*in_)*(.05+.5*edge);
 for(int i=0;i<${N};i++){
  vec4 l=flame(i);
  vec3 a=l.xyz-p;float q=dot(a,a);
  shine+=vec3(${tint.map(f)})*l.w*in_/(1.3+q)*.6*pow(max(0.,dot(normalize(a/sqrt(q)+w),d)),480.);
 }
 return shine;
}
#if !defined(DRAWN)&&!defined(GLASS)
${made}
// Nobody has polished anything here for years: plaster dust lies on what looks up, thin
// where the watchman goes his round.
void wear(inout vec4 paint,inout vec3 n,vec3 at,vec3 part,vec3 q,float kind,float depth){
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n;
${made ? " made(paint,n,p,d,q,kind);\n" : ""} if(within(p+d*.12)<.5)return;
 if(kind>1.5&&kind<2.5)n=normalize(n+(vec3(noise(part.yz*37.),noise(part.zx*37.+5.),noise(part.xy*37.+2.))-.5)*.07*smoothstep(9.,2.,depth));
 if(d.y<.7)return;
 float grains=noise(p.xz*1.7+p.y)*.5+noise(p.xz*9.)*.3+noise(p.xz*61.)*.2;
${swept}
 float dust=${f(dust)}*smoothstep(.25,.95,grains+.12)*(.5-.38*min(1.,round_));
 paint.rgb=mix(paint.rgb,vec3(.33,.3,.26)*(.8+.4*grains),dust*.55);
 paint.a*=1.-.8*dust;
}
#endif
`;
  return {
    castShade,
    uniforms: () => ({ hall: { value: new T.Matrix4() }, flicker: { value: 1 }, glow: { value: 1 }, shades: { value: shadeVolume() }, shaded: { value: 0 } }),
    material: (uniforms, glass = false, map = null) => engineMaterial(uniforms, map, 1, glass, glsl),
  };
}

// Called with the time in seconds.
export function light(uniforms, matrixWorld, time) {
  uniforms.hall.value.copy(matrixWorld).invert();
  uniforms.flicker.value = 0.98 + 0.02 * sin(time * 7.3) + 0.015 * sin(time * 15.7);
  uniforms.glow.value = 0.86 + 0.09 * sin(time * 5.1) + 0.07 * sin(time * 11.3 + 1) + 0.05 * sin(time * 19.7);
}
