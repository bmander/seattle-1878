// The power houses of the cable lines.
//
// front-street-power: Front Street Cable Railway, Second and Denny, about 1889. From the
// picture by Warner (UW, Warner 182): the two-storey front with a pavilion at each end, a clock
// tower over the arched door and the big round-headed window with the wheel behind it. The plan
// is that of the Sanborn map of 1893. Heights are measured on the picture against the men in
// front of it, about 0.4 m either way. The back and the north side are guesses, and so are colours.
//
// madison-power: Madison Street Cable Railway, 22nd and Madison. The inscription says 1890. From
// La Roche's picture of 1893 (MOHAI), heights from it, the plan and the 100 feet of the
// chimney from the Sanborn map.
//
// leschi-power: Lake Washington Cable Railway above Leschi Park, from Warner 270: a plain gabled
// house of two floors and two iron stacks. west-seattle-power is after Koch alone, who draws it
// at the foot of his sheet: the brown hall, the spire and the stack are his, the measures are not.
import { register } from "./index.js";
import { corners } from "../build.js";
import { flag, gap, hall, lantern, shelter, tank } from "./works-parts.js";

register("front-street-power", (kit, record, plan) => {
  const ring = plan.q.ring, [A, B, C, D, E, F, G, H] = ring, wide = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const floor2 = 4.7, eave = 8.6, attic = 11.1, paint = "cream", dark = "brown";
  const wall = kit.facade({ on: "clapboard", paint, trim: dark, storeys: 2, first: floor2, window: "tall", foot: "boards", lit: 0.5 });
  const plain = { ...wall, bays: 0 };
  // The front: pavilion, bay, tower, bay, pavilion.
  const pv = wide * 0.155, tw = 3.7, bay = (wide - 2 * pv - tw) / 2, p = kit.onWall(A, B), cut = (x) => p(x, 0, 0).slice(0, 2);
  const xs = [0, pv, pv + bay, pv + bay + tw, wide - pv, wide];
  kit.wall(cut(xs[0]), cut(xs[1]), attic, { ...wall, storeys: 2, bays: 0 });
  kit.wall(cut(xs[1]), cut(xs[2]), eave, plain);
  kit.wall(cut(xs[2]), cut(xs[3]), attic, plain);
  kit.wall(cut(xs[3]), cut(xs[4]), eave, plain);
  kit.wall(cut(xs[4]), cut(xs[5]), attic, plain);
  // Windows of the upper floor, one over the other below where there are any.
  const upper = kit.facade({ ...wall, storeys: 1, first: 0, foot: "boards", bays: 1 });
  const row = (x0, x1, n, z, high, g = upper) => kit.wall(p(x0, 0, 0.03).slice(0, 2), p(x1, 0, 0.03).slice(0, 2), high, { ...g, bays: n }, { from: z, foot: 0 });
  row(xs[0] + 0.5, xs[1] - 0.5, 1, floor2 + 0.1, 3.1);
  row(xs[1] + 0.4, xs[2] - 0.4, 2, floor2 + 0.1, 3.1);
  row(xs[3] + 0.4, xs[4] - 0.4, 2, floor2 + 0.1, 3.1);
  row(xs[4] + 0.5, xs[5] - 0.5, 1, floor2 + 0.1, 3.1);
  row(xs[0] + 0.5, xs[1] - 0.5, 1, 0.35, 3.2);
  row(xs[3] + 1.3, xs[4] - 0.7, 3, 0.35, 3.2);
  row(xs[4] + 0.5, xs[5] - 0.5, 1, 0.35, 3.2);

  // The other sides. The south side has a pavilion at each end and four windows between them.
  const south = Math.hypot(H[0] - A[0], H[1] - A[1]), s = kit.onWall(H, A), on = (x) => s(x, 0, 0).slice(0, 2), sp = south * 0.155;
  kit.wall(on(0), on(sp), attic, { ...wall, bays: 1, storeys: 2 }, {});
  kit.wall(on(sp), on(south - sp), eave, { ...wall, bays: 4 });
  kit.wall(on(south - sp), on(south), attic, { ...plain });
  kit.wall(s(south - sp + 0.5, 0, 0.03).slice(0, 2), s(south - 0.5, 0, 0.03).slice(0, 2), 3.1, { ...upper, bays: 1 }, { from: floor2 + 0.1, foot: 0 });
  kit.wall(s(south - sp + 0.5, 0, 0.03).slice(0, 2), s(south - 0.5, 0, 0.03).slice(0, 2), 3.2, { ...upper, bays: 1 }, { from: 0.35, foot: 0 });
  for (const [a, b, n] of [[B, C, 2], [C, D, 2], [D, E, 5], [E, F, 0], [F, G, 0], [G, H, 6]]) kit.wall(a, b, eave, { ...wall, bays: n });
  kit.flat(ring, eave + 0.15, "tarroof/tar");

  // The main cornice, dentils over a deep frieze, and the panelled parapet on the south side.
  const line = [E, F, G, H];
  kit.cornice(line, eave - 0.75, { high: 1.05, out: 0.5, skin: dark, style: "dentil", closed: false });
  kit.cornice([on(sp), on(south - sp)], eave - 0.75, { high: 1.05, out: 0.55, skin: dark, style: "dentil", closed: false });
  for (const [i, j] of [[1, 2], [3, 4]]) kit.cornice([cut(xs[i]), cut(xs[j])], eave - 0.95, { high: 1.25, out: 0.55, skin: dark, style: "dentil", closed: false });
  kit.cornice([B, C, D, E], eave - 0.75, { high: 1.05, out: 0.5, skin: dark, style: "plain", closed: false });
  const inner = [on(sp), on(south - sp)];
  kit.parapet(inner, eave + 0.25, 1.35, "boards/" + paint, { closed: false, cap: dark, thick: 0.2 });
  kit.fine(() => {
    const q = kit.onWall(...inner, eave + 0.25), l = south - 2 * sp;
    for (let i = 0; i <= 11; i++) kit.bar(q, Math.max(0, (l * i) / 11 - 0.07), Math.min(l, (l * i) / 11 + 0.07), 0, 1.35, 0.06, "plain/" + dark);
  });

  // The pavilions: a frieze of slits under a wide roof, a low rail and a tin hip above.
  function pavilion(x0, v0, w, d) {
    const r = [x0, v0, x0 + w, v0 + d], path = corners(r);
    kit.at({ at: A, turn: (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI }, () => {
      kit.walls(path, attic - eave, plain, { from: eave });
      kit.band(path, eave - 0.3, eave, 0.14, "plain/" + paint);
      kit.band(path, attic - 0.02, attic + 0.18, 0.95, "plain/" + dark);
      kit.band(path, attic - 0.32, attic - 0.02, 0.35, "plain/" + dark, { top: false });
      const deck = attic + 0.18;
      kit.hip([r[0] - 0.5, r[1] - 0.5, r[2] + 0.5, r[3] + 0.5], deck + 0.35, 1.1, { over: 0.05, skin: "tinroof/tin", trim: dark });
      kit.band(path, deck, deck + 0.5, 0.55, "plain/" + paint);
      kit.fine(() => {
        path.forEach((a, i) => {
          const b = path[(i + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), q = kit.onWall(a, b);
          const n = Math.round((l - 1.4) / 0.42);
          kit.bar(q, 0.6, l - 0.6, eave + 0.45, eave + 1.75, 0.02, "plain/" + paint);
          for (let k = 0; k < n; k++) kit.bar(q, 0.72 + ((l - 1.44) * (k + 0.28)) / n, 0.72 + ((l - 1.44) * (k + 0.72)) / n, eave + 0.55, eave + 1.65, 0.05, "plain/" + dark);
          for (const x of [0.22, l - 0.22]) {
            for (const [z0, z1, o] of [[eave + 0.9, eave + 1.35, 0.3], [eave + 1.35, eave + 1.85, 0.55], [eave + 1.85, attic, 0.8]]) kit.bar(q, x - 0.17, x + 0.17, z0, z1, o, "plain/" + dark, { top: false });
            // Pilasters with flutes on the upper floor, quoins on the lower.
            kit.bar(q, x - 0.22, x + 0.22, floor2 + 0.4, eave - 0.3, 0.09, "plain/" + paint);
            for (const o of [-0.1, 0.02, 0.14]) kit.bar(q, x + o - 0.03, x + o + 0.01, floor2 + 1.1, floor2 + 2.5, 0.1, "plain/" + dark);
            for (let z = 0.3; z < floor2 - 0.5; z += 0.42) kit.bar(q, x - 0.2, x + 0.2, z, z + 0.3, 0.07, "plain/" + paint);
          }
          for (let k = 0; k < 4; k++) kit.bar(kit.onWall(a, b), (l * (k + 0.5)) / 4 - 0.25, (l * (k + 0.5)) / 4 + 0.25, deck + 0.14, deck + 0.36, 0.6, "plain/" + dark);
        });
      });
      flag(kit, [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], deck + 1.3, 5.2, { wide: 1.6 });
    });
  }
  pavilion(0, 0, pv, sp);
  pavilion(wide - pv, 0, pv, sp);
  // The one at the west end of the south side stands on the axis of the boiler room.
  {
    const a = Math.atan2(B[1] - A[1], B[0] - A[0]), c = Math.cos(a), n = Math.sin(a), rel = [H[0] - A[0], H[1] - A[1]];
    const u = rel[0] * c + rel[1] * n, v = rel[1] * c - rel[0] * n;
    pavilion(u, v - sp, pv, sp);
  }

  // A course between the floors and a balustrade under the windows of the pavilions.
  const street = [H, A, B];
  kit.band(street, floor2 - 0.15, floor2 + 0.12, 0.12, "plain/" + paint, { closed: false });
  kit.band(street, floor2 + 0.55, floor2 + 0.75, 0.1, "plain/" + paint, { closed: false });
  kit.fine(() => {
    for (const [a, b] of [[on(south - sp), on(south)], [cut(0), cut(pv)], [cut(wide - pv), cut(wide)]]) kit.screen(kit.onWall(a, b)(0.3, floor2 + 0.12, 0.09), kit.onWall(a, b)(pv - 0.3, floor2 + 0.12, 0.09), 0.45, "spindles", dark);
    // Pointed hoods over the windows of the upper floor.
    const hood = (q, x, z) => {
      kit.bar(q, x - 0.62, x + 0.62, z, z + 0.12, 0.17, "plain/" + dark);
      kit.plane([q(x - 0.62, z + 0.12, 0.15), q(x + 0.62, z + 0.12, 0.15), q(x, z + 0.42, 0.15)], "plain/" + dark);
      kit.quad(q(x - 0.62, z + 0.12, 0.17), q(x, z + 0.42, 0.17), q(x, z + 0.42, 0), q(x - 0.62, z + 0.12, 0), "plain/" + dark);
      kit.quad(q(x, z + 0.42, 0.17), q(x + 0.62, z + 0.12, 0.17), q(x + 0.62, z + 0.12, 0), q(x, z + 0.42, 0), "plain/" + dark);
    };
    const up = floor2 + 0.1 + 0.6 + 2.02 + 0.14;
    for (const x of [pv / 2, wide - pv / 2]) hood(p, x, up);
    for (const [l, r] of [[xs[1] + 0.4, xs[2] - 0.4], [xs[3] + 0.4, xs[4] - 0.4]]) for (const t of [0.25, 0.75]) hood(p, l + (r - l) * t, up);
    hood(s, south - sp / 2, up);
    // Pilasters between the bays.
    for (const x of [xs[1] + 0.1, xs[2] - 0.15, xs[3] + 0.15, xs[4] - 0.1]) kit.bar(p, x - 0.13, x + 0.13, 0.3, eave - 0.9, 0.1, "plain/" + dark);
  });

  // The big window with the wheel, and the arched door under the tower.
  const wheel = (xs[1] + xs[2]) / 2, door = (xs[2] + xs[3]) / 2;
  function opening(x, w, h, spokes) {
    const r = w / 2, pts = Array.from({ length: 13 }, (_, i) => p(x + r * Math.cos((i * Math.PI) / 12), h - r + r * Math.sin((i * Math.PI) / 12), 0.05));
    kit.plane([p(x - r, 0.15, 0.05), p(x + r, 0.15, 0.05), ...pts], spokes ? "glass/slate" : "plain/black");
    kit.arch(A, B, { at: x, wide: w, high: h, thick: 0.34, out: 0.16, skin: "plain/" + dark, sides: 14, head: 2 });
    kit.fine(() => {
      for (const k of [-1, 1]) kit.bar(p, x + k * r - (k < 0 ? 0.34 : 0), x + k * r + (k < 0 ? 0 : 0.34), 0, h - r, 0.16, "plain/" + dark);
      kit.bar(p, x - 0.16, x + 0.16, h + 0.1, h + 0.75, 0.26, "plain/" + dark);
      if (!spokes) return;
      const c = [x, h * 0.48];
      for (let i = 0; i < 8; i++) {
        const t = (i * Math.PI) / 4, l = Math.min(h * 0.46, r / Math.max(0.35, Math.abs(Math.cos(t))) - 0.05);
        kit.beam(p(c[0], c[1], 0.12), p(c[0] + l * Math.cos(t), c[1] + l * Math.sin(t), 0.12), 0.06, 0.14, "plain/" + paint, { ends: false });
      }
      kit.bar(p, x - 0.24, x + 0.24, c[1] - 0.24, c[1] + 0.24, 0.2, "plain/" + paint);
      for (const k of [-1, 1]) row(x + k * (r + 0.95) - 0.55, x + k * (r + 0.95) + 0.55, 1, 0.2, 2.6, { ...upper, window: "cottage", top: "cottage" });
    });
  }
  opening(wheel, 2.9, 4.0, true);
  opening(door, 2.1, 3.9, false);
  kit.fine(() => {
    kit.letters("OFFICE", p(door - 1.2, 0, 0).slice(0, 2), p(door + 1.2, 0, 0).slice(0, 2), floor2 - 0.12, 0.42, { ink: "gold", board: "black", out: 0.24 });
    row(door - 0.95, door + 0.95, 1, floor2 + 0.1, 3.1);
    // A relief in a round niche over the window.
    kit.arch(A, B, { at: door, foot: floor2 + 3.1, wide: 1.7, high: 1.55, thick: 0.22, out: 0.2, skin: "plain/" + dark, sides: 12, head: 2 });
  });

  // The clock tower.
  kit.at({ at: A, turn: (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI }, () => {
    const r = [xs[2], -0.12, xs[3], tw - 0.12], path = corners(r), mid = [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], z = attic + 0.35;
    kit.walls(path, attic - eave + 0.2, { ...plain, storeys: 1 }, { from: eave });
    kit.band(path, attic, attic + 0.32, 0.6, "plain/" + dark);
    kit.fine(() =>
      path.forEach((a, i) => {
        const q = kit.onWall(a, path[(i + 1) % 4]);
        for (let k = 0; k < 7; k++) kit.bar(q, 0.55 + (k * (tw - 1.1)) / 7 + 0.1, 0.55 + (k * (tw - 1.1)) / 7 + 0.26, eave + 0.6, attic - 0.35, 0.05, "plain/" + dark);
      }));
    // The four gables with the dials, a pinnacle beside each of them, the steep roof behind.
    const h = tw / 2 - 0.55;
    for (let i = 0; i < 4; i++)
      kit.at({ at: mid, z, turn: i * 90 }, () => {
        const f = -tw / 2 + 0.12;
        kit.wall([-h, f], [h, f], 2.0, "boards/" + paint, { from: 0, foot: 0, gable: 1.35 });
        for (const k of [-1, 1]) {
          kit.quad([k * h, k > 0 ? f : 0, 0], [k * h, k > 0 ? 0 : f, 0], [k * h, k > 0 ? 0 : f, 2.0], [k * h, k > 0 ? f : 0, 2.0], "boards/" + paint);
          kit.plane(k > 0 ? [[h + 0.12, f - 0.12, 1.85], [h + 0.12, 0, 1.85], [0, 0, 3.42], [0, f - 0.12, 3.42]] : [[-h - 0.12, 0, 1.85], [-h - 0.12, f - 0.12, 1.85], [0, f - 0.12, 3.42], [0, 0, 3.42]], "slateroof/slateroof");
        }
        const dial = (rr, y, skin) => kit.plane(Array.from({ length: 20 }, (_, k) => [rr * Math.cos((k * Math.PI) / 10), f - y, 1.35 + rr * Math.sin((k * Math.PI) / 10)]), skin);
        dial(0.98, 0.03, "plain/" + dark);
        dial(0.84, 0.05, "plain/white");
        kit.fine(() => {
          for (let k = 0; k < 12; k++) {
            const t = (k * Math.PI) / 6;
            kit.beam([0.6 * Math.cos(t), f - 0.07, 1.35 + 0.6 * Math.sin(t)], [0.78 * Math.cos(t), f - 0.07, 1.35 + 0.78 * Math.sin(t)], 0.03, 0.06, "plain/black", { ends: false });
          }
          kit.beam([0, f - 0.08, 1.35], [0.32, f - 0.08, 1.62], 0.03, 0.07, "plain/black");
          kit.beam([0, f - 0.09, 1.35], [-0.1, f - 0.09, 2.02], 0.03, 0.05, "plain/black");
          for (const k of [-1, 1]) {
            const e = [k * (h + 0.12), f - 0.02];
            kit.post(e, 0, 2.15, 0.3, "plain/" + paint);
            kit.pyramid(e, 0.34, 2.15, 0.6, { over: 0.06, skin: "plain/" + dark, trim: dark, deep: 0.05 });
            kit.finial(e, 2.7, 0.7, dark);
          }
          for (const k of [-1, 1]) kit.beam([k * (h + 0.1), f - 0.08, 1.88], [0, f - 0.08, 3.46], 0.16, 0.16, "plain/" + dark);
          kit.finial([0, f - 0.05], 3.42, 0.8, dark);
        });
      });
    // A steep hip with its top cut off, and a crown of iron on it.
    const base = tw / 2 - 0.45, top = 0.72, z1 = z + 5.0;
    for (let i = 0; i < 4; i++)
      kit.at({ at: mid, z: 0, turn: i * 90 }, () => {
        kit.plane([[-base, -base, z + 0.4], [base, -base, z + 0.4], [top, -top, z1], [-top, -top, z1]], "slateroof/slateroof");
        kit.fine(() => {
          kit.screen([-top, -top, z1 + 0.1], [top, -top, z1 + 0.1], 0.6, "cresting", "iron");
          kit.finial([-top, -top], z1 + 0.1, 0.9, "iron");
        });
      });
    kit.band(corners([mid[0] - top, mid[1] - top, mid[0] + top, mid[1] + top]), z1 - 0.05, z1 + 0.1, 0.12, "plain/" + dark);
    kit.flat(corners([mid[0] - top, mid[1] - top, mid[0] + top, mid[1] + top]), z1 + 0.1, "tinroof/tin");
    flag(kit, mid, z1 + 0.1, 5.6, { wide: 2.6 });
  });

  // Two iron stacks of the Hazelton boilers and a light over the engine room.
  const q = kit.onWall(H, A);
  for (const [x, o] of [[4.2, 7.2], [6.2, 13.6]]) kit.stack(q(x, 0, -o).slice(0, 2), eave, 14.6, { wide: 1.15, skin: "iron" });
});

register("madison-power", (kit, record, plan) => {
  const ring = plan.q.ring, n = ring.length, [A, B] = ring, wide = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const eave = 5.2, paint = "white", dark = "brown", p = kit.onWall(A, B), cut = (x, o = 0) => p(x, 0, o).slice(0, 2);
  const board = kit.facade({ on: "clapboard", paint, trim: dark, window: "school", foot: "boards", lit: 0.4 });
  // The front has no windows of the common kind. The west side has seven tall ones.
  kit.wall(A, B, eave + 0.2, { ...board, bays: 0 });
  for (let i = 1; i < n; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const west = i === 1;
    kit.wall(a, b, eave, { ...board, bays: west ? 7 : l > 9 ? Math.round(l / 5) : 0 });
  }
  // Behind the parapet two iron roofs, that of the car house and that of the engines.
  const back = Math.max(...ring.map((q) => q[1])), l = A[0], split = l + 13.6, r = B[0], f = A[1];
  const roofs = [[l, split, 1.5], [split, r, 1.9]];
  for (const [u0, u1, rise] of roofs) {
    const m = (u0 + u1) / 2, end = (u) => {
      // Where the lot ends behind this line.
      let far = -1e9;
      for (let i = 0; i < n; i++) {
        const [a, b] = [ring[i], ring[(i + 1) % n]];
        if ((a[0] - u) * (b[0] - u) <= 0 && Math.abs(a[0] - b[0]) > 0.01) far = Math.max(far, a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]));
      }
      return far;
    };
    const [e0, e1, em] = [end(u0 + 0.05), end(u1 - 0.05), end(m)];
    kit.plane([[u0, e0, eave], [u0, f, eave], [m, f, eave + rise], [m, em, eave + rise]], "tinroof/tin");
    kit.plane([[u1, f, eave], [u1, e1, eave], [m, em, eave + rise], [m, f, eave + rise]], "tinroof/tin");
    kit.plane([[u1, e1, eave - 0.02], [u0, e0, eave - 0.02], [m, em, eave + rise]], "boards/" + paint);
  }
  kit.fine(() => kit.eaves([ring[1], ring[2]], eave + 0.05, { trim: paint, deep: 0.2, over: 0.2, closed: false }));

  // Steps of the front, measured from the west corner on the right hand of the viewer.
  const X = (t) => wide * (1 - t), span = (t0, t1) => [X(t1), X(t0)];
  const wallUp = (t0, t1, z0, z1, o) => {
    const [x0, x1] = span(t0, t1);
    kit.wall(cut(x0, o), cut(x1, o), z1 - z0, "clapboard/" + paint, { from: z0 });
    kit.quad(p(x1, z0, o), p(x1, z0, o - 0.35), p(x1, z1, o - 0.35), p(x1, z1, o), "clapboard/" + paint);
    kit.quad(p(x0, z0, o - 0.35), p(x0, z0, o), p(x0, z1, o), p(x0, z1, o - 0.35), "clapboard/" + paint);
    kit.quad(p(x1, z0, o - 0.35), p(x0, z0, o - 0.35), p(x0, z1, o - 0.35), p(x1, z1, o - 0.35), "boards/weathered");
    kit.cornice([cut(x0, o), cut(x1, o)], z1 - 0.75, { high: 0.85, out: 0.4, skin: dark, style: "bracket", every: 0.7, closed: false });
  };
  kit.cornice([A, B], eave - 0.55, { high: 0.6, out: 0.35, skin: dark, style: "dentil", closed: false });
  kit.plane([p(0, eave, 0.45), p(wide, eave, 0.45), p(wide, eave + 1.15, -0.15), p(0, eave + 1.15, -0.15)], "shingles/shingle");
  wallUp(0, 1, eave + 1.0, eave + 1.75, -0.15);
  wallUp(0.14, 0.42, eave + 1.7, eave + 3.0, -0.18);
  wallUp(0.7, 0.93, eave + 1.7, eave + 3.0, -0.18);

  // The middle: the high arch for the cars, the board with the name and the pediment.
  const mid = X(0.57), half = 3.6;
  const [z0, z1] = [eave + 1.3, eave + 4.4];
  kit.bar(p, mid - half, mid + half, 0, z0, 0.3, "clapboard/" + paint);
  const front = 0.3;
  kit.wall(cut(mid - half, front), cut(mid + half, front), z1 - z0, "clapboard/" + paint, { from: z0 });
  for (const k of [-1, 1]) kit.quad(...(k < 0 ? [p(mid - half, z0, -0.5), p(mid - half, z0, front), p(mid - half, z1, front), p(mid - half, z1, -0.5)] : [p(mid + half, z0, front), p(mid + half, z0, -0.5), p(mid + half, z1, -0.5), p(mid + half, z1, front)]), "clapboard/" + paint);
  kit.quad(p(mid + half, z0, -0.5), p(mid - half, z0, -0.5), p(mid - half, z1, -0.5), p(mid + half, z1, -0.5), "boards/weathered");
  kit.pediment(cut(mid - half - 0.45, front), cut(mid + half + 0.45, front), z1 + 0.35, 2.15, { out: 0.45, skin: "shingles/" + paint, trim: dark });
  kit.plane([p(mid + half + 0.4, z1 + 0.35, -0.2), p(mid - half - 0.4, z1 + 0.35, -0.2), p(mid, z1 + 2.5, -0.2)], "boards/weathered");
  kit.cornice([cut(mid - half - 0.1, front), cut(mid + half + 0.1, front)], z1 - 0.55, { high: 0.95, out: 0.45, skin: dark, style: "bracket", every: 0.6, closed: false });
  kit.finial(p(mid, 0, 0.3).slice(0, 2), z1 + 2.55, 1.1, dark);
  const fan = (x, foot, r, o, slats, dark2 = "black") => {
    const pt = (t, q, k = 0) => p(x + q * Math.cos(t), foot + q * Math.sin(t), o + k);
    kit.plane([...Array.from({ length: 15 }, (_, i) => pt((i * Math.PI) / 14, r))], "plain/" + dark2);
    kit.fine(() => {
      for (let i = 0; i < slats; i++) {
        const t0 = ((i + 0.16) * Math.PI) / slats, t1 = ((i + 0.84) * Math.PI) / slats;
        kit.plane([pt(t0, r * 0.45, 0.05), pt(t0, r * 0.97, 0.05), pt((t0 + t1) / 2, r * 1.02, 0.05), pt(t1, r * 0.97, 0.05), pt(t1, r * 0.45, 0.05)], "plain/white");
      }
      kit.arch(A, B, { at: x, foot: foot - 0.01, wide: 2 * r, high: r, thick: 0.24, out: o + 0.12, skin: "plain/" + dark, sides: 14, head: 2 });
    });
  };
  gap(kit, cut(0, front), cut(wide, front), mid, { wide: 4.4, high: 3.75, trim: dark });
  fan(mid, 3.95, 2.05, front + 0.03, 13);
  kit.fine(() => {
    for (const k of [-1, 1]) {
      kit.bar(p, mid + k * (half - 0.25) - 0.3, mid + k * (half - 0.25) + 0.3, 0, z0, front + 0.14, "plain/" + paint);
      kit.bar(p, mid + k * (half - 0.25) - 0.36, mid + k * (half - 0.25) + 0.36, 0, 0.6, front + 0.2, "plain/" + dark);
      kit.bar(p, mid + k * (half - 0.3) - 0.2, mid + k * (half - 0.3) + 0.2, z0 + 0.2, z1 - 0.6, front + 0.1, "plain/" + dark);
    }
    kit.letters("MADISON ST. CABLE RAILWAY CO.", cut(mid - 3.1), cut(mid + 3.1), z0 + 1.45, 0.85, { ink: "white", board: "brown", out: front + 0.09 });
    kit.letters("1890", cut(mid - 1), cut(mid + 1), z0 + 0.55, 0.7, { ink: "white", board: "brown", out: front + 0.09 });
    kit.pediment(cut(mid - 2.6, front), cut(mid + 2.6, front), 6.15, 0.75, { out: 0.35, skin: "plain/" + paint, trim: dark });
  });

  // On each side a door for teams between two broad windows, with a fan light and a gable.
  for (const [t, w] of [[0.25, 10.4], [0.825, 8.2]]) {
    const x = X(t), d = w * 0.36, k = (w - d) / 2;
    gap(kit, A, B, x, { wide: d, high: 3.45, trim: dark });
    kit.fine(() => {
      for (const o of [-0.25, 0.25]) kit.bar(p, x + o * d * 1.9 - d * 0.24, x + o * d * 1.9 + d * 0.24, 0.05, 3.4, 0.08, "boards/" + dark);
      kit.bar(p, x - 0.05, x + 0.05, 0, 3.45, 0.1, "plain/" + dark);
      for (const s of [-1, 1]) {
        const c = x + s * (d / 2 + k / 2), h = k / 2 - 0.12;
        kit.quad(p(c - h, 0.95, 0.04), p(c + h, 0.95, 0.04), p(c + h, 3.45, 0.04), p(c - h, 3.45, 0.04), "glass/slate");
        kit.bar(p, c - h, c + h, 0.1, 0.95, 0.07, "plain/" + dark);
        for (let i = 0; i <= 4; i++) kit.bar(p, c - h + (2 * h * i) / 4 - (i % 2 ? 0.025 : 0.07), c - h + (2 * h * i) / 4 + (i % 2 ? 0.025 : 0.07), 0.95, 3.45, 0.09, "plain/" + dark);
        for (const y of [1.75, 2.6]) kit.bar(p, c - h, c + h, y - 0.025, y + 0.025, 0.08, "plain/" + dark);
      }
      kit.bar(p, x - w / 2 - 0.1, x + w / 2 + 0.1, 3.45, 3.65, 0.16, "plain/" + dark);
      for (const s of [-1, 1]) kit.bar(p, x + s * (d / 2 + 0.15) - 0.2, x + s * (d / 2 + 0.15) + 0.2, 3.65, 5.6, 0.34, "plain/" + dark);
      kit.pediment(cut(x - d / 2 - 0.5), cut(x + d / 2 + 0.5), 5.6, 0.95, { out: 0.65, skin: "plain/" + paint, trim: dark });
    });
    fan(x, 3.75, d / 2 - 0.35, 0.06, 9);
  }

  // The brick chimney of a hundred feet behind the boilers, and the tank house in the yard.
  const ch = record.stack?.[0] ?? [6, back + 2];
  kit.box([ch[0] - 1.9, ch[1] - 1.9, kit.ground(...ch) - 0.3], [ch[0] + 1.9, ch[1] + 1.9, 3.2], "brick/brick");
  kit.stack([ch[0], ch[1]], 3.2, 30, { wide: 3.1 });
  kit.solid(ch[0] - 1.9, ch[1] - 1.9, ch[0] + 1.9, ch[1] + 1.9);
});

register("leschi-power", (kit, record, plan) => {
  const { w, d } = plan.q, f = kit.facade({ on: "clapboard", paint: "white", trim: "white", window: "mill", storeys: 2, first: 4.4, bays: Math.round(d / 4), corners: true, foot: "posts", lit: 0.45 });
  const h = hall(kit, { size: [w, d], high: 7.4, rise: 4.1, along: "v", side: f, end: { ...f, bays: Math.round(w / 4.4), attic: 2 }, trim: "white", over: 0.5 });
  lantern(kit, { u: 0, from: -d * 0.18, to: d * 0.3, z: h.top - 0.55, high: 1.1, wide: 2.6, paint: "white" });
  const [a, b, c] = h.path;
  gap(kit, a, b, w * 0.27, { wide: 3, high: 3.4, trim: "white" });
  gap(kit, a, b, w * 0.72, { wide: 3, high: 3.4, trim: "white" });
  // Two iron stacks side by side, high enough to clear the bluff.
  for (const o of [0, 2.3]) kit.stack([w * 0.18 + o, d * 0.22], 5.5, 25, { wide: 1.05, skin: "iron" });
  shelter(kit, b, c, { z: 4.2, out: 3.2, drop: 0.8, trim: "white" });
});

register("west-seattle-power", (kit, record, plan) => {
  // Koch: a brown hall with five windows, parapets on its ends, a short wing across the ridge
  // and a square tower with a steep roof beside the turntable.
  const { w, d } = plan.q, paint = "brick/pinkbrick", trim = "sandstone", high = 5.6, rise = 4.6;
  const f = kit.facade({ on: "brick", paint: "pinkbrick", trim, storeys: 1, first: high, window: "brick", foot: "stone", lit: 0.4 });
  const tw = 5.2, l = w - tw * 0.55, [a, b, c, e] = [[-w / 2, -d / 2], [-w / 2 + l, -d / 2], [-w / 2 + l, d / 2], [-w / 2, d / 2]];
  kit.wall(a, b, high, { ...f, bays: 5, window: "tall" });
  kit.wall(b, c, high, { ...f, bays: 2 }, { gable: rise });
  kit.wall(c, e, high, { ...f, bays: 5 });
  kit.wall(e, a, high, { ...f, bays: 0 }, { gable: rise });
  kit.gable([a[0], a[1], c[0], c[1]], high, rise, { along: "u", over: 0, skin: "roof/slateroof", trim });
  const slope = (x0, x1, v0, v1, along, z) => {
    // A stone coping that stands above the end of a roof.
    for (const k of [-1, 1]) {
      const [p, q] = along === "u" ? [[x0, v0 + (v1 - v0) * (k < 0 ? 0 : 1), z], [x0, (v0 + v1) / 2, z + rise]] : [[v0 + (v1 - v0) * (k < 0 ? 0 : 1), x0, z], [(v0 + v1) / 2, x0, z + rise]];
      kit.beam([...p.slice(0, 2), p[2] + 0.2], [...q.slice(0, 2), q[2] + 0.2], 0.55, 0.5, "plain/" + trim);
    }
  };
  slope(a[0], 0, -d / 2, d / 2, "u", high);
  slope(b[0], 0, -d / 2, d / 2, "u", high);
  // The high doorway in the west end.
  gap(kit, e, a, d * 0.42, { wide: 3.4, high: 5, trim });
  // The wing behind, higher by its parapet.
  const x = w * 0.16, r = [x - 3.6, 0, x + 3.6, d / 2 + 4];
  kit.walls(corners(r).slice(1, 4), high + 0.6, { ...f, bays: 2 }, { closed: false });
  kit.wall([r[2], r[3]], [r[0], r[3]], high + 0.6, { ...f, bays: 2 }, { gable: 3.6 });
  kit.gable(r, high + 0.6, 3.6, { along: "v", over: 0, skin: "roof/slateroof", trim });
  // The tower, on the corner towards the turntable.
  const at = [w / 2 - tw / 2, -d / 2 + tw / 2 - 0.4], box = corners([at[0] - tw / 2, at[1] - tw / 2, at[0] + tw / 2, at[1] + tw / 2]), top = 12.4;
  kit.walls(box, top, { ...f, storeys: 3, first: 4.1, bays: 1, window: "brickpair" });
  kit.band(box, 8.05, 8.35, 0.16, "plain/" + trim);
  kit.cornice(box, top - 0.4, { high: 0.6, out: 0.4, skin: trim });
  kit.spire(at, tw / 1.55, top + 0.15, 8.8, { sides: 4, over: 0.3, bell: 0.22, skin: "roof/slateroof", finial: 1.9, trim: "iron" });
  kit.fine(() => {
    for (const q of box) {
      kit.box([q[0] - 0.32, q[1] - 0.32, top], [q[0] + 0.32, q[1] + 0.32, top + 1.3], paint);
      kit.pyramid(q, 0.7, top + 1.3, 0.8, { skin: "plain/" + trim, over: 0.05, trim, deep: 0.08 });
    }
  });
  kit.stack([-w * 0.2, d * 0.24], 5, 21, { wide: 1.7, skin: "iron" });
  kit.stack([-w * 0.05, d * 0.3], 5, 13.5, { wide: 0.7, skin: "iron" });
});
