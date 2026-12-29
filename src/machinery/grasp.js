import * as T from "three";
import { crosshair } from "../gameMode.js";
import { clamp } from "../maths.js";
import { make } from "./hands.js";
// Hands on the things themselves, for a place that has no panel. One looks at a thing and clicks it,
// holds it, or pulls it. While a hand holds something the mouse still turns the head, so that one can
// lift a hammer and watch it rise. What is out of reach can be pointed out all the same, and one
// walks there. Every thing is plain data, as in piledriver/driverControls.js.
const $ = (id) => document.getElementById(id);
export const REACH = 3; // metres from the eye
const LOOKS = 26; // metres as far as one can point at a thing that is out of reach
const SMALL = 0.3; // metres: of things so close together the smaller one is meant

// model() gives { grabs, blocks, hot }, or null while nobody is there. find(id) gives the thing, or
// nothing if there is no use for it just now. use(thing, press) works it, pull(thing, more) moves a
// slide by a share of its way, look(dx, dy) turns the head, and tell(thing) gives [state, what a click does].
export function grasp({ viewer, canvas, model, find, use, pull, look, tell, invalidate }) {
  const ray = new T.Raycaster(), spot = new T.Vector2();
  let hover = null, lit = null, held = null, last = null, told = "", size = [0, 0];
  const where = (e) => crosshair() ?? [e.clientX, e.clientY];
  const bulk = ({ geometry: { parameters: p } }) => p.width * p.height * p.depth;
  // The thing on a ray, how far off it is, and whether a hand gets there.
  function along(cast) {
    const { grabs, blocks } = model();
    cast.near = 0;
    cast.far = LOOKS;
    const wall = cast.intersectObjects(blocks, false)[0]?.distance ?? Infinity;
    const hits = cast.intersectObjects(grabs, false).filter((h) => h.distance < wall + 0.02 && find(h.object.name));
    const best = hits.filter((h) => h.distance < hits[0].distance + SMALL).sort((a, b) => bulk(a.object) - bulk(b.object))[0];
    if (!best) return null;
    const q = find(best.object.name);
    return { grab: best.object, thing: q, near: best.distance <= (q.reach ?? REACH) };
  }
  function at(e) {
    const r = canvas.getBoundingClientRect(), [x, y] = where(e);
    spot.set((2 * (x - r.left)) / r.width - 1, 1 - (2 * (y - r.top)) / r.height);
    ray.setFromCamera(spot, viewer.camera);
    return along(ray);
  }
  // What is under the hand lights up: metal by another material, and a drawing by itself.
  function light(grab, on) {
    const { skin, own } = grab?.userData ?? {};
    if (!skin) return;
    if (own === model()?.metal) skin.material = on ? model().hot : own;
    else own.uniforms.lift.value = on ? 1.5 : 0;
  }
  function show(hit, e) {
    const tip = $("cabTip"), grab = hit?.near ? hit.grab : null;
    if (grab !== lit) { light(lit, false); light(grab, true); lit = grab; invalidate(); }
    hover = hit;
    tip.hidden = !hit;
    canvas.style.cursor = hit ? "pointer" : "";
    if (!hit) return void (told = "");
    const { thing } = hit, [state, does] = tell(thing, hit.near), now = `${thing.id} ${state} ${does}`;
    if (now !== told) {
      told = now;
      tip.replaceChildren(make("b", { textContent: thing.name }), make("span", { textContent: state ? " " + state : "" }), make("small", { textContent: does }));
      size = [tip.offsetWidth, tip.offsetHeight];
    }
    const [x, y] = where(e);
    tip.style.left = clamp(x + 18, 8, innerWidth - size[0] - 8) + "px";
    tip.style.top = clamp(y + 18, 8, innerHeight - size[1] - 8) + "px";
  }
  const mine = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };
  canvas.addEventListener("pointerdown", (e) => {
    if (!model() || e.button) return;
    if (held) return mine(e);
    const hit = at(e);
    if (!hit?.near) return; // the walk has it, see far() below
    mine(e);
    if (!crosshair()) canvas.setPointerCapture(e.pointerId);
    held = { id: e.pointerId, thing: hit.thing, x: e.clientX, y: e.clientY, way: 0 };
    last = e;
    show(hit, e);
    use(hit.thing, true);
  }, true);
  canvas.addEventListener("pointermove", (e) => {
    if (!model()) return;
    if (held?.id === e.pointerId) {
      mine(e);
      const locked = crosshair(), [dx, dy] = locked ? [e.movementX, e.movementY] : [e.clientX - held.x, e.clientY - held.y];
      held.way += Math.abs(dx) + Math.abs(dy);
      if (held.thing.kind === "slide") pull(held.thing, -dy / 190);
      else if (locked) look(-dx, -dy);
      else if (held.way > 6) look(dx, dy);
      // Whoever looks elsewhere has read what it is.
      if (held.thing.kind !== "slide" && held.way > 6) $("cabTip").hidden = true;
      Object.assign(held, { x: e.clientX, y: e.clientY });
    } else if (!held && !e.buttons && e.pointerType !== "touch") show(at(last = e), e);
  }, true);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => {
      if (held?.id !== e.pointerId) return;
      mine(e);
      const { thing, way } = held;
      held = null;
      if (!model()) return;
      use(thing, false);
      // A slide that is only touched goes on by one notch.
      if (thing.kind === "slide" && type === "pointerup" && way < 5) pull(thing, null);
      if (e.pointerType === "touch") { last = null; show(null); }
    }, true);
  canvas.addEventListener("pointerleave", () => { if (model() && !held) { last = null; show(null); } });
  return {
    get busy() { return !!held; },
    get holding() { return held?.thing ?? null; },
    // What is under the hand, if it is in reach.
    get at() { return hover?.near ? hover.thing : null; },
    // The things move under a hand that rests, and so does whoever walks.
    step() { if (!held && last && model()) show(at(last), last); else if (held?.thing.kind === "slide") show(hover, last); },
    // What somebody points at on this ray and cannot reach.
    far({ origin, direction }) {
      if (!model()) return null;
      const hit = along(new T.Raycaster(origin, direction));
      return hit && !hit.near ? hit.thing : null;
    },
    let() {
      if (held) use(held.thing, false);
      held = last = null;
      light(lit, false);
      lit = hover = null;
      $("cabTip").hidden = true;
      canvas.style.cursor = "";
      told = "";
    },
  };
}
