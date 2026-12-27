// The records beside the machine: eight sides that Victor made from 1907 to 1924. In the United
// States a recording that came out before 1926 has been in the public domain since the first day
// of 2026 at the latest, and so has the music on all of these. Most are transfers of the Library
// of Congress. public/sound/credits.txt names the files and where they come from.
//
//   n         the number in the catalogue, where the source of the file gives it
//   year      when it was recorded
//   inches    the size of the disc
export const records = [
  { id: "vesti-la-giubba", title: "Vesti la giubba", of: "from Pagliacci, by Ruggero Leoncavallo", by: "Enrico Caruso", kind: "Tenor with orchestra", day: "March 17, 1907", year: 1907, n: "88061", inches: 12, seal: "red" },
  { id: "golden-slippers", title: "Golden Slippers", of: "Spiritual", by: "Fisk University Jubilee Quartet", kind: "Male quartet", day: "December 21, 1909", year: 1909, n: "16453", inches: 10 },
  { id: "paddy-duffys-cart", title: "Paddy Duffy’s Cart", of: "by Edward Harrigan and David Braham", by: "American Quartet", kind: "Male quartet with orchestra", day: "December 5, 1911", year: 1911, inches: 10 },
  { id: "memphis-blues", title: "The Memphis Blues", of: "by W. C. Handy", by: "Victor Military Band", kind: "One-step", day: "July 15, 1914", year: 1914, inches: 10 },
  { id: "livery-stable-blues", title: "Livery Stable Blues", of: "Fox trot", by: "Original Dixieland Jass Band", kind: "For dancing", day: "February 26, 1917", year: 1917, n: "18255", inches: 10 },
  { id: "after-youve-gone", title: "After You’ve Gone", of: "by Turner Layton and Henry Creamer", by: "Marion Harris", kind: "Comedienne with orchestra", day: "1918", year: 1918, inches: 10 },
  { id: "minute-waltz", title: "Waltz in D flat major", of: "Op. 64, No. 1, by Frédéric Chopin", by: "Sergei Rachmaninoff", kind: "Pianoforte", day: "1921", year: 1921, inches: 10, seal: "red" },
  { id: "somebody-loves-me", title: "Somebody Loves Me", of: "by George Gershwin", by: "Paul Whiteman and His Orchestra", kind: "Fox trot", day: "July 11, 1924", year: 1924, n: "19414", inches: 10 },
];
export const file = ({ id }) => `sound/records/${id}.mp3`;
