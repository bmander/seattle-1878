// The magnifier on the rule of the years, like that on the rule of a table saw. Under the glass
// the piece of the rule at the needle is so large that one sees its hours: skies in the colours
// of each hour, with the weather, the way of the sun and the moon of that night. Towards the rim
// the days crowd together until they are as small as the years outside.
// The rule and the glass are each pulled by themselves, and what one takes hold of stays under the
// finger: years on the rule, hours in the glass. With shift the rule is geared down, so that one
// can choose a week. The glass always enlarges as much, so on a pull of the rule the days rush by
// under it. With shift the glass itself enlarges more, until a minute takes a pixel.
import { skyOf } from "./daylight.js";
import { clamp, mix } from "./maths.js";
import { heightAt, moonAt } from "./sun.js";
import { weatherAt } from "./weather.js";
import { LAST, SUMMER, YEAR, dayOf, oclock, still, weekday, when, yearOf } from "./time.js";
import { RULE, go as journey, notch } from "./timeline.js";

const HOUR = 1 / 24, QUARTER = HOUR / 4;
// How many pixels one pulls the rule for a day while shift is down. A week takes seven times that.
const FINE = 1;
// How many pixels a day takes in the glass while shift is down: one for every minute.
export const CLOSE = 1440;
// How many pixels one has to pull for a day: unit in the glass, and on the rule pixels for a year.
export const geared = ({ hours, fine }, unit, pixels) => hours ? fine ? CLOSE : unit : fine ? FINE : pixels / YEAR;
// A pull that ends in motion runs on, and dies away over so many seconds down to so many pixels a second.
const COAST = 0.42, CREEP = 20;
// Days from picture to picture that the glass shows at most, and over how much of a day they blur at most.
const RUSH = 0.3, BLUR = 0.94;
// They run together the more the closer they come to so many days from picture to picture, about 15
// a second. Until then the nights blink, but the glass is smaller than what WCAG counts as a flash.
const SWIFT = 0.25;
const MARCH = 80;
const { abs, exp, floor, max, min, PI, round, sin } = Math;
const css = (c, a = 1) => `rgba(${c.map((v) => round(clamp(v) * 255)).join()},${a})`;

// What one would call the light of an hour.
export function called(at) {
  const hour = (at - floor(at)) * 24, alt = heightAt(at), am = hour < 12;
  if (alt < -12) return "night";
  if (alt < -4) return am ? "dawn" : "dusk";
  if (alt < 1.2) return am ? "sunrise" : "sunset";
  if (alt < 11) return am ? "early sun" : "golden hour";
  return abs(hour - 12) < 1 ? "midday" : am ? "morning" : "afternoon";
}

// The scale of a glass half as wide as half, whose rim takes so many pixels, by the pixels of a
// day in it and those of a year on the rule. Where a time lies, in pixels from the needle, for
// the days from it, and the other way round. At the rim both agree with the rule.
export function glass({ half, rim, unit, pixels }) {
  const flat = half - rim, near = flat / unit, far = (half / pixels) * YEAR, grow = Math.log(far / near) / rim;
  return {
    flat,
    day(x) {
      const a = abs(x), d = a <= flat ? a / unit : a <= half ? near * exp((a - flat) * grow) : (a / pixels) * YEAR;
      return x < 0 ? -d : d;
    },
    x(day) {
      const d = abs(day), x = d <= near ? d * unit : d <= far ? flat + Math.log(d / near) / grow : (d / YEAR) * pixels;
      return day < 0 ? -x : x;
    },
  };
}

export function ribbon(rule) {
  const $ = (id) => document.getElementById(id);
  const box = $("timeline"), strip = $("strip");
  const pen = strip.getContext("2d"), tiles = new Map(), first = dayOf(SUMMER), last = dayOf(LAST) + 1 - 1e-5;
  // A pull: grip says what it has hold of, turn the days that the next frame has to go, and speed the pixels a second.
  let held = null, pulling = false, grip = { hours: false, fine: false }, turn = 0, speed = 0, wheel = 0, spare = 0, mine = 0;
  let flow = 0, phase = 0, tint = null, was = when.at, at = when.at, told = "", wide = 0, high = 0, dots = 1, unit = 104, rim = 34;
  // Whether shift is down with the pointer over the glass, how close the glass is from 0 to 1, and the pixels of a day by that.
  let over = false, shift = false, near = 0, span = unit;

  // One strip from noon to noon, so that no night is cut in two. While the years run past, their
  // weather would flash. Then the days are fair, and those of half a month share one.
  function tile(day, fair = false) {
    const key = fair ? "fair" + floor(day / 15) : day;
    let t = tiles.get(key);
    if (t) return t;
    if (tiles.size > 60) tiles.delete(tiles.keys().next().value);
    t = document.createElement("canvas");
    t.width = round(unit * dots);
    t.height = round(high * dots);
    const c = t.getContext("2d"), w = t.width, h = t.height, step = max(1, round(dots));
    for (let x = 0; x < w; x += step) {
      const q = skyOf(clamp(day + 0.5 + (x + step / 2) / w, 0, last), false, fair ? 9 : 0), sky = c.createLinearGradient(0, 0, 0, h);
      const cloudy = mix(q.high, q.white, q.puff * 0.35);
      sky.addColorStop(0, css(q.top));
      sky.addColorStop(0.5, css(cloudy));
      sky.addColorStop(1, css(mix(q.low, q.glow, 0.75)));
      c.fillStyle = sky;
      c.fillRect(x, 0, step, h);
      const chance = abs(sin(day * 127.1 + x * 311.7) * 43758.5453) % 1;
      if (q.stars > 0.35 && chance < 0.3) {
        c.fillStyle = `rgba(255,250,235,${q.stars * (0.35 + 2 * chance)})`;
        c.fillRect(x, ((chance * 97) % 1) * h * 0.72, dots, dots);
      }
    }
    // Rain falls in fine lines, and snow in dots.
    if (!fair) for (let x = 0; x < w; x += 3 * step) {
      const { rain, snow } = weatherAt(clamp(day + 0.5 + x / w, 0, last)), chance = abs(sin(day * 53.7 + x * 97.3) * 43758.5453) % 1;
      if (rain < 0.05 || chance > 0.35 + rain) continue;
      const y = ((chance * 61) % 1) * h * 0.6;
      c.fillStyle = `rgba(240,246,255,${snow > 0.5 ? 0.85 : 0.5})`;
      if (snow > 0.5) c.fillRect(x, y, 1.6 * dots, 1.6 * dots);
      else c.fillRect(x, y, max(1, 0.7 * dots), h * (0.14 + 0.2 * rain));
    }
    // The moon where it stands highest in the dark, with its phase.
    let best = null;
    for (let u = 0.06; u < 0.95; u += 0.01) {
      const at = day + 0.5 + u, m = moonAt(at, (at - floor(at)) * 24);
      if (heightAt(at) < -5 && m.alt > (best?.alt ?? 6)) best = { ...m, u };
    }
    if (!fair && best && best.lit > 0.03) moon(c, best.u * w, h * 0.33, 4.4 * dots, best);
    tiles.set(key, t);
    return t;
  }
  // The same sky from close by, a strip for every two hours.
  const PART = 1 / 12;
  function close(k) {
    const key = "near" + k;
    let t = tiles.get(key);
    if (t) return t;
    if (tiles.size > 60) tiles.delete(tiles.keys().next().value);
    t = document.createElement("canvas");
    t.width = round(PART * CLOSE * dots);
    t.height = round(high * dots);
    const c = t.getContext("2d"), w = t.width, h = t.height, step = max(1, round(2 * dots)), time = (x) => clamp((k + x / w) * PART, 0, last);
    for (let x = 0; x < w; x += step) {
      const at = time(x + step / 2), q = skyOf(at), sky = c.createLinearGradient(0, 0, 0, h), chance = abs(sin(k * 127.1 + x * 311.7) * 43758.5453) % 1;
      sky.addColorStop(0, css(q.top));
      sky.addColorStop(0.5, css(mix(q.high, q.white, q.puff * 0.35)));
      sky.addColorStop(1, css(mix(q.low, q.glow, 0.75)));
      c.fillStyle = sky;
      c.fillRect(x, 0, step, h);
      if (q.stars > 0.35 && chance < 0.2) {
        c.fillStyle = `rgba(255,250,235,${q.stars * (0.35 + 2 * chance)})`;
        c.fillRect(x, ((chance * 97) % 1) * h * 0.6, dots, dots);
      }
      const { rain, snow } = weatherAt(at), y = ((chance * 61) % 1) * h * 0.6;
      if (rain < 0.05 || chance > 0.3 + 0.7 * rain) continue;
      c.fillStyle = `rgba(240,246,255,${snow > 0.5 ? 0.85 : 0.4})`;
      if (snow > 0.5) c.fillRect(x, y, 1.6 * dots, 1.6 * dots);
      else c.fillRect(x, y, max(1, 0.7 * dots), h * (0.14 + 0.2 * rain));
    }
    tiles.set(key, t);
    return t;
  }
  function moon(c, x, y, r, { lit, waxing }) {
    const side = waxing ? 1 : -1, bulge = r * (1 - 2 * lit);
    c.fillStyle = "rgba(190,200,225,.22)";
    c.beginPath();
    c.arc(x, y, r, 0, 2 * PI);
    c.fill();
    c.fillStyle = "#fff4d8";
    c.beginPath();
    c.arc(x, y, r, -PI / 2, PI / 2, side < 0);
    c.ellipse(x, y, abs(bulge), r, 0, PI / 2, -PI / 2, side > 0 ? bulge > 0 : bulge < 0);
    c.fill();
  }

  // The mean of the skies around a day, for where the days are too narrow or too fast to tell apart.
  const means = new Map();
  function mean(day) {
    const key = floor(day / 15);
    if (!means.has(key)) {
      const all = [1, 4, 7, 10, 13, 16, 19, 22].map((h) => skyOf(clamp(key * 15 + h / 24, 0, last), false, 9));
      const of = (name) => all[0][name].map((_, i) => all.reduce((sum, q) => sum + q[name][i], 0) / all.length);
      if (means.size > 200) means.clear();
      means.set(key, [of("top"), of("high"), of("low")]);
    }
    return means.get(key);
  }

  function paint() {
    const unit = span, mid = wide / 2, lens = glass({ half: mid, rim, unit, pixels: rule.pixels }), { flat } = lens;
    // Days that go by between two pictures. What is faster than the eye runs together, as on a
    // photograph, or the nights would flash. A faint trace of them still rushes by.
    const run = abs(flow) / 60, blur = still() && run > 0.05 ? 1 : min((run / SWIFT) ** 2, BLUR);
    // At that pace they are all the same fair day of a March, or the seasons would flash as well.
    const rush = blur > 0.59;
    const seen = floor(at) + phase, x = (t) => mid + (t - seen) * unit, day0 = seen - flat / unit, day1 = seen + flat / unit;
    const fill = (colours, a = 1) => {
      const g = pen.createLinearGradient(0, 0, 0, high);
      colours.forEach((c, i) => g.addColorStop(i / 2, css(c, a)));
      pen.fillStyle = g;
    };
    pen.setTransform(dots, 0, 0, dots, 0, 0);
    pen.fillStyle = "#101720";
    pen.fillRect(0, 0, wide, high);
    const copies = max(1, min(28, Math.ceil(blur * unit)));
    for (let i = 0; i < copies; i++) {
      const aside = copies > 1 ? ((i + 0.5) / copies - 0.5) * blur : 0;
      // Each picture on top of the others so that all count the same.
      pen.globalAlpha = 1 / (i + 1);
      for (let d = floor(day0 - 0.9); d <= floor(day1 - 0.1); d++) if (rush || (d + 1.5 > first && d + 0.5 < last)) pen.drawImage(tile(rush ? MARCH : d, rush), x(d + 0.5 + aside), 0, unit + 0.7, high);
    }
    if (near && !rush) {
      pen.globalAlpha = near;
      for (let k = floor(day0 / PART); k <= floor(day1 / PART); k++) if (k * PART < last && (k + 1) * PART > first) pen.drawImage(close(k), x(k * PART), 0, PART * unit + 0.7, high);
    }
    pen.globalAlpha = 1;
    // Before and after the rule there is nothing. Its ends stand still while the days rush by.
    const start = mid + (first - at) * unit, end = mid + (last - at) * unit;
    pen.fillStyle = "#101720";
    if (start > 0) pen.fillRect(0, 0, start, high);
    if (end < wide) pen.fillRect(end, 0, wide - end, high);
    // The way of the sun over the horizon, and the sun itself on the needle.
    const level = high * 0.7, y = (alt) => level - (alt / 66) * level * 0.8, slow = (most) => clamp(1 - run / most);
    if (slow(SWIFT)) {
      pen.lineWidth = 1;
      pen.strokeStyle = `rgba(255,255,255,${slow(SWIFT) / 2})`;
      pen.beginPath();
      let on = false;
      for (let px = mid - flat; px <= mid + flat; px += 2) {
        const t = seen + (px - mid) / unit, alt = t < first || t > last ? -1 : heightAt(t);
        if (alt >= 0) pen[on ? "lineTo" : "moveTo"](px, y(alt));
        on = alt >= 0;
      }
      pen.stroke();
    }
    // The notches go by the same measure as those of the rule: the further apart, the longer.
    for (const [long, most] of [[HOUR / 12, SWIFT], [QUARTER, SWIFT], [HOUR, SWIFT], [0.25, SWIFT], [1, 0.4]]) {
      if (long * unit < 4 && long <= HOUR) continue;
      pen.fillStyle = `rgba(255,255,255,${0.8 * max(slow(most), long === 1 && !still() ? 0.25 : 0)})`;
      for (let k = Math.ceil(max(first, day0) / long); k * long <= min(last, day1); k++) pen.fillRect(x(k * long) - 0.5, 0, 1, notch(long * unit));
    }
    pen.font = "11px ui, system-ui";
    pen.textAlign = "center";
    pen.fillStyle = `rgba(21,34,53,${slow(SWIFT) * (1 - near)})`;
    if (slow(SWIFT) && near < 1) for (let d = max(first, floor(day0)); d <= min(floor(last), day1); d++) {
      const name = weekday(d).split(" ").slice(0, unit > 90 ? 3 : 2).join(" ");
      if (abs(x(d + 0.5) - mid) + pen.measureText(name).width / 2 < flat + 6) pen.fillText(name, x(d + 0.5), high - 6);
    }
    // From close by the hours have their names, dark by day and light by night.
    if (near) for (let k = Math.ceil(max(first, day0) / HOUR); k * HOUR <= min(last, day1); k++) {
      const t = k * HOUR, name = oclock(((k % 24) + 24) % 24).replace(":00", "");
      if (abs(x(t) - mid) + pen.measureText(name).width / 2 > flat + 6) continue;
      pen.fillStyle = `rgba(${heightAt(t) > -3 ? "21,34,53" : "236,240,250"},${near * slow(SWIFT)})`;
      pen.fillText(name, x(t), high - 6);
    }
    // The rim, where the glass bends days, months and years together until they meet the rule.
    // By the dots of the screen, or seams would show between them.
    const dot = 1 / dots, right = round((mid + flat) * dots) / dots, left = round((mid - flat) * dots) / dots;
    for (let k = 0; k < rim + dot; k += dot) {
      const t = k / rim, away = lens.day(flat + k + dot / 2);
      fill(tint.map((c, i) => mix(c, RULE.wood[i], t * t)), clamp(t * 4));
      if (at + away < last) pen.fillRect(right + k, 0, dot, high);
      if (at - away > first) pen.fillRect(left - k - dot, 0, dot, high);
    }
    // Light on the glass.
    const shine = pen.createLinearGradient(0, 0, 0, high);
    shine.addColorStop(0, "rgba(255,255,255,.3)");
    shine.addColorStop(0.3, "rgba(255,255,255,.07)");
    shine.addColorStop(0.36, "rgba(255,255,255,0)");
    pen.fillStyle = shine;
    pen.fillRect(0, 0, wide, high * 0.36);
    for (const [colour, w] of [["rgba(10,16,26,.55)", 4], ["#ffd697", 2]]) {
      pen.fillStyle = colour;
      pen.fillRect(mid - w / 2, 0, w, high);
    }
    const alt = heightAt(when.at);
    if (alt > -1) {
      pen.fillStyle = "#fff6dd";
      pen.strokeStyle = "rgba(120,70,10,.55)";
      pen.beginPath();
      pen.arc(mid, y(alt), 5, 0, 2 * PI);
      pen.fill();
      pen.stroke();
    }
  }
  function measure() {
    const [w, h] = [strip.clientWidth, strip.clientHeight], d = min(3, window.devicePixelRatio || 1);
    if (!w || (w === wide && h === high && d === dots)) return;
    [wide, high, dots, unit, rim] = [w, h, d, ...(w < 300 ? [82, 22] : [104, 34])];
    strip.width = round(wide * dots);
    strip.height = round(high * dots);
    tiles.clear();
    told = "";
  }
  function show() {
    const key = [at.toFixed(5), span, floor(when.hour * 60 + 1e-6), flow && [flow, phase]].join();
    if (key === told || !wide) return;
    told = key;
    paint();
    if (at !== when.at) return;
    strip.setAttribute("aria-valuenow", (at - 0.5).toFixed(2));
    strip.setAttribute("aria-valuetext", `${weekday(at)}, ${oclock(when.hour)}, ${called(at)}`);
  }
  function stop() {
    speed = turn = wheel = spare = 0;
    pulling = false;
  }
  const go = (to, animate = false) => {
    if (when.to(clamp(to, first, last), { animate, follows: !animate }) === false) {
      stop();
      if (held) drop();
    }
    mine = when.moves;
  };
  // By so many days. Steps that follow each other quickly add up.
  let heading = 0;
  function by(days) {
    stop();
    heading = (when.gliding ? heading : when.at) + days;
    go(heading, true);
  }
  // Goes on by so many days, or parts of one. The rule moves the date by whole days, so that the
  // hour stays, and what is left of a day waits.
  function move(days) {
    if (!grip.hours) {
      spare += days;
      days = Math.trunc(spare);
      spare -= days;
      // The hour stays at the ends of the rule as well.
      const most = clamp(days, first - floor(when.at), floor(last) - floor(when.at));
      if (most !== days || when.at + spare > last || when.at + spare < first) spare = 0;
      days = most;
    }
    if (days) go(when.at + days);
    // Geared down, the glass shows the very day that is chosen.
    at = clamp(when.at + (grip.fine ? 0 : spare), first, last);
  }
  const away = () => !!(box.closest("[hidden]") || document.querySelector("main.photo, main.aboard:not(.timed), #cab:not([hidden])"));
  function begin(hours, fine) {
    stop();
    grip = { hours, fine };
    mine = when.moves;
  }
  function pull(px) {
    pulling = true;
    turn += px / geared(grip, unit, rule.pixels);
  }
  // After a pull of the rule the date falls into the place of an event close by, but not out of a
  // week that somebody has chosen.
  function settle() {
    const by = !grip.hours && !grip.fine && rule.beside(yearOf(floor(when.at)), 5);
    stop();
    if (by && by.at !== when.goal) journey(by.at);
    mine = when.moves;
  }
  // Shift over the glass shows at once what a pull will do.
  const keyed = (e) => { if (e.key === "Shift") shift = e.type === "keydown"; };
  window.addEventListener("keydown", keyed);
  window.addEventListener("keyup", keyed);
  window.addEventListener("blur", () => { shift = false; });
  strip.onpointerenter = (e) => { over = e.pointerType === "mouse"; shift = e.shiftKey; };
  strip.onpointerleave = () => { over = false; };
  strip.setAttribute("aria-valuemin", first);
  strip.setAttribute("aria-valuemax", floor(last));

  function drop() {
    held = null;
    box.classList.remove("held");
  }
  box.onpointerdown = (e) => {
    if (held || e.button) return;
    // A press on what still runs on only stops it.
    const caught = !!speed;
    begin(e.target === strip, e.shiftKey);
    held = { id: e.pointerId, from: e.clientX, x: e.clientX, t: e.timeStamp, moved: false, caught };
  };
  box.onpointermove = (e) => {
    if (e.pointerId !== held?.id) return;
    let px = held.x - e.clientX;
    const dt = max(1, e.timeStamp - held.t) / 1000;
    if (!held.moved) {
      if (abs(px) < 4) return;
      // What it took to tell a drag from a click does not count.
      px -= 4 * Math.sign(px);
      held.moved = true;
      box.setPointerCapture(e.pointerId);
      box.classList.add("held");
    }
    // Once geared down it stays so to the end, or the date would jump if shift goes up before the finger.
    grip.fine ||= e.shiftKey;
    speed += (px / dt - speed) * (1 - exp(-dt / 0.03));
    pull(px);
    [held.x, held.t] = [e.clientX, e.timeStamp];
  };
  const release = (e) => {
    if (e.pointerId !== held?.id) return;
    const { moved, caught, t } = held;
    drop();
    if (e.type === "pointercancel" || e.timeStamp - t > 90 || grip.fine || still()) speed = 0;
    if (!moved && !caught && e.type === "pointerup") press(e.clientX, e.target === strip);
    // Afterwards the arrow keys walk again. Whoever comes here by Tab moves the time with them.
    if (box.contains(document.activeElement)) document.activeElement.blur();
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  // A place under the glass is an hour, and one on the rule or at the rim a year.
  function press(clientX, inside) {
    const r = box.getBoundingClientRect(), x = clientX - r.left - r.width / 2, lens = glass({ half: wide / 2, rim, unit: span, pixels: rule.pixels });
    if (inside && abs(x) <= lens.flat + 4) return go(when.at + lens.day(x), true);
    const year = when.goal + (inside ? lens.day(x) / YEAR : x / rule.pixels);
    journey((rule.beside(year, 9) ?? { at: year }).at);
  }
  // The wheel pulls what it turns over.
  box.addEventListener("wheel", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.ctrlKey || held) return;
    const by = abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY, hours = e.target === strip;
    if (wheel <= 0 || grip.hours !== hours || grip.fine !== e.shiftKey) begin(hours, e.shiftKey);
    wheel = 0.16;
    pull(clamp(by * (e.deltaMode ? 24 : 1), -120, 120) / 4);
  }, { passive: false });
  strip.onkeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const way = { ArrowRight: QUARTER, ArrowUp: QUARTER, ArrowLeft: -QUARTER, ArrowDown: -QUARTER, PageUp: 1, PageDown: -1 }[e.key];
    if (e.key === "Escape") strip.blur();
    else if (way) by(way * (e.shiftKey && abs(way) < 1 ? 4 : 1));
    else if (e.key === "Home" || e.key === "End") { stop(); go(floor(when.at) + (e.key === "Home" ? 0 : 1 - 1e-4), true); }
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  return {
    stop,
    // Whether a hand is on it.
    get busy() { return !!held?.moved || pulling; },
    // Whether the date was chosen with shift. It counts until somebody goes elsewhere.
    get fine() { return grip.fine && mine === when.moves; },
    // , and . go back and on by an hour, with shift by a day.
    key(e) {
      const way = { Comma: -1, Period: 1 }[e.code] ?? { ",": -1, "<": -1, ".": 1, ">": 1 }[e.key];
      if (!way) return false;
      by(way * (e.shiftKey ? 1 : HOUR));
      return true;
    },
    // The time that the hand sets, before the frame looks at the date. Gives the days that went
    // by, from one time to another, or null. They go by without steps where the date takes them whole.
    drive(dt) {
      if (!wide || !pulling || away()) return null;
      // Somebody has moved the date by other means.
      if (!held && mine !== when.moves) {
        stop();
        return null;
      }
      // The glass may still be on its way to a date that was set before the press.
      if (abs(at - when.at) > 1.5) at = when.at;
      const from = at, days = turn;
      turn = 0;
      if (held || wheel > 0) wheel -= dt;
      else if (speed) {
        move((speed * dt) / geared(grip, unit, rule.pixels));
        speed *= exp(-dt / COAST);
        if (abs(speed) < CREEP || when.at >= last || when.at <= first) speed = 0;
      }
      if (days) move(days);
      const to = at;
      if (pulling && !held && !speed && wheel <= 0) settle();
      return still() ? null : [from, abs(to - from) < 1e-4 ? from : to];
    },
    // Every frame.
    run(dt) {
      // Out of reach, nothing that was set going goes on.
      if (away()) {
        if (held) drop();
        return stop();
      }
      measure();
      if (!wide) return;
      // Two pictures can have the same time.
      dt = clamp(dt, 1e-3, 0.1);
      const goal = +(held || pulling ? grip.hours && grip.fine : over && shift);
      near = still() ? goal : near + (goal - near) * (1 - exp(-dt / 0.06));
      if (abs(goal - near) < 0.004) near = goal;
      span = unit * (CLOSE / unit) ** near;
      if (!pulling) {
        // On the way to a date that was set otherwise. The hours are there at once.
        const away = when.at - at;
        at = when.gliding || abs(away) < 0.002 || still() ? when.at : at + away * (1 - exp(-dt / 0.12));
      }
      const moved = at - was, pace = still() && !pulling ? 0 : clamp(moved / dt, -150, 150);
      was = at;
      flow += (pace - flow) * (1 - exp(-dt / 0.05));
      if (abs(flow) < 0.02) flow = 0;
      // Above a third of a day from picture to picture the eye would see it run backwards.
      phase = abs(pace) / 60 > RUSH || abs(flow) / 60 > RUSH ? (((phase + Math.sign(flow) * RUSH) % 1) + 1) % 1 : at - floor(at);
      // The colours of the seasons change by degrees as well.
      const sky = mean(clamp(at, first, last)), ease = 1 - exp(-dt / 0.3);
      tint = tint ? tint.map((c, i) => mix(c, sky[i], ease)) : sky;
      rule.run(at === when.at ? when.goal : yearOf(floor(at)) + ((at % 1) - 0.5) / YEAR);
      show();
    },
  };
}
