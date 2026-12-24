// A plain car that keeps the interface of the two machines, until they are there.
const { abs, max, min, sign } = Math;
const TOP = 5, STEP = 1 / 60;

export class StandIn {
  constructor(spec, route) {
    Object.assign(this, { spec, route, s: 0, v: 0, way: 1, length: spec.length, bounds: [0, route.length], wrecked: null, left: 0, news: [] });
    this.ctl = { power: 0, brake: 1, bell: 0, lamp: 1 };
  }
  place(s, way) { Object.assign(this, { s, way, v: 0, wrecked: null, ctl: { ...this.ctl, power: 0, brake: 1 } }); }
  get busy() { return abs(this.v) > 0; }
  secure() { Object.assign(this.ctl, { power: 0, brake: 1 }); }
  step(dt) {
    this.left += dt;
    while (this.left >= STEP) { this.left -= STEP; this.tick(STEP); }
  }
  tick(dt) {
    if (this.wrecked) return;
    const { ctl, way, route } = this, drive = way * ctl.power * 1.4 - 9.8 * route.grade(this.s) * (ctl.power > 0.05 || abs(this.v) > 0 ? 0.2 : 0);
    const hold = 0.06 + 1.6 * ctl.brake;
    let v = this.v + drive * dt - 0.1 * this.v * dt;
    v = abs(v) < hold * dt ? 0 : v - sign(v) * hold * dt;
    this.v = max(-TOP, min(TOP, v));
    this.s += this.v * dt;
    const [low, high] = this.bounds, from = way > 0 ? this.s - this.length : this.s, to = from + this.length;
    const over = to > high ? to - high : from < low ? from - low : 0;
    if (over && this.v * over > 0) {
      if (abs(this.v) > 2) { this.wrecked = "block"; this.news.push(["wreck", "block"]); }
      this.s -= over;
      this.v = 0;
    }
  }
  crew(dt, { stop }) {
    const { ctl } = this, v = this.v * this.way, want = min(4.2, Math.sqrt(max(0, 1.2 * (stop - 0.3))));
    ctl.power = v < want - 0.2 ? 1 : 0;
    ctl.brake = v > want + 0.2 || want < 0.1 ? min(1, 0.3 + (v - want)) : 0;
  }
  reverse() {
    if (this.busy) return "Bring the car to a stand first.";
    this.s -= this.way * this.length;
    this.way = -this.way;
  }
  take() { return this.news.splice(0); }
  advice() { return ""; }
  gauges() { return [["speed", "Speed", `${abs(this.v * 2.237).toFixed(0)} mph`]]; }
}
export const controls = () => [
  { id: "power", name: "Lever", keys: ["↑", "↓"], kind: "slide", range: [0, 1], rate: 0.5, does: "Goes." },
  { id: "brake", name: "Brake", keys: ["B", "V"], kind: "slide", range: [0, 1], rate: 0.8, does: "Stops." },
  { id: "bell", name: "Gong", keys: ["Space"], kind: "press", does: "Rings." },
  { id: "manual", name: "Rule book", keys: ["U"], kind: "press", head: true, does: "Lies here." },
  { id: "leave", name: "Step down", keys: ["E"], kind: "press", head: true, apart: true, does: "Only at a stand." },
];
export const words = (car, control, value) => Math.round(value * 100) + "%";
export const wrecks = { block: ["A hard stop", "The car ran into what stood on the track."] };
