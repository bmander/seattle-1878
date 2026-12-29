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
  ["front", "windows, doors and porches, which are drawn by rule", "their fronts"], ["date", "whether they stood in this year", "their dates"],
  ["ground", "the open ground, its shape and what grew on it"], ["street", "the streets and wharves"],
];
export const partNames = PARTS.map(([name]) => name);

// The bands of the legend, each from so many metres on, the coarsest first. One hue on the dark of
// the page: the finer, the lighter.
export const BANDS = [
  [100, "#2a2530", "over 100 m"], [30, "#503d3b", "30 to 100 m"], [10, "#6e5040", "10 to 30 m"], [3, "#966c46", "3 to 10 m"],
  [1, "#c08d50", "1 to 3 m"], [0.3, "#e3b46a", "30 cm to 1 m"], [0.1, "#f7d795", "10 to 30 cm"], [0, "#fff6dc", "under 10 cm"],
];
export const bandOf = (metres) => BANDS.findIndex(([from]) => metres >= from);
export const colorOf = (metres) => BANDS[bandOf(metres)][1];

// "35 cm", "1.4 m", "140 m". Two figures are more than any of them is good for.
export function words(metres) {
  if (metres < 0.095) return `${Math.max(1, Math.round(metres * 100))} cm`;
  if (metres < 0.975) return `${Math.round(metres * 20) * 5} cm`;
  if (metres < 9.95) return `${+metres.toFixed(1)} m`;
  if (metres < 995) return `${+metres.toPrecision(2)} m`;
  return `${+(metres / 1000).toPrecision(2)} km`;
}
