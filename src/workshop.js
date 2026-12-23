import * as T from "three";
import { beam, headlamp } from "./horizon.js";
// Builds the metal and wood of the engines. Lengths are metres in the frame of
// the vehicle: s forward from the rear coupler, l to the left, z up from the rail.

// Paint in linear light, with the share of the sky that it mirrors.
export const paints = {
  iron: [[0.05, 0.05, 0.055], 0.25],
  black: [[0.028, 0.028, 0.032], 0.35],
  soot: [[0.018, 0.017, 0.017], 0.05],
  jacket: [[0.075, 0.095, 0.125], 0.9], // planished Russia iron
  steel: [[0.32, 0.33, 0.35], 0.9],
  brass: [[0.62, 0.4, 0.13], 0.85],
  copper: [[0.5, 0.22, 0.11], 0.7],
  walnut: [[0.13, 0.062, 0.032], 0.3],
  oak: [[0.27, 0.165, 0.085], 0.12],
  board: [[0.17, 0.125, 0.085], 0.03],
  floor: [[0.1, 0.078, 0.058], 0.02],
  cream: [[0.62, 0.55, 0.4], 0.08],
  red: [[0.32, 0.045, 0.03], 0.3],
  wine: [[0.17, 0.028, 0.026], 0.35],
  green: [[0.03, 0.085, 0.05], 0.4],
  gold: [[0.6, 0.42, 0.12], 0.6],
  leather: [[0.12, 0.05, 0.03], 0.15],
  white: [[0.75, 0.74, 0.7], 0.2],
  coal: [[0.02, 0.02, 0.023], 0.3],
  bark: [[0.12, 0.08, 0.052], 0],
  split: [[0.42, 0.28, 0.16], 0],
  canvas: [[0.4, 0.36, 0.28], 0],
  glass: [[0.05, 0.07, 0.1], 1],
  water: [[0.14, 0.34, 0.5], 0.6],
  lit: [[3.4, 1.75, 0.62], 0], // a window with a lamp behind it
  rope: [[0.36, 0.28, 0.17], 0],
};

const { min, max } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
const mixed = (a, u, x, v, y) => [a[0] + u[0] * x + v[0] * y, a[1] + u[1] * x + v[1] * y, a[2] + u[2] * x + v[2] * y];

export class Shop {
  constructor() {
    this.pos = [];
    this.normal = [];
    this.tint = [];
    this.at = [0, 0, 0]; // where the pivot of a moving part lies
    this.open = 8; // how much of the sky it sees, in eighths
  }
  vertex(p, n, paint) {
    const [color, shine] = paints[paint];
    this.pos.push(p[0] - this.at[0], p[2] - this.at[2], this.at[1] - p[1]);
    this.normal.push(n[0], n[2], -n[1]);
    // The fraction holds the shine, the whole number the open sky.
    this.tint.push(...color, this.open + 0.05 + 0.9 * shine);
  }
  tri(paint, a, b, c, na, nb = na, nc = na) {
    this.vertex(a, na, paint);
    this.vertex(b, nb, paint);
    this.vertex(c, nc, paint);
  }
  // A flat face around its points.
  face(paint, ...q) {
    const n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0])));
    for (let i = 1; i < q.length - 1; i++) this.tri(paint, q[0], q[i], q[i + 1], n);
    return this;
  }
  // From corner to corner, with an optional other paint for the top.
  box(paint, [s0, s1], [l0, l1], [z0, z1], top = paint) {
    const c = (i, j, k) => [i ? s1 : s0, j ? l1 : l0, k ? z1 : z0];
    this.face(paint, c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1));
    this.face(paint, c(1, 1, 0), c(0, 1, 0), c(0, 1, 1), c(1, 1, 1));
    this.face(paint, c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1));
    this.face(paint, c(0, 1, 0), c(0, 0, 0), c(0, 0, 1), c(0, 1, 1));
    this.face(top, c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1));
    this.face(paint, c(0, 1, 0), c(1, 1, 0), c(1, 0, 0), c(0, 0, 0));
    return this;
  }
  frame(a, b) {
    const d = unit(sub(b, a)), e = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const u = unit(cross(d, e));
    return [d, u, cross(d, u)];
  }
  // A round bar, or a cone. ends: 0 open, 1 both, 2 the first, 3 the last.
  rod(paint, a, b, r, r2 = r, n = 10, ends = 1) {
    return this.turned(paint, a, b, [[0, r], [1, r2]], n, ends);
  }
  // A turned shape: radii along the axis from a to b.
  turned(paint, a, b, profile, n = 14, ends = 0) {
    const [d, u, v] = this.frame(a, b), long = Math.hypot(...sub(b, a));
    const ring = profile.map(([k]) => mixed(a, d, k * long, d, 0));
    const spot = (i, j) => {
      const w = (j * 2 * Math.PI) / n;
      return mixed(ring[i], u, profile[i][1] * Math.cos(w), v, profile[i][1] * Math.sin(w));
    };
    for (let i = 1; i < profile.length; i++) {
      const run = (profile[i][0] - profile[i - 1][0]) * long, rise = profile[i][1] - profile[i - 1][1];
      const size = Math.hypot(run, rise) || 1;
      const slope = (j) => {
        const w = (j * 2 * Math.PI) / n, out = mixed([0, 0, 0], u, Math.cos(w), v, Math.sin(w));
        return mixed([0, 0, 0], out, run / size, d, -rise / size);
      };
      for (let j = 0; j < n; j++) {
        const [p, q, r, t] = [spot(i - 1, j), spot(i, j), spot(i, j + 1), spot(i - 1, j + 1)], [m, o] = [slope(j), slope(j + 1)];
        this.tri(paint, p, q, r, m, m, o);
        this.tri(paint, p, r, t, m, o, o);
      }
    }
    const lid = (i, way) => {
      const face = [d[0] * way, d[1] * way, d[2] * way];
      for (let j = 0; j < n; j++) this.tri(paint, ring[i], spot(i, j), spot(i, j + 1), face);
    };
    if (ends === 1 || ends === 2) lid(0, -1);
    if (ends === 1 || ends === 3) lid(profile.length - 1, 1);
    return this;
  }
  // A ring around an axis, for tyres, hand wheels and rims.
  ring(paint, at, axis, r, thick, n = 24, m = 6) {
    const d = unit(axis), [, u, v] = this.frame([0, 0, 0], d);
    const out = (i) => mixed([0, 0, 0], u, Math.cos((i * 2 * Math.PI) / n), v, Math.sin((i * 2 * Math.PI) / n));
    const spot = (i, j) => {
      const o = out(i), w = (j * 2 * Math.PI) / m, normal = mixed([0, 0, 0], o, Math.cos(w), d, Math.sin(w));
      return [mixed(mixed(at, o, r, d, 0), normal, thick, d, 0), normal];
    };
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const [a, na] = spot(i, j), [b, nb] = spot(i + 1, j), [c, nc] = spot(i + 1, j + 1), [e, ne] = spot(i, j + 1);
        this.tri(paint, a, b, c, na, nb, nc);
        this.tri(paint, a, c, e, na, nc, ne);
      }
    return this;
  }
  ball(paint, at, r, n = 8) {
    const profile = Array.from({ length: n + 1 }, (_, i) => [(1 - Math.cos((i * Math.PI) / n)) / 2, r * Math.sin((i * Math.PI) / n)]);
    return this.turned(paint, [at[0], at[1], at[2] - r], [at[0], at[1], at[2] + r], profile, n + 2);
  }
  // A wheel on a cross axle, its face at l. Spoked, with a flange and a counterweight.
  wheel(rim, spokes, [s, l, z], r, side, { arms = 10, weight = 0, crank = 0 } = {}) {
    const wide = 0.1, a = l - (side * wide) / 2, b = l + (side * wide) / 2;
    this.turned("steel", [s, a, z], [s, b, z], [[0, r + 0.028], [0.24, r + 0.028], [0.26, r], [1, r - 0.006]], 30);
    const inner = r * 0.86;
    for (const [x, way] of [[a, -side], [b, side]])
      for (let i = 0; i < 30; i++) {
        const p = (j, q) => [s + q * Math.cos((j * Math.PI) / 15), x, z + q * Math.sin((j * Math.PI) / 15)];
        const big = x === a ? r + 0.028 : r - 0.006;
        this.tri(rim, p(i, inner), p(i, big), p(i + 1, big), [0, way, 0]);
        this.tri(rim, p(i, inner), p(i + 1, big), p(i + 1, inner), [0, way, 0]);
      }
    this.turned(rim, [s, b, z], [s, a, z], [[0, inner], [1, inner]], 24);
    this.rod(spokes, [s, a, z], [s, b + side * 0.02, z], r * 0.2, r * 0.18, 12);
    if (!arms) return this.rod(spokes, [s, a + side * 0.02, z], [s, b - side * 0.03, z], inner, inner, 20);
    for (let i = 0; i < arms; i++) {
      const w = ((i + 0.5) * 2 * Math.PI) / arms;
      this.rod(spokes, [s + r * 0.15 * Math.cos(w), l, z + r * 0.15 * Math.sin(w)], [s + inner * Math.cos(w), l, z + inner * Math.sin(w)], r * 0.062, r * 0.05, 6, 0);
    }
    if (weight) {
      // Opposite the crank pin.
      const q = [], n = 7;
      for (let i = 0; i <= n; i++) {
        const w = Math.PI + crank - weight + (2 * weight * i) / n;
        q.push([s + inner * 0.99 * Math.cos(w), b, z + inner * 0.99 * Math.sin(w)]);
      }
      this.face(rim, ...(side > 0 ? q.reverse() : q));
    }
    return this;
  }
  // Split wood, ends out.
  billet(at, long, r, n = 5) {
    this.rod("bark", [at[0] - long / 2, at[1], at[2]], [at[0] + long / 2, at[1], at[2]], r, r, n, 0);
    for (const [s, way] of [[-long / 2, -1], [long / 2, 1]])
      for (let j = 0; j < n; j++) {
        const p = (i) => mixed([at[0] + s, at[1], at[2]], [0, 1, 0], r * Math.cos((i * 2 * Math.PI) / n), [0, 0, 1], r * Math.sin((i * 2 * Math.PI) / n));
        this.tri("split", [at[0] + s, at[1], at[2]], p(j), p(j + 1), [way, 0, 0]);
      }
    return this;
  }
  // A wall one plank thick across an axis, with openings [u0, u1, z0, z1]. The
  // inner face is dark, as in a cab. side points outward.
  wall(paint, inner, axis, at, side, [u0, u1], [z0, z1], holes = [], thick = 0.04) {
    const us = [...new Set([u0, u1, ...holes.flatMap((h) => h.slice(0, 2))])].sort((a, b) => a - b);
    const zs = [...new Set([z0, z1, ...holes.flatMap((h) => h.slice(2))])].sort((a, b) => a - b);
    const box = (p, a, b, u, v) => axis === "s" ? this.box(p, [min(a, b), max(a, b)], u, v) : this.box(p, u, [min(a, b), max(a, b)], v);
    for (let i = 1; i < us.length; i++)
      for (let j = 1; j < zs.length; j++) {
        const u = (us[i] + us[i - 1]) / 2, z = (zs[j] + zs[j - 1]) / 2;
        if (holes.some((h) => u > h[0] && u < h[1] && z > h[2] && z < h[3])) continue;
        const span = [[us[i - 1], us[i]], [zs[j - 1], zs[j]]], open = this.open;
        box(paint, at, at + side * thick / 2, ...span);
        this.open = 3;
        box(inner, at, at - side * thick / 2, ...span);
        this.open = open;
      }
    return this;
  }
  mesh(material, name = "") {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(this.pos), 3));
    geometry.setAttribute("normal", new T.BufferAttribute(new Float32Array(this.normal), 3));
    geometry.setAttribute("tint", new T.BufferAttribute(new Float32Array(this.tint), 4));
    geometry.computeBoundingSphere();
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(this.at[0], this.at[2], -this.at[1]);
    mesh.name = name;
    return mesh;
  }
}
export const shop = (at) => {
  const s = new Shop();
  if (at) s.at = at;
  return s;
};

const common = `
varying vec3 at;
varying vec3 face;
uniform vec3 lamp,fire;
uniform float lampPower,firePower,flicker;
`;
// The dusk of shaders.js, with an oil lamp, the fire and a sky for the brass to mirror.
export function engineMaterial(uniforms, map = null, inside = 1) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: map ? { DRAWN: 1 } : {},
    uniforms: { ...uniforms, ...headlamp, lift: uniforms.lift ?? { value: 0 }, drawn: { value: map }, inside: { value: inside } },
    vertexShader: `${common}
#ifdef DRAWN
varying vec2 st;
#else
attribute vec4 tint;
varying vec4 tinted;
#endif
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 at=p.xyz;
 face=mat3(modelMatrix)*normal;
#ifdef DRAWN
 st=uv;
#else
 tinted=tint;
#endif
 gl_Position=projectionMatrix*viewMatrix*p;
}`,
    fragmentShader: `${common}
#ifdef DRAWN
varying vec2 st;
uniform sampler2D drawn;
uniform float inside;
#else
varying vec4 tinted;
#endif
uniform float lift;
${beam}
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){
#ifdef DRAWN
 vec4 t=texture2D(drawn,st);
 if(t.a<.35)discard;
 vec4 paint=vec4(t.rgb,.08);
 float open=inside;
#else
 float open=floor(tinted.w)*.125;
 vec4 paint=vec4(tinted.rgb,(fract(tinted.w)-.05)/.9);
#endif
 vec3 v=cameraPosition-at;
 float depth=length(v);
 v/=depth;
 vec3 n=normalize(face);
 if(dot(n,v)<0.)n=-n;
 float sky=clamp(.50+.46*n.y-.08*n.x+.05*n.z,.09,1.);
 vec3 col=paint.rgb*vec3(.11,.128,.19)*(.25+.81*sky)*open*open;
 vec3 r=reflect(-v,n);
 float edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
 vec3 mirror=mix(vec3(.004,.004,.006),vec3(.10,.125,.195),smoothstep(-.12,.5,r.y));
 col+=mirror*open*paint.a*(.16+.84*edge)*mix(vec3(1.),paint.rgb*2.2,.6);
 vec3 a=lamp-at;float d=dot(a,a);a/=sqrt(d);
 float g=lampPower*flicker/(.12+d);
 col+=vec3(1.,.56,.21)*g*(paint.rgb*max(0.,dot(n,a)*.85+.15)+paint.a*.5*pow(max(0.,dot(normalize(a+v),n)),42.)*mix(vec3(1.),paint.rgb,.5));
 vec3 b=fire-at;float e=dot(b,b);b/=sqrt(e);
 float h=firePower/(.1+e);
 col+=vec3(1.,.33,.07)*h*(paint.rgb*max(0.,dot(n,b)*.8+.2)+paint.a*.35*pow(max(0.,dot(normalize(b+v),n)),18.));
 if(headlight.w>0.)col+=beam(at,n)*(paint.rgb+paint.a*.35*pow(max(0.,dot(normalize(normalize(headlight.xyz-at)+v),n)),24.));
 col+=(paint.rgb*.16+.012)*lift;
 float fog=clamp((depth-32.)/184.,0.,1.);
 col=mix(col,vec3(.36,.414,.59),.18*fog);
 col=mix(col,vec3(.253,.297,.409),.86*smoothstep(175.,1070.,depth));
 gl_FragColor=vec4(1.055*pow(max(vec3(.0005),col),vec3(1./2.4))-.055,1.);
}`,
  });
}
// Lettering or a dial on a flat plate, seen from the side that right and up make.
export function plate(material, at, right, up, wide, high) {
  const n = unit(cross(right, up)), pos = [], normal = [], uv = [];
  for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const p = mixed(at, right, (i - 0.5) * wide, up, (j - 0.5) * high);
    pos.push(p[0], p[2], -p[1]);
    normal.push(n[0], n[2], -n[1]);
    uv.push(i, j);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(pos), 3));
  geometry.setAttribute("normal", new T.BufferAttribute(new Float32Array(normal), 3));
  geometry.setAttribute("uv", new T.BufferAttribute(new Float32Array(uv), 2));
  geometry.computeBoundingSphere();
  return new T.Mesh(geometry, material);
}
// Things that shine by themselves: the fire, a flame, the lens of the headlamp.
export function glowMaterial(color) {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { color: { value: new T.Vector3(...color) }, power: { value: 1 }, time: { value: 0 } },
    vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec2 st;uniform vec3 color;uniform float power,time;
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){
 float w=noise(st*vec2(7.,5.)-vec2(0.,time*3.1))*.6+noise(st*vec2(15.,9.)-vec2(time,time*5.3))*.4;
 gl_FragColor=vec4(pow(color*power*(.55+.9*w),vec3(1./2.2)),1.);
}`,
  });
}
// Lettering and dials, drawn on a canvas.
export function drawing(wide, high, draw) {
  const canvas = document.createElement("canvas");
  canvas.width = wide;
  canvas.height = high;
  draw(canvas.getContext("2d"), wide, high);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
