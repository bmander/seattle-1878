import * as T from "three";
import { dial, needle } from "../machinery/drawings.js";
import { DECK, boiler as B } from "./millPlan.js";
import { millMaterial } from "./millPaint.js";
import { about, arms, band, bench, both, fitter, flange, globe, handWheel, oilCup, order, staves, three } from "./millParts.js";
import { noise } from "../smoke.js";
import { arched, bar, disc, rect } from "../machinery/workshop.js";
// The boiler of the mill in its brickwork, under the lean-to, with everything one needs
// to fire it. The front looks east. A tubular boiler set in brick, fired with slabs.
const { PI, cos, sin, min, max, abs, sqrt, hypot, asin } = Math;
const { shell, setting, door, front, chimney } = B, l0 = shell.l, zc = shell.z, R = shell.r + 0.06; // R with the lagging on
const [S0, S1] = setting.s, [L0, L1] = setting.l, TOP = setting.z[1];
const HOLE = { l: about(l0, door.w / 2 + 0.06), z: [door.z - door.h / 2 - 0.06, door.z + door.h / 2 + 0.05] };
// The furnace behind it: from the bridge wall to the front wall, under the belly of the drum.
const FIRE = { s: [48.72, S1 - 0.2], half: 0.56, grate: HOLE.z[0] + 0.02, dead: 49.87 };
const flap = [front + 0.075, l0 - door.w / 2 - 0.055]; // the hinge of the fire door
const cord = [front + 0.42, l0 + 1.12, 0.34]; // the grip of the whistle cord
const PIECES = 120, EACH = 7.5; // slabs of the pile that are drawn, and what one weighs
const BARE = [47.98, S1 - 0.02]; // where the plates of the drum show, for the man-hole and the valve
const dice = (i, k = 0) => abs(sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1;
const random = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;

// What make draws around the origin, set down at a point and turned: yaw about the
// vertical, pitch lifts its east end, roll turns it about its own length.
function placed(sh, at, { yaw = 0, pitch = 0, roll = 0 }, make) {
  const from = sh.count, m = new T.Matrix4().compose(three(at), new T.Quaternion().setFromEuler(new T.Euler(roll, yaw, pitch, "YZX")), new T.Vector3(1, 1, 1)), v = new T.Vector3(), home = three(sh.at);
  make(sh);
  for (let i = from; i < sh.count; i++) {
    v.fromArray(sh.pos, i * 3).add(home).applyMatrix4(m).sub(home).toArray(sh.pos, i * 3);
    v.fromArray(sh.normal, i * 4).transformDirection(m).multiplyScalar(32767);
    sh.normal.set([v.x, v.y, v.z], i * 4);
  }
  return sh;
}
// A ring of points moved in by d all round. It has to run against the clock.
const shrink = (ring, d) => ring.map((p, i) => {
  const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], d0 = hypot(p[0] - a[0], p[1] - a[1]) || 1, d1 = hypot(b[0] - p[0], b[1] - p[1]) || 1;
  const n0 = [(p[1] - a[1]) / d0, (a[0] - p[0]) / d0], n1 = [(b[1] - p[1]) / d1, (p[0] - b[0]) / d1], k = d / max(0.4, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
  return [p[0] - (n0[0] + n1[0]) * k, p[1] - (n0[1] + n1[1]) * k];
});

const within = (ring, d) => (typeof ring === "function" ? ring(d) : d ? shrink(ring, d) : ring);
// A raised moulding along a ring on a face that looks along s, without a back. The ring may
// be a drawing that knows itself how it looks d further in.
function bead(sh, paint, s, ring, wide, high, soft = 0.3) {
  const rows = [[0, 0], [wide * soft, high], [wide * (1 - soft), high], [wide, 0]].map(([d, h]) => [within(ring, d), s + h]), n = rows[0][0].length;
  for (let k = 1; k < 4; k++) rows[0][0].forEach((_, i) => { const j = (i + 1) % n, [a, x] = rows[k - 1], [b, y] = rows[k]; sh.face(paint, [x, ...a[i]], [x, ...a[j]], [y, ...b[j]], [y, ...b[i]]); });
  return sh;
}
// And a field that stands out from it with sloping edges.
function boss(sh, paint, s, ring, high, slope = 0.012) {
  const low = within(ring, 0), top = within(ring, slope), mid = top.reduce((m, p) => [m[0] + p[0] / top.length, m[1] + p[1] / top.length], [0, 0]);
  low.forEach((_, i) => { const j = (i + 1) % low.length; sh.face(paint, [s, ...low[i]], [s, ...low[j]], [s + high, ...top[j]], [s + high, ...top[i]]).face(paint, [s + high, ...top[i]], [s + high, ...top[j]], [s + high, ...mid]); });
  return sh;
}

// Joints of old brickwork are not straight any more.
const sunk = (a, up) => (0.012 * sin(a * 1.9 + 0.7) + 0.007 * sin(a * 4.3)) * sin(PI * min(1, max(0, up)));
// Damp brings salt out of the lower courses in blooms, smoke blackens the upper ones.
const bloom = (a, up) => sin(a * 2.3 + 1.1) * sin(a * 0.9 + up * 5) + 0.6 * sin(a * 7.1 + up * 13) + 0.9 - up * 4.2;
const smoky = (a, up) => up * 3.4 - 3.3 + 0.35 * sin(a * 3.7) + 0.25 * sin(a * 9.1 + up * 11);
// Bricks on a wall across one axis, laid as stretchers with a row of headers now and
// then. keep says which of them are there. crack is where the wall has parted, in steps.
function bricks(sh, wall, [a0, a1], [z0, z1], keep = () => true, { crack = null, plain = false } = {}) {
  const long = 0.212, high = 0.07, gap = 0.012, rows = max(1, Math.floor((z1 - z0) / (high + gap) + 0.3)), tall = z1 - z0;
  let was = null;
  for (let j = 0; j < rows; j++) {
    const header = j % 6 === 5, w = header ? long / 2 - 0.004 : long, z = z0 + 0.006 + j * (tall / rows), top = min(z1, z + min(high, tall / rows - gap));
    for (let a = a0 - (j % 2 ? w / 2 : 0); a < a1 - 0.02; a += w + gap) {
      const from = max(a0 + 0.004, a), to = min(a1 - 0.004, a + w), mid = (from + to) / 2;
      if (to - from < 0.03 || !keep(mid, z + high / 2, from, to)) continue;
      const q = abs(sin(a * 127.1 + z * 311.7) * 43758.5) % 1, r = abs(sin(a * 269.5 + z * 183.3) * 24634.6) % 1, up = (y) => (y - z0) / tall;
      // Most are red, some were burnt dark, a few are pale and soft. Those crumble.
      const shade = q > 0.94 ? 1.35 : q < 0.1 ? 0.42 : 0.66 + 0.55 * q, chip = r > 0.86 ? (0.01 + 0.02 * ((r - 0.86) / 0.14)) * (header ? 0.6 : 1) : 0;
      const out = r < 0.03 ? 0.0015 : 0.004 + 0.008 * ((q * 7.3) % 1);
      const look = (x, y) => (plain ? ["brick", shade] : bloom(x, up(y)) > 0.95 ? ["mortar", 0.72] : smoky(x, up(y)) > 0.1 ? ["soot", 1.6] : ["brick", shade]);
      wall(sh, from, to, z, top, out, look, chip, Math.floor(q * 40) % 4, plain ? () => 0 : (x, y) => sunk(x, up(y)));
      if (crack && a > a0 && abs(a - gap / 2 - crack(z)) <= (w + gap) / 2) {
        // Open joints, up and along to the one in the course below.
        const drop = (x, y) => sunk(x, up(y)), open = (x0, x1, y0, y1) => wall(sh, x0, x1, y0, y1, 0.001, null, 0, 0, drop);
        sh.shade = 0.7;
        open(a - gap + 0.002, a - 0.002, z - gap, top + gap * 0.4);
        if (was !== null) open(min(was, a - gap) + 0.002, max(was, a) - 0.002, z - gap * 0.85, z - gap * 0.15);
        was = a - gap;
      }
    }
  }
  sh.shade = 1;
}
// A brick with its five faces that show, on a wall at x along axis. chip knocks off a corner.
// The edge that nobody looks at, above or below the eye, is left out.
const laid = (axis, x, way) => (sh, a0, a1, z0, z1, d, look, chip = 0, which = 0, drop = () => 0) => {
  const e = 0.004, p = (a, z, out) => (axis === "s" ? [x + way * out, a, z + drop(a, z)] : [a, x + way * out, z + drop(a, z)]), q = [[a0, z0], [a1, z0], [a1, z1], [a0, z1]], c = [[a0 + e, z0 + e], [a1 - e, z0 + e], [a1 - e, z1 - e], [a0 + e, z1 - e]];
  if (!look) return sh.face("soot", ...q.map(([a, z]) => p(a, z, d)));
  if (chip) { c[which][0] += (which === 0 || which === 3 ? 1 : -1) * chip * 1.4; c[which][1] += (which < 2 ? 1 : -1) * chip * 0.8; }
  const n = axis === "s" ? [way, 0, 0] : [0, way, 0], spot = (k) => { const [paint, shade] = look(...c[k]); sh.shade = shade; sh.vertex(p(...c[k], d), n, paint); };
  for (const k of [0, 1, 2, 0, 2, 3]) spot(k);
  for (let i = 0; i < 4; i++) { if (i === (z0 > -0.2 ? 2 : 0)) continue; const j = (i + 1) % 4, [paint, shade] = look(...c[i]); sh.shade = shade * 0.9; sh.face(paint, p(...q[i], -0.002), p(...q[j], -0.002), p(...c[j], d), p(...c[i], d)); }
};

// A slab as it comes from the saw, around the origin along s: flat where it was sawn, round
// where the bark is, thinner to one end and a little wavy. An edging is square.
function slab(sh, i, long, w, t, { bark = true, paints = ["bark", "split"], n = 6, steps = 2 } = {}) {
  const rows = Array.from({ length: steps + 1 }, (_, k) => {
    const x = k / steps, s = (x - 0.5) * long, thin = 1 - 0.35 * dice(i, 31) * x, dy = 0.012 * sin(i * 3 + x * 5), dz = bark ? 0.006 * sin(i * 7 + x * 6) : 0;
    const ring = bark ? Array.from({ length: n + 1 }, (_, j) => { const a = (j * PI) / n, r = 1 + 0.11 * sin(i * 5 + j * 2.3 + k * 1.7); return [w * thin * r * cos(a), t * thin * r * sin(a)]; }) : [[w * 0.6, 0], [w * 0.6, t], [-w * 0.6, t], [-w * 0.6, 0]];
    // The ends were never cut square.
    return ring.map(([l, z], j) => [s + (k === 0 || k === steps ? 0.012 * sin(i) * (l / w) + 0.004 * sin(i + j * 1.9) : 0), l + dy, z + dz]);
  });
  const was = sh.shade;
  for (let k = 0; k < steps; k++) {
    const A = rows[k], Z = rows[k + 1];
    if (bark) sh.surface(paints[0], [A, Z]); else for (let j = 0; j < 3; j++) sh.face(paints[1], A[j], Z[j], Z[j + 1], A[j + 1]);
    sh.face(paints[1], A.at(-1), Z.at(-1), Z[0], A[0]);
  }
  sh.shade = was * 1.15;
  // Fans from the middle of the sawn side, so that the ends stay flat.
  for (const q of [rows[0], rows.at(-1)]) { const mid = q[0].map((x, k) => (x + q.at(-1)[k]) / 2); for (let j = 1; j < q.length; j++) sh.face(paints[1], mid, q[j - 1], q[j]); }
  sh.shade = was;
  return sh;
}

// The fire. The shop tells the shader by its open what a thing is and by its shade how hot:
// 1 embers under their ash, 2 burning wood, 3 brick, 4 the soot on the drum, 5 iron bars.
function fireMaterial() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { power: { value: 0 }, time: { value: 0 } },
    vertexShader: `attribute vec4 look;varying vec3 p,n;varying vec2 kind;
void main(){p=position;n=normal;kind=vec2(floor(look.y/31.+.5),look.w/127.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float power,time;varying vec3 p,n;varying vec2 kind;
${noise}
// What glows red, then orange, then nearly white.
vec3 heat(float t){t=max(t,0.);return vec3(1.75*pow(t,1.8),.6*t*t*t,.11*pow(t,5.));}
// Coals, or the scales of char: how far from the crack between two of them, and which one it is.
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
 float above=max(0.,p.y-(${FIRE.grate.toFixed(3)}));
 if(k<1.5){
  // Coals lie side by side, each as hot as it happens to be, with grey ash on the cooler
  // ones, and draughts run over them.
  vec2 warp=vec2(noise(p.xz*17.),noise(p.zx*17.+5.)),big=cells(p.xz*vec2(20.,23.)+1.5*warp+.35*noise(p.xz*60.)),small=cells(p.xz*52.+p.y*9.);
  float draught=noise(p.xz*8.+vec2(-time*.4,time*.2)),gap=1.-smoothstep(.02,.1+.13*draught,big.x),crust=smoothstep(.3,.75,big.y*.45+noise(p.xz*75.)*.6)*(1.-gap);
  float t=h*(.6+.38*big.y+gap*(.4*draught-.12)+.16*(noise(p.xz*120.)-.5)+.1*(1.-smoothstep(0.,.2,small.x))-.34*crust+.62*(noise(p.xz*5.5+vec2(time*.5,-time*.3))-.5))*(.93+.07*sin(time*7.+big.y*40.));
  col=heat(t*power)+vec3(.3,.16,.095)*crust*h*h*(.4+.6*noise(p.xz*170.))*power*flick*(.3+.7*max(0.,m.y));
 }else if(k<2.5){
  // Char breaks into scales across the grain, and it glows in between and from below.
  vec3 o=mat3(2.,-1.,2.,2.,2.,-1.,-1.,2.,2.)/3.*p;
  vec2 c=cells(o.xy*vec2(31.,27.)),d=cells(o.yz*61.+7.);
  float low=.5-.5*m.y,run=smoothstep(.25,.8,noise(o.xz*9.+time*.3)*.7+noise(o.xy*23.-time*.25)*.3+.25*low),line=(1.-smoothstep(.0,.05+.12*run,c.x))+.3*(1.-smoothstep(0.,.1,d.x));
  float t=h*(.12+.66*line*run+.55*low*low+.34*run*c.y);
  col=heat(t*power)+vec3(.085,.036,.018)*(.3+.7*c.y)*(.55+.45*m.y)*power*flick;
 }else{
  // Everything around is lit by it.
  float light=power*flick*(k<3.5?1.05*exp(-above*1.5):k<4.5?.75:.5);
  vec3 paint=vec3(.05,.04,.036)*(.6+.8*noise(p.xz*9.+p.y*6.));
  if(k<3.5){
   vec2 q=abs(m.x)>.5?p.zy:abs(m.y)>.5?p.xz:p.xy;
   q/=vec2(.23,.077);q.x+=.5*mod(floor(q.y),2.);
   vec2 f=abs(fract(q)-.5);
   float joint=smoothstep(.44,.49,max(f.x*1.02,f.y*.96));
   paint=mix(vec3(.34,.2,.12)*(.65+.7*hash(floor(q))),vec3(.06,.04,.03),joint)*(.7+.6*noise(q*3.));
   // The lower courses are glazed, and they glow.
   col=heat(power*h*(.62-above*.9)*(.75+.5*noise(q*1.7+time*.05)));
  }else col=heat(power*h*(k>4.5?.42+.25*noise(p.xz*vec2(3.,30.)):0.));
  col+=paint*light*h*vec3(1.55,.62,.2)*(k>3.5&&k<4.5?.35+.65*max(0.,-m.y):1.);
 }
 gl_FragColor=vec4(pow(1.-exp(-col*1.25),vec3(1./2.2)),1.);
}`,
  });
}
// Flames: tongues that lean back to the bridge wall, where the draught takes them.
function flames(count, spot) {
  const pos = [], uv = [], seed = [], n = 9;
  for (let i = 0; i < count; i++) {
    const { at: [s, l, z], wide, high, yaw } = spot(i);
    for (let k = 0; k < n; k++) for (const [x, y] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      const v = (k + y) / n, u = (x - 0.5) * wide;
      pos.push(s - u * sin(yaw) - high * 0.55 * v * v, z + high * v, -(l + u * cos(yaw)));
      uv.push(x, v);
      seed.push(i * 1.7 + 0.3);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geometry.setAttribute("seed", new T.Float32BufferAttribute(seed, 1));
  geometry.computeBoundingSphere();
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    uniforms: { power: { value: 0 }, time: { value: 0 } },
    vertexShader: `attribute float seed;uniform float time;varying vec2 st;varying float k;
void main(){st=uv;k=seed;vec3 p=position;float y=uv.y*uv.y;p.z+=y*(.05*sin(time*5.3+seed*3.)+.03*sin(time*11.7+seed+uv.y*5.));p.x+=y*.04*sin(time*7.1+seed*2.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: `uniform float power,time;varying vec2 st;varying float k;
${noise}
void main(){
 float w=noise(vec2(st.x*3.+k*7.,st.y*2.6-time*(2.3+.5*sin(k))))*.65+noise(vec2(st.x*7.-k*3.,st.y*6.-time*5.))*.35;
 float x=abs(2.*st.x-1.+(noise(vec2(k*5.,st.y*2.-time*2.))-.5)*st.y*1.1);
 float breath=.62+.38*sin(time*(1.3+.4*sin(k*9.))+k*4.);
 float body=(1.-x)*smoothstep(0.,.14,st.y)*1.5-st.y/breath*(.45+1.05*w);
 float a=smoothstep(0.,.5,body)*power;
 vec3 col=mix(vec3(.85,.16,.015),vec3(1.,.62,.17),smoothstep(.25,1.,body));
 gl_FragColor=vec4(pow(col*a,vec3(1./2.2))*smoothstep(0.,.1,a),0.);
}`,
  }));
  return mesh;
}

// A flange that sits on the round of the drum: a collar from r0 to r1 about s, with rivets.
function saddle(sh, paint, s, r, r0, r1, thick, count = 0, size = 0.011, tall = 1) {
  const spot = (q, a, up) => { const l = q * sin(a); return [s + q * tall * cos(a), l0 + l, zc + sqrt((r + up) ** 2 - l * l)]; }, n = 36, turn = (q, up) => Array.from({ length: n + 1 }, (_, j) => spot(q, ((j % n) * 2 * PI) / n, up));
  sh.surface(paint, [turn(r0, thick), turn(r1 - 0.004, thick)]).surface(paint, [turn(r1 - 0.004, thick), turn(r1, thick - 0.004)]).surface(paint, [turn(r1, thick - 0.004), turn(r1, -0.004)]).surface(paint, [turn(r0, -0.004), turn(r0, thick)]);
  for (let i = 0; i < count; i++) { const p = spot((r0 + r1) / 2, ((i + 0.5) * 2 * PI) / count, thick), w = (p[1] - l0) / r; sh.studs(paint, [p], [0, w, sqrt(1 - w * w)], size, 0.7); }
  return sh;
}
// A rosette, cast with the plate: a button among its petals.
function rosette(sh, paint, [s, l, z], r) {
  sh.turned(paint, [s - 0.001, l, z], [s + 0.016, l, z], [[0, r * 0.34], [0.4, r * 0.32], [0.7, r * 0.24], [1, r * 0.06], [1, 0]], 14);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4, u = [cos(a), sin(a)], p = (x, y, h) => [s + h, l + u[0] * x - u[1] * y, z + u[1] * x + u[0] * y], mid = [p(r * 0.3, 0, 0.007), p(r * 0.68, 0, 0.012), p(r, 0, 0.001)];
    for (const w of both) { const q = [p(r * 0.3, w * r * 0.05, 0), p(r * 0.7, w * r * 0.23, 0.001)]; sh.face(paint, mid[0], q[0], q[1], mid[1]).face(paint, mid[1], q[1], mid[2]); }
  }
  return sh;
}
// A nut on its washer, with the end of the bolt, on a face that looks along out.
function nut(sh, at, out, r = 0.02, paint = "worn") {
  const p = (x) => at.map((v, i) => v + out[i] * x);
  return sh.turned("cast", p(0), p(r * 0.28), [[0, r * 1.75], [1, r * 1.7], [1, 0]], 12).turned(paint, p(r * 0.28), p(r * 1.15), [[0, r], [0.8, r], [1, r * 0.82], [1, 0]], 6).rod(paint, p(r), p(r * 1.75), r * 0.5, r * 0.44, 7, 3);
}

export function* boilerHouse(kit) {
  const f = fitter(kit), { grab, put, later, place } = f, burning = [];
  yield;
  // --- From afar: brickwork round the furnace, the back of the drum, dome and flue. ---
  let b = bench([0, 0, 0], 4);
  b.shade = 0.75;
  const [back, inner] = FIRE.s, W = [l0 - FIRE.half, l0 + FIRE.half], pit = about(l0, 0.38), pitTop = DECK + 0.43;
  b.box("brick", [S0, back], [L0, L1], [DECK, TOP]);
  b.box("brick", [back, S1], [L0, W[0]], [DECK, TOP]).box("brick", [back, S1], [W[1], L1], [DECK, TOP]);
  b.box("brick", [back, S1], W, [-0.27, TOP]).box("brick", [back, S1], W, [DECK, DECK + 0.08]);
  // The front wall with the mouth of the furnace, and of the ash pit below.
  b.box("brick", [inner, S1], [W[0], HOLE.l[0]], [DECK, -0.27]).box("brick", [inner, S1], [HOLE.l[1], W[1]], [DECK, -0.27]);
  b.box("brick", [inner, S1], HOLE.l, [HOLE.z[1], -0.27]).box("brick", [inner, S1], HOLE.l, [pitTop, HOLE.z[0]]);
  b.shade = 1;
  // The drum lies in felt and canvas behind, and shows its plates before.
  const half = Math.acos((TOP - 0.03 - zc) / R), bare = shell.r, hull = (r, s, crease = 0, n = 26) => Array.from({ length: n + 1 }, (_, i) => { const a = PI / 2 + half * 1.06 * (1 - (2 * i) / n), q = r + crease * (sin(a * 9 + s * 5) + 0.7 * sin(a * 17 - s * 11)); return [s, l0 + q * cos(a), zc + q * sin(a)]; });
  const cloth = [S0 + 0.35, 45.86, 46.85, BARE[0]];
  for (let k = 1; k < cloth.length; k++) {
    b.shade = 0.5 + 0.07 * ((k * 2) % 3);
    const at = (x) => cloth[k - 1] - (k > 1 ? 0.03 : 0) + (cloth[k] - cloth[k - 1]) * x, r = R - 0.004 * k;
    b.surface("duck", Array.from({ length: 9 }, (_, j) => hull(r - (j === 0 || j === 8 ? 0.004 : 0), at(j / 8), 0.0022)));
  }
  b.shade = 0.7;
  for (const [s, a, c] of [[cloth[0], bare - 0.05, R - 0.006], [cloth[3], bare, R - 0.014]]) b.surface("dust", [hull(a, s), hull(c, s)]);
  b.shade = 0.9;
  b.shade = 0.5; b.surface("rust", [hull(bare, BARE[0] - 0.02), hull(bare, 48.86)]); b.shade = 1.1; b.surface("iron", [hull(bare + 0.008, 48.78), hull(bare + 0.008, BARE[1])]).surface("iron", [hull(bare - 0.01, 48.78), hull(bare + 0.008, 48.78)]);
  b.shade = 1;
  const top = zc + R, crown = zc + bare, ds = B.dome.s, dz = B.dome.z;
  b.turned("jacket", [ds, l0, top - 0.05], [ds, l0, dz], [[0, 0.3], [0.12, 0.29], [0.62, 0.285], [0.72, 0.275], [0.84, 0.22], [0.93, 0.13], [1, 0]], 36);
  for (const t of [0.17, 0.62]) b.turned("brass", [ds, l0, top - 0.05 + (dz - top + 0.05) * t - 0.012], [ds, l0, top - 0.05 + (dz - top + 0.05) * t + 0.012], [[0, 0.289], [0.2, 0.297], [0.8, 0.297], [1, 0.289]], 36);
  yield;
  // The flue goes west into the chimney.
  const cs = chimney.s + 0.9, fl = [chimney.l, zc + 0.02];
  b.shade = 1.25;
  b.turned("iron", [S0 + 0.02, l0, fl[1]], [cs - 0.02, chimney.l, fl[1]], [[0, 0.46], [0.02, 0.4], [0.98, 0.4], [1, 0.46]], 36);
  b.shade = 1;
  for (const s of [S0 - 0.02, cs + 0.03]) b.cut("cast", "s", about(s, 0.02), disc(...fl, 0.5, 36), { bevel: 0.005 });
  yield;
  // The iron front: a casting that rises over the drum. edge(d) is its outline, d further in.
  const high = TOP + 0.02, Ra = R + 0.09, edge = (d, n = 24) => {
    const r = Ra - d, y = high - d, a = asin((y - zc) / r), x = 1.36 - d;
    return [[l0 - x, DECK + 0.01 + d], [l0 + x, DECK + 0.01 + d], [l0 + x, y], ...Array.from({ length: n + 1 }, (_, i) => { const w = a + ((PI - 2 * a) * i) / n; return [l0 + r * cos(w), zc + r * sin(w)]; }), [l0 - x, y]];
  };
  const ashes = both.map((w) => rect(...about(l0 + w * 0.2, 0.15), DECK + 0.16, DECK + 0.4)), mouth = rect(...HOLE.l, ...HOLE.z);
  const F0 = front - 0.005, F1 = front + 0.03;
  b.cut("cast", "s", [F0, F1], edge(0), { holes: [mouth, ...ashes], bevel: 0.008 });
  put(b, "boiler");

  yield;
  // --- The front in detail: cast in three pieces with raised mouldings, bolted together. ---
  later("boilerFront", () => {
    const c = bench([0, 0, 0], 4), E = [1, 0, 0], at = (x) => l0 + x, span = (x, y) => order(l0 + x, l0 + y), strip = (x, z, d = 0.02, e = 0.006, paint = "cast") => c.block(paint, [F1 - 0.001, F1 + d], x, z, e);
    // Round the edge a fillet and a bead.
    bead(c, "cast", F1, edge(0.003), 0.05, 0.022, 0.16); bead(c, "cast", F1, edge(0.066), 0.014, 0.011);
    // A raised panel: an ogee frame and a field within.
    const panel = (ring) => { bead(c, "cast", F1, ring, 0.024, 0.016); bead(c, "cast", F1, (d) => within(ring, 0.024 + d), 0.014, 0.007); boss(c, "cast", F1, (d) => within(ring, 0.05 + d), 0.011); };
    // With its corners cut in, as the pattern makers liked them.
    const notched = ([a0, a1], [z0, z1], q = 0.045) => (d) => { const h = (x, y, from) => Array.from({ length: 6 }, (_, i) => { const e = asin(d / (q + d)), w = from - e - (i * (PI / 2 - 2 * e)) / 5; return [x + (q + d) * cos(w), y + (q + d) * sin(w)]; }); return [...h(a1, z0, PI), ...h(a1, z1, 1.5 * PI), ...h(a0, z1, 0), ...h(a0, z0, PI / 2)]; };
    const sill = -0.44, base = DECK + 0.11;
    for (const w of both) {
      const wing = span(w * 0.715, w * 1.095);
      panel(notched(wing, [-1.23, -0.645])); panel(rect(...wing, base + 0.05, -1.265)); panel(notched(wing, [sill + 0.05, high - 0.12]));
      rosette(c, "cast", [F1, at(w * 0.905), (base + 0.05 - 1.265) / 2], 0.105);
      for (const z of [-0.94, (sill + 0.05 + high - 0.12) / 2]) c.cut("cast", "s", [F1 + 0.008, F1 + 0.017], Array.from({ length: 16 }, (_, i) => { const a = (i * PI) / 8, q = i % 2 ? 0.45 : i % 4 ? 0.7 : 1; return [at(w * 0.905) + 0.055 * q * sin(a), z + 0.13 * q * cos(a)]; }).reverse(), { bevel: 0.004 });
      // A pilaster at the outer edge, with plinth, reeds and capital.
      const l = at(w * 1.215);
      strip(about(l, 0.08), [base, high - 0.1], 0.022, 0.006);
      for (const d of [-0.045, -0.015, 0.015, 0.045]) c.rod("cast", [F1 + 0.02, l + d, base + 0.2], [F1 + 0.02, l + d, high - 0.29], 0.0125, 0.0125, 8);
      for (const [z0, z1, d, x] of [[base, base + 0.13, 0.05, 0.095], [base + 0.13, base + 0.155, 0.04, 0.088], [high - 0.25, high - 0.235, 0.034, 0.086], [high - 0.2, high - 0.17, 0.042, 0.092], [high - 0.17, high - 0.1, 0.054, 0.1]]) strip(about(l, x), [z0, z1], d, 0.007);
      rosette(c, "cast", [F1 + 0.05, l, base + 0.066], 0.045);
      // The cornice over each wing.
      strip(span(w * 0.8, w * 1.33), [high - 0.1, high - 0.07], 0.06, 0.01);
      // Here the wing is bolted to the middle piece.
      const x = at(w * 0.655);
      strip(about(x - 0.021, 0.018), [base, high - 0.2], 0.013, 0.004); strip(about(x + 0.021, 0.018), [base, high - 0.2], 0.013, 0.004);
      for (const z of [base + 0.1, -1.3, -0.97, -0.68, -0.3, 0.02]) for (const d of both) c.block("worn", [F1 + 0.012, F1 + 0.024], about(x + d * 0.021, 0.011), about(z, 0.011), 0.003);
      // And here to the brickwork: long bolts with square heads.
      for (const z of [base + 0.32, -0.95, -0.35, high - 0.33]) { const p = at(w * 1.322); c.block("worn", [F1 + 0.018, F1 + 0.036], about(p, 0.014), about(z, 0.014), 0.004); }
    }
    // The foot, and a frieze between the fire door and the doors before the tubes.
    strip(span(-1.345, 1.345), [DECK + 0.012, base], 0.034, 0.012); strip(span(-1.33, 1.33), [base, base + 0.018], 0.024, 0.008);
    strip(span(-1.11, 1.11), [sill, sill + 0.026], 0.042, 0.01); strip(span(-1.11, 1.11), [sill - 0.02, sill], 0.026, 0.006); strip(span(-1.11, 1.11), [-0.612, -0.594], 0.02, 0.006);
    for (let x = -1.08; x < 1.09; x += 0.054) if (abs(x) > 0.23) c.box("cast", [F1, F1 + 0.017], about(at(x), 0.0145), [sill - 0.047, sill - 0.018]);
    // Two doors before the tubes, hung like the wings of a cupboard in a round arch.
    const tz = [-0.4, 0.4], tw = 0.53, mid = tz[1] - tw * 0.985, round = arched(l0 - tw, l0 + tw, ...tz, tw * 0.985, 24);
    bead(c, "cast", F1, shrink(round, -0.052), 0.05, 0.03, 0.18); bead(c, "cast", F1, shrink(round, -0.068), 0.016, 0.014);
    for (const w of both) {
      // One leaf, d further in on all sides.
      const leaf = (d) => { const q = tw - d, x = 0.004 + d, p = [[x, tz[0] + d], [q, tz[0] + d], ...Array.from({ length: 12 }, (_, i) => { const a = (Math.acos(x / q) * i) / 11; return [q * cos(a), mid + q * sin(a)]; })].map(([y, z]) => [l0 + w * y, z]); return w > 0 ? p : p.reverse(); };
      c.shade = 1.2;
      c.cut("cast", "s", [F1, F1 + 0.02], leaf(0), { bevel: 0.004 });
      bead(c, "cast", F1 + 0.02, (d) => leaf(0.006 + d), 0.026, 0.009);
      bead(c, "cast", F1 + 0.02, (d) => leaf(0.075 + d), 0.014, 0.008); boss(c, "cast", F1 + 0.02, (d) => leaf(0.105 + d), 0.007);
      c.shade = 1;
      // Strap hinges that end in a spear, each with its knuckles on the pin.
      for (const z of [-0.24, 0.12]) {
        const pin = [F1 + 0.036, l0 + w * (tw + 0.032)], x = (d) => l0 + w * d;
        c.cut("iron", "s", [F1 + 0.026, F1 + 0.039], [[x(0.1), z], [x(0.135), z - 0.026], [x(0.165), z - 0.01], [x(tw - 0.03), z - 0.021], [x(tw + 0.03), z - 0.024], [x(tw + 0.03), z + 0.024], [x(tw - 0.03), z + 0.021], [x(0.165), z + 0.01], [x(0.135), z + 0.026]], { bevel: 0.004 });
        c.studs("worn", [0.138, 0.23, 0.33, 0.44].map((d) => [F1 + 0.038, x(d), z]), E, 0.0105, 0.75);
        c.rod("iron", [...pin, z - 0.027], [...pin, z + 0.027], 0.0175, 0.0175, 12);
        for (const k of both) c.rod("cast", [...pin, z + k * 0.029], [...pin, z + k * 0.062], 0.0175, 0.0175, 12).block("cast", [F1, F1 + 0.036], about(pin[1], 0.014), order(z + k * 0.031, z + k * 0.06), 0.004);
        c.rod("worn", [...pin, z - 0.07], [...pin, z + 0.07], 0.0075, 0.0075, 8).turned("worn", [...pin, z + 0.062], [...pin, z + 0.078], [[0, 0.012], [0.6, 0.012], [1, 0.006], [1, 0]], 8);
      }
      // Turn-buckles hold the leaves to the rim, a bar on a stud with a wing nut.
      for (const a of [-1.21, 0.5, 1.0]) {
        const low = a < 0, p = low ? [l0 + w * 0.3, tz[0] - 0.018] : [l0 + w * 0.558 * cos(a), mid + 0.558 * sin(a)], to = low ? [0.12, 1] : [-w * cos(a) + 0.18, -sin(a) + 0.1], q = hypot(...to), u = to.map((v) => v / q);
        c.cut("worn", "s", [F1 + 0.033, F1 + 0.045], bar([p[0] - u[0] * 0.012, p[1] - u[1] * 0.012], [p[0] + u[0] * 0.075, p[1] + u[1] * 0.075], 0.016, 0.01, 6), { bevel: 0.003 });
        c.rod("worn", [F1 + 0.02, ...p], [F1 + 0.07, ...p], 0.0065, 0.0065, 8).turned("worn", [F1 + 0.045, ...p], [F1 + 0.058, ...p], [[0, 0.012], [1, 0.009], [1, 0]], 8);
        for (const k of both) c.cut("worn", "l", about(p[0], 0.0025), [[F1 + 0.046, p[1] + k * 0.006], [F1 + 0.056, p[1] + k * 0.006], [F1 + 0.064, p[1] + k * 0.03], [F1 + 0.054, p[1] + k * 0.03]], { bevel: 0.001 });
      }
      // A ring to pull it by.
      c.turned("worn", [F1 + 0.026, at(w * 0.085), -0.1], [F1 + 0.036, at(w * 0.085), -0.1], [[0, 0.02], [0.6, 0.018], [1, 0.01], [1, 0]], 12).ring("worn", [F1 + 0.043, at(w * 0.085), -0.128], [1, 0, 0], 0.028, 0.0045, 18, 6);
    }
    // The strip that covers the joint, and a latch across both.
    c.shade = 1.2;
    c.block("cast", [F1 + 0.018, F1 + 0.034], span(-0.022, 0.02), [tz[0] + 0.012, tz[1] - 0.008], 0.005);
    c.shade = 1;
    c.cut("worn", "s", [F1 + 0.036, F1 + 0.048], bar([at(-0.1), -0.02], [at(0.12), -0.02], 0.017, 0.012), { bevel: 0.003 }).studs("worn", [[F1 + 0.048, at(-0.09), -0.02]], E, 0.015, 0.9);
    for (const z of both) c.block("iron", [F1 + 0.022, F1 + 0.056], about(at(0.075), 0.009), about(-0.02 + z * 0.028, 0.006), 0.002);
    c.block("iron", [F1 + 0.05, F1 + 0.058], about(at(0.075), 0.009), about(-0.02, 0.034), 0.002).pipe("worn", [[F1 + 0.046, at(0.112), -0.02], [F1 + 0.085, at(0.112), -0.02], [F1 + 0.085, at(0.112), -0.075]], 0.0065, { bend: 0.018, n: 8 });
    // A cartouche, without a name: nobody knows the maker.
    const cz = -0.528, oval = (r) => disc(0, 0, r, 36, 0.3).map(([x, y]) => [at(x), cz + y]);
    c.cut("cast", "s", [F1, F1 + 0.018], oval(0.225), { bevel: 0.007 }).moulding("brass", "s", F1 + 0.017, 1, oval(0.204), 0.009, 0.006);
    for (const x of [-0.115, 0, 0.115]) c.cut("brass", "s", [F1 + 0.016, F1 + 0.023], Array.from({ length: 10 }, (_, i) => { const r = (i % 2 ? 0.4 : 1) * (x ? 0.022 : 0.034), a = PI / 2 + (i * PI) / 5; return [at(x) + r * cos(a), cz + r * sin(a)]; }), { bevel: 0.002 });
    // The frame of the fire door, bevelled toward the hole, with the lugs of its hinge.
    const gate = rect(...about(l0, door.w / 2), door.z - door.h / 2, door.z + door.h / 2, 0.04);
    c.shade = 1.1;
    c.cut("cast", "s", [F1, F1 + 0.03], rect(HOLE.l[0] - 0.075, HOLE.l[1] + 0.075, HOLE.z[0] - 0.05, HOLE.z[1] + 0.046, 0.05), { holes: [shrink(gate, -0.012)], bevel: 0.007 }).cut("cast", "s", [F1 - 0.03, F1 + 0.018], shrink(gate, -0.03), { holes: [gate], bevel: 0.012 });
    c.shade = 1;
    c.studs("worn", [HOLE.z[0] - 0.018, HOLE.z[1] + 0.018].flatMap((z) => [-0.37, -0.125, 0.125, 0.37].map((l) => [F1 + 0.03, at(l), z])), E, 0.013, 0.8);
    for (const z of [-0.15, 0.15]) for (const k of both) c.cut("cast", "z", about(door.z + z + k * 0.043, 0.01), [[F1 + 0.02, flap[1] - 0.03], [flap[0], flap[1] - 0.021], [flap[0] + 0.016, flap[1] - 0.013], [flap[0] + 0.021, flap[1]], [flap[0] + 0.016, flap[1] + 0.013], [flap[0], flap[1] + 0.021], [F1 + 0.02, flap[1] + 0.03]], { bevel: 0.003 });
    c.rod("worn", [...flap, door.z - 0.22], [...flap, door.z + 0.225], 0.009, 0.009, 10).turned("worn", [...flap, door.z + 0.205], [...flap, door.z + 0.23], [[0, 0.015], [0.7, 0.015], [1, 0.007], [1, 0]], 10);
    // The keeper of its latch.
    c.block("iron", [F1 + 0.02, F1 + 0.034], [at(door.w / 2 + 0.036), at(door.w / 2 + 0.075)], about(door.z, 0.05), 0.004).cut("iron", "l", about(at(door.w / 2 + 0.056), 0.009), [[F1 + 0.03, door.z - 0.045], [F1 + 0.085, door.z + 0.005], [F1 + 0.085, door.z + 0.04], [F1 + 0.07, door.z + 0.04], [F1 + 0.07, door.z + 0.013], [F1 + 0.05, door.z - 0.008], [F1 + 0.03, door.z + 0.01]], { bevel: 0.002 });
    // The dead plate runs from the grate out through the hole and ends in a shelf on scrolls.
    c.block("cast", [FIRE.dead, F1 + 0.03], about(l0, 0.33), [HOLE.z[0] + 0.02, HOLE.z[0] + 0.045], 0.004);
    c.block("cast", [F1, F1 + 0.2], about(l0, 0.45), [HOLE.z[0] - 0.114, HOLE.z[0] - 0.09], 0.007).moulding("cast", "z", HOLE.z[0] - 0.09, 1, rect(F1 + 0.004, F1 + 0.196, at(-0.445), at(0.445)), 0.012, 0.008);
    for (const w of both) c.cut("cast", "l", about(at(w * 0.33), 0.011), [[F1, HOLE.z[0] - 0.114], [F1, HOLE.z[0] - 0.27], [F1 + 0.02, HOLE.z[0] - 0.275], [F1 + 0.036, HOLE.z[0] - 0.25], [F1 + 0.03, HOLE.z[0] - 0.222], [F1 + 0.055, HOLE.z[0] - 0.18], [F1 + 0.12, HOLE.z[0] - 0.155], [F1 + 0.165, HOLE.z[0] - 0.135], [F1 + 0.172, HOLE.z[0] - 0.114]], { bevel: 0.003 });
    // Doors of the ash pit with slides for the draught. One of them stands ajar.
    for (const w of both) {
      const l = at(w * 0.2), z = [DECK + 0.145, DECK + 0.415], hinge = [F1 + 0.02, l + w * 0.172];
      bead(c, "cast", F1, rect(...about(l, 0.186), z[0] - 0.018, z[1] + 0.018), 0.018, 0.014);
      placed(c, [...hinge, 0], { yaw: w > 0 ? 0.62 : 0 }, () => {
        const y = (d) => -w * d, slots = [0.075, 0.12, 0.165, 0.21, 0.255].map((d) => rect(...order(y(d + 0.008), y(d + 0.028)), z[0] + 0.05, z[0] + 0.13));
        c.shade = 1.15;
        c.cut("cast", "s", [-0.004, 0.01], rect(...order(y(0.006), y(0.33)), ...z, 0.012), { holes: slots.map((q) => q.slice().reverse()), bevel: 0.003 });
        c.shade = 0.6;
        c.box("cast", [-0.012, -0.0045], order(y(0.045), y(0.31)), [z[0] + 0.035, z[0] + 0.145]);
        c.shade = 1;
        for (const v of [z[0] + 0.028, z[0] + 0.146]) c.block("cast", [0.008, 0.018], order(y(0.05), y(0.305)), about(v, 0.007), 0.003);
        bead(c, "cast", 0.01, rect(...order(y(0.045), y(0.31)), z[0] + 0.172, z[1] - 0.02), 0.014, 0.006);
        for (const v of [z[0] + 0.05, z[1] - 0.05]) c.rod("iron", [0.008, 0, v - 0.025], [0.008, 0, v + 0.025], 0.011, 0.011, 10).block("iron", [0.008, 0.016], order(0, y(0.09)), about(v, 0.011), 0.003);
        c.turned("worn", [0.01, y(0.295), z[0] + 0.205], [0.052, y(0.295), z[0] + 0.205], [[0, 0.013], [0.15, 0.007], [0.55, 0.007], [0.7, 0.014], [0.9, 0.014], [1, 0.006], [1, 0]], 12);
      });
    }
    // Water column between its flanges, with bracket and cap.
    const [gs, gl, gz] = B.glass, col = gl + 0.1, cs2 = gs - 0.03;
    c.turned("cast", [cs2, col, gz - 0.27], [cs2, col, gz + 0.27], [[0, 0.02], [0.02, 0.03], [0.07, 0.03], [0.07, 0.056], [0.1, 0.056], [0.104, 0.053], [0.108, 0.056], [0.138, 0.056], [0.14, 0.042], [0.86, 0.042], [0.862, 0.056], [0.892, 0.056], [0.896, 0.053], [0.9, 0.056], [0.93, 0.056], [0.93, 0.03], [0.98, 0.03], [1, 0.02]], 22, 1);
    for (const [z, k] of [[gz - 0.27 + 0.54 * 0.138, 1], [gz - 0.27 + 0.54 * 0.07, -1], [gz - 0.27 + 0.54 * 0.93, 1], [gz - 0.27 + 0.54 * 0.862, -1]]) c.circle("worn", [cs2, col, z], [0, 0, k], 0.0475, 6, 0.0065);
    c.cut("cast", "z", about(gz + 0.105, 0.012), [[F1 - 0.002, col - 0.03], [cs2, col - 0.025], [cs2, col + 0.025], [F1 - 0.002, col + 0.03]], { bevel: 0.003 });
    for (const j of [-1, 0, 1]) c.turned("brass", [cs2, col + 0.034, gz + j * 0.13], [cs2, col + 0.05, gz + j * 0.13], [[0, 0.02], [1, 0.02], [1, 0]], 6);
    c.pipe("copper", [[F1 - 0.05, col + 0.02, gz - 0.33], [cs2, col, gz - 0.33], [cs2, col, gz - 0.26]], 0.017, { bend: 0.04 }).turned("brass", [F1, col + 0.013, gz - 0.33], [F1 + 0.018, col + 0.01, gz - 0.33], [[0, 0.034], [0.7, 0.034], [0.8, 0.026], [1, 0.026], [1, 0]], 6);
    c.pipe("copper", [[S1 - 0.3, l0 + 0.4, zc + 0.5], [S1 - 0.3, l0 + 0.4, zc + 0.86], [cs2, col, zc + 0.86], [cs2, col, gz + 0.26]], 0.017, { bend: 0.09 });
    for (const z of [gz + 0.275, gz - 0.283]) c.turned("brass", [cs2, col, z - 0.014], [cs2, col, z + 0.014], [[0, 0], [0, 0.028], [1, 0.028], [1, 0]], 6);
    globe(c, [cs2, col, gz + 0.43], [0, 0, 1], [1, 0, 0], 0.016, 0.085); handWheel(c, "cast", [cs2 + 0.085, col, gz + 0.43], [1, 0, 0], 0.036, 4);
    c.box("cream", [gs - 0.053, gs - 0.05], about(gl, 0.021), about(gz, 0.158)).pipe("brass", [[cs2, gl, gz - 0.21], [cs2, gl, gz - 0.345]], 0.006);
    c.turned("brass", [cs2, gl, gz - 0.275], [cs2, gl, gz - 0.245], [[0, 0.008], [0.1, 0.014], [0.9, 0.014], [1, 0.008]], 8, 1).cut("brass", "l", about(gl - 0.018, 0.003), bar([cs2, gz - 0.26], [cs2 + 0.045, gz - 0.27], 0.007, 0.006), { bevel: 0.001 });
    // A tray catches what drips from the glass and the cocks. Its pipe runs down to the wharf.
    const tray = [gl - 0.06, col + 0.185], tz1 = gz - 0.36;
    c.shade = 1.4;
    c.box("iron", [F1 + 0.012, gs + 0.065], tray, [tz1 - 0.055, tz1 - 0.052]).cut("iron", "z", [tz1 - 0.053, tz1], rect(F1 + 0.012, gs + 0.065, ...tray, 0.008), { holes: [rect(F1 + 0.016, gs + 0.061, tray[0] + 0.004, tray[1] - 0.004, 0.006)] });
    c.shade = 1;
    c.pipe("iron", [[gs, col + 0.14, tz1 - 0.05], [gs, col + 0.14, tz1 - 0.13], [F1 + 0.05, col + 0.17, tz1 - 0.2], [F1 + 0.05, col + 0.17, DECK + 0.005]], 0.012, { bend: 0.05 });
    for (const z of [-0.62, -1.27]) c.block("iron", [F1 + 0.03, F1 + 0.066], about(col + 0.17, 0.017), about(z, 0.008), 0.003);
    // The gauge on its bracket. Its siphon takes a turn, so that water stands in it, not steam.
    const [ps, pl, pz] = B.gauge, G = 0.176;
    c.cut("cast", "s", [F1, F1 + 0.016], disc(pl, pz, G * 0.72, 28), { bevel: 0.005 });
    for (let i = 0; i < 3; i++) { const a = PI / 6 + (i * 2 * PI) / 3; c.rod("cast", [F1, pl + 0.13 * cos(a), pz + 0.13 * sin(a)], [ps - 0.03, pl + 0.13 * cos(a), pz + 0.13 * sin(a)], 0.011, 0.011, 8); }
    const y = [ps - 0.045, pl + 0.235, pz - 0.175], coil = Array.from({ length: 15 }, (_, i) => { const a = -PI / 2 + (i * 2 * PI) / 12; return [y[0] + 0.018 - 0.0022 * i, y[1] + 0.034 * cos(a), y[2] + 0.034 * sin(a)]; });
    c.pipe("copper", [[ps - 0.03, pl, pz - 0.15], [ps - 0.03, pl + 0.01, pz - 0.19], [ps - 0.03, pl + 0.1, y[2] - 0.034], ...coil, [y[0] - 0.02, y[1] + 0.04, y[2] + 0.03], [y[0] - 0.02, y[1] + 0.06, y[2] + 0.055], [F1 - 0.01, y[1] + 0.06, y[2] + 0.055]], 0.0075, { bend: 0.018, n: 7 });
    c.turned("brass", [F1, y[1] + 0.06, y[2] + 0.055], [F1 + 0.016, y[1] + 0.06, y[2] + 0.055], [[0, 0.02], [1, 0.02], [1, 0]], 6).turned("brass", [ps - 0.03, pl, pz - 0.185], [ps - 0.03, pl, pz - 0.16], [[0, 0.013], [1, 0.013]], 6, 1);
    return c;
  });
  later("boilerTop", () => {
    const c = bench([0, 0, 0], 6);
    // Iron bands hold the canvas, drawn up by a bolt between two lugs.
    for (const s of [45.35, 46.3, 47.88]) {
      c.surface("iron", [-0.022, -0.02, 0.02, 0.022].map((d, i) => hull(R + (i % 3 ? 0.005 : -0.003), s + d, 0, 22)));
      const a = PI / 2 + 0.62, u = [cos(a), sin(a)], p = (r, t) => [l0 + u[0] * r - u[1] * t, zc + u[1] * r + u[0] * t];
      for (const k of both) c.cut("iron", "s", about(s, 0.02), [p(R, k * 0.03), p(R + 0.036, k * 0.026), p(R + 0.036, k * 0.02), p(R, k * 0.02)], { bevel: 0.001 });
      const [q0, q1] = [p(R + 0.022, -0.05), p(R + 0.022, 0.045)], [n0, n1] = [p(R + 0.022, -0.038), p(R + 0.022, -0.026)];
      c.rod("worn", [s, ...q0], [s, ...q1], 0.005, 0.005, 7).turned("worn", [s, ...n0], [s, ...n1], [[0, 0], [0, 0.011], [1, 0.011], [1, 0]], 6);
    }
    // Sewn laps of the canvas.
    for (const s of cloth.slice(1, 3)) for (let i = 0, n = 46; i < n; i++) { const a = PI / 2 + half * (1 - (2 * i + 1) / n), r = R - 0.001, u = [cos(a), sin(a)]; c.face("rope", [s - 0.022, l0 + r * u[0] - 0.003 * u[1], zc + r * u[1] + 0.003 * u[0]], [s - 0.004, l0 + r * u[0] - 0.006 * u[1], zc + r * u[1] + 0.006 * u[0]], [s - 0.004, l0 + r * u[0] - 0.001 * u[1], zc + r * u[1] + 0.001 * u[0]], [s - 0.022, l0 + r * u[0] + 0.002 * u[1], zc + r * u[1] - 0.002 * u[0]]); }
    // The plates of the drum are lapped and riveted, two rows along and one row round.
    const seam = (s, a, r = bare) => c.studs("iron", [[s, l0 + r * cos(a), zc + r * sin(a)]], [0, cos(a), sin(a)], 0.0125, 0.65);
    for (let i = 0; i < 27; i++) seam(48.815, PI / 2 + half * (1 - (2 * i + 1) / 27), bare + 0.008);
    for (let i = 0; i < 27; i++) seam(49.64, PI / 2 + half * (1 - (2 * i + 1) / 27), bare + 0.008);
    for (const [a, r, s0, s1] of [[PI / 2 - 0.52, bare, BARE[0] + 0.04, 48.76], [PI / 2 + 0.6, bare + 0.008, 48.86, 49.6]]) {
      const edge = (d, up) => [s0 - 0.02, s1 + 0.02].map((s) => [s, l0 + (r + up) * cos(a + d), zc + (r + up) * sin(a + d)]);
      c.surface("iron", [edge(-0.07, 0), edge(-0.068, 0.008), edge(0.068, 0.008), edge(0.07, 0)].reverse());
      for (let s = s0, i = 0; s < s1; s += 0.031, i++) seam(s, a + (i % 2 ? 0.036 : -0.036), r + 0.008);
    }
    // Mortar runs up against the drum on both sides.
    for (const w of both) { const e = (r) => sqrt(r * r - (TOP - zc) ** 2); for (const [s0, s1, r] of [[cloth[0], BARE[0], R], [BARE[0], S1 - 0.02, bare]]) { const x = l0 + w * e(r); c.shade = 0.6; c.surface("mortar", [[x - w * 0.01, TOP + 0.035], [x + w * 0.02, TOP + 0.016], [x + w * 0.06, TOP + 0.006]].map(([l, z]) => Array.from({ length: 13 }, (_, i) => [s0 + ((s1 - s0) * i) / 12, l + 0.008 * sin(i * 2.7), z + 0.004 * sin(i * 1.9)]))); } }
    c.shade = 1;
    // Buckstaves hold the brickwork, tied over the drum and under the fire.
    for (const s of [45.15, 46.6, 48.05, 49.5]) {
      const tie = TOP + 0.47;
      for (const w of both) {
        const l = w > 0 ? L1 : L0, Z = [DECK + 0.01, tie + 0.1], out = [0, w, 0];
        c.block("cast", about(s, 0.065), order(l + w * 0.012, l + w * 0.03), Z, 0.005);
        // The rib is deepest half way up, where the wall pushes.
        c.cut("cast", "s", about(s, 0.011), [[0.028, Z[0]], [0.05, Z[0]], [0.082, -1.2], [0.09, -0.7], [0.082, -0.1], [0.05, Z[1]], [0.028, Z[1]]].map(([x, z]) => [l + w * x, z]), { bevel: 0.004 });
        for (const z of [DECK + 0.2, tie]) { c.block("cast", about(s, 0.042), order(l + w * 0.028, l + w * 0.09), about(z, 0.042), 0.006); nut(c, [s, l + w * 0.09, z], out, 0.022); }
        // A shoe on the deck.
        c.block("cast", about(s, 0.1), order(l + w * 0.012, l + w * 0.095), [DECK, DECK + 0.022], 0.005).studs("worn", both.map((k) => [s + k * 0.08, l + w * 0.06, DECK + 0.022]), [0, 0, 1], 0.013, 0.8);
      }
      c.rod("iron", [s, L0 - 0.08, tie], [s, L1 + 0.08, tie], 0.0135, 0.0135, 10);
      // A turnbuckle draws the rod tight.
      const u = l0 - 0.85;
      for (const k of both) { c.block("iron", about(s + k * 0.022, 0.006), about(u, 0.09), about(tie, 0.011), 0.003).turned("worn", [s, u + k * 0.085, tie], [s, u + k * 0.115, tie], [[0, 0.026], [0.6, 0.024], [1, 0.017]], 6, 1); }
    }
    // The corners of the brickwork are bound with angle iron.
    for (const [s, k] of [[S1, 1], [S0, -1]]) for (const [l, w] of [[L0, -1], [L1, 1]]) {
      const g = 0.0155, t = 0.009, m = 0.075;
      c.shade = 0.9;
      c.cut("iron", "z", [DECK + 0.005, TOP + 0.012], [[g + t, g + t], [-m, g + t], [-m, g], [g, g], [g, -m], [g + t, -m]].map(([x, y]) => [s + k * x, l + w * y]), { bevel: 0.002 });
      c.shade = 1;
      for (let z = DECK + 0.22; z < TOP; z += 0.44) c.studs("worn", [[s + k * (g + t), l - w * 0.045, z]], [k, 0, 0], 0.013, 0.75).studs("worn", [[s - k * 0.045, l + w * (g + t), z + 0.1]], [0, w, 0], 0.013, 0.75);
    }
    // A door to rake out the ashes behind the bridge wall, in the north side.
    for (const [s, l, w] of [[47.35, L1, 1], [47.35, L0, -1]]) {
      const z = DECK + 0.42, y = (d) => l + w * d;
      c.cut("cast", "l", order(y(0.004), y(0.024)), rect(s - 0.27, s + 0.27, z - 0.22, z + 0.24, 0.02), { holes: [rect(s - 0.2, s + 0.2, z - 0.15, z + 0.17).reverse()], bevel: 0.004 });
      c.shade = 1.15;
      c.cut("cast", "l", order(y(0.004), y(0.034)), rect(s - 0.19, s + 0.19, z - 0.14, z + 0.16, 0.012), { bevel: 0.005 }).moulding("cast", "l", y(0.034), w, rect(s - 0.15, s + 0.15, z - 0.1, z + 0.12), 0.014, 0.008);
      c.shade = 1;
      for (const k of [-0.085, 0.105]) c.block("iron", [s - 0.21, s + 0.03], order(y(0.034), y(0.043)), about(z + k, 0.012), 0.003).rod("iron", [s - 0.215, y(0.036), z + k - 0.028], [s - 0.215, y(0.036), z + k + 0.028], 0.012, 0.012, 10);
      c.cut("worn", "l", order(y(0.044), y(0.054)), bar([s + 0.13, z + 0.01], [s + 0.24, z + 0.01], 0.013, 0.01), { bevel: 0.002 }).studs("worn", [[s + 0.14, y(0.054), z + 0.01]], [0, w, 0], 0.012, 0.9).studs("worn", [[-0.24, -0.19], [0.24, -0.19], [-0.24, 0.21], [0.24, 0.21]].map(([x, v]) => [s + x, y(0.024), z + v]), [0, w, 0], 0.012, 0.8);
    }
    // The whistle: a cup with a narrow slot, and over it the bell on its spindle.
    const [ws, wl, wz] = B.whistle;
    saddle(c, "cast", ws, R, 0.04, 0.11, 0.022, 6, 0.012);
    c.turned("cast", [ws, wl, top + 0.015], [ws, wl, top + 0.09], [[0, 0.07], [0.2, 0.055], [0.6, 0.04], [0.61, 0.046], [1, 0.046]], 20, 3).turned("cast", [ws, wl, top + 0.066], [ws, wl, top + 0.09], [[0, 0], [0, 0.05], [1, 0.05], [1, 0]], 6);
    c.rod("brass", [ws, wl, top + 0.08], [ws, wl, wz - 0.2], 0.026, 0.026, 16, 0);
    for (const z of [top + 0.2]) flange(c, "brass", [ws, wl, z], [0, 0, 1], 0.028);
    c.turned("brass", [ws, wl, wz - 0.215], [ws, wl, wz - 0.03], [[0, 0.026], [0.08, 0.037], [0.16, 0.037], [0.2, 0.03], [0.3, 0.043], [0.5, 0.05], [0.72, 0.043], [0.8, 0.03], [0.84, 0.038], [0.96, 0.038], [1, 0.03]], 24, 1);
    c.turned("brass", [ws, wl, wz - 0.03], [ws, wl, wz + 0.02], [[0, 0.03], [0.15, 0.036], [0.4, 0.062], [0.6, 0.08], [0.82, 0.086], [1, 0.086], [1, 0.081], [0.9, 0.081]], 30).turned("brass", [ws, wl, wz + 0.008], [ws, wl, wz + 0.02], [[0, 0.078], [1, 0.078], [1, 0]], 30);
    c.turned("brass", [ws, wl, wz + 0.062], [ws, wl, wz + 0.36], [[0.02, 0.0775], [0, 0.0825], [0.05, 0.0835], [0.4, 0.0835], [0.41, 0.0865], [0.44, 0.0865], [0.45, 0.0835], [0.83, 0.0835], [0.84, 0.087], [0.87, 0.087], [0.88, 0.083], [0.93, 0.074], [0.97, 0.05], [1, 0.024], [1, 0]], 32).turned("soot", [ws, wl, wz + 0.066], [ws, wl, wz + 0.09], [[0, 0.0775], [1, 0.0775], [1, 0]], 24);
    c.rod("brass", [ws, wl, wz], [ws, wl, wz + 0.1], 0.013, 0.013, 12).turned("brass", [ws, wl, wz + 0.358], [ws, wl, wz + 0.385], [[0, 0], [0, 0.024], [0.8, 0.024], [1, 0.019], [1, 0]], 6).turned("brass", [ws, wl, wz + 0.385], [ws, wl, wz + 0.45], [[0, 0.012], [0.2, 0.013], [0.35, 0.02], [0.6, 0.018], [0.8, 0.009], [1, 0.002]], 14);
    // Its valve sits in the bulb, moved by the lever in a fork.
    for (const k of both) c.cut("brass", "l", about(wl + k * 0.013, 0.004), [[ws + 0.02, wz - 0.13], [ws + 0.05, wz - 0.125], [ws + 0.052, wz - 0.075], [ws + 0.03, wz - 0.075]], { bevel: 0.001 });
    c.rod("worn", [ws + 0.042, wl - 0.02, wz - 0.088], [ws + 0.042, wl + 0.02, wz - 0.088], 0.005, 0.005, 8).rod("bright", [ws + 0.085, wl, wz - 0.165], [ws + 0.085, wl, wz - 0.085], 0.005, 0.005, 8).turned("brass", [ws + 0.085, wl, wz - 0.18], [ws + 0.085, wl, wz - 0.13], [[0, 0.01], [0.3, 0.017], [0.7, 0.017], [1, 0.011]], 10, 1).rod("brass", [ws + 0.03, wl, wz - 0.157], [ws + 0.085, wl, wz - 0.157], 0.011, 0.011, 10);
    // The safety valve on its branch, near the front where the fireman hears it.
    const vs = 49.25, up = (z) => [vs, l0, top + z];
    saddle(c, "cast", vs, bare, 0.075, 0.155, 0.03, 10, 0.013);
    c.turned("cast", [vs, l0, crown + 0.01], up(0.2), [[0, 0.112], [0.15, 0.092], [0.3, 0.08], [0.78, 0.08], [0.8, 0.118], [0.885, 0.118], [0.89, 0.114], [0.9, 0.118], [1, 0.118], [1, 0]], 28);
    c.turned("cast", up(0.2), up(0.33), [[0, 0.075], [0.15, 0.085], [0.5, 0.09], [0.75, 0.078], [0.8, 0.09], [1, 0.09], [1, 0]], 26).circle("worn", up(0.2), [0, 0, 1], 0.1, 8, 0.012, 0.9);
    c.turned("bronze", up(0.33), up(0.352), [[0, 0.05], [0.7, 0.05], [1, 0.03], [1, 0]], 18).circle("worn", up(0.33), [0, 0, 1], 0.072, 6, 0.008);
    // The fork at the short end of its lever, and a guide farther out.
    for (const k of both) c.cut("cast", "s", about(vs + k * 0.02, 0.006), [[l0 - 0.145, top + 0.28], [l0 - 0.07, top + 0.28], [l0 - 0.1, top + 0.34], [l0 - 0.102, top + 0.425], [l0 - 0.138, top + 0.425], [l0 - 0.142, top + 0.34]], { bevel: 0.002 });
    c.rod("worn", [vs - 0.036, l0 - 0.12, top + 0.4], [vs + 0.036, l0 - 0.12, top + 0.4], 0.009, 0.009, 10).turned("worn", [vs + 0.03, l0 - 0.12, top + 0.4], [vs + 0.042, l0 - 0.12, top + 0.4], [[0, 0.015], [1, 0.015], [1, 0]], 6);
    c.pipe("iron", [[vs, l0 + 0.08, top + 0.24], [vs, l0 + 0.27, top + 0.24], [vs, l0 + 0.29, top + 0.28]], 0.013, { bend: 0.03 });
    for (const k of both) c.pipe("iron", [[vs, l0 + 0.29, top + 0.28], [vs + k * 0.024, l0 + 0.29, top + 0.31], [vs + k * 0.024, l0 + 0.29, top + 0.5]], 0.007, { bend: 0.02, n: 8 });
    c.rod("worn", [vs - 0.03, l0 + 0.29, top + 0.49], [vs + 0.03, l0 + 0.29, top + 0.49], 0.005, 0.005, 7);
    // What it blows off goes to the side through a bent pipe.
    c.pipe("iron", [[vs, l0 - 0.06, top + 0.27], [vs, l0 - 0.2, top + 0.27], [vs, l0 - 0.2, top + 0.62]], 0.03, { bend: 0.07 }).turned("cast", [vs, l0 - 0.08, top + 0.27], [vs, l0 - 0.115, top + 0.27], [[0, 0.044], [1, 0.044], [1, 0]], 8);
    // The dome stands on a flange that is riveted to the drum.
    saddle(c, "iron", ds, R, 0.28, 0.4, 0.016, 26, 0.0125);
    c.turned("iron", [ds, l0, top - 0.09], [ds, l0, top + 0.03], [[0, 0.33], [0.5, 0.312], [1, 0.293]], 36);
    // The man-hole: a ring on the drum, the cover inside it, and the yoke that draws it up.
    const ms = 48.47;
    saddle(c, "cast", ms, bare, 0.135, 0.225, 0.024, 18, 0.0115, 0.86);
    c.shade = 0.8;
    c.surface("cast", Array.from({ length: 5 }, (_, i) => Array.from({ length: 25 }, (_, j) => { const a = ((j % 24) * PI) / 12, q = 0.141 * (1 - i / 4); return [ms + 0.86 * q * cos(a), l0 + q * sin(a), crown + 0.008 + 0.014 * (i / 4) ** 0.5 - (q * q) * 0.7]; })));
    c.shade = 1;
    c.cut("cast", "s", about(ms, 0.021), [[-0.185, -0.012], [-0.135, 0.004], [-0.125, 0.03], [-0.05, 0.046], [0.05, 0.046], [0.125, 0.03], [0.135, 0.004], [0.185, -0.012], [0.185, 0.02], [0.13, 0.062], [0.05, 0.082], [-0.05, 0.082], [-0.13, 0.062], [-0.185, 0.02]].map(([l, z]) => [l0 + l, crown + z]), { bevel: 0.005 });
    nut(c, [ms, l0, crown + 0.08], [0, 0, 1], 0.026); c.rod("worn", [ms, l0, crown], [ms, l0, crown + 0.08], 0.014, 0.014, 10);
    // A ring of rivets on the flue, a lap, and an axle for its damper.
    const p = S0 - 0.27;
    c.rod("worn", [p, chimney.l - 0.5, fl[1]], [p, chimney.l + 0.5, fl[1]], 0.014, 0.014, 10);
    for (const k of both) c.turned("cast", [p, chimney.l + k * 0.39, fl[1]], [p, chimney.l + k * 0.44, fl[1]], [[0, 0.05], [0.4, 0.05], [0.45, 0.028], [1, 0.028], [1, 0]], 14);
    for (let i = 0; i < 24; i++) { const a = (i * PI) / 12; for (const s of [S0 - 0.07, cs + 0.09]) c.studs("iron", [[s, chimney.l + 0.4 * cos(a), fl[1] + 0.4 * sin(a)]], [0, cos(a), sin(a)], 0.011, 0.7); }
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) * PI) / 6; nut(c, [S0 - 0.04, chimney.l + 0.455 * cos(a), fl[1] + 0.455 * sin(a)], [-1, 0, 0], 0.013); }
    return c;
  });
  later("bricksSides", () => {
    const c = bench([0, 0, 0], 4), skin = 0.003, run = [DECK, TOP];
    c.shade = 0.7;
    c.box("mortar", [S0, S1], [L0 - skin, L0], run).box("mortar", [S0, S1], [L1, L1 + skin], run).box("mortar", [S0 - skin, S0], [L0, L1], run);
    // The north wall has parted where the furnace ends and the ground gave a little.
    for (const [l, w, x] of [[L0, -1, 48.35], [L1, 1, 48.75]]) bricks(c, laid("l", l + w * skin, w), [S0, S1], run, (s, z) => abs(s - 47.35) > 0.25 || abs(z - DECK - 0.43) > 0.21, { crack: (z) => x + (z - 0.4) * 0.42 * w + (z < -0.9 ? 9 : 0) });
    bricks(c, laid("s", S0 - skin, -1), [L0, L1], run, (l, z) => hypot(l - fl[0], z - fl[1]) > 0.5);
    return c;
  });
  later("bricksFront", () => {
    const c = bench([0, 0, 0], 4);
    for (const w of both) { const l = order(l0 + w * 1.37, w > 0 ? L1 : L0); c.shade = 0.7; c.box("mortar", [S1, S1 + 0.003], l, [DECK, TOP]); bricks(c, laid("s", S1 + 0.003, 1), l, [DECK, TOP]); }
    // The top: a course laid flat, sooty and full of ash, some of them loose.
    const cover = sqrt(bare * bare - (TOP - zc) ** 2);
    c.shade = 0.5;
    for (const [a, z] of [[L0, l0 - cover], [l0 + cover, L1]]) for (let s = S0; s < S1 - 0.1; s += 0.118) for (let l = a, j = Math.round(s / 0.118) % 2; l < z - 0.04; l += 0.224) {
      const q = abs(sin(s * 91.3 + l * 47.7) * 43758.5) % 1, u = l - (j ? 0.112 : 0), y = [max(a, u) + 0.004, min(z, u + 0.212)], h = 0.004 + 0.005 * q, tilt = q > 0.8 ? 0.006 : 0.0015, up = (i, k) => TOP + h + tilt * ((i ? 1 : -1) * sin(q * 40) + (k ? 1 : -1) * cos(q * 40)), e = 0.004;
      if (y[1] - y[0] < 0.03) continue;
      c.shade = 0.38 + 0.4 * q;
      const x = [s + 0.004, s + 0.11], paint = q > 0.35 ? "brick" : "dust", p = (i, k, z) => [x[i] + (z ? 0 : (i ? -e : e)), y[k] + (z ? 0 : k ? -e : e), z || up(i, k)], low = TOP - 0.004, ring = [[0, 0], [1, 0], [1, 1], [0, 1]];
      c.face(paint, ...ring.map(([i, k]) => p(i, k, 0)));
      // Only the edges toward the gallery and the front.
      ring.forEach(([i, k], n) => { if (n === 0 || n === 3) return; const [i2, k2] = ring[(n + 1) % 4]; c.face("brick", p(i, k, low), p(i2, k2, low), p(i2, k2, 0), p(i, k, 0)); });
    }
    // What was left lying there: a few loose bricks, and a firebrick for the door.
    c.shade = 0.9;
    for (const [s, l, yaw, z] of [[48.9, -11.3, 0.3, 0], [48.72, -11.42, -0.5, 0], [48.82, -11.35, 1.3, 0.068], [46.2, -9.0, 0.8, 0]]) placed(c, [s, l, TOP + 0.012 + z], { yaw }, () => c.block("brick", about(0, 0.105), about(0, 0.05), [0, 0.066], 0.005));
    c.shade = 1;
    return c;
  });

  yield;
  // --- The fire: the furnace with its bars, a bed of embers, slabs that burn on it. ---
  b = bench([0, 0, 0], 1);
  const G0 = FIRE.grate, bedAt = (x, y) => G0 + 0.055 + 0.16 * (1 - x) ** 0.8 * (1 - 0.25 * y * y) + 0.016 * sin(x * 19 + y * 7) + 0.013 * sin(y * 15 - x * 11), onBed = (s, l) => bedAt((s - back) / (FIRE.dead - back), (l - l0) / FIRE.half);
  // The walls: open 3, the drum: 4, the bars: 5.
  b.open = 3;
  b.shade = 1;
  const grid = (n, m, at) => b.surface("brick", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i / n, j / m))));
  for (const w of both) grid(2, 2, (x, y) => [back + (inner - back) * x, l0 + w * (FIRE.half - 0.005), G0 - 0.02 + (0.95) * y]);
  grid(2, 2, (x, y) => [back + 0.006, W[0] + (W[1] - W[0]) * x, G0 - 0.02 + 0.62 * y]);
  // The front wall from within, and the sides of the mouth.
  for (const w of both) { b.box("brick", [inner - 0.004, inner - 0.002], order(HOLE.l[(w + 1) / 2], W[(w + 1) / 2]), [G0 - 0.02, -0.27]); b.box("brick", [inner - 0.004, F0], order(HOLE.l[(w + 1) / 2], HOLE.l[(w + 1) / 2] - w * 0.006), HOLE.z); }
  b.box("brick", [inner - 0.004, F0], HOLE.l, [HOLE.z[1] - 0.006, HOLE.z[1]]);
  b.open = 4;
  for (const [s0, s1, r] of [[back - 0.05, 49.2, bare], [49.17, inner + 0.01, bare + 0.01]]) b.surface("brick", [s0, s1].map((s) => Array.from({ length: 21 }, (_, j) => { const a = -PI / 2 + 1.06 * (j / 10 - 1); return [s, l0 + r * cos(a), zc + r * sin(a)]; })));
  for (let i = 0; i < 22; i++) { const a = -PI / 2 + 1.0 * (i / 10.5 - 1); b.studs("brick", [[49.215, l0 + (bare + 0.01) * cos(a), zc + (bare + 0.01) * sin(a)]], [0, cos(a), sin(a)], 0.013, 0.6); }
  b.open = 5;
  for (let l = W[0] + 0.035; l < W[1]; l += 0.052) b.box("iron", [back, FIRE.dead], about(l, 0.0125), [G0 - 0.075, G0 + 0.004]);
  for (const s of [back + 0.27, FIRE.dead - 0.27]) b.box("iron", about(s, 0.025), W, [G0 - 0.14, G0 - 0.075]);
  // The ash pit: walls, and what has fallen through, still red.
  b.open = 3;
  b.shade = 0.35;
  for (const w of both) b.box("brick", [back, inner], order(l0 + w * 0.45, l0 + w * 0.456), [DECK + 0.08, G0 - 0.14]);
  b.box("brick", [back, back + 0.006], about(l0, 0.45), [DECK + 0.08, G0 - 0.1]);
  for (const w of both) b.box("brick", [inner, F0], order(l0 + w * 0.38, l0 + w * 0.374), [DECK + 0.1, pitTop]);
  b.open = 1;
  b.shade = 0.42;
  grid(9, 12, (x, y) => [back + (F0 - 0.03 - back) * x, pit[0] + (pit[1] - pit[0]) * y, DECK + 0.1 + 0.07 * (1 - x) + 0.02 * sin(y * 17 + x * 9) * sin(x * 8)]);
  // The embers, hottest toward the bridge wall, and lumps on them.
  const S = 30, M = 24, bedRow = (i) => Array.from({ length: M + 1 }, (_, j) => { const x = i / S, y = (2 * j) / M - 1; return [back + (FIRE.dead - back) * x, l0 + FIRE.half * y, bedAt(x, y) - (i === S ? 0.05 : 0)]; });
  for (let i = 0; i < S; i++) { b.shade = 1.12 - 0.34 * (i / S) ** 2; b.surface("brick", [bedRow(i), bedRow(i + 1)]); }
  let chance = random(7);
  for (let i = 0; i < 260; i++) { b.open = i % 4 ? 2 : 1; const x = i < 150 ? chance() : 0.45 + 0.53 * chance(), y = 1.9 * chance() - 0.95; b.lump("brick", [back + (FIRE.dead - back) * x, l0 + FIRE.half * y, bedAt(x, y) + 0.004], 0.013 + 0.022 * chance() ** 2, chance); }
  // The slabs, thrown in lengthwise and across each other. The last ones are still brown.
  b.open = 2;
  // One of them: thick, split on one side, burnt thin at its ends.
  const billet = (i, long, r, n = 9, steps = 6) => {
    const rows = Array.from({ length: steps + 1 }, (_, k) => {
      const x = k / steps, thin = (0.62 + 0.38 * min(1, 5 * x, 5 - 5 * x)) * (1 + 0.1 * sin(i * 3 + x * 9));
      return Array.from({ length: n + 1 }, (_, j) => { const a = ((j % n) * 2 * PI) / n, q = r * thin * (1 + 0.09 * sin(i * 5 + (j % n) * 2.3 + k * 1.3)); return [(x - 0.5) * long + (k === 0 || k === steps ? 0.015 * sin(i + (j % n) * 2) : 0), q * cos(a) + 0.01 * sin(i + x * 4), max(-0.45 * r, q * sin(a))]; });
    });
    b.surface("bark", rows).face("split", ...rows[0].slice(0, -1)).face("split", ...rows.at(-1).slice(0, -1));
  };
  for (const [s, l, long, r, yaw, pitch, up, hot] of [
    [49.02, -10.4, 0.62, 0.05, 0.1, 0.02, 0.015, 1.1], [49.0, -9.92, 0.66, 0.055, -0.12, 0.04, 0.015, 1.05], [49.32, -10.2, 0.72, 0.056, 0.06, -0.07, 0.02, 0.95], [49.42, -9.96, 0.62, 0.05, -0.22, -0.06, 0.02, 0.85],
    [48.98, -10.16, 0.86, 0.048, 1.44, 0.03, 0.075, 1.05], [49.28, -10.12, 0.74, 0.05, 1.86, -0.03, 0.095, 0.85], [49.44, -10.4, 0.58, 0.052, 0.34, -0.1, 0.035, 0.75],
    [49.2, -9.86, 0.6, 0.05, -0.55, -0.16, 0.11, 0.8], [49.3, -10.3, 0.7, 0.054, 0.3, -0.14, 0.14, 0.62], [49.05, -10.02, 0.56, 0.045, 0.7, 0.05, 0.16, 0.9], [49.4, -10.1, 0.6, 0.05, -0.18, -0.19, 0.15, 0.5],
  ]) { const i = s * 31 + l * 17; b.shade = hot; placed(b, [s, l, onBed(s, l) + up + r * 0.35], { yaw, pitch, roll: 1.2 * sin(i) }, () => billet(i, long, r)); }
  // Pieces they broke into.
  for (let i = 0; i < 26; i++) { const s = back + 0.08 + 0.96 * chance(), l = l0 + 0.98 * (chance() - 0.5); b.shade = 0.85 + 0.5 * chance(); placed(b, [s, l, onBed(s, l) + 0.014], { yaw: 6 * chance(), pitch: 0.5 * (chance() - 0.5), roll: 6 * chance() }, () => billet(i, 0.07 + 0.1 * chance(), 0.02 + 0.014 * chance(), 6, 2)); }
  const furnace = put(b, "furnace", undefined, fireMaterial());
  chance = random(77);
  const flame = flames(26, (i) => { const x = 0.06 + 0.66 * chance(), y = 1.7 * chance() - 0.85, s = back + (FIRE.dead - back) * x; return { at: [s, l0 + FIRE.half * y, bedAt(x, y) + 0.01], wide: 0.13 + 0.12 * chance(), high: (0.24 + 0.24 * chance()) * (1 - 0.35 * x), yaw: 0.9 * (chance() - 0.5) }; });
  flame.name = "flames";
  flame.renderOrder = 1;
  kit.group.add(flame);
  f.fine.push(flame);
  burning.push(furnace.material.uniforms, flame.material.uniforms);

  yield;
  // --- What the fireman takes hold of. ---
  const dz2 = door.h / 2 + 0.03, d0 = l0 - door.w / 2 - 0.03, d1 = l0 + door.w / 2 + 0.03, X = F1 + 0.032;
  b = bench([...flap, door.z], 4);
  b.shade = 1.15;
  const slabOf = rect(d0, d1, door.z - dz2, door.z + dz2, 0.045), rose = [l0 + 0.02, door.z];
  b.cut("cast", "s", [X, X + 0.02], slabOf, { bevel: 0.006 }); bead(b, "cast", X + 0.02, shrink(slabOf, 0.01), 0.026, 0.011); bead(b, "cast", X + 0.02, shrink(slabOf, 0.044), 0.012, 0.006);
  // The rose in the middle lets air in over the fire: a disc with slots that turns on another.
  b.turned("cast", [X + 0.019, ...rose], [X + 0.03, ...rose], [[0, 0.108], [0.5, 0.108], [1, 0.1], [1, 0]], 32).turned("soot", [X + 0.03, ...rose], [X + 0.0315, ...rose], [[0, 0.088], [1, 0.088], [1, 0]], 24);
  const petal = (a) => [[0.034, -0.2], [0.078, -0.21], [0.081, 0], [0.078, 0.21], [0.034, 0.2]].map(([r, w]) => [rose[0] + r * cos(a + w), rose[1] + r * sin(a + w)]);
  b.cut("cast", "s", [X + 0.033, X + 0.041], disc(...rose, 0.09, 30), { holes: Array.from({ length: 6 }, (_, i) => petal((i * PI) / 3)), bevel: 0.002 });
  b.turned("worn", [X + 0.041, ...rose], [X + 0.056, ...rose], [[0, 0.02], [0.6, 0.018], [1, 0.01], [1, 0]], 12);
  { const a = 0.52, p = [rose[0] + 0.078 * cos(a), rose[1] + 0.078 * sin(a)]; b.turned("worn", [X + 0.04, ...p], [X + 0.074, ...p], [[0, 0.007], [0.4, 0.006], [0.6, 0.012], [0.9, 0.011], [1, 0]], 10); }
  b.shade = 1;
  for (const z of [-0.15, 0.15]) {
    const y = door.z + z;
    b.cut("iron", "s", [X + 0.018, X + 0.034], [[flap[1], y - 0.022], [d1 - 0.2, y - 0.013], [d1 - 0.17, y - 0.02], [d1 - 0.13, y], [d1 - 0.17, y + 0.02], [d1 - 0.2, y + 0.013], [flap[1], y + 0.022]], { bevel: 0.004 });
    b.turned("iron", [...flap, y - 0.031], [...flap, y + 0.031], [[0, 0.01], [0, 0.021], [0.1, 0.0225], [0.9, 0.0225], [1, 0.021], [1, 0.01]], 14).studs("worn", [0.09, 0.22, 0.35, 0.44].map((l) => [X + 0.034, d0 + l, y]), [1, 0, 0], 0.0115, 0.8);
  }
  // A latch that drops into its keeper, with a coil of wire for a handle that stays cool.
  b.cut("worn", "s", [X + 0.022, X + 0.034], bar([d1 - 0.2, door.z - 0.012], [d1 + 0.05, door.z + 0.022], 0.014, 0.011), { bevel: 0.003 }).studs("worn", [[X + 0.034, d1 - 0.19, door.z - 0.011]], [1, 0, 0], 0.014, 0.9);
  const gx = X + 0.092, gl2 = d1 - 0.035;
  b.pipe("worn", [[X + 0.02, gl2, door.z + 0.085], [gx, gl2, door.z + 0.085], [gx, gl2, door.z - 0.105], [X + 0.02, gl2, door.z - 0.105]], 0.0065, { bend: 0.025, n: 8 });
  b.pipe("steel", Array.from({ length: 9 * 13 + 1 }, (_, i) => { const a = (i * 2 * PI) / 9; return [gx + 0.0125 * cos(a), gl2 + 0.0125 * sin(a), door.z + 0.05 - (0.12 * i) / 117]; }), 0.0032, { bend: 0, n: 5 });
  // Behind it a plate full of holes takes the heat, a hand's breadth off on four distance pieces.
  const liner = rect(l0 - 0.27, l0 + 0.27, door.z - 0.172, door.z + 0.172, 0.035), Y = F1 - 0.012;
  b.shade = 0.36;
  b.cut("rust", "s", [Y - 0.011, Y], liner, { holes: Array.from({ length: 28 }, (_, i) => disc(l0 - 0.21 + (i % 7) * 0.07, door.z - 0.105 + Math.floor(i / 7) * 0.07, 0.0135, 8)) });
  b.shade = 0.5;
  for (const [l, z] of [[-0.24, -0.14], [0.24, -0.14], [-0.24, 0.14], [0.24, 0.14]]) b.rod("rust", [Y, l0 + l, door.z + z], [X, l0 + l, door.z + z], 0.011, 0.011, 8).studs("rust", [[Y - 0.011, l0 + l, door.z + z]], [-1, 0, 0], 0.015, 0.6);
  b.shade = 1;
  const leaf = put(b, "fireDoor");
  grab("door", leaf, [F1 + 0.07, l0, door.z], [0.14, door.w + 0.12, door.h + 0.08]);
  // The hole behind it is the same thing to the hand, wherever the door is.
  grab("door", null, [F1 - 0.02, l0, door.z], [0.08, door.w, door.h]).userData.skin = leaf;

  // The pile as it was thrown down: each piece looks for a low place and comes to rest on
  // what lies there already. They are drawn from below up to the last one that is left.
  const [p0, p1] = B.pile.s, [q0, q1] = B.pile.l, ends = [0], NS = 48, NL = 32, floor = new Float32Array(NS * NL).fill(DECK + 0.004);
  b = bench([0, 0, 0], 6);
  const under = (s, l) => max(0, min(NS - 1, Math.floor(((s - p0) / (p1 - p0)) * NS))) * NL + max(0, min(NL - 1, Math.floor(((l - q0) / (q1 - q0)) * NL)));
  for (let i = 0; i < PIECES; i++) {
    const h = (k) => dice(i, k), bark = h(10) > 0.22, long = 1.05 + 0.85 * h(1), w = bark ? 0.05 + 0.045 * h(4) : 0.05 + 0.03 * h(4), t = bark ? 0.036 + 0.036 * h(5) : 0.024 + 0.014 * h(5);
    let best = null;
    for (let k = 0; k < 7; k++) {
      const yaw = (h(20 + k) - 0.5) * (h(40) > 0.85 ? 0.62 : 0.26), room = (long / 2) * abs(sin(yaw)) + w + 0.01, m = p0 + 0.04 + long / 2 + h(50 + k) * (p1 - p0 - 0.08 - long), y = q0 + room + h(60 + k) * max(0.01, q1 - q0 - 2 * room);
      // Where it touches, in the two halves of its length.
      const touch = [[-1, 0], [-1, 0]];
      for (let x = -0.5; x <= 0.5; x += 0.04) for (const o of [-0.8, 0, 0.8]) { const z = floor[under(m + x * long * cos(yaw) - o * w * sin(yaw), y + x * long * sin(yaw) + o * w * cos(yaw))], u = x < 0 ? 0 : 1; if (touch[u][0] === -1 || z > touch[u][0] + (abs(x) > 0.12 ? 0 : 0.02)) touch[u] = [z, x * long]; }
      const [[z0, x0], [z1, x1]] = touch, tilt = max(-0.2, min(0.2, (z1 - z0) / max(0.15, x1 - x0))), rest = max(z0 - tilt * x0, z1 - tilt * x1), heap = rest + 0.12 * abs((y - (q0 + q1) / 2) / (q1 - q0));
      if (!best || heap < best.heap) best = { yaw, m, y, tilt, rest, heap };
    }
    const { yaw, m, y, tilt, rest } = best, down = bark && h(11) > 0.6;
    for (let x = -0.5; x <= 0.5; x += 0.02) for (let o = -1; o <= 1; o += 0.25) { const at = under(m + x * long * cos(yaw) - o * w * sin(yaw), y + x * long * sin(yaw) + o * w * cos(yaw)); floor[at] = max(floor[at], rest + tilt * x * long + t * (down ? 0.95 : sqrt(1 - o * o * 0.8)) * 0.92); }
    b.shade = 0.72 + 0.5 * h(9);
    placed(b, [m, y, rest + (down ? t : 0) + 0.002], { yaw, pitch: Math.atan(tilt), roll: (down ? PI : 0) + 0.16 * (h(8) - 0.5) }, () => slab(b, i, long, w, t, { bark, paints: ["bark", h(12) > 0.45 ? "split" : "fir"], n: 6 }));
    ends.push(b.count);
  }
  b.shade = 1;
  const pile = put(b, "fuel");
  grab("fuel", pile, [(p0 + p1) / 2, (q0 + q1) / 2, DECK + 0.42], [p1 - p0, q1 - q0 + 0.1, 0.86]);

  // The damper: a chain over two wheels, a ring at one end and a weight at the other.
  const cl = l0 - 1.1, ck = front + 0.2, cz = -0.32, cw = cl - 0.24;
  b = bench([ck, cl, cz], 5);
  // Links are longer than wide, each across the last. What has run over the wheel is not drawn.
  const LINK = 0.027, WHEEL = 0.985, chain = (sh, s, l, from, to) => { const start = sh.count; for (let z = from, i = 0; z < to; z += LINK, i++) { const u = (x, y) => (i % 2 ? [s, l + x, z + y] : [s + x, l, z + y]); sh.pipe("worn", [u(-0.0085, -0.008), u(-0.0085, 0.008), u(0, 0.0185), u(0.0085, 0.008), u(0.0085, -0.008), u(0, -0.0185)], 0.0032, { closed: true, bend: 0, n: 4 }); } const each = (sh.count - start) / Math.ceil((to - from) / LINK); return (mesh, moved) => mesh.geometry.setDrawRange(0, start + each * max(1, Math.round((WHEEL - moved - from) / LINK))); };
  b.ring("worn", [ck, cl, cz], [1, 0, 0], 0.05, 0.009, 28, 8);
  const pulled = chain(b, ck, cl, cz + 0.068, WHEEL + 0.27);
  const ring = put(b, "damperPull");
  grab("damper", ring, [ck, cl, cz + 0.12], [0.16, 0.2, 0.5]);
  b = bench([ck, cw, 0.1], 5);
  b.turned("cast", [ck, cw, 0.16], [ck, cw, 0.4], [[0, 0.03], [0.04, 0.048], [0.1, 0.052], [0.3, 0.052], [0.32, 0.055], [0.38, 0.055], [0.4, 0.052], [0.8, 0.05], [0.9, 0.03], [1, 0.014], [1, 0]], 20).ring("worn", [ck, cw, 0.418], [1, 0, 0], 0.02, 0.005, 14, 6);
  const hung = chain(b, ck, cw, 0.45, WHEEL + 0.02), weight = put(b, "damperWeight");
  const flat = S0 - 0.27, crank = [flat, chimney.l - 0.5, fl[1]];
  b = bench(crank, 5);
  b.cut("iron", "l", about(crank[1] - 0.015, 0.008), bar([flat, fl[1]], [flat, fl[1] + 0.36], 0.028, 0.018), { bevel: 0.003 }).turned("worn", [flat, crank[1] - 0.034, fl[1]], [flat, crank[1] - 0.022, fl[1]], [[0, 0], [0, 0.022], [1, 0.022]], 6).rod("worn", [flat, crank[1] - 0.036, fl[1] + 0.36], [flat, crank[1] - 0.002, fl[1] + 0.36], 0.009, 0.009, 8);
  const flue = put(b, "damperArm");
  later("damperWork", () => {
    const c = bench([0, 0, 0], 5), z = 1.0;
    // Two grooved wheels in a bracket on the brickwork.
    for (const l of [cl, cw]) {
      c.turned("cast", [ck - 0.045, l - 0.016, z], [ck - 0.045, l + 0.016, z], [[0, 0.02], [0, 0.057], [0.15, 0.057], [0.4, 0.044], [0.6, 0.044], [0.85, 0.057], [1, 0.057], [1, 0.02], [0, 0.02]], 24).rod("worn", [ck - 0.045, l - 0.034, z], [ck - 0.045, l + 0.034, z], 0.011, 0.011, 8);
      for (const k of both) c.cut("iron", "l", about(l + k * 0.026, 0.005), bar([ck - 0.045, z], [ck - 0.045, z + 0.062], 0.02, 0.02, 5), { bevel: 0.002 });
    }
    c.block("iron", [front - 0.045, ck + 0.01], about((cl + cw) / 2, 0.185), [z + 0.05, z + 0.068], 0.005).cut("iron", "l", about((cl + cw) / 2, 0.009), [[front - 0.032, z - 0.1], [front - 0.01, z - 0.1], [ck - 0.03, z + 0.04], [ck - 0.03, z + 0.055], [front - 0.032, z + 0.055]], { bevel: 0.002 });
    c.block("iron", [front - 0.045, front - 0.03], about((cl + cw) / 2, 0.05), [TOP - 0.02, z + 0.06], 0.004).block("iron", [front - 0.16, front - 0.03], about((cl + cw) / 2, 0.05), [TOP + 0.01, TOP + 0.026], 0.004).studs("worn", both.map((k) => [front - 0.12, (cl + cw) / 2 + k * 0.03, TOP + 0.026]), [0, 0, 1], 0.012, 0.8);
    // Along the setting to the flue, held up by two eyes.
    for (const s of [48.8, 46.4]) c.rod("iron", [s, cl, TOP - 0.02], [s, cl, z + 0.03], 0.011, 0.011, 8).ring("iron", [s, cl, z + 0.05], [1, 0, 0], 0.024, 0.006, 12, 5).turned("iron", [s, cl, TOP + 0.004], [s, cl, TOP + 0.025], [[0, 0.045], [0.5, 0.04], [1, 0.016]], 12);
    c.pipe("worn", [[ck - 0.045, cl, z + 0.05], [flat + 0.05, cl, z + 0.05]], 0.006, { n: 6 });
    c.pipe("worn", [[flat + 0.05, cl, z + 0.05], [flat, chimney.l - 0.52, fl[1] + 0.36]], 0.006, { n: 6 });
    // The fireman's irons hang and lean on the bricks beside the front, points on the plates.
    const w = S1 + 0.02;
    // Two hooks in a strip of iron carry the bar and the hoe.
    c.block("iron", [w - 0.002, w + 0.008], [l0 + 1.4, l0 + 1.66], about(0.2, 0.016), 0.002).studs("worn", [1.42, 1.53, 1.64].map((l) => [w + 0.008, l0 + l, 0.2]), [1, 0, 0], 0.01, 0.8);
    for (const l of [1.465, 1.585]) c.pipe("iron", [[w + 0.004, l0 + l, 0.2], [w + 0.055, l0 + l, 0.185], [w + 0.07, l0 + l, 0.225]], 0.006, { bend: 0.02, n: 7 });
    const tool = (l, foot, tall, make) => placed(c, [w + foot, l0 + l, DECK + 0.012], { pitch: Math.atan2(foot - 0.05, tall) }, make);
    // Drawn upright, from the point at 0 to the ring on top.
    const iron = (long) => c.rod("worn", [0, 0, 0.1], [0, 0, long], 0.0115, 0.0125, 10).ring("worn", [0, 0, long + 0.045], [1, 0, 0], 0.044, 0.0095, 22, 7);
    tool(1.465, 0.3, 1.86, () => { iron(1.86); c.surface("worn", [[0, 0.03, 0.002], [0.06, 0.03, 0.008], [0.13, 0.013, 0.012], [0.2, 0.0115, 0.0115]].map(([z, x, t]) => Array.from({ length: 13 }, (_, j) => { const a = ((j % 12) * PI) / 6; return [t * sin(a), x * cos(a), z]; }))); });
    tool(1.585, 0.33, 1.8, () => { iron(1.8); c.pipe("worn", [[0, 0, 0.13], [0, 0, 0.045], [0.05, 0, 0.03]], 0.0115, { bend: 0.03 }).cut("worn", "s", [0.044, 0.052], [[-0.1, -0.005], [0.1, -0.005], [0.092, 0.07], [0.03, 0.085], [-0.03, 0.085], [-0.092, 0.07]], { bevel: 0.002 }); });
    // The shovel: a pan of plate with its sides turned up, straps up the handle, and a D.
    tool(1.25, 0.31, 1.2, () => {
      const pan = [0, 0.03, 0.12, 0.22, 0.3, 0.335], row = (k) => Array.from({ length: 13 }, (_, j) => { const x = j / 6 - 1, wide = 0.122 + 0.014 * (k / 5), e = abs(x) ** 6; return [0.012 * k * 0.6 + 0.05 * e * (0.4 + 0.12 * k) + (k === 5 ? 0.045 * (1 - 0.3 * x * x) : 0), wide * x * (1 - 0.02 * e), pan[k] + (k === 0 ? 0.022 * (1 - x * x) * -1 + 0.022 : 0)]; });
      c.shade = 1.1; c.surface("worn", [0, 1, 2, 3, 4, 5].map(row)); c.shade = 1;
      c.pipe("ash", [[0.028, 0, 0.3], [0.05, 0, 0.44], [0.02, 0, 0.66], [0, 0, 1.02]], 0.0165, { bend: 0.16, n: 10 });
      for (const k of both) c.pipe("worn", [[0.028 + k * 0.012, 0, 0.24], [0.034 + k * 0.017, 0, 0.36], [0.046 + k * 0.016, 0, 0.5]], 0.0065, { n: 6 });
      c.pipe("ash", [[0, 0, 1.01], [0, -0.05, 1.05], [0, -0.055, 1.13]], 0.0125, { bend: 0.03, n: 8 }).pipe("ash", [[0, 0, 1.01], [0, 0.05, 1.05], [0, 0.055, 1.13]], 0.0125, { bend: 0.03, n: 8 }).rod("ash", [0, -0.066, 1.13], [0, 0.066, 1.13], 0.0145, 0.0145, 10);
    });
    // Iron plates before the fire, four of them, no longer quite even.
    for (const [i, j] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
      const s = [front + 0.06 + i * 0.547, front + 0.601 + i * 0.547], l = [l0 - 0.8 + j * 0.802, l0 - 0.002 + j * 0.802], t = [0.0095, 0.011, 0.012, 0.0085][i * 2 + j];
      c.shade = [0.8, 0.95, 0.72, 0.86][i * 2 + j];
      c.block("worn", s, l, [DECK, DECK + t], 0.003);
      c.shade = 0.7;
      c.studs("iron", [[0.05, 0.05], [0.49, 0.05], [0.05, 0.75], [0.49, 0.75]].map(([x, y]) => [s[0] + x, l[0] + y, DECK + t]), [0, 0, 1], 0.015, 0.28);
    }
    c.shade = 1;
    // A bucket of water stands below the damper, for hot ashes and feet.
    const u = [front + 0.19, l0 - 1.55], pail = [[0, 0], [0, 0.105], [0.02, 0.109], [0.04, 0.106], [0.93, 0.142], [0.95, 0.147], [1, 0.147], [1, 0.14], [0.94, 0.138]];
    c.turned("tin", [...u, DECK + 0.004], [...u, DECK + 0.284], pail, 28).turned("tin", [...u, DECK + 0.095], [...u, DECK + 0.102], [[0, 0.121], [0.3, 0.124], [1, 0.121]], 28); c.shade = 0.9; c.turned("soot", [...u, DECK + 0.21], [...u, DECK + 0.216], [[0, 0.131], [1, 0.131], [1, 0]], 24); c.shade = 1;
    for (const k of both) c.block("tin", about(u[0], 0.018), about(u[1] + k * 0.144, 0.005), [DECK + 0.235, DECK + 0.3], 0.002);
    c.pipe("worn", Array.from({ length: 11 }, (_, i) => { const a = (i * PI) / 10; return [u[0] + 0.118 * sin(a) + 0.03, u[1] + 0.149 * cos(a), DECK + 0.288 + 0.02 * sin(a)]; }), 0.0036, { n: 6, bend: 0.02 });
    // Rubbish of the pile: bark and splinters on the wharf around it.
    const next = random(1234);
    for (let i = 0; i < 90; i++) {
      const s = p0 - 0.12 + (p1 - p0 + 0.24) * next(), l = next() > 0.35 ? q1 - 0.12 + 0.3 * next() ** 1.5 : q0 + (q1 - q0) * next(), long = 0.03 + 0.11 * next() ** 2;
      c.shade = 0.6 + 0.8 * next();
      placed(c, [s, l, DECK + 0.004 + 0.006 * next()], { yaw: 6.3 * next(), pitch: 0.12 * (next() - 0.5) }, () => c.box(i % 3 ? "bark" : "split", about(0, long), about(0, 0.006 + 0.014 * next()), [0, 0.004 + 0.007 * next()]));
    }
    c.shade = 1;
    return c;
  });
  // Behind and beside the setting: what is needed now and then.
  later("boilerYard", () => {
    const c = bench([0, 0, 0], 5);
    // A butt for water behind the brickwork.
    const u = [44.28, -11.42], n = 18, h = 0.84, r = (k) => 0.215 + 0.05 * sin(PI * (0.08 + 0.84 * k));
    for (let i = 0; i < n; i++) { const a = [i, i + 1].map((j) => (j * 2 * PI) / n), spot = (k, w) => [u[0] + r(k) * cos(w), u[1] + r(k) * sin(w), DECK + h * k]; c.shade = 0.7 + 0.45 * dice(i, 5); c.along = "z"; c.surface("oak", [a[0] + 0.012, a[1] - 0.012].map((w) => Array.from({ length: 9 }, (_, k) => spot(k / 8, w)))); c.along = null; }
    c.shade = 0.4;
    c.turned("oak", [...u, DECK], [...u, DECK + h - 0.002], [[0, 0.225], [0.25, 0.25], [0.5, 0.258], [0.75, 0.25], [1, 0.222], [1, 0.205], [0.93, 0.21]], 30); c.shade = 0.7; c.turned("soot", [...u, DECK + 0.7], [...u, DECK + 0.71], [[0, 0.24], [1, 0.24], [1, 0]], 24);
    c.shade = 1;
    for (const k of [0.05, 0.27, 0.73, 0.95]) c.turned("iron", [...u, DECK + h * k - 0.018], [...u, DECK + h * k + 0.018], [[0, r(k - 0.02) + 0.001], [0.05, r(k - 0.02) + 0.004], [0.95, r(k + 0.02) + 0.004], [1, r(k + 0.02)]], 32);
    // Spare bars for the grate lean on the back wall.
    for (let i = 0; i < 6; i++) placed(c, [S0 - 0.22 + 0.012 * (i % 2), -9.35 + i * 0.075, DECK + 0.005], { pitch: -0.25 - 0.02 * dice(i) }, () => { c.shade = 0.7 + 0.5 * dice(i, 3); c.cut(i % 3 ? "cast" : "rust", "l", about(0, 0.011), [[-0.02, 0], [0.02, 0], [0.028, 0.12], [0.036, 0.4], [0.028, 0.68], [0.02, 0.8], [-0.02, 0.8]], { bevel: 0.003 }).box("cast", [-0.02, 0.02], about(0, 0.02), [0.02, 0.05]).box("cast", [-0.02, 0.02], about(0, 0.02), [0.75, 0.78]); });
    // Fire bricks for the next repair.
    for (let i = 0; i < 26; i++) { const row = Math.floor(i / 8), k = i % 8; c.shade = 1.1 + 0.6 * dice(i, 8); placed(c, [44.36 + 0.02 * dice(i, 2), -10.98 + (k % 4) * 0.119 + 0.01 * dice(i, 4), DECK + 0.001 + row * 0.068], { yaw: 0.05 * (dice(i) - 0.5) }, () => c.block(dice(i, 9) > 0.4 ? "brick" : "dust", k < 4 ? [-0.17, -0.06] : [-0.05, 0.06], about(0, 0.055), [0, 0.064], 0.004)); }
    c.shade = 1;
    // The barrow for slabs stands on its nose against the south side.
    placed(c, [45.87, L0 - 0.2, DECK + 0.05], { yaw: PI / 2, pitch: 1.44 }, () => {
      // Drawn as it runs: the wheel at 0, handles to s 1.75, the bed on top.
      for (const k of both) c.cut("grey", "z", [0.16, 0.205], [[-0.05, k * 0.075 - 0.02], [1.2, k * 0.24 - 0.022], [1.72, k * 0.27 - 0.016], [1.72, k * 0.27 + 0.016], [1.2, k * 0.24 + 0.022], [-0.05, k * 0.075 + 0.02]], { bevel: 0.005 }).cut("grey", "l", about(k * 0.225, 0.019), [[0.98, 0.17], [1.06, 0.17], [1.09, -0.04], [1.05, -0.04]], { bevel: 0.005 });
      for (let i = 0; i < 6; i++) { const s = 0.3 + i * 0.135, w = 0.13 + s * 0.13; c.shade = 0.7 + 0.5 * dice(i, 6); c.block("grey", [s, s + 0.115], about(0, w), [0.205, 0.226], 0.004); }
      c.shade = 1;
      c.block("grey", [1.0, 1.05], about(0, 0.22), [0.0, 0.04], 0.005);
      c.turned("grey", [0, -0.028, 0.12], [0, 0.028, 0.12], [[0, 0.03], [0, 0.17], [1, 0.17], [1, 0.03]], 24).turned("iron", [0, -0.03, 0.12], [0, 0.03, 0.12], [[0, 0.17], [0, 0.178], [1, 0.178], [1, 0.17]], 28).rod("iron", [0, -0.1, 0.12], [0, 0.1, 0.12], 0.012, 0.012, 8);
      for (const k of both) c.block("iron", [-0.03, 0.03], about(k * 0.08, 0.004), [0.1, 0.205], 0.002);
    });
    return c;
  });
  // Needle and water.
  const [ps, pl, pz] = B.gauge, G = 0.15;
  kit.label(dial(80), [ps + 0.006, pl, pz], [0, 1, 0], [0, 0, 1], 2 * G, 2 * G);
  b = bench([ps + 0.012, pl, pz], 6);
  // A hand with a spade, and its tail.
  b.cut("soot", "s", [ps + 0.0115, ps + 0.0135], [[pl - 0.007, pz - 0.05], [pl + 0.007, pz - 0.05], [pl + 0.0035, pz + G * 0.5], [pl + 0.011, pz + G * 0.57], [pl, pz + G * 0.8], [pl - 0.011, pz + G * 0.57], [pl - 0.0035, pz + G * 0.5]]);
  b.turned("soot", [ps + 0.006, pl, pz], [ps + 0.017, pl, pz], [[0, 0.012], [1, 0.009]], 12, 3);
  const hand = put(b, "gaugeHand"), [gs, gl, gz] = B.glass;
  b = bench([ps, pl, pz], 5);
  b.turned("brass", [ps - 0.075, pl, pz], [ps + 0.018, pl, pz], [[0, 0], [0, G * 0.9], [0.2, G + 0.01], [0.82, G + 0.012], [0.9, G + 0.026], [1, G + 0.017], [1, G - 0.002], [0.86, G - 0.004]], 48).ring("brass", [ps + 0.012, pl, pz], [1, 0, 0], G + 0.02, 0.005, 48, 6);
  b.turned("brass", [ps - 0.03, pl, pz - G - 0.03], [ps - 0.03, pl, pz - G + 0.01], [[0, 0.011], [0.4, 0.013], [0.45, 0.02], [1, 0.02]], 8, 1);
  grab("gauge", put(b, "gaugeCase"), B.gauge, [0.12, 0.34, 0.34]);
  b = bench([gs - 0.03, gl, gz - 0.155], 6);
  b.rod("water", [gs - 0.03, gl, gz - 0.155], [gs - 0.03, gl, gz + 0.155], 0.0095, 0.0095, 12);
  const water = put(b, "water");
  // The mounts of the glass with their guards, and the three gauge cocks.
  const col = gl + 0.1;
  b = bench([gs, gl, gz], 5);
  for (const w of both) {
    const z = gz + w * 0.19;
    b.turned("brass", [gs - 0.03, col - 0.03, z], [gs - 0.03, gl - 0.016, z], [[0, 0.026], [0.2, 0.026], [0.26, 0.014], [0.6, 0.014], [0.66, 0.022], [1, 0.02]], 12, 3).turned("brass", [gs - 0.03, gl, z - 0.03], [gs - 0.03, gl, z + 0.03], [[0, 0.014], [0.3, 0.021], [0.7, 0.021], [1, 0.014]], 6, 1);
    b;
    // The cock of each mount, with a cross handle.
    b.turned("brass", [gs - 0.03, gl + 0.034, z], [gs + 0.004, gl + 0.034, z], [[0, 0.012], [0.7, 0.012], [0.75, 0.008], [1, 0.008], [1, 0]], 10).block("walnut", [gs + 0.002, gs + 0.012], about(gl + 0.034, 0.007), about(z, 0.026), 0.003);
    b.turned("brass", [gs - 0.03, gl, z - w * 0.012], [gs - 0.03, gl, z - w * 0.036], [[0, 0.019], [0.75, 0.019], [1, 0.015]], 6, 3).turned("brass", [gs - 0.03, gl, z + w * 0.03], [gs - 0.03, gl, z + w * 0.046], [[0, 0.013], [0.7, 0.013], [1, 0.008]], 6, 3);
    // Guard rods between two rims.
    b.cut("brass", "z", about(z - w * 0.012, 0.0025), disc(gs - 0.022, gl, 0.034, 20), { holes: [disc(gs - 0.03, gl, 0.0185, 12).reverse()] });
    if (w > 0) for (const [s, x] of [[0.004, -0.02], [0.004, 0.02], [-0.03, -0.03], [-0.03, 0.03]]) b.rod("brass", [gs + s, gl + x, gz - 0.19], [gs + s, gl + x, gz + 0.19], 0.0032, 0.0032, 6);
  }
  const mounts = put(b, "glassMounts");
  b = bench([gs, col, gz], 5);
  for (const j of [0, 1, 2]) {
    const z = gz - 0.13 + 0.13 * j, l = col + 0.045;
    b.turned("brass", [gs - 0.03, l, z], [gs - 0.03, l + 0.09, z], [[0, 0.018], [0.15, 0.018], [0.22, 0.011], [0.6, 0.011], [0.66, 0.018], [0.95, 0.018], [1, 0.01]], 10, 3).pipe("brass", [[gs - 0.03, l + 0.07, z], [gs + 0.005, l + 0.075, z], [gs + 0.02, l + 0.075, z - 0.035]], 0.0075, { bend: 0.02, n: 8 });
    b.rod("bright", [gs - 0.03, l + 0.085, z], [gs - 0.03, l + 0.102, z], 0.006, 0.006, 8).turned("walnut", [gs - 0.03, l + 0.1, z], [gs - 0.03, l + 0.135, z], [[0, 0.008], [0.12, 0.016], [0.35, 0.02], [0.7, 0.0195], [0.9, 0.014], [1, 0.006], [1, 0]], 14).turned("brass", [gs - 0.03, l + 0.004, z], [gs - 0.03, l + 0.018, z], [[0, 0.02], [1, 0.02], [1, 0]], 6);
  }
  const cocks = put(b, "gaugeCocks");
  grab("glass", mounts, [gs, gl - 0.005, gz], [0.12, 0.13, 0.44]);
  grab("tryCocks", cocks, [gs, gl + 0.22, gz], [0.12, 0.17, 0.42]);
  f.jobs.push(() => {
    const c = bench([0, 0, 0]);
    c.rod("white", [gs - 0.03, gl, gz - 0.17], [gs - 0.03, gl, gz + 0.17], 0.0135, 0.0135, 14, 0);
    const tube = put(c, "glassTube", undefined, millMaterial(kit.uniforms, null, 1, true));
    tube.renderOrder = 1;
    f.fine.push(tube);
  });

  // The lever of the safety valve lies on its stem, with a ball to hold it down.
  const vs = 49.25, vz = top + 0.4;
  b = bench([vs, l0 - 0.12, vz], 7);
  // Flat iron with notches filed in its upper edge, so that the weight cannot creep.
  const notch = Array.from({ length: 11 }, (_, i) => l0 + 0.6 - i * 0.026).flatMap((l) => [[l + 0.004, vz + 0.0125], [l, vz + 0.008], [l - 0.004, vz + 0.0125]]);
  b.cut("bright", "s", about(vs, 0.0065), [[l0 - 0.13, vz - 0.016], [l0 - 0.1, vz - 0.02], [l0 + 0.02, vz - 0.02], [l0 + 0.62, vz - 0.011], [l0 + 0.625, vz + 0.0125], ...notch, [l0 + 0.02, vz + 0.02], [l0 - 0.1, vz + 0.02], [l0 - 0.13, vz + 0.016], [l0 - 0.139, vz]], { bevel: 0.0015 });
  const wl0 = l0 + 0.53;
  b.turned("cast", [vs, wl0, vz - 0.235], [vs, wl0, vz - 0.045], [[0, 0], [0.01, 0.03], [0.1, 0.058], [0.28, 0.079], [0.48, 0.086], [0.68, 0.079], [0.88, 0.056], [0.95, 0.034], [0.97, 0.026], [1, 0.026], [1, 0]], 28).pipe("worn", [[vs, wl0, vz - 0.05], [vs - 0.016, wl0, vz - 0.03], [vs - 0.016, wl0, vz + 0.012], [vs, wl0, vz + 0.019], [vs + 0.016, wl0, vz + 0.012], [vs + 0.016, wl0, vz - 0.03], [vs, wl0, vz - 0.05]], 0.0055, { bend: 0.012, n: 7 });
  b.turned("bright", [vs, l0, vz - 0.075], [vs, l0, vz - 0.012], [[0, 0.011], [0.7, 0.011], [1, 0.004]], 12, 1).rod("worn", [vs - 0.018, l0, vz - 0.004], [vs + 0.018, l0, vz - 0.004], 0.006, 0.006, 8);
  const safety = put(b, "safety");
  // Lever of the whistle, and the two cords.
  const [ws, wl, wz] = B.whistle;
  b = bench([ws + 0.03, wl, wz - 0.09], 6);
  b.cut("brass", "l", about(wl, 0.006), [...bar([ws + 0.042, wz - 0.088], [ws + 0.24, wz - 0.06], 0.013, 0.009)], { bevel: 0.002 }).ring("worn", [ws + 0.24, wl, wz - 0.048], [1, 0, 0], 0.012, 0.0028, 12, 5);
  const trill = put(b, "whistleLever"), eye = [ws + 0.24, wl, wz + 0.62];
  const [fs, fz, fh] = cord;
  later("cordFront", () => {
    const c = bench([0, 0, 0], 6), high = wz + 0.62;
    c.pipe("rope", [[ws + 0.24, wl, wz - 0.06], eye, [fs - 0.02, fz, high + 0.02], [fs, fz, high], [fs, fz, fh + 0.5]], 0.0055, { bend: 0.03, n: 6 });
    // Eyes hang from the roof of the lean-to on wires.
    for (const p of [eye, [fs, fz, high + 0.02], [48.3, (wl + fz) / 2, high + 0.02]]) c.ring("iron", p, [1, 0, 0], 0.024, 0.006, 12, 5).rod("iron", [p[0], p[1], p[2] + 0.024], [p[0], p[1], 3.87 + (p[1] + 6.4) * 0.274], 0.004, 0.004, 6);
    return c;
  });
  b = bench([fs, fz, fh], 6);
  b.rod("rope", [fs, fz, fh + 0.1], [fs, fz, fh + 0.56], 0.0065, 0.0065, 7).ball("rope", [fs, fz, fh + 0.13], 0.014, 6).turned("ash", [fs, fz, fh - 0.03], [fs, fz, fh + 0.1], [[0, 0.013], [0.15, 0.02], [0.5, 0.022], [0.85, 0.018], [1, 0.01]], 14, 1);
  const pull = put(b, "whistlePullFire");
  grab("whistle", pull, [fs, fz, fh + 0.14], [0.14, 0.14, 0.46]);

  // What the plug leaves when it melts: made when it happens.
  let mess = null, out = 0;
  const drown = () => {
    const c = bench([0, 0, 0], 5), g = DECK + 0.0135, e = [front + 0.1, l0];
    let n = 23;
    const chance = () => (n = (n * 16807) % 2147483647) / 2147483647;
    // Water ran out under the door over the plates and the wharf, and took the ash along.
    const pool = (paint, s, l, a, w, z, shade) => { c.shade = shade; c.face(paint, ...Array.from({ length: 26 }, (_, i) => { const q = (i * 2 * PI) / 26, r = 1 + 0.13 * sin(q * 3 + l) + 0.09 * sin(q * 5 + s) + 0.05 * sin(q * 8); return [max(front + 0.055, s + a * r * cos(q)), l + w * r * sin(q), z]; })); };
    pool("soot", e[0] + 0.52, e[1] - 0.05, 0.66, 0.72, g, 1);
    pool("dust", e[0] + 0.34, e[1] + 0.02, 0.46, 0.52, g + 0.0015, 0.45);
    pool("soot", e[0] + 0.24, e[1] - 0.1, 0.27, 0.36, g + 0.003, 1.4);
    c.shade = 1;
    // A bank of it below the door, wet and grey.
    const bank = (x, y) => max(0, 1 - x) ** 1.4 * max(0, 1 - y * y) * (0.17 + 0.035 * sin(x * 13 + y * 9) + 0.025 * sin(y * 17));
    c.shade = 0.6;
    c.surface("dust", Array.from({ length: 11 }, (_, i) => Array.from({ length: 17 }, (_, j) => { const x = i / 10, y = j / 8 - 1; return [front + 0.055 + 0.42 * x, l0 + 0.4 * y * (1 - 0.25 * x), g + 0.003 + bank(x, y)]; })));
    c.shade = 1;
    for (let i = 0; i < 46; i++) { const x = chance() ** 1.5, y = 2 * chance() - 1; c.lump(i % 3 ? "soot" : "dust", [front + 0.08 + 0.95 * x, l0 + 0.6 * y * (0.6 + 0.5 * x), g + 0.006 + bank(x * 2, y)], 0.01 + 0.022 * chance(), chance); }
    // Half burnt slabs that came out with the water.
    for (const [s, l, w, long] of [[0.3, -0.16, 0.5, 0.42], [0.42, 0.22, -0.7, 0.34], [0.72, 0.02, 1.2, 0.27]]) c.turned("soot", [front + s, l0 + l, g + 0.045], [front + s + long * cos(w), l0 + l + long * sin(w), g + 0.03], [[0, 0], [0, 0.022], [0.3, 0.035], [0.7, 0.03], [1, 0.015], [1, 0]], 7);
    // The sill is streaked where it ran over.
    for (let i = 0; i < 7; i++) { const l = l0 - 0.27 + 0.09 * i, w = 0.012 + 0.014 * chance(); c.shade = 0.5 + 0.4 * chance(); c.face("dust", [F1 + 0.036, l - w, HOLE.z[0] - 0.045], [F1 + 0.036, l + w, HOLE.z[0] - 0.045], [F1 + 0.036, l + w * 0.4, DECK + 0.1 + 0.1 * chance()], [F1 + 0.036, l - w * 0.4, DECK + 0.1]); }
    mess = put(c, "wetAsh");
    f.fine.push(mess);
  };
  const donkey = feedPump(f);
  // Where the main pipe leaves the dome.
  const lights = place([front + 0.3, l0, door.z + 0.12]);
  let level = 0.5;
  return {
    f, places: {
      safety: place([vs, l0, vz + 0.05]), whistle: place([ws, wl, wz + 0.2]), firedoor: place([front + 0.05, l0, door.z]), pump: place(B.pump.at).setY(DECK + 0.55),
    },
    show(mill, time, dt, ease) {
      const { boiler, ctl } = mill, dead = mill.wrecked?.where === "boiler";
      if (dead && !mess) drown();
      if (mess && dead !== !!out) mess.visible = dead;
      out = dead ? 1 : 0;
      const glow = dead ? 0 : boiler.fire?.glow ?? 0;
      leaf.rotation.y += ((dead ? -2.25 : ctl.door ? -1.95 : 0) - leaf.rotation.y) * ease;
      // One hinge gave way, and it hangs askew.
      leaf.rotation.z = dead ? -0.075 : 0;
      const wide = min(1, abs(leaf.rotation.y) / 1.2), pull1 = 0.26 * (ctl.damper ? 1 : 0);
      ring.position.y += (cz - pull1 - ring.position.y) * ease * 0.7;
      weight.position.y = 0.1 + cz - ring.position.y;
      pulled(ring, ring.position.y - cz);
      hung(weight, cz - ring.position.y);
      flue.rotation.z = 0.55 - ((cz - ring.position.y) / 0.26) * 1.1;
      const kg = boiler.pile ?? 0, shown = kg <= 0 ? 0 : max(1, min(PIECES, Math.round(kg / EACH)));
      if (pile.geometry.drawRange.count !== ends[shown]) pile.geometry.setDrawRange(0, ends[shown]);
      hand.rotation.x = -needle(boiler.pressure);
      const shake = mill.busy ? 0.008 * sin(time * 9) + 0.007 * sin(time * 13.7) : 0;
      level = min(1, max(0.001, (boiler.water ?? 0) + shake));
      water.scale.y = level;
      const blown = boiler.popped ? 0.03 + 0.012 * sin(time * 47) : 0;
      safety.rotation.x += (blown - safety.rotation.x) * ease;
      const blow = ctl.whistle ? 1 : 0;
      pull.position.y += (fh - 0.07 * blow - pull.position.y) * ease;
      trill.rotation.z += (0.3 * max(blow, boiler.whistle ?? 0) - trill.rotation.z) * ease;
      donkey(boiler, ctl, ease);
      // The fire shows through the open door and a little below the grate.
      for (const uniforms of burning) { uniforms.power.value = max(0.012, min(1.15, 1.05 * sqrt(glow))); uniforms.time.value = time; }
      kit.uniforms.firePower.value = glow * (0.02 + 0.34 * wide) * (0.9 + 0.12 * sin(time * 8.1) + 0.1 * sin(time * 21));
      kit.uniforms.fire.value.copy(lights).applyMatrix4(kit.group.matrixWorld);
    },
  };
}

// A donkey pump: a small steam cylinder and a plunger in one line on a bed, a yoke between
// them, and a fly wheel that carries both over their dead points.
function feedPump(f) {
  const { put, grab, later } = f, [ps, pl] = B.pump.at, z0 = DECK, z = z0 + 0.52, arm = 0.055, w = ps + 0.02, wl = pl + 0.2;
  const sc = [ps - 0.42, ps - 0.2], pc = [ps + 0.24, ps + 0.42], el = pl - 0.122, off = 0.019, reach = 0.155, lead = PI / 2 + 0.35, rise = [pc[1] - 0.05, pl];
  let b = bench([0, 0, 0], 5);
  // It stands on a pier of brick with a cap of stone.
  b.shade = 0.6;
  b.box("mortar", about(ps, 0.49), about(pl, 0.15), [z0, z0 + 0.19]);
  b.shade = 1;
  b.block("stone", about(ps, 0.525), about(pl, 0.185), [z0 + 0.19, z0 + 0.246], 0.012);
  // The bed is a hollow casting with a lip round its foot.
  b.cut("castGreen", "z", [z0 + 0.246, z0 + 0.264], rect(ps - 0.49, ps + 0.49, pl - 0.145, pl + 0.145, 0.03), { bevel: 0.006 }).cut("castGreen", "z", [z0 + 0.26, z0 + 0.306], rect(ps - 0.46, ps + 0.46, pl - 0.115, pl + 0.115, 0.03), { bevel: 0.006 }).cut("castGreen", "z", [z0 + 0.304, z0 + 0.32], rect(ps - 0.475, ps + 0.475, pl - 0.13, pl + 0.13, 0.03), { bevel: 0.006 });
  // Steam cylinder in strips of walnut under two brass bands, between flanged heads.
  b.turned("cast", [sc[0], pl, z], [sc[1], pl, z], [[0, 0], [0, 0.05], [0.03, 0.062], [0.05, 0.07], [0.05, 0.1], [0.115, 0.1], [0.12, 0.097], [0.125, 0.1], [0.19, 0.1], [0.19, 0.07], [0.81, 0.07], [0.81, 0.1], [0.875, 0.1], [0.88, 0.097], [0.885, 0.1], [0.95, 0.1], [0.95, 0.06], [1, 0.055], [1, 0]], 30);
  staves(b, "walnut", [sc[0] + 0.043, sc[1] - 0.043], [pl, z], 0.068, 0.084, 18);
  for (const s of [sc[0] + 0.062, sc[1] - 0.062]) band(b, "brass", s, [pl, z], 0.0835, 0.012, 0.0025);
  b.cut("castGreen", "s", [pc[0], pc[1] - 0.09], disc(pl, z, 0.058, 24), { bevel: 0.004 });
  // Feet of both, and the two bearings of the shaft.
  const foot = (s, half, wide, up, paint = "castGreen") => b.cut(paint, "s", about(s, half), [[pl - wide, z0 + 0.318], [pl + wide, z0 + 0.318], [pl + wide, z0 + 0.334], [pl + wide * 0.62, z0 + 0.35], [pl + wide * 0.5, up], [pl - wide * 0.5, up], [pl - wide * 0.62, z0 + 0.35], [pl - wide, z0 + 0.334]], { bevel: 0.003 }).studs("worn", both.map((k) => [s, pl + k * wide * 0.8, z0 + 0.335]), [0, 0, 1], 0.011, 0.9);
  foot(sc[0] + 0.03, 0.018, 0.1, z - 0.075); foot(sc[1] - 0.03, 0.018, 0.1, z - 0.075); foot(pc[0] + 0.045, 0.02, 0.1, z - 0.045);
  for (const l of [pl - 0.078, wl - 0.055]) {
    b.cut("castGreen", "l", about(l, 0.013), [[w - 0.075, z0 + 0.318], [w + 0.075, z0 + 0.318], [w + 0.07, z0 + 0.338], [w + 0.034, z0 + 0.37], [w + 0.034, z], [w - 0.034, z], [w - 0.034, z0 + 0.37], [w - 0.07, z0 + 0.338]], { bevel: 0.003 });
    b.cut("castGreen", "l", about(l, 0.012), [[w - 0.034, z + 0.002], [w + 0.034, z + 0.002], [w + 0.034, z + 0.012], ...Array.from({ length: 7 }, (_, i) => [w + 0.026 * cos((i * PI) / 6), z + 0.012 + 0.022 * sin((i * PI) / 6)]), [w - 0.034, z + 0.012]], { bevel: 0.002 });
    b.turned("bronze", [w, l - 0.018, z], [w, l + 0.018, z], [[0, 0.016], [0, 0.023], [1, 0.023], [1, 0.016]], 16);
    for (const k of both) b.studs("worn", [[w + k * 0.029, l, z + 0.013], [w + k * 0.06, l, z0 + 0.342]], [0, 0, 1], 0.0065, 1.1);
  }
  // Two bars tie the cylinder to the pump.
  for (const k of both) { b.rod("bright", [sc[1] - 0.03, pl + k * 0.052, z + 0.052], [pc[0] + 0.03, pl + k * 0.052, z + 0.052], 0.0065, 0.0065, 8); b.turned("worn", [sc[1] - 0.012, pl + k * 0.052, z + 0.052], [sc[1] + 0.002, pl + k * 0.052, z + 0.052], [[0, 0.013], [1, 0.013], [1, 0]], 6).turned("worn", [pc[0] - 0.012, pl + k * 0.052, z + 0.052], [pc[0], pl + k * 0.052, z + 0.052], [[0, 0], [0, 0.013], [1, 0.013]], 6); }
  // Valve chamber of the pump with its caps, and the air vessel on top.
  const up = (h) => [...rise, z + h];
  b.turned("castGreen", up(-0.17), up(0.165), [[0, 0], [0, 0.078], [0.055, 0.078], [0.06, 0.056], [0.2, 0.056], [0.28, 0.066], [0.66, 0.066], [0.74, 0.056], [0.9, 0.056], [0.905, 0.078], [1, 0.078], [1, 0]], 26);
  b.turned("copper", up(0.165), up(0.375), [[0, 0.078], [0.06, 0.078], [0.065, 0.034], [0.13, 0.029], [0.18, 0.032], [0.27, 0.047], [0.4, 0.06], [0.55, 0.0655], [0.7, 0.063], [0.82, 0.053], [0.91, 0.037], [0.97, 0.019], [0.975, 0.013], [1, 0.013], [1, 0]], 32).turned("brass", up(0.37), up(0.385), [[0, 0.01], [0.6, 0.01], [1, 0.005], [1, 0]], 6);
  const body = put(b, "pump");
  // Crank shaft with the wheel and the eccentric, and the yoke that slides on its pin.
  b = bench([w, pl, z], 6);
  b.rod("bright", [w, pl - 0.142, z], [w, pl - 0.012, z], 0.015, 0.015, 14).rod("bright", [w, pl + 0.012, z], [w, wl + 0.036, z], 0.015, 0.015, 14).rod("bright", [w + arm, pl - 0.03, z], [w + arm, pl + 0.03, z], 0.013, 0.013, 12);
  for (const k of both) b.cut("worn", "l", about(pl + k * 0.024, 0.007), bar([w - 0.012, z], [w + arm, z], 0.03, 0.021), { bevel: 0.002 });
  // The rim is heavy and turned bright on its face, the arms swell toward the hub.
  b.turned("castRed", [w, wl - 0.024, z], [w, wl + 0.024, z], [[0.02, 0.158], [0, 0.164], [0, 0.192], [0.04, 0.196], [0.06, 0.196]], 44).turned("worn", [w, wl - 0.024, z], [w, wl + 0.024, z], [[0.06, 0.196], [0.1, 0.2], [0.9, 0.2], [0.94, 0.196]], 44).turned("castRed", [w, wl - 0.024, z], [w, wl + 0.024, z], [[0.94, 0.196], [0.96, 0.196], [1, 0.192], [1, 0.164], [0.98, 0.158], [0.5, 0.155], [0.02, 0.158]], 44);
  arms(b, "castRed", [w, wl, z], [0, 1, 0], [0.025, 0.16], 6, [0.0135, 0.0095], [0.0095, 0.007], 0.18, 10);
  b.turned("castRed", [w, wl - 0.03, z], [w, wl + 0.03, z], [[0, 0.015], [0, 0.031], [0.12, 0.036], [0.88, 0.036], [1, 0.031], [1, 0.015]], 18).block("worn", [w - 0.005, w + 0.005], [wl + 0.022, wl + 0.044], [z + 0.012, z + 0.022], 0.001);
  const ex = [w + off * cos(lead), z + off * sin(lead)];
  b.turned("worn", [ex[0], el - 0.009, ex[1]], [ex[0], el + 0.009, ex[1]], [[0, 0], [0, 0.041], [0.2, 0.041], [0.2, 0.037], [0.8, 0.037], [0.8, 0.041], [1, 0.041], [1, 0]], 24);
  const wheel = put(b, "pumpWheel");
  b = bench([w, pl, z], 6);
  b.cut("bright", "l", about(pl, 0.012), rect(w - 0.036, w + 0.036, z - 0.09, z + 0.09, 0.02), { holes: [rect(w - 0.0135, w + 0.0135, z - 0.07, z + 0.07, 0.013).reverse()], bevel: 0.003 });
  for (const k of both) b.turned("bright", [w + k * 0.034, pl, z], [w + k * 0.05, pl, z], [[0, 0.02], [1, 0.017]], 12, 1).studs("worn", both.map((q) => [w + k * 0.0245, pl + 0.012, z + q * 0.076]), [0, 1, 0], 0.006, 0.9);
  b.rod("bright", [sc[1] - 0.06, pl, z], [w - 0.034, pl, z], 0.012, 0.012, 14).rod("bright", [w + 0.034, pl, z], [pc[0] + 0.07, pl, z], 0.02, 0.02, 18);
  const yoke = put(b, "pumpYoke");
  // The eccentric works the slide valve through a strap and a rod.
  b = bench([w, el, z], 6);
  b.turned("bronze", [w, el - 0.0065, z], [w, el + 0.0065, z], [[0, 0.038], [0, 0.05], [1, 0.05], [1, 0.038]], 26).cut("worn", "l", about(el, 0.005), [[w - 0.046, z - 0.014], [w - 0.046, z + 0.014], [w - 0.075, z + 0.0075], [w - reach + 0.01, z + 0.006], [w - reach + 0.01, z - 0.006], [w - 0.075, z - 0.0075]].reverse(), { bevel: 0.0015 }).turned("worn", [w - reach, el - 0.008, z], [w - reach, el + 0.008, z], [[0, 0.004], [0, 0.0125], [1, 0.0125], [1, 0.004]], 14);
  for (const k of both) b.block("bronze", about(w, 0.007), about(el, 0.008), order(z + k * 0.046, z + k * 0.062), 0.002);
  const strap = put(b, "pumpEccentric");
  b = bench([w - reach, el, z], 6);
  for (const k of both) b.block("worn", [w - reach - 0.026, w - reach + 0.013], about(el + k * 0.0125, 0.0035), about(z, 0.0105), 0.002);
  b.block("worn", [w - reach - 0.034, w - reach - 0.02], about(el, 0.016), about(z, 0.0105), 0.002).rod("bright", [w - reach, el - 0.02, z], [w - reach, el + 0.02, z], 0.0045, 0.0045, 8).rod("bright", [sc[1] - 0.05, el, z], [w - reach - 0.03, el, z], 0.0065, 0.0065, 10);
  const spindle = put(b, "pumpSpindle");
  const tap = [sc[0] + 0.11, pl - 0.02, z + 0.3];
  b = bench(tap, 6);
  handWheel(b, "castRed", tap, [0, -1, 0], 0.05, 5);
  const valve = put(b, "pumpValve");
  grab("feed", valve, [ps - 0.02, pl, z + 0.02], [0.96, 0.5, 0.72]);
  later("pumpPipes", () => {
    const c = bench([0, 0, 0], 5), side = L1 + 0.13, run = z0 + 0.055, cx = (sc[0] + sc[1]) / 2;
    for (const [l, k] of [[pl - 0.15, -1], [pl + 0.15, 1]]) bricks(c, laid("l", l, k), about(ps, 0.49), [z0, z0 + 0.19], undefined, { plain: true });
    for (const [s, k] of [[ps - 0.49, -1], [ps + 0.49, 1]]) bricks(c, laid("s", s, k), about(pl, 0.15), [z0, z0 + 0.19], undefined, { plain: true });
    for (const [x, y] of both.flatMap((x) => both.map((y) => [x, y]))) nut(c, [ps + x * 0.475, pl + y * 0.128, z0 + 0.264], [0, 0, 1], 0.012);
    // The valve chest at the side of the cylinder, toward the fireman, with the lid on its studs.
    const lid = el - 0.038;
    c.block("cast", [sc[0] + 0.05, sc[1] - 0.05], [lid, pl - 0.06], about(z, 0.05), 0.005).block("cast", [sc[0] + 0.042, sc[1] - 0.042], [lid - 0.014, lid + 0.001], about(z, 0.058), 0.004).block("castGreen", [sc[0] + 0.066, sc[1] - 0.066], [lid - 0.019, lid - 0.013], about(z, 0.034), 0.003);
    c.studs("worn", [-0.056, -0.019, 0.019, 0.056].flatMap((s) => both.map((k) => [cx + s, lid - 0.014, z + k * 0.047])).concat(both.map((k) => [cx + k * 0.058, lid - 0.014, z])), [0, -1, 0], 0.0072, 1.1);
    c.turned("bronze", [sc[1] - 0.051, el, z], [sc[1] - 0.012, el, z], [[0, 0.021], [0.3, 0.021], [0.32, 0.014], [0.7, 0.014], [0.72, 0.019], [1, 0.019], [1, 0.007]], 6);
    // A globe valve above, down to the chest, and up along the front to the drum.
    globe(c, [tap[0], pl + 0.06, tap[2]], [0, 0, 1], [0, -1, 0], 0.013, 0.07);
    c.pipe("copper", [[cx, el, z + 0.045], [cx, el, z + 0.17], [tap[0], pl + 0.06, z + 0.19], [tap[0], pl + 0.06, z + 0.275]], 0.0135, { bend: 0.045 }).turned("brass", [cx, el, z + 0.048], [cx, el, z + 0.07], [[0, 0.024], [0.8, 0.024], [1, 0.018], [1, 0]], 6);
    c.pipe("copper", [[tap[0], pl + 0.06, tap[2] + 0.03], [tap[0], pl + 0.06, 0.62], [48.98, pl + 0.06, 0.62], [48.98, l0 + 0.42, 0.9], [48.98, l0 + 0.33, zc + 0.52]], 0.014, { bend: 0.06 });
    for (const h of [z + 0.62, 0.3]) c.turned("brass", [tap[0], pl + 0.06, h - 0.022], [tap[0], pl + 0.06, h + 0.022], [[0, 0.015], [0.1, 0.021], [0.3, 0.021], [0.32, 0.026], [0.68, 0.026], [0.7, 0.021], [0.9, 0.021], [1, 0.015]], 8);
    // A cup on the cylinder for tallow, cocks to drain it, and studs in the heads.
    c.rod("brass", [sc[1] - 0.08, pl + 0.03, z + 0.07], [sc[1] - 0.08, pl + 0.03, z + 0.115], 0.006, 0.006, 8).turned("brass", [sc[1] - 0.08, pl + 0.03, z + 0.11], [sc[1] - 0.08, pl + 0.03, z + 0.165], [[0, 0.007], [0.12, 0.016], [0.5, 0.02], [0.7, 0.019], [0.78, 0.012], [0.86, 0.013], [1, 0.005], [1, 0]], 14);
    for (const s of [sc[0] + 0.03, sc[1] - 0.03]) c.rod("brass", [s, pl - 0.03, z - 0.095], [s, pl - 0.085, z - 0.115], 0.006, 0.006, 8).turned("brass", [s, pl - 0.085, z - 0.13], [s, pl - 0.085, z - 0.1], [[0, 0.005], [0.2, 0.01], [0.8, 0.01], [1, 0.005]], 8, 1).block("brass", about(s, 0.003), [pl - 0.115, pl - 0.088], about(z - 0.112, 0.004), 0.001);
    for (const [s, k] of [[sc[0] + 0.011, -1], [sc[1] - 0.011, 1]]) c.circle("worn", [s, pl, z], [k, 0, 0], 0.085, 8, 0.0085, 1.1);
    // Stuffing boxes with their glands, the big one on the plunger.
    c.turned("bronze", [sc[1] - 0.005, pl, z], [sc[1] + 0.05, pl, z], [[0, 0.036], [0.45, 0.036], [0.5, 0.042], [0.7, 0.042], [0.72, 0.022], [1, 0.02], [1, 0.0125]], 20);
    c.turned("bronze", [pc[0], pl, z], [pc[0] - 0.052, pl, z], [[0, 0.05], [0.4, 0.05], [0.44, 0.055], [0.66, 0.055], [0.7, 0.032], [1, 0.029], [1, 0.0205]], 22);
    for (const k of both) c.rod("worn", [pc[0], pl, z + k * 0.044], [pc[0] - 0.052, pl, z + k * 0.044], 0.0045, 0.0045, 7).turned("worn", [pc[0] - 0.036, pl, z + k * 0.044], [pc[0] - 0.046, pl, z + k * 0.044], [[0, 0.009], [1, 0.009], [1, 0]], 6);
    for (const [h, k] of [[0.165, -1], [-0.152, 1]]) c.circle("worn", [...rise, z + h - (k < 0 ? 0.032 : 0)], [0, 0, k], 0.067, 8, 0.0085, 1.1);
    c.circle("worn", [...rise, z + 0.178], [0, 0, 1], 0.055, 8, 0.0085, 1.1);
    // Caps over the two valves, each under its clamp and screw. A cock to see that it draws.
    for (const h of [-0.085, 0.085]) c.turned("bronze", [rise[0] + 0.05, pl, z + h], [rise[0] + 0.088, pl, z + h], [[0, 0.036], [0.4, 0.036], [0.42, 0.027], [0.7, 0.027], [0.72, 0.014], [1, 0.014], [1, 0]], 14);
    c.rod("brass", [rise[0], pl - 0.05, z + 0.02], [rise[0], pl - 0.095, z + 0.02], 0.007, 0.007, 8).turned("brass", [rise[0], pl - 0.085, z], [rise[0], pl - 0.085, z + 0.04], [[0, 0.005], [0.15, 0.009], [0.7, 0.01], [0.75, 0.006], [1, 0.006], [1, 0]], 8).block("brass", about(rise[0], 0.018), about(pl - 0.085, 0.003), [z + 0.038, z + 0.046], 0.001);
    // Feed water goes along the wall and up through a check valve into the side of the setting.
    const fl = pl + 0.235;
    c.pipe("copper", [[rise[0], pl + 0.05, z + 0.085], [rise[0], fl, z + 0.085], [rise[0], fl, run], [50.42, fl, run], [50.2, side, run], [49.78, side, run], [49.78, side, -0.2], [49.78, L1 - 0.03, -0.2]], 0.02, { bend: 0.07 });
    c.turned("bronze", [rise[0], pl + 0.05, z + 0.085], [rise[0], pl + 0.1, z + 0.085], [[0, 0.03], [0.3, 0.03], [0.32, 0.036], [0.85, 0.036], [1, 0.024], [1, 0]], 8);
    for (const p of [[rise[0], fl, z - 0.12], [49.78, side, -0.95]]) c.turned("brass", [p[0], p[1], p[2] - 0.028], [p[0], p[1], p[2] + 0.028], [[0, 0.021], [0.08, 0.029], [0.3, 0.029], [0.32, 0.036], [0.7, 0.036], [0.72, 0.029], [0.92, 0.029], [1, 0.021]], 8);
    c.turned("bronze", [49.78, side, -0.74], [49.78, side, -0.52], [[0, 0.024], [0.02, 0.036], [0.16, 0.036], [0.17, 0.028], [0.3, 0.034], [0.45, 0.046], [0.68, 0.046], [0.8, 0.034], [0.83, 0.036], [0.98, 0.036], [1, 0.024]], 20).turned("bronze", [49.78, side, -0.62], [49.78, side + 0.085, -0.62], [[0, 0.03], [0.6, 0.03], [0.62, 0.038], [0.85, 0.038], [0.87, 0.02], [1, 0.018], [1, 0]], 8).turned("cast", [49.78, L1 + 0.006, -0.2], [49.78, L1 + 0.022, -0.2], [[0, 0.055], [0.7, 0.055], [1, 0.045], [1, 0]], 20);
    for (const h of [-1.2, -0.4]) c.block("iron", about(49.78, 0.032), [L1 + 0.004, side + 0.024], about(h, 0.009), 0.003);
    // Where the mill had its fresh water from is not known. A pipe goes down through the wharf.
    c.pipe("iron", [[rise[0], pl - 0.03, z - 0.09], [rise[0], pl - 0.21, z - 0.09], [rise[0], pl - 0.21, z0 - 0.4]], 0.024, { bend: 0.06 }).turned("cast", [rise[0], pl - 0.055, z - 0.09], [rise[0], pl - 0.09, z - 0.09], [[0, 0.05], [0.9, 0.05], [1, 0.045], [1, 0]], 18).circle("worn", [rise[0], pl - 0.09, z - 0.09], [0, -1, 0], 0.04, 6, 0.006).turned("cast", [rise[0], pl - 0.21, z0 + 0.09], [rise[0], pl - 0.21, z0 + 0.15], [[0, 0.03], [0.1, 0.036], [0.9, 0.036], [1, 0.03]], 12);
    // The exhaust goes the same way.
    c.pipe("iron", [[cx, pl + 0.07, z - 0.02], [cx, pl + 0.21, z - 0.02], [cx, pl + 0.21, z0 - 0.2]], 0.015, { bend: 0.05 }).turned("cast", [cx, pl + 0.08, z - 0.02], [cx, pl + 0.115, z - 0.02], [[0, 0.028], [1, 0.028], [1, 0]], 8);
    for (const l of [pl - 0.078, wl - 0.055]) oilCup(c, [w, l, z + 0.03], 0.0105);
    return c;
  });
  return (boiler, ctl, ease) => {
    const a = boiler.pumpTheta ?? 0;
    wheel.rotation.z = a;
    yoke.position.x = w + arm * cos(a);
    const x = off * cos(a + lead), y = off * sin(a + lead);
    strap.position.set(w + x, z + y, -el);
    strap.rotation.z = asin(y / reach);
    spindle.position.x = w + x - sqrt(reach * reach - y * y);
    valve.rotation.z += ((ctl.feed ? 5 : 0) - valve.rotation.z) * ease * 0.6;
  };
}
