import { psi } from "../power/powerBoilerSim.js";
import { clamp } from "../maths.js";
import { feeders } from "./lightControls.js";
import { LAMP, RATED, VOLTS, wires } from "./lightElectric.js";
// What somebody at one's elbow would say in the first station, from a cold boiler to the lamps in the
// streets, and for as long as they burn. It looks at the works as they are and names one thing to do. So it does
// not matter what has been done already, in which order, or by whom. No drawing: machinery/guide.js shows it.
const { abs, max, min, round } = Math;
export const parts = ["Raise steam", "Start the engine", "The first dynamo", "The first lamps", "The second dynamo", "Light the neighborhood"];
const STEAM = 0, START = 1, FIRST = 2, LAMPS = 3, SECOND = 4, LIGHT = 5;
export const ENOUGH = 60; // pounds with which the engine starts
const press = "press", slide = "slide", hold = "hold", wait = "wait";

// While all is dark on purpose, a few volts too many hurt nobody.
const without = (w) => Object.create(w, { crew: { value: { ...w.crew, board: true } } });

export class Guide {
  constructor() { this.reset(); }
  reset() { this.stoke = this.fill = this.up = this.even = this.dry = false; }
  // A step is { part, thing, title, text, why, act }, and perhaps live, a reading that changes all the time, and
  // to, the value for a slide. act is what the hand does: "press", "hold", "slide", or "wait" while there is
  // nothing to do. hand is what one carries, and roof whether one stands up there.
  next(w, hand = null, roof = false) {
    if (w.wrecked) return null;
    if (roof) return this.above(w);
    return { part: this.part(w), ...(this.wanted(w, hand) ?? this.rest(w)) };
  }
  // What the machines want of whoever minds them, or null.
  wanted(w, hand = null) {
    const { crew } = w;
    return this.danger(w) ?? (!crew.fire && this.fire(w, hand) || null) ?? (!crew.engine && this.engine(w, hand) || null) ?? (!crew.board && (this.dynamos(w, hand) ?? this.board(w)) || null);
  }
  // How far the station has come.
  part(w) {
    const { ctl, engine: e, machines } = w, on = machines.filter((m) => ctl["main" + m.n]).length;
    if (e.ratio < 0.9 || ctl.cocks) return w.pipe > ENOUGH * psi || e.ratio > 0.05 ? START : STEAM;
    return !on ? FIRST : on < 2 ? (ctl.stores ? SECOND : LAMPS) : LIGHT;
  }
  // Before anything else, whatever one is at.
  danger(w) {
    const { boiler: b, engine: e, ctl, crew } = w;
    if (!crew.fire && b.water < 0.2 && b.pressure > 25 * psi && ctl.feed < 0.6) return { thing: "feed", act: slide, to: 1, title: "The water is low", text: "Open the injector, all the way.", why: "Tubes that stand dry over a fire burn through.", live: `Glass ${round(b.water * 100)}%` };
    if (!crew.engine && e.knocking && !ctl.cocks) return { thing: "cocks", act: press, title: "She knocks!", text: "Open the cylinder cocks, quickly.", why: "There is water in the cylinder, and it knocks out the head." };
    return null;
  }

  // --- The boiler. ---
  fire(w, hand) {
    const { boiler: b, ctl } = w, p = b.pressure / psi, bed = `The grate is ${round(min(1, b.coal) * 100)}% covered`;
    if (!ctl.damper && p < 92) return { thing: "damper", act: press, title: "Open the damper", text: "Pull the ring that hangs on its chain at the front of the boiler.", why: w.lit ? "The fire has to draw again, or the steam falls." : "The glass shows water over the tubes, so there can be a fire. But without a draught its smoke comes out at the door." };
    if (!w.lit) {
      if (!w.wood) return hand === "wood" ? { thing: "door", act: press, title: "Lay the fire", text: "Put the wood in at the fire door." } : { thing: "wood", act: press, title: "Fetch some wood", text: "Split wood lies against the wall, right of the boiler. Take an armful.", why: "Coal does not catch from a match." };
      return hand === "match" ? { thing: "door", act: press, title: "Light it", text: "Hold the match to the wood." } : { thing: "match", act: press, title: "Take a match", text: "The tin is on the little shelf over the wood." };
    }
    if (p > 25) {
      this.fill = b.water < (this.fill ? 0.6 : 0.4);
      if (this.fill && ctl.feed < 0.7) return { thing: "feed", act: slide, to: 0.8, title: "Give the boiler water", text: "Open the injector, the brass thing at the left corner. Pull its wheel up, or click for the next notch.", why: "Steam carries water in from the barrel. As much has to come in as goes out.", live: `Glass ${round(b.water * 100)}%` };
    }
    if (b.water > 0.8 && ctl.feed > 0.02) return { thing: "feed", act: slide, to: 0, title: "Water enough", text: "Shut the injector.", why: "Cold water costs steam, and a boiler too full spits water into the engine.", live: `Glass ${round(b.water * 100)}%` };
    this.stoke = b.coal < (this.stoke ? 0.76 : w.raising ? 0.4 : 0.5);
    if (this.stoke || hand === "coal") {
      const title = w.wood > 0.05 && b.coal < 0.6 ? "Coal on the wood" : "Feed the fire";
      return hand === "coal" ? { thing: "door", act: press, title, text: "In at the fire door with it.", live: bed } : { thing: "coal", act: press, title, text: "Take a shovelful from the bin. It wants several, one after the other.", why: "A level bed of coal, that covers the whole grate, burns best.", live: bed };
    }
    if (b.clinker > (hand === "rake" ? 0.12 : 0.45)) return hand === "rake" ? { thing: "door", act: press, title: "Break up the clinker", text: "Run the bar through the fire." } : { thing: "rake", act: press, title: "The fire is choked", text: "Take the slice bar. It leans at the wall, right of the fire door.", why: "The ashes have run together on the grate, and no air gets through." };
    if (ctl.door) return { thing: "door", act: press, title: "Shut the fire door", text: "The fire has what it wants.", why: "Cold air goes in over the fire while it is open, and costs steam." };
    if (b.popped && ctl.damper) return { thing: "damper", act: press, title: "The safety valve blows", text: "Shut the damper for a while.", why: "Good steam goes out through the roof." };
    if (!ctl.steam && p > 30) return { thing: "steam", act: press, title: "Steam to the pipe", text: "Open the red hand wheel on top of the boiler.", why: "The long pipe to the engine has to warm up first." };
    if (b.water < 0.5 && ctl.feed < 0.15 && w.engine.steam > 0.05) return { thing: "feed", act: slide, to: 0.4, title: "Open the injector a little", text: "As much water has to come in as goes out as steam.", live: `Glass ${round(b.water * 100)}%` };
    return null;
  }

  // --- The engine. ---
  engine(w, hand) {
    const { engine: e, ctl } = w, p = w.pipe / psi;
    if (e.oil < (hand === "oil" ? 0.9 : 0.25)) return this.oil(hand, "cups", "Oil the engine", "Pour it into the brass cups beside the wheels.", "Nobody has filled them since last evening. At three hundred turns a minute a dry bearing seizes.");
    if (e.ratio < 0.05) {
      this.dry = false;
      if (p < ENOUGH - 4) return null;
      if (!ctl.cocks) return { thing: "cocks", act: press, title: "Open the cylinder cocks", text: "The small handle low down beside the cylinder.", why: "Steam turns to water in cold iron. Water does not give way, and the piston would knock out the cylinder head." };
      if (e.onCentre) return { thing: "bar", act: hold, title: "Turn the wheel", text: "Take hold of the rim of the fly wheel, and hold on until the crank is off its dead centre.", why: "With crank and rod in one line steam cannot turn it, however hard it pushes." };
      if (ctl.throttle < 0.1) return { thing: "throttle", act: slide, to: 0.125, title: "Crack the stop valve", text: "The red wheel on the steam pipe. One click is enough for now.", why: "She has to warm up slowly, and blow out her water." };
      return { thing: "bar", act: wait, title: "Here she comes", text: "The steam finds its way to the piston." };
    }
    // Once she is warm a little water does no harm.
    this.dry = this.dry ? e.water < 0.3 && e.iron > 60 : e.water <= 0.12 && e.iron >= 90;
    if (!this.dry) {
      if (!ctl.cocks) return { thing: "cocks", act: press, title: "Open the cylinder cocks", text: "The iron is still cold, and steam turns to water in it." };
      if (ctl.throttle > 0.35) return { thing: "throttle", act: slide, to: 0.2, title: "Gently", text: "Shut the stop valve a little. She has to warm first." };
      return { thing: "cocks", act: wait, title: "Let her warm", text: "Water spits from the cocks. Wait until dry steam blows from them.", live: `${round(100 * clamp(min(1 - (e.water - 0.12) / 0.3, (e.iron - 25) / 65)))}% dry and warm` };
    }
    if (ctl.cocks) return { thing: "cocks", act: press, title: "Shut the cocks", text: "They blow dry. Now all the steam goes to the piston." };
    if (ctl.throttle < 0.9) return { thing: "throttle", act: slide, to: 1, title: "Now give her all of it", text: "Open the stop valve as far as it goes. Pull it up, or click notch by notch.", why: "The governor sits in the wheel. It cuts the steam off by itself when she has her 285 turns.", live: `${round(e.turns * 60)} turns a minute` };
    return null;
  }
  oil(hand, id, title, text, why) {
    return hand === "oil" ? { thing: id, act: press, title, text } : { thing: "oil", act: press, title: "Fetch the oil can", text: "It is of brass, and stands on the bench at the back.", why };
  }

  // --- The dynamos and the board. ---
  dynamos(w, hand) {
    const { machines, ctl } = w, turns = w.engine.ratio > 0.5;
    for (const m of machines) {
      if (m.burnt) continue;
      const { n } = m, forward = m.neutral > m.rocker;
      if (m.oil < (hand === "oil" ? 0.9 : 0.25)) return this.oil(hand, "cup" + n, `Oil dynamo No. ${n}`, "Pour it into the cup over the bearing.", "The cups of the dynamo are almost empty.");
      if (turns && ctl["main" + n] && m.spark > 0.12 && abs(m.rocker - m.neutral) > 0.2) return { thing: "brushes" + n, act: slide, to: m.neutral, title: `No. ${n} sparks`, text: `Move the rocker with the brushes ${forward ? "up" : "down"}, until the blue fire is gone.`, why: "The place without sparks moves on as the load grows." };
      if (turns && m.black > 0.45) return { thing: "sand" + n, act: press, title: "A black commutator", text: `Hold the sandpaper to the copper of No. ${n}.`, why: "Sparks have burnt it, and black copper makes more sparks." };
    }
    return null;
  }
  // From here to these volts.
  turn(m, ctl, volts, title, text, why) {
    const wrong = volts - m.volts;
    return { thing: "field" + m.n, act: slide, to: clamp(ctl["field" + m.n] + clamp(wrong * (m.volts < 60 ? 0.01 : 0.0035), -0.15, 0.15)), title, text, why, live: `${round(m.volts)} volts` };
  }
  board(w) {
    const { ctl, machines, volts, mains } = w, on = machines.filter((m) => ctl["main" + m.n]);
    if (w.engine.ratio < 0.9) return null;
    if (!on.length) {
      const m = machines.find((x) => !x.burnt);
      if (!m) return { thing: null, act: wait, title: "Both armatures are burnt out", text: "There is no light until new ones come from New York." };
      if (abs(m.volts - VOLTS) < 3) return { thing: "main" + m.n, act: press, title: `Put No. ${m.n} on the bars`, text: "Close its main switch, the larger one with two blades.", why: "The two bars of copper across the board are alive from now on.", live: `${round(m.volts)} volts` };
      return this.turn(m, ctl, VOLTS, m.volts < VOLTS ? "Wake up the dynamo" : "Too many volts", `${m.volts < VOLTS ? `Pull the lever of regulator No. ${m.n} up` : `Turn regulator No. ${m.n} back`}, until the indicator in the middle shows 110 volts.`, "It feeds its own magnets. With less wire in their way they pull harder, and it makes more.");
    }
    const [most, least] = on.length > 1 && on[1].amps > on[0].amps ? [on[1], on[0]] : [on[0], on[1] ?? on[0]], v = volts - VOLTS;
    this.up = abs(v) > (this.up ? 1.5 : 4);
    if (this.up && v > 0) return this.turn(most, ctl, VOLTS, "The lamps are too bright", `Turn regulator No. ${most.n} back, to 110 volts.`, "They look splendid, and burn out in a few minutes.");
    const next = feeders.find(({ id }) => !ctl[id] && !w.off[id] && mains.wires[id].lamps);
    if (on.length < 2 && mains.amps + (next ? mains.wires[next.id].lamps * LAMP : 0) > RATED && !machines.some((m) => m.burnt)) {
      const m = machines.find((x) => x !== on[0]);
      if (abs(m.volts - volts) < 2.5) return { thing: "main" + m.n, act: press, title: `Now No. ${m.n} on the bars`, text: "The volts are alike. Close its main switch.", why: "With unlike volts one of them would drive the other as a motor, and melt the lead in its safety catch.", live: `${round(m.volts)} volts, and ${round(volts)} on the bars` };
      return { ...this.turn(m, ctl, volts, `Wake up No. ${m.n}`, `Bring it to the same volts as the bars, with regulator No. ${m.n}.`, `One dynamo gives ${RATED} amperes at the most, and the next wire wants more than that.`), live: `${round(m.volts)} volts, and ${round(volts)} on the bars` };
    }
    if (this.up) return this.turn(least, ctl, VOLTS, "The lamps burn red", `Pull regulator No. ${least.n} up, to 110 volts.`, "Every wire that comes on makes the volts sink.");
    const apart = most.amps - least.amps;
    this.even = on.length > 1 && apart > (this.even ? 25 : 70);
    // Less on the one or more on the other, whichever the volts can bear.
    if (this.even) { const m = v > 0 ? most : least; return { ...this.turn(m, ctl, m.volts + (v > 0 ? -5 : 5), "Share the load", `No. ${most.n} carries more than its half. Turn regulator No. ${m.n} a little ${v > 0 ? "back" : "up"}.`, "The needles of the two ampere meters should stand alike."), live: machines.map((x) => `${round(max(0, x.amps))} A`).join(" and ") }; }
    if (!ctl.shed && !w.off.shed) return { thing: "shed", act: press, title: "Light in the shed", text: "Close the small switch at the lower right. Eleven lamps burn over your head.", why: "These were the first in Seattle, on the evening of 22 March 1886." };
    if (next) return { thing: next.id, act: press, title: `Light for ${next.short}`, text: "Close the next small switch at the bottom of the board.", why: next.id === "stores" ? "The volts sink a little with every wire. Bring them back afterwards." : undefined, live: `${mains.wires[next.id].lamps} lamps` };
    if (wires.some((id) => mains.wires[id].dead > 0.15) && !(mains.renewing > 0)) return { thing: "renew", act: press, title: "Lamps have burnt out", text: "New ones lie on the shelf by the door. Send the boy round with them." };
    return null;
  }

  // --- Nothing to do. ---
  rest(w) {
    const { boiler: b, engine: e, crew } = w, p = b.pressure / psi;
    if (!crew.fire && e.ratio < 0.5 && p < ENOUGH) return { part: STEAM, thing: "gauge", act: wait, title: "Wait for steam", text: "The gauge has to show sixty pounds.", why: "From cold water that takes an hour or two. Here it takes about three minutes.", live: `${round(p)} pounds` };
    if (w.volts < 40) return { thing: null, act: wait, title: "The crew is at it", text: `${crew.engine && e.ratio < 0.9 ? "The engineer starts the engine." : crew.board ? "The dynamo tender brings up the volts." : "Steam comes up."} It will not take long.` };
    if (!w.all) return { part: LIGHT, thing: "ladder", act: press, title: "The neighborhood is dark", text: "Go up the ladder and look at it. In a minute people light their oil lamps.", why: "The three small switches at the bottom of the board bring the light back." };
    if (w.alone) return { part: LIGHT, thing: "ladder", act: press, title: "All lamps burn", text: "You have lit the neighborhood. Go up the ladder and look at it.", why: "She runs by herself for a while. The guide calls you when the fire wants coal." };
    return { part: LIGHT, thing: "stores", act: press, title: "The station is at work", text: "Every electric lamp in Seattle hangs on this board. Open one of the small switches at the bottom, and its wire goes dark.", why: "Or let the crew go home, and start all of it yourself from a cold boiler." };
  }
  above(w) {
    const dark = feeders.find(({ id }) => !w.ctl[id]), below = this.wanted(w.all ? w : without(w));
    if (below && below.act !== "wait") return { part: this.part(w), thing: "hatch", act: press, title: "They want you below", text: `${below.title}. Go down the ladder.` };
    if (w.volts < 40) return { part: this.part(w), thing: "hatch", act: press, title: "There is no current", text: "Go down the ladder, and see to it." };
    return { part: LIGHT, thing: "tube", act: press, title: w.all ? "Turn it off, and on again" : "Light it again", text: w.all ? "Call down through the speaking tube, and the whole neighborhood goes dark. Each of the three wires at the rail goes by itself, too." : "Call down through the speaking tube, and every lamp comes on.", why: !w.all ? "After half a minute people light their oil lamps. They are the small yellow lights." : dark ? undefined : "The long house at the corner is the Commercial House, and Commercial Street goes up beside it." };
  }
}
