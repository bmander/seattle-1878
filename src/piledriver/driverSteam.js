import * as T from "three";
import { clamp } from "../maths.js";
// What the pile driver gives off: the beats of the engine through the stack, coal smoke, the
// safety valve, the whistle, and what gets away in a wreck.
const { abs, exp, floor, max, min, PI, random, sqrt } = Math;
const either = () => random() * 2 - 1;

export function driverSteam() {
  const point = new T.Vector3(), m = { beat: null, lazy: 0, cocks: [0, 0, 0, 0], valve: 0, whistle: 0, blast: 0, spent: 0, what: null };
  return (d, model, { puff, mixed, due }, dt) => {
    const { engine, boiler } = d, { fire } = boiler, p = clamp(boiler.pressure / 620), low = d.water;
    const up = (x, z, speed, r, wide, seconds, dense, lift, slow) => puff(point.x, point.y + 0.1, point.z, x, speed, z, r, wide, seconds, dense, lift, slow, low, random() * dt);
    model.spot("stack", point);
    const green = clamp(fire.green * 3), quarter = floor(engine.theta / (PI / 2)), beats = m.beat === null ? 0 : min(5, abs(quarter - m.beat));
    m.beat = quarter;
    for (let b = 0; b < beats && engine.beat > 0.03; b++) {
      const hit = clamp(engine.beat * (0.85 + 0.3 * random()));
      for (let j = 0; j < 2; j++) {
        mixed(clamp(0.25 + 0.5 * green + 0.2 * either()), false);
        up(either() * 0.3, either() * 0.3, (2.4 + 5 * sqrt(hit)) * (1 - 0.25 * j), 0.15, 0.7 + 0.9 * hit, 2.4 + 2.4 * hit, 0.3 + 0.38 * hit, 0.75, 1.7);
      }
    }
    // Between the beats the fire only smokes.
    for (let n = due(m, "lazy", (fire.lit ? clamp(fire.fuel * 2 + fire.wood) : 0) * (1.6 + 2.5 * max(green, 0.8 * fire.wood)) * (d.ctl.damper ? 1 : 0.3) * (engine.turns > 0.5 ? 0.3 : 1), dt); n > 0; n--) {
      mixed(0.95, false);
      up(either() * 0.12, either() * 0.12, 0.9, 0.13, 0.7, 5, 0.2 + 0.34 * green, 0.6, 1.4);
    }
    mixed(0, false);
    // The drain cocks blow to either side, low over the deck.
    if (engine.spit > 0.02) for (let i = 0; i < 4; i++) {
      model.spot("cock" + i, point);
      const side = i < 2 ? -1 : 1, force = engine.spit;
      for (let n = due(m.cocks, i, 9 * force, dt); n > 0; n--) up(either() * 0.5, side * (1.6 + 1.6 * random()) * force, 0.1, 0.04, 0.3 + 0.35 * force, 0.9, 0.55, 0.5, 2.6);
    }
    if (boiler.popped) {
      model.spot("valve", point);
      for (let n = due(m, "valve", 26, dt); n > 0; n--) up(either() * 0.4, either() * 0.4, 8 + 3 * random(), 0.09, 0.8, 2, 0.85, 0.9, 2.2);
    }
    if (boiler.whistle > 0.05) {
      const force = boiler.whistle * sqrt(p);
      model.spot("whistle", point);
      for (let n = due(m, "whistle", 20, dt); n > 0; n--) up(either(), either(), 2.5 + 4 * force, 0.08, 0.3 + 0.4 * force, 1.4, 0.9 * clamp(force * 1.6), 0.7, 3);
    }
    if (d.wrecked !== m.what) { m.what = d.wrecked; m.spent = 0; }
    if (m.what !== "plug" && m.what !== "head") return;
    m.spent += dt;
    const force = p * exp(-m.spent * (m.what === "head" ? 0.7 : 0.03));
    if (force < 0.03) return;
    model.spot(m.what === "head" ? "cock1" : "plug", point);
    for (let n = due(m, "blast", 34 * sqrt(force), dt); n > 0; n--) {
      mixed(0.12 + 0.3 * random(), false);
      up(4 * either() * force, (1 + 4 * random()) * force, (0.5 + 3 * random()) * force, 0.2, 0.6 + 1.2 * random(), 3 + 3 * force * random(), 0.6, 0.4 + 0.6 * random(), 1.9);
    }
  };
}
