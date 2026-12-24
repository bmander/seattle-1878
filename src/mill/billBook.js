import { bind, kbd, link, table } from "../machinery/manual.js";
import { day, decimal, WALK } from "../time.js";
// The bill of lumber as a paper to take in hand. It is written anew each time it is opened,
// because it shows how far the mill has come.
const number = (n) => Math.round(n).toLocaleString("en-US");
const many = (uses) => uses.map((u) => (u === "siding" ? u : u + "s")).join(", ").replace(/^./, (c) => c.toUpperCase());
const button = (act, text) => `<button type="button" class="act" data-act="${act}">${text}</button>`;

const inches = (n) => [Math.floor(n / 12) && `${Math.floor(n / 12)} ft`, n % 12 && `${n % 12} in`].filter(Boolean).join(" ");

export function billPages(bill, taken, now = WALK) {
  const { data, lines, done, next, stacked, tallied, asked } = bill, { works } = data, started = lines.some((q) => q.have);
  const state = !next ? `<strong>Filled.</strong> The crew had the whole lot sawn by ${day(decimal(data.sawn))}.`
    : taken ? `<strong>In the saws.</strong> ${done} of ${lines.length} sizes are done. The mill saws a few pieces of each while you are here, and the crew sees to the rest of the lot.`
    : started ? `<strong>Laid aside.</strong> ${done} of ${lines.length} sizes are done.`
    : `The mill saws a few pieces of each size while you are here, and the crew sees to the rest of the lot. Taking it moves the date to ${day(decimal(data.ordered))}.`;
  const yard = !stacked.length ? "" : tallied === bill.pieces ? `All of it lies on the wharf, at the east end of the mill, sorted by size.` : `${number(tallied)} of ${number(bill.pieces)} pieces lie on the wharf, at the east end of the mill.`;
  const acts = !next ? "" : taken ? button("rest", "Leave the rest to the crew") + button("aside", "Lay it aside") : button("take", started ? "Go on with it" : "Take the order");
  const see = stacked.length ? button("pile", "Go to the pile") : "";
  const ready = decimal(works.ready), list = !asked ? "The list has not gone out yet." : now < ready ? `<strong>Sent.</strong> They will be ready by ${day(ready)}.` : "<strong>Ready.</strong> They wait at the works for a wagon.";
  const row = (q) => [`${number(q.lot)}`, `${q.thick} × ${q.wide}`, `${q.long} ft`, many(q.uses) + (q.dressed ? ", planed" : ""),
    q.have >= q.want ? "stacked" : taken && q.have ? `${q.have} of ${q.want}` : ""];
  return bind([
    ["bill", "Bill of lumber", `
      <p>For ${data.name} on Fourth Street, two storeys, ${data.house.wide} by ${data.house.long} feet, with an ell of ${data.house.ell} feet.</p>
      <p>${state} ${yard}</p><p class="acts">${acts}${see}</p>
      ${table(["Pieces", "Inches", "Long", "For", "Sawn"], lines.map(row), "bill")}
      <p>${number(bill.pieces)} pieces, ${number(bill.feet)} board feet.</p>`],
    ["works", "Sash and doors", `
      <p>The mill saws boards and timber. Windows and doors come from ${works.name}, who have a planing mill of their own near King Street.</p>
      <p>${list}</p><p class="acts">${asked ? "" : button("works", "Send them the list")}</p>
      ${table(["Pieces", "", "Wide", "High"], works.items.map((q) => [`${q.want}`, q.what, q.wide ? inches(q.wide) : "", q.high ? inches(q.high) : ""]), "bill")}`],
    ["about", "What we know, and what we supposed", `
      <p class="modern">This page is written today. No bill for this house is known.</p>
      <h4>From sources</h4>
      ${data.sources.map((s) => `<p>“${s.words}” ${link(s.url, s.what)}.</p>`).join("")}
      <p>“${works.source.words}.” ${link(works.source.url, works.source.what)}.</p>
      <p>The form of the bill, with number, size and length of the pieces, follows one that was printed in Seattle in July 1879. ${link("https://www.loc.gov/resource/sn83045610/1879-07-29/ed-1/?sp=3", "Daily Intelligencer, July 29, 1879, p. 3")}. That one asks for shingles apart from the lumber, and so do we.</p>
      <h4>Supposed</h4>
      <p>That this mill sawed the lumber, on which days, and that the house had a frame of studs. The paper calls it a <em>box</em>. That may mean its plain shape, or walls of upright planks without studs, which would make another bill. We took the first, because the paper speaks of framing.</p>
      <p>The plan, the height of the rooms, the doors, windows and roof, and the place of every stick. They follow the common practice of the time.</p>
      <p>That Miller’s windows and doors came from ${works.name}, how many there were, and when they were ready. Where the lumber lay on the wharf and how it was stacked.</p>
      <h4>Worked out</h4>
      <p>We drew the frame stick by stick and cut the sticks from the lengths on this bill. Of the boards one in twenty is spare.</p>
      <h4>Asked of others</h4>
      <p>${data.elsewhere.join(". ")}.</p>
      <p>${kbd("U")} puts the paper away.</p>`],
  ]);
}
export const billBook = (bill, taken, act, now) => ({
  key: `bill-${bill.id}`, cloth: "#5a4a35", title: `Bill of lumber for ${bill.data.name}`, fresh: true, act, pages: () => billPages(bill, taken, now),
});
