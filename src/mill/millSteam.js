import * as T from "three";
import { clamp } from "../maths.js";
import { DECK, FLOOR } from "./millPlan.js";
// What the mill gives off: the beats of both engines over the roof, the wet steam at
// the cylinder cocks, the safety valve, the whistle, and what gets away in a wreck.
const { PI, floor, min, sqrt, exp, random, abs } = Math;
const either = () => random() * 2 - 1;

export function millSteam() {
  const point = new T.Vector3(), m = { main: null, small: null, cock: 0, cock2: 0, valve: 0, whistle: 0, blast: 0, spent: 0, what: null };
  // Everything here blows straight up or sidewise in the frame of the mill.
  return (mill, { places, group }, { puff, mixed, due }, dt) => {
    const e = group.matrixWorld.elements, ground = FLOOR - 25;
    const set = (place) => point.copy(place).applyMatrix4(group.matrixWorld);
    const across = (s, l) => [e[0] * s - e[8] * l, e[2] * s - e[10] * l];
    mixed(0, false);
    for (const [name, place, size] of [["main", places.exhaust, 1.25], ["small", places.exhaust2, 0.7]]) {
      const engine = mill[name], half = floor(engine.theta / PI - 0.06), beats = m[name] === null ? 0 : min(4, abs(half - m[name]));
      m[name] = half;
      if (!place || engine.beat < 0.02) continue;
      set(place);
      for (let b = 0; b < beats; b++) {
        const hit = clamp(engine.beat * (0.88 + 0.24 * random()));
        for (let j = 0; j < 4; j++) {
          const speed = (2.6 + 6.5 * sqrt(hit)) * (1 - 0.2 * j) * (0.82 + 0.36 * random());
          puff(point.x, point.y + 0.1, point.z, either() * 0.3, speed, either() * 0.3, 0.16 * size, (0.8 + 1.2 * hit) * size, 2.6 + 2.6 * hit, 0.42 + 0.4 * hit, 0.7, 1.7, ground, random() * dt);
        }
      }
    }
    // The cocks blow by turns from the end that has the steam, down along the floor.
    for (const [key, engine, list, open] of [["cock", mill.main, places.cocks, mill.ctl.cocks], ["cock2", mill.small, places.cocks2, mill.ctl.cocks2]]) {
      if (!open || !list || engine.chest < 12) continue;
      const force = clamp(engine.chest / 420);
      for (let n = due(m, key, 12 + 12 * force, dt); n > 0; n--) {
        const end = Math.sin(engine.theta) > 0 !== random() < 0.07 ? 1 : 0;
        set(list[end] ?? list[0]);
        const speed = (1.2 + 3 * force) * (0.7 + 0.5 * random()), [x, z] = across(either() * speed * 0.7, speed * (0.4 + 0.4 * random()));
        puff(point.x, point.y, point.z, x, -0.2 * speed, z, 0.07, 0.4 + 0.4 * force, 1.1 + 0.8 * force, 0.36 + 0.36 * force, 0.4, 2.6, FLOOR - 0.1, random() * dt);
      }
    }
    if (mill.boiler.popped && places.safety) {
      set(places.safety);
      for (let n = due(m, "valve", 28, dt); n > 0; n--)
        puff(point.x, point.y, point.z, either() * 0.5, 8 + 3 * random(), either() * 0.5, 0.12, 0.95, 2.2, 0.9, 0.9, 2.2, ground, random() * dt);
    }
    if (mill.boiler.whistle > 0.05 && places.whistle) {
      set(places.whistle);
      const force = mill.boiler.whistle * sqrt(clamp(mill.boiler.pressure / 550));
      for (let n = due(m, "whistle", 22, dt); n > 0; n--)
        puff(point.x, point.y, point.z, either() * 1.2, 2.5 + 5 * force, either() * 1.2, 0.1, 0.4 + 0.5 * force, 1.5, 0.95 * clamp(force * 1.6), 0.7, 3, ground, random() * dt);
    }
    const what = mill.wrecked?.what ?? null;
    if (what !== m.what) {
      m.what = what;
      m.spent = 0;
    }
    if (what !== "plug" && what !== "head") return;
    m.spent += dt;
    const force = what === "plug" ? clamp(mill.boiler.pressure / 550) : exp(-m.spent * 0.7), place = what === "plug" ? places.firedoor : mill.wrecked.where === "small" ? places.cylinder2 : places.cylinder;
    if (force < 0.03 || !place) return;
    set(place);
    for (let n = due(m, "blast", 34 * sqrt(force), dt) + (m.spent - dt < 0.05 ? 30 : 0); n > 0; n--) {
      mixed(what === "plug" ? 0.12 + 0.3 * random() : 0, false);
      const [x, z] = across((what === "plug" ? 1 + 6 * random() : 6 * either()) * force, 3 * either() * force);
      puff(point.x, point.y, point.z, x, (0.5 + 3 * random()) * force, z, 0.2, 0.6 + 1.2 * random(), 3 + 3 * force * random(), 0.6, 0.4 + 0.6 * random(), 1.9, FLOOR + (what === "plug" ? DECK : 0) - 0.1, random() * dt);
    }
  };
}
