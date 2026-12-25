// The hours over the line of the years: a strip of skies that runs past a needle. Every
// column has the colours of its own hour, with the weather, the way of the sun and the moon
// of that night. Drag it, flick it, turn the wheel over it or press a place on it.
import { skyOf } from "./daylight.js";
import { clamp } from "./maths.js";
import { heightAt, hourOf, moonAt } from "./sun.js";
import { weatherAt } from "./weather.js";
import { EVENING, LAST, dayOf, oclock, still, weekday, when } from "./time.js";

const HOUR = 1 / 24, QUARTER = HOUR / 4;
// The way back to the evening shows only once so much of it has gone by.
const SPENT = HOUR / 6;
const { abs, exp, floor, max, min, PI, round, sin } = Math;
const css = (c, a = 1) => `rgba(${c.map((v) => round(clamp(v) * 255)).join()},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// What one would call the light of an hour.
export function called(at) {
  const hour = (at - floor(at)) * 24, alt = heightAt(at), am = hour < 12;
  if (alt < -12) return "night";
  if (alt < -4) return am ? "dawn" : "dusk";
  if (alt < 1.2) return am ? "sunrise" : "sunset";
  if (alt < 11) return am ? "early sun" : "golden hour";
  return abs(hour - 12) < 1 ? "midday" : am ? "morning" : "afternoon";
}
export const eveningOf = (at) => floor(at) + hourOf(floor(at), EVENING) / 24;

export function ribbon() {
  const $ = (id) => document.getElementById(id);
  const box = $("hours"), strip = $("strip"), clock = $("clock"), rest = $("rest");
  const pen = strip.getContext("2d"), tiles = new Map(), last = dayOf(LAST) + 1 - 1e-5;
  let mine = 0, held = null, speed = 0, told = "", wide = 0, high = 0, dots = 1, unit = 104;

  // One strip from noon to noon, so that no night is cut in two.
  function tile(day) {
    let t = tiles.get(day);
    if (t) return t;
    if (tiles.size > 60) tiles.delete(tiles.keys().next().value);
    t = document.createElement("canvas");
    t.width = round(unit * dots);
    t.height = round(high * dots);
    const c = t.getContext("2d"), w = t.width, h = t.height, step = max(1, round(dots));
    for (let x = 0; x < w; x += step) {
      const q = skyOf(clamp(day + 0.5 + (x + step / 2) / w, 0, last)), sky = c.createLinearGradient(0, 0, 0, h);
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
    for (let x = 0; x < w; x += 3 * step) {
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
    if (best && best.lit > 0.03) moon(c, best.u * w, h * 0.33, 4.4 * dots, best);
    tiles.set(day, t);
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

  function paint() {
    const at = when.at, day0 = at - wide / unit / 2, x = (t) => (t - day0) * unit;
    pen.setTransform(dots, 0, 0, dots, 0, 0);
    pen.fillStyle = "#101720";
    pen.fillRect(0, 0, wide, high);
    const from = floor(day0 - 0.5), to = floor(day0 + wide / unit - 0.5);
    for (let d = from; d <= to; d++) if (d + 1.5 > 0 && d + 0.5 < last) pen.drawImage(tile(d), x(d + 0.5), 0, unit + 0.7, high);
    // The way of the sun over the horizon, and the sun itself on the needle.
    const level = high * 0.66, y = (alt) => level - (alt / 66) * level * 0.84;
    pen.lineWidth = 1;
    pen.strokeStyle = "rgba(255,255,255,.5)";
    pen.beginPath();
    let on = false;
    for (let px = 0; px <= wide; px += 2) {
      const t = day0 + px / unit, alt = t < 0 || t > last ? -1 : heightAt(t);
      if (alt >= 0) pen[on ? "lineTo" : "moveTo"](px, y(alt));
      on = alt >= 0;
    }
    pen.stroke();
    pen.font = "10.5px ui, system-ui";
    pen.textAlign = "center";
    for (let d = max(0, floor(day0)); d <= min(floor(last), day0 + wide / unit); d++) {
      for (const h of [6, 12, 18]) {
        pen.fillStyle = "rgba(20,30,44,.55)";
        pen.fillRect(x(d + h / 24) - 0.5, high - 4, 1, 4);
      }
      pen.fillStyle = "rgba(255,255,255,.4)";
      pen.fillRect(x(d) - 0.5, high - 9, 1, 9);
      pen.fillStyle = "#152235";
      pen.fillText(weekday(d).split(" ").slice(0, unit > 90 ? 3 : 2).join(" "), x(d + 0.5), high - 7);
    }
    const mid = wide / 2, alt = heightAt(at);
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
    const r = strip.getBoundingClientRect(), d = min(3, window.devicePixelRatio || 1);
    if (!r.width || (r.width === wide && r.height === high && d === dots)) return;
    [wide, high, dots, unit] = [r.width, r.height, d, r.width < 420 ? 82 : 104];
    strip.width = round(wide * dots);
    strip.height = round(high * dots);
    tiles.clear();
    told = "";
  }
  function show() {
    const at = when.at, key = [at.toFixed(4), floor(when.hour * 60 + 1e-6)].join();
    if (key === told || !wide) return;
    told = key;
    paint();
    const time = oclock(when.hour), date = weekday(at), light = called(at);
    clock.firstChild.textContent = time;
    clock.lastChild.textContent = `${date} · ${light}`;
    strip.setAttribute("aria-valuenow", (at - 0.5).toFixed(2));
    strip.setAttribute("aria-valuetext", `${date}, ${time}, ${light}`);
    rest.hidden = abs(at - eveningOf(at)) < SPENT;
  }
  function stop() {
    speed = 0;
  }
  const go = (at, animate = false) => {
    when.to(clamp(at, 0, last), { animate });
    mine = when.moves;
  };
  // By so many days. Steps that follow each other quickly add up.
  let heading = 0;
  function by(days) {
    stop();
    heading = (when.gliding ? heading : when.at) + days;
    go(heading, true);
  }

  rest.onclick = () => {
    stop();
    go(eveningOf(when.at), true);
    rest.blur();
  };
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
    if (!moved && e.type === "pointerup") go(when.at + (e.clientX - strip.getBoundingClientRect().left - wide / 2) / unit, true);
  };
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
      measure();
      show();
    },
  };
}
