// The houses below the Central School, between Madison and Seneca, Sixth and Eighth. David
// Judkins had them at his feet when he stood in the tower of the school in the summer of
// 1887 (photograph BY).
//
// Measured in BY: eaves, ridges, chimneys, porch roofs, and the windows and doors of the
// sides that look south and west. The plan is that of the Sanborn map of 1888. CL shows some
// of the same roofs from the other side. Guessed: the north and east sides, and whatever is
// behind a tree or another house. See docs/research/below-the-school.md.
//
// Everything here is written in the metres of the scene, x along Madison and y up toward Pike,
// and in elevations. A record gives the middle of its house and the floor.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, opening, sides } from "./church-parts.js";

const SHINGLE = "roof/shingle";

// Draw in the frame of the scene. The kit then takes x and y, and heights as Z(elevation).
export function house(draw) {
  return (kit, record) => {
    const [ax, ay] = record.at, floor = record.floor, turn = record.turn ?? 0;
    const X = (x) => x - ax, Y = (y) => y - ay, Z = (z) => z - floor;
    const paint = record.paint ?? "white", trim = record.trim ?? "white";
    kit.at({ turn: -turn }, () => {
      const t = {
        kit, X, Y, Z, paint, trim, P: (x, y) => [X(x), Y(y)],
        plain: kit.facade({ on: "clapboard", paint, trim, bays: 0, belts: false, corners: true, foot: "boards" }),
        // The south wall of a gable. The ordinary wall has a board across it at the height of the eave, and these had none.
        bare: kit.facade({ on: "clapboard", paint, trim, bays: 0, belts: false, corners: false, foot: "boards" }),
        edges: (x0, x1, y, eave) => kit.fine(() => {
          const p = kit.onWall([X(x0), Y(y)], [X(x1), Y(y)]), w = x1 - x0;
          for (const x of [0, w - 0.13]) kit.bar(p, x, x + 0.13, 0, Z(eave) - 0.04, 0.03, "plain/" + trim, { top: false, under: false });
          kit.bar(p, 0, w, -0.02, 0.2, 0.045, "plain/" + trim, { ends: false });
        }),
        // Walls that no photograph shows get the ordinary windows.
        guess: (storeys, wide, first) => kit.facade({ on: "clapboard", paint, trim, storeys, first: first ?? 3, bays: Math.max(1, Math.round(wide / 3)), window: "cottage", corners: true, foot: "boards", lit: 0.3 }),
        part: (x0, y0, x1, y1, eave, ridge, more) => mass({ at: [X((x0 + x1) / 2), Y((y0 + y1) / 2)], size: [x1 - x0, y1 - y0], high: Z(eave), rise: ridge - eave, trim, over: 0.45, ...more }),
        // A window in a south wall at y or a west wall at x: its middle, sill and head.
        south: (y, x, sill, head, w = 0.85, more) => opening(kit, [X(x - 3), Y(y)], [X(x + 3), Y(y)], { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more }),
        west: (x, y, sill, head, w = 0.85, more) => opening(kit, [X(x), Y(y + 3)], [X(x), Y(y - 3)], { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more }),
        stack: (x, y, foot, top, more) => kit.chimney([X(x), Y(y)], Z(foot), Z(top), { wide: 0.55, deep: 0.55, ...more }),
        // One roof that leans from the wall down to a row of posts.
        lean: (x0, y0, x1, y1, low, high, up, more) => kit.lean([X(x0), Y(y0), X(x1), Y(y1)], Z(low), Z(high), { up, over: 0.12, trim, skin: SHINGLE, ...more }),
        posts: (list, z0, z1, thick = 0.13) => kit.fine(() => { for (const [x, y] of list) kit.post([X(x), Y(y)], Z(z0), Z(z1), thick, trim); }),
        deck: (x0, y0, x1, y1, z) => {
          const skirt = kit.facade({ on: "boards", paint: trim, trim, foot: "boards" });
          kit.flat([[X(x0), Y(y0)], [X(x1), Y(y0)], [X(x1), Y(y1)], [X(x0), Y(y1)]], Z(z), "deck/plank");
          for (const [a, b] of sides(X(x0), Y(y0), X(x1), Y(y1))) kit.wall(a, b, 0.02, skirt, { from: Z(z) - 0.04, foot: Math.min(-0.1, Math.min(kit.ground(...a), kit.ground(...b)) - 0.2 - Z(z)) });
          kit.solid(X(x0), Y(y0), X(x1), Y(y1));
        },
      };
      // Seen walls are bare and get their windows one by one.
      t.dress = (seen, storeys, first) => (s) => (seen.includes(s.side) ? t.plain : t.guess(storeys ?? s.mass.storeys, s.long ?? 4, first));
      draw(t, record);
    });
  };
}

// 605 Spring. Two storeys to the street with a low hipped roof and a dark frieze, a kitchen
// behind it, a glass room in the corner and a long back row that runs to the stable.
register("spring-605", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south, west, stack, lean, deck, posts }) => {
  const main = part(195.1, -165.2, 203.9, -155.2, 24.75, 26.7, { roof: "hip", storeys: 2, over: 0.6 });
  const ell = part(196.7, -173, 202.7, -165.2, 20.75, 22.3, { roof: "hip", over: 0.45 });
  kit.body([main, ell], { dress: (s) => (s.side === "front" ? plain : guess(s.mass === main ? 2 : 1, s.long, 3.7)) });
  // The long row, a little lower, with its gable to the stable.
  kit.block({ at: P(208.4, -173.6), size: [9.8, 5.4], high: Z(20.75), rise: 1, roof: "gable", ridge: "across", trim, over: 0.4, storeys: 1, facades: { front: plain, right: plain, back: guess(1, 9.8), left: null } });
  south(-165.2, 197.1, 21.45, 23.3, 0.85, { bars: [2, 2], hood: 0.18 });
  south(-173, 197.75, 17.85, 19.7, 0.85, { bars: [2, 2], hood: 0.18 });
  south(-176.3, 206.45, 18, 19.25, 0.8, { bars: [3, 2] });
  kit.fine(() => {
    // The frieze under the eave, and its brackets.
    for (const [a, b] of sides(X(195.1), Y(-165.2), X(203.9), Y(-155.2))) {
      const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      kit.bar(p, 0, l, Z(23.5), Z(24.7), 0.04, "plain/grey", { ends: false });
      kit.bar(p, 0, l, Z(23.42), Z(23.55), 0.08, "plain/" + trim, { ends: false });
      for (let i = 0; i <= 6; i++) kit.bar(p, Math.max(0, (i * l) / 6 - 0.07), Math.min(l, (i * l) / 6 + 0.07), Z(24.1), Z(24.52), 0.42, "plain/grey");
    }
  });
  // The glass room. Small panes on the left, a glazed door and one more window on the right.
  const G = [199.6, -176.3, 203.6, -173];
  kit.wall(P(G[0], G[1]), P(G[2], G[1]), Z(19.95), plain, { relief: false });
  kit.wall(P(G[0], G[3]), P(G[0], G[1]), Z(19.95), plain, { relief: false });
  lean(G[0], G[1], G[2], G[3], 20.0, 20.75, "back", { over: 0.35 });
  const g = { lit: 0.3, ring: 0.07, sill: false };
  south(G[1], 200.42, 17.45, 19.45, 1.45, { ...g, bars: [4, 5] });
  south(G[1], 201.75, 17.45, 19.45, 0.95, { ...g, bars: [2, 5] });
  south(G[1], 202.75, 17.4, 19.4, 0.75, { ...g, bars: [2, 2] });
  south(G[1], 203.4, 18.2, 19.4, 0.5, { ...g, bars: [1, 2] });
  west(G[0], -174.7, 17.45, 19.45, 2.2, { ...g, bars: [5, 5] });
  // Two roofs lean on the kitchen, as on the map, and the front has its porch and its steps.
  lean(194.5, -173, 196.7, -165.4, 19.5, 20.2, "right");
  posts([[194.6, -172.9], [194.6, -169.2], [194.6, -165.6]], 16.9, 19.4);
  deck(194.5, -173, 196.7, -165.4, 16.95);
  lean(195.1, -155.2, 203.7, -153.3, 20.1, 20.7, "front");
  deck(195.1, -155.2, 203.7, -153.3, 16.95);
  posts([[195.2, -153.4], [198, -153.4], [200.8, -153.4], [203.6, -153.4]], 16.95, 20);
  kit.steps(P(202.5, -153.3), [0, 1], { wide: 2.2, top: Z(16.9), skin: "plank", rails: "white" });
  kit.bay(P(195.1, -161.8), "left", { wide: 3.4, out: 1.1, high: Z(20.2), facade: { ...guess(1, 3), corners: false } });
  stack(199.1, -170.5, 21, 22.2);
  stack(204.35, -168, 19.5, 21.7);
  // A heap of stones south of the fence.
  kit.fine(() => {
    for (let i = 0; i < 22; i++) {
      const x = 201.8 + ((i * 0.618) % 1) * 6.4, y = -181.7 - ((i * 0.37) % 1) * 1.1, r = 0.13 + ((i * 0.23) % 1) * 0.16, z = kit.ground(X(x), Y(y)) + (i % 3 ? 0 : 0.16);
      kit.box([X(x) - r, Y(y) - r * 0.8, z - 0.1], [X(x) + r, Y(y) + r * 0.8, z + r], "plain/grey");
    }
  });
}));

// The stable of 605 Spring on the alley. Two floors under a hipped roof, and no opening to
// the south.
register("spring-605-stable", house(({ kit, X, Y, Z, P, trim, plain, guess, part }) => {
  kit.block({ at: P(218.35, -179.9), size: [7.5, 5.6], high: Z(22.75), rise: 0.95, roof: "hip", trim, over: 0.4, storeys: 2, facades: { front: plain, left: plain, right: guess(2, 5.6, 3), back: guess(2, 7.4, 3) } });
  // The frieze lies in the shade of the eave.
  kit.fine(() => { const p = kit.onWall(P(214.6, -182.7), P(222.1, -182.7)); kit.bar(p, 0, 7.5, Z(22), Z(22.7), 0.04, "plain/grey", { ends: false }); });
  const q = kit.onWall(P(222.1, -182.7), P(222.1, -177.1));
  kit.bar(q, 1.2, 3.9, 0.05, 2.7, 0.06, "boards/weathered");
  // A crate and some boards at the foot of the south wall.
  kit.fine(() => {
    const at = (x, y) => kit.ground(X(x), Y(y));
    kit.box([X(217), Y(-183.5), at(217.6, -183.2) - 0.1], [X(218.3), Y(-182.9), at(217.6, -183.2) + 0.55], "boards/weathered");
    for (let i = 0; i < 6; i++) { const x = 220.7 + i * 0.23; kit.beam([X(x - 0.25 + 0.05 * i), Y(-183.35), at(x, -183.35)], [X(x), Y(-182.78), at(x, -183) + 1.35 - 0.1 * (i % 3)], 0.17, 0.04, "boards/weathered"); }
    kit.beam([X(219.8), Y(-183.6), at(220, -183.6) + 0.08], [X(222), Y(-183.8), at(222, -183.8) + 0.08], 0.22, 0.05, "deck/plank");
  });
  // The low shed between the stable and the back row.
  kit.block({ at: P(212.6, -180.1), size: [4, 3.4], high: Z(19.1), rise: 0.35, roof: "lean", up: "back", trim, over: 0.15, skin: "boards/weathered", storeys: 1, facade: kit.facade({ on: "boards", paint: "weathered", trim: "weathered", bays: 0, foot: "boards" }) });
}));

// The sheds of the yards: upright boards, and a roof of boards that climbs to the east.
register("yard-shed", (kit, record) => {
  const [w, d] = record.size, bare = "weathered", roof = record.trim === "white" ? "plain/white" : "boards/weathered";
  kit.block({ size: [w, d], high: record.wall, rise: record.rise, roof: "lean", up: "right", trim: bare, over: 0.15, skin: roof, storeys: 1, facade: kit.facade({ on: "boards", paint: bare, trim: bare, bays: 0, foot: "boards" }) });
});

// 614 Madison. A steep gable to the street, a wing to the east with a roof of the same height,
// and a porch that runs past the corner.
register("madison-614", house(({ kit, X, Y, Z, P, trim, plain, bare, edges, guess, part, south, west, stack, lean, deck, posts }) => {
  const front = part(229.9, -211.8, 235, -204.2, 22.65, 25.65, { ridge: "in", storeys: 2, over: 0.45 });
  const wing = part(232.6, -208.9, 240.1, -204.1, 22.65, 25.5, { ridge: "across", storeys: 2, over: 0.4 });
  kit.body([front, wing], { dress: (s) => (s.side === "front" && s.mass === front ? bare : s.side === "front" || s.side === "left" ? plain : guess(2, s.long, 2.9)) });
  edges(229.9, 235, -211.8, 22.65);
  south(-211.8, 232.35, 21.95, 23.5, 0.85, { bars: [3, 4], hood: 0.12 });
  south(-211.8, 231.42, 18.95, 20.6, 0.85, { bars: [2, 2] });
  south(-211.8, 233.45, 18.9, 20.6, 0.85, { bars: [2, 2] });
  west(229.9, -210.2, 19, 20.7, 0.8);
  west(229.9, -207.1, 19, 20.7, 0.8);
  // The porch. Its floor goes on to the east under the open sky of the garden.
  lean(229.85, -213.75, 235.9, -211.8, 20.85, 21.1, "back", { skin: "boards/weathered" });
  deck(229.85, -213.7, 235.9, -211.8, 18.7);
  posts([[229.95, -213.6], [232.7, -213.6], [235.75, -213.6]], 18.7, 20.8, 0.15);
  door(kit, P(235, -211.8), P(235, -208.9), { x: 1.4, w: 0.85, h: 2, light: 0.3, trim, paint: "brown" });
  // The roof over the door of the wing.
  lean(237.4, -210.3, 240, -208.9, 20.85, 21.15, "back", { skin: "boards/weathered" });
  posts([[237.5, -210.2], [239.9, -210.2]], 18.2, 20.8);
  door(kit, P(236, -208.9), P(240, -208.9), { x: 2.4, w: 0.85, h: 2, light: 0.3, trim, paint: "brown" });
  // The summer kitchen at the back, one storey. Its pale roof falls to the alley.
  kit.block({ at: P(229.75, -203.1), size: [6.1, 3.8], high: Z(20.35), rise: 1.1, roof: "lean", up: "right", trim, over: 0.3, skin: "boards/weathered", storeys: 1, facades: { front: guess(1, 4), back: guess(1, 4), left: plain, right: null } });
  stack(232.8, -206.4, 25.2, 26.5, { wide: 0.38, deep: 0.38, skin: "brick/brown" });
  stack(237.25, -206.4, 25.2, 26.4, { wide: 0.34, deep: 0.34, skin: "brick/brown" });
  // The drying ground behind the garden gate: two posts with lines, and a crossed post.
  posts([[241.8, -210.3]], 18.3, 20.25, 0.16);
  posts([[247.2, -200.3], [249.1, -201.2]], 17.6, 19.05, 0.14);
  kit.fine(() => {
    kit.beam([X(240.95), Y(-210.3), Z(20.07)], [X(243.05), Y(-210.3), Z(20.25)], 0.09, 0.09, "plain/weathered");
    for (const z of [18.95, 18.6]) kit.beam([X(247.2), Y(-200.3), Z(z)], [X(249.1), Y(-201.2), Z(z - 0.08)], 0.025, 0.025, "plain/weathered");
  });
}));

// 1005 1/2 Seventh, behind the garden trees. One roof from south to north.
register("seventh-1005-half", house(({ kit, Z, P, trim, plain, bare, edges, guess, part, south, lean }) => {
  kit.body([part(229.9, -197.5, 235, -187.9, 22.3, 24.3, { ridge: "in", storeys: 2, over: 0.4 })], { dress: (s) => (s.side === "front" ? bare : s.side === "left" ? plain : guess(2, s.long, 2.8)) });
  edges(229.9, 235, -197.5, 22.3);
  south(-197.5, 232.45, 22.5, 23.3, 0.85, { bars: [4, 2], hood: 0.14 });
  south(-197.5, 231.3, 18.6, 20.2, 0.8);
  door(kit, P(229.9, -197.5), P(235, -197.5), { x: 3.5, w: 0.85, h: 2, light: 0.3, trim, paint: "brown" });
  lean(229.9, -187.9, 235, -186.3, 20.2, 20.9, "front");
  kit.walls([P(235, -187.9), P(235, -186.3), P(229.9, -186.3), P(229.9, -187.9)], Z(20.2), plain, { open: true });
  kit.block({ at: P(229.2, -193), size: [1.4, 4.2], high: Z(20.4), rise: 0.5, roof: "lean", up: "right", trim, storeys: 1, facade: plain });
}));

// 615 Spring. A gable to the garden, a wing across, and a lower wing that runs south with a
// porch along its east side.
register("spring-615", house(({ kit, X, Y, Z, P, trim, plain, bare, edges, guess, part, south, west, stack, lean, deck, posts }) => {
  const main = part(232.1, -164.6, 238.6, -155.9, 21.6, 23.45, { ridge: "in", storeys: 2, over: 0.45 });
  const wing = part(238.6, -164.2, 241.2, -156.3, 21.4, 23.35, { ridge: "across", storeys: 2, over: 0.4 });
  const tail = part(234.4, -173.9, 239.2, -168.9, 20.8, 22.35, { ridge: "in", storeys: 1, over: 0.4 });
  const dress = (s) => (s.side === "front" ? (s.mass === wing ? plain : bare) : guess(s.mass === tail ? 1 : 2, s.long, 3));
  kit.body([main, wing], { dress: (s) => (s.mass === wing && s.side === "left" ? null : dress(s)) });
  // Low, between the house and the tail. BY sees over it to the gable.
  kit.block({ at: P(238.6, -166.75), size: [5.6, 4.3], high: Z(19.6), rise: 0.5, roof: "lean", up: "back", trim, over: 0.1, storeys: 1, facades: { front: null, back: null, left: plain, right: guess(1, 4.3) } });
  // On its own, or the ridge of the house would run on over its lower roof.
  kit.body([tail], { dress: (s) => (s.side === "back" ? null : dress(s)) });
  edges(232.1, 238.6, -164.6, 21.6);
  edges(234.4, 239.2, -173.9, 20.8);
  south(-164.6, 235.38, 20.95, 22.4, 0.95, { bars: [2, 2], hood: 0.14 });
  // A ladder in the fruit tree before the gable.
  kit.fine(() => {
    const low = 16.15, foot = [232.9, -167.6], top = [233.35, -166.6, 19.7];
    for (const w of [-0.2, 0.2]) kit.beam([X(foot[0] + w), Y(foot[1]), Z(low)], [X(top[0] + w * 0.7), Y(top[1]), Z(top[2])], 0.06, 0.06, "plain/white");
    for (let i = 1; i < 10; i++) { const t = i / 10, x = foot[0] + (top[0] - foot[0]) * t, y = foot[1] + (top[1] - foot[1]) * t, z = low + (top[2] - low) * t; kit.beam([X(x - 0.2), Y(y), Z(z)], [X(x + 0.2), Y(y), Z(z)], 0.04, 0.04, "plain/white"); }
  });
  south(-164.6, 233.2, 17.3, 19, 0.85);
  south(-173.9, 236.8, 17.6, 19.3, 0.85);
  lean(239.2, -173.9, 241.3, -168.9, 19.95, 20.75, "left");
  deck(239.2, -173.9, 241.3, -168.9, 16.75);
  posts([[241.2, -173.8], [241.2, -171.4], [241.2, -169]], 16.75, 19.95);
  stack(236.1, -158.4, 23.1, 24.65, { wide: 0.7 });
  stack(237.5, -170, 21.9, 23.1);
}));

// 614 Spring. The narrow gable has a porch beside it under the same roof, and a wing goes back
// to the alley.
register("spring-614", house(({ kit, X, Y, Z, P, trim, plain, bare, edges, guess, part, south, west, stack, lean, deck, posts }) => {
  const front = part(230.9, -112.2, 234.55, -103.5, 17.6, 19.25, { ridge: "in", storeys: 2, over: 0.4, roof: "none" });
  kit.body([front], { dress: (s) => (s.side === "front" ? bare : s.side === "left" ? plain : guess(2, s.long, 2.7)) });
  kit.wall(P(230.9, -112.2), P(234.55, -112.2), 0.02, bare, { from: Z(17.6), foot: 0, gable: 1.55, relief: false });
  kit.wall(P(234.55, -103.5), P(230.9, -103.5), 0.02, bare, { from: Z(17.6), foot: 0, gable: 1.55, relief: false });
  edges(230.9, 234.55, -112.2, 17.6);
  // Steep to the west, longer and flatter to the east, where it covers the porch.
  const roof = (y0, y1) => {
    kit.plane([[X(230.45), Y(y1), Z(17.35)], [X(230.45), Y(y0), Z(17.35)], [X(232.7), Y(y0), Z(19.25)], [X(232.7), Y(y1), Z(19.25)]], SHINGLE);
    kit.plane([[X(234.9), Y(y0), Z(17.35)], [X(234.9), Y(y1), Z(17.35)], [X(232.7), Y(y1), Z(19.25)], [X(232.7), Y(y0), Z(19.25)]], SHINGLE);
    kit.plane([[X(237.5), Y(y0), Z(16.75)], [X(237.5), Y(y1), Z(16.75)], [X(234.9), Y(y1), Z(17.35)], [X(234.9), Y(y0), Z(17.35)]], SHINGLE);
  };
  roof(-112.65, -103.2);
  kit.fine(() => {
    for (const [a, b] of [[[230.45, 17.3], [232.7, 19.2]], [[232.7, 19.2], [234.9, 17.3]], [[234.9, 17.3], [237.5, 16.7]]]) kit.beam([X(a[0]), Y(-112.6), Z(a[1])], [X(b[0]), Y(-112.6), Z(b[1])], 0.08, 0.2, "plain/" + trim, { ends: false });
    kit.beam([X(237.42), Y(-112.6), Z(16.65)], [X(237.42), Y(-105.4), Z(16.65)], 0.08, 0.18, "plain/" + trim);
  });
  south(-112.2, 232.6, 17.3, 18.3, 0.8, { bars: [2, 2] });
  south(-112.2, 232.6, 15.05, 16.4, 0.85, { bars: [2, 2] });
  deck(234.55, -112.2, 237.4, -105.4, 14.2);
  posts([[235.85, -112.1], [237.3, -112.1], [237.3, -108.8], [237.3, -105.6]], 14.2, 16.7, 0.14);
  kit.fine(() => { kit.rail(P(235.85, -112.1), P(237.3, -112.1), Z(14.2), { high: 0.85, skin: trim }); kit.rail(P(237.3, -112.1), P(237.3, -105.6), Z(14.2), { high: 0.85, skin: trim }); });
  door(kit, P(234.55, -112.2), P(234.55, -105.4), { x: 2.6, y: Z(14.2), w: 0.85, h: 2, light: 0.2, trim, paint: "brown" });
  kit.wall(P(237.4, -105.4), P(234.55, -105.4), Z(16.9), plain);
  kit.steps(P(235.2, -112.2), [0, -1], { wide: 1.2, top: Z(14.15), skin: "plank", sides: trim });
  kit.block({ at: P(232.8, -101.6), size: [3.5, 3.8], high: Z(16.4), rise: 0.9, roof: "lean", up: "front", trim, storeys: 1, facade: guess(1, 4) });
}));

// 704 Spring, in its garden behind a board fence. A small house with a roof of its own, and a
// broad veranda on the two sides toward the streets.
register("spring-704", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south, west, stack, lean, deck, posts }) => {
  const dress = (s) => (s.side === "front" || s.side === "left" ? plain : guess(1, s.long));
  kit.body([part(299.9, -122.1, 307, -117.4, 14.75, 16.3, { ridge: "across", storeys: 1, over: 0.35 })], { dress });
  // Lower, so that the verge of the front roof stands clear as in BY.
  kit.body([part(307, -122.1, 310.4, -115.2, 13.95, 14.65, { roof: "hip", storeys: 1, over: 0.25 })], { dress });
  // The pale roof of the porch slopes to the south and the west and meets at the corner.
  const o = [297.5, -124.4], i = [299.9, -122.1], low = 14.05, high = 14.6, far = [306.9, -116.6];
  kit.plane([[X(o[0]), Y(o[1]), Z(low)], [X(far[0]), Y(o[1]), Z(low)], [X(far[0]), Y(i[1]), Z(high)], [X(i[0]), Y(i[1]), Z(high)]], "boards/weathered");
  kit.plane([[X(o[0]), Y(far[1]), Z(low)], [X(o[0]), Y(o[1]), Z(low)], [X(i[0]), Y(i[1]), Z(high)], [X(i[0]), Y(far[1]), Z(high)]], "boards/weathered");
  kit.fine(() => kit.eaves([P(o[0], far[1]), P(...o), P(far[0], o[1])], Z(low), { trim, deep: 0.14, over: 0, closed: false }));
  deck(297.7, -124.2, 306.8, -122.1, 12.35);
  deck(297.7, -122.1, 299.9, -116.8, 12.35);
  posts([...[297.8, 300.8, 303.8, 306.7].map((x) => [x, -124.1]), [297.8, -120.5], [297.8, -116.9]], 12.35, 14.02);
  south(-122.1, 301.6, 12.9, 14.1, 0.8, { bars: [2, 2] });
  south(-122.1, 305.4, 12.9, 14.1, 0.8, { bars: [2, 2] });
  door(kit, P(299.9, -122.1), P(307, -122.1), { x: 3.6, w: 0.85, h: 1.7, light: 0, trim, paint: "brown" });
  west(299.9, -119.6, 12.9, 14.1, 0.8);
  stack(303.9, -119.7, 15.9, 17.25, { skin: "plain/buff" });
}));

// 1104 to 1110 Seventh, two double houses of one builder. Each has two steep dormers over a
// porch along the whole front. y is the middle of the house.
register("seventh-double", house(({ kit, X, Y, Z, P, trim, plain, guess, part, west, stack, deck, posts }, record) => {
  const y = record.at[1], half = 4.2, x0 = 291.65, x1 = 298.4, base = record.floor;
  const lift = (z) => z + base - 11.6;
  const dress = (s) => (s.side === "left" ? plain : guess(s.mass.storeys, s.long, 2.7));
  kit.body([part(x0, y - half, 297, y + half, lift(15.35), lift(17.3), { ridge: "across", storeys: 2, over: 0.4 })], { dress });
  kit.body([part(297, y - half, x1, y + half, lift(15.3), lift(16.85), { ridge: "across", storeys: 1, over: 0.4 })], { dress: (s) => (s.side === "left" ? null : dress(s)) });
  for (const s of [-1, 1]) {
    const c = y + s * 1.9, w = 1.35, f = x0 - 0.75, e = lift(15.15);
    // The gable stands out over the porch roof.
    kit.wall(P(f, c + w), P(f, c - w), e - lift(13.5), plain, { from: Z(lift(13.5)), foot: 0, gable: 1.4 });
    kit.wall(P(x0, c + w), P(f, c + w), e - lift(13.5), plain, { from: Z(lift(13.5)), foot: 0, relief: false });
    kit.wall(P(f, c - w), P(x0, c - w), e - lift(13.5), plain, { from: Z(lift(13.5)), foot: 0, relief: false });
    kit.gable([X(f), Y(c - w), X(x0 + 1.2), Y(c + w)], Z(e), 1.4, { along: "u", over: 0.35, ends: [0.45, 0], trim, skin: SHINGLE });
    west(f, c, lift(14.4), lift(15.9), 0.8, { bars: [1, 2] });
  }
  // The porch, with the doors of the two dwellings side by side.
  const px = 289.8, pz = lift(11.55);
  kit.lean([X(px), Y(y - half), X(x0), Y(y + half)], Z(lift(13.4)), Z(lift(13.95)), { up: "right", over: 0.25, trim, skin: SHINGLE });
  deck(px, y - half, x0, y + half, pz);
  posts([-4.1, -2.75, -1.35, 0, 1.35, 2.75, 4.1].map((d) => [px + 0.1, y + d]), pz, lift(13.35));
  for (const d of [-3, 3]) west(x0, y + d, lift(12.1), lift(13.3), 0.8);
  for (const d of [-0.8, 0.8]) door(kit, P(x0, y + d + 1), P(x0, y + d - 1), { x: 1, y: Z(lift(11.6)), w: 0.8, h: 1.8, light: 0, trim, paint: "brown" });
  for (const d of [-0.8, 0.8]) kit.steps(P(px, y + d), [-1, 0], { wide: 1.1, top: Z(pz) - 0.03, skin: "plank", sides: trim });
  stack(295.3, y, lift(17), lift(17.7), { wide: 0.3, deep: 0.3 });
}));

// 724 Seneca. A square house of two storeys with a low hipped roof and three chimneys, at the
// edge of the woods. The front room steps out to the west, and a porch fills the corner.
register("seneca-724", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south, west, stack, lean, deck, posts }) => {
  const list = [part(351.9, -29.3, 357.6, -18.4, 15.25, 16.65, { storeys: 2, roof: "none" }), part(348.7, -23.2, 351.9, -18.4, 15.25, 16.65, { storeys: 2, roof: "none" }), part(357.6, -23, 360, -18.6, 12, 12.9, { storeys: 1, roof: "lean", up: "left" })];
  kit.body(list, { dress: (s) => (s.side === "front" || s.side === "left" ? plain : guess(s.mass.storeys, s.long, 3.3)) });
  // The two roofs run into one.
  kit.hip([X(351.9), Y(-29.3), X(357.6), Y(-18.4)], Z(15.25), 1.35, { over: 0.75, trim, skin: SHINGLE });
  kit.hip([X(348.7), Y(-23.2), X(357.6), Y(-18.4)], Z(15.25), 1.3, { over: 0.75, trim, skin: SHINGLE });
  // The frieze.
  kit.fine(() => { for (const [a, b] of [[P(351.9, -29.3), P(357.6, -29.3)], [P(351.9, -23.2), P(351.9, -29.3)], [P(348.7, -23.2), P(351.9, -23.2)], [P(348.7, -18.4), P(348.7, -23.2)]]) { const p = kit.onWall(a, b), l = Math.hypot(b[0] - a[0], b[1] - a[1]); kit.bar(p, 0, l, Z(14.35), Z(15.2), 0.04, "plain/grey", { ends: false }); } });
  south(-29.3, 354.7, 13.1, 14.3, 0.9, { bars: [2, 2] });
  south(-29.3, 354.75, 9.45, 11.35, 0.85, { bars: [2, 2], ring: 0.1 });
  south(-29.3, 353.75, 9.45, 11.35, 0.85, { bars: [2, 2], ring: 0.1 });
  south(-23.2, 350.4, 12.6, 14.2, 0.8);
  west(348.7, -20.8, 12.5, 14.4, 0.8);
  west(351.9, -26.2, 12.6, 14.2, 0.8);
  // The bay of the front room and the porch beside it.
  kit.bay(P(348.7, -20.8), "left", { wide: 3.4, out: 0.9, high: Z(12), rise: 0.5, facade: { ...plain, bays: 1, window: "sash", lit: 0.3 } });
  lean(349, -29.3, 351.9, -23.2, 11.75, 12.25, "right");
  deck(349, -29.3, 351.9, -23.2, 9.05);
  posts([[349.1, -29.2], [349.1, -26.2]], 9.05, 11.7);
  door(kit, P(351.9, -23.2), P(351.9, -29.3), { x: 2, w: 0.95, h: 2.1, light: 0.3, trim, paint: "brown" });
  for (const [x, y] of [[352.1, -22], [355.3, -24], [357, -25.6]]) stack(x, y, 15.4, 17.6, { wide: 0.6, skin: "plain/cream" });
}));

// 1208 Seventh. The long roof runs back from the street. A steep gable looks south between two
// low rooms, and the porch is on the street.
register("seventh-1208", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south, west, stack, lean, deck, posts }) => {
  const main = part(291.1, -9.6, 301.9, -1.4, 7.4, 10.05, { ridge: "across", storeys: 2, over: 0.35 });
  kit.body([main, part(292.95, -10.9, 296.95, -5.5, 7, 9, { ridge: "in", storeys: 2, over: 0.35 })], { dress: (s) => (s.side === "front" ? plain : guess(2, s.long, 2.9)) });
  // The room on the right of the gable has a roof that carries on its slope.
  kit.wall(P(296.95, -10.9), P(302, -10.9), Z(5.2), plain, { top: [[5.05, Z(5.15)], [0, Z(6.6)]] });
  kit.wall(P(302, -10.9), P(302, -9.6), Z(5.15), plain);
  kit.plane([[X(302.4), Y(-11.2), Z(5.1)], [X(302.4), Y(-9.5), Z(5.1)], [X(296.95), Y(-9.5), Z(6.75)], [X(296.95), Y(-11.2), Z(6.75)]], SHINGLE);
  kit.fine(() => kit.beam([X(302.4), Y(-11.2), Z(5.02)], [X(296.95), Y(-11.2), Z(6.67)], 0.08, 0.2, "plain/" + trim));
  lean(290.9, -10.9, 292.95, -9.6, 5.6, 6.1, "back");
  kit.walls([P(290.9, -9.6), P(290.9, -10.9), P(292.95, -10.9)], Z(5.6), plain, { open: true });
  south(-10.9, 294.9, 6, 7.85, 0.95, { bars: [2, 2] });
  south(-10.9, 294.9, 3.35, 5.1, 0.95, { bars: [2, 2] });
  south(-10.9, 291.95, 3.4, 4.9, 0.75);
  for (const x of [298.2, 300.9]) south(-10.9, x, 3.6, 4.9, 0.85);
  // The porch on Seventh.
  lean(288.2, -9.6, 291.1, -1.6, 5.45, 6.2, "right");
  deck(288.2, -9.6, 291.1, -1.6, 3.2);
  posts([-9.5, -7.5, -5.5, -3.5, -1.7].map((y) => [288.3, y]), 3.2, 5.4);
  stack(298.8, -5.4, 9.7, 10.9);
}));

// 714 Seneca. The gable in front has a long low slope to the west.
register("seneca-714", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south, west, stack }) => {
  const f = -26.7, b = -15.5;
  kit.wall(P(311.4, f), P(320.2, f), Z(5.8), plain, { top: [[8.8, Z(5.9)], [6.15, Z(8.45)], [3, Z(6)], [0, Z(5.6)]] });
  kit.wall(P(320.2, f), P(320.2, b), Z(5.9), guess(1, 11));
  kit.wall(P(320.2, b), P(311.4, b), Z(5.6), guess(1, 8.8), { top: [[8.8, Z(5.6)], [5.8, Z(6)], [2.65, Z(8.45)], [0, Z(5.9)]] });
  kit.wall(P(311.4, b), P(311.4, f), Z(5.6), plain);
  const slope = (p, q) => kit.plane([[X(p[0]), Y(f - 0.35), Z(p[1])], [X(p[0]), Y(b + 0.35), Z(p[1])], [X(q[0]), Y(b + 0.35), Z(q[1])], [X(q[0]), Y(f - 0.35), Z(q[1])]], SHINGLE);
  slope([320.6, 5.55], [317.55, 8.6]);
  for (const [p, q] of [[[317.55, 8.6], [314.4, 6.12]], [[314.4, 6.12], [311, 5.6]]]) kit.plane([[X(p[0]), Y(f - 0.35), Z(p[1])], [X(p[0]), Y(b + 0.35), Z(p[1])], [X(q[0]), Y(b + 0.35), Z(q[1])], [X(q[0]), Y(f - 0.35), Z(q[1])]], SHINGLE);
  kit.fine(() => { for (const [p, q] of [[[320.6, 5.5], [317.55, 8.55]], [[317.55, 8.55], [314.4, 6.05]], [[314.4, 6.05], [311, 5.5]]]) kit.beam([X(p[0]), Y(f - 0.33), Z(p[1])], [X(q[0]), Y(f - 0.33), Z(q[1])], 0.08, 0.2, "plain/" + trim); });
  south(f, 317.5, 6.6, 7.7, 0.55, { bars: [1, 2] });
  door(kit, P(311.4, f), P(320.2, f), { x: 5.05, w: 0.9, h: 1.7, light: 0, trim, paint: "brown" });
  south(f, 314.2, 4.75, 5.6, 0.55, { bars: [1, 2] });
  south(f, 318.3, 4.75, 5.8, 0.75);
  stack(316.6, -19, 8, 9.4);
  kit.solid(X(311.4), Y(f), X(320.2), Y(b));
}));
