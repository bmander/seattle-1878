import * as T from "three";
import { edger, lamps, plan, planer, saw, swing } from "./millPlan.js";
import { beam, headlamp } from "../headlamp.js";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { shadeGlsl, shadeVolume } from "./millShade.js";
import { engineMaterial } from "../machinery/workshop.js";
// The light in the mill: oil lamps under the roof, the fire of the boiler, and what is
// left of the dusk, which comes in through the open bays. Outside the walls it is the
// evening of the town.
const { PI, sin, abs, min } = Math;
const { length: L, half, bays, peak, open, hatch } = plan, bay = L / bays;
export const openTop = 3.62; // the bays are open from the floor to the wall plate
const CELLS = [72, 16];

// Openings as [side, from, to, share of the height]: south, north, east and west.
const openings = [
  ...["south", "north"].flatMap((side, i) => open[side].map((j) => [i, j * bay + 0.16, (j + 1) * bay - 0.16])),
  [2, -1.8, 1.8], [2, ...hatch.l, 0.4],
];
// How much of the evening reaches each square of the floor, from every side. A share of
// the sky that a wall sees which looks that way, at the height of the hands.
function daylight() {
  const [n, m] = CELLS, data = new Uint8Array(n * m * 4), area = 0.5 * 0.82;
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) {
      const s = ((i + 0.5) * L) / n, l = -half + ((j + 0.5) * 2 * half) / m, sum = [0, 0, 0, 0];
      for (const [side, a, b, share = 1] of openings) {
        const away = side === 2 ? L - s : side ? half - l : l + half, along = side === 2 ? l : s;
        for (let x = a + 0.25; x < b; x += 0.5)
          for (const z of [-0.8, 0, 0.8, 1.7]) {
            const q = away * away, r = q + (x - along) ** 2 + z * z + 0.12;
            // The lean-to hides most of the sky on the south side.
            sum[side] += (area * (q + 0.1)) / (PI * r * r) * (side ? share : 0.62);
          }
      }
      for (let k = 0; k < 4; k++) data[(j * n + i) * 4 + k] = 255 * min(1, sum[k]);
    }
  const texture = new T.DataTexture(data, n, m, T.RGBAFormat);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const LAMP = 10; // how strong a lamp with its reflector is. More than any was, so that one can work by it
const inHall = ([, l]) => abs(l) < half;
// All materials of the mill share these. fire is a point of the scene.
export function millUniforms() {
  const uniforms = {
    lamps: { value: lamps.map(() => new T.Vector4()) },
    fire: { value: new T.Vector3() }, firePower: { value: 0 },
    hall: { value: new T.Matrix4() }, daylight: { value: daylight() },
    shades: { value: shadeVolume() }, shaded: { value: 0 }, carried: { value: new T.Vector3(0, 0, -9) },
  };
  lightLamps(uniforms, new T.Matrix4());
  return uniforms;
}
const spot = new T.Vector3();
// Set the lamps where the mill stands, each with a flicker of its own. The strength
// of a lamp outside the walls is negative, so that the shader knows it from the others.
export function lightLamps(uniforms, matrixWorld, time = 0) {
  uniforms.hall.value.copy(matrixWorld).invert();
  lamps.forEach(([s, l, z, power = 1], i) => {
    spot.set(s, z, -l).applyMatrix4(matrixWorld);
    const flicker = 0.97 + 0.02 * sin(time * (7.1 + i * 0.37) + i * 2.1) + 0.015 * sin(time * (15.3 + i * 0.71) + i);
    uniforms.lamps.value[i].set(spot.x, spot.y, spot.z, inHall([s, l]) ? LAMP * power * flicker : -9 * flicker);
  });
}

// For shaders of others, src/mill/timber.js among them. It brings the headlamp, haze() and
// shown() along and needs the uniforms of millUniforms() and of headlamp.js.
//   vec3 light(vec4 paint, vec3 at, vec3 n, float open)
// is the linear colour of a paint (rgb, and in a its polish 0..1) at a place in the
// scene. n is a unit normal on the side of the eye, open how much of the sky the piece
// itself sees, 0..1. End with gl_FragColor=vec4(shown(haze(colour,depth)),1.).
export const millLight = `
uniform vec4 lamps[${lamps.length}];
uniform vec3 fire;
uniform float firePower;
uniform mat4 hall;
uniform sampler2D daylight;
${shadeGlsl}
${beam}
${dusk}
// The place in the house: s east, z up, -l. x of the answer: 1 outside, 0 in the hall.
// y: what the floor above leaves of the light.
vec2 room(vec3 p){
 float side=abs(p.z),roof=${peak.toFixed(3)}+.1-side*.436;
 float beyond=max(max(smoothstep(${(half - 0.1).toFixed(3)},${(half + 0.75).toFixed(3)},side),max(smoothstep(.1,-.6,p.x),smoothstep(${(L - 0.1).toFixed(3)},${(L + 0.6).toFixed(3)},p.x))),step(roof,p.y));
 return vec2(beyond,mix(1.-.72*smoothstep(-.12,-.5,p.y),1.,beyond));
}
vec3 evening(vec3 p,vec3 d,float wrap){
 vec4 e=texture2D(daylight,vec2(p.x/${L.toFixed(4)},.5-p.z/${(2 * half).toFixed(4)}));
 vec4 to=max(vec4(0.),vec4(d.z,-d.z,d.x,-d.x))*(1.-wrap)+wrap;
 return vec3(.115,.132,.19)*skyShare()*dot(e,to);
}
vec3 light(vec4 paint,vec3 at,vec3 n,float open){
 vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n;
 // A face belongs to the side it looks to.
 vec2 where=room(p+vec3(d.x,0.,d.z)*.5),shadow=shade(p+d*.45*where.x,d);
 open*=mix(.25+.75*shadow.y,.6+.4*shadow.y,where.x);
 // Under the lean-to only the south is open.
 float eaves=where.x*(p.z>0.&&p.z<13.2&&p.y<3.9-.27*(p.z-6.4)&&p.x>0.&&p.x<${L.toFixed(2)}?.7+.6*max(0.,d.z):1.);
 float sky=clamp(.50+.46*n.y-.08*n.x+.05*n.z,.09,1.);
 vec3 col=paint.rgb*(outside(at,n,sky)*open*open*eaves+3.6*evening(p,d,.3)*open*(1.-where.x)*where.y);
 float metal=smoothstep(.4,.85,paint.a),turn=atan(r.z,r.x+1e-4);
 vec3 mirror=mix(vec3(.004,.004,.006),vec3(.10,.125,.195)*skyShare(),smoothstep(-.12,.5,r.y))*eaves+(mix(2.4,1.3,metal)*evening(p,mat3(hall)*r,.08)*smoothstep(.75,.2,r.y)+.004)*(1.-where.x);
 // Polished metal has little colour of its own. It shows the lit floor below, the walls
 // around with posts and bays, and the dark under the roof.
 mirror+=(vec3(.105,.062,.028)*smoothstep(.1,-.6,r.y)+metal*vec3(.2,.125,.066)*exp(-9.*r.y*r.y)*(.55+.45*sin(turn*5.+at.x*.4)*sin(turn*2.+1.)))*(1.-where.x)*where.y*(.3+.7*shadow.x);
 mirror*=.35+.65*shadow.y;
 col+=mirror*open*paint.a*(.16+.84*max(edge,metal*.85))*mix(vec3(1.),paint.rgb*2.4,mix(.6,.9,metal));
 paint.rgb*=1.-.5*metal;
 // A dull thing scatters the lamp widely, a polished one shows it small and bright.
 float open2=.35+.65*open,gloss=mix(9.,95.,paint.a*paint.a),spark=.1+.95*paint.a*paint.a;
 vec3 tint=mix(vec3(1.),paint.rgb*mix(1.6,3.2,metal),.55);
 // A lamp on the other side of the wall shows only through the open bays.
 for(int i=0;i<${lamps.length};i++){
  vec3 a=lamps[i].xyz-at;float w=dot(a,a);
  if(w>260.)continue;
  a/=sqrt(w);
  // The reflector keeps the light from the roof.
  float power=lamps[i].w*(.1+.9*smoothstep(-.35,.2,a.y));
  power=power<0.?-power*mix(.12,1.,where.x):power*mix(1.,.3,where.x)*where.y;
  power*=shadow.x*1.42*smoothstep(260.,170.,w);
  col+=vec3(1.,.58,.235)*power/(1.3+w)*(paint.rgb*max(0.,dot(n,a)*.72+.28)*open2+paint.a*spark*pow(max(0.,dot(normalize(a+v),n)),gloss)*tint);
 }
 // What the boards throw back.
 col+=paint.rgb*vec3(.075,.052,.034)*(1.-where.x)*where.y*(.75-.25*n.y)*(.25+.75*shadow.y)*(.45+.55*shadow.x);
 vec3 b=fire-at;float e=dot(b,b);b/=sqrt(e);
 col+=vec3(1.,.33,.07)*firePower/(.1+e)*(paint.rgb*max(0.,dot(n,b)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(b+v),n)),18.));
 if(headlight.w>0.)col+=beam(at,n)*(paint.rgb+paint.a*.35*pow(max(0.,dot(normalize(normalize(headlight.xyz-at)+v),n)),24.))*mix(.2,1.,where.x);
 return col;
}
vec3 glint(vec3 at,vec3 n){
 vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz;
 vec2 where=room(p);
 vec3 shine=(mix(vec3(.004,.004,.006),vec3(.10,.125,.195)*skyShare(),smoothstep(-.12,.5,r.y))*where.x+evening(p,mat3(hall)*r,.1)*(1.-where.x))*(.05+.5*edge);
 for(int i=0;i<${lamps.length};i++){
  vec3 a=lamps[i].xyz-at;float w=dot(a,a);
  shine+=vec3(1.,.58,.235)*abs(lamps[i].w)/(1.3+w)*.6*pow(max(0.,dot(normalize(a/sqrt(w)+v),n)),160.);
 }
 return shine;
}
`;
// How things look after years in a mill. For the materials of workshop.js alone: a casting
// is sandy and rusts where its paint is off, turned steel keeps the marks of the tool,
// boards have knots, sawdust lies on what looks up, and the floor about the engines is
// black with oil. part is the place in the piece itself, q the same with x along it.
const dusty = [[saw.s, 2.6], [edger.s, 1.8], [swing.s, 1.4], [planer.s, 2]]; // where dust falls, and how far it flies
const oily = [[37.4, 43.5, -5.3, -3.6], [45.9, 47.9, -6.1, -2.2]];
const wear = `
#if !defined(DRAWN)&&!defined(GLASS)
void wear(inout vec4 paint,inout vec3 n,vec3 at,vec3 part,vec3 q,float kind,float depth){
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n;
 float close=smoothstep(7.,1.2,depth),within=1.-room(p).x;
 // Turned out of the axes, or a flat face would show stripes.
 vec3 o=mat3(2.,-1.,2.,2.,2.,-1.,-1.,2.,2.)/3.*part;
 if(kind>3.5&&kind<4.5){
  vec3 fine=close>0.?vec3(noise(o.yz*310.),noise(o.zx*310.+3.),noise(o.xy*310.+9.))-.5:vec3(0.);
  vec3 slow=vec3(noise(o.yz*19.),noise(o.zx*19.+5.),noise(o.xy*19.+2.))-.5;
  n=normalize(n+fine*.34*close+slow*.16);
  float bare=smoothstep(.63,.74,noise(o.xy*9.+4.)*.3+noise(o.yz*13.)*.3+noise(o.zx*31.+7.)*.22+noise(o.xy*57.)*.18);
  paint.rgb=mix(paint.rgb*(.9+.35*slow.x),vec3(.075,.036,.021),bare*.6);
  paint.a*=1.-.7*bare;
 }else if(kind>4.5&&kind<5.5){
  float mark=noise(vec2(q.x*620.,(q.y+q.z)*5.)),tarnish=noise(q.xy*7.+q.z*5.);
  paint.rgb*=mix(1.,.89+.2*mark,close)*mix(vec3(.8,.75,.68),vec3(1.04),smoothstep(.2,.75,tarnish));
  paint.a*=mix(1.,.8+.4*mark,close)*(.78+.3*tarnish);
 }else if(kind>5.5){
  float fibre=noise(vec2(q.x*9.,(q.y+q.z)*160.));
  paint.rgb*=.8+.4*fibre*close+.25*noise(q.xy*13.+q.z*11.);
  n=normalize(n+(vec3(noise(o.yz*240.),noise(o.zx*240.),noise(o.xy*240.))-.5)*.2*close);
 }else if(kind>.5&&kind<1.5&&grain.y<.8){
  // A knot now and then, with the grain running round it.
  vec2 u=vec2(q.x*1.25,(q.y+q.z*1.31)*5.),c=floor(u);
  float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);
  if(h>.8){
   vec2 o=(u-c-.5-(vec2(fract(h*91.7),fract(h*57.3))-.5)*.55)/vec2(1.25,5.);
   float r=length(o*vec2(.62,1.))*(.72+.56*noise(vec2(atan(o.y,o.x)*1.3+h*40.,h*77.)))+.003*noise(o*210.),big=.008+.012*fract(h*33.1);
   paint.rgb*=mix(.3+.16*noise(vec2(r*420.,h*9.)),1.,smoothstep(big*.75,big*1.25,r))*(1.-.3*smoothstep(big*3.,big,r));
  }
 }
 if(within>.01&&d.y>.72&&p.y>-.3&&p.y<4.){
  float fall=.05+${dusty.map(([s, r]) => `.5*exp(-pow((p.x-${(s + 0.6).toFixed(1)})/${r.toFixed(1)},2.))`).join("+")};
  fall*=smoothstep(-3.4,-1.2,-p.z)*.85+.15; // the engines are wiped
  float grains=noise(p.xz*3.1+p.y)*.42+noise(p.xz*13.)*.25+noise(p.xz*57.)*.18+noise(p.xz*230.)*.15;
  float dust=smoothstep(.72,.97,d.y)*smoothstep(.2,.95,grains+fall*.95-.42)*(kind>4.5?.12:1.)*within;
  paint.rgb=mix(paint.rgb,vec3(.36,.25,.135)*(.75+.5*grains),dust*.8);
  paint.a*=1.-.85*dust;
  if(p.y<.04&&p.x>36.&&p.x<49.&&p.z>1.){
   float oil=0.;vec2 g=vec2(p.x,-p.z);
   ${oily.map(([a, b, c, e]) => `{vec2 o=max(vec2(${a.toFixed(2)},${c.toFixed(2)})-g,g-vec2(${b.toFixed(2)},${e.toFixed(2)}));oil=max(oil,smoothstep(.75,-.05,max(o.x,o.y)+(noise(g*2.7)-.5)*.9+(noise(g*11.)-.5)*.25));}`).join("")}
   paint.rgb*=1.-.66*oil;
   paint.a+=.3*oil;
  }
 }
}
#endif
`;
// The uniforms that belong to it.
export const lit = (uniforms) => ({ lamps: uniforms.lamps, fire: uniforms.fire, firePower: uniforms.firePower, hall: uniforms.hall, daylight: uniforms.daylight, shades: uniforms.shades, shaded: uniforms.shaded, carried: uniforms.carried, ...headlamp, ...light });
// The paints and the vertices of workshop.js under these lamps.
export const millMaterial = (uniforms, map = null, inside = 1, glass = false) => engineMaterial(uniforms, map, inside, glass, millLight + wear);
