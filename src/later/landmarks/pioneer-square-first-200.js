// First Avenue South between Main and Washington Street and the Terry Block beyond: the row at
// 201 to 213 on the west side, 204 on the east side. All after one photograph, Asahel Curtis 2042 of 1902, letter KA.
//
// Its camera is solved against the map of 1893, and the fronts were drawn flat from it, so the heights and the
// widths of piers and windows here are measured to about 0.2 m. The shops lie in the dark there or behind awnings, and
// so do the fronts on Washington Street beyond the first bay. Those are guesses, as are colors and all backs.
// Heights count from the walk at the row, 49.7 m below the zero of the map.
import { register } from "./index.js";
import { BRICK, DARK, ROCK, SAND, angle, pier, shell, side, steps } from "./pioneer-square-parts.js";
import { Front, blank, rear, ringOf, roofOver, shop, wins } from "./street-front.js";

// 213, the Waco House: three bays between piers. Only the north half is in view.
register("ps-waco-house", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b] = ring, EAVE = 13.6;
  const f = new Front(kit, a, b, { levels: [0, 5.6, 9.6, EAVE], skin: DARK, stone: SAND, wood: "brown", high: 15.2 });
  const row = (w) => [wins(1, { w, h: 2.7, sill: 0.5, across: 2, lintel: true, ledge: false }), wins(1, { w, h: 2.6, sill: 0.7, across: 2, lintel: true, ledge: false })];
  f.bays([[0.65, [blank(), blank(), blank()]], [2.3, [shop({ h: 4.7, door: null }), ...row(2.2)]], [0.6, [blank(), blank(), blank()]], [2.2, [shop({ h: 4.7 }), ...row(2.1)]], [0.6, [blank(), blank(), blank()]], [2.3, [shop({ h: 4.7, door: null }), ...row(2.2)]], [0.65, [blank(), blank(), blank()]]]);
  f.rect(0, f.l, EAVE, 15.2, DARK);
  kit.cornice([a, b], 14.1, { high: 0.9, out: 0.6, skin: "brown", style: "bracket", every: 0.75, closed: false });
  kit.fine(() => {
    f.course(5.1, 5.6, 0.3, "plain/brown");
    f.course(9.95, 10.2, 0.1);
    f.course(13.4, 13.6, 0.12, DARK);
    for (const i of [0, 2, 4, 6]) f.bar(f.x[i] + 0.05, f.x[i + 1] - 0.05, 5.6, 13.9, 0.12, DARK, { under: false });
    // The board of the Snohomish House hangs across the walk, read in 1902.
    kit.letters("SNOHOMISH", f.at(5), f.at(8.4), 9.4, 0.5, { ink: "white", board: "brown", out: 0.2, font: 1 });
    kit.letters("FURNISHED ROOMS", f.at(5), f.at(8.4), 8.92, 0.42, { ink: "white", board: "brown", out: 0.2, font: 1 });
  });
  shell(kit, ring, 15, "brick");
  roofOver(kit, ring, 14.2, { parapet: 1, lights: [[0, 3, 2.2, 5]], chimneys: [[-4.1, -4, 2]] });
});

// 211, the Weaver: a wide bay between two narrow ones, a gable over it, and four posts on the parapet.
register("ps-the-weaver", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b] = ring, EAVE = 14.4, TOP = 15.7;
  const f = new Front(kit, a, b, { levels: [0, 5.7, 9.4, EAVE], skin: BRICK, stone: SAND, wood: "brown", high: TOP });
  const pair = (w, n) => [wins(1, { w, h: 2.75, sill: 0.4, across: n, posts: n, lintel: true, ledge: false }), wins(1, { w, h: 2.75, sill: 0.65, across: n, posts: n, lintel: true, ledge: false })];
  const low = (o) => shop({ h: 4.55, wood: "white", ...o }), p = [blank(), blank(), blank()];
  f.bays([[0.65, p], [2, [low({ door: null }), ...pair(1.95, 1)]], [0.45, p], [3.2, [low({ door: 0.5 }), ...pair(3.15, 2)]], [0.55, p], [1.95, [low({ door: null }), ...pair(1.9, 1)]], [0.3, p]]);
  f.rect(0, f.l, EAVE, TOP, BRICK);
  const mid = (f.x[3] + f.x[4]) / 2;
  kit.cornice([a, b], EAVE, { high: 1, out: 0.6, skin: "brown", style: "bracket", every: 0.6, closed: false });
  kit.pediment(f.at(mid - 2, 0), f.at(mid + 2, 0), 15.4, 1.6, { out: 0.45, skin: "brown", trim: "sandstone" });
  for (const x of [0.4, 2.6, 6.6, 8.75]) pier(kit, f, x, 15.2, 16.4, 0.6, BRICK, SAND);
  kit.fine(() => {
    kit.finial(f.at(mid, 0.3), 16.95, 0.8, "sandstone");
    f.course(5.55, 5.75, 0.45, "plain/brown");
    f.course(4.95, 5.55, 0.2, "plain/white");
    f.course(4.7, 4.9, 0.32, "plain/white");
    f.course(9.45, 9.6, 0.16);
    f.course(9.6, 9.95, 0.05, "plain/terracotta");
    f.row(0.1, f.l - 0.1, 13.15, 0.14, 0.1, "plain/terracotta", { every: 0.3 });
    // Short pilasters in the frieze stand over the piers.
    for (const x of [f.x[1] - 0.25, f.x[2] + 0.2, f.x[4] + 0.25, f.x[6] + 0.1]) f.bar(x - 0.22, x + 0.22, 13.3, 14.4, 0.12, SAND);
    for (const i of [0, 2, 4, 6]) f.bar(f.x[i] + 0.04, f.x[i + 1] - 0.04, 5.75, 13.1, 0.12, BRICK, { under: false });
  });
  shell(kit, ring, TOP - 0.2, "brick");
  roofOver(kit, ring, 14.6, { parapet: 1, lights: [[0, 2, 2.2, 5]], chimneys: [[-4, 3, 2.2], [4, -6, 2.4]] });
});

// 209: a pale smooth front with two wide windows on a floor, set to the south, under a deep frieze.
register("ps-209-first-south", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b] = ring, EAVE = 13.9, TOP = 15.2, PALE = "plain/sandstone";
  const f = new Front(kit, a, b, { levels: [0, 5.3, 9.2, EAVE], skin: PALE, stone: SAND, wood: "brown", high: TOP, deep: 0.35 });
  const win = (sill, h) => wins(1, { w: 2.25, h, sill, across: 2, up: 2, lintel: true }), up = [win(0.4, 2.5), win(0.5, 2.5)];
  f.bays([[0.5, [blank(ROCK), blank(), blank()]], [2.55, [shop({ h: 4.4, door: null }), ...up]], [1.3, [shop({ h: 4.4, w: 1.1, door: null }), blank(), blank()]], [2.55, [shop({ h: 4.4 }), ...up]], [2, [shop({ h: 4.4, w: 1.4, door: null }), blank(), blank()]]]);
  f.rect(0, f.l, EAVE, TOP, "plain/sandstone");
  kit.cornice([a, b], 14.4, { high: 0.8, out: 0.5, skin: "sandstone", style: "dentil", closed: false });
  kit.fine(() => {
    f.course(4.7, 5.25, 0.25, "plain/brown");
    f.course(13.85, 14.05, 0.14);
    f.bar(8, 8.65, 5.3, 13.9, 0.14, PALE, { under: false });
    f.awning(5, 8.6, 4.3, 1.8);
  });
  shell(kit, ring, TOP - 0.2, "brick");
  roofOver(kit, ring, 14.1, { parapet: 1, lights: [[0, 2, 2.2, 5]] });
});

// 205 and 207, the Skagit Building or Famous House: three bays with slender posts in them, a heavy cornice
// and tall posts at the ends of the parapet.
register("ps-skagit-building", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b] = ring, EAVE = 13.4, TOP = 16;
  const f = new Front(kit, a, b, { levels: [0, 5.2, 9.2, EAVE], skin: DARK, stone: SAND, wood: "maroon", high: TOP });
  const three = (w) => [wins(1, { w, h: 3.05, sill: 0.45, across: 3, posts: 3, lintel: true, ledge: false }), wins(1, { w, h: 2.75, sill: 0.6, across: 3, posts: 3, lintel: true, ledge: false })], p = [blank(), blank(), blank()];
  f.bays([[0.6, p], [2.1, [shop({ h: 4.4, door: null }), ...three(2.05)]], [0.55, p], [2.6, [shop({ h: 4.4 }), ...three(2.55)]], [0.55, p], [2, [shop({ h: 4.4, door: null }), ...three(1.95)]], [0.6, p]]);
  f.rect(0, f.l, EAVE, TOP, DARK);
  kit.cornice([a, b], 13.3, { high: 1.7, out: 0.7, skin: "brown", style: "bracket", every: 0.8, closed: false });
  for (const x of [0.45, f.l - 0.45]) {
    pier(kit, f, x, 14.8, 17.3, 0.75, DARK, "plain/brown");
    kit.fine(() => kit.finial(f.at(x, 0.1 - 0.37), 17.3, 0.6, "brown"));
  }
  kit.fine(() => {
    f.course(4.7, 5.2, 0.28, "plain/brown");
    f.course(9.35, 9.55, 0.12);
    f.course(8.7, 8.9, 0.08);
    for (const i of [0, 2, 4, 6]) f.bar(f.x[i] + 0.04, f.x[i + 1] - 0.04, 5.2, 13.3, 0.14, DARK, { under: false });
    for (const i of [2, 4]) kit.finial(f.at((f.x[i] + f.x[i + 1]) / 2, -0.1), TOP, 0.7, "brown");
    f.awning(0.6, 5.6, 4.3, 1.8);
  });
  shell(kit, ring, TOP - 0.3, "brick");
  roofOver(kit, ring, 14.7, { parapet: 1.2, lights: [[0, 2, 2.2, 5]] });
});

// 201 and 203, the J. H. Marshall Building: two storeys, twice three arched windows, a deep frieze of brick.
register("ps-marshall-building", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, d] = ring, EAVE = 8.7, TOP = 10.3;
  const look = { levels: [0, 4.6, EAVE], skin: DARK, stone: SAND, wood: "brown", high: TOP, foot: "ashlar/sandstone" };
  const f = new Front(kit, a, b, look), g = new Front(kit, b, c, look), p = [blank(), blank()];
  const win = (pitch) => wins(3, { w: 1.55, pitch, h: 2.85, sill: 0.8, head: 1, ring: 0.22, ringSkin: DARK, course: true, ledge: false }), store = (o) => shop({ h: 3.8, ...o });
  f.bays([[0.6, p], [8.2, [store({ door: 0.4 }), win(2.75)]], [1, p], [8.2, [store({ door: 0.6 }), win(2.75)]], [0.6, p]]);
  g.bays([[0.6, p], [6, [store(), wins(2, { ...win(2.75), n: 2 })]], [0.6, p], ...Array(2).fill([[9.3, [wins(3, { w: 1, h: 1.4, sill: 2.2, pitch: 2.75, head: 1 }), win(2.75)]], [0.6, p]]).flat()]);
  for (const [w, posts] of [[f, [0.45, f.l / 2, f.l - 0.45]], [g, [g.x[2] + 0.3, g.x[4] + 0.3, g.l - 0.4]]]) {
    w.rect(0, w.l, EAVE, TOP, DARK);
    for (const x of posts) pier(kit, w, x, TOP - 0.3, 11, 0.7, DARK, SAND);
    kit.fine(() => {
      w.course(4.15, 4.6, 0.28, "plain/brown");
      w.row(0.1, w.l - 0.1, 8.95, 0.14, 0.12, DARK, { every: 0.32, high: 0.35 });
    });
  }
  kit.cornice([a, b, c], 9.4, { high: 0.8, out: 0.5, skin: "brown", style: "bracket", every: 0.7, closed: false });
  kit.fine(() => f.awning(f.x[3] + 0.3, f.x[4] - 0.3, 3.7, 1.9));
  side(kit, d, a, TOP);
  rear(kit, c, d, TOP - 0.5, { storeys: 2, first: 4.6, cap: 0 });
  roofOver(kit, ring, 9.4, { parapet: 0.8, lights: [[-4, 2, 2.4, 6], [4, 2, 2.4, 6]] });
});

// 204, the Kenyon House of 1902: a pale front of two bays, each a deep recess with three lights, and a bare brick side.
register("ps-kenyon-house", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, d] = ring, EAVE = 14.3, TOP = 15.8;
  const f = new Front(kit, a, b, { levels: [0, 6.1, 10.1, EAVE], skin: SAND, stone: SAND, wood: "brown", high: TOP, deep: 0.6 });
  const win = (w) => [wins(1, { w, h: 3.15, sill: 0.4, across: 3, up: 3, posts: 3, ledge: false }), wins(1, { w, h: 3, sill: 0.3, across: 3, up: 3, posts: 3, ledge: false })], p = [blank(BRICK), blank(), blank()];
  f.bays([[1.5, p], [3.35, [shop({ h: 4.9, deep: 0.3, door: 0.8 }), ...win(3.05)]], [0.9, p], [2.9, [shop({ h: 4.9, deep: 0.3 }), ...win(2.65)]], [0.55, [blank(BRICK), blank(BRICK), blank(BRICK)]]]);
  f.rect(0, f.l, EAVE, TOP, BRICK);
  pier(kit, f, f.l - 0.32, TOP - 0.2, 16.6, 0.66, BRICK, "plain/terracotta");
  kit.fine(() => {
    f.course(5.2, 6.1, 0.2, "plain/brown");
    for (const y of [10.25, 13.95]) f.bar(1.2, f.x[4], y, y + 0.16, 0.16, SAND);
    for (const x of [1.15, 5.3]) f.bar(x - 0.27, x + 0.27, 6.1, 14.3, 0.16, SAND, { under: false });
    // The brick steps out below the cornice.
    for (const [y, o, e] of [[14.5, 0.1, 0.3], [14.8, 0.2, 0.3], [15.1, 0.3, 0.3]]) f.row(0.9, f.x[4], y, 0.15, o, BRICK, { every: e, high: 0.25 });
    f.bar(0.6, f.x[4], 15.4, TOP, 0.4, "plain/brown");
    f.awning(1.4, 8.4, 3.6, 1.9);
    kit.letters("KENYON HOUSE", f.at(5.4), f.at(9), 2.95, 0.42, { ink: "white", board: "maroon", out: 1.2, font: 1 });
    kit.letters("ROOMS 25", f.at(5.4), f.at(9), 2.5, 0.42, { ink: "white", board: "maroon", out: 1.2, font: 1 });
  });
  steps(kit, f, f.x[1] + 2.2, 1.6);
  steps(kit, f, (f.x[3] + f.x[4]) / 2, 1.6);
  side(kit, b, c, TOP - 0.2);
  side(kit, d, a, TOP - 0.2);
  rear(kit, c, d, TOP - 0.4, { storeys: 3, first: 6.1, cap: 0 });
  // Plates of iron on the ends of the beams, and what is painted and pasted on the wall.
  const wall = kit.onWall(b, c);
  kit.fine(() => {
    for (const y of [5.3, 9.3, 13.5]) for (let x = 1.1; x < 15; x += 1.35) kit.bar(wall, x - 0.05, x + 0.05, y, y + 0.55, 0.05, "plain/iron");
    kit.letters("CIGAR FACTORY", wall(1, 0, 0).slice(0, 2), wall(5.2, 0, 0).slice(0, 2), 3.35, 0.45, { ink: "white", board: "brick", out: 0.03, font: 1 });
    kit.letters("OWL", wall(0.4, 0, 0).slice(0, 2), wall(2.2, 0, 0).slice(0, 2), 1.75, 0.6, { ink: "black", board: "canvas", out: 0.04, font: 1 });
    kit.letters("CIGAR", wall(0.4, 0, 0).slice(0, 2), wall(2.2, 0, 0).slice(0, 2), 0.2, 0.4, { ink: "canvas", board: "black", out: 0.04, font: 1 });
  });
  roofOver(kit, ring, 14.8, { parapet: 0.9, lights: [[0, 1, 2, 4]] });
});

// The Terry Block: four bays on First Avenue South, an entresol under round arches between the shops and
// the second floor, pairs of windows, blind arches above those of the third floor, a parapet of pierced brick
// and a post with a pointed cap at the corner.
register("ps-terry-block", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b, c, d] = ring, EAVE = 19.4, TOP = 21.2, BELT = 9.6;
  const look = { levels: [0, 4.7, BELT, 13.6, EAVE], skin: BRICK, stone: SAND, foot: "ashlar/sandstone", wood: "brown", high: TOP };
  const arch = wins(1, { w: 4.1, h: 4, sill: 0.05, head: 2, across: 3, up: 2, posts: 3, ring: 0.4, ringSkin: BRICK, label: true, labelSkin: "plain/terracotta", ledge: false });
  const pair = [arch, wins(2, { w: 1.6, pitch: 2.35, h: 2.65, sill: 0.3, lintel: "long" }), wins(2, { w: 1.55, pitch: 2.35, h: 2.55, sill: 0.5, lintel: true })], p = [blank(ROCK), blank(), blank(), blank()];
  const front = new Front(kit, a, b, look), side2 = new Front(kit, b, c, look);
  front.bays([[0.35, p], ...Array(4).fill([5.7, [shop({ h: 4, w: 4.7 }), ...pair]]), [0.75, p]]);
  side2.bays([[0.75, p], [5.2, [shop({ h: 4, w: 4.6, door: null }), ...pair]], ...Array(4).fill([5.45, [wins(2, { w: 1.2, h: 1.5, sill: 2, pitch: 2.35, lintel: true }), ...pair]]), [5.7, [shop({ h: 4, w: 4.7 }), ...pair]], [0.45, p]]);
  for (const f of [front, side2]) {
    f.rect(0, f.l, EAVE, TOP, BRICK);
    const edges = f.x.slice(1, -1), mids = edges.slice(1).map((x, i) => (x + edges[i]) / 2);
    kit.fine(() => {
      f.course(4.15, 4.65, 0.22, "plain/brown");
      f.course(9.3, BELT, 0.2);
      f.course(9.62, 9.8, 0.1, "plain/terracotta");
      f.course(16.45, 16.65, 0.12, "plain/terracotta");
      f.row(0.1, f.l - 0.1, 16.2, 0.14, 0.1, BRICK, { every: 0.34, high: 0.24 });
      // The piers between the arches have capitals, and the brick above is set with small knobs.
      for (const x of edges) {
        f.bar(Math.max(0, x - 0.55), Math.min(f.l, x + 0.55), 0, 4.7, 0.16, ROCK, { under: false });
        f.bar(Math.max(0, x - 0.65), Math.min(f.l, x + 0.65), 4.7, 5.05, 0.3, SAND);
        for (let i = 0; i < 6; i++) for (let k = 0; k < 5 - Math.abs(i - 5) * 0.4; k++) for (const s of k ? [-1, 1] : [1]) {
          const y = 7.2 + i * 0.36, far = k * 0.36;
          if (far < 0.35 + (y - 7) ** 2 * 0.28 && x + s * far > 0.1 && x + s * far < f.l - 0.1) f.bar(x + s * far - 0.06, x + s * far + 0.06, y - 0.06, y + 0.06, 0.05, "plain/terracotta");
        }
      }
      for (const m of mids) for (const s of [-1, 1]) {
        kit.arch(f.a, f.b, { at: m + s * 1.175, foot: 16.65, wide: 1.55, high: 1.55, thick: 0.26, out: 0.1, skin: BRICK, sides: 8, head: 2 });
        kit.arch(f.a, f.b, { at: m + s * 1.175, foot: 16.65, wide: 0.75, high: 0.9, thick: 0.12, out: 0.05, skin: "plain/terracotta", sides: 6, head: 2 });
      }
      // The parapet is pierced with short slits in three rows.
      for (let r = 0; r < 3; r++) f.row(0.9, f.l - 0.9, 20 + r * 0.32, 0.26, 0.02, "plain/black", { every: 0.52, high: 0.13 });
      f.course(TOP - 0.18, TOP + 0.05, 0.14, "plain/terracotta");
    });
  }
  kit.cornice([a, b], 18.6, { high: 0.85, out: 0.55, skin: "terracotta", style: "corbel", closed: false });
  kit.cornice([b, c], 18.6, { high: 0.85, out: 0.3, skin: "terracotta", style: "corbel", closed: false });
  // The posts, the tall one at the corner.
  const at = front.at(front.l - 0.75, -0.6), k = front.at(0.6, -0.5);
  for (const [q, w, z] of [[at, 1.5, 21.9], [k, 1, 21.7]]) kit.at({ at: q, z: 0, turn: angle(a, b) }, () => {
    kit.box([-w / 2 - 0.05, -w / 2 - 0.05, EAVE], [w / 2 + 0.05, w / 2 + 0.05, z], BRICK);
    kit.box([-w / 2 - 0.2, -w / 2 - 0.2, z], [w / 2 + 0.2, w / 2 + 0.2, z + 0.2], "plain/terracotta");
    kit.pyramid([0, 0], w + 0.35, z + 0.2, w * 0.62, { skin: "plain/terracotta", over: 0 });
  });
  for (const x of front.x.slice(1, -1).map((x, i, all) => (i < all.length - 1 ? (x + all[i + 1]) / 2 : 0)).filter(Boolean)) steps(kit, front, x, 1.8);
  kit.fine(() => {
    kit.letters("ATLANTIC", side2.at(0.6), side2.at(5.4), 12.75, 1, { ink: "black", board: "white", out: 0.16, font: 1 });
    kit.letters("ATLANTIC", front.at(front.l - 7.5), front.at(front.l - 0.3), 12.75, 1, { ink: "black", board: "white", out: 0.16, font: 1 });
    front.awning(front.x[1] + 0.4, front.x[2] - 0.4, 3.8, 1.9);
    front.awning(front.x[3] + 0.4, front.x[4] - 0.4, 3.8, 1.9);
  });
  rear(kit, c, d, TOP - 0.8, { storeys: 4, first: 5, cap: 0 });
  side(kit, d, a, TOP - 0.6);
  roofOver(kit, ring, 19.6, { parapet: 0.9, lights: [[-5, 0, 3, 8], [5, 0, 3, 8]], huts: [[0, 9, 3, 3]], chimneys: [[-11, 8, 2.4], [11, 9, 2.4]] });
});

// 106 to 110, built after the map of 1893: five storeys, white, two bays with pairs of windows. A cornice runs
// below the fifth floor and a larger one above it. It stands far from the camera and at a flat angle, so the
// heights are good and the widths are not.
register("ps-106-first-south", (kit, record, plan) => {
  const ring = ringOf(plan.q), [a, b] = ring, EAVE = 21.9, TOP = 22.6, WHITE = "brick/cream", CREAM = "plain/cream";
  const f = new Front(kit, a, b, { levels: [0, 6.2, 11, 15.5, 19.4, EAVE], skin: WHITE, stone: CREAM, wood: "brown", high: TOP, deep: 0.45 });
  const two = (h, sill, o) => wins(2, { w: 1.9, pitch: 2.3, h, sill, across: 2, lintel: "long", ...o }), p = Array(5).fill(blank()), store = shop({ h: 5, w: 4.3, door: 0.5 });
  const bay = [store, two(3.3, 0.4), two(2.8, 0.4), two(2.7, 0.4, { head: 2, lintel: false, ring: 0.2, ringSkin: CREAM }), wins(3, { w: 1, pitch: 1.5, h: 1.5, sill: 0.7, head: 1 })];
  f.bays([[1.4, p], [5, bay], [2.4, p], [5, bay], [1.3, p]]);
  f.rect(0, f.l, EAVE, TOP, WHITE);
  kit.cornice([a, b], 18.8, { high: 0.9, out: 0.55, skin: "cream", style: "dentil", closed: false });
  kit.cornice([a, b], EAVE, { high: 0.9, out: 0.7, skin: "brown", style: "bracket", every: 0.7, closed: false });
  kit.fine(() => {
    f.course(5.4, 6.2, 0.3, "plain/brown");
    for (const y of [10.9, 15.4]) f.course(y, y + 0.25, 0.14, CREAM);
    for (const i of [0, 2, 4]) f.bar(f.x[i] + 0.05, f.x[i + 1] - 0.05, 6.2, 18.8, 0.15, WHITE, { under: false });
  });
  for (const i of [1, 3]) steps(kit, f, (f.x[i] + f.x[i + 1]) / 2, 1.6);
  shell(kit, ring, TOP - 0.2, "brick");
  roofOver(kit, ring, 21.6, { parapet: 0.9, lights: [[0, 2, 3, 6]], huts: [[4, 10, 3, 3]] });
});
