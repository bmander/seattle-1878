import * as T from "three";
import { door, lamps, room, windows } from "./exchangePlan.js";
import { beam, headlamp } from "../headlamp.js";
import { dusk } from "../horizon.js";
import { shadeGlsl, shadeVolume } from "./exchangeShade.js";
import { engineMaterial } from "../machinery/workshop.js";
// The light in the telephone exchange: gas flames in glass globes, and what is left of the dusk
// in two large windows on the street corner. The brothers of these shaders are in
// power/powerPaint.js and mill/millPaint.js. One room, so there is no question of which lamp
// lights what.
const { PI, sin, abs, min } = Math;
const CELLS = [18, 16], N = lamps.length;

// How much of the evening reaches each square of the floor from the south, north, east and west.
function daylight() {
  const [n, m] = CELLS, data = new Uint8Array(n * m * 4);
  const from = [...windows.north.map((w) => [1, w.at, room.l[1], w.wide, w.low, w.high]), ...windows.east.map((w) => [2, room.s[1], w.at, w.wide, w.low, w.high]), [2, room.s[1], door.l, door.wide, 0, door.transom]];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const s = room.s[0] + ((i + 0.5) * (room.s[1] - room.s[0])) / n, l = room.l[0] + ((j + 0.5) * (room.l[1] - room.l[0])) / m, sum = [0, 0, 0, 0];
    for (const [side, a, b, wide, low, high] of from) {
      const away = side < 2 ? abs(l - b) : abs(s - a), q = away * away, r = q + (side < 2 ? s - a : l - b) ** 2 + (1.2 - (low + high) / 2) ** 2 + 0.3;
      sum[side] += (wide * (high - low) * (q + 0.15)) / (PI * r * r);
    }
    for (let k = 0; k < 4; k++) data[(j * n + i) * 4 + k] = 255 * min(1, sum[k]);
  }
  const texture = new T.DataTexture(data, n, m, T.RGBAFormat);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const LAMP = 2.5; // stronger than such a flame was, so that one can read the numbers
export function exchangeUniforms() {
  return {
    lamps: { value: Array.from({ length: N }, () => new T.Vector4()) }, // in the scene, with their strength
    hall: { value: new T.Matrix4() }, daylight: { value: daylight() },
    shades: { value: shadeVolume() }, shaded: { value: 0 },
  };
}
const spot = new T.Vector3(), inverse = new T.Matrix4();
export function lightLamps(uniforms, matrixWorld, time = 0) {
  uniforms.hall.value.copy(inverse.copy(matrixWorld).invert());
  lamps.forEach(([s, l, z, power], i) => {
    spot.set(s, z, -l).applyMatrix4(matrixWorld);
    uniforms.lamps.value[i].set(spot.x, spot.y, spot.z, LAMP * power * (0.98 + 0.015 * sin(time * 6.1 + i * 2) + 0.01 * sin(time * 17.3 + i)));
  });
}

const f = (x) => (x < 0 ? `(${x.toFixed(3)})` : x.toFixed(3)); // a minus after a minus would count down
const light = `
uniform vec4 lamps[${N}];
uniform mat4 hall;
uniform sampler2D daylight;
${shadeGlsl}
${beam}
${dusk}
const vec3 GAS=vec3(1.,.66,.33);
// Whether a place, as s, z, -l, lies in the room.
float room(vec3 p){
 vec3 a=step(vec3(${f(room.s[0] - 0.02)},-.2,${f(-room.l[1] - 0.02)}),p)*step(p,vec3(${f(room.s[1] + 0.02)},${f(room.high + 0.1)},${f(-room.l[0] + 0.02)}));
 return a.x*a.y*a.z;
}
vec3 evening(vec3 p,vec3 d,float wrap){
 vec4 e=texture2D(daylight,vec2((p.x-${f(room.s[0])})/${f(room.s[1] - room.s[0])},(-p.z-${f(room.l[0])})/${f(room.l[1] - room.l[0])}));
 vec4 to=max(vec4(0.),vec4(d.z,-d.z,d.x,-d.x))*(1.-wrap)+wrap;
 return vec3(.115,.132,.19)*dot(e,to);
}
vec3 light(vec4 paint,vec3 at,vec3 n,float open){
 vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n,side=p+d*.06;
 float within=room(side);
 vec2 shadow=shade(p+d*.05,d);
 open*=mix(1.,.25+.75*shadow.y,within);
 float sky=clamp(.50+.46*n.y-.08*n.x+.05*n.z,.09,1.);
 vec3 col=paint.rgb*(vec3(.11,.128,.19)*(.25+.81*sky)*open*open*mix(1.,.12,within)+2.6*evening(side,d,.3)*open*within);
 float metal=smoothstep(.4,.85,paint.a),turn=atan(r.z,r.x+1e-4);
 vec3 mirror=mix(vec3(.004,.004,.006),vec3(.10,.125,.195),smoothstep(-.12,.5,r.y))*(1.-within)+(1.3*evening(side,mat3(hall)*r,.08)*smoothstep(.75,.2,r.y)+.004)*within;
 float lit=0.;
 vec3 sum=vec3(0.),gleam=vec3(0.);
 float open2=.35+.65*open,gloss=mix(9.,110.,paint.a*paint.a),spark=.1+.95*paint.a*paint.a;
 for(int i=0;i<${N};i++){
  vec3 a=lamps[i].xyz-at;float w=dot(a,a);
  a/=sqrt(w);
  float power=lamps[i].w*shadow.x*1.3*smoothstep(150.,60.,w);
  vec3 tint=GAS*power/(.7+w);
  lit+=power/(2.+w);
  sum+=tint*(max(0.,dot(n,a)*.72+.28));
  gleam+=tint*pow(max(0.,dot(normalize(a+v),n)),gloss);
 }
 lit=min(1.2,lit)*mix(.25,1.,within);
 // Polished metal shows the lit walls, the floor and the dark between them.
 mirror+=GAS*lit*(vec3(.12,.11,.1)*smoothstep(.1,-.6,r.y)+metal*vec3(.24,.2,.15)*exp(-7.*r.y*r.y)*(.55+.45*sin(turn*5.+at.x*.4)*sin(turn*2.+1.)))*(.3+.7*shadow.x);
 mirror*=.35+.65*shadow.y;
 col+=mirror*open*paint.a*(.16+.84*max(edge,metal*.85))*mix(vec3(1.),paint.rgb*2.4,mix(.6,.9,metal));
 paint.rgb*=1.-.45*metal;
 vec3 tint=mix(vec3(1.),paint.rgb*mix(1.6,3.2,metal),.55);
 col+=(paint.rgb*sum*open2+paint.a*spark*gleam*tint)*mix(.35,1.,within);
 // What papered walls and the ceiling throw back.
 col+=paint.rgb*GAS*lit*.3*(.85-.15*n.y)*(.25+.75*shadow.y)*(.5+.5*shadow.x);
 if(headlight.w>0.)col+=beam(at,n)*(paint.rgb+paint.a*.35*pow(max(0.,dot(normalize(normalize(headlight.xyz-at)+v),n)),24.))*mix(1.,.2,within);
 return col;
}
vec3 glint(vec3 at,vec3 n){
 vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz;
 float within=room(p+mat3(hall)*n*.1);
 vec3 shine=(mix(vec3(.004,.004,.006),vec3(.10,.125,.195),smoothstep(-.12,.5,r.y))*(1.-within)+evening(p,mat3(hall)*r,.1)*within)*(.05+.5*edge);
 for(int i=0;i<${N};i++){
  vec3 a=lamps[i].xyz-at;float w=dot(a,a);
  shine+=GAS*lamps[i].w/(1.+w)*.5*pow(max(0.,dot(normalize(a/sqrt(w)+v),n)),480.)*within;
 }
 return shine;
}
`;
// Three winters of use: brass that hands keep bright in places, boots on the floor, soot of the
// gas on the ceiling over each flame.
const wear = `
#if !defined(DRAWN)&&!defined(GLASS)
void wear(inout vec4 paint,inout vec3 n,vec3 at,vec3 part,vec3 q,float kind,float depth){
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n;
 float close=smoothstep(5.,.6,depth);
 if(kind>3.5&&kind<4.5){
  vec3 o=mat3(2.,-1.,2.,2.,2.,-1.,-1.,2.,2.)/3.*part;
  vec3 fine=close>0.?vec3(noise(o.yz*310.),noise(o.zx*310.+3.),noise(o.xy*310.+9.))-.5:vec3(0.);
  n=normalize(n+fine*.25*close);
 }else if(kind>4.5&&kind<5.5){
  float mark=noise(vec2(q.x*620.,(q.y+q.z)*5.)),tarnish=noise(q.xy*7.+q.z*5.);
  paint.rgb*=mix(1.,.89+.2*mark,close)*mix(vec3(.84,.8,.74),vec3(1.04),smoothstep(.2,.75,tarnish));
 }else if(kind>5.5){
  paint.rgb*=.8+.4*noise(vec2(q.x*9.,(q.y+q.z)*160.))*close+.25*noise(q.xy*13.+q.z*11.);
 }else if(kind<.5&&paint.a>.6){
  // Lacquered brass and copper, a little darker where nobody touches it.
  float tarnish=noise(part.xy*31.+part.z*23.)*.6+noise(part.zx*97.)*.4;
  paint.rgb*=.84+.3*tarnish;
  paint.a*=.86+.24*tarnish;
 }
 if(room(p+d*.06)<.5)return;
 if(d.y>.9&&p.y<.03){
  // The way from the door to the counter and to the chair is worn pale and gray.
  vec2 g=vec2(p.x,-p.z);
  float way=smoothstep(.9,.1,abs(g.y-${f(door.l)}+(5.6-g.x)*.35)+(noise(g*2.3)-.5)*.6)*step(2.,g.x);
  way=max(way,smoothstep(.75,.15,length((g-vec2(.75,2.2))*vec2(1.,.8))+(noise(g*3.1)-.5)*.3));
  float grains=noise(p.xz*13.)*.5+noise(p.xz*57.)*.3+noise(p.xz*230.)*.2;
  paint.rgb=mix(paint.rgb,vec3(.16,.14,.115)*(.7+.6*grains),way*.45);
  paint.rgb*=.86+.28*grains;
  paint.a*=1.-.6*way;
 }
 if(p.y>${f(room.high - 0.5)}){
  float soot=0.;
  ${lamps.map(([s, l, z, power]) => `soot+=${f(power)}*smoothstep(.75,.05,length(vec2(p.x-${f(s)},-p.z-${f(l)}))+(noise(p.xz*4.)-.5)*.3);`).join("")}
  paint.rgb*=1.-.45*min(1.,soot);
 }
}
#endif
`;
// The paints and the vertices of workshop.js under these lamps.
export const exchangeMaterial = (uniforms, map = null, inside = 1, glass = false) => engineMaterial(uniforms, map, inside, glass, light + wear);
