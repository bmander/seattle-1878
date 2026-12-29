import { inventory, money } from "../inventory.js";
import { engineSteam } from "../machinery/steam.js";
import { gaugeRow, hands, make, panelRows, partOf } from "../machinery/hands.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { byKey, clearPanel, clearWreck, crew, folding, keyboard, offers, placeRow, push, reach, showPanel, tool, wreckNote } from "../machinery/post.js";
import { lookRound } from "../machinery/seat.js";
import { psi } from "../mill/millEngine.js";
import { clamp, wrap } from "../maths.js";
import { spare } from "../spare.js";
import { sea } from "../tide.js";
import { day, when } from "../time.js";
import { Account, rates } from "./account.js";
import { SHOVEL } from "./driverEngine.js";
import { accountBook, driverBook } from "./driverBook.js";
import { controls as all, controlsAt } from "./driverControls.js";
import { A, B, stroll } from "./driverDeck.js";
import { driverModel } from "./driverModel.js";
import { afloat, DAY, driven, SEEN, START } from "./driverDates.js";
import { BED, deck, each, EYE, inHull, pile, stakes, stations } from "./driverPlan.js";
import { driverSounds } from "./driverSound.js";
import { driverSteam } from "./driverSteam.js";
import { advice, inches, readings, refusals, wrecks } from "./driverWords.js";
import { Driver, ROOM } from "./driverWorks.js";
// Working on the pile driver. It lies off the end of the lumber wharf at Seneca Street, and one
// is rowed out to it. While one is aboard the scow carries one along, and one walks about on its
// deck. The panel is that of the place at hand. The crew does whatever one leaves alone. Without a
// visitor the work rests. Every pile that is accepted is paid for at once, and what is left of the
// price goes into the inventory.
const { abs, hypot, max, min, round } = Math;
const $ = (id) => document.getElementById(id);
const STORE = "sea1878.piles.v1";
const RIDES = 250; // milliseconds between two pictures of the empty scow, so that the page has time for other work
const ALIVE = 130, NEAR = 5; // metres: seen to ride on the water, and close enough to the edge of the deck to be fetched
const REST = 75; // seconds without anything done after which the clock for the wages stands
const HALF = DAY / 2;
const greetings = {
  fire: "This is the boiler. The book hangs by every place. (U)",
  engine: "The hoisting engine. One lever lifts the hammer, and gravity does the rest.",
  lines: "The winch heads and the lines. The red flag shows where the next pile goes.",
};

// Anywhere else on the deck there is nothing to work, only something to see.
const about = { id: "deck", name: "On deck" };
const ARRIVED = 0.05; // metres

export function pileDriving({ viewer, terrain, pose, canvas, reducedMotion, sound, api }) {
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { /* It begins anew. */ }
  const whole = (x, most) => (Number.isInteger(x) && x > 0 ? min(x, most) : 0);
  let account = new Account(kept.account), heads = Array.isArray(kept.heads) ? kept.heads.filter(Number.isFinite).slice(0, stakes.length) : [];
  const fresh = (slung = 0) => { const d = new Driver({ done: heads.length, slung: min(slung, stakes.length - heads.length) }); d.bed = bedAt; return d; };
  const bedAt = (x, y) => { const z = terrain().outland?.bed?.(x, y); return Number.isFinite(z) ? z : BED; };
  let works = fresh(whole(kept.slung, ROOM));
  const voices = driverSounds(sound), steam = engineSteam(viewer.scene), breathe = driverSteam();
  let model = null, aboard = false, at = stations[2], seat = at.at, goal = null, controls = [], inputs = new Map(), row = null;
  let clock = 0, tick = 0, drawn = 0, shown = 0, look = 0, idle = 0, pages = "";
  const held = new Set(), calls = offers(() => clock), fold = folding(), me = {};

  function keep() {
    const now = JSON.stringify({ heads, slung: works.slung, account: account.kept });
    if (pages === (pages = now)) return;
    try { localStorage.setItem(STORE, now); } catch { /* It holds until the page closes. */ }
  }
  const available = () => afloat(when.now) && !pose.photo;
  // The piles that stand on the date of the walk.
  const standing = () => { const n = heads.findIndex((_, i) => driven(i) > when.now + HALF); return n < 0 ? heads.length : n; };
  // The day on which the next pile is driven. Before the work and after it that is a journey, for
  // which somebody can bar the way. Then the answer is false.
  function toDay() {
    const on = heads.length ? driven(min(heads.length, stakes.length - 1)) : START;
    if (abs(when.now - on) < HALF) return true;
    return when.set(on, { passes: aboard }) !== false;
  }
  const waters = () => { works.water = sea.level; };

  // --- Going aboard, and ashore again. ---
  function board() {
    if (aboard || !available() || !toDay()) return;
    model ??= driverModel(viewer.scene);
    while (model.grow());
    waters();
    api.still();
    aboard = true;
    idle = 0;
    api.fly();
    calls.ride(true);
    model.group.visible = true;
    draw();
    face(at === about ? stations[2] : at);
    api.zoom(0.8);
    panel();
    say(works.over ? "Every pile of this job is driven." : heads.length ? `Back aboard. ${heads.length} of ${stakes.length} piles stand.` : `A skiff brings you out. It is ${day(START)}, and ${stakes.length} piles are to be driven here. Have a look round first. (W, A, S, D)`, 8);
    api.changed();
  }
  function leave(quiet = false) {
    if (!aboard) return;
    letGo();
    aboard = false;
    works.secure();
    clearPanel(me);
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
    api.stand([x, y], Math.atan2(a, b));
  }
  // To a place on the deck, at once.
  function go(station) {
    if (!aboard) return;
    face(station);
    api.changed();
  }
  function face(station) {
    come(station);
    goal = null;
    seat = station.at;
    look = 0;
    Object.assign(pose, { yaw: station.look[0], pitch: station.look[1] });
    ride(0);
  }
  // Whoever goes on lets go of the levers, and the next ones come to hand.
  function come(station) {
    if (at === station) return;
    letGo();
    at = station;
    if (!aboard) return;
    panel();
    if (greetings[at.id]) say(greetings[at.id], 5);
  }
  // Steps on the deck, with the same keys as in town, or toward a spot that one has pointed out.
  const heading = () => pose.yaw - model.scow.rotation.y;
  function walk(f, r, dt) {
    if (!aboard || works.wrecked) return;
    goal = null;
    pace([f, r], heading(), dt);
  }
  function pace(way, a, dt) {
    seat = stroll(seat, way, a, dt);
    come(reach(stations, [...seat, 0], heading(), at) ?? about);
    ride(0);
    api.invalidate();
  }
  // Goes on toward the goal, and gives up where something is in the way.
  function onward(dt) {
    const left = () => hypot(goal[0] - seat[0], goal[1] - seat[1]), far = left();
    if (far < ARRIVED) return void (goal = null);
    const step = min(dt, far / 2);
    pace([1, 0], Math.atan2(goal[1] - seat[1], goal[0] - seat[0]), step);
    // However short the picture lasted, a free way brings one nearer by the whole step.
    if (far - left() < step * 0.2) goal = null;
  }
  function letGo() {
    held.clear();
    grips.let();
    for (const c of controls) if (c.kind === "hold") works.ctl[c.id] = 0;
  }
  function ride(dt) {
    const e = model.eye(seat, EYE), yaw = model.scow.rotation.y;
    pose.yaw += wrap(yaw - look);
    look = yaw;
    lookRound({ pose, held, rotate: api.rotate }, dt);
    Object.assign(pose, { x: e.x, y: -e.z, z: e.y - 1.67 });
  }

  // --- The panel. ---
  function panel() {
    controls = at === about ? [] : controlsAt(at.id);
    const rows = panelRows(controls, { set, work, text: (c, v) => (v < 0.01 ? "shut" : `${round(v * 100)}%`) });
    inputs = rows.inputs;
    const gauges = make("div", { className: "gauges" });
    readings(works, at.id).forEach((_, i) => gauges.append(gaugeRow(inputs, i, "")));
    gauges.append(gaugeRow(inputs, "purse", "Your purse"));
    row = placeRow({ stations, at, inputs, go, workAlone });
    showPanel(me,
      make("div", { className: "cabHead" }, make("strong", { textContent: at.name }), gauges,
        make("div", { className: "cabTools" }, row.alone, tool("Account", "P", paper), tool("Book", "U", book), fold.button($("cab")))),
      make("div", { className: "cabBody" }, rows.slides, rows.switches, row.places));
    refresh();
  }
  function refresh() {
    for (const c of controls) inputs.get(c.id)?.(c.id === "crew" ? works.crew[at.id] : works.ctl[c.id] ?? 0);
    readings(works, at.id).forEach(([name, text], i) => inputs.get("read-" + i)?.(String(text), name));
    inputs.get("read-purse")(money(inventory.cents));
    row.show(works.crew);
  }
  function open(what) {
    api.still();
    letGo();
    openBook(what, api.invalidate);
  }
  const book = () => open(driverBook), paper = () => open(accountBook({ account, crew: works.crew, done: heads.length, over: works.over }, (what) => what === "again" && again()));
  // The same job once more, when all of it is done. What it has brought stays in the purse.
  function again() {
    closeManual();
    heads = [];
    account = new Account();
    works = fresh();
    waters();
    keep();
    if (aboard) { toDay(); panel(); }
    say("A new job, on the same stakes.", 5);
    api.changed();
  }

  // --- Hands on the controls. ---
  const control = (id) => controls.find((c) => c.id === id);
  // Whoever touches a lever has that place, and its man is not paid any more.
  function touch(id) {
    idle = 0;
    if (!works.crew[at.id] || id === "whistle" || !all[at.id].some((c) => c.id === id)) return;
    works.crew[at.id] = false;
    for (const c of all[at.id]) if (c.kind === "hold") works.ctl[c.id] = 0;
    say(`You have the ${at.name.toLowerCase()} now, and save the wages of the ${at.crew}. Y gives it back.`, 5);
  }
  function set(id, v) {
    const [a, b] = control(id).range, was = works.ctl[id];
    touch(id);
    works.ctl[id] = v = clamp(v, a, b);
    if (round(v * 8) !== round(was * 8)) voices.strike([["lever", 0.5, 0]]);
    api.invalidate();
  }
  function work(id, press) {
    const c = control(id), { ctl } = works;
    api.invalidate();
    if (c.kind === "hold") {
      if (press) {
        touch(id);
        const no = works.bars(id);
        if (no) return say(refusals[no]);
        if (id === "pitch" && works.engine.turns < 0.3) say(refusals.noSteam);
      }
      ctl[id] = press ? 1 : 0;
      return;
    }
    if (!press) return;
    if (id === "crew") {
      const crew = (works.crew[at.id] = !works.crew[at.id]);
      for (const q of controls) if (q.kind === "hold") ctl[q.id] = 0;
      return say(crew ? `The ${at.crew} takes the ${at.name.toLowerCase()} again, for ${money(rates.day[at.id])} a day.` : `The ${at.crew} steps back. The ${at.name.toLowerCase()} is yours.`);
    }
    if (c.kind === "read") return void say(id === "gauge" ? `${round(works.boiler.pressure / psi)} pounds. The valve lifts at ninety.` : works.boiler.water <= 0 ? "No water in sight! Start the pump now, and let the fire die." : `The glass stands ${works.boiler.water > 0.75 ? "high" : works.boiler.water > 0.4 ? "about half full" : works.boiler.water > 0.18 ? "low" : "very low"}.`);
    touch(id);
    if (["damper", "feed"].includes(id)) { ctl[id] = ctl[id] ? 0 : 1; return voices.strike([["lever", 0.8, 0]]); }
    const answer = works.act(id);
    if (answer !== true) say(refusals[answer] ?? "");
  }
  function workAlone() {
    const alone = stations.every(({ id }) => !works.crew[id]);
    for (const { id } of stations) works.crew[id] = alone;
    idle = 0;
    letGo();
    say(alone ? "The crew is back at every place, and on the payroll." : "All three places are yours. Only the two men on the lines are paid now.", 6);
  }
  const keys = keyboard({
    pose, held, work, stir: api.invalidate, free: ["escape", "f", "0", "e", "i"],
    find: (k) => byKey(controls, k),
    press(k) {
      const station = stations[+k - 1];
      if (station) go(station);
      else if (k === "x") workAlone();
      else if (k === "u") book();
      else if (k === "p") paper();
      else return;
      return true;
    },
  });
  const key = (e, down) => aboard && keys(e, down);
  const within = { get grabs() { return model.grabs.filter((g) => control(g.name)); }, get hot() { return model.hot; } };
  const grips = hands({
    viewer, canvas, control, work,
    model: () => (aboard && model && !pose.photo ? within : null),
    pull: (c, dx, dy) => set(c.id, works.ctl[c.id] - dy / 190), // the throttle
    invalidate: api.invalidate, far: 3.4,
  });

  // --- What there is to say. ---
  const { say, word, hush } = crew({ clock: () => clock, mute: () => works.wrecked && aboard, advice: () => aboard && advice(works, at.id) });
  function hear() {
    for (const [what, detail] of works.take()) {
      voices.hear(what, detail);
      if (["blow", "passed", "slung", "stands", "loose", "fast"].includes(what)) idle = 0;
      if (what === "coal") account.coal(SHOVEL);
      if (what === "stands") {
        const { x, y, aim: [a, b] } = works.pile, out = hypot(x - a, y - b);
        say(`It stands on the ground, ${out < 0.12 ? "right on the stake" : `${inches(out)} inches off the stake`}.`, 4);
      }
      if (what === "slung" && !works.crew.lines) say(`${detail} of ${ROOM} hang alongside.`, 3);
      if (what === "slipped") say("The pile has slipped off the hook. Take it on again at the boom, and wait for it there.", 6);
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
    say(`Pile ${heads.length} will do: ${test}. ${pay ? `${money(pay)} go into your purse.` : left > 0 ? `Its ${money(left)} go to what you owed.` : `It has cost ${money(-left)} more than it brought, and you owe ${money(account.owed)}.`}${owed && pay ? " What you owed is paid." : ""}${heads.length % each ? "" : heads.length === stakes.length ? " That was the last one." : " This row is full, and the carpenters cap it."}`, 10);
    toDay();
    api.changed();
  }
  function mourn(what) {
    account.repair(what);
    const mend = () => { works.mend(); clearWreck(); idle = 0; api.changed(); };
    const [title, text] = wrecks[what];
    wreckNote([title, `${text} It costs you ${money(rates[what])}.`], ["Mend it and go on", mend], ["Leave it to the crew", () => { mend(); leave(); }]);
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
    model.stand(min(count, heads.length - +!!works.pile?.passed), heads, sea.level, next && !inHull(next.x, next.y, works.x, works.y) ? next : null); // a stake under the scow does not show on deck
    model.raft(max(0, stakes.length - heads.length - works.slung - +!!(works.pile && !works.pile.passed)), sea.level, clock);
    model.show(works, reducedMotion.matches ? 0 : clock, aboard ? 0 : distance());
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
    release: letGo,
    has: (id) => id === "piledriver",
    show(id) {
      if (id !== "piledriver") return;
      if (!available() && when.set(START) === false) return;
      board();
    },
    // Where a ray from the eye meets the deck, and the way there.
    spot({ origin: o, direction: d }) {
      if (!aboard) return null;
      const k = d.y < 0 ? (works.deck - o.y) / d.y : -1, s = o.x + k * d.x - works.x, l = -(o.z + k * d.z) - works.y;
      return k > 0 && abs(s) < A && abs(l) < B ? [s, l] : null;
    },
    travel(spot) { goal = spot; },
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
        push(controls, { held, set, value: (id) => works.ctl[id] }, dt);
        works.step(min(dt, 0.25));
        // Nobody is paid for standing about.
        if ((idle += dt) < REST && !works.over && !works.wrecked) account.pass(dt, works.crew);
        hear();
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
      if (aboard) { if (goal && !works.wrecked) onward(dt); ride(dt); }
      if (due) {
        tick = now + (viewer.software ? 400 : aboard ? 90 : 140);
        word();
        if (aboard) { refresh(); calls.make("Go ashore", () => leave(), true); if (clock % 10 < 0.2) keep(); } else calls.make(atEdge() ? `Row out to the pile driver` : "", () => board(), true);
      }
      voices.update(aboard ? works : null, dt);
      return moved;
    },
  };
}
