import { YARD } from "../engines/engines.js";
// The rule book on the table in each cab, and what all such books have in common. The pages are
// plain strings, so the tests can read them without a browser. Those of the engines are in
// src/engines/ruleBook.js.
const { abs, min, max, round } = Math;
export const FOOT = 0.3048;

export const kbd = (...keys) => keys.map((k) => `<kbd>${k}</kbd>`).join(" ");
export const to = (n, step) => (round(n / step) * step).toLocaleString("en-US");
export const steps = (list) => `<ol>${list.map((s) => `<li>${s}</li>`).join("")}</ol>`;
export const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
export const table = (head, rows, kind = "") =>
  `<table${kind && ` class="${kind}"`}><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows
    .map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
export const f1 = (n) => +n.toFixed(1);

// --- The road: rise and fall above, sharp curves below. ---
function runs(from, till, step, test) {
  const found = [];
  let run = null;
  for (let s = from; s <= till + step; s += step) {
    const value = s <= till ? test(s) : 0;
    if (value && run && Math.sign(value) === run.way) Object.assign(run, { to: s, peak: abs(value) > abs(run.peak) ? value : run.peak });
    else {
      if (run) found.push(run);
      run = value ? { from: s, to: s, way: Math.sign(value), peak: value } : null;
    }
  }
  return found;
}
export function roadDrawing(spec, line) {
  const [low, high] = spec.limits, wide = 480, left = 18, x = (s) => left + ((s - low) / (high - low)) * (wide - 2 * left);
  const at = [];
  for (let s = low; s < high; s += 6) at.push([s, line.at(s)[2]]);
  at.push([high, line.at(high)[2]]);
  const zs = at.map((p) => p[1]), z0 = min(...zs), z1 = max(...zs), flat = z1 - z0 < 1, high0 = flat ? 14 : 52;
  const y = (z) => (flat ? high0 : high0 + 74 - ((z - z0) / (z1 - z0)) * 74), base = high0 + (flat ? 18 : 90), strip = base + 24;
  const track = (some) => some.map(([s, z]) => `${f1(x(s))} ${f1(y(z))}`).join("L"), one = (n) => `1 in ${round(1 / abs(n))}`;
  // Steep places, over the length of a few cars. The heaviest of them get a figure.
  const steep = runs(low + 15, high - 15, 5, (s) => { const k = line.grade(s, 15); return abs(k) > 0.03 ? k : 0; })
    .filter((r) => r.to - r.from > 14).sort((a, b) => (b.to - b.from) * abs(b.peak) - (a.to - a.from) * abs(a.peak)).slice(0, 5);
  // Figures that would touch go one row higher.
  const labels = [];
  for (const r of steep) {
    const X = min(wide - 26, max(26, x((r.from + r.to) / 2)));
    let Y = y(max(...at.filter(([s]) => abs(x(s) - X) < 26).map((p) => p[1]))) - 7;
    while (labels.some(([u, v]) => abs(u - X) < 50 && abs(v - Y) < 15)) Y -= 3;
    labels.push([X, Y, one(r.peak)]);
  }
  const bends = runs(low, high, 2, (s) => { const k = line.curve(s); return abs(k) > 1 / 100 ? k : 0; });
  const tight = max(0, ...bends.map((b) => abs(b.peak))), px0 = x(spec.front), row = strip + 31;
  const far = (s) => `${to(abs(s - spec.front) / YARD, 10)} yds`;
  return `<figure class="road"><svg viewBox="0 0 ${wide} ${row + 24}" role="img" aria-label="Profile of the line from ${spec.ends[0]} to ${spec.ends[1]}.${steep.length ? ` The steepest place is ${one(max(...steep.map((r) => abs(r.peak))))}.` : " It is level."} ${bends.length ? `The sharpest curve has a radius of ${round(1 / tight / FOOT)} feet.` : ""}">
<path class="earth" d="M${f1(x(low))} ${base}L${track(at)}L${f1(x(high))} ${base}Z"/><path class="rail" d="M${track(at)}"/>
${steep.map((r) => `<path class="steep" d="M${track(at.filter(([s]) => s >= r.from - 6 && s <= r.to + 6))}"/>`).join("")}${labels.map(([X, Y, words]) => `<text x="${f1(X)}" y="${f1(Y)}">${words}</text>`).join("")}
<path class="strip" d="M${left} ${strip}H${wide - left}M${left} ${strip - 5}v10M${wide - left} ${strip - 5}v10"/>${bends.map((b) => `<path class="bend" d="M${f1(x(b.from) - 1)} ${strip}q${f1((x(b.to) - x(b.from) + 2) / 2)} ${f1(-b.way * min(17, 380 * abs(b.peak)))} ${f1(x(b.to) - x(b.from) + 2)} 0"/>`).join("")}
<path class="lead" d="M${f1(px0)} ${f1(y(line.at(spec.front)[2]) + 3)}V${row - 13}"/><path class="here" d="M${f1(px0)} ${row - 12}l6.500 12h-13z"/>
${px0 > 72 ? `<text class="end" x="${f1(px0 - 11)}" y="${row}">← ${far(low)}</text>` : ""}<text class="start" x="${f1(px0 + 11)}" y="${row}">${far(high)} →</text>
<text class="start" x="4" y="${row + 19}">${end(spec, 0)}</text><text class="end" x="${wide - 4}" y="${row + 19}">${end(spec, 1)}</text></svg>
<figcaption>${flat ? "The line is level." : "Rise and fall, much exaggerated, with the steep places in red."} Below it the sharp curves: bowed up is to the left, bowed down to the right. The black mark is where you start.</figcaption></figure>`;
}
export const end = (spec, i) => { const words = spec.ends[i].replace(/^the /, ""); return words[0].toUpperCase() + words.slice(1); };

// Each page as [id, title, html], with the list of contents set where the first one asks for it.
export function bind(pages) {
  const contents = `<ol class="contents">${pages.slice(1).map(([id, title], i) => `<li><button type="button" data-page="${id}"><span>${title}</span><i>${i + 2}</i></button></li>`).join("")}</ol>`;
  // A full stop stays on the line of its key.
  const set = (html) => html.replace("<!--contents-->", contents).replace(/<kbd>[^<]*<\/kbd>[.,]/g, '<span class="key">$&</span>');
  return pages.map(([id, title, html]) => ({ id, title, html: set(html) }));
}

// --- The book itself. ---
const lastRead = new Map(); // key of the book -> id of the page
const bound = new Map(); // key of the book -> its pages
let dialog = null, pages = [], open = 0, shown = null, after = null, wideScreen = null;
const find = (query) => dialog.querySelector(query);

function build() {
  dialog = document.createElement("dialog");
  dialog.id = "manual";
  dialog.setAttribute("aria-labelledby", "manualName");
  dialog.innerHTML = `<h2 id="manualName" class="unseen"></h2>
<div class="cloth"><div class="block"><article class="leaf left" tabindex="0"></article><article class="leaf right" tabindex="0"></article></div>
<div class="thumbs" role="group" aria-label="Pages"></div></div>
<div class="foot"><button type="button" class="back" aria-label="Previous page">‹<span>Back</span></button>
<button type="button" class="contents-key">Contents</button><p class="folio" role="status"></p>
<button type="button" class="on" aria-label="Next page"><span>Turn</span>›</button></div>
<button type="button" class="shut" aria-label="Close the book">×</button>`;
  document.body.append(dialog);
  wideScreen = matchMedia("(min-width: 900px) and (min-height: 520px)");
  wideScreen.addEventListener("change", () => dialog.open && show(open));
  dialog.addEventListener("click", (e) => {
    if (e.target === dialog || e.target.closest(".shut")) return closeManual();
    if (e.target.closest(".back")) return turn(-1);
    if (e.target.closest(".on")) return turn(1);
    if (e.target.closest(".contents-key")) return show(0);
    // What a paper offers to do. The book itself says what that means.
    const deed = e.target.closest("[data-act]");
    if (deed) return shown.act?.(deed.dataset.act);
    const page = e.target.closest("[data-page]");
    if (page) show(pages.findIndex((p) => p.id === page.dataset.page));
  });
  // The keys of the cab rest while the book is open. Released keys still pass, so
  // that nothing stays pressed that was held when the book was taken up.
  dialog.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const act = { ArrowLeft: () => turn(-1), ArrowRight: () => turn(1), Home: () => show(0), End: () => show(pages.length - 1) }[e.key]
      ?? (e.key.toLowerCase() === "u" && !e.repeat ? closeManual : null);
    if (!act) return;
    e.preventDefault();
    act();
  });
  dialog.addEventListener("close", () => {
    const done = after;
    after = null;
    done?.();
  });
}
const spread = () => (wideScreen.matches ? 2 : 1);
function turn(way) {
  const next = open - (open % spread()) + way * spread();
  if (next >= 0 && next < pages.length) show(next);
}
function show(index) {
  const size = spread(), before = open;
  open = max(0, min(pages.length - 1, index));
  const first = open - (open % size), leaves = [...dialog.querySelectorAll(".leaf")];
  lastRead.set(shown.key, pages[open].id);
  leaves.forEach((leaf, i) => {
    const page = i < size ? pages[first + i] : null;
    leaf.hidden = !page && size === 1;
    if (leaf.dataset.id !== (page?.id ?? "")) {
      leaf.dataset.id = page?.id ?? "";
      leaf.innerHTML = page ? `<h3>${page.title}</h3>${page.html}<p class="number">${first + i + 1}</p>` : "";
      leaf.scrollTop = 0;
    }
    if (page) leaf.setAttribute("aria-label", page.title);
  });
  dialog.dataset.turn = open === before ? "" : open > before ? "on" : "back";
  if (open !== before) leaves.forEach((leaf) => { leaf.style.animation = "none"; void leaf.offsetWidth; leaf.style.animation = ""; });
  find(".back").disabled = first === 0;
  find(".on").disabled = first + size >= pages.length;
  find(".contents-key").disabled = first === 0;
  const last = min(pages.length, first + size);
  find(".folio").innerHTML = `<span class="unseen">${pages.slice(first, last).map((p) => p.title).join(". ")}. Page </span>${first + 1}${last > first + 1 ? "–" + last : ""} of ${pages.length}`;
  dialog.querySelectorAll(".thumbs button").forEach((b, i) => b.toggleAttribute("aria-current", i >= first && i < last));
  // A key that has just gone dead must not keep the focus.
  if (document.activeElement?.disabled) leaves[0].focus();
}
export function openBook(book, onClose) {
  if (!dialog) build();
  // A fresh one is written anew whenever it is opened.
  if (shown?.key !== book.key || book.fresh) {
    shown = book;
    if (book.fresh || !bound.has(book.key)) bound.set(book.key, book.pages());
    pages = bound.get(book.key);
    dialog.style.setProperty("--cloth", book.cloth);
    find("#manualName").textContent = book.title;
    find(".thumbs").innerHTML = pages.map((p, i) => `<button type="button" data-page="${p.id}" title="${p.title}" aria-label="Page ${i + 1}, ${p.title}">${i + 1}</button>`).join("");
    dialog.querySelectorAll(".leaf").forEach((leaf) => delete leaf.dataset.id);
  }
  after = onClose ?? null;
  open = max(0, pages.findIndex((p) => p.id === lastRead.get(book.key)));
  show(open);
  if (!dialog.open) dialog.showModal();
  find(".leaf").focus({ preventScroll: true });
}
export function closeManual() {
  if (dialog?.open) dialog.close();
}
