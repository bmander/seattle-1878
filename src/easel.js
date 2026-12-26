// What the walk needs of the graphics card before its first picture. None of it waits for a
// file: main.js begins with it while the files are on their way, and by the time that the town
// is unpacked the card has made most of its programs.
import * as T from "three";

const SHORT = 12, OFTEN = 10; // milliseconds: for one round of questions, and until the next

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
  const known = new Set(), batches = [], idle = [];
  let busy = false, resting = false;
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
    const world = new T.Scene();
    world.matrixWorldAutoUpdate = false;
    for (const mesh of meshes) for (const look of [mesh.material ?? []].flat()) {
      const key = look.uuid + layout(mesh);
      if (known.has(key)) continue;
      known.add(key);
      world.children.push(stub(mesh, look));
    }
    if (!world.children.length) return;
    const before = renderer.getRenderTarget();
    // The kind of surface is a part of the program.
    renderer.setRenderTarget(surface);
    renderer.compile(world, camera);
    renderer.setRenderTarget(before);
    const programs = new Set(world.children.flatMap(({ material }) => [...renderer.properties.get(material).programs?.values() ?? []]));
    batches.push({ world, surface, programs: [...programs], sign: parallel ? null : mark(), drawn: wait });
    if (!busy) step();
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
  function step() {
    const until = performance.now() + SHORT;
    while (batches.length && performance.now() < until) {
      const [batch] = batches;
      if (!passed(batch.sign)) break;
      if (batch.drawn && !batch.programs.length) {
        batches.shift();
        for (const { geometry } of batch.world.children) geometry.dispose();
        continue;
      }
      const at = batch.programs.findIndex((program) => program.isReady() !== false);
      if (at >= 0) {
        // Three.js asks for the names in a program when it first draws with it. The answer comes
        // after all that the card has to do by then, so it is asked for early.
        batch.programs.splice(at, 1)[0].getUniforms();
        continue;
      }
      if (batch.programs.length) break;
      batch.drawn = true;
      try {
        draw(batch);
      } catch (error) {
        console.error(error); // The first picture does it instead.
      }
      batch.sign = mark();
    }
    busy = batches.length > 0;
    if (busy) setTimeout(step, OFTEN);
  }
  // Whether the card has done all of it, as far as the browser can tell. A picture before that
  // waits for the card, and the whole page with it.
  return {
    renderer, software, target, trial, send, ready: () => !batches.length,
    rest() {
      resting = true;
      for (const [meshes, surface] of idle.splice(0)) send(meshes, { surface, wait: true });
    },
  };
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
  const own = { children: [], geometry, material, visible: true, frustumCulled: false, count: 1, parent: null, onBeforeRender() {}, onAfterRender() {} };
  return Object.create(mesh, Object.fromEntries(Object.entries(own).map(([key, value]) => [key, { value, writable: true }])));
}
