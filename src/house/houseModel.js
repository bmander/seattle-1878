import * as T from "three";
import { carMaterial } from "../engines/carModel.js";
import { shop } from "../machinery/workshop.js";
import { footprints, lay } from "../mill/lumberPile.js";
import { wood } from "../mill/wharfPile.js";
// The house of a bill, stick by stick, with its foundation and the lumber that waits beside
// it. s runs from the front to the back, l to the left of whoever comes out of the front
// door, both in metres from the middle of the front. z is the height over the foundation.
const { abs, ceil, floor, max, min, sin, hypot, sign } = Math;
const chance = (a, b = 0) => { const x = sin(a * 91.3 + b * 47.77) * 43758.5453; return x - floor(x); };
const ft = 0.3048, inch = 0.0254;
const BED = 0.28; // the foundation over the highest ground

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = hypot(...a) || 1; return a.map((x) => x / n); };
const mix = (p, ...terms) => p.map((x, i) => terms.reduce((sum, [d, k]) => sum + d[i] * k, x));

// Where the stacks lie beside the house, all across the slope so that each is level.
const beside = [
  ["timbers", -3.2, (q) => q.thick > 2], ["joists", -1, (q) => q.thick === 2 && q.wide > 6], ["studs", 1.2, (q) => q.thick === 2 && q.wide < 6], ["rafters", 3.4, (q) => q.thick === 2],
  ["rough boards", 5.6, (q) => !q.dressed], ["planed boards", 7.8, (q) => q.dressed], ["planed boards", 10, (q) => q.dressed],
];

export function houseModel(viewer, bill, ground) {
  const { data, job } = bill, { house, parts, site } = data, wide = house.wide, back = house.long + house.ell;
  const [x, y] = site.at, ca = Math.cos(site.turn), sa = sin(site.turn), group = new T.Group(), metal = carMaterial();
  const outside = (s, l) => [x + s * ca - l * sa, y + s * sa + l * ca];
  const inside = (X, Y) => [ca * (X - x) + sa * (Y - y), ca * (Y - y) - sa * (X - x)];
  const high = (s, l) => ground(...outside(s, l));
  const half = (wide / 2) * ft, base = max(...[-1, 0, 1].flatMap((i) => [high(0, i * half), high(-0.3, i * half)])) + BED;
  const under = (s, l) => high(s, l) - base;
  group.name = "House";
  group.position.set(x, base, -y);
  group.rotation.y = site.turn;
  group.updateMatrixWorld(true);
  viewer.scene.add(group);
  const add = (b, name) => {
    const mesh = b.mesh(metal, name);
    group.add(mesh);
    mesh.updateMatrixWorld(true);
    return mesh;
  };
  const put = (u, v, z) => [u * ft, (wide / 2 - v) * ft, z * ft];
  const ell = data.sticks.filter((q) => parts[q[0]].name === "ell rafter").reduce(([a, b], q) => [min(a, q[2], q[5]), max(b, q[2], q[5])], [99, -99]).map((v, i) => v + (i ? -1 : 1));

  // --- One piece of wood from a to b, its width along w. ---
  function beam(b, paint, p, q, w, broad, thick) {
    const d = unit(q.map((c, i) => c - p[i])), t = cross(d, w);
    const c = (i, j, k) => mix(i ? q : p, [w, (j - 0.5) * broad], [t, (k - 0.5) * thick]), was = b.along;
    b.along = d;
    b.face(paint, c(0, 0, 0), c(1, 0, 0), c(1, 0, 1), c(0, 0, 1));
    b.face(paint, c(1, 1, 0), c(0, 1, 0), c(0, 1, 1), c(1, 1, 1));
    b.face(paint, c(1, 0, 0), c(1, 1, 0), c(1, 1, 1), c(1, 0, 1));
    b.face(paint, c(0, 1, 0), c(0, 0, 0), c(0, 0, 1), c(0, 1, 1));
    b.face(paint, c(0, 0, 1), c(1, 0, 1), c(1, 1, 1), c(0, 1, 1));
    b.face(paint, c(0, 1, 0), c(1, 1, 0), c(1, 0, 0), c(0, 0, 0));
    b.along = was;
  }
  function stick(b, [part, u0, v0, z0, u1, v1, z1, across], seed) {
    const { name, thick, wide: broad, way, dressed } = parts[part], p = put(u0, v0, z0), q = put(u1, v1, z1), d = unit(q.map((c, i) => c - p[i]));
    let w;
    if (way === "flat") w = unit(cross([0, 0, 1], d));
    else if (across !== undefined || way === "u") w = [[1, 0, 0], [0, 1, 0], [0, 0, 1]][across ?? 0];
    else if (way === "slope") w = unit([0, v0 < wide / 2 ? -1 : 1, 8 / 12]); // up to the ridge
    else w = unit(mix([0, 0, 1], [d, -d[2]]));
    if (name === "siding") {
      // Every board stands out over the one below it.
      const n = abs(v1 - v0) < 0.01 ? [0, v0 < wide / 2 ? 1 : -1, 0] : [u0 < house.long / 2 ? -1 : 1, 0, 0];
      w = unit(mix(w, [n, -0.13]));
    }
    b.open = part === 1 || name === "floor board" ? 5 : 7;
    b.shade = (dressed ? 1.3 : 0.92) + 0.3 * chance(seed, 2);
    beam(b, "fir", p, q, w, broad * inch - (dressed ? 0.004 : 0.001), (thick - (dressed ? 0.12 : 0)) * inch - 0.0004);
  }
  // --- What others bring. ---
  function shingles(b, [, u0, u1, v0, z0, v1, z1], seed) {
    const up = unit([0, v1 - v0, z1 - z0]), out = unit([0, -(z1 - z0) * sign(v1 - v0), abs(v1 - v0)]);
    const at = (u, k, h) => { const [s, l, z] = put(u, v0 + (v1 - v0) * k, z0 + (z1 - z0) * k); return [s, l - out[1] * h, z + out[2] * h]; };
    b.along = [0, -up[1], up[2]];
    b.open = 8;
    for (let u = u0, i = 0; u < u1 - 0.01; i++) {
      const e = min(u1, u + 0.5 + 0.6 * chance(seed, i + 3)), foot = 0.055 + 0.006 * chance(seed, i + 40), a = u + 0.01, low = -0.12 * chance(seed, i + 60) * 0.4;
      b.shade = 0.62 + 0.5 * chance(seed, i + 80);
      b.face("split", at(a, low, foot), at(e, low, foot), at(e, 1.05, 0.045), at(a, 1.05, 0.045));
      b.face("split", at(a, low, 0.03), at(e, low, 0.03), at(e, low, foot), at(a, low, foot));
      u = e;
    }
    b.along = null;
  }
  function bricks(b, [, u, v, z0, z1], seed) {
    const [s, l] = put(u, v, 0), a = 0.5 * ft, c = (10 / 12) * ft, course = 0.0675, n = ceil(((z1 - z0) * ft) / course);
    b.open = 7;
    for (let i = 0; i < n; i++) {
      const z = z0 * ft + i * course, off = 0.003 * chance(seed, i);
      b.shade = 0.85 + 0.4 * chance(seed, i + 9);
      b.box("brick", [s - a + off, s + a + off], [l - c, l + c], [z, z + course - 0.009]);
      b.shade = 1;
      b.box("mortar", [s - a + 0.008, s + a - 0.008], [l - c + 0.008, l + c - 0.008], [z + course - 0.009, z + course]);
    }
  }
  // A box in the frame of an opening: across it, out to the weather, up from its foot.
  const opening = (b, [, u, v, z, axis, out]) => {
    const [s, l, foot] = put(u, v, z), n = out || 1;
    return (paint, [a0, a1], [n0, n1], [h0, h1]) => {
      const span = (p, q) => [min(p, q), max(p, q)], a = [a0, a1], o = axis ? span(s + n * n0, s + n * n1) : span(l - n * n0, l - n * n1);
      b.box(paint, axis ? o : a.map((q) => s + q), axis ? a.map((q) => l + q) : o, [foot + h0, foot + h1]);
    };
  };
  function window(b, item) {
    const box = opening(b, item), w = (item[6] * ft) / 2, h = item[7] * ft, half = h / 2;
    b.open = 7;
    b.shade = 1.15;
    box("fir", [-w - 0.12, w + 0.12], [0.02, 0.17], [-0.045, 0]);
    for (const e of [-1, 1]) box("fir", e < 0 ? [-w, -w + 0.03] : [w - 0.03, w], [-0.05, 0.1], [0, h]);
    box("fir", [-w, w], [-0.05, 0.1], [h - 0.03, h]);
    // The upper sash runs outside the lower one. Each has two panes.
    for (const [low, high, n] of [[0, half + 0.02, 0], [half - 0.02, h - 0.03, 0.045]]) {
      b.shade = 1.3;
      for (const e of [-1, 1]) box("fir", e < 0 ? [-w + 0.03, -w + 0.075] : [w - 0.075, w - 0.03], [n, n + 0.035], [low, high]);
      box("fir", [-0.012, 0.012], [n + 0.004, n + 0.03], [low, high]);
      for (const z of [low, high - 0.045]) box("fir", [-w + 0.03, w - 0.03], [n, n + 0.035], [z, z + 0.045]);
      b.shade = 1;
      box("wet", [-w + 0.07, w - 0.07], [n + 0.012, n + 0.016], [low + 0.04, high - 0.04]);
    }
  }
  function door(b, item) {
    const box = opening(b, item), w = (item[6] * ft) / 2 - 0.02, h = item[7] * ft - 0.02;
    b.open = item[5] ? 7 : 5;
    b.shade = 1.05;
    for (const e of [-1, 1]) box("fir", e < 0 ? [-w - 0.02, -w] : [w, w + 0.02], [-0.05, 0.1], [0, h + 0.02]);
    box("fir", [-w, w], [-0.05, 0.12], [-0.03, 0]);
    b.shade = 0.95;
    box("matched", [-w, w], [0.012, 0.03], [0, h]);
    // Stiles and rails around four panels.
    for (const [a0, a1, h0, h1] of [[-w, -w + 0.11, 0, h], [w - 0.11, w, 0, h], [-0.05, 0.05, 0, h], [-w, w, 0, 0.2], [-w, w, 0.82, 1], [-w, w, h - 0.12, h]]) box("matched", [a0, a1], [0, 0.044], [h0, h1]);
    b.shade = 1;
    box("bronze", [w - 0.08, w - 0.035], [0.044, 0.09], [0.93, 0.975]);
  }
  // Steps down to wherever the ground is: straight out at the front, along the wall behind.
  function steps(b, item) {
    const box = opening(b, item), [, u, v, z, , out] = item, rise = 0.19, run = 0.26, w = 0.62, [s, l, foot] = put(u, v, z), ahead = out < 0;
    const land = (a, n) => under(s + out * n, l + a), wall = 0.13, deep = ahead ? 0.55 : 1.1;
    b.open = 7;
    b.shade = 1.05;
    box("fir", [-w, w], [wall, wall + deep], [-0.09, -0.05]);
    for (const e of [-1, 1]) for (const n of [wall + 0.08, wall + deep - 0.08]) box("fir", [e * (w - 0.06) - 0.045, e * (w - 0.06) + 0.045], [n - 0.045, n + 0.045], [land(e * w, n) - foot - 0.1, -0.09]);
    for (let i = 1; i < 30; i++) {
      const at = i * run, h = -0.05 - i * rise, ground = ahead ? land(0, wall + deep + at - run / 2) : land(-w - at + run / 2, wall + deep / 2);
      if (h - 0.06 <= ground - foot) break;
      b.shade = 0.95 + 0.25 * chance(i, 3);
      if (ahead) box("fir", [-w, w], [wall + deep + at - run, wall + deep + at + 0.02], [h - 0.04, h]);
      else box("fir", [-w - at - 0.02, -w - at + run], [wall + 0.05, wall + deep], [h - 0.04, h]);
      const low = max(ground - foot - 0.1, h - 0.3);
      if (ahead) for (const e of [-1, 1]) box("fir", [e * (w - 0.03) - 0.02, e * (w - 0.03) + 0.02], [wall + deep + at - run, wall + deep + at], [low, h - 0.04]);
      else for (const n of [wall + 0.08, wall + deep - 0.03]) box("fir", [-w - at, -w - at + run], [n - 0.02, n + 0.02], [low, h - 0.04]);
      // A post and a rail where one could fall.
      if (!ahead && i % 3 === 0) box("fir", [-w - at - 0.03, -w - at + 0.03], [wall + deep - 0.05, wall + deep], [ground - foot - 0.1, h + 0.85]);
      if (!ahead) box("fir", [-w - at - 0.02, -w - at + run + 0.02], [wall + deep - 0.06, wall + deep], [h + 0.82, h + 0.9 + rise * 0.6]);
    }
  }
  const others = { shingles, bricks, window, door, steps };
  function piece(b, k) {
    const { stick: wood, extra } = job.items[k];
    if (wood) stick(b, wood, k);
    else others[extra[0]](b, extra, k);
  }

  // --- The foundation of field stone, down into the slope. ---
  function foundation() {
    const b = shop(), e = 6 * inch, [n, m] = ell.map((v) => (wide / 2 - v) * ft), long = house.long * ft, end = back * ft, deep = 0.42;
    const walls = [[0, half, 0, -half], [0, half, long, half], [0, -half, long, -half], [long, half, long, -half], [long, max(n, m), end, max(n, m)], [long, min(n, m), end, min(n, m)], [end, n, end, m]];
    b.open = 6;
    walls.forEach(([s0, l0, s1, l1], w) => {
      const along = s1 !== s0, reach = abs(along ? s1 - s0 : l1 - l0), from = along ? s0 : min(l0, l1), mid = along ? l0 - sign(l0) * (deep / 2 - e / 2) : s0 + (s0 ? -1 : 1) * (deep / 2 - e / 2);
      const here = (a) => (along ? under(from + a, l0) : under(s0, from + a));
      let row = 0;
      for (let z = 0; z > min(here(0), here(reach)) - 0.15; row++) {
        const tall = 0.2 + 0.12 * chance(w, row);
        for (let a = -0.08, i = 0; a < reach + 0.08; i++) {
          const wideS = min(0.3 + 0.55 * chance(w * 31 + row, i + 5), reach + 0.08 - a), to = a + wideS;
          if (z > here(max(0, min(reach, a))) - 0.2 || z > here(max(0, min(reach, to))) - 0.2) {
            const bulge = 0.03 * chance(w * 17 + row, i + 50), g = 0.008, span = [from + a + g, from + to - g], thick = [mid - deep / 2 - bulge, mid + deep / 2 + bulge];
            b.shade = 0.7 + 0.6 * chance(w * 13 + row, i + 90);
            b.box("stone", along ? span : thick, along ? thick : span, [z - tall + g, z - (row ? 0 : 0.002)]);
          }
          a = to;
        }
        z -= tall;
      }
      b.shade = 0.8;
      const lowest = min(here(0), here(reach)) - 0.2, core = [mid - deep / 2 + 0.02, mid + deep / 2 - 0.02], span = [from + 0.01, from + reach - 0.01];
      b.box("mortar", along ? span : core, along ? core : span, [lowest, -0.01]);
    });
    return b;
  }
  const stone = add(foundation(), "foundation");

  // --- What stands. A stage is made when its first piece goes up. ---
  const stages = job.stages.map(({ to }, i) => ({ from: i ? job.stages[i - 1].to : 0, to, mesh: null, marks: null }));
  let standing = -1, lamps = null;
  function show(n) {
    if (n === standing) return false;
    // A house that is there already is made over a few pictures, so that none has to wait.
    const until = performance.now() + (viewer.software ? 2000 : 12);
    let more = false;
    for (const stage of stages) {
      const some = min(n, stage.to) - stage.from;
      if (some > 0 && !stage.mesh) {
        if (performance.now() > until) { more = true; continue; }
        const b = shop();
        stage.marks = [0];
        for (let k = stage.from; k < stage.to; k++) { piece(b, k); stage.marks.push(b.count); }
        stage.mesh = add(b, "frame");
      }
      if (!stage.mesh) continue;
      stage.mesh.visible = some > 0;
      if (some > 0) stage.mesh.geometry.setDrawRange(0, stage.marks[some]);
    }
    if (!more) standing = n;
    // Somebody has moved in.
    if (!more && n === job.total && !lamps) {
      const b = shop();
      b.shade = 0.6;
      for (const { extra } of job.items) if (extra?.[0] === "window" && extra[4] === 1 && extra[5] < 0 && (extra[3] < 9 || extra[2] < 6)) {
        const box = opening(b, extra), w = (extra[6] * ft) / 2 - 0.08, h = extra[7] * ft;
        for (const e of [-1, 1]) for (const [low, high, n] of [[0.05, h / 2 - 0.03, 0.017], [h / 2 + 0.03, h - 0.08, 0.062]]) box("lit", e < 0 ? [-w, -0.014] : [0.014, w], [n, n + 0.002], [low, high]);
      }
      lamps = add(b, "lamps");
    }
    if (lamps) lamps.visible = n === job.total;
    return true;
  }

  // --- A piece on its way from the stack to its place. ---
  const flights = [];
  function launch(k) {
    const b = shop();
    piece(b, k);
    const mesh = add(b, "flying");
    const middle = mesh.geometry.boundingSphere.center;
    const from = job.items[k].stick ? stackOf(bill.lines[lineOf(k)]).at : [-6, 0];
    flights.push({ k, mesh, t: 0, off: new T.Vector3(from[1] - middle.x, 0.8 - middle.y, -from[0] + 1.5 - middle.z) });
    mesh.position.copy(flights.at(-1).off);
  }
  // The middle of a piece, in the axes of the scene.
  function spot(k) {
    const { stick: q, extra: e } = job.items[k], [u, v, z] = q ? [(q[1] + q[4]) / 2, (q[2] + q[5]) / 2, (q[3] + q[6]) / 2] : e[0] === "shingles" ? [(e[1] + e[2]) / 2, e[3], e[4]] : [e[1], e[2], e[3]];
    const [s, l, h] = put(u, v, z);
    return group.localToWorld(new T.Vector3(s, h, -l));
  }
  const lineOf = (k) => { const at = job.bill.data.order[k]; return data.pieces.find(([, ...cuts]) => cuts.includes(at))[0]; };
  // Moves them on. Tells how many are still in the air.
  function fly(dt) {
    for (const q of flights) {
      q.t = min(1, q.t + dt / 0.75);
      const e = 1 - q.t * q.t * (3 - 2 * q.t);
      q.mesh.position.set(q.off.x * e, q.off.y * e + 1.6 * sin(Math.PI * q.t) * min(1, hypot(q.off.x, q.off.z) / 6), q.off.z * e);
    }
    while (flights[0]?.t === 1) land();
    return flights.length;
  }
  function land() {
    const { mesh } = flights.shift();
    group.remove(mesh);
    mesh.geometry.dispose();
  }

  // --- The stacks beside the house. ---
  const places = beside.map(([name, s, takes]) => {
    const spots = [-0.6, 0.6].flatMap((ds) => [-5.3, -8, -10.5].map((l) => under(s + ds, l))), z = max(...spots) + 0.03;
    return { name, at: [-5.3, s], way: -1, across: true, takes, z, foot: z - min(...spots) + 0.1 };
  });
  const stackOf = (q) => places.find((p) => p.takes(q));
  const heaps = [], order = bill.lines.map((q) => q.at);
  let stocked = "", stood = [];
  function stock(count) {
    if (stocked === (stocked = count.join())) return false;
    for (const mesh of heaps.splice(0)) { group.remove(mesh); mesh.geometry.dispose(); }
    const laid = lay(bill.lines, order, { count: (i) => count[i], places });
    for (const lot of laid) heaps.push(add(wood(lot, bill.lines[lot.line].dressed).b, "stock"));
    stood = footprints(laid);
    return true;
  }

  const walls = [[-0.15, house.long * ft + 0.15, -half - 0.15, half + 0.15], [house.long * ft, back * ft + 0.15, min(...ell.map((v) => (wide / 2 - v) * ft)) - 0.15, max(...ell.map((v) => (wide / 2 - v) * ft)) + 0.15]];
  // The steps, once they are there. The door has its middle at l.
  const doors = data.extras.filter(([what]) => what === "steps").map(([, u, v, , , out]) => { const [s, l] = put(u, v, 0); return out < 0 ? [s - 1.5, s, l - 0.62, l + 0.62] : [s, s + 1.25, l - 4.2, l + 0.62]; });
  return {
    group, inside, outside, base, stone, show, launch, spot, fly, stock,
    get walls() { return standing === job.total ? walls.concat(doors) : walls; },
    get aloft() { return flights.length; },
    clear() { while (flights.length) land(); },
    get stacks() { return stood; },
  };
}
