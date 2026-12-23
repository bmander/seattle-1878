import { Matrix4, Quaternion, Vector3 } from "three";
import { dial } from "../engines/engineSound.js";
import { clamp } from "../maths.js";
import { boiler, carriage, edger, main, planer, saw, slip, small, swing } from "./millPlan.js";
import { outputs, still } from "./millVoice.js";
// Places the voice of the mill around the listener: one worklet with twelve outputs,
// each at its own machine. Far off the evening plays its own bed for the mill, so
// the two change places on the way. See mill() of the field in sound.js.
const { abs, exp, log2, log10, max, min, sin, sqrt, PI } = Math;

const FULL = 55, GONE = 85; // metres from the walls: all voice, and all bed
const PATIENCE = 4; // seconds before a distant voice is let go
const RATE = 1 / 60;
const hall = [0, 62, -0.6, 7, -6.47, 6.47]; // s, z and l of the room under the roof

// In the order of the outputs of the voice. at is where a sound comes from if no
// model says so, db its loudness in dBA two metres away and own the loudness of the
// bare output at that work, both as in evening.js. under is where it stands: the pipe
// over the roof, the hall, or outside by the boiler. Estimates, like the bed's.
const spot = (s, l, z) => new Vector3(s, z, -l);
export const outlets = [
  { name: "exhaust", place: "exhaust", at: spot(42.6, -5.2, 13.9), db: 78, own: -20, under: "sky" },
  { name: "exhaust2", place: "exhaust2", at: spot(47.3, -5.2, 9.5), db: 70, own: -21.7, under: "sky" },
  { name: "engine", place: "cylinder", at: spot(main.cylinder[0], main.axis, main.z), db: 69, own: -31, under: "hall" },
  { name: "engine2", place: "cylinder2", at: spot(small.axis, small.cylinder[1], small.z), db: 70, own: -21.7, under: "hall" },
  { name: "boiler", place: "firedoor", at: spot(boiler.front, boiler.door.l, boiler.door.z), db: 65, own: -29.5, under: "yard" },
  { name: "whistle", place: "whistle", at: spot(...boiler.whistle), db: 98, own: -19.8, under: "yard" },
  { name: "saw", place: "saw", at: spot(saw.s, saw.l, saw.lower.z + 0.3), db: 90, own: -16.1, under: "hall" },
  { name: "carriage", place: "carriage", at: spot(carriage.home, -0.4, carriage.bed), db: 70, own: -27, under: "hall" },
  { name: "slip", place: "slip", at: spot(slip.s, 7, 0.6), db: 64, own: -27, under: "hall" },
  { name: "edger", place: "edger", at: spot(edger.s, 1.5, edger.z), db: 76, own: -14.4, under: "hall" },
  { name: "swing", place: "swing", at: spot(swing.s, swing.l, 1), db: 78, own: -13.5, under: "hall" },
  { name: "planer", place: "planer", at: spot(planer.s, 1.5, 0.9), db: 77, own: -13.6, under: "hall" },
];
// At work one attends to some sounds, and the rest of the mill steps back a little. The
// sawyer goes by the beat of the engine.
const heed = {
  fire: { boiler: 1.4, exhaust: 1, rest: 0.7 }, engine: { exhaust: 1.7, engine: 1.2, rest: 0.6 }, finish: { engine2: 1.2, exhaust2: 1.5, rest: 0.65 },
  logs: { slip: 1.5, carriage: 1, rest: 0.75 }, saw: { exhaust: 1.7, saw: 0.75, carriage: 1, engine: 1, rest: 0.65 },
  edger: { edger: 1.2, exhaust: 0.9, rest: 0.7 }, trim: { swing: 1.2, planer: 1, rest: 0.7 },
};

// Where a hand at each station hears what the hand does.
const reach = { fire: "boiler", engine: "engine", finish: "engine2", logs: "slip", saw: "carriage", edger: "edger", trim: "swing" };

// The loudness of a source d metres away, less what ground and distance take, as the
// bed has it. Near by it is eased more than the bed is: many machines sound at once.
export function heard(db, d) {
  const far = db - 20 * log10(max(1, d / 2)) - clamp(log2(max(1, d) / 32), 0, 4);
  return far <= 56 ? far : 56 + 5.5 * (1 - exp((56 - far) / 5.5));
}
export const gainAt = ({ db, own }, d) => 10 ** ((heard(db, d) - 90 - own) / 20);

// What the mill does now, in the words of the voice.
export function listen(mill, state = still(), held = false, cutting = false) {
  const { boiler: b, main: m, small: n, saws, carriage: car, ctl, wrecked } = mill, lifts = b.lifts || 550;
  const p = b.pressure / lifts, line = mill.line.turns, live = clamp(line / 1.5), broke = (where, what) => (wrecked?.where === where && wrecked.what === what ? 1 : 0);
  Object.assign(state, {
    theta: m.theta, turns: m.turns, beat: clamp(m.beat), chest: clamp(m.chest / lifts), cutoff: m.cutoff ?? 0.6,
    cocks: ctl.cocks ? 1 : 0, knock: m.knocking ? clamp(0.4 + (m.trouble ?? 0) / 17) : 0, dry: clamp(m.hot ?? 0), governor: ctl.governor ? 1 : 0,
    theta2: n.theta, turns2: n.turns, beat2: clamp(n.beat), chest2: clamp(n.chest / lifts), cutoff2: n.cutoff ?? 0.6,
    cocks2: ctl.cocks2 ? 1 : 0, knock2: n.knocking ? clamp(0.4 + (n.trouble ?? 0) / 17) : 0,
    shaft: mill.shaft.turns, squeal: clamp(((mill.shaft.slip ?? 0) - 0.04) * 1.6) * clamp(m.turns * 3), line,
    pressure: clamp(p), glow: clamp(b.fire.glow), door: ctl.door ? 1 : 0, draft: ctl.damper ? 1 : 0.2,
    pumpTheta: b.pumpTheta ?? 0, pumpTurns: b.pumping ?? (b.feeding > 0 ? 1 : 0),
    // The valve roars as it lifts, sinks to a hiss before it shuts, and always feathers a little.
    safety: b.popped ? 0.22 + 0.2 * clamp((p - 0.95) / 0.06) : 0.02 * clamp((p - 0.5) / 0.4),
    whistle: b.pressure > 30 ? clamp(b.whistle ?? 0) : 0,
    plug: broke("boiler", "plug") * sqrt(clamp(p)), head: broke("main", "head"), head2: broke("small", "head"),
    saw: saws.turns, upper: saws.upper?.turns ?? 0, wobble: clamp(saws.wobble ?? 0), rate: clamp((saws.rate ?? 0) / 0.9),
    carriage: car.s, carriageSpeed: car.v, turning: car.turning > 0.02 && car.turning < 0.98 ? 0.5 : 0,
    slip: mill.slip.v ?? 0, hauling: mill.slip.hooked ? 1 : 0,
    edging: mill.edgers.busy ? 0.85 * live : 0, swing: mill.swing.turns ?? 0, swinging: cutting ? live : 0,
    planer: mill.planers.turns ?? 0, planing: mill.planers.busy ? 0.85 * live : 0,
  });
  // The lower saw reaches some half a metre up. What stands higher is for the upper one.
  const hard = 0.9 * clamp(saws.cutting ?? 0), deep = saws.depth ?? 0.4;
  state.cut = hard * clamp(0.45 + deep);
  state.cutUpper = state.upper > 1 ? hard * clamp((deep - 0.5) * 4) : 0;
  // While the walk is paused the mill stands and simmers.
  if (held) for (const key of ["turns", "turns2", "beat", "beat2", "shaft", "line", "pumpTurns", "saw", "upper", "cut", "cutUpper", "carriageSpeed", "turning", "slip", "edging", "swing", "swinging", "planer", "planing", "knock", "knock2", "squeal", "whistle"]) state[key] = 0;
  return state;
}

// The blows that belong to an event of the mill, as [name, level, wait, place].
export function strikesFor(type, detail) {
  switch (type) {
    case "stoke": return [["slabs", 1, 0]];
    case "noFuel": return [["latch", 0.5, 0]];
    case "shut": return [["door", 0.8, 0]];
    case "belt": return [["shift", 1, 0]];
    case "hook": case "arrive": case "land": case "turn": case "set": case "bite": case "loose": case "bump": case "edge": case "pull": case "plane":
      return [[type, type === "bump" && detail > 0 ? clamp(detail, 0.2, 1) : 1, 0]];
    case "load": return [["roll", 1, 0]];
    case "dogs": return [[detail ? "dogs" : "undog", 1, 0]];
    case "through": return [[detail?.kind === "slab" ? "slab" : "drop", 1, 0.1]];
    case "stall": return [["ping", 0.6, 0.1]];
    case "slab": return [["slab", 0.45, 0.6]];
    case "edged": return [["drop2", 1, 0]];
    case "trimmed": return [["end", 1, 0.1], ["run", 0.6, 0.3]];
    case "piled": return [["pile", 1, 0]];
    case "wreck":
      return detail?.what === "teeth" ? [["teeth", 1, 0]] : detail?.what === "plug" ? [["door", 1, 0]]
        : [["crash", detail?.where === "small" ? 0.7 : 1, 0, detail?.where === "small" ? "engine2" : undefined]];
    default: return [];
  }
}

// The boards of floor and roof throw back a short dense answer from both sides.
function room(ctx) {
  const node = ctx.createConvolver(), long = 0.34, ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * long), ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const data = ir.getChannelData(c);
    let seed = 311 + c * 77, soft = 0, sum = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate;
      if (t < 0.007) continue;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      soft = 0.6 * soft + 0.4 * (seed / 2147483648 - 1);
      data[i] = soft * exp(-15 * t) * min(1, (long - t) * 20);
    }
    for (const [ms, v] of [[11, 1], [17, -0.8], [24, 0.7], [36, 0.55]]) data[Math.round(((ms + c * v * 3) * ctx.sampleRate) / 1000)] += v;
    for (const x of data) sum += x * x;
    for (let i = 0; i < data.length; i++) data[i] *= 0.32 / sqrt(sum);
  }
  node.normalize = false;
  node.buffer = ir;
  return node;
}

const at = new Vector3(), ear = new Vector3(), inverse = new Quaternion(), into = new Matrix4();

class Voice {
  constructor({ ctx, mix }) {
    this.ctx = ctx;
    this.node = new AudioWorkletNode(ctx, "mill-voice", { numberOfInputs: 0, numberOfOutputs: outputs.length, outputChannelCount: outputs.map(() => 1) });
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(mix);
    this.fade = dial(this.out.gain);
    this.room = room(ctx);
    this.wet = ctx.createGain();
    this.wet.gain.value = 0;
    this.damp = dial(this.wet.gain);
    this.wet.connect(this.room).connect(this.out);
    this.chains = outlets.map((outlet) => {
      const air = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createPanner();
      air.type = "lowpass";
      air.Q.value = -3;
      pan.panningModel = "HRTF";
      pan.rolloffFactor = 0;
      air.connect(gain).connect(pan);
      if (outlet.under === "hall") gain.connect(this.wet);
      return { outlet, head: air, tail: pan, on: false, lean: 1, air: dial(air.frequency), gain: dial(gain.gain), x: dial(pan.positionX), y: dial(pan.positionY), z: dial(pan.positionZ) };
    });
    this.state = still();
    this.wait = this.away = this.share = 0;
  }
  place(mill, places, matrixWorld, camera, dt, station) {
    const { ctx } = this, now = ctx.currentTime, { inside } = this, lean = heed[station] ?? {}, turn = 1 - exp(-dt * 3);
    for (const chain of this.chains) {
      const { outlet, air, gain, x, y, z } = chain;
      at.copy(places?.[outlet.place]?.isVector3 ? places[outlet.place] : outlet.at);
      if (outlet.name === "carriage") at.x = mill.carriage.s;
      at.applyMatrix4(matrixWorld).sub(camera.position);
      const far = at.length(), hum = 3490 / sqrt(max(0.001, far / 1000));
      // Boards and shingles stand between the hall and all that is outside it.
      const behind = outlet.under === "hall" ? 0.55 * (1 - inside) : outlet.under === "sky" ? inside : 0.5 * inside;
      chain.lean += ((outlet.name === "whistle" ? 1 : lean[outlet.name] ?? lean.rest ?? 1) - chain.lean) * turn;
      const level = gainAt(outlet, far) * (1 - (outlet.under === "sky" ? 0.15 : 0.35) * behind) * chain.lean;
      air(min(ctx.sampleRate * 0.45, hum, 20000 * (outlet.under === "sky" ? 0.12 : 0.2) ** behind), now, 0.05);
      gain(level, now, 0.04);
      // What cannot be heard from here is taken out of the works.
      const loud = heard(outlet.db, far) > (chain.on ? 26 : 29);
      if (loud !== chain.on) {
        chain.on = loud;
        if (loud) { this.node.connect(chain.head, outputs.indexOf(outlet.name)); chain.tail.connect(this.out); }
        else { this.node.disconnect(chain.head, outputs.indexOf(outlet.name)); chain.tail.disconnect(); }
      }
      // A sound right at the ear has no direction. Draw it gently to the front.
      const close = clamp(1 - far / 0.8);
      at.applyQuaternion(inverse);
      at.z -= 0.8 * close;
      at.normalize();
      const ease = 0.03 + 0.12 * close;
      x(at.x, now, ease);
      y(at.y, now, ease);
      z(at.z, now, ease);
    }
    this.damp(inside, now, 0.1);
    this.fade(sin((this.share * PI) / 2), now, 0.06);
  }
  tell(mill, dt, held) {
    const { clock } = mill;
    // The swing saw bites on its way out, and comes back free.
    const { out } = mill.swing;
    if (this.pulled && out < (this.out0 ?? 0) - 0.002) this.pulled = false;
    this.out0 = out;
    this.wait -= dt;
    if (this.wait > 1e-3) return;
    this.wait = max(0, this.wait) + RATE;
    const { sent } = this, state = listen(mill, this.state, held, this.pulled && out > 0.15);
    if (sent) {
      let same = true;
      for (const key in state) if (abs(state[key] - sent[key]) > 0.003) { same = false; break; }
      if (same) return;
    }
    this.sent = Object.assign(sent ?? {}, state);
    this.node.port.postMessage({ set: state });
  }
  strike(...blow) { this.node.port.postMessage({ strike: [blow] }); }
  end() {
    const { ctx, out, node, chains } = this;
    out.gain.cancelScheduledValues(ctx.currentTime);
    out.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => {
      node.port.postMessage({ end: true });
      node.disconnect();
      for (const { tail } of chains) tail.disconnect();
      this.wet.disconnect();
      this.room.disconnect();
      out.disconnect();
    }, 1200);
  }
}

// How the mill runs, for the bed that is heard from afar.
export function bedState(mill) {
  const { main: m, small: n, saws, wrecked } = mill;
  return { main: max(0, m.turns * 60) / main.rpm, small: max(0, n.turns * 60) / small.rpm, sawing: saws.turns > 4.5 && !wrecked };
}

// getField gives { ctx, mix, camera, mill }, or null while nothing can be heard.
export function millSounds(getField) {
  const modules = new WeakMap();
  let voice = null, heardAt = 0, idle = 0, clock;
  // The worklet is fetched when one comes within hearing of the mill.
  function ready(ctx) {
    if (!modules.has(ctx)) {
      modules.set(ctx, false);
      const fail = (error) => console.warn("Mill sounds unavailable", error);
      if (!ctx.audioWorklet || typeof AudioWorkletNode === "undefined") fail("No AudioWorklet");
      else ctx.audioWorklet.addModule("mill-voice.js").then(() => modules.set(ctx, true), fail);
    }
    return modules.get(ctx);
  }
  function release() {
    voice?.end();
    voice = null;
  }
  function start(field) {
    try {
      voice = new Voice(field);
      voice.node.onprocessorerror = () => {
        console.warn("The voice of the mill failed");
        modules.set(field.ctx, false);
        release();
      };
    } catch (error) {
      console.warn("Mill sounds unavailable", error);
      modules.set(field.ctx, false);
      voice = null;
    }
  }
  return {
    // places are Vector3 in the axes of the model, matrixWorld is its place in the town.
    // at is the station where the visitor works, and far Infinity when they are out of
    // the town altogether. Without a mill the evening has its bed back.
    update(mill, places, matrixWorld, _, time, where) {
      const field = getField();
      if (!field) return;
      const { ctx, camera } = field, { at: station = null, far: away } = typeof where === "string" ? { at: where } : where ?? {};
      // The page may stand still. The ear goes by the clock of the sound.
      const dt = clamp(ctx.currentTime - heardAt, 0, 0.25);
      heardAt = ctx.currentTime;
      if (!mill) {
        release();
        field.mill(0);
        return;
      }
      ear.copy(camera.position).applyMatrix4(into.copy(matrixWorld).invert());
      const off = (x, a, b) => max(a - x, 0, x - b), [s0, s1, z0, z1, l0, l1] = hall;
      const beside = [off(ear.x, s0, s1), off(ear.y, z0, z1), off(-ear.z, l0, l1)], far = away === Infinity ? away : Math.hypot(...beside);
      // The clock of the mill stands still while the walk is paused or nobody is about.
      idle = mill.clock === clock ? idle + dt : 0;
      clock = mill.clock;
      const held = idle > 0.25;
      const near = station || far < GONE * (voice ? 1.12 : 1.05);
      if (!voice && near && ready(ctx)) start(field);
      // Then the voice has nothing to follow, and unless one is at work there the bed plays on.
      const aim = voice && (station || !held) ? station ? 1 : clamp((GONE - far) / (GONE - FULL)) : 0;
      if (voice) {
        voice.away = near ? 0 : voice.away + dt;
        if (voice.away > PATIENCE) release();
      }
      if (voice) {
        const ease = 1 - exp(-dt * 6), inside = clamp(1 - far / 2.5);
        voice.share += (aim - voice.share) * ease;
        if (abs(aim - voice.share) < 0.002) voice.share = aim;
        voice.inside = voice.inside === undefined ? inside : voice.inside + (inside - voice.inside) * ease;
        inverse.copy(camera.quaternion).invert();
        voice.place(mill, places, matrixWorld, camera, dt, station);
        voice.tell(mill, dt, held);
      }
      field.mill(voice?.share ?? 0, bedState(mill));
    },
    // A single blow by its name (strokes in millVoice.js), at a station or an output if not at its own place.
    strike(name, level = 1, wait = 0, place) { voice?.strike(name, level, wait, reach[place] ?? place); },
    // An event from Mill.take().
    hear(type, detail) {
      if (!voice) return;
      if (type === "pull") voice.pulled = true;
      for (const blow of strikesFor(type, detail)) voice.strike(...blow);
    },
  };
}
