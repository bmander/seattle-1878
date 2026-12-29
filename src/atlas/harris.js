// The map of 1875 by S. C. Harris under the town. seattle/maps/harris.py has drawn it anew as lines
// and laid it on the ground, in metres in the axes of the walk.
import { bytes } from "../bytes.js";
import { HARRIS } from "../files.js";
import { boxOf, meets } from "../footprints.js";

const PAPER = "#f5eedb", INK = "#2c2721", WATER = "#e4ebe6", PARK = "#dfe6cb", LINING = "#6f8b94", LOT = "#6d6558", LOST = "#a08c70";
// The hand of each kind of letters: the face, whether the letters are only outlined, and the ink.
const SERIF = "display, Georgia, serif", SANS = "ui, sans-serif";
const hands = {
  street: ["italic 500", SANS], owner: ["italic 500", SANS], small: ["500", SANS], sans: ["500", SANS], ownerbold: ["italic 700", SANS], plat: ["800", SANS], condensed: ["800", SANS],
  claim: ["400", SERIF, false, "#4a4338"], fat: ["900", SERIF], city: ["900", SERIF], scriptbold: ["italic 900", SERIF], reference: ["700", SERIF], table: ["italic 500", SERIF],
  script: ["italic 700", SERIF, true], hatch: ["800", SERIF, true], title: ["800", SERIF, true],
};
// The share of the size of a letter that a capital is high.
const CAPITAL = 0.7;
const pairs = (flat) => Array.from({ length: flat.length / 2 }, (_, i) => [flat[2 * i], flat[2 * i + 1]]);

function trace(lines, closed) {
  const path = new Path2D();
  for (const line of lines) {
    for (let i = 0; i < line.length; i += 2) path[i ? "lineTo" : "moveTo"](line[i], line[i + 1]);
    if (closed) path.closePath();
  }
  return path;
}
function prepare(sheet) {
  const open = (lines) => trace(lines, false), shut = (lines) => trace(lines, true), rings = new Path2D(), pale = new Path2D(), r = 10 * sheet.metre;
  for (const [, x, y, , lost] of sheet.numbers) {
    const path = lost ? pale : rings;
    path.moveTo(x + r, y);
    path.arc(x, y, r, 0, 7);
  }
  return {
    ...sheet, rings, pale, box: boxOf(pairs(sheet.paper)),
    paper: shut([sheet.paper]), frame: shut(sheet.frame), band: shut([sheet.band]), water: shut(sheet.water), lining: open(sheet.lining), shore: open(sheet.shore),
    blocks: shut(sheet.blocks), lots: open(sheet.lots), lostBlocks: shut(sheet.lostBlocks), lostLots: open(sheet.lostLots),
    parks: shut(sheet.parks), grounds: shut(sheet.grounds), tract: open(sheet.tract), section: open(sheet.section), claim: open(sheet.claim),
    buildings: shut(sheet.buildings), road: open(sheet.road), rails: sheet.rails.map(([kind, line]) => [kind, open([line])]), dark: shut(sheet.dark), light: shut(sheet.light),
    // Every line of letters with how far along it each corner lies.
    letters: sheet.letters.map(([hand, high, text, flat]) => {
      const line = pairs(flat), far = [0];
      for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
      const [w, s, e, n] = boxOf(line);
      return { hand, high, text, line, far, box: [w - high, s - high, e + high, n + high] };
    }),
  };
}

const AGAIN = 5000, waiting = new Set();
let sheet = null, asked = -Infinity, coming = false;
// Fetched when somebody first looks. If that fails, again after so many milliseconds.
function wanted(loaded) {
  if (sheet) return sheet;
  if (!coming && performance.now() < asked + AGAIN) return null;
  waiting.add(loaded);
  if (coming) return null;
  coming = true;
  const settle = () => {
    coming = false;
    asked = performance.now();
    for (const hear of waiting) hear();
    waiting.clear();
  };
  bytes(HARRIS).then((a) => { sheet = prepare(JSON.parse(new TextDecoder().decode(a))); }).catch((error) => console.error(error)).then(settle);
  return null;
}

// The letters of a line stand as far apart as on the sheet, each along the line. Where ours are
// wider than those of Harris they are pressed together.
const widths = new Map();
function measured(g, face, text) {
  const key = face + text;
  if (!widths.has(key)) {
    g.font = face;
    widths.set(key, [...text].map((c) => g.measureText(c).width / 100));
  }
  return widths.get(key);
}
function letter(g, view, { hand, high, text, line, far }) {
  const size = high / CAPITAL, [weight, family, hollow, ink = INK] = hands[hand], wide = measured(g, `${weight} 100px ${family}`, text), all = wide.reduce((sum, w) => sum + w, 0) * size;
  const long = far.at(-1), fit = Math.min(1, long / all), gap = wide.length > 1 ? (long - all * fit) / (wide.length - 1) : 0, base = g.getTransform();
  g.font = `${weight} ${size * view.scale}px ${family}`;
  g.fillStyle = hollow ? PAPER : ink;
  g.strokeStyle = INK;
  g.lineWidth = Math.max(0.7, 1.6 * view.scale);
  let at = 0, i = 1;
  [...text].forEach((c, k) => {
    const step = wide[k] * size * fit, middle = at + step / 2;
    at += step + gap;
    while (i < line.length - 1 && far[i] < middle) i++;
    const [a, b] = [line[i - 1], line[i]], t = (middle - far[i - 1]) / (far[i] - far[i - 1]), p = view.px([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    if (c === " " || p[0] < -80 || p[1] < -80 || p[0] > view.wide + 80 || p[1] > view.high + 80) return;
    const u = view.px(a), v = view.px(b);
    g.translate(...p);
    g.rotate(Math.atan2(v[1] - u[1], v[0] - u[0]));
    g.scale(fit, 1);
    if (hollow) g.strokeText(c, 0, 0);
    g.fillText(c, 0, 0);
    g.setTransform(base);
  });
}

// Like drawSheets() of sheets.js, which calls it.
export function drawHarris(g, view, loaded) {
  const map = wanted(loaded);
  if (!map) return { drawn: 0, coming: +coming };
  const { wide, high, scale } = view, box = boxOf([[0, 0], [wide, 0], [wide, high], [0, high]].map((p) => view.world(p)));
  if (!meets(map.box, box)) return { drawn: 0, coming: 0 };
  const [o, p, q] = [[0, 0], [1, 0], [0, 1]].map((at) => view.px(at)), unit = map.metre;
  g.save();
  const base = g.getTransform();
  g.transform(p[0] - o[0], p[1] - o[1], q[0] - o[0], q[1] - o[1], o[0], o[1]);
  g.lineJoin = "round";
  // The width of a line is in pixels of the scan, but no line is thinner than so many on the screen,
  // and close to it the thin ones grow no more.
  const line = (path, color, width, least = 0.4, dash = []) => {
    g.setLineDash(dash.map((v) => v * unit));
    g.strokeStyle = color;
    g.lineWidth = Math.max(width <= 3 ? Math.min(width * unit, (1.8 * width) / scale) : width * unit, least / scale);
    g.stroke(path);
  };
  const fill = (path, color) => { g.fillStyle = color; g.fill(path); };
  fill(map.paper, PAPER);
  fill(map.water, WATER);
  // Lines that would run into one another fade out.
  const fade = (from, to) => Math.max(0, Math.min(1, (scale - from) / (to - from)));
  const fading = (share, draw) => { if (share) (g.globalAlpha = share), draw(), (g.globalAlpha = 1); };
  fading(0.25 + 0.75 * fade(0.15, 0.6), () => line(map.lining, LINING, 0.9));
  fill(map.parks, PARK);
  line(map.parks, INK, 1.4);
  fading(fade(0.18, 0.5), () => (line(map.lots, LOT, 0.8), line(map.lostLots, LOST, 0.8, 0.4, [5, 4])));
  line(map.blocks, INK, 1.7);
  line(map.lostBlocks, LOST, 1.7, 0.4, [5, 4]);
  line(map.grounds, INK, 1.7);
  line(map.tract, INK, 1.3);
  line(map.section, INK, 1.1, 0.4, [16, 5]);
  line(map.claim, INK, 2);
  line(map.shore, INK, 3, 0.9);
  fill(map.buildings, "#2c272199");
  line(map.road, INK, 7);
  line(map.road, PAPER, 5, 0);
  line(map.road, INK, 1, 0);
  for (const [kind, track] of map.rails) {
    if (kind === "checkered") line(track, INK, 11, 2), line(track, PAPER, 7.4, 1, [11, 11]);
    else line(track, INK, 1.8, 0.8), line(track, INK, 9, 0, [1.8, 4.2]);
  }
  line(map.frame, INK, 2);
  line(map.band, INK, 15);
  fill(map.light, PAPER);
  line(map.light, INK, 1.7);
  fill(map.dark, INK);
  line(map.dark, INK, 1.7);
  const numbered = 12 * unit * scale > 5.5;
  if (numbered) for (const [path, ink] of [[map.pale, LOST], [map.rings, INK]]) fill(path, PAPER), line(path, ink, 1);
  g.setLineDash([]);
  g.setTransform(base);

  g.textAlign = "center";
  if (numbered) {
    const inner = g.getTransform();
    g.font = `600 ${12 * unit * scale}px ${SANS}`;
    for (const [text, x, y, turn, lost] of map.numbers) {
      const at = text && view.px([x, y]);
      if (!at || at[0] < -20 || at[1] < -20 || at[0] > wide + 20 || at[1] > high + 20) continue;
      // Turned by quarters until it stands upright here.
      const [a, b] = [view.px([0, 0]), view.px([Math.cos(turn), Math.sin(turn)])], angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
      g.translate(...at);
      g.rotate(angle - (Math.round(angle / (Math.PI / 2)) * Math.PI) / 2);
      g.fillStyle = lost ? LOST : INK;
      g.fillText(text, 0, 4.2 * unit * scale);
      g.setTransform(inner);
    }
  }
  for (const words of map.letters) {
    const size = (words.high / CAPITAL) * scale;
    if (size < 5 || !meets(words.box, box)) continue;
    // What is too large to be read as a word stands back behind the rest.
    g.globalAlpha = Math.max(0.16, Math.min(1, 1 - (size - 34) / 60));
    letter(g, view, words);
  }
  g.restore();
  return { drawn: 1, coming: 0 };
}
