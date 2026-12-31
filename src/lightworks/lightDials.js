import * as T from "three";
import { drawing } from "../machinery/workshop.js";
// Round faces with a needle: the steam gauge, the ampere meters and the indicator.
const { PI, cos, sin, min, max } = Math;
const SWEEP = 4.2; // radians from nothing to full
export const leanOf = (share) => SWEEP / 2 - SWEEP * min(1.04, max(-0.02, share)); // to the left of straight up
const serif = "Georgia, 'Times New Roman', serif";
export const face = ({ from = 0, full, step, fine, words, red }) => drawing(360, 360, (c, w) => {
  const R = w / 2, at = (v, q) => { const a = -PI / 2 - leanOf((v - from) / (full - from)); return [R + q * cos(a), R + q * sin(a)]; };
  const g = c.createRadialGradient(R, R, R * 0.2, R, R, R);
  g.addColorStop(0, "#e6dcc3"); g.addColorStop(1, "#cfc3a4");
  c.fillStyle = g; c.fillRect(0, 0, w, w);
  c.strokeStyle = c.fillStyle = "#1d1914"; c.textAlign = "center"; c.textBaseline = "middle";
  for (let v = from; v <= full + 1e-6; v += fine) {
    const big = Math.abs((v - from) / step - Math.round((v - from) / step)) < 1e-6;
    c.lineWidth = big ? 5 : 2;
    c.beginPath(); c.moveTo(...at(v, R * 0.86)); c.lineTo(...at(v, R * (big ? 0.72 : 0.78))); c.stroke();
    if (big) { c.font = `bold 30px ${serif}`; const [x, y] = at(v, R * 0.56); c.fillText(Math.round(v), x, y); }
  }
  if (red !== undefined) { c.strokeStyle = "#a3201a"; c.lineWidth = 9; c.beginPath(); c.moveTo(...at(red, R * 0.7)); c.lineTo(...at(red, R * 0.9)); c.stroke(); }
  c.font = `bold 25px ${serif}`; c.fillText(words[0], R, R * 1.4);
  c.font = `18px ${serif}`; words.slice(1).forEach((t, i) => c.fillText(t, R, R * (1.55 + 0.12 * i)));
});
// A dial on a wall. put(x, y, z) is a point of it: along it as one reads, out of it, and up. r is
// the radius. Returns the needle, which turns by leanOf.
export function dial(kit, b, put, [x, y, z], r, how) {
  const a = put(x, y, z), o = put(x, y + 1, z).map((v, i) => v - a[i]), right = put(x + 1, y, z).map((v, i) => v - a[i]), to = (d) => a.map((v, i) => v + o[i] * d);
  b.turned("brass", to(0), to(0.045), [[0, r * 1.02], [0.7, r * 1.02], [0.8, r * 1.12], [1, r * 1.08], [1, r * 0.98]], 28);
  b.turned("black", to(0.001), to(0.02), [[0, r], [1, r]], 24, 1);
  const plate = kit.label(face(how), to(0.024), right, [0, 0, 1], r * 2, r * 2);
  // Its corners would stand over the rim, so it is a disc.
  const pos = [], normal = [], uv = [], [mx, my, mz] = to(0.024), N = 36;
  for (let i = 0; i < N; i++) for (const w of [null, i, i + 1]) {
    const c = w === null ? 0 : cos((w / N) * 2 * PI) * 0.985, q = w === null ? 0 : sin((w / N) * 2 * PI) * 0.985;
    pos.push(mx + right[0] * c * r, mz + q * r, -(my + right[1] * c * r)); normal.push(o[0], o[2], -o[1]); uv.push(0.5 + 0.5 * c, 0.5 + 0.5 * q);
  }
  for (const [name, list, n] of [["position", pos, 3], ["normal", normal, 3], ["uv", uv, 2]]) plate.geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(list), n));
  const node = kit.pivot(...to(0.031)), hand = kit.shop([0, 0, 0]);
  hand.shade = 0.6; hand.box("black", [-0.0022, 0.0022], [-0.001, 0.001], [-r * 0.2, r * 0.74]).turned("brass", [0, 0.003, 0], [0, -0.006, 0], [[0, r * 0.07], [1, r * 0.05]], 10, 3);
  const mesh = hand.mesh(kit.metal, "needle"), frame = new T.Group();
  frame.rotation.y = Math.atan2(o[0], -o[1]);
  frame.add(mesh); node.add(frame);
  node.name = "moves";
  return { turn(share) { mesh.rotation.z = leanOf(share); } };
}
