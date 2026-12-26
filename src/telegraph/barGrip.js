import { clamp } from "../maths.js";
// The hand that rides the bicycle, on a cross in the picture: to the sides of it the bar turns,
// above it the feet tread, and below it they hold back. Whoever stands over the machine finds a
// button in the middle. Pressed and dragged it goes to where the ride is to begin, and when it is
// let go the ride begins. From then on the pointer steers without a button. A finger moves the
// ring by as much as it moves itself, and leaves it there when it is lifted.
const { abs, max, sign } = Math;
const FINE = 0.0016, WIDE = 220; // radians for a pixel near the middle, and where that doubles
const IDLE = 8, FULL = 150; // pixels up or down for nothing and for everything
const HEIGHT = 0.45; // of the middle, as a share of the page from its top

export const angle = (px) => FINE * px * (1 + (px / WIDE) ** 2);
export const effort = (px) => sign(px) * clamp(max(0, abs(px) - IDLE) / (FULL - IDLE));

// go() is called when the ride begins.
export function barGrip({ canvas, go, stir }) {
  const cross = document.getElementById("barGrip"), [button, ring] = cross.children;
  let phase = "off", x = 0, y = 0, finger = null;
  const middle = () => [innerWidth / 2, innerHeight * HEIGHT];
  function show(next = phase) {
    phase = next;
    cross.hidden = phase === "off";
    cross.dataset.phase = phase;
    canvas.style.cursor = phase === "live" ? "none" : "";
    ring.style.transform = `translate(${x}px, ${y}px)`;
    stir();
  }
  function to(e) { const [u, v] = middle(); x = e.clientX - u; y = e.clientY - v; show(); }
  function set(next) { x = y = 0; finger = null; show(next); }
  const mine = (e) => { e.stopImmediatePropagation(); e.preventDefault(); };

  button.onpointerdown = (e) => {
    if (phase !== "ready" || e.button) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    finger = { id: e.pointerId };
    show("armed");
  };
  button.onpointermove = (e) => { if (phase === "armed" && finger.id === e.pointerId) to(e); };
  button.onpointerup = (e) => {
    if (phase !== "armed" || finger.id !== e.pointerId) return;
    finger = null;
    show("live");
    go();
  };
  button.onpointercancel = button.onlostpointercapture = () => { if (phase === "armed") set("ready"); };

  // Before anything else on the page, since the pointer may be over the panel.
  addEventListener("pointermove", (e) => {
    if (phase !== "live") return;
    if (e.pointerType !== "touch") { if (e.target === canvas) e.stopImmediatePropagation(); to(e); }
    else if (finger?.id === e.pointerId) { x = e.clientX + finger.x; y = e.clientY + finger.y; show(); }
  }, true);
  // Nothing in the picture is looked at or clicked on meanwhile.
  canvas.addEventListener("pointerdown", (e) => {
    if (phase !== "armed" && phase !== "live") return;
    mine(e);
    if (phase !== "live" || e.pointerType !== "touch" || finger) return;
    canvas.setPointerCapture(e.pointerId);
    finger = { id: e.pointerId, x: x - e.clientX, y: y - e.clientY };
  }, true);
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"])
    canvas.addEventListener(type, (e) => { if (phase === "live" && finger?.id === e.pointerId) finger = null; }, true);
  return {
    get live() { return phase === "live"; },
    // The angle of the bar to the left, or null when no hand turns it.
    bar: () => (phase === "armed" || phase === "live" ? angle(-x) : null),
    push: () => (phase === "live" ? effort(-y) : 0),
    offer: () => set("ready"),
    let: () => { if (phase !== "off") set("off"); },
  };
}
