import * as T from "three";
import { inventory, money } from "../inventory.js";
import { engineSteam } from "../machinery/steam.js";
import { MEETS, THROWN, wielder } from "../machinery/wield.js";
import { partOf } from "../machinery/hands.js";
import { grasp, onScreen, REACH } from "../machinery/grasp.js";
import { guideCard, guideEdge, guideMarks, guideOutline, guiding } from "../machinery/guide.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { clearWreck, crew, elsewhere, keyboard, offers, wreckNote } from "../machinery/post.js";
import { lookRound } from "../machinery/seat.js";
import { dragged } from "../lens.js";
import { clamp, wrap } from "../maths.js";
import { spare } from "../spare.js";
import { sea } from "../tide.js";
import { dayOf, oclock, when } from "../time.js";
import { Account, rates } from "./account.js";
import { SHOVEL, UP } from "./driverEngine.js";
import { accountBook, driverBook } from "./driverBook.js";
import { thing, things, tug } from "./driverControls.js";
import { A, B, S, stroll, way } from "./driverDeck.js";
import { Guide, parts, STAKE } from "./driverGuide.js";
import { driverModel } from "./driverModel.js";
import { ARM, Hauling } from "./hauling.js";
import { afloat, DAY, driven, SEEN, START } from "./driverDates.js";
import { BED, deck, each, EYE, inHull, pile, scow, stakes, stations } from "./driverPlan.js";
import { LINES, lines, local } from "./mooring.js";
import { driverSounds } from "./driverSound.js";
import { driverSteam } from "./driverSteam.js";
import { called, inches, refusals, state, warning, wrecks } from "./driverWords.js";
import { Driver, ROOM } from "./driverWorks.js";
// Working on the pile driver. In the morning it lies at its mooring off the lumber wharf at Seneca
// Street, cold and with nobody aboard, and one is rowed out to it. There is no panel. One walks about
// on the deck and works the things themselves, see machinery/grasp.js, and a guide shows which comes
// next for as long as one wants it, see driverGuide.js. The tags at the shelter call a crew. Without a
// visitor the work rests. Every pile that is accepted is paid for at once, and what is left of the
// price goes into the inventory.
const { abs, atan2, hypot, max, min, round } = Math;
const STORE = "sea1878.piles.v1";
const RIDES = 250; // milliseconds between two pictures of the empty scow, so that the page has time for other work
const ALIVE = 130, NEAR = 5; // metres: seen to ride on the water, and close enough to the edge of the deck to be fetched
const REST = 75; // seconds without anything done after which the clock for the wages stands
const WARM = 30 * 60000; // milliseconds for which a page that has been closed keeps the steam
const MORNING = 7, DAYLIGHT = [6, 18]; // o'clock: when one comes to a cold boiler, unless it is day already
const HALF = DAY / 2;
const ABOARD = [-6.35, -0.55]; // where one steps up from the skiff
const ARRIVED = 0.05; // metres
const STROKE = 190; // pixels by which one draws a line in at a stroke

export function pileDriving({ viewer, terrain, pose, canvas, reducedMotion, sound, api }) {
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { /* It begins anew. */ }
  const whole = (x, most) => (Number.isInteger(x) && x > 0 ? min(x, most) : 0);
  let account = new Account(kept.account), heads = Array.isArray(kept.heads) ? kept.heads.filter(Number.isFinite).slice(0, stakes.length) : [];
  // Cold, and at her mooring, unless somebody has only just left her.
  function fresh({ slung = 0, banded = false, works: was } = {}) {
    const d = new Driver({ done: heads.length, slung: min(slung, stakes.length - heads.length), cold: true });
    d.bed = bedAt;
    d.banded = !!banded && d.slung > 0;
    if (was && abs(Date.now() - was.at) < WARM) d.recall(was);
    return d;
  }
  const bedAt = (x, y) => { const z = terrain().outland?.bed?.(x, y); return Number.isFinite(z) ? z : BED; };
  let works = fresh({ ...kept, slung: whole(kept.slung, ROOM) });
  const voices = driverSounds(sound), steam = engineSteam(viewer.scene), breathe = driverSteam(), guide = new Guide();
  const marks = guideMarks(viewer.scene), outline = guideOutline(viewer.scene), edge = guideEdge();
  let model = null, aboard = false, seat = ABOARD, trail = [], gaze = null, faced = [0, 0];
  let rope = null; // the line that one has hold of
  let hand = null, step = null, spaced = null; // what one carries, what the guide says, and what the space bar holds
  let seen = when.at, late = 0, sped = -Infinity; // the time of the town at the last step, the seconds that went by without any use, and when somebody last moved it
  let clock = 0, tick = 0, drawn = 0, shown = 0, look = 0, idle = 0, pages = "";
  const held = new Set(), calls = offers(() => clock);
  // The shovel and the oil can go with the cursor. This has to be here before the hands are.
  const tools = wielder({ viewer, canvas, material: () => model.metal, near: () => model, still: () => reducedMotion.matches }), TOOLS = ["coal", "oil"], place = (id) => () => model.place(id);
  let threw = false; // whether the next shovelful that is heard is one's own

  function keep() {
    const now = JSON.stringify({ heads, slung: works.slung, banded: works.banded, account: account.kept, works: { at: Date.now(), ...works.kept } });
    if (pages === (pages = now)) return;
    try { localStorage.setItem(STORE, now); } catch { /* It holds until the page closes. */ }
  }
  const available = () => afloat(when.now) && !pose.photo;
  // The piles that stand on the date of the walk. Aboard they are all that one has driven, whatever the day.
  const standing = () => { if (aboard) return heads.length; const n = heads.findIndex((_, i) => driven(i) > when.now + HALF); return n < 0 ? heads.length : n; };
  // The day on which the next pile is driven. Before the work and after it that is a journey, for
  // which somebody can bar the way. Then the answer is false.
  function toDay() {
    const on = heads.length ? driven(min(heads.length, stakes.length - 1)) : START;
    if (abs(when.now - on) < HALF) return true;
    const went = when.set(on, { passes: aboard }) !== false;
    seen = when.at;
    return went;
  }
  const waters = () => { works.water = sea.level; };

  // The glass with the hours stays for whoever is aboard. While steam comes up there is a use for it.
  function timed() {
    const glass = document.getElementById("timeline").classList, steam = aboard && works.boiler.pressure < UP;
    // It does not go from under a finger.
    if (glass.contains("held")) sped = clock;
    document.querySelector("main").classList.toggle("hastening", steam || aboard && clock - sped < 2);
    glass.toggle("wanted", steam && !!step?.glass && !hidden());
  }
  // The hours that somebody sends by with it. The boiler has them as well, and the hands mind the
  // fire. All else on the scow waits. Backward it stays as it is. Tells whether there were any.
  function catchUp(dt) {
    const more = (when.at - seen) * 86400 - dt;
    seen = when.at;
    if (abs(more) > 1) sped = clock;
    if (more < 1) return false;
    const { stays } = works;
    if (!stays) { works.pass(min(more, 86400)); late = 0; }
    else if (stays !== "hasSteam" && works.boiler.raising && (late += more) > 600) { late = 0; say(refusals[stays], 5); }
    return true;
  }

  // --- Going aboard, and ashore again. ---
  function board() {
    if (aboard || !available() || !toDay()) return;
    model ??= driverModel(viewer.scene);
    while (model.grow());
    // Nobody fires a boiler in the dark.
    if (works.boiler.raising && (when.hour < DAYLIGHT[0] || when.hour > DAYLIGHT[1])) when.to(dayOf(when.goal) + MORNING / 24);
    seen = when.at;
    waters();
    api.still();
    aboard = true;
    timed();
    idle = 0;
    api.fly();
    calls.ride(true, { timed: true });
    model.group.visible = true;
    seat = ABOARD;
    trail = [];
    gaze = null;
    look = 0;
    Object.assign(pose, { yaw: 0.12, pitch: -0.12 });
    draw();
    ride(0);
    api.zoom(0.8);
    guide.reset();
    card.open();
    say(works.over ? "Every pile of this job is driven." : works.boiler.raising ? "A cold boiler, and nobody aboard but two hands for the piles." : `Back aboard. ${heads.length} of ${stakes.length} piles stand.`, 9);
    api.changed();
  }
  function leave(quiet = false) {
    if (!aboard) return;
    letGo();
    carry(null);
    tools.drop();
    aboard = false;
    timed();
    works.stow();
    card.close();
    unmark();
    clearWreck();
    calls.ride(false);
    hush();
    calls.wait(2);
    api.zoom(1);
    api.forget("station");
    keep();
    api.changed();
    if (quiet) return;
    api.fly();
    const [x, y] = deck.edge, a = works.y - y, b = works.x - x;
    api.stand([x, y], atan2(a, b));
  }

  // --- On the deck. ---
  // Steps with the same keys as in town, or along a way to a spot that one has pointed out.
  const heading = () => pose.yaw - model.scow.rotation.y;
  function walk(f, r, dt) {
    if (!aboard || works.wrecked) return;
    trail = [];
    gaze = null;
    pace([f, r], heading(), dt);
  }
  function pace(way, a, dt) {
    seat = stroll(seat, way, a, dt);
    // Whoever goes on lets go of what is out of reach then.
    for (const q of [grips.holding, spaced]) if (q && !close(q, 0.5)) { letGo(); break; }
    ride(0);
    api.invalidate();
  }
  function travel(to, at = null) {
    if (works.wrecked) return;
    trail = way(seat, to) ?? [to];
    gaze = at && { id: at, left: 0.7 };
  }
  // To a thing, and one looks at it.
  const lead = (q) => q && travel(q.at, q.id);
  function onward(dt) {
    const [goal] = trail, left = () => hypot(goal[0] - seat[0], goal[1] - seat[1]), far = left();
    if (far < ARRIVED) return void trail.shift();
    const step = min(dt, far / 2);
    pace([1, 0], atan2(goal[1] - seat[1], goal[0] - seat[0]), step);
    // However short the picture lasted, a free way brings one nearer by the whole step.
    if (far - left() < step * 0.2) trail = [];
  }
  // Where a thing is in the town, from where one stands, or null.
  const spotOf = (id, share = 0.6) => model.nearest(id, model.eye(seat, EYE), share);
  const close = (q, more = 0) => { const at = spotOf(q.id, 1); return !!at && at.distanceTo(model.eye(seat, EYE)) < (q.reach ?? REACH) + more; };
  function ride(dt) {
    const e = model.eye(seat, EYE).clone(), yaw = model.scow.rotation.y;
    // Whoever turns the head themselves is not turned any more.
    if (gaze && (abs(wrap(pose.yaw - faced[0])) > 1e-3 || abs(pose.pitch - faced[1]) > 1e-3)) gaze = null;
    pose.yaw += wrap(yaw - look);
    look = yaw;
    if (gaze && dt) {
      const at = spotOf(gaze.id), k = reducedMotion.matches ? 1 : 1 - Math.exp(-7 * dt);
      if (at) {
        pose.yaw += wrap(atan2(e.z - at.z, at.x - e.x) - pose.yaw) * k;
        pose.pitch += (clamp(atan2(at.y - e.y, hypot(at.x - e.x, at.z - e.z)), -1.2, 1.2) - pose.pitch) * k;
      }
      if (!at || !trail.length && (gaze.left -= dt) < 0) gaze = null;
    }
    lookRound({ pose, held, rotate: api.rotate }, dt);
    Object.assign(pose, { x: e.x, y: -e.z, z: e.y - 1.67 });
    faced = [pose.yaw, pose.pitch];
    tools.step(dt, e, pose.yaw, pose.pitch);
    model.carry(hand, e, pose.yaw, pose.pitch, tools.shown);
    haul(dt);
  }
  // The line in one's hands, and how hard one pulls at it.
  function haul(dt) {
    if (!rope) return void model.tugging(null);
    if (dt) works.ctl[tug(rope.id)] = rope.step(dt, works.moor.lines[rope.id].ran);
    model.tugging(rope.id, seat, grips.aim, rope.arm, rope.taut);
  }

  // --- The books. ---
  function open(what) {
    api.still();
    letGo();
    openBook(what, api.invalidate);
  }
  const book = () => open(driverBook), paper = () => open(accountBook({ account, crew: works.crew, done: heads.length, over: works.over }, (what) => what === "again" && again()));
  // The same job once more, when all of it is done. What it has brought stays in the purse.
  function again() {
    const was = { at: Date.now(), ...works.kept };
    closeManual();
    heads = [];
    account = new Account();
    works = fresh({ works: was });
    waters();
    guide.reset();
    keep();
    if (aboard) toDay();
    say("A new job, on the same stakes.", 5);
    api.changed();
  }

  // --- Hands on the things. ---
  const click = (loud = 0.8) => voices.strike([["lever", loud, 0]]);
  // given tells that it went where it belongs, and so the tool does not go back yet.
  function carry(what, given = false) {
    const had = hand;
    hand = what;
    if (!model?.ready) return;
    if (TOOLS.includes(what)) { if (what !== had) tools.take(what, place(what)); } else if (!given) tools.back();
    model.carry(hand, model.eye(seat, EYE), pose.yaw, pose.pitch, tools.shown);
  }
  // Lets go of what somebody holds, or only of what belongs to one trade.
  const drop = (trade) => { if (trade === "lines") works.belay(); for (const q of things) if ((q.kind === "hold" || q.kind === "haul") && (!trade || q.trade === trade)) works.ctl[q.id] = 0; if (!trade || trade === "lines") rope = null; };
  const station = (trade) => stations.find((s) => s.id === trade);
  // Whoever touches a thing has the trade that it belongs to, and its man is not paid any more.
  function touch({ trade, kind }) {
    idle = 0;
    if (!trade || kind === "read" || !works.crew[trade]) return;
    works.crew[trade] = false;
    drop(trade);
    const { name, crew } = station(trade);
    say(`You have ${name} now, and save the wages of the ${crew}. His tag at the shelter calls him back.`, 6);
  }
  const reading = ({ id }) => (id === "clock" ? oclock(when.hour) : state(works, id));
  // What a hand does to a thing. Answers whether anything came of it.
  function use(q, press = true) {
    const { ctl } = works, { id, kind } = q, no = (code) => { say(refusals[code] ?? refusals.unknown); return false; };
    if (works.wrecked && press) return false;
    api.invalidate();
    if (kind === "hold" || kind === "haul") {
      if (press) {
        if ((hand || tools.shown) && id !== "whistle") carry(null);
        touch(q);
        const why = works.bars(id);
        if (why) return no(why);
        if (id === "pitch" && works.engine.turns < 0.3) say(refusals.noSteam);
      }
      ctl[id] = +press;
      if (kind === "haul") { const line = LINES.find((q) => tug(q) === id); rope = press ? new Hauling(line, works.moor.lines[line].ran) : null; }
      return true;
    }
    if (!press) return true;
    touch(q);
    if (kind === "read") { say(`${q.name}: ${reading(q)}.`, 3); return true; }
    if (kind === "carry") { carry(hand === id ? null : id); if (hand === "coal") voices.strike([["shovel", 0.8, MEETS]]); else click(0.5); return true; }
    if (kind === "put") return put(id, no);
    if ((hand || tools.shown) && kind !== "press") carry(null);
    if (kind === "slide") return true;
    if (id === "skiff") return leave(), true;
    if (id === "book") return book(), true;
    if (id === "account") return paper(), true;
    if (id.startsWith("tag-")) return hire(id.slice(4)), true;
    if (["dogs", "take"].includes(id) || LINES.includes(id)) { const answer = works.act(id); return answer === true || no(answer); }
    ctl[id] = ctl[id] ? 0 : 1;
    click();
    return true;
  }
  // What one brings goes in, on or up here.
  function put(id, no) {
    const { ctl } = works, wanted = hand && thing(hand).to.includes(id);
    if (id === "door") {
      if (!wanted) { ctl.door = ctl.door ? 0 : 1; click(); return true; }
      ctl.door = 1;
    } else if (!wanted) return no(id === "ladder" ? "notYou" : id === "butt" ? (works.banded ? "ringOn" : "noRing") : "noCan");
    const answer = works.act(id === "door" ? hand : id === "butt" ? "band" : id === "ladder" ? "ring" : id);
    if (answer !== true) return no(answer);
    const last = works.engine.oil > 0.9;
    threw = hand === "coal";
    if (TOOLS.includes(hand)) tools.give(place(id), last);
    if (hand !== "oil" || last) carry(null, true);
    return true;
  }
  function hire(trade) {
    const { name, crew } = station(trade), on = (works.crew[trade] = !works.crew[trade]);
    drop(trade);
    idle = 0;
    click(0.6);
    say(on ? `The ${crew} comes aboard and takes ${name}, for ${money(rates.day[trade])} a day.` : `The ${crew} goes ashore. ${name[0].toUpperCase() + name.slice(1)}: that is you now.`, 6);
  }
  // A slide goes by a share of its way, or without one by a notch, and from the last notch it is shut. A
  // line comes by as much as the hand is drawn back in the way in which it runs on the screen.
  function pull(q, more) {
    const { ctl } = works, was = ctl[q.id];
    if (works.bars(q.id)) return;
    idle = 0;
    if (q.kind === "haul") {
      if (!rope) return;
      const { at, way } = model.draws(rope.id), [x, y] = onScreen(viewer.camera, canvas, at, way);
      rope.draw(((more[0] * x + more[1] * y) / STROKE) * ARM);
      return void api.invalidate();
    }
    const [a, b] = q.range;
    ctl[q.id] = more === null ? (was > b - 0.01 ? a : (Math.floor(was / q.notch + 1e-6) + 1) * q.notch) : clamp(was + more * (b - a), a, b);
    if (more === null || round(ctl[q.id] * 8) !== round(was * 8)) click(0.5);
    api.invalidate();
  }
  function letGo() {
    held.clear();
    spaced = null;
    grips.let();
    drop();
  }
  // What there is to take hold of just now.
  const find = (id) => (id === "butt" && !works.slung || id === "take" && works.over ? null : thing(id));
  const grips = grasp({
    viewer, canvas, find, use, pull, invalidate: api.invalidate,
    model: () => (aboard && model && !pose.photo && !works.wrecked ? model : null),
    look: (dx, dy) => { api.rotate(...dragged(pose, dx, dy, canvas.clientHeight)); gaze = null; },
    tell(q, near) {
      const now = reading(q) ?? q.states?.[+!!works.ctl[q.id]] ?? "";
      if (!near) return [now, "Click, and you walk there."];
      if (hand === q.id) return ["in your hand", "Click to put it back."];
      if (q.kind === "put" && hand && thing(hand).to.includes(q.id)) return [now, hand === "match" ? "Light the fire." : hand === "oil" ? "Fill it." : hand === "ring" ? "Put the ring on." : "Put it in."];
      return [now, q.does + (q.kind === "hold" && !q.does.startsWith("Hold") ? " Hold it." : q.kind !== "slide" ? "" : " Pull it up or down, or click for the next notch.")];
    },
  });
  // The space bar is a hand as well: on what one looks at, or on what the guide shows if that is in reach.
  function space(e, down) {
    if (!down) {
      if (!spaced) return true;
      use(spaced, false);
      spaced = null;
      return true;
    }
    if (elsewhere(e, pose) || e.target.closest?.("button, input")) return false;
    e.preventDefault();
    const shown = wanted(), q = grips.at ?? (shown && close(shown) ? shown : null);
    if (e.repeat || spaced || grips.holding || !q) return true;
    use(q, true);
    if (q.kind === "slide") pull(q, null);
    if (aboard && (q.kind === "hold" || q.kind === "haul")) spaced = q;
    return true;
  }
  const keys = keyboard({
    pose, held, work() {}, stir: api.invalidate, free: [",", ".", "<", ">", "escape", "f", "0", "e", "i", "h", "m"], find: () => null,
    press: (k) => card.key(k),
  });
  const key = (e, down) => aboard && (e.key === " " ? space(e, down) : keys(e, down));

  // --- The guide. ---
  // The thing that is wanted, if there is one to take hold of or to look at.
  const wanted = () => (guiding.on && step?.thing ? find(step.thing) : null);
  const goal = () => { const q = wanted(); return q && (step.act !== "wait" || q.kind === "read") ? q : null; };
  const away = (q) => q.reach > 4 ? !close(q) : hypot(q.at[0] - seat[0], q.at[1] - seat[1]) > 0.9 || !close(q);
  const card = guideCard({ parts, tools: [["Book", "U", () => book()], ["Account", "P", () => paper()]], go: () => lead(goal()) });
  function advise() {
    step = guiding.on ? guide.next(works, hand) : null;
    const q = goal();
    card.show(hidden() ? null : step, q && away(q));
  }
  const unmark = () => { marks.hide(); outline.show([]); edge.show(null); };
  const hidden = () => !!pose.photo || !!document.querySelector(".hud")?.hidden;
  function mark() {
    if (!guiding.on || !step || hidden() || works.wrecked) return unmark();
    const q = goal(), at = q && spotOf(q.id), has = grips.holding === q || spaced === q, eye = model.eye(seat, EYE).clone(), beat = reducedMotion.matches ? 0 : clock;
    const spot = step.frame, high = step.high ? model.eye([S - 0.45, 0], step.high).clone() : null;
    const middle = spot && new T.Vector3(spot[0], sea.level + 0.4, -spot[1]), stake = step.part === STAKE && works.stake;
    marks.show({
      thing: at && !close(q) ? at.clone().setY(at.y + 0.22) : null,
      floor: q && away(q) ? model.eye(q.at, 0).clone() : null,
      high, turn: model.scow.rotation.y,
      frame: spot && [spot[0], -spot[1], scow.long + 0.5, scow.wide + 0.5, sea.level + 0.1],
      beyond: stake && !works.onStake ? new T.Vector3(stake.x, sea.level + 2.4, -stake.y) : null,
    }, beat, eye);
    const shape = q && model.shape(q.id, seat);
    outline.show(shape ? [shape] : [], beat);
    // With a hand on the lever one wants to see what it moves.
    const view = q && !has ? [at, q.name] : high ? [high, "The gold mark"] : middle ? [middle, "Where she has to lie"] : null;
    edge.show(view?.[0], viewer.camera, view?.[1]);
  }

  // --- What there is to say. ---
  const { say, word, hush } = crew({ clock: () => clock, mute: () => works.wrecked && aboard });
  function hear(fast) {
    for (const [what, detail] of works.take()) {
      if (what === "coal" && threw) voices.strike([["shovel", 0.5, THROWN], ["lever", 0.3, THROWN + 0.1]]);
      else if (!fast || what !== "coal") voices.hear(what, detail);
      if (what === "coal") threw = false;
      if (["blow", "passed", "slung", "stands", "loose", "fast", "turns", "slack"].includes(what)) idle = 0;
      if (["fast", "loose", "turns", "slack"].includes(what) && !works.crew.lines) say({ fast: "All four lines are fast.", loose: "She is cast off, and the other three hold her.", turns: "Fast. It holds.", slack: "The turns are off, and it runs." }[what], 2.4);
      if (what === "coal") account.coal(SHOVEL, detail ? 1 : undefined);
      if (what === "blow" && detail.fall && works.driving) say(called(detail, works.pile), 2.6);
      if (what === "up") say(`Sixty pounds, and it is ${oclock(when.hour)}. She has steam enough to work with.`, 6);
      if (what === "dry" && !works.crew.engine) say("The cocks blow dry. Shut them, and she is ready.", 5);
      if (what === "stands") {
        const { x, y, aim: [a, b] } = works.pile, out = hypot(x - a, y - b);
        say(`It stands on the ground, ${out < 0.12 ? "right on the stake" : `${inches(out)} inches off the stake`}.`, 4);
      }
      if (what === "slung" && !works.crew.lines) say(`${detail} of ${ROOM} hang alongside.`, 3);
      if (what === "slipped") say("The pile has slipped off the hook. Take it on again at the boom, and lie still meanwhile.", 6);
      if (what === "slips" && !works.crew.lines) say(`The ${lines[detail].name} slips round its bitts. That is more than they hold.`, 4);
      if (what === "bump") say("She has touched something. Gently!", 4);
      if (what === "sill") say("The hammer came down on nothing but the frame. Keep it in the dogs until a pile stands under it.", 6);
      if (what === "split") { account.lose(); say(`The head has split${detail.ring ? ". The falls were too high for it" : ", for want of a ring"}. That pile is lost, and it is on your account.`, 9); }
      if (what === "passed") passed(detail);
      if (what === "wreck") mourn(detail);
    }
  }
  function passed(q) {
    // Where its head came to stand, for whoever sees it later.
    heads.push(round((works.bed(q.x, q.y) + pile.long - q.d) * 100) / 100);
    const { left, pay, owed } = account.accept();
    if (pay) inventory.trade({ pay, did: "piles" });
    keep();
    const test = `${q.blows} blows, and the last drove it ${inches(q.set)} of an inch`.replace(" 0 of an inch", " not at all");
    say(`Pile ${heads.length} will do: ${test}. ${pay ? `${money(pay)} go into your purse.` : left > 0 ? `Its ${money(left)} go to what you owed.` : `It has cost ${money(-left)} more than it brought, and you owe ${money(account.owed)}.`}${owed && pay ? " What you owed is paid." : ""}${heads.length % each ? "" : heads.length === stakes.length ? " That was the last one." : " This bent is full, and the carpenters cap it. The skiff shifts your two bow lines."}`, 10);
    toDay();
    api.changed();
  }
  function mourn(what) {
    account.repair(what);
    const mend = () => { works.mend(); clearWreck(); idle = 0; api.changed(); };
    letGo();
    carry(null);
    const [title, text] = wrecks[what];
    wreckNote([title, `${text} It costs you ${money(rates[what])}.`], ["Mend it and go on", mend], ["Mend it and go ashore", () => { mend(); leave(); }]);
  }

  // --- The picture. ---
  // The scow is made part by part while the eye rests. Who goes aboard sooner waits for the rest of it.
  spare.add({
    waiting: () => !!model && !model.ready && !aboard && available() && distance() < SEEN,
    soon: () => true,
    far: () => distance(),
    work() {
      if (model.grow()) return;
      waters();
      draw();
      viewer.prepare?.();
      api.invalidate();
    },
  });
  function draw() {
    // The last one is drawn in the leads until the scow has cast off from it.
    const count = standing(), next = stakes[count];
    model.stand(min(count, heads.length - +!!works.pile?.passed), heads, sea.level, next && !inHull(...local(works, [next.x, next.y]), 0, 0) ? next : null, works.stood); // a stake under the scow does not show on deck
    model.raft(max(0, stakes.length - heads.length - works.slung - +!!(works.pile && !works.pile.passed)), sea.level, clock);
    model.hour(when.hour);
    model.show(works, reducedMotion.matches ? 0 : clock, aboard ? 0 : distance(), viewer.camera.position);
    for (const name in voices.places) model.spot({ hammer: "head", engine: "drum", stack: "stack", deck: "plug" }[name], voices.places[name]);
    // The blow comes from where the hammer is, and not from the block above it.
    voices.places.hammer.y = works.deck + works.hammer.z;
  }
  const distance = () => hypot(pose.x - works.x, pose.y - works.y);
  const atEdge = () => hypot(pose.x - deck.edge[0], pose.y - deck.edge[1]) < NEAR && abs(pose.z - deck.z) < 1.5;

  return {
    leave, key, walk,
    stands: afloat,
    get aboard() { return aboard; },
    get model() { return model; },
    get works() { return works; },
    get account() { return account; },
    release: () => aboard && letGo(),
    // For the console and the tests.
    guide: { get step() { return step; }, get hand() { return hand; }, get seat() { return seat; }, get there() { return !trail.length; }, use, pull, lead, goal, close, advise },
    has: (id) => id === "piledriver",
    show(id) {
      if (id !== "piledriver") return;
      if (!available() && when.set(START) === false) return;
      board();
    },
    // Where a ray from the eye meets the deck, and the way there.
    spot({ origin: o, direction: d }) {
      if (!aboard) return null;
      const far = !works.wrecked && grips.far({ origin: new T.Vector3(o.x, o.y, o.z), direction: new T.Vector3(d.x, d.y, d.z) });
      if (far) { lead(far); return null; }
      const k = d.y < 0 ? (works.deck - o.y) / d.y : -1, [s, l] = local(works, [o.x + k * d.x, -(o.z + k * d.z)]);
      return k > 0 && abs(s) < A && abs(l) < B ? [s, l] : null;
    },
    travel: (spot) => travel(spot),
    pick(hit) {
      if (aboard || !partOf(hit, model?.group)) return false;
      if (distance() < 120) calls.make("Row out to the pile driver", () => board());
      return true;
    },
    step(dt, now) {
      const far = distance(), here = available() && far < SEEN;
      if (!here) {
        const was = !!model?.group.visible;
        if (aboard) leave(true);
        if (model) model.group.visible = false;
        calls.end();
        voices.update(null, dt);
        while (steam.busy) steam.update([], 0.5, viewer.camera);
        return was;
      }
      if (!model) { model = driverModel(viewer.scene); spare.wake(); }
      if (document.querySelector("dialog[open]")) { voices.update(works, 0); return false; }
      clock += dt;
      waters();
      let moved = model.ready && !model.group.visible;
      if (model.ready) model.group.visible = true;
      if (aboard) {
        const fast = catchUp(dt);
        works.step(min(dt, 0.25));
        // Nobody is paid for standing about, nor before there is steam to work with.
        if ((idle += dt) < REST && !works.over && !works.wrecked && !works.boiler.raising) account.pass(dt, works.crew);
        hear(fast);
      }
      shown += dt;
      const due = now >= tick;
      if (model.ready && (aboard || moved || now >= drawn && far < ALIVE && !viewer.software && !reducedMotion.matches || due && shown > 20)) {
        draw();
        steam.update([], min(0.2, shown), viewer.camera, (tools, passed) => breathe(works, model, tools, passed));
        shown = 0;
        drawn = now + RIDES;
        moved = true;
      }
      if (aboard) { if (trail.length && !works.wrecked) onward(dt); if (aboard) { ride(dt); grips.step(); mark(); } }
      if (due) {
        tick = now + (viewer.software ? 400 : aboard ? 90 : 140);
        const loud = aboard && !works.wrecked && warning(works);
        if (loud) say(loud, 1.2);
        word();
        if (aboard) { advise(); timed(); calls.make("Go ashore", () => leave(), true); if (clock % 10 < 0.2) keep(); } else calls.make(atEdge() ? `Row out to the pile driver` : "", () => board(), true);
      }
      voices.update(aboard ? works : null, dt);
      return moved;
    },
  };
}
