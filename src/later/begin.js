// Lets the crew lay out the later town, see src/crew/later.js, as early as the page can. For a
// view of the later years main.js does so before it builds anything itself.
import { bytes, early, unzipped } from "../bytes.js";
import { LATER_FILES, STREETS_FILE, knownFile } from "../files.js";

const CITY = "later/city.gz", FILES = "later.files", held = {}; // What the page has already.
const share = (crew, files) => crew.share(FILES, Object.assign(held, files));

// Gives what the job begin returns. order: { ready, phase } as in src/crew/later.js.
export async function begin(crew, order) {
  const files = {};
  // The opening may have fetched them already, and each comes only once.
  for (const name of LATER_FILES) {
    const data = await early(name);
    if (data) files[name] = data;
  }
  if (files[STREETS_FILE]) {
    const name = knownFile(JSON.parse(new TextDecoder().decode(await unzipped(files[STREETS_FILE]))).known), data = await early(name);
    if (data) files[name] = data;
  }
  share(crew, files);
  return crew.call("later.begin", order, { rank: -2 });
}
// Each of the crew lays out the houses ahead of the first order for them. files: { name: bytes }
// of the town of 1878, as far as the page has them.
export function prepare(crew, order, files = {}) {
  if (crew.alone) return;
  share(crew, files);
  for (let i = 0; i < crew.hands; i++) crew.call("later.ahead", order, { rank: -1 }).catch(() => {});
}
// The file of the houses, unpacked. What the opening has fetched is still as it was sent.
export const houses = async () => (held[CITY] ? unzipped(held[CITY]) : bytes(CITY));
// Once all houses stand nobody asks for the files again.
export function finish(crew) {
  for (const name in held) delete held[name];
  crew.share(FILES);
}
