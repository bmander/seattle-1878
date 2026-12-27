// Game Mode: the mouse turns the view without a button, as in a game seen through somebody's eyes.
// The browser hides the cursor and tells only how far the mouse has moved, so one can go on turning
// past the edge of the screen. What one clicks is then what lies under the crosshair in the middle.
// Escape gives the cursor back until the next click on the scene. Whatever needs a cursor, such as
// the map or a photograph, borrows it, and the view follows the mouse again afterwards.

// The point that the mouse stands for, in pixels of the page, or null while it has a cursor.
export const crosshair = () => (document.pointerLockElement ? [innerWidth / 2, innerHeight / 2] : null);

// busy() tells whether something needs the cursor, and open() whether a panel has it that a click on
// the scene closes, which close() does. changed() is called when the cursor goes or comes.
export function gameMode({ canvas, busy, open, close, changed }) {
  const choice = document.getElementById("game"), main = document.querySelector("main");
  const there = !!canvas.requestPointerLock && matchMedia("(any-pointer: fine)").matches;
  const on = () => there && choice.checked, steering = () => document.pointerLockElement === canvas;
  let lent = false; // whether the cursor is only borrowed
  let refused = false; // whether the browser has kept the cursor the last time, so that one has to drag
  let hand = null; // the pointer pressed last

  function mark() {
    main.classList.toggle("gameMode", on());
    main.classList.toggle("steering", steering());
  }
  function ask() {
    lent = false;
    // Older browsers return nothing. All of them tell of a failure below.
    canvas.requestPointerLock()?.catch(() => {});
  }
  document.addEventListener("pointerlockerror", () => (refused = true));
  document.addEventListener("pointerlockchange", () => {
    if (steering()) {
      refused = false;
      // The keys belong to the walk now, and not to a button that was clicked before.
      document.activeElement?.blur();
    }
    // A button that is down now may come up elsewhere on the page.
    if (hand !== null) canvas.dispatchEvent(new PointerEvent("pointercancel", { pointerId: hand, pointerType: "mouse" }));
    hand = null;
    mark();
    changed();
  });
  // Before the walk and the controls, as this click only takes hold of the view.
  window.addEventListener("pointerdown", (e) => {
    if (!e.isTrusted || e.pointerType !== "mouse") return;
    hand = e.pointerId;
    if (!on() || steering() || e.button || e.target !== canvas || busy()) return;
    if (!refused) e.stopImmediatePropagation();
    close();
    ask();
  }, true);
  choice.closest("label").hidden = !there;
  choice.addEventListener("change", () => {
    mark();
    lent = false;
    if (!on()) return;
    close();
    if (busy()) lent = true;
    else ask();
  });
  mark();
  return {
    // Called with every frame.
    step() {
      const taken = !on() || busy() || open();
      if (steering() && taken) {
        lent = on();
        document.exitPointerLock();
      } else if (lent && !taken && !steering()) ask();
    },
    // The picture has moved under a mouse that rests, and something else may lie under the crosshair.
    look() {
      if (steering()) canvas.dispatchEvent(new PointerEvent("pointermove", { pointerType: "mouse" }));
    },
  };
}
