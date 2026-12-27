// The settings menu beside the map button. Each control is an ordinary input
// that other modules read, so a shortcut key only has to click it.
const store = "sea1878.settings.v1";
const kept = ["sound", "loudness", "photos", "film", "game"];

function read() {
  try {
    return JSON.parse(localStorage.getItem(store)) ?? {};
  } catch {
    return {}; // Private windows and embedded pages can refuse storage.
  }
}

// Restore the visitor's own choices, and remember every later change.
function remember(input, saved) {
  const field = input.type === "checkbox" ? "checked" : "value";
  if (typeof saved[input.id] === typeof input[field]) input[field] = saved[input.id];
  input.addEventListener("change", () => {
    try {
      localStorage.setItem(store, JSON.stringify({ ...read(), [input.id]: input[field] }));
    } catch {
      // The choice still holds until the page closes.
    }
  });
}

export function settingsMenu() {
  const button = document.getElementById("settingsButton");
  const panel = document.getElementById("settings");
  const saved = read();
  for (const id of kept) remember(document.getElementById(id), saved);
  function toggle(open) {
    panel.hidden = !open;
    button.setAttribute("aria-expanded", open);
  }
  button.onclick = () => toggle(panel.hidden);
  window.addEventListener("pointerdown", (e) => {
    if (!panel.hidden && !panel.contains(e.target) && !button.contains(e.target)) toggle(false);
  }, true);
  return {
    // Whether there was an open menu to close.
    close() {
      if (panel.hidden) return false;
      const inside = panel.contains(document.activeElement);
      toggle(false);
      if (inside) button.focus();
      return true;
    },
  };
}
