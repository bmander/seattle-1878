// Jobs for test/check-crew.mjs, and for trying out the crew in the console of the browser.
export const echo = (data) => data;
export const squares = ({ count }) => Float32Array.from({ length: count }, (_, i) => i * i);
export function* sum({ list, name }, shared) {
  let all = 0;
  for (const v of list ?? shared.get(name)) {
    yield;
    all += v;
  }
  return all;
}
export function fail({ why }) {
  throw new RangeError(why);
}
// Keeps its thread busy for some milliseconds.
export function wait({ ms, name }) {
  for (const end = performance.now() + ms; performance.now() < end; );
  return name;
}
