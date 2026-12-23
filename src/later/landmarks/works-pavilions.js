// Pavilions of the parks on Lake Washington.
//
// madison-park-pavilion: from Wilse's picture (Dorpat, December 2013) and Warner's of about
// 1890, with the plan of the Sanborn map of 1893: four pointed corner towers, a lookout
// with a tall roof in the middle, a porch along the front with a walk on top, and a gabled
// entrance of two floors. The word THEATRE on the gables is later and left out.
//
// leschi-pavilion: the plan and the three floors from the map, the turrets at the corners, the
// cross gable and its round windows from Koch, the boards and pale turret roofs from La
// Roche's picture down the hill. Windows and porches between are guesses.
import { register } from "./index.js";
import { corners } from "../build.js";
import { flag } from "./works-parts.js";

// An open stage of posts with a rail and braces, as under the roof of a lookout.
function stage(kit, r, z, high, { trim, each = 3, wide = 0.22, rail = true }) {
  const p = corners(r);
  kit.fine(() => {
    p.forEach((a, i) => {
      const b = p[(i + 1) % 4], on = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let k = 0; k < each; k++) {
        const x = (l * k) / each, [u, v] = on(x, 0, 0);
        kit.box([u - wide / 2, v - wide / 2, z], [u + wide / 2, v + wide / 2, z + high], "plain/" + trim);
        kit.beam(on(x, z + high - 0.9, 0), on(x + 0.85, z + high - 0.05, 0), 0.09, 0.12, "plain/" + trim, { ends: false });
        kit.beam(on(x + l / each, z + high - 0.9, 0), on(x + l / each - 0.85, z + high - 0.05, 0), 0.09, 0.12, "plain/" + trim, { ends: false });
      }
      if (rail) kit.screen(on(0, z, 0), on(l, z, 0), 0.95, "rail", trim);
    });
  });
}

register("madison-park-pavilion", (kit, record, plan) => {
  const { w, d } = plan.q, paint = "sage", trim = "brown", eave = 6.6, porch = 4.2, h = w / 2, k = d / 2, floor = 0.9;
  const f = kit.facade({ on: "shingles", paint, trim, storeys: 1, first: eave, window: "sash", foot: "stone", bays: 7, ground: "same", lit: 0.35 });
  const main = [-h + 0.6, -k + 0.6, h - 0.6, k - 0.6], [a, b, c, e] = corners(main);
  kit.wall(a, b, eave, { ...f, bays: 0 });
  kit.wall(b, c, eave, { ...f, bays: 5 });
  kit.wall(c, e, eave, { ...f, bays: 9 });
  kit.wall(e, a, eave, { ...f, bays: 4 });
  kit.hip(main, eave, 7, { over: 1, skin: "roof/shingle", trim });
  kit.band([a, b, c, e], 3.7, 3.95, 0.12, "plain/" + trim);
  // Bar and lunch room behind, on the side to the street.
  const back = [-6, k - 0.6, 13.5, k + 2.4], q = corners(back);
  kit.wall(q[1], q[2], 4.6, { ...f, bays: 1, first: 4.6 });
  kit.wall(q[2], q[3], 4.6, { ...f, bays: 6, first: 4.6 });
  kit.wall(q[3], q[0], 4.6, { ...f, bays: 1, first: 4.6 });
  kit.lean(back, 4.6, 1.4, { up: "front", skin: "roof/shingle", trim });

  // The four towers: a square room, a skirt of roof, an open stage and a tall flared roof.
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const at = [i * (h - 2.3), j * (k - 2.3)], s = 2.35, r = [at[0] - s, at[1] - s, at[0] + s, at[1] + s], p = corners(r), low = 6.2;
    kit.walls(p, low, { ...f, bays: 1, first: low });
    kit.hip([r[0] - 0.7, r[1] - 0.7, r[2] + 0.7, r[3] + 0.7], low, 1.5, { over: 0.05, skin: "roof/shingle", trim });
    const t = 1.55, o = [at[0] - t, at[1] - t, at[0] + t, at[1] + t];
    kit.walls(corners(o), 1.1, "shingles/" + paint, { from: low + 0.5 });
    stage(kit, o, low + 1.6, 1.15, { trim, each: 2, wide: 0.24, rail: false });
    kit.quad(...corners(o).map((x) => [...x, low + 1.55]), "plain/black");
    kit.spire(at, t * Math.SQRT2, low + 2.75, 7.2, { sides: 4, over: 0.95, bell: 0.13, skin: "roof/shingle", finial: i === j ? 3 : 1, trim });
  }

  // The porch along the front, with a walk and a rail on its roof.
  const [l, r] = [-h + 4.6, h - 4.6], v0 = -k - 3.6, v1 = -k + 0.6, gate = [-8.4, 0.4];
  for (const [u0, u1] of [[l, gate[0]], [gate[1], r]]) {
    kit.box([u0, v0, floor - 0.2], [u1, v1, floor], "deck/plank", { under: true });
    kit.box([u0, v0 - 0.3, porch - 0.25], [u1, v1, porch], "deck/weathered", { under: true });
    kit.quad([u0, v0, -2.5], [u1, v0, -2.5], [u1, v0, floor - 0.2], [u0, v0, floor - 0.2], "boards/" + trim);
    kit.fine(() => {
      const n = Math.round((u1 - u0) / 3.2);
      for (let i = 0; i <= n; i++) {
        const u = u0 + 0.12 + ((u1 - u0 - 0.24) * i) / n;
        kit.post([u, v0], floor, porch - 0.25, 0.2, "plain/" + trim);
        for (const g of [-1, 1]) if ((i || g > 0) && (i < n || g < 0)) kit.beam([u, v0, porch - 1], [u + g * 0.75, v0, porch - 0.3], 0.09, 0.12, "plain/" + trim, { ends: false });
        // Canvas let down between some of the posts.
        if (i < n && kit.chance(0.5)) {
          const x1 = u + (u1 - u0 - 0.24) / n;
          kit.quad([u + 0.1, v0 - 0.55, floor + 1.5], [x1 - 0.1, v0 - 0.55, floor + 1.5], [x1 - 0.1, v0 + 0.02, porch - 0.3], [u + 0.1, v0 + 0.02, porch - 0.3], "plain/cream", { both: true });
        }
      }
      kit.screen([u0, v0, floor], [u1, v0, floor], 0.95, "spindles", trim);
      kit.screen([u0, v0 - 0.2, porch], [u1, v0 - 0.2, porch], 1, "spindles", trim);
    });
    // Windows of the ground floor behind the porch, and a row under the eaves.
    const m = Math.round((u1 - u0) / 3), z = -k + 0.57;
    kit.wall([u0, z], [u1, z], 3.1, { ...f, bays: m, first: 3.1, window: "pair" }, { from: floor, foot: 0 });
    kit.wall([u0, z], [u1, z], 2.2, { ...f, bays: m, first: 2.2, window: "slit", foot: "boards" }, { from: porch + 0.02, foot: 0 });
  }

  // The entrance: a room over broad piers, a balcony with posts and a gable.
  {
    const [u0, u1] = gate, y = -k - 7.2, up = 7.4;
    for (const u of [u0 + 0.7, u1 - 0.7]) for (const v of [y + 0.7, y + 5]) kit.walls(corners([u - 0.7, v - 0.7, u + 0.7, v + 0.7]), porch - 0.2, "shingles/" + paint);
    kit.quad([u0 + 1, v1 - 0.4, floor], [u1 - 1, v1 - 0.4, floor], [u1 - 1, v1 - 0.4, porch - 0.3], [u0 + 1, v1 - 0.4, porch - 0.3], "plain/black");
    kit.arch([u0, y], [u1, y], { at: (u1 - u0) / 2, wide: 5.6, high: porch - 0.35, thick: 0.25, out: 0.06, skin: "plain/" + trim, sides: 10 });
    kit.box([u0, y + 0.1, floor - 0.2], [u1, v1, floor], "deck/plank", { under: true });
    kit.box([u0 - 0.2, y - 0.2, porch - 0.25], [u1 + 0.2, v1, porch], "deck/weathered", { under: true });
    kit.steps([(u0 + u1) / 2, y + 0.1], [0, -1], { wide: 5.6, top: floor });
    const room = corners([u0 + 0.2, y + 3, u1 - 0.2, v1 + 4]);
    const g = { ...f, first: up - porch, foot: "boards" };
    kit.wall(room[0], room[1], up - porch, { ...g, bays: 3, window: "pair" }, { from: porch, foot: 0 });
    kit.wall(room[1], room[2], up - porch, { ...g, bays: 2 }, { from: porch, foot: 0 });
    kit.wall(room[3], room[0], up - porch, { ...g, bays: 2 }, { from: porch, foot: 0 });
    kit.gable([u0, y, u1, -k + 6], up, 2.7, { along: "v", over: 0.5, ends: [0.5, 0], skin: "roof/shingle", trim });
    kit.plane([[u0 + 0.1, y + 0.15, up], [u1 - 0.1, y + 0.15, up], [(u0 + u1) / 2, y + 0.15, up + 2.6]], "scales/" + paint);
    kit.box([u0, y, up - 0.3], [u1, y + 0.2, up], "plain/" + trim, { under: true });
    kit.fine(() => {
      for (let i = 0; i <= 3; i++) {
        const u = u0 + 0.12 + ((u1 - u0 - 0.24) * i) / 3;
        kit.post([u, y + 0.1], porch, up - 0.3, 0.2, "plain/" + trim);
        for (const o of [-1, 1]) if ((i || o > 0) && (i < 3 || o < 0)) kit.beam([u, y + 0.1, up - 1], [u + o * 0.7, y + 0.1, up - 0.35], 0.09, 0.12, "plain/" + trim, { ends: false });
      }
      kit.screen([u0, y, porch], [u1, y, porch], 1, "spindles", trim);
      for (const u of [u0, u1]) kit.screen(u === u0 ? [u, v0, porch] : [u, y, porch], u === u0 ? [u, y, porch] : [u, v0, porch], 1, "spindles", trim);
      kit.beam([(u0 + u1) / 2, y - 0.35, up + 0.2], [(u0 + u1) / 2, y - 0.35, up + 2.7], 0.12, 0.12, "plain/" + trim);
    });
  }

  // The lookout, and the stairs that climb the roof to it.
  const at = [0, -3.9], s = 3.7, base = [at[0] - s, at[1] - s, at[0] + s, at[1] + s], deck = 13;
  kit.walls(corners([base[0], base[1], base[2], base[3]]), deck - 9, "shingles/" + paint, { from: 9 });
  kit.box([base[0] - 0.5, base[1] - 0.5, deck - 0.2], [base[2] + 0.5, base[3] + 0.5, deck], "deck/plank", { under: true });
  stage(kit, [base[0] - 0.2, base[1] - 0.2, base[2] + 0.2, base[3] + 0.2], deck, 2.8, { trim, each: 4 });
  kit.spire(at, s * Math.SQRT2, deck + 2.8, 9, { sides: 4, over: 1.3, bell: 0.07, skin: "roof/shingle", finial: 1.6, trim });
  kit.at({ at: [-11, -k - 1.2], turn: 0 }, () => {
    const flight = ([x0, y0, z0], [x1, y1, z1]) => {
      const l = Math.hypot(x1 - x0, y1 - y0), [n, m] = [(-(y1 - y0) / l) * 0.65, ((x1 - x0) / l) * 0.65], i = Math.round((z1 - z0) / 0.19);
      for (const g of [-1, 1]) {
        kit.beam([x0 + g * n, y0 + g * m, z0 - 0.1], [x1 + g * n, y1 + g * m, z1 - 0.1], 0.08, 0.34, "plain/" + trim);
        kit.beam([x0 + g * n, y0 + g * m, z0 + 0.95], [x1 + g * n, y1 + g * m, z1 + 0.95], 0.09, 0.1, "plain/" + trim);
      }
      kit.fine(() => {
        for (let j = 0; j < i; j++) {
          const t = (j + 0.5) / i, [x, y, z] = [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t];
          kit.beam([x - n, y - m, z], [x + n, y + m, z], 0.28, 0.05, "timber/plank");
          for (const g of [-1, 1]) if (j % 2 === 0) kit.beam([x + g * n, y + g * m, z - 0.1], [x + g * n, y + g * m, z + 0.95], 0.05, 0.05, "plain/" + trim, { ends: false });
        }
      });
    };
    flight([-1.8, 0, porch], [3.2, 3.6, 8.2]);
    kit.box([2.6, 3, 8], [5, 5, 8.2], "deck/plank", { under: true });
    flight([4.2, 4.2, 8.2], [8, 9, deck]);
  });
  // A gable on the south roof slope, and an iron stack.
  const g = [-h + 5.5, -3.2, -h + 13, 3.2];
  kit.wall([g[0], g[3]], [g[0], g[1]], 0.8, { ...f, bays: 0, foot: "boards" }, { from: 8.6, foot: 0, gable: 2.6 });
  kit.gable(g, 9.4, 2.6, { along: "u", over: 0.4, ends: [0.4, 0], skin: "roof/shingle", trim });
  kit.cylinder([-h + 8, k - 4], 7.5, 12.2, 0.4, 0.4, { sides: 10, skin: "plain/iron" });
});

register("leschi-pavilion", (kit, record, plan) => {
  const { w, d } = plan.q, paint = "tan", trim = "brown", high = 10.4, h = w / 2, k = d / 2, rise = 8.2;
  const f = kit.facade({ on: "boards", paint, trim, storeys: 3, first: 3.5, window: "sash", foot: "stone", bays: 5, lit: 0.4, ground: "same" });
  const main = [-h, -k + 1.5, h, k - 1.5], [a, b, c, e] = corners(main);
  kit.wall(a, b, high, { ...f, bays: 7, ground: "door" }, { gable: rise });
  kit.wall(b, c, high, { ...f, bays: 13 });
  kit.wall(c, e, high, { ...f, bays: 4 }, { gable: rise });
  kit.wall(e, a, high, { ...f, bays: 13 });
  kit.gable(main, high, rise, { along: "v", over: 0.8, skin: "roof/shingle", trim });
  // Round windows high in the ends.
  const round = (p, x, z, r) => {
    kit.plane(Array.from({ length: 14 }, (_, i) => p(x + r * Math.cos((i * Math.PI) / 7), z + r * Math.sin((i * Math.PI) / 7), 0.06)), "glass/slate");
    kit.fine(() => {
      for (let i = 0; i < 14; i++) kit.beam(p(x + r * Math.cos((i * Math.PI) / 7), z + r * Math.sin((i * Math.PI) / 7), 0.08), p(x + r * Math.cos(((i + 1) * Math.PI) / 7), z + r * Math.sin(((i + 1) * Math.PI) / 7), 0.08), 0.14, 0.16, "plain/" + trim, { ends: false });
      kit.beam(p(x - r, z, 0.08), p(x + r, z, 0.08), 0.06, 0.06, "plain/" + trim);
      kit.beam(p(x, z - r, 0.08), p(x, z + r, 0.08), 0.06, 0.06, "plain/" + trim);
    });
  };
  round(kit.onWall(a, b), h, high + 2.4, 1);
  round(kit.onWall(c, e), h, high + 2.4, 1);
  // The cross gables, with a pair of large windows under three small ones and a round one.
  for (const s of [-1, 1]) {
    const r = s > 0 ? [0, -8, h + 3, 8] : [-h - 3, -8, 0, 8], p = corners(r), y = s > 0 ? [p[1], p[2]] : [p[3], p[0]], in0 = s > 0 ? [[h, p[1][1]], p[1]] : [p[0], [-h, p[0][1]]], in1 = s > 0 ? [p[2], [h, p[2][1]]] : [[-h, p[2][1]], p[3]];
    kit.wall(...y, high, { ...f, bays: 5 }, { gable: rise * 0.86 });
    for (const [i, j] of [in0, in1]) kit.wall(i, j, high, { ...f, bays: 1 });
    kit.gable(r, high, rise * 0.86, { along: "u", over: 0.6, ends: s > 0 ? [0, 0.6] : [0.6, 0], skin: "roof/shingle", trim });
    round(kit.onWall(...y), 8, high + 2.2, 1);
    // Porches of two floors before the stairs, on both sides of the cross gable.
    for (const v of [-13.5, 13.5]) {
      const u0 = s > 0 ? h : -h - 2.7, u1 = s > 0 ? h + 2.7 : -h, z = [0.6, 3.9, 7.2], out = s > 0 ? u1 : u0;
      for (const t of z.slice(0, 2)) kit.box([u0, v - 4.6, t - 0.2], [u1, v + 4.6, t], "deck/plank", { under: true });
      kit.lean([u0, v - 4.6, u1, v + 4.6], z[2], 0.9, { up: s > 0 ? "left" : "right", skin: "roof/shingle", trim });
      kit.fine(() => {
        for (let i = 0; i <= 4; i++) {
          kit.post([out - s * 0.12, v - 4.5 + (9 * i) / 4], -3, z[2], 0.18, "plain/" + trim);
          if (i < 4) for (const t of z.slice(1)) kit.beam([out - s * 0.12, v - 4.5 + (9 * i) / 4, t - 0.75], [out - s * 0.12, v - 4.5 + (9 * i) / 4 + 0.6, t - 0.25], 0.08, 0.1, "plain/" + trim, { ends: false });
        }
        for (const t of z.slice(0, 2)) kit.screen(s > 0 ? [out, v - 4.6, t] : [out, v + 4.6, t], s > 0 ? [out, v + 4.6, t] : [out, v - 4.6, t], 0.95, "spindles", trim);
      });
    }
  }
  // Turrets at the four corners, with pale pointed roofs.
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const at = [i * (h + 0.6), j * (k - 2.6)], s = 2.7, p = corners([at[0] - s, at[1] - s, at[0] + s, at[1] + s]);
    kit.walls(p, high + 0.6, { ...f, bays: 1, first: 3.5 });
    kit.band(p, high + 0.25, high + 0.6, 0.25, "plain/" + trim);
    kit.spire(at, s * Math.SQRT2, high + 0.6, 7, { sides: 4, over: 0.6, bell: 0.06, skin: "roof/weathered", finial: 2.4, trim });
  }
  kit.belfry({ at: [0, 0], wide: 2.8, from: high + rise - 0.9, high: 2.8, rise: 7, skin: trim });
  flag(kit, [0, -k + 2], high + rise - 0.2, 6, { pole: "plain/white" });
  // Broad steps down to the lake.
  kit.steps([0, -k + 1.4], [0, -1], { wide: 7, rails: "brown" });
});
