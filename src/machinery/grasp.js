import * as T from "three";
import { crosshair } from "../gameMode.js";
import { cast, make, meant, mine, pointed, putTip } from "./hands.js";
// Hands on the things themselves, for a place that has no panel. One looks at a thing and clicks it,
// holds it, or pulls it. While a hand holds something the mouse still turns the head, so that one can
// lift a hammer and watch it rise. What is out of reach can be pointed out all the same, and one
// walks there. Every thing is plain data, as in piledriver/driverControls.js.
const $ = (id) => document.getElementById(id);
export const REACH = 3; // metres from the eye
const LOOKS = 26; // metres as far as one can point at a thing that is out of reach

// The nearest point of a thing from an eye in the town, in there by a share, or null. Some are long.
export function nearestGrab(grabs, name, eye, share = 1) {
  let best = null, least = Infinity;
  for (const g of grabs) if (g.name === name) {
    const { width, height, depth } = g.geometry.parameters, p = g.worldToLocal(eye.clone()), half = new T.Vector3(width, height, depth).multiplyScalar(share / 2);
    p.clamp(half.clone().negate(), half);
    const at = g.localToWorld(p), far = at.distanceTo(eye);
    if (far < least) { least = far; best = at; }
  }
  return best;
}
// What somebody has in the hands, before an eye that looks this way. homes are the things where they
// lie and hands those that one holds, by name, and the latter are in the group hold. out is the tool that
// wield.js has in the hand, or on its way back.
export function carryIn({ homes, hands, hold }, what, eye, yaw, pitch, out = null) {
  for (const id in homes) homes[id].visible = id !== what && id !== out;
  for (const id in hands) hands[id].visible = id === what;
  if (!hands[what]) return;
  hold.position.copy(eye);
  hold.rotation.set(0, yaw, pitch);
  hold.updateMatrixWorld(true);
}

// The way in which something moves on the screen, as a direction in pixels: from a point in the town along a
// way in it. What comes straight at the eye goes down, as a hand does that is drawn back.
export function onScreen(camera, { clientWidth: w = 1, clientHeight: h = 1 }, at, way) {
  const see = (k) => at.clone().addScaledVector(way, k).project(camera), a = see(-0.15), b = see(0.15);
  const x = (b.x - a.x) * w, y = (a.y - b.y) * h, long = Math.hypot(x, y);
  return a.z < 1 && b.z < 1 && long > 0.05 * h ? [x / long, y / long] : [0, 1];
}

// model() gives { grabs, blocks }, or null while nobody can work there. grabs are boxes by the name of their
// thing, with userData.light(on), if it lights up under the hand, and blocks hide what is behind them, unless it is a thing with through. find(id) gives the thing, or
// nothing if there is no use for it just now. use(thing, press) works it, pull(thing, more) moves a
// slide by a share of its way, or by a notch without one, back with Shift, and draws at a line by [dx, dy] pixels, look(dx, dy) turns the head, and tell(thing) gives [state, what a click does].
export function grasp({ viewer, canvas, model, find, use, pull, look, tell, invalidate }) {
  const ray = new T.Raycaster();
  let hover = null, lit = null, held = null, last = null, told = "", size = [0, 0];
  // The thing on a ray, how far off it is, and whether a hand gets there.
  function along(ray) {
    const { grabs, blocks } = model();
    ray.near = 0;
    ray.far = LOOKS;
    const wall = ray.intersectObjects(blocks, false)[0]?.distance ?? Infinity;
    const hits = ray.intersectObjects(grabs, false).filter((h) => find(h.object.name)), open = hits.filter((h) => h.distance < wall + 0.02);
    // Behind a wall there is only what somebody else works at a word.
    const best = meant(open.length ? open : hits.filter((h) => find(h.object.name).through));
    if (!best) return null;
    const q = find(best.object.name);
    return { grab: best.object, thing: q, near: best.distance <= (q.reach ?? REACH) };
  }
  const at = (e) => along(cast(ray, e, canvas, viewer.camera));
  const light = (grab, on) => grab?.userData.light?.(on);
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
    const [x, y] = pointed(e);
    putTip(tip, x + 18, y + 18, size);
  }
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
      mine(last = e);
      const locked = crosshair(), [dx, dy] = locked ? [e.movementX, e.movementY] : [e.clientX - held.x, e.clientY - held.y];
      held.way += Math.abs(dx) + Math.abs(dy);
      if (held.thing.kind === "slide") pull(held.thing, -dy / 190);
      else if (held.thing.kind === "haul") pull(held.thing, [dx, dy]);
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
      if (thing.kind === "slide" && type === "pointerup" && way < 5) pull(thing, null, e.shiftKey);
      if (e.pointerType === "touch") { last = null; show(null); }
    }, true);
  canvas.addEventListener("pointerleave", () => { if (model() && !held) { last = null; show(null); } });
  return {
    get holding() { return held?.thing ?? null; },
    // What is under the hand, if it is in reach.
    get at() { return hover?.near ? hover.thing : null; },
    // The ray on which a hand is that holds something, or null without a pointer.
    get aim() { return held && last ? cast(ray, last, canvas, viewer.camera).ray : null; },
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
