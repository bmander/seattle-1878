// Draws the picture around the threshold as one looks about in it, with the lens and the film of
// the walk. Three.js and the viewer are still on their way then, so it does without them.
import { film } from "../film.js";
import { pictureSize, walkFov } from "../lens.js";
import { grain } from "../noise.js";
import { FACES, POSTER, REACH, SMALL } from "./faces.js";

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const vec3 = (v) => `vec3(${v.map((n) => n.toFixed(1)).join()})`;
// The axes of a view as [right, up, ahead] of the first look without its pitch. turn is how far
// it has turned to the left of that.
export function axes(turn, pitch) {
  const [s, c, t, d] = [Math.sin(turn), Math.cos(turn), Math.sin(pitch), Math.cos(pitch)];
  return [[c, 0, s], [s * t, d, -c * t], [-s * d, t, c * d]];
}
// Half the sides of the picture at a distance of one.
export function halves(aspect, zoom = 1) {
  const high = Math.tan((walkFov(aspect) * Math.PI) / 360) / zoom;
  return [high * aspect, high];
}
// Where on a face a direction lies, from -1 to 1 to the right and up, and on which.
export function onFace(d) {
  const i = FACES.reduce((best, { ahead }, i) => dot(ahead, d) > dot(FACES[best].ahead, d) ? i : best, 0), { ahead, up } = FACES[i], deep = dot(ahead, d) * REACH;
  return { face: FACES[i].name, at: [dot(cross(up, ahead), d) / deep, dot(up, d) / deep] };
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

const vertex = `#version 300 es
in vec2 corner;out vec2 st;void main(){st=corner*.5+.5;gl_Position=vec4(corner,0.,1.);}`;
const around = (pitch) => `#version 300 es
precision highp float;
in vec2 st;out vec4 color;
uniform sampler2D ${FACES.map((_, i) => "face" + i).join()},small,poster;
uniform float shown[${FACES.length}],dense;
uniform mat3 view;
uniform vec2 lens;
// What the page brings along itself: the faces in a few pixels, and the poster over them.
vec3 soon(int i,vec2 uv,vec3 d){
 vec2 rim=vec2(${(0.5 / SMALL).toFixed(5)},${(1 - 0.5 / SMALL).toFixed(5)});
 vec3 col=textureLod(small,vec2((float(i)+clamp(uv.x,rim.x,rim.y))/${FACES.length}.,uv.y),0.).rgb;
 vec3 p=vec3(d.x,${Math.cos(pitch).toFixed(6)}*d.y-(${Math.sin(pitch).toFixed(6)})*d.z,${Math.cos(pitch).toFixed(6)}*d.z+(${Math.sin(pitch).toFixed(6)})*d.y);
 if(p.z<=0.)return col;
 vec2 q=p.xy/p.z/vec2(${POSTER.wide},${POSTER.high});
 vec2 in2=smoothstep(vec2(1.),vec2(.94),abs(q));
 return mix(col,textureLod(poster,vec2(q.x,-q.y)*.5+.5,0.).rgb,in2.x*in2.y);
}
void main(){
 vec3 d=view*vec3((2.*st-1.)*lens,1.),a=abs(d);
 color=vec4(0.,0.,0.,1.);
${FACES.map(({ ahead, up, size }, i) => {
    const k = ahead.findIndex((v) => v), way = `d.${"xyz"[k]}${ahead[k] > 0 ? ">" : "<"}0.`, most = `a.${"xyz"[k]}>=max(a.${"xyz"[(k + 1) % 3]},a.${"xyz"[(k + 2) % 3]})`;
    return ` if(${way}&&${most}){
  float m=a.${"xyz"[k]};
  vec2 uv=.5+.5*vec2(dot(d,${vec3(cross(up, ahead))}),-dot(d,${vec3(up)}))/(m*${REACH});
  vec3 sharp=textureLod(face${i},uv,max(0.,log2(${(size / 2 / REACH).toFixed(2)}/(dense*m*m))-.4)).rgb;
  color.rgb=shown[${i}]>=1.?sharp:mix(soon(${i},uv,d),sharp,shown[${i}]);
 }`;
  }).join("\n")}
}`;
// Then the film over it, as at the end of every picture of the walk.
const finish = `#version 300 es
precision highp float;
in vec2 st;out vec4 color;
uniform sampler2D capture;
uniform vec2 pixel;
uniform float amount;
${grain}
vec3 tap(vec2 q){return texture(capture,q).rgb;}
float contact(vec2 q){return 1.;}
${film}
void main(){color=vec4(amount>0.?filmed(st):tap(st),1.);}`;

// first is [yaw, pitch] of the first look. Fails where there is no WebGL 2.
export async function view(canvas, [first, pitch]) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!gl) throw Error("No WebGL 2");
  const programs = [around(pitch), finish].map((text) => {
    const program = gl.createProgram();
    for (const [kind, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, text]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, "corner");
    gl.linkProgram(program);
    return program;
  });
  // To ask for the outcome holds the page up until it is there.
  const done = gl.getExtension("KHR_parallel_shader_compile")?.COMPLETION_STATUS_KHR;
  while (done && !programs.every((program) => gl.getProgramParameter(program, done))) await new Promise((next) => setTimeout(next, 8));
  const [whole, last] = programs.map((program) => {
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program) || "No shader");
    return { program, at: (name) => gl.getUniformLocation(program, name) };
  });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const names = [...FACES.map(({ name }) => name), "small", "poster"], CAPTURE = names.length, textures = [], there = new Float32Array(FACES.length);
  function put(i, ...picture) {
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, (textures[i] ??= gl.createTexture()));
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, ...picture);
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, i < FACES.length ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (i < FACES.length) gl.generateMipmap(gl.TEXTURE_2D);
  }
  const blank = (i, w, h) => put(i, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.useProgram(whole.program);
  names.forEach((_, i) => {
    gl.uniform1i(whole.at(i < FACES.length ? "face" + i : names[i]), i);
    blank(i, 1, 1);
  });
  gl.useProgram(last.program);
  gl.uniform1i(last.at("capture"), CAPTURE);
  const surface = gl.createFramebuffer();
  let size = "";
  return {
    // A picture by the name of its face, or "small" or "poster".
    put: (name, picture) => put(names.indexOf(name), gl.RGBA, gl.UNSIGNED_BYTE, picture),
    // How far each face has come in, from 0 to 1.
    shown: there,
    draw({ yaw, pitch, zoom }, grainy) {
      const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1, [X, Y] = pictureSize(w, h, devicePixelRatio || 1), half = halves(w / h, zoom);
      if (size !== X + "x" + Y) {
        size = X + "x" + Y;
        canvas.width = X, canvas.height = Y;
        blank(CAPTURE, X, Y);
        gl.bindFramebuffer(gl.FRAMEBUFFER, surface);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, textures[CAPTURE], 0);
        gl.viewport(0, 0, X, Y);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, surface);
      gl.useProgram(whole.program);
      gl.uniformMatrix3fv(whole.at("view"), false, axes(yaw - first, pitch).flat());
      gl.uniform2f(whole.at("lens"), ...half);
      gl.uniform1f(whole.at("dense"), Y / 2 / half[1]);
      gl.uniform1fv(whole.at("shown"), there);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(last.program);
      gl.uniform2f(last.at("pixel"), 1 / X, 1 / Y);
      gl.uniform1f(last.at("amount"), +grainy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    quit: () => gl.getExtension("WEBGL_lose_context")?.loseContext(),
  };
}
