import * as T from "three";

// Another order of drawing, with ?on=order. docs/development.md tells why it is not the usual one.
// The town stands before the landscape and hides about half of it. So the solid town is drawn
// first, and the graphics card drops what lies behind it before it is shaded. What lets something
// through, such as smoke, steam and glass, comes last and goes over both.
// The two have ranges of depth of their own. The town gets the nearest part of the buffer and the
// landscape all the rest. Numbers with a floating point are as fine in a small part as in the whole.
const PART = 1 / 1024;
// By how much a shader stretches a depth of the finished picture. All above 1 is landscape or sky.
export const stretch = { value: 1 };

// What a picture is drawn on, with depths that a shader can read.
export function surfaceOf(samples, first) {
  const made = new T.WebGLRenderTarget(1, 1, { samples, stencilBuffer: first, resolveStencilBuffer: false });
  made.depthTexture = first ? new T.DepthTexture(1, 1, T.FloatType, ...Array(6), T.DepthStencilFormat) : new T.DepthTexture(1, 1, T.UnsignedIntType);
  return made;
}

export function townFirst(renderer, scene) {
  const gl = renderer.getContext(), { stencil } = renderer.state.buffers, { setTest } = stencil;
  // The hills and the far houses hide the town without a colour, and in their pixels the landscape
  // has to show. They mark those that are theirs in the stencil. Their materials are made in many
  // files, so it is set here for all of them.
  let marks = false;
  stencil.setTest = (on) => {
    setTest(on || marks);
    if (!marks) return;
    stencil.setMask(255);
    stencil.setFunc(T.AlwaysStencilFunc, 1, 255);
    stencil.setOp(T.KeepStencilOp, T.KeepStencilOp, T.ReplaceStencilOp);
  };
  const blind = new T.Scene(), list = [];
  blind.name = "Hidden by the landscape";
  blind.children = list;
  blind.matrixWorldAutoUpdate = false;
  // Takes the depths back to the farthest in the marked pixels.
  const wipe = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    name: "No depths", colorWrite: false, depthFunc: T.AlwaysDepth, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 1,
    vertexShader: "void main(){gl_Position=vec4(position.xy,1.,1.);}", fragmentShader: "void main(){gl_FragColor=vec4(0.);}",
  })), farthest = new T.Scene();
  wipe.frustumCulled = false;
  farthest.name = "No depths";
  farthest.add(wipe);
  // Stands before all that is transparent. When its turn comes the solid town is done. It draws nothing.
  const turn = new T.Mesh(new T.BufferGeometry(), new T.ShaderMaterial({
    name: "Turn of the landscape", transparent: true, colorWrite: false, depthWrite: false,
    vertexShader: "void main(){gl_Position=vec4(2.,2.,2.,1.);}", fragmentShader: "void main(){gl_FragColor=vec4(0.);}",
  })), first = new T.Group();
  turn.geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(9), 3));
  turn.geometry.setDrawRange(0, 0);
  turn.frustumCulled = false;
  first.renderOrder = -1e9;
  first.add(turn);
  let between = null;
  turn.onBeforeRender = () => between?.();
  // landscape(eye) draws it, and depths(eye) those of the near town. blend: whether three.js blends
  // the samples of the edges after every pass, and not only after the last. read: whether a shader
  // asks for the depths of the finished picture.
  return Object.assign((eye, landscape, depths, { blend = false, read = true } = {}) => {
    const surface = renderer.getRenderTarget(), { samples } = surface, { autoClear } = renderer;
    const sampled = (on) => { if (!blend) surface.samples = on ? samples : 0; };
    between = () => {
      sampled(false);
      const { opaque, transparent } = renderer.renderLists.get(scene, 0);
      // What has no colour comes first in the list of this picture, see renderOrder.
      for (const { object, material } of opaque) {
        if (material.colorWrite) break;
        list.push(object);
      }
      if (list.length) {
        marks = true;
        renderer.render(blind, eye);
        marks = false;
      }
      gl.depthRange(PART, 1);
      if (list.length) renderer.render(farthest, eye);
      landscape(eye);
      gl.depthRange(0, PART);
      // They still hide the smoke behind them, if there is any besides the turn itself.
      if (list.length && (read || transparent.length > 1)) renderer.render(blind, eye);
      list.length = 0;
      sampled(true);
    };
    renderer.autoClear = false;
    renderer.clear();
    gl.depthRange(0, PART);
    sampled(false);
    depths?.(eye);
    sampled(true);
    scene.children.push(first);
    try {
      renderer.render(scene, eye);
    } finally {
      scene.children.splice(scene.children.indexOf(first), 1);
      gl.depthRange(0, 1);
      surface.samples = samples;
      renderer.autoClear = autoClear;
      list.length = 0;
      marks = false;
      between = null;
    }
  }, { stretch: 1 / PART, looks: [wipe, turn] });
}
