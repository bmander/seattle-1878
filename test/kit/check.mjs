// Runs the checks of one file. A check that fails does not stop the ones after it, and finish()
// lists the failures together.
//   node test/check-mill.mjs [word of a check] [-v]    -v tells the figures and the times
//   node test/check-streetcars.mjs --part=2/4          every fourth check, from the second on
import assert from "node:assert/strict";

const args = process.argv.slice(2), only = args.find((a) => !a.startsWith("-"));
const [part, parts] = (args.find((a) => a.startsWith("--part="))?.slice(7) ?? "1/1").split("/").map(Number);
const began = performance.now(), failures = [];
let asked = 0, count = 0, told = false;
export const loud = args.includes("-v"), notes = [];
export const log = (...words) => loud && console.log(...words);

export async function check(name, body) {
  if (only && !name.includes(only)) return;
  if (asked++ % parts !== part - 1) return;
  count++;
  const from = performance.now();
  try { await body(); } catch (e) { failures.push([name, e]); }
  notes.push(`${((performance.now() - from) / 1000).toFixed(2)} s ${name}`);
}

// The lines of the stack that lie in files, without the insides of node.
const places = (e) => (e?.stack ?? "").split("\n").filter((l) => /\.m?js:/.test(l) && !l.includes("node:")).slice(0, 4).join("\n");
function tell() {
  told = true;
  log(notes.join("\n"));
  for (const [name, e] of failures) console.error(`\nFAILED ${name}: ${e?.message ?? e}\n${places(e)}`);
}
// The last word of a file. Timers and sounds that still run do not hold it up.
export function finish(what) {
  tell();
  console.log(`${what}: ${count - failures.length} of ${count} checks passed in ${((performance.now() - began) / 1000).toFixed(1)} s`);
  process.exit(failures.length ? 1 : 0);
}
// A file that breaks off, or forgets finish(), has failed and still names its failures.
process.on("exit", () => {
  if (told || !count) return;
  tell();
  process.exitCode ||= 1;
});

export const near = (a, b, far, what) => assert(Math.abs(a - b) <= far, `${what}: ${a} is not within ${far} of ${b}`);
