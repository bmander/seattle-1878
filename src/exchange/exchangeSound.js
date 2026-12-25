import { Quaternion, Vector3 } from "three";
import { dial } from "../engines/engineSound.js";
import { clamp } from "../maths.js";
import { across, board, generator } from "./exchangePlan.js";
import { outputs, quiet } from "./exchangeVoice.js";
// Places the voice of the exchange around the listener: one worklet with five outputs, as
// house/houseSound.js has for the wagon. The telephone is at the left ear of whoever sits at
// the board, and nobody else hears it.
const { abs, max, min, sqrt } = Math;
const FAR = 16; // metres from which one hears a shutter fall
const PATIENCE = 4, RATE = 1 / 60;
const outlets = [{ level: 0.55, ref: 0.9 }, { level: 0.32, ref: 0.8 }, { level: 0.8, ear: true }, { level: 0.42, ref: 1.6 }, { level: 0.4, ref: 1 }];

// American Morse, the code of the land lines. A blank within a letter is the longer rest that
// some letters have, and = is the long dash of an L.
export const morse = {
  A: ".-", B: "-...", C: ".. .", D: "-..", E: ".", F: ".-.", G: "--.", H: "....", I: "..", J: "-.-.", K: "-.-", L: "=", M: "--", N: "-.", O: ". .", P: ".....", Q: "..-.",
  R: ". ..", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: ".-..", Y: ".. ..", Z: "... .",
};
const DOT = 0.062; // seconds. About twenty words in a minute
// The clicks of a text as [name, level, wait]: the lever goes down, and up again.
export function clicks(text, from = 0) {
  const out = [];
  let t = from;
  for (const letter of text) {
    if (letter === " ") { t += 4 * DOT; continue; }
    for (const mark of morse[letter] ?? "") {
      if (mark === " ") { t += DOT; continue; }
      const long = { ".": 1, "-": 3, "=": 5.5 }[mark] * DOT;
      out.push(["down", 0.8, t], ["up", 0.7, t + long]);
      t += long + DOT;
    }
    t += 2 * DOT;
  }
  return [out, t];
}
const wires = ["SE SE SE PD", "GA", "TO SCHWABACHER BROS SEATTLE", "STEAMER LEFT VICTORIA AT NOON", "OK SE", "WHEAT ONE NINETY PORTLAND", "MIN", "SHIP FORTY BARRELS LIME BY FIRST BOAT", "PD PD SE", "ARRIVE TUESDAY MEET ME AT WHARF"];

const at = new Vector3(), inverse = new Quaternion();
class Voice {
  constructor({ ctx, mix }) {
    this.ctx = ctx;
    this.node = new AudioWorkletNode(ctx, "exchange-voice", { numberOfInputs: 0, numberOfOutputs: outputs.length, outputChannelCount: outputs.map(() => 1), processorOptions: { seed: 18830307 } });
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.gain.setTargetAtTime(1, ctx.currentTime, 0.12);
    this.out.connect(mix);
    this.chains = outlets.map((outlet, i) => {
      const air = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createPanner();
      air.type = "lowpass";
      air.Q.value = -3;
      gain.gain.value = 0;
      pan.panningModel = "HRTF";
      pan.rolloffFactor = 0;
      this.node.connect(air, i).connect(gain).connect(pan).connect(this.out);
      return { outlet, air: dial(air.frequency), gain: dial(gain.gain), x: dial(pan.positionX), y: dial(pan.positionY), z: dial(pan.positionZ), pan };
    });
    this.wait = this.away = 0;
  }
  // near is 1 within the room, and less where a wall lies between.
  place(places, camera, near, seated) {
    const { ctx } = this, now = ctx.currentTime;
    inverse.copy(camera.quaternion).invert();
    this.chains.forEach(({ outlet, air, gain, x, y, z }, i) => {
      if (outlet.ear) { gain(seated ? outlet.level : 0, now, 0.05); at.set(-0.94, -0.05, -0.33); air(4200, now, 0.05); }
      else {
        at.copy(places[outputs[i]]).sub(camera.position);
        const far = at.length();
        air(min(ctx.sampleRate * 0.45, near < 1 ? 900 : 15000), now, 0.08);
        gain((outlet.level * near) / sqrt(1 + (far / outlet.ref) ** 2), now, 0.05);
        at.applyQuaternion(inverse).normalize();
      }
      x(at.x, now, 0.04);
      y(at.y, now, 0.04);
      z(at.z, now, 0.04);
    });
  }
  tell(state, dt) {
    this.wait -= dt;
    if (this.wait > 1e-3) return;
    this.wait = max(0, this.wait) + RATE;
    if (this.sent && Object.keys(state).every((key) => abs(state[key] - this.sent[key]) <= 0.003)) return;
    this.sent = { ...state };
    this.node.port.postMessage({ set: this.sent });
  }
  end() {
    const { ctx, out, node, chains } = this;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => { node.port.postMessage({ end: true }); node.disconnect(); for (const { pan } of chains) pan.disconnect(); out.disconnect(); }, 1200);
  }
}
// The tune of a sentence: a syllable for about every three letters, and a note for each line.
export const tune = (text, n = 0) => ["speech", 0.9, 0.05, [max(2, min(26, Math.round(text.replace(/[^a-z]/gi, "").length / 2.9))), n ? 105 + ((n * 47) % 120) : 215, text.trim().endsWith("?") ? 1 : 0]];

// getField gives { ctx, mix, camera }, or null while nothing can be heard.
export function exchangeSounds(getField = () => null) {
  const modules = new WeakMap(), state = quiet(), places = Object.fromEntries(outputs.map((name) => [name, new Vector3()]));
  let voice = null, waiting = [], told = 0, key = 0, sent = 0;
  function ready(ctx) {
    if (!modules.has(ctx)) {
      modules.set(ctx, false);
      const fail = (error) => console.warn("Sounds of the exchange unavailable", error);
      if (!ctx.audioWorklet || typeof AudioWorkletNode === "undefined") fail("No AudioWorklet");
      else ctx.audioWorklet.addModule("exchange-voice.js").then(() => modules.set(ctx, true), fail);
    }
    return modules.get(ctx);
  }
  function start(field) {
    try {
      voice = new Voice(field);
      voice.node.onprocessorerror = () => { console.warn("The voice of the exchange failed"); modules.set(field.ctx, false); voice?.end(); voice = null; };
    } catch (error) {
      console.warn("Sounds of the exchange unavailable", error);
      modules.set(field.ctx, false);
      voice = null;
    }
  }
  const strike = (name, level = 0.8, wait = 0, where) => { if (waiting.length < 400) waiting.push([name, level, wait, where]); };
  return {
    strike,
    speak(text, n) { waiting.push(tune(text, n)); },
    // What the works tell, as blows.
    hear(type, d) {
      if (type === "drop" || type === "off") strike("drop");
      else if (type === "raise") strike("raise", 0.8, 0.04);
      else if (type === "plug") strike("plug", 0.8, 0.24);
      else if (type === "pull") { strike("pull"); strike("home", 0.6, 0.42); }
      else if (type === "cam") strike("cam", d.down ? 0.8 : 0.6);
      else if (type === "bell") strike("ring");
      else if (type === "rattle") strike("rattle");
    },
    // Once for every picture. turn is the speed of the generator.
    update(exchange, model, dt, { far, seated }) {
      const field = getField(), list = waiting.splice(0);
      if (!field || !model) return;
      const { ctx, camera } = field, now = ctx.currentTime, gone = clamp(now - told, 0, 0.25);
      told = now;
      const { ctl } = exchange, near = far < FAR, m = model.group.matrixWorld, put = (name, [s, l, z]) => places[name].set(s, z, -l).applyMatrix4(m);
      put("board", [board.face, across(0), 1.1]);
      put("generator", [-0.18, across(generator.x[0]), 0.84]);
      put("bell", model.places.bell);
      put("sounder", model.places.sounder);
      state.turn += ((ctl.ringA || ctl.ringB || model.cranked ? 1 : 0) - state.turn) * min(1, gone * 9);
      state.line = exchange.pair.cam && (exchange.pair.a || exchange.pair.b) ? 1 : 0;
      state.night = ctl.night && exchange.lines.some((l) => l.drop) ? 1 : 0;
      if (near && !voice && ready(ctx) && dt) start(field);
      if (!voice) return;
      voice.away = near ? 0 : voice.away + gone;
      if (voice.away > PATIENCE) { voice.end(); voice = null; return; }
      // The telegraph has something to say now and then.
      if (near && dt && now > key) {
        const [blows, long] = clicks(wires[sent++ % wires.length], 0.3);
        list.push(...blows);
        key = now + long + 5 + 14 * ((sent * 0.618) % 1);
      }
      voice.place(places, camera, far === 0 ? 1 : 0.35, seated);
      voice.tell(dt ? state : { ...state, turn: 0, night: 0 }, gone);
      if (list.length) voice.node.port.postMessage({ strike: list });
    },
    get playing() { return !!voice; },
  };
}
