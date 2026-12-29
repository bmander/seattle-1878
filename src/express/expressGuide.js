import { psi } from "../engines/engines.js";
import { STREETS } from "./expressPlan.js";
import { cups } from "./expressWorks.js";
import { mph, pounds, yards } from "./expressWords.js";
// What somebody at one's elbow would say on the engine, from a cold boiler to Smith Cove and home again. It
// looks at her as she is and names one thing to do. So it does not matter what has been done already,
// in which order, or by whom. No drawing: machinery/guide.js shows it.
const { abs, max, min, round, sign, sqrt } = Math;
export const parts = ["Look her over", "Light the fire", "Oil round", "Raise steam", "Make her ready", "Pull out", "On the road", "Home again"];
const [LOOK, FIRE, OIL, STEAM, READY, PULL, ROAD, HOME] = parts.keys();
const CRUISE = 11, SLOWEST = 1.6; // metres a second
const EASE = 0.36; // metres a second squared, as the guide would brake her
const CURVE = 0.72; // of the speed that throws her off the rails
const BED = 0.4, KEEP = 0.3, FULL = 0.55; // of a full fire: to raise steam, when it wants coal, and how much then
const LOW = 0.36, HIGH = 0.62; // of the glass
const press = "press";
const STOP = 5; // metres that she is on the safe side

// The speed that suits the road from here on, in metres a second: for the curves ahead, and for the next stop.
export function pace(d) {
  const way = d.leg === "back" ? -1 : 1, left = max(0, d.togo - STOP);
  let best = min(CRUISE, sqrt(2 * EASE * left));
  for (let far = 0; far < 190; far += 6) {
    const k = abs(d.line.curve(d.s - d.spec.length / 2 + way * far));
    if (k > 0.004) best = min(best, sqrt((CURVE ** 2 * d.spec.tip) / k + 2 * EASE * max(0, far - 8)));
  }
  return max(best, left > 2 ? SLOWEST : 0);
}
export class Guide {
  constructor() { this.reset(); }
  reset() {
    this.stoke = this.oiling = this.slow = this.feeding = this.stopping = false;
  }
  // A step is { part, thing, title, text, why, act }, and perhaps live, a reading that changes all the
  // time, and to, the value for a slide, which only the tests read. act is what the hand does: "press", "hold", "slide", or
  // "wait" while there is nothing to do. glass: the glass with the hours is of use now.
  next(d, hand = null) {
    if (d.wrecked) return null;
    if (d.raising) return this.cold(d, hand);
    if (d.moving) return this.road(d, hand);
    this.slow = this.stopping = false;
    return this.stand(d, hand);
  }

  // --- From a cold boiler to steam. ---
  cold(d, hand) {
    if (!d.tried) return { part: LOOK, thing: "tryCocks", act: press, title: "Is there water in her?", text: "Open the three small taps beside the fire door. Water has to come at the lowest one.", why: "Nobody lights a fire before that. A firebox with no water over it is burned in minutes." };
    return (d.fireman ? null : this.lay(d, hand)) ?? this.oil(d, hand) ?? this.wait(d);
  }
  lay(d, hand) {
    const { fire, ctl } = d, part = FIRE;
    if (d.water < 0.15) return { part, thing: "glass", act: "wait", title: "The boiler is dry", text: "She needs water from the hydrant before any fire. Begin the day anew, in the book." };
    if (!fire.lit) {
      if (!ctl.damper) return { part, thing: "damper", act: press, title: "Open the damper", text: "Pull the ring to the left of the fire door.", why: "It lets air in under the grate. Without a draught the smoke comes out at the door." };
      if (!fire.wood) return hand === "wood" ? { part, thing: "door", act: press, title: "Lay the fire", text: "In at the fire door with it." } : { part, thing: "wood", act: press, title: "Fetch some kindling", text: "Split fir lies at the back of the cab, by the tender. Take an armful.", why: "Coal does not catch from a match." };
      return hand === "match" ? { part, thing: "door", act: press, title: "Light it", text: "Hold the match to the wood." } : { part, thing: "match", act: press, title: "Take a match", text: "They are in the tin on the shelf below the fire door." };
    }
    return this.fire(d, hand, part, BED);
  }
  // Coal until there is so much of it, and the door shut behind it. Or null.
  fire(d, hand, part, full, least = KEEP) {
    const { fire, ctl } = d, live = `Fire ${round(min(1, fire.fuel) * 100)}%`;
    this.stoke = fire.fuel < (this.stoke ? full - 0.02 : least);
    if (this.stoke || hand === "coal") {
      const cold = d.raising, title = cold ? "Coal on the wood" : "The fire is low";
      return hand === "coal" ? { part, thing: "door", act: press, title, text: "In at the fire door with it.", live }
        : { part, thing: "coal", act: press, title, text: cold ? "Take a shovelful from the tender. Four make a bed that lasts." : "Take a shovelful from the tender. Two or three will do.", why: cold ? "" : "A little often is better than a heap.", live };
    }
    if (ctl.door) return { part, thing: "door", act: press, title: "Shut the fire door", text: "The fire has what it wants.", why: "Cold air goes in over the fire while it is open, and kills the draught." };
    return null;
  }
  oil(d, hand, part = OIL) {
    this.oiling = d.oil.some((x) => x < (this.oiling ? 0.9 : 0.15));
    if (!this.oiling) return null;
    const i = d.oil.findIndex((x) => x < 0.9), live = `${d.oil.filter((x) => x >= 0.9).length} of ${cups.length} are full`;
    if (hand !== "oil") return { part, thing: "oil", act: press, title: "Fetch the oil can", text: "It keeps warm on the shelf below the fire door.", why: "While the water warms there is time to go round her. She has four cups to fill, and they are dry." };
    return { part, thing: `cup${i}`, act: press, title: `Oil ${cups[i]}`, live,
      text: [`Climb down on the right side and go forward. The cup sits on the upper guide, behind the cylinder.`, "This one rides on the rod itself, by the big red wheel.", "Now round the pilot to her other side.", "The last one, behind the left cylinder."][i],
      why: i ? "" : "Iron that runs dry on iron gets hot, and then it seizes." };
  }
  wait(d) {
    const p = d.pressure, step = { part: STEAM, thing: "gauge", act: "wait", title: "Wait for steam", live: p < psi ? `The water has ${round(d.boiler.t * 1.8 + 32)} °F` : pounds(p) };
    return d.stays ? { ...step, text: "The gauge has to show a hundred pounds." }
      : { ...step, glass: true, text: "It takes about three hours. Drag the glass with the hours to the left, and they go by. Hold Shift for a finer hand.", why: "The watchman minds the fire. Or take the time: then it wants coal now and then, and the guide calls you." };
  }

  // Fire and water, for as long as nobody else sees to them.
  keep(d, hand, part, going) {
    if (d.fireman) return null;
    const { ctl } = d, on = ctl.feeds.findIndex((x) => x), low = d.water < (going ? LOW - 0.06 : LOW);
    if (low && on < 0) return { part, thing: "feed0", act: press, title: "She wants water", text: "Open the right injector, the brass wheel beside the Johnson bar.", why: "It blows water from the tender into the boiler.", live: `Glass ${round(min(1, d.water) * 100)}%` };
    if (d.water > HIGH && on >= 0) return { part, thing: `feed${on}`, act: press, title: "Water enough", text: "Shut the injector.", why: "Cold water costs steam.", live: `Glass ${round(min(1, d.water) * 100)}%` };
    if (!d.fire.lit) return this.lay(d, hand);
    return this.fire(d, hand, part, FULL) ?? (!ctl.damper ? { part, thing: "damper", act: press, title: "Open the damper", text: "The fire has to draw, or the steam falls." } : null);
  }

  // --- At a stand, with steam. ---
  stand(d, hand) {
    const { ctl, air } = d, back = d.leg === "back", home = back ? HOME : READY, pull = back ? HOME : PULL;
    if (d.leg === "done") {
      if (ctl.throttle > 0.02) return { part: HOME, thing: "throttle", act: "slide", to: 0, title: "Shut the throttle", text: "All the way." };
      if (!ctl.hand) return { part: HOME, thing: "hand", act: press, title: "Tie her down", text: "Wind the hand brake tight, to the left of the fire door.", why: "Air leaks away. A chain does not." };
      return { part: HOME, thing: "book", act: "wait", title: "That was the run", text: "She is home, and her day is done. The book has a page to send her out once more, or to begin with a cold boiler." };
    }
    const short = abs(d.togo) > 25 && d.travelled > 200; // she stopped somewhere on the way
    if (ctl.throttle > 0.02 && d.air.shoes > 0.1) return { part: pull, thing: "throttle", act: "slide", to: 0, title: "Shut the throttle", text: "First the brakes have to come off." };
    const kept = this.keep(d, hand, home, false);
    if (kept) return kept;
    if (d.oil.some((x) => x < 0.12)) { const oil = this.oil(d, hand, back ? HOME : OIL); if (oil) return oil; }
    if (!d.fireman && ctl.blower && d.pressure > 120 * psi) return { part: home, thing: "blower", act: press, title: "Shut the blower", text: "The red wheel over the fire door. The fire has drawn enough.", why: "It takes steam that she needs for the road." };
    if (d.pressure < 85 * psi) return !ctl.blower && !d.fireman ? { part: home, thing: "blower", act: press, title: "Open the blower", text: "The red wheel over the fire door.", why: "It draws the fire while she stands." } : { part: home, thing: "gauge", act: "wait", title: "Let the steam come up", text: "She wants a hundred pounds for the train.", live: pounds(d.pressure) };
    if (!ctl.pump) return { part: home, thing: "pump", act: press, title: "Start the air pump", text: "Open the small wheel to the right of the blower. You hear it knock on her left side.", why: "The brakes of the whole train work by air, and there is none in the pipe yet." };
    if (d.condensate > 0.15 && !ctl.cocks) return { part: home, thing: "cocks", act: press, title: "Open the cylinder cocks", text: "The lever low down on the right, beside the backhead.", why: "Steam has turned to water in there. Water does not give way, and a piston that runs against it knocks the cylinder head out." };
    const want = back ? -1 : 1;
    if (ctl.reverse * want < 0.85) return { part: home, thing: "reverse", act: "slide", to: want, title: back ? "Johnson bar all the way back" : "Johnson bar all the way forward", text: "The long lever on the right. Pull it over with the mouse, or click it notch by notch.", why: back ? "There is no table here to turn her, so she pushes her train home. A brakeman stands on the last platform and watches the road." : "It sets the valves for going ahead. All the way over, they let the most steam in." };
    if (ctl.hand && !d.charged && air.shoes < 0.3) return { part: home, thing: "air", act: "wait", title: "Let the air come up", text: "It fills the reservoir, the pipe and every car. It wants seventy pounds in the pipe.", live: `${pounds(air.pipe)} in the pipe` };
    if (ctl.hand) {
      if (air.shoes < 0.3) return { part: home, thing: "valve", act: "slide", to: 0.5, title: "Put the air on", text: "The brass handle on the right of the backhead. Two notches.", why: "That tries the brakes before anybody trusts them, and it holds her while you take the hand brake off." };
      return { part: home, thing: "hand", act: press, title: "Take the hand brake off", text: "The hand wheel on the left side of the cab." };
    }
    if (!ctl.bell) return { part: pull, thing: "bell", act: press, title: "Ring the bell", text: "The rope with the leather grip, on the left under the roof.", why: "The rails lie in the middle of a street." };
    if (d.clock - d.warned > 45) return { part: pull, thing: "whistle", act: "hold", title: "Whistle off", text: "The cord on the right under the roof. Hold it for a second or two.", why: "Two blasts, and everybody aboard knows that she goes." };
    if (ctl.valve > 0.03) return { part: pull, thing: "valve", act: "slide", to: 0, title: "Let the brakes off", text: "Put the brass handle back. The air goes into the pipe again, and the shoes come off all along the train." };
    if (air.shoes > 0.1 || !d.charged) return { part: pull, thing: "air", act: "wait", title: "Wait for the brakes", text: "It takes a moment, until the last car has let go.", live: `${pounds(air.pipe)} in the pipe` };
    if (ctl.throttle < 0.2) return { part: pull, thing: "throttle", act: "slide", to: 0.25, title: short ? "On again, gently" : "Open the throttle, gently", text: "The long bar across the backhead. One notch, no more.", why: "Too much at once, and the drivers slip." };
    return { part: pull, thing: "throttle", act: "wait", title: "She takes up the slack", text: "Give the steam a moment to fill the cylinders. She has a hundred and thirty tons to move.", live: pounds(d.chest) + " at the cylinders" };
  }

  // --- On the way. ---
  road(d, hand) {
    const { ctl, air } = d, back = d.leg === "back", part = d.leg === "out" ? (d.travelled < 60 ? PULL : ROAD) : HOME;
    const way = back ? -1 : 1, v = abs(d.v), want = pace(d), stop = d.togo < 260, place = back ? "the depot" : "Smith Cove";
    const live = `${mph(v)} · ${d.leg === "done" ? "home" : `${yards(max(0, d.togo))} to ${place}`}`;
    if (d.leg === "done" || d.v * way < -0.3) {
      if (ctl.throttle > 0.02) return { part, thing: "throttle", act: "slide", to: 0, title: "Shut the throttle", text: "She goes the wrong way.", live };
      return { part, thing: "valve", act: ctl.valve > 0.4 ? "wait" : "slide", to: 0.75, title: "Stop her", text: "Put the air on, and hold it until she stands.", live };
    }
    if (d.water < 0.18 && !d.fireman) { const wet = this.keep(d, hand, part, true); if (wet) return { ...wet, live }; }
    // The last yards. Then the air stays on until she stands.
    this.stopping = d.togo < STOP + 1 || this.stopping && v > 0.05;
    this.slow = v > want + (this.slow ? 0.1 : 0.9) || this.stopping;
    if (this.slow) {
      if (ctl.throttle > 0.02) return { part, thing: "throttle", act: "slide", to: 0, title: "Shut off steam", text: stop ? `${back ? "The depot" : "Smith Cove"} is near. Push the throttle all the way in.` : "There is a sharp bend ahead. Push the throttle all the way in.", why: stop ? "She carries her way for a long time." : "Above twenty miles an hour she leaves the rails there.", live };
      const much = this.stopping || v > want + 2.4 ? 0.75 : 0.5;
      if (ctl.valve < much - 0.13) return { part, thing: "valve", act: "slide", to: much, title: "Put the air on", text: `The brass handle on the right. ${much > 0.6 ? "Three" : "Two"} notches.`, why: "It brakes the whole train. Every use takes some of the air, so put it on once and well.", live };
      return { part, thing: "valve", act: "wait", title: this.stopping ? "Hold it until she stands" : "Let it hold", text: this.stopping ? "And she stands where the people wait." : "The brakes take a moment to bite.", live };
    }
    if (ctl.valve > 0.03) return { part, thing: "valve", act: "slide", to: 0, title: "Let the brakes off", text: "She is slow enough. Put the handle back.", live };
    const dry = d.condensate < 0.06 && d.cylinders > 105;
    if (dry && ctl.cocks) return { part, thing: "cocks", act: press, title: "Shut the cocks", text: "They blow dry. Now all the steam goes to the pistons.", live };
    const street = this.street(d, way);
    if (street && d.clock - d.warned > 20) return { part, thing: "whistle", act: "hold", title: "Whistle for the crossing", text: "Pull the cord. Two long, two short.", why: "Wagons go down to the wharves here.", live };
    // Room to spare: now there is time for the fire and the boiler.
    const calm = d.togo > 330 && v > 3;
    if (calm) { const kept = this.keep(d, hand, part, true); if (kept) return { live, ...kept }; }
    if (hand === "coal") return { part, thing: "door", act: press, title: "Coal on the fire", text: "In at the fire door with it.", live };
    if (ctl.door && !d.fireman) return { part, thing: "door", act: press, title: "Shut the fire door", text: "Or cold air kills the draught.", live };
    if (v > 6.5 && abs(ctl.reverse) > 0.6 && calm) return { part, thing: "reverse", act: "slide", to: 0.5 * way, title: "Notch her up", text: `Bring the Johnson bar halfway back to the middle.`, why: "The faster she runs, the sooner the steam is cut off, and the rest of the stroke it works by itself. That saves water and coal.", live };
    if (d.leg === "out" && d.travelled > 500 && ctl.bell) return { part, thing: "bell", act: press, title: "The bell can rest", text: "The street is behind you, and she runs out along the shore.", live };
    if (d.slipping) return { part, thing: ctl.sand ? "throttle" : "sand", act: ctl.sand ? "slide" : press, to: 0.25, title: "She slips", text: ctl.sand ? "Ease the throttle until the wheels take hold." : "Give her sand. The small lever before the right window.", live };
    if (ctl.sand) return { part, thing: "sand", act: press, title: "Shut the sand", text: "The wheels hold again.", live };
    if (ctl.cocks && v < 5) return { part, thing: "cocks", act: "wait", title: "Let her blow", text: "Water and steam come out at the cylinders. Shut the cocks once they blow dry.", live };
    if (v > want + 0.5 && ctl.throttle > 0.3) return { part, thing: "throttle", act: "slide", to: 0.25, title: "Ease the throttle", text: "She runs fast enough.", live };
    if (v > 3 && (!stop || v < 4) && v < want - 1.6 && ctl.throttle < 0.45) return { part, thing: "throttle", act: "slide", to: 0.5, title: "More steam", text: "Half open will do.", live };
    if (!stop && v < want - 3 && v > 5 && ctl.throttle < 0.7) return { part, thing: "throttle", act: "slide", to: 0.75, title: "Let her go", text: "The road is clear. Three quarters.", live };
    return { part, thing: null, act: "wait", title: stop ? "Let her roll" : back ? "Homeward" : "She runs", text: stop ? `${back ? "The depot" : "The stop at Smith Cove"} comes up. She slows by herself, and you put the air on for the last of it.` : back ? "The brakeman watches the road behind. Keep an eye on the glass and the fire." : "Look out ahead, and keep an eye on the glass and the fire.", why: !d.fireman && !stop ? "Too much at once? Take the fireman’s cap off its hook at the back, and somebody minds the fire." : "", live };
  }
  // A crossing within a hundred and fifty yards ahead.
  street(d, way) {
    const [x, y] = d.line.at(d.s);
    return STREETS.some(([a, b]) => { const far = Math.hypot(a - x, b - y), up = sign(b - y) === way; return up && far < 140 && far > 25; });
  }
}
