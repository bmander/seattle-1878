import * as T from "three";
import { beam } from "../headlamp.js";
import { dusk } from "../horizon.js";
import { shadows } from "../machinery/shade.js";
import { engineMaterial } from "../machinery/workshop.js";
import * as hall from "./hallPlan.js";
import { back, ceiling, desk, door, ends, fire, front, lanterns, mirror, north, openings, south, splay, stairs, upstairs, west } from "./hotelPlan.js";
// The light in the empty hotel: what is left of the evening in the windows of the front, the
// lanterns of the watchman and his fire. No gas or current was ever laid on before 1903. The
// lanterns are stronger than any was, so that one sees the rooms. The way of power/powerPaint.js.
// The lobby and the dining hall each have their own, since neither sees much of the other.
const f = (x) => x.toFixed(3), { sin } = Math;
export const LANTERN = 3.1;
const v3 = (a) => `vec3(${f(a[0])},${f(a[2])},${f(-a[1])})`;
const flat = (p) => `vec2(${f(p[0])},${f(p[1])})`;
const pours = (list) => list.map(({ at, way, area }) => `sum+=pour(p,d,${v3(at)},${v3([...way, 0])},${f(area)},wrap);`).join("\n ");

// inside: GLSL that tells whether p is within the walls. evening: what the windows give at p
// toward d. swept: how clean the floor is there. outside: what the lanterns give beyond the walls.
function painted({ shade, lanterns, inside, evening, swept, outside, fire, bounce = 1, carry = 200 }) {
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
 vec3 col=paint.rgb*(vec3(.11,.128,.19)*(.25+.81*sky)*open*open*(1.-in_)+(9.5*evening(p,d,.22)+vec3(.0085,.0092,.0115)*(1.2+.5*d.y))*open*in_);
 vec3 mirror=mix(vec3(.004,.004,.006),vec3(.10,.125,.195),smoothstep(-.12,.5,r.y))*(1.-in_)+(2.2*evening(p,r,.05)+.003)*in_;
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
  power*=mix(${outside},1.,in_);
  vec3 tint=vec3(1.,.53,.2)*power/(.5+q);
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
 vec3 shine=(mix(vec3(.004,.004,.006),vec3(.10,.125,.195),smoothstep(-.12,.5,r.y))*(1.-in_)+2.*evening(p,r,.05)*in_)*(.05+.5*edge);
 for(int i=0;i<${N};i++){
  vec4 l=flame(i);
  vec3 a=l.xyz-p;float q=dot(a,a);
  shine+=vec3(1.,.53,.2)*l.w*in_/(1.3+q)*.6*pow(max(0.,dot(normalize(a/sqrt(q)+w),d)),480.);
 }
 return shine;
}
#if !defined(DRAWN)&&!defined(GLASS)
// Nobody has polished anything here for years: plaster dust lies on what looks up, thin
// where the watchman goes his round.
void wear(inout vec4 paint,inout vec3 n,vec3 at,vec3 part,vec3 q,float kind,float depth){
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n;
 if(within(p+d*.12)<.5)return;
 if(kind>1.5&&kind<2.5)n=normalize(n+(vec3(noise(part.yz*37.),noise(part.zx*37.+5.),noise(part.xy*37.+2.))-.5)*.07*smoothstep(9.,2.,depth));
 if(d.y<.7)return;
 float grains=noise(p.xz*1.7+p.y)*.5+noise(p.xz*9.)*.3+noise(p.xz*61.)*.2;
${swept}
 float dust=smoothstep(.25,.95,grains+.12)*(.5-.38*min(1.,round_));
 paint.rgb=mix(paint.rgb,vec3(.33,.3,.26)*(.8+.4*grains),dust*.55);
 paint.a*=1.-.8*dust;
}
#endif
`;
  return {
    castShade,
    uniforms: () => ({ hall: { value: new T.Matrix4() }, flicker: { value: 1 }, glow: { value: 1 }, shades: { value: shadeVolume() }, shaded: { value: 0 } }),
    material: (uniforms, glass = false) => engineMaterial(uniforms, null, 1, glass, glsl),
  };
}

export const lobby = painted({
  lanterns, outside: ".25*step(p.y,4.)*step(-p.z,-5.)",
  shade: { from: [ends[0] - 0.2, door - 0.4, -0.4], cell: [0.2, 0.2, 0.18], count: [177, 84, 50], reach: 62, lamps: [...lanterns.map(([x, y, z, p]) => [x, y, z, p]), [...fire, 0.8]] },
  inside: ` float x=p.x,y=-p.z,z=p.y;
 if(z<-.2||z>${f(upstairs.ceiling + 0.2)}||x<${f(ends[0] - 0.15)}||x>${f(ends[1] + 0.15)})return 0.;
 if(z>${f(ceiling + 0.12)})return x>${f(stairs.west - 0.2)}&&x<${f(stairs.east + 0.3)}&&y>.2&&y<${f(back + 0.2)}?1.:0.;
 if(y>(${f(south - 0.1)})&&y<${f(north + 0.1)})return 1.;
 if(x<${f(west - 0.1)}||x>${f(mirror(west) + 0.1)})return 0.;
 if(y>0.)return x>${f(stairs.west - 0.15)}&&x<${f(desk.piers[2] + desk.wide + 0.15)}&&y<${f(back + 0.2)}?1.:0.;
 if(y>${f(front - 0.1)})return 1.;
 float in_=min(x-(${f(splay[0][0])}),${f(mirror(splay[0][0]))}-x);
 return y>${f(door - 0.1)}&&in_>((${f(front)})-y)*${f((splay[1][0] - splay[0][0]) / (front - door))}-.12?1.:0.;`,
  evening: ` float sum=0.;
 ${pours(openings)}
 // The corridor sees the windows only from its mouth, the stairs through the lobby.
 float far=max((${f(west)})-p.x,p.x-(${f(mirror(west))}));
 return vec3(.115,.132,.19)*sum*(1.-.85*smoothstep(-.3,3.,far));`,
  fire: ` vec3 a=${v3(fire)}+vec3(0.,.1,.45)-p;float q=dot(a,a);a/=sqrt(q);
 // The fire shines out of its arch.
 float hot=glow*2.6*(p.z<-6.45&&p.y<1.5?1.:smoothstep(-.1,.5,p.z+6.5))*in_*mix(1.,shadow.x,.5)*smoothstep(150.,60.,q);
 col+=vec3(1.,.36,.09)*hot/(1.1+q)*(paint.rgb*max(0.,dot(d,a)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(a+w),d)),18.));`,
  swept: ` float round_=exp(-1.6*pow(abs(p.z+1.7+.35*sin(p.x*.7)),2.))+exp(-1.2*pow(p.x-2.5,2.))*step(-1.7,p.z);`,
});

const { annex, corners, mid } = hall, wall = f(hall.mid - hall.half), bays = [1, 3, 5, 7].map((i) => { const [a, b] = [corners[i], corners[(i + 1) % 8]], l = hall.long(i); return `dot(vec2(x,y)-${flat(a)},${flat([-(b[1] - a[1]) / l, (b[0] - a[0]) / l])})`; });
export const dining = painted({
  lanterns: hall.lanterns, outside: "0.", fire: "", bounce: 1.3, carry: 420,
  shade: { from: [annex.x[0] - 0.3, back - 0.1, -0.3], cell: [0.24, 0.24, 0.24], count: [105, 110, 58], reach: 90, lamps: hall.lanterns.map(([x, y, z, p]) => [x, y, z, p]) },
  inside: ` float x=p.x,y=-p.z,z=p.y;
 if(z<-.2||z>${f(hall.ridge + 0.2)}||y<${f(back - 0.05)}||y>${f(hall.north + 0.2)})return 0.;
 if(x<${wall})return x>${f(annex.x[0] - 0.15)}&&y>${f(annex.y[0] - 0.15)}&&y<${f(annex.y[1] + 0.15)}&&z<${f(annex.high + 0.15)}?1.:0.;
 return x<${f(mid + hall.half + 0.15)}&&min(min(${bays[0]},${bays[1]}),min(${bays[2]},${bays[3]}))>-.15?1.:0.;`,
  // The hall has its windows to itself. Those of the annex reach it through the wide opening.
  evening: ` float sum=0.;
 if(p.x>${f(mid - hall.half - 0.1)}){
 ${pours(hall.openings)}
 }
 float near_=smoothstep(${f(mid - hall.half + 2.5)},${f(mid - hall.half - 1)},p.x);
 if(near_>0.){
 float hall_=sum;sum=0.;
 ${pours(hall.side)}
 sum=hall_+sum*near_;
 }
 return vec3(.115,.132,.19)*sum;`,
  swept: ` float round_=exp(-.35*pow(p.x-${f(mid + 2)},2.))*smoothstep(-${f(hall.north - 2)},-${f(hall.north - 6)},p.z);`,
});
// Called with the time in seconds.
export function light(uniforms, matrixWorld, time) {
  uniforms.hall.value.copy(matrixWorld).invert();
  uniforms.flicker.value = 0.98 + 0.02 * sin(time * 7.3) + 0.015 * sin(time * 15.7);
  uniforms.glow.value = 0.86 + 0.09 * sin(time * 5.1) + 0.07 * sin(time * 11.3 + 1) + 0.05 * sin(time * 19.7);
}
