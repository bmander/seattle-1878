import { clamp } from "../maths.js";
import { psi } from "../mill/millEngine.js";
import { LOG, RATIO, foot } from "./firstPlan.js";
import { LEAST, SCREW, SPEED } from "./firstWorks.js";
import { warmth, wet } from "./firstWords.js";
// What somebody at one's elbow would say in the first mill, from a cold boiler to boards on the pile, and for as
// long as one saws. It looks at the works as they are and names one thing to do, as lightworks/lightGuide.js
// does. No drawing: machinery/guide.js shows it.
const { min, round } = Math;
export const parts = ["Raise steam", "Start the engine", "Load a log", "Saw"];
const STEAM = 0, START = 1, LOAD = 2, SAW = 3;
export const ENOUGH = 50; // pounds with which the engine starts
const press = "press", slide = "slide", hold = "hold", wait = "wait";
const cocks = ["Steam from all three cocks", "Water from one cock", "Water from two cocks", "Water from all three cocks"];

export class Guide {
  constructor() { this.reset(); }
  reset() { this.stoke = this.fill = this.ease = false; }
  // A step is { part, thing, title, text, why, act }, and perhaps live, a reading that changes all the time, and
  // to, the value for a slide. act is what the hand does: "press", "hold", "slide", or "wait" while there is
  // nothing to do. hand is what one carries.
  next(w, hand = null) {
    if (w.wrecked) return null;
    return { part: this.part(w), ...(this.wanted(w, hand) ?? this.rest(w)) };
  }
  wanted(w, hand) {
    const { crew } = w;
    return this.danger(w) ?? ((!crew.fire && this.fire(w, hand)) || null) ?? ((!crew.engine && this.engine(w, hand)) || null) ?? this.sawing(w);
  }
  // How far the mill has come.
  part(w) {
    const { ctl, engine: e, log } = w;
    if (e.ratio < 0.8 || ctl.cocks) return w.boiler.pressure > ENOUGH * psi || e.ratio > 0.05 ? START : STEAM;
    return !log || !ctl.dogs || !(log.set > log.cut) ? LOAD : SAW;
  }
  // Before anything else, whatever one is at.
  danger(w) {
    const { boiler: b, engine: e, ctl, crew } = w;
    if (!crew.engine && e.knocking && !ctl.cocks) return { thing: "cocks", act: press, title: "She knocks!", text: "Open the cylinder cocks, quickly.", why: "There is water in the cylinder, and it knocks out the head." };
    if (w.log && !ctl.dogs && ctl.lever > 0 && !crew.saw) return { thing: "lever", act: slide, to: 0, title: "The log is loose!", text: "Stop the carriage. Put the lever in the middle." };
    if (b.water < 0.18 && b.fire > 0.1) {
      if (e.ratio > 0.3) { if (!crew.engine && ctl.pump < 0.9) return { thing: "pump", act: slide, to: 1, title: "The water is low", text: "Open the cock of the feed pump, all the way.", why: "Flues that stand dry over a fire burn through.", live: cocks[wet(b.water)] }; } else if (!crew.fire && ctl.damper) return { thing: "damper", act: press, title: "The water is low", text: "Shut the damper.", why: "The pump stands while the engine stands, so no water comes in. Let the fire sink." };
    }
    return null;
  }
  // --- The boiler. ---
  fire(w, hand) {
    const { boiler: b, ctl } = w, p = b.pressure / psi, bed = `The grate is ${round(min(1, b.fuel) * 100)}% covered`;
    if (!ctl.damper && p < 76 && !(b.water < 0.18)) return { thing: "damper", act: press, title: "Open the damper", text: "Push the lever at the foot of the stack.", why: w.lit ? "The fire has to draw again, or the steam falls." : "Try the gauge cocks beside it: two of them give water, so the flues are covered and there can be a fire. Without a draught its smoke would come out at the door." };
    if (!w.lit) {
      if (!w.wood) return hand === "wood" ? { thing: "door", act: press, title: "Lay the fire", text: "Put the wood in at the fire door." } : { thing: "wood", act: press, title: "Fetch some split wood", text: "It lies against the wall, left of the boiler. Take an armful.", why: "Slabs are wet from the bay. They burn well in a hot fire, and not at all in a cold one." };
      return hand === "match" ? { thing: "door", act: press, title: "Light it", text: "Hold the match to the wood." } : { thing: "match", act: press, title: "Take a match", text: "The tin is on the little shelf over the wood." };
    }
    this.stoke = b.fuel < (this.stoke ? 0.82 : p < 64 ? 0.66 : 0.55) && p < 82;
    if ((this.stoke || hand === "slab") && w.stock >= 1) return hand === "slab" ? { thing: "door", act: press, title: "Feed the fire", text: "In at the fire door with them.", live: bed } : { thing: "slab", act: press, title: "Feed the fire", text: "Take an armful of slabs from the heap beside you. It wants several, one after the other.", why: "These are the outsides of the logs. The mill burns what it cannot sell.", live: bed };
    if (ctl.door) return { thing: "door", act: press, title: "Shut the fire door", text: "The fire has what it wants.", why: "Cold air goes in over the fire while it is open, and costs steam." };
    if (p > 83 && ctl.damper) return { thing: "damper", act: press, title: "Steam enough", text: "Shut the damper for a while.", why: "Good steam goes out at the safety valve." };
    return null;
  }
  // --- The engine, and the pump that she drives. ---
  engine(w, hand) {
    const { engine: e, ctl, boiler: b } = w, p = b.pressure / psi;
    if (e.oil < (hand === "oil" ? 0.9 : 0.25)) return hand === "oil" ? { thing: "cups", act: press, title: "Oil the engine", text: "Pour it into the cups over the guides." } : { thing: "oil", act: press, title: "Fetch the oil can", text: "It is of brass, and stands on the bench by the north wall.", why: "The cups are almost empty. A dry bearing seizes." };
    if (e.ratio < 0.05) {
      if (p < ENOUGH - 4) return null;
      if (!ctl.cocks) return { thing: "cocks", act: press, title: "Open the cylinder cocks", text: "The upright handle beside the cylinder.", why: "Steam turns to water in cold iron. Water does not give way, and the piston would knock out the cylinder head." };
      if (e.onCentre) return { thing: "bar", act: hold, title: "Turn the wheel", text: "Take hold of the rim of the fly wheel, and hold on until the crank is off its dead centre.", why: "With crank and rod in one line steam cannot turn it, however hard it pushes." };
      if (ctl.throttle < 0.2) return { thing: "throttle", act: slide, to: 0.25, title: "Crack the throttle", text: "The red wheel on the steam pipe. Two clicks are enough for now.", why: "She has to warm up slowly, and blow out her water." };
      return { thing: "bar", act: wait, title: "Here she comes", text: "The steam finds its way to the piston." };
    }
    if (e.condensate > (ctl.cocks ? 0.1 : 0.22)) {
      if (!ctl.cocks) return { thing: "cocks", act: press, title: "Open the cylinder cocks", text: "The iron is still cold, and steam turns to water in it." };
      if (e.ratio < 0.8 && ctl.throttle < 0.35) return { thing: "throttle", act: slide, to: 0.375, title: "A little more", text: "One more click at the throttle.", why: "The wheel and the saw are heavy, and she turns them both." };
      return { thing: "cocks", act: wait, title: "Let her warm", text: "Water spits from the cocks. Wait until dry steam blows from them.", live: `${round(100 * clamp(1 - (e.condensate - 0.1) / 0.3))}% dry` };
    }
    if (ctl.cocks) return { thing: "cocks", act: press, title: "Shut the cocks", text: "They blow dry. Now all the steam goes to the piston." };
    if (ctl.throttle < 0.9) return { thing: "throttle", act: slide, to: 1, title: "Now give her all of it", text: "Open the throttle as far as it goes. Pull it up, or click notch by notch.", why: "The two balls fly out as she gains speed, and shut a valve of their own. They hold her at a hundred turns.", live: `${round(e.turns * 60)} turns a minute` };
    this.fill = b.water < (this.fill ? 0.55 : 0.36);
    if (this.fill && ctl.pump < 0.7) return { thing: "pump", act: slide, to: 0.8, title: "Give the boiler water", text: "Open the cock of the feed pump. It stands low, beside the guides.", why: "The cross head drives the pump, and the water comes down a wooden trough from springs on the hill.", live: cocks[wet(b.water)] };
    if (b.water > 0.78 && ctl.pump > 0.05) return { thing: "pump", act: slide, to: 0, title: "Water enough", text: "Shut the cock of the pump.", live: cocks[wet(b.water)] };
    if (b.water < 0.5 && ctl.pump < 0.3) return { thing: "pump", act: slide, to: 0.4, title: "Open the pump a little", text: "As much water has to come in as goes out as steam.", live: cocks[wet(b.water)] };
    return null;
  }
  // --- The log. Two trades work at it, and whoever of them is at work does his part. ---
  sawing(w) {
    const { ctl, log, crew, engine: e } = w, set = !crew.set, saw = !crew.saw, back = (title, text, why) => (ctl.lever < -0.9 ? { thing: "lever", act: wait, title: "The carriage runs home", text: "It stops by itself at the end of its track." } : { thing: "lever", act: slide, to: -1, title, text, why });
    if (e.ratio < 0.8) return null;
    const ready = log && log.set > log.cut && !w.passed;
    if (!ready) {
      if (!w.home) return saw ? back("Back with the carriage", "Pull the lever all the way down.", "The log passes the saw on its way back, a hair away from it.") : null;
      if (!set) return null;
      if (!log) return ctl.dogs ? { thing: "dogs", act: press, title: "Lift the dogs", text: "Pull the iron hooks out of the way." } : { thing: "log", act: press, title: "Roll on a log", text: "Two wait on the skids. Roll the first on to the carriage.", why: "They came over the bay, and up the slip at the end of the mill." };
      if (!ctl.dogs) return { thing: "dogs", act: press, title: "Drive in the dogs", text: "They bite into the log and hold it.", why: "A loose log turns under the teeth, and tears the saw from its shaft." };
      const last = 2 * log.r - log.set < SCREW + LEAST;
      return { thing: "screws", act: press, title: last ? "The log is done" : "Turn the screws", text: last ? "Turn them once more, and what is left comes off the carriage." : log.set ? "One round at each end. Two rounds make a plank." : "One round at each end, and the log stands out far enough for the slab.", why: last ? undefined : "Arthur Denny and Dexter Horton turned these screws for wages, one at each end of the log." };
    }
    if (set && !ctl.dogs) return { thing: "dogs", act: press, title: "Drive in the dogs", text: "They bite into the log and hold it." };
    // A second round for a plank, as long as the log bears it.
    if (set && w.home && ctl.lever <= 0 && log.cut && w.thick < 1.5 * SCREW && 2 * log.r - log.set >= SCREW + LEAST) return { thing: "screws", act: press, title: "Once more", text: "A second round makes a plank of two inches." };
    if (!saw) return null;
    const r = w.saw / (SPEED * RATIO), done = `${round(log.done / foot)} of ${round(LOG / foot)} feet`;
    this.ease = w.meets && r < (this.ease ? 0.85 : 0.72);
    if (this.ease && ctl.lever > 0.25) return { thing: "lever", act: slide, to: ctl.lever - 0.2, title: "Ease her", text: "The saw slows down in the wood. Take the lever back a little.", why: "The belt slips, and the saw gets hot.", live: done };
    if (ctl.lever < 0.2) return { thing: "lever", act: slide, to: log.cut ? 0.75 : 0.85, title: log.cut ? "Saw a board" : "Saw off the slab", text: "Push the lever forward, and the log goes to the saw.", why: log.cut ? undefined : "The first cut takes the bark and a little wood, and leaves a flat side." };
    return { thing: "blade", act: wait, title: "She saws", text: "Listen to her. If she groans, ease the lever.", live: done };
  }
  // --- Nothing to do. ---
  rest(w) {
    const { boiler: b, engine: e, crew } = w, p = b.pressure / psi;
    if (!crew.fire && e.ratio < 0.5 && p < ENOUGH) return { part: STEAM, thing: "valve", act: wait, title: "Wait for steam", text: "A ton of water, the iron and the brick have to get hot. That takes an hour and a quarter. The engine wants fifty pounds, and your hand feels them under the weight of the safety valve.", why: "The fire wants slabs every few minutes. If you would rather not wait, move the hour on with the rule below. The fireman keeps the fire meanwhile, and also while you read the book.", live: `${warmth(b)}${w.lit && w.since >= 60 ? `, ${round(w.since / 60)} min after the match` : ""}` };
    if (e.ratio < 0.8) return { thing: null, act: wait, title: "The crew is at it", text: crew.engine && p > 40 ? "The engineer starts the engine. It will not take long." : "Steam comes up. From cold water that takes an hour and a quarter." };
    if (Object.values(crew).every(Boolean)) return { part: SAW, thing: "blade", act: wait, title: "The mill is at work", text: "Take the lever of the carriage, the screws or the throttle, and that trade is yours.", why: "Or let the crew go home, and start all of it yourself from a cold boiler." };
    return { thing: "blade", act: wait, title: "The others are at it", text: "Each of the crew does his part. Yours comes again soon.", live: w.feet ? `${round(w.feet)} board feet` : undefined };
  }
}
