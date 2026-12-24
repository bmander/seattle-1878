// A canvas that one can drag and zoom. It lies as the streets do: scene x to the right, y up.
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const CLOSEST = 7, FARTHEST = 0.035;
const within = (s) => Math.max(FARTHEST, Math.min(CLOSEST, s));

export class MapView {
  // `paint(g, view)` draws, `hover(place)` and `pick(place)` hear of the pointer in pixels, and
  // hover(null) says that it has gone.
  constructor(canvas, { paint, hover, pick }) {
    Object.assign(this, { canvas, paint, x: -220, y: -155, scale: 0.4, ratio: 1 });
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
        this.scale = within((start.scale * Math.hypot(a[0] - b[0], a[1] - b[1])) / start.gap);
        return this.hold(start.under, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
      }
      const reach = e.pointerType === "mouse" ? 4 : 9;
      if (!start.moved && Math.hypot(a[0] - start.a[0], a[1] - start.a[1]) < reach) return;
      this.stop();
      start.moved = true;
      hover(null);
      this.x = start.x - (a[0] - start.a[0]) / this.scale;
      this.y = start.y + (a[1] - start.a[1]) / this.scale;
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
      const unit = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? canvas.clientHeight : 1, p = at(e), under = this.world(p);
      this.stop();
      this.scale = within(this.scale * Math.exp(-0.0016 * e.deltaY * unit));
      this.hold(under, p);
    }, { passive: false });
  }
  // Kept, as every corner on the map asks for them.
  measure() {
    this.wide = this.canvas.clientWidth;
    this.high = this.canvas.clientHeight;
  }
  px([x, y]) { return [this.wide / 2 + (x - this.x) * this.scale, this.high / 2 - (y - this.y) * this.scale]; }
  world([a, b]) { return [this.x + (a - this.wide / 2) / this.scale, this.y - (b - this.high / 2) / this.scale]; }
  // What can be seen, as [west, south, east, north] of the grid.
  box() {
    const [l, t] = this.world([0, 0]), [r, b] = this.world([this.wide, this.high]);
    return [l, b, r, t];
  }
  // Keep a place of the town under a place of the canvas.
  hold(under, p) {
    const now = this.world(p);
    this.x += under[0] - now[0];
    this.y += under[1] - now[1];
    this.draw();
  }
  stop() { this.trip = null; }
  // Frame a box, clear of what `margins` [left, top, right, bottom] cover.
  frame([west, south, east, north], [l, t, r, b], most = 1.6) {
    const scale = within(Math.min(most, Math.max(80, this.wide - l - r) / Math.max(1, east - west), Math.max(80, this.high - t - b) / Math.max(1, north - south)));
    return { x: (west + east) / 2 + (r - l) / 2 / scale, y: (south + north) / 2 + (t - b) / 2 / scale, scale };
  }
  jump(to) {
    this.stop();
    Object.assign(this, to);
    this.draw();
  }
  fly(to) {
    if (calm.matches) return this.jump(to);
    const from = { x: this.x, y: this.y, scale: this.scale }, goal = { ...from, ...to };
    goal.scale = within(goal.scale);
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
