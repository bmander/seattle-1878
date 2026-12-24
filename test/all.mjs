// Runs the checks of this folder, as many at once as there are processors. None depends on
// another. They need the files of `npm run build`.
//   node test/all.mjs [words of file names]
import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";

const words = process.argv.slice(2), PARTS = 6;
const files = readdirSync(fileURLToPath(new URL(".", import.meta.url))).filter((f) => /^check.*\.mjs$/.test(f));
const jobs = files.filter((f) => !words.length || words.some((w) => f.includes(w)))
  // The longest goes first, and in parts.
  .flatMap((f) => (f === "check-streetcars.mjs" ? Array.from({ length: PARTS }, (_, i) => [f, `--part=${i + 1}/${PARTS}`]) : [[f]]))
  .sort((a, b) => b.length - a.length);
// These measure the time of the processor against a narrow limit, so they run by themselves at the end.
const alone = jobs.filter(([f]) => /^check-(mill|power)-voice\.mjs$/.test(f));
for (const job of alone) jobs.splice(jobs.indexOf(job), 1);
const failed = [], total = jobs.length + alone.length, began = performance.now();
if (!total) {
  console.error("No check has such a name.");
  process.exit(1);
}
function run([file, ...args]) {
  const from = performance.now(), name = [file, ...args].join(" ");
  return new Promise((done) => {
    const child = spawn(process.execPath, ["test/" + file, ...args], { cwd: fileURLToPath(new URL("..", import.meta.url)) });
    let text = "";
    for (const out of [child.stdout, child.stderr]) out.setEncoding("utf8").on("data", (t) => (text += t));
    child.on("close", (code) => {
      if (code !== 0) failed.push(name);
      console.log(`${code === 0 ? "ok    " : "FAILED"} ${name}, ${((performance.now() - from) / 1000).toFixed(0)} s\n${text.trimEnd()}\n`);
      done();
    });
  });
}
await Promise.all(Array.from({ length: Math.max(1, availableParallelism()) }, async () => {
  while (jobs.length) await run(jobs.shift());
}));
for (const job of alone) await run(job);
console.log(failed.length ? `Failed: ${failed.join(", ")}` : `All ${total} checks passed in ${((performance.now() - began) / 1000).toFixed(0)} s.`);
process.exitCode = failed.length ? 1 : 0;
