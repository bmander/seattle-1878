import { wrap } from "../maths.js";
// A railway line as metres of track. Points are world x, y and the top of the
// rail, laid by railways.py in the direction that the engine faces.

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
}
