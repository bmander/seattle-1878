import * as T from "three";
import { boiler } from "./powerPlan.js";
import { bench, both, order } from "../mill/millParts.js";
import { noise } from "../smoke.js";
// The furnace under a boiler: walls of fire brick, the belly of the drum, the grate, a bed
// of coal and the flames over it. One set of shapes for all five, each with its own fire.
// Points are [s, l from the middle of the boiler, z]. The brother of the fire in millBoiler.js.
const { PI, cos, sin, min, max, abs } = Math;
export const FIRE = { back: 70.7, inner: 72.46, half: 0.7, grate: 0.72, dead: 72.2, mouth: [0.74, 1.16], pit: 0.06 };
export const random = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const front = boiler.front - 0.05;

// open tells the shader what a thing is, shade how hot: 1 the bed, 2 lumps of coal, 3 brick,
// 4 the soot on the drum, 5 iron bars, 6 ashes.
const material = () => new T.ShaderMaterial({
  side: T.DoubleSide,
  uniforms: { power: { value: 0 }, time: { value: 0 }, fresh: { value: 0 }, clinker: { value: 0 } },
  vertexShader: `attribute vec4 look;varying vec3 p,n;varying vec2 kind;varying float high;
void main(){p=(modelMatrix*vec4(position,1.)).xyz;high=position.y;n=normal;kind=vec2(floor(look.y/31.+.5),look.w/127.);if(kind.x==2.&&position.x>${FIRE.dead.toFixed(2)})kind.y*=.35;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float power,time,fresh,clinker;varying vec3 p,n;varying vec2 kind;varying float high;
${noise}
// What glows red, then orange, then nearly white.
vec3 heat(float t){t=max(t,0.);return vec3(1.75*pow(t,1.8),.6*t*t*t,.07*pow(t,5.));}
vec2 cells(vec2 q){
 vec2 c=floor(q),f=fract(q);float a=9.,b=9.,id=0.;
 for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
  vec2 g=vec2(float(i),float(j)),h=c+g,r=g+vec2(hash(h),hash(h+37.))*.8+.1-f;
  float d=dot(r,r);
  if(d<a){b=a;a=d;id=hash(h+91.);}else b=min(b,d);
 }
 return vec2(sqrt(b)-sqrt(a),id);
}
void main(){
 vec3 m=normalize(n),col;
 float k=kind.x,h=kind.y,flick=.86+.28*noise(vec2(p.x*2.+p.z*3.,time*5.))*(.6+.4*sin(time*11.+p.z*4.));
 vec2 g=mod(p.xz,97.);
 if(k<2.5){
  // Coal lies in lumps, each as hot as it happens to be. Between them it is white.
  vec2 warp=vec2(noise(g*15.),noise(g.yx*15.+5.)),big=cells(g*vec2(17.,19.)+1.3*warp),small=cells(g*47.+p.y*9.);
  float draught=noise(g*7.+vec2(time*.35,time*.2)),gap=1.-smoothstep(.02,.12+.12*draught,big.x),slow=noise(g*3.1+vec2(3.,7.));
  // Fresh coal is black until it has caught. Clinker is a dull crust that lets no air through.
  float black=smoothstep(-.12,.12,fresh-.25-slow*.9-.25*big.y+(k>1.5?.12:0.)),crust=smoothstep(-.1,.1,clinker*.95-.12-noise(g*4.3+11.)*.8);
  float t=h*(.62+.34*big.y+gap*(.42*draught-.05)+.14*(noise(g*110.)-.5)+.55*(noise(g*5.5+vec2(time*.4,-time*.3))-.5))*(.93+.07*sin(time*7.+big.y*40.));
  t*=1.-.72*black*(1.-gap*.7);
  t*=1.-.45*crust;
  float ash=smoothstep(.35,.8,big.y*.4+noise(g*70.)*.6)*(1.-gap)*(1.-black);
  col=heat(t*power)+(vec3(.1,.055,.03)*ash*h*(.4+.6*noise(g*150.))+vec3(.05,.03,.02)*black)*power*flick*(.3+.7*max(0.,m.y));
  col+=vec3(.008,.0065,.0055)*(.5+small.x);
 }else if(k>5.5){
  // What has fallen through the bars.
  float glow=smoothstep(.62,.9,noise(g*31.)*.6+noise(g*13.+time*.1)*.5);
  col=heat(glow*power*h*.75)+vec3(.12,.075,.05)*(.45+.5*noise(g*60.)+.35*noise(g*17.))*(.25+.5*power);
 }else{
  float light=power*flick*(k<3.5?1.05*exp(-max(0.,high-${FIRE.grate.toFixed(2)})*1.4):k<4.5?.75:.5);
  if(high<${(FIRE.grate - 0.12).toFixed(2)})light*=.22;
  vec3 paint=vec3(.05,.04,.036)*(.6+.8*noise(g*9.+p.y*6.));
  if(k<3.5){
   vec2 q=abs(m.x)>.5?vec2(g.y,high):abs(m.y)>.5?g:vec2(g.x,high);
   q/=vec2(.23,.068);q.x+=.5*mod(floor(q.y),2.);
   vec2 f=abs(fract(q)-.5);
   float joint=smoothstep(.45,.49,max(f.x*1.02,f.y*.96));
   paint=mix(vec3(.36,.23,.13)*(.65+.7*hash(floor(q))),vec3(.08,.055,.04),joint)*(.7+.6*noise(q*3.));
   col=heat(power*h*(.66-max(0.,high-${FIRE.grate.toFixed(2)})*.75)*(.75+.5*noise(q*1.7+time*.05)));
   if(high<${(FIRE.grate - 0.12).toFixed(2)})col*=.1;
  }else col=heat(power*h*(k>4.5?.3+.22*noise(g*7.):0.));
  col+=paint*light*h*vec3(1.55,.62,.2)*(k>3.5&&k<4.5?.35+.65*max(0.,-m.y):1.)+paint*.02;
 }
 gl_FragColor=vec4(pow(1.-exp(-col*1.25),vec3(1./2.2)),1.);
}`,
});
// Flames lean back over the bridge wall, where the draught takes them.
const blaze = () => new T.ShaderMaterial({
  side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
  uniforms: { power: { value: 0 }, time: { value: 0 } },
  vertexShader: `attribute float seed;uniform float time,power;varying vec2 st;varying float k;
void main(){st=uv;k=seed;vec3 p=position;float y=uv.y*uv.y;p.z+=y*(.05*sin(time*5.3+seed*3.)+.03*sin(time*11.7+seed+uv.y*5.));p.x+=y*.04*sin(time*7.1+seed*2.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader: `uniform float power,time;varying vec2 st;varying float k;
${noise}
void main(){
 float w=noise(vec2(st.x*3.+k*7.,st.y*2.6-time*(2.3+.5*sin(k))))*.65+noise(vec2(st.x*7.-k*3.,st.y*6.-time*5.))*.35;
 float x=abs(2.*st.x-1.+(noise(vec2(k*5.,st.y*2.-time*2.))-.5)*st.y*1.1);
 float breath=.55+.45*sin(time*(1.3+.4*sin(k*9.))+k*4.);
 float body=(1.-x)*smoothstep(0.,.14,st.y)*1.5-st.y/breath*(.45+1.05*w);
 float a=smoothstep(0.,.5,body)*power;
 vec3 col=mix(vec3(.85,.16,.015),vec3(1.,.62,.17),smoothstep(.25,1.,body));
 gl_FragColor=vec4(pow(col*a,vec3(1./2.2))*smoothstep(0.,.1,a),0.);
}`,
});

export function furnaces(kit, rows) {
  const { back, inner, half, grate: G0, dead } = FIRE, bare = boiler.r, zc = boiler.z;
  const bedAt = (x, y) => 0.05 + 0.15 * (1 - x) ** 0.8 * (1 - 0.25 * y * y) + 0.014 * sin(x * 19 + y * 7) + 0.012 * sin(y * 15 - x * 11);
  // What stands: walls 3, drum 4, bars 5, ashes 6.
  let b = bench([0, 0, 0], 3);
  const grid = (n, m, at) => b.surface("brick", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i / n, j / m))));
  for (const w of both) grid(2, 3, (x, y) => [back + (inner - back) * x, w * (half - 0.004), G0 - 0.02 + 1.1 * y]);
  // The bridge wall, sloped off on top, and what one sees behind it.
  b.face("brick", [back, -half, G0 - 0.02], [back, half, G0 - 0.02], [back, half, 0.98], [back, -half, 0.98]).face("brick", [back, -half, 0.98], [back, half, 0.98], [back - 0.35, half, 1.03], [back - 0.35, -half, 1.03]);
  b.shade = 0.5;
  b.face("brick", [back - 0.35, -half, 0.9], [back - 0.35, half, 0.9], [back - 0.35, half, 1.8], [back - 0.35, -half, 1.8]);
  b.shade = 1;
  // The side walls close in upon the drum.
  const low = [bare * sin(0.85), zc - bare * cos(0.85)];
  for (const w of both) b.face("brick", [back - 0.35, w * half, low[1] - 0.03], [inner, w * half, low[1] - 0.03], [inner, w * (low[0] - 0.02), low[1]], [back - 0.35, w * (low[0] - 0.02), low[1]]);
  // The front wall from within, and the sides of the mouth.
  const [m0, m1] = FIRE.mouth;
  for (const w of both) b.box("brick", [inner - 0.004, inner], order(w * 0.46, w * half), [G0 - 0.02, 1.4]).box("brick", [inner - 0.004, front], order(w * 0.46, w * 0.466), [m0, m1]);
  b.box("brick", [inner - 0.004, front], [-0.466, 0.466], [m1 - 0.005, m1]).box("brick", [inner - 0.004, inner], [-half, half], [m1, 1.4]);
  b.open = 4;
  b.surface("brick", [back - 0.4, inner + 0.02].map((s) => Array.from({ length: 21 }, (_, j) => { const a = -PI / 2 + 1.0 * (j / 10 - 1); return [s, bare * cos(a), zc + bare * sin(a)]; })));
  for (let i = 0; i < 20; i++) { const a = -PI / 2 + 0.95 * (i / 9.5 - 1); b.studs("brick", [[71.55, bare * cos(a), zc + bare * sin(a)]], [0, cos(a), sin(a)], 0.013, 0.6); }
  b.open = 5;
  for (let l = -half + 0.03; l < half; l += 0.056) b.box("iron", [back, dead], [l - 0.013, l + 0.013], [G0 - 0.075, G0 + 0.004]);
  for (const s of [back + 0.3, dead - 0.3]) b.box("iron", [s - 0.03, s + 0.03], [-half, half], [G0 - 0.15, G0 - 0.075]);
  b.box("iron", [dead, front], [-0.46, 0.46], [G0 - 0.02, G0 + 0.012]);
  // The ash pit.
  b.open = 3;
  b.shade = 0.8;
  for (const w of both) b.box("brick", [back, front], order(w * 0.6, w * 0.606), [0, G0 - 0.13]);
  b.box("brick", [back, back + 0.006], [-0.6, 0.6], [0, G0 - 0.1]);
  b.open = 6;
  grid(8, 12, (x, y) => [back + (front - 0.02 - back) * x, 1.2 * (y - 0.5), FIRE.pit + 0.13 * (1 - x) * (1 - 1.4 * (y - 0.5) ** 2) + 0.02 * sin(y * 17 + x * 9) * sin(x * 8)]);
  const still = b.mesh(null, "furnace").geometry;

  // The bed of coal, from the grate up. It sinks as it burns.
  b = bench([0, 0, G0], 1);
  const S = 18, M = 20, row = (i) => Array.from({ length: M + 1 }, (_, j) => { const x = i / S, y = (2 * j) / M - 1; return [back + (dead - back) * x, half * y, G0 + max(0.003, bedAt(x, y) - (i === S ? 0.06 : 0))]; });
  for (let i = 0; i < S; i++) { b.shade = 1.14 - 0.3 * (i / S) ** 2; b.surface("coal", [row(i), row(i + 1)]); }
  let chance = random(7);
  b.open = 2;
  for (let i = 0; i < 170; i++) { const x = i < 70 ? chance() : 0.4 + 0.58 * chance(), y = 1.9 * chance() - 0.95; b.lump("coal", [back + (dead - back) * x, half * y, G0 + bedAt(x, y) + 0.004], 0.016 + 0.026 * chance() ** 2, chance); }
  // Some of it lies dark on the dead plate, where the shovel lost it.
  for (let i = 0; i < 26; i++) b.lump("coal", [dead + 0.3 * chance() ** 1.6, 0.85 * (chance() - 0.5), G0 + 0.02], 0.009 + 0.017 * chance() ** 2, chance);
  const bed = b.mesh(null, "bed").geometry;

  chance = random(77);
  const pos = [], uv = [], seed = [], n = 7;
  for (let i = 0; i < 24; i++) {
    const x = 0.08 + 0.72 * chance(), y = 1.7 * chance() - 0.85, s = back + (dead - back) * x, l = half * y, wide = 0.15 + 0.14 * chance(), high = (0.22 + 0.2 * chance()) * (1 - 0.25 * x), yaw = 0.9 * (chance() - 0.5);
    for (let k = 0; k < n; k++) for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const v = (k + q) / n, u = (p - 0.5) * wide;
      pos.push(s - u * sin(yaw) - high * 0.75 * v * v, bedAt(x, y) * 0.8 + high * v, -(l + u * cos(yaw)));
      uv.push(p, v);
      seed.push(i * 1.7 + 0.3);
    }
  }
  const tongues = new T.BufferGeometry();
  tongues.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  tongues.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  tongues.setAttribute("seed", new T.Float32BufferAttribute(seed, 1));
  tongues.computeBoundingSphere();

  const fires = rows.map(({ n, l }) => {
    const glow = material(), flame = blaze(), hang = (geometry, paint, name, z) => { const mesh = new T.Mesh(geometry, paint); mesh.name = name + n; mesh.position.set(0, z, -l); kit.group.add(mesh); return mesh; };
    const parts = { glow, flame, still: hang(still, glow, "furnace", 0), bed: hang(bed, glow, "bed", G0), tongues: hang(tongues, flame, "flames", G0) };
    parts.tongues.renderOrder = 1;
    return parts;
  });
  return {
    // fire and coal 0..1, open: how far the door stands open.
    show(i, { fire = 0, coal = 0, clinker = 0 }, open, dead, time) {
      const { glow, flame, bed, tongues } = fires[i], heat = dead ? 0 : max(0, min(1, fire));
      glow.uniforms.power.value = max(0.012, 1.08 * heat ** 0.6);
      glow.uniforms.time.value = time + i * 7.3;
      glow.uniforms.fresh.value = dead ? 1.4 : max(0, min(1.2, 0.18 + (coal - fire) * 1.5));
      glow.uniforms.clinker.value = clinker;
      bed.scale.y = 0.18 + 1.0 * min(1.2, max(0, coal));
      tongues.visible = open > 0.02 && heat > 0.04;
      flame.uniforms.power.value = min(1, heat * 1.25) * min(1, 0.25 + coal * 1.6);
      flame.uniforms.time.value = time + i * 3.1;
      tongues.scale.y = 0.45 + 0.65 * heat;
    },
  };
}
