// The weather of the hour beside the compass: how warm it is, and in a drawing what the sky
// does. The word for it and where it comes from show under the pointer.
import { heightAt } from "./sun.js";
import { inWords, source, weatherAt } from "./weather.js";

const SUN = '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>';
const MOON = '<path d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1Z"/>';
const cloudAt = (y) => `<path d="M7 ${y}h10a3.8 3.8 0 0 0 .5-7.6A5.6 5.6 0 0 0 6.7 ${y - 6.3} 3.2 3.2 0 0 0 7 ${y}Z"/>`;
const DRAWN = {
  clear: (night) => (night ? MOON : SUN),
  some: (night) => (night ? '<path d="M20.8 8.6A4.6 4.6 0 0 1 15 2.8a4.6 4.6 0 0 0-2.2 3.4"/>' : '<path d="M13.2 6.6a3.6 3.6 0 0 1 6.4 3.4M15.9 1.6v1.6M22.6 8.4H21M20.7 3.6l-1.1 1.1M11.1 3.6l1.1 1.1"/>') + cloudAt(19.5),
  cloud: () => cloudAt(17.6),
  rain: () => cloudAt(14.4) + '<path d="M8.4 17.4l-1 3.2M12.4 17.4l-1 3.2M16.4 17.4l-1 3.2"/>',
  snow: () => cloudAt(14.4) + '<path d="M8 18.4v.01M12 18.4v.01M16 18.4v.01M10 21.4v.01M14 21.4v.01" stroke-width="2.4"/>',
  fog: () => '<path d="M4 7h13M7 11h13M4 15h13M7 19h10"/>',
};
const kind = ({ cloud, rain, snow, fog }) => rain > 0.04 ? (snow > 0.5 ? "snow" : "rain") : fog > 0.5 ? "fog" : cloud < 0.4 ? "clear" : cloud < 0.72 ? "some" : "cloud";

export function reading(at) {
  const w = weatherAt(at);
  if (w.warm === null) return null;
  return { fahrenheit: Math.round(w.warm * 1.8 + 32), celsius: Math.round(w.warm), word: inWords(w), drawn: DRAWN[kind(w)](heightAt(at) < -1) };
}

export function weatherGlass() {
  const box = document.getElementById("weather"), warm = box.querySelector("b"), icon = box.querySelector("svg");
  let told = null;
  // Every frame. The weather changes slowly, and a minute is fine enough for it.
  return (at) => {
    const minute = Math.floor(at * 1440 + 1e-6);
    if (minute === told) return;
    told = minute;
    const now = reading(at);
    box.hidden = !now;
    if (!now) return;
    // The scale of the American observers.
    warm.textContent = `${now.fahrenheit}°F`.replace("-", "−");
    if (icon.dataset.drawn !== now.drawn) icon.innerHTML = icon.dataset.drawn = now.drawn;
    box.title = `${now.word}, ${now.celsius} °C. ${source(at)}`.replace(" -", " −");
    box.setAttribute("aria-label", `Weather: ${now.word}, ${now.fahrenheit} degrees Fahrenheit`);
  };
}
