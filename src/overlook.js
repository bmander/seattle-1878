// The opening of the walk. Glover's print of 1878 fills the screen while the
// town loads. The model then takes its place from the same point of view, and a
// click on any spot flies down to it.
import * as T from "three";
import print from "../public/overlook/camera.json" with { type: "json" };
import { landmarks } from "./places.js";
import { projectPoint, toWorld } from "./photoGeometry.js";

const $ = (id) => document.getElementById(id);
const { clamp, smoothstep, lerp } = T.MathUtils;

// Where the eye should rest when the screen does not take in the whole picture,
// and the picture on the sheet without its margins: left, right, top, bottom, as
// fractions of the scan.
const CENTRE = [.6, .56], SHEET = [.0265, .9735, .04, .8385];
export const SWEEP = 5200; // milliseconds from the print to the model
const DESCENT = 3600;

// Order in which the print gives way: from the waterfront outward, along the
// torn edge of a noise. Shared by the print on top and the model below.
export const front = `
float speckle(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cloudy(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(speckle(i),speckle(i+vec2(1.,0.)),f.x),mix(speckle(i+vec2(0.,1.)),speckle(i+1.),f.x),f.y);}
float front(vec2 s){
 float d=length((s-vec2(.69,.6))*vec2(1.,1.15))/.86;
 float n=cloudy(s*7.)*.55+cloudy(s*23.)*.3+cloudy(s*90.)*.15;
 return clamp(.74*d+.34*(n-.25),0.,1.);
}`;

// The bend at a point of the sheet, from the grid of overlook.py.
function bendAt([x, y]) {
  const { columns, rows, bend } = print;
  const a = clamp(x, 0, 1) * (columns - 1), b = clamp(y, 0, 1) * (rows - 1);
  const i = Math.min(columns - 2, Math.floor(a)), j = Math.min(rows - 2, Math.floor(b));
  return [0, 1].map((k) => {
    const v = (c, r) => bend[2 * (r * columns + c) + k];
    return lerp(lerp(v(i, j), v(i + 1, j), a - i), lerp(v(i, j + 1), v(i + 1, j + 1), a - i), b - j);
  });
}

// A texture of the bend for the last pass of the renderer.
export function bendMap() {
  const { columns, rows, bend } = print;
  const data = new Float32Array(4 * columns * rows);
  for (let i = 0; i < columns * rows; i++) data.set([bend[2 * i], bend[2 * i + 1], 0, 1], 4 * i);
  const half = Uint16Array.from(data, T.DataUtils.toHalfFloat);
  const map = new T.DataTexture(half, columns, rows, T.RGBAFormat, T.HalfFloatType);
  map.minFilter = map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

// The part of the sheet on a screen of this size: left, top, width and height,
// as fractions of the sheet. It fills the screen like a cover picture. The rule for
// #sheet in style.css does the same sum for the still picture.
export function sheetFrame(w, h) {
  const [left, right, top, bottom] = SHEET, screen = w / h / print.aspect;
  const wide = Math.min(right - left, (bottom - top) * screen), high = wide / screen;
  return [
    clamp(CENTRE[0] - wide / 2, left, right - wide),
    clamp(CENTRE[1] - high / 2, top, bottom - high),
    wide, high,
  ];
}

// The camera for that part of the sheet. The model is drawn wider than the
// screen by a margin, so that the bend finds something past its edges.
export function overlookCamera(w, h) {
  const [left, top, wide, high] = sheetFrame(w, h);
  let past = .01;
  for (let i = 0; i <= 24; i++)
    for (const at of [[left, top + (high * i) / 24], [left + wide, top + (high * i) / 24],
      [left + (wide * i) / 24, top], [left + (wide * i) / 24, top + high]]) {
      const [x, y] = bendAt(at);
      past = Math.max(past, Math.abs(x) / wide, Math.abs(y) / high);
    }
  const margin = 1 + 2 * past;
  return {
    ...print,
    margin,
    frame: [left, top, wide, high],
    crop: { left: left - wide * (margin - 1) / 2, top: top - high * (margin - 1) / 2, scale: 1 / (wide * margin) },
    box: { x: 0, y: 0, width: w, screenW: w, screenH: h },
  };
}

// The sheet on a canvas of its own, at the full resolution of the screen.
function sheet(canvas, picture) {
  const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, "#version 300 es\nout vec2 st;void main(){st=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(st*2.-1.,0.,1.);}"],
    [gl.FRAGMENT_SHADER, `#version 300 es
precision highp float;in vec2 st;out vec4 c;uniform sampler2D ink;uniform vec4 frame;uniform float t;
${front}
void main(){
 vec2 s=frame.xy+vec2(st.x,1.-st.y)*frame.zw;
 vec3 p=texture(ink,s).rgb;
 float f=front(s)*.62,gone=smoothstep(f,f+.05,t);
 // The paper brightens just before it goes, and the darkest strokes stay longest.
 float edge=smoothstep(f-.05,f,t);
 float stroke=1.-dot(p,vec3(.3,.59,.11));
 p+=edge*.12*(1.-stroke);
 float a=clamp(1.-gone*(1.35-.35*stroke)+.22*stroke*(1.-smoothstep(f+.02,f+.13,t))*gone,0.,1.);
 if(t<=0.)a=1.;
 c=vec4(p*a,a);
}`],
  ]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  const [frame, time] = ["frame", "t"].map((name) => gl.getUniformLocation(program, name));
  return {
    draw(t) {
      const w = canvas.clientWidth, h = canvas.clientHeight, scale = Math.min(2, devicePixelRatio);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4fv(frame, sheetFrame(w, h));
      gl.uniform1f(time, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    close: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

// Places named on the picture, as on the key of the print.
const pins = () => landmarks.map((place, i) => ({ ...place, key: i + 1 }));

export function overlook({ reduced, onSpot }) {
  const main = document.querySelector("main"), img = $("sheet"), canvas = $("sheetInk"), marker = $("spotMarker");
  let world, ink, start = null, develop = 0, state = "print", hover = null, seen = [0, 0], buttons = [];
  main.classList.add("overlooking");
  const fit = () => {
    ink?.draw(develop);
    placePins();
  };
  fit();
  addEventListener("resize", fit);
  const status = (text, done) => {
    $("overlookStatus").textContent = text;
    $("overlookBar").style.transform = `scaleX(${done})`;
  };

  // The place on the ground at a point of the screen, down the ray of the camera.
  // The ray is nearly level, so walk along it to the first ground that it meets.
  function ground(px, py) {
    const [left, top, wide, high] = sheetFrame(innerWidth, innerHeight);
    const s = [left + (px / innerWidth) * wide, top + (py / innerHeight) * high];
    const d = bendAt(s), f = .5 / Math.tan((print.fov * Math.PI) / 360);
    const a = (s[0] + d[0] - .5) / f, b = (.5 - s[1] - d[1]) / f / print.aspect;
    const ray = [0, 1, 2].map((i) => a * print.axes[0][i] + b * print.axes[1][i] + print.axes[2][i]);
    if (ray[2] > -.02) return null;
    const terrain = world.terrain(), at = (t) => print.cam.map((v, i) => v + t * ray[i]);
    const above = (t) => {
      const [x, y, z] = at(t), h = terrain.height(x, y);
      return z - (Number.isFinite(h) ? h : -54.65);
    };
    const end = Math.min(5000, (-54.65 - print.cam[2]) / ray[2]);
    let t = Math.min(end, (90 - print.cam[2]) / ray[2]);
    while (t < end && above(t) > 0) t += 8;
    if (t > end + 8) return null;
    let near = t - 8;
    for (let i = 0; i < 6; i++) {
      const half = (near + t) / 2;
      if (above(half) > 0) near = half;
      else t = half;
    }
    return at(t).slice(0, 2);
  }
  // The nearest place to stand, within reach of a finger.
  function standing(at) {
    if (!at) return null;
    const terrain = world.terrain();
    // Best with a few steps of open ground around it, else anywhere one can stand.
    const open = (x, y) => [0, 1, 2, 3].every((k) =>
      terrain.valid(x + 3.5 * Math.cos(k * Math.PI / 2), y + 3.5 * Math.sin(k * Math.PI / 2)));
    let tight = null;
    for (let r = 0; r <= 24; r += 2)
      for (let i = 0; i < Math.max(1, r * 2); i++) {
        const a = (i * Math.PI) / r || 0, x = at[0] + r * Math.cos(a), y = at[1] + r * Math.sin(a);
        if (!terrain.valid(x, y) || !Number.isFinite(terrain.height(x, y))) continue;
        if (open(x, y)) return [x, y];
        tight ??= [x, y];
      }
    return tight;
  }
  // Look on in the direction of the print where the view is open, or along the street.
  function bearing([x, y]) {
    const terrain = world.terrain(), ahead = Math.atan2(y - print.cam[1], x - print.cam[0]);
    let best = ahead, most = -1;
    for (let i = 0; i < 24; i++) {
      const yaw = ahead + (i * Math.PI) / 12;
      let far = 0;
      while (far < 40 && terrain.valid(x + (far + 2) * Math.cos(yaw), y + (far + 2) * Math.sin(yaw))) far += 2;
      const score = far + 14 * Math.cos(yaw - ahead);
      if (score > most) [most, best] = [score, yaw];
    }
    return Math.atan2(Math.sin(best), Math.cos(best));
  }
  // A place in the town on the screen. The bend is undone in a few steps.
  function onScreen([x, y]) {
    const q = projectPoint(print, [x, y, world.terrain().height(x, y)]);
    if (!q) return null;
    let s = q;
    for (let i = 0; i < 6; i++) s = q.map((v, k) => v - bendAt(s)[k]);
    const [left, top, wide, high] = sheetFrame(innerWidth, innerHeight);
    return [((s[0] - left) / wide) * innerWidth, ((s[1] - top) / high) * innerHeight];
  }
  // Names stand on the picture where there is room. The rest show on approach.
  function placePins() {
    const spots = buttons.map(({ at }) => onScreen(at));
    // Every number shows, so no name may cover one.
    const dots = spots.map((p) => p && [p[0] - 14, p[1] - 14, p[0] + 14, p[1] + 14]);
    const taken = [];
    for (const [i, { button }] of buttons.entries()) {
      const p = spots[i];
      button.hidden = !p || p[0] < 20 || p[0] > innerWidth - 20 || p[1] < 90 || p[1] > innerHeight - 60;
      if (button.hidden) continue;
      button.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
      const wide = 30 + 7 * button.querySelector("span").textContent.length;
      const others = taken.concat(dots.filter((d, j) => d && j !== i));
      const right = [p[0] - 14, p[1] - 11, p[0] + wide, p[1] + 11], left = [p[0] - wide, p[1] - 11, p[0] + 14, p[1] + 11];
      const box = [right, left].find((q) => q[0] > 12 && q[2] < innerWidth - 12 &&
        !others.some((b) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1]));
      button.classList.toggle("short", !box);
      button.classList.toggle("left", box === left || (!box && p[0] > innerWidth * .7));
      if (box) taken.push(box);
    }
  }
  function makePins() {
    for (const place of pins()) {
      const button = document.createElement("button");
      button.innerHTML = `<b>${place.key}</b><span>${place.name}</span>`;
      button.setAttribute("aria-label", "Go to " + place.name);
      button.onclick = () => choose(place);
      $("overlookPins").append(button);
      buttons.push({ button, at: place.at });
    }
    placePins();
  }

  function point(e) {
    if (state !== "open") return;
    const at = standing(ground(e.clientX, e.clientY));
    hover = at;
    seen = [e.clientX, e.clientY];
    marker.hidden = !at;
    world.canvas.style.cursor = at ? "pointer" : "default";
    if (!at) return;
    const p = onScreen(at);
    marker.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
    marker.querySelector("span").textContent = world.name(at);
  }
  const away = () => {
    marker.hidden = true;
    hover = null;
  };
  function choose(place) {
    if (state !== "open") return;
    state = "leaving";
    close();
    onSpot(place);
  }
  function pick(e) {
    if (e.button !== 0) return;
    // During the sweep a click only shows the whole model at once.
    if (state === "sweep") return void (start = -Infinity);
    // Clicks come in whole pixels, which are metres of ground here. Keep the spot shown.
    if (!hover || Math.hypot(e.clientX - seen[0], e.clientY - seen[1]) > 2) point(e);
    if (hover) choose({ at: hover, look: [bearing(hover), .04] });
  }
  function close() {
    marker.hidden = true;
    main.classList.remove("overlooking", "developed");
    main.classList.add("landing");
    world.canvas.style.cursor = "";
    world.canvas.removeEventListener("pointermove", point);
    world.canvas.removeEventListener("pointerleave", away);
    world.canvas.removeEventListener("click", pick);
    removeEventListener("resize", fit);
    $("overlook").hidden = true;
    canvas.hidden = img.hidden = true;
    ink?.close();
    ink = null;
    $("overlookPins").replaceChildren();
    buttons = [];
  }
  return {
    status,
    get develop() { return develop; },
    get open() { return state !== "leaving"; },
    camera: () => overlookCamera(innerWidth, innerHeight),
    leave: close,
    // The model stands ready behind the print. Begin the sweep.
    async ready(scene) {
      world = scene;
      await img.decode().catch(() => {});
      if (img.naturalWidth) ink = sheet(canvas, img);
      ink?.draw(0);
      canvas.hidden = !ink;
      img.hidden = true;
      world.canvas.addEventListener("pointermove", point);
      world.canvas.addEventListener("pointerleave", away);
      world.canvas.addEventListener("click", pick);
      state = "sweep";
    },
    // The share of the way from the print to the finished picture, for a frame.
    tick(now) {
      if (state !== "sweep") return false;
      start ??= now;
      develop = reduced || !ink ? 1 : clamp((now - start) / SWEEP, 0, 1);
      ink?.draw(develop);
      if (develop > .3) main.classList.add("developed");
      if (develop === 1) {
        state = "open";
        main.classList.add("developed");
        canvas.hidden = true;
        $("overlookLoad").hidden = true;
        $("overlookHint").hidden = false;
        makePins();
      }
      return true;
    },
  };
}

// The way down: first toward the spot, as through a lens, then up from the
// ground to the horizon. Runs after the camera of the landing has been set.
export function descend(camera, { from, t, spot, margin }) {
  const near = 1 - Math.exp(-7.4 * ((t * t * (3 - 2 * t)) * .75 + t * .25)), whole = 1 - Math.exp(-7.4);
  const left = t >= 1 ? 0 : 1 - near / whole;
  const end = camera.position.clone(), turn = camera.quaternion.clone();
  camera.position.lerpVectors(end, from.position, left);
  // Stay above the roofs and come down over the last few metres.
  camera.position.y = lerp(end.y, from.position.y, left ** .55);
  const to = new T.Vector3(...spot);
  if (camera.position.distanceTo(to) > .5) {
    camera.lookAt(to);
    camera.quaternion.slerp(from.quaternion, 1 - smoothstep(t, 0, .5));
    camera.quaternion.slerp(turn, smoothstep(t, .55, 1));
  }
  // The first picture was wider than the screen by its margin. Its lens without it.
  const f = smoothstep(t, .05, .9);
  const a = from.projectionMatrix.elements.map((v, k) => [0, 5, 8, 9].includes(k) ? v * margin : v), b = camera.projectionMatrix.elements;
  for (const k of [0, 5]) b[k] = a[k] * (b[k] / a[k]) ** f;
  for (const k of [8, 9]) b[k] = a[k] + (b[k] - a[k]) * f;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}
export const descent = (from, margin, { x, y, z }) => ({ overlook: true, from, margin, start: null, t: 0, duration: DESCENT, spot: toWorld([x, y, z + 1.4]).toArray() });
