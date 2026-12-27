import { day, dayOf, when } from "../time.js";
import { dots, go } from "../timeline.js";
import { DAY } from "./job.js";
// The weeks of the building on a line of their own, for whoever stands before the lot. On the
// line of the years a whole summer is no wider than its knob. It works like that one: the knob
// is where one wants to be, and the date follows.
const $ = (id) => document.getElementById(id);

export function calendar(job) {
  const box = $("days"), slider = $("dayLine"), label = $("dayWord");
  const { ordered, frame } = job.dates, done = job.days.at(-1), last = Math.round((done - ordered) / DAY);
  const along = (year) => Math.max(0, Math.min(last, (year - ordered) / DAY)), place = (year) => (along(year) / last) * 100 + "%";
  const roof = job.days[job.stages.find((q) => q.name === "shingles").to - 1];
  const events = [[ordered, "Order", "the lumber is ordered"], [frame, "Frame", "the first sill"], [roof, "Roof", "the roof is on"], [done, "Done", "the house is finished"]]
    .map(([at, short, what]) => ({ at, short, about: `${day(at + DAY / 10)}, ${what}` }));
  const buttons = dots($("dayMarks"), events, place);
  let told = "";
  slider.min = 0;
  slider.max = last;
  slider.step = 1;
  slider.oninput = () => go(ordered + slider.value * DAY);
  slider.onpointerup = slider.onpointercancel = () => slider.blur();
  slider.onkeydown = (e) => {
    if (e.key === "Escape") slider.blur();
    else if (/^(Arrow|Page|Home|End)/.test(e.key)) e.stopPropagation();
  };
  return {
    // The whole of the building, from the empty lot on.
    empty: frame - DAY,
    rise() {
      when.set(this.empty);
      go(done);
    },
    // here: whether one stands before the lot.
    step(here) {
      if (box.hidden === here) box.hidden = !here;
      if (!here) return;
      const year = when.now, { up } = job.shown(year);
      const stage = up === job.total ? "finished" : up ? job.stageAt(up).name : year < ordered ? "not begun" : "the foundation";
      // The date is rounded, and may lie a moment before the day that it means.
      const date = day(year + DAY / 10), text = `${year < ordered - DAY || year > done + DAY ? date : date.replace(/ \d+$/, "")} · ${stage}`;
      const knob = Math.max(0, Math.min(last, dayOf(when.goal) - dayOf(ordered))), at = when.now === when.goal ? (knob / last) * 100 + "%" : place(year), key = [text, knob, at].join();
      if (key === told) return;
      told = key;
      label.textContent = text;
      if (+slider.value !== knob) slider.value = knob;
      slider.style.setProperty("--at", at);
      slider.setAttribute("aria-valuetext", text);
      events.forEach((e, i) => buttons[i].toggleAttribute("aria-current", dayOf(e.at) === dayOf(year)));
    },
  };
}
