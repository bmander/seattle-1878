// The magnifier on the rule of the years, like that on the rule of a table saw. Under the glass
// the piece of the rule at the needle is so large that one sees its hours: skies in the colours
// of each hour, with the weather, the way of the sun and the moon of that night. Towards the rim
// the days crowd together until they are as small as the years outside.
// One pull moves both. What lies under the glass stays under the finger, and the faster it goes,
// the less the glass enlarges: hours, days, months, and at last the years of the rule itself.
// It comes back to the hours as the hand slows down.
import { skyOf } from "./daylight.js";
import { clamp, mix } from "./maths.js";
import { heightAt, moonAt } from "./sun.js";
import { weatherAt } from "./weather.js";
import { LAST, SUMMER, YEAR, dayOf, decimal, oclock, still, weekday, when, yearOf } from "./time.js";
import { RULE, go as journey, notch } from "./timeline.js";

const HOUR = 1 / 24, QUARTER = HOUR / 4;
// In pixels a second: up to the first the glass shows hours, from the second on the years of the rule.
const SLOW = 160, FAST = 640;
// Where a day has fewer pixels than this, the date moves by whole days and keeps its hour.
const WHOLE = 12;
// How many pixels a day takes under the glass at a speed. unit is that of the hours, least that of the rule.
export const enlarged = (speed, unit, least) => unit * (least / unit) ** clamp(Math.log(max(1, speed) / SLOW) / Math.log(FAST / SLOW));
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
  let mine = 0, held = null, speed = 0, zoom = 104, spare = 0, far = false, since = 0, at = when.at, told = "", wide = 0, high = 0, dots = 1, unit = 104, rim = 34, wheel = 0;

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
  // Days on which something begins, of a kind: hours, days, months and years.
  const months = new Map();
  const month = (k) => {
    if (!months.has(k)) months.set(k, dayOf(decimal(`${floor(k / 12)}-${(k % 12) + 1}-01`)));
    return months.get(k);
  };
  const kinds = [
    { long: HOUR, at: (k) => k / 24 }, { long: 0.25, at: (k) => k / 4 }, { long: 1, at: (k) => k },
    ...[1, 3, 12, 60, 120].map((n) => ({ long: (n * YEAR) / 12, n, at: (k) => month(k * n) })),
  ];
  const NAMES = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  // The words under the glass, for the finest kind that has room for them.
  const words = [
    [70, 1, (k) => weekday(k).split(" ").slice(0, unit > 90 ? 3 : 2).join(" ")], [19, 1, (k) => weekday(k).split(" ")[1]],
    [1.1, YEAR / 12, (k) => NAMES[k % 12]], [0.1, YEAR, (k) => k], [0, 5 * YEAR, (k) => k * 5],
  ];

  function paint() {
    const mid = wide / 2, lens = glass({ half: mid, rim, unit: zoom, pixels: rule.pixels }), { flat } = lens;
    const x = (t) => mid + (t - at) * zoom, day0 = at - flat / zoom, day1 = at + flat / zoom, fast = zoom < unit * 0.6;
    // How much of single days, and of the wood of the rule, shows.
    const least = rule.pixels / YEAR, share = clamp(Math.log(zoom / 14) / Math.log(45 / 14)), wood = 0.85 * (1 - clamp(Math.log(zoom / least) / Math.log(3 / least)));
    const fill = (colours, a = 1) => {
      const g = pen.createLinearGradient(0, 0, 0, high);
      colours.forEach((c, i) => g.addColorStop(i / 2, css(c, a)));
      pen.fillStyle = g;
    };
    pen.setTransform(dots, 0, 0, dots, 0, 0);
    pen.fillStyle = "#101720";
    pen.fillRect(0, 0, wide, high);
    if (share < 1) for (let px = 0; px < wide; px += 6) {
      const t = at + lens.day(px + 3 - mid);
      if (t < first || t > last) continue;
      fill(mean(t).map((c, i) => mix(c, RULE.wood[i], wood)));
      pen.fillRect(px, 0, 6.5, high);
    }
    pen.globalAlpha = share;
    if (share) for (let d = floor(day0 - 0.6); d <= floor(day1 - 0.4); d++) if (d + 1.5 > first && d + 0.5 < last) pen.drawImage(tile(d, fast), x(d + 0.5), 0, zoom + 0.7, high);
    // Before and after the rule there is nothing.
    pen.globalAlpha = 1;
    pen.fillStyle = "#101720";
    if (day0 < first) pen.fillRect(0, 0, x(first), high);
    if (day1 > last) pen.fillRect(x(last), 0, wide, high);
    // The way of the sun over the horizon, and the sun itself on the needle.
    const level = high * 0.7, y = (alt) => level - (alt / 66) * level * 0.8;
    if (share) {
      pen.lineWidth = 1;
      pen.strokeStyle = `rgba(255,255,255,${share / 2})`;
      pen.beginPath();
      let on = false;
      for (let px = mid - flat; px <= mid + flat; px += 2) {
        const t = at + (px - mid) / zoom, alt = t < first || t > last ? -1 : heightAt(t);
        if (alt >= 0) pen[on ? "lineTo" : "moveTo"](px, y(alt));
        on = alt >= 0;
      }
      pen.stroke();
    }
    // The notches go by the same measure as those of the rule: the further apart, the longer.
    pen.fillStyle = css(mix([1, 1, 1], [0.17, 0.12, 0.07], wood / 0.85), 0.8);
    const each = (long, place, n, fn) => {
      const k0 = n ? floor((yearOf(floor(max(first, day0))) * 12) / n) - 1 : floor(day0 / long), k1 = n ? floor((yearOf(floor(min(last, day1))) * 12) / n) + 1 : floor(day1 / long) + 1;
      for (let k = k0; k <= k1; k++) {
        const t = place(k);
        if (t >= max(first, day0) && t <= min(last, day1)) fn(k, t);
      }
    };
    for (const { long, n, at: place } of kinds) if (long * zoom >= 4) each(long, place, n, (k, t) => pen.fillRect(x(t) - 0.5, 0, 1, notch(long * zoom)));
    pen.font = "11px ui, system-ui";
    pen.textAlign = "center";
    pen.fillStyle = "#152235";
    const [, long, say] = words.find(([from]) => zoom >= from), n = round((long / YEAR) * 12), days = long === 1;
    each(long, days ? (k) => k + 0.5 : (k) => month(k * n), days ? 0 : n, (k, t) => {
      const name = String(say(k));
      if (abs(x(t) - mid) + pen.measureText(name).width / 2 < flat + 6) pen.fillText(name, x(t), high - 6);
    });
    // The rim, where the glass bends days, months and years together until they meet the rule.
    const sky = mean(clamp(at, first, last));
    // By the dots of the screen, or seams would show between them.
    const dot = 1 / dots, right = round((mid + flat) * dots) / dots, left = round((mid - flat) * dots) / dots;
    for (let k = 0; k < rim + dot; k += dot) {
      const t = k / rim, away = lens.day(flat + k + dot / 2);
      fill(sky.map((c, i) => mix(c, RULE.wood[i], max(wood, t * t))), clamp(t * 4));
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
    zoom = unit;
    strip.width = round(wide * dots);
    strip.height = round(high * dots);
    tiles.clear();
    told = "";
  }
  function show() {
    const key = [at.toFixed(4), floor(when.hour * 60 + 1e-6), zoom.toFixed(3)].join();
    if (key === told || !wide) return;
    told = key;
    paint();
    if (at !== when.at) return;
    strip.setAttribute("aria-valuenow", (at - 0.5).toFixed(2));
    strip.setAttribute("aria-valuetext", `${weekday(at)}, ${oclock(when.hour)}, ${called(at)}`);
  }
  function stop() {
    speed = 0;
  }
  const go = (to, animate = false) => {
    if (when.to(clamp(to, first, last), { animate, follows: !animate }) === false) stop();
    mine = when.moves;
  };
  // By so many days. Steps that follow each other quickly add up.
  let heading = 0;
  function by(days) {
    stop();
    heading = (when.gliding ? heading : when.at) + days;
    go(heading, true);
  }
  // Pulls the rule by so many pixels to the left. Where days are narrow, what is left of one waits.
  function pull(px) {
    let days = px / zoom;
    if (zoom < WHOLE) {
      // The hours that went by before the pull was fast do not count.
      if (!far) go(floor(when.at) + since);
      far = true;
      spare += days;
      days = Math.trunc(spare);
      spare -= days;
      // The hour stays at the ends of the rule as well.
      days = clamp(days, first - floor(when.at), floor(last) - floor(when.at));
    } else spare = 0;
    if (days) go(when.at + days);
    at = clamp(when.at + spare, first, last);
  }
  // After a pull through the years the date falls into the place of an event close by.
  function settle() {
    const by = far && rule.beside(yearOf(floor(when.at)), 5);
    if (by && by.at !== when.goal) journey(by.at);
    [far, spare, mine] = [false, 0, when.moves];
  }
  strip.setAttribute("aria-valuemin", first);
  strip.setAttribute("aria-valuemax", floor(last));

  // speed is in pixels a second. It outlives the hand, and dies away.
  const felt = (px, dt) => (speed += (px / dt - speed) * (1 - exp(-dt / 0.03)));
  const begin = () => ([far, spare, since] = [false, 0, when.at % 1]);
  box.onpointerdown = (e) => {
    if (held || e.button) return;
    stop();
    begin();
    held = { id: e.pointerId, x: e.clientX, moved: false, t: e.timeStamp };
  };
  box.onpointermove = (e) => {
    if (e.pointerId !== held?.id) return;
    const px = held.x - e.clientX;
    if (!held.moved) {
      if (abs(px) < 4) return;
      held.moved = true;
      box.setPointerCapture(e.pointerId);
      box.classList.add("held");
    }
    felt(px, max(1, e.timeStamp - held.t) / 1000);
    held.x = e.clientX;
    held.t = e.timeStamp;
    pull(px);
  };
  const release = (e) => {
    if (e.pointerId !== held?.id) return;
    const { moved, t } = held;
    held = null;
    box.classList.remove("held");
    if (!moved || e.type === "pointercancel" || e.timeStamp - t > 90 || still()) stop();
    if (moved) {
      if (!speed) settle();
    } else if (e.type === "pointerup") press(e.clientX, e.target === strip);
    // Afterwards the arrow keys walk again. Whoever comes here by Tab moves the time with them.
    if (box.contains(document.activeElement)) document.activeElement.blur();
  };
  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);
  // A place under the glass is an hour, and one on the rule or at the rim a year.
  function press(clientX, inside) {
    const r = box.getBoundingClientRect(), x = clientX - r.left - r.width / 2, lens = glass({ half: wide / 2, rim, unit, pixels: rule.pixels });
    if (inside && abs(x) <= lens.flat + 4) return go(when.at + lens.day(x), true);
    const year = when.goal + (inside ? lens.day(x) / YEAR : x / rule.pixels);
    journey((rule.beside(year, 9) ?? { at: year }).at);
  }
  // The wheel pulls as well, and also goes the further the faster it turns.
  let turned = -1e9;
  box.addEventListener("wheel", (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.ctrlKey || held) return;
    const turn = abs(e.deltaX) > abs(e.deltaY) ? e.deltaX : e.deltaY, px = clamp(turn * (e.deltaMode ? 24 : 1), -120, 120) / 4;
    if (wheel <= 0) begin();
    felt(px, clamp((e.timeStamp - turned) / 1000, 0.012, 0.3));
    turned = e.timeStamp;
    wheel = 0.16;
    pull(px);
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
    // Whether a hand pulls, or the rule still runs on by itself.
    get busy() { return !!(held?.moved || speed); },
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
      measure();
      if (!wide) return;
      dt = min(dt, 0.1);
      // Somebody has moved the date by other means.
      if (speed && !held && mine !== when.moves) stop();
      const least = rule.pixels / YEAR, before = at;
      if (held?.moved) {
        // A finger that rests sends nothing.
        if (performance.now() - held.t > 60) speed *= exp(-dt / 0.06);
      } else if (wheel > 0) {
        if ((wheel -= dt) <= 0) {
          stop();
          settle();
        }
      } else if (speed) {
        pull(speed * dt);
        speed *= exp(-dt / 0.42);
        // Years run out before they come down to hours, so that the hour stays.
        if (abs(speed) < (far ? SLOW * 1.7 : 15) || when.at >= last || when.at <= first) {
          stop();
          settle();
        }
      } else {
        // On the way to a date that was set otherwise. Hours are there at once.
        const away = when.at - at;
        at = abs(away) < 1.5 || still() ? when.at : at + away * (1 - exp(-dt / 0.12));
      }
      const pace = held || speed ? abs(speed) : (abs(at - before) * least) / dt, to = enlarged(pace, unit, least);
      zoom *= (to / zoom) ** (1 - exp(-dt / (to < zoom ? 0.035 : 0.22)));
      if (abs(zoom - to) < to * 0.003) zoom = to;
      rule.run(at === when.at ? when.goal : yearOf(floor(at)) + ((at % 1) - 0.5) / YEAR);
      show();
    },
  };
}
