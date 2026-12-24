import { bind, kbd, link, table } from "../machinery/manual.js";
import { day, decimal } from "../time.js";
// The bill of lumber as a paper to take in hand. It is written anew each time it is opened,
// because it shows how far the mill has come.
const number = (n) => Math.round(n).toLocaleString("en-US");
const many = (uses) => uses.map((u) => (u === "siding" ? u : u + "s")).join(", ").replace(/^./, (c) => c.toUpperCase());
const button = (act, text) => `<button type="button" class="act" data-act="${act}">${text}</button>`;

export function billPages(bill, taken) {
  const { data, lines, done, next } = bill, started = lines.some((q) => q.have);
  const state = !next ? `<strong>Filled.</strong> The crew had the whole lot sawn by ${day(decimal(data.sawn))}.`
    : taken ? `<strong>In the saws.</strong> ${done} of ${lines.length} sizes are done. The mill saws a few pieces of each while you are here, and the crew sees to the rest of the lot.`
    : started ? `<strong>Laid aside.</strong> ${done} of ${lines.length} sizes are done.`
    : `The mill saws a few pieces of each size while you are here, and the crew sees to the rest of the lot. Taking it moves the date to ${day(decimal(data.ordered))}.`;
  const acts = !next ? "" : taken ? button("rest", "Leave the rest to the crew") + button("aside", "Lay it aside") : button("take", started ? "Go on with it" : "Take the order");
  const row = (q) => [`${number(q.lot)}`, `${q.thick} × ${q.wide}`, `${q.long} ft`, many(q.uses) + (q.dressed ? ", planed" : ""),
    q.have >= q.want ? "done" : taken && q.have ? `${q.have} of ${q.want}` : ""];
  return bind([
    ["bill", "Bill of lumber", `
      <p>For ${data.name} on Fourth Street, two storeys, ${data.house.wide} by ${data.house.long} feet, with an ell of ${data.house.ell} feet.</p>
      <p>${state}</p><p class="acts">${acts}</p>
      ${table(["Pieces", "Inches", "Long", "For", "Sawn"], lines.map(row), "bill")}
      <p>${number(bill.pieces)} pieces, ${number(bill.feet)} board feet.</p>`],
    ["about", "What we know, and what we supposed", `
      <p class="modern">This page is written today. No bill for this house is known.</p>
      <h4>From sources</h4>
      ${data.sources.map((s) => `<p>“${s.words}” ${link(s.url, s.what)}.</p>`).join("")}
      <p>The form of the bill, with number, size and length of the pieces, follows one that was printed in Seattle in July 1879. ${link("https://www.loc.gov/resource/sn83045610/1879-07-29/ed-1/?sp=3", "Daily Intelligencer, July 29, 1879, p. 3")}. That one asks for shingles apart from the lumber, and so do we.</p>
      <h4>Supposed</h4>
      <p>That this mill sawed the lumber, on which days, and that the house had a frame of studs. The paper calls it a <em>box</em>. That may mean its plain shape, or walls of upright planks without studs, which would make another bill. We took the first, because the paper speaks of framing.</p>
      <p>The plan, the height of the rooms, the doors, windows and roof, and the place of every stick. They follow the common practice of the time.</p>
      <h4>Worked out</h4>
      <p>We drew the frame stick by stick and cut the sticks from the lengths on this bill. Of the boards one in twenty is spare.</p>
      <h4>Asked of others</h4>
      <p>${data.elsewhere.join(". ")}.</p>
      <p>${kbd("U")} puts the paper away.</p>`],
  ]);
}
export const billBook = (bill, taken, act) => ({
  key: `bill-${bill.id}`, cloth: "#5a4a35", title: `Bill of lumber for ${bill.data.name}`, fresh: true, act, pages: () => billPages(bill, taken),
});
