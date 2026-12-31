import * as T from "three";
import { psi } from "../engines/engines.js";
import { engineSounds, strikesFor } from "../engines/engineSound.js";
import { setOnLine } from "../engines/trains.js";
import { dragged } from "../lens.js";
import { light } from "../daylight.js";
import { grasp, REACH } from "../machinery/grasp.js";
import { guideCard, guideEdge, guideMarks, guideOutline, guiding } from "../machinery/guide.js";
import { partOf } from "../machinery/hands.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { clearWreck, crew, elsewhere, keyboard, offers, wreckNote } from "../machinery/post.js";
import { lookRound, stepDown } from "../machinery/seat.js";
import { engineSteam } from "../machinery/steam.js";
import { MEETS, THROWN, wielder } from "../machinery/wield.js";
import { clamp, wrap } from "../maths.js";
import { spare } from "../spare.js";
import { dayOf, oclock, when } from "../time.js";
import { expressBook } from "./expressBook.js";
import { thing } from "./expressControls.js";
import { NOON, RECORD, SEEN, stands } from "./expressDates.js";
import { free, outside, PACE, SIDE, STEP, stroll, way } from "./expressDeck.js";
import { Guide, parts } from "./expressGuide.js";
import { expressModel } from "./expressModel.js";
import { cars, laid, ROAD, spec as engine } from "./expressPlan.js";
import { refusals, state, warning, wrecks, yards } from "./expressWords.js";
import { Express } from "./expressWorks.js";
// Driving the passenger train of the Northern Pacific. In the morning it stands beside its depot with a
// cold boiler, and nobody is aboard. There is no panel. One works the things themselves, in the cab and
// beside her on the ground, see machinery/grasp.js, and a guide shows which comes next for as long as one
// wants it, see expressGuide.js. The cars stay with the fleet, which is told where each of them is.
const { abs, atan2, floor, hypot, max, min } = Math;
const STORE = "sea1878.express.v1";
const EYE = 1.62, FLOOR = engine.look.floor; // metres: of the eyes over the feet, and of the footplate over the rail
const FINE = 130, NEAR = 9, LIVES = 60; // metres: drawn bolt by bolt, close enough to climb up, and seen to smoke
const RESTS = 70; // milliseconds between two pictures of the smoke while nobody is aboard
const WARM = 30 * 60000; // milliseconds for which a page that has been closed keeps the steam
const MORNING = 7, DAYLIGHT = [6, 18]; // o'clock: when one comes to a cold boiler, unless it is day already
const ARRIVED = 0.05; // metres
const CAB = [1.3, 0]; // where one stands on climbing up
const WIDE = 1.36; // metres from the middle of the track that a train takes up

export function expressDriving({ viewer, terrain, pose, canvas, reducedMotion, sound, api, fleet, tracks, rails = () => null }) {
  const records = [...new Set(tracks.map((t) => t.record))], deck = (x, y) => terrain().height(x, y);
  const plan = laid(records, deck), works = new Express(plan), { spec, line } = plan;
  const voices = engineSounds(sound), steam = engineSteam(viewer.scene), guide = new Guide();
  const marks = guideMarks(viewer.scene), outline = guideOutline(viewer.scene), edge = guideEdge();
  let model = null, train = null, aboard = false, seat = CAB, trail = [], gaze = null, faced = [0, 0];
  let hand = null, step = null, spaced = null; // what one carries, what the guide says, and what the space bar holds
  let seen = when.at, late = 0, sped = -Infinity; // the time of the town at the last step, the seconds that went by without any use, and when somebody last moved it
  let clock = 0, tick = 0, shown = 0, look = 0, drawn = 0, saved = 0, put = null, cleared = false, stroke = 0;
  const held = new Set(), calls = offers(() => clock);
  // The shovel and the oil can go with the cursor. This has to be here before the hands are.
  const tools = wielder({ viewer, canvas, material: () => model.metal, near: () => model, still: () => reducedMotion.matches }), TOOLS = ["coal", "oil"], place = (id) => () => model.spot(id);
  let threw = false; // whether the next shovelful that is heard is one's own

  // --- The train among the others. ---
  // Where each car is, for the fleet: the engine in one piece from afar, and the four behind her.
  const spots = [], frame = new T.Object3D();
  const mine = fleet.things.filter((q) => q.record.id === RECORD), rivals = fleet.things.filter((q) => q.record.id !== RECORD && ROAD.includes(q.record.rail));
  function spread() {
    const key = `${works.s.toFixed(3)} ${works.rake.s.toFixed(3)}`;
    if (key === put) return;
    put = key;
    let back = works.rake.s;
    const place = (i, middle, half) => {
      setOnLine(frame, line, middle, [half, -half]);
      const { x, y, z } = frame.position;
      spots[i] = { x, y: -z, z: y, yaw: frame.rotation.y, pitch: frame.rotation.z };
    };
    place(0, works.s - mine[0].spec.long / 2, 2);
    cars.forEach(([, long, half, gap], i) => { place(i + 1, back - gap - long / 2, half); back -= gap + long; });
  }
  // For the engines that others drive she is a train in the way, and what they have left on her road is in hers.
  const guests = () => (stands(when.now) ? spots.map((pose, i) => ({ pose, length: i ? cars[i - 1][1] : spec.length, wide: 2 * WIDE })) : []);
  function shorten() {
    const town = rails(), [low, high] = spec.limits;
    town?.guest(guests);
    const [from, to] = town?.free(line, works.tail, works.nose, 2 * WIDE) ?? [low, high];
    works.bounds = [max(low, from), min(high, to)];
  }
  mine.forEach((q, i) => { q.own = () => (stands(when.now) ? spots[i] : null); });
  // Whether a spot in the town is under the train.
  function fills(x, y) {
    if (!stands(when.now)) return false;
    return spots.some((q, i) => {
      const c = Math.cos(q.yaw), s = Math.sin(q.yaw), a = x - q.x, b = y - q.y, long = i ? cars[i - 1][1] : spec.length;
      return abs(a * c + b * s) < long / 2 + 0.2 && abs(b * c - a * s) < WIDE;
    });
  }
  const { vehicles } = viewer.terrain;
  viewer.terrain.vehicles = (x, y) => vehicles?.(x, y) || fills(x, y) && !fills(pose.x, pose.y);
  // The others clear the road as soon as she has steam, and are back in the morning.
  function clearRoad() { const away = !works.raising && stands(when.now); if (cleared !== away) { cleared = away; for (const q of rivals) q.away = away; api.invalidate(); } }

  function keep() {
    try { localStorage.setItem(STORE, JSON.stringify({ at: Date.now(), works: works.kept })); } catch { /* It holds until the page closes. */ }
  }
  // Cold, unless somebody has only just left her.
  try { const was = JSON.parse(localStorage.getItem(STORE)); if (was && abs(Date.now() - was.at) < WARM) works.recall(was.works); } catch { /* It begins anew. */ }
  spread();
  const available = () => stands(when.now) && !pose.photo;

  // The glass with the hours stays for whoever is aboard. While steam comes up there is a use for it.
  function timed() {
    const glass = document.getElementById("timeline").classList, steams = aboard && works.raising;
    // It does not go from under a finger.
    if (glass.contains("held")) sped = clock;
    document.querySelector("main").classList.toggle("hastening", steams || aboard && clock - sped < 2);
    glass.toggle("wanted", steams && !!step?.glass && !hidden());
  }
  // The hours that somebody sends by with it. The boiler has them as well, and the watchman minds the
  // fire. All else stays as it is, and backward it does as well. Tells whether there were any.
  function catchUp(dt) {
    const more = (when.at - seen) * 86400 - dt;
    seen = when.at;
    if (abs(more) > 1) sped = clock;
    if (more < 1) return false;
    const { stays } = works;
    if (!stays) { works.pass(min(more, 86400)); late = 0; }
    else if (stays !== "hasSteam" && works.raising && (late += more) > 600) { late = 0; say(refusals[stays], 5); }
    return true;
  }

  // --- Climbing up, and down again. ---
  function ready() {
    model ??= expressModel(viewer.scene);
    while (model.grow());
    train ??= { spec, loco: works, model: { group: model.engine, places: model.places }, trestle: 0, aboard: false };
  }
  function board() {
    if (aboard || !available()) return;
    ready();
    // Nobody fires a boiler in the dark.
    if (works.raising && (when.hour < DAYLIGHT[0] || when.hour > DAYLIGHT[1])) when.to(dayOf(when.goal) + MORNING / 24);
    seen = when.at;
    api.still();
    aboard = true;
    timed();
    api.fly();
    calls.ride(true, { timed: true });
    model.group.visible = true;
    seat = CAB;
    trail = [];
    gaze = null;
    draw(0);
    look = model.turn;
    Object.assign(pose, { yaw: look - 0.02, pitch: -0.34 });
    ride(0);
    api.zoom(0.78);
    guide.reset();
    card.open();
    say(works.raising && !works.fire.lit ? "A cold boiler, and nobody aboard. She is yours." : works.raising ? "Back aboard. The fire still burns." : "Back aboard, and she has steam.", 8);
    if (works.wrecked) mourn(works.wrecked);
    api.changed();
  }
  // Down on the nearest ground beside the cab, or along the ties back to some.
  function leave(quiet = false) {
    if (!aboard) return;
    letGo();
    carry(null);
    tools.drop();
    const here = works.s - spec.length + STEP, side = seat[1] < 0 ? -1 : 1, out = outside(seat) ? { at: [pose.x, pose.y], to: pose.yaw, far: 0 } : null;
    aboard = false;
    timed();
    works.secure();
    card.close();
    unmark();
    closeManual();
    clearWreck();
    viewer.headlight(null);
    calls.ride(false);
    hush();
    calls.wait(2);
    api.zoom(1);
    api.forget("station");
    keep();
    api.changed();
    if (quiet) return;
    api.fly();
    const best = out ?? stepDown({ at: (d) => [...line.at(here + d), line.heading(here + d)], terrain: terrain(), fills, outs: [2.4, -2.4, 2, -2, 3.4, -3.4].map((q) => q * side) });
    if (!best) return api.stand(null);
    const [x, y] = line.at(here), [u, v] = best.at;
    api.stand(best.at, best.far > 8 ? atan2(y - v, x - u) : best.to);
    if (best.far > 8) say("There was no ground to step down to, so you walked the ties back to this.", 6);
  }
  function climbDown() {
    if (works.moving) return void say("Not while she is moving. Bring her to a stand first.");
    leave();
  }

  // --- In the cab and round her. ---
  // Whether there is ground at a place beside her. While she moves there is none for anybody.
  const under = new T.Vector3();
  const level = (s, l) => { const { x, y, z } = under.copy(model.eye([s, l], 0)), h = terrain().height(x, -z); return Number.isFinite(h) && abs(h - y) < 1.1 && terrain().valid(x, -z) ? h : null; };
  const ground = () => (works.moving ? null : (s, l) => level(s, l) !== null);
  // The feet go from the footplate down to the ground at the steps.
  function eyeAt(at) {
    const [s, l] = at, high = FLOOR + EYE, k = abs(s - STEP) < 0.3 ? clamp((abs(l) - 1) / (SIDE - 1.1)) : +outside(at);
    const h = k ? level(s, l > 0 ? max(l, SIDE) : min(l, -SIDE)) : null, e = model.eye(at, high);
    return k ? e.setY(e.y * (1 - k) + ((h ?? e.y - high) + EYE) * k) : e;
  }
  const heading = () => pose.yaw - model.turn;
  // Steps with the same keys as in town, or along a way to a spot that one has pointed out.
  function walk(f, r, dt) {
    if (!aboard || works.wrecked) return;
    trail = [];
    gaze = null;
    pace([f, r], heading(), dt);
  }
  function pace(go, a, dt) {
    seat = stroll(seat, go, a, dt, ground());
    // Whoever goes on lets go of what is out of reach then.
    for (const q of [grips.holding, spaced]) if (q && !close(q, 0.5)) { letGo(); break; }
    ride(0);
    api.invalidate();
  }
  function travel(to, at = null) {
    if (works.wrecked) return;
    const there = way(seat, to, ground());
    if (!there || !free(to, ground())) return void say(refusals[works.moving ? "underWay" : "noGround"]);
    trail = there;
    gaze = at && { id: at, left: 0.7 };
  }
  // To a thing, and one looks at it. What is within reach from here needs no step.
  // The steps are on both sides, and here and there only one of them has ground under it.
  const beside = () => { const near = SIDE * (seat[1] < 0 ? -1 : 1), under = ground(); return [STEP, under && !free([STEP, near], under) ? -near : near]; };
  const lead = (q) => q && travel(q.id !== "down" ? q.at : outside(seat) ? CAB : beside(), q.id === "down" ? null : q.id);
  function onward(dt) {
    const [goal] = trail, left = () => hypot(goal[0] - seat[0], goal[1] - seat[1]), far = left();
    if (far < ARRIVED) return void trail.shift();
    const quick = PACE[+outside(seat)], go = min(dt, far / quick);
    pace([1, 0], atan2(goal[1] - seat[1], goal[0] - seat[0]), go);
    // However short the picture lasted, a free way brings one nearer by the whole step.
    if (far - left() < go * quick * 0.2) trail = [];
  }
  // Where a thing is in the town, from where one stands, or null.
  const spotOf = (id, share = 0.6) => model.nearest(id, eyeAt(seat).clone(), share);
  // The things in the cab are for whoever stands in it.
  const here = (q) => q.id === "down" || outside(seat) === outside(q.at);
  const close = (q, more = 0) => { const at = here(q) && spotOf(q.id, 1); return !!at && at.distanceTo(eyeAt(seat)) < (q.reach ?? REACH) + more; };
  function ride(dt) {
    // She takes along whoever still stands beside her.
    if (works.moving && outside(seat)) { seat = [STEP, 0]; trail = []; say("She moves, and you swing up into the cab.", 4); }
    const e = eyeAt(seat).clone(), yaw = model.turn;
    // Whoever turns the head themselves is not turned any more.
    if (gaze && (abs(wrap(pose.yaw - faced[0])) > 1e-3 || abs(pose.pitch - faced[1]) > 1e-3)) gaze = null;
    pose.yaw += wrap(yaw - look);
    look = yaw;
    if (gaze && dt) {
      // On the way one looks ahead, and at the thing for the last steps.
      const [next] = trail, walks = trail.length > 1 || next && outside(seat) && hypot(next[0] - seat[0], next[1] - seat[1]) > 1.6;
      const at = walks ? model.eye(next, 0).clone().setY(e.y - 0.35) : spotOf(gaze.id), k = reducedMotion.matches ? 1 : 1 - Math.exp(-(walks ? 4 : 7) * dt);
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
  }

  // --- The book. ---
  function book() {
    api.still();
    letGo();
    openBook(expressBook(works, (what) => (closeManual(), what === "again" ? again() : anew())), api.invalidate);
  }
  // Out once more with the steam that she has, if she stands at home, or from the start with a cold boiler.
  function again() {
    works.again();
    guide.reset();
    say("The same road once more.", 5);
    api.changed();
  }
  function anew() {
    carry(null);
    works.cool();
    clearWreck();
    spread();
    trail = [];
    if (aboard) seat = CAB;
    guide.reset();
    keep();
    say("Another morning. She stands beside the depot, and her boiler is cold.", 6);
    api.changed();
  }

  // --- Hands on the things. ---
  const strike = (name, level = 0.8, wait = 0) => train && voices.strike(train, name, level, wait);
  const click = (loud = 0.5) => strike("latch", loud);
  // given tells that it went where it belongs, and so the tool does not go back yet.
  function carry(what, given = false) {
    const had = hand;
    hand = what;
    if (!model?.ready) return;
    if (TOOLS.includes(what)) { if (what !== had) tools.take(what, place(what)); } else if (!given) tools.back();
    model.carry(hand, eyeAt(seat), pose.yaw, pose.pitch, tools.shown);
  }
  const reading = ({ id }) => state(works, id);
  const valueOf = ({ id }) => +(id.startsWith("feed") ? works.ctl.feeds[+id[4]] : id === "cap" ? works.fireman : works.ctl[id]);
  const HOT = ["blower", "feed0", "feed1", "pump"]; // what works by steam
  // What a hand does to a thing. Answers whether anything came of it.
  function use(q, press = true) {
    const { ctl } = works, { id, kind } = q, no = (code) => { say(refusals[code]); return false; };
    if (works.wrecked && press) return false;
    api.invalidate();
    if (kind === "hold") {
      if (press && !here(q)) return lead(q), false;
      ctl[id] = +press;
      if (press && works.pressure < 60) say(refusals.noSteam);
      return true;
    }
    if (!press) return true;
    if (id === "down") return works.moving ? no("underWay") : (lead(q), true);
    if (!here(q)) return lead(q), false;
    if (q.crew && works.fireman && kind !== "read") { say("The fireman sees to that. Hang the cap up again, and it is yours."); return false; }
    if (kind === "read") { say(`${q.name}: ${reading(q)}.`, 3); return true; }
    if (kind === "carry") { carry(hand === id ? null : id); if (hand === "coal") strike("scoop", 0.9, MEETS); else click(0.3); return true; }
    if (kind === "put") return bring(id, no);
    if (hand || tools.shown) carry(null);
    if (kind === "slide") return true;
    if (id === "book") return book(), true;
    if (id === "tryCocks") {
      works.tried = true;
      say(works.water < 0.05 ? "Not a drop. She must not be fired like this." : works.pressure < 20 ? "Water trickles from the two lower cocks. She has enough." : "Steam at the top, water at the bottom. The glass tells the truth.", 5);
      click(0.4);
      return true;
    }
    if (HOT.includes(id) && !valueOf(q) && works.pressure < 25 * psi) return no("noSteam");
    const on = !valueOf(q);
    if (id.startsWith("feed")) ctl.feeds[+id[4]] = +on;
    else if (id === "cap") hire(on);
    else ctl[id] = ["cocks", "sand", "bell"].includes(id) ? on : +on;
    click(id === "hand" ? 0.9 : 0.5);
    return true;
  }
  function hire(on) {
    works.fireman = on;
    works.hands = { t: 0, charge: 0, wait: 2 };
    if (on) carry(null); else works.ctl.feeds.fill(0);
    say(on ? "A fireman climbs up and takes his shovel. The fire and the water are off your mind." : "The fireman goes. The fire and the water are yours again.", 6);
  }
  // What one brings goes in or on here.
  function bring(id, no) {
    const { ctl } = works, wanted = hand && thing(hand).to.includes(id);
    if (id === "door") {
      if (!wanted) { ctl.door = !ctl.door; strike("door", 0.7); return true; }
      if (!ctl.door) { ctl.door = true; strike("door", 0.5); }
    } else if (!wanted) return no("noCan");
    const answer = hand === "wood" ? works.lay() : hand === "match" ? works.light() : hand === "coal" ? works.coal() : works.fill(+id[3]);
    if (answer !== true) return no(answer);
    const last = works.oil.every((x) => x > 0.9);
    threw = hand === "coal";
    if (TOOLS.includes(hand)) tools.give(place(id), last);
    if (hand !== "oil" || last) carry(null, true);
    return true;
  }
  // A slide goes by a share of its way, or without one by a notch, and from the last notch it is shut. With
  // Shift it goes back by one. The Johnson bar turns round at either end instead, as nobody wants to jump from full forward to full back.
  let astern = false;
  function pull(q, more, back = false) {
    const { ctl } = works, was = ctl[q.id], [a, b] = q.range, { notch } = q;
    if (q.kind !== "slide" || works.wrecked) return;
    if (q.id === "reverse" && more === null) {
      if (was > b - 0.01) astern = true; else if (was < a + 0.01) astern = false;
      const down = back ? !astern : astern;
      ctl.reverse = clamp((Math.round(was / notch) + (down ? -1 : 1)) * notch, a, b);
    } else if (more === null) ctl[q.id] = back ? max(a, (Math.ceil(was / notch - 1e-6) - 1) * notch) : was > b - 0.01 ? a : (Math.floor(was / notch + 1e-6) + 1) * notch;
    else ctl[q.id] = clamp(was + more * (b - a), a, b);
    if (more === null || Math.round(ctl[q.id] * 8) !== Math.round(was * 8)) click(0.35);
    api.invalidate();
  }
  function letGo() {
    held.clear();
    spaced = null;
    grips.let();
    works.ctl.whistle = 0;
  }
  const verb = { wood: "Lay the wood in there.", match: "Light the fire.", coal: "Put it in.", oil: "Fill it." };
  const grips = grasp({
    viewer, canvas, find: thing, use, pull, invalidate: api.invalidate,
    model: () => (aboard && model && !pose.photo && !works.wrecked ? model : null),
    look: (dx, dy) => { api.rotate(...dragged(pose, dx, dy, canvas.clientHeight)); gaze = null; },
    tell(q, near) {
      const now = reading(q) ?? q.states?.[valueOf(q)] ?? "";
      if (q.id === "down") return [now, outside(seat) ? "Climb up into the cab." : works.moving ? refusals.underWay : "Climb down to the ground."];
      if (!near || !here(q)) return [now, "Click, and you walk there."];
      if (hand === q.id) return ["in your hand", "Click to put it back."];
      if (q.kind === "put" && hand && thing(hand).to.includes(q.id)) return [now, verb[hand]];
      return [now, q.does + (q.kind === "hold" ? " Hold it." : q.kind !== "slide" ? "" : " Pull it up or down, or click for the next notch.")];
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
    if (use(q, true) && q.kind === "slide") pull(q, null, e.shiftKey);
    if (aboard && q.kind === "hold") spaced = q;
    return true;
  }
  const keys = keyboard({
    pose, held, work() {}, stir: api.invalidate, free: [",", ".", "<", ">", "escape", "f", "0", "e", "i", "h", "m"], find: () => null,
    press: (k) => card.key(k),
  });
  const key = (e, down) => aboard && (e.key === " " ? space(e, down) : keys(e, down));

  // --- The guide. ---
  // The thing that is wanted, if there is one to take hold of or to look at.
  const wanted = () => (guiding.on && step?.thing ? thing(step.thing) : null);
  const goal = () => { const q = wanted(); return q && (step.act !== "wait" || q.kind === "read") ? q : null; };
  // In the cab all levers are within reach, and one step more does not help. The ways on the ground are longer.
  const away = (q) => !close(q) || outside(seat) && hypot(q.at[0] - seat[0], q.at[1] - seat[1]) > 1.2;
  const card = guideCard({ parts, tools: [["Book", "U", () => book()]], go: () => lead(goal()) });
  function advise() {
    step = guiding.on ? guide.next(works, hand) : null;
    const q = goal();
    card.show(hidden() ? null : step, q && away(q));
  }
  const unmark = () => { marks.hide(); outline.show([]); edge.show(null); };
  const hidden = () => !!pose.photo || !!document.querySelector(".hud")?.hidden;
  function mark() {
    if (!guiding.on || !step || hidden() || works.wrecked) return unmark();
    const q = goal(), eye = eyeAt(seat).clone(), at = q && spotOf(q.id), has = grips.holding === q || spaced === q, beat = reducedMotion.matches ? 0 : clock;
    // Down to the ground first, if the thing is there, and the other way round.
    const by = q && !here(q) ? [STEP, outside(seat) ? 0.4 * Math.sign(seat[1]) : SIDE * (Math.sign(q.at[1]) || -1)] : q?.at, foot = by && model.eye(by, outside(by) ? 0 : FLOOR).clone();
    if (foot && outside(by)) foot.y = (level(...by) ?? foot.y) + 0.02;
    marks.show({
      thing: at && !close(q) ? at.clone().setY(at.y + 0.22) : null,
      floor: q && away(q) ? foot : null, high: null, turn: model.turn, frame: null, beyond: null,
    }, beat, eye);
    const shape = q && model.shape(q.id, eye);
    outline.show(shape ? [shape] : [], beat);
    // With a hand on the lever one wants to see what it moves.
    edge.show(q && !has ? at : null, viewer.camera, q?.name);
  }

  // --- What there is to say. ---
  const { say, word, hush } = crew({ clock: () => clock, mute: () => works.wrecked && aboard });
  function hear(fast) {
    for (const [what, detail] of works.take()) {
      if (what === "stoke" && threw) { threw = false; strike("tip", 1, THROWN); }
      else if (!fast) for (const [name, loud, wait] of strikesFor(what === "log" ? "stoke" : what, detail, spec)) strike(name, loud, wait);
      if (what === "lit") say("It catches, and the smoke goes up the stack.", 4);
      if (what === "oil") click(0.3);
      if (what === "out") say("The fire is out. It wants wood again, and a match.", 6);
      if (what === "up") { say(`A hundred pounds, and it is ${oclock(when.hour)}. She has steam enough to go.`, 7); }
      if (what === "arrive") arrived(detail);
      if (what === "bump") say("That was hard on the cars. Gently!", 4);
      if (what === "wreck") mourn(detail);
    }
  }
  function arrived(leg) {
    const off = abs(leg === "out" ? works.s - works.cove : works.s - works.home), where = off < 4 ? "right at the mark" : `${off < 9 ? "a few yards" : yards(off)} from the mark`;
    say(leg === "out" ? `Smith Cove, and she stands ${where}. The road goes on round the lakes. You take her home from here.` : `Home, and she stands ${where}.`, 9);
    keep();
    api.changed();
  }
  function mourn(what) {
    letGo();
    carry(null);
    wreckNote(wrecks[what], ["Begin another morning", anew], ["Climb down", () => { leave(); anew(); hush(); }]);
  }

  // --- The picture. ---
  // The engine is made part by part while the eye rests. Who climbs up sooner waits for the rest of it.
  spare.add({
    waiting: () => !!model && !model.ready && !aboard && available() && distance() < SEEN,
    soon: () => true,
    far: () => distance(),
    work() {
      if (model.grow()) return;
      ready();
      draw(0);
      viewer.prepare?.();
      api.invalidate();
    },
  });
  function draw(dt) {
    const near = distance() < FINE;
    model.group.visible = near && available();
    mine[0].away = model.group.visible;
    works.ctl.lamp = light.lampLight.value > 0.3;
    spread();
    model.show(works, reducedMotion.matches ? 0 : clock, dt);
    if (aboard) viewer.headlight(...model.beam, +works.ctl.lamp);
  }
  const distance = () => { const { x, y } = spots[0]; return hypot(pose.x - x, pose.y - y); };
  const atHer = () => distance() < NEAR && abs(pose.z - spots[0].z) < 1.8;

  return {
    leave, key, walk, stands,
    get aboard() { return aboard; },
    get model() { return model; },
    get works() { return works; },
    release: () => aboard && letGo(),
    // For the console and the tests.
    guide: { get step() { return step; }, get hand() { return hand; }, get seat() { return seat; }, get there() { return !trail.length; }, use, pull, lead, goal, close, advise },
    has: (id) => id === "express",
    show(id) {
      if (id !== "express") return;
      if (!available() && when.set(NOON) === false) return;
      board();
    },
    // Where a ray from the eye meets the floor or the ground, and the way there.
    spot({ origin: o, direction: d }) {
      if (!aboard || works.wrecked) return null;
      const ray = { origin: new T.Vector3(o.x, o.y, o.z), direction: new T.Vector3(d.x, d.y, d.z) }, far = grips.far(ray);
      if (far) { lead(far); return null; }
      const { x, y, z } = model.eye([0, 0], outside(seat) ? 0 : FLOOR), c = Math.cos(model.turn), s = Math.sin(model.turn), k = d.y < 0 ? (y - o.y) / d.y : -1;
      if (!(k > 0)) return null;
      const a = o.x + k * d.x - x, b = -(o.z + k * d.z) + z, to = [a * c + b * s, b * c - a * s];
      return free(to, ground()) && outside(to) === outside(seat) ? to : null;
    },
    travel: (to) => travel(to),
    pick(hit) {
      if (aboard || !available()) return false;
      let o = hit?.object;
      while (o && o.userData?.fleet?.id !== RECORD) o = o.parent;
      if (!o && !partOf(hit, model?.group)) return false;
      if (distance() < 60) calls.make("Climb up to the engine", board);
      return true;
    },
    step(dt, now) {
      const far = distance(), near = available() && far < SEEN;
      clearRoad();
      if (!near) {
        const was = !!model?.group.visible;
        if (aboard) leave(true);
        if (model) model.group.visible = false;
        mine[0].away = false;
        // In a year without her she is put back where she belongs.
        if (!stands(when.now) && works.s !== works.home) { works.cool(); spread(); }
        calls.end();
        voices.update([], dt, clock);
        while (steam.busy) steam.update([], 0.5, viewer.camera);
        return was;
      }
      if (!model) { model = expressModel(viewer.scene); spare.wake(); }
      if (document.querySelector("dialog[open]")) { if (train) voices.update([train], 0, clock); return false; }
      clock += dt;
      let moved = model.ready && model.group.visible !== far < FINE;
      if (aboard) {
        const fast = catchUp(dt);
        works.step(min(dt, 0.25));
        hear(fast);
      }
      shown += dt;
      const smokes = aboard || works.fire.lit && far < LIVES, lives = (smokes || steam.busy) && now >= drawn && !viewer.software;
      if (model.ready && (aboard || moved || lives)) {
        ready();
        draw(min(0.2, shown));
        train.aboard = aboard && !outside(seat);
        // Each stroke of the air pump knocks.
        if (floor(works.air.theta / Math.PI) !== stroke) { stroke = floor(works.air.theta / Math.PI); if (works.air.stroke > 0.1) strike("link", 0.13 * works.air.stroke); }
        steam.update(smokes ? [train] : [], min(0.2, shown), viewer.camera);
        shown = 0;
        drawn = now + RESTS;
        moved = true;
      }
      if (aboard) { if (trail.length && !works.wrecked) onward(dt); ride(dt); grips.step(); mark(); }
      if (now >= tick) {
        tick = now + (viewer.software ? 400 : aboard ? 90 : 140);
        shorten();
        const room = works.bounds[1] - works.nose, shut = works.bounds[1] < spec.limits[1] && works.v > 0.5 && room < 40 + works.v ** 2 / 0.7;
        const loud = aboard && (warning(works) || (shut ? "There are cars on the road ahead! Shut off, and put the air on." : ""));
        if (loud) say(loud, 1.2);
        word();
        if (aboard) { advise(); timed(); calls.make(outside(seat) ? "Leave her" : "Climb down", climbDown, true); if (clock > saved) { saved = clock + 10; keep(); } } else calls.make(atHer() ? "Drive the engine of the Northern Pacific" : "", board, true);
      }
      voices.update(train ? [train] : [], dt, clock);
      return moved;
    },
  };
}
