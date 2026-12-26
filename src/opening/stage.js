// The clock of the opening and its picture. It runs in a worker with a canvas of its own, so
// that the town goes on growing while the page is busy building the walk. Where a browser
// cannot do that, index.js calls it on the page.
import { clamp } from "../maths.js";
import { SUMMER as FIRST } from "../years.js";
import { tick } from "./grids.js";
import { town, unpack } from "./town.js";
import { above } from "./views.js";

const LEAST = 2.4; // seconds in which the whole town may grow at the soonest

// In: { canvas, size, until, still, file }, then { size } and { share, next }.
// Out: { year, buildings, share } and { failed }.
export function stage(send) {
  let canvas, size, until, still, draw, count, last, asked;
  let share = 0, next = 0.02, since = 0, shown = 0, told = "", slow = 0, rested = false;
  const frame = globalThis.requestAnimationFrame?.bind(globalThis) ?? ((fn) => setTimeout(() => fn(performance.now()), 16));

  function step(now) {
    // One picture that hangs holds the town up, and nothing is cut out of it. Where all are
    // slow it keeps its pace.
    const before = last ?? now, dt = clamp((now - before) / 1000, 0, rested ? 0.5 : clamp(slow / 800, 0.1, 0.5)), [w, h] = size;
    last = now;
    since += dt;
    // Between two reports it creeps on, but never as far as the next one.
    const goal = share + (next - share) * 0.8 * (1 - Math.exp(-since / 5));
    shown += Math.min(Math.max(0, goal - shown), dt / LEAST, Math.max(dt / 12, (goal - shown) * (1 - Math.exp(-4 * dt))));
    // The first years had few buildings, so they go by faster.
    const year = FIRST + (until - FIRST) * shown ** 0.72;
    if (canvas.width !== w || canvas.height !== h) (canvas.width = w), (canvas.height = h);
    draw(above(w, h, still ? 1 : shown), tick(year));
    const words = { year, buildings: count(tick(year)), share: shown }, line = JSON.stringify([year.toFixed(1), Math.round(shown * 100), words.buildings]);
    if (line !== told) (told = line), send(words);
    // A slow card gets a rest, for the walk needs it as well.
    if (!rested) slow += (now - before - slow) * 0.2;
    rested = slow > 45 && !rested;
    if (rested) setTimeout(() => (asked = frame(step)), Math.min(400, 2 * slow));
    else asked = frame(step);
  }
  async function begin(message) {
    ({ canvas, size, until, still } = message);
    const file = await unpack(message.file);
    count = file.count;
    draw = town(canvas, file);
    frame(step);
  }
  const hear = (message) => {
    if (message.canvas) return void begin(message).catch((error) => send({ failed: String(error) }));
    if (message.size) size = message.size;
    if (message.share !== undefined) ({ share, next } = message), (since = 0);
  };
  hear.quit = () => {
    globalThis.cancelAnimationFrame?.(asked);
    canvas?.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  };
  return hear;
}

if (typeof document === "undefined") {
  const hear = stage((message) => postMessage(message));
  onmessage = ({ data }) => hear(data);
} else globalThis.openingStage = stage;
