import * as T from "three";
import { randomSeries } from "../evening.js";
import { beam, headlamp } from "../headlamp.js";
import { light } from "../daylight.js";
import { dusk } from "../horizon.js";
import { clamp } from "../maths.js";
// The steam and smoke of the engines, puff by puff. One pool of soft cards serves
// all of them. Each beat of the exhaust throws its own puff, as in engineVoice.js.
const { PI, floor, sin, exp, min, max, abs, sqrt } = Math;

const MOST = 900, WIDE = 12; // puffs, and numbers for each on the card
const FAR = 650; // no steam from an engine farther off than this
// A light air from the north-west.
const AIR = [0.42, 0, 0.42];
// Linear light at dusk: steam, coal smoke and wood smoke.
const STEAM = [0.185, 0.22, 0.31], COAL = [0.021, 0.018, 0.018], WOOD = [0.066, 0.072, 0.092], SPARK = [1, 0.5, 0.14];

const rand = randomSeries(1878);
const either = () => rand() * 2 - 1;

// Four billows drawn once: the slope of the cloud in red and green, how thick in blue.
function billows(size = 128) {
  const wide = size * 2, data = new Uint8Array(wide * wide * 4), lattice = Float32Array.from({ length: 4096 }, randomSeries(41));
  const noise = (x, y) => {
    const i = floor(x), j = floor(y), u = x - i, v = y - j, f = u * u * (3 - 2 * u), g = v * v * (3 - 2 * v);
    const at = (a, b) => lattice[((b & 63) << 6) | (a & 63)];
    const low = at(i, j) + (at(i + 1, j) - at(i, j)) * f, high = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * f;
    return low + (high - low) * g;
  };
  const height = new Float32Array(size * size);
  for (let k = 0; k < 4; k++) {
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const x = (i + 0.5) / size * 2 - 1, y = (j + 0.5) / size * 2 - 1, p = x * 1.9 + k * 17, q = y * 1.9 + k * 9;
        // No puff is round.
        const r = min(1, sqrt(x * x + y * y) / (0.62 + 0.38 * noise(p * 1.1 + 31, q * 1.1 + 7)));
        const bend = noise(p + 5, q + 3) - 0.5;
        // Rounded lobes, with sharp creases between them.
        let lobes = 0, part = 0.6;
        for (let o = 0.9; o < 12; o *= 2.2, part *= 0.44) lobes += part * (1 - abs(2 * noise(p * o + bend, q * o - bend) - 1));
        height[j * size + i] = max(0, 1 - r * r) * 0.98 + (lobes - 0.68) * 1.35 * min(1, (1 - r) * 3);
      }
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const at = (a, b) => height[clamp(b, 0, size - 1) * size + clamp(a, 0, size - 1)];
        const o = ((j + (k >> 1) * size) * wide + i + (k & 1) * size) * 4;
        data[o] = 255 * clamp(0.5 - (at(i + 2, j) - at(i - 2, j)) * 1.7);
        data[o + 1] = 255 * clamp(0.5 - (at(i, j + 2) - at(i, j - 2)) * 1.7);
        data[o + 2] = 255 * clamp(at(i, j));
        data[o + 3] = 255;
      }
  }
  const map = new T.DataTexture(data, wide, wide);
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function cards(buffer) {
  const geometry = new T.InstancedBufferGeometry(), pos = [], index = [];
  // An octagon leaves out the empty corners of a square.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * PI) / 4;
    pos.push(1.0824 * Math.cos(a), 1.0824 * sin(a), 0);
    if (i > 1) index.push(0, i - 1, i);
  }
  geometry.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geometry.setIndex(index);
  ["puff", "look", "tone"].forEach((name, i) => geometry.setAttribute(name, new T.InterleavedBufferAttribute(buffer, 4, i * 4)));
  geometry.instanceCount = 0;
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    // The alpha of the picture keeps how much one sees through the steam. The
    // contact shade in shaders.js belongs to the walls behind, and pales with them.
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    blendSrcAlpha: T.ZeroFactor,
    blendDstAlpha: T.OneMinusSrcAlphaFactor,
    side: T.DoubleSide,
    uniforms: { billow: { value: null }, ...headlamp, ...light },
    vertexShader: `
attribute vec4 puff,look,tone; // place and radius; opacity, wear, turn, drawing; light and the ground below
varying vec2 st;
varying vec3 bright,dark,sun;
varying float opacity,wear,above;
${beam}
${dusk}
void main(){
 vec4 centre=viewMatrix*vec4(puff.xyz,1.);
 float depth=length(centre.xyz),r=puff.w;
 bool spark=look.x<0.;
 // Thin out what comes near the eye, and do not draw it at all when it is there.
 float clear=spark?1.:smoothstep(.7,3.4,depth-.45*r);
 opacity=look.x*clear;
 wear=look.y;
 if(clear<.004){gl_Position=vec4(2.,2.,2.,1.);return;}
 float c=cos(look.z),s=sin(look.z);
 vec2 p=position.xy;
 // A spark keeps the size of a pixel or two.
 if(spark){float least=.0055*depth/projectionMatrix[1][1];opacity*=min(1.,r/least);r=max(r,least);}
 vec2 q=mat2(c,s,-s,c)*p*r;
 st=(clamp(p,-1.,1.)*.492+.5+vec2(mod(look.w,2.),floor(look.w*.5)))*.5;
 vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;
 above=(puff.y+dot(q,up.xy)-tone.w)*1.6;
 // The open sky lights a cloud from above, and the last of the day from the west.
 vec3 light=(viewMatrix*vec4(other>0.?normalize(beamWay+vec3(0.,.4,0.)):vec3(-.42,.88,-.2),0.)).xyz;
 sun=vec3(vec2(c*light.x+s*light.y,-s*light.x+c*light.y),light.z);
 vec3 col=tone.rgb;
 if(other>0.&&!spark)col*=hourOn(normalize(beamWay+vec3(0.,1.,0.)),1.);
 vec3 warm=vec3(0.);
 if(headlight.w>0.&&!spark){
  vec3 way=headlight.xyz-puff.xyz;
  warm=beam(puff.xyz,normalize(way+vec3(.001)))*col*.8;
 }
 bright=shown(haze(col*1.65+warm,depth));
 dark=shown(haze(col*.34+warm*.5,depth));
 if(spark)bright=tone.rgb;
 centre.xy+=q;
 gl_Position=projectionMatrix*centre;
}`,
    fragmentShader: `
uniform sampler2D billow;
varying vec2 st;
varying vec3 bright,dark,sun;
varying float opacity,wear,above;
void main(){
 if(opacity<0.){
  vec2 d=fract(st*2.)-.5;
  float a=min(1.,-opacity*(1.2-dot(d,d)*4.8));
  gl_FragColor=vec4(bright*a,a*.75);
  return;
 }
 vec3 t=texture2D(billow,st).rgb;
 // An old puff frays from its thin places.
 float a=smoothstep(.02+.42*wear,.5+.5*wear,t.b)*opacity*clamp(above,0.,1.);
 if(a<.004)discard;
 vec2 n=(t.rg-.5)*2.;
 float l=clamp(.42+.62*dot(vec3(n,.4),sun),0.,1.);
 gl_FragColor=vec4(mix(dark,bright,l)*a,a);
}`,
  });
  const mesh = new T.Mesh(geometry, material);
  mesh.name = "Steam";
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  return mesh;
}

let cloud = null;
export function engineSteam(scene) {
  const buffer = new T.InstancedInterleavedBuffer(new Float32Array(MOST * WIDE), WIDE).setUsage(T.DynamicDrawUsage);
  const mesh = cards(buffer), out = buffer.array;
  const range = { start: 0, count: 0 };
  scene.add(mesh);
  // The state of each puff in columns. order lists the live ones from far to near.
  const column = () => new Float32Array(MOST);
  const X = column(), Y = column(), Z = column(), U = column(), V = column(), W = column();
  const age = column(), life = column(), small = column(), grow = column(), dense = column(), rise = column(), drag = column();
  const turn = column(), spin = column(), R = column(), G = column(), B = column(), ground = column(), away = column();
  const art = new Uint8Array(MOST), order = new Int16Array(MOST), free = new Int16Array(MOST);
  let live = 0, spare = MOST;
  for (let i = 0; i < MOST; i++) free[i] = MOST - 1 - i;

  // One new puff. early is how long ago in this frame it left.
  const tone = [0, 0, 0];
  function puff(x, y, z, u, v, w, r, wide, seconds, opacity, lift, slow, under, early = 0) {
    if (!spare) return -1;
    const i = free[--spare];
    order[live++] = i;
    X[i] = x; Y[i] = y; Z[i] = z;
    U[i] = u; V[i] = v; W[i] = w;
    age[i] = 0;
    small[i] = r;
    grow[i] = wide * (0.8 + 0.4 * rand());
    life[i] = seconds * (0.8 + 0.4 * rand());
    dense[i] = opacity;
    rise[i] = lift;
    drag[i] = slow;
    turn[i] = rand() * 6.283;
    spin[i] = either() * 0.35;
    [R[i], G[i], B[i]] = tone;
    ground[i] = under;
    art[i] = floor(rand() * 4);
    if (early > 0) fly(i, early);
    return i;
  }
  // From white steam to the smoke of the fuel.
  function mixed(smoke, coal, pale = 1) {
    const dark = coal ? COAL : WOOD;
    for (let j = 0; j < 3; j++) tone[j] = (STEAM[j] + (dark[j] - STEAM[j]) * smoke) * pale;
  }
  function fly(i, dt) {
    age[i] += dt;
    // Exact for any step: the push of the jet dies away into the air around it.
    const k = drag[i], keep = exp(-k * dt), run = (1 - keep) / k;
    const lift = rise[i] * exp(-age[i] * 0.22), stray = 0.16 * sin(turn[i] * 3 + age[i] * 0.7);
    const a = AIR[0] + stray, c = AIR[2] - stray;
    X[i] += a * dt + (U[i] - a) * run;
    Y[i] += lift * dt + (V[i] - lift) * run;
    Z[i] += c * dt + (W[i] - c) * run;
    U[i] = a + (U[i] - a) * keep;
    V[i] = lift + (V[i] - lift) * keep;
    W[i] = c + (W[i] - c) * keep;
    turn[i] += spin[i] * dt;
  }

  // What each engine did last, so that a frame knows what is new.
  const memory = new Map(), point = new T.Vector3(), eye = new T.Vector3();
  const recall = (model) => {
    let m = memory.get(model);
    if (!m) memory.set(model, (m = { quarter: null, x: 0, y: 0, z: 0, feeds: [0, 0], lazy: 0, cock: 0, valve: 0, whistle: 0, blast: 0, spill: 0, spent: 0, wrecked: null }));
    return m;
  };
  // How many puffs a steady jet gives in this frame.
  const due = (m, key, rate, dt) => {
    m[key] += rate * dt;
    const n = floor(m[key]);
    m[key] -= n;
    return min(n, 24);
  };

  function breathe({ spec, loco, model }, dt) {
    const { ctl, smoke: fire } = loco, { places, group } = model, e = group.matrixWorld.elements, m = recall(model);
    // Forward, up and to the right in the scene.
    const fx = e[0], fy = e[1], fz = e[2], ux = e[4], uy = e[5], uz = e[6], rx = e[8], ry = e[9], rz = e[10];
    const jump = m.quarter === null || abs(e[12] - m.x) + abs(e[14] - m.z) > 25 + 40 * dt;
    const dx = jump ? 0 : e[12] - m.x, dy = jump ? 0 : e[13] - m.y, dz = jump ? 0 : e[14] - m.z;
    m.x = e[12]; m.y = e[13]; m.z = e[14];
    const quarter = floor(loco.theta / (PI / 2) - 0.12), beats = jump ? 0 : min(6, abs(quarter - m.quarter));
    m.quarter = quarter;
    const v = loco.v, vx = fx * v, vy = fy * v, vz = fz * v, rail = e[13];
    const size = spec.bore / 0.25, coal = spec.fuel.name === "coal", p = clamp(loco.pressure / 900);
    const green = clamp(fire.green * 3.2) * clamp(fire.glow * 1.6);

    // The stack. The exhaust draws the smoke of the fire up with it.
    point.copy(places.stack).applyMatrix4(group.matrixWorld);
    const { x, y, z } = point, beat = loco.beat;
    if (beats && beat > 0 && loco.chest > 1) {
      const rate = abs(loco.turns) * 4, parts = rate < 3 ? 3 : rate < 7 ? 2 : 1;
      const smoke = clamp((coal ? 0.3 : 0.2) + 0.62 * green - 0.1 * beat, 0, 0.95);
      for (let b = 0; b < beats; b++) {
        const late = (b + 0.5 * rand()) / beats, hit = clamp(beat * (0.88 + 0.24 * rand())), back = 1 - late;
        for (let j = 0; j < parts; j++) {
          mixed(clamp(smoke + 0.22 * either()), coal);
          const speed = (3 + 10.5 * sqrt(hit)) * (1 - 0.27 * j) * (0.82 + 0.36 * rand());
          puff(x - dx * back, y - dy * back + 0.1, z - dz * back, vx + either() * 0.35 + ux * speed, vy + uy * speed, vz + either() * 0.35 + uz * speed,
            0.27 * size, (1.1 + 1.5 * hit) * sqrt(size), 3.4 + 4.6 * hit, 0.4 + 0.45 * hit, 0.75 + 0.5 * hit, 1.75, rail - 20, late < 1 ? back * dt : 0);
        }
        // Sparks of a wood fire that works hard.
        if (!coal && hit > 0.42 && rand() < 0.34 * hit * parts) {
          const n = 1 + floor(rand() * 3);
          tone[0] = SPARK[0]; tone[1] = SPARK[1]; tone[2] = SPARK[2];
          for (let j = 0; j < n; j++) {
            const i = puff(x, y, z, vx + either() * 1.6, vy + 6 + 6 * rand(), vz + either() * 1.6, 0.022, 0, 1.5, -0.9, -0.5, 0.9, rail);
            if (i >= 0) spin[i] = either() * 2;
          }
        }
      }
    }
    // Between the beats, and while she stands, the fire only smokes. The blower drives it.
    const blow = ctl.blower * p, lazy = clamp(fire.fuel * 2) * (1.5 + 2.2 * green + 6 * blow) * clamp(1.2 - abs(loco.turns) * (beat > 0.02 ? 2.4 : 0.3), 0, 1);
    for (let n = due(m, "lazy", lazy, dt); n > 0; n--) {
      mixed(clamp(0.94 - 0.55 * blow + 0.06 * green), coal, coal ? 1.5 - 0.5 * green : 1);
      const speed = 0.9 + 5.5 * blow;
      puff(x, y, z, vx + either() * 0.15 + ux * speed, vy + uy * speed, vz + either() * 0.15 + uz * speed,
        0.17, 0.75 + 0.7 * blow, 5.5 + 2 * rand(), 0.2 + 0.36 * green + 0.24 * blow, 0.65 + 0.3 * blow, 1.4, rail - 20, rand() * dt);
    }

    // Cylinder cocks. Steam leaves at the end of each cylinder that has it.
    mixed(0, coal);
    if (ctl.cocks && loco.chest > 12) {
      const force = clamp(loco.chest / 420), way = ctl.reverse < 0 ? -1 : 1;
      for (let n = due(m, "cock", 15 + 17 * force, dt); n > 0; n--) {
        const left = rand() < 0.5, phase = loco.theta + (left ? 0 : PI / 2);
        const ahead = way * sin(phase) > 0 !== rand() < 0.07, place = places.cocks[(left ? 2 : 0) + (ahead ? 1 : 0)];
        point.copy(place).applyMatrix4(group.matrixWorld);
        const speed = (2.2 + 6.5 * force) * (0.7 + 0.5 * rand()), side = (left ? -1 : 1) * speed * 0.62, along = speed * (0.75 + 0.2 * either()), back = rand();
        puff(point.x - dx * back, point.y - dy * back, point.z - dz * back, vx + fx * along + rx * side, vy + fy * along - 0.25 * speed, vz + fz * along + rz * side,
          0.12, 0.7 + 0.6 * force, 1.6 + 1.3 * force, 0.5 + 0.45 * force, 0.32, 2.6, rail - 0.12, back * dt);
      }
    }
    // The safety valve roars straight up. The whistle gives a short feather.
    if (loco.popped && p > 0.05) {
      point.copy(places.valve).applyMatrix4(group.matrixWorld);
      for (let n = due(m, "valve", 32, dt); n > 0; n--) {
        const back = rand(), speed = 11 + 4 * rand();
        puff(point.x - dx * back, point.y - dy * back, point.z - dz * back, vx + either() * 0.5, vy + speed, vz + either() * 0.5,
          0.2, 1.15 * sqrt(size), 2.7, 1, 0.95, 2, rail - 20, back * dt);
      }
    }
    if (ctl.whistle > 0.05 && loco.pressure > 60) {
      point.copy(places.dome).applyMatrix4(group.matrixWorld);
      const force = ctl.whistle * sqrt(p);
      for (let n = due(m, "whistle", 22, dt); n > 0; n--) {
        const back = rand(), speed = 3 + 5.5 * force;
        puff(point.x - dx * back, point.y - dy * back, point.z - dz * back, vx + either() * 1.1, vy + speed, vz + either() * 1.1,
          0.13, 0.4 + 0.5 * force, 1.6, 0.95 * clamp(force * 1.6), 0.7, 3, rail - 20, back * dt);
      }
    }
    // An injector spills at its overflow until the feed has caught.
    for (let i = 0; i < spec.feeds.length; i++) {
      const runs = spec.feeds[i].kind === "injector" && loco.feeding[i] > 0;
      m.feeds[i] = runs ? m.feeds[i] + dt : 0;
      if (!runs) continue;
      point.copy(places.cab);
      point.x += 0.35; point.y = 0.55; point.z = i ? -1 : 1;
      const side = point.z;
      point.applyMatrix4(group.matrixWorld);
      for (let n = due(m, "spill", m.feeds[i] < 1.6 ? 11 : 1.6, dt); n > 0; n--)
        puff(point.x, point.y, point.z, vx + rx * side * 0.7, vy - 0.8, vz + rz * side * 0.7, 0.05, 0.42, 1.6, 0.34, 0.5, 2.5, rail - 0.12, rand() * dt);
    }
    if (loco.wrecked !== m.wrecked) {
      m.wrecked = loco.wrecked;
      m.spent = 0;
    }
    if (m.wrecked === "plug" || m.wrecked === "head") wreck(m, places, group, m.wrecked === "plug", p, dt, rail);
  }
  // The plug lets the boiler out through the fire. A broken cylinder empties the chest.
  function wreck(m, places, group, plug, p, dt, rail) {
    m.spent += dt;
    const e = group.matrixWorld.elements, force = plug ? p : exp(-m.spent * 0.7);
    if (force < 0.03) return;
    const first = m.spent - dt < 0.05 ? 36 : 0;
    for (let n = due(m, "blast", 34 * sqrt(force), dt) + first; n > 0; n--) {
      point.copy(plug ? places.cab : places.cocks[1]);
      if (plug) point.y *= 0.3 + 0.9 * rand(); else point.y += 0.25;
      point.applyMatrix4(group.matrixWorld);
      const out = either() * 5 * force, along = (plug ? -1.5 + 5 * rand() : 1 + 11 * rand()) * force;
      mixed(plug ? 0.12 + 0.3 * rand() : 0, true);
      puff(point.x, point.y, point.z, e[0] * along + e[8] * out, (0.5 + 6 * rand() ** 2) * force, e[2] * along + e[10] * out,
        0.25, (0.6 + 1.5 * rand()) * (0.7 + 0.5 * force), 3.5 + 3.5 * force * rand(), 0.7, 0.4 + 0.9 * rand(), 1.9, rail - 0.12, rand() * dt);
    }
  }

  // more: whatever else gives off steam, called with the means to do so.
  function update(engines, dt, camera, more = null) {
    dt = clamp(dt, 0, 0.5);
    camera.getWorldPosition(eye);
    // Move the old ones first. The new ones start inside this frame.
    let n = 0;
    for (let k = 0; k < live; k++) {
      const i = order[k];
      fly(i, dt);
      if (age[i] < life[i]) order[n++] = i;
      else free[spare++] = i;
    }
    live = n;
    if (dt > 0)
      for (let k = 0; k < engines.length; k++) {
        const e = engines[k].model.group.matrixWorld.elements;
        if (abs(e[12] - eye.x) + abs(e[14] - eye.z) < FAR) breathe(engines[k], dt);
        else recall(engines[k].model).quarter = null;
      }
    if (dt > 0) more?.({ puff, mixed, due }, dt);
    // Far to near. From frame to frame little changes, so an insertion sort is quick.
    for (let k = 0; k < live; k++) {
      const i = order[k], d = (X[i] - eye.x) ** 2 + (Y[i] - eye.y) ** 2 + (Z[i] - eye.z) ** 2;
      away[i] = d;
      let j = k - 1;
      for (; j >= 0 && away[order[j]] < d; j--) order[j + 1] = order[j];
      order[j + 1] = i;
    }
    for (let k = 0, o = 0; k < live; k++, o += WIDE) {
      const i = order[k], t = age[i] / life[i], spark = dense[i] < 0, thin = max(0, 0.62 - dense[i]);
      out[o] = X[i]; out[o + 1] = Y[i]; out[o + 2] = Z[i];
      out[o + 3] = small[i] + grow[i] * (1 - exp(-age[i] * 1.1)) * (1 + 0.16 * age[i]);
      // It leaves the pipe clear, whitens at once and thins out as it spreads.
      out[o + 4] = dense[i] * (spark ? 1 - t * t : min(1, 0.25 + age[i] * 5) * (1 - t) ** 1.25);
      out[o + 5] = t + thin * (1 - t); out[o + 6] = turn[i]; out[o + 7] = art[i];
      out[o + 8] = R[i]; out[o + 9] = G[i]; out[o + 10] = B[i]; out[o + 11] = ground[i];
    }
    mesh.geometry.instanceCount = live;
    mesh.visible = live > 0;
    if (!live) return;
    // Drawn once for all the engines, with the first puff, and not for everyone who opens the page.
    mesh.material.uniforms.billow.value ??= cloud ??= billows();
    range.count = live * WIDE;
    buffer.updateRanges.length = 0;
    buffer.updateRanges.push(range);
    buffer.needsUpdate = true;
  }
  return { update, show(on) { mesh.visible = on && live > 0; }, get busy() { return live > 0; } };
}
