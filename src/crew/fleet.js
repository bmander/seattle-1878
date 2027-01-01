// The models of the fleet for the crew. A steamer takes too long to draw for a page on which
// somebody walks. src/later/fleet/index.js orders them.
import { model } from "../later/fleet/models.js";
import { shop } from "../machinery/workshop.js";

const { cos, hypot, sin } = Math;

// name and more are those of model(). fine is the form for near by, with its painted names.
export function draw({ name, more, fine }) {
  const { spec } = model(name, more), b = shop(), signs = [];
  const hull = spec.draw(b, spec, fine, (sign) => signs.push(sign));
  const { geometry: { attributes, boundingSphere: { center, radius } } } = b.mesh(null);
  return {
    position: attributes.position.array, normal: attributes.normal.array, look: attributes.look.array,
    sphere: [center.x, center.y, center.z, radius],
    signs: fine ? signs.map((sign) => ({ ...lying(sign, hull), text: sign.text, wide: sign.wide, high: sign.high, ink: sign.ink, bow: sign.bow, caps: sign.caps })) : [],
  };
}
// Where a painted name lies: its middle, and which way its lines and its letters run.
function lying({ at, side = 1, face, wide, u, t, h, tilt }, hull) {
  // On the side of a car, or on its end where face tells which.
  let up = [0, 0, 1], right = face ? [0, face, 0] : [-side, 0, 0];
  const by = h ?? hull;
  if (u !== undefined && by?.point) {
    // Painted on the planks: it lies as the side of the ship does.
    const p = by.point(u, t, side), q = by.point(u + wide / by.long / 2, t, side), r = by.point(u - wide / by.long / 2, t, side), v = by.point(u, t + 0.05, side);
    const unit = (a, c) => { const d = a.map((x, i) => x - c[i]), n = hypot(...d); return d.map((x) => x / n); };
    right = side > 0 ? unit(r, q) : unit(q, r);
    up = unit(v, p);
    at = [p[0], p[1] + side * 0.09, p[2]];
  }
  // Words that climb to the right, by radians.
  if (tilt) [right, up] = [right.map((x, i) => x * cos(tilt) + up[i] * sin(tilt)), up.map((x, i) => x * cos(tilt) - right[i] * sin(tilt))];
  return { at, right, up };
}
