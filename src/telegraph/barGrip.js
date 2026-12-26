import { clamp } from "../maths.js";
// The hand on the screen that rides the bicycle. Wherever it is put down it has hold of the bar
// and the pedals at once: to the sides it turns the bar, upwards it treads, and downwards it
// holds back. A cross shows where the bar is straight and the feet are idle.
const { abs, max, sign } = Math;
const FINE = 0.0016, WIDE = 220; // radians for a pixel near the middle, and where that doubles
const IDLE = 8, FULL = 150; // pixels up or down for nothing and for everything

export const angle = (px) => FINE * px * (1 + (px / WIDE) ** 2);
export function pixels(a) {
  let px = a / FINE;
  for (let i = 0; i < 12; i++) px -= (angle(px) - a) / (FINE * (1 + 3 * (px / WIDE) ** 2));
  return px;
}
export const effort = (px) => sign(px) * clamp(max(0, abs(px) - IDLE) / (FULL - IDLE));

// rides() tells whether somebody is on it, and steer() how the bar stands.
export function barGrip({ canvas, rides, steer, stir }) {
  const cross = document.getElementById("barGrip"), knob = cross?.children[0];
  let hand = null;
  const mine = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };
  function show() {
    cross.hidden = !hand;
    if (hand) {
      cross.style.transform = `translate(${hand.x0}px, ${hand.y0}px)`;
      knob.style.transform = `translate(${hand.x - hand.x0}px, ${hand.y - hand.y0}px)`;
    }
    stir();
  }
  function off() { if (hand) { hand = null; show(); } }
  canvas.addEventListener("pointerdown", (e) => {
    if (!rides() || e.button) return;
    mine(e);
    if (hand) return;
    canvas.setPointerCapture(e.pointerId);
    // It takes the bar as it stands, so the middle can lie beside the finger.
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX + pixels(steer()), y0: e.clientY };
    show();
  }, true);
  canvas.addEventListener("pointermove", (e) => {
    if (hand?.id !== e.pointerId) return;
    mine(e);
    hand.x = e.clientX;
    hand.y = e.clientY;
    show();
  }, true);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => { if (hand?.id === e.pointerId) { mine(e); off(); } }, true);
  return {
    // The angle of the bar to the left, or null when no hand holds it.
    bar: () => (hand ? angle(hand.x0 - hand.x) : null),
    push: () => (hand ? effort(hand.y0 - hand.y) : 0),
    let: off,
  };
}
