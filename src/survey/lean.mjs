// For build.mjs: the photographs without what the page can work out for itself. Every mark
// has the place where its camera sees it and the error of that. They are left out where the camera
// gives the same again, and controls.js fills them in. A view that was raised keeps its own.
import { readFileSync } from "node:fs";
import { measured } from "./controls.js";

export function lean(q) {
  const marks = q.marks.map((m) => {
    const { fit, err, ...rest } = m, again = measured(q, m);
    return Math.hypot(again.fit[0] - fit[0], again.fit[1] - fit[1]) < 5e-5 && Math.abs(again.err - err) < 0.05 ? rest : m;
  });
  return { ...q, marks };
}
export const leanPhotographs = {
  name: "lean photographs",
  setup(build) {
    build.onLoad({ filter: /(data[\\/]later[\\/]photographs|public[\\/]survey[\\/]controls)\.json$/ }, ({ path }) => {
      const survey = JSON.parse(readFileSync(path, "utf8"));
      return { contents: JSON.stringify({ ...survey, photos: survey.photos.map(lean) }), loader: "json" };
    });
  },
};
