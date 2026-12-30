import { partOf } from "../machinery/hands.js";
import { byKey, crew, keyboard, offers, push, reach } from "../machinery/post.js";
import { daylight } from "../daylight.js";
import { TURN, enlarged } from "../lens.js";
import { clamp, wrap } from "../maths.js";
import { moon } from "../moon.js";
import { when } from "../time.js";
import { eyepiece } from "./darkDoors.js";
import { ABOVE, along as onTube, BACK, held as within, LEAST, MOST, out, place, REACH, REST as AIM, toWall } from "./sighting.js";
import { stands } from "./towerFloors.js";
import { veil } from "./veil.js";
import { angle, FLOOR, inside, outside } from "./towerPlan.js";
// Looking through the telescope at the window of the tower, at the town, the bay, the hills or
// the sky. One stands behind it, and pose.glass says where the glass is and how much it enlarges.
//
// It stands in the room, and sees no more than the window lets it.
//
// There is no panel. A drag turns the tube, and the wheel or two fingers take the eye closer and
// back: from the room along the tube, whose bead one lays on a thing, to the glass, and there
// they draw the eyepiece out. Keys do the same. The glass shows so little at once that one finds
// a thing by sighting along the tube first.
const { abs, log, max, min } = Math, $ = (id) => document.getElementById(id);
const DRIFT = 0.25; // seconds from step to step of the light meanwhile, for at such a power one sees the sky turn
const OPEN = 1882.36; // the date of ?station=telescope, if the rule has none with the house
const OUTSIDE = 0.45; // metres from the wall to where nothing of the window is in the way any more
const TUG = 1.13; // how far beyond the stop one pulls before the eye goes on: less than a notch of the wheel
const REST = 250; // milliseconds: so long the hand has to rest before the eye goes on again, or one long pull would take it all the way

// The keys, for whoever has no wheel.
export const controls = [
  { id: "along", keys: ["V"], kind: "switch" },
  { id: "power", keys: ["X", "Z"], kind: "slide", range: [1, MOST / LEAST], rate: 0.5 },
  { id: "hour", keys: [".", ","], kind: "dial" },
  { id: "back", keys: ["E", "Escape"], kind: "press" },
];
const touch = () => !!globalThis.matchMedia?.("(pointer: coarse)").matches;
const words = {
  glass: () => (touch() ? "Drag to turn the tube. Spread two fingers to draw the eyepiece out, pinch to look along the tube." : "Drag to turn the tube. Scroll in to draw the eyepiece out, and out to look along the tube."),
  along: () => (touch() ? "Lay the bead on what you want to see. Spread two fingers to look through the glass, pinch to step back." : "Lay the bead on what you want to see. Scroll in to look through the glass, and out to step back."),
};

// house: the place of listening.js, which has the house and builds it.
export function stargazing({ viewer, pose, api }, house) {
  const held = new Set(), calls = offers(() => clock, true), [x, y] = outside(...place.at);
  let aboard = false, near = false, clock = 0, tick = 0, looks = AIM, along = false, patience = 0, tug = 0, last = -Infinity, spent = false, come = false, fingers = null;

  // --- The glass. power times the zoom of the walk is what it enlarges. ---
  const glass = {
    power: LEAST,
    get at() { return along ? onTube(looks.yaw, looks.pitch, -BACK, ABOVE) : onTube(looks.yaw, looks.pitch, REACH); },
    // The view begins outside of the house. What the room puts before the glass comes over it, see veil.js.
    get near() { return along ? undefined : toWall(looks.yaw, looks.pitch, OUTSIDE) - REACH; },
    get veil() { return along ? null : before; },
    turn(yaw, pitch) {
      [yaw, pitch] = within(yaw, pitch);
      looks = { yaw, pitch };
      point();
      return [yaw, pitch];
    },
    // What becomes of a zoom that somebody asks for. A pull beyond the stop takes the eye from
    // the glass to the tube and on into the room, or the other way. The wheel asks bit by bit,
    // and a rest ends its pull. Two fingers ask for the whole of their way, and however slow
    // they are, theirs is one pull: pinch is another for every time they come down.
    draw(value, pinch) {
      const now = performance.now(), most = along ? 1 : MOST / LEAST, to = clamp(value, 1, most), over = log(value / to);
      if (pinch ? pinch !== fingers : now - last > REST) tug = 0, spent = come = false;
      last = now, fingers = pinch ?? fingers;
      if (come) return 1;
      // One that has moved the eyepiece ends at its stop.
      if (abs(to - pose.zoom) > 0.02) spent = true;
      tug = pinch ? over : over * tug < 0 || !over ? 0 : tug + over;
      if (!spent && tug < -log(TUG)) {
        if (along) leave();
        else sightAlong(true);
        return 1;
      }
      if (!spent && along && tug > log(TUG)) {
        sightAlong(false);
        return 1;
      }
      return to;
    },
    rest() { last = performance.now(); },
  };
  function sightAlong(on) {
    along = on;
    api.still();
    come = true, last = performance.now();
    glass.power = on ? 1 : LEAST;
    pose.zoom = 1;
    api.lean();
    api.zoom(1);
    $("eyepiece").classList.toggle("along", on);
    say(on ? words.along() : words.glass(), 6);
  }
  // --- The tube. ---
  const tube = () => house.model?.parts.tower?.telescope;
  // It is on its stand, and points where one has left it.
  function point() {
    const node = tube();
    if (!node) return;
    node.rotation.set(-looks.pitch, wrap(looks.yaw - out), 0, "YXZ");
    node.updateMatrixWorld(true);
  }
  const before = veil(() => house.model?.group, () => toWall(looks.yaw, looks.pitch, 0.02) - REACH);

  // --- Coming to it, and going away. ---
  function board() {
    if (aboard || pose.photo || !stands(when.now)) return;
    api.still();
    aboard = true;
    // The stand is one step from wherever one was.
    Object.assign(pose, { x, y, z: FLOOR + place.at[2], glass });
    api.spot(x, y);
    api.rotate(looks.yaw, looks.pitch);
    if (!viewer.software) [patience, daylight.patience] = [daylight.patience, DRIFT];
    // At this power the small picture of its face would be a blur, should somebody point it there.
    moon.near(api.invalidate);
    calls.ride(true), calls.end();
    $("eyepiece").hidden = false;
    sightAlong(false);
    api.changed();
  }
  function leave(quiet = false) {
    if (!aboard) return;
    aboard = along = false;
    delete pose.glass;
    if (!viewer.software) daylight.patience = patience;
    held.clear();
    calls.ride(false);
    calls.wait(1.5);
    hush();
    $("eyepiece").hidden = true;
    $("eyepiece").classList.toggle("along", false);
    api.zoom(1);
    api.forget("station");
    if (!quiet) {
      api.still();
      api.lean();
      api.rotate(pose.yaw, max(-0.3, min(0.3, pose.pitch)));
    }
    api.changed();
  }

  // --- Keys. ---
  function work(id, down) {
    if (!aboard || !down) return;
    api.invalidate();
    if (id === "along") sightAlong(!along);
    if (id === "back") leave();
    if (id === "hour") when.to(when.at + down / 24, { animate: true });
  }
  // A key is let go when one has enough, and needs no stops.
  function pull(id, v) {
    if (along) return;
    last = -Infinity;
    api.zoom(clamp(v, 1, MOST / LEAST));
    api.invalidate();
  }
  const keys = keyboard({
    pose, held, work, stir: api.invalidate, find: (k) => byKey(controls, k), dial: (c, way) => work(c.id, way), free: ["f"],
    // Whoever tries another key would like to know the way.
    press: () => { help(); return undefined; },
  });
  // Shift and the arrows turn it as the arrows alone do.
  const key = (e, down) => aboard && (e.shiftKey && down && e.key.startsWith("Arrow") ? false : keys(e, down));

  // --- What is said, for there is nothing else on the page. ---
  const { say, word, hush } = crew({ clock: () => clock });
  const help = () => say(along ? words.along() : words.glass(), 6);

  return {
    leave, key, stands,
    get aboard() { return aboard; },
    get within() { return aboard; },
    release() { held.clear(); },
    // Up and down with the keys that lead forward and back on foot, and to the sides.
    walk(f, r, dt) {
      const d = (0.7 * TURN * dt) / enlarged(pose);
      api.rotate(pose.yaw - r * d, pose.pitch + f * d);
    },
    // A click or a tap that is no drag.
    spot() { help(); return null; },
    has: (id) => id === eyepiece,
    show() {
      if (!stands(when.now)) when.set(OPEN);
      if (!stands(when.now)) return;
      house.raise();
      board();
    },
    pick(hit) {
      if (!near || !partOf(hit, tube())) return false;
      board();
      return true;
    },
    step(dt, now) {
      if (pose.photo || document.querySelector("dialog[open]")) return false;
      clock += dt;
      if (aboard) {
        if (!stands(when.now)) { leave(); return true; }
        push(controls, { held, value: () => pose.zoom, set: pull }, dt);
      }
      point();
      if (now < tick) return false;
      tick = now + (viewer.software ? 250 : 80);
      near = !aboard && stands(when.now) && !!house.model?.ready && !!reach([place], [...inside(pose.x, pose.y), pose.z - FLOOR], pose.yaw - angle);
      word();
      if (!aboard) calls.make(near ? "Look through the telescope" : "", board, true);
      return false;
    },
  };
}
