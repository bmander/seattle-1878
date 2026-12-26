import { gridBearing } from "./coords.js";
import { wind } from "./placeName.js";

// A small dial beside the place name. The card turns with the view, so the
// way one faces is always at the top.
const spin = (degrees) => `rotate(${degrees})`;
const ticks = Array.from({ length: 24 }, (_, i) => i)
  .filter((i) => i % 6)
  .map((i) => `<path class="${i % 3 ? "minor" : "major"}" d="M0 -25V${i % 3 ? -22.6 : -21}" transform="${spin(i * 15)}"/>`)
  .join("");
const letters = ["N", "E", "S", "W"];

export function compass(dial) {
  dial.innerHTML = `<circle r="27.5"/><g>${ticks}<path class="north" d="M0 -13L3.6 0H-3.6Z"/><path class="south" d="M0 13L3.6 0H-3.6Z"/></g>` +
    letters.map((c) => `<text${c === "N" ? ' class="north"' : ""}>${c}</text>`).join("") +
    '<path class="ahead" d="M0 -33L3.4 -27.4H-3.4Z"/>';
  const card = dial.querySelector("g"), marks = [...dial.querySelectorAll("text")];
  let shown, label;
  return (yaw) => {
    const bearing = gridBearing - (yaw * 180) / Math.PI;
    if (Math.abs(bearing - shown) < 0.05) return;
    shown = bearing;
    card.setAttribute("transform", spin(-bearing));
    // The letters stay upright as they go round.
    marks.forEach((mark, i) => {
      const a = ((i * 90 - bearing) * Math.PI) / 180;
      mark.setAttribute("x", 20 * Math.sin(a));
      mark.setAttribute("y", 3.4 - 20 * Math.cos(a));
    });
    const facing = `Facing ${wind(bearing).toLowerCase()}`;
    if (facing !== label) dial.setAttribute("aria-label", (label = facing));
  };
}
