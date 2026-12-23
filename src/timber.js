import * as T from "three";
import { SEA } from "./millPlan.js";
import { lit, millLight } from "./millPaint.js";
import { noise } from "./smoke.js";
// Everything of wood that goes through the mill: logs with their bark, slabs, boards,
// the lumber pile. Each piece is its section drawn out along s. The shader knows where
// in the tree a point lies, so rings, grain and the marks of the saw run on from face
// to face and stay with the piece while it is cut.
const { PI, cos, sin, max, hypot } = Math;
const BARK = 0, SAWN = 1, END = 3, RIND = 4; // what a face shows. 0 to 2 as in the sections of sawing.js, 2 is planed
const THICK = 0.028; // bark

const vertex = `
attribute vec4 core; // where s begins in this piece, the place in its section, and along the edge of it
attribute vec4 look; // what it shows, the wood, its seed, how pale
varying vec3 at;
varying vec3 face;
varying vec4 inner;
varying vec4 kind;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 at=p.xyz;
 face=mat3(modelMatrix)*normal;
 inner=vec4(core.x+position.x*length(modelMatrix[0].xyz),core.yzw);
 kind=vec4(look.x,look.y,look.z/255.,look.w/127.);
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const fragment = `
varying vec3 at;
varying vec3 face;
varying vec4 inner;
varying vec4 kind;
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
void main(){
 float depth=length(cameraPosition-at),seed=kind.z*61.,s=inner.x;
 vec3 n=normalize(face),v=(cameraPosition-at)/depth;
 if(dot(n,v)<0.)n=-n;
 float cedar=kind.y,what=floor(kind.x+.5);
 vec4 paint;
 // The heart of the tree wanders a little along its length.
 vec2 q=inner.yz+(vec2(noise(vec2(s*.55,seed)),noise(vec2(s*.55,seed+7.)))-.5)*.05;
 if(what<.5||what>3.5){
  float turn=atan(inner.z,inner.y)/6.2831853+.5,x=s+seed;
  // Two families of furrows wander along the trunk and cross, with long plates between
  // them. Those of cedar are narrow and hang in strips.
  float n1=mix(21.,30.,cedar),n2=mix(18.,26.,cedar),run=mix(1.5,.5,cedar);
  float w1=wrapped(vec2(turn*7.,x*run),7.)*1.5+wrapped(vec2(turn*19.,x*run*3.7),19.)*.34;
  float w2=wrapped(vec2(turn*6.+3.,x*run*1.2+9.),6.)*1.5+wrapped(vec2(turn*23.,x*run*4.3+5.),23.)*.34;
  float a=abs(fract(turn*n1+w1*1.35)*2.-1.),b=abs(fract(turn*n2-w2*1.35)*2.-1.);
  float c=wrapped(vec2(turn*96.,x*mix(9.,4.,cedar)),96.),fine=wrapped(vec2(turn*230.,x*mix(34.,11.,cedar)),230.);
  float close=1.-smoothstep(4.,22.,depth);
  float gap=smoothstep(.0,.16,abs(wrapped(vec2(turn*17.,x*mix(5.5,1.2,cedar)+4.),17.)-.5));
  // Some furrows are deep and wide, others only begun.
  float age=wrapped(vec2(turn*9.,x*.9+2.),9.),age2=wrapped(vec2(turn*8.,x*.8+6.),8.);
  float high=mix(1.,smoothstep(.0,.28+.5*age,a),.5+.5*smoothstep(.2,.55,age))*mix(1.,smoothstep(.0,.26+.5*age2,b),.5+.5*smoothstep(.2,.55,age2))*mix(.7,1.,gap)+.42*(c-.5)*close+.34*(fine-.5)*close;
  if(what<.5){
   vec3 px=dFdx(at),py=dFdy(at),r1=cross(py,n),r2=cross(n,px);
   float det=dot(px,r1),hx=dFdx(high),hy=dFdy(high);
   vec3 g=sign(det)*(hx*r1+hy*r2)*mix(.034,.018,cedar)*(.35+.65*close);
   n=normalize(abs(det)*n-g);
   if(dot(n,v)<0.)n=normalize(n-1.05*dot(n,v)*v);
  }else high=.35+.3*c;
  vec3 deep=mix(vec3(.030,.017,.010),vec3(.050,.020,.010),cedar),plate=mix(vec3(.150,.112,.086),vec3(.190,.108,.072),cedar);
  float grey=wrapped(vec2(turn*5.,x*.6),5.);
  high=clamp(high,0.,1.);
  plate=mix(plate,vec3(.20,.18,.155),.45*grey);
  paint=vec4(mix(deep,plate,high)*(.62+.45*c*close+.35*fine*close+.2*grey)*kind.w,.03);
  // Rubbed through to the red inner bark here and there.
  paint.rgb=mix(paint.rgb,vec3(.23,.10,.05)*(.7+.6*c),smoothstep(.84,.92,noise(vec2(x*1.9,turn*14.+seed)))*high*.7);
 }else{
  float r=length(q),turn=atan(q.y,q.x);
  r+=.004*noise(vec2(turn*3.,s*.9+seed))+.0012*noise(vec2(turn*17.,s*2.));
  float grow=.0036+.0026*kind.z,ring=r/grow,wide=fwidth(ring),f=fract(ring);
  // Pale spring wood, a dark line of summer wood. Where the rings are too fine for the
  // screen only their slow changes are left.
  float late=smoothstep(.35,.9,f)*(1.-smoothstep(.93,1.,f))*(1.-smoothstep(.4,1.2,wide));
  float years=noise(vec2(r*62.,seed)),slow=noise(vec2(r*17.,seed+3.));
  vec3 pale=mix(vec3(.66,.455,.262),vec3(.56,.335,.20),cedar),dark=mix(vec3(.43,.225,.10),vec3(.33,.135,.07),cedar);
  float streak=what>2.5?.5:noise(vec2(s*1.3+seed,(inner.y*1.31+inner.z)*170.))*.6+noise(vec2(s*5.,(inner.y*1.31+inner.z)*430.))*.4;
  vec3 col=mix(pale,dark,clamp(.62*late+.42*(years-.42)*(1.-.4*late)+.20*(slow-.5),0.,1.));
  col*=.93+.22*kind.z*(1.-.4*cedar);
  float shine=.05;
  if(what<1.5){
   // A round saw leaves arcs, some deeper than others, and a little fuzz.
   float x=s+sqrt(max(0.,.578-(inner.w+.22)*(inner.w+.22)))+seed;
   float soft=1.-smoothstep(6.,16.,depth);
   float arc=noise(vec2(x*29.,seed+inner.w*2.))*.6+noise(vec2(x*83.,seed+inner.w*7.))*.4*(1.-smoothstep(2.,6.,depth));
   // The feed was never quite even, so some bands show and others do not.
   arc=(arc-.5)*(.35+1.1*noise(vec2(x*2.3,seed+5.)));
   col*=1.+arc*.40*soft+(streak-.5)*.20*(1.-smoothstep(3.,14.,depth));
  }else if(what<2.5){
   col*=1.07+(streak-.5)*.14*(1.-smoothstep(3.,12.,depth));
   shine=.16;
  }else{
   // End grain drinks the light, and dries in cracks from the heart.
   col*=.80+.10*noise(inner.yz*90.);
   float ray=noise(vec2(turn*5.+seed,1.)),crack=smoothstep(.03,.0,abs(fract(turn*1.1+seed+.03*noise(vec2(r*60.,seed)))-.5)*r*6.)*smoothstep(.55,.75,ray)*smoothstep(.02,.05,r);
   col*=1.-.7*crack;
   col=mix(col,dark*.6,smoothstep(.007,.003,r));
  }
  // Pale or weathered.
  paint=vec4(kind.w<.8?mix(vec3(dot(col,vec3(.4,.45,.15)))*vec3(.98,.94,.86),col,.45)*kind.w:col*kind.w,shine);
 }
 // What lies in the bay is dark and wet up to a hand above the water.
 float wet=smoothstep(.17,.05,(hall*vec4(at,1.)).y-(${SEA.toFixed(2)})+.05*noise(at.xz*5.));
 paint=mix(paint,vec4(paint.rgb*.42,.55),wet);
 vec2 where=room((hall*vec4(at,1.)).xyz);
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
    this.size = n;
  }
  // x, y, z in three, a normal, the start of s, the place in the section, along the edge.
  add(x, y, z, nx, ny, nz, s0, u, w, e, what, wood, seed, tone) {
    if (this.count === this.size) this.room(this.size * 2);
    const i = this.count++, j = i * 3, k = i * 4;
    this.pos[j] = x; this.pos[j + 1] = y; this.pos[j + 2] = z;
    this.normal[j] = nx; this.normal[j + 1] = ny; this.normal[j + 2] = nz;
    this.core[k] = s0; this.core[k + 1] = u; this.core[k + 2] = w; this.core[k + 3] = e;
    this.look[k] = what; this.look[k + 1] = wood; this.look[k + 2] = seed; this.look[k + 3] = tone * 127;
  }
  geometry() {
    const g = new T.BufferGeometry(), n = this.count;
    g.setAttribute("position", new T.BufferAttribute(this.pos.slice(0, n * 3), 3));
    g.setAttribute("normal", new T.BufferAttribute(this.normal.slice(0, n * 3), 3));
    g.setAttribute("core", new T.BufferAttribute(this.core.slice(0, n * 4), 4));
    g.setAttribute("look", new T.BufferAttribute(this.look.slice(0, n * 4), 4));
    g.computeBoundingSphere();
    this.count = 0;
    return g;
  }
}
// On the slip and in the mill wood lies square to the saw. Elsewhere it may lie askew.
const askew = new Set(["pond", "pile", "slabs", "fuel"]), yawOf = (t) => (askew.has(t.where) ? t.yaw ?? 0 : 0);
// How the seed of a piece shows.
const chance = (seed, k) => { const x = sin((seed % 9973) * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

// Draws one section from x0 to x1. from is s at x = 0. place maps a point (x, y, z) in
// three to where it goes, when several pieces share one mesh.
const flat = [], rim = [];
function section(out, t, poly, x0, x1, from, place = null) {
  const n = poly.length, seed = Math.floor(chance(t.seed, 1) * 255), wood = t.wood, trunk = t.kind === "log" || t.kind === "slab" || t.kind === "cant";
  // pith is where the heart of the tree lies in the axes of the section.
  const hx = -(t.pith?.[0] ?? 0), hy = -(t.pith?.[1] ?? 0);
  const tone = 0.92 + 0.16 * chance(t.seed, 4), ends = t.where === "pond" || t.where === "slip" ? 0.5 : trunk ? 0.62 : 0.95;
  const put = (x, l, z, nx, nl, nz, e, what, k = tone) => {
    if (!place) return out.add(x, z, -l, nx, nz, -nl, from, l + hx, z + hy, e, what, wood, seed, k);
    const [c, s, cy, sy, px, py, pz] = place, m = l * c - z * s, h = l * s + z * c, nm = nl * c - nz * s, nh = nl * s + nz * c;
    const X = px + x * cy - m * sy, L = -pz + x * sy + m * cy;
    out.add(X, py + h, -L, nx * cy - nm * sy, nh, -(nx * sy + nm * cy), from + x - X, l + hx, z + hy, e, what, wood, seed, k);
  };
  const normal = (i) => { const p = poly[i], q = poly[(i + 1) % n], d = hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / d, (p[0] - q[0]) / d, d]; };
  // Bark is round, whatever the number of its edges.
  const between = (i, j) => { const a = normal(i), b = normal(j); if (poly[i][2] || poly[j][2] || a[0] * b[0] + a[1] * b[1] < 0.6) return a; const x = a[0] + b[0], y = a[1] + b[1], d = hypot(x, y); return [x / d, y / d]; };
  for (let i = 0; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n], m = normal(i), what = p[2] ?? SAWN, na = what === BARK ? between(i, (i + n - 1) % n) : m, nb = what === BARK ? between(i, (i + 1) % n) : m, h = m[2] / 2;
    put(x0, p[0], p[1], 0, na[0], na[1], -h, what); put(x1, p[0], p[1], 0, na[0], na[1], -h, what); put(x1, q[0], q[1], 0, nb[0], nb[1], h, what);
    put(x0, p[0], p[1], 0, na[0], na[1], -h, what); put(x1, q[0], q[1], 0, nb[0], nb[1], h, what); put(x0, q[0], q[1], 0, nb[0], nb[1], h, what);
  }
  // The ends. The bark goes round the wood as a dark rind.
  flat.length = rim.length = 0;
  for (let i = 0; i < n; i++) {
    const p = poly[i], w = poly[(i + n - 1) % n], q = poly[(i + 1) % n], here = p[2] === BARK, last = w[2] === BARK;
    let x = p[0], y = p[1];
    if (here && last) { const a = normal(i), b = normal((i + n - 1) % n), k = THICK / max(0.5, 1 + a[0] * b[0] + a[1] * b[1]); x -= (a[0] + b[0]) * k; y -= (a[1] + b[1]) * k; }
    else if (here || last) { const o = here ? w : q, d = hypot(o[0] - x, o[1] - y) || 1, k = Math.min(0.45, THICK / d); x += (o[0] - x) * k; y += (o[1] - y) * k; }
    rim.push(new T.Vector2(x, y));
  }
  const faces = T.ShapeUtils.triangulateShape(rim, []);
  for (const [x, way] of [[x0, -1], [x1, 1]]) {
    for (const f of faces) for (const i of f) put(x, rim[i].x, rim[i].y, way, 0, 0, 0, END, ends);
    for (let i = 0; i < n; i++) if (poly[i][2] === BARK) {
      const j = (i + 1) % n, p = poly[i], q = poly[j], a = rim[i], b = rim[j];
      for (const [u, w] of [[p[0], p[1]], [q[0], q[1]], [b.x, b.y], [p[0], p[1]], [b.x, b.y], [a.x, a.y]]) put(x, u, w, way, 0, 0, 0, RIND, 0.9);
    }
  }
}

export function buildTimber(kit) {
  const { group, uniforms } = kit, material = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...lit(uniforms), lift: { value: 0 } }, vertexShader: vertex, fragmentShader: fragment });
  const root = new T.Group(), out = new Pieces(), known = new Map(), stacked = new Set(["pile", "slabs", "fuel"]);
  root.name = "timber";
  group.add(root);
  let round = 0, heapDirty = false;
  // What lies still in a pile is one mesh. It is made anew when something comes or goes.
  const heap = new T.Mesh(new T.BufferGeometry(), material);
  heap.name = "stacks";
  root.add(heap);
  const clear = (r) => { r.node.traverse((m) => m.geometry?.dispose()); r.node.clear(); r.whole = r.west = null; r.east.length = 0; };
  const unit = (t, poly, x0, x1, from) => { section(out, t, poly, x0, x1, from); return new T.Mesh(out.geometry(), material); };
  const pose = [0, 0, 0, 0, 0, 0, 0];
  const restack = (timbers) => {
    for (const t of timbers) {
      const r = known.get(t.id);
      if (!r?.stacked) continue;
      pose[0] = cos(t.turn); pose[1] = sin(t.turn); pose[2] = cos(yawOf(t)); pose[3] = sin(yawOf(t)); pose[4] = t.at[0]; pose[5] = t.at[2]; pose[6] = -t.at[1];
      section(out, t, t.poly, -t.long / 2, t.long / 2, t.long / 2, pose);
    }
    heap.geometry.dispose();
    heap.visible = out.count > 0;
    heap.geometry = heap.visible ? out.geometry() : new T.BufferGeometry();
    heapDirty = false;
  };
  const up = new T.Vector3(), along = new T.Vector3();
  function place(r, t) {
    const { node } = r;
    node.position.set(t.at[0], t.at[2], -t.at[1]);
    node.rotation.set(t.turn, yawOf(t), 0, "YXZ");
    const cut = t.split && t.split.done > 0.002 && t.split.polys.length ? t.split : null;
    if (!cut) {
      if (!r.whole) { if (r.west) clear(r); r.node.add((r.whole = unit(t, t.poly, 0, 1, 0))); }
      r.whole.position.x = -t.long / 2;
      r.whole.scale.x = t.long;
      return;
    }
    if (!r.west || r.polys !== cut.polys) {
      clear(r);
      r.polys = cut.polys;
      r.node.add((r.west = unit(t, t.poly, 0, 1, 0)));
      let best = -1, main = 0;
      cut.polys.forEach((p, i) => { const m = unit(t, p, -1, 0, t.long), a = middle(p); r.east.push(m); r.node.add(m); m.userData.mid = a; if (a[2] > best) { best = a[2]; main = i; } });
      r.main = main;
    }
    const done = Math.min(cut.done, t.long), rest = t.long - done, c = cos(t.turn), s = sin(t.turn);
    r.west.visible = rest > 0.001;
    r.west.position.x = -t.long / 2;
    r.west.scale.x = max(0.001, rest);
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
        if (!r) { r = { node: new T.Group(), rev: t.rev, whole: null, west: null, east: [], polys: null, main: 0, seen: 0, still: 0, stacked: false, at: [NaN, 0, 0], turn: 0, yaw: 0, where: t.where }; known.set(t.id, r); root.add(r.node); }
        r.seen = round;
        const yaw = yawOf(t), moved = r.at[0] !== t.at[0] || r.at[1] !== t.at[1] || r.at[2] !== t.at[2] || r.turn !== t.turn || r.yaw !== yaw, other = r.rev !== t.rev;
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
