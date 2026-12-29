import { centre, track } from "./slidingDoors.js";
// The matching houses in the Daily Intelligencer of 28 July 1880. Room
// dimensions and the paired grates are from the account, the effects are ours.
import { frame, leaf, lining, side } from "../hotel/hotelWood.js";
import { bookcase, books, drawers, fireplace, framed, oilLamp, rocker, set, table, upholstered, vase } from "./furnish.js";
import { curtains, deck, papered, sash } from "./joinery.js";
import { sheets } from "./surfaces.js";
import { sky, seen } from "./towerRooms.js";
import { bay, lamps, levels, parlour, windows } from "./towerPlan.js";
import { backDoor, kitchenDoor, largeDoors, rooms, service, serving, sliding, thickness } from "./residencePlan.js";
import { corner } from "./parlour.js";
import { range, supper, washroom, bed } from "./household.js";

const { upper } = levels;
const rug = (sheet, name, [a, b, c, d], z) =>
  sheet.face(
    name,
    [
      [a, c, z],
      [b, c, z],
      [b, d, z],
      [a, d, z],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
  );
const passage = (run, h = 2.2) => ({ run, h });
const light = (x, bottom, top, w = 0.8) => ({ run: [x - w / 2, x + w / 2], bottom, top });

// A room looking into its four walls. Convert the shared house coordinates
// into runs along each face, reversing at the east and north walls.
function room({ kit, b, sheet }, [x, X, y, Y], z, top, cuts, how = {}) {
  const walls = [side([x, y], [X, y]), side([X, y], [X, Y]), side([X, Y], [x, Y]), side([x, Y], [x, y])];
  walls.forEach(({ put, long }, i) => {
    const openings = (cuts[i] || []).map((o) => {
      const [a, c] = o.run;
      const run = [
        [a - x, c - x],
        [a - y, c - y],
        [X - c, X - a],
        [Y - c, Y - a],
      ][i];
      return { ...o, run, high: o.top || z + o.h, low: o.bottom || z };
    });
    papered(
      b,
      sheet,
      put,
      [0, long],
      [z, top],
      openings.map((q) => [...q.run, q.low, q.high]),
      how,
    );
    for (const { run, low, high, bottom } of openings) {
      if (!bottom) frame(b, put, run, [low, high], 0.092, true, false, thickness / 2);
      else {
        // The rear and court windows have opaque exterior sashes in the
        // town model. Use the same sky as the transom inside the hall.
        sash(kit, b, put, run, [low, high], { wide: 0.08, deep: 0.11 });
        sky(kit, put, run, [low, high], -0.095);
        curtains(b, sheet, put, run, [low, high], { lace: 0.68 });
      }
    }
  });
  deck(b, [x, X, y, Y], z, { deep: z ? 0.2 : 0.06 });
  b.face("plaster", [x, y, top], [x, Y, top], [X, Y, top], [X, y, top]);
  return walls;
}

function workshop(kit) {
  const b = lining(),
    g = lining(),
    sheet = sheets(kit);
  const finish = (name) => {
    kit.add(b, name);
    kit.clear(g, "Glass of " + name);
    sheet.done(name);
  };
  const pendant = (i, ceiling) => {
    const [x, y, z] = lamps[i];
    const axis = (h) => [x, y, h];
    b.turned(
      "plaster",
      axis(ceiling),
      axis(ceiling - 0.062),
      [
        [0, 0.26],
        [0.18, 0.28],
        [0.4, 0.23],
        [0.42, 0.16],
        [0.8, 0.13],
        [1, 0.062],
      ],
      24,
      3,
    );
    b.rod("brass", axis(ceiling - 0.06), axis(z + 0.24), 0.011, 0.011, 8);
    b.turned(
      "brass",
      axis(z + 0.21),
      axis(z + 0.34),
      [
        [0, 0.047],
        [0.2, 0.061],
        [0.38, 0.047],
        [0.47, 0.042],
        [0.9, 0.02],
        [1, 0.025],
      ],
      12,
    );
    oilLamp(b, g, axis(z), { shade: true, font: "porcelain" });
    for (let j = 0; j < 3; j++) {
      const a = (j * Math.PI * 2) / 3,
        point = (r, h) => [x + r * Math.cos(a), y + r * Math.sin(a), z + h];
      b.pipe("brass", [point(0.055, -0.1), point(0.18, -0.09), point(0.16, 0.04), point(0.04, 0.26)], 0.005, { bend: 0.035, n: 6 });
    }
  };
  return { kit, b, g, sheet, finish, pendant };
}

// Each side of the sliding door still shows a panel and its recessed pull.
export function buildBack(kit) {
  const shop = workshop(kit),
    { b, g, sheet, finish, pendant } = shop;
  const [x, X, y, Y] = rooms.back;
  const [, S] = room(shop, rooms.back, 0, 3.6, [[passage(sliding, 2.64)], [], [passage(serving), light(2.245, 0.9, 2.8)], [passage(backDoor, 2.3)]], {
    name: "parlour",
    dado: 0.87,
    frieze: 0.4,
  });
  deck(b, [...sliding, parlour.y[1], y], 0);
  deck(b, [x - thickness, x, ...backDoor], 0);
  const middle = track;
  for (const s of [-1, 1]) {
    const b = lining(), edge = centre - s * 0.004;
    const put = (u, v, z) => [edge + s * u, middle + v, z];
    leaf(b, put, centre - sliding[0] + 0.008, [0.01, 2.63], { rows: [0.26, 0.52, 0.22] });
    for (const d of [-1, 1]) {
      b.turned(
        "brass",
        put(0.064, d * 0.027, 1),
        put(0.064, d * 0.049, 1),
        [
          [0, 0.043],
          [0.8, 0.044],
          [1, 0.034],
        ],
        14,
        3,
      );
      b.rod("slate", put(0.064, d * 0.049, 1), put(0.064, d * 0.051, 1), 0.023, 0.023, 12);
    }
    const panel = kit.add(b, "Sliding door", kit.moving());
    panel.userData.slide = s;
  }
  b.box("brass", sliding, [middle - 0.01, middle + 0.01], [0.001, 0.005]);
  const hearth = corner(b, true);
  fireplace(b, g, hearth);
  for (const u of [-0.51, 0.51]) vase(b, hearth, [u, 0.12], 1.116, 0.25, "porcelain");
  framed(kit, b, g, hearth, 0, 1.93, 0.78, 0.51, "town-1882", { frame: "gilt" });
  rug(sheet, "rug", [-0.46, 2.76, 1.3, 4.89], 0.005);
  bookcase(b, g, set([1.075, Y - 0.16, 0], 2), 1.2, 2.24);
  upholstered(b, set([X - 0.36, 3.04, 0], 1), 1.85, { backs: 3, paint: "moss" });
  rocker(b, set([-0.58, 1.63, 0], 3));
  const desk = set([0.92, 2.61, 0]);
  table(b, desk, 0.52, 0.76);
  framed(kit, b, g, seen(S, 3.04 - y), 0, 1.97, 1.04, 0.64, "snow-1880", { nail: 0.52 });
  pendant(8, 3.6);
  finish("Back parlour");
}

export function buildWing(kit) {
  const shop = workshop(kit),
    { b, g, sheet, finish, pendant } = shop;
  const cuts = (run) => run.map((x) => light(x, 0.88, 2.32, 0.82));
  const dining = room(shop, rooms.dining, 0, 2.58, [[passage(service), passage(serving)], cuts([7.15, 9.32]), [passage(kitchenDoor)]], {
    dado: 1.04,
    frieze: 0.22,
  });
  room(shop, rooms.kitchen, 0, 2.58, [[passage(kitchenDoor)], cuts([11.59, 13.76]), [light(-2.45, 1.08, 2.28), passage(kitchenDoor)]], {
    dado: 1.13,
    frieze: 0,
    crown: 0.08,
  });
  for (const run of [service, serving]) deck(b, [...run, rooms.back[3], rooms.dining[2]], 0);
  deck(b, [...kitchenDoor, rooms.dining[3], rooms.kitchen[2]], 0);
  leaf(b, (u, d, z) => [kitchenDoor[0] + u, rooms.kitchen[3] + 0.038 + d, z], 0.914, [0, 2.19], { knob: 0.81 });
  // The yard exit is closed. The inner leaf folds back against the range room.
  leaf(b, (u, d, z) => [kitchenDoor[1] - 0.02 + d, rooms.kitchen[2] + u, z], 0.91, [0.004, 2.19], { knob: 0.81 });
  rug(sheet, "carpet", [-2.64, 0.03, 6.83, 9.75], 0.005);
  supper(b, g);
  framed(kit, b, g, seen(dining[3], 2.1), 0, 2.146, 0.54, 0.345, "mill-1882", { nail: 0, mat: 0.026 });
  range(b, g);
  pendant(10, 2.58);
  pendant(11, 2.58);
  finish("Dining room and kitchen");
}

export function buildChambers(kit) {
  const shop = workshop(kit),
    { b, g, sheet, pendant, finish } = shop;
  for (const [i, box] of [rooms.main, rooms.second].entries()) {
    const [x, X, y, Y] = box,
      run = largeDoors[i],
      center = i ? 3.48 : -3.17;
    const walls = room(shop, box, upper, 6.9, [i ? [] : [passage(bay.x, 2.69)], [], i ? [light(1.895, 4.5, 6.2)] : [], [passage(run)]], {
      name: i ? "hall" : "parlour",
      frieze: 0.29,
      dado: 0,
    });
    deck(b, [x - thickness, x, ...run], upper, { along: "x" });
    const end = i ? y : Y,
      put = (u, d, z) => [u, end + (i ? 1 : -1) * d, z + upper];
    // A pair of panelled cupboard doors fills the recess beside the flue.
    for (const u of [0.17, 0.95]) {
      leaf(b, (a, d, z) => put(u + a, 0.055 + d, z), 0.78, [0.04, 2.16], { knob: u < 0.5 ? 0.7 : 0.08 });
    }
    frame(b, put, [0.17, 1.73], [0.035, 2.16], 0.09, true, false, 0.01);
    rug(sheet, i ? "carpet" : "rug", [-0.42, 1.37, center - 1.23, center + 1.23], 4.005);
    bed(b, set([X - 0.06, center, 4], 1), 1.49, i ? "moss" : "claret");
    const table = set([3.065, center + (i ? -1.09 : 1.09), 4], 1);
    drawers(b, table, 0.46, 0.44, 0.7, { rows: 2, split: false });
    vase(b, table, [0, 0], 0.701, 0.19);
    const dresser = set([x + 0.24, i ? 3.8 : -4.24, 4], 3);
    drawers(b, dresser, 1.1, 0.43, 0.94, { rows: 4 });
    vase(b, dresser, [0.27, 0], 0.944, 0.28);
    books(b, dresser, [-0.46, -0.12], 0.06, 0.943, 0.2, 4);
    framed(kit, b, g, seen(walls[1], center - y), 0, 5.98, 0.72, 0.46, i ? "town-1882" : "harbor-1869");
    pendant(12 + i, 6.9);
  }
  bed(b, set([-2.855, -2.8, 4], 2), 0.82, "slate");
  rug(sheet, "runner", [-2.21, -1.59, -4.98, -2.13], 4.005);
  washroom(b);
  pendant(14, 6.9);
  pendant(15, 6.9);
  finish("Bedchambers and bath");
}

// In the middle house the tower takes the place of the canted bay.
export function buildBays(kit, middle) {
  const b = lining(),
    sheet = sheets(kit);
  for (const z of [0, upper]) {
    const [l, r] = bay.x,
      [v, w] = bay.y,
      top = z ? 6.69 : bay.head;
    const a = middle ? l : 0.29,
      c = middle ? r : 2.09;
    const edges = [
      [l, w],
      [a, v],
      [c, v],
      [r, w],
    ];
    const face = (height, paint) => b.face(paint, ...edges.map(([x, y]) => [x, y, height]));
    face(z, "boards");
    face(top, "plaster");
    for (let i = 0; i < 3; i++) {
      const { put, long } = side(edges[i], edges[i + 1]);
      const centers = i === 1 ? [long / 2 - 0.44, long / 2 + 0.44] : middle ? [] : [long / 2];
      const h = middle ? (z ? [4.52, 6.26] : windows.parlour[0].z) : z ? [4.36, 6.28] : [0.72, 2.92];
      const half = middle ? 0.34 : 0.33;
      const cuts = centers.map((t) => [t - half, t + half, ...h]);
      papered(b, sheet, put, [0, long], [z, top], cuts, { name: "parlour", frieze: 0, dado: 0 });
      for (const q of cuts) {
        sash(kit, b, put, q.slice(0, 2), h, { wide: 0.08, deep: 0.09, cap: false });
        curtains(b, sheet, put, q.slice(0, 2), h, { lace: 0.54 });
      }
      if (i === 1) curtains(b, sheet, put, [cuts[0][0], cuts[1][1]], h, { lace: 0, drapes: z ? "moss" : "plush", floor: z + 0.02, y: 0.08, over: 0.08 });
    }
  }
  kit.add(b, middle ? "Tower bays" : "Canted bays");
  sheet.done("Bay curtains");
}
