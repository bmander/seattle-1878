import * as T from "three";
import { FLOORS, UP, WINDOW, boilers, boiler, cross, doors, house, inner, lamps, lanterns, offices, roomOf, stores, windows } from "./powerPlan.js";
import { beam, headlamp } from "../headlamp.js";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { shadeGlsl, shadeVolume } from "./powerShade.js";
import { engineMaterial } from "../machinery/workshop.js";
// The light in the power house: carbon lamps on the current of the cars, which sink with it,
// a few oil lanterns, the fires under the boilers, the flashes of the dynamos, and what is
// left of the dusk in the windows. The brothers of these shaders are in mill/millPaint.js.
const { PI, sin, abs, min, max, hypot } = Math;
const CELLS = [78, 20];
export const NEAR = 14; // so many lamps light a thing, those that are nearest to the eye
export const GLOWS = 7; // five fires, the forge, and one flash

// Openings as [side, middle, width, sill, head]: 0 south, 1 north, 2 east, 3 west.
const openings = [
  ...["south", "north"].flatMap((side, i) => ["up", "low", "boilers"].flatMap((row) => windows[side][row].map(([s, a, b]) => [i, s, WINDOW, a, b, i && row === "low" ? 0.35 : 1]))),
  ...windows.east.map(([l, a, b]) => [2, l, WINDOW, a, b, 1]), [2, (doors.stoke.l[0] + doors.stoke.l[1]) / 2, 2.4, 0, doors.stoke.high, 0.5],
  ...windows.west.map(([l, a, b]) => [3, l, WINDOW, a, b, 1]), ...doors.cars.map((d) => [3, d.l, d.wide, UP, UP + d.high, 0.8]),
];
// How much of the evening reaches each square of the floor from every side, below and above:
// a share of the sky that a wall sees which looks that way, at the height of the hands.
function daylight() {
  const [n, m] = CELLS, data = new Uint8Array(n * m * 2 * 4);
  const from = openings.map(([side, at, wide, a, b, share]) => {
    const [s, l] = side < 2 ? [at, side ? inner.l[1] : inner.l[0]] : [side === 2 ? inner.s[1] : inner.s[0], at];
    const z = (a + b) / 2, room = roomOf(s + [0, 0, -0.6, 0.6][side], l + [0.6, -0.6, 0, 0][side], z);
    return { side, s, l, z, room, area: wide * (b - a) * share };
  });
  for (let up = 0; up < 2; up++)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const s = ((i + 0.5) * house.long) / n, l = -house.half + ((j + 0.5) * 2 * house.half) / m, z = up * UP + 1.2, sum = [0, 0, 0, 0], room = roomOf(s, l, z);
        for (const w of from) {
          if (w.room !== room && !(w.room + room === 12 && w.room % 4 === 0)) continue; // the partition of the shop is mostly glass
          const away = w.side < 2 ? abs(l - w.l) : abs(s - w.s), q = away * away, r = q + (w.side < 2 ? s - w.s : l - w.l) ** 2 + (z - w.z) ** 2 + 0.3;
          sum[w.side] += (w.area * (q + 0.15)) / (PI * r * r);
        }
        for (let k = 0; k < 4; k++) data[((j + up * m) * n + i) * 4 + k] = 255 * min(1, sum[k]);
      }
  const texture = new T.DataTexture(data, n, m * 2, T.RGBAFormat);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const LAMP = 7.5, LANTERN = 2.6; // stronger than any was, so that one can work by them
// All materials of the house share these.
export function powerUniforms() {
  const uniforms = {
    lamps: { value: Array.from({ length: NEAR }, () => new T.Vector4()) }, // in the scene, with their strength
    kinds: { value: Array.from({ length: NEAR }, () => new T.Vector2()) }, // the room, and 1 for a lantern
    filament: { value: new T.Vector3(1, 0.6, 0.26) },
    glows: { value: Array.from({ length: GLOWS }, () => new T.Vector4()) },
    hall: { value: new T.Matrix4() }, daylight: { value: daylight() },
    shades: { value: shadeVolume() }, shaded: { value: 0 },
  };
  return uniforms;
}
const all = [...lamps.map(([s, l, z, power = 1]) => ({ s, l, z, power: LAMP * power, kind: 0 })), ...lanterns.map(([s, l, z]) => ({ s, l, z, power: LANTERN, kind: 1 }))]
  .map((a) => ({ ...a, room: roomOf(a.s, a.l, a.z), far: 0 }));
const spot = new T.Vector3(), eye = new T.Vector3(), inverse = new T.Matrix4();
// Set the lamps for an eye in the scene. volts is the share of the full 500 that they get.
export function lightLamps(uniforms, matrixWorld, camera, volts = 1, time = 0) {
  uniforms.hall.value.copy(inverse.copy(matrixWorld).invert());
  eye.copy(camera).applyMatrix4(inverse);
  const s = eye.x, l = -eye.z, z = eye.y, room = roomOf(s, l, z);
  // The light of a carbon lamp falls much faster than its voltage, and turns red.
  const v = min(1.25, max(0, volts)), bright = v ** 3.6, red = min(1, v);
  uniforms.filament.value.set(1, 0.14 + 0.49 * red, 0.02 + 0.28 * red * red);
  for (const a of all) a.far = hypot(a.s - s, a.l - l, (a.z - z) * 1.5) + (a.room === room ? 0 : 9);
  all.sort((a, b) => a.far - b.far);
  const last = all[NEAR].far;
  for (let i = 0; i < NEAR; i++) {
    const a = all[i], fade = min(1, max(0, (last - a.far) / 2.5));
    spot.set(a.s, a.z, -a.l).applyMatrix4(matrixWorld);
    const flicker = a.kind ? 0.97 + 0.03 * sin(time * 7.3 + a.s) + 0.02 * sin(time * 15.7 + a.l) : bright;
    uniforms.lamps.value[i].set(spot.x, spot.y, spot.z, a.power * flicker * fade);
    uniforms.kinds.value[i].set(a.room, a.kind);
  }
}
// The fires: how strong each burns behind its open door, 0..1, then the forge, then a flash
// at a place of the house [s, l, z, strength].
export function lightFires(uniforms, matrixWorld, fires, forge = 0, flash = null) {
  const set = (i, a, b, c, power) => uniforms.glows.value[i].set(...spot.set(a, c, -b).applyMatrix4(matrixWorld).toArray(), power);
  boilers.forEach(({ l }, i) => set(i, boiler.front + 0.35, l, boiler.door.z + 0.1, 3.2 * (fires[i] ?? 0)));
  set(5, ...FORGE, 1.6 * forge);
  if (flash) set(6, flash[0], flash[1], flash[2], flash[3]);
  else uniforms.glows.value[6].w = 0;
}
export const FORGE = [31.2, -7.4, 1.05];

const f = (x) => x.toFixed(3);
export const powerLight = `
uniform vec4 lamps[${NEAR}];
uniform vec2 kinds[${NEAR}];
uniform vec3 filament;
uniform vec4 glows[${GLOWS}];
uniform mat4 hall;
uniform sampler2D daylight;
${shadeGlsl}
${beam}
${dusk}
// The number of the room, as in roomOf of powerPlan.js. p is s, z, -l.
float room(vec3 p){
 float side=abs(p.z);
 if(p.x<.2||p.x>77.7||side>9.||p.y>${f(house.eave + house.rise + 0.2)}-side*${f(house.rise / house.half)})return 0.;
 if(p.x>62.65)return 2.;
 if(p.y<${f(FLOORS)})return p.x<${f(cross.smithy)}?3.:1.;
 if(p.x<${f(offices.s[1])}&&p.z>${f(-offices.l[1])})return 5.;
 if(p.x>${f(stores.corner.s[0])}&&p.z>${f(-stores.corner.l[1])})return 6.;
 if(p.x>${f(stores.landing.s[0])}&&p.z<${f(-stores.landing.l[0])})return 7.;
 return p.x<${f(cross.windows)}?4.:8.;
}
vec3 evening(vec3 p,vec3 d,float wrap){
 float up=step(${f(FLOORS)},p.y),v=clamp(.5-p.z/${f(2 * house.half)},.03,.97);
 vec4 e=texture2D(daylight,vec2(p.x/${f(house.long)},(v+up)*.5));
 vec4 to=max(vec4(0.),vec4(d.z,-d.z,d.x,-d.x))*(1.-wrap)+wrap;
 return vec3(.115,.132,.19)*skyShare()*dot(e,to);
}
// How a lamp of one room is seen in another: through the glass of the partition, and out of
// the doors.
float through(float a,float b){
 if(abs(a-b)<.5)return 1.;
 float low=min(a,b),high=max(a,b);
 return low>3.5&&low<4.5&&high>7.5?.35:low<.5&&(high<2.5||high<4.5&&high>3.5)?.3:0.;
}
vec3 light(vec4 paint,vec3 at,vec3 n,float open){
 vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n;
 // A face belongs to the side it looks to.
 vec3 side=p+d*vec3(.3,.12,.3);
 float here=room(side),within=min(1.,here);
 vec2 shadow=shade(p+d*.12,d);
 open*=mix(1.,.25+.75*shadow.y,within);
 float sky=clamp(.50+.46*n.y-.08*n.x+.05*n.z,.09,1.);
 vec3 col=paint.rgb*(outside(at,n,sky)*open*open*mix(1.,.16,within)+3.4*evening(side,d,.3)*open*within);
 float metal=smoothstep(.4,.85,paint.a),turn=atan(r.z,r.x+1e-4);
 vec3 mirror=mix(vec3(.004,.004,.006),vec3(.10,.125,.195)*skyShare(),smoothstep(-.12,.5,r.y))*(1.-within)+(mix(2.4,1.3,metal)*evening(side,mat3(hall)*r,.08)*smoothstep(.75,.2,r.y)+.004)*within;
 // Polished metal shows the lit floor, the walls around and the ceiling.
 float lit=0.;
 vec3 sum=vec3(0.),gleam=vec3(0.);
 float open2=.35+.65*open,gloss=mix(9.,95.,paint.a*paint.a),spark=.1+.95*paint.a*paint.a;
 for(int i=0;i<${NEAR};i++){
  float power=lamps[i].w*through(kinds[i].x,here);
  if(power<.001)continue;
  vec3 a=lamps[i].xyz-at;float w=dot(a,a);
  if(w>230.)continue;
  a/=sqrt(w);
  // A tin shade over the lamp keeps the light from the ceiling.
  power*=(.14+.86*smoothstep(-.3,.25,a.y))*shadow.x*1.42*smoothstep(230.,130.,w);
  vec3 tint=mix(filament,vec3(1.,.5,.17),kinds[i].y)*power/(1.3+w);
  lit+=power/(4.+w);
  sum+=tint*(max(0.,dot(n,a)*.72+.28));
  gleam+=tint*pow(max(0.,dot(normalize(a+v),n)),gloss);
 }
 lit=min(1.4,lit);
 mirror+=filament*lit*(vec3(.12,.11,.1)*smoothstep(.1,-.6,r.y)+metal*vec3(.2,.17,.13)*exp(-9.*r.y*r.y)*(.55+.45*sin(turn*5.+at.x*.4)*sin(turn*2.+1.)))*within*(.3+.7*shadow.x);
 mirror*=.35+.65*shadow.y;
 col+=mirror*open*paint.a*(.16+.84*max(edge,metal*.85))*mix(vec3(1.),paint.rgb*2.4,mix(.6,.9,metal));
 paint.rgb*=1.-.5*metal;
 vec3 tint=mix(vec3(1.),paint.rgb*mix(1.6,3.2,metal),.55);
 col+=paint.rgb*sum*open2+paint.a*spark*gleam*tint;
 // What walls, floor and ceiling throw back.
 col+=paint.rgb*filament*lit*.13*within*(.8-.2*n.y)*(.25+.75*shadow.y)*(.5+.5*shadow.x);
 for(int i=0;i<${GLOWS};i++){
  if(glows[i].w<.001)continue;
  vec3 b=glows[i].xyz-at;float e=dot(b,b);
  if(e>300.)continue;
  if(i<5&&here>.5&&here!=2.||i==5&&here!=3.||i==6&&here!=1.&&here!=8.)continue;
  b/=sqrt(e);
  vec3 c=i<6?vec3(1.,.33,.07):vec3(.62,.78,1.25);
  // A fire shines out of its door, not back into the boiler.
  if(i<5)c*=.12+.88*smoothstep(-.25,.35,-(mat3(hall)*b).x);
  col+=c*glows[i].w/(.25+e)*(paint.rgb*max(0.,dot(n,b)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(b+v),n)),18.));
 }
 if(headlight.w>0.)col+=beam(at,n)*(paint.rgb+paint.a*.35*pow(max(0.,dot(normalize(normalize(headlight.xyz-at)+v),n)),24.))*mix(1.,.2,within);
 return col;
}
vec3 glint(vec3 at,vec3 n){
 vec3 v=normalize(cameraPosition-at),r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 p=(hall*vec4(at,1.)).xyz;
 float here=room(p+mat3(hall)*n*.1),within=min(1.,here);
 vec3 shine=(mix(vec3(.004,.004,.006),vec3(.10,.125,.195)*skyShare(),smoothstep(-.12,.5,r.y))*(1.-within)+evening(p,mat3(hall)*r,.1)*within)*(.05+.5*edge);
 for(int i=0;i<${NEAR};i++){
  if(abs(kinds[i].x-here)>.5)continue;
  vec3 a=lamps[i].xyz-at;float w=dot(a,a);
  shine+=mix(filament,vec3(1.,.5,.17),kinds[i].y)*lamps[i].w/(1.3+w)*.6*pow(max(0.,dot(normalize(a/sqrt(w)+v),n)),480.);
 }
 return shine;
}
`;
// How things look after some winters of work: castings rust where the paint is off, turned
// steel keeps the marks of the tool, coal dust lies about the boilers, and the floor by the
// engines and the shaft is black with oil. part and q as in workshop.js.
const oily = [[50.4, 57.6, 4.6, 8], [50.4, 57.6, -8, -4.6], [43.4, 45.8, -8.6, 8.6], [39.4, 41.4, -8, 8]];
const wear = `
#if !defined(DRAWN)&&!defined(GLASS)
void wear(inout vec4 paint,inout vec3 n,vec3 at,vec3 part,vec3 q,float kind,float depth){
 vec3 p=(hall*vec4(at,1.)).xyz,d=mat3(hall)*n;
 float close=smoothstep(7.,1.2,depth),here=room(p+d*vec3(.3,.12,.3));
 vec3 o=mat3(2.,-1.,2.,2.,2.,-1.,-1.,2.,2.)/3.*part;
 if(kind>3.5&&kind<4.5){
  vec3 fine=close>0.?vec3(noise(o.yz*310.),noise(o.zx*310.+3.),noise(o.xy*310.+9.))-.5:vec3(0.);
  vec3 slow=vec3(noise(o.yz*19.),noise(o.zx*19.+5.),noise(o.xy*19.+2.))-.5;
  n=normalize(n+fine*.3*close+slow*.12);
  // The plant is four years old and wiped every night.
  float bare=smoothstep(.68,.78,noise(o.xy*9.+4.)*.3+noise(o.yz*13.)*.3+noise(o.zx*31.+7.)*.22+noise(o.xy*57.)*.18);
  paint.rgb=mix(paint.rgb*(.9+.35*slow.x),vec3(.075,.036,.021),bare*.45);
  paint.a*=1.-.6*bare;
 }else if(kind>4.5&&kind<5.5){
  float mark=noise(vec2(q.x*620.,(q.y+q.z)*5.)),tarnish=noise(q.xy*7.+q.z*5.);
  paint.rgb*=mix(1.,.89+.2*mark,close)*mix(vec3(.84,.8,.74),vec3(1.04),smoothstep(.2,.75,tarnish));
  paint.a*=mix(1.,.8+.4*mark,close)*(.8+.3*tarnish);
 }else if(kind>5.5){
  float fibre=noise(vec2(q.x*9.,(q.y+q.z)*160.));
  paint.rgb*=.8+.4*fibre*close+.25*noise(q.xy*13.+q.z*11.);
  n=normalize(n+(vec3(noise(o.yz*240.),noise(o.zx*240.),noise(o.xy*240.))-.5)*.2*close);
 }else if(kind>.5&&kind<1.5&&grain.y<.8){
  // A knot now and then, with the grain running round it.
  vec2 u=vec2(q.x*1.25,(q.y+q.z*1.31)*5.),c=floor(u);
  float h=fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453);
  if(h>.84){
   vec2 o=(u-c-.5-(vec2(fract(h*91.7),fract(h*57.3))-.5)*.55)/vec2(1.25,5.);
   float r=length(o*vec2(.62,1.))*(.72+.56*noise(vec2(atan(o.y,o.x)*1.3+h*40.,h*77.)))+.003*noise(o*210.),big=.007+.01*fract(h*33.1);
   paint.rgb*=mix(.3+.16*noise(vec2(r*420.,h*9.)),1.,smoothstep(big*.75,big*1.25,r))*(1.-.3*smoothstep(big*3.,big,r));
  }
 }
 if(here<.5)return;
 // Smoke has climbed to the roofs, most of it over the fires.
 float high=here==2.?smoothstep(2.6,9.,p.y)*.5:smoothstep(5.5,11.,p.y)*.35;
 if(kind<2.5)paint.rgb*=1.-high*(.6+.4*noise(p.xy*.9+p.z));
 if(d.y>.72&&p.y>-.2){
  float grains=noise(p.xz*3.1+p.y)*.42+noise(p.xz*13.)*.25+noise(p.xz*57.)*.18+noise(p.xz*230.)*.15;
  // Coal dust, thick before the fires and thin elsewhere.
  float fall=here==2.?mix(.35,.95,smoothstep(71.,74.,p.x)):here==3.?.4:here==1.?.04:.16;
  float dust=smoothstep(.72,.97,d.y)*smoothstep(.2,.95,grains+fall*.95-.42)*(kind>4.5?.15:1.);
  paint.rgb=mix(paint.rgb,(here==2.?vec3(.03,.028,.027):here==3.?vec3(.05,.045,.04):vec3(.12,.1,.085))*(.75+.5*grains),dust*.75);
  paint.a*=1.-.8*dust;
  if(here==1.&&p.y<.04){
   float oil=0.;vec2 g=vec2(p.x,-p.z);
   ${oily.map(([a, b, c, e]) => `{vec2 o=max(vec2(${a.toFixed(2)},${c.toFixed(2)})-g,g-vec2(${b.toFixed(2)},${e.toFixed(2)}));oil=max(oil,smoothstep(.75,-.05,max(o.x,o.y)+(noise(g*2.7)-.5)*.9+(noise(g*11.)-.5)*.25));}`).join("")}
   paint.rgb*=1.-.55*oil;
   paint.a+=.25*oil;
  }
 }
}
#endif
`;
// The paints and the vertices of workshop.js under these lamps.
export const powerMaterial = (uniforms, map = null, inside = 1, glass = false) => engineMaterial(uniforms, map, inside, glass, powerLight + wear);
// The uniforms of the light, for shaders of others that use powerLight.
export const lit = (uniforms) => ({ ...Object.fromEntries(["lamps", "kinds", "filament", "glows", "hall", "daylight", "shades", "shaded"].map((k) => [k, uniforms[k]])), ...headlamp, ...light });
