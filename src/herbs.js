// What stands low on open ground: long grass, ferns, brambles, salal and weeds. Each is drawn once
// on the sheet of the crowns (SHEET in season.js), and a card shows it that turns to the eye.
// The light on a leaf is in the red channel. Petals have no blue, which tells them from leaves.
const CELL = 256, HIGH = 256;
// How wide each stands for its height. The two of a sort are two plants, and either may grow.
export const HERBS = [
  ["grass", 1.5], ["grass", 1.05], ["fern", 1.8], ["fern", 1.7],
  ["bramble", 1.9], ["bramble", 1.35], ["weeds", 0.5], ["weeds", 0.95],
];

export function herbs(g) {
  let seed = 1892;
  const r = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const some = (a, b) => a + (b - a) * r();
  const grey = (v) => { const c = Math.round(Math.max(20, Math.min(255, v))); return `rgb(${c},${c},${c})`; };
  g.lineCap = "round";
  // A stem that starts at x, leans by `lean` and droops at its end. Gives points and directions along it.
  const stem = (x, lean, tall, droop) => {
    const at = (t) => [x + lean * t + droop * t * t, HIGH + 2 - tall * (t - 0.32 * Math.abs(droop / tall) * t * t)];
    return { at, way: (t) => { const [a, b] = at(t), [c, d] = at(t + 0.02); return Math.atan2(d - b, c - a); } };
  };
  const line = (s, from, to, wide, tone) => {
    g.strokeStyle = tone;
    for (let k = 0; k < 9; k++) {
      const a = from + ((to - from) * k) / 9, b = from + ((to - from) * (k + 1)) / 9;
      g.lineWidth = Math.max(0.7, wide * (1 - 0.8 * a));
      g.beginPath(), g.moveTo(...s.at(a)), g.lineTo(...s.at(b)), g.stroke();
    }
  };
  const leaf = (x, y, way, long, wide, tone) => {
    const c = Math.cos(way), s = Math.sin(way), p = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    g.fillStyle = tone;
    g.beginPath(), g.moveTo(x, y);
    g.quadraticCurveTo(...p(long * 0.45, wide), ...p(long, 0));
    g.quadraticCurveTo(...p(long * 0.45, -wide), x, y);
    g.fill();
  };
  const draw = {
    // Long grass, and grass in seed.
    0: (w) => { 
      // The blades spread from a narrow foot, and no two are of a length, so that the tips stand alone.
      for (let k = 0; k < 120; k++) {
        const u = some(-1, 1), long = k < 60 ? some(45, 130) : some(90, 238);
        line(stem(w / 2 + u * 0.2 * w, (u * 0.14 + some(-0.07, 0.07)) * w, long * (1 - 0.3 * u * u), (u * 0.1 + some(-0.06, 0.06)) * w), 0, 1, some(4, 7), grey(some(60, 240)));
      }
     },
    1: (w) => {
      for (let k = 0; k < 70; k++) line(stem(w / 2 + some(-0.2, 0.2) * w, some(-0.16, 0.16) * w, some(50, 160), some(-0.14, 0.14) * w), 0, 1, some(3, 5), grey(some(70, 210)));
      for (let k = 0; k < 15; k++) {
        const s = stem(w / 2 + some(-0.18, 0.18) * w, some(-0.16, 0.16) * w, some(175, 245), some(-0.12, 0.12) * w), tone = some(150, 250);
        line(s, 0, 1, 1.8, grey(tone * 0.8));
        for (let t = 0.74; t < 1; t += 0.035) for (const side of [-1, 1]) leaf(...s.at(t), s.way(t) + side * 0.5, 11, 1.7, grey(tone * some(0.8, 1.05)));
      }
    },
    // Sword fern: fronds from one crown, each with its row of narrow leaves.
    2: (w) => {
      for (let k = 0; k < 17; k++) {
        const side = (k / 16 - 0.5) * 2 * (k % 2 ? 1 : 0.7), s = stem(w / 2, side * w * 0.2, some(190, 240) * (1 - 0.35 * Math.abs(side)), side * w * 0.27), tone = some(85, 235);
        line(s, 0, 1, 2.6, grey(tone * 0.55));
        for (let t = 0.12; t < 1; t += 0.033) for (const e of [-1, 1]) leaf(...s.at(t), s.way(t) + e * 1.25, 27 * Math.sin(Math.PI * Math.min(1, 0.16 + 0.84 * (1 - t))) + 4, 2.7, grey(tone * some(0.8, 1.1)));
      }
    },
    // Bracken: bare stems with wide fronds that lie nearly flat.
    3: (w) => {
      for (let k = 0; k < 10; k++) {
        const s = stem(w / 2 + some(-0.16, 0.16) * w, some(-0.2, 0.2) * w, some(130, 235), some(-0.14, 0.14) * w), tone = some(80, 235);
        line(s, 0, 1, 3, grey(tone * 0.5));
        for (let t = 0.2; t < 1; t += 0.09) for (const e of [-1, 1]) {
          const long = 84 * (1.06 - t), way = s.way(t) + e * 1.2, [x, y] = s.at(t);
          for (let u = 0.1; u < 1; u += 0.1) for (const f of [-1, 1]) leaf(x + Math.cos(way) * long * u, y + Math.sin(way) * long * u, way + f * 1.1, 15 * (1.1 - u), 2.5, grey(tone * some(0.75, 1.1)));
        }
      }
    },
    // Blackberry: canes that arch over and come down again, with leaves in threes.
    4: (w) => {
      for (let k = 0; k < 24; k++) {
        const side = r() < 0.5 ? -1 : 1, x0 = w / 2 + some(-0.24, 0.24) * w, out = some(0.1, 0.28) * w * side, tall = some(90, 215), tone = some(70, 230);
        const at = (t) => [x0 + out * t, HIGH + 2 - tall * Math.sin(Math.PI * Math.min(1, 0.84 * t))], s = { at, way: () => 0 };
        line(s, 0, 1, 2.2, grey(tone * 0.5));
        for (let t = 0.1; t < 1; t += 0.055) for (const e of [-0.9, 0, 0.9]) leaf(...at(t), -1.57 + e + some(-0.9, 0.9), some(11, 18), some(5, 7.5), grey(tone * some(0.7, 1.12)));
      }
    },
    // Salal: stiff twigs close together, with broad leaves.
    5: (w) => {
      for (let k = 0; k < 34; k++) {
        const s = stem(w / 2 + some(-0.3, 0.3) * w, some(-0.15, 0.15) * w, some(80, 225), some(-0.05, 0.05) * w), tone = some(65, 225);
        line(s, 0, 1, 2, grey(tone * 0.45));
        for (let t = 0.3; t < 1; t += 0.085) leaf(...s.at(t), s.way(t) + some(-1.4, 1.4), some(17, 26), some(7, 10), grey(tone * some(0.75, 1.15)));
      }
    },
    // Dock and fireweed.
    6: (w) => {
      for (let k = 0; k < 6; k++) {
        const s = stem(w / 2 + some(-0.14, 0.14) * w, some(-0.18, 0.18) * w, some(150, 240), some(-0.06, 0.06) * w), tone = some(95, 220);
        line(s, 0, 1, 3, grey(tone * 0.6));
        for (let t = 0.03; t < 0.74; t += 0.05) leaf(...s.at(t), s.way(t) + (r() < 0.5 ? -1 : 1) * some(0.5, 1.2), 42 * (1 - t) + 8, 5.5 * (1.1 - t), grey(tone * some(0.7, 1.15)));
        for (let t = 0.76; t < 1; t += 0.022) leaf(...s.at(t), some(0, 6.28), 6, 2.6, grey(tone * some(0.9, 1.25)));
      }
    },
    // Ox-eye daisies in short grass.
    7: (w) => {
      for (let k = 0; k < 50; k++) line(stem(w / 2 + some(-0.32, 0.32) * w, some(-0.12, 0.12) * w, some(50, 140), some(-0.1, 0.1) * w), 0, 1, 2.6, grey(some(65, 200)));
      for (let k = 0; k < 15; k++) {
        const s = stem(w / 2 + some(-0.3, 0.3) * w, some(-0.1, 0.1) * w, some(120, 236), 0), [x, y] = s.at(1);
        line(s, 0, 1, 1.8, grey(some(90, 170)));
        for (let p = 0; p < 11; p++) leaf(x, y, (p * 6.283) / 11, 10.5, 2.8, "rgb(255,255,0)");
        g.fillStyle = grey(235), g.beginPath(), g.ellipse(x, y, 3.4, 3, 0, 0, 6.284), g.fill();
      }
    },
  };
  HERBS.forEach(([, wide], k) => {
    // Nothing may reach into the next one.
    const w = HIGH * wide;
    g.save();
    g.beginPath(), g.rect(k * CELL + 3, 2, CELL - 6, HIGH), g.clip();
    g.translate(k * CELL, 0), g.scale(CELL / w, 1);
    draw[k](w);
    g.restore();
  });
}
