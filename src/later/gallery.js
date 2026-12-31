// A page for looking at models alone, on plain ground, in the light of the walk.
//   later.html                     one of each kind and style, in rows
//   later.html?model=NAME          a landmark, or ?id=ID for a record or a sample,
//                                  or ?kind=block for the samples of one kind
//   &view=front|corner|back|left|right|above|street|near|far, or &az=30&el=10&dist=60&look=u,v,z
//   &slope=0.15&way=90             ground that rises to that side, to see footings and steps
//   &film=0 without the grain, &names=1 with names, &spin=1, &year=1891, &detail=0
//   &size=30,20                    of the lot under a model that has no record
import * as T from "three";
import { gunzipSync } from "fflate";
import { finish } from "../shaders.js";
import { houseDay } from "./days.js";
import { facade } from "./facade.js";
import { drawGlyphs } from "./glyphs.js";
import { geometryOf } from "./index.js";
import { survey } from "./layout.js";
import { Kit, Sink, raise } from "./town.js";
import { landmarkNames } from "./landmarks/index.js";
import { frame } from "./plan.js";

const params = new URLSearchParams(location.search), $ = (id) => document.getElementById(id), num = (k, d) => (params.has(k) ? +params.get(k) : d);
async function records() {
  const samples = await (await fetch("later/gallery.json")).json(), model = params.get("model"), id = params.get("id"), kind = params.get("kind");
  if (!model && !id) return samples.filter((r) => !kind || r.kind === kind);
  const wanted = (r) => (id ? r.id === id : r.model === model);
  let one = samples.find(wanted);
  if (!one) {
    const file = await fetch("later/city.gz");
    if (file.ok) {
      const data = new Uint8Array(await file.arrayBuffer());
      one = JSON.parse(new TextDecoder().decode(data[0] === 31 ? gunzipSync(data) : data)).find(wanted);
    }
  }
  if (!one && !landmarkNames().includes(model)) throw Error(`No model ${model ?? id}. Known: ${landmarkNames().join(", ")}`);
  const size = (params.get("size") ?? "24,24").split(",").map(Number);
  return [{ ...(one ?? { id: model, name: model, kind: "block", model, size }), alone: true }];
}
function lineUp(list) {
  // Rows of buildings, each with its front to the south.
  if (list[0]?.alone) return list.map((r) => ({ ...r, was: r, at: [0, 0], size: r.size ?? [frame(r).w, frame(r).d], turn: 0, outline: r.outline && ringOf(r), floor: undefined }));
  const out = [];
  let x = 0, y = 0, deep = 0;
  for (const r of list) {
    const q = r.outline ? { w: 34, d: 34 } : { w: r.size[0], d: r.size[1] }, room = q.w + 9;
    if (x + room > 230) (x = 0), (y += deep + 26), (deep = 0);
    const at = [x + room / 2, y + q.d / 2];
    out.push(r.outline ? { ...r, outline: r.outline.map((v, i) => v + at[i % 2]) } : { ...r, at, turn: 0 });
    x += room;
    deep = Math.max(deep, q.d);
  }
  return out;
}
const ringOf = (r) => {
  const q = frame(r);
  return q.ring ? q.ring.flat() : undefined;
};

const fetched = records().then(lineUp).then(start).catch((e) => {
  $("say").textContent = e.message;
  console.error(e.stack ?? e);
  window.shown = true;
});
void fetched;

function start(list) {
  const canvas = $("view"), renderer = new T.WebGLRenderer({ canvas, antialias: false });
  const slope = num("slope", 0), way = (num("way", 90) * Math.PI) / 180, high = 14;
  const height = (x, y) => high + slope * (x * Math.cos(way) + y * Math.sin(way));
  const found = survey(list, height), material = facade();
  material.uniforms.glyphs.value = drawGlyphs(T);
  // One building alone is shown in a year in which it stood.
  const [built, gone] = list[0]?.alone || list[0]?.was ? found[0].life : [0, Infinity];
  const usual = built <= 1893 && 1893 < gone ? 1893 : Number.isFinite(built) ? Math.min(built + 0.5, (built + gone) / 2) : gone - 0.5;
  material.uniforms.now.value = houseDay(num("year", usual));
  const scene = new T.Scene(), stats = [];
  const begun = performance.now();
  for (const near of params.get("detail") === "0" ? [false] : [false, true]) {
    const sink = new Sink(1 << 14), kit = new Kit(sink);
    for (const e of found) raise(kit, e, near);
    stats.push(sink.indices / 3);
    scene.add(new T.Mesh(geometryOf(sink), material));
  }
  const took = performance.now() - begun;
  const box = new T.Box3().setFromObject(scene.children[0]);
  // Ground with a little earth and grass, and a sky as over the bay.
  const plain = new T.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), at = plain.attributes.position;
  for (let i = 0; i < 4; i++) at.setY(i, height(at.getX(i), -at.getZ(i)));
  const noise = "float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}";
  scene.add(new T.Mesh(plain, new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}",
    fragmentShader: `varying vec3 p;${noise}void main(){float d=length(p-cameraPosition);float a=noise(p.xz*.3)*.6+.4*noise(p.xz*3.);vec3 c=mix(vec3(.012,.013,.014),vec3(.034,.034,.027),a);c=mix(c,vec3(.253,.297,.409),.86*smoothstep(175.,1070.,d));gl_FragColor=vec4(1.055*pow(c,vec3(1./2.4))-.055,1.);}`,
  })));
  const sky = new T.Mesh(new T.SphereGeometry(2500, 32, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: "varying vec3 p;void main(){p=position;gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*p,1.)).xyww;}",
    fragmentShader: `varying vec3 p;${noise}void main(){vec3 d=normalize(p);float h=clamp(d.y,0.,1.);float n=noise(d.xz/(h+.15)*3.)*.6+.4*noise(d.xz/(h+.15)*7.);vec3 c=mix(vec3(.37,.45,.68),vec3(.6,.68,.86),exp(-h*4.));gl_FragColor=vec4(c+(n-.5)*.09,1.);}`,
  }));
  sky.renderOrder = -3;
  sky.frustumCulled = false;
  scene.add(sky);

  const camera = new T.PerspectiveCamera(42, 1, 0.3, 6000), target = new T.WebGLRenderTarget(1, 1, { samples: num("aa", 4) });
  target.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const uniforms = { capture: { value: target.texture }, sceneDepth: { value: target.depthTexture }, invProjection: { value: camera.projectionMatrixInverse }, shadeContacts: { value: true }, pixel: { value: new T.Vector2() }, amount: { value: params.get("film") === "0" ? 0 : 1 }, daylight: { value: new T.Vector3(1, 1, 1) }, aperture: { value: 1 } };
  const pass = new T.Scene(), flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, vertexShader: "varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: finish })));

  // The eye goes round the middle of what is shown.
  const size = box.getSize(new T.Vector3()), focus = box.getCenter(new T.Vector3());
  const whole = Math.max(size.x, size.z, size.y * 1.4), one = list.length === 1;
  const views = { front: [0, 4, 1.25], corner: [-38, 8, 1.35], right: [90, 5, 1.3], left: [-90, 5, 1.3], back: [180, 8, 1.35], above: [-35, 38, 1.5], street: [-24, 0, 0.75], near: [-20, 0, 0.42], far: [-35, 9, 12] };
  let [az, el, dist] = views[params.get("view")] ?? (one ? views.corner : [-12, 24, 0.8]);
  dist = num("dist", dist * whole);
  az = num("az", az);
  el = num("el", el);
  if (params.has("look")) {
    const [u, v, z] = params.get("look").split(",").map(Number);
    focus.set(u, high + z, -v);
  }
  let street = ["street", "near"].includes(params.get("view"));
  const eyeAt = () => {
    const a = ((az - 90) * Math.PI) / 180, e = (el * Math.PI) / 180;
    camera.position.set(focus.x + dist * Math.cos(e) * Math.cos(a), focus.y + dist * Math.sin(e), focus.z - dist * Math.cos(e) * Math.sin(a));
    if (street) camera.position.y = height(camera.position.x, -camera.position.z) + 1.67;
    else camera.position.y = Math.max(camera.position.y, height(camera.position.x, -camera.position.z) + 0.4);
    camera.lookAt(focus);
  };
  let dirty = true;
  const resize = () => {
    const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio, 2);
    renderer.setSize(w, h, false);
    renderer.setPixelRatio(k);
    target.setSize(w * k, h * k);
    uniforms.pixel.value.set(1 / (w * k), 1 / (h * k));
    camera.aspect = w / h;
    camera.fov = num("fov", 42);
    camera.updateProjectionMatrix();
    dirty = true;
  };
  addEventListener("resize", resize);
  resize();
  let held = null;
  canvas.onpointerdown = (e) => {
    held = [e.clientX, e.clientY, e.button || e.shiftKey];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerup = () => (held = null);
  canvas.onpointermove = (e) => {
    if (!held) return;
    const dx = e.clientX - held[0], dy = e.clientY - held[1];
    if (held[2]) {
      const right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0), up = new T.Vector3().setFromMatrixColumn(camera.matrix, 1), k = (dist * 0.9) / innerHeight;
      focus.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    } else {
      street = false;
      az -= dx * 0.3;
      el = Math.max(-20, Math.min(89, el + dy * 0.3));
    }
    held = [e.clientX, e.clientY, held[2]];
    dirty = true;
  };
  canvas.onwheel = (e) => {
    dist = Math.max(2, dist * Math.exp(e.deltaY * 0.001));
    dirty = true;
    e.preventDefault();
  };
  const labels = params.has("names") ? found.map((e) => {
    const span = document.createElement("span");
    span.textContent = e.r.name ?? e.r.id;
    $("names").append(span);
    return [span, new T.Vector3(e.q.x, e.floor, -(e.q.y - e.q.d / 2 - 3))];
  }) : [];
  $("say").textContent = `${list.length === 1 ? (list[0].name ?? list[0].id) + " · " : ""}${Math.round(stats[0])} triangles, ${Math.round(stats[1] ?? 0)} more from near · ${took.toFixed(0)} ms`;
  console.log($("say").textContent);
  const draw = () => {
    if (params.has("spin")) (az += 0.3), (dirty = true);
    if (dirty) {
      eyeAt();
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(pass, flat);
      for (const [span, p] of labels) {
        const s = p.clone().project(camera);
        span.style.display = Math.abs(s.x) > 1 || Math.abs(s.y) > 1 || s.z > 1 ? "none" : "";
        span.style.left = (s.x + 1) * 50 + "%";
        span.style.top = (1 - s.y) * 50 + "%";
      }
      dirty = false;
      window.shown = true;
    }
    requestAnimationFrame(draw);
  };
  draw();
}
