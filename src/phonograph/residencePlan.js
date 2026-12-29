// July 1880, Daily Intelligencer, "Block of Residences". Relative to the middle
// house, in the surveyed shell. The room order and furnishings are inferred.
// Each room has four inside faces. Door intervals run in increasing house x or y,
// so the cut through a partition agrees from both sides and on the walking plan.
export const pitch = 23 * 0.3048;
export const offsets = [-2, -1, 0, 1, 2].map((i) => i * pitch);
export const offsetAt = (x) => pitch * Math.max(-2, Math.min(2, Math.round(x / pitch)));
// A nominal six inches for each wall. Keep the front datum and tower axis
// fixed to the photograph. The extra depth falls toward the alley.
const ft = 0.3048;
export const thickness = ft / 2,
  street = -5.33;
const left = -pitch / 2 + thickness,
  right = -left,
  start = street + thickness;
const divide = right - 14 * ft,
  end = start + 18 * ft;
export const hallX = [left, divide - thickness];
export const rear = end + thickness + 18 * ft,
  backWall = rear + thickness;
const kitchenStart = backWall + 14 * ft + thickness;
export const wing = [left + thickness, left + thickness + 12 * ft, backWall, kitchenStart + 14 * ft];
export const sliding = [0.02, 1.85],
  backDoor = [3.04, 3.954],
  service = [-2.28, -1.366],
  serving = [-0.75, 0.164],
  kitchenDoor = [-0.8, 0.114];
export const largeDoors = [
    [-1.61, -0.73],
    [2.16, 3.04],
  ],
  crossDoor = [-2.12, -1.27];
export const rooms = {
  front: [divide, right, start, end],
  back: [divide, right, end + thickness, rear],
  dining: [...wing.slice(0, 2), backWall, kitchenStart - thickness],
  kitchen: [...wing.slice(0, 2), kitchenStart, wing[3]],
  main: [divide, right, start, start + 15.5 * ft],
  second: [divide, right, rear - 14 * ft, rear],
  small: [...hallX, start, start + 11 * ft],
  bath: [...hallX, rear - 7.5 * ft, rear],
};
// Places occupied by furniture, measured at walking height.
export const furniture = {
  back: [
    [2.64, 3.33, 2.1, 3.99],
    [0.4, 1.44, 2.09, 3.13],
    [-0.94, -0.2, 1.26, 2],
    [0.47, 1.68, 5.6, rear],
  ],
  dining: [
    [-3.2, -2.73, 7.18, 9.29],
    [-2.21, -0.35, 7.5, 9.06],
    [-1.58, -0.98, 7.04, 9.56],
  ],
  kitchen: [
    [-3.2, -2.37, 11.01, 12.5],
    [-2.17, -0.97, 12.65, 13.32],
    [-3.2, -1.08, 14.07, 14.73],
    [-3.2, -2.79, 12.84, 13.86],
  ],
  main: [
    [1.25, 3.32, -3.95, -2.39],
    [2.81, 3.32, -2.32, -1.86],
    [-0.99, -0.55, -4.82, -3.69],
  ],
  second: [
    [1.25, 3.32, 2.7, 4.26],
    [2.81, 3.32, 2.16, 2.62],
    [-0.99, -0.55, 3.24, 4.37],
  ],
  small: [[-3.29, -2.4, -4.76, -2.78]],
  bath: [
    [-3.27, -2.54, 3.99, 5.66],
    [-2.28, -1.34, 5.37, 5.93],
  ],
};
// Corner breasts. Stair-step the diagonal for the axis-aligned walking test.
export const breasts = [-1, 1].flatMap((s) =>
  Array.from({ length: 9 }, (_, i) => {
    const q = s < 0 ? end : rooms.back[2],
      a = q + s * i * 0.14,
      b = a + s * 0.14;
    return [2.07 + i * 0.14, right, Math.min(a, b), Math.max(a, b), 0, 3.6];
  }),
);
