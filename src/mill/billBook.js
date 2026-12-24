import { bind, kbd, link, table } from "../machinery/manual.js";
import { reason } from "../house/job.js";
import { day, decimal, WALK } from "../time.js";
// The bill of lumber as a paper to take in hand. It is written anew each time it is opened,
// because it shows how far the mill has come.
const number = (n) => Math.round(n).toLocaleString("en-US");
const many = (uses) => uses.map((u) => (u === "siding" ? u : u + "s")).join(", ").replace(/^./, (c) => c.toUpperCase());
const button = (act, text) => `<button type="button" class="act" data-act="${act}">${text}</button>`;

// Whether somebody wrote it down at the time, or we made it up, or reckoned it from the rest.
const marks = { known: "Known", supposed: "Supposed", reckoned: "Worked out" };
export const mark = (kind) => `<span class="mark ${kind}">${marks[kind]}</span>`;
const paper = "https://www.loc.gov/resource/sn83045610/";

const inches = (n) => [Math.floor(n / 12) && `${Math.floor(n / 12)} ft`, n % 12 && `${n % 12} in`].filter(Boolean).join(" ");

// What happened on which day, for the order book: [date, what, mark].
function daybook({ data, job }) {
  const { works, sources } = data;
  return [
    [decimal(data.ordered), "The order comes to the mill.", "supposed"],
    [decimal(data.sawn), "All of it is sawn and lies on the wharf.", "supposed"],
    [job.dates.haul, "The first wagon goes up the hill.", "supposed"],
    [job.dates.frame, "The first sill is laid.", "supposed"],
    [decimal("1878-06-04"), `“The foundations are set, and framing commenced.” ${link(sources[0].url, "Daily Intelligencer")}`, "known"],
    [decimal(works.ready), `Windows and doors are ready at ${works.name}.`, "supposed"],
    [job.loadDays.at(-1), `The last of ${job.loads.length} loads.`, "supposed"],
    [job.days.at(-1), "The house is finished.", "supposed"],
  ].sort((a, b) => a[0] - b[0]);
}
const iso = (year) => { const d = new Date(`${day(year + 1e-5)} UTC`); return d.toISOString().slice(0, 10); };

export function billPages(bill, taken, now = WALK, site = null, sure = false) {
  const { data, lines, done, next, stacked, tallied, asked, job } = bill, { works } = data, started = lines.some((q) => q.have);
  const state = !next ? `<strong>Filled.</strong> The crew had the whole lot sawn by ${day(decimal(data.sawn))}.`
    : taken ? `<strong>In the saws.</strong> ${done} of ${lines.length} sizes are done. The mill saws a few pieces of each while you are here, and the crew sees to the rest of the lot.`
    : started ? `<strong>Laid aside.</strong> ${done} of ${lines.length} sizes are done.`
    : `The mill saws a few pieces of each size while you are here, and the crew sees to the rest of the lot. Taking it moves the date to ${day(decimal(data.ordered))}.`;
  const gone = job.gone(job.hauled + job.carried), away = gone.reduce((a, b) => a + b, 0);
  const yard = !stacked.length ? "" : away === bill.pieces ? "The wagons have taken all of it to the lot." : away ? `${number(away)} pieces have gone to the lot, ${number(tallied - away)} lie on the wharf, at the east end of the mill.` : tallied === bill.pieces ? `All of it lies on the wharf, at the east end of the mill, sorted by size.` : `${number(tallied)} of ${number(bill.pieces)} pieces lie on the wharf, at the east end of the mill.`;
  const back = job.own || started ? button("anew", sure ? "Really forget all of it?" : "Give the order back") : "";
  const acts = !next ? "" : taken ? button("rest", "Leave the rest to the crew") + button("aside", "Lay it aside") : button("take", started ? "Go on with it" : "Take the order");
  const see = tallied > away ? button("pile", "Go to the pile") : "";
  const ready = decimal(works.ready), list = !asked ? "The list has not gone out yet." : now < ready ? `<strong>Sent.</strong> They will be ready by ${day(ready)}.` : job.done ? "<strong>All set in place.</strong>" : "<strong>Ready.</strong> They come to the lot when the carpenters want them.";
  const row = (q) => [`${number(q.lot)}`, `${q.thick} × ${q.wide}`, `${q.long} ft`, many(q.uses) + (q.dressed ? ", planed" : ""),
    q.have >= q.want ? (gone[q.at] === q.lot ? "at the lot" : "stacked") : taken && q.have ? `${q.have} of ${q.want}` : ""];
  // The house itself.
  const stage = job.stageAt(), from = (i) => (i ? job.stages[i - 1].to : 0);
  const built = !job.own ? `Nobody has brought lumber for it, so the crew sees to everything. The framing begins on ${day(job.dates.frame)}, and the house is finished on ${job.finished}. If you take the order, it waits for you.`
    : job.done ? `<strong>Finished</strong> on ${job.finished}.`
    : !job.sent ? `The foundation is set. ${tallied === bill.pieces ? "The lumber" : "What there is of the lumber"} can go up the hill to it, in ${job.loads.length} loads when it is all there.`
    : `${job.hauled} of ${job.loads.length} loads are there. ${reason(job) ? `<strong>Waiting.</strong> ${reason(job)}` : `The carpenters are at the ${stage.name}. They go on while you are there, and E beside the house gives you the hammer.`}`;
  const deeds = [
    stacked.length && (!job.sent || job.driven) && job.hauled < job.loads.length ? button("send", job.driven ? "Leave the hauling to the crew" : "Send the wagons") : "",
    stacked.length && job.hauled < job.loads.length && !job.driven ? button("drive", "Drive a load yourself") : "",
    button("house", "Go to the lot"),
    !job.own || job.done ? button("rise", "See it go up") : "",
    job.sent && !job.done ? button("finish", "Leave the rest to the crew") : "",
    site?.mine && !job.done ? button("crew", "Give back the hammer") : "",
  ].join("");
  const rows = job.stages.map(({ name, to }, i) => { const n = to - from(i), some = Math.max(0, Math.min(n, (job.own ? job.up : job.shown(now).up) - from(i))); return [`${number(n)}`, name.replace(/^./, (c) => c.toUpperCase()), some === n ? "done" : some ? number(some) : ""]; });
  return bind([
    ["bill", "Bill of lumber", `
      <p>For ${data.name} on Fourth Street, two storeys, ${data.house.wide} by ${data.house.long} feet, with an ell of ${data.house.ell} feet.</p>
      <p>${state} ${yard}</p><p class="acts">${acts}${see}${back}</p>
      ${table(["Pieces", "Inches", "Long", "For", "Sawn"], lines.map(row), "bill")}
      <p>${number(bill.pieces)} pieces, ${number(bill.feet)} board feet.</p>`],
    ["works", "Sash and doors", `
      <p>The mill saws boards and timber. Windows and doors come from ${works.name}, who have a planing mill of their own near King Street.</p>
      <p>${list}</p><p class="acts">${asked ? "" : button("works", "Send them the list")}</p>
      ${table(["Pieces", "", "Wide", "High"], works.items.map((q) => [`${q.want}`, q.what, q.wide ? inches(q.wide) : "", q.high ? inches(q.high) : ""]), "bill")}`],
    ["house", "The house", `
      <p>${built}</p><p class="acts">${deeds}</p>
      ${table(["Pieces", "In this order", "Up"], rows, "bill")}`],
    ["days", "Day by day", `
      <p>A date leads to the lot on that day.</p>
      ${table(["Day", "What happens", ""], daybook(bill).map(([at, what, kind]) => [button(`day-${iso(at)}`, day(at).replace(/ \d+$/, "")), what, mark(kind)]), "ledger")}
      <p>The house stands until the maps of 1884 show another record on this lot. No work is done on Sundays.</p>`],
    ["about", "What we know, and what we supposed", `
      <p class="modern">This page is written today. No bill for this house is known.</p>
      ${data.sources.map((s) => `<p>“${s.words}” ${link(s.url, s.what)}.</p>`).join("")}
      <p>“${works.source.words}.” ${link(works.source.url, works.source.what)}.</p>
      ${table(["", "", ""], [
        ["The house", "Its owner, its street, two storeys, its length and width, and that the framing had begun by 4 June.", mark("known")],
        ["The frame", "That it had one of studs. The paper calls the house a <em>box</em>. That may mean its plain shape, or walls of upright planks without studs. We took the first, because the paper speaks of framing.", mark("supposed")],
        ["The plan", "The height of the rooms, the doors, windows and roof, and the place of every stick. They follow the common practice of the time.", mark("supposed")],
        ["The lot", "Which one was Miller’s. We chose one near Marion Street that was free in 1878 and where the maps from 1884 on show a house of about this size.", mark("supposed")],
        ["The mill", "That this mill sawed the lumber, and on which days.", mark("supposed")],
        ["The bill", `The number, size and length of the pieces, from our frame. One board in twenty is spare. The form follows a ${link(paper + "1879-07-29/ed-1/?sp=3", "bill printed in Seattle in July 1879")}, which also asks for shingles apart.`, mark("reckoned")],
        ["Sash and doors", `That ${works.name} made and sold them.`, mark("known")],
        ["", "That Miller’s came from there, how many there were, and when they were ready.", mark("supposed")],
        ["The pile", "Where the lumber lay on the wharf and how it was stacked.", mark("supposed")],
        ["The wagon", `Its form, its two horses and what they can pull, and ${job.loads.length} loads of up to 640 board feet.`, mark("supposed")],
        ["The hills", "How steep each street is, from the ground of this model. No survey of 1878 lies behind it.", mark("reckoned")],
        ["The work", `How many carpenters there were, in what order they worked, and that they were done on ${job.finished}.`, mark("supposed")],
        ["By others", `${data.elsewhere.join(". ")}. The foundation of field stone, the chimney, and the steps before the doors.`, mark("supposed")],
        ["The sounds", "Hooves, wheels, saws and hammers are computed. None is a recording.", mark("supposed")],
      ], "ledger")}
      <p>${kbd("U")} puts the paper away.</p>`],
  ]);
}
export const billBook = (bill, taken, act, now, site, sure) => ({
  key: `bill-${bill.id}`, cloth: "#5a4a35", title: `Bill of lumber for ${bill.data.name}`, fresh: true, act, pages: () => billPages(bill, taken, now, site, sure),
});
