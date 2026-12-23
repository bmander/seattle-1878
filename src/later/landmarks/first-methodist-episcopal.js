// First Methodist Episcopal Church at Third and Marion. The footprint and the heights of
// the eave (25 feet above the floor of the church) and of the tower (150 feet) are those of
// the maps of 1888 and 1893. The rest is read off a photograph of 1905 from the northwest,
// with the 150 feet as its measure, and off one of about 1905 from the south. The back is a
// guess. z = 0 is the sill of the door in the tower, on Third Avenue.
import { register } from "./index.js";
import { corners } from "../build.js";
import { buttress, cresting, cross, door, opening, outline, pinnacle, rose } from "./church-parts.js";

register("first-methodist-episcopal", (kit, record, plan) => {
  const { w, d } = plan.q, paint = record.paint ?? "cream", trim = record.trim ?? "white", on = "clapboard/" + paint, t = "plain/" + trim, roof = "roof/shingle";
  const u = w / 2, v = d / 2, floor = 3.6, eave = 11.4, ridge = 19, wide = 5.6, set = 0.5;
  const wall = kit.facade({ on: "clapboard", paint, trim, corners: true, foot: "stone" });
  const g0 = -u + wide, g1 = g0 + 9.4;             // the gable of the front, along u
  const s0 = -v + wide + 2.2, s1 = s0 + 9.6;       // that of the side, along v

  // The hall under a steep hip that is cut off flat.
  kit.walls([[-u + set, v], [-u + set, -v + set], [u, -v + set], [u, v]], eave, wall, { open: true });
  kit.wall([u, v], [-u + set, v], eave, wall);
  const slope = 1.12, half = (w - set) / 2;
  kit.hip([-u + set, -v + set, u, v], eave, half * slope, { over: 0.35, skin: roof, trim, deck: 0.3 });
  const top = eave + half * slope * 0.7, i = half * 0.7;
  cresting(kit, corners([-u + set + i, -v + set + i, u - i, v - i]), top, 0.5, "iron", true);
  kit.fine(() => {
    for (const run of [[[u, v], [-u + set, v], [-u + set, -v + set]], ...[[-v + set, -9.2], [-5.6, -2.8], [3.8, 6.2], [9.8, v]].map(([f, b]) => [[u, f], [u, b]])]) kit.cornice(run, eave - 0.75, { high: 0.7, out: 0.3, skin: trim, every: 0.8, closed: false });
  });

  // The two great gables: a wall, a wide pointed arch in relief, the rose, pinnacles.
  const shoulder = 13.9, small = 0.8;
  function great(a, b, inward, lower) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = kit.onWall(a, b), mid = l / 2, rise = ridge + 0.5 - shoulder;
    kit.wall(a, b, shoulder, wall, { gable: rise });
    const back = [[a, inward], [b, inward]].map(([q, n]) => [q[0] + n[0], q[1] + n[1]]);
    kit.wall(b, back[1], shoulder, wall, { relief: false });
    kit.wall(back[0], a, shoulder, wall, { relief: false });
    const rect = [Math.min(a[0], b[0], back[0][0]), Math.min(a[1], b[1], back[0][1]), Math.max(a[0], b[0], back[1][0]), Math.max(a[1], b[1], back[1][1])], along = inward[0] ? "u" : "v";
    kit.gable(rect, shoulder, rise, { along, over: 0.25, ends: [0.3, 5.2], skin: roof, trim });
    kit.fine(() => {
      const ring = outline(l - 2.2, 7.4, "pointed", 10).slice(2), put = ([x, y], o) => p(mid + x, 8.9 + y, o);
      for (let k = 1; k < ring.length; k++) for (const [r0, o] of [[0, 0.16], [0.3, 0.26]]) {
        const s = (q, by) => [q[0] * (1 + by / 4), q[1] + by * 0.8];
        kit.quad(put(s(ring[k], r0), o), put(s(ring[k - 1], r0), o), put(s(ring[k - 1], r0 + 0.26), o), put(s(ring[k], r0 + 0.26), o), t);
        kit.quad(put(s(ring[k], r0 + 0.26), o), put(s(ring[k - 1], r0 + 0.26), o), put(s(ring[k - 1], r0 + 0.26), 0), put(s(ring[k], r0 + 0.26), 0), t);
      }
      // The little frame in the point of the gable.
      kit.bar(p, mid - 1.05, mid + 1.05, ridge - 2.1, ridge - 1.9, 0.14, t);
      for (const s of [-1, 1]) kit.bar(p, mid + s * 0.95 - 0.09, mid + s * 0.95 + 0.09, ridge - 1.9, ridge - 0.75, 0.12, t);
      kit.arch(a, b, { at: mid, foot: ridge - 1.9, wide: 0.8, high: 0.62, thick: 0.12, out: 0.12, skin: t, sides: 8, head: 2 });
      kit.bar(p, 0.4, l - 0.4, 9.05, 9.25, 0.2, t);
      kit.bar(p, 0.4, l - 0.4, floor + 0.55, floor + 0.75, 0.2, t);
    });
    rose(kit, a, b, { x: mid, y: 11.8, r: 1.75, ring: 0.34, petals: 10, trim, out: 0.2, sides: 24 });
    kit.fine(() => cross(kit, p(mid, 0, 0).slice(0, 2), ridge + 0.6, 2.9, trim, along === "v" ? "u" : "v"));
    for (const x of [0.15, l - 0.15]) {
      buttress(kit, a, b, x, small, [[floor + 0.6, 0.55], [9.2, 0.42], [shoulder - 0.4, 0.3]], on, t);
      pinnacle(kit, p(x, 0, 0.05).slice(0, 2), shoulder - 0.6, shoulder + 0.9, small, 3.2, { skin: on, roof: on, trim });
    }
    // Three bays of two lights, under gablets on the front.
    for (let k = 0; k < 3; k++) {
      const x = l * (0.2 + 0.3 * k), n = 1.05;
      for (const s of [-0.5, 0.5]) opening(kit, a, b, { x: x + s * n, y: 4.75, w: 0.86, h: 2.2, trim, ring: 0.09, bars: [1, 2] });
      if (!lower) continue;
      for (const s of [-0.5, 0.5]) opening(kit, a, b, { x: x + s * n, y: 0.7, w: 0.86, h: 1.95, trim, ring: 0.09, bars: [1, 2] });
      kit.fine(() => {
        kit.plane([p(x - 1.25, 7.15, 0.1), p(x + 1.25, 7.15, 0.1), p(x, 9.5, 0.1)], on);
        for (const s of [-1, 1]) kit.beam(p(x + s * 1.35, 7.15, 0.14), p(x, 9.6, 0.14), 0.18, 0.2, t);
        kit.arch(a, b, { at: x, foot: 7.1, wide: 1.3, high: 1.15, thick: 0.12, out: 0.18, skin: t, sides: 8, head: 2 });
        kit.bar(p, x - 1.35, x + 1.35, 7.0, 7.15, 0.18, t);
        for (const s of [-0.6, 0, 0.6]) kit.bar(p, x + s - 0.2, x + s + 0.2, 3.35, 4.05, 0.08, t);
      });
    }
    if (lower) kit.fine(() => { for (const x of [0.35, 0.65]) kit.bar(p, l * x - 0.17, l * x + 0.17, 0, 7.1, 0.26, on); });
    else kit.fine(() => { for (let k = 0; k < 9; k++) kit.arch(a, b, { at: l * 0.5 + (k - 4) * 0.66, foot: 7.5, wide: 0.46, high: 1.1, thick: 0.07, out: 0.09, skin: t, sides: 6, head: 2 }); });
  }
  great([g0, -v], [g1, -v], [0, 2.2], true);
  great([-u, s1], [-u, s0], [2.2, 0], false);

  // The last bay of the front, with a door in a round arch.
  const end = [[g1, -v + set], [u, -v + set]], room = u - g1, e = kit.onWall(...end);
  kit.fine(() => {
    kit.bar(e, 0.3, room, eave - 0.8, eave - 0.1, 0.28, t);
    for (let k = 0; k < 6; k++) kit.bar(e, 0.45 + k * 0.5, 0.65 + k * 0.5, eave - 1.15, eave - 0.8, 0.2, t);
  });
  for (const s of [-0.5, 0.5]) opening(kit, ...end, { x: room / 2 + 0.15 + s * 1.05, y: 4.75, w: 0.86, h: 2.2, trim, ring: 0.09, bars: [1, 2] });
  opening(kit, ...end, { x: room / 2 + 0.15, y: 8, w: 1.1, h: 2.3, head: "round", trim, ring: 0.2, bars: [2, 3] });
  buttress(kit, ...end, room - 0.35, 0.7, [[floor + 0.6, 0.6], [9.2, 0.45], [eave + 0.3, 0.32]], on, t);
  pinnacle(kit, [u - 0.35, -v + set], eave, eave + 2.3, 0.7, 3, { skin: on, roof: on, trim });
  const porch = [g1 + 0.55, -v - 0.75, u - 0.75, -v + set];
  kit.box([porch[0], porch[1], Math.min(0, kit.ground(porch[0], porch[1])) - 0.3], [porch[2], porch[3], 2.9], on, { top: false });
  kit.gable(porch, 2.9, 1.3, { along: "v", over: 0.12, ends: [0.15, 0], skin: roof, trim });
  kit.plane([[porch[0], porch[1], 2.9], [porch[2], porch[1], 2.9], [(porch[0] + porch[2]) / 2, porch[1], 4.2]], on);
  door(kit, [porch[0], porch[1]], [porch[2], porch[1]], { x: (porch[2] - porch[0]) / 2, w: 1.3, h: 2.1, head: "round", trim, ring: 0.2, light: 0.65 });

  // The tower on the corner.
  const at = [-u + wide / 2, -v + wide / 2], c = [[-u, -v], [-u + wide, -v], [-u + wide, -v + wide], [-u, -v + wide]], high = 18.4, h = wide / 2;
  kit.walls(c, high, wall);
  kit.flat(c, high + 0.7, "tinroof/tin");
  kit.cornice(c, high - 0.4, { high: 1.1, out: 0.6, skin: trim, style: "dentil" });
  const front = [c[0], c[1]], side = [c[3], c[0]], p = kit.onWall(...front), q = kit.onWall(...side);
  kit.fine(() => {
    for (const [a, b] of [front, side]) {
      const r = kit.onWall(a, b);
      kit.bar(r, 0, wide, 3.3, 3.55, 0.14, t);
      kit.bar(r, 0, wide, 7.7, 7.95, 0.14, t);
      for (const x of [0.3, wide - 0.3]) kit.bar(r, x - 0.3, x + 0.3, 7.95, high - 0.4, 0.16, on);
    }
    kit.bar(p, 0.6, wide - 0.6, 12.6, 12.75, 0.1, t);
    for (const s of [-1, 1]) {
      // Round panels under the turret, and the panels of the side.
      const x = h + s * 1.05, n = 12;
      for (let k = 0; k < n; k++) {
        const y = (a, r) => p(x + r * Math.cos(a), 14.5 + r * Math.sin(a), 0.1), g = (k * 2 * Math.PI) / n, m = ((k + 1) * 2 * Math.PI) / n;
        kit.quad(y(m, 0.34), y(g, 0.34), y(g, 0.52), y(m, 0.52), t);
      }
      kit.bar(q, h + s * 1.75 - 0.07, h + s * 1.75 + 0.07, 12.4, 16.6, 0.1, t);
    }
    kit.bar(q, h - 1.8, h + 1.8, 16.5, 16.65, 0.1, t);
  });
  for (const k of [-1, 0, 1]) opening(kit, ...side, { x: h + k * 1.1, y: 4.75, w: 0.88, h: 2.3, trim, ring: 0.1, bars: [1, 2] });
  opening(kit, ...side, { x: h, y: 8.4, w: 1.35, h: 3.3, head: "pointed", trim, ring: 0.2, bars: [2, 4] });
  for (const [a, b, x] of [[...front, 0], [...side, wide]]) buttress(kit, a, b, x ? wide - 0.3 : 0.3, 0.62, [[7.6, 0.62], [11.4, 0.38], [16.8, 0.2]], on, t);

  // The portal: shafts, a deep pointed arch and a gable with crockets.
  const far = 0.95, l0 = h - 1.85, l1 = h + 1.85, a = p(l0, 0, far).slice(0, 2), b = p(l1, 0, far).slice(0, 2), r = kit.onWall(a, b), low = Math.min(...[a, b].map((x) => kit.ground(...x))) - 0.3;
  kit.solid(a[0], a[1], b[0], -v);
  for (const x of [l0 + 0.3, l1 - 0.3]) kit.box([...p(x - 0.3, 0, far).slice(0, 2), low], [p(x + 0.3, 0, 0)[0], -v, 6.9], on, { top: false });
  kit.plane([r(0, 6.9, 0), r(0.62, 6.9, 0), r(1.05, 8, 0), r(1.85, 8.75, 0), r(1.85, 11.4, 0)], on);
  kit.plane([r(1.85, 11.4, 0), r(1.85, 8.75, 0), r(2.65, 8, 0), r(3.08, 6.9, 0), r(3.7, 6.9, 0)], on);
  for (const s of [0, 1]) kit.quad(r(s ? 3.85 : 1.85, s ? 6.7 : 11.55, 0.12), r(s ? 3.85 : 1.85, s ? 6.7 : 11.55, -far), r(s ? 1.85 : -0.15, s ? 11.55 : 6.7, -far), r(s ? 1.85 : -0.15, s ? 11.55 : 6.7, 0.12), "plain/" + paint);
  door(kit, ...front, { x: h, y: 0, w: 2.3, h: 4.4, head: "pointed", trim, ring: 0.2, light: 3.2, paint: "brown" });
  kit.fine(() => {
    for (const s of [-1, 1]) {
      kit.beam(r(1.85 + s * 2, 6.75, 0.1), r(1.85, 11.6, 0.1), 0.22, 0.24, t);
      for (const [o, e2] of [[1.36, 0.6], [1.52, 0.25]]) kit.cylinder(p(h + s * o, 0, e2).slice(0, 2), 0.5, 5.9, 0.09, 0.09, { sides: 8, skin: trim, cap: false });
      kit.bar(r, 1.85 + s * 1.55 - 0.36, 1.85 + s * 1.55 + 0.36, 6.5, 6.95, 0.12, t);
      pinnacle(kit, r(1.85 + s * 1.6, 0, -0.2).slice(0, 2), 6.9, 7.6, 0.5, 1.7, { skin: on, roof: on, trim, gablets: false });
    }
    const arc = outline(2.46, 8.75 - 6.6 + 2.1, "pointed", 8).slice(2);
    for (let k = 1; k < arc.length; k++) kit.beam(r(1.85 + arc[k - 1][0], 4.5 + arc[k - 1][1], 0.05), r(1.85 + arc[k][0], 4.5 + arc[k][1], 0.05), 0.16, 0.16, t);
    kit.finial(r(1.85, 0, 0).slice(0, 2), 11.6, 1, trim);
  });
  kit.box([p(l0 + 0.6, 0, 0)[0], -v - far, -0.25], [p(l1 - 0.6, 0, 0)[0], -v, 0], "ashlar/sandstone");
  kit.steps([at[0], -v - far], [0, -1], { wide: 2.6, skin: "plank" });

  // The belfry: a steep gabled house across the tower, and an eight sided turret before it.
  const base = high + 0.7, bw = 1.95, wallTop = 22.3, peak = 30.2, louvre = "boards/black";
  const bell = kit.facade({ on: "clapboard", paint, trim, corners: true }), bc = [at[0] - bw, at[1] - 1.7, at[0] + bw, at[1] + 2.3];
  // Its ridge runs along v on the plan of the church, which is the way of Marion Street to the hall.
  kit.at({ at, z: 0, turn: 0 }, () => {
    const x0 = -2.55, x1 = 2.55, y0 = -1.5, y1 = 2.4, m = (y0 + y1) / 2, r2 = peak - wallTop;
    kit.wall([x0, y0], [x1, y0], wallTop - base, bell, { from: base, foot: 0 });
    kit.wall([x1, y1], [x0, y1], wallTop - base, bell, { from: base, foot: 0 });
    for (const [g, k] of [[[x1, y0], [x1, y1]], [[x0, y1], [x0, y0]]]) {
      kit.wall(g, k, wallTop - base, bell, { from: base, foot: 0, gable: r2 });
      const z = kit.onWall(g, k);
      for (const s of [-1, 1]) {
        const shape = outline(0.98, 5.4, "pointed").map(([x, y]) => z(m - y0 + s * 0.72 + x, base + 0.7 + y, 0.04));
        kit.plane(shape, louvre);
      }
      kit.fine(() => {
        for (const s of [-1, 1]) {
          const ring = outline(1.02, 5.45, "pointed");
          for (let n = 1; n < ring.length; n++) kit.beam(z(m - y0 + s * 0.72 + ring[n - 1][0], base + 0.68 + ring[n - 1][1], 0.06), z(m - y0 + s * 0.72 + ring[n][0], base + 0.68 + ring[n][1], 0.06), 0.13, 0.12, t, { ends: false });
          for (let n = 1; n < 13; n++) kit.bar(z, m - y0 + s * 0.72 - 0.43, m - y0 + s * 0.72 + 0.43, base + 0.7 + n * 0.34, base + 0.76 + n * 0.34, 0.09, on, { ends: false });
        }
        kit.bar(z, 0.9, y1 - y0 - 0.9, 26.2, 26.35, 0.1, t);
      });
      kit.finial(z(m - y0, 0, 0.1).slice(0, 2), peak + 0.1, 1.5, trim);
    }
    kit.gable([x0, y0, x1, y1], wallTop, r2, { along: "u", over: 0.12, ends: [0.28, 0.28], skin: roof, trim });
    for (const [x, y] of [[x0, y0], [x0, y1], [x1, y0], [x1, y1]]) pinnacle(kit, [x, y], base, wallTop + 1, 0.55, 1.7, { skin: on, roof: on, trim });
  });
  const mid = [at[0], at[1] - 1.55], eight = 2.75, f8 = kit.facade({ on: "clapboard", paint, trim, corners: true });
  const ring = (r, z) => Array.from({ length: 8 }, (_, k) => [mid[0] + (r / Math.cos(Math.PI / 8)) * Math.cos(-Math.PI / 2 - Math.PI / 8 + (k * Math.PI) / 4), mid[1] + (r / Math.cos(Math.PI / 8)) * Math.sin(-Math.PI / 2 - Math.PI / 8 + (k * Math.PI) / 4), z]);
  const flare = (list, skin) => { for (let k = 1; k < list.length; k++) for (let n = 0; n < 8; n++) kit.plane([list[k - 1][n], list[k - 1][(n + 1) % 8], list[k][(n + 1) % 8], list[k][n]], skin); };
  const r0 = eight / 2, r1 = 0.98, lower = ring(r0, base).map((x) => x.slice(0, 2));
  kit.walls(lower, 7.2, f8, { from: base, foot: 0 });
  flare([ring(r0, base + 7.2), ring(r1, base + 8.3), ring(r1, 29.6)], on);
  flare([ring(r1, 29.4), ring(1.75, 30.6), ring(1.75, 31.4), ring(1.05, 32)], t);
  // Its foot hangs over the wall of the tower on a corbel.
  kit.lathe([mid[0], -v], [[0.05, 16.3], [0.35, 16.8], [0.5, 17.3], [1.1, 18.1], [1.3, 18.4]], { sides: 8, skin: t });
  const lancet = outline(0.78, 5, "pointed");
  for (const n of [7, 0, 1]) {
    const g = lower[n], k = lower[(n + 1) % 8], z = kit.onWall(g, k), m = Math.hypot(k[0] - g[0], k[1] - g[1]) / 2;
    kit.plane(lancet.map(([x, y]) => z(m + x, base + 0.7 + y, 0.04)), louvre);
    kit.fine(() => {
      for (let s = 1; s < lancet.length; s++) kit.beam(z(m + lancet[s - 1][0], base + 0.7 + lancet[s - 1][1], 0.06), z(m + lancet[s][0], base + 0.7 + lancet[s][1], 0.06), 0.1, 0.1, t, { ends: false });
      for (let s = 1; s < 12; s++) kit.bar(z, m - 0.36, m + 0.36, base + 0.7 + s * 0.34, base + 0.76 + s * 0.34, 0.09, on, { ends: false });
    });
  }
  kit.fine(() => { for (const z of [31.4, 30.55]) flare([ring(1.86, z), ring(1.86, z + 0.14), ring(1.6, z + 0.16)], t); });
  flare([ring(0.98, 32), ring(0.42, 41)], roof);
  kit.lathe(mid, [[0.55, 40.9], [0.6, 41.3], [0.4, 41.5], [0.1, 43.2], [0.03, 45.7]], { sides: 8, skin: t });
  kit.fine(() => { for (const [z, r] of [[42.4, 0.24], [43.3, 0.2], [44.2, 0.15]]) kit.lathe(mid, [[0.05, z - 0.18], [r, z], [0.05, z + 0.18]], { sides: 8, skin: "plain/iron" }); });

  // The porch on Marion Street, where the ground is higher: two low gables.
  const up = 9.8, y0 = s1 + 0.5, y1 = v - 0.3, cut = (y0 + y1) / 2, out = 1.4, zs = 2.1;
  for (const [f, e2, tall, rise2] of [[y0, cut, up, 3], [cut, y1, up - 1.4, 2.6]]) {
    const A = [-u + set - out, e2], B = [-u + set - out, f], l = e2 - f;
    kit.wall(A, B, tall, wall, { gable: rise2 });
    kit.wall([-u + set, e2], A, tall, wall);
    kit.wall(B, [-u + set, f], tall, wall);
    kit.gable([-u + set - out, f, -u + set, e2], tall, rise2, { along: "u", over: 0.15, ends: [0.2, 3], skin: roof, trim });
    if (f === y0) {
      door(kit, A, B, { x: l / 2, y: zs, w: 2, h: 3, head: "round", trim, ring: 0.28, light: 1.3 });
      kit.fine(() => {
        const z = kit.onWall(A, B);
        for (const s of [-1, 1]) kit.beam(z(l / 2 + s * l * 0.42, tall - 0.7, 0.2), z(l / 2, tall + rise2 * 0.75, 0.2), 0.16, 0.16, t);
        kit.bar(z, 0.3, l - 0.3, tall - 1.1, tall - 0.95, 0.16, t);
      });
      kit.steps([-u + set - out, (f + e2) / 2], [-1, 0], { wide: 2.2, top: zs });
    } else opening(kit, A, B, { x: l / 2, y: 4.75, w: 1.1, h: 2.3, trim, bars: [2, 2] });
    pinnacle(kit, [-u + set - out + 0.3, f + (f === y0 ? 0.3 : 0)], tall - 1, tall + 1.4, 0.62, 2.4, { skin: on, roof: on, trim });
  }

  // The south side: a gable with a tall window between two narrow ones.
  for (const [m, half2, sill, rise3, tall] of [[0.5, 3.3, eave - 0.6, 6, 6.2], [-7.4, 1.8, eave - 0.6, 4, 4.6], [8, 1.8, eave - 0.6, 4, 4.6]]) {
    const A = [u + 0.25, m - half2], B = [u + 0.25, m + half2], n = half2 > 3 ? 3 : 1;
    kit.wall(A, B, eave + 1.1, wall, { gable: rise3 });
    kit.wall([u, m - half2], A, eave + 1.1, wall, { relief: false });
    kit.wall(B, [u, m + half2], eave + 1.1, wall, { relief: false });
    kit.gable([u - 0.1, m - half2, u + 0.25, m + half2], eave + 1.1, rise3, { along: "u", over: 0.2, ends: [half2 * 1.6 + 1.2, 0.25], skin: roof, trim });
    for (let k = 0; k < n; k++) opening(kit, A, B, { x: half2 + (k - (n - 1) / 2) * 1.55, y: 5.6, w: 1.05, h: tall + (n === 3 && k === 1 ? 1.6 : 0), head: "pointed", trim, bars: [2, 6] });
    for (const x of [m - half2 - 0.1, m + half2 + 0.1]) pinnacle(kit, [u + 0.1, x], eave - 1, eave + 1.8, 0.6, 2, { skin: on, roof: on, trim });
  }
  for (const x of [-3.2, 0, 3.2]) opening(kit, [u, v], [-u + set, v], { x: u + x, y: 5.4, w: 1, h: 3.6, head: "pointed", trim, bars: [2, 4] });
  kit.chimney([u - 1.2, v - 2.4], eave + 1, ridge + 1.6, { wide: 0.7, deep: 0.7 });
});
