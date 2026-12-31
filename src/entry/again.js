// The ring of the opening comes back after it whenever the walk has to load so much that one sees
// or feels it: after a leap across the town, on the way to another year, or where the page stands
// still over what arrives. It goes once all is there. A tile or two that come ahead of somebody on
// foot are no reason, or it would never be gone for long.
import { STAGES, countdown } from "./stages.js";

const LOOK = 100; // milliseconds between two looks at what is missing
const WAIT = 500; // milliseconds that anything may take without a word
const HEAP = 8; // so many pieces are seen to be missing
export const STOP = 200; // milliseconds without a picture that one feels
const STAYS = 800, CALM = 300; // milliseconds that the ring shows at least, and that nothing is missing before it goes

// show(share, text) and hide() are those of the ring. missing() tells how many pieces are still to
// come, whether details, ships or cars are, how much the graphics card has to do, and whether the
// way to the date is barred until then.
export function again({ show, hide, missing }) {
  let looked = -Infinity, since = null, stood = false, shown = null, calm = null, done, share;
  return {
    get shown() { return shown !== null; },
    // Called for every frame, with the milliseconds since the one before.
    step(now, gap) {
      if (since !== null && gap >= STOP) stood = true;
      if (now - looked < LOOK) return;
      looked = now;
      const { pieces, small, card, barred } = missing(), waits = pieces > 0 || small || barred, left = pieces + small + card + barred;
      // Shaders alone do not bring it back. They wait for whoever walks, and hold up nobody then.
      if (shown === null && !waits) return void (since = null, stood = false);
      if (since === null) (since = now), (done = countdown()), (share = 0);
      share = Math.max(share, done(left));
      if (shown === null) {
        if (now - since < WAIT || !(barred || stood || pieces >= HEAP)) return;
        shown = now;
      }
      calm = left ? null : calm ?? now;
      if (calm !== null && now - calm >= CALM && now - shown >= STAYS) {
        since = shown = calm = null;
        stood = false;
        return hide();
      }
      show(share, barred ? "Raising the houses of earlier years" : pieces ? `Streets and houses, ${pieces} to go` : STAGES[card ? "card" : "rest"][1]);
    },
  };
}
