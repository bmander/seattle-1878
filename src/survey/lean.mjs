// For build.mjs: the photographs without what the page can work out for itself. Every mark
// has the place where its camera sees it and the error of that. They are left out where the camera
// gives the same again, and controls.js fills them in. A view that was raised keeps its own. The
// marks of the later photographs come in a file of their own, which marks.js fetches.
import { readFileSync } from "node:fs";
import { measured } from "./controls.js";

export function lean(q) {
  const marks = q.marks.map((m) => {
    const { fit, err, ...rest } = m, again = measured(q, m);
    return Math.hypot(again.fit[0] - fit[0], again.fit[1] - fit[1]) < 5e-5 && Math.abs(again.err - err) < 0.05 ? rest : m;
  });
  return { ...q, marks };
}
// The file for marks.js, out of the views of controls.js as they are in the end.
export const laterMarks = (views) => Object.fromEntries(views.filter((q) => q.later).map((q) => [q.letter, { rms: q.rms, marks: lean(q).marks }]));
export const leanPhotographs = {
  name: "lean photographs",
  setup(build) {
    build.onLoad({ filter: /(data[\\/]later[\\/]photographs|public[\\/]survey[\\/]controls)\.json$/ }, ({ path }) => {
      const survey = JSON.parse(readFileSync(path, "utf8"));
      return { contents: JSON.stringify({ ...survey, photos: survey.photos.map(/later/.test(path) ? (q) => ({ ...q, marks: [] }) : lean) }), loader: "json" };
    });
  },
};
