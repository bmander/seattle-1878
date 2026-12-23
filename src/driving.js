import * as T from "three";
import { cabControls } from "./cabControls.js";
import { engineSounds, strikesFor } from "./engineSound.js";
import { MPH, psi, YARD } from "./engines.js";
import { closeManual, openManual } from "./manual.js";
import { clamp, wrap } from "./maths.js";
import { engineSteam } from "./steam.js";
import { trains } from "./trains.js";
// Riding and driving the engines: the way up into the cab and down again, hands
// on the levers, the panel for touch and eye, and what the crew has to say.
const { abs, min, max, sin, cos, hypot, round } = Math;
const $ = (id) => document.getElementById(id);
const make = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
// Keys as the browser reports them.
const codes = { "↑": "arrowup", "↓": "arrowdown", "←": "arrowleft", "→": "arrowright", Space: " " };
const code = (k) => codes[k] ?? k.toLowerCase();

const wrecks = {
  head: ["A cylinder head is gone", "Water does not squeeze. It gathered in the cold cylinders and the piston drove it through the front cover. Open the cylinder cocks before you start, and leave them open until dry steam blows."],
  track: ["Off the road", "She took the curve too fast and left the rails. Shut off early, and call the brakemen before the curve, not in it."],
  block: ["A hard stop", "She ran into what stood at the end of the road. Shut off a long way out, blow one short whistle for the brakes, and come in at a walk."],
  plug: ["The plug has melted", "The water fell below the crown of the firebox. The soft plug in it melted, as it was made to, and the steam has put out the fire. It saved the boiler, and you with it."],
};

export function driving({ viewer, city, terrain, pose, canvas, reducedMotion, sound, api }) {
  const town = trains(viewer.scene, city.place, (x, y) => terrain().height(x, y));
  const steam = engineSteam(viewer.scene), voices = engineSounds(sound);
  let aboard = null, controls = [], held = new Set(), drag = null, hover = null, tipSize = [0, 0], look = 0;
  let seat = [0, 0], notice = null, blasts = [], prompt = null, slow = 0, tick = 0, called = 0, clock = 0, prodded = 0, open = true, soft = false;
  const inputs = new Map();
  viewer.terrain.vehicles = (x, y) => town.fills(x, y) && town.fills(x, y, terrain().height(x, y)) && !town.fills(pose.x, pose.y);

  // --- The way aboard. Nothing on the page tells of it. One walks up to an engine. ---
  $("aboard").onclick = () => prompt && (prompt.sw ? byHand(prompt) : board(prompt));

  function restart(train) {
    town.restart(train, clock);
    api.invalidate();
  }
  function board(train) {
    if (pose.photo) return;
    if (aboard) leave(true);
    api.still();
    aboard = train;
    train.aboard = true;
    town.bounds(train);
    town.put(train, clock, 1);
    seat = [...train.model.cab.eye];
    look = train.yaw;
    api.fly();
    ride(0);
    Object.assign(pose, { yaw: train.yaw - 0.06, pitch: -0.36 });
    api.zoom(0.78);
    panel(train);
    document.querySelector("main").classList.add("aboard");
    $("aboard").hidden = true;
    say(train.loco.wrecked ? "" : `Welcome aboard. The rule book is on the table to your left. (U)`, 7);
    if (train.loco.wrecked) mourn(train);
    api.changed();
  }
  // Step down on the nearest ground beside the cab, or walk the ties back to some.
  function leave(quiet = false) {
    if (!aboard) return;
    const train = aboard, { loco, spec, model } = train, { line } = loco;
    loco.secure();
    voices.strike(train, "latch", 0.6);
    let best = null;
    const here = loco.s - spec.length + model.cab.step;
    for (let far = 0; far < 700 && !best; far += far < 8 ? 1 : 3)
      for (const s of far ? [here - far, here + far] : [here])
        for (const out of [2.6, -2.6, 2.1, -2.1, 3.4, -3.4, 1.75, -1.75]) {
          const [x, y, z] = line.at(s), a = line.heading(s), u = x - out * sin(a), v = y + out * cos(a);
          const ground = terrain().height(u, v);
          if (!best && Number.isFinite(ground) && ground > z - 2.4 && ground < z + 1 && !town.fills(u, v) && terrain().valid(u, v)) best = { at: [u, v], far, to: Math.atan2(y - v, x - u) };
        }
    train.aboard = false;
    aboard = null;
    held.clear();
    drag = null;
    blasts = [];
    tipFor(null);
    closeManual();
    viewer.headlight(null);
    document.querySelector("main").classList.remove("aboard");
    $("cab").hidden = $("cabWreck").hidden = $("cabWord").hidden = true;
    api.zoom(1);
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
    inputs.clear();
    const box = $("cab");
    box.hidden = false;
    box.classList.toggle("folded", !open);
    const cap = (c) => [make("span", { textContent: c.name }), ...(c.keys.length ? [make("kbd", { textContent: c.keys.join(" ") })] : [])];
    const slides = make("div", { className: "slides" }), switches = make("div", { className: "switches" });
    for (const c of controls) {
      if (c.kind === "slide") {
        const range = make("input", { type: "range", min: c.range[0], max: c.range[1], step: 0.01, title: c.does });
        range.setAttribute("aria-label", c.name);
        range.oninput = () => set(c.id, +range.value);
        range.onpointerup = () => range.blur();
        const out = make("output");
        slides.append(make("label", {}, make("div", {}, ...cap(c), out), range));
        inputs.set(c.id, (v) => {
          if (document.activeElement !== range) range.value = v;
          const text = c.id === "reverse" ? (abs(v) < 0.05 ? "mid" : `${v > 0 ? "ahead" : "astern"} ${round(train.loco.cutoff * 100)}%`) : v < 0.01 ? (c.id === "throttle" ? "shut" : "off") : round(v * 100) + "%";
          if (out.value !== text) out.value = text;
        });
      } else if (["switch", "hold", "press"].includes(c.kind) && !c.head) {
        const button = make("button", { title: c.does }, ...cap(c));
        if (c.kind === "hold") {
          button.onpointerdown = (e) => { button.setPointerCapture(e.pointerId); work(c.id, true); };
          button.onpointerup = button.onpointercancel = () => work(c.id, false);
        } else button.onclick = () => { work(c.id, true); button.blur(); };
        if (c.kind !== "press") {
          let was;
          inputs.set(c.id, (v) => { if (!!v !== was) button.setAttribute("aria-pressed", (was = !!v)); });
        }
        switches.append(button);
      }
    }
    for (const [n, text] of [[1, "Call car brakes on"], [2, "Call car brakes off"]])
      switches.append(make("button", { title: n === 1 ? "One short whistle" : "Two short whistles", onclick: (e) => { signal(n); e.currentTarget.blur(); } }, make("span", { textContent: text }), make("kbd", { textContent: n })));
    const gauge = (id, name) => { const b = make("b"); inputs.set("read-" + id, (v) => b.textContent !== v && (b.textContent = v)); return make("div", {}, make("small", { textContent: name }), b); };
    const fold = make("button", { className: "plain", textContent: open ? "Hide panel" : "Show panel", onclick: () => { open = !open; box.classList.toggle("folded", !open); fold.textContent = open ? "Hide panel" : "Show panel"; fold.setAttribute("aria-expanded", open); fold.blur(); } });
    fold.setAttribute("aria-expanded", open);
    box.replaceChildren(
      make("div", { className: "cabHead" }, make("strong", { textContent: train.spec.name }),
        make("div", { className: "gauges" }, gauge("steam", "Steam, lb"), gauge("water", "Glass"), gauge("speed", "Speed, by eye"), gauge("cars", "Car brakes"),
          ...(train.yard ? [gauge("load", "Cars"), gauge("switch", "Next switch")] : [])),
        make("div", { className: "cabTools" },
          make("button", { onclick: () => book() }, make("span", { textContent: "Manual" }), make("kbd", { textContent: "U" })), fold,
          make("button", { onclick: climbDown }, make("span", { textContent: "Climb down" }), make("kbd", { textContent: "E" })))),
      ...(train.yard ? [slate()] : []),
      make("div", { className: "cabBody" }, slides, switches));
    refresh();
  }
  // What to do next, chalked up by the crew.
  function slate() {
    const text = make("span");
    inputs.set("slate", (v) => { if (text.textContent !== v) { text.textContent = v; text.parentNode.hidden = !v; } });
    return make("p", { className: "slate" }, make("small", { textContent: "Next" }), text);
  }
  const barWay = (loco) => (abs(loco.ctl.reverse) < 0.05 ? 0 : Math.sign(loco.ctl.reverse));
  function yardGauges({ yard, loco }) {
    const cars = [...loco.behind, ...loco.before], full = cars.filter((c) => c.load > 0.5).length;
    inputs.get("read-load")(!cars.length ? "none" : !full ? `${cars.length} empty` : full === cars.length ? `${full} loaded` : `${full} of ${cars.length} loaded`);
    const next = yard.next(barWay(loco));
    inputs.get("read-switch")(next ? `${next.sw.set ? "siding" : "line"}, ${round(abs(next.far) / YARD)} yds ${next.far > 0 ? "ahead" : "behind"}` : "far off");
    inputs.get("slate")(loco.wrecked ? "" : yard.order());
  }
  function refresh() {
    const { loco } = aboard;
    if (aboard.yard) yardGauges(aboard);
    for (const c of controls) inputs.get(c.id)?.(value(c.id));
    inputs.get("read-steam")(`${round(loco.pressure / psi)}`);
    inputs.get("read-water")(loco.level <= 0 ? "empty" : loco.level >= 1 ? "full" : `${round(loco.level * 100)}%`);
    inputs.get("read-speed")(abs(loco.v) < 0.05 ? "standing" : `${abs(loco.v * MPH).toFixed(abs(loco.v) < 4 ? 1 : 0)} mph`);
    inputs.get("read-cars")(!loco.crewed ? "uncoupled" : abs(loco.brakes - loco.brakesTo) > 0.05 ? (loco.brakesTo ? "winding on" : "letting off") : loco.brakes > 0.5 ? "on" : "off");
  }
  const book = () => {
    api.still();
    held.clear();
    openManual(aboard.spec, { line: aboard.line, yard: aboard.yard?.plan, onClose: api.invalidate });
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
    api.invalidate();
    if (id === "manual") return book();
    if (id === "leave") return climbDown();
    if (id === "gauge") return say(`${round(loco.pressure / psi)} pounds. The valve lifts at ${round(aboard.spec.pressure / psi)}.`);
    if (id === "glass" || id === "tryCocks") {
      const w = loco.level;
      if (id === "tryCocks") voices.strike(aboard, "valve", 1);
      return say(id === "glass" ? (w <= 0 ? "No water in sight. Feed her now, or drop the fire." : `The glass stands ${w > 0.75 ? "high" : w > 0.4 ? "about half full" : w > 0.18 ? "low" : "very low"}.`)
        : `Top cock ${w > 0.85 ? "water" : "steam"}, middle ${w > 0.5 ? "water" : "steam"}, bottom ${w > 0.15 ? "water" : "steam"}.`);
    }
    if (aboard.yard && ["pin", "drop"].includes(id)) {
      if (!loco.crewed) return say(aboard.yard.cuts.length ? "She has no cars. Run up to some at a walk, and they couple." : "She has no cars.");
      const back = loco.coupled, n = loco.setOut(id === "drop");
      if (!n) return say("Only at a stand.");
      return say(`${n === 1 ? "One car is" : `${n} cars are`} cut off${back ? "" : " ahead of her"} and tied down.${loco.crewed ? "" : " Draw away gently."}`);
    }
    if (id === "switch") return throwNext(aboard);
    if (id === "table") {
      const why = aboard.yard.turn();
      if (!why) held.clear();
      return say({
        turning: "It is turning already.", off: "She has to stand on the turntable, with the whole engine on it.",
        cars: "There is no room for the cars on it. Leave them on the line. (Q)", moving: "Bring her to a stand first.",
      }[why] ?? "Two men lean on the poles, and the table swings.");
    }
    if (id === "pin") {
      if (loco.uncouple()) return say("The pin is out and the cars are tied down. Draw ahead gently.");
      return say(loco.coupled ? "Only at a stand." : "Back onto the cars at a walk to couple up again.");
    }
    if (id === "fireman") {
      loco.fireman = !loco.fireman;
      return say(loco.fireman ? "The fireman takes the shovel and the feed." : "The fire and the water are yours now. Watch the glass.");
    }
    if (control(id).crew && loco.fireman) {
      loco.fireman = false;
      say("You have the fire and the water now. Y gives them back to the fireman.", 6);
    }
    if (id === "fuel") {
      if (!ctl.door) say("Open the fire door first. (O)");
      return loco.stoke();
    }
    if (id.startsWith("feed")) {
      const i = +id[4], on = (ctl.feeds[i] = ctl.feeds[i] ? 0 : 1), feed = aboard.spec.feeds[i];
      voices.strike(aboard, "valve", 1);
      if (on && feed.kind === "pump" && !loco.moving) say("The pump works from the crosshead. It feeds when she runs.");
      return;
    }
    if (id === "blower") ctl.blower = ctl.blower ? 0 : 1;
    else if (id === "damper") ctl.damper = ctl.damper > 0.5 ? 0.1 : 1;
    else ctl[id] = !ctl[id];
    voices.strike(aboard, id === "door" ? "door" : id === "blower" ? "valve" : "latch", 0.9);
  }
  // The switchman throws what lies ahead, or behind her when the bar is back.
  function throwNext({ yard, loco }) {
    const way = barWay(loco), next = yard.next(way);
    if (!next) return say(way < 0 ? "There is no switch near behind her." : "There is no switch near ahead. Put the bar toward the one you mean.");
    const why = yard.throw(next.sw);
    say(why ? "There is something standing on the switch." : `${next.sw.name[0].toUpperCase() + next.sw.name.slice(1)} is set for the ${next.sw.set ? "siding" : "line"}.`);
  }
  // Someone on foot can work a stand too.
  function byHand({ sw, train }) {
    const why = train.yard.throw(sw);
    say(why ? "There is something standing on the switch." : `Set for the ${sw.set ? "siding" : "line"}.`);
    called = 0;
    api.invalidate();
  }
  // Short whistles by the count, for the brakemen.
  function signal(n) {
    blasts = [];
    for (let i = 0; i < n; i++) blasts.push([1, 0.34], [0, 0.26]);
  }

  function key(e, down) {
    if (!aboard || pose.photo || e.metaKey || e.altKey || e.ctrlKey || document.querySelector("dialog[open]")) return false;
    const k = e.key.toLowerCase();
    if (!down) {
      held.delete(k);
      if (k === " ") { work("whistle", false); e.preventDefault(); }
      return true;
    }
    if (e.target.closest?.("#settings")) return false;
    if (e.shiftKey && k.startsWith("arrow")) { held.add("look" + k); e.preventDefault(); return true; }
    const c = controls.find((q) => q.keys.some((x) => code(x) === k));
    if (c || ["w", "a", "s", "d"].includes(k)) {
      e.preventDefault();
      if (e.target instanceof HTMLElement && e.target.closest("#cab")) e.target.blur();
    }
    if (["w", "a", "s", "d"].includes(k) || c?.kind === "slide") { held.add(k); api.invalidate(); return true; }
    if (e.repeat) return true;
    if (c) work(c.id, true);
    else if (k === "1" || k === "2") signal(+k);
    else if (k === "h") $("cab").hidden = !$("cab").hidden;
    else if (k === "escape") return false;
    else if (["f", "0"].includes(k)) return false;
    return true;
  }

  // --- Hands in the cab itself: point, press, pull. ---
  const ray = new T.Raycaster(), spot = new T.Vector2();
  function reachFor(e) {
    const r = canvas.getBoundingClientRect();
    spot.set((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height);
    ray.setFromCamera(spot, viewer.camera);
    ray.near = 0;
    ray.far = 2.6;
    const hits = ray.intersectObjects(aboard.model.grabs, false);
    // Of things close together in depth, the smaller one is meant.
    const size = ({ object: { geometry: { parameters: p } } }) => p.width * p.height * p.depth;
    return hits.filter((h) => h.distance < hits[0].distance + 0.3).sort((a, b) => size(a) - size(b))[0]?.object ?? null;
  }
  function tipFor(grab, e) {
    const tip = $("cabTip"), other = hover !== grab;
    if (other) {
      if (hover?.parent?.isMesh) hover.parent.material = hover.material;
      hover = grab;
      if (grab?.parent?.isMesh) grab.parent.material = aboard.model.hot;
      api.invalidate();
    }
    tip.hidden = !grab;
    canvas.style.cursor = grab ? "pointer" : "";
    if (!grab || !e) return;
    if (other) {
      const c = control(grab.name);
      tip.replaceChildren(make("b", { textContent: c.name }), ...(c.keys.length ? [" ", make("kbd", { textContent: c.keys.join(" ") })] : []), make("span", { textContent: c.kind === "slide" ? " drag" : "" }), make("small", { textContent: c.does }));
      tipSize = [tip.offsetWidth, tip.offsetHeight];
    }
    const [w, h] = tipSize;
    tip.style.left = clamp(e.clientX + 16, 8, innerWidth - w - 8) + "px";
    tip.style.top = clamp(e.clientY - h - 14, 8, innerHeight - h - 8) + "px";
  }
  const pull = {
    throttle: (dx, dy) => (dy + dx * 0.25) / 190,
    reverse: (dx, dy) => -dy / 150,
    brake: (dx, dy) => (aboard.spec.lever ? dy / 150 : (dx + dy) / 190),
  };
  const mine = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };
  canvas.addEventListener("pointerdown", (e) => {
    if (!aboard || e.button || pose.photo) return;
    if (drag) return mine(e);
    const grab = reachFor(e);
    if (!grab) return;
    mine(e);
    canvas.setPointerCapture(e.pointerId);
    const c = control(grab.name);
    drag = { id: e.pointerId, c, x: e.clientX, y: e.clientY };
    if (c.kind !== "slide") work(c.id, true);
    tipFor(grab, e);
  }, true);
  canvas.addEventListener("pointermove", (e) => {
    if (!aboard) return;
    if (drag?.id === e.pointerId) {
      mine(e);
      if (drag.c.kind === "slide") set(drag.c.id, value(drag.c.id) + pull[drag.c.id](e.clientX - drag.x, e.clientY - drag.y));
      drag.x = e.clientX;
      drag.y = e.clientY;
    } else if (!drag && !e.buttons && e.pointerType !== "touch") tipFor(reachFor(e), e);
  }, true);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => {
      if (drag?.id !== e.pointerId) return;
      mine(e);
      if (drag.c.kind === "hold" && aboard) work(drag.c.id, false);
      if (e.pointerType === "touch") tipFor(null);
      drag = null;
    }, true);
  canvas.addEventListener("pointerleave", () => aboard && !drag && tipFor(null));

  // --- What the crew says. ---
  function say(text, hold = 4.5) {
    notice = text ? { text, until: clock + hold } : null;
    word();
  }
  function word() {
    const text = notice && notice.until > clock ? notice.text : aboard ? advice(aboard) : "", node = $("cabWord");
    if (node.textContent !== text) node.textContent = text;
    node.hidden = !text;
  }
  function advice(train) {
    const { loco, spec } = train, { ctl } = loco, v = abs(loco.v);
    if (loco.wrecked) return "";
    if (loco.knocking) return "She is knocking! There is water in the cylinders. Open the cocks. (C)";
    if (loco.level < 0.12) return "The water is almost out of the glass. Feed her now. (" + spec.feeds.map((f) => f.key).join(", ") + ")";
    if (loco.slipping) return ctl.sand ? "She is slipping. Ease the throttle. (↓)" : "She is slipping. Ease the throttle, or give her sand. (G)";
    const [low, high] = loco.bounds, { ahead, behind } = train.blocked;
    if (loco.held) return "";
    const stop = (kind, end) => ({
      switch: "The switch is set against her. Have it thrown. (T)", foul: "A car stands too near the track to pass.",
      rope: "The rope is out. Keep off the kip until the cars are back.", table: "The table is turning.",
    })[kind] ?? end;
    if (v < 0.05) {
      if (train.yard && high - loco.nose < 1.5 && ctl.reverse > 0.05) return stop(ahead, "This is the end of the track. Bring the Johnson bar back. (←)");
      if (train.yard && loco.rear - low < 1.5 && ctl.reverse < -0.05) return stop(behind, "This is the end of the track. Put the bar forward. (→)");
      if (high - loco.s < 1.5 && ctl.reverse > 0.05) return ahead ? "There is a train on the road ahead. She can go no farther until it moves." : `This is ${spec.ends[1]}. Bring the Johnson bar back to return. (←)`;
      if (loco.rear - low < 1.5 && ctl.reverse < -0.05) return behind ? "There is a train standing behind." : `This is ${spec.ends[0]}. Put the bar forward to run back. (→)`;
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
      return `${train.yard && (loco.v > 0 ? ahead : behind) !== "end" ? { switch: "A switch set against her", foul: "A car foul of the track", rope: "The rope is out", table: "The table" }[loco.v > 0 ? ahead : behind] : !train.yard && (loco.v > 0 ? ahead : behind) ? "A train on the road" : loco.v > 0 ? "The end of the road" : "The other end"}, ${round(room / YARD / 5) * 5} yards. ${ctl.throttle > 0.02 ? "Shut off. (↓) " : ""}${loco.crewed && !loco.brakesTo ? "Whistle for brakes. (1)" : ""}`;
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
      for (const strike of strikesFor(type, detail, train.spec)) voices.strike(train, ...strike);
      if (train !== aboard) continue;
      if (type === "signal") say(!train.loco.crewed ? "" : detail === 1 ? "The brakemen wind down the brakes." : detail === 2 ? "The brakemen let the brakes off." : detail === 3 ? "Three short: backing up. Now put the bar back." : "");
      if (type === "couple") say("Coupled. Two short whistles will let the brakes off.");
      if (type === "noFuel") say("The bunker is empty.");
      if (type === "wreck") mourn(train);
    }
  }
  // The sounds and the news of the yards.
  const works = {
    switch: [["latch", 1, 0], ["link", 0.5, 0.25]], turn: [["door", 0.6, 0]], turned: [["latch", 1, 0]], fill: [["scoop", 1, 0], ["tip", 1, 0.5], ["tip", 0.8, 1.6]],
    lower: [["link", 0.6, 0]], back: [["link", 0.7, 0]], dump: [["tip", 0.5, 0]],
  };
  const news = {
    turned: () => "She is round, and the table is locked.", filled: () => "The cars are full.",
    lower: (n) => `The gang makes the rope fast, and ${n === 1 ? "the car goes" : `${n} cars go`} down to the bunker.`,
    raise: () => "The bunker has the coal. The drum winds the cars up again.", back: () => "The empty cars are back on the kip.",
  };
  function hearYard(train) {
    for (const [type, detail] of train.yard.take()) {
      for (const strike of works[type] ?? []) voices.strike(train, ...strike);
      if (train === aboard && news[type]) say(news[type](detail), 6);
    }
  }
  // What went wrong, and the way to begin again.
  function mourn(train) {
    const [title, text] = wrecks[train.loco.wrecked];
    $("cabWreck").replaceChildren(make("h3", { textContent: title }), make("p", { textContent: text }),
      make("div", { className: "choices" }, make("button", { textContent: "Begin again", onclick: () => { restart(train); town.bounds(train); $("cabWreck").hidden = true; api.changed(); } }), make("button", { className: "plain", textContent: "Climb down", onclick: () => { train.loco.v = train.loco.rim = 0; leave(); } })));
    $("cabWreck").hidden = false;
  }
  // --- The seat. The eye rides with the engine, and turns with it. ---
  const eye = new T.Vector3();
  function ride(dt) {
    const { model, loco, yaw } = aboard, { cab } = model;
    pose.yaw += wrap(yaw - look);
    look = yaw;
    const k = (x) => +held.has(x), f = k("w") - k("s"), r = k("d") - k("a");
    if (f || r) {
      const a = pose.yaw - yaw, d = (dt * 1.1) / max(1, hypot(f, r));
      const s = clamp(seat[0] + d * (f * cos(a) + r * sin(a)), cab.back + 0.28, cab.front - 0.42);
      let l = clamp(seat[1] + d * (f * sin(a) - r * cos(a)), -cab.half - 0.42, cab.half + 0.42);
      // One can lean out where the side is open, between the posts.
      const inside = cab.half - 0.24, wide = s > cab.lean[0] + 0.08 && s < cab.lean[1] - 0.08;
      if (abs(l) > inside && !wide) l = abs(seat[1]) > inside ? seat[1] : Math.sign(l) * inside;
      if (abs(l) <= inside || wide) seat = [s, l];
    }
    const turn = k("lookarrowleft") - k("lookarrowright"), nod = k("lookarrowup") - k("lookarrowdown");
    if (turn || nod) api.rotate(pose.yaw + turn * dt * 1.5, clamp(pose.pitch + nod * dt, -1.3, 1.32));
    const rough = reducedMotion.matches ? 0 : min(1, abs(loco.v) / 7), t = loco.travelled;
    eye.set(seat[0], cab.floor + 1.67 + rough * (0.006 * sin(t * 0.86) + 0.004 * sin(t * 2.3)), -seat[1] + rough * 0.012 * sin(t * 0.55));
    if (loco.slipping && rough) eye.y += 0.003 * sin(clock * 60);
    eye.applyMatrix4(model.group.matrixWorld);
    Object.assign(pose, { x: eye.x, y: -eye.z, z: eye.y - 1.67 });
  }

  const forward = new T.Vector3(), lampAt = new T.Vector3();
  return {
    town, board, leave, key,
    // Hands off, when the page loses the keyboard.
    release() {
      held.clear();
      if (aboard && !blasts.length) aboard.loco.ctl.whistle = 0;
    },
    get aboard() { return aboard; },
    // Whether to draw at the lower resolution while she runs.
    get coarse() { return !!aboard && soft; },
    show(key) { const train = town.find(key); if (train) board(train); },
    // A click on a train from the ground.
    pick(hit) {
      for (let o = hit?.object; o; o = o.parent) if (o.userData.train) { offer(o.userData.train); return true; }
      return false;
    },
    // Called every frame. Tells whether the picture has changed.
    step(dt, now) {
      clock += dt;
      const shown = !pose.photo;
      town.group.visible = shown;
      if (!shown) { sounds(dt); return false; }
      if (aboard) {
        const { loco } = aboard;
        // A paused page or an open book holds the engine, not the fire.
        if (document.querySelector("dialog[open]")) { sounds(dt); return false; }
        for (const c of controls) {
          if (c.kind !== "slide") continue;
          const [up, down] = c.keys.map((k) => +held.has(code(k))), way = c.id === "reverse" ? down - up : up - down;
          if (way) set(c.id, loco.ctl[c.id] + way * c.rate * dt);
        }
        if (blasts.length) {
          loco.ctl.whistle = blasts[0][0];
          if ((blasts[0][1] -= dt) <= 0) blasts.shift();
          if (!blasts.length) loco.ctl.whistle = 0;
        }
      }
      let moved = town.step(dt, clock);
      for (const t of town.list) {
        if (t.aboard || t.loco.busy) hear(t);
        if (t.yard) hearYard(t);
      }
      const close = town.nearest(pose.x, pose.y);
      if (town.detail(pose.x, pose.y, pose.zoom * (viewer.software ? 0.4 : 1))) moved = true;
      // An engine that stands near by breathes, a few times a second.
      const lively = close.far < 45 && !viewer.software && !reducedMotion.matches;
      if (aboard) {
        ride(dt);
        if (aboard.loco.supply(dt)) say("The crew takes on water, fuel and sand while she stands here.", 6);
        slow += (dt - slow) * 0.06;
        soft = viewer.software || (soft ? slow > 0.021 : slow > 0.034);
        lampAt.copy(aboard.model.places.headlamp).applyMatrix4(aboard.model.group.matrixWorld);
        forward.set(1, -0.06, 0).transformDirection(aboard.model.group.matrixWorld);
        viewer.headlight(lampAt, forward, aboard.loco.ctl.lamp ? 1 : 0);
        // At a stand only the fire and the needles move. Spare the machine.
        if (!aboard.loco.busy && !aboard.yard?.busy && !held.size && !drag && now < tick) moved = false;
      }
      if (!moved && now >= tick && (aboard || lively)) {
        if (!aboard) town.put(close.train, clock, 0.09);
        moved = true;
      }
      if (moved || steam.busy && now >= tick) {
        const alive = town.list.filter((t) => t.aboard || t.loco.busy || lively && t === close.train);
        steam.update(alive, min(0.1, clock - prodded), viewer.camera);
        prodded = clock;
        moved = true;
      }
      if (now >= tick) {
        tick = now + (viewer.software ? 400 : 70);
        sounds(dt);
        word();
        if (aboard) refresh();
        else offer(document.querySelector("dialog[open]") ? null : close.far < 5 ? close.train : standBy(), true);
      } else if (aboard?.loco.busy) sounds(dt);
      return moved;
    },
  };
  function sounds(dt) { voices.update(town.list, dt, clock); }
  // A switch stand within reach of someone on foot.
  function standBy() {
    for (const train of town.list) {
      const sw = train.works?.within(pose.x, pose.y, 2.4);
      if (sw) return { sw, train };
    }
    return null;
  }
  function offer(train, passing = false) {
    if (!passing) called = clock + 8;
    else if (!train && clock < called) return;
    prompt = train;
    const node = $("aboard");
    if (train && !aboard) {
      const text = train.sw ? `Throw the switch for the ${train.sw.set ? "line" : "siding"}` : "Climb aboard the " + train.spec.name;
      if (node.firstChild?.textContent !== text) node.replaceChildren(make("span", { textContent: text }), make("kbd", { textContent: "E" }));
    }
    node.hidden = !train || !!aboard;
  }
}
