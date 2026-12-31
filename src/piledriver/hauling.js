import { clamp } from "../maths.js";
// A line in one's own hands. One takes hold with the arm out toward the bitts and pulls, by as much as
// the hand is drawn back, and the rope comes only as fast as she gives way. Then the hand goes forward
// for the next stroke, while the turns on the bitts keep what is won. Whoever only holds on hauls hand
// over hand, at a steady pace. No drawing.
const { max, min } = Math;
export const ARM = 0.85; // metres of rope to a stroke
const RESTS = 0.4; // seconds without any motion of the hand after which it goes on by itself
const HARD = 1.5; // how much more somebody does who pulls with their own hand
const FORTH = 0.3; // seconds that a hand takes to go forward again

export class Hauling {
  constructor(id, ran = 0) {
    Object.assign(this, { id, ran });
    this.arm = this.want = 0; // metres from where the arm is out, of the rope in the hand, and of the hand that pulls at it
    this.still = 0;
    this.steady = true;
    this.back = false; // whether the hand goes forward again
    this.taut = 1;
  }
  // The hand is drawn back by so many metres, or goes forward.
  draw(by) {
    if (this.steady) this.want = this.arm;
    this.steady = false;
    this.still = 0;
    this.want = clamp(this.want + by, 0, ARM);
  }
  // Tells how hard it pulls for the next moment. ran is how much of the line has gone out in all, and less for what came in.
  step(dt, ran) {
    const won = max(0, this.ran - ran);
    this.ran = ran;
    if ((this.still += dt) > RESTS) this.steady = true;
    let pulls = 1;
    if (this.steady) {
      if (this.back) { this.arm -= (dt * ARM) / FORTH; if (this.arm <= 0) { this.arm = 0; this.back = false; } }
      else if ((this.arm += won) >= ARM) this.back = true;
    } else if (this.want > this.arm + 0.01) {
      this.arm = min(this.want, this.arm + won);
      this.back = false;
      pulls = HARD;
    } else {
      this.arm += (this.want - this.arm) * min(1, dt * 14);
      pulls = 0;
    }
    this.taut += ((pulls && !this.back ? 1 : 0) - this.taut) * min(1, dt * 12);
    return pulls;
  }
}
