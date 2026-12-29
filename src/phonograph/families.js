// Five household studies, about 1881–84. The sequence is a hypothesis.
// See docs/research/stetson-post.md for the strength of each attribution.
import { lining, piece, raised } from "../hotel/hotelWood.js";
import { drawing } from "../machinery/workshop.js";
import { set, books, dressForm, hatBox, vase } from "./furnish.js";
import { reception } from "./parlour.js";

export const households = [
  {
    name: "Frauenthal",
    note: "The Frauenthals sold dry goods. The fabric samples and the north house are guesses.",
    theme: "Dry goods and callers",
    motif: 0,
    field: "#804352",
    hall: "#c29779",
    trim: "#47283c",
    leaf: "#b57766",
    flower: "#e9ad87",
    carpet: "#245868",
    colours: {
      moss: [0.025, 0.105, 0.14],
      plush: [0.29, 0.09, 0.12],
      claret: [0.21, 0.035, 0.09],
      oak: [0.26, 0.113, 0.078],
      beads: [0.22, 0.108, 0.065],
    },
  },
  {
    name: "Burke",
    note: "Lawyer Thomas Burke lived in the block. His house and library are conjectural.",
    theme: "A lawyer’s library",
    motif: 1,
    field: "#284562",
    hall: "#788895",
    trim: "#182737",
    leaf: "#697f8b",
    flower: "#bc7952",
    carpet: "#8e5029",
    colours: {
      moss: [0.105, 0.032, 0.022],
      plush: [0.025, 0.076, 0.125],
      claret: [0.062, 0.093, 0.154],
      oak: [0.123, 0.072, 0.05],
      beads: [0.137, 0.062, 0.035],
      boards: [0.255, 0.133, 0.065],
    },
  },
  {
    name: "Ferry",
    note: "The Ferrys planned to take the middle house. Mrs. Ferry and her daughter received callers here in 1883.",
    theme: "New Year’s reception",
  },
  {
    name: "Stetson",
    note: "Edith Ewing taught art at Mrs. Stetson’s in 1883. The adjoining house and studio location are inferred.",
    theme: "Edith Ewing’s studio",
    motif: 2,
    field: "#bbba91",
    hall: "#9ca78d",
    trim: "#435444",
    leaf: "#608273",
    flower: "#b35240",
    carpet: "#506877",
    colours: {
      moss: [0.18, 0.26, 0.225],
      plush: [0.295, 0.093, 0.058],
      claret: [0.08, 0.167, 0.155],
      oak: [0.4, 0.268, 0.15],
      beads: [0.32, 0.289, 0.19],
      walnut: [0.198, 0.104, 0.06],
    },
  },
  {
    name: "Post",
    note: "The Post family moved into the south house in 1881. The timber frame recalls their mill.",
    theme: "A mill owner’s model",
    motif: 3,
    field: "#aa7346",
    hall: "#b68a59",
    trim: "#57322a",
    leaf: "#7c4326",
    flower: "#e4ba72",
    carpet: "#33524a",
    colours: {
      moss: [0.225, 0.059, 0.022],
      plush: [0.056, 0.11, 0.084],
      claret: [0.196, 0.088, 0.03],
      oak: [0.29, 0.134, 0.047],
      beads: [0.24, 0.13, 0.077],
      walnut: [0.165, 0.074, 0.041],
    },
  },
];

const both = [-1, 1];
const box = (b, p, material, x, y, z, w, d, h) => piece(b, material, p, [x - w / 2, x + w / 2], [y - d / 2, y + d / 2], [z, z + h]);
function cabinet(b, p, top, shelves) {
  box(b, p, "walnut", 0, -0.236, 0, 1.1, 0.035, top);
  for (const s of both) {
    box(b, p, "walnut", s * 0.55, 0, 0, 0.045, 0.51, top);
    box(b, p, "oak", s * 0.55, 0.262, 0.08, 0.03, 0.02, top - 0.12);
    box(b, p, "walnut", s * 0.26, 0.01, 0.09, 0.51, 0.436, 0.475);
    raised(b, p, [s * 0.26 - 0.211, s * 0.26 + 0.211], [0.135, 0.52], { y: 0.23, paint: "walnut" });
    b.ball("brass", p(s * 0.08, 0.254, 0.47), 0.016, 6);
  }
  for (const z of [0, 0.57, ...shelves, top]) box(b, p, "walnut", 0, 0, z, 1.17, 0.52, 0.04);
  box(b, p, "oak", 0, 0, top + 0.04, 1.21, 0.54, 0.027);
}
function papers(b, p, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    const u = x + 0.013 * Math.cos(i * 2),
      v = y + 0.011 * Math.sin(i * 2);
    box(b, p, i % 2 ? "leather" : "walnut", u, v, z, 0.25, 0.184, 0.047);
    box(b, p, "cream", u, v + 0.003, z + 0.005, 0.251, 0.187, 0.036);
    box(b, p, "gilt", u, v + 0.091, z + 0.043, 0.18, 0.004, 0.002);
    z += 0.048;
  }
}
function correspondence(b, p, x, y, z) {
  box(b, p, "leather", x, y, z, 0.39, 0.255, 0.008);
  box(b, p, "linen", x, y, z + 0.008, 0.3, 0.206, 0.003);
  for (let i = 0; i < 8; i++)
    box(b, p, "drab", x - 0.02, y - 0.07 + 0.016 * i, z + 0.011, 0.18 + 0.025 * Math.sin(i * 3), 0.001, 0.0008);
  const u = x + 0.235;
  box(b, p, "slate", u, y - 0.07, z, 0.069, 0.069, 0.069);
  b.rod("brass", p(u, y - 0.07, z + 0.067), p(u, y - 0.07, z + 0.087), 0.031, 0.022, 10);
  b.rod("oak", p(u, y - 0.07, z + 0.08), p(u + 0.077, y - 0.09, z + 0.26), 0.005, 0.003, 7);
}
function swatches(b, p, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    const u = x + 0.01 * Math.sin(i * 9);
    box(b, p, ["claret", "cream", "moss", "wine", "olive", "gold"][i % 6], u, y, z, 0.32, 0.21, 0.032);
    box(b, p, "linen", u + 0.089, y + 0.107, z, 0.027, 0.003, 0.032);
    z += 0.033;
  }
}
function merchants(b, p, desk) {
  cabinet(b, p, 1.98, [0.94, 1.335]);
  for (const x of [-0.331, 0, 0.331]) swatches(b, p, x, 0, 0.61, x === 0 ? 7 : 9);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.146;
    const cloth = ["moss", "wine", "linen", "plush", "gold", "green", "cream"][i];
    b.rod(cloth, p(x, -0.14, 1.112), p(x, 0.153, 1.112), 0.067, 0.067, 12);
    b.rod("oak", p(x, 0.153, 1.112), p(x, 0.167, 1.112), 0.02, 0.02, 8);
  }
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.126;
    box(b, p, ["moss", "claret", "ash", "green"][i % 4], x, 0, 1.375, 0.114, 0.28, 0.54);
    for (const z of [1.43, 1.86]) box(b, p, "gold", x, 0.141, z, 0.114, 0.005, 0.014);
  }
  swatches(b, desk, -0.12, -0.08, 0.762, 5);
  for (const [x, y, c] of [
    [0.15, 0.15, "wine"],
    [0.21, 0.02, "moss"],
    [0.08, 0.04, "gold"],
  ]) {
    b.turned(
      "ash",
      desk(x, y, 0.76),
      desk(x, y, 0.9),
      [
        [0, 0.041],
        [0.1, 0.041],
        [0.1, 0.023],
        [0.9, 0.023],
        [0.9, 0.041],
        [1, 0.041],
      ],
      10,
      3,
    );
    b.rod(c, desk(x, y, 0.776), desk(x, y, 0.884), 0.036, 0.036, 12);
  }
  // A fan of callers' cards, beside the samples.
  for (let i = 0; i < 4; i++) box(b, desk, "linen", -0.21 + 0.036 * i, 0.173, 0.763 + i * 0.002, 0.093, 0.054, 0.002);
}
function library(b, p, desk) {
  cabinet(b, p, 2.17, [0.735, 1.085, 1.44, 1.79]);
  for (const z of [1.125, 1.48, 1.83]) {
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * 0.072,
        h = 0.246 + 0.02 * Math.sin(2 * i + z);
      box(b, p, ["wine", "walnut", "green"][Math.floor(z * 3) % 3], x, -0.061, z, 0.069, 0.255, h);
      for (const t of [0.025, h - 0.03, h - 0.083]) box(b, p, "gilt", x, 0.069, z + t, 0.061, 0.006, 0.006);
      box(b, p, "leather", x, 0.071, z + h - 0.075, 0.057, 0.004, 0.037);
    }
  }
  for (let i = -2; i <= 2; i++) {
    box(b, p, "oak", i * 0.204, -0.106, 0.78, 0.188, 0.226, 0.286);
    box(b, p, "cream", i * 0.204, 0.012, 0.967, 0.096, 0.01, 0.042);
    b.ball("brass", p(i * 0.204, 0.023, 0.874), 0.018, 7);
  }
  box(b, p, "walnut", 0, 0.05, 0.74, 1.18, 0.52, 0.035);
  papers(b, p, -0.34, 0.145, 0.777, 3);
  correspondence(b, p, 0.08, 0.146, 0.777);
  correspondence(b, desk, -0.026, 0.105, 0.762);
  papers(b, desk, -0.12, -0.17, 0.762, 4);
}
// An imagined landscape study, not a surviving work by Ewing.
function landscape() {
  return drawing(512, 384, (c, w, h) => {
    c.fillStyle = "#dac498";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#9caeb2";
    c.fillRect(14, 14, 484, 190);
    c.fillStyle = "#e6cf9f";
    c.beginPath();
    c.arc(338, 101, 39, 0, Math.PI * 2);
    c.fill();
    for (const [base, tone] of [
      [148, "#71838b"],
      [192, "#4d6763"],
      [230, "#314e45"],
    ]) {
      c.fillStyle = tone;
      for (let x = 14; x < 498; x++) {
        const y = base + Math.sin(0.022 * x + base) * 25 + Math.cos(0.075 * x) * 5 + Math.sin(2.6 * x) * 3;
        c.fillRect(x, y, 1, 266 - y);
      }
    }
    c.fillStyle = "#789698";
    c.fillRect(14, 261, 484, 108);
    for (let i = 0; i < 275; i++) {
      c.fillStyle = i % 3 ? "#486969" : "#ebcc8f";
      c.fillRect(18 + ((i * 127) % 440), 262 + ((i * 37) % 104), 3 + (i % 32), 1.5);
    }
    for (const [x, h] of [
      [49, 198],
      [91, 243],
      [129, 170],
      [432, 106],
      [468, 148],
    ]) {
      c.fillStyle = "#203d35";
      for (let i = 1; i < 42; i++) {
        const y = 315 - h + (i * h) / 42;
        const r = (0.15 + 0.033 * i) * h * 0.116;
        c.beginPath();
        c.moveTo(x, y - 28);
        c.lineTo(Math.max(14, x - r), y + 5);
        c.lineTo(Math.min(498, x + r), y);
        c.fill();
      }
    }
  });
}
function studio(kit, b, p, desk) {
  for (const s of both) {
    b.rod("ash", p(s * 0.46, 0.18, 0), p(s * 0.045, -0.09, 2.08), 0.032, 0.025, 8);
    b.rod("oak", p(s * 0.26, -0.22, 0), p(0, -0.065, 1.84), 0.026, 0.026, 8);
  }
  box(b, p, "oak", 0, -0.053, 0.68, 0.073, 0.072, 1.52);
  box(b, p, "walnut", 0, 0.092, 0.859, 1.07, 0.26, 0.047);
  box(b, p, "linen", 0, 0.139, 0.906, 0.902, 0.061, 0.698);
  kit.label(landscape(), p(0, 0.171, 1.255), [0, -1, 0], [0, 0, 1], 0.876, 0.664);
  box(b, p, "ash", 0, 0.067, 1.604, 0.247, 0.24, 0.041);
  b.ball("brass", p(0, 0.2, 1.625), 0.023, 7);
  box(b, desk, "walnut", -0.08, 0.096, 0.762, 0.38, 0.244, 0.026);
  for (let i = 0; i < 6; i++)
    b.rod(
      ["red", "gold", "white", "green", "water", "slate"][i],
      desk(-0.21 + 0.048 * i, 0.04, 0.789),
      desk(-0.21 + 0.048 * i, 0.04, 0.807),
      0.022,
      0.016,
      8,
    );
  const x = 0.22;
  b.rod("porcelain", desk(x, -0.046, 0.762), desk(x, -0.046, 0.907), 0.055, 0.065, 14);
  for (let i = 0; i < 7; i++) {
    const u = x + 0.035 * (i - 3),
      v = -0.046 + 0.075 * Math.sin(i * 8),
      z = 1.03 + i * 0.013;
    b.rod("oak", desk(x, -0.046, 0.77), desk(u, v, z), 0.005, 0.004, 5);
    b.rod("bronze", desk(u, v, z), desk(u, v, z + 0.043), 0.011, 0.005, 6);
  }
  for (let i = 0; i < 3; i++) box(b, desk, i === 1 ? "ash" : "cream", -0.07, -0.169, 0.763 + 0.011 * i, 0.307, 0.211, 0.01);
}
function mill(b, p, desk) {
  cabinet(b, p, 0.9, []);
  // A timber-frame sample. Four bents and two purlins under the ridge.
  box(b, p, "walnut", 0, 0, 0.968, 1.08, 0.486, 0.067);
  for (const x of [-0.456, -0.152, 0.152, 0.456]) {
    for (const s of both) {
      box(b, p, "ash", x, s * 0.182, 1.036, 0.025, 0.025, 0.33);
      b.rod("ash", p(x, s * 0.225, 1.33), p(x, 0, 1.532), 0.019, 0.019, 4);
      b.rod("fir", p(x, s * 0.182, 1.248), p(x, s * 0.072, 1.356), 0.011, 0.011, 4);
    }
    box(b, p, "oak", x, 0, 1.34, 0.028, 0.41, 0.022);
    box(b, p, "ash", x, 0, 1.362, 0.022, 0.022, 0.158);
  }
  for (const y of [-0.18, 0, 0.18]) box(b, p, "walnut", 0, y, y ? 1.365 : 1.514, 0.993, 0.021, 0.024);
  for (const s of both)
    for (let i = 0; i < 3; i++) box(b, p, ["ash", "oak", "walnut"][i], s * 0.26, 0, 0.61 + 0.067 * i, 0.43, 0.312, 0.062);
  box(b, desk, "cream", 0, 0, 0.762, 0.63, 0.47, 0.005);
  for (const x of [-0.247, -0.121, 0.017, 0.148]) box(b, desk, "slate", x, 0, 0.768, 0.004, 0.29, 0.001);
  for (const y of [-0.145, 0.145]) box(b, desk, "slate", -0.05, y, 0.768, 0.4, 0.004, 0.001);
  for (const y of [-0.225, 0.225]) b.rod("linen", desk(-0.31, y, 0.81), desk(0.31, y, 0.81), 0.046, 0.046, 14);
  box(b, desk, "ash", 0.165, 0.008, 0.773, 0.055, 0.307, 0.022);
  box(b, desk, "brass", 0.047, -0.12, 0.772, 0.285, 0.024, 0.014);
}

export function furnish(kit, index) {
  const b = lining(),
    g = lining(),
    p = set([3.059, -2.65, 0], 1),
    desk = set([1.05, -2.75, 0]);
  const back = set([1.076, 5.79, 0], 2),
    chest = set([-0.68, -4.24, 4], 3);
  switch (index) {
    case 0:
      merchants(b, p, desk);
      swatches(b, back, -0.16, 0, 2.241, 5);
      swatches(b, chest, 0.04, 0.063, 0.942, 4);
      break;
    case 1:
      library(b, p, desk);
      papers(b, back, 0.25, 0.03, 2.241, 4);
      papers(b, chest, -0.023, 0.063, 0.942, 3);
      break;
    case 2:
      reception(kit, b, g, desk);
      break;
    case 3:
      studio(kit, b, p, desk);
      for (let j = 0; j < 3; j++) box(b, back, "linen", -0.15 + j * 0.12, 0.02, 2.241, 0.35, 0.055, 0.38 - j * 0.045);
      box(b, chest, "leather", 0.04, 0.064, 0.942, 0.29, 0.22, 0.066);
      break;
    case 4:
      mill(b, p, desk);
      books(b, back, [-0.31, 0.04], 0.023, 2.241, 0.25, 5);
      box(b, chest, "oak", 0.04, 0.063, 0.942, 0.31, 0.21, 0.097);
      box(b, chest, "brass", 0.04, 0.17, 0.968, 0.052, 0.005, 0.038);
      break;
  }
  belongings(b, index);
  kit.add(b, households[index].theme);
  if (index === 2) kit.clear(g, "Glass of the organ");
}

// The same table, with a different use in each back parlor. Stored
// materials at the gable echo the work below.
function belongings(b, index) {
  const table = set([0.92, 2.61, 0.76]),
    loft = set([-0.45, -3.04, 7.15]);
  if (index === 0) {
    dressForm(b, loft);
    swatches(b, table, -0.19, -0.09, 0, 3);
    for (const s of both) {
      // Open swatch book and a measuring tape.
      box(b, table, "leather", 0.097 * s, 0.15, 0.002, 0.194, 0.17, 0.033);
      for (let i = 0; i < 4; i++)
        box(b, table, ["wine", "green", "gold", "plush"][i], 0.097 * s, 0.09 + 0.038 * i, 0.036, 0.16, 0.034, 0.003);
    }
    box(b, table, "cream", 0.255, -0.07, 0, 0.03, 0.44, 0.006);
    for (let j = 0; j < 20; j++) box(b, table, "black", 0.25, -0.268 + 0.021 * j, 0.006, 0.018, 0.001, 0.001);
  } else if (index === 1) {
    correspondence(b, table, 0.035, -0.09, 0);
    papers(b, table, -0.12, 0.195, 0.002, 3);
    for (let i = 0; i < 4; i++) {
      const z = 0.208 * i;
      box(b, loft, "walnut", 0, 0, z, 0.69, 0.411, 0.202);
      box(b, loft, "ash", 0, 0.206, z + 0.015, 0.65, 0.018, 0.17);
      box(b, loft, "brass", 0, 0.222, z + 0.057, 0.143, 0.015, 0.085);
      box(b, loft, "cream", 0, 0.231, z + 0.071, 0.119, 0.003, 0.056);
    }
  } else if (index === 2) {
    books(b, table, [-0.29, 0.02], 0.06, 0.004, 0.2, 3);
    vase(b, table, [0.23, -0.1], 0.005, 0.29, "slate", 1.4);
    for (let i = 0; i < 3; i++) hatBox(b, loft, [0, 0], i * 0.27, 0.239 - 0.024 * i, 0.265, ["cream", "wine", "olive"][i]);
  } else if (index === 3) {
    for (let i = 0; i < 3; i++) {
      const h = 0.87 - i * 0.144,
        w = 0.49 - 0.055 * i;
      box(b, loft, "linen", 0.105 * i, 0.052 * i, 0, w * 2, 0.05, h);
      for (const s of both) box(b, loft, "oak", 0.105 * i + s * (w - 0.023), 0.052 * i + 0.026, 0, 0.046, 0.01, h);
    }
    box(b, table, "oak", 0, 0, 0.001, 0.6, 0.412, 0.027);
    box(b, table, "linen", 0, 0, 0.029, 0.52, 0.36, 0.003);
    for (let i = 0; i < 3; i++)
      b.rod("fir", table(-0.18 + i * 0.015, 0.229, 0.01), table(0.113 + i * 0.015, 0.27, 0.01), 0.009, 0.008, 6);
    for (const x of [-0.06, 0.052, 0.158]) b.ball(x < 0 ? "claret" : "gold", table(x, 0.035, 0.085), 0.054, 8);
  } else {
    papers(b, table, 0.12, 0.11, 0, 2);
    for (let i = 0; i < 3; i++) {
      box(b, table, ["ash", "oak", "walnut"][i], -0.03, -0.189, 0.041 * i, 0.44, 0.134, 0.04);
      const x = -0.37 + i * 0.25;
      for (let j = 0; j < 4; j++) box(b, loft, ["oak", "ash", "fir"][i], x, 0.064 * j, 0, 0.208, 0.057, 1.42 - j * 0.14 - i * 0.13);
    }
  }
}
