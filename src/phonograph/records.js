// What there is to hear beside the machine. The house is there from 1881 on, and what one could
// play in a house changed under its roof. Until December 1896 there is a tinfoil phonograph with
// one sheet of foil, then an Edison Home Phonograph with cylinders of wax, and the row of boxes
// grows with the slider of years. Recordings from before 1923 have been in the public domain in
// the United States since 2022. public/sound/credits.txt names the files and their sources.
//
//   out       from when on it stands there, as a year with its fraction: when it was made or sold,
//             and the end of that year where nothing nearer is known
//   when      the same in words
//   rpm       turns in a minute. Those of 1898 and 1899 are what the owner of the cylinder states,
//             the moulded ones turned 160, and the oldest are taken to be like their neighbours
//   wax       brown, or black as the moulded cylinders since 1902
//   n         the number in the catalogue, where the source of the file gives it
//   long      seconds, until the file itself tells
export const HOME = 1896.95; // the Home Phonograph was for sale from December 1896 on

export const foils = [
  { id: "st-louis-foil", title: "Cornet solo", of: "A tune that nobody has named yet", by: "Unknown cornetist", when: "in St. Louis on June 22, 1878", year: 1878, out: 1878.47, long: 22 },
];
export const cylinders = [
  { id: "bell-buoy", title: "The Bell Buoy", of: "Song with piano", by: "J. W. Myers", maker: "North American Phonograph Company", when: "in 1891 or 1892", year: 1892, out: 1892.99, rpm: 130, wax: "brown", long: 137 },
  { id: "lanciers", title: "Lanciers, with Figures Called", of: "For dancing, with the voice of the caller", by: "Issler’s Popular Orchestra", when: "about 1893", year: 1893, out: 1893.99, rpm: 130, wax: "brown", long: 134 },
  { id: "four-popular-songs", title: "Four Popular Songs of the Day", of: "Medley", by: "Peerless Orchestra", maker: "Edison", when: "about 1896", year: 1896, out: HOME, rpm: 130, wax: "brown", long: 128 },
  { id: "buglers-dream", title: "The Bugler’s Dream", of: "For orchestra", by: "Columbia Orchestra", maker: "Columbia", n: "15206", when: "in 1898", year: 1898, out: 1898.99, rpm: 130, wax: "brown", long: 114 },
  { id: "ragtime-violin", title: "Ragtime Violin", of: "Violin with piano", by: "Fred W. Hager", maker: "Edison", when: "in 1899", year: 1899, out: 1899.99, rpm: 130, wax: "brown", long: 153 },
  { id: "pretty-as-a-picture", title: "Pretty as a Picture", of: "Song", by: "Dan W. Quinn", when: "about 1901", year: 1901, out: 1901.99, rpm: 130, wax: "brown", long: 141 },
  { id: "forbes-farewell", title: "Forbes’ Farewell", of: "For fifes and drums", by: "United States Marine Fife and Drum Corps", maker: "Edison", n: "8058", when: "about 1902", year: 1902, out: 1902.5, rpm: 160, wax: "black", long: 131 },
  { id: "arbucklenian-polka", title: "Arbucklenian Polka", of: "Cornet with accompaniment", by: "Bohumir Kryl", maker: "Edison", n: "8327", when: "in January 1903", year: 1903, out: 1903.05, rpm: 160, wax: "black", long: 122 },
];
export const kindAt = (year) => (year < HOME ? "foil" : "wax");
// What is there in a year. Its places in the list stay the same from year to year.
export const stock = (year) => (kindAt(year) === "foil" ? foils : cylinders).filter((r) => r.out <= year);
export const file = ({ id }) => `sound/records/${id}.mp3`;
