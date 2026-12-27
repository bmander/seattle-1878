import * as T from "three";
import { SEA, slip } from "./millPlan.js";
import { sea, tide, tideGLSL, SEA as HIGH } from "../tide.js";
import { lit, millLight } from "./millPaint.js";
import { noise } from "../smoke.js";
// Everything of wood that goes through the mill: logs with their bark, slabs, boards,
// the lumber pile. Each piece is its section drawn out along s. The shader knows where
// in the tree a point lies, so rings, grain and the marks of the saw run on from face
// to face and stay with the piece while it is cut.
const { PI, cos, sin, min, max, hypot, floor, atan2, exp } = Math;
const BARK = 0, SAWN = 1, END = 3, RIND = 4, STUB = 5; // what a face shows. 0 to 2 as in the sections of sawing.js, 2 is planed
const THICK = [0.038, 0.017]; // bark of Douglas fir and of red cedar
// Limbs grow from the heart outward and up. Each family has one to a cell along the
// trunk. The shader works out from the same whole numbers where a face cuts them, and
// here come the stubs that stand out of the bark.
const CELL = 0.74, RISE = 0.35, FAMILIES = [[0, 0.13], [57, 0.61]];
const mod = (a, n) => ((a % n) + n) % n, part = (x) => x - floor(x);
const pick1 = (i, b) => part(mod(i * 37 + b * 91, 257) * 0.618034), pick2 = (i, b) => part(mod(i * 113 + b * 29 + 5, 263) * 0.7548777), pick3 = (i, b) => part(mod(i * 71 + b * 43 + 11, 251) * 0.5698403);

const vertex = `
attribute vec4 core; // where s begins in this piece, the place in the trunk, and along the edge of it
attribute vec4 look; // what it shows, the tree, its seed, how pale
attribute float run; // how far from the end that stays. Below nought it goes with the length
varying vec3 at;
varying vec3 face;
varying vec4 inner;
varying vec4 kind;
varying vec2 trunk;
void main(){
 vec3 p0=position;
 float along=length(modelMatrix[0].xyz);
 // A piece grows or dwindles under the saw. What lies past the cut waits in its plane.
 if(run>=0.)p0.x=sign(p0.x)*min(run,along)/along;
 vec4 p=modelMatrix*vec4(p0,1.);
 at=p.xyz;
 face=mat3(modelMatrix)*normal;
 inner=vec4(core.x+p0.x*along,core.yzw);
 float tree=floor(look.y+.5),cedar=step(127.5,tree);
 tree-=128.*cedar;
 float barky=step(63.5,tree);
 kind=vec4(look.x,cedar,look.z,look.w/127.);
 trunk=vec2(.2+.005*(tree-64.*barky),barky);
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const fragment = tideGLSL + `
varying vec3 at;
varying vec3 face;
varying vec4 inner;
varying vec4 kind;
varying vec2 trunk;
uniform float lift;
${millLight}
${noise}
// Noise that closes on itself after so many cells around the trunk.
float wrapped(vec2 p,float n){
 vec2 i=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 float a=mod(i.x,n),b=mod(i.x+1.,n);
 return mix(mix(hash(vec2(a,i.y)),hash(vec2(b,i.y)),f.x),mix(hash(vec2(a,i.y+1.)),hash(vec2(b,i.y+1.)),f.x),f.y);
}
// A normal bent by a height in metres.
vec3 rough(vec3 n,vec3 v,float high){
 vec3 px=dFdx(at),py=dFdy(at),r1=cross(py,n),r2=cross(n,px);
 float det=dot(px,r1);
 vec3 g=sign(det)*(dFdx(high)*r1+dFdy(high)*r2);
 n=normalize(abs(det)*n-g);
 if(dot(n,v)<.02)n=normalize(n+(.02-dot(n,v))*v);
 return n;
}
// The limb of this cell: how far off its middle in its own radii, that radius, and how
// near its dead end.
vec3 limb(vec2 q,float s,float b,float phase){
 float r=length(q),u=(s-${RISE.toFixed(2)}*r)/${CELL.toFixed(2)}+phase,i=floor(u);
 float h1=fract(mod(i*37.+b*91.,257.)*.618034),h2=fract(mod(i*113.+b*29.+5.,263.)*.7548777),h3=fract(mod(i*71.+b*43.+11.,251.)*.5698403);
 vec2 d=vec2(cos(h2*6.2831853),sin(h2*6.2831853));
 float out1=dot(q,d),reach=trunk.x*(.25+h3),a=(.007+.042*max(out1,0.))*(.6+.6*h1);
 float off=length(vec2((fract(u)-.2-.6*h1)*${CELL.toFixed(2)},q.x*d.y-q.y*d.x));
 return vec3(out1>0.&&out1<reach?off/a:99.,a,out1/reach);
}
void main(){
 float depth=length(cameraPosition-at),b=floor(kind.z+.5),seed=b*.2392,s=inner.x;
 vec3 n=normalize(face),v=(cameraPosition-at)/depth;
 float cedar=kind.y,what=floor(kind.x+.5),near=1.-smoothstep(1.2,4.5,depth),mid=1.-smoothstep(5.,15.,depth);
 // The bark past a cut lies folded in the plane of it. That shows as what the saw went through.
 if(what<.5){
  vec3 lies=cross(dFdx(at),dFdy(at));
  float size=length(lies);
  if(size>0.&&abs(dot(lies,n))<.2*size){what=4.;n=lies/size;}
 }
 // At the rim of a trunk its round normals point away from the eye. They must not turn over.
 if(dot(n,v)<0.)n=what<.5?normalize(n-1.03*dot(n,v)*v):-n;
 vec4 paint;
 if(what<.5){
  // Douglas fir: long thick plates that part and join again, cinnamon in the furrows.
  // Red cedar: strings and narrow flat strips.
  float turn=atan(inner.z,inner.y)/6.2831853+.5,x=s+seed;
  float w=wrapped(vec2(turn*7.,x*mix(1.5,1.15,cedar)),7.)-.5,w2=wrapped(vec2(turn*23.+.5,x*mix(5.1,3.3,cedar)),23.)-.5;
  float scale=wrapped(vec2(turn*61.+w2*2.,x*mix(19.,9.5,cedar)),61.),far=1.-smoothstep(6.,26.,depth);
  float grit=.5,fine=.5,micro=.5,fibre=.5,split=0.;
  if(depth<14.)grit=mix(.5,wrapped(vec2(turn*127.,x*mix(41.,19.,cedar)+3.),127.),1.-smoothstep(4.,14.,depth));
  if(depth<6.)fine=mix(.5,wrapped(vec2(turn*311.,x*mix(97.,24.,cedar)),311.),1.-smoothstep(1.5,6.,depth));
  if(depth<2.2)micro=mix(.5,wrapped(vec2(turn*977.,x*mix(330.,40.,cedar)),977.),1.-smoothstep(.7,2.2,depth));
  float rag=((scale-.5)*.42+(grit-.5)*.34+(fine-.5)*.12)*(1.-.15*cedar);
  // Two families of furrows lean across each other. Each is deep in places and dies out in others.
  float n1=mix(27.,31.,cedar),n2=mix(23.,26.,cedar);
  float a=abs(fract(turn*n1+w*2.3+w2*1.1+rag)*2.-1.),c=abs(fract(turn*n2-w*2.5+w2*1.3+rag+.3)*2.-1.);
  float age=wrapped(vec2(turn*13.,x*mix(2.1,1.5,cedar)+2.),13.),age2=wrapped(vec2(turn*11.,x*mix(2.4,1.7,cedar)+6.),11.);
  // Now and then a plate has a crack across.
  float across=(1.-.35*cedar)*smoothstep(.05,.0,abs(wrapped(vec2(turn*31.,x*6.5+w2),31.)-.5));
  float wall=smoothstep(.0,.26+.60*age,a),wall2=smoothstep(.0,.24+.55*age2,c);
  wall=mix(1.,wall,.35+.65*smoothstep(.18,.42,age))*(1.-.45*across);
  wall2=mix(1.,wall2,.2+.8*smoothstep(.25,.5,age2));
  // The plates lie in thin leaves that break away.
  float leaf=.55*smoothstep(.30,.62,scale)+.45*smoothstep(.25,.75,grit);
  // Seen askance the furrows crowd together. Where they are too fine for the screen only
  // their mean is left.
  float r0=max(.05,length(inner.yz)),crowd=length(fwidth(inner.yz))/(6.2831853*r0)*n1,plain=smoothstep(.22,.60,crowd);
  float high=mix(wall*wall2,.62,plain);
  leaf=mix(leaf,.55,plain);
  // Only the coarse of it bends the light, for that is reckoned in blocks of four dots.
  float form=high*(.86+.14*leaf);
  // Cedar frays into strings along the strips.
  high=high*(.74+.26*leaf)*(1.-cedar*(1.-plain)*(.40*smoothstep(.54,.80,grit)+.30*smoothstep(.55,.85,fine)))+.07*(fine-.5)+.03*(micro-.5);
  high=mix(.56,high,.45+.55*far);
  float bare=smoothstep(.42,.55,inner.w+.38*(scale-.5)),lip=smoothstep(.2,.5,inner.w+.38*(scale-.5))*(1.-bare);
  if(bare>0.&&mid>0.){fibre=mix(.5,wrapped(vec2(turn*230.,x*3.),230.),mid);split=mid*smoothstep(.72,.86,wrapped(vec2(turn*97.,x*1.1),97.));}
  n=rough(n,v,mix(form*mix(.021,.014,cedar),fibre*.0010,bare)*(.25+.75*far)*(1.-plain)*smoothstep(.04,.30,dot(n,v)));
  float grey=wrapped(vec2(turn*5.,x*.6),5.),grown=wrapped(vec2(turn*6.,x*.8+11.),6.),damp=wrapped(vec2(turn*4.,x*.35+5.),4.);
  vec3 deep=mix(vec3(.020,.010,.006),vec3(.032,.013,.007),cedar),wallCol=mix(vec3(.128,.056,.028),vec3(.130,.058,.034),cedar),plate=mix(vec3(.170,.128,.098),vec3(.200,.130,.096),cedar);
  plate=mix(plate,vec3(.215,.198,.172),.55*grey);
  paint.rgb=mix(mix(deep,wallCol,smoothstep(.02,.34,high)),plate*(.48+.40*leaf+.32*fine+.26*micro),smoothstep(.30,.62,high));
  // Moss and lichen on one side of the tree.
  float moss=smoothstep(.56,.80,grown+.16*(scale-.5)+.10*(fine-.5))*smoothstep(.15,.5,high)*step(.35,fract(seed*3.7));
  paint.rgb=mix(paint.rgb,mix(vec3(.060,.075,.026),vec3(.15,.165,.115),step(.8,fract(seed*7.3)))*(.6+.8*fine),.72*moss);
  // Torn off to the wood, which has greyed since. The torn edge shows the red cork.
  vec3 wood=mix(vec3(.29,.20,.125),vec3(.27,.185,.13),cedar)*(.62+.5*fibre+.2*(grey-.5))*(1.-.7*split);
  paint.rgb=mix(mix(paint.rgb,wallCol*(.7+.6*scale),lip*.85),wood,bare);
  // Weeks in the bay leave it soaked in patches.
  damp=smoothstep(.50,.78,damp);
  paint=vec4(paint.rgb*kind.w*(1.-.42*damp),.03+.20*damp*(1.-moss));
 }else if(what>4.5){
  // The stub of a limb, snapped or chopped.
  float ring=.5+.5*sin(inner.w*26.);
  paint=vec4(mix(vec3(.070,.046,.030),vec3(.030,.018,.012),ring*near*.7+.3*noise(inner.yz*120.))*kind.w*.75,.03);
 }else{
  float r0=length(inner.yz),skin=trunk.x*.985-mix(${THICK[0]},${THICK[1]},cedar);
  bool end=what>2.5&&what<3.5;
  if(what>3.5||(trunk.y>.5&&!end&&r0>skin+.006*(noise(vec2(s*9.,inner.w*40.+seed))-.5))){
   // Bark cut across: red cork in thin layers, dark outside, a wet line where it grew.
   float e=what>3.5?inner.w:clamp((r0-skin)/(trunk.x-skin),0.,1.),g=noise(vec2(e*15.+seed,(what>3.5?atan(inner.z,inner.y)*19.:s*16.)));
   paint=vec4(mix(mix(vec3(.030,.015,.009),vec3(.185,.080,.036),smoothstep(.02,.14,e)),vec3(.075,.050,.036),smoothstep(.45,.95,e))*(.5+g)*min(1.,kind.w+.2),.04);
  }else{
   // The heart of the tree is not in its middle, and wanders along its length.
   vec2 q=inner.yz+(vec2(fract(seed*5.1),fract(seed*8.7))-.5)*.07+vec2(sin(s*.83+seed),sin(s*1.17+seed*1.7))*.016;
   vec3 k=vec3(99.,.01,0.);
   if(!end){vec3 k2=limb(inner.yz,s,b+57.,.61);k=limb(inner.yz,s,b,.13);if(k2.x<k.x)k=k2;}
   float r=length(q);
   // A trunk tapers, so a flat face cuts its years in long tongues. Round a limb they swell.
   float years=r+.007*s+.007*noise(q/(r+.004)*1.8+vec2(s*.7,seed))+.0016*noise(vec2(s*3.1,r*40.+seed))-1.5*k.y*exp(-.16*k.x*k.x);
   float slow=noise(vec2(years*19.,seed)),ring=years/(.0024+.0000085*b)+2.2*slow,wide=fwidth(ring),f=fract(ring),year=hash(vec2(floor(ring),b));
   // Pale spring wood, then a line of dark summer wood that ends sharply. Where the
   // rings are too fine for the screen only what they come to is left.
   float late=smoothstep(.25+.5*year,.92,f)*(1.-smoothstep(.94,1.,f))*(.55+.45*year);
   late=mix(late,.27,smoothstep(.3,1.,wide));
   float broad=mix(noise(vec2(years*62.,seed)),.5,smoothstep(.5,1.6,fwidth(years)*62.));
   float sap=smoothstep(skin-.052,skin-.040,r0+.005*sin(s*1.9+seed)+.002*sin(s*7.3));
   vec3 pale=mix(mix(vec3(.63,.415,.225),vec3(.45,.235,.135),cedar),mix(vec3(.72,.56,.355),vec3(.66,.52,.36),cedar),sap);
   vec3 dark=mix(mix(vec3(.37,.175,.072),vec3(.235,.090,.050),cedar),mix(vec3(.50,.31,.155),vec3(.43,.27,.16),cedar),sap);
   // No two trees have the same colour.
   vec3 own=mix(vec3(1.05,.90,.76),vec3(.96,1.04,1.10),fract(seed*4.3));
   pale*=own;dark*=mix(vec3(1.),own,.6);
   float amount=.62*late+.40*(broad-.45)*(1.-.4*late)+.24*(slow-.5)+.05;
   float y=inner.y*1.31+inner.z,shine=.05,relief=0.;
   if(!end){
    float strand=mid>0.?noise(vec2(s*1.3+seed,y*170.))*.6+noise(vec2(s*5.,y*430.))*.4-.5:0.;
    vec3 col=mix(pale,dark,clamp(amount,0.,1.));
    // Pockets of pitch lie between two years and have bled a little.
    vec2 pocket=vec2(s*2.3+seed,ring*.2);
    float pitch=(1.-cedar)*step(.988,hash(floor(pocket)+b))*smoothstep(1.,.45,length(vec2(fract(pocket.x)*2.-1.,(fract(pocket.y)*2.-1.)*(1.1+.5*sin(s*31.)))))*smoothstep(.0,.25,wide);
    col=mix(col,vec3(.23,.095,.026),.62*pitch);
    float dressed=step(1.5,what);
    if(dressed<.5){
     // A round saw leaves arcs, fine scratches with a deeper one at each turn, for no
     // plate runs quite true. The feed was never even, so some bands show and others do not.
     float h=clamp(inner.w+.44,-.74,.74),x=s-sqrt(.578-h*h)+seed,feed=noise(vec2(x*1.7,seed+5.));
     float deep=smoothstep(.62,.95,noise(vec2(x*126.,inner.w*2.+seed)));
     float scratch=(near>0.?mix(.5,noise(vec2(x*230.,inner.w*7.+seed)),near):.5)*.6+noise(vec2(x*76.,inner.w*4.+seed))*.4-.5;
     float mark=(deep*.75*(1.-smoothstep(4.,11.,depth))+scratch*.8*mid)*(.2+1.1*feed);
     col*=1.-mark*.24+strand*.22*mid;
     relief=-(mark*.00042+strand*.00025)*near;
     // Torn fibres catch the dust.
     col=mix(col,pale*1.04,.30*smoothstep(.55,.85,feed)*(.5+scratch));
    }else{
     // The knives leave it clean. Close by one sees each cut of them.
     col*=1.06+strand*.12*mid;
     relief=sin(s*780.)*.0000085*(1.-smoothstep(.7,2.,depth));
     shine=.45;
    }
    // Knots, dark and hard, with a black rim where the limb had died.
    if(k.x<2.2){
     float in1=smoothstep(1.05,.92,k.x+.12*noise(vec2(s*60.,y*60.)));
     float round1=.5+.5*sin(k.x*k.y*2400.);
     vec3 heart=mix(vec3(.30,.125,.05),vec3(.165,.062,.028),.55*round1*near+.45*smoothstep(.5,.0,k.x));
     col=mix(col,dark*.9,.5*smoothstep(2.2,1.,k.x));
     col=mix(col,heart,in1);
     col*=1.-.72*smoothstep(.13,.03,abs(k.x-1.))*smoothstep(.45,.6,k.z);
     shine+=.10*in1;
    }
    paint=vec4(col*kind.w,shine+.4*pitch);
   }else{
    // End grain drinks the light. A log was cut through by hand, with long strokes and
    // an axe before that. A board shows the small round saw.
    float old=step(kind.w,.8);
    vec2 way=vec2(cos(seed*9.),sin(seed*9.));
    float swing=mix(.38,4.,old),t=length(inner.yz-way*swing)-swing,u=dot(inner.yz,vec2(-way.y,way.x));
    float stroke=(noise(vec2(t*330.,u*9.))*.5*near+noise(vec2(t*85.,u*5.+seed))*.7*mid)-.4;
    vec3 col=mix(pale,dark,clamp(amount*1.2+.06,0.,1.))*(.80-.20*stroke);
    relief=stroke*.0007*near;
    if(old>.5&&s>.5){
     // The undercut of the axe at the butt.
     float cut=dot(inner.yz,way)/trunk.x-.34-.05*noise(vec2(u*19.,seed));
     vec2 chop=vec2(u*9.+.5*noise(vec2(t*20.,3.)),t*24.+.6*noise(vec2(u*11.,seed)));
     float bite=hash(floor(chop)+b),under=smoothstep(.0,.05,cut);
     col*=mix(1.,.62+.38*bite+.22*smoothstep(0.,.8,fract(chop.y))*(1.-smoothstep(.8,1.,fract(chop.y))),under);
     relief=mix(relief,.005*(.3+bite)*(1.-abs(fract(chop.y)*2.-1.))*smoothstep(0.,.25,fract(chop.x))*smoothstep(1.,.75,fract(chop.x)),under*mid);
    }
    // Checks open from the heart along the rays, and some from the bark inward.
    float open=0.;
    for(int i=0;i<5;i++){
     float j=float(i),h1=hash(vec2(b+j*3.1,4.)),h2=hash(vec2(b-j*5.7,9.)),t1=(j+h1*.8)*1.2566+seed;
     vec2 d=vec2(cos(t1),sin(t1));
     float far1=dot(q,d),aside=abs(q.x*d.y-q.y*d.x+.010*(noise(vec2(far1*38.,j+seed))-.5)),tip=trunk.x*(.25+.7*h2);
     open=max(open,step(0.,far1)*(1.-smoothstep(.4,1.,aside/(.0004+(.0010+.0032*old)*h2*max(0.,1.-far1/tip)+min(.7*fwidth(aside),.006))))*step(far1,tip));
    }
    col*=1.-.82*open*mix(.4*mid,1.,old);
    col=mix(col,dark*.45,smoothstep(.007,.003,r));
    if(old>.5){
     // Months in the weather and the bay: grey, and dark with wet from the rim.
     float stain=smoothstep(.35,.75,noise(inner.yz*7.+seed)*.6+.6*r0/trunk.x);
     col=mix(col,vec3(dot(col,vec3(.4,.45,.15)))*vec3(1.,.90,.76),.42)*(1.-.38*stain);
     shine=.05+.10*stain;
    }
    paint=vec4(col*kind.w,shine);
   }
   if(near>0.)n=rough(n,v,relief);
  }
 }
 // What lies in the bay is dark and wet up to a hand above the water, with weed below.
 vec3 h=(hall*vec4(at,1.)).xyz;
 float water=${SEA.toFixed(2)}+tideline-(${HIGH.toFixed(2)});
 if(h.y<water+.4){
  float over=h.y-water+.07*(noise(h.xz*4.)-.5)+.03*(noise(h.xz*17.)-.5);
  float wet=smoothstep(.135,.085,over);
  paint=mix(paint,vec4(paint.rgb*.36,.6),wet);
  paint.rgb=mix(paint.rgb,vec3(.026,.040,.013),.6*smoothstep(.055,.015,over));
 }
 vec2 where=room(h);
 vec3 col=light(paint,at,n,mix(.66,1.,where.x));
 col+=(paint.rgb*.16+.012)*lift;
 gl_FragColor=vec4(shown(haze(col,depth)),1.);
}`;

// Grows as needed, and is used again for every piece.
class Pieces {
  constructor() { this.count = 0; this.room(4096); }
  room(n) {
    const grow = (old, Kind, wide) => { const a = new Kind(n * wide); if (old) a.set(old); return a; };
    this.pos = grow(this.pos, Float32Array, 3);
    this.normal = grow(this.normal, Float32Array, 3);
    this.core = grow(this.core, Float32Array, 4);
    this.look = grow(this.look, Uint8Array, 4);
    this.run = grow(this.run, Float32Array, 1);
    this.size = n;
  }
  // x, y, z in three, a normal, the start of s, the place in the section, along the edge,
  // and how far it is from the end that stays.
  add(x, y, z, nx, ny, nz, s0, u, w, e, what, tree, seed, tone, run) {
    if (this.count === this.size) this.room(this.size * 2);
    const i = this.count++, j = i * 3, k = i * 4;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z;
    this.normal[j] = nx; this.normal[j + 1] = ny; this.normal[j + 2] = nz;
    this.core[k] = s0; this.core[k + 1] = u; this.core[k + 2] = w; this.core[k + 3] = e;
    this.look[k] = what; this.look[k + 1] = tree; this.look[k + 2] = seed; this.look[k + 3] = tone * 127; this.run[i] = run;
  }
  geometry() {
    const g = new T.BufferGeometry(), n = this.count;
    g.setAttribute("position", new T.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute("normal", new T.BufferAttribute(this.normal.slice(0, n * 3), 3));
    g.setAttribute("core", new T.BufferAttribute(this.core.slice(0, n * 4), 4));
    g.setAttribute("look", new T.BufferAttribute(this.look.slice(0, n * 4), 4));
    g.setAttribute("run", new T.BufferAttribute(this.run.slice(0, n), 1));
    g.computeBoundingSphere();
    this.count = 0;
    return g;
  }
}
// On the slip and in the mill wood lies square to the saw. Elsewhere it may lie askew.
const askew = new Set(["pond", "pile", "slabs", "fuel"]), yawOf = (t) => (askew.has(t.where) ? t.yaw ?? 0 : 0);
// How the seed of a piece shows.
const chance = (seed, k) => { const x = sin((seed % 9973) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

// The bark of a trunk is not a pipe: it bulges, the butt flares, and where it was torn
// off, mostly near the ends, the wood lies bare. phi is the way out from the heart, d the
// distance along the trunk. bare goes to the shader, which frays the edge of the patch.
const near = (i, k, n, seed) => part(mod(mod(i, n) * 47 + k * 89 + seed * 13, 241) * 0.618034);
const soft = (f) => f * f * (3 - 2 * f), step = (a, b, x) => soft(min(1, max(0, (x - a) / (b - a))));
function patchy(u, v, n, seed) {
  const i = floor(u), k = floor(v), f = soft(u - i), g = soft(v - k), a = near(i, k, n, seed), b = near(i + 1, k, n, seed), c = near(i, k + 1, n, seed), d = near(i + 1, k + 1, n, seed);
  return a + (b - a) * f + (c + (d - c) * f - a - (b - a) * f) * g;
}
function bareAt(phi, d, long, seed) {
  const end = min(d, long - d);
  return step(0.80, 0.98, patchy((phi / (2 * PI)) * 7, d * 2.1, 7, seed) + 0.42 * exp(-end / 0.16) - 0.05);
}
const bulge = (phi, d, long, seed, thick, bare) => 0.0045 * sin(phi * 9 + seed + d * 1.4) + 0.0035 * sin(phi * 17 - d * 2.3 + seed) + 0.016 * exp((d - long) / 0.22) * (0.7 + 0.5 * sin(phi * 3 + seed)) - bare * (thick - 0.004);
// Where the bark has points along the trunk: close together at the ends.
const marks = [];
function measure(long, gap) {
  marks.length = 0;
  const n = max(1, Math.round((long - 0.9) / gap));
  marks.push(0);
  if (long > 1.5) { marks.push(0.09, 0.24); for (let i = 0; i <= n; i++) marks.push(0.45 + ((long - 0.9) * i) / n); marks.push(long - 0.24, long - 0.09); }
  marks.push(long);
}

// Draws one section from x0 to x1. from is s at x = 0. place maps a point (x, y, z) in
// three to where it goes, when several pieces share one mesh. cut is the end that is
// under the saw: 1 the east, -1 the west one.
const flat = [], rim = [], round = [];
function section(out, t, r, poly, x0, x1, from, cut = 0, place = null) {
  const n = poly.length, sb = floor(chance(t.seed, 1) * 255), trunk = t.kind === "log" || t.kind === "slab" || t.kind === "cant", thick = THICK[t.wood], long = t.long;
  const barky = poly.some((p) => p[2] === BARK), tree = t.wood * 128 + (barky ? 64 : 0) + max(0, min(63, Math.round((r.radius - 0.2) / 0.005)));
  // pith is where the heart of the tree lies in the axes of the section. axis turns
  // them back to how the log lay when it was whole.
  const px0 = t.pith?.[0] ?? 0, py0 = t.pith?.[1] ?? 0, ca = cos(r.axis), sa = sin(r.axis), off = r.off;
  const board = !trunk && t.kind !== "edging";
  const tone = (board ? 0.80 : 0.92) + (board ? 0.32 : 0.14) * chance(t.seed, 4) + (board ? 0.06 * (chance(t.id, 2) - 0.5) : 0), ends = t.where === "pond" || t.where === "slip" ? 0.56 : trunk ? 0.68 : max(0.86, tone * 0.98);
  const put = (x, l, z, nx, nl, nz, e, what, k = tone, run = -1) => {
    const u = l - px0, w = z - py0, U = u * ca - w * sa, W = u * sa + w * ca;
    if (!place) return out.add(x, z, -l, nx, nz, -nl, from + off, U, W, e, what, tree, sb, k, run);
    const [c, s, cy, sy, px, py, pz] = place, m = l * c - z * s, h = l * s + z * c, nm = nl * c - nz * s, nh = nl * s + nz * c;
    const X = px + x * cy - m * sy, L = -pz + x * sy + m * cy;
    out.add(X, py + h, -L, nx * cy - nm * sy, nh, -(nx * sy + nm * cy), from + off + x - X, U, W, e, what, tree, sb, k, -1);
  };
  const normal = (i) => { const p = poly[i], q = poly[(i + 1) % n], d = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / d, (p[0] - q[0]) / d, d]; };
  // Bark is round, whatever the number of its edges.
  const between = (i, j) => { const a = normal(i), b = normal(j); if (poly[i][2] || poly[j][2] || a[0] * b[0] + a[1] * b[1] < 0.6) return a; const x = a[0] + b[0], y = a[1] + b[1], d = hypot(x, y); return [x / d, y / d]; };

  // The wood inside the bark, as the ends show it.
  flat.length = rim.length = round.length = 0;
  for (let i = 0; i < n; i++) {
    const p = poly[i], w = poly[(i + n - 1) % n], q = poly[(i + 1) % n], here = p[2] === BARK, last = w[2] === BARK, u = p[0] - px0, v = p[1] - py0, d = hypot(u, v) || 1;
    let x = p[0], y = p[1];
    if (here && last) {
      // A thin slab is all bark at its edges, so it goes no farther in than the sawn faces.
      let k = min(thick, 0.7 * d);
      for (let j = 0; j < n; j++) if (poly[j][2] !== BARK) { const m = normal(j), room = (poly[j][0] - x) * m[0] + (poly[j][1] - y) * m[1], way = -(u * m[0] + v * m[1]) / d; if (way > 1e-6) k = min(k, max(0, room - 0.0005) / way); }
      x -= (u / d) * k; y -= (v / d) * k;
    } else if (here || last) {
      const o = here ? w : q, e = hypot(o[0] - x, o[1] - y) || 1, a = (o[0] - x) / e, b = (o[1] - y) / e, m = u * a + v * b, c = d * d - (d - thick) ** 2, h = m * m - c, k = h > 0 && m < 0 ? min(0.45 * e, -m - Math.sqrt(h)) : 0.45 * e;
      x += a * k; y += b * k;
    }
    rim.push(new T.Vector2(x, y));
  }
  measure(long, t.kind === "log" || t.kind === "cant" ? 0.42 : 0.8);
  const span = x1 - x0, rows = marks.length;
  // One corner of the bark at the mark j. From there on the numbers are those of put.
  const corner = (g, j) => {
    const d = marks[j], phi = g.phi, bare = g.fixed ? 0 : bareAt(phi, d + off, long + off, sb), k = g.fixed || (cut > 0 && j === rows - 1) || (cut < 0 && j === 0) ? 0 : bulge(phi, d + off, long + off, sb, thick, bare);
    put(x0 + (span * d) / long, g.x + g.nx * k, g.y + g.ny * k, 0, g.nx, g.ny, bare, BARK, tone, from === 0 ? d : long - d);
  };
  for (let i = 0; i < n; i++) {
    const p = poly[i], j = (i + 1) % n, q = poly[j], m = normal(i), what = p[2] ?? SAWN, h = m[2] / 2;
    if (what !== BARK) {
      put(x0, p[0], p[1], 0, m[0], m[1], -h, what); put(x1, p[0], p[1], 0, m[0], m[1], -h, what); put(x1, q[0], q[1], 0, m[0], m[1], h, what);
      put(x0, p[0], p[1], 0, m[0], m[1], -h, what); put(x1, q[0], q[1], 0, m[0], m[1], h, what); put(x0, q[0], q[1], 0, m[0], m[1], h, what);
      continue;
    }
    const na = between(i, (i + n - 1) % n), nb = between(i, j), parts = m[2] > 0.045 ? 2 : 1, fa = poly[(i + n - 1) % n][2] !== BARK, fb = q[2] !== BARK;
    const at = (x, y, nx, ny, fixed, f) => { const u = x - px0, w = y - py0; return { x, y, nx, ny, fixed, phi: atan2(u * sa + w * ca, u * ca - w * sa), ix: rim[i].x + (rim[j].x - rim[i].x) * f + (f === 0.5 ? m[0] * 0.0028 : 0), iy: rim[i].y + (rim[j].y - rim[i].y) * f + (f === 0.5 ? m[1] * 0.0028 : 0) }; };
    const a = at(p[0], p[1], na[0], na[1], fa, 0), c = at(q[0], q[1], nb[0], nb[1], fb, 1);
    let mid = null;
    if (parts > 1 && !fa && !fb) { const x = na[0] + nb[0], y = na[1] + nb[1], d = hypot(x, y); mid = at((p[0] + q[0]) / 2 + m[0] * 0.003, (p[1] + q[1]) / 2 + m[1] * 0.003, x / d, y / d, false, 0.5); }
    for (const [g, k] of mid ? [[a, mid], [mid, c]] : [[a, c]]) {
      round.push(g, k, mid);
      if (g.fixed && k.fixed) { const e = rows - 1; corner(g, 0); corner(g, e); corner(k, e); corner(g, 0); corner(k, e); corner(k, 0); continue; }
      for (let j = 0; j + 1 < rows; j++) { corner(g, j); corner(g, j + 1); corner(k, j + 1); corner(g, j); corner(k, j + 1); corner(k, j); }
    }
  }
  // The ends. The bark goes round the wood as a rind.
  const faces = T.ShapeUtils.triangulateShape(rim, []);
  for (const [x, way] of [[x0, -1], [x1, 1]]) {
    for (const f of faces) for (const i of f) put(x, rim[i].x, rim[i].y, way, 0, 0, 0, END, ends);
    const d = way < 0 ? 0 : long, whole = cut !== way;
    const outer = (g) => { const bare = g.fixed || !whole ? 0 : bareAt(g.phi, d + off, long + off, sb), k = g.fixed || !whole ? 0 : bulge(g.phi, d + off, long + off, sb, thick, bare); put(x, g.x + g.nx * k, g.y + g.ny * k, way, 0, 0, max(0.1, 1 - bare), RIND, 0.9); };
    const inside = (g) => put(x, g.ix, g.iy, way, 0, 0, 0, RIND, 0.9);
    for (let i = 0; i < round.length; i += 3) { const a = round[i], b = round[i + 1], mid = round[i + 2]; outer(a); outer(b); inside(b); outer(a); inside(b); inside(a); if (mid === b) { const c = round[i + 4]; for (const g of [a, b, c]) put(x, g.ix, g.iy, way, 0, 0, 0, END, ends); } }
  }
  if (barky && t.kind !== "end") stubs(t, r, poly, put, x0, span, from, sb, px0, py0, ca, sa);
}
// Stubs of the limbs that reached the bark, where there is bark left.
function stubs(t, r, poly, put, x0, span, from, sb, px0, py0, ca, sa) {
  const { long } = t, R = r.radius, n = poly.length;
  for (const [more, phase] of FAMILIES) {
    const b = sb + more;
    for (let i = floor(phase + r.off / CELL) - 1; i < (long + r.off) / CELL + 1; i++) {
      const d = (i + 0.2 + 0.6 * pick1(i, b) - phase) * CELL + RISE * R - r.off, reach = 0.25 + pick3(i, b);
      if (reach < 1.02 || d < 0.3 || d > long - 0.3) continue;
      const w = pick2(i, b) * 2 * PI, u0 = cos(w), v0 = sin(w), u = u0 * ca + v0 * sa, v = v0 * ca - u0 * sa, size = (0.007 + 0.042 * R) * (0.6 + 0.6 * pick1(i, b)) * 1.1;
      for (let j = 0; j < n; j++) {
        if (poly[j][2] !== BARK) continue;
        const p = poly[j], q = poly[(j + 1) % n], a = p[0] - px0, c = p[1] - py0, e = q[0] - px0, f = q[1] - py0;
        // Only where all of it has bark round it.
        if (a * v - c * u > 0 && (e * v - f * u) < 0 && a * u + c * v > 0 && poly[(j + n - 1) % n][2] === BARK && q[2] === BARK) {
          const dx = e - a, dy = f - c, far = (a * dy - c * dx) / (u * dy - v * dx), high = far + 0.012 + 0.035 * pick2(i, b + 3), K = 7;
          const ring = (k, h, wide) => { const g = (k * 2 * PI) / K, y = cos(g) * wide, x = sin(g) * wide; return [d + x + (h - far) * RISE, px0 + u * h - v * y, py0 + v * h + u * y, sin(g), -v * cos(g), u * cos(g)]; };
          const send = (c, nx, nl, nz, e) => put(x0 + (span * c[0]) / long, c[1], c[2], nx, nl, nz, e, STUB, 1, from === 0 ? c[0] : long - c[0]);
          const top = [d + (high - far) * RISE, px0 + u * high, py0 + v * high];
          for (let k = 0; k < K; k++) {
            const lo = ring(k, far - 0.03, size * 1.35), lo2 = ring(k + 1, far - 0.03, size * 1.35), hi = ring(k, high + 0.006 * sin(k * 2.7 + b), size), hi2 = ring(k + 1, high + 0.006 * sin(((k + 1) % K) * 2.7 + b), size);
            for (const [c, z] of [[lo, 1.6], [lo2, 1.6], [hi2, 1], [lo, 1.6], [hi2, 1], [hi, 1]]) send(c, c[3], c[4], c[5], z);
            send(hi, 0, u, v, 1); send(hi2, 0, u, v, 1); send(top, 0, u, v, 0);
          }
          break;
        }
      }
    }
  }
}

export function buildTimber(kit) {
  const { group, uniforms } = kit, material = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...lit(uniforms), ...tide, lift: { value: 0 } }, vertexShader: vertex, fragmentShader: fragment });
  const root = new T.Group(), out = new Pieces(), known = new Map(), stacked = new Set(["pile", "slabs", "fuel"]);
  root.name = "timber";
  group.add(root);
  let round = 0, heapDirty = false;
  // What lies still in a pile is one mesh. It is made anew when something comes or goes.
  const heap = new T.Mesh(new T.BufferGeometry(), material);
  heap.name = "stacks";
  root.add(heap);
  const clear = (r) => { r.node.traverse((m) => m.geometry?.dispose()); r.node.clear(); r.whole = r.west = null; r.east.length = 0; };
  const unit = (t, r, poly, x0, x1, from, cut = 0) => { section(out, t, r, poly, x0, x1, from, cut); return new T.Mesh(out.geometry(), material); };
  // A new piece comes from the one of the same tree that lies nearest. It goes on with
  // the grain of that one: the same way up, and as far along the trunk.
  const inherit = (r, t) => {
    let best = null, least = 9;
    for (const o of known.values()) if (o !== r && o.seed === t.seed) { const d = hypot(o.at[0] - t.at[0], o.at[1] - t.at[1], o.at[2] - t.at[2]); if (d < least) { least = d; best = o; } }
    if (t.r) r.radius = t.r;
    if (!best) return;
    r.radius = best.radius;
    r.axis = best.axis - best.turn;
    if (Math.abs(best.long - t.long) > 0.01) r.off = best.off + t.at[0] - t.long / 2 - (best.at[0] - best.long / 2);
    else r.off = best.off;
  };
  // The logs of the pond lie as low as the tide. Those at the foot of the slip are on their way into the mill.
  const drop = (t) => (t.where === "pond" ? sea.drop * max(0, min(1, (t.at[1] - slip.pond.l[0]) / 1.5)) : 0);
  const pose = [0, 0, 0, 0, 0, 0, 0];
  const restack = (timbers) => {
    for (const t of timbers) {
      const r = known.get(t.id);
      if (!r?.stacked) continue;
      pose[0] = cos(t.turn); pose[1] = sin(t.turn); pose[2] = cos(yawOf(t)); pose[3] = sin(yawOf(t)); pose[4] = t.at[0]; pose[5] = t.at[2]; pose[6] = -t.at[1];
      section(out, t, r, t.poly, -t.long / 2, t.long / 2, t.long / 2, 0, pose);
    }
    heap.geometry.dispose();
    heap.visible = out.count > 0;
    heap.geometry = heap.visible ? out.geometry() : new T.BufferGeometry();
    heapDirty = false;
  };
  const up = new T.Vector3(), along = new T.Vector3();
  function place(r, t) {
    const { node } = r;
    node.position.set(t.at[0], t.at[2] + (r.drop = drop(t)), -t.at[1]);
    node.rotation.set(t.turn, yawOf(t), 0, "YXZ");
    const cut = t.split && t.split.done > 0.002 && t.split.polys.length ? t.split : null;
    if (!cut) {
      if (!r.whole) { if (r.west) clear(r); r.node.add((r.whole = unit(t, r, t.poly, 0, 1, 0))); }
      r.whole.position.x = -t.long / 2;
      r.whole.scale.x = t.long;
      return;
    }
    if (!r.west || r.polys !== cut.polys) {
      clear(r);
      r.polys = cut.polys;
      r.node.add((r.west = unit(t, r, t.poly, 0, 1, 0, 1)));
      let best = -1, main = 0;
      cut.polys.forEach((p, i) => { const m = unit(t, r, p, -1, 0, t.long, -1), a = middle(p); r.east.push(m); r.node.add(m); m.userData.mid = a; if (a[2] > best) { best = a[2]; main = i; } });
      r.main = main;
    }
    const done = Math.min(cut.done, t.long), rest = t.long - done, c = cos(t.turn), s = sin(t.turn);
    r.west.visible = rest > 0.001;
    r.west.position.x = -t.long / 2;
    r.west.scale.x = max(0.001, rest) + 0.004; // no light through the seam
    // What is sawn off leans away from the saw, more the farther it has come.
    up.set(0, c, -s);
    const base = r.east[r.main].userData.mid;
    r.east.forEach((m, i) => {
      const mid = m.userData.mid, off = (mid[0] - base[0]) * c - (mid[1] - base[1]) * s, way = i === r.main ? 0 : Math.sign(off); // the kerf is in the sections
      const lean = way ? Math.min(0.02, (0.035 * Math.min(1, done / 3)) / done) * way : 0;
      m.quaternion.setFromAxisAngle(up, lean);
      along.set(done, 0, 0).applyQuaternion(m.quaternion);
      m.position.set(t.long / 2 - done, 0, 0).add(along);
      m.scale.x = done;
    });
  }
  return {
    grabs: [], places: {}, near: true,
    detail(on) { this.near = on; return false; },
    show(mill, time, dt) {
      round++;
      for (const t of mill.timbers) {
        let r = known.get(t.id);
        if (!r) { r = { node: new T.Group(), rev: t.rev, whole: null, west: null, east: [], polys: null, main: 0, seen: 0, still: 0, stacked: false, at: [NaN, 0, 0], turn: 0, yaw: 0, where: t.where, drop: 0, seed: t.seed, long: t.long, radius: 0.45, axis: 0, off: 0 }; inherit(r, t); known.set(t.id, r); root.add(r.node); }
        r.seen = round;
        const yaw = yawOf(t), moved = r.at[0] !== t.at[0] || r.at[1] !== t.at[1] || r.at[2] !== t.at[2] || r.turn !== t.turn || r.yaw !== yaw || Math.abs(r.drop - drop(t)) > 1e-3, other = r.rev !== t.rev;
        if (other) { // laid level, or cut to length
          if (t.turn === 0) r.axis -= r.turn;
          if (Math.abs(r.long - t.long) > 0.01) r.off += t.at[0] - t.long / 2 - (r.at[0] - r.long / 2);
        }
        r.long = t.long;
        if (moved) { r.at[0] = t.at[0]; r.at[1] = t.at[1]; r.at[2] = t.at[2]; r.turn = t.turn; r.yaw = yaw; }
        if (other) { r.rev = t.rev; if (!r.stacked) clear(r); }
        r.still = moved || other ? 0 : r.still + dt;
        if (r.stacked) {
          if (!moved && !other && stacked.has(t.where)) continue;
          r.stacked = false;
          r.node.visible = heapDirty = true;
        } else if (stacked.has(t.where) && r.still > 0.4 && !t.split) {
          // It shows by itself until the pile is made anew.
          r.stacked = heapDirty = true;
        }
        if (moved || other || t.split || r.west || !r.whole) place(r, t);
      }
      for (const [id, r] of known) if (r.seen !== round) { if (r.stacked) heapDirty = true; clear(r); root.remove(r.node); known.delete(id); }
      if (heapDirty) {
        restack(mill.timbers);
        for (const r of known.values()) if (r.stacked && r.node.visible) { r.node.visible = false; clear(r); }
      }
    },
  };
}
// Middle and area of a section.
function middle(p) {
  let x = 0, y = 0, a = 0;
  for (let i = 0; i < p.length; i++) { const [b, c] = p[i], [d, e] = p[(i + 1) % p.length], k = b * e - d * c; a += k; x += (b + d) * k; y += (c + e) * k; }
  return Math.abs(a) < 1e-9 ? [p[0][0], p[0][1], 0] : [x / (3 * a), y / (3 * a), Math.abs(a / 2)];
}
