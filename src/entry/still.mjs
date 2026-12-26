// For photo.mjs and test/measure.mjs, which draw their own pictures: runs in the page ahead of the
// walk, whose loop then draws nothing. That would only hold up the building of the town. study.draw
// is what draws. It goes to the page as text, so it can use nothing from here.
export function still() {
  let study;
  Object.defineProperty(window, "study", { configurable: true, get: () => study, set(value) {
    study = value;
    const { viewer } = study, { draw } = viewer;
    viewer.draw = (pose, film, moving, flight, cameras) => viewer.aim(pose, flight, cameras);
    study.draw = draw;
  } });
}
