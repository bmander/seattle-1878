// Measures a sound that a voice has made at some rate. Times are in seconds.
const { PI, abs, cos, floor, hypot, log10, max, sin, sqrt } = Math;

export const db = (x) => 20 * log10(x + 1e-12);
export function ear(rate) {
  const at = (t) => floor(t * rate), end = (x, b) => (b === undefined ? x.length : at(b));
  const rms = (x, a = 0, b) => { let e = 0; const i = at(a), j = end(x, b); for (let k = i; k < j; k++) e += x[k] ** 2; return sqrt(e / (j - i)); };
  const peak = (x, a = 0, b) => { let p = 0; for (let k = at(a), j = end(x, b); k < j; k++) p = max(p, abs(x[k])); return p; };
  // How strong one tone is.
  const tone = (x, f, a, b) => {
    let re = 0, im = 0;
    for (let k = at(a), n = at(b), w = (2 * PI * f) / rate; k < n; k++) { const h = 1 - cos((2 * PI * (k - at(a))) / (n - at(a))); re += x[k] * cos(w * k) * h; im += x[k] * sin(w * k) * h; }
    return hypot(re, im) / (at(b) - at(a));
  };
  const strongest = (x, from, to, a, b, step = 1.004) => {
    let best = [0, 0];
    for (let f = from; f < to; f *= step) { const v = tone(x, f, a, b); if (v > best[0]) best = [v, f]; }
    return best[1];
  };
  return { at, rms, peak, tone, strongest };
}
