// Yesler's first wharves and the breastwork of 1856, from data/first/works.json, and the stumps
// that the first clearing left.
import * as T from "three";
import works from "../../data/first/works.json";
import { headlamp } from "../headlamp.js";
import { streetLight } from "../streetLight.js";
import { light as hours } from "../daylight.js";
import { clearing } from "../clearing.js";
import { inside } from "../firstmill/firstFloors.js";
import { gangway } from "../firstmill/firstPlan.js";
import { grass } from "../grass.js";
import { light, place } from "../later/ground/shader.js";
import { tide } from "../tide.js";
import { local, scene } from "./land.js";

const { decks, ramps, breastwork: wall } = works, EARTH = 1, STUMP = 2, CUT = 3, THICK = 0.06;
const standing = (o, year) => year >= o.start && year < o.end;
const holds = ([a, b, c, d], u, v) => u >= a && u <= c && v >= b && v <= d;

// What one walks on, or null.
export function top(x, y, year) {
  if (year >= 1874.5) return null;
  const [u, v] = local(x, y);
  for (const o of decks) if (standing(o, year) && holds(o.box, u, v)) return o.level;
  for (const o of ramps) if (standing(o, year) && holds(o.box, u, v)) return o.level[0] + ((o.level[1] - o.level[0]) * (u - o.box[0])) / (o.box[2] - o.box[0]);
  return null;
}
// The breastwork stops who walks.
export function blocked(x, y, year) {
  if (!standing(wall, year)) return false;
  const [u, v] = local(x, y);
  return wall.lines.some((line) => line.slice(1).some(([c, d], i) => {
    const [a, b] = line[i], p = c - a, q = d - b, t = Math.max(0, Math.min(1, ((u - a) * p + (v - b) * q) / (p * p + q * q)));
    return Math.hypot(u - a - t * p, v - b - t * q) < 0.55;
  }));
}

// Stumps of the trees that fell before the battle, for some years each. Who used the street had
// those out of the way soon, and the gangway of the mill went over none. How high and how long they
// stood is a guess.
const under = (x, y) => { const [s, l] = inside(x, y); return s > gangway.s[0] - 1 && s < 0 && Math.abs(l) < gangway.half + 0.9; };
export function stumps(trees) {
  return trees.filter(([x, y, , h, end]) => h > 5 && end < 1856.2 && !under(x, y)).map(([x, y, z, h, end]) => {
    const [u, v] = local(x, y), luck = Math.abs(x * 3.7 + y * 1.3) % 1, street = Math.abs(u) < 7 && v < 4;
    return { at: [x, y, z], r: 0.3 + 0.013 * (h - 20) + 0.2 * luck, high: 0.7 + 0.8 * luck, start: end, end: end + (street ? 0.8 : 3 + 2.2 * luck) };
  });
}
export function build(ground, viewer, trees = []) {
  const pos = [], normal = [], life = [], grain = [];
  function face(p, n, o, kind, along) {
    for (const k of [0, 1, 2, 0, 2, 3]) {
      pos.push(p[k][0], p[k][2], -p[k][1]);
      normal.push(...n);
      life.push(o.start, o.end);
      grain.push(...along[k], kind);
    }
  }
  // A box on a slanting foot: from p to q, half as wide on both sides, between two heights at each end.
  function box(p, q, half, low, high, o, kind = 0) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, a = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], s = [-a[1] * half, a[0] * half], shift = (p[0] * 7.3 + p[1] * 3.1) % 50;
    const at = (e, side, up) => { const m = e ? q : p; return [m[0] + side * s[0], m[1] + side * s[1], (up ? high : low)[e]]; };
    for (const side of [-1, 1]) face([at(0, side, 0), at(1, side, 0), at(1, side, 1), at(0, side, 1)], [side * -a[1], side * a[0], 0], o, kind, [[shift, low[0]], [shift + l, low[1]], [shift + l, high[1]], [shift, high[0]]]);
    face([at(0, -1, 1), at(1, -1, 1), at(1, 1, 1), at(0, 1, 1)], [0, 0, 1], o, kind, [[shift, 0], [shift + l, 0], [shift + l, 2 * half], [shift, 2 * half]]);
    for (const e of [0, 1]) face([at(e, -1, 0), at(e, 1, 0), at(e, 1, 1), at(e, -1, 1)], [(e ? 1 : -1) * a[0], (e ? 1 : -1) * a[1], 0], o, kind, [[0, low[e]], [2 * half, low[e]], [2 * half, high[e]], [0, high[e]]]);
  }
  for (const o of stumps(trees)) {
    const [x, y, z] = o.at, n = 7, spot = (i, w, up) => { const a = (i * 2 * Math.PI) / n + x; return [x + w * Math.cos(a), y + w * Math.sin(a), z + up]; };
    const top = (i) => o.high * (1 + 0.09 * Math.cos(i % n));
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) * 2 * Math.PI) / n + x;
      face([spot(i, o.r * 1.5, -0.2), spot(i + 1, o.r * 1.5, -0.2), spot(i + 1, o.r, top(i + 1)), spot(i, o.r, top(i))], [Math.cos(a), Math.sin(a), 0], o, STUMP, [[i, 0], [i + 1, 0], [i + 1, o.high], [i, o.high]]);
      face([spot(i, o.r, top(i)), spot(i + 1, o.r, top(i + 1)), spot(0, 0, o.high * 0.95), spot(0, 0, o.high * 0.95)], [0, 0, 1], o, CUT, [[1, 0], [1, 0], [0, 0], [0, 0]]);
    }
  }
  for (const o of decks) {
    const [a, b, c, d] = o.box, z = o.level;
    // Planks across the wharf, on stringers and rows of piles.
    for (let u = a; u < c - 0.01; u += 1.2) {
      const m = (b + d) / 2;
      for (const s of [-1, 1]) box(scene(u + 0.6, m), scene(u + 0.6, s > 0 ? d : b), 0.6, [z - 0.09, z - 0.09], [z, z], o);
    }
    for (let v = b + 0.4; v < d; v += (d - b - 0.8) / 4 - 1e-6) {
      box(scene(a, v), scene(c, v), 0.15, [z - 0.45, z - 0.45], [z - 0.09, z - 0.09], o);
      for (let u = a + 0.4; u < c; u += 4) { const p = scene(u - 0.15, v), q = scene(u + 0.15, v); box(p, q, 0.15, [z - 6, z - 6], [z - 0.45, z - 0.45], o); }
    }
  }
  for (const o of ramps) {
    const [a, b, c, d] = o.box, m = (b + d) / 2, l = o.level;
    box(scene(a, m), scene(c, m), (d - b) / 2, [l[0] - 0.12, l[1] - 0.12], l, o);
  }
  // Two board fences with earth between them, and posts outside.
  for (const line of wall.lines) for (let i = 1; i < line.length; i++) {
    const [a, b] = line[i - 1], [c, d] = line[i], long = Math.hypot(c - a, d - b), n = Math.ceil(long / 2.4), p = (c - a) / long, q = (d - b) / long;
    for (let k = 0; k < n; k++) {
      const at = (t, side) => scene(a + ((c - a) * t) / n - q * side, b + ((d - b) * t) / n + p * side), foot = (t) => ground(...at(t, 0));
      const g = [foot(k), foot(k + 1)];
      if (!g.every(Number.isFinite)) continue;
      const low = g.map((z) => z - 0.35), high = g.map((z) => z + wall.high), w = wall.wide / 2 + THICK / 2;
      for (const s of [-1, 1]) {
        box(at(k, s * w), at(k + 1, s * w), THICK / 2, low, high, wall);
        const e = 0.06 / (long / n);
        box(at(k + 0.5 - e, s * (w + 0.09)), at(k + 0.5 + e, s * (w + 0.09)), 0.06, [low[0], low[0]].map((z) => Math.min(z, low[1])), [0, 0].map(() => (high[0] + high[1]) / 2 + 0.12), wall);
      }
      box(at(k, 0), at(k + 1, 0), wall.wide / 2, low, high.map((z) => z - 0.07), wall, EARTH);
    }
  }
  const geometry = new T.BufferGeometry();
  for (const [name, list, size] of [["position", pos, 3], ["normal", normal, 3], ["life", life, 2], ["grain", grain, 3]]) geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(list), size));
  geometry.computeBoundingSphere();
  const material = new T.ShaderMaterial({
    uniforms: { ...tide, ...headlamp, ...streetLight, ...hours, ...clearing, visibility: viewer.material.uniforms.visibility },
    side: T.DoubleSide,
    vertexShader: `
attribute vec2 life;
attribute vec3 grain;
varying vec3 at;
varying vec3 up;
varying vec3 wood;
${place}
void main(){
 at=vec3(position.x,-position.z,position.y);up=normal;wood=grain;
 gl_Position=today<life.x||today>=life.y?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(at.x,at.z,-at.y,1.);
}`,
    fragmentShader: `
${light}${grass}
varying vec3 up;
varying vec3 wood;
void main(){
 if(at.z<tideline)discard;
 vec3 v=vec3(cameraPosition.x,-cameraPosition.z,cameraPosition.y)-at,n=normalize(up);
 float depth=length(v),sky=.55+.45*n.z-.12*n.x-.07*n.y;
 vec3 col;
 if(wood.z>2.5)col=vec3(.105,.078,.05)*(.7+.35*sin(wood.x*38.)*(1.-smoothstep(6.,20.,depth))*.5+.3*noise(at.xy*9.));
 else if(wood.z>1.5)col=vec3(.034,.027,.022)*(.55+.9*noise(vec2(wood.x*7.+at.x,wood.y*1.7)));
 else if(wood.z>.5)col=vec3(.043,.037,.033)*(.45+.6*noise(at.xy*4.)+.4*noise(at.xy*11.));
 else {
  // Sawn boards, 24 cm wide, with dark joints.
  float row=(abs(n.z)>.5?wood.y:wood.y+.05)/.24,board=floor(row),edge=abs(fract(row)-.5);
  float streak=noise(vec2(wood.x*1.3+board*7.,row*9.)),tone=noise(vec2(board*3.7,floor(wood.x/4.8)*5.1));
  col=mix(vec3(.036,.033,.031),vec3(.07,.063,.054),.6*tone+.4*streak);
  col*=1.-.62*smoothstep(.44,.49,edge)*(1.-smoothstep(12.,45.,depth));
  col*=.72+.5*noise(at.xy*vec2(.9,1.1)+at.z);
  col*=.62+.38*smoothstep(-54.6,-53.2,at.z);
 }
 gl_FragColor=seen(col*sky,n);
}`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "First works";
  viewer.scene.add(mesh);
  return mesh;
}
