import * as T from "three";
import { edger, planer, saw, swing } from "./millPlan.js";
import { lit, millLight } from "./millPaint.js";
import { noise } from "../smoke.js";
import { shop } from "../machinery/workshop.js";
// What the saws and the planer throw: fine grains that fly with the teeth, a haze of
// them that hangs in the air, chips, flakes of bark and curled shavings that come to rest
// on the floor, and the heaps that grow under the machines. All of it is made once, and
// used again from the oldest.
const { PI, cos, sin, exp, max, min, floor, random, hypot } = Math;
const GRAINS = 3200, HAZE = 60, FLAKES = 130, CURLS = 90;
const chance = (i, k) => { const x = sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - floor(x); };

// --- Grains. Each is a dot drawn out along its way, as the eye sees it. ---
const grainVertex = `
attribute float size;
attribute vec4 going; // how fast, and how much is left of it
varying vec4 tint;
varying vec3 along; // the way on the screen, and how long for its width
uniform float lift;
${millLight}
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.),q=modelViewMatrix*vec4(going.xyz,0.);
 vec4 at=modelMatrix*vec4(position,1.);
 float far=max(.25,-p.z),soft=step(.05,size),blur=length(q.xy)*.008,big=size+blur*(1.-soft);
 along=vec3(length(q.xy)>.01?normalize(q.xy):vec2(1.,0.),big/max(size,.0001));
 gl_Position=projectionMatrix*p;
 // Never less than a dot of the screen, but then as thin as it would be.
 float dots=big*projectionMatrix[1][1]*600./far,drawn=max(dots,1.5);
 gl_PointSize=drawn;
 float wood=fract(size*7919.);
 vec3 lamp=light(vec4(mix(vec3(.60,.42,.235),vec3(.74,.57,.36),wood)*(1.+.25*lift),0.),at.xyz,vec3(0.,1.,0.),1.)*.75+light(vec4(.3,.22,.13,0.),at.xyz,vec3(0.,-1.,0.),1.);
 tint=vec4(shown(haze(lamp,far)),mix(min(1.,dots/drawn*1.5)*.95,.030*smoothstep(0.,.5,going.w)*smoothstep(.3,1.2,far),soft));
 tint.rgb=mix(tint.rgb,vec3(dot(tint.rgb,vec3(.33))),.45*soft);
 if(soft>.5)along.z=-1.;
}`;
const grainFragment = `
varying vec4 tint;
varying vec3 along;
void main(){
 vec2 p=(gl_PointCoord-.5)*2.;
 p.y=-p.y;
 float a;
 if(along.z<0.)a=exp(-dot(p,p)*3.2)-.04;
 else{vec2 q=vec2(dot(p,along.xy),(p.x*along.y-p.y*along.x)*along.z);a=1.-smoothstep(.55,1.,length(q));}
 if(a<=.01)discard;
 gl_FragColor=vec4(tint.rgb,tint.a*a);
}`;

// --- Chips, bark and shavings. ---
const pieceVertex = `
attribute vec3 tint;
attribute vec3 rim; // along the piece, across it, and how far in it is rolled
varying vec3 at;
varying vec3 face;
varying vec3 hue;
varying vec3 way;
void main(){
 mat4 m=modelMatrix*instanceMatrix;
 vec4 p=m*vec4(position,1.);
 at=p.xyz;face=mat3(m)*normal;hue=tint;way=rim;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const pieceFragment = `
varying vec3 at;
varying vec3 face;
varying vec3 hue;
varying vec3 way;
uniform float lift;
${millLight}
void main(){
 float depth=length(cameraPosition-at);
 vec3 n=normalize(face),v=(cameraPosition-at)/depth;
 if(dot(n,v)<0.)n=-n;
 vec3 col=hue*(.86+.22*sin(way.y*31.+way.x*2.)*sin(way.y*17.))*way.z;
 gl_FragColor=vec4(shown(haze(light(vec4(col,.10),at,n,.9)+col*.12*lift,depth)),1.);
}`;
// The heaps: grains upon grains, pale where they are fresh, with a splinter here and there.
const heapVertex = `
attribute vec4 look;
varying vec3 at;
varying vec3 face;
varying float pale;
void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 at=p.xyz;face=mat3(modelMatrix)*normal;pale=look.w/127.;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
const heapFragment = `
varying vec3 at;
varying vec3 face;
varying float pale;
uniform float lift;
${millLight}
${noise}
void main(){
 float depth=length(cameraPosition-at),near=1.-smoothstep(1.,5.,depth),mid=1.-smoothstep(5.,14.,depth);
 vec3 n=normalize(face),v=(cameraPosition-at)/depth;
 if(dot(n,v)<0.)n=-n;
 vec2 p=at.xz+at.y*vec2(.61,-.43);
 float lumps=noise(p*19.),coarse=mix(.5,noise(p*130.+7.),mid),fine=mix(.5,noise(p*430.),near);
 // Loose grains cast the light about, so the heap has no hard sides.
 n=normalize(n+vec3(coarse-.5,0.,fine-.5)*.7+vec3(0.,.25,0.));
 vec3 col=mix(vec3(.40,.265,.135),vec3(.60,.44,.255),clamp(.25+.5*lumps+.9*(coarse-.5)+.7*(fine-.5),0.,1.))*pale;
 col*=1.-.55*smoothstep(.80,.92,coarse)*mid;
 gl_FragColor=vec4(shown(haze(light(vec4(col,0.),at,n,.85)+col*.12*lift,depth)),1.);
}`;
// A strip of wood along x, from rows of [x, y, how light]. Its edges are a little frayed.
function strip(rows, wide, point = 0) {
  const pos = [], nor = [], rim = [], n = rows.length;
  for (let i = 0; i + 1 < n; i++) {
    const [a, b, k] = rows[i], [c, d, m] = rows[i + 1], long = hypot(c - a, d - b) || 1, nx = -(d - b) / long, ny = (c - a) / long;
    const w = (j) => (wide / 2) * (1 - point * Math.abs((2 * j) / (n - 1) - 1) ** 2) * (0.9 + 0.2 * chance(j, 3)), u = i / (n - 1), t = (i + 1) / (n - 1);
    const put = (x, y, z, q, l) => { pos.push(x, y, z); nor.push(nx, ny, 0); rim.push(q, z > 0 ? 1 : 0, l); };
    put(a, b, -w(i), u, k); put(c, d, w(i + 1), t, m); put(c, d, -w(i + 1), t, m);
    put(a, b, -w(i), u, k); put(a, b, w(i), u, k); put(c, d, w(i + 1), t, m);
  }
  const g = new T.InstancedBufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  g.setAttribute("rim", new T.Float32BufferAttribute(rim, 3));
  return g;
}
// A shaving comes off the knife rolled up, tighter toward its end.
const roll = (turns, r, n) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, w = u * turns * 2 * PI, k = r * (1 - 0.62 * u); return [k * sin(w) + 0.004 * i, r - k * cos(w), 0.72 + 0.4 * (1 - u)]; });

const turned = new T.Quaternion(), tip = new T.Euler(), where = new T.Vector3(), big = new T.Vector3(), matrix = new T.Matrix4();
class Scatter {
  constructor(geometry, material, most, rest) {
    this.most = most;
    this.rest = rest; // how high it lies on the floor
    this.mesh = new T.InstancedMesh(geometry, material, most);
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.tint = new T.InstancedBufferAttribute(new Float32Array(most * 3), 3);
    geometry.setAttribute("tint", this.tint);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.next = this.live = 0;
    // place and size, speed, the way it lies, how it tumbles, and what is left of it
    this.at = new Float32Array(most * 4);
    this.go = new Float32Array(most * 3);
    this.lie = new Float32Array(most * 3);
    this.roll = new Float32Array(most * 3);
    this.left = new Float32Array(most);
  }
  add(s, l, z, vs, vl, vz, spread, size, r, g, b) {
    const i = this.next, j = i * 3, k = i * 4;
    this.next = (i + 1) % this.most;
    this.mesh.count = max(this.mesh.count, i + 1);
    this.at[k] = s; this.at[k + 1] = z; this.at[k + 2] = -l; this.at[k + 3] = size;
    this.go[j] = vs + (random() - 0.5) * spread * 2; this.go[j + 1] = vz + (random() - 0.4) * spread * 2; this.go[j + 2] = -vl - (random() - 0.5) * spread * 1.6;
    for (let a = 0; a < 3; a++) { this.lie[j + a] = random() * 6.28; this.roll[j + a] = (random() - 0.5) * 22; }
    this.left[i] = 9 + 9 * random();
    const k2 = 0.75 + 0.45 * random();
    this.tint.array[j] = r * k2; this.tint.array[j + 1] = g * k2; this.tint.array[j + 2] = b * k2;
    this.tint.needsUpdate = true;
    this.live = 1;
  }
  show(dt) {
    if (!this.live) return;
    this.live = 0;
    const drag = exp(-dt * 1.7), { at, go, lie, roll, left } = this;
    for (let i = 0; i < this.mesh.count; i++) {
      const j = i * 3, k = i * 4;
      if (left[i] > 0) {
        this.live++;
        left[i] -= dt;
        go[j] *= drag; go[j + 1] = go[j + 1] * drag - 8 * dt; go[j + 2] *= drag;
        for (let a = 0; a < 3; a++) { at[k + a] += go[j + a] * dt; lie[j + a] += roll[j + a] * dt; }
        const low = this.rest * at[k + 3];
        if (at[k + 1] < low) {
          // It comes down flat, slides a little and lies.
          at[k + 1] = low; go[j + 1] = 0; go[j] *= 0.8; go[j + 2] *= 0.8;
          roll[j] = roll[j + 1] = roll[j + 2] = 0;
          lie[j] = 0.3 * sin(i * 7); lie[j + 2] = 0.24 * sin(i * 5);
        }
      }
      const size = at[k + 3] * min(1, max(0, left[i]) * 1.5);
      matrix.compose(where.set(at[k], at[k + 1], at[k + 2]), turned.setFromEuler(tip.set(lie[j], lie[j + 1], lie[j + 2], "YXZ")), big.setScalar(max(size, 1e-5)));
      matrix.toArray(this.mesh.instanceMatrix.array, i * 16);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}

// --- Heaps. One metre across, as steep as loose dust lies, with what rolled down around it. ---
const heapRows = (k, high) => Array.from({ length: 11 }, (_, i) => Array.from({ length: 33 }, (_, j) => {
  const a = ((j % 32) * 2 * PI) / 32, u = 1 - i / 10, edge = 1 + 0.08 * sin(a * 2 + k) + 0.03 * sin(a * 5 + k * 3) + 0.012 * sin(a * 9 + k), r = max(0.004, u) * 0.5 * edge;
  const lump = i === 10 || i === 0 ? 0 : 0.016 * (chance((j % 32) + i * 40, k) - 0.5) + 0.008 * sin(a * 3 + i);
  return [r * cos(a), r * sin(a), i === 0 ? 0 : 0.004 + high * ((1 - u) ** 1.25 * 0.9 + 0.1 * (1 - u * u)) - 0.03 * exp(-((u / 0.16) ** 2)) + lump];
}));
function dustHeap() {
  const b = shop();
  b.shade = 1.05;
  b.surface("sawdust", heapRows(1, 0.5));
  for (let i = 0; i < 90; i++) {
    const a = chance(i, 1) * 2 * PI, r = 0.42 + 0.3 * chance(i, 2) ** 2, w = chance(i, 3) * PI, m = 0.004 + 0.012 * chance(i, 4) ** 2, s = r * cos(a), l = r * sin(a), z = 0.012 + max(0, 0.46 - r) * 0.9;
    b.shade = 0.8 + 0.5 * chance(i, 5);
    b.face("sawdust", [s - m * cos(w), l - m * sin(w), z], [s + m * sin(w) * 0.6, l - m * cos(w) * 0.6, z + 0.002], [s + m * cos(w), l + m * sin(w), z + 0.004], [s - m * sin(w) * 0.6, l + m * cos(w) * 0.6, z + 0.001]);
  }
  return b;
}
// Under the planer it is shavings, curl upon curl.
function shavings() {
  const b = shop();
  b.shade = 0.8;
  b.surface("sawdust", heapRows(4, 0.36));
  for (let i = 0; i < 230; i++) {
    const a = chance(i, 1) * 2 * PI, u = chance(i, 2) ** 0.6, r = 0.58 * u, w = chance(i, 3) * 2 * PI, c = cos(w), d = sin(w), wide = 0.045 + 0.045 * chance(i, 4), R = 0.026 + 0.03 * chance(i, 5) ** 2, turns = 0.8 + 0.6 * chance(i, 6), n = 6, tilt = 0.7 * (chance(i, 7) - 0.5);
    const s0 = r * cos(a), l0 = r * sin(a), z0 = 0.36 * max(0, 1 - u / 0.84) ** 1.25 * 0.95 + 0.004;
    b.shade = 0.85 + 0.6 * chance(i, 8);
    const at = (k, side) => { const t = (k / n) * turns * 2 * PI + chance(i, 9) * 6, q = R * (1 - (0.45 * k) / n), x = q * cos(t), y = side * wide; return [s0 + x * c - y * d, l0 + x * d + y * c, z0 + R * 0.75 + q * sin(t) + y * tilt]; };
    for (let k = 0; k < n; k++) b.face("fir", at(k, -0.5), at(k + 1, -0.5), at(k + 1, 0.5), at(k, 0.5));
  }
  return b;
}

// Which machine throws, by its place in the line.
const HEAD = 0, EDGER = 1, SWING = 2, PLANER = 3;
const machine = (s) => (s < (saw.s + edger.s) / 2 ? HEAD : s < (edger.s + swing.s) / 2 ? EDGER : s < (swing.s + planer.s) / 2 ? SWING : PLANER);
const MANY = [6, 3.4, 3.4, 0.7]; // grains for each that is asked for

export function sawdust(kit) {
  const N = GRAINS + HAZE, pos = new Float32Array(N * 3), size = new Float32Array(N), speed = new Float32Array(N * 4);
  const geometry = new T.BufferGeometry(), at = new T.BufferAttribute(pos, 3), wide = new T.BufferAttribute(size, 1), going = new T.BufferAttribute(speed, 4);
  for (const a of [at, wide, going]) a.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute("position", at);
  geometry.setAttribute("size", wide);
  geometry.setAttribute("going", going);
  const lift = { value: 0 }, mesh = new T.Group();
  const points = new T.Points(geometry, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...lit(kit.uniforms), lift }, vertexShader: grainVertex, fragmentShader: grainFragment }));
  points.frustumCulled = false;
  points.name = "grains";
  const wood = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...lit(kit.uniforms), lift }, vertexShader: pieceVertex, fragmentShader: pieceFragment });
  const loose = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...lit(kit.uniforms), lift }, vertexShader: heapVertex, fragmentShader: heapFragment });
  const flakes = new Scatter(strip([[-0.5, 0.06, 1], [-0.2, 0, 0.9], [0.15, 0.01, 1], [0.5, 0.09, 0.95]], 0.42, 0.7), wood, FLAKES, 0.05);
  const curls = new Scatter(strip(roll(1.35, 0.35, 14), 0.62), wood, CURLS, 0.03);
  flakes.mesh.name = "flakes";
  curls.mesh.name = "curls";
  mesh.add(points, flakes.mesh, curls.mesh);
  mesh.name = "dust";
  points.visible = false;
  let next = 0, nextHaze = 0, live = 0;
  const owed = new Float32Array(4), owedBits = new Float32Array(4), owedHaze = new Float32Array(4);

  // The heaps under head saw, edger, swing saw and planer.
  const heaps = [[saw.s - 0.62, saw.l, 0.5, 0.35, 0.95], [edger.s + 0.1, 1.6, 0.8, 0.12, 0.7], [swing.s, 1.45, 0.8, 0.12, 0.7], [planer.s + 0.4, 2.62, 0.6, 0.14, 0.7]].map(([s, l, tall, first, most], i, all) => {
    const heap = i === 0 || i === 3 ? kit.add(i ? shavings() : dustHeap(), "heap" + i) : all.first.clone(false);
    heap.material = loose;
    if (i === 0) all.first = heap;
    if (i === 1 || i === 2) { heap.name = "heap" + i; heap.rotation.y = i * 2.1; kit.group.add(heap); }
    heap.position.set(s, 0, -l);
    heap.scale.set(first, first * tall, first);
    return { mesh: heap, tall, size: first, most };
  });
  const grow = (h, by) => { h.size = min(h.most, h.size + by * (1 - h.size / (h.most * 1.05))); h.mesh.scale.set(h.size, h.size * h.tall, h.size); };

  const grain = (i, s, l, z, vs, vl, vz, wild, side, big, lasts) => {
    const j = i * 3, k = i * 4;
    pos[j] = s; pos[j + 1] = z; pos[j + 2] = -l;
    // Few fly far from the way of the teeth.
    const a = (random() + random() + random() - 1.5) * wild, b = (random() + random() + random() - 1.5) * wild, fast = 0.55 + 0.75 * random();
    speed[k] = vs * fast + a; speed[k + 1] = vz * fast + b; speed[k + 2] = -vl * fast + (random() + random() - 1) * side; speed[k + 3] = lasts;
    size[i] = big;
    live = 1;
  };
  return {
    mesh, heaps, grow,
    // So many of the usual ones, from where and which way. spread is how wild they fly.
    throw(count, s, l, z, [vs, vl, vz], spread) {
      const m = machine(s), up = vz > 0, many = (owed[m] += count * MANY[m]);
      // The sheet of dust is as thin as the cut and spreads along the plate.
      for (let k = floor(many); k > 0; k--) {
        const back = random() * 0.02, u = (random() - 0.5) * 0.10;
        grain(next, s - vs * back + u, l + (random() - 0.5) * 0.012, z - vz * back + (m === HEAD ? u * 0.6 : 0), vs, vl, vz, spread * 1.5, spread * (m === HEAD ? 0.5 : 0.8), 0.0007 + 0.0014 * random() + 0.0032 * random() ** 8, 0.7 + 0.9 * random());
        next = (next + 1) % GRAINS;
      }
      owed[m] -= floor(owed[m]);
      if ((owedHaze[m] += count * 0.032) >= 1) {
        owedHaze[m] = 0;
        grain(GRAINS + nextHaze, s, l, max(0.1, z), vs * 0.45, vl * 0.4, vz * 0.3, 0.25, 0.25, 0.22 + 0.25 * random(), 1.6 + 1.2 * random());
        nextHaze = (nextHaze + 1) % HAZE;
      }
      // Splinters and rind from the head saw, bark from the edger, curls from the planer.
      owedBits[m] += count * [0.013, 0.035, 0.02, 0.32][m];
      while (owedBits[m] >= 1) {
        owedBits[m]--;
        if (m === PLANER) curls.add(s, l + (random() - 0.5) * 0.35, z, vs, vl, vz, spread * 0.9, 0.035 + 0.05 * random(), 0.62, 0.43, 0.245);
        else if (random() < (m === SWING ? 0.1 : up ? 0.75 : 0.5)) flakes.add(s, l, z, vs * 0.8, vl, vz * 0.8, spread, 0.022 + 0.05 * random() ** 2, 0.135, 0.075, 0.042);
        else flakes.add(s, l, z, vs, vl, vz, spread, 0.012 + 0.03 * random() ** 2, 0.58, 0.40, 0.23);
      }
    },
    show(dt) {
      flakes.show(dt);
      curls.show(dt);
      if (!live) return (points.visible = false);
      live = 0;
      points.visible = true;
      // Dust is so light that the air soon holds it. The coarse grains fall first.
      for (let i = 0; i < N; i++) {
        const k = i * 4;
        if (speed[k + 3] <= 0) continue;
        const j = i * 3, haze = i >= GRAINS, drag = exp(-dt * (haze ? 1.1 : 3.4 - 380 * min(0.005, size[i])));
        live++;
        speed[k + 3] -= dt;
        speed[k] *= drag; speed[k + 2] *= drag;
        speed[k + 1] = speed[k + 1] * drag - (haze ? 0.12 : 6.5) * dt;
        pos[j] += speed[k] * dt; pos[j + 1] += speed[k + 1] * dt; pos[j + 2] += speed[k + 2] * dt;
        if (haze) size[i] += 0.16 * dt;
        else if (pos[j + 1] < 0.008) { pos[j + 1] = 0.008; speed[k] = speed[k + 1] = speed[k + 2] = 0; }
        if (speed[k + 3] <= 0) size[i] = 0;
      }
      at.needsUpdate = wide.needsUpdate = going.needsUpdate = true;
    },
  };
}
