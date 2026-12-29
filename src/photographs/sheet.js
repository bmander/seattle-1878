// The contact sheet: every photograph on one page, in rows by its time, by where it was taken
// or by how closely the scene agrees with it.
// With a building chosen, those that show it stay lit and carry a frame around it.
import { h } from "../dom.js";
import { BANDS, bandOf } from "../precision/scale.js";
import { FIRE } from "../years.js";
import { finder, prints, shot } from "./parts.js";
import { placeNames } from "./where.js";

const periods = [
  ["The first village, 1859 to 1869", 0, 1870], ["The 1870s", 1870, 1878], ["Around the first scene, 1878 and 1879", 1878, 1880],
  ["Railways and hotels, 1880 to 1884", 1880, 1885], ["The boom, 1885 to the fire", 1885, FIRE], ["The fire and after", FIRE, Infinity],
];
// By how closely the scene agrees with them, the best first.
const rated = (photos) => [...BANDS.map(([, , words], i) => ["Right to about " + words, photos.filter((p) => p.error !== null && bandOf(p.error) === i)]).reverse(), ["Not rated", photos.filter((p) => p.error === null)]];
export const groups = (photos, by) => (by === "place"
  ? placeNames.map((name) => [name, photos.filter((p) => p.place === name)])
  : by === "precision" ? rated([...photos].sort((a, b) => a.error - b.error))
  : periods.map(([name, from, to]) => [name, photos.filter((p) => p.best >= from && p.best < to)])).filter(([, list]) => list.length);

export function sheet({ data, state, go }) {
  const count = h("span", { role: "status" }), wall = h("div", { className: "wall" });
  const by = h("select", { "aria-label": "Group by", onchange: () => go({ by: by.value }, true) }, new Option("By period", ""), new Option("By where it was taken", "place"), new Option("By precision", "precision"));
  const find = finder(data, "Find a building in the photographs", (b) => b !== state.building && go({ building: b }, true));
  const more = h("button", { className: "pill", onclick: () => go({ view: "building" }) }, "See it over the years");
  const ordered = [...data.photos].sort((a, b) => a.best - b.best);

  function draw() {
    const { building } = state, boxes = new Map(building?.seen.map(([i, ...box]) => [data.photos[i], box]));
    by.value = state.by;
    find.set(building);
    more.hidden = !building;
    count.textContent = building ? `${boxes.size} of ${ordered.length} show it` : prints(ordered.length);
    wall.replaceChildren(...groups(ordered, state.by).map(([name, list]) => h("section", {}, h("h2", {}, name, h("small", {}, list.length)), h("div", { className: "rows" }, list.map((photo) => {
      const box = boxes.get(photo), node = shot(photo, box && building);
      node.style.setProperty("--aspect", photo.aspect);
      if (box) {
        const [l, t, r, b] = box.map((v) => v / 10), edge = 0.8;
        node.firstChild.append(h("i", { className: "mark", style: `left:${l - edge}%;top:${t - edge}%;width:${r - l + 2 * edge}%;height:${b - t + 2 * edge}%` }));
      } else if (building) node.classList.add("off");
      return node;
    })))));
  }
  return {
    node: h("div", { className: "column" }, h("div", { className: "bar" }, find.node, by, count, more), wall),
    draw,
    // The photograph that one left by, or else the first that shows the building.
    settle(letter) {
      const node = letter ? wall.querySelector(`[data-print="${letter}"]`) : wall.querySelector(".mark")?.closest(".shot");
      if (node) node.scrollIntoView({ block: "center" });
      else wall.scrollTop = 0;
    },
  };
}
