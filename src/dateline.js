// The time and the date of the walk in words, at the upper left beside the weather. Whoever
// travels through the hours or the years looks at the lines below, so meanwhile the same
// words stand above those as well.
import { MAPPED, dayOf, fullday, oclock, when } from "./time.js";
import { event, passing } from "./timeline.js";

// So many seconds the words stay below once one has arrived.
const LINGER = 1.4;

// What there is to say about this moment, or about the date that a trip goes to.
export function moment(ahead = false) {
  const year = ahead ? when.goal : when.now, at = event(year);
  // An event that has its day is over on the next one.
  const there = at && (!at.day || year !== when.goal || dayOf(at.at) === Math.floor(when.at));
  return {
    time: oclock(when.hour),
    date: year === when.goal ? fullday(when.at) : passing(),
    about: there ? at.name : year > MAPPED ? "Mostly the town of 1893" : "",
  };
}

export function dateline() {
  const $ = (id) => document.getElementById(id), now = $("now"), trip = $("trip"), main = document.querySelector("main");
  const boxes = [now, trip].map((box) => ["b", "span", "small"].map((tag) => box.querySelector(tag)));
  let told = "", moves = null, left = 0;
  // Every frame, with whether somebody has a hand on the lines, and whether it chooses the very
  // day. Then the words are those of the needle, which the town still follows.
  return (dt, busy, fine) => {
    const { time, date, about } = moment(fine), key = [time, date, about].join();
    if (key !== told) {
      told = key;
      for (const box of boxes) [time, date, about].forEach((text, i) => box[i].textContent = text);
    }
    const under = busy || when.now !== when.goal || when.gliding || moves !== null && moves !== when.moves;
    moves = when.moves;
    left = main.classList.contains("photo") ? 0 : under ? LINGER : Math.max(0, left - dt);
    if (trip.hidden === left > 0) trip.hidden = !left;
  };
}
