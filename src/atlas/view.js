// A canvas that one can drag and zoom, with north up. Places are in the axes of the walk, x and y,
// which are turned against north as the streets are.
import { gridUp, northUp } from "../coords.js";
import { boxOf } from "../footprints.js";
import { wheeled } from "../lens.js";

const calm = matchMedia("(prefers-reduced-motion: reduce)");
// Close enough for the outline of a point that is known to 20 cm.
const CLOSEST = 30, FARTHEST = 0.028;
// How far the middle of the map may go, in metres [west, south, east, north] of the origin, and the
// most metres that it shows across. mapGround.mjs has ground for all of it.
const REACH = [-12000, -12000, 12500, 12500], ACROSS = 54000;
const [ex, ey] = gridUp([1, 0]), [nx, ny] = gridUp([0, 1]);
// The bearing of the walk's x axis on the canvas, against the clock from the right.
const TURN = Math.atan2(nx, ex);

export class MapView {
  // `paint(g, view)` draws, `hover(place)` and `pick(place)` hear of the pointer in pixels, and
  // hover(null) says that it has gone.
  constructor(canvas, { paint, hover, pick }) {
    const within = (s) => Math.max(FARTHEST, this.wide / ACROSS, this.high / ACROSS, Math.min(CLOSEST, s));
    Object.assign(this, { within, canvas, paint, x: -220, y: -155, scale: 0.4, ratio: 1 });
    this.again = () => this.draw();
    this.measure();
    new ResizeObserver(() => { this.measure(); this.draw(); }).observe(canvas);
    const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.x, e.clientY - r.y]; };
    const fingers = new Map();
    let start = null;
    const begin = () => {
      const [a, b] = [...fingers.values()];
      start = { a, x: this.x, y: this.y, scale: this.scale, moved: !!b || !!start?.moved };
      if (b) Object.assign(start, { gap: Math.hypot(a[0] - b[0], a[1] - b[1]), under: this.world([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) });
    };
    canvas.onpointerdown = (e) => {
      if (e.button) return;
      if (!fingers.size) start = null;
      fingers.set(e.pointerId, at(e));
      canvas.setPointerCapture(e.pointerId);
      begin();
    };
    canvas.onpointermove = (e) => {
      const p = at(e);
      if (!fingers.has(e.pointerId)) return hover(p);
      fingers.set(e.pointerId, p);
      const [a, b] = [...fingers.values()];
      if (b) {
        this.stop();
        this.scale = this.within((start.scale * Math.hypot(a[0] - b[0], a[1] - b[1])) / start.gap);
        return this.hold(start.under, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      }
      const reach = e.pointerType === "mouse" ? 4 : 9;
      if (!start.moved && Math.hypot(a[0] - start.a[0], a[1] - start.a[1]) < reach) return;
      this.stop();
      start.moved = true;
      hover(null);
      Object.assign(this, this.moved(start, (start.a[0] - a[0]) / this.scale, (a[1] - start.a[1]) / this.scale));
      this.draw();
    };
    canvas.onpointerup = (e) => {
      if (!fingers.delete(e.pointerId)) return;
      if (fingers.size) return begin();
      if (!start.moved) pick(at(e), e.pointerType !== "mouse");
    };
    canvas.onpointercancel = (e) => fingers.delete(e.pointerId) && fingers.size && begin();
    canvas.onpointerleave = () => fingers.size || hover(null);
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const p = at(e), under = this.world(p);
      this.stop();
      this.scale = this.within(wheeled(this.scale, e, canvas.clientHeight));
      this.hold(under, p);
    }, { passive: false });
  }
  // Kept, as every corner on the map asks for them.
  measure() {
    this.wide = this.canvas.clientWidth;
    this.high = this.canvas.clientHeight;
  }
  px([x, y]) {
    const u = x - this.x, v = y - this.y;
    return [this.wide / 2 + (u * ex + v * ey) * this.scale, this.high / 2 - (u * nx + v * ny) * this.scale];
  }
  world([a, b]) {
    const { x, y } = this.moved(this, (a - this.wide / 2) / this.scale, (this.high / 2 - b) / this.scale);
    return [x, y];
  }
  // The place so many metres east and north of another.
  moved({ x, y }, east, north) { return { x: x + east * ex + north * nx, y: y + east * ey + north * ny }; }
  // What a direction in the axes of the walk is on the canvas, with the clock from the right.
  angle(yaw) { return -(yaw + TURN); }
  // A box in the axes of the walk around all that can be seen.
  box() { return boxOf([[0, 0], [this.wide, 0], [this.wide, this.high], [0, this.high]].map((p) => this.world(p))); }
  // Keep a place of the town under a place of the canvas.
  hold(under, p) {
    const now = this.world(p);
    this.x += under[0] - now[0];
    this.y += under[1] - now[1];
    this.draw();
  }
  stop() { this.trip = null; }
  // Frame some places, clear of what `margins` [left, top, right, bottom] cover.
  frame(places, [l, t, r, b], most = 1.6) {
    const [west, south, east, north] = boxOf(places.map(northUp));
    const scale = this.within(Math.min(most, Math.max(80, this.wide - l - r) / Math.max(1, east - west), Math.max(80, this.high - t - b) / Math.max(1, north - south)));
    const [x, y] = gridUp([(west + east) / 2 + (r - l) / 2 / scale, (south + north) / 2 + (t - b) / 2 / scale]);
    return { x, y, scale };
  }
  jump(to) {
    this.stop();
    Object.assign(this, to);
    this.draw();
  }
  fly(to) {
    if (calm.matches) return this.jump(to);
    const from = { x: this.x, y: this.y, scale: this.scale }, goal = { ...from, ...to };
    goal.scale = this.within(goal.scale);
    this.trip = { from, goal, began: performance.now() };
    this.draw();
  }
  // Every change waits for the next picture, so that one picture shows them all.
  draw() {
    this.due ??= requestAnimationFrame((now) => {
      this.due = null;
      this.now(now);
    });
  }
  now(time) {
    if (this.trip) {
      const { from, goal, began } = this.trip, t = Math.max(0, Math.min(1, (time - began) / 380)), e = 1 - (1 - t) ** 3;
      this.x = from.x + (goal.x - from.x) * e;
      this.y = from.y + (goal.y - from.y) * e;
      this.scale = from.scale * (goal.scale / from.scale) ** e;
      if (t < 1) this.draw();
      else this.trip = null;
    }
    const [east, north] = northUp([this.x, this.y]), [w, s, e, n] = REACH;
    [this.x, this.y] = gridUp([Math.max(w, Math.min(e, east)), Math.max(s, Math.min(n, north))]);
    const { canvas, wide, high } = this, k = (this.ratio = Math.min(2, devicePixelRatio || 1)), g = canvas.getContext("2d");
    if (!wide || !high) return;
    if (canvas.width !== Math.round(wide * k) || canvas.height !== Math.round(high * k)) {
      canvas.width = Math.round(wide * k);
      canvas.height = Math.round(high * k);
    }
    g.setTransform(k, 0, 0, k, 0, 0);
    this.paint(g, this, time);
  }
}
