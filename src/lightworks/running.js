import * as T from "three";
import { partOf } from "../machinery/hands.js";
import { carryIn, grasp, REACH } from "../machinery/grasp.js";
import { guideCard, guideEdge, guideMarks, guideOutline, guiding } from "../machinery/guide.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { clearWreck, crew, elsewhere, offers, wreckNote } from "../machinery/post.js";
import { engineSteam } from "../machinery/steam.js";
import { MEETS, THROWN, wielder } from "../machinery/wield.js";
import { landing } from "../hop.js";
import { light as hours } from "../daylight.js";
import { shine, steady } from "../later/customers.js";
import { dragged } from "../lens.js";
import { clamp } from "../maths.js";
import { spare } from "../spare.js";
import { when } from "../time.js";
import { cover } from "./darkDoor.js";
import { lightBook } from "./lightBook.js";
import { feeders, thing, trades } from "./lightControls.js";
import { distance, lightFloors, outside } from "./lightFloors.js";
import { Guide, parts } from "./lightGuide.js";
import { lightModel } from "./lightModel.js";
import { COLD, FLOOR, FULL, lookout, SITE, stands as open, stations } from "./lightPlan.js";
import { lightSounds } from "./lightSound.js";
import { lightSteam } from "./lightSteam.js";
import { alarm, events, refusals, state, wrecks } from "./lightWords.js";
import { LightWorks } from "./lightWorks.js";
// Running the first station with one's own hands. One walks about in the shed, looks at a thing, and
// takes hold of it. There is no panel: a word at the cursor tells what a thing is and how it stands, and
// the guide leads through a start from cold. The crew does what the visitor leaves alone. See lightControls.js
// for the things, lightGuide.js for the guide, and piledriver/driving.js for another place of this kind.
//
// The houses and the street lamps outside burn as this station does. So it stays as the visitor leaves
// it, for as long as that visitor is in the neighborhood.
const { atan2, hypot, min, round } = Math;
const EYE = 1.67, { night } = hours;
const RUN = 90, SEEN = 60, BUILD = 60, CLOSE = 3, AHEAD = 300, DRAWN = 170, GONE = 700; // metres: at work, seen from inside, built, drawn in every frame, built ahead, drawn at all, and given back to the crew
const NEAR = 0.9; // metres from where one stands for a thing
const TOOLS = ["coal", "oil"]; // the two that machinery/wield.js draws in the hand
const FULLY = 0.8; // cups that need no more oil
const stands = (year = when.now) => open(year);

export function running({ viewer, terrain, pose, canvas, reducedMotion, sound, api, dark = cover(viewer.scene) }) {
  const works = new LightWorks(), voices = lightSounds(sound), steam = engineSteam(viewer.scene), breathe = lightSteam(), guide = new Guide();
  const marks = guideMarks(viewer.scene), outline = guideOutline(viewer.scene), edge = guideEdge(), calls = offers(() => clock);
  let model = null, clock = 0, tick = 0, shown = 0, near = false, whole = false, away = Infinity, glance = 0;
  let on = false; // whether one is in the shed or on its roof
  let mine = false; // whether the visitor has had a hand in it
  let restless = 0; // seconds that the crew may still take to put everything right after a visitor
  let hand = null, waits = null, threw = 0, spaced = null, step = null, greeted = false;
  const eye = new T.Vector3(), eyes = () => eye.set(pose.x, pose.z + EYE, -pose.y);
  const ready = () => !!model?.ready, aloft = () => pose.z - FLOOR > lookout.z - 1.2;
  // The shovel and the oil can go with the cursor. This has to be here before the hands are.
  const tools = wielder({ viewer, canvas, material: () => model.metal, near: () => (on && ready() ? model : null), still: () => reducedMotion.matches });
  const walk = lightFloors(pose, { stands });

  function make() {
    model ??= lightModel(viewer.scene, SITE);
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
  // At a place that a link names, or up and down the ladder.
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
  const look = ([s, l], z, to) => { const [x, y] = outside(s, l); return [atan2(-to.z - y, to.x - x) - SITE.angle, clamp(atan2(to.y - FLOOR - z - EYE, hypot(to.x - x, to.z + y)), -1.25, 0.9)]; };
  const height = (q) => (q.roof ? lookout.z : 0);
  // Puts one down where a thing is to be had, facing it.
  function lead(q = goal()) {
    if (!q || !ready()) return;
    const [x, y] = outside(...q.at), z = height(q), at = model.nearest(q.id, new T.Vector3(x, FLOOR + z + EYE, -y), 0.5);
    if (!at) return;
    letGo();
    api.fly();
    const [to, side] = q.look ? outside(...q.look) : [];
    put([...q.at, z], look(q.at, z, q.look ? new T.Vector3(to, FLOOR + q.look[2], -side) : at));
  }
  function come() {
    if (on) return;
    on = true;
    guide.reset();
    card.open();
    advise();
    if (greeted || !works.crew.fire) return;
    greeted = true;
    say("Every electric lamp in Seattle hangs on this station, and its crew is at work. Take hold of what you like. Or press N, and start all of it yourself from cold.", 12);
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
    if (mine) say(works.volts > 20 && works.all ? "The station stays as you leave it. The crew takes it back when you leave the neighborhood." : "The lights stay off until you come back, or leave the neighborhood.", 6);
  }
  // Far away, or in another year. The crew has all of it again.
  function leave() {
    part();
    if (!mine) return;
    hush();
    mine = false;
    if (works.wrecked) works.mend();
    works.off = {};
    for (const id in trades) works.crew[id] = true;
    restless = 1500;
    clearWreck();
    api.invalidate();
  }
  function book() {
    api.still();
    letGo();
    openBook(lightBook, api.invalidate);
  }
  // Early in the morning, before anybody else is here.
  function coldStart() {
    closeManual();
    letGo();
    carry(null);
    mine = greeted = true;
    restless = 0;
    works.cold();
    works.off = {};
    if (aloft()) go("lightboiler");
    for (const id in trades) works.crew[id] = false;
    guide.reset();
    clearWreck();
    say(`Nobody has been here since last evening. The boiler is cold, and the neighborhood is dark. ${guiding.on ? "The guide shows you what comes first." : "G calls the guide, who shows you the whole way."}`, 10);
    if (ready()) model.show(works, clock, 0.2);
    advise();
    api.changed();
  }

  // --- Hands on the things. ---
  const place = (id) => () => {
    const { boiler } = model.parts;
    if (id === "coal") return boiler.coal();
    if (id === "door") return boiler.hearth();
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
    restless = 0;
    if (!trade || !works.crew[trade]) return;
    works.crew[trade] = false;
    guide.reset();
    const { name, crew } = trades[trade];
    say(`You have ${name} now, and the ${crew} steps back. A tag by the door calls that hand to work again.`, 6);
  }
  const no = (code) => { say(refusals[code] ?? refusals.whole); return false; };
  // The tender leaves a wire as somebody has thrown it, and still minds the volts.
  function wire(id, v) {
    works.ctl[id] = v;
    works.off[id] = !v;
  }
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
      if (hand === "coal") voices.strike("shovel", 0.8, MEETS); else voices.touch(id, 0.5);
      return true;
    }
    if (kind === "put") return bring(q);
    carry(null);
    if (id === "book") return book(), true;
    if (id === "ladder" || id === "hatch") { voices.touch(id); go(id === "ladder" ? "lookout" : "lightboard"); return true; }
    if (id.startsWith("tag-")) return call(id.slice(4));
    touch(q);
    if (kind === "slide") return true;
    if (kind === "wire") { const to = q.wire ?? id; wire(to, ctl[to] ? 0 : 1); voices.touch(to); if (q.roof) called(ctl[to], thing(to)); return true; }
    if (id === "tube") { const v = works.all ? 0 : 1; for (const f of feeders) wire(f.id, v); voices.touch(id); called(v); return true; }
    if (kind === "press") {
      const answer = works.act(id.replace(/\d$/, ""), q.n);
      if (answer !== true) return no(answer);
      voices.touch(id);
      if (id === "renew") say("The boy is off with the basket.");
      return true;
    }
    ctl[id] = ctl[id] ? 0 : 1;
    voices.touch(id);
    return true;
  }
  const called = (v, q) => say(works.volts < 40 ? "They have thrown it, but there is no current down there." : `“${q ? q.name.replace("Wire to", v ? "Light for" : "No light for") : v ? "All on" : "All off"}!”`, 3);
  // What one brings goes in here.
  function bring(q) {
    const { id } = q, wanted = hand && thing(hand).to.includes(id);
    if (id !== "door") {
      if (!wanted) return no("noCan");
      mine = true;
      const answer = works.act(q.n ? "cup" : id, q.n), last = min(works.engine.oil, ...works.machines.map((m) => m.oil)) > FULLY;
      if (answer !== true) return no(answer);
      voices.touch(id);
      tools.give(place(id), last);
      if (last) carry(null, true);
      return true;
    }
    touch(q);
    if (!wanted) { works.ctl.door = works.ctl.door ? 0 : 1; voices.touch(id); return true; }
    if (!works.ctl.door) { works.ctl.door = 1; voices.touch(id); }
    waits = hand;
    cast();
    return true;
  }
  // It goes in as soon as the leaves are out of the way.
  function cast() {
    if (!waits || waits !== hand || !works.ctl.door) return void (waits = null);
    if (works.boiler.door < 0.5) return;
    const what = waits, answer = works.act(what);
    waits = null;
    if (answer !== true) return no(answer);
    if (what === "coal") { threw = THROWN; tools.give(place("door")); } else if (what !== "rake") voices.touch(what);
    carry(null, true);
  }
  function call(trade) {
    const { name, crew } = trades[trade], back = (works.crew[trade] = !works.crew[trade]);
    mine = true;
    restless = 0;
    guide.reset();
    if (back && trade === "board") works.off = {};
    for (const id of ["bar", "blow"]) works.ctl[id] = 0;
    voices.touch("tag");
    say(back ? `The ${crew} gets up, and takes ${name}.` : `The ${crew} sits down on the coal. ${name[0].toUpperCase() + name.slice(1)}: that is you now.`, 5);
    return true;
  }
  // A slide goes by a share of its way, or without one by a notch, back with Shift.
  function pull(q, more, back) {
    const { ctl } = works, was = ctl[q.id], [a, b] = q.range;
    ctl[q.id] = clamp(more === null ? (round(was / q.notch) + (back ? -1 : 1)) * q.notch : was + more * (b - a) * (q.fine ?? 1), a, b);
    if (more === null || round(ctl[q.id] * 12) !== round(was * 12)) voices.touch(q.id, 0.4);
    api.invalidate();
  }
  function letGo() {
    if (spaced) use(spaced, false);
    spaced = null;
    grips.let();
    for (const id of ["bar", "blow"]) if (!works.crew[thing(id).trade]) works.ctl[id] = 0;
  }
  // What there is to take hold of from where one stands.
  const find = (id) => { const q = thing(id); return q && !!q.roof === aloft() ? q : null; };
  const doing = { coal: "Throw it in.", wood: "Lay it on the grate.", match: "Light the fire.", rake: "Break up the clinker.", oil: "Fill it." };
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
    step = guiding.on && on ? guide.next(works, hand, aloft()) : null;
    const q = ready() && goal();
    card.show(hidden() ? null : step, !!q && far(q));
  }
  const unmark = () => { marks.hide(); outline.show([]); edge.show(null); };
  function mark() {
    const q = on && ready() && !hidden() && !works.wrecked ? goal() : null;
    if (!q) return unmark();
    const at = model.nearest(q.id, eyes(), 0.5), has = grips.holding === q || spaced === q, beat = reducedMotion.matches ? 0 : clock, there = !far(q), [x, y] = outside(...q.at);
    marks.show({ thing: has || there ? null : at.clone().setY(at.y + 0.22), floor: there ? null : new T.Vector3(x, FLOOR + height(q), -y) }, beat, eye);
    outline.show(model.shapes(q.id), beat);
    edge.show(has ? null : at, viewer.camera, q.name);
  }

  // --- What there is to say. ---
  const { say, word, hush } = crew({ clock: () => clock, mute: () => works.wrecked && on, advice: () => on && alarm(works) });
  function hear() {
    for (const [type, detail] of works.take()) {
      if (type === "stoke" && threw) { voices.strike("cast", 0.9, threw); threw = 0; } else voices.hear(type);
      if (type === "wreck" && mine) mourn();
      else if (on) { const text = events(works, type, detail); if (text) say(text, 6); }
    }
  }
  function mourn() {
    letGo();
    carry(null);
    const mend = () => { works.mend(); clearWreck(); guide.reset(); api.changed(); };
    wreckNote(wrecks[works.wrecked.what], ["Mend it and go on", mend], ["Leave it to the crew", () => { mend(); works.off = {}; for (const id in trades) works.crew[id] = true; restless = 1500; mine = false; }]);
  }
  // The town burns as the station does, for as long as it is not the crew's business alone.
  function light(dt) {
    if (!mine && restless > 0) restless = works.well ? 0 : restless - dt;
    if (!mine && !(restless > 0)) {
      if (glance === Infinity) return false;
      glance = Infinity;
      steady();
      return true;
    }
    if (glance === Infinity) glance = 0;
    if ((glance -= dt) > 0) return false;
    glance = viewer.software ? 0.4 : 0.05;
    return shine((id) => works.mains.light(id));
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
      go(id === COLD ? "lightboiler" : id);
      if (id === COLD) coldStart();
    },
    // One walks to a thing in the shed that is out of reach, and into the shed from the street.
    pick(hit) {
      if (on && ready() && hit) {
        const from = viewer.camera.position, q = grips.far({ origin: from.clone(), direction: hit.point.clone().sub(from).normalize() });
        if (q) { lead(q); return true; }
      }
      if (on || !partOf(hit, model?.group) || landing(hit, terrain())) return false;
      calls.make("Go into the electric light station", () => go("lightdoor"));
      return true;
    },
    step(dt, now) {
      const its = stands(), off = (away = distance(pose.x, pose.y, pose.z)), here = its && !pose.photo && off < DRAWN;
      near = false;
      if (model) model.group.visible = here && off < SEEN && ready();
      dark.visible = its && !model?.group.visible;
      if (!its || off > GONE) leave();
      if (!its) restless = 0;
      const reading = !!document.querySelector("dialog[open]"), lively = its && !reading && (on || mine || restless > 0 || (off < RUN && !reducedMotion.matches));
      if (lively) { works.step(dt); if (waits) cast(); hear(); }
      let moved = !reading && light(dt);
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
        model.parts.fittings.sky(0.9 - 0.5 * night.value);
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
