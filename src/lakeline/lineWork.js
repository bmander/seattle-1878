import * as T from "three";
import { inventory, money } from "../inventory.js";
import { guideCard, guideEdge, guideMarks, guideOutline, guiding } from "../machinery/guide.js";
import { grasp, REACH } from "../machinery/grasp.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { clearWreck, crew, elsewhere, wreckNote } from "../machinery/post.js";
import { dragged } from "../lens.js";
import { clamp } from "../maths.js";
import { cabControls, coldly } from "../engines/cabControls.js";
import { engines } from "../engines/engines.js";
import { CLOSED, dayOf, decimal, when } from "../time.js";
import { Engineman } from "./engineman.js";
import { Account, rates } from "./lineAccount.js";
import { accountBook, lineBook, people } from "./lineBook.js";
import { Guide, parts } from "./lineGuide.js";
import { lineModel } from "./lineModel.js";
import { refusals, thingsOf, trades } from "./lineThings.js";
// The lake railway as a business. The visitor owns it: raises steam, drives, fills the cars at Lake Union, and
// lets them down to the bunker on the bay, or hires people for any of it. The engine and her cab are those of
// src/engines/driving.js, and the yards those of src/engines/yard.js. Here is what a hand on the ground can do,
// the guide through a whole round, and the account. The work begins when one climbs aboard, or puts a hand to
// anything at either end, and rests while nobody is near.
const { abs, atan2, cos, hypot, max, min, round, sin } = Math;
const STORE = "sea1878.lake.v1";
export const DAY = decimal(engines.find((e) => e.key === "bode").day); // when a link begins, a clear day in the last autumn of the line
const MORNING = 8, DAYLIGHT = [6, 17]; // o'clock: when one comes to a cold boiler, unless it is day already
const WARM = 30 * 60000; // milliseconds for which a page that has been closed keeps the steam
const NEAR = 150, LOST = 20; // metres from the yards or the train within which the work goes on, and the seconds that one may be farther off
const REST = 75; // seconds without anything done after which the clock for the wages stands
const EYE = 1.67;
const PARTING = 14; // seconds that the last word stays when the line closes over one's work
// Who loses what one touches in the cab, if he is hired.
const HIS = ["throttle", "reverse", "brake", "cocks", "sand"];

export function lineWorking({ viewer, terrain, pose, canvas, reducedMotion, api }, railway) {
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { /* It begins anew. */ }
  const { town } = railway, train = town.find("bode"), { yard, loco, works, spec } = train, { landing, hoist } = yard, { carTons } = landing;
  let account = new Account(kept.account), man = null;
  const crewed = { engineer: false, landing: false, hoist: false };
  for (const who in crewed) crewed[who] = kept.crew?.[who] === true;
  landing.recall(kept.landing);
  if (kept.boiler && abs(Date.now() - kept.boiler.at) < WARM) warm(kept.boiler);
  const model = lineModel(yard, works, train.cars[0].material), things = thingsOf(yard), levers = cabControls(spec), guide = new Guide(yard, loco);
  viewer.scene.add(model.group);
  const marks = guideMarks(viewer.scene), outline = guideOutline(viewer.scene), edge = guideEdge();
  let on = false, card = null, step = null, spaced = null, clock = 0, tick = 0, asked = 0, idle = 0, lost = 0, saved = 0, pages = "";
  let wood = loco.bunker, spilt = landing.lost;
  let seen = when.at, sped = -9, late = 0; // the hours that go by while steam comes up

  // --- What stays from one visit to the next. ---
  function warm({ t, water, fuel, glow, lit, firingUp }) {
    if (![t, water, fuel, glow].every(Number.isFinite)) return;
    Object.assign(loco.boiler, { t: clamp(t, 5, 180), water: clamp(water, 0.6 * spec.boiler, 1.2 * spec.boiler) });
    loco.fire = { fuel: clamp(fuel, 0, 1), green: 0, glow: clamp(glow, 0, 1), lit: lit ? 1 : 0 };
    loco.firingUp = !!firingUp;
  }
  function keep() {
    const { boiler: { t, water }, fire: { fuel, glow, lit }, firingUp } = loco;
    const now = JSON.stringify({ account: account.kept, crew: crewed, landing: landing.kept, boiler: { at: Date.now(), t, water, fuel, glow, lit, firingUp } });
    if (pages === (pages = now)) return;
    try { localStorage.setItem(STORE, now); } catch { /* It holds until the page closes. */ }
  }

  // --- Where one is. ---
  const cab = () => railway.aboard === train;
  const eye = new T.Vector3(), eyes = () => eye.set(pose.x, pose.z + EYE, -pose.y);
  const middles = [40, 1850].map((u) => yard.tracks[0].at(u).slice());
  const runs = () => town.here() && !train.gone, ends = (far) => middles.some(([x, y]) => hypot(pose.x - x, pose.y - y) < far);
  const shut = () => train.gone && when.now >= CLOSED; // and not only that she has not come yet
  const near = () => runs() && (cab() || train.far < NEAR || ends(NEAR));
  const afoot = () => on && !cab() && !railway.aboard && !pose.photo;
  // What a crew has now. The fireman is the one of the engine.
  const crewNow = () => ({ ...crewed, fireman: loco.fireman });

  function begin() {
    if (on) return;
    on = true;
    idle = lost = 0;
    wood = loco.bunker;
    spilt = landing.lost;
    guide.reset();
    staff();
    deal();
    api.changed();
  }
  function end() {
    if (!on) return;
    letGo();
    on = false;
    timed();
    staff();
    if (!cab() && !loco.wrecked) loco.secure(true);
    card?.close();
    card = null;
    unmark();
    hush();
    keep();
    api.changed();
  }
  // Those who are hired are at work, or go to rest with the visitor.
  function staff() {
    yard.crew.landing = on && crewed.landing;
    yard.crew.hoist = on && crewed.hoist;
    man ??= new Engineman(yard, loco);
    train.man = on && crewed.engineer ? man : null;
  }
  // In the cab the book is that of the engine.
  const paperwork = guideCard({ parts, tools: [["Book", "U", () => (cab() ? railway.book() : open(lineBook))], ["Account", "P", () => paper()]], go: () => go() });
  function deal() {
    const now = on ? paperwork : null;
    if (now === card) return;
    card?.close();
    card = now;
    card?.open();
  }

  // --- The books. ---
  function open(what) {
    api.still();
    letGo();
    openBook(what, api.invalidate);
  }
  const paper = () => open(accountBook({ account, crew: crewNow() }, (what) => (what === "again" ? again() : (hire(what), paper()))));
  function again() {
    closeManual();
    account = new Account();
    loco.mend();
    yard.reset(loco);
    loco.chill();
    if (hoist.broken) hoist.broken = null;
    clearWreck();
    for (const who in crewed) crewed[who] = false;
    guide.reset();
    staff();
    wood = loco.bunker;
    spilt = landing.lost;
    town.bounds(train);
    town.put(train, clock, 1);
    keep();
    tell("A new day. She stands cold on Pike Street, at the foot of Denny Hill.", 6);
    if (!cab()) lead("whole");
    api.changed();
  }
  function hire(who) {
    begin();
    idle = 0;
    if (who === "fireman") { loco.fireman = !loco.fireman; return tell(loco.fireman ? `The fireman takes the shovel and the feed, for ${money(rates.day.fireman)} a day.` : "The fire and the water are yours now."); }
    crewed[who] = !crewed[who];
    staff();
    if (who === "engineer" && !crewed.engineer) loco.secure(true);
    tell(crewed[who] ? `${people[who].name} hired, for ${money(rates.day[who])} a day.` : `${trades[who].name[0].toUpperCase() + trades[who].name.slice(1)}: that is you now.`, 5);
    keep();
  }
  // Whoever touches a thing has the trade that it belongs to, and its man is not paid any more.
  function relieve(who) {
    idle = 0;
    begin();
    if (!crewed[who]) return;
    crewed[who] = false;
    staff();
    const { name, crew } = trades[who];
    tell(`You have ${name} now, and save the wages of the ${crew}. The account has a button to call him back. (P)`, 6);
  }

  // --- Hands on the things. ---
  const strike = (name, loud = 0.8, late = 0) => railway.strike(train, name, loud, late);
  const pinned = (id) => id.startsWith("pin");
  const find = (id) => { const q = things.find((t) => t.id === id); return q && (!pinned(id) || model.link(id)) ? q : null; };
  const reading = ({ id, kind, states, range }) => {
    const { ctl } = kind === "slide" || id === "bell" ? hoist : landing;
    if (id.startsWith("chute")) return states[ctl.chutes[+id[5]] ? 1 : 0];
    if (range) return `${round(ctl[id] * 100)}%`;
    if (pinned(id)) return model.link(id)?.link ? "in" : "out";
    if (id === "hook") return hoist.rope ? "fast to the cars" : "loose";
    return "";
  };
  const swung = (answer, yes) => { if (answer === true) { yes?.(); return true; } tell(refusals[answer] ?? refusals.unknown); return false; };
  function use(q, press = true) {
    const { id, kind, trade } = q;
    api.invalidate();
    if (kind === "hold") { if (press) relieve(trade); landing.ctl[id] = +press; return true; }
    if (!press) return true;
    if (trade) relieve(trade); else { idle = 0; begin(); }
    if (kind === "slide") return true;
    if (id.startsWith("chute")) { landing.ctl.chutes[+id[5]] ^= 1; strike("door", 0.6); return true; }
    if (id === "boom") return swung(landing.swing(), () => strike("link", 0.4));
    if (id === "trip") return swung(landing.tip(), () => { strike("scoop", 1); strike("tip", 1, 0.4); });
    if (id === "hook") return swung(hoist.hook(), () => strike("link", 0.8));
    if (id === "bell") { model.ring(); strike("bell", 1); return swung(hoist.bell()); }
    if (pinned(id)) {
      const { link, act } = model.link(id);
      if (!act()) return swung("unknown");
      strike("link", 0.7);
      tell(link ? "The pin is out. The cars are parted, with their brakes tied down." : "The pin is in. They go together now.");
      return true;
    }
    if (q.sw) return swung(yard.throw(q.sw) ?? true, () => tell(`Thrown for the ${yard.to(q.sw)}.`, 2.5));
    if (q.table) return swung(yard.turn(q.table) ?? true, () => tell("You lean on the pole, and the table swings."));
    return false;
  }
  function pull(q, more, back) {
    const { ctl } = hoist, was = ctl[q.id], [a, b] = q.range;
    idle = 0;
    ctl[q.id] = more === null ? clamp((round(was / q.notch) + (back ? -1 : was > b - 0.01 ? -b / q.notch : 1)) * q.notch, a, b) : clamp(was + more * (b - a), a, b);
    if (more === null || round(ctl[q.id] * 8) !== round(was * 8)) strike("latch", 0.4);
    api.invalidate();
  }
  function letGo() {
    if (spaced) use(spaced, false);
    spaced = null;
    grips.let();
    landing.ctl.crank = 0;
  }
  const grips = grasp({
    viewer, canvas, find, use, pull, invalidate: api.invalidate,
    model: () => (runs() && !railway.aboard && !pose.photo && !hoist.broken && near() ? model : null),
    look: (dx, dy) => api.rotate(...dragged(pose, dx, dy, canvas.clientHeight)),
    tell: (q, close) => [reading(q), close ? q.does + (q.kind === "slide" ? " Pull it up or down, or click for the next notch, and with Shift for the last." : "") : "Come closer."],
  });
  const close = (q) => { const at = model.nearest(q.id, eyes(), 1); return !!at && at.distanceTo(eye) < (q.reach ?? REACH); };
  function space(e, down) {
    if (!down) {
      if (!spaced) return false;
      use(spaced, false);
      spaced = null;
      return true;
    }
    if (elsewhere(e, pose) || e.target.closest?.("button, input")) return false;
    const shown = wanted(), q = grips.at ?? (shown && close(shown) ? shown : null);
    if (!q) return false;
    e.preventDefault();
    if (e.repeat || spaced || grips.holding) return true;
    use(q, true);
    if (q.kind === "slide") {
      // Toward what the guide wants of it.
      const to = step?.thing === q.id ? step.to : undefined;
      if (Number.isFinite(to)) { hoist.ctl[q.id] = clamp(to, 0, 1); strike("latch", 0.4); } else pull(q, null);
    }
    if (q.kind === "hold") spaced = q;
    return true;
  }
  const key = (e, down) => {
    if (!afoot()) return false;
    if (e.key === " ") return space(e, down);
    return down && !e.repeat && !elsewhere(e, pose) && !!card?.key(e.key.toLowerCase());
  };

  // --- The hours. The glass with them stays for whoever is aboard, and while steam comes up there is a use for it. ---
  let passes = false;
  function timed() {
    const now = on && cab();
    if (!now && !passes) return;
    passes = now;
    const glass = document.getElementById("timeline").classList, steams = now && loco.firingUp;
    // It does not go from under a finger.
    if (glass.contains("held")) sped = clock;
    document.querySelector("main").classList.toggle("hastening", steams || now && clock - sped < 2);
    glass.toggle("wanted", steams && !!step?.glass && !hidden());
  }
  // What somebody sends by with it the boiler has as well. All else stays as it is, and backward it does as
  // well. Tells whether there was any.
  function catchUp(dt) {
    const more = (when.at - seen) * 86400 - dt;
    seen = when.at;
    if (abs(more) > 1) sped = clock;
    if (more < 1 || !cab()) return false;
    const { stays } = loco;
    if (!stays) { loco.pass(min(more, 86400)); late = 0; }
    else if (coldly[stays] && loco.firingUp && (late += more) > 600) { late = 0; tell(coldly[stays], 5); }
    return true;
  }

  // --- The guide. ---
  // The pin that it means is the one of the pool that lies there, if one is near enough.
  const pinAt = ([x, y]) => things.find((q) => { const link = pinned(q.id) && model.link(q.id); return link && hypot(link.at[0] - x, link.at[1] - y) < 0.5; }) ?? null;
  const meant = (thing) => (!thing ? null : thing === "pin" ? step?.at && pinAt(step.at) : find(thing));
  const wanted = () => (guiding.on && !cab() ? meant(step?.thing) : null);
  // Where one stands for what comes next, and what one looks at there. The way up is beside the cab.
  // whole: a few steps before her, where one sees all of her and can still climb up.
  // On the side of a place on the track on which there is ground to stand on: out(l, h) from it.
  const beside = ([x, y, z], a, wide) => {
    const out = (l, h) => new T.Vector3(x - l * sin(a), z + h, -(y + l * cos(a)));
    return { out, side: [-wide, wide].find((l) => { const p = out(l, 0), g = terrain().height(p.x, -p.z); return Number.isFinite(g) && abs(g - z) < 1; }) ?? -wide };
  };
  const boarding = (whole = false) => {
    const s = whole ? loco.s + 2.6 : loco.s - spec.length + train.model.cab?.step || loco.s - spec.length / 2, { out, side } = beside(loco.line.at(s), loco.line.heading(s), whole ? 3.4 : 2.7), middle = whole && loco.line.at(loco.s - spec.length / 2);
    return { at: out(side, 0), look: middle ? new T.Vector3(middle[0], middle[2] + 1.5, -middle[1]) : out(side * 0.4, 1.5) };
  };
  function goal(thing = step?.thing) {
    if (thing === "engine") return { name: spec.name, ...boarding() };
    const q = meant(thing);
    if (thing === "pin" && step?.at) {
      const { out, side } = beside(step.at, loco.line.heading(loco.rear), 1.7);
      return { name: "Coupling pin", at: out(side, 0), look: out(0, 0.7) };
    }
    if (!q) return null;
    const look = model.nearest(q.id, eyes(), 0.6);
    return look && { name: q.name, at: q.stand ? model.at(q.stand) : look.clone(), look, view: q.view && model.at(q.view, q.view[2]) };
  }
  // Puts one down where the thing is to be had, facing it.
  function lead(thing = step?.thing) {
    const g = thing === "whole" ? boarding(true) : goal(thing);
    if (!g) return;
    // Whoever minds the brake sees the cars that hang on it.
    const look = g.view ?? g.look;
    letGo();
    api.fly();
    api.stand([g.at.x, -g.at.z], atan2(g.at.z - look.z, look.x - g.at.x));
    if (thing !== "engine" && thing !== "whole") api.rotate(pose.yaw, clamp(atan2(look.y - pose.z - EYE, hypot(look.x - g.at.x, look.z - g.at.z)), -1, 0.9));
    api.changed();
  }
  // From the cab one climbs down for it first.
  function go() {
    if (!cab()) return lead();
    railway.leave(true);
    advise(0);
    lead();
  }
  const hidden = () => !!pose.photo || !!document.querySelector(".hud")?.hidden;
  const downward = (on) => document.getElementById("aboard").classList.toggle("wanted", on);
  function advise(dt) {
    const loud = guiding.on && on && !hidden();
    step = guiding.on ? guide.next({ riding: cab(), manned: !!train.man, hand: cab() ? railway.hand : null, dt }) : null;
    const g = !cab() && goal();
    const down = cab() && step?.thing === "down";
    card?.show(loud ? step : null, down || !!g && hypot(g.at.x - pose.x, g.at.z + pose.y) > 1.3);
    downward(loud && down);
  }
  const unmark = () => { marks.hide(); outline.show([]); edge.show(null); downward(false); };
  function mark() {
    if (!on || !guiding.on || !step || hidden() || loco.wrecked || hoist.broken) return unmark();
    const beat = reducedMotion.matches ? 0 : clock;
    if (cab()) {
      marks.hide();
      const grab = railway.lever(step.thing), skin = grab && (grab.userData.skin ?? (grab.parent?.isMesh ? grab.parent : null));
      outline.show(skin ? [skin] : [], beat);
      return edge.show(grab?.getWorldPosition(new T.Vector3()) ?? null, viewer.camera, grab && levers.find((c) => c.id === step.thing)?.name);
    }
    const g = goal(), q = wanted(), has = q && (grips.holding === q || spaced === q), here = g && hypot(g.at.x - pose.x, g.at.z + pose.y) < 1.3;
    eyes();
    if (g && !here) { const h = terrain().height(g.at.x, -g.at.z); if (Number.isFinite(h)) g.at.y = h; }
    marks.show({ thing: g && !has && (!q || !close(q)) ? g.look.clone().setY(g.look.y + 0.25) : null, floor: g && !here ? g.at : null }, beat, eye);
    const shape = q && model.shape(q.id);
    outline.show(shape && g.look.distanceTo(eye) < 40 ? [shape] : [], beat);
    edge.show(g && !has ? g.look : null, viewer.camera, g?.name);
  }

  // --- What there is to say. ---
  const { say, word, hush } = crew({ clock: () => clock });
  const tell = (text, hold) => (cab() ? railway.say(text, hold) : say(text, hold));
  function paid(cars) {
    const { price, tons, left, pay, owed } = account.deliver(cars * carTons);
    if (pay) inventory.trade({ pay, did: "coal" });
    keep();
    tell(`${tons.toFixed(1)} tons in the bunker, for ${money(price)}. ${pay ? `${money(pay)} go into your purse.` : left > 0 ? `${money(left)} go to what you owed.` : `They have cost ${money(-left)} more than that, and you owe ${money(account.owed)}.`}${owed && pay ? " What you owed is paid." : ""}`, 11);
    api.changed();
  }
  const news = {
    lower: (n) => (yard.crew.hoist ? `The hoistman makes the rope fast, and ${n === 1 ? "the car goes" : `${n} cars go`} down to the bunker.` : "The rope is fast. The brake has them now."),
    raise: () => "The bunker has the coal. The drum winds the cars up again.", back: () => "The empty cars are back on the kip.",
    turned: () => "The table is round, and locked.", filled: () => "The cars are full.", scow: () => "Another scow of coal lies at the landing.",
    jolt: (at) => (at === "kip" ? "They came up hard on the kip. Gently, next time." : "They ran hard on the chock. Gently, next time."),
  };
  // Hears of all that happens to the train and in the yards. Tells whether it is dealt with.
  function hear(type, detail) {
    if (!on) return false;
    if (type === "landed") paid(detail);
    if (type === "ruin") ruined(detail);
    if (type === "couple" || type === "pin" || type === "switch") idle = 0;
    if (news[type]) tell(news[type](detail), 6);
    return !!news[type];
  }
  function ruined(why) {
    letGo();
    account.repair(why);
    const mend = () => { hoist.mend(); clearWreck(); idle = 0; api.changed(); };
    wreckNote(why === "rope"
      ? ["The rope has parted", `They ran away with it, and at more than twenty miles an hour it broke. The coal lies about the wharf. A splice and a day’s work of the riggers cost you ${money(rates.rope)}.`]
      : ["Into the chock", `The cars came down on it at a run, and two of them are on their sides. It costs you ${money(rates.cars)} to have them up and mended.`],
    ["Mend it and go on", mend], ["Mend it and see the account", () => { mend(); paper(); }]);
  }
  // Nobody is paid for standing about, nor before there is steam.
  function charge(dt) {
    if (loco.bunker < wood) account.wood(wood - loco.bunker);
    wood = loco.bunker;
    if (landing.lost > spilt) account.lose(landing.lost - spilt);
    spilt = landing.lost;
    const moves = loco.v || loco.held || yard.pours.length || hoist.rope && (hoist.rope.v || hoist.rope.open.length) || yard.tables.some((t) => t.turning) || grips.holding || spaced;
    idle = moves ? 0 : idle + dt;
    if (idle < REST && !loco.firingUp && !loco.wrecked && !hoist.broken) account.pass(dt, crewNow());
  }

  railway.partner = {
    train, hear,
    get guides() { return on && guiding.on; },
    boards() {
      begin();
      seen = when.at;
      dawn();
    },
    touch(id) { idle = 0; if (HIS.includes(id)) relieve("engineer"); },
    key(k) { return !!card?.key(k); },
    // The lever that the guide shows, and how far it should go.
    get wants() { return guiding.on && cab() && step?.thing ? { id: step.thing, to: step.to } : null; },
    repair(what) { begin(); account.repair(what); return `It costs you ${money(rates[what])}.`; },
    // At either end one can begin with whatever comes next there.
    offer() {
      if (shut() && ends(45)) return { far: 3, text: "Ask after the lake railway", act: () => "The line is closed. The last coal came over it on 29 January 1878, and the railroad to King Street takes its place. Go back to a day before that, and the engine stands on Pike Street again." };
      if (on || !near() || !ends(45)) return null;
      return { far: 3, text: "Run the lake railway", act() { begin(); return "The line is yours. The card tells what comes next."; } };
    },
  };

  // Nobody fires a boiler in the dark.
  function dawn() {
    if (loco.firingUp && !loco.fire.lit && (when.hour < DAYLIGHT[0] || when.hour > DAYLIGHT[1])) when.to(dayOf(when.goal) + MORNING / 24);
  }
  if (cab()) begin(), dawn();
  let looked = 0, closed = false, parting = 0;
  // The last coal has come over the lakes, and somebody was still at work.
  function farewell() {
    const { trains, tons, earned } = account;
    end();
    say(`The line is closed. The last coal came over it on 29 January 1878, and the railroad from the mine to King Street takes its place. ${trains ? `You brought ${tons.toFixed(1)} tons to the bunker${earned ? `, and ${money(earned)} went into your purse` : ""}.` : ""}`, PARTING);
    parting = clock + PARTING;
  }
  return {
    key,
    get aboard() { return afoot() && near(); },
    get on() { return on; },
    get model() { return model; },
    get account() { return account; },
    get yard() { return yard; },
    get train() { return train; },
    crew: crewed, hire, begin, end, lead, use, pull,
    guide: { get step() { return step; }, advise, goal },
    release: letGo,
    // Walked away in earnest: the work rests until one comes back.
    leave: () => end(),
    has: (id) => id === "lakeline",
    show(id) {
      if (id !== "lakeline") return;
      if (when.set(DAY) === false) return;
      if (loco.firingUp) when.to(dayOf(when.goal) + MORNING / 24);
      begin();
      lead("whole");
    },
    step(dt, now) {
      const here = runs();
      // The bin and the drum were there longer than the trains.
      if (model.group.visible !== works.group.visible) model.group.visible = works.group.visible;
      clock += dt;
      if (!here) {
        if (on && shut()) farewell(); else end();
        if (parting && clock > parting) { parting = 0; hush(); }
        // What is left of it stands still.
        if (closed !== (closed = train.gone)) { model.close(closed); model.show(clock, 1, null); return true; }
        return false;
      }
      if (closed) { closed = false; model.close(false); }
      if (pose.photo) { if (on) unmark(); return false; }
      if (document.querySelector("dialog[open]")) return false;
      let moved = false;
      if (near() || train.far < 400) {
        eyes();
        if (now >= looked) { looked = now + 500; model.detail(eye); }
        moved = model.show(clock, dt, cab() ? null : eye);
        if (landing.tub.high % 1 || landing.tub.over % 1) moved = true;
      }
      if (!on) return moved;
      deal();
      if (catchUp(dt)) moved = true;
      timed();
      charge(dt);
      lost = near() ? 0 : lost + dt;
      if (lost > LOST && !train.man) { say("The work rests while you are away.", 4); end(); return true; }
      if (!cab()) { grips.step(); if (spaced && !close(spaced)) letGo(); }
      if (now >= tick) {
        tick = now + (viewer.software ? 400 : 90);
        word();
        advise(min(1, max(0, clock - asked)));
        asked = clock;
        if (clock > saved) { saved = clock + 10; keep(); }
        moved ||= !cab() && guiding.on && !!step && !reducedMotion.matches;
      }
      mark();
      return moved;
    },
  };
}
