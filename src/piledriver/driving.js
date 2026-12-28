import { inventory, money } from "../inventory.js";
import { engineSteam } from "../machinery/steam.js";
import { gaugeRow, hands, make, notches, panelRows, partOf } from "../machinery/hands.js";
import { closeManual, openBook } from "../machinery/manual.js";
import { byKey, clearPanel, clearWreck, crew, folding, keyboard, offers, placeRow, push, showPanel, tool, wreckNote } from "../machinery/post.js";
import { lookRound } from "../machinery/seat.js";
import { clamp, wrap } from "../maths.js";
import { sea } from "../tide.js";
import { day, when } from "../time.js";
import { Account, rates } from "./account.js";
import { SHOVEL } from "./driverEngine.js";
import { accountBook, driverBook } from "./driverBook.js";
import { controls as all, controlsAt } from "./driverControls.js";
import { driverModel } from "./driverModel.js";
import { afloat, deck, driven, EYE, pile, START, stakes, stations } from "./driverPlan.js";
import { driverSounds } from "./driverSound.js";
import { driverSteam } from "./driverSteam.js";
import { advice, inches, readings, refusals, wrecks } from "./driverWords.js";
import { Driver, ROOM } from "./driverWorks.js";
// Working on the pile driver. It lies off the end of the lumber wharf at Seneca Street, and one
// is rowed out to it. While one is aboard the scow carries one along, and the crew does whatever
// one leaves alone. Without a visitor the work rests. Every pile that is accepted is paid for at
// once, and what is left of the price goes into the inventory.
const { abs, hypot, max, min, round } = Math;
const $ = (id) => document.getElementById(id);
const STORE = "sea1878.piles.v1";
const SEEN = 700, ALIVE = 130, NEAR = 5; // metres: drawn at all, seen to ride on the water, and close enough to the edge of the deck to be fetched
const REST = 75; // seconds without anything done after which the clock for the wages stands
const HALF = 0.5 / 365;
const greetings = {
  fire: "This is the boiler. The book hangs by every place. (U)",
  engine: "The hoisting engine. One lever lifts the hammer, and gravity does the rest.",
  lines: "The winch heads and the lines. The red flag shows where the next pile goes.",
};

export function pileDriving({ viewer, terrain, pose, canvas, reducedMotion, sound, api }) {
  let kept = {};
  try { kept = JSON.parse(localStorage.getItem(STORE)) ?? {}; } catch { /* It begins anew. */ }
  const whole = (x, most) => (Number.isInteger(x) && x > 0 ? min(x, most) : 0);
  let account = new Account(kept.account), heads = Array.isArray(kept.heads) ? kept.heads.filter(Number.isFinite).slice(0, stakes.length) : [];
  const fresh = (slung = 0) => { const d = new Driver({ done: heads.length, slung: min(slung, stakes.length - heads.length) }); d.bed = bedAt; return d; };
  const bedAt = (x, y) => { const z = terrain().outland?.bed?.(x, y); return Number.isFinite(z) ? z : -60.3; };
  let works = fresh(whole(kept.slung, ROOM));
  const voices = driverSounds(sound), steam = engineSteam(viewer.scene), breathe = driverSteam();
  let model = null, aboard = false, at = stations[2], controls = [], inputs = new Map(), row = null;
  let clock = 0, tick = 0, shown = 0, look = 0, idle = 0, pages = "", moving = false;
  const held = new Set(), caught = new Set(), calls = offers(() => clock), fold = folding(), me = {};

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
  function board(id) {
    if (aboard || !available() || toDay() === false) return;
    model ??= driverModel(viewer.scene);
    waters();
    api.still();
    aboard = true;
    at = stations.find((s) => s.id === id) ?? at;
    idle = 0;
    api.fly();
    calls.ride(true);
    model.group.visible = true;
    draw(0);
    face();
    api.zoom(0.8);
    panel();
    say(works.over ? "Every pile of this job is driven." : heads.length ? `Back aboard. ${heads.length} of ${stakes.length} piles stand.` : `A skiff brings you out. It is ${day(START)}, and ${stakes.length} piles are to be driven here.`, 7);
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
  const ashore = () => leave();
  // To another place on the deck.
  function go(station) {
    if (!aboard || at === station) return;
    letGo();
    at = station;
    face();
    panel();
    say(greetings[at.id], 5);
    api.changed();
  }
  function face() {
    look = 0;
    Object.assign(pose, { yaw: at.look[0], pitch: at.look[1] });
    ride(0);
  }
  function letGo() {
    held.clear();
    caught.clear();
    grips.let();
    for (const c of controls) if (c.kind === "hold") works.ctl[c.id] = 0;
  }
  function ride(dt) {
    const e = model.eye(at.at, EYE), yaw = model.scow.rotation.y;
    pose.yaw += wrap(yaw - look);
    look = yaw;
    lookRound({ pose, held, rotate: api.rotate }, dt);
    Object.assign(pose, { x: e.x, y: -e.z, z: e.y - 1.67 });
  }

  // --- The panel. ---
  function panel() {
    controls = controlsAt(at.id);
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
        const no = id === "pitch" ? works.barred : ["ahead", "astern", "port", "starboard"].includes(id) && ctl.fast ? "madeFast" : null;
        if (works.wrecked) return say(refusals.wrecked);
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
      return say(crew ? `The ${at.crew} takes the ${at.name.toLowerCase()} again, for $${(rates.day[at.id] / 100).toFixed(2)} a day.` : `The ${at.crew} steps back. The ${at.name.toLowerCase()} is yours.`);
    }
    if (c.kind === "read") return void say(id === "gauge" ? `${round(works.boiler.pressure / 6.895)} pounds. The valve lifts at ninety.` : works.boiler.water <= 0 ? "No water in sight! Start the pump now, and let the fire die." : `The glass stands ${works.boiler.water > 0.75 ? "high" : works.boiler.water > 0.4 ? "about half full" : works.boiler.water > 0.18 ? "low" : "very low"}.`);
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
    pose, held, caught, work, stir: api.invalidate, free: ["escape", "f", "0", "e", "i"],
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
  const turn = notches(work);
  const within = { get grabs() { return model.grabs.filter((g) => control(g.name)); }, get hot() { return model.hot; } };
  const grips = hands({
    viewer, canvas, control, work,
    model: () => (aboard && model && !pose.photo ? within : null),
    pull(c, dx, dy) {
      if (c.kind === "slide") return set(c.id, works.ctl[c.id] - dy / 190);
      turn(c, dx, dy);
    },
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
    say(`Pile ${heads.length} will do: ${test}. ${pay ? `${money(pay)} go into your purse.` : left > 0 ? `Its ${money(left)} go to what you owed.` : `It has cost ${money(-left)} more than it brought, and you owe ${money(account.owed)}.`}${owed && pay ? " What you owed is paid." : ""}${heads.length % 8 ? "" : heads.length === stakes.length ? " That was the last one." : " This row is full, and the carpenters cap it."}`, 10);
    toDay();
    api.changed();
  }
  function mourn(what) {
    account.repair(what);
    const mend = () => { works.mend(); clearWreck(); idle = 0; api.changed(); };
    const [title, text] = wrecks[what];
    wreckNote([title, `${text} It costs you ${money(rates[what])}.`], ["Mend it and go on", mend], ["Leave it to the crew", () => { mend(); works.secure(); leave(); }]);
  }

  // --- The picture. ---
  function draw(dt) {
    // The last one is drawn in the leads until the scow has cast off from it.
    const count = standing();
    model.stand(min(count, heads.length - +!!works.pile?.passed), heads, sea.level, stakes[count]);
    model.raft(max(0, stakes.length - heads.length - works.slung - +!!(works.pile && !works.pile.passed)), sea.level, clock);
    const move = model.show(works, reducedMotion.matches ? 0 : clock, dt);
    for (const name in voices.places) model.spot({ hammer: "head", engine: "drum", stack: "stack", deck: "plug" }[name], voices.places[name]);
    // The blow comes from where the hammer is, and not from the block above it.
    voices.places.hammer.y = works.deck + works.hammer.z;
    return move;
  }
  const distance = () => hypot(pose.x - works.x, pose.y - works.y);
  const atEdge = () => hypot(pose.x - deck.edge[0], pose.y - deck.edge[1]) < NEAR && abs(pose.z - deck.z) < 1.5;

  return {
    board, leave, key, keep,
    stands: afloat,
    get aboard() { return aboard; },
    get model() { return model; },
    get works() { return works; },
    get account() { return account; },
    get lively() { return moving; },
    release: letGo,
    has: (id) => id === "piledriver",
    show(id) {
      if (id !== "piledriver") return;
      if (!available() && when.set(START) === false) return;
      board();
    },
    pick(hit) {
      if (aboard || !partOf(hit, model?.group)) return false;
      if (distance() < 120) calls.make("Row out to the pile driver", () => board());
      return true;
    },
    step(dt, now) {
      const far = distance(), here = available() && far < SEEN;
      moving = false;
      if (!here) {
        const was = !!model?.group.visible;
        if (aboard) leave(true);
        if (model) model.group.visible = false;
        calls.end();
        voices.update(null, dt);
        while (steam.busy) steam.update([], 0.5, viewer.camera);
        return was;
      }
      model ??= driverModel(viewer.scene);
      if (document.querySelector("dialog[open]")) { voices.update(works, 0); return false; }
      clock += dt;
      waters();
      let moved = !model.group.visible;
      model.group.visible = true;
      if (aboard) {
        push(controls, { held, caught, set, value: (id) => works.ctl[id] }, dt);
        works.step(min(dt, 0.25));
        // Nobody is paid for standing about.
        if ((idle += dt) < REST && !works.over && !works.wrecked) account.pass(dt, works.crew);
        hear();
        moving = true;
      }
      shown += dt;
      const due = now >= tick;
      if (aboard || moved || due && far < ALIVE && !viewer.software && !reducedMotion.matches || due && shown > 20) {
        draw(shown);
        steam.update([], min(0.2, shown), viewer.camera, (tools, passed) => breathe(works, model, tools, passed));
        shown = 0;
        moved = true;
      }
      if (aboard) ride(dt);
      if (due) {
        tick = now + (viewer.software ? 400 : aboard ? 90 : 140);
        word();
        if (aboard) { refresh(); calls.make("Go ashore", ashore, true); if (clock % 10 < 0.2) keep(); } else calls.make(atEdge() ? `Row out to the pile driver` : "", () => board(), true);
      }
      voices.update(aboard ? works : null, dt);
      return moved;
    },
  };
}
