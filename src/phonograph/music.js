import { airTop, dial, makeChain } from "../machinery/placedVoice.js";
import { Vector3 } from "three";
// The voice of the machine: the recording itself, turned as fast as the cylinder or the drum
// turns, out of the horn and through the air of the house to the ear. Beside it the few sounds of
// the works: the ratchet of the crank, the brake, and the needle that comes down.
const { exp, floor, max, min, random } = Math;

export function music(sound, fileOf) {
  const kept = new Map(), LAST = 3; // recordings that stay in memory, about 25 MB each
  let ctx = null, chain = null, horn = null, box = null, node = null, playing = null, last = 0, heard = 0, ease = null, tick = 0, clicks = 0;
  const to = new Vector3(), turn = { inverse: null };
  // The sound of a record, fetched once. Its state is "coming", "here" or "missing".
  function side(record) {
    let it = kept.get(record.id);
    if (it?.state === "missing" && performance.now() > it.again) it = null;
    if (!it) {
      it = { state: "coming", buffer: null };
      kept.set(record.id, it);
      const { ctx } = sound();
      fetch(fileOf(record)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((data) => ctx.decodeAudioData(data))
        .then((buffer) => Object.assign(it, { state: "here", buffer }), (error) => { console.warn(`The record ${record.id} did not come:`, error); Object.assign(it, { state: "missing", again: performance.now() + 8000 }); });
      for (const id of kept.keys()) if (kept.size > LAST && id !== record.id && id !== playing) kept.delete(id);
    }
    return it;
  }
  function open(field) {
    ctx = field.ctx;
    chain = makeChain(ctx);
    horn = ctx.createBiquadFilter();
    box = ctx.createGain();
    horn.type = "lowpass";
    horn.Q.value = -3;
    ease = { horn: dial(horn.frequency), box: dial(box.gain), rate: null };
    horn.connect(box).connect(chain.head);
    chain.head.connect(chain.level).connect(chain.tail).connect(field.mix);
  }
  function silence() {
    if (!node) return;
    const { source, gain } = node;
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    source.stop(ctx.currentTime + 0.15);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    node = playing = null;
  }
  // A short noise, low or high, for the works.
  function knock(high, long, loud) {
    if (!chain || ctx.state !== "running") return;
    const n = floor(ctx.sampleRate * long), buffer = ctx.createBuffer(1, n, ctx.sampleRate), data = buffer.getChannelData(0), source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
    for (let i = 0; i < n; i++) data[i] = (random() * 2 - 1) * exp((-6 * i) / n);
    band.type = "bandpass";
    band.frequency.value = high;
    band.Q.value = 1.4;
    gain.gain.value = loud;
    source.buffer = buffer;
    source.connect(band).connect(gain).connect(chain.head);
    source.onended = () => { source.disconnect(); band.disconnect(); gain.disconnect(); };
    source.start();
  }
  const WORKS = { touch: [1900, 0.09, 0.35], up: [1300, 0.05, 0.16], stop: [420, 0.12, 0.3], start: [650, 0.07, 0.2], put: [240, 0.16, 0.3], full: [300, 0.1, 0.4], end: [420, 0.12, 0.3] };
  return {
    // How the record that is on stands: null without any sound, then "coming", "here" or "missing".
    state: (record) => (record && sound() ? side(record).state : null),
    long: (record) => kept.get(record?.id)?.buffer?.duration ?? 0,
    // place is the horn in the scene. far metres, loud what the floors leave of it, top in Hz.
    // still: nothing moves just now, as behind a dialog.
    update(machine, { place, loud, top, far, cranking, still = false }, dt, news = []) {
      const field = sound();
      // Without sound the record turns on unheard.
      if (!field || (ctx && field.ctx !== ctx)) {
        if (node) silence();
        machine.waiting = false;
        if (!field) return;
        chain = null;
        kept.clear();
      }
      if (!chain) open(field);
      const now = ctx.currentTime, { record } = machine;
      const it = record && machine.down ? side(record) : null;
      if (it?.buffer) machine.measure(it.buffer.duration);
      machine.waiting = it?.state === "coming";
      const was = heard;
      const wanted = !still && loud > 0.0005 && machine.sounding && it?.state === "here";
      if (node && (!wanted || playing !== record.id)) silence();
      const fresh = wanted && !node;
      if (fresh) {
        const source = ctx.createBufferSource(), gain = ctx.createGain();
        source.buffer = it.buffer;
        source.playbackRate.value = max(0.03, machine.rate);
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(1, now, 0.03);
        source.connect(gain).connect(horn);
        source.start(now, min(machine.at, it.buffer.duration - 0.05));
        last = now;
        node = { source, gain };
        playing = record.id;
        ease.rate = dial(source.playbackRate);
      }
      if (node) {
        ease.rate(max(0.03, machine.rate), now, 0.03);
        // The needle is where the sound is, however slowly the pictures come.
        machine.at = min(machine.long, (fresh ? machine.at : was) + (now - last) * machine.rate);
      }
      heard = machine.at;
      last = now;
      // The funnel of the tinfoil phonograph is small, and the foil was never loud.
      ease.horn(min(top, machine.byHand ? 5000 : 9000), now, 0.08);
      ease.box(machine.byHand ? 0.6 : 1, now, 0.08);
      chain.gain(loud, now, 0.06);
      chain.air(min(airTop(ctx, max(1, far)), top), now, 0.08);
      const { camera } = field;
      to.copy(place).sub(camera.position);
      turn.inverse = (turn.inverse ?? camera.quaternion.clone()).copy(camera.quaternion).invert();
      chain.aim(to, turn.inverse, max(0, 1 - far / 0.6), now);
      for (const what of news) if (WORKS[what]) knock(...WORKS[what]);
      if (cranking && !still) {
        tick += dt * 13;
        for (; clicks < floor(tick); clicks++) knock(2300 + 500 * random(), 0.025, 0.22);
      }
    },
    end() { silence(); },
    get playing() { return playing; },
  };
}
