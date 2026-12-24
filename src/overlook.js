// The opening of the walk. Glover's print of 1878 fills the screen while the
// town loads. The model then takes its place from the same point of view, and a
// click on any spot flies down to it.
import { MathUtils } from "three";
import { landmarks } from "./places.js";
import { WALK } from "./time.js";
import { projectPoint } from "./survey/photoGeometry.js";
import { bendAt, front, print, sheetCamera, sheetFrame } from "./sheet.js";

const $ = (id) => document.getElementById(id);
const { clamp } = MathUtils;
const SWEEP = 5200; // milliseconds from the print to the model
const GONE = .76; // share of the sweep by which the last ink has left the screen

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
 float f=front(s),gone=smoothstep(f,f+.05,t);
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
    fit() {
      const w = innerWidth, h = innerHeight, scale = Math.min(2, devicePixelRatio);
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform4fv(frame, sheetFrame(w, h));
    },
    draw(t) {
      gl.uniform1f(time, t);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    close: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}

export function overlook({ onSpot }) {
  const main = document.querySelector("main"), layer = $("overlook"), marker = $("spotMarker");
  const img = $("sheet"), canvas = $("sheetInk");
  let world, ink = null, last = null, develop = 0, state = "print", buttons = [];
  // The spot under the pointer, where the pointer was for it, and where it has gone since.
  let hover = null, seen = null, moved = null;
  // Squares of four metres with nowhere to stand near them, mostly on the bay.
  const barred = new Set();
  // The print moves to its canvas while the town is still loading.
  const inked = img.decode()
    .then(() => createImageBitmap(img))
    .then((bitmap) => {
      if (state !== "closed") ink = sheet(canvas, bitmap);
      bitmap.close();
    })
    .catch(console.error);
  const fit = () => {
    ink?.fit();
    ink?.draw(develop);
    placePins();
  };
  addEventListener("resize", fit);
  // Take the print off the screen, and its canvas out of memory.
  function clear() {
    ink?.close();
    ink = null;
    canvas.remove();
    img.remove();
  }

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
    const square = at.map((v) => Math.floor(v / 4)).join();
    if (barred.has(square)) return null;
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
    if (!tight) barred.add(square);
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
    const dots = spots.map((p, i) => p && world.stands(landmarks[i]) && [p[0] - 14, p[1] - 14, p[0] + 14, p[1] + 14]);
    const taken = [], floor = $("timeline").closest("footer").getBoundingClientRect().top - 12;
    for (const [i, { button }] of buttons.entries()) {
      const p = spots[i];
      button.hidden = !p || !world.stands(landmarks[i]) || p[0] < 20 || p[0] > innerWidth - 20 || p[1] < 90 || p[1] > floor;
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
    // Numbered as on the key of the print.
    buttons = landmarks.map((place, i) => {
      const button = document.createElement("button");
      button.innerHTML = `<b>${i + 1}</b><span>${place.name}</span>`;
      button.setAttribute("aria-label", "Go to " + place.name);
      button.onclick = () => choose(place);
      $("overlookPins").append(button);
      return { button, at: place.at };
    });
    placePins();
  }

  function point(x, y) {
    hover = standing(ground(x, y));
    seen = [x, y];
    marker.hidden = !hover;
    layer.style.cursor = hover ? "pointer" : "";
    if (!hover) return;
    const p = onScreen(hover);
    marker.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`;
    marker.querySelector("span").textContent = world.name(hover);
  }
  // Pins and links lie on the same layer and answer for themselves.
  layer.onpointermove = (e) => {
    moved = e.target === layer ? [e.clientX, e.clientY] : null;
    if (!moved) layer.onpointerleave();
  };
  layer.onpointerleave = () => {
    marker.hidden = true;
    hover = moved = null;
  };
  layer.onclick = (e) => {
    if (e.target !== layer) return;
    // During the sweep a click only shows the whole model at once.
    if (state === "sweep") develop = 1;
    if (state !== "open") return;
    // Clicks come in whole pixels, which are metres of ground here. Keep the spot shown.
    if (!hover || Math.hypot(e.clientX - seen[0], e.clientY - seen[1]) > 2) point(e.clientX, e.clientY);
    if (hover) choose({ at: hover, look: [bearing(hover), .04] });
  };
  function choose(place) {
    close();
    onSpot(place);
  }
  function close() {
    state = "closed";
    removeEventListener("resize", fit);
    main.classList.remove("overlooking", "developed", "dated");
    clear();
    layer.remove();
  }
  return {
    close,
    // The whole model is on the screen and the slider beneath it works.
    get stands() { return state === "open"; },
    // Another date: other names, and other ground to stand on.
    redate(year) {
      const then = Math.abs(year - WALK) < .01;
      $("overlookYear").textContent = Math.floor(year + 1e-9);
      $("overlookFrom").textContent = then ? "Drawn by E. S. Glover" : "Seen from where E. S. Glover drew it in 1878";
      if (state !== "open") return;
      barred.clear();
      // Whatever the pointer was on may be gone.
      layer.onpointerleave();
      placePins();
    },
    camera: () => sheetCamera(innerWidth, innerHeight),
    progress(share) {
      $("overlookBar").style.transform = `scaleX(${share})`;
    },
    // The model stands ready behind the print. Begin the sweep.
    async ready(scene) {
      world = scene;
      $("overlookStatus").textContent = "Laying the town over the print…";
      await inked;
      if (state === "closed") return;
      if (ink) {
        fit();
        canvas.hidden = false;
        img.hidden = true;
      }
      state = "sweep";
    },
    // The share of the way from the print to the finished picture, or null once it stands.
    tick(now) {
      if (state === "open" && moved) {
        point(...moved);
        moved = null;
      }
      if (state !== "sweep") return null;
      // A slow frame, such as the first of the model, holds the sweep up and cuts nothing out of it.
      develop = Math.min(1, develop + clamp(now - (last ?? now), 0, 100) / SWEEP);
      last = now;
      if (develop > .3) main.classList.add("developed");
      if (develop > GONE) clear();
      else if (ink) ink.draw(develop);
      // Without a canvas the whole print fades at once.
      else img.style.opacity = 1 - develop / GONE;
      if (develop === 1) {
        state = "open";
        $("overlookLoad").hidden = true;
        $("overlookHint").hidden = false;
        main.classList.add("dated");
        makePins();
      }
      return develop;
    },
  };
}
