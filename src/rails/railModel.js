import * as T from "three";
import { blades, deck, kerb, lever, onTrack, stand, target } from "../engines/yardModel.js";
// What moves on the tracks of a network and is no train: the turntables, and the switches with their
// stands. The rails lie in the ground already. Each is drawn when somebody first comes near it.
const { abs, cos, hypot, min, PI, sin } = Math;
const HALF = { narrow: 0.457, standard: 0.7175 }, OUT = { narrow: 2, standard: 2.35 }; // metres from the line to a rail, and to the foot of a stand
const SEEN = 170, TABLE = 420; // metres from which they are drawn
const SPOTS = [0, -1.2, 1.2, -2.4, 2.4]; // metres along the track that a stand may give way

export function railModel(network, material) {
  const group = new T.Group();
  group.name = "Switches and tables";
  const put = (parent, shape, name) => { const mesh = shape.mesh(material, name); parent.add(mesh); return mesh; };
  // The side of the main from which the branch does not leave, unless another track is there.
  function place(sw) {
    const { track, at, way, branch, end } = sw, main = network.tracks[track], side = network.tracks[branch], u = main.heading(at, 1), [x, y] = main.at(at);
    const [p, q] = side.at(end ? side.length - 14 : 14), turn = (q - y) * cos(u) - (p - x) * sin(u) > 0 ? -1 : 1, out = OUT[main.gauge];
    const free = (hand, d) => {
      const a = x + d * cos(u) - hand * out * sin(u), b = y + d * sin(u) + hand * out * cos(u);
      return network.tracks.reduce((least, line) => {
        for (let i = 1; i < line.points.length; i++) {
          const [c, e] = line.points[i - 1], [f, g] = line.points[i], l = (f - c) ** 2 + (g - e) ** 2 || 1, k = Math.max(0, min(1, ((a - c) * (f - c) + (b - e) * (g - e)) / l));
          least = min(least, hypot(c + k * (f - c) - a, e + k * (g - e) - b));
        }
        return least;
      }, Infinity);
    };
    let best = null;
    for (const hand of [turn, -turn]) for (const d of SPOTS) {
      const room = min(free(hand, d), 1.9) - 0.02 * abs(d) - (hand === turn ? 0 : 0.05);
      if (!best || room > best.room + 1e-6) best = { room, hand, d };
    }
    return { ...best, out, at: [x + best.d * cos(u) - best.hand * out * sin(u), y + best.d * sin(u) + best.hand * out * cos(u)] };
  }
  const stands = network.switches.map((sw) => ({ sw, spot: null, now: sw.set, made: null, xy: network.tracks[sw.track].at(sw.at).slice(0, 2) }));
  const tables = network.tables.map((table) => ({ table, made: null, xy: table.at }));
  function erect(s) {
    const { sw } = s, main = network.tracks[sw.track], half = HALF[main.gauge], { hand, out, d } = (s.spot ??= place(sw));
    const at = onTrack(main, sw.at, "Switch"), foot = new T.Group();
    foot.position.x = d;
    at.add(foot);
    put(foot, stand(hand, out), "Stand");
    const arm = put(foot, lever(), "Lever"), sign = put(foot, target(), "Target"), points = put(at, blades(sw.way, hand, half, out), "Points");
    arm.position.set(0, 0.02, -hand * out);
    sign.position.set(0, 0, -hand * (out + 0.16));
    group.add(at);
    return { at, arm, sign, points, hand };
  }
  function build({ table }) {
    const at = new T.Group(), [x, y] = table.at;
    at.position.set(x, table.level, -y);
    if (!table.drawn) put(at, kerb(table.radius), "Kerb");
    group.add(at);
    return { at, mesh: put(at, deck(table.radius, HALF[table.gauge] ?? HALF.standard), "Table") };
  }
  let around = [];
  return {
    group,
    // Draws what is near, one thing at a time. Returns true if something is new.
    detail(x, y, zoom) {
      let made = false;
      around = [];
      for (const [list, far, make] of [[tables, TABLE, build], [stands, SEEN, erect]]) for (const s of list) {
        const on = hypot(s.xy[0] - x, s.xy[1] - y) < far * zoom;
        if (on && !s.made && !made) { s.made = make(s); s.fresh = made = true; }
        if (s.made && s.made.at.visible !== on) { s.made.at.visible = on; made = true; }
        if (on && s.made) around.push(s);
      }
      return made;
    },
    // Returns true while a lever or a target is still on its way.
    show(dt) {
      let moving = false;
      for (const s of around) {
        if (s.table) { s.made.mesh.rotation.y = s.table.angle; continue; }
        const gap = s.sw.set - s.now, { arm, sign, points, hand } = s.made;
        if (gap) s.now = abs(gap) < 0.01 ? s.sw.set : s.now + gap * min(1, dt * 6);
        else if (!s.fresh) continue;
        s.fresh = false;
        moving = true;
        arm.rotation.z = (0.5 - s.now) * 1.7;
        sign.rotation.y = (1 - s.now) * (PI / 2);
        points.position.z = hand * (s.now - 0.5) * 0.07;
      }
      return moving;
    },
    // The switch whose stand is within reach of someone on foot, and the table at whose edge one stands, each with how far.
    within(x, y, reach) {
      let best = null;
      for (const s of stands) {
        if (hypot(s.xy[0] - x, s.xy[1] - y) > reach + 6) continue;
        const { at: [a, b] } = (s.spot ??= place(s.sw)), far = hypot(a - x, b - y);
        if (far < reach && far < (best?.far ?? Infinity)) best = { sw: s.sw, far, at: [a, b] };
      }
      return best;
    },
    beside(x, y, reach) {
      for (const { table } of tables) { const far = hypot(table.at[0] - x, table.at[1] - y); if (far < table.radius + reach) return { table, far }; }
      return null;
    },
    dispose() {
      group.removeFromParent();
      group.traverse((o) => o.geometry?.dispose());
    },
  };
}
