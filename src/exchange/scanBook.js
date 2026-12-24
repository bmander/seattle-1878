import { picture, printed } from "./scans.js";
// A scanned book that one leafs through. Its pages are the pictures of the scan and nothing
// else. A leaf follows the hand that draws it, bends on its way, and falls to the side to which
// it leans. The two blocks of paper left and right grow and shrink with the place in the book.
const { PI, abs, ceil, floor, max, min, round, sin } = Math;
const SLICES = 9, TIME = 620; // strips of a leaf that bends, and the time of one turn in ms
const make = (tag, className, props = {}) => Object.assign(document.createElement(tag), { className, ...props });
const clamp01 = (x) => max(0, min(1, x));
const ease = (x) => x * x * (3 - 2 * x);
const lastRead = new Map(); // book -> picture
const ready = new Map(); // address -> its picture, once it is decoded
let dialog = null, book = null, place = 0, half = 1, turning = null, zoom = 1, wide = null, after = null, rustle = null, drag = null, calm = null;
const find = (query) => dialog.querySelector(query);

// Spread s has picture 2s-1 on the left and 2s on the right. The closed book is spread 0.
const spreads = () => floor(book.n / 2) + 1;
export const spreadOf = (k) => floor((k + 1) / 2);

// How far each strip of a leaf has turned, as an angle, when the leaf is t of its way. The free
// edge goes first and the paper at the spine comes after. A board does not bend.
export function bend(t, n = SLICES, soft = 1) {
  const lag = 0.42 * soft;
  return Array.from({ length: n }, (_, i) => PI * ease(clamp01(t * (1 + lag) - lag * (1 - i / max(1, n - 1)))));
}

function load(k) {
  const url = picture(book, k);
  if (!url) return Promise.resolve();
  if (!ready.has(url)) {
    if (ready.size > 60) for (const old of [...ready.keys()].slice(0, 20)) ready.delete(old);
    const image = new Image();
    image.src = url;
    ready.set(url, image.decode().catch(() => ready.delete(url)));
  }
  return ready.get(url);
}
const label = (k) => { const p = printed(book, k); return p ? `Page ${p[0]}${p[1] ? " of the meeting of " + p[1] : ""}` : k === 0 ? "Front cover" : k === book.n - 1 ? "Back cover" : "A page without a number"; };
// One side of a leaf. Without a picture it is the cloth of the cover, with the title on the front.
function side(k) {
  const url = k >= 0 && k < book.n ? picture(book, k) : null, page = make("div", "sheet" + (url ? "" : " board"));
  if (url) {
    const image = make("img", "", { src: url, alt: label(k), draggable: false });
    image.onerror = () => page.classList.add("missing");
    page.append(image);
  } else if (k === 0) page.append(make("b", "", { textContent: book.title }), make("i", "", { textContent: book.year }), make("small", "", { textContent: "The cover was not scanned." }));
  else page.append(make("small", "", { textContent: "The cover was not scanned." }));
  return page;
}
function lay(where, k) {
  const there = k >= 0 && k < book.n, was = where.dataset.k;
  where.hidden = !there;
  if (was === String(k)) return;
  where.dataset.k = k;
  where.replaceChildren(...(there ? [side(k)] : []));
}

function build() {
  dialog = make("dialog", "", { id: "scan" });
  dialog.setAttribute("aria-labelledby", "scanName");
  dialog.innerHTML = `<div class="head"><h2 id="scanName"></h2><p></p><a target="_blank" rel="noopener">Internet Archive</a><button type="button" class="shut" aria-label="Put the book back">×</button></div>
<div class="table" tabindex="0"><div class="room"><div class="volume"><div class="pile left"></div><div class="pile right"></div><div class="page left"></div><div class="page right"></div></div></div></div>
<div class="marks" hidden></div>
<div class="foot"><button type="button" class="back" aria-label="Previous leaf">‹<span>Back</span></button><button type="button" class="index" aria-expanded="false">Contents</button>
<input type="range" min="0" step="1" aria-label="Place in the book"><p class="folio" role="status"></p>
<button type="button" class="near" aria-pressed="false">Closer</button><button type="button" class="on" aria-label="Next leaf"><span>Turn</span>›</button></div>`;
  document.body.append(dialog);
  wide = matchMedia("(min-width: 760px) and (min-height: 420px), (orientation: landscape)");
  calm = matchMedia("(prefers-reduced-motion: reduce)");
  wide.addEventListener("change", () => dialog.open && show());
  new ResizeObserver(() => dialog.open && fit()).observe(find(".table"));
  dialog.addEventListener("click", (e) => {
    const t = e.target;
    if (t === dialog || t.closest(".shut")) return closeScan();
    if (t.closest(".back")) return go(-1);
    if (t.closest(".on")) return go(1);
    if (t.closest(".near")) return closer(zoom === 1 ? 2 : 1);
    const mark = t.closest(".marks [data-k]");
    if (mark) { list(false); return turnTo(+mark.dataset.k); }
    list(!!t.closest(".index") && find(".marks").hidden);
  });
  const range = find("input");
  range.addEventListener("input", () => folio(+range.value * 2));
  range.addEventListener("change", () => { turnTo(+range.value * 2); range.blur(); find(".table").focus({ preventScroll: true }); });
  // The keys of the room rest while a book is open. Released keys still pass.
  dialog.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target === range && e.key.startsWith("Arrow"))) return;
    const act = {
      ArrowLeft: () => go(-1), ArrowRight: () => go(1), PageUp: () => go(-1), PageDown: () => go(1), Home: () => turnTo(0), End: () => turnTo(book.n - 1),
      "+": () => closer(2), "=": () => closer(2), "-": () => closer(1), c: () => list(find(".marks").hidden),
      Escape: () => (find(".marks").hidden ? closeScan() : list(false)),
    }[e.key];
    if (!act) return;
    e.preventDefault();
    act();
  });
  dialog.addEventListener("close", () => { finish(); const done = after; after = null; done?.(); });
  hold();
}
const list = (open) => {
  find(".marks").hidden = !open;
  find(".index").setAttribute("aria-expanded", open);
  if (open) (find(".marks [aria-current]") ?? find(".marks button")).focus();
};

// --- Size. The volume is as large as the table lets it be. ---
function fit() {
  const table = find(".table"), two = wide.matches ? 2 : 1, w = table.clientWidth - 44, h = table.clientHeight - 26;
  const high = max(120, floor(min(h, w / two / book.aspect))) * zoom, volume = find(".volume"), room = find(".room");
  volume.style.setProperty("--h", high + "px");
  volume.style.setProperty("--w", round(high * book.aspect) + "px");
  room.style.width = max(table.clientWidth, round(high * book.aspect) * two + 44) + "px";
  room.style.height = max(table.clientHeight, high + 26) + "px";
}
function closer(to) {
  const table = find(".table"), x = (table.scrollLeft + table.clientWidth / 2) / table.scrollWidth, y = (table.scrollTop + table.clientHeight / 2) / table.scrollHeight;
  zoom = to;
  dialog.classList.toggle("near", zoom > 1);
  find(".near").setAttribute("aria-pressed", zoom > 1);
  fit();
  table.scrollLeft = x * table.scrollWidth - table.clientWidth / 2;
  table.scrollTop = y * table.scrollHeight - table.clientHeight / 2;
}

// --- What lies open. place is the spread; on a narrow screen half tells which page is seen. ---
function show() {
  const [left, right] = [2 * place - 1, 2 * place];
  lay(find(".page.left"), left);
  lay(find(".page.right"), right);
  const last = place === spreads() - 1, volume = find(".volume"), thick = (x) => ceil(max(0, x) * min(16, book.n / 40)) + "px";
  volume.style.setProperty("--left", place ? thick(place / spreads()) : "0px");
  volume.style.setProperty("--right", last ? "0px" : thick(1 - place / spreads()));
  // A closed book lies in the middle, and on a narrow screen the page that is read.
  volume.style.setProperty("--shift", place === 0 ? -0.5 : last ? 0.5 : wide.matches ? 0 : half ? -0.5 : 0.5);
  fit();
  const k = place === 0 ? 0 : last ? book.n - 1 : wide.matches ? right : half ? right : left;
  lastRead.set(book.id, k);
  folio(k);
  find("input").value = place;
  find(".back").disabled = place === 0;
  find(".on").disabled = last;
  const marks = [...dialog.querySelectorAll(".marks button")], now = marks.findLast((b) => +b.dataset.k <= max(k, 2 * place * wide.matches));
  marks.forEach((b) => b.toggleAttribute("aria-current", b === now));
  for (const j of [1, 2, 3, 4, -2, -3]) load(right + j);
}
function folio(k) {
  const s = spreadOf(k), both = [2 * s - 1, 2 * s].filter((j) => j >= 0 && j < book.n), nums = both.map((j) => printed(book, j)).filter(Boolean);
  find(".folio").textContent = nums.length ? `p. ${nums.map((n) => n[0]).join("–")}${nums[0][1] ? ", " + nums[0][1] : ""}` : s === 0 ? "Cover" : s === spreads() - 1 ? "Back cover" : "no number";
}

// --- A leaf on its way. way 1 goes on, -1 back. to is the spread at which it ends. ---
function lift(way, to = place + way) {
  finish();
  if (to < 0 || to >= spreads() || to === place) return null;
  const front = way > 0 ? 2 * place : 2 * to, back = way > 0 ? 2 * to - 1 : 2 * place - 1;
  const stiff = [front, back].some((k) => k <= 1 || k >= book.n - 2), n = stiff ? 1 : SLICES;
  const leaf = make("div", "turning"), strips = [];
  leaf.style.setProperty("--n", n);
  for (let i = 0, parent = leaf; i < n; i++) {
    const strip = make("div", "strip"), faces = [front, back].map((k, f) => {
      const face = make("div", f ? "face verso" : "face recto"), whole = side(k);
      whole.style.setProperty("--at", f ? n - 1 - i : i);
      face.append(whole, make("div", "dusk"));
      return face;
    });
    strip.append(...faces);
    parent.append(strip);
    strips.push([strip, ...faces.map((f) => f.lastChild)]);
    parent = strip;
  }
  // What the leaf uncovers lies there already.
  if (way > 0) lay(find(".page.right"), 2 * to);
  else lay(find(".page.left"), 2 * to - 1);
  find(".volume").append(leaf);
  turning = { leaf, strips, way, to, soft: stiff ? 0 : 1, t: way > 0 ? 0 : 1, frame: 0 };
  pose(turning.t);
  return turning;
}
function pose(t) {
  const { strips, soft } = turning, angles = bend(t, strips.length, soft);
  turning.t = t;
  strips.forEach(([strip, recto, verso], i) => {
    strip.style.transform = `rotateY(${(-(angles[i] - (i ? angles[i - 1] : 0)) * 180) / PI}deg)`;
    recto.style.opacity = 0.05 + 0.38 * sin(angles[i] / 2) ** 2;
    verso.style.opacity = 0.05 + 0.38 * sin((PI - angles[i]) / 2) ** 2;
  });
  find(".volume").style.setProperty("--dim", sin(PI * t).toFixed(3));
}
// Lets go of the leaf: it falls on, or back to where it was.
function fall(done = true, time = TIME) {
  const now = turning, from = now.t, goal = (now.way > 0) === done ? 1 : 0, long = max(120, time * abs(goal - from)), start = performance.now();
  now.done = done;
  if (done) rustle?.();
  const step = (at) => {
    if (turning !== now) return;
    const x = clamp01((at - start) / long);
    pose(from + (goal - from) * (from === 0 || from === 1 ? ease(x) : 1 - (1 - x) ** 2));
    if (x < 1) now.frame = requestAnimationFrame(step);
    else finish();
  };
  now.frame = requestAnimationFrame(step);
}
function finish() {
  if (!turning) return;
  const { leaf, frame, done, to, way } = turning;
  cancelAnimationFrame(frame);
  if (done) { place = to; half = way > 0 ? 0 : 1; }
  turning = null;
  show();
  leaf.remove();
  find(".volume").style.setProperty("--dim", 0);
}
async function go(way) {
  // Who turns again before the leaf is down is ahead of it.
  if (turning) finish();
  // On a narrow screen one goes from the left page to the right one without a leaf.
  if (!wide.matches && place > 0 && place < spreads() - 1 && (way > 0 ? half === 0 : half === 1)) { half = way > 0 ? 1 : 0; return show(); }
  await leafTo(place + way, way);
}
async function leafTo(to, way) {
  if (to < 0 || to >= spreads() || to === place) return;
  const mine = (leafTo.turn = (leafTo.turn ?? 0) + 1), of = book;
  await Promise.race([Promise.all([load(2 * to - 1), load(2 * to)]), new Promise((r) => setTimeout(r, 700))]);
  if (mine !== leafTo.turn || of !== book || !dialog.open) return;
  if (calm.matches) { finish(); place = to; half = way > 0 ? 0 : 1; return show(); }
  if (lift(way, to)) fall();
}
// To any picture, with one leaf that stands for all between.
async function turnTo(k) {
  finish();
  const to = spreadOf(max(0, min(book.n - 1, k)));
  if (to === place) { half = k % 2 ? 0 : 1; return show(); }
  await leafTo(to, to > place ? 1 : -1);
  if (turning) turning.half = k % 2 ? 0 : 1;
  if (!wide.matches && turning) { const now = turning, wait = setInterval(() => { if (turning !== now) { clearInterval(wait); if (place === to) { half = now.half; show(); } } }, 60); }
}

// --- The hand on the paper. ---
function hold() {
  const table = find(".table");
  table.addEventListener("pointerdown", (e) => {
    if (e.button || drag || (e.pointerType === "touch" && zoom > 1)) return;
    const box = find(".volume").getBoundingClientRect(), x = (e.clientX - (box.left + box.width / 2)) / (box.width / 2);
    if (abs(x) > 1.15 || e.clientY < box.top - 10 || e.clientY > box.bottom + 10) return;
    e.preventDefault();
    table.focus({ preventScroll: true });
    table.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, side: x > 0 ? 1 : -1, wide: box.width / 2, from: abs(x), moved: false, sx: table.scrollLeft, sy: table.scrollTop, speed: 0, last: e.clientX, at: e.timeStamp };
  });
  table.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (zoom > 1) { drag.moved ||= abs(dx) + abs(dy) > 6; table.scrollLeft = drag.sx - dx; table.scrollTop = drag.sy - dy; return; }
    if (!drag.moved && abs(dx) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      // A leaf is drawn from its own side across the spine. The other way there is nothing to turn.
      drag.leaf = Math.sign(dx) === -drag.side ? lift(drag.side) : null;
    }
    if (!drag.leaf || turning !== drag.leaf) return;
    drag.speed = 0.7 * drag.speed + 0.3 * ((e.clientX - drag.last) / max(1, e.timeStamp - drag.at));
    drag.last = e.clientX;
    drag.at = e.timeStamp;
    const way = clamp01((-dx * drag.side) / (drag.wide * max(0.7, drag.from + 0.8)));
    pose(drag.side > 0 ? way : 1 - way);
  });
  const drop = (e) => {
    if (drag?.id !== e.pointerId) return;
    const { leaf, moved, side: s, speed, x: from } = drag, box = table.getBoundingClientRect(), dx = e.clientX - from;
    drag = null;
    if (e.type === "pointercancel") { if (leaf && turning === leaf) fall(false); return; }
    // With one page on the screen its left half goes back and its right half goes on, and a
    // stroke without a leaf under it goes to the other page.
    if (!moved) { if (zoom === 1) go(wide.matches ? s : e.clientX > box.left + box.width / 2 ? 1 : -1); return; }
    if (!leaf && zoom === 1 && !wide.matches && abs(dx) > 30) return go(dx < 0 ? 1 : -1);
    if (leaf && turning === leaf) fall(-speed * s > 0.35 || (speed * s < 0.35 && (s > 0 ? leaf.t : 1 - leaf.t) > 0.4));
  };
  for (const type of ["pointerup", "pointercancel"]) table.addEventListener(type, drop);
  table.addEventListener("dblclick", (e) => e.preventDefault());
}

// sound() is the paper. at is a picture, or nothing for where one last read.
export function openScan(it, { at, sound, onClose } = {}) {
  if (!dialog) build();
  finish();
  if (book !== it) {
    book = it;
    ready.clear();
    dialog.style.setProperty("--cloth", it.cloth);
    find("h2").textContent = it.title;
    find(".head p").textContent = `${it.by}. ${it.year}. ${it.from}.`;
    find(".head a").href = "https://archive.org/details/" + it.item;
    find("input").max = floor(it.n / 2);
    find(".marks").replaceChildren(...it.marks.map(([k, title, deep]) => { const p = printed(it, k), b = make("button", deep ? "deep" : "", { type: "button" }); b.dataset.k = k; b.append(make("span", "", { textContent: title }), make("i", "", { textContent: p ? p[0] : "" })); return b; }));
    dialog.querySelectorAll(".page").forEach((p) => { delete p.dataset.k; p.replaceChildren(); });
  }
  rustle = sound ?? null;
  after = onClose ?? null;
  zoom = 1;
  dialog.classList.remove("near");
  find(".near").setAttribute("aria-pressed", false);
  list(false);
  const k = at >= 0 ? at : (lastRead.get(it.id) ?? 0);
  place = spreadOf(k);
  half = k % 2 ? 0 : 1;
  if (!dialog.open) dialog.showModal();
  show();
  find(".table").focus({ preventScroll: true });
}
export function closeScan() {
  if (dialog?.open) dialog.close();
}
