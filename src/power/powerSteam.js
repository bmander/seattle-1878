import * as T from "three";
import { clamp } from "../maths.js";
import { boiler, boilers, house } from "./powerPlan.js";
// What the power house gives off: smoke from both iron chimneys, the breath of the engines
// at the exhaust pipe over the roof, the safety valves, the wet steam at the cylinder cocks,
// and what gets away in a wreck. The way of mill/millSteam.js.
//
// The puffs know the ground but no ceiling. So whatever is let go indoors gets a life and a
// lift that end it under the floor or the roof above.
const { PI, floor, max, min, sqrt, exp, random, abs, sin } = Math;
const either = () => random() * 2 - 1;
const FULLSTEAM = 690; // kPa, a hundred pounds
const LOW = 3.1, HIGH = house.eave + 0.4; // the undersides of the car floor and of the roof
const sure = (x) => (Number.isFinite(+x) ? +x : 0);

// How a puff of the engines' steam.js climbs: the push dies away, then only the lift is left.
export const climb = (speed, slow, lift, life) => (max(0, speed - lift) / slow) + lift * life;
// The most lift and speed that keep a puff of this size under the ceiling. head is the room
// between its start and the ceiling, wide how far it swells.
export function under(head, speed, slow, lift, life, wide) {
  const free = max(0.05, head - 0.55 * wide), high = climb(speed, slow, lift, life * 1.2);
  const k = min(1, free / max(0.05, high));
  return [speed * k, lift * k];
}

export function powerSteam() {
  const point = new T.Vector3(), m = { north: null, south: null, cockN: 0, cockS: 0, valve: 0, blow: 0, stack1: 0, stack2: 0, pump: 0, arc: 0, blast: 0, spent: 0, what: null, soot: [0, 0], shovel: [0, 0, 0, 0, 0] };
  return (power, { places, group }, { puff, mixed, due }, dt) => {
    if (!power || !places || !(dt > 0)) return;
    const e = group.matrixWorld.elements, base = e[13], ground = base - 3;
    const set = (place) => point.copy(place).applyMatrix4(group.matrixWorld);
    // From along the house and north of it to the axes of the scene.
    const across = (s, l) => [e[0] * s - e[8] * l, e[2] * s - e[10] * l];
    // A puff that has to stay below z, in metres over the engine room.
    const indoors = (z, u, v, w, r, wide, life, opacity, lift, slow, floorAt = 0) => {
      const [speed, rise] = under(base + z - point.y, v, slow, lift, life, wide);
      puff(point.x, point.y, point.z, u, v > 0 ? speed : v, w, r, wide, life, opacity, rise, slow, base + floorAt - 0.05, random() * dt);
    };
    const { ctl, engines, boilers: kettles } = power;

    // --- The chimneys. Four boilers have the tall one, the first has its own. Fresh coal
    // makes black smoke for a while, and a clear fire hardly any.
    [["stack1", places.stack1, kettles.slice(1), 1], ["stack2", places.stack2, kettles.slice(0, 1), 0.62]].forEach(([key, place, list, size], k) => {
      if (!place) return;
      let draw = 0, fire = 0, green = 0;
      for (const b of list) {
        const share = 1 / list.length, open = ctl["damper" + b.n] ? 1 : 0.2;
        draw += share * clamp(sure(b.stack)) * (0.4 + 0.6 * open);
        fire += share * clamp(sure(b.fire)) * open;
        green += share * clamp(sure(b.green) * 3.5);
        if (sure(b.shovel) > m.shovel[b.n - 1]) m.soot[k] = min(1, m.soot[k] + 0.55 * share + 0.12);
        m.shovel[b.n - 1] = sure(b.shovel);
      }
      m.soot[k] *= exp(-dt / 9);
      const thick = clamp(0.16 + 0.75 * max(m.soot[k], green)), strong = clamp(max(draw, 0.6 * fire));
      if (strong < 0.03) return;
      set(place);
      for (let n = due(m, key, (2 + 4 * strong + 4 * thick) * (0.6 + 0.4 * size), dt); n > 0; n--) {
        mixed(clamp(0.72 + 0.28 * thick), true, 1.5 - 0.55 * thick);
        const speed = (1.1 + 2.2 * strong) * (0.8 + 0.4 * random());
        puff(point.x + either() * 0.3 * size, point.y + 0.1, point.z + either() * 0.3 * size, either() * 0.2, speed, either() * 0.2, 0.55 * size, (1.1 + 1.3 * thick) * size, 5 + 3 * random(), 0.12 + 0.44 * thick * (0.5 + 0.5 * strong), 0.7 + 0.4 * strong, 1.3, ground, random() * dt);
      }
    });

    // --- The exhaust over the roof. The heater keeps the greater part of the steam of a
    // light load, as warm water.
    mixed(0, false);
    for (const side of ["north", "south"]) {
      const engine = engines[side], half = floor(sure(engine.theta) / PI - 0.05), beats = m[side] === null ? 0 : min(4, abs(half - m[side])), beat = clamp(1.8 * sure(engine.beat));
      m[side] = half;
      if (!places.exhaust || beat < 0.02 || !beats) continue;
      const left = ctl.heater ? 0.62 : 1;
      set(places.exhaust);
      for (let b = 0; b < beats; b++) {
        const hit = beat * left * (0.88 + 0.24 * random());
        for (let j = 0; j < 3; j++) {
          const speed = (1.8 + 4.2 * sqrt(hit)) * (1 - 0.22 * j) * (0.82 + 0.36 * random());
          puff(point.x, point.y + 0.1, point.z, either() * 0.3, speed, either() * 0.3, 0.17, 0.7 + 1.1 * hit, 2.2 + 2.4 * hit, (0.34 + 0.42 * hit) * (0.55 + 0.45 * left), 0.7, 1.7, ground, random() * dt);
        }
      }
    }

    // --- The cocks blow from the end that has the steam, along the floor.
    for (const [key, side, list] of [["cockN", "north", places.cocksN], ["cockS", "south", places.cocksS]]) {
      const engine = engines[side], way = side === "north" ? -1 : 1;
      if (!ctl["cocks" + key.at(-1)] || !list?.length || !(engine.chest > 12)) continue;
      const force = clamp(engine.chest / 520);
      mixed(0, false);
      for (let n = due(m, key, 11 + 12 * force, dt); n > 0; n--) {
        const end = sin(engine.theta) > 0 !== random() < 0.07 ? 1 : 0;
        set(list[end] ?? list[0]);
        const speed = (1.2 + 2.6 * force) * (0.7 + 0.5 * random()), [x, z] = across(either() * speed * 0.6, way * speed * (0.5 + 0.4 * random()));
        indoors(LOW, x, -0.15 * speed, z, 0.07, 0.35 + 0.35 * force, 1 + 0.6 * force, 0.32 + 0.34 * force, 0.35, 2.6);
      }
    }

    // --- Safety valves. They blow over the roof if their pipes go there, else under it.
    for (const b of kettles) {
      const place = places["safety" + b.n];
      if (!b.popped || !place) continue;
      const out = place.y > HIGH;
      set(place);
      mixed(0, false);
      for (let n = due(m, "valve", out ? 24 : 18, dt); n > 0; n--) {
        if (out) puff(point.x, point.y, point.z, either() * 0.5, 7.5 + 3 * random(), either() * 0.5, 0.12, 0.95, 2.2, 0.85, 0.9, 2.2, ground, random() * dt);
        else indoors(HIGH, either() * 0.8, 6 + 2 * random(), either() * 0.8, 0.1, 0.9, 1.5, 0.75, 0.8, 2.6);
      }
    }
    // --- The blow-off, into the gutter outside.
    const blow = max(0, ...kettles.map((b) => clamp(sure(b.blowing)) * sqrt(clamp(sure(b.pressure) / FULLSTEAM))));
    if (blow > 0.03 && places.blowoff) {
      const south = -places.blowoff.z < 0 ? -1 : 1;
      set(places.blowoff);
      mixed(0, false);
      for (let n = due(m, "blow", 26 * sqrt(blow), dt); n > 0; n--) {
        const [x, z] = across(either() * 1.4 * blow, south * (2 + 4 * random()) * blow);
        puff(point.x, point.y, point.z, x, (0.3 + 1.2 * random()) * blow, z, 0.14, 0.8 + 0.8 * blow, 2.4 + 1.4 * random(), 0.8 * clamp(blow * 1.5), 0.8, 1.9, point.y - 0.6, random() * dt);
      }
    }
    // --- A wisp at the glands of each pump that runs.
    for (const p of power.pumps) {
      const place = places["pump" + p.n], rate = sure(p.rate);
      if (rate < 0.05 || !place) continue;
      set(place);
      mixed(0, false);
      for (let n = due(m, "pump", 1.6 * min(2, rate * 1.6), dt); n > 0; n--) indoors(LOW, either() * 0.3, 0.6, either() * 0.3, 0.05, 0.28, 1.1, 0.2, 0.5, 2.4);
    }
    // --- The smoke of an arc.
    [0, 1].forEach((k) => {
      const arc = clamp(sure(power.board.feeders[k]?.arc)), place = places["breaker" + (k + 1)];
      if (arc < 0.15 || !place) return;
      set(place);
      for (let n = due(m, "arc", 26 * arc, dt); n > 0; n--) {
        mixed(0.55 + 0.35 * random(), true, 2.2);
        indoors(LOW, either() * 0.35, 1.1, either() * 0.35, 0.06, 0.4, 1.3, 0.34, 0.45, 2.2);
      }
    });

    // --- What breaks.
    const what = power.wrecked?.what ?? null, { where } = power.wrecked ?? {};
    if (what !== m.what) { m.what = what; m.spent = 0; m.blast = 0; }
    if (!what) return;
    m.spent += dt;
    const fresh = m.spent - dt < 0.02, side = where === "south" ? "S" : "N", way = side === "N" ? -1 : 1;
    if (what === "wheel" && places["wheel" + side] && (fresh || m.spent < 5)) {
      // Dust of brick and of plank, that hangs about where the wheel was.
      for (let n = due(m, "blast", 22 * exp(-m.spent * 0.7), dt) + (fresh ? 34 : 0); n > 0; n--) {
        set(places["wheel" + side]);
        mixed(0.35 + 0.35 * random(), false, 1.7);
        const [x, z] = across(5 * either(), way * (0.5 + 2.5 * random()));
        indoors(LOW, x, 2.6 * random(), z, 0.35, 0.8 + 0.5 * random(), 2.4 + 1.8 * random(), 0.42, 0.15, 1.7);
      }
    } else if (what === "head" && places["cylinder" + side]) {
      const force = exp(-m.spent * 0.45) * (0.35 + 0.65 * clamp(sure(engines[where]?.chest) / FULLSTEAM));
      if (force < 0.03) return;
      for (let n = due(m, "blast", 30 * sqrt(force), dt) + (fresh ? 30 : 0); n > 0; n--) {
        set(places["cylinder" + side]);
        mixed(0, false);
        const [x, z] = across((1 + 6 * random()) * force, 2.5 * either() * force); // the head flew east
        indoors(LOW, x, 2.4 * random() * force, z, 0.2, 0.6 + 0.7 * random(), 1.8 + 1.4 * force * random(), 0.62, 0.35, 1.9);
      }
    } else if (what === "crown") {
      const n0 = clamp(floor(sure(where)) || 3, 1, 5), force = sqrt(clamp(sure(kettles[n0 - 1].pressure) / FULLSTEAM));
      if (force < 0.05) return;
      const door = places["door" + n0] ?? point.set(boiler.front, boiler.door.z, -boilers[n0 - 1].l).clone();
      for (let n = due(m, "blast", 34 * force, dt) + (fresh ? 40 : 0); n > 0; n--) {
        set(door);
        // Steam, and with it the ashes and the fire off the grate.
        const ashes = random() < 0.35;
        mixed(ashes ? 0.5 + 0.4 * random() : 0.06, ashes, ashes ? 2 : 1);
        const [x, z] = across((1 + 4.5 * random()) * force, 2.2 * either() * force);
        indoors(HIGH, x, (0.5 + 4 * random()) * force, z, 0.25, 0.8 + 1.1 * random(), 2.4 + 2.2 * force * random(), 0.66, 0.4 + 0.5 * random(), 1.9);
      }
    } else if (what === "armature" && places["dynamo" + where]) {
      const force = exp(-m.spent / 12);
      if (force < 0.05) return;
      for (let n = due(m, "blast", 13 * force, dt) + (fresh ? 12 : 0); n > 0; n--) {
        set(places["dynamo" + where]);
        mixed(0.92 + 0.08 * random(), true, 1.1);
        indoors(LOW, either() * 0.5, 1.4 * random() + 0.4, either() * 0.5, 0.14, 0.7, 2.4, 0.3 + 0.35 * force, 0.5, 1.9);
      }
    } else if (what === "shaft" && places.coupling && m.spent < 14) {
      const force = exp(-m.spent / 5);
      for (let n = due(m, "blast", 9 * force, dt) + (fresh ? 8 : 0); n > 0; n--) {
        set(places.coupling);
        mixed(0.7 + 0.2 * random(), true, 1.9);
        indoors(LOW, either() * 0.4, 0.8, either() * 0.4, 0.08, 0.5, 1.9, 0.34, 0.45, 2);
      }
    }
  };
}
