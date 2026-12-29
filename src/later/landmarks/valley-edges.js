// Houses at the two edges of photograph BY, taken from the tower of the Central School in the
// summer of 1887: 1114 Sixth at the left and 714 Spring at the right.
//
// Measured in BY with the camera of data/cameras.json, on the plan of the Sanborn map of 1888:
// ridges, eaves, the long rear wing and the openings of the south side of 1114 Sixth, and the
// south gable, its window and the hood over the door of 714 Spring. Heights are elevations of
// the scene. A fir hides the west half of 1114 Sixth, and the picture ends in the middle of
// 714 Spring. Their other walls and the porch toward Sixth are guesses on the plan of the map.
import { register } from "./index.js";
import { mass } from "../mass.js";
import { door, opening } from "./church-parts.js";

// Draw in the frame of the scene. The kit then takes x and y, and heights as Z(elevation).
function house(draw) {
  return (kit, record) => {
    const [ax, ay] = record.at, paint = record.paint ?? "white", trim = record.trim ?? "white";
    const X = (x) => x - ax, Y = (y) => y - ay, Z = (z) => z - record.floor, P = (x, y) => [X(x), Y(y)];
    kit.at({ turn: -(record.turn ?? 0) }, () => {
      const plain = kit.facade({ on: "clapboard", paint, trim, bays: 0, belts: false, corners: true, foot: "boards" });
      const guess = (storeys, wide) => kit.facade({ on: "clapboard", paint, trim, storeys, first: 2.7, bays: Math.max(1, Math.round(wide / 3)), window: "cottage", corners: true, foot: "boards", lit: 0.3 });
      const part = (x0, y0, x1, y1, eave, ridge, more) => mass({ at: P((x0 + x1) / 2, (y0 + y1) / 2), size: [x1 - x0, y1 - y0], high: Z(eave), rise: ridge - eave, trim, over: 0.4, ...more });
      const south = (y, x, sill, head, w, more) => opening(kit, P(x - 3, y), P(x + 3, y), { x: 3, y: Z(sill), w, h: head - sill, trim, bars: [2, 2], lit: 0.2, ...more });
      draw({ kit, X, Y, Z, P, trim, plain, guess, part, south });
    });
  };
}

// 1114 Sixth. A steep house of a storey and a half to the street and a long low wing behind it.
register("sixth-1114", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south }) => {
  const front = part(195.1, -84.05, 202.2, -78.35, 17.85, 20.6, { ridge: "across", storeys: 1.5 });
  const wing = part(202.2, -83.7, 209.9, -78.7, 16.15, 17.35, { ridge: "across", storeys: 1 });
  kit.body([front, wing], { dress: (s) => (s.side === "front" ? plain : guess(s.mass.storeys, s.long ?? 5)) });
  // A small roof over the side of the front house. Only its light top shows.
  kit.lean([X(199.2), Y(-85.9), X(202.2), Y(-84.05)], Z(15.8), Z(16.85), { up: "back", over: 0.1, trim, skin: "plain/white" });
  kit.fine(() => { for (const x of [199.3, 202.1]) kit.post(P(x, -85.8), Math.min(0, kit.ground(...P(x, -85.8))), Z(15.75), 0.12, trim); });
  // The south wall of the wing: a door with a light in its upper half, and a wide low window.
  door(kit, P(202.2, -83.7), P(209.9, -83.7), { x: 5.5, w: 0.85, h: 1.95, light: 0.5, trim, paint: "brown" });
  south(-83.7, 206.45, 13.9, 14.36, 0.93, { bars: [1, 1] });
  // A light of small panes at the east end.
  south(-83.7, 209.03, 13.9, 15, 0.55, { bars: [2, 3] });
  south(-83.7, 203.6, 14.1, 15.2, 0.75);
  // The porch round the two street sides, dashed on the map of 1888.
  kit.veranda([X(193.6), Y(-84.05), X(195.1), Y(-76.3)], { open: { front: true, left: true, back: true }, steps: "left", eave: 2.35, rise: 0.5, trim });
  kit.veranda([X(195.1), Y(-78.35), X(201.5), Y(-76.3)], { open: { back: true, right: true }, steps: null, eave: 2.35, rise: 0.5, trim });
  kit.chimney(P(205.3, -81.2), Z(16.6), Z(18.05), { wide: 0.5, deep: 0.5 });
}));

// 714 Spring. A steep gable to the street with one window in it and a small hood over the door.
register("spring-714", house(({ kit, X, Y, Z, P, trim, plain, guess, part, south }) => {
  const main = part(327.75, -114.6, 332.75, -107.7, 15.75, 18.3, { ridge: "in", storeys: 1.5 });
  const side = part(332.75, -114.6, 336.7, -107.7, 14.9, 15.7, { roof: "lean", up: "left", storeys: 1, over: 0.3 });
  kit.body([main, side], { dress: (s) => (s.side === "front" && s.mass.roof === "gable" ? plain : guess(s.mass.storeys, s.long ?? 5)) });
  south(-114.6, 329.95, 16, 17.3, 0.6, { bars: [1, 2] });
  door(kit, P(327.75, -114.6), P(332.75, -114.6), { x: 1.75, w: 0.85, h: 1.85, light: 0.2, trim, paint: "brown" });
  const [l, r, low, top] = [328.15, 330.45, 14.95, 15.55], out = -115.55;
  kit.plane([P(l, out).concat(Z(low)), P(r, out).concat(Z(low)), P(329.75, -114.6).concat(Z(top)), P(328.85, -114.6).concat(Z(top))], "roof/shingle");
  kit.plane([P(l, -114.6).concat(Z(low)), P(l, out).concat(Z(low)), P(328.85, -114.6).concat(Z(top))], "roof/shingle");
  kit.plane([P(r, out).concat(Z(low)), P(r, -114.6).concat(Z(low)), P(329.75, -114.6).concat(Z(top))], "roof/shingle");
  kit.fine(() => {
    kit.beam(P(l, out + 0.04).concat(Z(low - 0.05)), P(r, out + 0.04).concat(Z(low - 0.05)), 0.07, 0.14, "plain/" + trim);
    for (const x of [l + 0.1, r - 0.1]) kit.beam(P(x, -114.6).concat(Z(low - 0.75)), P(x, out + 0.1).concat(Z(low - 0.1)), 0.07, 0.07, "plain/" + trim);
  });
  kit.steps(P(329.5, -114.6), [0, -1], { wide: 1.1, top: 0, skin: "plank", sides: trim });
}));
