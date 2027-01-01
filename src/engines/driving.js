import * as T from "three";
import { cabControls, coldly } from "./cabControls.js";
import { engineSounds, strikesFor } from "./engineSound.js";
import { MPH, psi, YARD } from "./engines.js";
import { decimal, when } from "../time.js";
import { handful } from "../machinery/firewood.js";
import { gaugeRow, hands, make, panelRows } from "../machinery/hands.js";
import { closeManual } from "../machinery/manual.js";
import { clamp, wrap } from "../maths.js";
import { atLevers, byKey, clearPanel, clearWreck, crew, elsewhere, folding, keyboard, offers, push, showPanel, tool, wreckNote } from "../machinery/post.js";
import { lookRound, shift, stepDown } from "../machinery/seat.js";
import { engineSteam } from "../machinery/steam.js";
import { MEETS, THROWN, wielder } from "../machinery/wield.js";
import { drawable } from "../spare.js";
import { trackBoard } from "../rails/board.js";
import { refusals, thrown } from "../rails/words.js";
import { trains } from "./trains.js";
// Riding and driving the engines: the way up into the cab and down again, and the steps in it.
// There the levers are a place to work at like any in a house, with hands on them, the panel for
// touch and eye, and what the crew has to say. An engine that is worked by hand (byHand in engines.js) has
// no panel, no plan and no keys. There one takes hold of the things, and does on the ground what is done there.
const { abs, min, max, sin, round, hypot } = Math;
const $ = (id) => document.getElementById(id);
const GAP = 0.13; // seconds that a pull at the whistle cord lasts at the least, and that lie between two
const STRAY = 10; // metres that one may walk on until she has her cab, and still get aboard
const wrecks = {
  head: ["A cylinder head is gone", "Water does not squeeze. It gathered in the cold cylinders and the piston drove it through the front cover. Open the cylinder cocks before you start, and leave them open until dry steam blows."],
  track: ["Off the road", "She took the curve too fast and left the rails. Shut off early, and call the brakemen before the curve, not in it."],
  block: ["A hard stop", "She ran into what stood at the end of the road. Shut off a long way out, blow one short whistle for the brakes, and come in at a walk."],
  plug: ["The plug has melted", "The water fell below the crown of the firebox. The soft plug in it melted, as it was made to, and the steam has put out the fire. It saved the boiler, and you with it."],
};

// town is what there is to drive: the trains of 1878, or those of later years, see src/rails/later.js.
export function driving({ viewer, city, terrain, pose, canvas, reducedMotion, sound, api }, town = trains(viewer.scene, city.place, (x, y) => terrain().height(x, y), {
  async ready() {
    await drawable(viewer);
    api.invalidate();
  },
})) {
  const steam = engineSteam(viewer.scene), voices = engineSounds(sound);
  let awaited = null; // the engine that one is about to board, until she has her cab
  let aboard = null, at = false, controls = [], held = new Set(), look = 0; // at: the levers are within reach
  const me = {};
  const calls = offers(() => clock, true), fold = folding();
  let seat = [0, 0], blasts = [], tick = 0, clock = 0, prodded = 0;
  let inputs = new Map();
  // The scoop goes with the cursor. This has to be here before the hands are. threw: seconds after which the
  // coal is heard that one has thrown, and the same shovelful is not heard once more.
  const tools = wielder({ viewer, canvas, material: () => aboard.model.metal, near: () => at && aboard ? aboard.model : null, still: () => reducedMotion.matches });
  let threw = 0;
  // Without a panel: what one carries, "fuel" or "match", how it looks, since when the whistle cord is pulled,
  // and the lever that the space bar moves. guided: only as far as the guide wants it.
  let hand = null, both = null, cord = null, spaced = null;
  const bare = () => !!aboard?.spec.byHand;
  // Who runs a railway with her as a business, and knows of all that happens on it: see src/lakeline/lineWork.js.
  let partner = null;
  const mine = (train) => (partner && train === partner.train ? partner : null);
  const { vehicles } = viewer.terrain;
  viewer.terrain.vehicles = (x, y) => vehicles?.(x, y) || town.here() && town.fills(x, y) && town.fills(x, y, terrain().height(x, y)) && !town.fills(pose.x, pose.y);

  // --- The way aboard. Nothing on the page tells of it. One walks up to an engine. ---
  function restart(train) {
    town.restart(train, clock);
    api.invalidate();
  }
  // From afar, or by a link, one waits until she has a cab. In the later years ready() makes it at once.
  // Whoever has walked on from the place where it was offered stays there.
  async function board(train, from) {
    if (pose.photo || !town.here() || train.gone) return;
    if (town.fetch && !train.model.cab) {
      awaited = train;
      await town.fetch(train, true);
      if (awaited !== train) return;
      awaited = null;
      if (from && hypot(pose.x - from[0], pose.y - from[1]) > STRAY) return;
      if (!train.model.cab || pose.photo || !town.here() || train.gone) return;
    }
    awaited = null;
    climb(train);
  }
  function climb(train) {
    if (aboard) leave(true);
    api.still();
    aboard = train;
    train.aboard = true;
    town.ready?.(train);
    town.bounds(train);
    town.put(train, clock, 1);
    seat = [...train.model.cab.eye];
    look = train.yaw;
    api.fly();
    ride(0);
    Object.assign(pose, { yaw: train.yaw - 0.06, pitch: -0.36 });
    api.zoom(0.78);
    calls.ride(true, { timed: bare() });
    attend();
    mine(train)?.boards();
    say(train.loco.wrecked ? "" : train.loco.firingUp ? "A cold boiler. There is wood in the box behind you, and water up to the middle of the glass." : `Welcome aboard. The rule book is on the table to your left. (U)`, 7);
    if (train.loco.wrecked) mourn(train);
    api.changed();
  }
  // Whether the levers are within reach of where one stands in the cab.
  function attend() {
    const now = !!aboard && atLevers(seat, aboard.model.cab.eye, at);
    if (now === at) return;
    if (at) release(), tools.back();
    at = now;
    if (at && bare()) { controls = cabControls(aboard.spec); return; }
    if (at) panel(aboard);
    else clearPanel(me);
    if (at) plan.open(aboard);
    else plan.close();
  }
  function release() {
    held.clear();
    grips.let();
    cord = spaced = null;
    if (aboard && !blasts.length) aboard.loco.ctl.whistle = 0;
  }
  function walk(f, r, dt) {
    seat = shift(seat, [f, r], pose.yaw - aboard.yaw, dt, aboard.model.cab);
    ride(0);
    attend();
    api.invalidate();
  }
  // Step down on the nearest ground beside the cab, or walk the ties back to some.
  function leave(quiet = false) {
    awaited = null;
    if (!aboard) return;
    release();
    const train = aboard, { loco, spec, model } = train, { line } = loco;
    tools.drop();
    hand = null;
    both?.show(null, eye, 0, 0, clock);
    model.lend?.(false);
    // A hired engineer has her then, and whoever has had the fire keeps it.
    if (!train.man) loco.secure(!!mine(train));
    voices.strike(train, "latch", 0.6);
    const here = loco.s - (spec.body ?? spec.length) + model.cab.step;
    const best = stepDown({
      at: (d) => [...line.at(here + d), line.heading(here + d)], terrain: terrain(), fills: town.fills,
      outs: [2.6, -2.6, 2.1, -2.1, 3.4, -3.4, 1.75, -1.75],
    });
    train.aboard = false;
    aboard = null;
    attend();
    blasts = [];
    closeManual();
    clearWreck();
    viewer.headlight(null);
    calls.ride(false);
    hush();
    api.zoom(1);
    api.forget("engine");
    api.changed();
    if (quiet) return;
    api.fly();
    if (best) {
      // From far off, look back to where she stands.
      const [x, y] = line.at(here), [u, v] = best.at;
      api.stand(best.at, best.far > 8 ? Math.atan2(y - v, x - u) : best.to);
      if (best.far > 8) say("There was no ground to step down to, so you walked the ties back to this.", 6);
    }
    else api.stand(null);
  }
  const climbDown = () => {
    if (!aboard) return;
    if (abs(aboard.loco.v) > 0.3) return say("Not while she is moving. Bring her to a stand first.");
    leave();
  };

  // --- The panel. ---
  function panel(train) {
    controls = cabControls(train.spec);
    const rows = panelRows(controls, {
      set, work,
      text: (c, v) => c.id === "reverse" ? (abs(v) < 0.05 ? "mid" : `${v > 0 ? "ahead" : "astern"} ${round(train.loco.cutoff * 100)}%`) : v < 0.01 ? (c.id === "throttle" ? "shut" : "off") : round(v * 100) + "%",
    });
    inputs = rows.inputs;
    for (const [n, text] of [[1, "Call car brakes on"], [2, "Call car brakes off"]]) {
      rows.switches.append(tool(text, n, (e) => { signal(n); e.currentTarget.blur(); }, { title: n === 1 ? "One short whistle" : "Two short whistles" }));
    }
    const gauge = (id, name) => gaugeRow(inputs, id, name);
    showPanel(me,
      make("div", { className: "cabHead" }, make("strong", { textContent: train.spec.name }),
        make("div", { className: "gauges" }, gauge("steam", "Steam, lb"), gauge("water", "Glass"), gauge("speed", "Speed, by eye"), gauge("cars", "Car brakes"),
          gauge("load", "Cars"), Object.assign(gauge("switch", "Next switch"), { className: "wide" })),
        make("div", { className: "cabTools" },
          tool("Manual", "U", () => book()), fold.button($("cab")))),
      slate(),
      make("div", { className: "cabBody" }, rows.slides, rows.switches));
    refresh();
  }
  const plan = trackBoard({ say: (text) => say(text), stir: api.invalidate });
  // What to do next, chalked up by the crew.
  function slate() {
    const text = make("span");
    inputs.set("slate", (v) => { if (text.textContent !== v) { text.textContent = v; text.parentNode.hidden = !v; } });
    return make("p", { className: "slate", hidden: true }, make("small", { textContent: "Next" }), text);
  }
  const barWay = (loco) => (abs(loco.ctl.reverse) < 0.05 ? 0 : Math.sign(loco.ctl.reverse));
  function yardGauges({ yard, loco }) {
    const cars = [...loco.behind, ...loco.before], full = cars.filter((c) => c.load > 0.5).length, apart = [[loco.behind.length, "behind"], [loco.before.length, "ahead"]].filter(([n]) => n);
    inputs.get("read-load")(!cars.length ? "none" : !loco.spec.cars ? apart.map((q) => q.join(" ")).join(", ") : !full ? `${cars.length} empty` : full === cars.length ? `${full} loaded` : `${full} of ${cars.length} loaded`);
    const next = yard.next(barWay(loco));
    inputs.get("read-switch")(next ? `${round(abs(next.far) / YARD)} yds ${next.far > 0 ? "ahead" : "behind"}, ${yard.to(next.sw)}` : "far off");
    inputs.get("slate")(loco.wrecked ? "" : yard.order());
  }
  function refresh() {
    const { loco } = aboard;
    yardGauges(aboard);
    plan.show();
    for (const c of controls) inputs.get(c.id)?.(value(c.id));
    inputs.get("read-steam")(`${round(loco.pressure / psi)}`);
    inputs.get("read-water")(loco.level <= 0 ? "empty" : loco.level >= 1 ? "full" : `${round(loco.level * 100)}%`);
    inputs.get("read-speed")(abs(loco.v) < 0.05 ? "standing" : `${abs(loco.v * MPH).toFixed(abs(loco.v) < 4 ? 1 : 0)} mph`);
    inputs.get("read-cars")(!loco.crewed ? "uncoupled" : abs(loco.brakes - loco.brakesTo) > 0.05 ? (loco.brakesTo ? "winding on" : "letting off") : loco.brakes > 0.5 ? "on" : "off");
  }
  const book = async () => {
    api.still();
    held.clear();
    // The words come with the first book that is opened. By then the engineer may have climbed down.
    const { spec, loco, yard } = aboard, { openManual } = await import("./ruleBook.js");
    if (aboard?.spec !== spec) return;
    // An engine that goes wherever there are rails has the road before her that the switches make.
    const road = aboard.paper ?? { ...spec, front: loco.s, limits: [0, loco.line.length], ends: ["behind you", "ahead of you"] };
    openManual(road, { line: aboard.line ?? loco.line, yard: yard.plan, onClose: api.invalidate });
  };

  // --- Hands on the controls. ---
  const value = (id) => {
    const { loco } = aboard, { ctl } = loco;
    if (id.startsWith("feed")) return ctl.feeds[+id[4]];
    if (id === "damper") return ctl.damper > 0.5 ? 1 : 0;
    if (id === "fireman") return loco.fireman;
    return ctl[id];
  };
  const control = (id) => controls.find((c) => c.id === id);
  function set(id, v) {
    const { loco } = aboard, [a, b] = control(id).range, was = loco.ctl[id];
    mine(aboard)?.touch(id);
    v = clamp(v, a, b);
    if (id === "reverse" && abs(v) < 0.02) v = 0;
    loco.ctl[id] = v;
    // The latch drops into each notch as the lever passes.
    if (round(v * 8) !== round(was * 8)) voices.strike(aboard, id === "brake" && !aboard.spec.lever ? "valve" : "latch", id === "reverse" ? 0.8 : 0.45);
    api.invalidate();
  }
  function work(id, down) {
    const { loco } = aboard, { ctl } = loco;
    if (id === "whistle") {
      if (!down) blasts = [];
      ctl.whistle = down ? 1 : 0;
      return api.invalidate();
    }
    if (!down) return;
    mine(aboard)?.touch(id);
    api.invalidate();
    if (id === "manual") return book();
    if (id === "gauge") return say(`${round(loco.pressure / psi)} pounds. The valve lifts at ${round(aboard.spec.pressure / psi)}.`);
    if (id === "glass" || id === "tryCocks") {
      const w = loco.level;
      if (id === "tryCocks") voices.strike(aboard, "valve", 1);
      return say(id === "glass" ? (w <= 0 ? "No water in sight. Feed her now, or drop the fire." : `The glass stands ${w > 0.75 ? "high" : w > 0.4 ? "about half full" : w > 0.18 ? "low" : "very low"}.`)
        : `Top cock ${w > 0.85 ? "water" : "steam"}, middle ${w > 0.5 ? "water" : "steam"}, bottom ${w > 0.15 ? "water" : "steam"}.`);
    }
    if (["pin", "drop"].includes(id)) {
      if (!loco.crewed) return say(aboard.yard.cuts.length ? "She has no cars. Run up to some at a walk, and they couple." : "She has no cars.");
      const back = loco.coupled, n = loco.setOut(id === "drop");
      if (!n) return say("Only at a stand.");
      return say(`${n === 1 ? "One car is" : `${n} cars are`} cut off${back ? "" : " ahead of her"} and tied down.${loco.crewed ? "" : " Draw away gently."}`);
    }
    if (id === "switch") return throwNext(aboard);
    if (id === "table") {
      const why = aboard.yard.turn();
      if (!why) held.clear();
      return say({ ...refusals, ...(aboard.yard.table() ? { cars: "There is no room for the cars on it. Leave them on the line. (Q)" } : {}) }[why] ?? "Two men lean on the poles, and the table swings.");
    }
    if (id === "fireman") {
      loco.fireman = !loco.fireman;
      if (loco.fireman) tools.back();
      return say(loco.fireman ? "The fireman takes the shovel and the feed." : "The fire and the water are yours now. Watch the glass.");
    }
    relieve(id);
    if (id === "fuel") {
      if (!ctl.door) say("Open the fire door first. (O)");
      const { coal, hearth } = aboard.model;
      if (loco.stoke() && coal && at) threw = tools.stoke(coal, hearth);
      return;
    }
    if (id.startsWith("feed")) {
      const i = +id[4], on = (ctl.feeds[i] = ctl.feeds[i] ? 0 : 1), feed = aboard.spec.feeds[i];
      voices.strike(aboard, "valve", 1);
      if (on && feed.kind === "pump" && !loco.moving) say("The wheels work the pump. It feeds when she runs.");
      return;
    }
    if (id === "blower") ctl.blower = ctl.blower ? 0 : 1;
    else if (id === "damper") ctl.damper = ctl.damper > 0.5 ? 0.1 : 1;
    else ctl[id] = !ctl[id];
    voices.strike(aboard, id === "door" ? "door" : id === "blower" ? "valve" : "latch", 0.9);
  }
  // Whoever touches the fire or the water has them.
  function relieve(id) {
    if (!control(id).crew || !aboard.loco.fireman) return;
    aboard.loco.fireman = false;
    say(`You have the fire and the water now. ${bare() ? "The account book has a button to call the fireman back. (P)" : "Y gives them back to the fireman."}`, 6);
  }
  // Without a panel everything goes through the hand. It carries an armful of wood or a match to the fire door.
  function handle(id, down) {
    const { loco, spec } = aboard;
    if (id === "whistle") return pullCord(down);
    if (!down) return;
    if (["fuel", "match"].includes(id)) {
      relieve(id);
      api.invalidate();
      if (hand === id) return void (hand = null);
      if (id === "fuel" && loco.bunker < spec.fuel.charge) return void loco.say("noFuel");
      hand = id;
      return voices.strike(aboard, id === "fuel" ? "tip" : "latch", 0.35);
    }
    if (id !== "door" || !hand) return work(id, down);
    relieve(id);
    if (!loco.ctl.door) work(id, true);
    const why = hand === "fuel" ? loco.stoke() : loco.light();
    if (coldly[why]) say(coldly[why]);
    hand = null;
    api.invalidate();
  }
  // Every pull is heard by itself, however quick the hand is.
  function pullCord(down) {
    const { ctl } = aboard.loco;
    mine(aboard)?.touch("whistle");
    if (down) { cord = clock; if (blasts.length) blasts.push([0, GAP]); else ctl.whistle = 1; }
    else if (cord !== null) {
      const rest = GAP - (clock - cord);
      cord = null;
      if (blasts.length) blasts.push([1, GAP]);
      else if (rest > 0) blasts.push([1, rest]);
      else ctl.whistle = 0;
    }
    api.invalidate();
  }
  // How a thing stands, and what a hand would do with it.
  function telling(c) {
    const { id, kind, does } = c, { loco, spec } = aboard, v = value(id);
    if (id === "door") return [v ? "open" : "shut", hand === "fuel" ? "Put the wood in." : hand === "match" ? "Light the fire." : does];
    if (id === "fuel") return [hand === id ? "in your arms" : `${round(loco.bunker / spec.fuel.charge)} armfuls`, hand === id ? "Put it back." : does];
    if (id === "match") return ["", hand === id ? "Put it out." : does];
    if (id === "gauge") return [`${round(loco.pressure / psi)} pounds`, does];
    if (id === "glass") return [loco.level <= 0 ? "empty" : loco.level >= 1 ? "full" : `${round(loco.level * 100)}%`, does];
    if (id === "reverse") return [abs(v) < 0.05 ? "in the middle" : `${v > 0 ? "ahead" : "astern"} ${round(abs(v) * 100)}%`, `${does} A click is one notch forward, and with Shift one back.`];
    if (kind === "slide") return [v < 0.01 ? (id === "throttle" ? "shut" : "off") : `${round(v * 100)}%`, `${does} A click is one notch more, and with Shift one less.`];
    if (kind === "switch") return [({ bell: ["", "ringing"], sand: ["shut", "running"] }[id] ?? ["shut", "open"])[v ? 1 : 0], does];
    return ["", does];
  }
  const nudge = ({ id, range: [a, b] }, back) => set(id, clamp(value(id) + (back ? -0.1 : 0.1), a, b));
  // The space bar works what the hand is on, or else what the guide wants.
  function space(e, down) {
    if (!down) {
      if (!spaced) return false;
      if (spaced.c.kind === "hold") pullCord(false);
      spaced = null;
      return true;
    }
    if (!at || elsewhere(e, pose) || e.target.closest?.("button, input")) return false;
    const shown = mine(aboard)?.wants, id = grips.at ?? shown?.id, c = id && control(id);
    if (!c) return false;
    e.preventDefault();
    if (e.repeat || spaced || grips.busy) return true;
    if (c.kind === "slide") spaced = { c, guided: shown?.id === id && Number.isFinite(shown.to), back: e.shiftKey };
    else { if (c.kind === "hold") spaced = { c }; handle(id, true); }
    return true;
  }
  function creep(dt) {
    if (spaced?.c.kind !== "slide") return;
    const { c: { id, range, rate }, guided, back } = spaced, wants = guided && mine(aboard)?.wants, v = value(id);
    const to = !guided ? range[back ? 0 : 1] : wants?.id === id && Number.isFinite(wants.to) ? wants.to : v;
    if (to !== v) set(id, v + clamp(to - v, -rate * dt, rate * dt));
  }
  // A hand in the cab itself. Where coal is burnt it takes a scoop of it, and throws it in at the fire door.
  function reach(id, down) {
    const { loco, model, spec } = aboard, { ctl } = loco;
    if (bare()) return handle(id, down);
    if (!down || !model.coal) return work(id, down);
    if (id === "fuel") {
      relieve(id);
      api.invalidate();
      if (tools.full) return tools.back();
      if (loco.bunker < spec.fuel.charge) return void loco.say("noFuel");
      tools.take("coal", model.coal);
      return voices.strike(aboard, "scoop", 1, MEETS);
    }
    if (id !== "door" || !tools.full) { if (tools.full) tools.back(); return work(id, down); }
    relieve(id);
    if (!ctl.door) work("door", true);
    if (!loco.stoke()) return;
    threw = THROWN;
    tools.give(model.hearth);
  }
  // The switchman throws what lies ahead, or behind her when the bar is back.
  function throwNext({ yard, loco }) {
    const way = barWay(loco), next = yard.next(way);
    if (!next) return say(way < 0 ? "There is no switch near behind her." : "There is no switch near ahead. Put the bar toward the one you mean.");
    const why = yard.throw(next.sw);
    if (next.sw.kind === "table") return say(refusals[why] ?? "The crew brings the table round to her track.");
    say(thrown(why, (next.sw.names ? "" : "the ") + yard.to(next.sw)));
  }
  // Someone on foot can work a stand too, or a coupling.
  function byHand(hand) {
    say(hand.act() ?? "");
    calls.wait(0);
    api.invalidate();
  }
  // Short whistles by the count, for the brakemen.
  function signal(n) {
    blasts = [];
    for (let i = 0; i < n; i++) blasts.push([1, 0.34], [0, 0.26]);
  }

  const keys = keyboard({
    pose, held, work, stir: api.invalidate, find: (k) => (at ? byKey(controls, k) : null), free: ["escape", "f", "0", "e"],
    press(k) {
      if (!at || (k !== "1" && k !== "2")) return;
      signal(+k);
      return true;
    },
  });
  const few = keyboard({ pose, held, work() {}, stir: api.invalidate, free: [",", ".", "<", ">", "escape", "f", "0", "e", "i", "h", "m"], find: () => null, press: (k) => mine(aboard)?.key(k) });
  const key = (e, down) => !!aboard && (!bare() ? keys(e, down) : e.key === " " ? space(e, down) : few(e, down));

  // --- Hands in the cab itself: point, press, pull. ---
  const pull = {
    throttle: (dx, dy) => (dy + dx * 0.25) / 190,
    reverse: (dx, dy) => -dy / 150,
    brake: (dx, dy) => (aboard.spec.lever ? dy / 150 : (dx + dy) / 190),
  };
  const grips = hands({
    viewer, canvas, control, work: reach,
    model: () => at && !pose.photo ? aboard.model : null,
    pull: ({ id }, dx, dy) => (tools.back(), set(id, value(id) + pull[id](dx, dy))),
    invalidate: api.invalidate,
    tell: (c) => (bare() ? telling(c) : null),
    nudge: (c, back) => bare() && nudge(c, back),
  });

  // --- What the crew says. ---
  const { say: tells, word, hush } = crew({ clock: () => clock, advice: () => at && keyless(advice(aboard)) });
  // Without keys nobody names any, but for the card.
  const keyless = (text) => (bare() ? text.replace(/ \((?!P\))[^)]*\)/g, "") : text);
  const say = (text, hold) => tells(text && keyless(text), hold);
  function advice(train) {
    const { loco, spec } = train, { ctl } = loco, v = abs(loco.v);
    if (loco.wrecked) return "";
    if (loco.knocking) return "She is knocking! There is water in the cylinders. Open the cocks. (C)";
    if (loco.level < 0.12) return "The water is almost out of the glass. Feed her now. (" + spec.feeds.map((f) => f.key).join(", ") + ")";
    if (loco.slipping) return ctl.sand ? "She is slipping. Ease the throttle. (↓)" : "She is slipping. Ease the throttle, or give her sand. (G)";
    const [low, high] = loco.bounds, { ahead, behind } = train.blocked;
    // The guide tells the rest of it, one thing after another.
    if (loco.held || loco.firingUp || train.man || mine(train)?.guides) return "";
    const stop = (kind, end) => ({
      switch: `The switch is set against her. ${spec.byHand ? "Climb down and throw it." : "Have it thrown. (T)"}`, foul: "A car stands too near the track to pass.",
      rope: "The rope is out. Keep off the kip until the cars are back.", pit: `There is no track beyond the table. ${spec.byHand ? "It has to be turned." : "Turn it. (R)"}`, train: "Another train stands on the road.",
      table: train.yard.busy ? "The table is turning." : `The table lies toward another track. ${spec.byHand ? "It has to come round." : "Have it brought round. (T)"}`,
    })[kind] ?? end;
    if (v < 0.05) {
      if (high - loco.nose < 1.5 && ctl.reverse > 0.05) return stop(ahead, "This is the end of the track. Bring the Johnson bar back. (←)");
      if (loco.rear - low < 1.5 && ctl.reverse < -0.05) return stop(behind, "This is the end of the track. Put the bar forward. (→)");
      if (loco.crewed && loco.brakesTo) return "The brakemen are holding the cars. Give two short whistles to let them off. (2)";
      if (ctl.brake > 0.05) return "Now ease off the engine brake. (hold V)";
      if (abs(ctl.reverse) < 0.4) return "Put the Johnson bar right over, forward or back. (→ or ←)";
      if (!ctl.cocks && loco.condensate > 0.2) return "Open the cylinder cocks, to let the water out. (C)";
      if (ctl.throttle < 0.02) return "Ring the bell, and open the throttle a little at a time. (N, ↑)";
      return ctl.throttle > 0.9 ? "She will not move. Look to the brakes and the grade." : "";
    }
    const room = loco.v > 0 ? high - loco.nose : loco.rear - low;
    // Cars that stand on her road want to be met at a walk.
    const met = loco.v > 0 ? loco.meets.ahead : loco.meets.behind, gap = met && max(0, loco.v > 0 ? met.s - loco.nose : loco.rear - met.s);
    if (met && gap < 20 + (v * v) / 0.75) return v > 2.2 ? `Cars on the track, ${round(gap / YARD / 5) * 5} yards. Slow to a walk.` : `The cars are ${round(gap / YARD)} yards off. Gently now.`;
    if (room < 25 + (v * v) / 0.75 && v > 0.8)
      return `${(loco.v > 0 ? ahead : behind) !== "end" ? { switch: "A switch set against her", foul: "A car foul of the track", rope: "The rope is out", table: "The table", pit: "The pit", train: "A train on the road" }[loco.v > 0 ? ahead : behind] : loco.v > 0 ? "The end of the road" : "The other end"}, ${round(room / YARD / 5) * 5} yards. ${ctl.throttle > 0.02 ? "Shut off. (↓) " : ""}${loco.crewed && !loco.brakesTo ? "Whistle for brakes. (1)" : ""}`;
    const bend = sharpest(train);
    if (v > bend * 0.9) return "There is a sharp curve ahead. Slow down.";
    if (ctl.cocks && loco.condensate < 0.06 && loco.cylinders > 105) return "Dry steam at the cocks. Shut them. (C)";
    if (ctl.throttle > 0.1 && abs(ctl.reverse) > 0.75 && v > 3.6 && loco.line.grade(loco.s) * loco.v < 0.02) return "She is away. Notch the bar up toward the middle to save steam. (←)";
    if (loco.pressure < spec.pressure * 0.55) return "The steam is falling. Ease her, and see to the fire.";
    if (loco.crewed && loco.brakesTo && ctl.throttle > 0.2) return "The car brakes are still on. (2)";
    return "";
  }
  // The speed that the curves within the next hundred metres allow.
  function sharpest({ loco, spec }) {
    const { line } = loco;
    let k = 0.002;
    const way = Math.sign(loco.v);
    for (let d = 0; d < 20 + loco.v ** 2 / 0.6; d += 5) k = max(k, abs(line.curve(loco.s - spec.length / 2 + way * d)));
    return Math.sqrt(spec.tip / k);
  }
  function hear(train) {
    for (const [type, detail] of train.loco.take()) {
      mine(train)?.hear(type, detail);
      // One has heard the scoop go into the coal when one took it.
      const own = type === "stoke" && train === aboard && threw;
      if (own) { if (own > THROWN) voices.strike(train, "scoop", 1, MEETS); voices.strike(train, "tip", 1, own); threw = 0; }
      else for (const strike of strikesFor(type, detail, train.spec)) voices.strike(train, ...strike);
      if (train !== aboard) continue;
      if (type === "signal") say(!train.loco.crewed ? "" : !detail && bare() ? "That was too long for an order. The brakemen go by short pulls." : detail === 1 ? "The brakemen wind down the brakes." : detail === 2 ? "The brakemen let the brakes off." : detail === 3 ? "Three short: backing up. Now put the bar back." : "");
      if (type === "couple") say("Coupled. Two short whistles will let the brakes off.");
      if (type === "lit") say("The wood catches. Now shut the door, and let the time go by.", 5);
      if (type === "up") say("Eighty pounds. She has steam enough to work with.", 6);
      if (type === "noFuel") say("The bunker is empty.");
      if (type === "wreck") mourn(train);
    }
  }
  // The sounds and the news of the yards.
  const works = {
    pin: [["link", 0.3, 0], ["latch", 0.8, 0.07]], link: [["link", 0.8, 0]],
    switch: [["latch", 1, 0], ["link", 0.5, 0.25]], turn: [["door", 0.6, 0]], turned: [["latch", 1, 0]], fill: [["scoop", 1, 0], ["tip", 1, 0.5], ["tip", 0.8, 1.6]],
    tip: [["scoop", 1, 0], ["tip", 1, 0.3], ["tip", 0.8, 0.9]], tubFull: [["link", 0.5, 0]], jolt: [["link", 1, 0], ["door", 0.8, 0.03]], stop: [["link", 0.5, 0]], ruin: [["door", 1, 0], ["link", 1, 0.1]],
    lower: [["link", 0.6, 0]], back: [["link", 0.7, 0]], dump: [["tip", 0.5, 0]],
  };
  const news = {
    turned: () => "She is round, and the table is locked.", filled: () => "The cars are full.",
    lower: (n) => `The gang makes the rope fast, and ${n === 1 ? "the car goes" : `${n} cars go`} down to the bunker.`,
    raise: () => "The bunker has the coal. The drum winds the cars up again.", back: () => "The empty cars are back on the kip.",
  };
  // Each is heard from its train, or else from the one that is near.
  function hearYard(near, events) {
    for (const [type, detail, train = near] of events) {
      if (!train) continue;
      for (const strike of works[type] ?? []) voices.strike(train, ...strike);
      if (mine(train)?.hear(type, detail)) continue;
      if (train === aboard && news[type]) say(news[type](detail), 6);
    }
  }
  // What went wrong, and the way to begin again.
  function mourn(train) {
    const [title, text] = wrecks[train.loco.wrecked], costs = mine(train)?.repair(train.loco.wrecked);
    wreckNote([title, costs ? `${text} ${costs}` : text],
      [costs ? "Mend her and go on" : "Begin again", () => { restart(train); town.bounds(train); clearWreck(); api.changed(); }],
      ["Climb down", () => { train.loco.v = train.loco.rim = 0; leave(); }]);
  }
  // --- The seat. The eye rides with the engine, and turns with it. ---
  const eye = new T.Vector3();
  function ride(dt) {
    const { model, loco, yaw } = aboard, { cab } = model;
    pose.yaw += wrap(yaw - look);
    look = yaw;
    lookRound({ pose, held, rotate: api.rotate }, dt);
    const rough = reducedMotion.matches ? 0 : min(1, abs(loco.v) / 7), t = loco.travelled;
    eye.set(seat[0], cab.floor + 1.67 + rough * (0.006 * sin(t * 0.86) + 0.004 * sin(t * 2.3)), -seat[1] + rough * 0.012 * sin(t * 0.55));
    if (loco.slipping && rough) eye.y += 0.003 * sin(clock * 60);
    eye.applyMatrix4(model.group.matrixWorld);
    Object.assign(pose, { x: eye.x, y: -eye.z, z: eye.y - 1.67 });
    if (bare() && (hand || both)) (both ??= handful(viewer.scene, model.metal)).show(hand, eye, pose.yaw, pose.pitch, clock);
    const was = !!tools.shown || !!hand, moves = tools.step(dt, eye, pose.yaw, pose.pitch);
    model.lend?.(!!tools.shown);
    return moves || was;
  }

  const forward = new T.Vector3(), lampAt = new T.Vector3();
  return {
    town, board, leave, key, walk, say, book, strike: voices.strike,
    // What one has in the hand there, if there is no panel.
    get hand() { return hand; },
    // The lever in the cab for a control, for the guide, while one stands at them.
    lever: (id) => (at && aboard.model.grabs.find((g) => g.name === id)) || null,
    set partner(p) { partner = p; },
    release, // hands off, when the page loses the keyboard
    get aboard() { return aboard; },
    // Whether to draw at the lower resolution while she runs.
    // A link to one that has gone from the line leads back to a day when she was there.
    show: async (key) => { const train = town.find(key); if (train && !(train.gone && when.set(decimal(train.spec.day)) === false)) await board(train); },
    // A click on a train from the ground.
    pick(hit) {
      for (let o = hit?.object; o; o = o.parent) {
        const train = o.userData.train ?? town.hit?.(o);
        if (train && !train.gone && town.list.includes(train)) { offer(train); return true; }
      }
      return false;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      clock += dt;
      town.look?.(pose.x, pose.y, dt);
      const here = town.here(), shown = here && !pose.photo;
      // The trains go with their year. Whoever rides one steps down first.
      if (aboard && (!here || aboard.gone)) leave();
      if (town.show(shown, !pose.photo)) steam.show(shown);
      if (!here) { calls.end(); return false; }
      if (!shown) { sounds(dt); return false; }
      if (aboard) {
        const { loco } = aboard;
        // A paused page or an open book holds the engine, not the fire.
        if (document.querySelector("dialog[open]")) { sounds(dt); return false; }
        push(controls, { held, set, value: (id) => loco.ctl[id] }, dt);
        if (blasts.length) {
          loco.ctl.whistle = blasts[0][0];
          if ((blasts[0][1] -= dt) <= 0) blasts.shift();
          if (!blasts.length) loco.ctl.whistle = cord === null ? 0 : 1;
        }
        creep(dt);
      }
      let moved = town.step(dt, clock), tool = false; // whether there is one in the hand
      for (const t of town.list) if (!t.gone && (t.aboard || t.man || t.loco.busy)) hear(t);
      const close = town.nearest(pose.x, pose.y);
      hearYard(aboard ?? close.train, town.take());
      town.approach?.(pose.zoom);
      if (town.detail(pose.x, pose.y, pose.zoom * (viewer.software ? 0.4 : 1))) moved = true;
      // An engine that stands near by breathes, a few times a second.
      const lively = close.far < 45 && !!close.train.model?.places && !viewer.software && !reducedMotion.matches;
      if (aboard) {
        if (ride(dt)) moved = tool = true;
        if (aboard.loco.supply(dt)) say("The crew takes on water, fuel and sand while she stands here.", 6);
        const lamp = aboard.model.places.headlamp;
        if (lamp) lampAt.copy(lamp).applyMatrix4(aboard.model.group.matrixWorld);
        forward.set(1, -0.06, 0).transformDirection(aboard.model.group.matrixWorld);
        viewer.headlight(lampAt, forward, lamp && aboard.loco.ctl.lamp ? 1 : 0);
        // At a stand only the fire and the needles move. Spare the machine.
        if (!aboard.loco.busy && !aboard.yard.busy && !held.size && !grips.busy && !spaced && !tool && now < tick) moved = false;
      }
      if (!moved && now >= tick && (aboard || lively)) {
        if (!aboard) town.put(close.train, clock, 0.09);
        moved = true;
      }
      if (moved || steam.busy && now >= tick) {
        const alive = town.list.filter((t) => t.model?.places && !t.gone && (t.aboard || t.loco.busy || lively && t === close.train));
        steam.update(alive, min(0.1, clock - prodded), viewer.camera);
        prodded = clock;
        moved = true;
      }
      if (now >= tick) {
        tick = now + (viewer.software ? 400 : 70);
        sounds(dt);
        word();
        if (at && !bare()) refresh();
        if (aboard) calls.make("Climb down", climbDown, true);
        else offer(document.querySelector("dialog[open]") ? null : atHand(close), true);
      } else if (aboard?.loco.busy) sounds(dt);
      return moved;
    },
  };
  function sounds(dt) { voices.update(town.list.filter((t) => t.model?.places && !t.gone), dt, clock); }
  // What somebody on foot can do here: climb up, or work what is nearer than the engine.
  function atHand({ train, far }) {
    const hand = partner?.offer() ?? town.reach(pose.x, pose.y);
    return hand && hand.far <= far + 0.25 ? hand : far < 5 ? train : null;
  }
  function offer(what, passing = false) {
    if (!what || aboard) return calls.make("", null, passing);
    calls.make(what.act ? what.text : "Climb aboard the " + what.spec.name, () => (what.act ? byHand(what) : board(what, [pose.x, pose.y])), passing);
  }
}
