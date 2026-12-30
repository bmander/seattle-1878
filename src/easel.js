// What the walk needs of the graphics card before its first picture. None of it waits for a
// file: main.js begins with it while the files are on their way, and by the time that the town
// is unpacked the card has made most of its programs.
import * as T from "three";
import { refusals } from "./refusals.js";

const SHORT = 12, OFTEN = 5; // milliseconds: for one round of questions, and until the next
const LOAD = 3e6, ROUNDS = 4; // bytes of corners that go to the card in one round, and milliseconds
const WIDE = 4; // pieces of work that the card has at a time
const PATIENCE = 10000; // milliseconds that a hand can hold up the shaders in all

// While somebody walks or looks around no shader begins. Many a browser makes them one after the
// other, and the picture would stand still for each.
let turning = -Infinity;
export const turned = () => void (turning = performance.now() + 700);

export function easel(canvas, lowPower) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: lowPower ? "low-power" : "high-performance", alpha: false, antialias: false });
  // Three.js asks after each program what is wrong with it, and the page waits for the answer.
  renderer.debug.checkShaderErrors = new URLSearchParams(location.search).has("debug");
  const gl = renderer.getContext(), gpu = gl.getExtension("WEBGL_debug_renderer_info");
  const software = !!gpu && /swiftshader|llvmpipe/i.test(gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL));
  const parallel = gl.getExtension("KHR_parallel_shader_compile"), camera = new T.PerspectiveCamera();
  const surface = () => {
    const made = new T.WebGLRenderTarget(1, 1, { samples: software ? 0 : Math.min(4, renderer.capabilities.maxSamples) });
    made.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
    return made;
  };
  // The one of the walk changes its size, and a shader that reads its depths before the next
  // picture is on it would leave it broken. So what is drawn ahead goes on one like it.
  const target = surface(), trial = surface();

  // An answer that roads.js needs, and that would wait for all the rest if it came later.
  renderer.capabilities.getMaxAnisotropy();

  // Meshes on their way: first the card makes their programs, then it draws a triangle with
  // each, and then all is done that it does at a first picture only.
  const asking = refusals(gl), known = new Set(), batches = [], idle = [];
  // Meshes whose corners the card does not have yet. A first picture would wait for all of them.
  const loads = [], loading = [], filled = new WeakSet();
  let busy = false, resting = false, patience = PATIENCE, asked = 0;
  const mark = () => {
    const sign = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return sign;
  };
  const passed = (sign) => !sign || gl.isContextLost() || gl.getSyncParameter(sign, gl.SYNC_STATUS) === gl.SIGNALED;
  // One mesh of each material and each kind of corners will do. What nobody sees yet can wait:
  // its programs are made once rest() has been called, and it draws nothing ahead.
  function send(meshes, { surface = trial, wait = false } = {}) {
    if (wait && !resting) return void idle.push([meshes, surface]);
    const world = { children: [] };
    for (const mesh of meshes) for (const look of [mesh.material ?? []].flat()) {
      const key = looks(look) + layout(mesh);
      if (known.has(key)) continue;
      known.add(key);
      world.children.push(stub(mesh, look));
    }
    // Where the browser makes programs beside its other work they all begin at once. Elsewhere
    // the whole page waits while it makes one, so that they come one at a time.
    const every = parallel ? [world.children] : world.children.map((one) => [one]);
    for (const children of every) if (children.length) batches.push({ world: Object.assign(new T.Scene(), { children, matrixWorldAutoUpdate: false }), surface, programs: null, sign: null, drawn: wait });
    if (!busy && batches.length) step();
  }
  function compile(batch) {
    const before = renderer.getRenderTarget();
    // The kind of surface is a part of the program.
    renderer.setRenderTarget(batch.surface);
    renderer.compile(batch.world, camera);
    renderer.setRenderTarget(before);
    batch.programs = [...new Set(batch.world.children.flatMap(({ material }) => [...renderer.properties.get(material).programs?.values() ?? []]))];
    batch.sign = parallel ? null : mark();
  }
  function draw({ world, surface }) {
    const before = renderer.getRenderTarget(), { autoClear, sortObjects } = renderer;
    renderer.autoClear = renderer.sortObjects = false;
    renderer.setRenderTarget(surface);
    try {
      renderer.render(world, camera);
    } finally {
      renderer.setRenderTarget(before);
      Object.assign(renderer, { autoClear, sortObjects });
    }
  }
  function fill(meshes) {
    for (const mesh of meshes) if (!filled.has(mesh.geometry)) filled.add(mesh.geometry), loads.push(mesh);
    if (!busy && loads.length) step();
  }
  // Draws nothing of some meshes, for which three.js hands their corners to the card.
  function load() {
    const world = new T.Scene(), until = performance.now() + ROUNDS, ranges = [];
    world.matrixWorldAutoUpdate = false;
    for (let bytes = 0; loads.length && bytes < LOAD && performance.now() < until;) {
      const mesh = loads.shift(), { geometry } = mesh, { attributes, index, drawRange } = geometry;
      // The pieces of a large mesh share its corners.
      for (const a of [...Object.values(attributes), index]) {
        const data = a && (a.data ?? a);
        if (data && !filled.has(data)) filled.add(data), (bytes += data.array.byteLength);
      }
      ranges.push([geometry, drawRange.start, drawRange.count]);
      geometry.setDrawRange(0, 0);
      world.children.push(stand(mesh, geometry, mesh.material));
    }
    try {
      draw({ world, surface: trial });
    } catch (error) {
      console.error(error); // The first picture does it instead.
    } finally {
      for (const [geometry, start, count] of ranges) geometry.setDrawRange(start, count);
    }
    loading.push(mark());
  }
  // Whether somebody walks or looks around, but not for ever.
  function held() {
    const now = performance.now(), since = Math.min(100, now - asked);
    asked = now;
    return now < turning && (patience -= since) > 0;
  }
  // Takes a batch as far as it goes without waiting for the card. Tells whether it is done.
  function further(batch) {
    if (!batch.programs) compile(batch);
    if (!passed(batch.sign)) return false;
    // Three.js asks for the names in a program when it first draws with it. The answer comes
    // after all that the card has to do by then, so it is asked for early.
    batch.programs = batch.programs.filter((program) => program.isReady() === false || (asking(program), void program.getUniforms()));
    if (batch.programs.length) return false;
    if (!batch.drawn) {
      batch.drawn = true;
      try {
        draw(batch);
      } catch (error) {
        console.error(error); // The first picture does it instead.
      }
      batch.sign = mark();
      return false;
    }
    for (const { geometry } of batch.world.children) geometry.dispose();
    return true;
  }
  function step() {
    const until = performance.now() + SHORT, wait = held();
    // The card stands idle between two that wait for each other.
    for (let i = 0; !wait && i < Math.min(WIDE, batches.length) && performance.now() < until;) if (further(batches[i])) batches.splice(i, 1);
    else i++;
    while (loading.length && passed(loading[0])) loading.shift();
    while (loading.length < WIDE && loads.length && performance.now() < until) load();
    busy = batches.length > 0 || loads.length > 0 || loading.length > 0;
    if (busy) setTimeout(step, OFTEN);
  }
  // How much the card still has to do, and whether it has done all of it, as far as the browser can tell. A picture before that
  // waits for the card, and the whole page with it.
  return {
    renderer, software, target, trial, send, fill, left: () => batches.length + loads.length + loading.length, ready: () => !batches.length && !loads.length && !loading.length,
    rest() {
      resting = true;
      for (const [meshes, surface] of idle.splice(0)) send(meshes, { surface, wait: true });
    },
  };
}

// What makes the program of a material and how the card draws with it. Many share these, such as
// all signs of the town.
const keys = new WeakMap(), serials = new Map();
// The text of its shaders is long and its meshes are many, so the key is a number for each look.
function looks(m) {
  if (!m.isShaderMaterial) return m.uuid;
  const had = keys.get(m);
  if (had?.version === m.version) return had.key;
  const look = [m.vertexShader, m.fragmentShader, JSON.stringify(m.defines), m.side, m.transparent, m.blending, m.depthTest, m.depthWrite, m.depthFunc, m.colorWrite, m.polygonOffset, m.alphaToCoverage].join();
  if (!serials.has(look)) serials.set(look, serials.size + ":");
  keys.set(m, { version: m.version, key: serials.get(look) });
  return serials.get(look);
}
const kindOf = (a) => (a.data ?? a).array.constructor;
const layout = (mesh) => mesh.type + !!mesh.isInstancedMesh + !!mesh.instanceColor + Object.entries(mesh.geometry.attributes)
  .map(([name, a]) => [name, a.itemSize, kindOf(a).name, a.normalized, a.meshPerAttribute, a.gpuType].join()).join(";");
// The mesh with a triangle of no size in place of its own.
function stub(mesh, material) {
  const { attributes, isInstancedBufferGeometry: many, index } = mesh.geometry, geometry = many ? new T.InstancedBufferGeometry() : new T.BufferGeometry();
  for (const [name, a] of Object.entries(attributes)) {
    const none = new (kindOf(a))(3 * a.itemSize);
    geometry.setAttribute(name, Object.assign(a.isInstancedBufferAttribute || a.data?.isInstancedInterleavedBuffer ? new T.InstancedBufferAttribute(none, a.itemSize, a.normalized, a.meshPerAttribute) : new T.BufferAttribute(none, a.itemSize, a.normalized), { gpuType: a.gpuType }));
  }
  if (index) geometry.setIndex(new T.BufferAttribute(new index.array.constructor([0, 1, 2]), 1));
  if (many) geometry.instanceCount = 1;
  return stand(mesh, geometry, material);
}
function stand(mesh, geometry, material) {
  const own = { children: [], geometry, material, visible: true, frustumCulled: false, count: 1, parent: null, onBeforeRender() {}, onAfterRender() {} };
  return Object.create(mesh, Object.fromEntries(Object.entries(own).map(([key, value]) => [key, { value, writable: true }])));
}
