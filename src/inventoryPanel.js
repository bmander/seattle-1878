import { coins, inventory, money } from "./inventory.js";
import { make } from "./machinery/hands.js";
// The button and the page of the inventory: each thing with a picture of its own, and the
// purse with its coins. The pictures are drawn here and copy no real form.
const $ = (id) => document.getElementById(id);
const SHOWN = 24; // coins that are laid out. The rest is only counted

const drawings = {
  telegram: `<svg viewBox="0 0 120 76" aria-hidden="true"><rect x="2" y="3" width="116" height="70" rx="2" fill="#dcc79a"/><path d="M2 3L60 44 118 3" fill="none" stroke="#a88f5e" stroke-width="1.5"/><path d="M2 73L46 34M118 73L74 34" stroke="#c0a873" stroke-width="1"/><circle cx="60" cy="43" r="8" fill="#7a241b"/><circle cx="60" cy="43" r="4.6" fill="none" stroke="#a5483a" stroke-width="1.2"/></svg>`,
  receipt: `<svg viewBox="0 0 120 76" aria-hidden="true"><rect x="22" y="2" width="76" height="72" fill="#e9e0c8"/><path d="M30 13H78M30 25H90M30 34H84M30 43H90" stroke="#8d8468" stroke-width="1.4"/><path d="M34 62C40 50 43 50 43 59S50 52 53 57 61 63 66 54 76 60 87 57" fill="none" stroke="#25304a" stroke-width="1.8" stroke-linecap="round"/></svg>`,
};
const coin = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="#a5602e"/><circle cx="20" cy="20" r="16.6" fill="none" stroke="#cf8a52" stroke-width="1" stroke-dasharray="1 1.6"/><path d="M14 30C15 26 14 24 13 22L14 18C15 13 20 11 25 13L28 9 27 15 30 12 28 18C28 22 26 24 24 25L25 30Z" fill="#c67c46"/></svg>`;
// The gold and silver are the same coin in other metals and sizes. The cents show the head.
const metals = { gold: ["#c99a3a", "#f0d183", "#dbb150", 40], silver: ["#a9adb0", "#e1e4e5", "#bfc3c5", 46], dime: ["#a9adb0", "#e1e4e5", "#bfc3c5", 26] };
const struck = (kind) => {
  if (kind === "cent") return coin;
  const [edge, rim, head, size] = metals[kind];
  return coin.replace("<svg", `<svg style="width:${size}px"`).replace("#a5602e", edge).replace("#cf8a52", rim).replace("#c67c46", head);
};
const named = { gold: ["half eagle", "half eagles"], silver: ["silver dollar", "silver dollars"], dime: ["dime", "dimes"], cent: ["Indian Head cent", "Indian Head cents"] };
const list = (words) => words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
const picture = (className, svg) => { const box = make("span", { className }); box.innerHTML = svg; return box; };

export function inventoryPanel(stock = inventory) {
  const button = $("inventoryButton"), badge = button.querySelector("b"), page = $("inventory"), rows = $("inventoryRows");
  function draw() {
    const n = stock.things.length;
    badge.textContent = n || "";
    badge.hidden = !n;
    button.classList.toggle("bare", stock.empty);
    button.setAttribute("aria-label", `Inventory: ${n} ${n === 1 ? "thing" : "things"}, ${money(stock.cents)}`);
    if (!page.open) return;
    const { cents } = stock, laid = coins(cents), purse = make("div", { className: "thing" }, picture("coins", laid.flatMap(({ kind, count }) => Array(count).fill(struck(kind))).slice(0, SHOWN).join("") || coin.replace("<svg", '<svg class="none"')),
      make("div", {}, make("h3", { textContent: money(cents) }), make("p", { textContent: cents ? `${list(laid.map(({ kind, count }) => `${count} ${named[kind][+(count > 1)]}`))}.` : "No pay yet." })));
    rows.replaceChildren(...stock.things.map((q) => make("div", { className: "thing" }, picture("drawing", drawings[q.kind] ?? drawings.receipt),
      make("div", {}, make("h3", { textContent: q.title }), ...q.lines.map((textContent) => make("p", { textContent }))))), purse);
    $("inventoryHint").hidden = !stock.empty;
  }
  function toggle() {
    if (page.open) return page.close();
    if (document.querySelector("dialog[open]")) return;
    page.showModal();
    draw();
  }
  button.onclick = toggle;
  page.addEventListener("click", (e) => { if (e.target === page || e.target.closest(".close")) page.close(); });
  // The same key closes it again.
  page.addEventListener("keydown", (e) => { if (e.key.toLowerCase() === "i" && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); page.close(); } });
  stock.on(({ put, pay }) => {
    draw();
    // The button shows that something has come.
    if (!put && !(pay > 0)) return;
    button.classList.remove("got");
    void button.offsetWidth;
    button.classList.add("got");
  });
  draw();
  return { toggle };
}
