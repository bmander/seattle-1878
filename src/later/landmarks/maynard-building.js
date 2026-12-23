// The building of the Dexter Horton bank at First Avenue South and Washington Street, by
// Albert Wickersham, 1892 to 1893, now the Maynard Building. A ground floor of grey sandstone
// with round windows and a round column at the corner, buff brick above with tall piers that
// end in arches, an attic and a heavy cornice. From photographs of the front as it stands, and of
// 1900 and 1906 for the upper part; the side on Washington Street is taken to repeat it.
import { register } from "./index.js";
import { Front, blank, entry, rear, ringOf, roofOver, wins } from "./street-front.js";

const BRICK = "brick/tan", STONE = "ashlar/sandstone", FINE = "plain/sandstone", TOP = 26, EAVE = 24.2;

register("maynard-building", (kit, record, plan) => {
  // The first edge is First Avenue South, the last Washington Street.
  const ring = ringOf(plan.q), [a, b, c, e] = ring, R = 0.95;
  const look = { levels: [0, 6.6, 10.6, 14.3, 18.5, 21.7, EAVE], skin: BRICK, stone: STONE, foot: STONE, high: TOP, wood: "brown", lit: 0.2, flush: false };
  const at = (p, q, m) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * m) / l, p[1] + ((q[1] - p[1]) * m) / l]; };
  const tall = [
    { ...wins(1, { w: 1.5, h: 11.1, sill: 0.35, head: 2, across: 1, up: 6, deep: 0.36, ring: 0.3, ringSkin: BRICK, panels: [[2.85, 4, BRICK], [6.55, 7.7, BRICK]], label: true, labelSkin: FINE }), floors: 3 },
    wins(1, { w: 1.45, h: 2.2, sill: 0.55 }),
    wins(2, { w: 0.62, pitch: 1.05, h: 0.95, sill: 0.95, up: 1, ledge: false }),
  ];
  const twin = [
    { ...wins(2, { w: 0.95, pitch: 1.6, h: 11.1, sill: 0.35, head: 2, up: 6, deep: 0.36, ring: 0.26, ringSkin: BRICK, panels: [[2.85, 4, BRICK], [6.55, 7.7, BRICK]], label: true, labelSkin: FINE }), floors: 3 },
    wins(2, { w: 0.95, pitch: 1.6, h: 2.2, sill: 0.55 }),
    wins(3, { w: 0.62, pitch: 1.05, h: 0.95, sill: 0.95, up: 1, ledge: false }),
  ];
  const bank = wins(1, { w: 1.75, h: 4.6, sill: 0.95, head: 2, across: 1, up: 2, skin: STONE, ring: 0.36, ringSkin: STONE, lit: 0.5 });
  const dress = (f) => {
    f.rect(0, f.l, EAVE, TOP, BRICK);
    kit.fine(() => {
      f.course(6.1, 6.3, 0.16, FINE);
      f.row(0.05, f.l - 0.05, 5.92, 0.14, 0.14, FINE, { every: 0.3, high: 0.2 });
      f.course(6.3, 6.6, 0.34, FINE);
      f.course(0.45, 0.75, 0.14, FINE);
      for (const [y0, y1, out] of [[18.3, 18.5, 0.16], [21.5, 21.7, 0.18], [21.8, 21.9, 0.08]]) f.course(y0, y1, out, FINE);
      f.row(0.05, f.l - 0.05, 22.1, 0.3, 0.06, "plain/terracotta", { every: 0.6, high: 0.3 });
      for (let i = 1; i < f.x.length - 1; i++) {
        const x = f.x[i];
        for (const y of [9.35, 13.05]) f.bar(x - 0.7, x + 0.7, y + 0.95, y + 1.1, 0.06, FINE);
        // Capitals below the arches, of the bank and of the piers.
        f.bar(x - 0.7, x + 0.7, 4.1, 4.42, 0.12, FINE);
        f.bar(x - 0.68, x + 0.68, 16.75, 17, 0.12, FINE);
      }
      // The brick between the floors is woven like a basket.
      for (let i = 0; i + 1 < f.x.length; i++) {
        const h = (f.x[i] + f.x[i + 1]) / 2;
        if (f.x[i + 1] - f.x[i] < 2.4 || f.x[i + 1] - f.x[i] > 3.6) continue;
        for (const y of [9.8, 13.5]) for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) if ((k + j) % 2) kit.bar((u, v, o) => f.p(u, v, o - 0.36), h - 0.7 + k * 0.36, h - 0.7 + k * 0.36 + 0.3, y + 0.08 + j * 0.35, y + 0.36 + j * 0.35, 0.24, "plain/sandstone");
      }
    });
  };
  const p1 = at(a, b, R), p2 = at(a, e, R);
  const first = new Front(kit, p1, b, look);
  first.bays([...Array(4).fill([(first.l - 4.6) / 4, [bank, ...tall]]), [4.6, [entry({ w: 2.8, h: 5, skin: STONE, back: 2.2, ring: 0.5, inside: FINE }), ...twin]]]);
  dress(first);
  const x0 = first.x[4], x1 = first.l, mid = (x0 + x1) / 2;
  kit.fine(() => {
    // Paired columns of red granite, consoles and a balustrade before the door.
    for (const s of [-1, 1]) {
      for (const o of [1.6, 1.98]) first.column(mid + s * o, 0.9, 3.3, 0.15, 0.32, "plain/terracotta", 10);
      first.bar(mid + s * 1.8 - 0.45, mid + s * 1.8 + 0.45, 0, 0.9, 0.78, STONE);
      first.bar(mid + s * 1.8 - 0.45, mid + s * 1.8 + 0.45, 3.3, 3.6, 0.78, FINE);
      for (let k = 0; k < 4; k++) first.bar(mid + s * 1.95 - 0.28, mid + s * 1.95 + 0.28, 4.6 + k * 0.38, 4.98 + k * 0.38, 0.3 + k * 0.2, FINE);
    }
    first.bar(mid - 0.22, mid + 0.22, 5.1, 6.1, 0.55, FINE);
    first.bar(x0 + 0.05, x1 - 0.02, 6.1, 6.45, 1.05, FINE);
    first.bar(x0 + 0.05, x1 - 0.02, 7.2, 7.4, 1.05, FINE);
    for (let k = 0; k < 13; k++) kit.cylinder(first.at(x0 + 0.35 + (k * (x1 - x0 - 0.7)) / 12, 0.92), 6.45, 7.2, 0.08, 0.06, { sides: 6, skin: FINE, cap: false });
    for (const x of [x0 + 0.05, x1 - 0.37]) first.bar(x, x + 0.32, 6.45, 7.5, 1.08, FINE);
    kit.letters("DEXTER HORTON & CO. BANKERS", first.at(x0 + 0.3), first.at(x1 - 0.3), 6.14, 0.27, { ink: "black", out: 1.07 });
    const [s, t] = [first.at(mid, 0.1), first.at(mid, 1.1)];
    kit.steps(s, [t[0] - s[0], t[1] - s[1]], { wide: 2.8, top: 0, skin: "granite", solid: true });
  });
  const side = new Front(kit, e, p2, look), n = Math.round((side.l - 1) / 3.4);
  side.bays([[0.8, [blank(STONE), ...Array(5).fill(blank())]], ...Array(n).fill([(side.l - 0.8) / n, [bank, ...tall]])]);
  dress(side);

  // The corner is a round shaft of stone, then of brick, up to the cornice.
  const o = [p1[0] + p2[0] - a[0], p1[1] + p2[1] - a[1]];
  kit.cylinder(o, -1.2, 6.6, R + 0.1, R + 0.1, { sides: 16, skin: STONE, cap: false });
  kit.cylinder(o, 6.6, TOP, R, R, { sides: 16, skin: BRICK, cap: false });
  kit.fine(() => {
    for (const [z0, z1, r] of [[4.1, 4.42, 0.24], [6.1, 6.6, 0.4], [18.3, 18.5, 0.18], [21.5, 21.7, 0.2]]) kit.cylinder(o, z0, z1, R + r, R + r, { sides: 16, skin: FINE });
  });
  kit.cornice([e, a, b], 24.5, { high: 1.5, out: 0.95, skin: "sandstone", every: 0.75, closed: false });
  kit.wall(b, c, TOP - 0.2, kit.facade({ on: "brick", paint: "brick", foot: "stone" }));
  rear(kit, c, e, TOP - 0.6, { storeys: 5, first: 6.6, paint: "brick", cap: 0.4 });
  roofOver(kit, ring, TOP - 0.9, { parapet: 0.75, wall: "brick/tan", lights: [[-1, 4, 4, 8]], huts: [[4, 0, 4, 4]], chimneys: [[plan.q.w / 2 - 0.8, 9]] });
});
