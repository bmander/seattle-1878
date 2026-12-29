import * as T from "three";
import { make } from "./hands.js";
import { tool } from "./post.js";
import { clamp } from "../maths.js";
// Somebody at one's elbow who shows how a machine is worked: a card with what comes next, a gold line
// round the thing to take hold of, a ring on the floor to stand in, and an arrow at the edge of the
// picture that points to the thing while one looks elsewhere. Whoever would rather go by the
// book turns it off, and the browser keeps that for all machines. The place knows the steps, and
// this file only shows them.
const $ = (id) => document.getElementById(id), STORE = "sea1878.guide.v1";
const { atan2, cos, max, min, PI, sin } = Math;

let on = true;
try { on = localStorage.getItem(STORE) !== "off"; } catch { /* It shows. */ }
const listeners = new Set();
export const guiding = {
  get on() { return on; },
  set(now) {
    on = now;
    try { localStorage.setItem(STORE, on ? "on" : "off"); } catch { /* It holds until the page closes. */ }
    for (const tell of listeners) tell();
  },
};

// --- The card. ---
// parts are the names of the chapters. tools are buttons below, [name, key, act]. go() leads to the thing.
export function guideCard({ parts, tools, go }) {
  const box = $("guide");
  let told = "", shown = false;
  const acts = new Map(); // by the key that each button names
  const button = (name, k, act, className) => {
    const b = tool(name, k, () => { act(); b.blur(); }, { type: "button", className });
    acts.set(k.toLowerCase(), act);
    return b;
  };
  const turn = button("", "G", () => guiding.set(!on), "plain"), take = button("Take me there", "T", go, "take");
  const dots = make("ol", { className: "parts" }, ...parts.map((name) => make("li", { title: name }))), head = make("small"), title = make("strong"), text = make("p"), why = make("p", { className: "why" }), live = make("p", { className: "live" }), said = make("div", {}, head, title, text, why);
  const body = make("div", { className: "step" }, dots, said, live, take);
  said.setAttribute("aria-live", "polite");
  const row = make("div", { className: "row" }, turn, ...tools.map(([name, k, act]) => button(name, k, act, "plain")));
  const label = () => {
    turn.firstChild.textContent = on ? "Guide off" : "Guide me";
    turn.setAttribute("aria-pressed", String(on));
    body.hidden = !on || !told;
  };
  listeners.add(label);
  return {
    open() { box.replaceChildren(body, row); box.hidden = false; shown = true; told = ""; label(); },
    close() { if (shown) box.hidden = true; shown = false; },
    // The keys of its buttons. Tells whether it was one of them.
    key(k) { const act = acts.get(k); act?.(); return !!act; },
    // step is { part, title, text, why, live }, or null. live is a reading that changes all the time, and nobody reads it aloud. far tells whether there is a way to go.
    show(step, far) {
      take.hidden = !far;
      live.hidden = !step?.live;
      if (live.textContent !== (step?.live ?? "")) live.textContent = step?.live ?? "";
      const now = step ? `${step.part}|${step.title}|${step.text}|${step.why ?? ""}` : "";
      if (now === told) return;
      told = now;
      label();
      if (!step) return;
      [...dots.children].forEach((li, i) => { li.className = i < step.part ? "done" : i === step.part ? "now" : ""; });
      head.textContent = parts[step.part];
      title.textContent = step.title;
      text.textContent = step.text;
      why.textContent = step.why ?? "";
      why.hidden = !step.why;
    },
  };
}

// --- The marks. ---
const place = "gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);";
// They shine through what stands before them, but fainter. The alpha of the picture is not theirs.
const gold = (strong, through) => new T.ShaderMaterial({
  side: T.DoubleSide, transparent: true, depthWrite: false, depthTest: !through,
  blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
  uniforms: { strong: { value: strong } },
  vertexShader: `void main(){${place}}`,
  fragmentShader: "uniform float strong;void main(){gl_FragColor=vec4(1.,.8,.36,strong);}",
});
export function guideMarks(scene) {
  const clear = gold(0.95, false), faint = gold(0.3, true), group = new T.Group();
  group.name = "Guide";
  const both = (geometry) => { const g = new T.Group(); for (const m of [faint, clear]) { const mesh = new T.Mesh(geometry, m); mesh.renderOrder = m === clear ? 991 : 990; mesh.frustumCulled = false; mesh.layers.set(1); mesh.name = "Guide"; g.add(mesh); } group.add(g); return g; };
  // An arrow with its point at the origin, a ring to stand in, a bar, and a frame on the water.
  const cone = new T.ConeGeometry(0.06, 0.16, 20).rotateX(PI).translate(0, 0.08, 0), arrow = both(cone), stem = both(new T.CylinderGeometry(0.02, 0.02, 0.14, 12).translate(0, 0.23, 0));
  const ring = both(new T.RingGeometry(0.24, 0.31, 40).rotateX(-PI / 2)), bar = both(new T.BoxGeometry(0.06, 0.05, 1.5)), post = both(new T.ConeGeometry(0.5, 1.3, 24).rotateX(PI).translate(0, 0.65, 0));
  const sides = Array.from({ length: 4 }, () => both(new T.BoxGeometry(1, 0.06, 1)));
  group.visible = false;
  scene.add(group);
  const away = new T.Vector3();
  return {
    hide() { group.visible = false; },
    // Points in the world: thing to take hold of, floor to stand on, high for the bar with its turn
    // about the upright, frame [x, z, long, wide, y], and beyond a place far off.
    show({ thing, floor, high, turn = 0, frame, beyond }, clock, eye) {
      group.visible = true;
      const bob = 0.035 * sin(clock * 4);
      for (const node of [arrow, stem]) {
        node.visible = !!thing;
        if (!thing) continue;
        // As large at every distance as it is within reach, or nearly.
        const k = min(5, max(0.55, away.copy(thing).sub(eye).length() / 2.2));
        node.position.copy(thing).setY(thing.y + 0.07 * k + bob * k);
        node.scale.setScalar(k);
      }
      ring.visible = !!floor;
      if (floor) ring.position.copy(floor).setY(floor.y + 0.03);
      bar.visible = !!high;
      if (high) { bar.position.copy(high); bar.rotation.y = turn; }
      post.visible = !!beyond;
      if (beyond) post.position.copy(beyond).setY(beyond.y + bob * 6);
      sides.forEach((side, i) => {
        side.visible = !!frame;
        if (!frame) return;
        const [x, z, long, wide, y] = frame, across = i > 1, s = i % 2 ? 1 : -1;
        side.position.set(x + (across ? (s * long) / 2 : 0), y, z + (across ? 0 : (s * wide) / 2));
        side.scale.set(across ? 0.26 : long, 1, across ? wide : 0.26);
      });
      group.updateMatrixWorld(true);
    },
  };
}

// --- The line round a thing. ---
// The shape of the thing is drawn a dozen times, each a little to another side, and what lies within its
// own outline is left out. That needs no stencil: the thing first writes the nearest depth there is, the
// copies lie a hair behind that, and at last its true depth comes back. So the line shows also where
// something stands before the thing.
const TURNS = 12, WIDTH = 0.0034; // copies, and the width of the line as a share of the height of the picture
const only = (depth, func) => new T.ShaderMaterial({
  side: T.DoubleSide, transparent: true, colorWrite: false, depthFunc: func,
  vertexShader: `void main(){${place}${depth}}`, fragmentShader: "void main(){gl_FragColor=vec4(0.);}",
});
export function guideOutline(scene) {
  const near = only("gl_Position.z=-.9998*gl_Position.w;", T.AlwaysDepth), gone = only("gl_Position.z=.99999*gl_Position.w;", T.AlwaysDepth), back = only("", T.LessEqualDepth);
  const line = new T.ShaderMaterial({
    side: T.DoubleSide, transparent: true, depthWrite: false,
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    uniforms: { wide: { value: new T.Vector2() }, tone: { value: 1 } },
    vertexShader: `attribute vec2 side;uniform vec2 wide;void main(){${place}gl_Position.xy+=side*wide*gl_Position.w;gl_Position.z=-.9996*gl_Position.w;}`,
    fragmentShader: "uniform float tone;void main(){gl_FragColor=vec4(vec3(1.,.72,.2)*tone,1.);}",
  });
  const sides = new T.InstancedBufferAttribute(Float32Array.from({ length: 2 * TURNS }, (_, i) => (i % 2 ? sin : cos)((2 * PI * (i >> 1)) / TURNS)), 2);
  const group = new T.Group(), size = new T.Vector2(), many = new WeakMap();
  group.name = "Guide";
  scene.add(group);
  let shapes = [];
  const copies = (geometry) => {
    if (!many.has(geometry)) {
      const g = new T.InstancedBufferGeometry();
      g.index = geometry.index;
      g.setAttribute("position", geometry.attributes.position);
      g.setAttribute("side", sides);
      g.instanceCount = TURNS;
      many.set(geometry, g);
    }
    return many.get(geometry);
  };
  return {
    // Round these meshes, which stay what and where they are. Without any there is no line.
    show(meshes, clock = 0) {
      if (meshes.length !== shapes.length || meshes.some((m, i) => m !== shapes[i])) {
        shapes = [...meshes];
        group.clear();
        [near, line, gone, back].forEach((material, k) => {
          for (const thing of shapes) {
            const mesh = new T.Mesh(material === line ? copies(thing.geometry) : thing.geometry, material);
            mesh.name = "Guide";
            mesh.renderOrder = 980 + k;
            mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false;
            mesh.layers.set(1);
            mesh.userData.thing = thing;
            if (material === line) mesh.onBeforeRender = (renderer) => {
              const to = renderer.getRenderTarget() ?? renderer.getDrawingBufferSize(size);
              const [w, h] = [to.width, to.height], dots = max(2.2, WIDTH * h);
              line.uniforms.wide.value.set((2 * dots) / w, (2 * dots) / h);
              line.uniformsNeedUpdate = true;
            };
            group.add(mesh);
          }
        });
      }
      group.visible = shapes.length > 0;
      line.uniforms.tone.value = 0.95 + 0.25 * sin(clock * 4);
      for (const mesh of group.children) mesh.matrixWorld.copy(mesh.userData.thing.matrixWorld);
    },
  };
}

// --- At the edge of the picture. ---
// An arrow with the name of the thing, while that is out of the picture or behind one.
const IN = 0.9; // of the way to the edge, within which one sees the thing well enough
export function guideEdge() {
  const box = $("guideEdge"), arrow = make("i"), name = make("span"), at = new T.Vector3();
  arrow.setAttribute("aria-hidden", "true");
  let shown = null;
  return {
    // Where the arrow has to stand, from -1 to 1 across and up, or null.
    way(point, camera) {
      at.copy(point).applyMatrix4(camera.matrixWorldInverse);
      const behind = at.z > -0.05, { x, y } = at, p = behind ? null : at.clone().applyMatrix4(camera.projectionMatrix);
      if (p && Math.abs(p.x) < IN && Math.abs(p.y) < IN) return null;
      // Behind one it is a matter of turning round, and hardly of looking up.
      let [u, v] = behind ? [x || 1e-3, y * 0.15] : [p.x, p.y];
      if (behind && Math.abs(u) < Math.abs(v)) u = Math.sign(u) * Math.abs(v) * 2;
      const k = 1 / max(Math.abs(u), Math.abs(v));
      return { u: clamp(u * k, -1, 1), v: clamp(v * k, -1, 1) };
    },
    show(point, camera, text) {
      const way = point && this.way(point, camera);
      if (!way) { if (shown !== null) box.hidden = true; shown = null; return; }
      if (shown === null) { box.replaceChildren(arrow, name); box.hidden = false; }
      if (shown !== text) name.textContent = shown = text;
      let x = (innerWidth / 2) * (1 + way.u), y = (innerHeight / 2) * (1 - way.v);
      // Not on top of the card.
      const card = $("guide").getBoundingClientRect?.();
      if (card?.height && y > card.top - 30 && x < card.right + 30) { if (way.u < -0.99 || card.right > 0.6 * innerWidth) y = card.top - 32; else x = card.right + 70; }
      box.style.left = clamp(x, 34, innerWidth - 34) + "px";
      box.style.top = clamp(y, 34, innerHeight - 34) + "px";
      box.className = way.u > 0.99 ? "right" : way.u < -0.99 ? "left" : "";
      arrow.style.transform = `rotate(${atan2(way.u * innerWidth, way.v * innerHeight)}rad)`;
    },
  };
}
