// What to work on next, from the last build:
//   npm run precision              the photographs, the parts of town and the marks that lack a second photograph
//   npm run precision -- DD        the buildings that photograph DD could still settle
import { existsSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { words } from "./scale.js";

const file = "build/precision.json", letter = process.argv[2]?.toUpperCase();
if (!existsSync(file)) {
  console.error("Run npm run build first.");
  process.exit(1);
}
const { summary, photos, work } = JSON.parse(readFileSync(file, "utf8"));
const table = (title, rows) => {
  const wide = rows[0]?.map((_, i) => Math.max(...rows.map((r) => String(r[i]).length))) ?? [];
  console.log(`\n${title}\n${rows.map((r) => "  " + r.map((v, i) => String(v).padEnd(wide[i])).join("  ").trimEnd()).join("\n")}`);
};
if (letter) {
  const photo = photos.find((p) => p.letter === letter);
  if (!photo) {
    console.error(`There is no photograph ${letter}.`);
    process.exit(1);
  }
  const { buildings } = JSON.parse(gunzipSync(readFileSync("dist/survey/photographs.gz"))), names = new Map(buildings.map((b) => [b.id, b.name]));
  console.log(`${letter}  ${photo.title}\n  ${photo.error === null ? "Not rated" : `Right to about ${words(photo.error)}`}. ${photo.solved} of its ${photo.marks} marks are control points.`);
  table("To work on, what fills the most of the picture and is known the least first", photo.toDo.map((id) => [id, names.get(id) ?? ""]));
} else {
  table("Buildings by year, what half of them are right to, and how many have a look of their own", summary.years.map(({ year, buildings, error, own }) => [Math.floor(year), buildings, words(error), `${own} own`]));
  table("Photographs to work from", work.photos.slice(0, 15).map((p) => [p.letter, p.name, `${p.buildings} buildings to work on`, `${p.plain} stock`, `now ${words(p.error)}`]));
  table("Parts of town to work on", work.areas.slice(0, 12).map((a) => [a.name, `${a.buildings} buildings`, `half within ${words(a.error)}`, `${a.own} with a look of their own`, `least known: ${a.weakest}`]));
  table(`Marks that a second photograph would make control points, ${summary.single} in all, the loneliest first`, work.points.slice(0, 15).map((p) => [p.id, p.name, p.photos.join(" "), Number.isFinite(p.alone) ? `${words(p.alone)} from the next control point` : ""]));
}
