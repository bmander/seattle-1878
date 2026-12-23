// The letters of the signs, in one texture. A letter is a face with the place of its
// cell. The widths are fixed here, so that a sign is as long without a canvas.
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&.,'-/()$!:+ №½";
const WIDE = { I: 0.42, J: 0.62, L: 0.68, M: 1, W: 1.08, 1: 0.5, ".": 0.32, ",": 0.32, "'": 0.28, "-": 0.44, "/": 0.5, "(": 0.42, ")": 0.42, "!": 0.36, ":": 0.34, " ": 0.42, "&": 0.92, "№": 1.1, "½": 0.9 };
export const FONTS = ["serif", "block"];
const COLS = 16, ROWS = 8, CELL = 128, EM = 100;

const width = (c, font) => (WIDE[c] ?? 0.78) * (font ? 0.84 : 1);
// [x0, x1, y0, y1] of a letter in the units of the face attribute, and its width as a
// share of the height of the line.
export function glyph(char, font = 0) {
  const at = Math.max(0, CHARS.indexOf(char)), i = at + font * 64;
  const known = CHARS.includes(char) ? char : " ";
  const wide = width(known, font), x = i % COLS, y = Math.floor(i / COLS);
  const u = (v) => Math.round((v / COLS) * 32767), w = (v) => Math.round((1 - v / ROWS) * 32767);
  const share = Math.min(1, (wide * EM) / CELL);
  return { box: [u(x + 0.02), u(x + 0.02 + 0.96 * share), w(y + 0.98), w(y + 0.02)], wide: (wide * EM) / CELL };
}
export const plainText = (text) => [...String(text).toUpperCase().replace(/[’‘]/g, "'").replace(/[–—]/g, "-")];

export function drawGlyphs(T) {
  const canvas = document.createElement("canvas");
  canvas.width = COLS * CELL;
  canvas.height = ROWS * CELL;
  const g = canvas.getContext("2d");
  g.fillStyle = "black";
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.fillStyle = "white";
  g.textBaseline = "alphabetic";
  FONTS.forEach((name, font) => {
    g.font = font ? `800 ${EM}px "Arial Narrow","Helvetica Neue",Arial,sans-serif` : `bold ${EM}px Georgia,"Times New Roman",serif`;
    [...CHARS].forEach((c, k) => {
      const i = k + font * 64, wide = width(c, font) * EM, natural = g.measureText(c).width || 1;
      g.save();
      g.translate((i % COLS) * CELL + 3 + wide * 0.04, Math.floor(i / COLS) * CELL + 98);
      g.scale((wide * 0.92) / natural, 1.02);
      g.fillText(c, 0, 0);
      g.restore();
    });
  });
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  map.colorSpace = T.NoColorSpace;
  return map;
}
