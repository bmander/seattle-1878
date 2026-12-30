// The order in which src/townFirst.js draws a picture, with a renderer that only writes down what
// it is asked for. What the picture looks like tells node test/measure.mjs compare.
import assert from "node:assert/strict";
import * as T from "three";
import { check, finish } from "./kit/check.mjs";
import { surfaceOf, townFirst } from "../src/townFirst.js";

// Draws as three.js does: what is solid by renderOrder, then what is transparent.
function easel(scene, { broken = false } = {}) {
  const log = [], surface = surfaceOf(4, true), lists = new Map();
  let range = [0, 1], test = false;
  const renderer = {
    autoClear: true, log, surface, get range() { return range; },
    state: { buffers: { stencil: { setTest: (on) => (test = on), setMask() {}, setFunc() {}, setOp() {} } } },
    getContext: () => ({ depthRange: (...to) => (range = to) }),
    getRenderTarget: () => surface,
    clear: () => log.push("clear"),
    renderLists: { get: (scene) => lists.get(scene) },
    render(world, eye) {
      const all = [];
      world.traverse((m) => m.material && all.push({ object: m, material: m.material, order: m.parent?.isGroup ? m.parent.renderOrder : m.renderOrder }));
      const of = (through) => all.filter(({ material }) => material.transparent === through).sort((a, b) => a.order - b.order);
      const list = { opaque: of(false), transparent: of(true) };
      lists.set(world, list);
      for (const { object, material } of [...list.opaque, ...list.transparent]) {
        object.onBeforeRender(renderer, world, eye);
        renderer.state.buffers.stencil.setTest(material.stencilWrite);
        if (broken && object.name === "house") throw Error("lost");
        if (object.name || material.name === "No depths") log.push([object.name || material.name, range[0] ? "far" : "near", test ? "stencil" : "", surface.samples].join(" ").replace("  ", " "));
      }
    },
  };
  return renderer;
}
const mesh = (name, look, order = 0) => Object.assign(new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial(look)), { name, renderOrder: order });
function town(...more) {
  const scene = new T.Scene();
  scene.add(mesh("smoke", { transparent: true }, 2), mesh("house"), ...more);
  return scene;
}
const hill = () => mesh("hill", { colorWrite: false }, -10);

await check("the landscape comes between the solid town and the smoke", () => {
  const scene = town(hill()), renderer = easel(scene), land = new T.Scene().add(mesh("land"));
  const near = townFirst(renderer, scene);
  near(null, () => renderer.render(land), () => renderer.log.push("depths " + renderer.surface.samples));
  assert.deepEqual(renderer.log, [
    "clear", "depths 0", "hill near 4", "house near 4",
    // The hill marks its pixels, and they go back to the farthest depth that the landscape has.
    "hill near stencil 0", "No depths far stencil 0", "land far 0", "hill near 0",
    "smoke near 4",
  ]);
});
await check("the hills are not laid into depths that nobody reads", () => {
  const scene = new T.Scene().add(mesh("house"), hill()), renderer = easel(scene), again = (read) => {
    renderer.log.length = 0;
    townFirst(renderer, scene)(null, () => {}, null, { read });
    return renderer.log.filter((l) => l === "hill near 0").length;
  };
  assert.deepEqual([again(true), again(false)], [1, 0]);
});
await check("a town without hidden hills needs no marks", () => {
  const scene = town(), renderer = easel(scene), land = new T.Scene().add(mesh("land"));
  townFirst(renderer, scene)(null, () => renderer.render(land), null, { blend: true });
  assert.deepEqual(renderer.log, ["clear", "house near 4", "land far 4", "smoke near 4"]);
});
await check("all is as before after a picture, also after one that broke off", () => {
  for (const broken of [false, true]) {
    const scene = town(hill()), before = [...scene.children], renderer = easel(scene, { broken });
    const draw = () => townFirst(renderer, scene)(null, () => {}, null);
    broken ? assert.throws(draw, /lost/) : draw();
    assert.deepEqual(scene.children, before);
    assert.deepEqual([renderer.range, renderer.surface.samples, renderer.autoClear], [[0, 1], 4, true]);
  }
});
await check("the depths have a floating point and a stencil", () => {
  const { depthTexture, stencilBuffer } = surfaceOf(0, true);
  assert.deepEqual([depthTexture.type, depthTexture.format, stencilBuffer], [T.FloatType, T.DepthStencilFormat, true]);
  assert.equal(surfaceOf(0, false).depthTexture.type, T.UnsignedIntType);
});
finish("The town before the landscape");
