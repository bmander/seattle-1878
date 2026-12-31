import { MPH, psi, YARD } from "../engines/engines.js";
import { climb, pace, Run } from "./engineman.js";
import { WINDS } from "./hoist.js";
import { TUB } from "./landing.js";
// What somebody at one's elbow would say on the lake railway, from a cold boiler at the foot of Denny
// Hill to the coal in the bunker, and round again. What comes next in the yards the yard itself knows, see aim() there.
// Here it becomes one thing for one hand to do. No drawing: machinery/guide.js shows it.
const { abs, max, min, round, sqrt } = Math;
export const parts = ["Raise steam", "Out to the lake with the empties", "Run round the cars at the lake", "Fill the cars", "Over the hill to Pike Street", "Run round the cars at Pike", "Down to the bunker"];
const STEAM = 0, HOME = 1, LAKE = 2, FILL = 3, HILL = 4, ROUND = 5, ROPE = 6;
const BED = 0.55; // of a full grate, with which the fire is lit and to which it is fed
const DOWN = "The button at the edge or E lets you down, and T takes you right there.";
// The way of a hand on a lever, as it goes on the screen.
const HERE = "toward you (down)", AWAY = "away from you (up)", UP = "forward (up)";
const TROT = 4.5; // metres a second at which the cars go down well
export const yards = (m) => { const n = max(0, round(m / YARD)); return n === 1 ? "one yard" : `${n} yards`; };
const mph = (v) => `${abs(v * MPH).toFixed(abs(v) < 4 ? 1 : 0)} mph`;

const times = (n) => ["once more", "once more", "twice more", "three times more", "four times more"][n] ?? "five times in all";
export class Guide {
  constructor(yard, loco) {
    Object.assign(this, { yard, loco });
    this.reset();
  }
  reset() { this.run = new Run(); this.fast = this.derrick = this.stoking = false; }
  get part() {
    if (this.loco.firingUp) return STEAM;
    const { yard, loco } = this, { ends } = yard, cars = [...loco.behind, ...loco.before], full = cars.some((c) => c.load > 0.5);
    const u = (() => { const p = yard.path.spot(loco.s - loco.spec.length / 2); return p.track ? ends[p.track - 1].inner : p.u; })();
    if (yard.rope || yard.onKip()?.cars.some((c) => c.load)) return ROPE;
    const lakeward = yard.path.spot(loco.s).way < 0;
    if (u > ends[1].inner - 45) return full || yard.cuts.some((c) => c.cars.some((q) => q.load > 0.5)) ? ROUND : HOME;
    if (u < ends[0].inner + 45) return full && !lakeward && yard.aim().act === "drive" ? HILL : cars.length && !lakeward ? FILL : LAKE;
    return full ? HILL : HOME;
  }
  // A step is { part, thing, title, text, why, act }, and perhaps live, a reading that changes all the time,
  // and to, the value for a slide, which the space bar and the tests read. dt: seconds since it was last asked. act is what the
  // hand does: "press", "hold", "slide", "hours", with glass for those that one sends by, or "wait" while there is nothing to do.
  // riding: whether one is in the cab, and hand is what one carries there. There the things are those of cabControls.js,
  // and "down" is the way down. pulls: how often at the whistle cord. On the ground they are those of
  // lineThings.js, "pin" for the coupling that lies at at, and "engine" for the way up.
  next({ riding, manned = false, hand = null, dt = 0 }) {
    const { yard, loco, part } = this;
    if (loco.wrecked || yard.hoist.broken) return null;
    const aim = loco.firingUp ? { id: "steam", act: "steam" } : riding ? this.run.aim(loco, yard.aim(), dt) : yard.aim(), step = (thing, title, text, why = "", act = "press", more) => ({ part, thing, title, text, why, act, aim: aim.id, ...more });
    const wait = (title, text, why, live) => step(null, title, text, why, "wait", { live });
    if (aim.act === "steam") return riding ? this.steam(step, wait, hand) : step("engine", "Climb aboard", "The Geo. C. Bode stands on Pike Street with a cold boiler and six empty cars.", "Nothing moves before there is steam.");
    if (aim.act !== "drive" && loco.v && !manned) { if (riding) return this.stop(step); return wait("She rolls", "Let her come to a stand.", ""); }
    // What is done on the ground.
    const ground = ["fill", "shut"].includes(aim.act) ? this.bin(step, wait) : ["hook", "rope"].includes(aim.act) ? this.rope(step, wait) : null;
    if (ground) {
      if (!riding || ground.act === "wait") return ground;
      return step("down", "Climb down", `Go to the ${aim.act === "hook" || aim.act === "rope" ? "drum beside the track" : "ropes of the chutes, beside the cars"}. ${DOWN}`, "You have not hired anybody for that work, and so it is yours.");
    }
    if (manned) return wait("The engineer has her", aim.text, "Touch his levers, and you have the engine yourself.");
    const feet = this.afoot(aim, step);
    if (feet) return riding ? step("down", "Climb down", `${feet.where} ${DOWN}`, feet.why) : feet;
    // Whoever is beside the engine has to climb up again.
    if (!riding) return aim.act === "wait" ? wait("Wait a little", aim.text) : step("engine", "Climb aboard", aim.text, "The way up is at the cab.");
    if (aim.act === "drive") return this.drive(aim, step, wait, hand);
    if (aim.id === "turning") return wait("The table turns", "Two men walk it round. Keep your hands off the throttle.");
    return aim.text ? wait("Next", aim.text) : null;
  }
  // The pins, the switches and the tables. where is what one hears of it in the cab.
  afoot(aim, step) {
    const { yard } = this;
    if (aim.act === "pin") {
      const at = yard.couplings().find((q) => q.link)?.at;
      return step("pin", "Pull the pin", "It holds the first car to the engine. The brakemen tie the cars down.", aim.id === "pinKip" ? "The rope takes them from here." : aim.id === "ahead" ? "She cannot take them on from this side." : "She has to turn round, and there is no room for the cars on the table.", "press", { at, where: "The pin between the engine and the first car has to come out." });
    }
    if (aim.act === "table") return step(`table-${yard.table().id}`, "Turn the table", "Lean on the pole, and the table goes half round.", "She has to look the way she goes, or the smoke is in your eyes and the water is off the crown.", "press", { where: "The table is turned by hand, at the pole beside it." });
    if (aim.act === "throw") return step(`switch-${aim.sw.id}`, "Throw the switch", `Take hold of the stand of ${aim.sw.name}.`, `It lies for the ${yard.to(aim.sw)} now.`, "press", { where: `Somebody has to throw ${aim.sw.name}.` });
    return null;
  }
  stop(step) {
    const { ctl } = this.loco;
    if (ctl.throttle > 0.02) return step("throttle", "Shut the throttle", `Push it ${AWAY} until it is shut.`, "", "slide", { to: 0 });
    return step("brake", "Bring her to a stand", `Pull the brake lever ${HERE}.`, "", "slide", { to: 1 });
  }

  // --- With a cold boiler. ---
  steam(step, wait, hand) {
    const { loco } = this, { ctl, fire } = loco, live = `${round(loco.pressure / psi)} pounds`, press = (thing, title, text, why) => step(thing, title, text, why, "press", { live });
    const hours = (text) => step(null, "Let the time go by", `${text} Drag the glass with the hours to the left, and they go by. Hold Shift for a finer hand.`, "It takes two hours to raise steam. Eighty pounds are enough to start with.", "hours", { live, glass: true });
    if (loco.fireman) return hours("The fireman lays and lights the fire.");
    if (ctl.damper < 0.5) return press("damper", "Open the damper", "Take hold of the rod with the ring, low down on the left. The fire needs air from below.", "If you would rather not have the fire, hire a fireman in the account book. (P)");
    const stoke = this.stoke(press, hand, 0.25, BED);
    if (stoke) return stoke;
    if (!fire.lit) return hand === "match" ? press("door", "Light the fire", "Hold the match to the wood in the firebox.", "") : press("match", "Take a match", "The tin stands on the shelf under the fire door.", "One is enough for dry fir.");
    if (ctl.door) return press("door", "Shut the fire door", "Cold air over the fire kills the draught.", "");
    return hours("The fire wants wood again before the hour is out.");
  }
  // One armful after another, from when it is low until there is enough.
  stoke(press, hand, low, enough) {
    const { ctl, fire, spec } = this.loco, count = Math.ceil((enough - fire.fuel) / (spec.fuel.charge / spec.fuel.bed));
    this.stoking = fire.fuel < low || this.stoking && fire.fuel < enough;
    if (!this.stoking) return null;
    if (hand === "fuel") return press("door", fire.lit ? "On to the fire with it" : "Lay the fire", "In at the fire door.", "");
    if (!ctl.door) return press("door", "Open the fire door", "Take hold of its handle.", fire.lit ? "The fire is low." : "");
    return press("fuel", fire.lit ? "Fetch more wood" : "Fetch some wood", `It lies behind you, in the box at the back of the cab. Take an armful, ${times(count)}.`, fire.lit ? "What was there has burnt down." : "She burns wood, as nearly every engine here does.");
  }
  // The fire and the water while she works, for whoever has no fireman. In a hurry only what cannot wait,
  // and before the hill with the coal a full fire.
  tend(press, hand, hurry = false, hill = false) {
    const { loco } = this, { ctl, fire, spec, water } = loco, p = loco.pressure / spec.pressure, feed = ctl.feeds.findIndex((f) => f);
    if (loco.fireman) return null;
    if (feed >= 0 && water > (feed ? 0.5 : 0.68)) return press(`feed${feed}`, "Shut the pump", "Turn the wheel of the valve. There is enough water in the glass.", "Too much of it goes over into the cylinders.");
    if (feed < 0 && water < (hurry ? 0.2 : 0.48) && abs(loco.v) > 1) return press("feed0", "Feed the boiler", "Turn the wheel of the right pump.", "The pumps work only while she runs. The water must never leave the glass.");
    if (ctl.damper < 0.5) return press("damper", "Open the damper", "The fire wants air at work.", "");
    // What has just gone on has to catch first.
    if (fire.green > 0.3 && hand !== "fuel") this.stoking = false;
    else {
      const stoke = this.stoke(press, hand, hurry ? 0.14 : hill ? 0.72 : 0.42, hill ? 0.9 : 0.74);
      if (stoke) return stoke;
    }
    if (ctl.door) return press("door", "Shut the fire door", "Cold air over the fire loses steam.", "");
    if (p < (hill ? 0.88 : 0.8) && !ctl.blower && !loco.v) return press("blower", "Open the blower", "The small red wheel. It draws the fire while she stands.", "She wants all her steam for the hill.");
    if (ctl.blower && (abs(loco.v) > 2.5 || p > 0.92)) return press("blower", "Shut the blower", "The small red wheel. She draws by herself now.", "It eats steam.");
    return null;
  }

  // --- In the cab. ---
  // The same levers that the hired engineer moves, one by one.
  drive(aim, step, wait, hand) {
    const { loco } = this, { ctl } = loco, { way } = aim, v = loco.v * way, room = max(0, aim.room), left = aim.room > 1000 ? "" : ` · ${yards(room)} to go`;
    // With coal behind her she wants to come to a hill with all the speed that is safe.
    const loaded = way > 0 && loco.behind.some((c) => c.load > 0.5), rises = [60, 110, 160, 210].some((d) => loco.line.grade(min(loco.s + d, loco.line.length - 1), 12) > 0.03);
    const safe = pace(loco, loaded && rises && aim.most > 8 ? { ...aim, most: 10.5 } : aim), up = climb(loco, way) > 0.03, live = `${round(loco.pressure / psi)} pounds · ${mph(loco.v)}${left}`, inch = room < 7 && aim.most < 4, full = up && !inch ? 1 : inch ? 0.14 : aim.most < 4 ? 0.35 : 0.6;
    const slide = (thing, title, text, why, to) => step(thing, title, text, why, "slide", { live, to });
    const press = (thing, title, text, why, more) => step(thing, title, text, why, "press", { live, ...more });
    // Between two pulls and until they have counted them the cord hangs still.
    const whistle = (pulls, title, text, why) => (loco.toots.length + (loco.tooting > 0) >= pulls ? wait("They have heard you", "The brakemen go to their wheels.", "", live) : press("whistle", title, text, why, { pulls }));
    const off = (why) => whistle(2, "Have the car brakes let off", "Two short pulls at the whistle cord, and the brakemen let go.", why);
    const bar = way > 0 ? UP : HERE, middle = way > 0 ? HERE : UP;
    if (v < -0.1) return ctl.throttle > 0.02 ? slide("throttle", "Shut the throttle", `She goes the wrong way. Push it ${AWAY} until it is shut.`, aim.text, 0) : slide("brake", "Bring her to a stand", `Pull the brake lever ${HERE}.`, aim.text, 1);
    // Too fast, or nearly there. Once slowing down it goes on until she is well below.
    this.fast = v > safe + (this.fast ? -0.1 : 0.35) && v > 0.5;
    if (this.fast || room < 0.3 && v > 0.05) {
      if (ctl.throttle > 0.02) return slide("throttle", "Shut off", `Push the throttle ${AWAY} until it is shut.`, aim.text, 0);
      if (loco.crewed && !loco.brakesTo && v > 1.4 && (v > safe + 0.9 || room < 6 && v > safe + 0.4)) return whistle(1, "Whistle for brakes", "One short pull at the whistle cord, and the brakemen wind them down.", "The engine alone cannot hold the train.");
      return slide("brake", room < 3 ? "Stop here" : "Brake", `Pull the brake lever ${HERE}, and ease it off again.`, aim.text, min(1, max(0.2, v - safe + 0.3)));
    }
    if (loco.v === 0 || abs(v) < 0.08) {
      const tend = loco.v === 0 && ctl.throttle < 0.02 && this.tend(press, hand, false, aim.id === "leave" && room > 40);
      if (tend) return tend;
      if (aim.id === "leave" && room > 40 && ctl.throttle < 0.02 && loco.v === 0 && loco.pressure < (loco.fireman ? 0.86 : 0.92) * loco.spec.pressure) return wait("Let the steam come up", "The blower draws the fire. With a hundred and twenty pounds she is ready for the hill.", "At less she does not get over it with six cars.", live);
      if (ctl.reverse * way < (up ? 0.97 : aim.most < 4 ? 0.6 : 0.8)) return slide("reverse", way > 0 ? "Bar forward" : "Bar back", `Take hold of the Johnson bar, the tall lever on the right, and ${way > 0 ? "push" : "pull"} it ${bar}, right over.`, `It tells the steam which way to push. ${aim.text}`, way);
      if (!ctl.cocks && (loco.condensate > 0.2 || loco.cylinders < 100)) return press("cocks", "Open the cylinder cocks", "The low lever with the brass knob, on the right.", "Steam turns to water in the cold cylinders, and water breaks them.");
      if (loco.crewed && loco.brakesTo) return off("They hold the cars whenever she stands.");
      if (ctl.brake > 0.005) return slide("brake", "Ease off the engine brake", `The lever on the left. Push it ${AWAY} until it is off.`, "", 0);
      if (loco.crewed && loco.brakes > 0.6) return wait("The brakes come off", "The brakemen unwind them. Give them a few seconds.", "", live);
      if (ctl.throttle < full - 0.02) return slide("throttle", "Open the throttle", `Draw it ${HERE}, a little at a time, to ${up ? "full" : full > 0.5 ? "about half" : inch ? "a crack, no more" : "about a third"}.`, aim.text, full);
      if (!ctl.sand) return press("sand", "Give her sand", "The small lever on the wall in front of you.", "It makes the rail rough, and the wheels hold.");
      if (ctl.throttle < 0.97) return slide("throttle", "More steam", `Draw the throttle ${HERE} until she moves.`, "", min(1, ctl.throttle + 0.15));
      return wait("She takes her time", "Let the steam work.", "", live);
    }
    if (!ctl.cocks && loco.condensate > 0.25) return press("cocks", "Open the cocks", "There is water in the cylinders.", "Water does not give way, and the piston breaks the cover.");
    if (ctl.cocks && loco.condensate < 0.06 && loco.cylinders > 105) return press("cocks", "Shut the cocks", "They blow dry steam now.", "It is a waste of wood.");
    if (loco.slipping && !ctl.sand) return press("sand", "Give her sand", "She slips.", "It makes the rail rough, and the wheels hold.");
    if (up && aim.most > 4) {
      if (ctl.reverse * way < 0.97 && v < (loaded ? 7 : 4)) return slide("reverse", "Bar right forward", `${way > 0 ? "Push" : "Pull"} it ${bar}. She needs steam for the whole stroke.`, "The hill has seven feet in a hundred at the worst, and she is a small engine.", way);
      if (!ctl.sand && v < 5) return press("sand", "Sand for the hill", "The small lever on the wall in front of you.", "The rail is wet under the firs. Wheels that slip pull nothing.");
      if (ctl.throttle < 0.95 && v < safe) return slide("throttle", "Full steam", `Draw the throttle ${HERE} until it is wide open.`, "The hill has seven feet in a hundred at the worst, and she is a small engine.", 1);
    } else if (ctl.sand && !up && !loco.slipping && v > 1.5) return press("sand", "Shut the sand", "The same small lever.", "The hill is behind you. Keep the rest for the next.");
    const soon = this.tend(press, hand, true);
    if (soon) return soon;
    if (!up && !(loaded && rises) && ctl.throttle > 0.1 && v > 3.6 && ctl.reverse * way > 0.78) return slide("reverse", "Notch her up", `Bring the bar a little toward the middle, ${middle}.`, "At speed the steam does more when it is cut off early.", way * 0.7);
    if (loco.brakesTo && loco.crewed && v < safe) return off("She pulls against them.");
    if (ctl.brake > 0.05 && v < safe) return slide("brake", "Ease off the engine brake", `Push it ${AWAY} until it is off.`, "", 0);
    if (v > safe - (inch ? 0.25 : 0.1) && ctl.throttle > 0.02 && room < 60) return slide("throttle", "Shut off", `Push the throttle ${AWAY} until it is shut. She rolls the rest.`, aim.text, 0);
    if (v < safe * (loaded && rises ? 0.88 : 0.55) && ctl.throttle < full - 0.05) return slide("throttle", "A little more steam", `Draw the throttle ${HERE}.`, aim.text, full);
    return room > 40 && !(loaded && (up || rises)) && this.tend(press, hand) || wait(aim.most > 4 ? "Let her run" : "Slowly now", aim.text, aim.most > 4 ? "Look out ahead, and pull the bell rope at the streets." : "", live);
  }

  // --- At the bin. ---
  bin(step, wait) {
    const { yard } = this, { landing } = yard, { chutes } = landing.ctl, under = yard.under(), tons = (x) => `${x.toFixed(1)} tons`;
    const lacks = under.reduce((sum, { car }) => sum + (1 - car.load) * landing.carTons, 0), live = `${tons(landing.bin)} in the bin`;
    if (yard.crew.landing) return wait("The gang fills the cars", lacks ? "Stand still. They let the coal down into one after another." : "They shut the last chute.", "You pay them by the day.", live);
    const stray = chutes.findIndex((open, i) => open && !under.some((q) => q.gate === i && q.car.load < 1));
    if (stray >= 0) return step(`chute${stray}`, "Shut the chute", "This car is full. Pull the rope again.", "What falls beside a car is lost, and you pay for it.", "press", { live });
    const next = under.filter(({ car, gate }) => car.load < 1 && !chutes[gate]).sort((a, b) => b.u - a.u)[0];
    // First as much as goes into the cars, and then a few tubs more, since one has the crank in one's hands.
    this.derrick = landing.bin < lacks || this.derrick && landing.bin < lacks + 2;
    if (this.derrick && !yard.pours.length) return this.tub(step, wait);
    if (next) return step(`chute${next.gate}`, "Open the chute", `Pull the rope of the ${["first", "second", "third", "fourth", "fifth", "sixth"][next.gate]} chute, and the coal runs down into the car.`, `${lacks > 3.4 ? "Every car stands under one of its own, and all six can run at once." : "It stops by itself when the car is full."}`, "press", { live });
    if (lacks) return wait("The coal comes down", "It stops by itself when a car is full. Then shut the chute.", "Three and a half tons make a train.", live);
    return null;
  }
  tub(step, wait) {
    const { landing } = this.yard, { tub } = landing, live = `${landing.bin.toFixed(1)} tons in the bin, ${round(landing.scow)} in the scow`, why = "The bin is too low for these cars. The coal comes over the lake in scows.";
    const go = (thing, title, text, because = why, act = "press") => step(thing, title, text, because, act, { live });
    if (tub.over !== tub.to) return wait("The boom swings", tub.to ? "Over to the bin." : "Back to the scow.", "", live);
    if (tub.load) {
      if (tub.high < 1) return go("crank", "Wind up the tub", "Take hold of the crank and hold it until the tub is at the top.", why, "hold");
      if (!tub.over) return go("boom", "Swing the boom", "Push its tail round, and the tub goes over to the bin.");
      return go("trip", "Tip the tub", "Pull the trip line.", `Half a ton falls into the bin. ${TUB < 1 ? "Seven tubs make a train." : ""}`);
    }
    if (tub.over) return go("boom", "Swing it back", "The tub is empty. Push the boom back over the scow.");
    if (tub.high) return go("crank", "Let the tub down", "Hold the crank until the tub is in the scow.", why, "hold");
    return wait("They fill the tub", "The shovellers in the scow hook on a full one.", "They work for the mine, and not for you.", live);
  }

  // --- At the drum. ---
  rope(step, wait) {
    const { yard } = this, { hoist } = yard, { rope, ctl } = hoist;
    if (yard.crew.hoist) return wait("The hoistman has them", yard.aim().text, "You pay him by the day. Whoever sends him home has the brake.");
    if (!rope) return step("hook", "Hook on the rope", "Make the rope fast to the last car.", "From here the cars go down to the wharf by their own weight, and you hold them.");
    const v = rope.v, left = hoist.left, live = `${mph(v)} · ${yards(hoist.loaded ? left : rope.d)} to go`;
    const slide = (thing, title, text, why, to) => step(thing, title, text, why, "slide", { live, to });
    if (rope.open.length) return wait("The coal falls into the bunker", "The hands on the wharf open the doors of one car after another.", "Now it is delivered, and the company pays for it.");
    if (hoist.loaded) {
      if (hoist.still && hoist.there) return ctl.brake < 0.4 ? slide("brake", "Hold them there", "Pull the brake on.", "", 1) : step("bell", "Ring to the wharf", "Pull the cord of the bell.", "The cars stand over the bunker. The hands down there wait for your signal.", "press", { live });
      if (ctl.steam > 0.02) return slide("steam", "Shut the steam", "Push the lever down.", "They go down by themselves.", 0);
      const safe = min(TROT, sqrt(0.5 * left) + 0.3), need = this.holds(safe), close = left < 14;
      if (v > safe + 0.5) return slide("brake", "Hold them back", "Pull the brake on a little.", "At twenty miles an hour the rope parts.", min(1, max(need + 0.12, ctl.brake + 0.06)));
      if (v < safe * 0.5 && ctl.brake > 0.02) return slide("brake", "Ease the brake", "Push the lever down, a little at a time.", "Off the brow the hill pulls hard. Be ready to pull it on again.", v < 0.05 ? max(0, need - 0.1) : max(0, ctl.brake - 0.06));
      return { ...wait(close ? "Let them come in" : "Watch the marks on the rope", close ? "The chock stops them, if they come slowly." : "Keep a hand on the brake.", "", live), thing: "brake" };
    }
    if (rope.d <= 0.01) {
      if (ctl.steam > 0.02) return slide("steam", "Shut the steam", "Push the lever right down.", "", 0);
      if (ctl.brake < 0.4) return slide("brake", "Pull on the brake", "Hold them on the kip.", "", 1);
      return step("hook", "Take off the rope", "Knock the hook off the last car.", "The engine can have them again.");
    }
    if (rope.d < 24) {
      // The kip is level, and with every car that comes up on it the rest wants less steam.
      const safe = max(0.7, min(4, sqrt(0.5 * rope.d))), lift = this.lifts();
      if (-v > safe + 0.25) return ctl.steam > lift + 0.05 ? slide("steam", "Ease the steam", "They are nearly up. Push the lever down little by little.", "They must not run off the kip.", lift) : slide("brake", "Hold them back", "Pull the brake on a little.", "", 0.3);
      if (-v < safe * 0.6 && ctl.brake > 0.03) return slide("brake", "Ease the brake", "Push the lever down.", "", 0);
      if (-v < safe * 0.6 && ctl.steam < lift + 0.03) return slide("steam", "A little steam", "Pull the lever up a little.", "", min(1, lift + 0.06));
      return { ...wait("Up on to the kip", "Slowly now.", "", live), thing: "steam" };
    }
    if (ctl.steam < 0.95) return slide("steam", "Give the drum steam", "Pull the lever right up.", "The empty cars weigh nearly five tons, and at its steepest the hill rises forty feet in a hundred.", 1);
    if (ctl.brake > 0.02) return slide("brake", "Let go the brake", "Push the lever right down.", "The steam holds them now.", 0);
    return { ...wait("The drum winds them up", "Shut the steam when they come up on the kip.", "", live), thing: "steam" };
  }
  // How far the brake has to be on for the cars to go at this speed where they are.
  holds(v) {
    const { hoist } = this.yard, was = hoist.ctl.brake;
    hoist.ctl.brake = 0;
    const { push, resist } = hoist.forces(v);
    hoist.ctl.brake = was;
    return min(1, max(0, (push - resist) / hoist.most) ** (1 / 1.3) || 0);
  }
  // The steam that just holds them.
  lifts() {
    const { hoist } = this.yard, { push } = hoist.forces(0);
    return min(1, max(0, push / WINDS + hoist.ctl.steam));
  }
}
