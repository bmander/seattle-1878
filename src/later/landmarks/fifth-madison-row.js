// The row of five houses at the south-east corner of Fifth and Madison, 912 to 922 Fifth Avenue, as it was new in 1889.
//
// KI looks at its north side and along its front from the crossing. The camera and the sizes were solved together
// (seattle/fits/fit_fifth_madison.py), and what the solution does not name was read through that camera on the plane of
// its wall. The plan is that of the Sanborn map of 1893. The four houses to the south are alike to a few centimetres, so one is
// drawn and repeated.
// Guessed: the back, the south side, the deck of the roof, the chimneys but the first, what a post hides, that the basement is
// brick, and the paint, for the picture gives only light and dark.
// docs/research/fifth-madison-row.md
//
// u runs south along Fifth from the north-west corner, v east from the front wall, z are elevations of the scene.
import { register } from "./index.js";
import { grow } from "../build.js";
import { door, opening } from "./church-parts.js";
import { onto } from "./public-parts.js";

const LONG = 36.55, DEEP = 9.6, WING = 17.83, SIDE = 5.95;
const FOOT = 4.0, FLOOR = 4.08, FRIEZE = 10.55, EAVE = 11.43, ROOF = 13.01;
const FIRST = 7.92, STEP = 7.24, HOUSES = [0, 1, 2, 3].map((k) => FIRST + STEP * k);
const OUT = 0.28, OVER = 0.44;

register("fifth-madison-row", (kit, record) => {
  const body = record.paint ?? "cream", trim = record.trim ?? "olive", pale = "white", face = "tan";
  const dark = "plain/" + trim, light = "plain/" + pale, roof = "roof/shingle", brick = "brick/darkbrick";
  kit.at({ at: [-record.size[0] / 2, -record.size[1] / 2] }, () => {
    const Z = (z) => z - FLOOR, at = (u, v, z) => [u, v, Z(z)];
    const clap = kit.facade({ on: "clapboard", paint: body, trim, bays: 0, corners: false, belts: false, foot: "brick" });
    const base = kit.facade({ on: "brick", paint: "darkbrick", trim, bays: 0, corners: false, belts: false, foot: "brick" });
    const back = kit.facade({ on: "clapboard", paint: body, trim, storeys: 2, first: 4.15, bays: 2, window: "sash", corners: false, belts: false, foot: "brick", lit: 0.3 });
    const wall = (a, b, z0, z1, skin = clap, more) => kit.wall(a, b, z1 - z0, skin, { from: Z(z0), foot: 0, relief: false, ...more });
    const below = (p) => Math.min(-0.3, kit.ground(...p) - 0.3);
    // A wall under a porch, from the ground up to z.
    const skirt = (a, b, z, skin) => { const low = Math.min(below(a), below(b)); kit.wall(a, b, Z(z) - low, skin, { from: low, foot: 0, relief: false }); };
    const window_ = (a, b, x, sill, head, w, more) => opening(kit, a, b, { x, y: Z(sill), w, h: head - sill, trim, ring: 0.12, bars: [1, 2], lit: 0.25, ...more });
    const bar = (p, x0, x1, z0, z1, out, skin = dark, more) => kit.bar(p, x0, x1, Z(z0), Z(z1), out, skin, more);

    // ---- The walls: a basement of brick under boards, two floors, and a frieze below the eave.
    const wings = HOUSES.map((u) => ({ n: u + 0.86, m: u + 3.2, s: u + 5.45 }));
    const round = [[0, 0], [LONG, 0], [LONG, DEEP], ...[...wings].reverse().flatMap(({ n, m, s }) => [[s, DEEP], [s, 15.4], [m, 15.4], [m, 16.9], [n, 16.9], [n, DEEP]]), [SIDE, DEEP], [SIDE, WING], [0, WING]];
    round.forEach((a, i) => {
      const b = round[(i + 1) % round.length], seen = i === 0 || i === round.length - 1, long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      kit.wall(a, b, Z(FOOT), base, { from: 0, foot: [below(a), below(b)], relief: false });
      wall(a, b, FOOT, i < 2 || i > round.length - 4 ? EAVE : 11.2, seen || long < 3 ? clap : i === 1 ? { ...back, bays: 3 } : back, { relief: !seen && long >= 3 });
    });
    for (const { n, m, s } of wings) {
      // The second floor reaches over the back porch, which is open below.
      wall([s, 15.4], [s, 16.9], 7.2, 11.2);
      wall([s, 16.9], [m, 16.9], 7.2, 11.2);
      kit.flat([[m, 15.4], [m, 16.9], [s, 16.9], [s, 15.4]], Z(7.2), "boards/" + body);
      window_([s, 16.9], [m, 16.9], (s - m) / 2, 8.5, 10.2, 0.85);
      door(kit, [s, 15.4], [m, 15.4], { x: 1.3, y: Z(FLOOR), w: 0.85, h: 2.1, light: 0.3, trim, paint: "brown", ring: 0.1 });
      kit.post([s - 0.08, 16.82], kit.ground(s, 16.9) - 0.2, Z(7.2), 0.14, dark);
      kit.box([m, 15.4, Z(FLOOR) - 0.16], [s, 16.9, Z(FLOOR)], "deck/plank", { under: true });
      kit.steps([s - 0.7, 16.9], [0, 1], { wide: 1.1, top: Z(FLOOR), sides: trim });
      const lid = [[n, DEEP], [s, DEEP], [s, 16.9], [n, 16.9]];
      kit.flat(lid, Z(11.3), "tinroof/tin");
      kit.band(lid, Z(11.05), Z(11.3), 0.18, dark);
    }
    kit.fine(() => {
      // The back stair of the corner house runs along its south wall, as on the map.
      kit.steps([SIDE + 0.6, 13.2], [0, 1], { wide: 1.1, top: Z(FLOOR), sides: trim });
      kit.band(round, Z(FOOT) - 0.1, Z(FOOT) + 0.1, 0.05, dark);
    });

    const front = onto(kit, [0, 0], [LONG, 0]), north = onto(kit, [0, WING], [0, 0]), south = onto(kit, [LONG, 0], [LONG, DEEP]);
    const on = (v) => WING - v; // a place on the north wall by its distance from Fifth
    for (const [p, l] of [[front, LONG], [north, WING], [south, DEEP]]) {
      bar(p, 0, l, FRIEZE, EAVE, 0.03, dark, { ends: false, top: false });
      kit.fine(() => {
        bar(p, 0, l, FRIEZE - 0.04, FRIEZE + 0.05, 0.08, dark, { ends: false });
        for (const x of [0, l - 0.16]) bar(p, x, x + 0.16, FOOT, FRIEZE, 0.04, dark, { top: false, under: false });
      });
    }

    // ---- The bays of the second floor. Each breaks through the eave under a gable whose peak is boarded and pierced.
    // x0 and x1 on the wall, the foot of the box, the peak, the shelf below the pierced boards.
    const bay = (p, x0, x1, { foot, sill, peak, shelf, tran, head, panes, panels = [], front: street = false }) => {
      const mid = (x0 + x1) / 2, q = (x, z, o = OUT) => p(x, Z(z), o), G = 11.22, wide = 0.12;
      // The box, dressed in shingles below the windows and in boards round them.
      const flat = (o) => [p(x0, 0, o).slice(0, 2), p(x1, 0, o).slice(0, 2)], [A, B] = flat(OUT), [a, b] = flat(0);
      const under = kit.facade({ on: street ? "clapboard" : "shingles", paint: street ? body : face, trim, bays: 0, corners: false, belts: false });
      for (const [m, n] of [[a, A], [A, B], [B, b]]) {
        wall(m, n, foot, sill - 0.08, under);
        wall(m, n, sill - 0.08, G, kit.facade({ on: "boards", paint: trim, trim, bays: 0, corners: false, belts: false }));
      }
      kit.plane([q(x0, foot, 0), q(x1, foot, 0), q(x1, foot), q(x0, foot)], dark);
      kit.fine(() => {
        bar(p, x0 - 0.1, x1 + 0.1, sill - 0.14, sill - 0.04, OUT + 0.1);
        bar(p, x0 - 0.08, x1 + 0.08, foot - 0.08, foot + 0.05, OUT + 0.1);
        bar(p, x0 - 0.03, x1 + 0.03, G - 0.05, G + 0.06, OUT + 0.08);
        for (const [l, r] of panels) {
          kit.quad(q(l, sill, OUT + 0.01), q(r, sill, OUT + 0.01), q(r, tran - 0.06, OUT + 0.01), q(l, tran - 0.06, OUT + 0.01), "plain/" + body);
          kit.quad(q(l, tran + 0.06, OUT + 0.01), q(r, tran + 0.06, OUT + 0.01), q(r, head + 0.08, OUT + 0.01), q(l, head + 0.08, OUT + 0.01), "plain/" + body);
          for (let z = sill + 0.12; z < head - 0.35; z += 0.17) if (Math.abs(z + 0.2 - tran) > 0.28) kit.beam(q(l, z, OUT + 0.012), q(r, z + 0.38, OUT + 0.012), 0.012, 0.02, dark, { ends: false });
        }
      });
      for (const [l, r] of panes) {
        window_(A, B, (l + r) / 2 - x0, sill + 0.02, tran - 0.06, r - l, { ring: 0.07, sill: false });
        window_(A, B, (l + r) / 2 - x0, tran + 0.07, head, r - l, { ring: 0.07, sill: false, bars: [1, 1] });
      }
      // The gable: its face, two slopes that run back into the roof, and boards along the edges.
      const e = 0.16, lip = OUT + 0.24, w = (x1 - x0) / 2 + e, back_ = 0.83, low = EAVE - 0.06, slope = (peak - low) / w;
      const line = (z) => (peak - z) / slope; // half its width at a height
      kit.plane([q(mid - line(G) + e, G), q(mid + line(G) - e, G), q(mid + 0.02, peak - 0.1), q(mid - 0.02, peak - 0.1)], "shingles/" + face);
      for (const s of [-1, 1]) {
        const foot_ = q(mid + s * w, low, lip), top = q(mid, peak, lip), end = q(mid, peak, -back_), valley = q(mid + s * w, low, OVER - 0.02);
        kit.plane(s < 0 ? [foot_, top, end, valley] : [top, foot_, valley, end], roof);
        const o = (x, z, d) => q(mid + s * x, z, d), drop = 0.24;
        const edge = [o(w, low, lip), o(0, peak, lip), o(0, peak - drop, lip), o(w, low - drop, lip)];
        kit.plane(s < 0 ? edge.reverse() : edge, dark);
        const soffit = [o(w, low - 0.03, lip), o(0, peak - 0.03, lip), o(0, peak - 0.03, OUT), o(w, low - 0.03, OUT)];
        kit.plane(s < 0 ? soffit : soffit.reverse(), dark);
      }
      kit.fine(() => {
        const hang = OUT + 0.12, h = line(shelf) - 0.1;
        kit.plane([q(mid - h, shelf, hang), q(mid + h, shelf, hang), q(mid, peak - 0.12, hang)], light);
        kit.quad(q(mid - h, shelf, OUT), q(mid + h, shelf, OUT), q(mid + h, shelf, hang), q(mid - h, shelf, hang), dark);
        [[4, 0.13], [2, 0.33], [1, 0.52]].forEach(([n, up]) => {
          bar(p, mid - line(shelf + up + 0.1) + 0.12, mid + line(shelf + up + 0.1) - 0.12, shelf + up + 0.085, shelf + up + 0.105, hang + 0.01);
          for (let i = 0; i < n; i++) {
            const x = mid + (i - (n - 1) / 2) * 0.21;
            for (const [k, skin, o] of [[0.085, dark, 0.004], [0.07, light, 0.008], [0.032, "plain/black", 0.012]])
              kit.quad(q(x - k, shelf + up - k, hang + o), q(x + k, shelf + up - k, hang + o), q(x + k, shelf + up + k, hang + o), q(x - k, shelf + up + k, hang + o), skin);
          }
        });
        kit.beam(q(mid, peak - 0.05, lip - 0.04), q(mid, peak + 0.28, lip - 0.04), 0.05, 0.05, dark);
        const knob = q(mid, peak + 0.3, lip - 0.04);
        kit.lathe(knob.slice(0, 2), [[0, knob[2] - 0.07], [0.07, knob[2]], [0, knob[2] + 0.08]], { sides: 6, skin: dark });
      });
      return [mid - w, mid + w];
    };
    // On Madison: three windows near the corner, two between panels of slanting boards over the shop.
    const cuts = { north: [], front: [], south: [] };
    const flip = (list) => list.map(([a, b]) => [on(b), on(a)]);
    const high = { sill: 8.63, tran: 10.57, head: 11.1, peak: 13.02, shelf: 12.2 };
    cuts.north.push(bay(north, on(13.79), on(10.56), { ...high, foot: 7.85, panes: flip([[11.11, 11.92], [12.23, 13.08]]), panels: flip([[10.62, 10.96], [13.24, 13.72]]) }));
    cuts.north.push(bay(north, on(4.55), on(1.35), { ...high, foot: 7.85, panes: flip([[1.65, 2.24], [2.51, 3.37], [3.65, 4.27]]) }));
    // On Fifth one to each house.
    const three = (u, k = 1) => [[0.26, 0.76], [1.05, 1.65], [1.94, 2.44]].map(([a, b]) => [u + a * k, u + b * k]);
    for (const [u, w] of [[2.99, 2.8], ...HOUSES.map((h) => [h, 2.7])]) cuts.front.push(bay(front, u, u + w, { foot: 8.07, sill: 8.45, tran: 10.26, head: 10.95, peak: 12.77, shelf: 12.0, panes: three(u, w / 2.7), front: true }));
    // Three brackets carry the one near the corner.
    kit.fine(() => {
      for (const v of [4.25, 2.72, 1.5]) {
        const x = on(v), k = 0.09;
        bar(north, x - k, x + k, 7.0, 7.78, 0.07);
        kit.beam(north(x, Z(7.1), 0.08), north(x, Z(7.45), 0.2), 0.16, 0.16, dark);
        kit.beam(north(x, Z(7.42), 0.19), north(x, Z(7.76), 0.27), 0.16, 0.2, dark);
      }
    });

    // ---- The eave with its gutter, between the gables, and brackets on the frieze.
    const runs = (l, list) => { const edge = [0, ...[...list].sort((a, b) => a[0] - b[0]).flat(), l]; return Array.from({ length: edge.length / 2 }, (_, i) => [edge[2 * i], edge[2 * i + 1]]); };
    for (const [p, l, list] of [[front, LONG, cuts.front], [north, WING, cuts.north], [south, DEEP, cuts.south]])
      for (const [a, b] of runs(l, list)) {
        const x0 = a === 0 ? -OVER : a, x1 = b === l ? l + OVER : b;
        bar(p, x0, x1, EAVE - 0.13, EAVE + 0.03, OVER);
        bar(p, x0 + (a ? 0 : 0.07), x1 - (b === l ? 0.07 : 0), EAVE - 0.21, EAVE - 0.13, OVER - 0.07, "plain/" + face);
        kit.fine(() => {
          const n = Math.max(2, Math.round((b - a) / 0.72));
          for (let i = 0; i < n; i++) {
            const x = a + 0.1 + ((b - a - 0.2) * i) / (n - 1), y = (z, o) => p(x, Z(z), o);
            bar(p, x - 0.04, x + 0.04, 10.6, 11.2, 0.07);
            for (const [q, r] of [[[10.66, 0.07], [10.9, 0.12]], [[10.9, 0.12], [11.07, 0.22]], [[11.07, 0.22], [11.17, 0.37]]]) kit.beam(y(...q), y(...r), 0.07, 0.08, dark, { ends: false });
          }
        });
      }

    // ---- The steep roof, the pale board at its upper edge and the iron cresting.
    const plan = [[0, 0], [LONG, 0], [LONG, DEEP], [SIDE, DEEP], [SIDE, WING], [0, WING]], low = grow(plan, OVER), top = grow(plan, -0.87);
    // At its foot the slope stands farther out than the gables, so there it is drawn only between them.
    const CUT = EAVE + 0.25, part = (CUT - EAVE) / (ROOF - EAVE), cut = low.map((p, i) => p.map((c, k) => c + (top[i][k] - c) * part));
    plan.forEach((_, i) => {
      const j = (i + 1) % plan.length, [p, l, list, peak] = i === 0 ? [front, LONG, cuts.front, 12.77] : j === 0 ? [north, WING, cuts.north, 13.02] : [];
      kit.quad(at(...cut[i], CUT), at(...cut[j], CUT), at(...top[j], ROOF), at(...top[i], ROOF), roof);
      if (!p) return kit.quad(at(...low[i], EAVE), at(...low[j], EAVE), at(...cut[j], CUT), at(...cut[i], CUT), roof);
      const out = OVER - (OVER + 0.87) * part;
      for (const [a, b] of runs(l, list)) {
        const near = list[0], lean = (near[1] - near[0]) / 2 / (peak - EAVE + 0.06), in_ = (z) => (z - EAVE + 0.06) * lean + 0.04;
        const x = (z, o) => [a === 0 ? -o : a - in_(z), b === l ? l + o : b + in_(z)], [e, f] = x(EAVE, OVER), [g, h] = x(CUT, out);
        kit.quad(p(e, Z(EAVE), OVER), p(f, Z(EAVE), OVER), p(h, Z(CUT), out), p(g, Z(CUT), out), roof);
      }
    });
    kit.flat(top, Z(13.2), "tinroof/tin");
    kit.band(top, Z(ROOF) - 0.05, Z(ROOF) + 0.03, 0.07, dark);
    kit.band(top, Z(ROOF) + 0.03, Z(13.2), 0.02, light);
    // The eave at the back, which the front does not see.
    kit.band([[LONG, DEEP], [SIDE, DEEP], [SIDE, WING], [0, WING]], Z(EAVE) - 0.2, Z(EAVE), OVER - 0.02, dark, { closed: false });
    const iron = grow(plan, -0.92);
    iron.forEach((a, i) => {
      const b = iron[(i + 1) % iron.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = onto(kit, a, b), n = Math.round(l / 0.62);
      kit.fine(() => {
        for (const z of [13.29, 13.62]) kit.beam(p(0, Z(z)), p(l, Z(z)), 0.025, 0.025, "plain/iron", { ends: false });
        kit.screen(p(0, Z(13.29)), p(l, Z(13.29)), 0.33, "ironrail", "iron");
        for (let k = 1; k < n; k++) {
          const c = p((l * k) / n, Z(13.2));
          kit.beam(c, [c[0], c[1], Z(13.72)], 0.025, 0.025, "plain/iron", { ends: false });
          kit.lathe(c.slice(0, 2), [[0, Z(13.69)], [0.04, Z(13.735)], [0, Z(13.78)]], { sides: 5, skin: "plain/iron" });
        }
        kit.lathe(a, [[0.03, Z(13.2)], [0.03, Z(13.7)], [0.08, Z(13.78)], [0.02, Z(13.86)], [0.06, Z(13.95)], [0, Z(14.12)]], { sides: 6, skin: "plain/iron" });
      });
    });
    kit.chimney([3, 15.97], Z(13.0), Z(14.1), { wide: 0.55, deep: 0.68 });
    for (const u of [FIRST - 0.8, ...HOUSES.slice(1).map((h) => h - 0.8), LONG - 1.6]) kit.chimney([u, 7.2], Z(13.0), Z(14.1), { wide: 0.68, deep: 0.55 });

    // ---- The other windows of the second floor.
    for (const [a, b] of [[14.74, 15.57], [5.92, 6.49]]) window_([0, WING], [0, 0], on((a + b) / 2), 8.6, 10.42, b - a);
    for (const [a, b] of [[7.32, 8.13], [8.23, 9.04]]) window_([0, WING], [0, 0], on((a + b) / 2), 8.6, 10.42, b - a, { ring: 0.1 });
    const street = [[0, 0], [LONG, 0]];
    window_(...street, 1.4, 8.45, 10.36, 0.78);
    for (const u of HOUSES) {
      for (const x of [4.68, 5.44]) window_(...street, u + x, 8.45, 10.36, 0.62, { ring: 0.09 });
      // Below: three tall windows with lights over them, the door under the porch and a narrow window beside it.
      for (const [a, b] of three(u)) { window_(...street, (a + b) / 2, 5.2, 6.62, b - a, { ring: 0.1 }); window_(...street, (a + b) / 2, 6.74, 7.0, b - a, { ring: 0.08, bars: [1, 1], sill: false }); }
      door(kit, ...street, { x: u + 4.36, y: Z(FLOOR), w: 0.9, h: 2.2, light: 0.42, trim, paint: "brown", ring: 0.12 });
      window_(...street, u + 6.05, 5.6, 6.76, 0.42, { ring: 0.09 });
    }
    // The corner house has a door at either end of its porch, 922 and 920.
    for (const [a, b] of three(2.99, 2.8 / 2.7)) { window_(...street, (a + b) / 2, 5.05, 6.55, b - a, { ring: 0.1 }); window_(...street, (a + b) / 2, 6.67, 6.95, b - a, { ring: 0.08, bars: [1, 1], sill: false }); }
    for (const u of [1.55, 6.6]) door(kit, ...street, { x: u, y: Z(FLOOR), w: 0.88, h: 2.2, light: 0.4, trim, paint: "brown", ring: 0.12 });

    // ---- The shop on Madison under the farther bay.
    const N = [[-0.04, WING], [-0.04, 0]], shop = [on(15.03), on(8.69)];
    bar(north, shop[0], shop[1], 4.12, 7.2, 0.03);
    bar(north, shop[0] - 0.12, shop[1] + 0.12, 7.2, 7.46, 0.17);
    for (const [a, b] of flip([[12.83, 14.74], [11.86, 12.47], [9.8, 10.68], [8.84, 9.67]])) {
      const w = b - a, p = (x, z, o) => north(x, Z(z), o);
      opening(kit, ...N, { x: (a + b) / 2, y: Z(4.9), w, h: 2.24, trim, ring: 0, bars: [1, 1], sill: false, lit: 0.2 });
      // When the picture was taken the panes were still covered to above the bar.
      kit.during(0, 1890, () => kit.quad(p(a, 4.9, 0.08), p(b, 4.9, 0.08), p(b, 6.24, 0.08), p(a, 6.24, 0.08), "plain/canvas"));
      kit.fine(() => {
        bar(north, a, b, 5.97, 6.03, 0.09);
        bar(north, a, b, 6.13, 6.17, 0.08);
        for (const x of [a + 0.14, b - 0.14]) if (w > 0.7) bar(north, x - 0.015, x + 0.015, 6.03, 7.14, 0.08);
        bar(north, a - 0.05, b + 0.05, 4.8, 4.9, 0.13);
        bar(north, a + 0.06, b - 0.06, 4.45, 4.7, 0.07, "plain/" + face);
        for (const x of [a, b]) bar(north, x - 0.05, x + 0.05, 4.2, 7.2, 0.1, dark, { top: false, under: false });
      });
    }
    door(kit, ...N, { x: on(11.2), y: Z(4.2), w: 0.72, h: 2.25, light: 0.5, trim, paint: "brown", ring: 0.08 });

    // ---- The porches.
    const post = (u, v, z1 = 6.92) => {
      kit.post([u, v], Z(FLOOR), Z(z1), 0.13, dark);
      kit.fine(() => { kit.post([u, v], Z(FLOOR), Z(5.12), 0.19, dark); kit.post([u, v], Z(5.12), Z(5.2), 0.23, dark); kit.post([u, v], Z(6.0), Z(6.08), 0.18, dark); });
    };
    // Curved boards in the corners of an opening from a to b, above and, for the four like houses, below too.
    const arch = (a, b, { top: z1 = 6.88, foot: z0, wide = 0.75, tall = 0.7 } = {}) => kit.fine(() => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]), p = onto(kit, a, b), w = Math.min(wide, l / 2 - 0.02), M = 6;
      const bend = (s, z, dz, r) => {
        for (let i = 0; i < M; i++) {
          const [g, h] = [i, i + 1].map((k) => (k * Math.PI) / 2 / M), q = (t) => p(s < 0 ? r * (1 - Math.cos(t)) + 0.05 : l - r * (1 - Math.cos(t)) - 0.05, Z(z - dz * (1 - Math.sin(t))), 0);
          kit.beam(q(g), q(h), 0.07, 0.075, light, { ends: false });
        }
      };
      for (const s of [-1, 1]) { bend(s, z1, tall, w); if (z0) bend(s, z0, -0.45, w * 0.62); }
    });
    const spindles = (a, b) => { kit.fine(() => { kit.screen(at(...a, 6.95), at(...b, 6.95), 0.27, "spindles", trim); kit.beam(at(...a, 6.93), at(...b, 6.93), 0.1, 0.09, light); }); };
    const rail = (a, b, z = FLOOR) => kit.rail(a, b, Z(z) + 0.12, { high: 0.8, skin: body });
    const panel = (a, b, z0, z1) => {
      kit.quad(at(...a, z0), at(...b, z0), at(...b, z1), at(...a, z1), "boards/" + body);
      kit.fine(() => kit.beam(at(...a, z1), at(...b, z1), 0.13, 0.07, dark));
    };
    const floor_ = (u0, v0, u1, v1) => {
      kit.box([u0, v0, Z(FLOOR) - 0.2], [u1, v1, Z(FLOOR)], "deck/plank", { under: true });
      kit.fine(() => kit.band([[u0, v1], [u0, v0], [u1, v0], [u1, v1]], Z(FLOOR) - 0.24, Z(FLOOR) - 0.04, 0.04, light, { closed: false }));
      kit.solid(u0, v0, u1, v1);
    };
    const V = -1.73;
    // A flight of steps down to the walk. way is [du, dv], and the walk begins `run` metres on.
    const flight = (u, v, way, wide, run) => {
      const end = [u + way[0] * (run + 0.1), v + way[1] * (run + 0.1)], drop = -kit.ground(...end) + Z(FLOOR), n = Math.max(2, Math.round(drop / 0.185)), rise = drop / n, tread = run / (n - 1), h = wide / 2;
      const p = (x, s, z) => [u + way[0] * x - way[1] * s, v + way[1] * x + way[0] * s, z];
      kit.fine(() => {
        for (let i = 0; i < n; i++) {
          const z = Z(FLOOR) - rise * (i + 1), x = i * tread;
          kit.quad(p(x, -h, z), p(x, h, z), p(x, h, z + rise), p(x, -h, z + rise), "plain/plank");
          if (i < n - 1) kit.quad(p(x, -h, z), p(x + tread + 0.03, -h, z), p(x + tread + 0.03, h, z), p(x, h, z), "deck/plank");
        }
      });
      kit.quad(p(0, -h, Z(FLOOR) - 0.25), p(run, -h, Z(FLOOR) - drop - 0.05), p(run, h, Z(FLOOR) - drop - 0.05), p(0, h, Z(FLOOR) - 0.25), "deck/plank");
      const [c, d] = [p(0, -h, 0), p(run, h, 0)];
      kit.solid(Math.min(c[0], d[0]), Math.min(c[1], d[1]), Math.max(c[0], d[0]), Math.max(c[1], d[1]));
      return { p, h, drop, foot: Z(FLOOR) - drop };
    };

    // The corner house: four posts, a flight before each door, and a hipped roof against the wall.
    const [P0, P1, P2, P3] = [0.3, 2.37, 5.21, 7.1];
    floor_(P0 - 0.12, V - 0.1, P3 + 0.12, 0);
    for (const [a, b] of [[[P0 - 0.06, 0], [P0 - 0.06, V]], [[P0 - 0.06, V], [P3 + 0.06, V]], [[P3 + 0.06, V], [P3 + 0.06, 0]]]) skirt(a, b, FLOOR - 0.2, base);
    for (const u of [P0, P1, P2, P3]) post(u, V);
    for (const [a, b] of [[[P0, 0], [P0, V]], [[P0, V], [P1, V]], [[P1, V], [P2, V]], [[P2, V], [P3, V]], [[P3, V], [P3, 0]]]) { arch(a, b); spindles(a, b); }
    rail([P0, 0], [P0, V]);
    rail([P3, V], [P3, 0]);
    panel([P1, V], [P2, V], 4.22, 5.03);
    kit.quad(at(P2, V + 0.03, 4.22), at(P1, V + 0.03, 4.22), at(P1, V + 0.03, 5.03), at(P2, V + 0.03, 5.03), "boards/" + body);
    const E = 7.28, R = 8.57, o = 0.36, eave = [[P0 - o, 0], [P0 - o, V - o], [P3 + o, V - o], [P3 + o, 0]].map(([u, v]) => at(Math.max(u, 0), v, E)), r0 = at(1.95, 0, R), r1 = at(5.5, 0, R);
    kit.plane([eave[0], eave[1], r0], roof);
    kit.plane([eave[1], eave[2], r1, r0], roof);
    kit.plane([eave[2], eave[3], r1], roof);
    kit.plane([eave[3], eave[2], eave[1], eave[0]].map(([u, v, z]) => [u, v, z - 0.06]), "boards/" + trim);
    kit.band(eave.map((p) => p.slice(0, 2)), Z(E) - 0.14, Z(E) + 0.02, 0.03, dark, { closed: false });
    kit.fine(() => { for (const u of [P0, P1, P2, P3]) kit.beam(at(u, V - 0.02, 7.02), at(u, V - o + 0.03, 7.2), 0.05, 0.06, light); });
    for (const [a, b] of [[P0, P1], [P2, P3]]) {
      const run = 1.8, { p, h, foot } = flight((a + b) / 2, V - 0.1, [0, -1], b - a - 0.1, run);
      kit.fine(() => {
        for (const s of [-h, h]) {
          const newel = p(run + 0.08, s, 0);
          kit.post(newel, foot - 0.15, foot + 1.05, 0.15, dark);
          kit.post(newel, foot + 1.05, foot + 1.1, 0.2, light);
          const up = p(0, s, Z(4.4)), down = p(run + 0.08, s, foot + 0.98), n = 11;
          kit.beam(up, down, 0.07, 0.07, dark);
          kit.beam([up[0], up[1], up[2] - 0.72], [down[0], down[1], down[2] - 0.72], 0.06, 0.07, dark);
          for (let i = 1; i < n; i++) { const m = up.map((c, k) => c + ((down[k] - c) * i) / n); kit.beam([m[0], m[1], m[2] - 0.7], m, 0.035, 0.035, "plain/" + body, { ends: false }); }
        }
      });
    }

    // The other four: a gable to the street over a shed roof, and steps that go down northward behind boarded cheeks.
    const siding = kit.facade({ on: "clapboard", paint: body, trim, bays: 0, corners: false, belts: false });
    for (const u of HOUSES) {
      const n = u + 3.16, s = u + 6.36, l0 = u + 3.49, l1 = u + 5.6, W = -2.85, lip = 0.19, G = 7.23, A = 8.42, gate = u + 5.0;
      floor_(n - 0.1, V - 0.02, s + 0.1, 0);
      floor_(l0, W, l1, V);
      for (const [a, b] of [[[n, 0], [n, V]], [[s, V], [s, 0]]]) {
        skirt(a, b, FLOOR - 0.2, siding);
        arch(a, b, { foot: 5.05 });
        rail(a, b);
      }
      skirt([n, V], [s, V], FLOOR - 0.2, siding);
      for (const a of [n, s]) { post(a, V); post(a, -0.09); }
      arch([n, V], [s, V], { foot: 5.05 });
      for (const [a, b] of [[[n, 0], [n, V]], [[n, V], [s, V]], [[s, V], [s, 0]]]) spindles(a, b);
      panel([gate, V], [s, V], 4.2, 4.92);
      kit.post([gate, V], Z(FLOOR), Z(5.02), 0.13, dark);
      // The landing: boards to the street and to the south over a belt, siding down to the walk.
      for (const [a, b] of [[[l0, W], [l1, W]], [[l1, W], [l1, V]]]) {
        skirt(a, b, FLOOR - 0.1, siding);
        panel(a, b, FLOOR, 4.85);
        panel(b, a, FLOOR, 4.85);
        kit.fine(() => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); bar(onto(kit, a, b), 0, l, 3.9, 4.02, 0.06, dark); });
      }
      for (const c of [[l0, W], [l1, W], [l1, V]]) kit.fine(() => { kit.post(c, Z(3.95), Z(4.95), 0.12, dark); kit.post(c, Z(4.95), Z(5.0), 0.17, light); });
      const run = 2.33, wide = V - W - 0.12, { foot } = flight(l0, (V + W) / 2, [-1, 0], wide, run);
      // The cheeks: siding under a slanting belt, and as high as a rail above it.
      for (const v of [W, V - 0.05]) for (const side of [0, 0.05]) {
        const f = foot - 0.3, q = (x, z) => [l0 - x, v + side, z], pick = (list) => (side ? list : [...list].reverse());
        kit.plane(pick([q(0, f), q(0, Z(3.95)), q(run + 0.1, foot + 0.05), q(run + 0.1, f)]), "clapboard/" + body);
        kit.plane(pick([q(0, Z(3.95)), q(0, Z(4.85)), q(run + 0.1, foot + 0.85), q(run + 0.1, foot + 0.05)]), "boards/" + body);
      }
      kit.fine(() => {
        for (const v of [W + 0.025, V - 0.025]) {
          kit.beam([l0, v, Z(4.87)], [l0 - run - 0.1, v, foot + 0.87], 0.14, 0.06, dark);
          kit.beam([l0, v, Z(3.95)], [l0 - run - 0.1, v, foot + 0.05], 0.09, 0.05, dark);
        }
      });
      // The shed roof falls from the wall to the street. A gable as wide as the porch stands on its front.
      const mid = (n + s) / 2, half = (s - n) / 2 + lip, hang = V - lip, g = (x, v, z) => at(mid + x, v, z);
      kit.quad(g(-half, hang, G), g(half, hang, G), g(half, 0, 8.52), g(-half, 0, 8.52), roof);
      kit.plane([g(-half, 0, G), g(-half, hang, G), g(-half, 0, 8.5)], "shingles/" + face);
      kit.plane([g(half, hang, G), g(half, 0, G), g(half, 0, 8.5)], "shingles/" + face);
      kit.plane([g(-half, 0, G), g(half, 0, G), g(half, hang, G), g(-half, hang, G)].reverse(), "boards/" + trim);
      for (const k of [-1, 1]) {
        const slope = [g(k * half, hang - 0.05, G), g(0, hang - 0.05, A + 0.06), g(0, 0, A + 0.1)];
        kit.plane(k < 0 ? slope : slope.reverse(), roof);
      }
      kit.plane([g(-half, hang, G), g(half, hang, G), g(0, hang, A)], "plain/" + body);
      kit.fine(() => {
        const p = (x, z, d) => g(x, hang - d, z), R = 0.4, M = 10;
        // A round-headed hole in the gable, with a pale edge.
        const hole = [[R, 7.32], ...Array.from({ length: M + 1 }, (_, i) => [R * Math.cos((Math.PI * i) / M), 7.5 + R * Math.sin((Math.PI * i) / M)]), [-R, 7.32]];
        kit.plane(hole.map(([x, z]) => p(x, z, 0.012)), "plain/black");
        for (let i = 1; i < hole.length; i++) kit.beam(p(hole[i - 1][0], hole[i - 1][1], 0.02), p(hole[i][0], hole[i][1], 0.02), 0.05, 0.05, light, { ends: false });
        kit.beam(p(-half - 0.04, G, 0.04), p(half + 0.04, G, 0.04), 0.12, 0.1, light);
        for (const k of [-1, 1]) {
          kit.beam(p(k * half, G + 0.04, 0.05), p(0, A + 0.02, 0.05), 0.1, 0.1, dark, { ends: false });
          kit.beam(g(k * half, hang, G + 0.02), g(k * half, 0, 8.52), 0.08, 0.16, dark);
        }
      });
    }

    // ---- A pole with one short arm at the corner, a little lower than the eave.
    const foot = kit.ground(-3.63, -3.92), tip = foot + 7.7;
    kit.beam([-3.63, -3.92, foot - 0.2], [-3.63, -3.92, tip], 0.24, 0.24, "plain/plank");
    kit.fine(() => kit.beam([-4.33, -3.8, tip - 0.35], [-2.93, -3.8, tip - 0.35], 0.09, 0.11, "plain/plank"));

    // ---- Young trees stood along both walks in 1889, each tied to a white frame like a ladder.
    kit.during(0, 1892, () => kit.fine(() => {
      for (const [u, v, way] of [[-5.19, 2.55, 0], [-3.1, -2.66, 0.8], [-6.47, 7.99, 0], [-6.8, 14.56, 0]]) {
        const z = kit.ground(u, v) - 0.05, c = Math.cos(way), d = Math.sin(way), p = (x, h) => [u - x * d, v + x * c, z + h];
        for (const s of [-1, 1]) kit.beam(p(s * 0.37, 0), p(s * 0.2, 1.62), 0.09, 0.09, light);
        for (const h of [0.35, 0.95, 1.6]) kit.beam(p(-0.37 + h * 0.1, h), p(0.37 - h * 0.1, h), 0.05, 0.1, light);
      }
    }));
  });
});
