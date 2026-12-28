// The panel that a click on the sign of the weather opens: what was written down that day, and
// apart from it what the walk shows at this hour, which nobody wrote down.
import { bytes } from "./bytes.js";
import { PLACES, inferred, reasons, title, written } from "./diaries.js";
import { h } from "./dom.js";
import { DIARIES } from "./files.js";
import { fullday } from "./time.js";
import { lender } from "./weather.js";

let book = null;
const load = () => (book ??= bytes(DIARIES).then((a) => JSON.parse(new TextDecoder().decode(a)), (error) => { book = null; throw error; }));

function table({ places, rows }) {
  return h("table", {},
    h("thead", {}, h("tr", {}, h("td"), places.map((place) => h("th", { scope: "col" }, place, h("small", {}, PLACES[place]))))),
    h("tbody", {}, rows.map(({ name, cells }) => h("tr", {}, h("th", { scope: "row" }, name),
      cells.map((c) => h("td", {}, c ? c.text + (c.doubted ? " *" : "") : "–", c?.more && h("small", {}, c.more)))))));
}
function records(diaries, day, heading) {
  const found = written(diaries, day), doubted = found?.rows.some(({ cells }) => cells.some((c) => c?.doubted));
  return [
    h("h3", {}, heading),
    found ? table(found) : h("p", {}, "Nothing. We have no record of the weather from this day."),
    doubted && h("p", {}, "* The archive’s own checks doubt this entry."),
  ];
}
function content(diaries, at) {
  const day = Math.floor(at), other = lender(day);
  return [
    records(diaries, day, "Written down that day"),
    h("h3", {}, "In the scene at this hour: inferred"),
    h("table", {}, h("tbody", {}, inferred(at).map(([name, words]) => h("tr", {}, h("th", { scope: "row" }, name), h("td", {}, words))))),
    other === null ? h("p", {}, "No hourly record of Seattle’s weather is known. " + reasons(diaries, day))
      : [h("p", {}, `The scene does not use a record of this day. It shows the weather of ${fullday(other)}, twelve years ${other > day ? "later" : "earlier"}, which is itself inferred. ${reasons(diaries, other)}`),
        records(diaries, other, `Written down on ${fullday(other)}`)],
  ];
}

export function weatherPanel() {
  const button = document.getElementById("weather"), panel = document.getElementById("weatherPanel");
  const head = h("h2"), body = h("div"), shut = h("button", { className: "shut", title: "Close", "aria-label": "Close" }, "×");
  const credit = h("p", { className: "credit" }, "Records: NOAA, ", h("a", { href: "https://registry.opendata.aws/noaa-ghcn/", target: "_blank", rel: "noopener" }, "Global Historical Climatology Network"), ". The archive keeps them in °C and mm. The °F and inches are turned back from those.");
  panel.append(shut, head, body, credit);
  let diaries = null, minute = null, now = 0;
  function draw() {
    head.textContent = title(now);
    if (diaries) body.replaceChildren(...content(diaries, now).flat(2).filter(Boolean));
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
