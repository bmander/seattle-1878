import { day, when } from "../time.js";
import { DAY } from "./job.js";
// The weeks of the building on a line of their own, for whoever stands before the lot. On the
// line of the years a whole summer is no wider than its knob.
const $ = (id) => document.getElementById(id);
const PACE = 1.9; // days that go by in a second

export function calendar({ api }, job) {
  const box = $("days"), slider = $("dayLine"), button = $("dayPlay"), label = $("dayWord");
  const { ordered } = job.dates, last = Math.round((job.days.at(-1) - ordered) / DAY), first = Math.round((job.dates.frame - ordered) / DAY) - 1;
  let running = false, at = 0, mine = null, told = "";
  slider.min = 0;
  slider.max = last;
  slider.step = 1;
  const go = (i) => { at = i; when.set(ordered + i * DAY); mine = when.goal; api.invalidate(); };
  function stop() { running = false; }
  function play() {
    // Once it is up, one sees it again from the beginning.
    if (!(when.now > ordered && when.now < job.days.at(-1) - DAY / 2)) go(first);
    at = (when.now - ordered) / DAY;
    mine = when.goal;
    running = true;
    api.invalidate();
  }
  slider.oninput = () => { stop(); go(+slider.value); };
  slider.onpointerup = slider.onpointercancel = () => slider.blur();
  slider.onkeydown = (e) => {
    if (e.key === "Escape") slider.blur();
    else if (/^(Arrow|Page|Home|End)/.test(e.key)) e.stopPropagation();
  };
  button.onclick = () => { if (running) stop(); else play(); button.blur(); };
  return {
    play, stop,
    get running() { return running; },
    // here: whether one stands before the lot. free: whether nobody has work left to do, so
    // that the days can run by themselves.
    step(dt, here, free, up) {
      if (box.hidden === here) box.hidden = !here;
      if (!here || !free) stop();
      if (!here) return;
      // Somebody has moved the other slider.
      if (running && Math.abs(when.goal - mine) > 1e-6) stop();
      if (running) {
        go(Math.min(last, at + PACE * Math.min(dt, 0.1)));
        if (at >= last) stop();
      }
      const year = when.now, i = Math.max(0, Math.min(last, (year - ordered) / DAY));
      const stage = up === job.total ? "finished" : up ? job.stageAt(up).name : year < ordered ? "not begun" : "the foundation";
      // The date is rounded, and may lie a moment before the day that it means.
      const date = day(year + DAY / 10), text = `${year < ordered - DAY || year > job.days.at(-1) + DAY ? date : date.replace(/ \d+$/, "")} · ${stage}`, key = [text, running, free, i.toFixed(2)].join();
      if (key === told) return;
      told = key;
      label.textContent = text;
      if (document.activeElement !== slider) slider.value = Math.round(i);
      slider.style.setProperty("--at", `${(i / last) * 100}%`);
      slider.setAttribute("aria-valuetext", text);
      button.hidden = !free;
      button.setAttribute("aria-label", running ? "Stop the days" : "See the house go up");
      button.title = running ? "Stop the days" : "See the house go up";
      button.classList.toggle("running", running);
    },
  };
}
