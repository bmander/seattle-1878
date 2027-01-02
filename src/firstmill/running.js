import * as T from "three";
import { partOf } from "../machinery/hands.js";
import { carryIn, grasp, REACH } from "../machinery/grasp.js";
import { guideCard, guideEdge, guideMarks, guideOutline, guiding } from "../machinery/guide.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { clearWreck, crew, elsewhere, offers, wreckNote } from "../machinery/post.js";
import { engineSteam } from "../machinery/steam.js";
import { wielder } from "../machinery/wield.js";
import { landing } from "../hop.js";
import { dragged } from "../lens.js";
import { clamp } from "../maths.js";
import { spare } from "../spare.js";
import { when } from "../time.js";
import { cover } from "./darkDoor.js";
import { firstBook } from "./firstBook.js";
import { thing, trades } from "./firstControls.js";
import { distance, firstFloors, outside } from "./firstFloors.js";
import { Guide, parts } from "./firstGuide.js";
import { firstModel } from "./firstModel.js";
import { COLD, FLOOR, FULL, SITE, stands as open, stations } from "./firstPlan.js";
import { firstSounds } from "./firstSound.js";
import { firstSteam } from "./firstSteam.js";
import { alarm, events, refusals, state, wrecks } from "./firstWords.js";
import { FirstWorks } from "./firstWorks.js";
// Running the first mill with one's own hands. One walks about in the shed, looks at a thing, and takes hold
// of it, as in the first electric station: see lightworks/running.js. There is no panel. A word at the cursor
// tells what a thing is and how it stands, and the guide leads through a start from cold. The crew does
// what the visitor leaves alone. See firstControls.js for the things and firstGuide.js for the guide.
const { atan2, hypot, min, round } = Math;
const EYE = 1.67;
const RUN = 120, SEEN = 90, BUILD = 90, CLOSE = 3, AHEAD = 300, DRAWN = 220, GONE = 500; // metres: at work, seen from inside, built, drawn in every frame, built ahead, drawn at all, and given back to the crew
const NEAR = 0.9; // metres from where one stands for a thing
const TOOLS = ["oil"]; // what machinery/wield.js draws in the hand. Wood lies in both arms
const stands = (year = when.now) => open(year);

export function running({ viewer, terrain, pose, canvas, reducedMotion, sound, api, dark = cover(viewer.scene) }) {
  const works = new FirstWorks(), voices = firstSounds(sound), steam = engineSteam(viewer.scene), breathe = firstSteam(), guide = new Guide();
  const marks = guideMarks(viewer.scene), outline = guideOutline(viewer.scene), edge = guideEdge(), calls = offers(() => clock);
  let model = null, clock = 0, tick = 0, shown = 0, near = false, whole = false, away = Infinity;
  let then = when.at, owed = 0; // the clock of the town at the last step, and seconds of it that the mill has not seen
  let on = false; // whether one is in the mill
  let mine = false; // whether the visitor has had a hand in it
  let hand = null, waits = null, spaced = null, step = null, greeted = false;
  const eye = new T.Vector3(), eyes = () => eye.set(pose.x, pose.z + EYE, -pose.y);
  const ready = () => !!model?.ready;
  // The oil can goes with the cursor. This has to be here before the hands are.
  const tools = wielder({ viewer, canvas, material: () => model.metal, near: () => (on && ready() ? model : null), still: () => reducedMotion.matches });
  const walk = firstFloors(pose, { stands });

  function make() {
    model ??= firstModel(viewer.scene, SITE);
    const more = model.grow();
    if (ready() && !model.parts.fittings.hold.parent) viewer.scene.add(model.parts.fittings.hold);
    return more;
  }
  spare.add({
    waiting: () => !ready() && stands() && distance(pose.x, pose.y, pose.z) < AHEAD,
    soon: () => false,
    work() {
      make();
      if (!ready()) return;
      model.show(works, clock, 0);
      viewer.prepare();
    },
  });

  // --- Where one stands. ---
  function put([s, l, z = 0], look) {
    const [x, y] = outside(s, l);
    Object.assign(pose, { x, y, z: FLOOR + z });
    if (look) Object.assign(pose, { yaw: SITE.angle + look[0], pitch: look[1] });
    api.spot(x, y);
    api.changed();
  }
  // At a place that a link names.
  function go(id) {
    const station = stations.find((s) => s.id === id);
    if (!station || pose.photo || !stands()) return;
    while (make());
    api.still();
    letGo();
    carry(null);
    api.fly();
    put(station.at, station.look);
    calls.wait(0);
    calls.end();
    come();
  }
  const look = ([s, l], to) => { const [x, y] = outside(s, l); return [atan2(-to.z - y, to.x - x) - SITE.angle, clamp(atan2(to.y - FLOOR - EYE, hypot(to.x - x, to.z + y)), -1.25, 0.9)]; };
  // Puts one down where a thing is to be had, facing it.
  function lead(q = goal()) {
    if (!q || !ready()) return;
    const [x, y] = outside(...q.at), at = model.nearest(q.id, new T.Vector3(x, FLOOR + EYE, -y), 0.5);
    if (!at) return;
    letGo();
    api.fly();
    put(q.at, look(q.at, at));
  }
  function come() {
    if (on) return;
    on = true;
    guide.reset();
    card.open();
    advise();
    if (greeted || !works.crew.fire) return;
    greeted = true;
    say("This is the first steam mill on Puget Sound, and its crew is at work. Take hold of what you like. Or press N, and start all of it yourself from cold.", 12);
  }
  function part() {
    if (!on) return;
    letGo();
    carry(null);
    on = false;
    step = null;
    card.close();
    unmark();
    hush();
    api.forget("station");
    api.invalidate();
    if (mine) say("The mill stays as you leave it. The crew takes it back when you go far away.", 6);
  }
  // Far away, or in another year. The crew has all of it again.
  function leave() {
    part();
    if (!mine) return;
    hush();
    mine = false;
    works.reset();
    works.take();
    clearWreck();
    api.invalidate();
  }
  function book() {
    api.still();
    letGo();
    openBook(firstBook, api.invalidate);
  }
  // Early in the morning, before anybody else is here.
  function coldStart() {
    closeManual();
    letGo();
    carry(null);
    mine = greeted = true;
    works.cold();
    then = when.at;
    owed = 0;
    for (const id in trades) works.crew[id] = false;
    guide.reset();
    clearWreck();
    say(`Nobody has been here since Saturday. The boiler is cold, and the saw stands. ${guiding.on ? "The guide shows you what comes first." : "G calls the guide, who shows you the whole way."}`, 10);
    if (ready()) model.show(works, clock, 0.2);
    advise();
    api.changed();
  }

  // --- Hands on the things. ---
  const place = (id) => () => {
    if (id === "door") return model.parts.boiler.hearth();
    return model.nearest(id, eyes(), 0) ?? eyes().clone();
  };
  // given tells that it went where it belongs, and so the tool does not go back yet.
  function carry(what, given = false) {
    const had = hand;
    hand = what;
    if (!what) waits = null;
    if (!ready()) return;
    if (TOOLS.includes(what)) { if (what !== had) tools.take(what, place(what)); } else if (!given) tools.back();
    hold();
  }
  const hold = () => carryIn(model.parts.fittings, hand, eyes(), pose.yaw, pose.pitch, tools.shown);
  // Whoever touches a thing has the trade that it belongs to. A tag by the door calls its man back.
  function touch({ trade }) {
    mine = true;
    if (!trade || !works.crew[trade]) return;
    works.crew[trade] = false;
    guide.reset();
    const { name, crew } = trades[trade];
    say(`You have ${name} now, and the ${crew} ${trade === "set" ? "step" : "steps"} back. A tag by the door calls that hand to work again.`, 6);
  }
  const no = (code) => { say(refusals[code] ?? refusals.empty); return false; };
  function use(q, press = true) {
    const { ctl } = works, { id, kind } = q;
    if (works.wrecked && press) return false;
    api.invalidate();
    if (kind === "hold") {
      if (press) { carry(null); touch(q); voices.touch(id); }
      ctl[id] = +press;
      return true;
    }
    if (!press) return true;
    if (kind === "read") { say(`${q.name}: ${state(works, id)}.`, 3); return true; }
    if (kind === "carry") {
      const same = hand === id;
      if (!same && id !== "oil") touch(q);
      carry(same ? null : id);
      voices.touch(id, 0.5);
      return true;
    }
    if (kind === "put") return bring(q);
    carry(null);
    if (id === "book") return book(), true;
    if (id.startsWith("tag-")) return call(id.slice(4));
    touch(q);
    if (kind === "slide") return true;
    if (kind === "press") {
      const answer = works.act(id);
      if (answer !== true) return no(answer);
      voices.touch(id);
      return true;
    }
    ctl[id] = ctl[id] ? 0 : 1;
    voices.touch(id);
    return true;
  }
  // What one brings goes in here.
  function bring(q) {
    const { id } = q, wanted = hand && thing(hand).to.includes(id);
    if (id !== "door") {
      if (!wanted) return no("noCan");
      mine = true;
      const answer = works.act(id);
      if (answer !== true) return no(answer);
      voices.touch(id);
      tools.give(place(id), true);
      carry(null, true);
      return true;
    }
    touch(q);
    if (!wanted) { works.ctl.door = works.ctl.door ? 0 : 1; voices.touch(id); return true; }
    if (!works.ctl.door) { works.ctl.door = 1; voices.touch(id); }
    waits = hand;
    cast();
    return true;
  }
  // It goes in as soon as the door is out of the way.
  function cast() {
    if (!waits || waits !== hand || !works.ctl.door) return void (waits = null);
    if (works.boiler.door < 0.5) return;
    const what = waits, answer = works.act(what);
    waits = null;
    if (answer !== true) return no(answer);
    if (what === "match") voices.touch(what); // works tells of the rest
    carry(null, true);
  }
  function call(trade) {
    const { name, crew } = trades[trade], back = (works.crew[trade] = !works.crew[trade]);
    mine = true;
    guide.reset();
    works.ctl.bar = 0;
    voices.touch("tag");
    const many = trade === "set";
    say(back ? `The ${crew} ${many ? "get up, and take" : "gets up, and takes"} ${name}.` : `The ${crew} ${many ? "sit" : "sits"} down on the lumber. ${name[0].toUpperCase() + name.slice(1)}: that is you now.`, 5);
    return true;
  }
  // A slide goes by a share of its way, or without one by a notch, back with Shift.
  function pull(q, more, back) {
    const { ctl } = works, was = ctl[q.id], [a, b] = q.range;
    // With the board off a click sends the carriage home.
    if (q.id === "lever" && more === null && !back && works.passed) { ctl.lever = a; voices.touch(q.id, 0.4); return api.invalidate(); }
    ctl[q.id] = clamp(more === null ? (round(was / q.notch) + (back ? -1 : 1)) * q.notch : was + more * (b - a) * (q.fine ?? 1), a, b);
    if (more === null || round(ctl[q.id] * 12) !== round(was * 12)) voices.touch(q.id, 0.4);
    api.invalidate();
  }
  function letGo() {
    if (spaced) use(spaced, false);
    spaced = null;
    grips.let();
    if (!works.crew.engine) works.ctl.bar = 0;
  }
  // What there is to take hold of from where one stands.
  const find = (id) => thing(id) ?? null;
  const doing = { slab: "Throw them in.", wood: "Lay it on the grate.", match: "Light the fire.", oil: "Fill them." };
  const grips = grasp({
    viewer, canvas, find, use, pull, invalidate: api.invalidate,
    model: () => (on && ready() && !pose.photo && !works.wrecked && !document.querySelector("dialog[open]") ? model : null),
    look: (dx, dy) => api.rotate(...dragged(pose, dx, dy, canvas.clientHeight)),
    tell(q, close) {
      const now = state(works, q.id) ?? q.states?.[+!!works.ctl[q.id]] ?? "";
      if (!close) return [now, "Click, and you walk there."];
      if (hand === q.id) return ["in your hand", "Click to put it back."];
      if (hand && q.kind === "put" && thing(hand).to.includes(q.id)) return [now, doing[hand]];
      return [now, q.does + (q.kind === "hold" ? " Hold it." : q.kind === "slide" ? " Pull it up or down. A click is one notch, and with Shift one back." : "")];
    },
  });
  const close = (q) => { const at = model.nearest(q.id, eyes(), 1); return !!at && at.distanceTo(eye) < (q.reach ?? REACH); };
  // The space bar is a hand as well: on what one looks at, or on what the guide shows if that is in reach.
  function space(e, down) {
    if (!down) {
      if (!spaced) return false;
      use(spaced, false);
      spaced = null;
      return true;
    }
    if (elsewhere(e, pose) || e.target.closest?.("button, input") || !ready()) return false;
    const shown = goal(), q = grips.at ?? (shown && close(shown) ? shown : null);
    if (!q) return false;
    e.preventDefault();
    if (e.repeat || spaced || grips.holding) return true;
    use(q, true);
    if (q.kind === "slide") {
      // Toward what the guide wants of it.
      if (step?.thing === q.id && Number.isFinite(step.to)) { works.ctl[q.id] = clamp(step.to, ...q.range); voices.touch(q.id, 0.4); } else pull(q, null, e.shiftKey);
    }
    if (q.kind === "hold") spaced = q;
    return true;
  }
  const key = (e, down) => {
    if (!on) return false;
    if (e.key === " ") return space(e, down);
    return down && !e.repeat && !elsewhere(e, pose) && !!card.key(e.key.toLowerCase());
  };

  // --- The guide. ---
  const card = guideCard({ parts, tools: [["Start from cold", "N", () => coldStart()], ["Book", "U", () => book()]], go: () => lead() });
  // The thing that is wanted, if there is one to take hold of or to look at.
  const goal = () => { const q = guiding.on && step?.thing ? find(step.thing) : null; return q && (step.act !== "wait" || q.kind === "read") ? q : null; };
  const far = (q) => { const [x, y] = outside(...q.at); return hypot(x - pose.x, y - pose.y) > NEAR || !close(q); };
  const hidden = () => !!pose.photo || !!document.querySelector(".hud")?.hidden;
  function advise() {
    step = guiding.on && on ? guide.next(works, hand) : null;
    const q = ready() && goal();
    card.show(hidden() ? null : step, !!q && far(q));
  }
  const unmark = () => { marks.hide(); outline.show([]); edge.show(null); };
  function mark() {
    const q = on && ready() && !hidden() && !works.wrecked ? goal() : null;
    if (!q) return unmark();
    const at = model.nearest(q.id, eyes(), 0.5), has = grips.holding === q || spaced === q, beat = reducedMotion.matches ? 0 : clock, there = !far(q), [x, y] = outside(...q.at);
    marks.show({ thing: has || there ? null : at.clone().setY(at.y + 0.22), floor: there ? null : new T.Vector3(x, FLOOR, -y) }, beat, eye);
    outline.show(model.shapes(q.id), beat);
    edge.show(has ? null : at, viewer.camera, q.name);
  }

  // --- What there is to say. ---
  const { say, word, hush } = crew({ clock: () => clock, mute: () => works.wrecked && on, advice: () => on && alarm(works) });
  function hear() {
    for (const [type, detail] of works.take()) {
      voices.hear(type);
      if (type === "wreck" && mine) mourn();
      else if (on) { const text = events(works, type, detail); if (text) say(text, 6); }
    }
  }
  function mourn() {
    letGo();
    carry(null);
    const mend = () => { works.mend(); clearWreck(); guide.reset(); api.changed(); };
    wreckNote(wrecks[works.wrecked.what], ["Mend it and go on", mend], ["Leave it to the crew", () => { mend(); for (const id in trades) works.crew[id] = true; mine = false; }]);
  }
  return {
    works, go, leave, key, stands, use, pull, lead, coldStart,
    // For the console and the tests.
    guide: { get step() { return step; }, get hand() { return hand; }, get goal() { return goal(); }, close, far, advise },
    extend: walk.extend,
    get model() { return model; },
    get aboard() { return on; },
    get lively() { return near; },
    get within() { return stands() && distance(pose.x, pose.y, pose.z) === 0; },
    release() { letGo(); },
    has: (id) => id === COLD || stations.some((s) => s.id === id),
    show(id) {
      if (!this.has(id)) return;
      if (!stands()) when.set(FULL);
      go(id === COLD ? "firstboiler" : id);
      if (id === COLD) coldStart();
    },
    // One walks to a thing in the shed that is out of reach, and into the shed from the street.
    pick(hit) {
      if (on && ready() && hit) {
        const from = viewer.camera.position, q = grips.far({ origin: from.clone(), direction: hit.point.clone().sub(from).normalize() });
        if (q) { lead(q); return true; }
      }
      if (on || !partOf(hit, model?.group) || landing(hit, terrain())) return false;
      calls.make("Go into Yesler’s first mill", () => go("firstmill"));
      return true;
    },
    step(dt, now) {
      const its = stands(), off = (away = distance(pose.x, pose.y, pose.z)), here = its && !pose.photo && off < DRAWN;
      near = false;
      if (model) model.group.visible = here && off < SEEN && ready();
      dark.visible = its && !model?.group.visible;
      if (!its || off > GONE) leave();
      const reading = !!document.querySelector("dialog[open]"), lively = its && !reading && (on || mine || (off < RUN && !reducedMotion.matches));
      // The clock goes on while one reads, in a tab that nobody looks at, and when somebody moves it. The boiler goes by it.
      owed = Math.max(0, owed + Math.max(0, when.at - then) * 86400 - (lively ? dt : 0));
      then = when.at;
      if (owed > 1) { if (mine && its) works.pass(owed); owed = 0; }
      if (lively) { works.step(dt); if (waits) cast(); hear(); }
      let moved = false;
      if (!here) {
        part();
        clock += dt;
        if (now >= tick) { tick = now + 200; word(); }
        voices.update(works, model, dt, Infinity);
        calls.end();
        while (steam.busy) steam.update([], 0.5, viewer.camera);
        return moved;
      }
      if (off < BUILD && !ready()) {
        make();
        if (ready()) model.show(works, clock, 0);
        moved = true;
      }
      if (reading) { voices.update(works, model, 0, off); return moved; }
      clock += dt;
      shown += dt;
      if (off === 0) come(); else part();
      if (ready()) {
        if (tools.step(dt, eyes(), pose.yaw, pose.pitch)) moved = true;
        if (on) hold();
      }
      if (lively) near = off < CLOSE;
      const due = now >= tick, seen = ready() && off < SEEN;
      if (lively && seen && ((near && !viewer.software) || due)) {
        model.show(works, clock, min(0.2, shown));
        steam.update([], min(0.2, shown), viewer.camera, (puffs, passed) => breathe(works, model, puffs, passed));
        shown = 0;
        if (on || !viewer.software) moved = true;
      } else if (steam.busy && due) {
        steam.update([], min(0.5, shown), viewer.camera);
        shown = 0;
        moved = true;
      }
      if (on && ready()) { grips.step(); if (spaced && !close(spaced)) letGo(); }
      if (due) {
        tick = now + (viewer.software ? 400 : off < 25 ? 70 : 140);
        whole = seen && off < 12;
        word();
        if (on) advise();
        calls.make("", null, true);
        if (on && guiding.on && step && !reducedMotion.matches) moved = true;
      }
      mark();
      if (whole && model.shade(viewer.software ? 40 : 5, dt)) moved = true;
      voices.update(works, model, dt, off);
      return moved;
    },
  };
}
