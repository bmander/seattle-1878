import * as T from "three";
import { crosshair } from "../gameMode.js";
import { clamp } from "../maths.js";
// What the cabs of the engines and the places in the mill have in common: hands that
// point, press and pull, the panel below, and one voice for the crew.
const $ = (id) => document.getElementById(id);
export const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
// Keys as the browser reports them.
const codes = { "↑": "arrowup", "↓": "arrowdown", "←": "arrowleft", "→": "arrowright", Space: " " };
export const code = (k) => codes[k] ?? k.toLowerCase();

// The page has one line for the crew and one button that offers what stands near. Who
// used it last may clear it again, and nobody else. What carries the visitor has the button
// alone, for the way down.
let speaker = null, caller = null, carrier = null;
export function carries(who) { carrier = who; }
export function crewWord(who, text) {
  if (!text && speaker !== who) return;
  const node = $("cabWord");
  speaker = text ? who : null;
  if (node.textContent !== text) node.textContent = text;
  node.hidden = !text;
}
export function beckon(who, text, act) {
  if (carrier && who !== carrier) return;
  if (!text && caller !== who) return;
  const node = $("aboard");
  caller = text ? who : null;
  if (text && node.firstChild?.textContent !== text) node.replaceChildren(make("span", { textContent: text }), make("kbd", { textContent: "E" }));
  node.onclick = text ? act : null;
  node.hidden = !text;
}

// The rows of the panel for a list of controls. inputs holds what shows each value.
export function panelRows(controls, { set, work, text }) {
  const slides = make("div", { className: "slides" }), switches = make("div", { className: "switches" }), inputs = new Map();
  const cap = (c) => [make("span", { textContent: c.name }), ...(c.keys.length ? [make("kbd", { textContent: c.keys.join(" ") })] : [])];
  for (const c of controls) {
    if (c.kind === "slide") {
      const range = make("input", { type: "range", min: c.range[0], max: c.range[1], step: 0.01, title: c.does });
      range.setAttribute("aria-label", c.name);
      range.oninput = () => set(c.id, +range.value);
      range.onpointerup = () => range.blur();
      const out = make("output");
      slides.append(make("label", {}, make("div", {}, ...cap(c), out), range));
      inputs.set(c.id, (v) => {
        if (document.activeElement !== range) range.value = v;
        const words = text(c, v);
        if (out.value !== words) out.value = words;
      });
    } else if (c.kind === "dial") {
      const out = make("output"), step = (way, sign) => {
        const b = make("button", { textContent: sign, title: c.does, onclick: () => { work(c.id, way); b.blur(); } });
        b.setAttribute("aria-label", `${c.name}, ${way > 0 ? "more" : "less"}`);
        return b;
      };
      slides.append(make("div", { className: "dial" }, make("div", {}, ...cap(c)), step(-1, "−"), out, step(1, "+")));
      inputs.set(c.id, (v) => {
        const words = text(c, v);
        if (out.value !== words) out.value = words;
      });
    } else if (["switch", "hold", "press"].includes(c.kind) && !c.head) {
      const button = make("button", { title: c.does }, ...cap(c));
      if (c.kind === "hold") {
        button.onpointerdown = (e) => { button.setPointerCapture(e.pointerId); work(c.id, true); };
        button.onpointerup = button.onpointercancel = () => work(c.id, false);
      } else button.onclick = () => { work(c.id, true); button.blur(); };
      if (c.kind !== "press") {
        let was;
        inputs.set(c.id, (v) => { if (!!v !== was) button.setAttribute("aria-pressed", (was = !!v)); });
      }
      switches.append(button);
    }
  }
  return { slides, switches, inputs };
}
export function gaugeRow(inputs, id, name) {
  const b = make("b"), small = make("small", { textContent: name });
  inputs.set("read-" + id, (v, label) => {
    if (b.textContent !== v) b.textContent = v;
    if (label && small.textContent !== label) small.textContent = label;
  });
  return make("div", {}, small, b);
}

// Whether a click has met this thing or a part of it.
export function partOf(hit, thing) {
  let o = hit?.object;
  while (o && o !== thing) o = o.parent;
  return !!o;
}
// Pulls a dial from step to step. The result is a pull for hands().
export function notches(work) {
  let slack = 0;
  return (c, dx, dy) => {
    slack += dx - dy;
    const n = Math.trunc(slack / 24);
    if (n) work(c.id, Math.sign(n));
    slack -= n * 24;
  };
}

// What every hand on the page needs, see hands() here and grasp.js. Where it is: under the cursor, or in
// Game Mode in the middle.
export const pointed = (e) => crosshair() ?? [e.clientX, e.clientY];
export const mine = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };
// Sends a ray from the eye through it.
const spot = new T.Vector2();
export function cast(ray, e, canvas, camera) {
  const r = canvas.getBoundingClientRect(), [x, y] = pointed(e);
  ray.setFromCamera(spot.set((2 * (x - r.left)) / r.width - 1, 1 - (2 * (y - r.top)) / r.height), camera);
  return ray;
}
// Of things close together in depth, the smaller one is meant.
const bulk = ({ object: { geometry: { parameters: p } } }) => p.width * p.height * p.depth;
export const meant = (hits) => hits.filter((h) => h.distance < hits[0].distance + 0.3).sort((a, b) => bulk(a) - bulk(b))[0];
// The word beside it, of a size [w, h], stays on the page.
export function putTip(tip, x, y, [w, h]) {
  tip.style.left = clamp(x, 8, innerWidth - w - 8) + "px";
  tip.style.top = clamp(y, 8, innerHeight - h - 8) + "px";
}

// Hands on the things themselves: point, press, pull. model() tells what is within
// reach just now, {grabs, hot}, or null when nobody stands at the controls.
// point, if it is there, is told the name of what the hand has come to, or null. tell(c), if it is there, gives
// [state, what a hand does with it], and nudge(c, back) moves a slide that is only touched.
export function hands({ viewer, canvas, model, control, work, pull, invalidate, point, tell, nudge, far = 2.6 }) {
  const ray = new T.Raycaster();
  let drag = null, hover = null, own = null, told = "", tipSize = [0, 0];
  function reachFor(e) {
    cast(ray, e, canvas, viewer.camera);
    ray.near = 0;
    ray.far = far;
    return meant(ray.intersectObjects(model().grabs, false))?.object ?? null;
  }
  // What lights up: the thing that the box is about, or another one to which it belongs as well.
  const skinOf = (grab) => grab?.userData.skin ?? (grab?.parent?.isMesh ? grab.parent : null);
  function tipFor(grab, e) {
    const tip = $("cabTip"), other = hover !== grab;
    if (other) {
      // What the thing itself wore, since the box about it may wear anything.
      const was = skinOf(hover), skin = skinOf(grab);
      if (was) was.material = own;
      hover = grab;
      if (skin) {
        own = skin.material;
        skin.material = model().hot;
      }
      point?.(grab?.name ?? null);
      invalidate();
    }
    tip.hidden = !grab;
    canvas.style.cursor = grab ? "pointer" : "";
    if (!grab || !e) return;
    const words = tell?.(control(grab.name)), now = words?.join(" ") ?? "";
    if (words && (other || now !== told)) {
      tip.replaceChildren(make("b", { textContent: control(grab.name).name }), make("span", { textContent: words[0] ? " " + words[0] : "" }), make("small", { textContent: words[1] }));
      tipSize = [tip.offsetWidth, tip.offsetHeight];
    } else if (other) {
      const c = control(grab.name);
      tip.replaceChildren(make("b", { textContent: c.name }), ...(c.keys.length ? [" ", make("kbd", { textContent: c.keys.join(" ") })] : []), make("span", { textContent: ["slide", "dial"].includes(c.kind) ? " drag" : "" }), make("small", { textContent: c.does }));
      tipSize = [tip.offsetWidth, tip.offsetHeight];
    }
    told = now;
    const [x, y] = pointed(e);
    putTip(tip, x + 16, y - tipSize[1] - 14, tipSize);
  }
  const pulled = (c) => c.kind === "slide" || c.kind === "dial";
  canvas.addEventListener("pointerdown", (e) => {
    if (!model() || e.button) return;
    if (drag) return mine(e);
    const grab = reachFor(e);
    if (!grab) return;
    mine(e);
    if (!crosshair()) canvas.setPointerCapture(e.pointerId);
    const c = control(grab.name);
    drag = { id: e.pointerId, c, x: e.clientX, y: e.clientY, way: 0 };
    if (!pulled(c)) work(c.id, true);
    tipFor(grab, e);
  }, true);
  canvas.addEventListener("pointermove", (e) => {
    if (!model()) return;
    if (drag?.id === e.pointerId) {
      mine(e);
      const [dx, dy] = crosshair() ? [e.movementX, e.movementY] : [e.clientX - drag.x, e.clientY - drag.y];
      if (pulled(drag.c)) pull(drag.c, dx, dy);
      drag.way += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (hover && tell?.(drag.c)) tipFor(hover, e);
    } else if (!drag && !e.buttons && e.pointerType !== "touch") tipFor(reachFor(e), e);
  }, true);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => {
      if (drag?.id !== e.pointerId) return;
      mine(e);
      if (drag.c.kind === "hold" && model()) work(drag.c.id, false);
      // A dial that is only touched goes on by one step.
      if (nudge && drag.c.kind === "slide" && type === "pointerup" && drag.way < 5 && model()) nudge(drag.c, e.shiftKey);
      if (drag.c.kind === "dial" && type === "pointerup" && drag.way < 5 && model()) work(drag.c.id, 1);
      if (e.pointerType === "touch") tipFor(null);
      drag = null;
    }, true);
  canvas.addEventListener("pointerleave", () => model() && !drag && tipFor(null));
  return {
    get busy() { return !!drag; },
    get at() { return hover?.name ?? null; },
    let() { drag = null; tipFor(null); },
  };
}
