// The books on the shelf of the exchange, as they were scanned. seattle/books.py makes the
// pictures in public/books. Picture 0 is the cover and lies on the right, so every even picture
// is the right-hand page of its leaf, as in the volume itself. runs tells which printed page is
// which picture: [first, last, picture minus page]. Folded plates shift the numbers.
const google = (at) => `Scanned by Google at ${at}, from the Internet Archive`;
const year = (n, y, town, title, days, index, runs) => ({ marks: [[title, `${n} meeting, ${town}, ${y}`], ...days.map((k, i) => [k, ["The second day", "The third day"][i], 1]), [index, "Index", 1]], runs: runs.map((r) => [...r, String(y)]) });
const meetings = [
  year("Seventh", 1885, "Providence", 4, [61, 146], 192, [[3, 88, 3], [89, 189, 5]]),
  year("Eighth", 1886, "St. Louis", 198, [273, 315], 358, [[3, 52, 197], [53, 162, 199]]),
  year("Ninth", 1887, "Pittsburgh", 362, [424], 483, [[3, 48, 361], [49, 72, 363], [73, 120, 365]]),
  year("Tenth", 1888, "New York", 486, [519], 624, [[3, 118, 485], [119, 140, 487]]),
  year("Eleventh", 1889, "Minneapolis", 628, [673], 757, [[3, 96, 627], [97, 131, 629]]),
  year("Twelfth", 1890, "Detroit", 762, [819], 886, [[3, 90, 761], [91, 127, 763]]),
];
const at = (runs, list) => list.map(([p, title]) => [pictureOf({ runs }, p), title]);
const lockwood = [[5, 192, 5]], poole = [[9, 148, 11], [149, 168, 13], [169, 190, 15], [191, 288, 17]];

// size is the height of a page, its width and the thickness of the book in metres. blank tells
// which pictures the scan does not have: there the book shows its own cloth.
export const scans = [
  {
    id: "lockwood", title: "Practical Information for Telephonists", by: "T. D. Lockwood", year: "New York, 1882", spine: ["LOCKWOOD", "INFORMATION FOR TELEPHONISTS", "1882"],
    n: 202, aspect: 0.742, size: [0.168, 0.125, 0.021], cloth: "#22392b", paint: "green", item: "practicalinform00lockgoog", from: google("Harvard"), runs: lockwood, blank: [],
    marks: [[6, "Title"], [8, "Contents"], ...at(lockwood, [
      [5, "Preface"], [7, "Historical sketch of electricity"], [18, "The speaking telephone"], [22, "How to build a short line"], [34, "The earth"], [44, "The magneto-telephone"], [55, "The Blake transmitter"],
      [64, "Disturbances on telephone lines"], [77, "The telephone switch-board"], [89, "The magneto bell"], [96, "Transmitter batteries"], [103, "Lightning"], [111, "The telephone inspector"], [120, "His daily work"],
      [127, "The inspector on detective duty"], [143, "His daily routine"], [150, "Individual calls"], [158, "Telephone wires versus electric light wires"], [167, "Electric bells, part I"], [174, "Electric bells, part II"],
      [182, "Housetop lines, pole lines and cables"], [186, "Anticipations of great discoveries"]])],
  },
  {
    id: "victoria", title: "Telephone Exchange. Rules, Regulations, Stations, etc.", by: "Victoria and Esquimalt Telephone Company", year: "Victoria, B.C., 1881", spine: ["VICTORIA", "RULES", "1881"],
    n: 32, aspect: 0.62, size: [0.212, 0.131, 0.004], cloth: "#5a5446", paint: "olive", item: "cihm_16351", from: "Photographed for the Canadian Institute for Historical Microreproductions, from the Internet Archive", runs: [[2, 28, 1]], blank: [],
    marks: [[2, "Title"], [4, "The telephone"], [6, "The Blake transmitter"], [8, "Messenger service"], [10, "To signal, and to answer"], [12, "To speak"], [13, "Tariff"], [14, "Fire alarm"], [18, "Private lines"], [20, "List of subscribers"], [24, "The electric light"], [28, "Fire insurance companies"]],
  },
  {
    id: "poole", title: "The Practical Telephone Handbook", by: "Joseph Poole", year: "London, 1891", spine: ["POOLE", "PRACTICAL TELEPHONE HANDBOOK", "1891"],
    n: 316, aspect: 0.715, size: [0.17, 0.122, 0.03], cloth: "#141b26", paint: "jacket", item: "practicalteleph03poolgoog", from: google("the University of Wisconsin"), runs: poole, blank: [],
    marks: [[9, "A roof with its rack, frontispiece"], [10, "Title"], [14, "Contents"], ...at(poole, [
      [9, "I. Preliminary"], [28, "II. Batteries"], [39, "III. History"], [54, "IV. Receivers"], [64, "V. Transmitters"], [84, "VI. Signalling apparatus"], [114, "VII. Switches and switch-boards"], [134, "The Standard switch-board"],
      [148, "VIII. Multiple switch-boards"], [162, "IX. Special exchange systems"], [182, "X. Test-room appliances"], [198, "XI. Outdoor construction"], [225, "XII. Long-distance working"], [241, "XIII. Faults"], [254, "XIV. Underground work"],
      [261, "XV. Other apparatus"], [275, "Appendix"], [285, "Index"]])],
  },
  {
    id: "meetings", title: "Meetings of the National Telephone Exchange Association", by: "Six meetings bound as one", year: "1885 to 1890", spine: ["TELEPHONE EXCHANGE", "ASSOCIATION MEETINGS", "1885–90"],
    n: 892, aspect: 0.64, size: [0.229, 0.147, 0.058], cloth: "#4b2a17", paint: "leather", item: "meetingnational00assogoog", from: google("the University of Michigan"), runs: meetings.flatMap((m) => m.runs), blank: [0, 891],
    marks: meetings.flatMap((m) => m.marks),
  },
];
export const scan = (id) => scans.find((b) => b.id === id);
// Printed page -> picture. Where six meetings count anew, the year tells them apart.
export function pictureOf({ runs }, page, of) {
  const run = runs.find(([a, b, , y]) => page >= a && page <= b && (!of || y === String(of)));
  return run ? page + run[2] : -1;
}
// Picture -> [printed page, year or undefined], or null for a cover, a plate or a blank.
export function printed({ runs }, k) {
  const run = runs.find(([a, b, d]) => k - d >= a && k - d <= b);
  return run ? [k - run[2], run[3]] : null;
}
export const picture = (book, k) => (k < 0 || k >= book.n || book.blank.includes(k) ? null : `books/${book.id}/${String(k).padStart(3, "0")}.webp`);
