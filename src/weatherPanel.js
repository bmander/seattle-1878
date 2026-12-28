// The panel that a click on the sign of the weather opens: what the walk shows at this hour, which
// nobody wrote down, the record of the day below it, and folded away how the one came of the other.
import { bytes } from "./bytes.js";
import { PLACES, date, inferred, origin, reasons, written } from "./diaries.js";
import { h } from "./dom.js";
import { DIARIES } from "./files.js";
import { lender } from "./weather.js";

let book = null;
const load = () => (book ??= bytes(DIARIES).then((a) => JSON.parse(new TextDecoder().decode(a)), (error) => { book = null; throw error; }));

// The columns by the names of written(). Those of the snow show only when there was some.
const COLUMNS = [["Highest", "High"], ["Lowest", "Low"], ["Rain and melted snow", "Rain"], ["Snow that fell", "Snow fell"], ["Snow on the ground", "Snow lay"]];
const SHORT = { None: "0", "Left blank": "blank" };
const of = (found, name) => found?.rows.find((row) => row.name === name)?.cells ?? [];
function entry(c) {
  if (!c) return h("td", { className: "faint", title: "No entry" }, "–");
  const text = (SHORT[c.text] ?? c.text).replace(" °F", "°") + (c.doubted ? " *" : "");
  return h("td", { className: c.text === "Left blank" ? "faint" : "", title: c.more }, text);
}
// A line to a place, first of the day itself and then of the one whose weather the walk has.
function record(days) {
  if (!days.some(({ found }) => found)) return h("p", { className: "none" }, "No record of this day is known.");
  const columns = COLUMNS.filter(([name]) => !name.startsWith("Snow") || days.some(({ found }) => of(found, name).some((c) => c && c.text !== "None")));
  const across = (words) => h("tr", { className: "across" }, h("th", { colSpan: columns.length + 1 }, words));
  return h("table", {},
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Record"), columns.map(([name, short]) => h("th", { scope: "col", title: name }, short)))),
    days.map(({ found, heading }) => h("tbody", {}, heading && across(heading), found ? found.places.map((place, i) => {
      const seen = of(found, "Seen")[i];
      return h("tr", {}, h("th", { scope: "row" }, place, " ", h("small", {}, PLACES[place]), seen && h("small", { className: "seen" }, seen.text)),
        columns.map(([name]) => entry(of(found, name)[i])));
    }) : across("None known"))));
}
function content(diaries, at) {
  const day = Math.floor(at), other = lender(day), days = [{ found: written(diaries, day) }];
  if (other !== null) days.push({ found: written(diaries, other), heading: `${date(other)}, the day the walk borrows` });
  const table = record(days), own = days[0].found;
  const read = own?.places.map((place, i) => [place, of(own, "When read")[i]]).filter(([, c]) => c).map(([place, c]) => `${c.text} at ${place}${c.doubted ? ", which the archive doubts" : ""}`);
  return {
    body: [
      h("p", { className: "origin" }, h("b", {}, "Inferred"), " " + origin(diaries, at)),
      table,
      table.textContent.includes("*") && h("p", {}, "* The archive’s own checks doubt this entry."),
    ],
    method: [
      own && h("p", {}, "A record gives the highest and lowest temperature of a day and its rain, not the hours or the clouds. Those are always inferred."),
      other !== null && h("p", {}, `${own ? "The walk does not use the record of this day. It" : "The walk"} shows the weather of ${date(other)}, which is itself inferred.`),
      h("p", {}, reasons(diaries, other ?? day)),
      h("p", {}, inferred(at).more + (read?.length ? ` When the thermometer was read that day it stood at ${read.join(" and ")}.` : "")),
    ],
  };
}

export function weatherPanel() {
  const button = document.getElementById("weather"), panel = document.getElementById("weatherPanel");
  const head = h("h2"), body = h("div"), shut = h("button", { className: "shut", title: "Close", "aria-label": "Close" }, "×");
  const credit = h("p", {}, "Records: NOAA, ", h("a", { href: "https://registry.opendata.aws/noaa-ghcn/", target: "_blank", rel: "noopener" }, "Global Historical Climatology Network"), ". The archive keeps them in °C and mm. The °F and inches are turned back from those. Rain counts melted snow, and a blank is taken as none.");
  // It stays the same element while the time goes on, so that it stays open.
  const steps = h("div"), method = h("details", { hidden: true }, h("summary", {}, "Method"), steps, credit);
  panel.append(shut, head, body, method);
  let diaries = null, minute = null, now = 0;
  function draw() {
    head.textContent = inferred(now).heading;
    method.hidden = !diaries;
    if (!diaries) return;
    const drawn = content(diaries, now);
    body.replaceChildren(...drawn.body.filter(Boolean));
    steps.replaceChildren(...drawn.method.filter(Boolean));
  }
  function place() {
    const top = Math.round(document.getElementById("now").getBoundingClientRect().bottom - panel.offsetParent.getBoundingClientRect().top + 8);
    panel.style.top = top + "px";
    panel.style.maxHeight = `calc(100% - ${top + 12}px)`;
  }
  function toggle(open) {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", open);
    if (!open) return;
    draw();
    place();
    panel.scrollTop = 0;
    if (diaries) return;
    body.replaceChildren(h("p", {}, "Fetching the records…"));
    load().then((data) => { diaries = data; draw(); }, () => body.replaceChildren(h("p", {}, "The records did not load. Close this and try again.")));
  }
  function close() {
    if (panel.hidden) return false;
    const inside = panel.contains(document.activeElement);
    toggle(false);
    if (inside) button.focus();
    return true;
  }
  button.onclick = () => toggle(panel.hidden);
  shut.onclick = close;
  addEventListener("resize", () => panel.hidden || place());
  return {
    // Whether there was an open panel to close.
    close,
    // Every frame, with the time of the walk. The panel follows it while it is open.
    show(at) {
      const m = Math.floor(at * 1440 + 1e-6);
      if (m === minute) return;
      [minute, now] = [m, at];
      if (!panel.hidden) draw();
    },
  };
}
