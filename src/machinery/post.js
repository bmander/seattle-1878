import { beckon, carries, code, crewWord, make } from "./hands.js";
import { wrap } from "../maths.js";
// What all controls have in common, those in a house, in a cab and on a platform: when they
// are within reach, the keys, the words of the crew, what the page offers to somebody who walks
// up, and the parts of the panel. What a control does, and what there is to say, each of them
// knows by itself.
//
// The visitor has one way to be in the town: on foot. The controls of a place show when one comes
// near it, and go when one walks away. Nobody sits down to them or gets up. An engine, a car, a
// wagon or a bicycle carries whoever has climbed up, and that is a way of moving, like the
// stairs. What one works there is a place as any other.
const $ = (id) => document.getElementById(id);
const steps = ["w", "a", "s", "d"];

// --- Within reach. ---
const { abs, hypot } = Math;
export const NEAR = 1.9, AWAY = 0.6; // metres from which a place shows, and how much farther off it goes again
const FIRST = 0.5; // metres that another place has to be nearer than the one at hand
const TURN = 0.25; // metres that a radian counts, for one who looks elsewhere
const LEVEL = 0.6; // metres: beyond that it is another floor
// The place that somebody has come to, or null. at is [s, l, z] of the feet in the frame of the
// places, yaw the way of the eyes there, and now the place at hand, which one does not lose by
// a step to the side. A place has at, look, and perhaps spots, for several machines of a kind,
// and near, if it shows from another distance.
export function reach(places, [s, l, z], yaw, now = null) {
  let best = null, least = Infinity;
  for (const place of places) for (const [a, b, c] of place.spots ?? [place.at]) {
    if (abs(z - c) > LEVEL) continue;
    const far = hypot(s - a, l - b) + TURN * abs(wrap(yaw - place.look[0])), own = place === now;
    if (far > (place.near ?? NEAR) + (own ? AWAY : 0)) continue;
    if (far - (own ? FIRST : 0) < least) { least = far - (own ? FIRST : 0); best = place; }
  }
  return best;
}
// The same in a cab, where the places are close together and one looks out of the window.
const LEVERS = 1.3, BACK = 0.4; // metres
export const atLevers = (seat, eye, now) => hypot(seat[0] - eye[0], seat[1] - eye[1]) < LEVERS + (now ? BACK : 0);

// Whether a key that goes down is meant for something else than the controls.
export const elsewhere = (e, pose) => !!(pose.photo || e.metaKey || e.altKey || e.ctrlKey || document.querySelector("dialog[open]") || e.target.closest?.("#settings"));

// What a key does at the controls. held gets those that work for as long as they are down, and
// caught holds the ones that have to be pressed afresh, see push below. find(key) gives the
// control that it belongs to. dial(control, way, again) turns a dial, one way with its first
// key. press(key) sees to what is no control, and tells whether it did. The answer tells
// whether the key is dealt with. All others go on to the walk, W, A, S, D and the arrows first of
// all, but not those that would take one elsewhere in town. On a ride only those in free do.
// With steps W, A, S and D are held as well, for what goes by them.
export function keyboard({ pose, held, caught, find, work, stir, dial, press, free, steps: mine }) {
  return (e, down) => {
    const k = e.key.toLowerCase(), c = find(k);
    // A key let go counts in any case, or what it held would run on.
    if (!down) {
      held.delete(k);
      held.delete("look" + k);
      caught?.delete(k);
      if (c?.kind === "hold") { work(c.id, false); e.preventDefault(); }
      return true;
    }
    if (elsewhere(e, pose)) return false;
    if (e.shiftKey && k.startsWith("arrow")) { held.add("look" + k); e.preventDefault(); return true; }
    const walks = !c && !(mine && steps.includes(k)) && (steps.includes(k) || k.startsWith("arrow"));
    if (walks) return false;
    if (c || steps.includes(k)) {
      e.preventDefault();
      if (e.target instanceof HTMLElement && e.target.closest("#cab")) e.target.blur();
    }
    if (steps.includes(k) && !c || c?.kind === "slide") { held.add(k); stir(); return true; }
    if (c?.kind === "dial") { dial(c, code(c.keys[0]) === k ? 1 : -1, e.repeat); return true; }
    if (e.repeat) return true;
    if (c) { work(c.id, true); return true; }
    const done = press?.(k);
    if (done !== undefined) return done;
    if (k === "h" && holder) { $("cab").hidden = !$("cab").hidden; return true; }
    return free ? !free.includes(k) : /^[1-9r]$/.test(k);
  };
}
export const byKey = (controls, k) => controls.find((c) => c.keys.some((x) => code(x) === k));

// The slides whose keys are down move on. The first key is for more, but an arrow to the left
// is always for less.
export function push(controls, { held, caught, value, set }, dt) {
  for (const c of controls) {
    if (c.kind !== "slide") continue;
    const keys = c.keys.map(code), [more, less] = c.keys[0] === "←" ? [keys[1], keys[0]] : keys;
    const down = (k) => +(held.has(k) && !caught?.has(k)), way = down(more) - down(less);
    if (!way) continue;
    const was = value(c.id), v = was + way * c.rate * dt;
    // The lever drops into its notch in the middle and stays until the key is pressed afresh.
    if (c.detent && was * v < 0) { set(c.id, 0); caught.add(way > 0 ? more : less); }
    else set(c.id, v);
  }
}

// The line for the crew: what somebody has just said, for as long as it holds, and else what
// advice() has to tell. mute() is for the time in which nobody speaks.
export function crew({ clock, mute, advice }) {
  let notice = null;
  function say(text, hold = 4.5) {
    notice = text ? { text, until: clock() + hold } : null;
    word();
  }
  function word() {
    crewWord(say, mute?.() ? "" : notice && notice.until > clock() ? notice.text : advice?.() || "");
  }
  return {
    say, word,
    hush() {
      notice = null;
      crewWord(say, "");
    },
  };
}

// The button that offers what stands near. What one has clicked on stays there for eight
// seconds, whatever one passes. With eager only an empty offer has to wait.
export function offers(clock, eager = false) {
  const me = {};
  let called = 0;
  return {
    wait(seconds) { called = clock() + seconds; },
    end: () => beckon(me, ""),
    // Up on something that carries one, and down again. The button is for the way down then.
    // timed: the glass with the hours stays for whoever is aboard, see ribbon.js.
    ride(on, { timed = false } = {}) {
      const { classList } = document.querySelector("main");
      carries(on ? me : null);
      classList.toggle("aboard", on);
      classList.toggle("timed", on && timed);
      called = -Infinity;
      if (!on) beckon(me, "");
    },
    make(text, act, passing = false) {
      if (!passing) this.wait(8);
      else if (!(eager && text) && clock() < called) return;
      beckon(me, text, act);
    },
  };
}

// --- The panel. ---
export const tool = (name, key, onclick, more) => make("button", { ...more, onclick }, make("span", { textContent: name }), make("kbd", { textContent: key }));
// Folds the panel, and keeps it so from one place to the next.
let open = true;
export function folding() {
  return {
    get open() { return open; },
    button(box) {
      const show = () => {
        box.classList.toggle("folded", !open);
        fold.textContent = open ? "Hide panel" : "Show panel";
        fold.setAttribute("aria-expanded", open);
      };
      const fold = make("button", { className: "plain", onclick: () => { open = !open; show(); fold.blur(); } });
      show();
      return fold;
    },
  };
}
// There is one panel, for the place at hand. Who shows it may take it away again, and nobody else.
let holder = null;
export function showPanel(who, ...parts) {
  const box = $("cab");
  holder = who;
  box.classList.toggle("tram", !!who.tram); // see cab.css
  box.replaceChildren(...parts);
  box.hidden = false;
}
export function clearPanel(who) {
  if (holder !== who) return;
  holder = null;
  $("cab").hidden = true;
}
// What went wrong, and two ways to go on, each with its name and what it does.
export const clearWreck = () => { $("cabWreck").hidden = true; };
export function wreckNote([title, text], [first, again], [second, away]) {
  $("cabWreck").replaceChildren(make("h3", { textContent: title }), make("p", { textContent: text }),
    make("div", { className: "choices" }, make("button", { textContent: first, onclick: again }), make("button", { className: "plain", textContent: second, onclick: away })));
  $("cabWreck").hidden = false;
}

// The places of a house, each with somebody of the crew who has it until a visitor takes it,
// and the button that sends the whole crew away. show() tells who has which.
// go() is the way to another of them.
export function placeRow({ stations, at, inputs, go, workAlone }) {
  const places = make("div", { className: "places" });
  stations.forEach((s, i) => {
    const button = tool(s.name, i + 1, () => { go(s); button.blur(); });
    if (s === at) button.setAttribute("aria-current", "true");
    inputs.set("place-" + s.id, (crew) => {
      button.classList.toggle("yours", !crew);
      button.title = crew ? `The ${s.crew} works here` : "You have this place";
    });
    places.append(button);
  });
  const alone = tool("", "X", () => { workAlone(); alone.blur(); }, { className: "plain", title: "Take every place yourself, or give them all back" });
  inputs.set("alone", (v) => { const text = v ? "Call the crew" : "Work alone"; if (alone.firstChild.textContent !== text) alone.firstChild.textContent = text; });
  return {
    places, alone,
    show(crew) {
      for (const { id } of stations) inputs.get("place-" + id)(crew[id]);
      inputs.get("alone")(stations.every(({ id }) => !crew[id]));
    },
  };
}
