import { airTop } from "../machinery/placedVoice.js";
// What one hears of the bicycle and at the counter: solid tyres on dirt and planks, the click
// of the chain, the wind in the ears of a fast rider, a few blows, and coins on walnut. All of it
// is made of noise and short tones.
const { exp, max, min, random, sqrt } = Math;
// How loud the tyres, the spoon of the brake and the wind get. The tyres stay under the town: at
// 10 mph they come to some 40 dBA on its scale, on which 60 dBA are an RMS of -30 dB. The wind
// begins at 15 mph and has all its strength at 25, which RUSH has in m/s.
const TYRES = 0.06, SPOON = 0.02, WIND = 0.1, RUSH = [6.7, 11.2];

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function bicycleSounds(getField = () => null) {
  let made = null, chain = 0;
  function voice() {
    const field = getField();
    if (!field) return null;
    if (made?.ctx === field.ctx) return made;
    const { ctx, mix } = field, noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = noise.getChannelData(0);
    for (let i = 0, slow = 0; i < data.length; i++) { slow += (random() * 2 - 1 - slow) * 0.35; data[i] = slow; }
    // The noise without end through a filter, silent at first.
    const hiss = (type, from) => {
      const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), level = ctx.createGain();
      Object.assign(source, { buffer: noise, loop: true });
      band.type = type;
      level.gain.value = 0;
      source.connect(band).connect(level).connect(mix);
      source.start(0, from);
      return { band, level };
    };
    const tyres = hiss("lowpass", 0), wind = hiss("bandpass", 1);
    wind.band.Q.value = 0.6;
    return (made = { ctx, mix, noise, tyres, wind });
  }
  // A tone that dies away, or a burst of noise about a pitch.
  function blow(pitch, loud, long, wait = 0, rough = false) {
    const v = voice();
    if (!v) return;
    const { ctx, mix } = v, at = ctx.currentTime + wait, level = ctx.createGain(), source = rough ? ctx.createBufferSource() : ctx.createOscillator();
    let last = source;
    if (rough) {
      source.buffer = v.noise;
      last = ctx.createBiquadFilter();
      last.type = "bandpass";
      last.frequency.value = pitch;
      last.Q.value = 1.2;
      source.connect(last);
    } else source.frequency.value = pitch;
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(loud, at + 0.002);
    level.gain.exponentialRampToValueAtTime(1e-4, at + long);
    last.connect(level).connect(mix);
    source.start(at, ...(rough ? [random()] : []));
    source.stop(at + long + 0.02);
    source.onended = () => level.disconnect();
  }
  const coin = (wait) => [[4150, 0.05, 0.35], [6270, 0.03, 0.22], [9100, 0.012, 0.1]].forEach(([f, a, t]) => blow(f * (0.98 + 0.04 * random()), a, t, wait));
  return {
    coins(n) { for (let i = 0; i < n; i++) { coin(0.15 + i * 0.42); coin(0.24 + i * 0.42); } },
    paper() { blow(3800, 0.12, 0.16, 0, true); blow(5200, 0.09, 0.2, 0.12, true); },
    knock() { for (const t of [0, 0.19, 0.38]) { blow(210, 0.35, 0.09, t, true); blow(620, 0.16, 0.05, t, true); } },
    bump(k) { blow(130, 0.5 * k, 0.12, 0, true); blow(1700, 0.1 * k, 0.12, 0.01, true); },
    fall(far = 0) { const k = 1 / sqrt(1 + (far * far) / 9); blow(110, 0.8 * k, 0.3, 0, true); [0.03, 0.16, 0.34].forEach((t, i) => { blow(1300 + 700 * i, (0.3 * k) / (i + 1), 0.25, t, true); blow(2150 + 390 * i, 0.05 * k, 0.4, t); }); },
    splash(far = 0) { const k = 1 / sqrt(1 + (far * far) / 9); blow(240, 0.9 * k, 0.5, 0, true); blow(900, 0.5 * k, 0.9, 0.03, true); [0.35, 0.55, 0.8, 1.15].forEach((t, i) => blow(1500 + 420 * i, (0.14 * k) / (i + 1), 0.3, t, true)); },
    // Once for every picture: metres a second, turns of the pedals since the last time, and
    // how far off it is.
    update(v, turned, far, spoon) {
      if (!v && !made) return;
      const own = voice();
      if (!own) return;
      const now = own.ctx.currentTime, near = 1 / sqrt(1 + far * far);
      own.tyres.band.frequency.setTargetAtTime(min(airTop(own.ctx, max(1, far)), 180 + 95 * v + 900 * spoon * (v > 0.3)), now, 0.06);
      own.tyres.level.gain.setTargetAtTime(v > 0.05 ? near * (TYRES * (1 - exp(-v / 4)) + SPOON * spoon) : 0, now, 0.06);
      // Only the rider hears the wind, and not a bicycle that rolls on without him.
      const rush = far > 0 ? 0 : min(1, max(0, (v - RUSH[0]) / (RUSH[1] - RUSH[0])));
      own.wind.band.frequency.setTargetAtTime(350 + 350 * rush, now, 0.3);
      own.wind.level.gain.setTargetAtTime(WIND * rush, now, 0.3);
      chain += turned * 9;
      if (chain >= 1) { chain %= 1; if (far < 4) blow(2600 + 500 * random(), 0.012 * near, 0.03, 0, true); }
    },
  };
}
