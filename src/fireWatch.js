// The day of the great fire over the lines of the hours: what the records tell of the hour, and a
// button that lets the afternoon pass before one's eyes. The buildings go by when.clock, see time.js.
import told from "../data/later/fire-hours.json" with { type: "json" };
import { FIRE, dayOf, when } from "./time.js";

const DAY = dayOf(FIRE), FROM = 14.5, TO = 21.75, LASTS = 100; // hours, and the seconds of all of them
export const BEFORE = "In the afternoon a fire will start under the corner of Front and Madison.";
export const chronicle = (hour) => told.findLast((q) => q.hour <= hour + 1e-6)?.text ?? BEFORE;

export function fireWatch(stop = () => {}) {
  const box = document.getElementById("fire"), words = box.querySelector("p"), button = box.querySelector("button");
  let mine = null, key = "";
  // Whoever takes the hours in hand ends it.
  const runs = () => when.gliding && mine === when.moves;
  button.onclick = () => {
    stop();
    if (runs()) return void when.to(when.at);
    const from = when.hour < FROM || when.hour > TO - 0.25 ? FROM : when.hour;
    if (when.to(DAY + from / 24) === false) return;
    when.to(DAY + TO / 24, { lasts: (LASTS * (TO - from)) / (TO - FROM) });
    mine = when.moves;
  };
  // Every frame.
  return (photo) => {
    const here = !photo && when.now === when.goal && Math.floor(when.at) === DAY;
    if (box.hidden === here) box.hidden = !here;
    if (!here) return;
    const text = chronicle(when.hour), label = runs() ? "Stop" : "Watch the fire", now = text + label;
    if (now === key) return;
    key = now;
    words.textContent = text;
    button.textContent = label;
  };
}
