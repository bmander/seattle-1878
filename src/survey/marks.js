// The marks of the photographs after 1878. Every camera that is solved adds some, and only somebody
// who opens a photograph or a control point on the map needs them, so they are not in the viewer
// itself. lean.mjs has them written to a file. Until it is there these views have no marks.
import { bytes } from "../bytes.js";
import { views, whole } from "./controls.js";

export function fill(file, photos = views) {
  for (const q of photos) if (file[q.letter] && !q.marks.length) {
    const { rms, marks } = file[q.letter];
    q.marks = whole({ ...q, marks }).marks;
    q.rms = rms;
  }
}
let file = null;
export const loadMarks = () => (file ??= bytes("survey/marks.gz").then((data) => fill(JSON.parse(new TextDecoder().decode(data)))).catch((error) => { file = null; throw error; }));
