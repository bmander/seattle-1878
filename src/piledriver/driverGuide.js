import { psi } from "../mill/millEngine.js";
import { foot } from "../mill/millPlan.js";
import { hammer, stakes } from "./driverPlan.js";
import { REACH } from "./driverWorks.js";
import { inches } from "./driverWords.js";
import { LINES, lines } from "./mooring.js";
// What somebody at one's elbow would say on the pile driver, from a cold boiler to a driven pile and
// on to the next. It looks at the works as they are and names one thing to do. So it does not matter
// what has been done already, in which order, or by whom. No drawing: machinery/guide.js shows it.
const { abs, hypot, min, round } = Math;
export const parts = ["Raise steam", "Start the engine", "Take on piles", "Find the stake", "Pitch the pile", "Drive it", "On to the next"];
const STEAM = 0, START = 1, PILES = 2, PITCH = 4, DRIVE = 5, NEXT = 6;
export const STAKE = 3;
const LIFT = 3.2; // metres from the head of the pile to where one lets go
const MOST = 2; // piles that are taken on at a time: one for this stake and one for the next
const WORKING = 0.6; // of the throttle, for the hammer and the winch
const COAST = 2; // seconds that go by until a hand has done what it is told, while she goes on
const SNUB = 1.4; // seconds more of her way, that she takes to stop when she is made fast
const AHEAD = 4; // metres of her way that the levers are set for

const feet = (m) => { const n = round(abs(m) / foot); return n < 1 ? "less than a foot" : n === 1 ? "one foot" : `${n} feet`; };
export class Guide {
  constructor() { this.reset(); }
  reset() {
    this.fill = this.stoke = this.oiling = this.down = false;
  }
  // A step is { part, thing, title, text, why, act }, and perhaps live, a reading that changes all the
  // time, to, the value for a slide, which only the tests read, high, metres over the deck where the hammer is let go, and frame,
  // the middle of where the scow has to lie. act is what the hand does: "press", "hold", "slide", or "wait" while there is nothing to do.
  next(d, hand = null) {
    if (d.wrecked) return null;
    if (!d.driving) this.down = false;
    const { crew, boiler } = d, main = this.work(d, hand) ?? this.idle(d), goes = d.steam && d.runs;
    // The hammer comes first while it is on its way, unless the boiler is in danger.
    const busy = !crew.engine && (d.ctl.friction || this.down || !d.hung && d.hammer.z > d.seat + 0.2) || !crew.lines && (d.ctl.pitch || d.load > 0 || !d.ctl.fast && d.steam);
    const danger = boiler.water < 0.16 && boiler.fire.lit;
    const raising = !crew.fire && (!busy || danger) && this.fire(d, hand);
    if (raising) return { ...raising, part: goes ? main.part : STEAM };
    const engine = !crew.engine && !busy && this.engine(d, hand);
    if (engine) return { ...engine, part: goes ? main.part : START };
    if (!busy && (!d.steam || boiler.raising)) return { part: STEAM, ...this.wait(d) };
    return main;
  }

  // Two hours, unless one lets them go by.
  wait(d) {
    const { pressure: p, t } = d.boiler, live = p < psi ? `The water has ${round(t * 1.8 + 32)} °F` : `${round(p / psi)} pounds`;
    const step = { thing: "gauge", act: "wait", title: "Wait for steam", live };
    // glass: the glass with the hours is of use now.
    return d.stays ? { ...step, text: "The gauge has to show sixty pounds." }
      : { ...step, glass: true, text: "It takes about two hours. Drag the glass with the hours to the left, and they go by. Hold Shift for a finer hand.", why: "The hands mind the fire. Or take the time: then it wants coal now and then, and the guide calls you." };
  }
  // Whatever comes next, a man of the crew has it.
  idle({ pile: q, crew }) {
    const part = !q ? PILES : q.passed || q.split ? NEXT : q.stands ? DRIVE : PITCH;
    return { part, thing: null, act: "wait", title: "Nothing for you just now", text: `The ${crew.engine && (part === DRIVE || part === NEXT) ? "engineer" : "foreman"} has it in hand. Turn his tag at the shelter, or touch what he works, and it is yours.` };
  }

  // --- The boiler. ---
  fire(d, hand) {
    const { boiler, ctl } = d, { fire, water, pressure: p, lifts } = boiler, press = "press";
    if (p < 60) {
      this.fill = water < (this.fill ? 0.5 : 0.3);
      if (this.fill) return { thing: "wheel", act: "hold", title: "Fill the boiler", text: "Hold the wheel of the feed pump, and it turns. Go on until the glass is half full.", why: "The tubes have to stand under water before there is any fire.", live: `Glass ${round(water * 100)}%` };
    } else {
      this.fill = false;
      if (water < 0.35 && !ctl.feed) return { thing: "feed", act: press, title: "The water is low", text: "Open the steam to the feed pump. It goes by itself now.", why: "Tubes that stand dry melt the plug." };
      if (water > 0.72 && ctl.feed) return { thing: "feed", act: press, title: "Water enough", text: "Shut the steam to the feed pump.", why: "Cold water costs steam." };
    }
    if (!fire.lit) {
      if (!ctl.damper) return { thing: "damper", act: press, title: "Open the damper", text: "Pull the ring under the stack.", why: "Without a draught the smoke comes out at the door." };
      if (!fire.wood) return hand === "wood" ? { thing: "door", act: press, title: "Lay the fire", text: "Put the wood in at the fire door." } : { thing: "wood", act: press, title: "Fetch some wood", text: "Split wood lies by the rail. Take an armful.", why: "Coal does not catch from a match." };
      return hand === "match" ? { thing: "door", act: press, title: "Light it", text: "Hold the match to the wood." } : { thing: "match", act: press, title: "Take a match", text: "They are in the tin on the side of the boiler." };
    }
    this.stoke = fire.fuel < (boiler.raising ? (this.stoke ? 0.55 : 0.3) : this.stoke ? 0.6 : 0.32);
    if (this.stoke || hand === "coal") {
      const cold = boiler.raising && fire.wood > 0.05, title = cold ? "Coal on the wood" : "The fire is low";
      return hand === "coal" ? { thing: "door", act: press, title, text: "In at the fire door with it.", live: `Fire ${round(min(1, fire.fuel) * 100)}%` }
        : { thing: "coal", act: press, title, text: cold ? "Take a shovelful from the bin. Three or four make a bed." : "Take a shovelful from the bin. Two or three will do.", why: "A little often is better than a heap.", live: `Fire ${round(min(1, fire.fuel) * 100)}%` };
    }
    if (ctl.door) return { thing: "door", act: press, title: "Shut the fire door", text: "The fire has what it wants.", why: "Cold air goes in over the fire while it is open, and kills the draught." };
    if (ctl.damper && boiler.popped) return { thing: "damper", act: press, title: "The valve is blowing", text: "Shut the damper for a while.", why: "Good steam goes off into the air." };
    if (!ctl.damper && p < lifts * 0.82) return { thing: "damper", act: press, title: "Open the damper", text: "The fire has to draw again, or the steam falls." };
    return null;
  }

  // --- The engine. ---
  engine(d, hand) {
    const { engine, ctl } = d, wet = engine.wet > 0.05, press = "press";
    this.oiling = engine.oil < (this.oiling ? 0.9 : 0.15);
    if (this.oiling) {
      const dry = engine.cups.findIndex((x) => x < 0.9);
      return hand === "oil" ? { thing: `cup${dry}`, act: press, title: "Oil the engine", text: ["The first cup is on the cylinder.", "The next is on the slide of the crosshead.", "The last is over the shaft of the drum, forward by the levers."][dry], live: `${dry} of 3 are full` }
        : { thing: "oil", act: press, title: "Fetch the oil can", text: "It is on the shelf in the shelter, astern.", why: "The engine has three brass cups, and they are dry." };
    }
    if (wet && !ctl.cocks) return { thing: "cocks", act: press, title: "Open the drain cocks", text: "The small lever low down beside the cylinder.", why: "Steam has turned to water in there. Water does not give way, and a piston that runs against it takes the cylinder head off." };
    if (!d.steam) return this.wait(d);
    if (!ctl.main) return { thing: "main", act: press, title: "Open the stop valve", text: "The hand wheel on the pipe, on the starboard side.", why: "It lets the steam from the boiler to the engine." };
    if (wet && ctl.throttle < 0.15) return { thing: "throttle", act: "slide", to: 0.25, title: "Start the engine, gently", text: "Open the throttle a quarter. One click does it, or pull the lever.", why: "It warms up and blows out its water first." };
    if (wet) return { thing: "cocks", act: "wait", title: "Let it blow", text: "Water and steam come out at the cocks. Wait until they blow dry.", live: `${round((1 - engine.wet) * 100)}% dry` };
    if (ctl.cocks) return { thing: "cocks", act: press, title: "Shut the drain cocks", text: "They blow dry. Now all the steam goes to the pistons." };
    return null;
  }
  // Steam to the winch and the drum, or null if there is enough.
  power(d, part, what) {
    if (d.crew.engine || d.ctl.throttle >= WORKING) return null;
    return { part, thing: "throttle", act: "slide", to: 0.75, title: "Give the engine steam", text: `Open the throttle three quarters. Every click is a quarter.`, why: what };
  }

  // --- The piles and the hammer. ---
  work(d, hand) {
    const { ctl, crew, pile: q, hammer: h } = d;
    if (q && !q.passed && !q.split) return this.drive(d, hand);
    // The hammer goes back up, before anything else moves.
    if (!h.held) {
      if (crew.engine) return null;
      const part = q ? NEXT : PILES, will = q?.passed ? "That pile will do. " : q ? "The head has split, and that pile is lost. " : "";
      if (!ctl.dogs) return { part, thing: "dogs", act: "press", title: q?.passed ? "The pile is driven" : "Set the dogs", text: will + "Pull the cord, and the dogs stand ready to catch the hammer." };
      return this.power(d, part, "For the hammer.") ?? (h.z < hammer.dogs + (ctl.friction ? 0.12 : -0.05)
        ? { part, thing: "friction", act: "hold", high: hammer.dogs + 0.15, title: "Hang up the hammer", text: "Hold the friction lever until the hammer is past the dogs.", why: "Nothing moves while a ton of iron hangs on a line.", live: `${feet(hammer.dogs - h.z)} to go` }
        : { part, thing: "friction", act: "wait", high: hammer.dogs + 0.15, title: "Let go", text: "It is past the dogs. They catch it as it comes back." });
    }
    if (crew.lines) return null;
    const way = d.course(MOST, 1), part = q ? NEXT : way?.at === "stake" ? STAKE : PILES;
    if (!way) return { part: NEXT, thing: null, act: "wait", title: "The job is done", text: `All ${stakes.length} piles stand. The account book has the rest.` };
    if (d.load > 0) return { part: PILES, thing: "take", act: "wait", title: "A pile is on the hook", text: "The winch hauls it out of the boom and hangs it alongside. Lie still meanwhile." };
    const { pace } = d.moor, frame = way.berth;
    if (ctl.fast) {
      if (d.moor.pace > 0.12 && !d.pile && !(way.at === "boom" && d.atBoom)) return { part, thing: null, act: "wait", title: "Let her come to rest", text: "The lines take up her way.", frame };
      if (way.at === "boom" && d.atBoom && way.wants) {
        if (pace > 0.12) return { part: PILES, thing: "take", act: "wait", title: "Let her come to rest", text: "The lines take up her way." };
        return this.power(d, PILES, "The winch hoists the pile.") ?? { part: PILES, thing: "take", act: "press", title: d.slung ? "Take a second one" : "Take a pile", text: "They float to starboard. Hook the nearest, and the winch does the rest.", why: d.slung ? "It is for the next stake, and saves you the way." : "Fifty feet of fir. Four can hang alongside.", live: `${d.slung} alongside` };
      }
      if (d.slung && !d.banded && !q) return hand === "ring" ? { part: PILES, thing: "butt", act: "press", title: "Put the ring on", text: "The thick end of the pile hangs beside the bow. The ring goes over it." }
        : { part: PILES, thing: "ring", act: "press", title: "Fetch a ring", text: "Iron rings lie at the starboard bow.", why: "Without one the hammer splits the head. It goes on easily now, and not at all once the pile stands." };
      if (d.onStake && d.slung && !q) return this.power(d, PITCH, "The winch hoists the pile.") ?? { part: PITCH, thing: "pitch", act: "hold", title: "Hoist the pile", text: "Hold the end of the pile line at the winch head, until the pile stands upright in the leads.", why: "Three turns round the spool, and the engine does the pulling." };
      // Made fast near by, she is still on her way there.
      if (way.at === "stake" && d.bound && !q) return { part, thing: null, act: "wait", title: "Let her come to rest", text: "The hands take in the slack, and she comes over the stake.", frame };
      return this.power(d, part, "The engine drives the reels.") ?? { part, thing: "fast", act: "press", title: q ? "Cast off from the pile" : "Cast off", text: "Take the turns off the bitts at the bow, and she hangs on her four reels.", why: way.at === "boom" ? "The piles lie in a boom on the starboard side, inshore." : "The next stake has the red flag.", frame };
    }
    return this.haul(d, way, part, pace, frame);
  }
  // Four lines and four levers, one at a time. A line that is in the way of where she has to go is let
  // run, and one that gets shorter on that way is heaved in.
  haul(d, way, part, pace, frame) {
    const boomed = way.at === "boom", { ctl, moor, x, y, vx, vy } = d, [a, b] = boomed ? [way.to[0], way.to[1] + 0.5] : way.to, [e, n] = d.miss, goal = boomed ? "the boom" : "the stake", live = `${feet(way.off)} to ${goal}`;
    const v = hypot(vx, vy), near = boomed ? 1 : REACH - 0.15, then = (t) => (boomed ? [abs(a - x - t * vx) / 4, abs(b - y - t * vy) / 1.2] : [e - t * vx, n - t * vy]);
    if ((!boomed || d.atBoom) && v < 0.6 && hypot(...then(0.6)) < near && hypot(...then(COAST)) < near) return { part, thing: "fast", act: "press", frame, title: "Make fast", text: `${boomed ? "She lies at the boom." : "The leads are close to the stake."} Put the lines round the bitts. That stops all four reels.`, why: boomed ? "" : "The two hands on the lines bring her in over it by the last two yards." };
    const power = this.power(d, part, "It drives the reels. Without it one heaves by a crank, and that is slow.");
    if (power) return power;
    const last = way.to[0] === way.berth[0] && way.to[1] === way.berth[1], T = COAST + SNUB, left = [a - x - T * vx, b - y - T * vy], far = hypot(...left), k = min(1, AHEAD / (far || 1));
    const to = { x: x + k * left[0], y: y + k * left[1], a: 0 }, most = min(far, AHEAD), over = last && far < 0.5 && v > 0.1;
    const should = {}, more = {};
    for (const id of LINES) {
      more[id] = moor.leads(id, to) - moor.lines[id].long;
      const now = ctl[id];
      should[id] = over ? min(0, now) : more[id] < -(now > 0 ? 0.03 : 0.1) * most ? 1 : more[id] > (now < 0 ? -0.06 : 0.02) * most ? -1 : now < 0 ? -1 : 0;
    }
    // What pulls the wrong way is stopped first, then the lines are let run, and then they are heaved in.
    const wrong = LINES.filter((id) => Math.sign(ctl[id]) !== should[id]), worth = (id) => (ctl[id] > 0 ? 200 : should[id] < 0 ? 100 : 0) + abs(more[id]);
    const [id] = wrong.sort((p, q) => worth(q) - worth(p));
    // She goes the wrong way, and it would take several levers to turn her. So one begins afresh.
    if (v > 0.12 && wrong.length > 1 && LINES.some((q) => ctl[q]) && left[0] * vx + left[1] * vy < 0) return { part, thing: "fast", act: "press", frame, title: "Stop her", text: "Put the lines round the bitts. All four reels stop at once, and then you set them for the next bit of the way.", why: "She still runs the other way, and she is heavy.", live };
    if (!id) return { part, thing: null, act: "wait", frame, title: over ? "Let her come up" : "She is on her way", text: over ? "She is heavy, and carries her way. The lines take it up." : "All four levers are right. Watch the lines: a taut one pulls, and a slack one hangs in the water.", live };
    const { name } = lines[id], does = should[id], back = !last && !boomed && part === NEXT;
    const [title, text] = does > 0 ? [`Heave in the ${name}`, "Push its lever forward, or click it. The reel takes the line in, and that corner goes toward its buoy."]
      : does < 0 ? [`Let the ${name} run`, "Pull its lever back, or click it with Shift. The line runs out as she goes."] : [`Hold the ${name}`, "Put its lever in the middle, or click it. The reel stops."];
    return { part, thing: id, act: "slide", to: does, frame, title, text, live, why: does < 0 ? "A line that holds will not let her go." : back ? "The leads have to come clear of the last pile first, astern." : boomed ? "She has to lie in the gold frame, beside the boom." : "She has to lie in the gold frame. Then the leads stand over the red flag." };
  }
  drive(d, hand) {
    const { ctl, crew, pile: q, hammer: h } = d;
    if (!q.stands) {
      if (crew.lines) return null;
      return this.power(d, PITCH, "The winch hoists the pile.") ?? { part: PITCH, thing: "pitch", act: "hold", title: "Hoist the pile", text: "Hold on until it stands upright in the leads.", why: "Three turns round the spool, and the engine does the pulling.", live: `${round(q.up * 100)}% up` };
    }
    if (!q.settled) return { part: PITCH, thing: null, act: "wait", title: "Let it sink", text: "The pile goes down to the bed of the bay, and on into the mud by its own weight." };
    if (!q.ring && !crew.lines && !q.blows) {
      if (!d.clear) return crew.engine ? null : { part: DRIVE, thing: "friction", act: "hold", title: "Lift the hammer off it", text: "Hold the friction lever until there is room for the ring." };
      return hand === "ring" ? { part: PITCH, thing: "ladder", act: "press", title: "Send it aloft", text: "Give the ring to the hands at the rungs of the leads." } : { part: PITCH, thing: "ring", act: "press", title: "It has no ring", text: "Fetch one from the starboard bow.", why: "Without it the hammer splits the head." };
    }
    if (crew.engine) return null;
    if (ctl.dogs) return { part: DRIVE, thing: "dogs", act: "press", title: h.held ? "Drop the hammer on it" : "Draw the dogs", text: "Pull the cord, and the dogs let the hammer go.", why: h.held ? "Mind your fingers. It is a ton of iron." : "Set as they are, they would catch it on its way down." };
    const power = this.power(d, DRIVE, "For the hammer.");
    if (power) return power;
    const high = min(d.seat + LIFT, hammer.top - 0.45), up = h.z - d.seat, live = up > 0.3 ? `${feet(up)} over the pile` : q.blows ? `Blow ${q.blows}: ${inches(q.set)} in down, ${feet(q.d)} in the ground` : null, part = DRIVE, thing = "friction";
    const over = q.blows > 11 && q.blows < 16 ? "Had enough of it? Turn the tag of the engineer at the shelter, and he goes on for three dollars a day." : q.good ? "It hardly moves. One more like that, and it will do." : q.blows > 2 ? "It will do when two blows in a row hardly move it." : "The engine never stops. The lever only takes hold of the drum.";
    // From where one lets go until it rests on the pile. A blow makes it jump a little.
    this.down = ctl.friction ? h.z >= high : h.z > d.seat + (this.down ? 0.12 : 0.6);
    if (!this.down)
      return { part, thing, act: "hold", high, title: "Lift the hammer", text: "Hold the friction lever until the hammer is at the gold mark on the leads, ten feet over the pile.", why: over, live };
    return { part, thing, act: "wait", high, title: "Let go", text: "And down it comes.", why: over, live };
  }
}
