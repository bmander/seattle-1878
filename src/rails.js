// A railway line as metres of track. Points are world x, y and the top of the
// rail, laid by railways.py in the direction that the engine faces.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Line {
  constructor(points) {
    this.points = points;
    this.arc = [0];
    for (let i = 1; i < points.length; i++)
      this.arc.push(this.arc[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
    this.length = this.arc.at(-1);
    this.hint = 1;
  }
  // The point s metres from the start. Beyond either end the line runs on straight.
  at(s, out = [0, 0, 0]) {
    const { arc, points } = this;
    let i = this.hint;
    while (i > 1 && arc[i - 1] > s) i--;
    while (i < arc.length - 1 && arc[i] < s) i++;
    this.hint = i;
    const k = (s - arc[i - 1]) / (arc[i] - arc[i - 1]), a = points[i - 1], b = points[i];
    for (let j = 0; j < 3; j++) out[j] = a[j] + (b[j] - a[j]) * k;
    return out;
  }
  // Rise per metre and turn per metre, over the length of a truck or two.
  grade(s, reach = 4) {
    return (this.at(s + reach)[2] - this.at(s - reach)[2]) / (2 * reach);
  }
  heading(s, reach = 3) {
    const [a, b] = this.at(s - reach), [c, d] = this.at(s + reach);
    return Math.atan2(d - b, c - a);
  }
  curve(s, reach = 6) {
    return wrap(this.heading(s + reach) - this.heading(s - reach)) / (2 * reach);
  }
  // The nearest metre of the line to a place, and how far off it lies.
  nearest(x, y) {
    let best = Infinity, s = 0;
    for (let i = 1; i < this.points.length; i++) {
      const [a, b] = this.points[i - 1], [c, d] = this.points[i];
      const u = c - a, v = d - b, n = u * u + v * v;
      const k = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / n));
      const far = Math.hypot(x - a - k * u, y - b - k * v);
      if (far < best) [best, s] = [far, this.arc[i - 1] + k * Math.sqrt(n)];
    }
    return { s, far: best };
  }
}
