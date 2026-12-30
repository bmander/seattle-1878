import { grain } from "./noise.js";
import { beacon, slopeState } from "./beacon.js";
import { felling, lives } from "./lives.js";
import { immobile } from "./chunks.js";
import { lone, opened, openedGLSL } from "./first/woods.js";
import { bounds as reach, growth, mask } from "./outskirts.js";
import { clearing, cut, ditch, levelled, ROT, trench } from "./clearing.js";
import { beam, headlamp } from "./headlamp.js";
import { light, lightGLSL } from "./daylight.js";
import { moon, moonGLSL } from "./moon.js";
import { lakeAt, lakes } from "./lakes.js";
import { KINDS, SHEET, cardGLSL } from "./season.js";
import { herbs } from "./herbs.js";
import { lawn } from "./grass.js";
import { meanSkyGLSL } from "./meanSky.js";
import { sunTrail, sunTrailGLSL } from "./sunTrail.js";
import { bedOf, unpack as unpackBed } from "./flats/bed.js";
import { BOUNDS, point as pointOf } from "./alki/ground.js";
import * as alki from "./alki/mesh.js";
import { settle } from "./alki/shoals.js";
import { mudflats } from "./flats/mesh.js";
import { SEA, tide } from "./tide.js";
import { outland, rim, stitch, unpackRelief } from "./outland.js";
// World-space backdrop. The distance pass has its own depth buffer range so
// a ridge a hundred kilometres away doesn't cost precision on a nearby window.
import { on } from "./switches.js";
import * as T from "three";

const cloud = sunTrailGLSL + lightGLSL + meanSkyGLSL + `
uniform sampler2D clouds;
uniform vec3 skyHigh,skyTop,skyLow,skyGlow,cloudLight,cloudBlush,cloudWhite,haloLight,sunWay,seaLight;
uniform float cloudPuff;
const float PI=3.14159265359;
// How far a direction looks to the side on which the day begins or ends.
float west(vec3 v){return dot(normalize(v.xz+vec2(.00001)),glowWay);}
// The bright sky about the sun runs softly into white.
// Half of that keeps the hue, or a golden sky would turn yellow.
vec3 eased(vec3 c){
  float most=max(c.r,max(c.g,c.b)),to=min(most,.8)+.175*tanh(max(0.,most-.8)/.175);
  return mix(min(c,.8)+.175*tanh(max(vec3(0.),c-.8)/.175),c*to/max(most,.001),.7);
}
vec3 skyAt(vec3 v) {
  float h=clamp(v.y,0.,1.);
  float u=atan(v.z,v.x)/(2.*PI)+.017;
  float t=acos(h)/(.5*PI);
  // The JPEG stores log luminance of the upper hemisphere, not sRGB.
  // Differentiate the continuous ray in azimuth. A wrapped UV derivative
  // would force a coarse mip down a vertical seam on the western skyline.
  vec2 uv=vec2(u,clamp(t,.002,.995));
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  float l=0.;
  if(exposed){
    // The clouds are drawn out along the wind.
    for(int i=0;i<9;i++){float k=(float(i)-4.)*.011*rush;l+=textureLod(clouds,uv+vec2(k,k*.25),rush*1.5).r/9.;}
  } else l=textureGrad(clouds,uv,dx,dy).r;
  l=l*8.226-3.;
  float dusk=pow(max(0.,west(v)),4.);
  float band=exp(-h*6.);
  vec3 low=mix(skyLow,skyGlow,dusk);
  vec3 high=mix(skyHigh,skyTop,smoothstep(.05,.92,h));
  vec3 col=mix(high,low,exp(-h*4.5));
  float intensity=tanh((l-.15)*.825);
  col+=intensity*cloudLight*(.94-.42*band);
  col+=cloudBlush*band*dusk*max(0.,intensity);
  if(other>0.){
    // White clouds, brightest and warmest about the sun, and the light around it.
    float near=max(0.,dot(v,sunWay)),puff=cloudPuff*smoothstep(-.35,.75,intensity)*(1.-.55*band);
    col=mix(col,cloudWhite*(.93+.07*near*near),puff);
    col+=haloLight*(.34*pow(near,9.)+.5*pow(near,90.))*(.8+.35*intensity);
    col=eased(col);
  }
  // Rain and fog lie some hundred metres high, and the more so the lower one looks.
  col=murked(col,320./(h+.03));
  // Days and nights that run together have one sky, in which the clouds are but faint streaks.
  return exposed?mix(col,meanAt(v)*(1.+.05*intensity),rush):col;
}
`;
// What stands in the sky at other hours than the evening, for the dome alone. Needs grain.
const bodies = moonGLSL + `
uniform float starLight;
// The sun itself and the moon with its phase, before the sky and behind its clouds.
vec3 bodies(vec3 col,vec3 v){
  if(starLight>.01){
    // The Milky Way, by its pole and its middle.
    vec3 at=v*heaven;
    float across=dot(at,vec3(-.8676,-.1981,.4560)),mid=dot(at,vec3(-.0549,-.8734,-.4838));
    float cloudy=noise(at.xy*9.+at.z*7.)*.6+noise(at.yz*23.+at.x*17.)*.4;
    float band=exp(-across*across*(38.-14.*max(0.,mid)))*(.5+.5*cloudy)*(.75+.5*max(0.,mid));
    band*=1.-.75*exp(-pow((across+.012+(cloudy-.5)*.09)*26.,2.))*smoothstep(-.35,.4,mid);
    col+=vec3(.105,.115,.15)*band*starLight*starLight*smoothstep(.02,.45,v.y)*(1.-rush);
  }
  float l=1.-.75*cloudPuff*smoothstep(-.1,.8,dot(col,vec3(.33))-.55),d=length(v-sunWay);
  if(sunWay.y>-.03){
    col=eased(col+haloLight*exp(-d*38.)*1.1*l*(1.-rush));
    float through=(1.-deck)*(1.-murky(320./(max(0.,v.y)+.03)));
    col=mix(col,vec3(1.,.985,.93),max(smoothstep(.0105,.0085,d),.8*exp(-d*70.))*(1.-rush)*min(1.,l+.35)*through);
  }
  return moonOn(col,v,1.-rush);
}
`;
// The evening haze lies low, and does not reach up to the height of the print.
// Some shaders take both the mist and the dusk.
const clear = lightGLSL + `
#ifndef CLEAR_AIR
#define CLEAR_AIR
// There is more light on the town as well, so that it reads like the print.
vec3 clearLight(){return mix(vec3(1.),mix(vec3(1.),vec3(4.1,3.7,3.2),printLight),clearAir());}
// How far a place in the town has passed from its own haze into the mist of the hills and the
// bay. All that is farther off must share one air, or the town pales into a band before the
// water and the shore shows through it as a stripe. The two are alike at about 100 m. The
// height of the print has clear air of its own. The panoramas (visibility) have it as well, but
// only for the first kilometre: farther off the haze of the town swallowed what stood on its old
// grid, as the Hotel Denny from Queen Anne Hill, and left the houses around it clear.
float beyond(float depth,float visibility){
 return (1.-clearAir())*mix(smoothstep(50.,150.,depth),smoothstep(1100.,1700.,depth),visibility);
}
// How much of a colour the mist takes over a distance.
float veil(float d){return .097+.51*(1.-exp(-d*.00057))+.117*(1.-exp(-d*.000041));}
#endif
`;
export const air = clear + `
vec3 mist(vec3 col,vec3 delta,float level) {
 float d=length(delta)*mix(1.,.12,clearAir());
 float w=dot(normalize(delta.xz+vec2(.0001)),glowWay);
 float strand=.5+.5*sin(level*.046+sin(delta.x*.00064)*1.8+sin(delta.z*.0012));
 float basin=exp(-abs(level-46.)*.022);
 float warm=pow(max(0.,w),4.);
 vec3 vapor=mix(mistA,mistB,warm);
 float low=mistMore*(.12*basin+.42*exp(-max(0.,level-3.)*.055))*smoothstep(160.,1300.,d)*(.7+.3*strand);
 return murked(mix(col,vapor,clamp(veil(d)+.086*basin*strand*smoothstep(550.,2400.,d)+low,.0,.89)),d);
}
`;

// How a colour in linear light fades into the dusk. shown() is the screen's, see daylight.js.
export const dusk = clear + `
// The town's own haze. Rain and fog come on top of it on the screen, by murked().
vec3 townHaze(vec3 col,float depth){
 depth*=mix(1.,.16,clearAir());
 col=mix(col,hazeNear,.18*clamp((depth-32.)/184.,0.,1.));
 return mix(col,hazeFar,.86*smoothstep(175.,1070.,depth));
}
// The same, and from beyond() on the mist, without its warmth in the west.
vec3 haze(vec3 col,float depth){
 vec3 own=townHaze(col,depth);
 float far=beyond(depth,0.);
 if(far<=0.&&murk<=0.)return own;
 vec3 c=murked(mix(shown(own),mix(shown(col),mistA,veil(depth)),far),depth*mix(1.,.16,clearAir()));
 return pow((c+.055)/1.055,vec3(2.4));
}
`;

// Ground of the outskirts, laid over the woods of the relief: scrub near the
// town, cleared fields and wagon tracks. The relief east of the town and the
// slope of Beacon Hill both use it, so neither ends in a line against the town.
const use = `
uniform sampler2D outskirts;
uniform vec4 reach;
${cut}
`;
const tame = openedGLSL + lawn + `
// The grass of grass.js as the relief shows it, before the mist.
vec3 turf(vec2 at,float light){
  float patches=noise(at*.31)+.48*noise(at*1.41)-.74;
  float straw=smoothstep(.2,.94,noise(at*vec2(3.7,1.54))*.46+.54*noise(at*.83)+patches*.3);
  float foot=footprint(at);
  straw=mix(straw,.3+.4*straw,.8*close(foot));
  // The colours here are those of the screen, and nothing greys them later as dried() does
  // in the town.
  vec3 now=sward(straw);
  if(season.y>0.)now=mix(vec3(dot(now,vec3(.3,.6,.1))),now,.4);
  return mix(vec3(.016,.038,.042),vec3(.168,.17,.125),straw)*(.8+.5*light)*pow(now*blades(at,foot),vec3(1./2.4));
}
// The light of clearLight() on a colour of the relief, which is one of the screen and still
// goes through the mist. The town and the land around it then brighten together.
vec3 lifted(vec3 col){
  if(clearAir()<=0.)return col;
  vec3 veil=.097*mistA;
  vec3 c=pow((col*.903+veil+.055)/1.055,vec3(2.4))*clearLight();
  return (1.055*pow(c,vec3(1./2.4))-.055-veil)/.903;
}
vec3 settled(vec3 col,vec3 p,float h,float light,float tuftAt){
  vec2 at=vec2(p.x,-p.z),st=(at-reach.xy)/reach.zw;
  if(st.x<=0.||st.x>=1.||st.y>=1.||at.y<-1350.)return col;
  vec3 use=st.y>0.?texture2D(outskirts,st).rgb:vec3(0.);
  if(today<1873.)use*=settling(at);
  float tuft=tuftAt*.6+noise(p.xz*.83)*.4;
  // Undergrowth between the trees and on the bluff, like the ground of the town.
  float rim=min(min(st.x,1.-st.x),1.-st.y);
  vec3 scrub=mix(vec3(.046,.052,.036),vec3(.112,.113,.07),tuft)*(.8+.5*light)*pow(thicket(tuft)*blades(at,footprint(at)),vec3(1./2.4));
  // Between the trees the turf of the town goes on past its edge and fades out.
  float past=max(max(at.x-155.,at.y-700.),max(-944.-at.y,-325.-at.x));
  vec3 grass=turf(at,light);
  float near=1.-smoothstep(15.,190.,past+30.*(tuftAt-.5));
  col=mix(col,lifted(mix(scrub,grass,near)),mix(.85,1.,near)*smoothstep(0.,.12,rim)*(1.-smoothstep(980.,1350.,-at.y))*smoothstep(1.5,5.,h));
  vec3 dirt=vec3(.205,.196,.196)*(.66+.4*light)*(.72+.5*noise(p.xz*vec2(.61,.53)));
  col=mix(col,lifted(grass),smoothstep(.08,.6,use.g+.25*(tuft-.5)));
  // Brush, burnt and logged ground.
  col*=1.-.5*smoothstep(.2,.7,use.b+.6*(tuft-.5));
  return mix(col,lifted(dirt),smoothstep(.3,.75,use.r+.3*(tuft-.5)));
}
// Land that was cut later lies brown between its stumps and then turns to grass.
// Streets past the reach of the near pass are only a pale line.
vec3 tame(vec3 col,vec3 p,float h,float light,float tuftAt){
  col=settled(col,p,h,light,tuftAt);
  vec2 at=vec2(p.x,-p.z);
  vec2 years=since(at+14.*(vec2(noise(at*.11),noise(at.yx*.11+7.))-.5));
  if(max(years.x,years.y)<0.||h<1.)return col;
  float tuft=tuftAt*.6+noise(at*.83)*.4,shade=.8+.5*light;
  vec3 slash=mix(vec3(.082,.074,.068),vec3(.176,.156,.138),tuft)*shade*pow(grains(at,footprint(at)),vec3(1./2.4));
  vec3 open=mix(slash,turf(at,light),smoothstep(1.,6.,years.x+3.*(tuft-.5)));
  col=mix(col,lifted(open),.9*smoothstep(0.,.3,years.x));
  float far=smoothstep(1300.,1750.,length(p-cameraPosition));
  return mix(col,lifted(vec3(.205,.196,.196)*(.66+.4*light)),.75*far*step(0.,years.y));
}
`;
const outskirts = use + tame;
// Colour of the relief at a place. The strand in shaders.js takes it on toward
// the first line of the relief, where the two meet.
export const wild = tame + `
#ifdef POINT
// Alki has a mesh of its own, which lies flat, and colours of its own. See alki/mesh.js.
float inland=1.;
vec3 shored(vec3 col,vec3 p,float h,float light,float tuftAt);
#endif
vec3 wild(vec3 p){
    vec3 delta=p-cameraPosition;
    float d=length(delta),h=p.y+54.65+dot(p.xz,p.xz)/14700000.;
#ifdef POINT
    h=p.y+54.65;
#endif
    vec3 n=normalize(cross(dFdx(p),dFdy(p))); if(n.y<0.)n=-n;
    float light=dot(n,normalize(vec3(-.8,.72,-.54)));
    vec2 q=p.xz+vec2(1.27,.63)*h;
    float texture1=.5*noise(q*.027)+.32*noise(q*.077)+.18*noise(q*.23);
    float texture2=noise(q*.0031)*.68+noise(q*.009)*.32;
    float forest=.74*texture1+.26*texture2;
    float tuftAt=noise(p.xz*.17);
    vec3 col=vec3(.075,.102,.142)*(.45+1.03*forest+.42*light);
    // The hardwoods among the firs.
    col+=vec3(.115,.101,.058)*thicket(texture1)*smoothstep(.61,.87,texture2)*exp(-d*.0004);
    col=mix(vec3(.284,.261,.253)*(.44+.68*texture1),col,smoothstep(.7,5.3,h));
#ifdef POINT
    col=shored(col,p,h,light,tuftAt);
    // No clearing of the later town greens the beach.
    vec3 strand=col;
#endif
    col=tame(col,p,h,light,tuftAt);
#ifdef POINT
    col=mix(strand,col,inland);
#endif
    // Bare clay where the sea cuts into the land.
    float raw=smoothstep(.1,.24,1.-n.y)*smoothstep(1.5,5.,h)*smoothstep(26.,9.,h)*smoothstep(.44,.68,noise(p.xz*vec2(.031,.027))*.7+.3*tuftAt);
    col=mix(col,vec3(.262,.249,.236)*(.5+.4*light)*(.7+.6*texture1),.8*raw);
    float snow=smoothstep(1320.,2050.,h+390.*(light-.55)+300.*(texture2-.5));
    vec3 ice=mix(vec3(.276,.346,.493),vec3(.952,.922,.927),smoothstep(.04,.91,light));
    col=mix(col,ice*(.87+.24*texture1),snow);
    // Snow lies white on open ground, and shows between the trees.
    if(lying>0.)col=mix(col,FARSNOW*(.72+.3*light+.2*texture1),whiteAt(p,n)*smoothstep(1.5,4.,h)*mix(.8,.34,smoothstep(.3,.62,forest)));
    // Woods catch the sun on every crown, not only where the slope looks at it.
    if(other>0.)col=hourScreen(col,normalize(n+beamWay*.35),d<900.?sunlitAt(p,n):1.);
    return mist(col,delta,h);
}
`;

// A small alpha atlas drawn once from seeded, forked branch strokes.
// Single vertical cards keep the visible canopy attached to the slope.
// Irregular crowns for the volunteer hardwoods and fruit trees. Alpha keeps
// holes through to the roofs. Luminance stores the light on a spray of leaves.
// The boughs of the same crowns, bare and with their twigs, are a second atlas of twice the
// size. Whatever draws them must take its chances from the same seed in the same order.
function crowns(g, bare) {
  let seed = 7168;
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  let bud = 2718;
  const chance = () => (bud = (Math.imul(bud, 1664525) + 1013904223) >>> 0) / 4294967296;
  // What the leaves hide in May: twigs on the end of every bough.
  function twig(x, y, b, h, n) {
    const u = x + Math.sin(b) * h, v = y - Math.cos(b) * h;
    g.strokeStyle = grey(Math.floor(70 + 90 * chance()));
    g.lineWidth = 0.55 + 0.25 * n;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo((x + u) / 2 + h * (chance() - 0.5) * 0.3, (y + v) / 2, u, v);
    g.stroke();
    if (n) for (const s of [-1, 0, 1]) if (s || chance() < 0.6) twig(u, v, b * 0.9 + s * (0.3 + 0.5 * chance()), h * (0.6 + 0.3 * chance()), n - 1);
  }
  const grey = (a) => "rgb(" + [a, a, a].join(",") + ")";
  for (let k = 0; k < 8; k++) {
    g.save();
    g.translate(k * 256, 0);
    const branches = [];
    function fork(x, y, b, h, w, n) {
      const u = x + Math.sin(b) * h,
        v = y - Math.cos(b) * h;
      g.strokeStyle = grey(bare ? 60 + 12 * n : 21 + 9 * n);
      g.lineWidth = bare ? Math.max(0.9, w) : w;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo((x + u) / 2 + h * (r() - 0.5) * 0.15, (y + v) / 2);
      g.lineTo(u, v);
      g.stroke();
      if (n === 0) {
        branches.push([u, v]);
        if (bare && v < 200) twig(u, v, b, 10 + 6 * chance(), 1);
        return;
      }
      for (const s of [-1, 1])
        fork(u, v, b * 0.72 + s * (0.19 + 0.69 * r()), h * (0.64 + 0.24 * r()), w * 0.61, n - 1);
    }
    fork(128, 258, 0, 63, 6, 0);
    branches.length = 0;
    for (let i = -4; i <= 4; i++)
      fork(128, 196 - r() * 28, i * 0.309 + (r() - 0.5) * 0.4, 35 + 24 * r(), 3.4, 4);
    const ends = branches.filter(([x, y]) => x > 18 && x < 238 && y > 18 && y < 172);
    ends.sort((a, b) => b[1] - a[1]);
    for (const [x, y] of ends) {
      const key = 69 + (170 - y) * 0.48 + r() * 76;
      for (let j = 0; j < 5; j++) {
        const a = (r() - 0.5) * 27,
          b = (r() - 0.5) * 21;
        g.fillStyle = grey(Math.floor(key - b * 2 - 42 * r()));
        g.beginPath();
        for (let m = 0; m < 14; m++) {
          let t = r() * 6.283,
            d = r() * 8;
          let u = x + a + d * Math.cos(t),
            v = y + b + d * Math.sin(t);
          g.moveTo(u + 1.9, v);
          g.ellipse(u, v, 1.9 + r() * 1.5, 1 + r() * 1.3, t, 0, 6.284);
        }
        if (!bare) g.fill();
      }
    }
    g.restore();
  }
}

function firs(g) {
  let seed = 89;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  for (let k = 0; k < 8; k++) {
    const x = k * 128 + 64,
      top = 3 + rand() * 6;
    g.fillStyle = "white";
    g.strokeStyle = "white";
    g.beginPath();
    g.moveTo(x - 2, 256);
    g.lineTo(x, top);
    g.lineTo(x + 2, 256);
    g.fill();
    let first = k % 3 === 0 ? 0.25 : 0.12;
    for (let j = 0; j < 148; j++) {
      const t = rand() * (1 - first),
        y = top + 240 * t;
      const len =
        (j % 2 === 0 ? -1 : 1) *
        (0.39 + 0.61 * rand()) *
        (2 + 55 * Math.pow(t, 0.84)) *
        (0.85 + 0.14 * Math.sin(t * 45 + k));
      const drop = (rand() * 0.6 + 0.1) * Math.abs(len);
      g.lineWidth = 0.7 + rand() * 2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + len * 0.6, y + drop * 0.88);
      g.lineTo(x + len, y + drop);
      g.stroke();
      for (let b = 0; b < 12; b++) {
        let v = rand(),
          tx = x + len * v,
          ty = y + drop * v;
        g.beginPath();
        g.moveTo(tx, ty);
        g.lineTo(tx + len * (0.1 + rand() * 0.22), ty + (0.22 - rand()) * (6 + 17 * t));
        g.stroke();
      }
    }
  }
}

// All of them lie on one sheet, for the shaders have no textures to spare. See SHEET in season.js.
function* sheet() {
  const c = document.createElement("canvas"), g = c.getContext("2d");
  [c.width, c.height] = SHEET.size;
  for (const [name, draw] of Object.entries({ boughs: () => crowns(g, true), leaves: () => crowns(g, false), firs: () => firs(g), herbs: () => herbs(g) })) {
    const [x, y, wide, high, scale] = SHEET[name];
    g.save();
    // The trunks begin below the edge.
    g.beginPath();
    g.rect(x, y, wide, high);
    g.clip();
    g.translate(x, y);
    g.scale(scale, scale);
    draw();
    g.restore();
    yield;
  }
  return new T.CanvasTexture(c);
}

// kinds gives the plants their names and heights. Without it a card is a fir, or a
// shrub when it is low.
function addGrove(scene, material, items, stock, kinds) {
  if (!items.length) return;
  if (stock)
    for (let i = 0; i < items.length; i += 4)
      {
      const [kind, h] = kinds?.[i / 4] ?? [items[i + 3] < 5.76 ? "Maple" : "Fir", items[i + 3]];
      stock.push([kind, items[i], -items[i + 2], items[i + 1], h, (Math.abs(items[i]) * 7.3) % 6]);
    }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("root", new T.InstancedBufferAttribute(new Float32Array(items), 4));
  // Which calendar of season.js a hardwood keeps, and its own time within that.
  const sort = new Float32Array(items.length / 2);
  for (let i = 0; i < items.length; i += 4) {
    // The same as in planting(), so that no tree changes as one comes near.
    const own = Math.floor((Math.abs(items[i] * 3.71 - items[i + 2] * 1.93) % 1) * 4) / 3;
    sort.set([Math.max(0, KINDS.indexOf(kinds?.[i / 4][0].toLowerCase())), own], i / 2);
  }
  g.setAttribute("sort", new T.InstancedBufferAttribute(sort, 2));
  felling.cards(g, items);
  g.instanceCount = items.length / 4;
  g.boundingBox = new T.Box3();
  for (let i = 0; i < items.length; i += 4) {
    const [x, y, z, h] = [0, 1, 2, 3].map((k) => items[i + k]);
    g.boundingBox.expandByPoint(new T.Vector3(x - h, y, z - h)).expandByPoint(new T.Vector3(x + h, y + h, z + h));
  }
  g.boundingSphere = g.boundingBox.getBoundingSphere(new T.Sphere());
  const o = immobile(new T.Mesh(g, material));
  o.name = "Fir cover";
  o.renderOrder = 2;
  scene.add(o);
  return o;
}
// A single world-space upper bound for the speculative trees and the
// duplicate low-resolution strip behind First Hill. The walkable terrain,
// surveyed buildings and range beyond the synthetic crest are untouched.
export function wharfSkyline(profile, x, y, z, clearance=0) {
  // Only the added trees extend beyond the hand-built ridge.
  const [end, top] = clearance ? [535, 530] : [1050, 1100];
  if (!profile || x < -110 || x > end || y < -490 || y > top) return z;
  const {eye:[a,b,c],rim}=profile;
  const k=(x-a)/(rim[0][0]-a), north=b+(y-b)/k;
  if (north > rim[0][1]+80 || north < rim.at(-1)[1]-95) return z;
  for (let j=1; j<rim.length; ++j) {
    const [,u,p]=rim[j-1], [,v,q]=rim[j];
    if(north<v && j<rim.length-1) continue;
    const t=Math.min(1,Math.max(0,(north-v)/(u-v)));
    const ceiling=c+(q+t*(p-q)-c)*k-clearance;
    const weight=Math.max(0,Math.min(1,(end-x)/120,1-(north-u)/80,1-(v-north)/95));
    return z + weight*Math.min(0,ceiling-z);
  }
  return z;
}

// The edge of the northern hill in Peterson's view of 1878. See under() in yards.py.
function hillSkyline(edge, x, y, z) {
  if (!edge || y < 420) return z;
  const { eye: [a, b, c], rim } = edge, way = Math.atan2(y - b, x - a);
  for (let i = 1; i < rim.length; i++) {
    const [p, s] = rim[i - 1], [q, r] = rim[i];
    if (way >= p && way <= q) return Math.min(z, c + (s + ((r - s) * (way - p)) / (q - p)) * Math.hypot(x - a, y - b));
  }
  return z;
}

// The relief around the town, with its crest under the skyline of the panorama and without the
// false shoals off West Seattle.
export function nearRelief(data, city) {
  const land = unpackRelief(data), { x, y, h } = land;
  for (let i = 0; i < h.length; i++) {
    const at = x[i % x.length];
    if (at > 155 && at < 535 && h[i] > 0)
      h[i] = 54.65 + wharfSkyline(city.peterson, at, y[Math.floor(i / x.length)], h[i] - 54.65, 1);
  }
  return settle(land);
}

function* relief(data, scene, terrain, trees, local, bounds, city, stock) {
  const frontCut = city?.frontCut, strandBounds = city?.strand.bounds;
  const { x, y, h, was = h } = local ? nearRelief(data, city) : unpackRelief(data);
  // The forest leaves room for the streets and houses beyond the walkable town.
  const lots = local ? city.inventory.filter(s=>s.parts).flatMap(s=>s.parts) : [];
  const grows = local && growth(city.outskirts,lots), lake = local && lakeAt(city.lakes);
  const hills = [], beside = local ? rim(city) : () => false;
  let seed = 1878;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const size = local ? 52 : 72;
  for (let J = 0; J < y.length - 1; J += size)
    for (let I = 0; I < x.length - 1; I += size) {
      const w = Math.min(size + 1, x.length - I),
        l = Math.min(size + 1, y.length - J);
      const indices = [],
        cover = [],
        pos = new Float32Array(w * l * 3),
        grove = [];
      for (let j = 0; j < l; j++)
        for (let i = 0; i < w; i++) {
          const a = I + i,
            b = J + j,
            k = b * x.length + a,
            p = j * w + i;
          const X = x[a],
            Y = y[b],
            z = h[k],
            d = Math.hypot(X, Y);
          pos[3 * p] = X;
          pos[3 * p + 1] = Math.max(-8, z) - 54.65 - (d * d) / 14700000;
          pos[3 * p + 2] = -Y;
          if (!i || !j) continue;
          // The trees are counted by the relief as it is in the file, so that none moves.
          const old = was[k],
            u = was[k - 1],
            v = was[k - x.length],
            t = was[k - x.length - 1];
          if (Math.min(old, u, v, t) < -500 || Math.max(old, u, v, t) < 0) continue;
          const sunk = old !== z || u !== h[k - 1] || v !== h[k - x.length] || t !== h[k - x.length - 1];
          const point = local && X > BOUNDS[0] && X <= BOUNDS[1] && Y > BOUNDS[2] && Y <= BOUNDS[3];
          // Preserve the seeded tree sequence outside the replacement.
          const inside = point || bounds && X > bounds[0] && X <= bounds[1] && Y > bounds[2] && Y <= bounds[3];
          // The coarse shore slopes up to the former street edge. Remove
          // its overlapping cells under the hall and the bridge to the fill.
          // North of Mill Street it would hang over the beach and the wharves.
          const inlet = frontCut && X <= frontCut[0] && (X > frontCut[0] - 25 &&
            Y > frontCut[1] && y[b - 1] < frontCut[3] || X > frontCut[0] - 11 && Y > -640 && y[b - 1] < strandBounds[2]);
          // Use the walkable bluff in place of the distant terrain surface.
          const strand = strandBounds && X > strandBounds[0] && X <= strandBounds[1] &&
            Y > strandBounds[2] && Y <= strandBounds[3];
          // The extended town grid now reaches the Beacon Hill boundary.
          // The former coarse ridge here would dam the outlet of Gas Cove.
          const cove = local && X > -325 && X <= 155 && Y > bounds[3] && Y <= -870;
          if (!inside && !inlet && !strand && !cove && !beside(X, Y, x[a - 1], y[b - 1])) {
            indices.push(p - w - 1, p - w, p, p - w - 1, p, p - 1);
            // Ground that can hide a house, or the foot of one.
            if (local && X < 4200 && X > -2500 && Y > -870 && Y < 6000 && (X > 155 || Y > 700 || (X <= -325 && Y > 520)) ||
              // The bluff of West Seattle, behind which Alki lies.
              local && X <= -3600 && Y > -2700 && Y < 1100)
              cover.push(...indices.slice(-6));
          }
          if (!local || d > 8050 || Math.min(old, u, v, t) < 2.1) continue;
          const density =
            0.61 +
            0.22 * Math.sin(0.036 * X + 0.81 * Math.sin(0.05 * Y)) +
            0.17 * Math.sin(0.028 * Y + 0.022 * X);
          const beyond = Math.max(X - 265, -Y - 940, Y - 740, -X - 342);
          if (beyond < 0 || (X < -320 && X > -690 && Y < 315 && Y > -950)) continue;
          const count =
            (density * (X - x[a - 1]) * (Y - y[b - 1])) / (d < 1550 ? 160 : d < 3200 ? 550 : 1260);
          for (let f = rand(); f < count; f++) {
            const r = rand(),
              s = rand(),
              xx = X - r * (X - x[a - 1]),
              yy = Y - s * (Y - y[b - 1]);
            // V, W and AS put the tree tops of Beacon Hill 40 to 45 m up.
            const height =
              (0.5 + rand() * 0.84) * (17 + 12 * density) * Math.min(1, 0.7 + beyond / 420) *
              (1 + 0.55 * T.MathUtils.smoothstep(-yy, 1000, 1500));
            const base =
              old * (1 - Math.max(r, s)) +
              u * Math.max(0, r - s) +
              v * Math.max(0, s - r) +
              t * Math.min(r, s);
            // Thin by place, not by chance, to keep the sequence.
            if (inside || sunk || lake(xx,yy)) continue;
            const wood = grows(xx,yy) <= (Math.abs(xx*7.31+yy*3.77) % 1);
            // Where the outskirts are open the forest stood until the first years of the town.
            if (wood) felling.until(xx, yy, opened(xx, yy));
            else if (lone(xx, yy)) felling.until(xx, yy, lone(xx, yy));
            {
              const root=base - 56.6 - (d*d)/14700000;
              const crown=hillSkyline(city.outskirts?.skyline,xx,yy,wharfSkyline(city.peterson,xx,yy,root+height));
              grove.push(xx,root,-yy,Math.max(2,crown-root));
            }
          }
        }
      if (!indices.length) continue;
      const g = new T.BufferGeometry();
      g.setAttribute("position", new T.BufferAttribute(pos, 3));
      g.setIndex(indices);
      const ground = new T.Mesh(g, terrain);
      ground.name = local ? "Sound" : "Ranges";
      scene.add(ground);
      addGrove(scene, trees, grove, stock);
      if (cover.length) {
        const shape = new T.BufferGeometry();
        shape.setAttribute("position", g.getAttribute("position"));
        shape.setIndex(cover);
        hills.push(shape);
      }
      yield;
    }
  if (local) {
    const { position, index } = stitch({ x, y, h }, city);
    const shape = new T.BufferGeometry();
    shape.setAttribute("position", new T.Float32BufferAttribute(position, 3));
    shape.setIndex(index);
    const seam = new T.Mesh(shape, terrain);
    seam.name = "Seam";
    scene.add(seam);
    hills.push(shape);
  }
  return hills;
}
// The near ground bends every few metres and the far ground every sixteen.
// A hem below the edge of the first closes the slits between them.
function hem({ xs, ys, grid }, material) {
  const pos = [], index = [];
  const n = ys.length - 1, m = xs.length - 1;
  const edges = [xs.map((x, i) => [x, ys[n], grid[n][i]]), ys.map((y, j) => [xs[m], y, grid[j][m]]),
    ys.flatMap((y, j) => (y >= 304 ? [[xs[0], y, grid[j][0]]] : []))];
  for (const edge of edges)
    edge.forEach(([x, y, z], i) => {
      const k = pos.length / 3;
      pos.push(x, z, -y, x, z - 6, -y);
      if (i) index.push(k - 2, k - 1, k, k - 1, k + 1, k);
    });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const mesh = new T.Mesh(g, material);
  mesh.name = "Hem";
  return mesh;
}
// Builds what lies around the town, in steps for spare.js.
export function* horizon(shore, ranges, probe, world, slope, city, plants, flats, point) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera();
  probe = new T.Texture(probe);
  probe.wrapS = T.RepeatWrapping;
  probe.flipY = false;
  probe.needsUpdate = true;
  const uniforms = { clouds: { value: probe }, ...sunTrail.uniforms, ...light };
  const sky = new T.Mesh(
    new T.SphereGeometry(1, 48, 24),
    new T.ShaderMaterial({
      uniforms: { ...uniforms, ...moon.uniforms },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 dir;
   void main(){dir=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*dir,1.)).xyww;}`,
      fragmentShader:
        grain +
        cloud +
        bodies +
        `varying vec3 dir;
   void main(){
     vec3 v=normalize(dir),col=skyAt(v);
     if(other>0.)col=bodies(col,v);
     if(exposed)col=burn(col,exposure(v),v.y)/daylight;
     gl_FragColor=vec4(col,1.);
   }`,
    }),
  );
  sky.frustumCulled = false;
  // In the other order it comes after all that is solid, which hides most of it.
  sky.renderOrder = on("order") ? 3 : -3;
  scene.add(sky);
  yield;
  world.outskirts.value = mask(city.outskirts, city.inventory.filter(s=>s.parts).flatMap(s=>s.parts));
  world.reach.value = reach;
  const land = {
    side: T.DoubleSide,
    uniforms: { outskirts: world.outskirts, reach: world.reach, ...clearing, ...trench, ...headlamp, ...light },
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:
      grain +
      air +
      use +
      wild +
      beam +
      ditch +
      levelled +
      `varying vec3 p;
  void main(){
    if(levelled(p))discard;
    vec3 col=wild(p);
    if(headlight.w>0.){
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));if(n.y<0.)n=-n;
      col=relit(col,p,n);
    }
    gl_FragColor=vec4(col,1.);
  }`,
  };
  const terrain = new T.ShaderMaterial(land);
  yield;
  world.crowns.value = yield* sheet();
  yield;
  // Around the eye the cards give way to solid trees, west, south, east and north of
  // them. scene.js builds those from the stock.
  const stand = { value: new T.Vector4() }, stock = [];
  const trees = new T.ShaderMaterial({
    uniforms: { crowns: world.crowns, stand, year: lives.uniforms.year, ...light },
    side: T.DoubleSide,
    vertexShader: `uniform vec4 stand;uniform float year;attribute float end;attribute vec4 root;attribute vec2 sort;varying vec2 st;varying vec2 plant;varying vec3 p;varying float tone; varying float shrub;
  void main(){
    shrub=1.-step(5.76,root.w);
    plant=sort;
    float k=fract(root.w*49.64);
    float u=position.x+.5;
    st=vec2((floor(k*8.)+u)*.125,position.y);
    vec2 v=normalize(cameraPosition.xz-root.xz);
    p=root.xyz+vec3(v.y,0.,-v.x)*position.x*root.w*(.325+.32*fract(root.x*59.)+.87*shrub);
    p.y+=position.y*root.w;
    tone=.58+.57*k+.25*position.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    // Cut by the date of the walk. Some leave a stump for a few years, and brush leaves none.
    float years=year-end;
    if(years>=0.){
      p=root.xyz+vec3(v.y,0.,-v.x)*position.x*(.5+.9*k);
      p.y+=position.y*(.6+.7*k)+.1;
      bool small=shrub>.5;
      shrub=2.;
      st=vec2(u,position.y);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      if(small||years>${ROT}.||fract(abs(root.x*5.13-root.z*2.71))>=.42)gl_Position=vec4(2.,2.,2.,1.);
    }else if(root.x>=stand.x&&-root.z>=stand.y&&root.x<stand.z&&-root.z<stand.w)gl_Position=vec4(2.,2.,2.,1.);
  }`,
    fragmentShader:
      grain +
      air +
      cardGLSL +
      `varying vec2 plant;varying vec2 st;varying vec3 p;varying float tone; varying float shrub;
  // A card has no sides. Its crown counts as round, so that one half of it takes the light.
  vec3 leafy(vec3 col,vec3 p,vec2 st){
    vec3 to=normalize(cameraPosition-p),side=normalize(vec3(to.z,0.,-to.x));
    float across=(fract(st.x*8.)-.5)*1.9;
    return hourScreen(col,normalize(to*.75+side*across+vec3(0.,.55*st.y,0.)),1.);
  }
  void main(){
    if(shrub>1.5){
      // Round, wider at the foot, with the light wood of the cut on top.
      float side=abs(st.x-.5)*2.,edge=.72+.28*pow(1.-st.y,3.);
      if(side>edge)discard;
      vec3 wood=st.y>.93?vec3(.2,.185,.17):vec3(.105,.092,.086)*(.45+.55*sqrt(max(0.,1.-side*side/(edge*edge))))*(.7+.4*st.y);
      gl_FragColor=vec4(mist(hourScreen(wood,normalize(vec3(beamWay.x,.7,beamWay.z)),1.),p-cameraPosition,p.y+54.65),1.);return;
    }
    vec4 sampleTree,time=vec4(1.,0.,0.,0.);
    int kind=int(plant.x+.5);
    float spray=1.;
    if(shrub>.5){time=phase(kind,plant.y);spray=cardLeaf(st,time,plant.y,sampleTree);}
    else sampleTree=firAt(st);
    float a=sampleTree.a;
    if(a<.34)discard;
    vec3 crown=(vec3(.064,.092,.125)+shrub*sampleTree.r*vec3(.098,.104,.07))*tone;
    if(shrub>.5&&season.y>0.){
      // By as much as the leaf of the near trees changes, on the screen.
      const vec3 MAY=vec3(.031,.039,.028);
      if(spray<.5)crown=(vec3(.115,.118,.137)+.1*sampleTree.r)*tone;
      else crown*=pow((spray>1.5?BLOSSOM:leafColour(MAY,kind,plant.y,time,sampleTree.r))/MAY,vec3(1./2.4));
    }
    if(lying>0.)crown=mix(crown,vec3(.52,.56,.65)*tone,.5*lying*smoothstep(.42,.75,noise(st*vec2(190.,31.)+plant.y*9.)));
    if(other>0.)crown=leafy(crown,p,st);
    gl_FragColor=vec4(mist(crown,p-cameraPosition,p.y+54.65),1.);
  }`,
  });
  yield;
  const patch = beacon(slope, scene, grain + air + outskirts, { outskirts: world.outskirts, reach: world.reach, ...clearing, ...trench },
    city?.inventory.filter((s) => s.district === "Beacon Hill" && s.parts));
  const forest = addGrove(scene, trees, patch.forest, stock), logged = addGrove(scene, trees, patch.grove);
  function slopes(year) {
    const state = slopeState(year);
    patch.show(state);
    forest.visible = state !== "logged";
    logged.visible = !forest.visible;
    wood.visible = forest.visible;
    for (const grove of first) grove.visible = year < 1879;
  }
  yield;
  // Far plants stand in both passes, so that those before a house cover it.
  const groves = {}, names = {};
  for (const [kind, x, y, z, h] of plants) {
    const d = (x * x + y * y) / 14700000;
    // The card shows a hardwood below 5.76 m and a fir above.
    const cell = Math.floor(x / 200) + "," + Math.floor(y / 200);
    (names[cell] ??= []).push([kind, h]);
    (groves[cell] ??= []).push(
      x, z - d, -y, kind === "Fir" || kind === "Young" ? Math.max(5.8, h) : Math.min(5.7, h));
  }
  const near = new T.Group();
  // The firs of Beacon Hill that one can walk among.
  const wood = addGrove(near, trees, patch.forest.filter((_, i) => {
    const k = 4 * Math.floor(i / 4);
    return patch.forest[k] > -400 && patch.forest[k] < 460 && patch.forest[k + 2] < 1800;
  }));
  for (const [cell, items] of Object.entries(groves)) {
    addGrove(scene, trees, items, stock, names[cell]);
    addGrove(near, trees, items, null, names[cell]);
    yield;
  }
  const hills = yield* relief(shore, scene, terrain, trees, true, patch.bounds, city, stock);
  yield* relief(ranges, scene, terrain, trees, false);
  const cape = pointOf(point), alkiLand = alki.draw(cape, new T.ShaderMaterial({
    ...land,
    defines: { POINT: "" },
    vertexShader: alki.vertex,
    fragmentShader: land.fragmentShader.replace("void main(){", (main) => alki.fragment + main),
  }));
  scene.add(alkiLand.mesh);
  hills.push(alkiLand.shape);
  yield;
  for (const rows of alkiLand.groves) {
    for (const [x, y, , , end] of rows) felling.until(x, y, end);
    const items = rows.flatMap(([x, y, z, h]) => [x, z, -y, h]);
    addGrove(scene, trees, items, stock);
    addGrove(near, trees, items);
    yield;
  }
  scene.add(hem(city, terrain));
  // Smaller faces near the town. With two triangles of 42 km the water was left
  // out in some directions, seen from low on the beach.
  const lines = [-21000, -6000, -2500, -1200, -600, -300, 0, 300, 600, 1200, 2500, 6000, 21000];
  const water = new T.PlaneGeometry(42000, 42000, lines.length - 1, lines.length - 1), at = water.attributes.position;
  for (let i = 0; i < at.count; i++) at.setXY(i, lines[i % lines.length], -lines[Math.floor(i / lines.length)]);
  const sea = new T.Mesh(
    water,
    new T.ShaderMaterial({
      uniforms: {
        ...uniforms,
        reflection: world.reflection,
        reflectionVP: world.reflectionVP,
        seaPass: world.seaPass,
        seaTime: world.seaTime,
      },
      vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:
        cloud +
        grain +
        `
    uniform sampler2D reflection;
    uniform mat4 reflectionVP;
    uniform int seaPass;
    uniform float seaTime;
    varying vec3 p;
    void main(){
      vec3 v=p-cameraPosition;
      float d=length(v);
      vec3 r=normalize(vec3(v.x,-v.y,v.z));
      vec2 q=vec2(dot(p.xz,vec2(.856,.52)),dot(p.xz,vec2(.52,-.856)));
      float band=noise(q*vec2(.004,.027));
      float swell=noise(q*vec2(.91,4.5)+seaTime);
      float ripple=noise(q*vec2(3.1,16.2)-seaTime);
      float rough=(swell-.5)*.76+(ripple-.5)*.66;
      float capillary=noise(q*vec2(3.4,21.1)+swell*.35);
      rough=mix(rough,(capillary-.5)*.7,smoothstep(45.,180.,d));
      vec3 light=skyAt(r);
      float breeze=noise(q*vec2(.085,.57))-.5;
      vec3 c=light*(.61+.08*(band-.5)+breeze*.089);
      c+=seaLight*smoothstep(80.,5400.,d);
      // How little of the water here is mirror.
      float far=1.;
      if(seaPass>0){
        vec4 a=reflectionVP*vec4(p,1.);
        vec2 uv=.5+.5*a.xy/a.w;
        uv+=vec2(.017*breeze,.073*rough)*clamp(34./d,.08,1.32);
        vec3 reflected=texture2D(reflection,clamp(uv,.002,.998)).rgb;
        float fresnel=pow(1.-r.y,3.);
        vec3 mirror=reflected*vec3(.68,.69,.71)*(.57+.44*fresnel)*(.91+.36*rough);
        mirror+=seaLight*vec3(.208,.258,.386)*(.64+ripple);
        far=smoothstep(36.,730.,d);
        c=mix(mirror,c,far);
      } else {
        c*=mix(.39+.21*rough,1.,smoothstep(20.,240.,d));
      }
      if(exposed&&far>0.){
        // The swell breaks up the tracks. Near the eye the mirror has them already.
        vec2 sum=vec2(0.);
        for(int i=0;i<5;i++){
          vec3 way=normalize(vec3(r.x,max(.004,r.y+((swell-.5)*.1+breeze*.07)*(1.-.55*rush)+float(i)*.018),r.z));
          sum+=exposure(way)*vec2(.11,.2);
        }
        c=mix(c,burn(c,sum,r.y)*.92,(.62+.6*(swell-.5)*(1.-rush))*far);
      }
      if(other>0.){
        // The way of the sun or the moon over the water, broken by every wave.
        float fine=noise(q*vec2(1.7,8.3)+seaTime*1.7)-.5,small=noise(q*vec2(6.1,23.)-seaTime*2.3)-.5;
        vec3 way=normalize(vec3(r.x,max(.002,r.y),r.z)+vec3((fine+small)*.05,(swell-.5)*.16+small*.13,(fine-small)*.05));
        vec2 off=vec2(dot(way.xz,vec2(-beamWay.z,beamWay.x))/max(.05,length(beamWay.xz)),way.y-beamWay.y);
        float path=exp(-off.x*off.x*95.-off.y*off.y*26.),sparks=smoothstep(.52,.9,.5+fine*.75+small*.85);
        c+=beamLight*(path*(.16+1.5*sparks)*(1.-.6*smoothstep(3000.,16000.,d)));
      }
      float gloss=noise(q*vec2(.96,9.2)+rough*.47);
      c+=vec3(.053,.049,.054)*(gloss-.5)*(1.-smoothstep(120.,450.,d));
      gl_FragColor=vec4(c,1.);
    }`,
    }),
  );
  sea.rotation.x = -Math.PI / 2;
  sea.renderOrder = -1;
  scene.add(sea);
  // The lakes have the water of the bay without its mirror, which lies at the tide.
  const still = sea.material.clone();
  Object.assign(still.uniforms, sea.material.uniforms, { seaPass: { value: 0 } });
  still.side = T.DoubleSide;
  yield;
  scene.add(...lakes(city.lakes, unpackRelief(shore), still));
  yield;
  // The ground that the tide lays bare.
  const bed = unpackBed(flats), bedAt = bedOf(bed), mud = yield* mudflats(bed, { sky: cloud, air, uniforms });
  scene.add(mud.seen);
  yield;
  // The two passes keep separate depths. Draw the hills into that of the town
  // without colour, so that they hide what stands behind and below them.
  const unseen = new T.ShaderMaterial({
    colorWrite: false,
    side: T.DoubleSide,
    uniforms: { today: clearing.today, ...trench },
    vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: "uniform float today;" + ditch + levelled + `varying vec3 p;void main(){if(levelled(p))discard;gl_FragColor=vec4(0.);}`,
  });
  const cover = [...hills, patch.hill].map(shape => {
    const hill = new T.Mesh(shape, unseen);
    hill.name = "Hidden by hills";
    hill.renderOrder = -10;
    return hill;
  });
  // shared: the town keeps the depths of this pass, and so its range. last: the town is there
  // already, and has a part of the depths to itself. See townFirst.js.
  function render(renderer, eye, shared, last = false) {
    camera.copy(eye);
    // Whoever has fallen in has the eye so low that the water would begin a step away.
    const over = eye.position.y - tide.tideline.value;
    if (!shared) camera.near = over > 0 && over < 1.2 ? Math.max(0.05, over / 2) : 1.2;
    camera.far = 205000;
    camera.updateProjectionMatrix();
    // In flight the lens of the eye lies between two others, off its own numbers.
    for (const k of [0, 5, 8, 9]) camera.projectionMatrix.elements[k] = eye.projectionMatrix.elements[k];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    sea.visible = world.seaPass.value >= 0;
    sea.position.y = tide.tideline.value;
    renderer.render(scene, camera);
    if (!shared && !last) renderer.clearDepth();
  }
  // Of all this only the water of the bay moves, with the tide.
  const covers = [...cover, mud.depths, near];
  for (const part of [...scene.children, ...covers]) if (part !== sea) part.traverse(immobile);
  // The forest of the first years, as [x, z, -y, height], which is gone by 1871.
  const first = [];
  function plant(items) {
    for (const group of [scene, near]) first.push(addGrove(group, trees, items));
  }
  return { scene, render, slopes, stand, stock, plant, cover: covers, ground: outland(nearRelief(shore, city), patch.ground, city, bedAt, cape) };
}
