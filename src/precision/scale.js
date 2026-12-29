// The meter of how precisely something is known, in metres, from tens of metres down to
// centimetres. The build and the page share it.

// On the map a square has one byte, 48 steps to a power of ten from a centimetre up.
const FINEST = 0.01, STEPS = 48;
export const NONE = 255;
export const byteOf = (metres) => Math.max(0, Math.min(NONE - 1, Math.round(STEPS * Math.log10(metres / FINEST))));
export const metresOf = (byte) => FINEST * 10 ** (byte / STEPS);

// What an error is made of. A square of the map names the one that weighs most, by its number. The last
// words are for a list of buildings.
export const PARTS = [
  ["place", "where the buildings stand", "where they stand"], ["size", "how large they are", "how large they are"], ["height", "how high they are", "how high they are"],
  ["date", "whether they stood in this year", "their dates"],
  ["ground", "the open ground, its shape and what grew on it"], ["street", "the streets and wharves"],
];
// What is right to so many metres is where it should be: nobody in the street would see it.
export const EXACT = 3;
export const partNames = PARTS.map(([name]) => name);

// Detail has a byte as well: how many particular things a square has, from a tenth up. 0 is none.
export const manyByte = (n) => (n > 0 ? Math.max(1, Math.min(NONE - 1, 1 + Math.round(STEPS * Math.log10(n * 10)))) : 0);
export const manyOf = (byte) => (byte ? 10 ** ((byte - 1) / STEPS) / 10 : 0);

// The bands of the legend, each from so many metres on, the coarsest first. One hue on the dark of
// the page: the finer, the lighter.
export const BANDS = [
  [100, "#2a2530", "over 100 m"], [30, "#503d3b", "30 to 100 m"], [10, "#6e5040", "10 to 30 m"], [3, "#966c46", "3 to 10 m"],
  [1, "#c08d50", "1 to 3 m"], [0.3, "#e3b46a", "30 cm to 1 m"], [0.1, "#f7d795", "10 to 30 cm"], [0, "#fff6dc", "under 10 cm"],
];
export const bandOf = (metres) => BANDS.findIndex(([from]) => metres >= from);
// Those of detail, by the particular things in a square. Another hue, as it is another question.
export const MANY = [
  [0, "#25303b", "under 1"], [1, "#2b4558", "1 to 3"], [3, "#305d78", "3 to 10"], [10, "#357899", "10 to 30"],
  [30, "#4495b8", "30 to 100"], [100, "#6fb4d1", "100 to 300"], [300, "#a6d3e6", "300 to 1,000"], [1000, "#e4f4fb", "over 1,000"],
];
export const manyBand = (n) => MANY.findLastIndex(([from]) => n >= from);
// What a building is with both answers in hand: [color, words], the goal last.
export const CLASSES = [
  ["#6b6764", "Stock, place or size uncertain"], ["#bd8636", "Stock, in the right place"],
  ["#3d9be0", "Own look, place or size uncertain"], ["#f6f3e4", "Own look, in the right place"],
];
export const classOf = (metres, own) => (own ? 2 : 0) + (metres <= EXACT ? 1 : 0);
export const colorOf = (metres) => BANDS[bandOf(metres)][1];

// "35 cm", "1.4 m", "140 m". Two figures are more than any of them is good for.
export function words(metres) {
  if (metres < 0.095) return `${Math.max(1, Math.round(metres * 100))} cm`;
  if (metres < 0.975) return `${Math.round(metres * 20) * 5} cm`;
  if (metres < 9.95) return `${+metres.toFixed(1)} m`;
  if (metres < 995) return `${+metres.toPrecision(2)} m`;
  return `${+(metres / 1000).toPrecision(2)} km`;
}
