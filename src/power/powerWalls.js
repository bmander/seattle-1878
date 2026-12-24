import * as T from "three";
import { UP, WINDOW, cross, doors, house, inner, windows } from "./powerPlan.js";
import { lit, powerLight } from "./powerPaint.js";
import { noise } from "../smoke.js";
import { shop } from "../machinery/workshop.js";
// The brick of the power house as one sees it from within: the walls with their arches,
// reveals and sills, the sashes and their panes, and the tools for wood that the other parts
// of the house share. The outside of the same walls is in later/landmarks/consolidated-power.js.
// Which wall is whitewashed is ours. Lime was cheap, and it threw the light of a few lamps back:
// so it covers the engine room, the smithy and the repair shop from floor to roof. In the
// car house it goes as high as a man reaches with the brush, since nobody works by those
// walls, and in the boiler house to the top of the settings, for above them the soot wins.
export const { PI, cos, sin, abs, min, max, floor, hypot, round } = Math;
export const both = [-1, 1];
export const order = (a, b) => (a < b ? [a, b] : [b, a]);
export const about = (x, half) => [x - half, x + half];
// Steady random numbers from a place.
export const chance = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); };
export const inside = (open = 5) => { const b = shop(); b.open = open; return b; };
// The parts of a rectangle around others.
export const without = (box, cuts) => cuts.reduce((parts, [a, b, c, d]) => parts.flatMap((p) => {
  const [w, e, s, n] = p;
  if (a >= e || b <= w || c >= n || d <= s) return [p];
  const l = max(a, w), r = min(b, e);
  return [[w, l, s, n], [r, e, s, n], [l, r, s, c], [l, r, d, n]].filter((q) => q[1] - q[0] > 0.004 && q[3] - q[2] > 0.004);
}), [box]);

// The underside of the roof boards. The shell of the house has the tar on top of them.
export const roofAt = (l, down = 0.1) => house.eave + house.rise * (1 - abs(l) / house.half) - down;
// The trusses stand on the piers between the windows. Over the boilers one keeps clear of
// the second chimney.
export const trusses = [...Array.from({ length: 14 }, (_, k) => 4.65 + 4.1 * k), 66.95, 70.05, 73.75];
export const LOWER = 3.42; // the ceiling of the engine room: boards let in between the joists, against dust and oil (also FLOORS in powerPlan.js)

// --- Wood and iron. put() makes a point of the house from three measures: x along a piece,
// y through it, z up. The piece may stand at any angle.
export function piece(b, paint, put, [x0, x1], [y0, y1], [z0, z1], faces = 63) {
  const c = (i, j, k) => put(i ? x1 : x0, j ? y1 : y0, k ? z1 : z0), was = b.along, o = c(0, 0, 0);
  if (!was) {
    const all = [c(1, 0, 0), c(0, 1, 0), c(0, 0, 1)].map((p) => p.map((v, i) => v - o[i])), long = all.map((d) => hypot(...d)), i = long.indexOf(max(...long));
    b.along = all[i].map((v) => v / long[i]);
  }
  if (faces & 1) b.face(paint, c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1));
  if (faces & 2) b.face(paint, c(1, 1, 0), c(0, 1, 0), c(0, 1, 1), c(1, 1, 1));
  if (faces & 4) b.face(paint, c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1));
  if (faces & 8) b.face(paint, c(0, 1, 0), c(0, 0, 0), c(0, 0, 1), c(0, 1, 1));
  if (faces & 16) b.face(paint, c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1));
  if (faces & 32) b.face(paint, c(0, 1, 0), c(1, 1, 0), c(1, 0, 0), c(0, 0, 0));
  b.along = was;
  return b;
}
// Matched boards on edge, side by side from x0 to x1, with a dark line where they join. y is
// the face, way the side it looks to. top may fall with the roof.
export function boarding(b, put, [x0, x1], [z0, z1], { y = 0, way = 1, cuts = [], wide = 0.105, paint = "matched", tone = 1, gap = 0.0035, rough = 0.3, backed = true } = {}) {
  const was = [b.shade, b.along], head = typeof z1 === "function" ? z1 : () => z1, high = max(head(x0), head(x1), head((x0 + x1) / 2)), n = max(1, round((x1 - x0) / wide)), step = (x1 - x0) / n;
  const face = (paint, a, c, lo, hi, y) => { if (lo < min(head(a), head(c))) b.face(paint, put(a, y, lo), put(c, y, lo), put(c, y, min(hi, head(c))), put(a, y, min(hi, head(a)))); };
  const up = [0, 1].map((k) => put(x0, y, k)), long = up[1].map((v, i) => v - up[0][i]);
  b.along = long;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * step, dice = chance(i * 1.7 + x0, z0 + y);
    b.shade = tone * (1 - rough / 2 + rough * dice);
    for (const [p, q, lo, hi] of without([a, a + step - gap, z0, high], cuts)) face(paint, p, q, lo, hi, y);
  }
  if (backed) {
    b.shade = 0.35 * tone;
    for (const [p, q, lo, hi] of without([x0, x1, z0, high], cuts)) {
      const mid = p < 0 && q > 0 && head(0) > head(p) ? [p, 0, q] : [p, q]; // the ridge
      for (let i = 1; i < mid.length; i++) face(paint, mid[i - 1], mid[i], lo, hi, y - way * 0.004);
    }
  }
  [b.shade, b.along] = was;
  return b;
}
// A door of matched boards: x from the hinge, y through the leaf, z from its foot. glass gives
// the lights in its upper half as [columns, rows], and panes get what is to be glazed.
export function leaf(b, put, wide, high, { thick = 0.045, glass = null, sill = 0.95, paint = "matched", tone = 0.9, stile = 0.11, panes = null, y0 = -thick } = {}) {
  const y = [y0, y0 + thick], in2 = [y0 + thick * 0.28, y0 + thick * 0.72], box = (x, z, q = y) => piece(b, paint, put, x, q, z);
  b.shade = tone;
  box([0, stile], [0, high]); box([wide - stile, wide], [0, high]);
  box([stile, wide - stile], [0, 0.2]); box([stile, wide - stile], [high - stile, high]);
  const low = glass ? sill : high - stile;
  if (glass) box([stile, wide - stile], [sill - stile, sill]);
  const foot = [[0.2, low - (glass ? stile : 0)]];
  if (!glass) { box([stile, wide - stile], [high * 0.45, high * 0.45 + stile]); foot[0][1] = high * 0.45; foot.push([high * 0.45 + stile, high - stile]); }
  for (const span of foot) for (const [q, way] of [[in2[0], -1], [in2[1], 1]]) boarding(b, put, [stile, wide - stile], span, { y: q, way, wide: 0.085, paint, tone: tone * 0.92, backed: false, gap: 0.003 });
  if (glass) {
    const [n, m] = glass, w = wide - 2 * stile, h = high - stile - sill;
    b.shade = tone * 0.9;
    for (let i = 1; i < n; i++) box(about(stile + (w * i) / n, 0.011), [sill, high - stile], in2);
    for (let j = 1; j < m; j++) box([stile, wide - stile], about(sill + (h * j) / m, 0.011), in2);
    const mid = y0 + thick / 2;
    panes?.push(...lights((x, z) => put(x, mid, z), [stile, wide - stile], [sill, high - stile], n, m));
  }
  // A knob and its plate on either side.
  b.shade = 0.9;
  for (const way of both) {
    const q = way > 0 ? y[1] : y[0];
    piece(b, "brass", put, about(wide - stile / 2, 0.022), order(q, q + way * 0.004), about(1.02, 0.07));
    b.rod("brass", put(wide - stile / 2, q, 1.05), put(wide - stile / 2, q + way * 0.045, 1.05), 0.009, 0.009, 8, 0);
    b.turned("porcelain", put(wide - stile / 2, q + way * 0.035, 1.05), put(wide - stile / 2, q + way * 0.075, 1.05), [[0, 0.014], [0.35, 0.026], [0.75, 0.025], [1, 0.01]], 12, 3);
  }
  for (const z of [0.25, high * 0.5, high - 0.25]) b.rod("worn", put(-0.004, y0 + thick, z - 0.05), put(-0.004, y0 + thick, z + 0.05), 0.009, 0.009, 7);
}
// The frame round an opening, on both faces of a partition: boards of `wide` round [x0, x1, z0, z1].
export function casing(b, put, [x0, x1, z0, z1], [y0, y1], { wide = 0.1, thick = 0.02, paint = "matched", tone = 0.8, sill = false } = {}) {
  b.shade = tone;
  for (const [y, way] of [[y0, -1], [y1, 1]]) {
    const q = order(y, y + way * thick);
    piece(b, paint, put, [x0 - wide, x0], q, [z0, z1]); piece(b, paint, put, [x1, x1 + wide], q, [z0, z1]);
    piece(b, paint, put, [x0 - wide - 0.02, x1 + wide + 0.02], order(y, y + way * (thick + 0.008)), [z1, z1 + wide]);
    if (sill) piece(b, paint, put, [x0 - wide - 0.03, x1 + wide + 0.03], order(y, y + way * 0.06), [z0 - 0.035, z0]);
  }
  piece(b, paint, put, [x0 - 0.012, x0 + 0.018], [y0, y1], [z0, z1]); piece(b, paint, put, [x1 - 0.018, x1 + 0.012], [y0, y1], [z0, z1]);
  piece(b, paint, put, [x0, x1], [y0, y1], [z1 - 0.018, z1 + 0.012]);
  if (sill) piece(b, paint, put, [x0, x1], [y0, y1], [z0 - 0.012, z0 + 0.018]);
}

// --- Glass. A pane is four corners [bottom left, bottom right, top right, top left].
export function lights(put, [x0, x1], [z0, z1], n, m, gap = 0.008) {
  const all = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a, c] = [i, i + 1].map((k) => x0 + ((x1 - x0) * k) / n), [e, g] = [j, j + 1].map((k) => z0 + ((z1 - z0) * k) / m);
    all.push([put(a + gap, e + gap), put(c - gap, e + gap), put(c - gap, g - gap), put(a + gap, g - gap)]);
  }
  return all;
}
// All panes of one kind as a single mesh. Old glass is not flat: each mirrors a little apart.
export function glazing(panes, material, name, uv = [0, 0.5]) {
  const pos = [], normal = [], st = [];
  panes.forEach((q, k) => {
    const [u, v] = [q[1].map((x, i) => x - q[0][i]), q[3].map((x, i) => x - q[0][i])], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], size = hypot(...n) || 1;
    const lean = [0, 1, 2].map((i) => n[i] / size + 0.03 * (chance(k, i + 3) - 0.5)), turn = floor(4 * chance(k, 9));
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [s, l, z] = q[i], c = (i + turn) % 4;
      pos.push(s, z, -l); normal.push(lean[0], lean[2], -lean[1]);
      st.push(uv[0] + (c === 1 || c === 2 ? 1 : 0) * (uv[1] - uv[0]), c > 1 ? 1 : 0);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("normal", new T.BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(st), 2));
  geometry.computeBoundingSphere();
  const mesh = new T.Mesh(geometry, material);
  mesh.name = name;
  return mesh;
}
// Thin things that light shines through: the dirt on a pane (left half of the drawing) and
// the webs of spiders (right half).
export function filmMaterial(uniforms) {
  const canvas = document.createElement("canvas"), n = 256;
  canvas.width = 2 * n; canvas.height = n;
  const c = canvas.getContext("2d");
  // Dirt sits in the corners and along the putty, and runs down with the rain.
  const g = c.createImageData(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const a = min(x, n - 1 - x) / n, e = min(y, n - 1 - y) / n, edge = Math.exp(-a * 16) + Math.exp(-e * 16), corner = Math.exp(-hypot(a, e) * 9), streak = 0.5 + 0.5 * sin(x * 0.31 + 2 * sin(x * 0.07)), i = (y * n + x) * 4;
    g.data[i] = 128; g.data[i + 1] = 116; g.data[i + 2] = 96;
    g.data[i + 3] = 255 * min(0.62, 0.05 + 0.22 * edge + 0.4 * corner + 0.06 * streak * (y / n) + 0.05 * chance(x >> 1, y >> 1));
  }
  c.putImageData(g, 0, 0);
  // A web in the corner at the lower left of its half, as it is drawn on a canvas.
  c.translate(n, 0);
  c.lineCap = "round";
  const rays = [0.02, 0.24, 0.5, 0.78, 1.02, 1.3, 1.55], from = [4, n - 4], at = (w, r) => [from[0] + r * cos(w), from[1] - r * sin(w)];
  c.strokeStyle = "rgba(205,200,185,.5)"; c.lineWidth = 1.3;
  for (const w of rays) { c.beginPath(); c.moveTo(...from); c.lineTo(...at(w, 200 + 45 * chance(w, 3))); c.stroke(); }
  c.lineWidth = 0.9;
  for (let k = 1; k < 15; k++) for (let i = 1; i < rays.length; i++) {
    if (chance(k, i) < 0.16) continue;
    const r = 13 * k + 5 * chance(k, 5), p = at(rays[i - 1], r), q = at(rays[i], r + 4 * chance(i, k)), m = at((rays[i - 1] + rays[i]) / 2, r * 0.9);
    c.strokeStyle = `rgba(205,200,185,${0.2 + 0.4 * chance(i, k + 7)})`; c.beginPath(); c.moveTo(...p); c.quadraticCurveTo(...m, ...q); c.stroke();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.anisotropy = 4;
  return new T.ShaderMaterial({
    side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    uniforms: { ...lit(uniforms), drawn: { value: texture } },
    vertexShader: "varying vec3 at,face;varying vec2 st;void main(){vec4 p=modelMatrix*vec4(position,1.);at=p.xyz;face=mat3(modelMatrix)*normal;st=uv;gl_Position=projectionMatrix*viewMatrix*p;}",
    fragmentShader: `varying vec3 at,face;varying vec2 st;uniform sampler2D drawn;
${noise}${powerLight}void main(){
 vec4 t=texture2D(drawn,st);
 vec3 v=cameraPosition-at,n=normalize(face);
 if(dot(n,v)<0.)n=-n;
 gl_FragColor=vec4(shown(haze(light(vec4(t.rgb*.55,0.),at,n,.7),length(v))),t.a);
}`,
  });
}

// --- Brick. The shapes come from the shop, the courses from the shader: five of stretchers
// and one of headers, with joints, and the lime on them. A piece whose grain runs along l is
// a single brick, as in an arch.
const f = (x) => x.toFixed(3);
export function brickMaterial(uniforms) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: lit(uniforms),
    vertexShader: `attribute vec4 look;varying vec3 at,face,p;varying vec3 kind;
void main(){vec4 q=modelMatrix*vec4(position,1.);at=q.xyz;p=position;face=mat3(modelMatrix)*normal;kind=vec3(look.z,look.y/248.,look.w/127.);gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `varying vec3 at,face,p;varying vec3 kind;
${noise}${powerLight}
void main(){
 vec3 v=cameraPosition-at;float depth=length(v);v/=depth;
 vec3 n=normalize(face);
 if(dot(n,v)<0.)n=-n;
 vec3 d=mat3(hall)*n,w=abs(d),U,V;vec2 u;
 bool flat_=w.y>.7;
 if(flat_){u=p.zx;U=vec3(0.,0.,1.);V=vec3(1.,0.,0.);}
 else if(w.x>w.z){u=p.zy;U=vec3(0.,0.,1.);V=vec3(0.,1.,0.);}
 else{u=p.xy;U=vec3(1.,0.,0.);V=vec3(0.,1.,0.);}
 float here=room(p+d*vec3(.3,.12,.3)),close=smoothstep(8.,1.5,depth);
 if(here==5.&&p.y>7.6)here=4.; // over the ceilings of the offices
 float tone=.5,brick=1.;
 vec2 bend=vec2(0.);
 if(kind.x<.5){
  float high=flat_?.104:.0686,row=floor(u.y/high),head=flat_?0.:step(mod(row,6.),.5),len=mix(.214,.107,head);
  float x=u.x/len+.5*mod(row,2.)+.09*(hash(vec2(row,3.))-.5),col=floor(x);
  vec2 g=vec2(fract(x)*len,fract(u.y/high)*high),e=min(g,vec2(len,high)-g);
  float rough=(noise(u*140.)-.5)*.004*close,edge=min(e.x,e.y)+rough,px=max(fwidth(u.x),fwidth(u.y));
  brick=smoothstep(.0045-px*.5,.0075+px*.9,edge);
  brick=mix(brick,.84,smoothstep(.018,.055,px));
  tone=mix(hash(vec2(col,row)*1.37+.5),.5,smoothstep(.05,.2,px));
  float lip=(1.-smoothstep(.004,.014,edge))*close*.55;
  bend=e.x<e.y?vec2(g.x<len*.5?-lip:lip,0.):vec2(0.,g.y<high*.5?-lip:lip);
  bend+=(vec2(hash(vec2(col,row)+7.),hash(vec2(row,col)+3.))-.5)*.07;
 }else{tone=fract(kind.z*7.31);bend=vec2(tone-.5)*.1;}
 bend+=(vec2(noise(u*90.),noise(u*90.+31.))-.5)*.25*close;
 // Where rooms meet a face stays flat, or its edges would take the light of the other side.
 vec3 bent=normalize(n+(U*bend.x+V*bend.y)*mat3(hall));
 if(room(p+mat3(hall)*bent*vec3(.3,.12,.3))==room(p+d*vec3(.3,.12,.3)))n=bent;
 // Hard burnt and soft ones, as they came from the kiln.
 vec3 clay=mix(vec3(.13,.043,.03),vec3(.27,.105,.06),tone);
 clay=mix(clay,vec3(.085,.04,.045),step(.93,fract(tone*17.3)));
 clay*=.82+.36*noise(u*47.+tone*9.);
 if(flat_)clay=mix(clay*.62,vec3(.07,.06,.052),.35);
 vec3 joint=vec3(.2,.178,.145)*(.8+.4*noise(u*63.));
 if(flat_)joint*=.45;
 vec3 col=mix(joint,clay,brick);
 // The lime, laid on with a broad brush, flaking where it is damp or rubbed.
 float foot=p.y>${f(LOWER)}&&here!=2.?${f(UP)}:0.,top=here==2.?3.12:here==4.?${f(UP + 1.5)}:here<.5?-9.:99.;
 float edgeOf=top+.05*(noise(vec2(u.x*5.,2.))-.5)+.05*(noise(vec2(u.x*31.,7.))-.5),lime=flat_&&d.y>0.?0.:smoothstep(.012,-.012,p.y-edgeOf);
 float flake=noise(u*vec2(2.3,3.1))*.45+noise(u*vec2(11.,14.))*.3+noise(u*61.)*.25,low=exp(-max(p.y-foot,0.)*2.6);
 float gone=smoothstep(.735,.785,flake+.15*low+(here==3.?.03:0.)+(here==5.?-.2:0.));
 lime*=(1.-gone*(.85+.15*brick))*smoothstep(-.012,.006,p.y); // not in the pits
 vec3 wash=here==5.?vec3(.47,.41,.28):vec3(.5,.48,.42);
 wash*=(.86+.14*brick)*(.93+.12*tone)*(.86+.24*noise(vec2(u.x*70.,u.y*6.)))*(.82+.3*noise(u*.9));
 // Smoke of the forge and the fires, damp from the ground, streaks under the sills.
 float soot=here==3.?.45+.25*smoothstep(1.2,3.3,p.y):here==2.?.42+.22*smoothstep(1.,3.,p.y):here==1.?.12:.1;
 wash=mix(wash,vec3(.13,.12,.105),soot*(.65+.5*noise(u*vec2(.7,1.1)+5.)));
 col=mix(col,wash,lime);
 if(p.y-foot<1.2&&!flat_){col*=1.-.42*low*(.6+.7*noise(u*vec2(3.,1.7)));if(foot<1.)col=mix(col,vec3(.07,.075,.05),.4*exp(-max(p.y-foot,0.)*7.));}
 col*=1.-.2*smoothstep(.6,.95,noise(vec2(u.x*4.3,u.y*.33)))*(flat_?0.:1.);
 float high=here==2.?smoothstep(2.6,9.,p.y)*.55:smoothstep(5.5,11.,p.y)*.3;
 col*=1.-high*(.6+.4*noise(p.xy*.9+p.z));
 col*=mix(.72,1.,mix(brick,1.,lime*.6));
 float gloss=.015;
 if(flat_&&d.y>0.&&here==2.){
  float grains=noise(p.xz*3.1)*.42+noise(p.xz*13.)*.25+noise(p.xz*57.)*.18+noise(p.xz*230.)*.15;
  col=mix(col,vec3(.028,.026,.025)*(.75+.5*grains),.8*smoothstep(.2,.95,grains+mix(.55,.95,smoothstep(71.,74.,p.x))-.42));
  gloss=.05;
 }
 if(kind.x>.5)col*=.94+.12*tone;
 if(p.y<-.02&&here==1.){float oil=noise(u*3.1)*.6+noise(u*17.)*.4;col*=.62-.3*oil;gloss=.03+.09*smoothstep(.45,.7,oil);}
 col=light(vec4(max(col,0.),gloss),at,n,kind.y);
 gl_FragColor=vec4(shown(haze(col,depth)),1.);
}`,
  });
}

// --- The walls. Each is a face at the inner line, seen along x, with y out through the brick.
const DEEP = 0.4;
export const faces = {
  south: { put: (x, y, z) => [x, inner.l[0] - y, z], x: inner.s },
  north: { put: (x, y, z) => [x, inner.l[1] + y, z], x: inner.s },
  west: { put: (x, y, z) => [inner.s[0] - y, x, z], x: inner.l },
  east: { put: (x, y, z) => [inner.s[1] + y, x, z], x: inner.l },
};
const row = (list, kind) => list.map(([m, z0, z1]) => ({ x0: m - WINDOW / 2, x1: m + WINDOW / 2, z0, z1, arch: 0.11, kind }));
const door = (from, to, z0, high, kind = "door") => ({ x0: from, x1: to, z0, z1: z0 + high, arch: 0, kind });
export const holes = {
  south: [...row(windows.south.up, "up"), ...row(windows.south.low, "low"), ...row(windows.south.boilers, "tall"), door(...doors.oil.s, 0, doors.oil.high, "oil")],
  north: [...row(windows.north.up, "up"), ...row(windows.north.low, "low"), ...row(windows.north.boilers, "tall"), door(...doors.drive.s, UP, doors.drive.high, "drive")],
  west: [...row(windows.west, "up"), ...doors.cars.map((d) => door(d.l - d.wide / 2, d.l + d.wide / 2, UP, d.high, "cars")), door(doors.office.l - doors.office.wide / 2, doors.office.l + doors.office.wide / 2, UP, doors.office.high, "office")],
  east: [...row(windows.east, "tall"), door(...doors.stoke.l, 0, doors.stoke.high, "stoke")],
};
// The outline of an opening, up its left side and over the arch to the right.
const outline = ({ x0, x1, z0, z1, arch }, n = 8) => {
  if (!arch) return [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
  const h = (x1 - x0) / 2, r = (h * h + arch * arch) / (2 * arch), w = Math.asin(h / r);
  return [[x0, z0], ...Array.from({ length: n + 1 }, (_, i) => { const a = -w + (2 * w * i) / n; return [x0 + h + r * sin(a), z1 - r + r * cos(a)]; }), [x1, z0]];
};
// One face of a wall with its openings, and their reveals as deep as the wall.
function wall(b, put, y, ring, list, deep = DEEP) {
  const flat = [ring, ...list.map((h) => outline(h))].map((r) => r.map(([x, z]) => new T.Vector2(x, z)));
  if (T.ShapeUtils.area(flat[0]) < 0) flat[0].reverse();
  for (const r of flat.slice(1)) if (T.ShapeUtils.area(r) > 0) r.reverse();
  const all = flat.flat(), n = [0, 1, 2].map((i) => put(0, -1, 0)[i] - put(0, 0, 0)[i]);
  for (const t of T.ShapeUtils.triangulateShape(flat[0], flat.slice(1))) b.tri("brick", ...t.map((i) => put(all[i].x, y, all[i].y)), n);
  if (deep) for (const h of list) {
    const r = outline(h);
    r.forEach(([x, z], i) => { const [u, w] = r[(i + 1) % r.length]; if (i < r.length - 1 || h.z0 > 0) b.face("brick", put(x, y, z), put(u, y, w), put(u, y + deep, w), put(x, y + deep, z)); });
  }
}
// The bricks of an arch, on end, in one or two rings. They stand a hair before the wall.
function arch(b, put, y, { x0, x1, z1, arch: rise }, rings) {
  const h = (x1 - x0) / 2, r = (h * h + rise * rise) / (2 * rise), w = Math.asin(h / r), was = b.along, m = (x0 + x1) / 2;
  const at = (a, q, d) => put(m + q * sin(a), y + d, z1 - r + q * cos(a));
  b.along = "l";
  for (let k = 0; k < rings; k++) {
    const q0 = r + 0.002 + k * 0.109, q1 = q0 + 0.102, n = round((2 * w * (q0 + 0.05)) / 0.0686) | 1;
    for (let i = 0; i < n; i++) {
      const [a, c] = [i + 0.06, i + 0.94].map((v) => -w + (2 * w * v) / n);
      b.shade = 0.8 + 0.4 * chance(i + x0, k + 3);
      b.face("brick", at(a, q0, -0.004), at(c, q0, -0.004), at(c, q1, -0.004), at(a, q1, -0.004));
      b.face("brick", at(a, q0, -0.004), at(a, q1, -0.004), at(a, q1, 0.002), at(a, q0, 0.002)).face("brick", at(c, q0, -0.004), at(c, q1, -0.004), at(c, q1, 0.002), at(c, q0, 0.002));
      if (!k) b.face("brick", at(a, q0, -0.004), at(c, q0, -0.004), at(c, q0, 0.1), at(a, q0, 0.1));
    }
  }
  b.along = was;
  b.shade = 1;
}
export const FIRE = [...cross.fire]; // its two faces
export const fireDoor = { x0: doors.fire.l[0], x1: doors.fire.l[1], z0: 0, z1: doors.fire.high, arch: 0 };
export const smithyDoor = { x0: doors.smithy.l[0], x1: doors.smithy.l[1], z0: 0, z1: doors.smithy.high, arch: 0 };
export function walls() {
  const b = inside(5);
  b.along = "s";
  const gable = [[inner.l[0], -0.02], [inner.l[1], -0.02], [inner.l[1], roofAt(inner.l[1]) + 0.03], [0, roofAt(0) + 0.03], [inner.l[0], roofAt(inner.l[0]) + 0.03]];
  for (const [name, { put, x }] of Object.entries(faces)) {
    const long = name === "south" || name === "north";
    wall(b, put, 0, long ? [[x[0], -0.02], [x[1], -0.02], [x[1], roofAt(inner.l[1]) + 0.03], [x[0], roofAt(inner.l[1]) + 0.03]] : gable, holes[name]);
    for (const h of holes[name]) if (h.arch) arch(b, put, 0, h, h.kind === "low" ? 1 : 2);
  }
  b.along = "s";
  // The fire wall, and the thinner wall of the smithy that carries the car floor between.
  wall(b, (x, y, z) => [FIRE[0] + y, x, z], 0, gable, [fireDoor], FIRE[1] - FIRE[0]);
  wall(b, (x, y, z) => [FIRE[1] - y, x, z], 0, gable, [fireDoor], 0);
  const low = [[inner.l[0], -0.02], [inner.l[1], -0.02], [inner.l[1], LOWER], [inner.l[0], LOWER]];
  wall(b, (x, y, z) => [cross.smithy + 0.12 - y, x, z], 0, low, [smithyDoor], 0.24);
  wall(b, (x, y, z) => [cross.smithy - 0.12 + y, x, z], 0, low, [smithyDoor], 0);
  // Corbels under the trusses, three steps of brick.
  for (const s of trusses) for (const side of both) for (let k = 0; k < 4; k++) b.box("brick", about(s, 0.24), order(side * inner.l[1], side * (inner.l[1] - 0.06 * (k + 1))), [8.17 - 0.0686 * (4 - k), 8.17 - 0.0686 * (3 - k)]);
  return b;
}

// --- The windows. Frames of two sashes that slide past each other over the car floor and by
// the boilers. Those of the basement tip in at the top, behind bars.
const FRAME = [0.2, 0.31]; // how far in the wall
export function sashes() {
  const b = inside(5), panes = [];
  for (const [name, { put }] of Object.entries(faces)) for (const h of holes[name]) {
    if (!h.arch) continue;
    const { x0, x1, z0, z1, kind } = h, spring = z1 - h.arch, m = (x0 + x1) / 2, seed = m * 3.7 + z0 + name.length, tone = kind === "tall" ? 0.4 : kind === "low" ? 0.55 : 0.75;
    const paint = "cream", box = (x, y, z, k = tone) => { b.shade = k; piece(b, paint, put, x, y, z); };
    // The box of the frame, with a board in the bow of the arch.
    for (const x of [[x0, x0 + 0.05], [x1 - 0.05, x1]]) box(x, FRAME, [z0, spring], tone * 0.9);
    box([x0, x1], FRAME, [spring - 0.05, spring], tone * 0.9);
    b.shade = tone * 0.85; b.along = "s";
    const bow = outline(h, 8).slice(1, -1);
    for (const y of FRAME) for (let i = 1; i < bow.length; i++) b.face(paint, put(m, y, spring), put(bow[i - 1][0], y, bow[i - 1][1]), put(bow[i][0], y, bow[i][1]));
    b.along = null;
    // A sill of fir inside, of stone outside.
    b.shade = 0.8 + 0.3 * chance(seed, 1);
    piece(b, "board", put, [x0 - 0.05, x1 + 0.05], [-0.05, 0.001], [z0 - 0.035, z0 + 0.004]); piece(b, "board", put, [x0, x1], [0, FRAME[0] + 0.02], [z0 - 0.03, z0 + 0.004]);
    b.shade = 0.9; piece(b, "stone", put, [x0, x1], [FRAME[1] - 0.02, DEEP], [z0 - 0.05, z0 + 0.012]);
    const [a, c] = [x0 + 0.05, x1 - 0.05];
    const sash = (lo, hi, y, n, k, swing = 0) => {
      const at = (x, d, z) => put(x, y + d - swing * (z - lo), z), bar = (x, z, d = [-0.018, 0.018], t = tone) => { b.shade = t; piece(b, paint, at, x, d, z); };
      bar([a, a + 0.045], [lo, hi]); bar([c - 0.045, c], [lo, hi]); bar([a, c], [lo, lo + 0.06]); bar([a, c], [hi - 0.045, hi]);
      const [p, q, e, g] = [a + 0.045, c - 0.045, lo + 0.06, hi - 0.045];
      for (let i = 1; i < n; i++) bar(about(p + ((q - p) * i) / n, 0.011), [e, g], [-0.014, 0.014]);
      for (let j = 1; j < k; j++) bar([p, q], about(e + ((g - e) * j) / k, 0.011), [-0.014, 0.014]);
      lights((x, z) => at(x, 0, z), [p, q], [e, g], n, k).forEach((pane, i) => {
        const dice = chance(seed + i * 2.3, lo);
        if (dice > 0.045) return panes.push(pane);
        // Broken and stopped with a board, a piece of tin or a sheet of paper.
        b.shade = 0.6 + 0.4 * chance(i, seed); b.along = "z";
        b.face(["board", "tin", "drab"][floor(dice * 66) % 3], ...pane);
        b.along = null;
      });
    };
    if (kind === "low") {
      sash(z0 + 0.004, spring - 0.05, 0.245, 3, z1 - z0 > 1.2 ? 2 : 1, chance(seed, 4) < 0.3 ? 0.17 : 0);
      b.shade = 0.7;
      for (let i = 0; i < 6; i++) { const x = x0 + ((i + 0.5) * (x1 - x0)) / 6; b.rod("rust", put(x, 0.355, z0), put(x, 0.355, z1 - 0.03), 0.009, 0.009, 6, 0); }
      piece(b, "rust", put, [x0, x1], [0.349, 0.361], about((z0 + z1) / 2, 0.018));
    } else {
      const lo = z0 + 0.004, hi = spring - 0.05, mid = (lo + hi) / 2, k = kind === "tall" ? 3 : 2, up = chance(seed, 6) < 0.22 ? 0.1 + 0.3 * chance(seed, 7) : 0;
      sash(mid - 0.02, hi, 0.275, 2, k);
      sash(lo + up, mid + 0.025 + up, 0.235, 2, k);
      // The catch where they meet, and two hooks to lift the lower one.
      b.shade = 0.9;
      if (!up) piece(b, "brass", put, about(m, 0.03), [0.225, 0.262], [mid + 0.025, mid + 0.038]);
      for (const x of [-0.22, 0.22]) piece(b, "brass", put, about(m + x, 0.02), [0.195, 0.217], [lo + up + 0.02, lo + up + 0.028]);
    }
  }
  return { b, panes };
}
