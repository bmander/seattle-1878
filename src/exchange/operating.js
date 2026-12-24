import * as T from "three";
import { beckon, code, crewWord, gaugeRow, hands, make, panelRows } from "../machinery/hands.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { landing } from "../hop.js";
import { clamp, wrap } from "../maths.js";
import { spare } from "../spare.js";
import { when } from "../time.js";
import { exchangeBook, listBook } from "./exchangeBook.js";
import { controls, named, plain, thing } from "./exchangeControls.js";
import { distance, exchangeFloors, inside, outside } from "./exchangeFloors.js";
import { exchangeFront, lived } from "./exchangeFront.js";
import { handbook } from "./exchangeHandbook.js";
import { closeScan, openScan } from "./scanBook.js";
import { pictureOf, scan, scans } from "./scans.js";
import { exchangeModel } from "./exchangeModel.js";
import { END, FLOOR, LINES, OPENED, PAIRS, SIT, SITE, START, stations } from "./exchangePlan.js";
import { exchangeSounds } from "./exchangeSound.js";
import { advice, events, readings, refusals } from "./exchangeWords.js";
import { Exchange } from "./exchangeWorks.js";
// Working the switchboard of the telephone exchange: the chair, the panel below, the plugs in
// the hand, and the operator, who does it all while the visitor only looks. The way of
// power/tending.js. The other place in the room is the shelf, where one stands and takes a book.
const { abs, cos, hypot, max, min, sin } = Math;
const $ = (id) => document.getElementById(id);
const RUN = 40, SEEN = 32, BUILD = 40, CLOSE = 3, AHEAD = 150, FRONT = 260; // metres from the room: at work, seen from inside, built, drawn in every frame, built ahead, its front built
const REACH = 0.34; // how far one can lean from the chair
const UP = [1.35, 2.2, 0]; // where one stands after getting up
const [chair, shelf] = stations;
const stands = (year = when.now) => year >= START && year < END;
// The directory of 1887 has the second name. The first is remembered.
const operator = () => (when.now < 1885 ? "Miss Harriett Hanson is remembered as the first operator here." : when.now > 1886.5 ? "The directory of 1887 has Miss Alma B. Estabrook at this board." : "The operator does the work.");

export function operating({ viewer, terrain, pose, canvas, reducedMotion, sound, api }) {
  const exchange = new Exchange(), voices = exchangeSounds(sound), floors = exchangeFloors(pose, { stands });
  let model = null, front = null, at = null, inputs = new Map(), held = new Set(), lean = [0, 0];
  let notice = null, clock = 0, tick = 0, called = 0, shown = 0, near = false, open = true, jack = null;
  const state = { point: null, hand: null, lift: 0, crank: 0 }; // what the model shows of the hands

  // The room is made ahead while the eye rests not far away, with its shaders.
  spare.add({
    waiting: () => !model?.ready && stands() && distance(pose.x, pose.y, pose.z) < AHEAD,
    soon: () => false,
    work() {
      model ??= exchangeModel(viewer.scene, SITE);
      model.grow();
      if (!model.ready) return;
      model.show(exchange, clock, 0, state);
      viewer.prepare();
    },
  });

  // --- Sitting down and getting up. ---
  function put([s, l, z], look) {
    const [x, y] = outside(s, l);
    Object.assign(pose, { x, y, z: FLOOR + z });
    if (look) Object.assign(pose, { yaw: SITE.angle + look[0], pitch: look[1] });
    api.spot(x, y);
    api.changed();
  }
  function take(place = chair) {
    if (pose.photo || !stands() || at) return;
    model ??= exchangeModel(viewer.scene, SITE);
    while (model.grow());
    held.clear();
    grips.let();
    api.still();
    api.zoom(place === chair ? 0.68 : 1.15);
    at = place;
    lean = [0, 0];
    api.fly();
    put(place.at, place.look);
    panel();
    document.querySelector("main").classList.add("aboard");
    beckon(offer, "");
    if (place === shelf) return say("Four books of the time, as they were scanned. Take one. (1 to 4)", 7);
    exchange.next = min(exchange.next, 2.5);
    say(`${operator()} Watch, or touch anything, and the board is yours. How to work it is in the book. (U)`, 9);
  }
  function letGo() { exchange.ctl.ringA = exchange.ctl.ringB = state.crank = 0; }
  function leave(quiet = false) {
    if (!at) return;
    letGo();
    exchange.crew = true;
    const was = at;
    at = jack = null;
    state.hand = state.point = null;
    held.clear();
    grips.let();
    closeScan();
    closeManual();
    document.querySelector("main").classList.remove("aboard");
    $("cab").hidden = true;
    notice = null;
    crewWord(say, "");
    if (stands() && was === chair) put(UP);
    api.zoom(1);
    api.forget("station");
    api.changed();
    if (!quiet) called = clock + 1.5;
  }

  // --- The panel. ---
  function panel() {
    const box = $("cab");
    box.hidden = false;
    box.classList.toggle("folded", !open);
    if (at === shelf) {
      inputs = new Map();
      jack = null;
      const row = make("div", { className: "switches" });
      scans.forEach((b, i) => row.append(make("button", { title: thing("scan-" + b.id).does, onclick: () => leaf(b) }, make("span", { textContent: `${b.title}, ${b.year.split(", ").at(-1)}` }), make("kbd", { textContent: i + 1 }))));
      box.replaceChildren(make("div", { className: "cabHead" }, make("strong", { textContent: "The bookshelf" }), make("div", { className: "gauges" }), make("div", { className: "cabTools" },
        make("button", { title: "Sit down at the board.", onclick: change }, make("span", { textContent: "To the board" }), make("kbd", { textContent: plain.shelf.keys[0] })), make("button", { title: "Go on through the room.", onclick: () => leave() }, make("span", { textContent: "Step away" }), make("kbd", { textContent: "E" })))), make("div", { className: "cabBody" }, row));
      return;
    }
    const rows = panelRows(controls.filter((c) => c.id !== "number"), { set() {}, work, text: (c, v) => c.unit(v) });
    inputs = rows.inputs;
    const gauges = make("div", { className: "gauges" });
    readings(exchange).forEach((_, i) => gauges.append(gaugeRow(inputs, i, "")));
    // The number of a line, by the keys.
    jack = make("input", { type: "text", inputMode: "numeric", maxLength: 3, title: plain.number.does, autocomplete: "off" });
    jack.setAttribute("aria-label", plain.number.name);
    rows.slides.append(make("label", { className: "byNumber" }, make("div", {}, make("span", { textContent: plain.number.name }), make("kbd", { textContent: plain.number.keys[0] })), jack));
    const fold = make("button", { className: "plain", textContent: open ? "Hide panel" : "Show panel", onclick: () => { open = !open; box.classList.toggle("folded", !open); fold.textContent = open ? "Hide panel" : "Show panel"; fold.setAttribute("aria-expanded", open); fold.blur(); } });
    fold.setAttribute("aria-expanded", open);
    const button = (id, label = plain[id].name) => make("button", { title: plain[id].does, onclick: () => work(id, true) }, make("span", { textContent: label }), make("kbd", { textContent: plain[id].keys[0] }));
    box.replaceChildren(
      make("div", { className: "cabHead" }, make("strong", { textContent: "The exchange" }), gauges, make("div", { className: "cabTools" }, button("manual"), fold, button("leave"))),
      make("div", { className: "cabBody" }, rows.slides, rows.switches));
    refresh();
  }
  const value = (id) => ({ crew: exchange.crew, listen: exchange.pair.cam })[id] ?? exchange.ctl[id] ?? 0;
  function refresh() {
    for (const c of controls) inputs.get(c.id)?.(value(c.id));
    readings(exchange).forEach(([name, text], i) => inputs.get("read-" + i)?.(String(text), name));
  }
  const still = () => { api.still(); held.clear(); letGo(); };
  const read = (book) => { still(); openBook(book, api.invalidate); };
  // A book from the shelf, at a picture of the scan or where one last read.
  const leaf = (book, picture) => { still(); openScan(book, { at: picture, sound: () => voices.strike("page", 0.7), onClose: api.invalidate }); };
  // The printed rules point into the scans: data-act="lockwood 84", or "meetings 96 1889".
  const rules = { ...handbook, act(where) { const [id, page, year] = where.split(" "); leaf(scan(id), pictureOf(scan(id), +page, year)); } };
  // From the board to the shelf and back.
  function change() {
    const to = at === shelf ? chair : shelf;
    leave(true);
    take(to);
  }

  // --- Hands. ---
  // Whoever touches the board has it.
  function mine() {
    if (!exchange.crew) return;
    exchange.crew = false;
    letGo();
    exchange.hand.ring = 0;
    say("The board is yours. Y gives it back to the operator.", 4);
  }
  const answer = (result) => { if (result !== true) say(refusals[result] ?? ""); return result === true; };
  // A plug goes into the jack of line n: the one in the hand, or else the next of the pair.
  function into(n) {
    const line = exchange.lines[n];
    if (line.plug && !state.hand) return answer(exchange.pull(...line.plug));
    let [i, end] = state.hand ? [parseInt(state.hand), state.hand.at(-1)] : [exchange.ctl.pair, null];
    if (!end) {
      const pair = exchange.pairs[i];
      if (pair.a && pair.b) { i = exchange.free(); if (!i) return answer("full"); }
      end = exchange.pairs[i].a ? "b" : "a";
    }
    if (answer(exchange.plug(i, end, n))) state.hand = null;
  }
  function work(id, down) {
    const { what, n, end } = named(id), { ctl } = exchange;
    if (!at) return;
    api.invalidate();
    // What is held, and let go.
    const ring = what === "key" ? (end === "a" ? "ringA" : "ringB") : ["ringA", "ringB"].includes(id) ? id : null;
    if (ring) {
      if (!down) { ctl[ring] = 0; return; }
      mine();
      if (n) ctl.pair = n;
      voices.strike("key");
      ctl[ring] = 1;
      if (!exchange.pair[ring === "ringA" ? "a" : "b"]) say(refusals.nobody);
      return;
    }
    if (id === "crank") return void (state.crank = down ? 1 : 0);
    if (!down) return;
    if (id === "leave") return leave();
    if (id === "shelf") return change();
    if (id.startsWith("scan-")) return leaf(scan(id.slice(5)));
    if (id === "manual" || id === "ledger") return read(exchangeBook);
    if (id === "handbook" || id === "books") return read(rules);
    if (id === "list") return read(listBook);
    if (id === "crew") {
      exchange.crew = !exchange.crew;
      letGo();
      state.hand = null;
      return say(exchange.crew ? "The operator takes the board again." : "The board is yours.");
    }
    if (id === "traffic" || id === "asks") {
      const { steps } = plain[id], next = clamp(ctl[id] + down, steps[0], steps.at(-1));
      if (id === "traffic") exchange.next = min(exchange.next, 6);
      return void (ctl[id] = next);
    }
    if (id === "night" || id === "bell") { ctl.night = ctl.night ? 0 : 1; voices.strike("cam", 0.5); return; }
    if (what === "receiver") return;
    mine();
    if (id === "pair") return void (ctl.pair = ((ctl.pair - 1 + (down === true ? 1 : down) + PAIRS) % PAIRS) + 1);
    if (what === "jack") return into(n);
    if (what === "drop") return answer(exchange.raise(n));
    if (what === "off") return answer(exchange.raiseOff(n));
    if (what === "cam") return exchange.cam(n);
    if (what === "plug") {
      ctl.pair = n;
      if (exchange.pairs[n][end]) return exchange.pull(n, end);
      state.hand = state.hand === n + end ? null : n + end;
      return voices.strike("pull", 0.4);
    }
    if (id === "number") return void (open ? (jack.focus(), jack.select()) : say("Show the panel first."));
    if (id === "answer") {
      const [first] = exchange.waiting, i = exchange.free();
      if (!first || !i) return say(refusals[first ? "full" : "none"]);
      exchange.plug(i, "a", first.from);
      exchange.raise(first.from);
      return exchange.cam(i, true);
    }
    if (id === "speak" || id === "transmitter") return answer(exchange.say());
    if (id === "engaged" || id === "away") return answer(exchange.say(id));
    if (id === "listen") return exchange.cam(ctl.pair);
    if (id === "pull") { state.hand = null; return answer(exchange.clear(ctl.pair)); }
    if (id === "raise") {
      // Only what has been seen to. The others still call.
      let some = false;
      for (const line of exchange.lines) if (line.drop && line.call?.state !== "calling") some = exchange.raise(line.n);
      for (const pair of exchange.pairs) if (pair.off) some = exchange.raiseOff(pair.i);
      if (!some) say(exchange.waiting.length ? "Those that are down still wait for an answer." : refusals.up);
    }
  }
  function byNumber() {
    const n = +jack.value;
    jack.value = "";
    jack.blur();
    if (!(n >= 1 && n <= LINES)) return say(refusals.nothing);
    mine();
    const { pair } = exchange;
    state.hand = null;
    answer(exchange.plug(pair.i, pair.a ? "b" : "a", n));
  }

  function key(e, down) {
    if (!at) return false;
    const k = e.key.toLowerCase(), c = controls.find((q) => q.keys.some((x) => code(x) === k) && (at === chair || ["shelf", "leave"].includes(q.id)));
    if (!down) {
      held.delete(k);
      held.delete("look" + k);
      if (c?.kind === "hold") { work(c.id, false); e.preventDefault(); }
      return true;
    }
    if (pose.photo || e.metaKey || e.altKey || e.ctrlKey || document.querySelector("dialog[open]")) return false;
    if (e.target.closest?.("#settings")) return false;
    if (e.target === jack) {
      if (k === "enter") byNumber();
      else if (k === "escape") jack.blur();
      else if (k.length === 1 && !/\d/.test(k)) e.preventDefault();
      return true;
    }
    if (e.shiftKey && k.startsWith("arrow")) { held.add("look" + k); e.preventDefault(); return true; }
    if (c || ["w", "a", "s", "d"].includes(k) || k.startsWith("arrow")) {
      e.preventDefault();
      if (e.target instanceof HTMLElement && e.target.closest("#cab")) e.target.blur();
    }
    if (["w", "a", "s", "d"].includes(k)) { held.add(k); api.invalidate(); return true; }
    if (c?.kind === "dial") { work(c.id, code(c.keys[0]) === k ? 1 : -1); return true; }
    if (e.repeat) return true;
    if (c) work(c.id, true);
    else if (at === shelf && /^[1-4]$/.test(k)) leaf(scans[k - 1]);
    else if (at === shelf) return k !== "escape";
    else if (/^\d$/.test(k)) { mine(); exchange.ctl.pair = +k || 10; api.invalidate(); }
    else if (k === "h") $("cab").hidden = !$("cab").hidden;
    else if (k === "escape" && state.hand) { state.hand = null; api.invalidate(); }
    else if (k === "escape") return false;
    return true;
  }
  const grips = hands({
    viewer, canvas, control: thing, work,
    model: () => (at && model && !pose.photo ? model : null),
    pull() {},
    point(name) { state.point = name; },
    invalidate: api.invalidate, far: 2.6,
  });

  // --- What is said. ---
  function say(text, hold = 4.5) {
    notice = text ? { text, until: clock + hold } : null;
    word();
  }
  function word() {
    crewWord(say, notice && notice.until > clock ? notice.text : at === shelf ? "Take a book." : at ? (exchange.crew ? "The operator has the board. Touch anything to take it." : advice(exchange)) : "");
  }
  function hear() {
    for (const [type, detail] of exchange.take()) {
      voices.hear(type, detail);
      if (at !== chair) continue;
      const text = events(type, detail);
      if (!text) continue;
      say(text, type === "ask" ? 7 : 4.5);
      // The tune of what is said, for the ear.
      const words = /“(.*)”/.exec(text), line = /^Line (\d+)/.exec(text);
      if (words) voices.speak(words[1], line ? +line[1] : 0);
    }
  }

  // In the chair one can lean forward, back and to the sides.
  function ride(dt) {
    const k = (x) => +held.has(x), f = k("w") - k("s"), r = k("d") - k("a");
    if (f || r) {
      const c = cos(pose.yaw), s = sin(pose.yaw), q = (dt * 0.5) / max(1, hypot(f, r));
      lean = [clamp(lean[0] + q * (c * f + s * r), -REACH, REACH * 0.8), clamp(lean[1] + q * (s * f - c * r), -REACH, REACH)];
      const [x, y] = outside(at.at[0] + lean[0], at.at[1] + lean[1]);
      Object.assign(pose, { x, y, z: FLOOR + at.at[2] + (at === chair ? 0.25 * min(0, lean[0]) : 0) });
      api.invalidate();
    }
    const turn = k("lookarrowleft") - k("lookarrowright"), nod = k("lookarrowup") - k("lookarrowdown");
    if (turn || nod) api.rotate(pose.yaw + turn * dt * 1.5, clamp(pose.pitch + nod * dt, -1.3, 1.32));
  }
  function offer(there, passing = false) {
    if (!passing) called = clock + 8;
    else if (clock < called) return;
    beckon(offer, !there || at ? "" : there === shelf ? "Look at the books" : "Work the switchboard", () => take(there));
  }
  // The place that is near, or null.
  const beside = () => {
    const [s, l] = inside(pose.x, pose.y), off = (p) => hypot(s - p.at[0], l - p.at[1]) + 0.25 * abs(wrap(pose.yaw - SITE.angle - p.look[0]));
    return off(shelf) < 0.75 ? shelf : off(chair) < 2.1 ? chair : off(shelf) < 1.4 ? shelf : null;
  };

  return {
    exchange, take, leave, key, stands,
    extend: floors.extend,
    get model() { return model; },
    get aboard() { return at; },
    get lively() { return near; },
    get within() { return stands() && distance(pose.x, pose.y, pose.z) === 0; },
    release() { held.clear(); letGo(); },
    has: (id) => stations.some((p) => p.id === id),
    show(id) {
      if (!stands()) when.set(OPENED);
      take(stations.find((p) => p.id === id));
    },
    // A click on the board from the floor.
    pick(hit) {
      let o = hit?.object;
      while (o && o !== model?.group) o = o.parent;
      if (!o || landing(hit, terrain())) return false;
      const [s, l] = inside(hit.point.x, -hit.point.z);
      if (hypot(s - chair.at[0], l - chair.at[1]) < 1.6) offer(chair);
      else if (hypot(s - shelf.at[0], l - shelf.at[1]) < 1) offer(shelf);
      return true;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      const its = stands(), far = distance(pose.x, pose.y, pose.z), here = its && !pose.photo && far < 90;
      if (!its && at) leave();
      near = false;
      if (model) model.group.visible = here && far < SEEN && model.ready;
      if (!front && far < FRONT && lived(when.now)) front = exchangeFront(viewer.scene);
      front?.show(when.now, its, !!model?.group.visible);
      const heard = (t) => voices.update(exchange, model?.ready ? model : null, t, { far, seated: at === chair });
      if (!here) { heard(dt); beckon(offer, ""); return false; }
      if (!model && far < BUILD) model = exchangeModel(viewer.scene, SITE);
      if (model && far < BUILD && model.grow()) {
        if (model.ready) model.show(exchange, clock, 0, state);
        return true;
      }
      if (document.querySelector("dialog[open]")) { heard(0); return false; }
      clock += dt;
      const lively = at || (far < RUN && !reducedMotion.matches);
      let moved = false;
      shown += dt;
      if (at) ride(dt);
      if (lively) {
        exchange.step(dt);
        hear();
        near = far < CLOSE;
      }
      const due = now >= tick, seen = model?.ready && far < SEEN;
      if (lively && seen && ((near && !viewer.software) || due)) {
        state.lift = at === chair && exchange.pairs.some((p) => p.cam) ? 1 : 0;
        model.cranked = state.crank;
        model.show(exchange, clock, min(0.2, shown), state);
        shown = 0;
        moved = !!at || !viewer.software;
      }
      if (due) {
        tick = now + (viewer.software ? 250 : 70);
        word();
        if (at) refresh();
        else offer(far < 1 && !document.querySelector("dialog[open]") ? beside() : null, true);
      }
      if (seen && far < 12 && model.shade(viewer.software ? 40 : 5, dt)) moved = true;
      heard(dt);
      return moved;
    },
  };
}
