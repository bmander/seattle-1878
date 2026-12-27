// The magnifier on the tape of the years, like that on the rule of a table saw. Under the glass
// the piece of tape at the needle is so large that one sees its hours: skies in the colours of
// each hour, with the weather, the way of the sun and the moon of that night. Towards the rim
// the days crowd together until they are as small as the years outside. Drag what lies under
// it, flick it, turn the wheel over it or press a place on it.
import { skyOf } from "./daylight.js";
import { clamp, mix } from "./maths.js";
import { heightAt, moonAt } from "./sun.js";
import { weatherAt } from "./weather.js";
import { LAST, SUMMER, YEAR, dayOf, oclock, still, weekday, when } from "./time.js";
import { TAPE, go as journey } from "./timeline.js";

const HOUR = 1 / 24, QUARTER = HOUR / 4;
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
// day in it and those of a year on the tape. Where a time lies, in pixels from the needle, for
// the days from it, and the other way round. At the rim both agree with the tape.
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

export function ribbon(tape) {
  const $ = (id) => document.getElementById(id);
  const box = $("timeline"), strip = $("strip");
  const pen = strip.getContext("2d"), tiles = new Map(), first = dayOf(SUMMER), last = dayOf(LAST) + 1 - 1e-5;
  let mine = 0, held = null, speed = 0, told = "", wide = 0, high = 0, dots = 1, unit = 104, lens = null;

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

  // The mean of the daylight around a day, for where the days are too narrow to tell apart.
  const means = new Map();
  function mean(day) {
    const key = floor(day / 15);
    if (!means.has(key)) {
      const all = [8, 10, 12, 14, 16].map((h) => skyOf(clamp(key * 15 + h / 24, 0, last), false, 9));
      const of = (name) => all[0][name].map((_, i) => all.reduce((sum, q) => sum + q[name][i], 0) / all.length);
      if (means.size > 200) means.clear();
      means.set(key, [of("top"), of("high"), of("low")]);
    }
    return means.get(key);
  }
  function paint(at, rests) {
    const mid = wide / 2, x = (t) => mid + (t - at) * unit, { flat } = lens, day0 = at - flat / unit, day1 = at + flat / unit;
    pen.setTransform(dots, 0, 0, dots, 0, 0);
    pen.fillStyle = "#101720";
    pen.fillRect(0, 0, wide, high);
    const from = floor(day0 - 0.6), to = floor(day1 - 0.4);
    for (let d = from; d <= to; d++) if (d + 1.5 > 0 && d + 0.5 < last) pen.drawImage(tile(d, !rests), x(d + 0.5), 0, unit + 0.7, high);
    // Before and after the tape there is nothing.
    pen.fillStyle = "#101720";
    if (day0 < first) pen.fillRect(0, 0, x(first), high);
    if (day1 > last) pen.fillRect(x(last), 0, wide, high);
    // The way of the sun over the horizon, and the sun itself on the needle.
    const level = high * 0.66, y = (alt) => level - (alt / 66) * level * 0.84;
    pen.lineWidth = 1;
    pen.strokeStyle = "rgba(255,255,255,.5)";
    pen.beginPath();
    let on = false;
    for (let px = mid - flat; px <= mid + flat; px += 2) {
      const t = at + (px - mid) / unit, alt = t < first || t > last ? -1 : heightAt(t);
      if (alt >= 0) pen[on ? "lineTo" : "moveTo"](px, y(alt));
      on = alt >= 0;
    }
    pen.stroke();
    pen.font = "11px ui, system-ui";
    pen.textAlign = "center";
    for (let d = max(first, floor(day0)); d <= min(floor(last), day1); d++) {
      // The notches of the tape go on in the hours: midnight is the longest.
      pen.fillStyle = "rgba(255,255,255,.75)";
      for (let h = 0; h < 24; h++) if (unit > 90 || h % 2 === 0) pen.fillRect(x(d + h / 24) - 0.5, 0, 1, h === 0 ? 17 : h % 6 === 0 ? 10 : 5);
      // Nobody can read the names of days that run past.
      const name = weekday(d).split(" ").slice(0, unit > 90 ? 3 : 2).join(" ");
      if (!rests || abs(x(d + 0.5) - mid) + pen.measureText(name).width / 2 > flat + 6) continue;
      pen.fillStyle = "#152235";
      pen.fillText(name, x(d + 0.5), high - 7);
    }
    // The rim, where the glass bends days, months and years together until they meet the tape.
    const [top, middle, low] = mean(clamp(at, 0, last)), rim = mid - flat;
    for (let k = 0; k < rim; k++) {
      const t = k / rim, sky = pen.createLinearGradient(0, 0, 0, high), into = t * t, a = clamp(t * 4);
      [top, middle, low].forEach((c, i) => sky.addColorStop(i / 2, css(mix(c, TAPE.wood[i], into), a)));
      pen.fillStyle = sky;
      const away = lens.day(flat + k + 0.5);
      if (at + away < last) pen.fillRect(mid + flat + k, 0, 1, high);
      if (at - away > first) pen.fillRect(mid - flat - k - 1, 0, 1, high);
    }
    pen.fillStyle = "rgba(44,31,18,.6)";
    for (const [n, days] of [[6, 1], [11, YEAR / 12], [9, YEAR]]) for (let i = 1; i <= n; i++) for (const way of [-1, 1]) {
      const px = lens.x(way * i * days), t = at + way * i * days;
      if (abs(px) > flat + 4 && abs(px) < mid && t > first && t < last) pen.fillRect(mid + px - 0.5, 0, 1, days > 300 ? 10 : 5);
    }
    // Light on the glass.
    const shine = pen.createLinearGradient(0, 0, 0, high);
    shine.addColorStop(0, "rgba(255,255,255,.3)");
    shine.addColorStop(0.3, "rgba(255,255,255,.07)");
    shine.addColorStop(0.36, "rgba(255,255,255,0)");
    pen.fillStyle = shine;
    pen.fillRect(0, 0, wide, high * 0.36);
    const alt = heightAt(at);
    for (const [colour, w] of [["rgba(10,16,26,.55)", 4], ["#ffd697", 2]]) {
      pen.fillStyle = colour;
      pen.fillRect(mid - w / 2, 0, w, high);
    }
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
    if (!w || (w === wide && h === high && d === dots && lens.pixels === tape.pixels)) return;
    [wide, high, dots, unit] = [w, h, d, w < 300 ? 82 : 104];
    lens = { ...glass({ half: wide / 2, rim: wide < 300 ? 22 : 34, unit, pixels: tape.pixels }), pixels: tape.pixels };
    strip.width = round(wide * dots);
    strip.height = round(high * dots);
    tiles.clear();
    told = "";
  }
  function show() {
    // While the tape runs, the glass shows the hour of the day on the days that go by.
    const { rests, shown } = tape, at = rests ? when.at : clamp(dayOf(shown) + when.hour / 24, 0, last), key = [at.toFixed(4), floor(when.hour * 60 + 1e-6), rests].join();
    if (key === told || !wide) return;
    told = key;
    paint(at, rests);
    if (!rests) return;
    const time = oclock(when.hour), date = weekday(at), light = called(at);
    strip.setAttribute("aria-valuenow", (at - 0.5).toFixed(2));
    strip.setAttribute("aria-valuetext", `${date}, ${time}, ${light}`);
  }
  function stop() {
    speed = 0;
    tape.stop();
  }
  const go = (at, animate = false) => {
    if (when.to(clamp(at, 0, last), { animate }) === false) stop();
    mine = when.moves;
  };
  // By so many days. Steps that follow each other quickly add up.
  let heading = 0;
  function by(days) {
    stop();
    heading = (when.gliding ? heading : when.at) + days;
    go(heading, true);
  }

  strip.setAttribute("aria-valuemin", 0);
  strip.setAttribute("aria-valuemax", floor(last));

  // speed is in days a second. It outlives the hand, and dies away.
  strip.onpointerdown = (e) => {
    if (held || e.button) return;
    stop();
    held = { id: e.pointerId, x: e.clientX, from: when.at, start: e.clientX, moved: false, t: e.timeStamp };
    strip.setPointerCapture(e.pointerId);
    strip.classList.add("held");
  };
  strip.onpointermove = (e) => {
    if (e.pointerId !== held?.id) return;
    const total = e.clientX - held.start;
    if (!held.moved && abs(total) < 4) return;
    held.moved = true;
    const dt = max(1, e.timeStamp - held.t) / 1000, now = -(e.clientX - held.x) / unit / dt;
    speed += (now - speed) * (1 - exp(-dt / 0.05));
    held.x = e.clientX;
    held.t = e.timeStamp;
    go(held.from - total / unit);
  };
  const release = (e) => {
    if (e.pointerId !== held?.id) return;
    const { moved, t } = held;
    held = null;
    strip.classList.remove("held");
    strip.blur();
    if (e.type === "pointercancel" || !moved || e.timeStamp - t > 90 || still()) speed = 0;
    if (!moved && e.type === "pointerup") press(e.clientX - strip.getBoundingClientRect().left - strip.clientLeft - wide / 2);
  };
  // A place at the rim can be years away, and then it is a trip.
  function press(x) {
    const at = when.at + lens.day(x);
    if (abs(x) <= lens.flat + 4) go(at, true);
    else journey(tape.shown + lens.day(x) / YEAR);
  }
  strip.onpointerup = strip.onpointercancel = release;
  strip.addEventListener("wheel", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.ctrlKey) return;
    stop();
    const turn = abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY;
    go(when.at + clamp(turn * (e.deltaMode ? 24 : 1), -120, 120) / 4 / unit);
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
    // Whether a hand holds the strip, or it still runs on by itself.
    get busy() { return !!(held || speed) || tape.busy; },
    // , and . go back and on by an hour, with shift by a day.
    key(e) {
      const way = { Comma: -1, Period: 1 }[e.code] ?? { ",": -1, "<": -1, ".": 1, ">": 1 }[e.key];
      if (!way) return false;
      by(way * (e.shiftKey ? 1 : HOUR));
      return true;
    },
    // Every frame.
    run(dt) {
      // Out of reach, nothing that was set going goes on.
      if (box.closest("[hidden]") || document.querySelector("main.photo, main.aboard")) return stop();
      // Somebody has moved the date by other means.
      if (speed && !held && mine !== when.moves) stop();
      if (speed && !held) {
        go(when.at + speed * min(dt, 0.1));
        speed *= exp(-min(dt, 0.1) / 0.42);
        if (abs(speed) < 0.02) speed = 0;
      }
      if (when.at >= last || when.at <= 0) stop();
      tape.run(dt);
      measure();
      show();
    },
  };
}
